import { create } from 'zustand';
import { EmotionType, Emotion } from '@/types/emotion';
import { parseEmotionFromText } from './parser';
import { analyzeEmotionByRules, combineEmotions } from './rules';

interface EmotionState {
  // Current emotion
  currentEmotion: Emotion;
  previousEmotion: Emotion;

  // Emotion history for analytics
  emotionHistory: Array<{
    emotion: Emotion;
    timestamp: number;
    source: 'tag' | 'rule' | 'user';
  }>;

  // Actions
  analyzeText: (text: string) => Emotion;
  setCurrentEmotion: (emotion: Emotion) => void;
  setUserExpression: (expression: EmotionType) => void;
  clearHistory: () => void;
}

const DEFAULT_EMOTION: Emotion = {
  type: 'neutral',
  intensity: 'medium',
  confidence: 1.0,
};

export const useEmotionStore = create<EmotionState>((set) => ({
  currentEmotion: DEFAULT_EMOTION,
  previousEmotion: DEFAULT_EMOTION,
  emotionHistory: [],

  analyzeText: (text: string) => {
    // First try to parse emotion tag
    const parsed = parseEmotionFromText(text);

    // Then analyze by rules
    const ruleEmotion = analyzeEmotionByRules(text);

    // Combine both results
    const finalEmotion =
      parsed.emotion.confidence > 0.8
        ? parsed.emotion
        : combineEmotions(parsed.emotion, ruleEmotion);

    // Update state
    set((state) => ({
      previousEmotion: state.currentEmotion,
      currentEmotion: finalEmotion,
      emotionHistory: [
        ...state.emotionHistory.slice(-50), // Keep last 50
        {
          emotion: finalEmotion,
          timestamp: Date.now(),
          source: parsed.emotion.confidence > 0.8 ? 'tag' : 'rule',
        },
      ],
    }));

    return finalEmotion;
  },

  setCurrentEmotion: (emotion: Emotion) => {
    set((state) => ({
      previousEmotion: state.currentEmotion,
      currentEmotion: emotion,
    }));
  },

  setUserExpression: (expression: EmotionType) => {
    const emotion: Emotion = {
      type: expression,
      intensity: 'medium',
      confidence: 0.9,
    };

    set((state) => ({
      emotionHistory: [
        ...state.emotionHistory.slice(-50),
        {
          emotion,
          timestamp: Date.now(),
          source: 'user',
        },
      ],
    }));
  },

  clearHistory: () => {
    set({
      currentEmotion: DEFAULT_EMOTION,
      previousEmotion: DEFAULT_EMOTION,
      emotionHistory: [],
    });
  },
}));

// Export for use in prompts
export const EMOTION_PROMPT_INSTRUCTION = `
在回复开头使用情感标签来表达你的情绪状态，帮助3D头像展示相应的表情。

可用的情感标签：
- [happy] - 开心、积极的时刻
- [sad] - 表达遗憾或同情
- [concerned] - 表示担忧或关心
- [encouraging] - 鼓励和支持用户
- [thoughtful] - 认真思考问题
- [neutral] - 平静客观地陈述

示例：
用户：我今天感觉好多了！
助手：[happy] 太好了！听到你感觉好转我真的很高兴...
`;
