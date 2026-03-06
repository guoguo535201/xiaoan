import { LLMConfig, ChatMessage, StreamCallbacks, LLMProvider } from '@/lib/llm/types';
import { openaiProvider } from '@/lib/llm/openai';
import { demoProvider } from '@/lib/llm/demo';
import { hitalesProvider } from '@/lib/llm/hitales';

export interface StreamState {
  isStreaming: boolean;
  currentText: string;
  abortController: AbortController | null;
}

export function createStreamState(): StreamState {
  return {
    isStreaming: false,
    currentText: '',
    abortController: null,
  };
}

export function getProvider(backend: 'openai' | 'demo' | 'hitales' | 'lyapi'): LLMProvider {
  switch (backend) {
    case 'openai':
    case 'lyapi': // OpenAI 兼容API
      return openaiProvider;
    case 'demo':
      return demoProvider;
    case 'hitales':
      return hitalesProvider;
    default:
      return demoProvider;
  }
}

export async function streamChat(
  messages: ChatMessage[],
  config: LLMConfig,
  callbacks: StreamCallbacks & {
    onStart?: () => void;
    onAbort?: () => void;
  }
): Promise<string> {
  const provider = getProvider(config.backend);

  let fullText = '';
  let hasStarted = false;

  const wrappedCallbacks: StreamCallbacks = {
    onToken: (token) => {
      // Call onStart when first token arrives
      if (!hasStarted) {
        hasStarted = true;
        callbacks.onStart?.();
      }
      fullText += token;
      callbacks.onToken?.(token);
    },
    onComplete: (text) => {
      callbacks.onComplete?.(text);
    },
    onError: (error) => {
      callbacks.onError?.(error);
    },
  };

  try {
    await provider.chatStream(messages, config, wrappedCallbacks);
    return fullText;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      callbacks.onAbort?.();
      return fullText;
    }
    throw error;
  }
}

export function abortStream(state: StreamState): void {
  if (state.abortController) {
    state.abortController.abort();
    state.abortController = null;
  }
  state.isStreaming = false;
}
