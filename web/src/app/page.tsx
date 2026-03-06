'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useChatStore } from '@/store/chatStore';
import { useAvatarStore } from '@/store/avatarStore';
import { useVoiceStore } from '@/features/voice/store';
import { MessageList } from '@/components/chat/MessageList';
import { TextInput } from '@/components/chat/TextInput';
import { VoiceInputButton } from '@/components/chat/VoiceInputButton';
import { ModeSelector } from '@/components/chat/ModeSelector';
import { SettingsPanel } from '@/components/controls/SettingsPanel';
import { LoadingProgress } from '@/components/controls/LoadingStates';
import { parseEmotionFromText, removeEmotionTags } from '@/features/emotion-engine/parser';
import { FaceExpression } from '@/features/vision/expressionRecognition';

// Dynamic import for VRMAvatar to avoid SSR issues
const VRMAvatar = dynamic(
  () => import('@/components/avatar/VRMAvatar').then((mod) => mod.VRMAvatar),
  { ssr: false }
);

// Dynamic import for FaceCapture
const FaceCapture = dynamic(
  () => import('@/components/avatar/FaceCapture').then((mod) => mod.FaceCapture),
  { ssr: false }
);

// Map face-api expressions to avatar emotions
function mapFaceExpressionToEmotion(expression: FaceExpression | null): string | null {
  if (!expression) return null;
  const mapping: Record<FaceExpression, string> = {
    neutral: 'neutral',
    happy: 'happy',
    sad: 'sad',
    angry: 'angry',
    fearful: 'concerned',
    disgusted: 'sad',
    surprised: 'surprised',
  };
  return mapping[expression] || 'neutral';
}

