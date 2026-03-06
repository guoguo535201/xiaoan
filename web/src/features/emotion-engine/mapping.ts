import { EmotionType, Emotion, getIntensityValue } from '@/types/emotion';
import { VRMExpressionPresetName } from '@pixiv/three-vrm';

export interface ExpressionMapping {
  expression: VRMExpressionPresetName;
  weight: number;
}

// Map emotions to VRM expressions with weights
export function mapEmotionToExpression(emotion: Emotion): ExpressionMapping[] {
  const baseWeight = getIntensityValue(emotion.intensity);

  switch (emotion.type) {
    case 'happy':
      return [{ expression: 'happy', weight: baseWeight }];

    case 'sad':
      return [{ expression: 'sad', weight: baseWeight * 0.8 }];

    case 'surprised':
      return [{ expression: 'surprised', weight: baseWeight }];

    case 'angry':
      return [{ expression: 'angry', weight: baseWeight * 0.7 }];

    case 'concerned':
      // Concerned is a mix of neutral and slight sad
      return [
        { expression: 'neutral', weight: 0.3 },
        { expression: 'sad', weight: baseWeight * 0.3 },
      ];

    case 'encouraging':
      // Encouraging is a warm smile
      return [{ expression: 'happy', weight: baseWeight * 0.8 }];

    case 'thoughtful':
      // Thoughtful is neutral with focused eyes
      return [{ expression: 'neutral', weight: baseWeight * 0.5 }];

    case 'neutral':
    default:
      return [{ expression: 'neutral', weight: 0.1 }];
  }
}

export function getEmotionDisplayName(type: EmotionType): string {
  const names: Record<EmotionType, string> = {
    happy: '开心',
    sad: '难过',
    concerned: '关切',
    encouraging: '鼓励',
    thoughtful: '思考',
    neutral: '平静',
    surprised: '惊讶',
    angry: '生气',
  };
  return names[type] || '平静';
}
