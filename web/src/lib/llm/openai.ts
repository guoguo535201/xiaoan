import OpenAI from 'openai';
import { LLMProvider, ChatMessage, LLMConfig, StreamCallbacks } from './types';

export class OpenAIProvider implements LLMProvider {
  private getClient(config: LLMConfig): OpenAI {
    return new OpenAI({
      apiKey: config.apiKey || process.env.OPENAI_API_KEY,
      baseURL: config.baseUrl,
      dangerouslyAllowBrowser: true,
    });
  }

  async chat(
    messages: ChatMessage[],
    config: LLMConfig,
    callbacks?: StreamCallbacks
  ): Promise<string> {
    const client = this.getClient(config);

    try {
      const completion = await client.chat.completions.create({
        model: config.model || 'gpt-4',
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        temperature: config.temperature ?? 0.7,
        max_tokens: config.maxTokens ?? 1024,
      });

      const content = completion.choices[0]?.message?.content || '';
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
    const client = this.getClient(config);

    try {
      const stream = await client.chat.completions.create({
        model: config.model || 'gpt-4',
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        temperature: config.temperature ?? 0.7,
        max_tokens: config.maxTokens ?? 1024,
        stream: true,
      });

      let fullText = '';

      for await (const chunk of stream) {
        const token = chunk.choices[0]?.delta?.content || '';
        if (token) {
          fullText += token;
          callbacks.onToken?.(token);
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
    // Check if API key is configured
    const apiKey = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    return !!apiKey;
  }
}

export const openaiProvider = new OpenAIProvider();
