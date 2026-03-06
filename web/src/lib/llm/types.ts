export type LLMBackend = 'openai' | 'demo' | 'hitales' | 'lyapi';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMConfig {
  backend: LLMBackend;
  model: string;
  apiKey?: string;
  baseUrl?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface StreamCallbacks {
  onToken?: (token: string) => void;
  onComplete?: (fullText: string) => void;
  onError?: (error: Error) => void;
}

export interface LLMProvider {
  chat(
    messages: ChatMessage[],
    config: LLMConfig,
    callbacks?: StreamCallbacks
  ): Promise<string>;

  chatStream(
    messages: ChatMessage[],
    config: LLMConfig,
    callbacks: StreamCallbacks
  ): Promise<void>;

  isAvailable(): Promise<boolean>;
}

export interface LLMResponse {
  content: string;
  finishReason?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

// Health scenario modes
export type HealthMode =
  | 'mental-health'    // 心理咨询
  | 'rehabilitation';  // 康复指导

export interface HealthModeConfig {
  id: HealthMode;
  name: string;
  description: string;
  systemPrompt: string;
}