export default function Home() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [modelLoadProgress, setModelLoadProgress] = useState(0);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState('neutral');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [faceCaptureEnabled, setFaceCaptureEnabled] = useState(false);
  const [faceExpression, setFaceExpression] = useState<string | null>(null);
  const lastSpokenMessageRef = useRef<string | null>(null);

  // Stores
  const chatStore = useChatStore();
  const avatarStore = useAvatarStore();
  const voiceStore = useVoiceStore();

  // Get current model URL
  const modelUrl = avatarStore.getCurrentModelUrl();

  // Determine which emotion to use (face capture takes priority when AI is not responding)
  const displayEmotion = faceCaptureEnabled && faceExpression && !chatStore.isStreaming && !voiceStore.isSpeaking
    ? faceExpression
    : currentEmotion;

  // Handle face expression change from camera
  const handleFaceExpressionChange = useCallback((expression: FaceExpression | null) => {
    const mapped = mapFaceExpressionToEmotion(expression);
    setFaceExpression(mapped);
  }, []);

  // Handle sending messages - include face expression for context
  const handleSendMessage = useCallback(
    async (content: string) => {
      // Pass user's facial expression to provide emotional context to AI
      const userExpression = faceCaptureEnabled ? faceExpression : undefined;

      await chatStore.sendMessage(content, userExpression ?? undefined, (token) => {
        // Analyze emotion from streaming tokens
        const parsed = parseEmotionFromText(chatStore.currentStreamText + token);
        if (parsed.emotion.confidence > 0.5) {
          setCurrentEmotion(parsed.emotion.type);
        }
      });
    },
    [chatStore, faceCaptureEnabled, faceExpression]
  );

  // Handle voice input
  const handleVoiceStart = useCallback(async () => {
    await voiceStore.startListening((text) => {
      handleSendMessage(text);
    });
  }, [voiceStore, handleSendMessage]);

  const handleVoiceStop = useCallback(() => {
    voiceStore.stopListening();
  }, [voiceStore]);

  // Update emotion and auto-speak when messages change
  useEffect(() => {
    const lastMessage = chatStore.displayMessages[chatStore.displayMessages.length - 1];
    if (lastMessage?.role === 'assistant') {
      // Parse emotion
      const parsed = parseEmotionFromText(lastMessage.content);
      console.log('Emotion parsed:', parsed.emotion.type, 'from:', lastMessage.content.substring(0, 50));
      setCurrentEmotion(parsed.emotion.type);

      // Auto speak if enabled and not already spoken
      if (autoSpeak && lastMessage.id !== lastSpokenMessageRef.current && !chatStore.isStreaming) {
        lastSpokenMessageRef.current = lastMessage.id;
        // Remove emotion tags before speaking
        const cleanText = removeEmotionTags(lastMessage.content);
        if (cleanText.trim()) {
          voiceStore.speak(cleanText);
        }
      }
    }
  }, [chatStore.displayMessages, chatStore.isStreaming, autoSpeak, voiceStore]);

  // Log emotion changes
  useEffect(() => {
    console.log('Display emotion:', displayEmotion, '(face:', faceExpression, ', ai:', currentEmotion, ')');
  }, [displayEmotion, faceExpression, currentEmotion]);

  // Reset loading state when model changes
  useEffect(() => {
    setIsModelLoaded(false);
    setModelLoadProgress(0);
  }, [modelUrl]);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Panel: 3D Avatar - Desktop */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-50 to-purple-50 items-center justify-center relative">
        {!isModelLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
            <LoadingProgress
              percent={modelLoadProgress}
              message="正在加载 3D 模型..."
            />
          </div>
        )}
        <VRMAvatar
          modelUrl={modelUrl}
          emotion={displayEmotion}
          isSpeaking={voiceStore.isSpeaking}
          onLoadProgress={(progress) => setModelLoadProgress(progress.percent)}
          onLoadComplete={() => setIsModelLoaded(true)}
          className="w-full h-full"
        />

        {/* Face Capture Preview - positioned in corner */}
        {faceCaptureEnabled && (
          <div className="absolute bottom-4 left-4 z-20">
            <FaceCapture
              isEnabled={faceCaptureEnabled}
              onExpressionChange={handleFaceExpressionChange}
              showPreview={true}
            />
          </div>
        )}
      </div>

      {/* Right Panel: Chat Interface */}
      <div className="flex-1 flex flex-col h-screen">
        {/* Header */}
        <header className="flex items-center justify-between p-4 border-b bg-white">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold text-gray-800">小安</h1>
            <ModeSelector
              currentMode={chatStore.healthMode}
              onModeChange={chatStore.setHealthMode}
            />
          </div>

          <div className="flex items-center gap-2">
            {/* 面部捕捉开关 */}
            <button
              onClick={() => setFaceCaptureEnabled(!faceCaptureEnabled)}
              className={`p-2 rounded-lg transition-colors ${
                faceCaptureEnabled ? 'bg-purple-100 text-purple-600' : 'hover:bg-gray-100 text-gray-500'
              }`}
              title={faceCaptureEnabled ? '关闭面部捕捉' : '开启面部捕捉（用你的表情驱动头像）'}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M12 9a3.75 3.75 0 100 7.5A3.75 3.75 0 0012 9z" />
                <path fillRule="evenodd" d="M9.344 3.071a49.52 49.52 0 015.312 0c.967.052 1.83.585 2.332 1.39l.821 1.317c.24.383.645.643 1.11.71.386.054.77.113 1.152.177 1.432.239 2.429 1.493 2.429 2.909V18a3 3 0 01-3 3h-15a3 3 0 01-3-3V9.574c0-1.416.997-2.67 2.429-2.909.382-.064.766-.123 1.151-.178a1.56 1.56 0 001.11-.71l.822-1.315a2.942 2.942 0 012.332-1.39zM6.75 12.75a5.25 5.25 0 1110.5 0 5.25 5.25 0 01-10.5 0zm12-1.5a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" />
              </svg>
            </button>

            {/* 语音播报开关 */}
            <button
              onClick={() => {
                if (voiceStore.isSpeaking) {
                  voiceStore.stopSpeaking();
                }
                setAutoSpeak(!autoSpeak);
              }}
              className={`p-2 rounded-lg transition-colors ${
                autoSpeak ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100 text-gray-500'
              }`}
              title={autoSpeak ? '关闭语音播报' : '开启语音播报'}
            >
              {autoSpeak ? (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                  <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 001.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06zM18.584 5.106a.75.75 0 011.06 0c3.808 3.807 3.808 9.98 0 13.788a.75.75 0 11-1.06-1.06 8.25 8.25 0 000-11.668.75.75 0 010-1.06z" />
                  <path d="M15.932 7.757a.75.75 0 011.061 0 6 6 0 010 8.486.75.75 0 01-1.06-1.061 4.5 4.5 0 000-6.364.75.75 0 010-1.06z" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                  <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 001.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06zM17.78 9.22a.75.75 0 10-1.06 1.06L18.44 12l-1.72 1.72a.75.75 0 001.06 1.06l1.72-1.72 1.72 1.72a.75.75 0 101.06-1.06L20.56 12l1.72-1.72a.75.75 0 00-1.06-1.06l-1.72 1.72-1.72-1.72z" />
                </svg>
              )}
            </button>

            <button
              onClick={chatStore.clearChat}
              className="p-2 hover:bg-gray-100 rounded-lg text-gray-500"
              title="新对话"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-5 h-5"
              >
                <path
                  fillRule="evenodd"
                  d="M4.755 10.059a7.5 7.5 0 0112.548-3.364l1.903 1.903h-3.183a.75.75 0 100 1.5h4.992a.75.75 0 00.75-.75V4.356a.75.75 0 00-1.5 0v3.18l-1.9-1.9A9 9 0 003.306 9.67a.75.75 0 101.45.388zm15.408 3.352a.75.75 0 00-.919.53 7.5 7.5 0 01-12.548 3.364l-1.902-1.903h3.183a.75.75 0 000-1.5H2.984a.75.75 0 00-.75.75v4.992a.75.75 0 001.5 0v-3.18l1.9 1.9a9 9 0 0015.059-4.035.75.75 0 00-.53-.918z"
                  clipRule="evenodd"
                />
              </svg>
            </button>

            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 hover:bg-gray-100 rounded-lg text-gray-500"
              title="设置"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-5 h-5"
              >
                <path
                  fillRule="evenodd"
                  d="M11.078 2.25c-.917 0-1.699.663-1.85 1.567L9.05 4.889c-.02.12-.115.26-.297.348a7.493 7.493 0 00-.986.57c-.166.115-.334.126-.45.083L6.3 5.508a1.875 1.875 0 00-2.282.819l-.922 1.597a1.875 1.875 0 00.432 2.385l.84.692c.095.078.17.229.154.43a7.598 7.598 0 000 1.139c.015.2-.059.352-.153.43l-.841.692a1.875 1.875 0 00-.432 2.385l.922 1.597a1.875 1.875 0 002.282.818l1.019-.382c.115-.043.283-.031.45.082.312.214.641.405.985.57.182.088.277.228.297.35l.178 1.071c.151.904.933 1.567 1.85 1.567h1.844c.916 0 1.699-.663 1.85-1.567l.178-1.072c.02-.12.114-.26.297-.349.344-.165.673-.356.985-.57.167-.114.335-.125.45-.082l1.02.382a1.875 1.875 0 002.28-.819l.923-1.597a1.875 1.875 0 00-.432-2.385l-.84-.692c-.095-.078-.17-.229-.154-.43a7.614 7.614 0 000-1.139c-.016-.2.059-.352.153-.43l.84-.692c.708-.582.891-1.59.433-2.385l-.922-1.597a1.875 1.875 0 00-2.282-.818l-1.02.382c-.114.043-.282.031-.449-.083a7.49 7.49 0 00-.985-.57c-.183-.087-.277-.227-.297-.348l-.179-1.072a1.875 1.875 0 00-1.85-1.567h-1.843zM12 15.75a3.75 3.75 0 100-7.5 3.75 3.75 0 000 7.5z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
        </header>

        {/* Mobile Avatar - Show above chat on mobile */}
        <div className="lg:hidden h-48 bg-gradient-to-br from-blue-50 to-purple-50 relative">
          <VRMAvatar
            modelUrl={modelUrl}
            emotion={displayEmotion}
            isSpeaking={voiceStore.isSpeaking}
            onLoadProgress={(progress) => setModelLoadProgress(progress.percent)}
            onLoadComplete={() => setIsModelLoaded(true)}
            className="w-full h-full"
          />
          {/* Face Capture Preview - Mobile */}
          {faceCaptureEnabled && (
            <div className="absolute bottom-2 left-2 z-20">
              <FaceCapture
                isEnabled={faceCaptureEnabled}
                onExpressionChange={handleFaceExpressionChange}
                showPreview={true}
              />
            </div>
          )}
        </div>

        {/* Messages */}
        <MessageList
          messages={chatStore.displayMessages}
          streamingContent={chatStore.currentStreamText}
          isLoading={chatStore.isLoading}
          isStreaming={chatStore.isStreaming}
          onQuickAction={handleSendMessage}
          healthMode={chatStore.healthMode}
        />

        {/* Input Area */}
        <div className="flex items-end gap-2 p-4 border-t bg-white">
          <VoiceInputButton
            isListening={voiceStore.isListening}
            onStart={handleVoiceStart}
            onStop={handleVoiceStop}
            disabled={chatStore.isLoading || chatStore.isStreaming}
          />
          <div className="flex-1">
            <TextInput
              onSend={handleSendMessage}
              disabled={chatStore.isLoading || chatStore.isStreaming}
              placeholder="想说什么就说什么，我在听..."
            />
          </div>
        </div>
      </div>

      {/* Settings Panel */}
      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
