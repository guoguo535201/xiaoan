import { EmotionType, Emotion, EMOTION_TAGS } from '@/types/emotion';

export interface ParsedEmotion {
  emotion: Emotion;
  cleanText: string;
}

export function parseEmotionFromText(text: string): ParsedEmotion {
  // Try to find emotion tag at the beginning of the text
  for (const tag of EMOTION_TAGS) {
    if (text.toLowerCase().startsWith(tag.tag)) {
      const cleanText = text.slice(tag.tag.length).trim();
      return {
        emotion: {
          type: tag.emotion,
          intensity: tag.intensity,
          confidence: 1.0,
        },
        cleanText,
      };
    }
  }

  // No tag found, return neutral with original text
  return {
    emotion: {
      type: 'neutral',
      intensity: 'medium',
      confidence: 0.5,
    },
    cleanText: text,
  };
}

export function extractEmotionTag(text: string): EmotionType | null {
  const match = text.match(/^\[([\w_]+)\]/);
  if (!match) return null;

  const tagContent = match[1].toLowerCase();
  const emotionMap: Record<string, EmotionType> = {
    happy: 'happy',
    very_happy: 'happy',
    sad: 'sad',
    very_sad: 'sad',
    concerned: 'concerned',
    encouraging: 'encouraging',
    thoughtful: 'thoughtful',
    neutral: 'neutral',
    surprised: 'surprised',
    angry: 'angry',
  };

  return emotionMap[tagContent] || null;
}

export function removeEmotionTags(text: string): string {
  return text.replace(/^\[([\w_]+)\]\s*/g, '').trim();
}
