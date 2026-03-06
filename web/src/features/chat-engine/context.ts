import { ChatMessage } from '@/lib/llm/types';

const MAX_CONTEXT_MESSAGES = 20;
const MAX_CONTEXT_TOKENS_ESTIMATE = 4000;

export interface ConversationContext {
  messages: ChatMessage[];
  systemPrompt: string;
}

export function createContext(systemPrompt: string): ConversationContext {
  return {
    messages: [],
    systemPrompt,
  };
}

export function addMessage(
  context: ConversationContext,
  message: ChatMessage
): ConversationContext {
  const newMessages = [...context.messages, message];
  return {
    ...context,
    messages: trimContext(newMessages),
  };
}

export function clearContext(context: ConversationContext): ConversationContext {
  return {
    ...context,
    messages: [],
  };
}

export function getMessagesForAPI(context: ConversationContext): ChatMessage[] {
  const systemMessage: ChatMessage = {
    role: 'system',
    content: context.systemPrompt,
  };
  return [systemMessage, ...context.messages];
}

function trimContext(messages: ChatMessage[]): ChatMessage[] {
  // First, limit by message count
  let trimmed = messages;
  if (trimmed.length > MAX_CONTEXT_MESSAGES) {
    trimmed = trimmed.slice(-MAX_CONTEXT_MESSAGES);
  }

  // Estimate token count and trim if needed
  let estimatedTokens = estimateTokens(trimmed);
  while (estimatedTokens > MAX_CONTEXT_TOKENS_ESTIMATE && trimmed.length > 2) {
    trimmed = trimmed.slice(1);
    estimatedTokens = estimateTokens(trimmed);
  }

  return trimmed;
}

function estimateTokens(messages: ChatMessage[]): number {
  // Rough estimate: ~4 characters per token
  return messages.reduce((sum, m) => sum + Math.ceil(m.content.length / 4), 0);
}

export function formatUserMessage(content: string, userExpression?: string): string {
  if (userExpression && userExpression !== 'neutral') {
    return `[用户表情: ${translateExpression(userExpression)}]\n${content}`;
  }
  return content;
}

function translateExpression(expression: string): string {
  const translations: Record<string, string> = {
    happy: '开心',
    sad: '悲伤',
    angry: '生气',
    surprised: '惊讶',
    fearful: '担忧',
    disgusted: '不适',
    neutral: '平静',
  };
  return translations[expression] || expression;
}
