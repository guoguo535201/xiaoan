import { LLMProvider, ChatMessage, LLMConfig, StreamCallbacks } from './types';

const DEFAULT_OLLAMA_URL = 'http://localhost:11434';

export class OllamaProvider implements LLMProvider {
  async chat(
    messages: ChatMessage[],
    config: LLMConfig,
    callbacks?: StreamCallbacks
  ): Promise<string> {
    const baseUrl = config.baseUrl || DEFAULT_OLLAMA_URL;
    const url = `${baseUrl}/api/chat`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: config.model,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          stream: false,
          options: {
            temperature: config.temperature ?? 0.7,
            num_predict: config.maxTokens ?? 1024,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.message?.content || '';
      callbacks?.onComplete?.(content);
      return content;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      callbacks?.onError?.(err);
      throw err;
    }
  }

  async chatStream(
    messages: ChatMessage[],
    config: LLMConfig,
    callbacks: StreamCallbacks
  ): Promise<void> {
    const baseUrl = config.baseUrl || DEFAULT_OLLAMA_URL;
    const url = `${baseUrl}/api/chat`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: config.model,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          stream: true,
          options: {
            temperature: config.temperature ?? 0.7,
            num_predict: config.maxTokens ?? 1024,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter((line) => line.trim());

        for (const line of lines) {
          try {
            const data = JSON.parse(line);
            if (data.message?.content) {
              const token = data.message.content;
              fullText += token;
              callbacks.onToken?.(token);
            }
          } catch {
            // Ignore JSON parse errors for incomplete chunks
          }
        }
      }

      callbacks.onComplete?.(fullText);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      callbacks.onError?.(err);
      throw err;
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${DEFAULT_OLLAMA_URL}/api/tags`, {
        method: 'GET',
        signal: AbortSignal.timeout(3000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async listModels(baseUrl?: string): Promise<string[]> {
    const url = baseUrl || DEFAULT_OLLAMA_URL;
    try {
      const response = await fetch(`${url}/api/tags`);
      if (!response.ok) return [];
      const data = await response.json();
      return data.models?.map((m: { name: string }) => m.name) || [];
    } catch {
      return [];
    }
  }
}

export const ollamaProvider = new OllamaProvider();
