import {
  createContext,
  addMessage,
  clearContext,
  getMessagesForAPI,
  formatUserMessage,
} from '@/features/chat-engine/context';
import { ChatMessage } from '@/lib/llm/types';

describe('Chat Context', () => {
  const testSystemPrompt = '你是一个健康助手。';

  describe('createContext', () => {
    it('should create a new context with system prompt', () => {
      const context = createContext(testSystemPrompt);
      expect(context.messages).toEqual([]);
      expect(context.systemPrompt).toBe(testSystemPrompt);
    });

    it('should create context with empty system prompt', () => {
      const context = createContext('');
      expect(context.systemPrompt).toBe('');
    });
  });

  describe('addMessage', () => {
    it('should add a user message', () => {
      const context = createContext(testSystemPrompt);
      const message: ChatMessage = { role: 'user', content: '你好' };

      const newContext = addMessage(context, message);

      expect(newContext.messages).toHaveLength(1);
      expect(newContext.messages[0]).toEqual(message);
    });

    it('should add an assistant message', () => {
      const context = createContext(testSystemPrompt);
      const message: ChatMessage = { role: 'assistant', content: '你好！有什么可以帮助你的？' };

      const newContext = addMessage(context, message);

      expect(newContext.messages).toHaveLength(1);
      expect(newContext.messages[0].role).toBe('assistant');
    });

    it('should preserve existing messages', () => {
      let context = createContext(testSystemPrompt);
      context = addMessage(context, { role: 'user', content: '第一条' });
      context = addMessage(context, { role: 'assistant', content: '回复一' });
      context = addMessage(context, { role: 'user', content: '第二条' });

      expect(context.messages).toHaveLength(3);
    });

    it('should not mutate original context', () => {
      const originalContext = createContext(testSystemPrompt);
      const message: ChatMessage = { role: 'user', content: '测试' };

      addMessage(originalContext, message);

      expect(originalContext.messages).toHaveLength(0);
    });

    it('should trim messages when exceeding limit', () => {
      let context = createContext(testSystemPrompt);

      // Add 25 messages (exceeding MAX_CONTEXT_MESSAGES of 20)
      for (let i = 0; i < 25; i++) {
        context = addMessage(context, {
          role: i % 2 === 0 ? 'user' : 'assistant',
          content: `消息 ${i}`,
        });
      }

      expect(context.messages.length).toBeLessThanOrEqual(20);
    });
  });

  describe('clearContext', () => {
    it('should clear all messages', () => {
      let context = createContext(testSystemPrompt);
      context = addMessage(context, { role: 'user', content: '测试' });
      context = addMessage(context, { role: 'assistant', content: '回复' });

      const clearedContext = clearContext(context);

      expect(clearedContext.messages).toHaveLength(0);
      expect(clearedContext.systemPrompt).toBe(testSystemPrompt);
    });
  });

  describe('getMessagesForAPI', () => {
    it('should prepend system message', () => {
      let context = createContext(testSystemPrompt);
      context = addMessage(context, { role: 'user', content: '你好' });

      const apiMessages = getMessagesForAPI(context);

      expect(apiMessages).toHaveLength(2);
      expect(apiMessages[0].role).toBe('system');
      expect(apiMessages[0].content).toBe(testSystemPrompt);
      expect(apiMessages[1].role).toBe('user');
    });

    it('should return only system message when no conversation', () => {
      const context = createContext(testSystemPrompt);

      const apiMessages = getMessagesForAPI(context);

      expect(apiMessages).toHaveLength(1);
      expect(apiMessages[0].role).toBe('system');
    });
  });

  describe('formatUserMessage', () => {
    it('should add user expression when provided', () => {
      const result = formatUserMessage('你好', 'happy');
      expect(result).toContain('[用户表情: 开心]');
      expect(result).toContain('你好');
    });

    it('should not add expression when neutral', () => {
      const result = formatUserMessage('你好', 'neutral');
      expect(result).toBe('你好');
    });

    it('should not add expression when undefined', () => {
      const result = formatUserMessage('你好');
      expect(result).toBe('你好');
    });

    it('should translate sad expression', () => {
      const result = formatUserMessage('不太好', 'sad');
      expect(result).toContain('悲伤');
    });

    it('should translate angry expression', () => {
      const result = formatUserMessage('为什么', 'angry');
      expect(result).toContain('生气');
    });
  });
});
