import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { VRM, VRMExpressionPresetName } from '@pixiv/three-vrm';
import { EmotionType } from '@/types/emotion';

// Map emotions to VRM expression presets (both VRM 0.x and 1.0 names)
export const EMOTION_TO_EXPRESSION: Record<EmotionType, string[]> = {
  happy: ['happy', 'joy', 'smile', 'Happy', 'Joy'],
  sad: ['sad', 'sorrow', 'Sad', 'Sorrow'],
  concerned: ['sad', 'sorrow', 'worried', 'Sad'], // 担心时显示轻微悲伤
  encouraging: ['happy', 'joy', 'smile', 'Happy'], // 鼓励时显示开心
  thoughtful: ['relaxed', 'neutral', 'Relaxed', 'Neutral'], // 思考时显示放松/认真
  neutral: ['neutral', 'Neutral', 'relaxed'],
  surprised: ['surprised', 'Surprised'],
  angry: ['angry', 'Angry'],
};

// All possible expression names to reset
const ALL_EXPRESSION_NAMES = [
  'happy', 'Happy', 'joy', 'Joy', 'smile',
  'angry', 'Angry',
  'sad', 'Sad', 'sorrow', 'Sorrow',
  'relaxed', 'Relaxed',
  'surprised', 'Surprised',
  'neutral', 'Neutral',
  'aa', 'ih', 'ou', 'ee', 'oh', // Lip sync presets
  'blink', 'blinkLeft', 'blinkRight',
];

// Emotion intensity affects expression weight
export interface ExpressionState {
  emotion: EmotionType;
  intensity: number; // 0-1
  targetWeight: number;
  currentWeight: number;
}

const TRANSITION_SPEED = 10; // Weight change per second (faster transition)

export function useExpressionController(
  vrmRef: React.MutableRefObject<VRM | null>,
  emotion: string = 'neutral'
) {
  const stateRef = useRef<ExpressionState>({
    emotion: 'neutral',
    intensity: 0.5,
    targetWeight: 0.5,
    currentWeight: 0,
  });
  const loggedRef = useRef(false);
  const availableExpressionsRef = useRef<string[]>([]);

  useEffect(() => {
    const emotionType = (emotion as EmotionType) || 'neutral';
    stateRef.current.emotion = emotionType;
    stateRef.current.targetWeight = getTargetWeight(emotionType);
    console.log('Expression controller: emotion set to', emotionType, 'weight:', stateRef.current.targetWeight);
  }, [emotion]);

  useFrame((_, delta) => {
    const vrm = vrmRef.current;
    if (!vrm?.expressionManager) {
      return;
    }

    // Log and cache available expressions once
    if (!loggedRef.current) {
      availableExpressionsRef.current = vrm.expressionManager.expressions?.map(e => e.expressionName) || [];
      console.log('VRM available expressions:', availableExpressionsRef.current);
      loggedRef.current = true;
    }

    const state = stateRef.current;

    // Smooth transition to target weight
    if (Math.abs(state.currentWeight - state.targetWeight) > 0.01) {
      const diff = state.targetWeight - state.currentWeight;
      const change = Math.sign(diff) * Math.min(Math.abs(diff), TRANSITION_SPEED * delta);
      state.currentWeight += change;
    } else {
      state.currentWeight = state.targetWeight;
    }

    // Reset all expressions first
    resetExpressions(vrm);

    // Apply current emotion expression with higher intensity
    const possibleExpressions = EMOTION_TO_EXPRESSION[state.emotion] || ['neutral'];
    const weight = Math.max(state.currentWeight, state.emotion !== 'neutral' ? 0.8 : 0);

    // Find the first available expression for this emotion
    let applied = false;
    for (const expressionName of possibleExpressions) {
      if (availableExpressionsRef.current.includes(expressionName)) {
        try {
          vrm.expressionManager?.setValue(expressionName as VRMExpressionPresetName, weight);
          applied = true;
          break; // Only apply one expression
        } catch {
          // Expression might not be settable
        }
      }
    }

    // If no expression was applied, try lowercase/uppercase variants
    if (!applied && state.emotion !== 'neutral') {
      for (const expr of availableExpressionsRef.current) {
        const lowerExpr = expr.toLowerCase();
        if (lowerExpr === 'happy' || lowerExpr === 'joy' || lowerExpr === 'smile') {
          if (state.emotion === 'happy' || state.emotion === 'encouraging') {
            vrm.expressionManager?.setValue(expr as VRMExpressionPresetName, weight);
            break;
          }
        }
        if (lowerExpr === 'sad' || lowerExpr === 'sorrow') {
          if (state.emotion === 'sad' || state.emotion === 'concerned') {
            vrm.expressionManager?.setValue(expr as VRMExpressionPresetName, weight);
            break;
          }
        }
      }
    }

    // Force update the expression manager
    vrm.expressionManager.update();
  });
}

function getTargetWeight(emotion: EmotionType): number {
  switch (emotion) {
    case 'happy':
      return 1.0; // 最大开心
    case 'sad':
      return 0.8;
    case 'surprised':
      return 1.0;
    case 'angry':
      return 0.7;
    case 'concerned':
      return 0.6;
    case 'encouraging':
      return 0.9; // 鼓励时很开心
    case 'thoughtful':
      return 0.6;
    default:
      return 0;
  }
}

function resetExpressions(vrm: VRM): void {
  if (!vrm.expressionManager) return;

  ALL_EXPRESSION_NAMES.forEach((name) => {
    try {
      vrm.expressionManager?.setValue(name as VRMExpressionPresetName, 0);
    } catch {
      // Ignore if expression doesn't exist
    }
  });
}

export function setExpression(
  vrm: VRM,
  expressionName: VRMExpressionPresetName,
  weight: number
): void {
  if (!vrm.expressionManager) return;
  vrm.expressionManager.setValue(expressionName, Math.max(0, Math.min(1, weight)));
}
