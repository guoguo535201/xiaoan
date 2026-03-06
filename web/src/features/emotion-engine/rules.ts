import { EmotionType, Emotion, EmotionIntensity } from '@/types/emotion';

// Keyword patterns for emotion detection
const EMOTION_PATTERNS: Record<EmotionType, string[]> = {
  happy: [
    '太好了', '很高兴', '开心', '棒', '好消息', '恭喜',
    '不错', '真好', '很好', '太棒了', '很开心',
  ],
  sad: [
    '难过', '伤心', '可惜', '遗憾', '抱歉', '不好意思',
    '很遗憾', '很抱歉', '令人难过',
  ],
  concerned: [
    '担心', '需要注意', '要小心', '关心', '担忧',
    '建议就医', '请注意', '需要关注',
  ],
  encouraging: [
    '加油', '你可以', '相信', '坚持', '勇敢',
    '一定能', '没问题', '很棒', '继续努力',
  ],
  thoughtful: [
    '让我想想', '思考', '分析', '根据', '考虑',
    '这个问题', '从这个角度',
  ],
  surprised: [
    '哇', '没想到', '竟然', '这么', '居然',
  ],
  angry: [
    '生气', '愤怒', '不可以', '绝对不行',
  ],
  neutral: [],
};

// Intensity modifiers
const HIGH_INTENSITY_MODIFIERS = ['非常', '特别', '极其', '太', '真的很'];
const LOW_INTENSITY_MODIFIERS = ['有点', '稍微', '略微', '可能'];

export function analyzeEmotionByRules(text: string): Emotion {
  const lowerText = text.toLowerCase();

  // Check each emotion pattern
  let detectedEmotion: EmotionType = 'neutral';
  let maxScore = 0;

  for (const [emotion, patterns] of Object.entries(EMOTION_PATTERNS)) {
    const score = patterns.reduce((count, pattern) => {
      return count + (lowerText.includes(pattern) ? 1 : 0);
    }, 0);

    if (score > maxScore) {
      maxScore = score;
      detectedEmotion = emotion as EmotionType;
    }
  }

  // Determine intensity
  const intensity = detectIntensity(lowerText);

  // Calculate confidence based on matches
  const confidence = Math.min(0.9, 0.3 + maxScore * 0.15);

  return {
    type: detectedEmotion,
    intensity,
    confidence,
  };
}

function detectIntensity(text: string): EmotionIntensity {
  for (const modifier of HIGH_INTENSITY_MODIFIERS) {
    if (text.includes(modifier)) return 'high';
  }

  for (const modifier of LOW_INTENSITY_MODIFIERS) {
    if (text.includes(modifier)) return 'low';
  }

  // Check for exclamation marks as intensity indicator
  const exclamationCount = (text.match(/[！!]/g) || []).length;
  if (exclamationCount >= 2) return 'high';

  return 'medium';
}

export function combineEmotions(
  tagEmotion: Emotion | null,
  ruleEmotion: Emotion
): Emotion {
  // If we have a tag emotion with high confidence, use it
  if (tagEmotion && tagEmotion.confidence > 0.8) {
    return tagEmotion;
  }

  // If tag exists but with lower confidence, blend
  if (tagEmotion) {
    return {
      type: tagEmotion.type,
      intensity: ruleEmotion.intensity, // Use rule-based intensity
      confidence: (tagEmotion.confidence + ruleEmotion.confidence) / 2,
    };
  }

  return ruleEmotion;
}
