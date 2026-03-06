export type EmotionType =
  | 'happy'
  | 'sad'
  | 'concerned'
  | 'encouraging'
  | 'thoughtful'
  | 'neutral'
  | 'surprised'
  | 'angry';

export type EmotionIntensity = 'low' | 'medium' | 'high';

export interface Emotion {
  type: EmotionType;
  intensity: EmotionIntensity;
  confidence: number; // 0-1
}

export interface EmotionTag {
  tag: string;
  emotion: EmotionType;
  intensity: EmotionIntensity;
}

export const EMOTION_TAGS: EmotionTag[] = [
  { tag: '[happy]', emotion: 'happy', intensity: 'medium' },
  { tag: '[very_happy]', emotion: 'happy', intensity: 'high' },
  { tag: '[sad]', emotion: 'sad', intensity: 'medium' },
  { tag: '[very_sad]', emotion: 'sad', intensity: 'high' },
  { tag: '[concerned]', emotion: 'concerned', intensity: 'medium' },
  { tag: '[encouraging]', emotion: 'encouraging', intensity: 'medium' },
  { tag: '[thoughtful]', emotion: 'thoughtful', intensity: 'medium' },
  { tag: '[neutral]', emotion: 'neutral', intensity: 'medium' },
  { tag: '[surprised]', emotion: 'surprised', intensity: 'medium' },
  { tag: '[angry]', emotion: 'angry', intensity: 'medium' },
];

export function getIntensityValue(intensity: EmotionIntensity): number {
  switch (intensity) {
    case 'low':
      return 0.3;
    case 'medium':
      return 0.6;
    case 'high':
      return 0.9;
    default:
      return 0.5;
  }
}
