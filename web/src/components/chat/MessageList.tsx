'use client';

import { useRef, useEffect } from 'react';
import { MessageBubble } from './MessageBubble';
import { ThinkingIndicator } from '@/components/controls/LoadingStates';
import { HealthMode } from '@/lib/llm/types';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface MessageListProps {
  messages: Message[];
  streamingContent?: string;
  isLoading?: boolean;
  isStreaming?: boolean;
  onQuickAction?: (text: string) => void;
  healthMode?: HealthMode;
}

// 抑郁支持模式 - 情绪低落时的陪伴
const DEPRESSION_SUPPORT_CONFIG = {
  icon: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-blue-500">
      <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
    </svg>
  ),
  iconBg: 'from-blue-100 to-purple-100',
  title: '你好，我是小安',
  subtitle: '我是你的心灵陪伴者。在你最难过的时候，我会在这里静静地陪着你。不需要坚强，你可以说任何想说的话。',
  promptText: '你可以试着说：',
  quickActions: [
    { label: '今天心情很低落', text: '今天心情很低落，什么都不想做' },
    { label: '感觉很累很疲惫', text: '最近感觉很累，身体和心理都很疲惫' },
    { label: '睡不着很焦虑', text: '晚上总是睡不着，脑子里想很多事情' },
    { label: '想找人说说话', text: '就是想找人说说话，不一定要说什么' },
  ],
};

// 康复陪伴模式 - 康复路上的积极伙伴
const RECOVERY_COMPANION_CONFIG = {
  icon: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-green-500">
      <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" />
    </svg>
  ),
  iconBg: 'from-green-100 to-emerald-100',
  title: '欢迎回来！',
  subtitle: '我是你的康复搭档小安！很高兴看到你。今天我们一起记录进步、庆祝每一个小小的胜利吧！',
  promptText: '今天想聊点什么？',
  quickActions: [
    { label: '分享今天的小成就', text: '今天我做到了一件事，想和你分享' },
    { label: '今天状态还不错', text: '今天感觉还不错，比之前好一些' },
    { label: '遇到了一些困难', text: '康复过程中遇到了一些困难，有点沮丧' },
    { label: '想定个小目标', text: '想给自己定一个小目标，你能帮我吗' },
  ],
};

export function MessageList({
  messages,
  streamingContent = '',
  isLoading = false,
  isStreaming = false,
  onQuickAction,
  healthMode = 'mental-health',
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // 根据模式选择配置
  const config = healthMode === 'rehabilitation' ? RECOVERY_COMPANION_CONFIG : DEPRESSION_SUPPORT_CONFIG;

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-2">
      {messages.length === 0 && !isLoading && (
        <div className="flex flex-col items-center justify-center h-full text-center px-4">
          {/* Welcome message */}
          <div className="mb-8">
            <div className={`w-16 h-16 bg-gradient-to-br ${config.iconBg} rounded-full flex items-center justify-center mb-4 mx-auto`}>
              {config.icon}
            </div>
            <h2 className="text-xl font-semibold text-gray-700 mb-2">{config.title}</h2>
            <p className="text-gray-500 max-w-sm">
              {config.subtitle}
            </p>
          </div>

          {/* Quick actions */}
          {onQuickAction && (
            <div className="w-full max-w-md">
              <p className="text-sm text-gray-400 mb-3">{config.promptText}</p>
              <div className="grid grid-cols-2 gap-2">
                {config.quickActions.map((action, index) => (
                  <button
                    key={index}
                    onClick={() => onQuickAction(action.text)}
                    className={`px-4 py-3 text-sm text-left text-gray-600 bg-white border border-gray-200 rounded-xl transition-colors ${
                      healthMode === 'rehabilitation'
                        ? 'hover:border-green-300 hover:bg-green-50'
                        : 'hover:border-blue-300 hover:bg-blue-50'
                    }`}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          role={message.role}
          content={message.content}
          timestamp={message.timestamp}
        />
      ))}

      {/* Streaming message */}
      {isStreaming && streamingContent && (
        <MessageBubble
          role="assistant"
          content={streamingContent}
          isStreaming={true}
        />
      )}

      {/* Loading indicator */}
      {isLoading && !isStreaming && (
        <div className="flex justify-start mb-4">
          <div className="bg-gray-100 rounded-2xl rounded-bl-md px-4 py-3">
            <ThinkingIndicator message="小安正在思考..." />
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}

export default MessageList;
