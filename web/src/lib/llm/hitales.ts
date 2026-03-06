import { LLMProvider, LLMConfig, ChatMessage, StreamCallbacks } from './types';
import { fetchEventSource } from '@microsoft/fetch-event-source';

interface HitalesChatHistory {
  role: 'user' | 'assistant';
  content: string;
}

interface HitalesRequest {
  sessionId: string;
  message: string;
  history: HitalesChatHistory[];
  patientSeqNo?: number;
  persona?: number; // 0=干练人设, 1=温情人设
  productInfoName?: string;
}

interface HitalesSSEResponse {
  // SSE text message format
  sseType?: string; // 'TEXT', 'TAG', 'VOICE', 'CLOSE'
  text?: string;
  result?: string;
  voice?: string;
  verify?: string;
  verifyStatus?: number;
  tools?: string;
  sessionId?: string;
  requireVoice?: boolean;
  // Message update format
  messages?: Array<{
    msg_id?: string;
    msg_content?: string;
    msg_type?: string;
  }>;
  // Status format
  status?: string;
  last?: boolean;
}

class HitalesProvider implements LLMProvider {
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }

  private convertToHitalesHistory(messages: ChatMessage[]): HitalesChatHistory[] {
    return messages
      .filter(m => m.role !== 'system')
      .map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));
  }

  async chat(
    messages: ChatMessage[],
    config: LLMConfig,
    callbacks?: StreamCallbacks
  ): Promise<string> {
    let fullText = '';

    await this.chatStream(messages, config, {
      onToken: (token) => {
        fullText += token;
        callbacks?.onToken?.(token);
      },
      onComplete: callbacks?.onComplete,
      onError: callbacks?.onError,
    });

    return fullText;
  }

  async chatStream(
    messages: ChatMessage[],
    config: LLMConfig,
    callbacks: StreamCallbacks
  ): Promise<void> {
    // Use the API proxy route
    const baseUrl = config.baseUrl || '/api/hitales';
    const sessionId = this.generateSessionId();

    // Get the last user message as the prompt
    const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
    if (!lastUserMessage) {
      throw new Error('No user message found');
    }

    // Convert previous messages to history (excluding the last user message)
    const historyMessages = messages.slice(0, -1);
    const history = this.convertToHitalesHistory(historyMessages);

    const request: HitalesRequest = {
      sessionId,
      message: lastUserMessage.content,
      history,
      persona: 1, // 温情人设 (warm personality for health assistant)
      productInfoName: '小安',
    };

    const controller = new AbortController();
    let fullText = '';

    try {
      await fetchEventSource(`${baseUrl}/dialogue/trans/sse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
        },
        body: JSON.stringify(request),
        signal: controller.signal,
        openWhenHidden: true,

        onopen: async (response) => {
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
        },

        onmessage: (event) => {
          try {
            const data: HitalesSSEResponse = JSON.parse(event.data);

            // Check for completion signal
            if (data.text === '[DONE]' || data.voice === '[DONE]') {
              callbacks.onComplete?.(fullText);
              controller.abort();
              return;
            }

            // Handle text message (sseType: 'TEXT')
            if (data.sseType === 'TEXT' && data.text && data.text !== '[DONE]') {
              fullText += data.text;
              callbacks.onToken?.(data.text);
              return;
            }

            // Handle result field (alternative format)
            if (data.result && data.result !== '[DONE]') {
              fullText += data.result;
              callbacks.onToken?.(data.result);
              return;
            }

            // Handle close signal
            if (data.sseType === 'CLOSE') {
              callbacks.onComplete?.(fullText);
              controller.abort();
              return;
            }
          } catch {
            // Ignore JSON parse errors for non-JSON events
          }
        },

        onerror: (error) => {
          if (error instanceof Error && error.name !== 'AbortError') {
            callbacks.onError?.(error);
          }
          throw error;
        },

        onclose: () => {
          if (fullText) {
            callbacks.onComplete?.(fullText);
          }
        },
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // Normal completion via abort
        return;
      }
      throw error;
    }
  }

  async isAvailable(): Promise<boolean> {
    // For Hitales, we assume it's available if configured
    return true;
  }
}

export const hitalesProvider = new HitalesProvider();
