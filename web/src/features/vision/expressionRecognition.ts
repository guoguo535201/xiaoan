import * as faceapi from 'face-api.js';
import { FACE_DETECTION_OPTIONS, areModelsLoaded } from './faceApiLoader';

export type FaceExpression =
  | 'neutral'
  | 'happy'
  | 'sad'
  | 'angry'
  | 'fearful'
  | 'disgusted'
  | 'surprised';

export interface ExpressionResult {
  expression: FaceExpression;
  confidence: number;
  allExpressions: Record<FaceExpression, number>;
}

export async function detectExpression(
  input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement
): Promise<ExpressionResult | null> {
  if (!areModelsLoaded()) {
    return null;
  }

  try {
    const detection = await faceapi
      .detectSingleFace(input, FACE_DETECTION_OPTIONS)
      .withFaceExpressions();

    if (!detection) {
      return null;
    }

    const expressions = detection.expressions;

    // Find dominant expression
    let maxExpression: FaceExpression = 'neutral';
    let maxConfidence = 0;

    const expressionMap: Record<string, FaceExpression> = {
      neutral: 'neutral',
      happy: 'happy',
      sad: 'sad',
      angry: 'angry',
      fearful: 'fearful',
      disgusted: 'disgusted',
      surprised: 'surprised',
    };

    for (const [key, value] of Object.entries(expressions)) {
      if (value > maxConfidence && key in expressionMap) {
        maxConfidence = value;
        maxExpression = expressionMap[key];
      }
    }

    return {
      expression: maxExpression,
      confidence: maxConfidence,
      allExpressions: {
        neutral: expressions.neutral,
        happy: expressions.happy,
        sad: expressions.sad,
        angry: expressions.angry,
        fearful: expressions.fearful,
        disgusted: expressions.disgusted,
        surprised: expressions.surprised,
      },
    };
  } catch (error) {
    console.error('Expression detection error:', error);
    return null;
  }
}

export function expressionToContextString(result: ExpressionResult): string {
  const translations: Record<FaceExpression, string> = {
    neutral: '平静',
    happy: '开心',
    sad: '难过',
    angry: '生气',
    fearful: '担忧',
    disgusted: '不适',
    surprised: '惊讶',
  };

  const expression = translations[result.expression];
  const confidencePercent = Math.round(result.confidence * 100);

  if (confidencePercent < 50) {
    return ''; // Low confidence, don't include
  }

  return `用户当前表情看起来${expression}`;
}
