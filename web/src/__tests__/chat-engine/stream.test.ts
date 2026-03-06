import {
  createStreamState,
  getProvider,
  abortStream,
} from '@/features/chat-engine/stream';

describe('Chat Stream', () => {
  describe('createStreamState', () => {
    it('should create initial stream state', () => {
      const state = createStreamState();

      expect(state.isStreaming).toBe(false);
      expect(state.currentText).toBe('');
      expect(state.abortController).toBeNull();
    });
  });

  describe('getProvider', () => {
    it('should return ollama provider', () => {
      const provider = getProvider('ollama');
      expect(provider).toBeDefined();
      expect(typeof provider.chatStream).toBe('function');
    });

    it('should return openai provider', () => {
      const provider = getProvider('openai');
      expect(provider).toBeDefined();
      expect(typeof provider.chatStream).toBe('function');
    });

    it('should default to ollama for unknown backend', () => {
      // @ts-expect-error Testing unknown backend
      const provider = getProvider('unknown');
      expect(provider).toBeDefined();
    });
  });

  describe('abortStream', () => {
    it('should abort when controller exists', () => {
      const abortFn = jest.fn();
      const state = {
        isStreaming: true,
        currentText: 'some text',
        abortController: {
          abort: abortFn,
          signal: new AbortController().signal,
        } as AbortController,
      };

      abortStream(state);

      expect(abortFn).toHaveBeenCalled();
      expect(state.abortController).toBeNull();
      expect(state.isStreaming).toBe(false);
    });

    it('should handle null controller gracefully', () => {
      const state = {
        isStreaming: false,
        currentText: '',
        abortController: null,
      };

      expect(() => abortStream(state)).not.toThrow();
    });
  });
});
