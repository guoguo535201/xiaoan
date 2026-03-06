import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ChatMessage, LLMConfig, HealthMode } from '@/lib/llm/types';
import {
  ConversationContext,
  createContext,
  addMessage,
  clearContext,
  getMessagesForAPI,
  formatUserMessage,
} from '@/features/chat-engine/context';
import { streamChat } from '@/features/chat-engine/stream';
import { getSystemPrompt } from '@/features/chat-engine/prompts';
import {
  checkMessageSafety,
  getEmergencyResponse,
  appendDisclaimer,
} from '@/features/chat-engine/safety';

interface ChatState {
  // Conversation
  context: ConversationContext;
  displayMessages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: number;
    emotion?: string;
  }>;

  // Mode
  healthMode: HealthMode;

  // LLM Config
  llmConfig: LLMConfig;

  // Status
  isLoading: boolean;
  isStreaming: boolean;
  currentStreamText: string;
  error: string | null;

  // Actions
  setHealthMode: (mode: HealthMode) => void;
  setLLMConfig: (config: Partial<LLMConfig>) => void;
  sendMessage: (
    content: string,
    userExpression?: string,
    onToken?: (token: string) => void
  ) => Promise<void>;
  clearChat: () => void;
  stopStreaming: () => void;
}

let abortController: AbortController | null = null;

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      // Initial state
      context: createContext(getSystemPrompt('mental-health')),
      displayMessages: [],
      healthMode: 'mental-health',
      llmConfig: {
        backend: 'demo',
        model: 'demo-model',
        temperature: 0.7,
        maxTokens: 1024,
      },
      isLoading: false,
      isStreaming: false,
      currentStreamText: '',
      error: null,

      setHealthMode: (mode) => {
        const systemPrompt = getSystemPrompt(mode);
        set({
          healthMode: mode,
          context: createContext(systemPrompt),
          displayMessages: [],
        });
      },

      setLLMConfig: (config) => {
        set((state) => ({
          llmConfig: { ...state.llmConfig, ...config },
        }));
      },

      sendMessage: async (content, userExpression, onToken) => {
        const state = get();

        // Safety check
        const safetyCheck = checkMessageSafety(content);
        if (safetyCheck.isEmergency) {
          const emergencyResponse = getEmergencyResponse();
          set((state) => ({
            displayMessages: [
              ...state.displayMessages,
              {
                id: `user-${Date.now()}`,
                role: 'user',
                content,
                timestamp: Date.now(),
              },
              {
                id: `assistant-${Date.now()}`,
                role: 'assistant',
                content: emergencyResponse,
                timestamp: Date.now(),
                emotion: 'concerned',
              },
            ],
          }));
          return;
        }

        // Add user message
        const formattedContent = formatUserMessage(content, userExpression);
        const userMessage: ChatMessage = { role: 'user', content: formattedContent };
        const newContext = addMessage(state.context, userMessage);

        set({
          context: newContext,
          displayMessages: [
            ...state.displayMessages,
            {
              id: `user-${Date.now()}`,
              role: 'user',
              content,
              timestamp: Date.now(),
            },
          ],
          isLoading: true,
          isStreaming: false, // Will be set to true when first token arrives
          currentStreamText: '',
          error: null,
        });

        abortController = new AbortController();

        try {
          const messages = getMessagesForAPI(newContext);

          await streamChat(messages, state.llmConfig, {
            onStart: () => set({ isLoading: false, isStreaming: true }),
            onToken: (token) => {
              set((state) => ({
                currentStreamText: state.currentStreamText + token,
              }));
              onToken?.(token);
            },
            onComplete: (text) => {
              const finalText = appendDisclaimer(text, state.healthMode);
              const assistantMessage: ChatMessage = {
                role: 'assistant',
                content: finalText,
              };

              set((state) => ({
                context: addMessage(state.context, assistantMessage),
                displayMessages: [
                  ...state.displayMessages,
                  {
                    id: `assistant-${Date.now()}`,
                    role: 'assistant',
                    content: finalText,
                    timestamp: Date.now(),
                  },
                ],
                isStreaming: false,
                currentStreamText: '',
              }));
            },
            onError: (error) => {
              set({
                error: error.message,
                isLoading: false,
                isStreaming: false,
              });
            },
          });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : '发送消息失败',
            isLoading: false,
            isStreaming: false,
          });
        }
      },

      clearChat: () => {
        const state = get();
        set({
          context: clearContext(state.context),
          displayMessages: [],
          error: null,
        });
      },

      stopStreaming: () => {
        if (abortController) {
          abortController.abort();
          abortController = null;
        }
        set({ isStreaming: false, isLoading: false });
      },
    }),
    {
      name: 'chat-store',
      version: 2,
      partialize: (state) => ({
        healthMode: state.healthMode,
      }),
      migrate: () => {
        // Reset to defaults on version change
        return {
          healthMode: 'mental-health' as HealthMode,
        };
      },
    }
  )
);
