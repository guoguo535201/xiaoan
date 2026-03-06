import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { webSpeechSTT, STTCallbacks } from './webSpeechSTT';
import { whisperSTT } from './whisperSTT';
import { webSpeechTTS, TTSCallbacks } from './webSpeechTTS';
import { edgeTTS, DEFAULT_EDGE_VOICE } from './edgeTTS';
import { bytedanceTTS, DEFAULT_BYTEDANCE_VOICE } from './bytedanceTTS';

export type STTEngine = 'web-speech' | 'whisper';
export type TTSEngine = 'bytedance-tts' | 'edge-tts';

interface VoiceSettings {
  // STT
  sttEngine: STTEngine;
  sttLanguage: string;

  // TTS
  ttsEngine: TTSEngine;
  ttsRate: number;
  ttsPitch: number;
  ttsVolume: number;
  edgeTTSVoice?: string;
  bytedanceTTSVoice?: string;

  // Permissions
  microphonePermission: 'granted' | 'denied' | 'prompt';
}

interface VoiceState extends VoiceSettings {
  // Status
  isListening: boolean;
  isSpeaking: boolean;
  isWhisperLoaded: boolean;
  whisperLoadProgress: number;
  currentTranscript: string;
  error: string | null;

  // Actions
  setSettings: (settings: Partial<VoiceSettings>) => void;
  startListening: (onResult: (text: string) => void) => Promise<void>;
  stopListening: () => void;
  speak: (text: string, callbacks?: TTSCallbacks) => Promise<void>;
  stopSpeaking: () => void;
  loadWhisper: () => Promise<void>;
  requestMicrophonePermission: () => Promise<boolean>;
}

export const useVoiceStore = create<VoiceState>()(
  persist(
    (set, get) => ({
      // Default settings
      sttEngine: 'web-speech',
      sttLanguage: 'zh-CN',
      ttsEngine: 'bytedance-tts', // 默认使用火山引擎语音
      ttsRate: 1,
      ttsPitch: 1,
      ttsVolume: 1,
      microphonePermission: 'prompt',

      // Status
      isListening: false,
      isSpeaking: false,
      isWhisperLoaded: false,
      whisperLoadProgress: 0,
      currentTranscript: '',
      error: null,

      setSettings: (settings) => {
        set((state) => ({ ...state, ...settings }));
      },

      startListening: async (onResult) => {
        const state = get();

        try {
          set({ isListening: true, error: null, currentTranscript: '' });

          const callbacks: STTCallbacks = {
            onResult: (result) => {
              set({ currentTranscript: result.text });
              if (result.isFinal) {
                onResult(result.text);
              }
            },
            onError: (error) => {
              set({ error: error.message, isListening: false });
            },
            onEnd: () => {
              set({ isListening: false });
            },
          };

          if (state.sttEngine === 'whisper') {
            if (!whisperSTT.isLoaded()) {
              await get().loadWhisper();
            }
            await whisperSTT.transcribeFromMicrophone(callbacks);
          } else {
            await webSpeechSTT.start(callbacks, state.sttLanguage);
          }
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '启动语音识别失败',
            isListening: false,
          });
        }
      },

      stopListening: () => {
        webSpeechSTT.stop();
        set({ isListening: false });
      },

      speak: async (text, callbacks = {}) => {
        const state = get();

        try {
          set({ isSpeaking: true, error: null });

          const wrappedCallbacks: TTSCallbacks = {
            ...callbacks,
            onEnd: () => {
              set({ isSpeaking: false });
              callbacks.onEnd?.();
            },
            onError: (error) => {
              set({ isSpeaking: false, error: error.message });
              callbacks.onError?.(error);
            },
          };

          if (state.ttsEngine === 'bytedance-tts') {
            await bytedanceTTS.speak(
              text,
              {
                voice: state.bytedanceTTSVoice || DEFAULT_BYTEDANCE_VOICE,
                rate: state.ttsRate,
                pitch: state.ttsPitch,
                volume: state.ttsVolume,
              },
              wrappedCallbacks
            );
          } else {
            // edge-tts (AI语音)
            await edgeTTS.speak(
              text,
              {
                voice: state.edgeTTSVoice || DEFAULT_EDGE_VOICE,
                rate: Math.round((state.ttsRate - 1) * 50),
              },
              wrappedCallbacks
            );
          }
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '语音合成失败',
            isSpeaking: false,
          });
        }
      },

      stopSpeaking: () => {
        webSpeechTTS.stop();
        edgeTTS.stop();
        bytedanceTTS.stop();
        set({ isSpeaking: false });
      },

      loadWhisper: async () => {
        try {
          await whisperSTT.load((progress) => {
            set({ whisperLoadProgress: progress });
          });
          set({ isWhisperLoaded: true });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '加载 Whisper 模型失败',
          });
        }
      },

      requestMicrophonePermission: async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((track) => track.stop());
          set({ microphonePermission: 'granted' });
          return true;
        } catch {
          set({ microphonePermission: 'denied' });
          return false;
        }
      },
    }),
    {
      name: 'voice-store',
      version: 3, // 增加版本号重置设置
      partialize: (state) => ({
        sttEngine: state.sttEngine,
        sttLanguage: state.sttLanguage,
        ttsEngine: state.ttsEngine,
        ttsRate: state.ttsRate,
        ttsPitch: state.ttsPitch,
        ttsVolume: state.ttsVolume,
        edgeTTSVoice: state.edgeTTSVoice,
        bytedanceTTSVoice: state.bytedanceTTSVoice,
      }),
      migrate: () => ({
        sttEngine: 'web-speech' as STTEngine,
        sttLanguage: 'zh-CN',
        ttsEngine: 'bytedance-tts' as TTSEngine,
        ttsRate: 1,
        ttsPitch: 1,
        ttsVolume: 1,
        edgeTTSVoice: undefined,
        bytedanceTTSVoice: undefined,
      }),
    }
  )
);
