import {
  analyzeEmotionByRules,
  combineEmotions,
} from '@/features/emotion-engine/rules';
import { Emotion } from '@/types/emotion';

describe('Emotion Rules', () => {
  describe('analyzeEmotionByRules', () => {
    it('should detect happy emotion from keywords', () => {
      const result = analyzeEmotionByRules('太好了！这是个好消息！');
      expect(result.type).toBe('happy');
    });

    it('should detect sad emotion from keywords', () => {
      const result = analyzeEmotionByRules('很抱歉，这个消息令人难过。');
      expect(result.type).toBe('sad');
    });

    it('should detect concerned emotion from keywords', () => {
      const result = analyzeEmotionByRules('我很担心您的情况，请注意休息。');
      expect(result.type).toBe('concerned');
    });

    it('should detect encouraging emotion from keywords', () => {
      const result = analyzeEmotionByRules('加油！相信你一定能行！');
      expect(result.type).toBe('encouraging');
    });

    it('should detect thoughtful emotion from keywords', () => {
      const result = analyzeEmotionByRules('让我想想，从这个角度分析一下。');
      expect(result.type).toBe('thoughtful');
    });

    it('should detect surprised emotion from keywords', () => {
      const result = analyzeEmotionByRules('哇！没想到竟然这么好！');
      expect(result.type).toBe('surprised');
    });

    it('should return neutral for text without keywords', () => {
      const result = analyzeEmotionByRules('今天我去商店了。');
      expect(result.type).toBe('neutral');
    });

    it('should detect high intensity from modifiers', () => {
      const result = analyzeEmotionByRules('非常高兴见到你！');
      expect(result.intensity).toBe('high');
    });

    it('should detect high intensity from exclamation marks', () => {
      const result = analyzeEmotionByRules('太好了！！开心！！');
      expect(result.intensity).toBe('high');
    });

    it('should detect low intensity from modifiers', () => {
      const result = analyzeEmotionByRules('有点担心你的情况。');
      expect(result.intensity).toBe('low');
    });

    it('should default to medium intensity', () => {
      const result = analyzeEmotionByRules('开心');
      expect(result.intensity).toBe('medium');
    });

    it('should have confidence value between 0 and 1', () => {
      const result = analyzeEmotionByRules('太好了！很高兴！开心！');
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });
  });

  describe('combineEmotions', () => {
    it('should use tag emotion when confidence is high', () => {
      const tagEmotion: Emotion = {
        type: 'happy',
        intensity: 'high',
        confidence: 0.95,
      };
      const ruleEmotion: Emotion = {
        type: 'sad',
        intensity: 'medium',
        confidence: 0.6,
      };

      const result = combineEmotions(tagEmotion, ruleEmotion);
      expect(result.type).toBe('happy');
      expect(result.intensity).toBe('high');
    });

    it('should blend emotions when tag confidence is moderate', () => {
      const tagEmotion: Emotion = {
        type: 'happy',
        intensity: 'low',
        confidence: 0.7,
      };
      const ruleEmotion: Emotion = {
        type: 'sad',
        intensity: 'high',
        confidence: 0.6,
      };

      const result = combineEmotions(tagEmotion, ruleEmotion);
      expect(result.type).toBe('happy');
      expect(result.intensity).toBe('high'); // Uses rule intensity
      expect(result.confidence).toBeCloseTo(0.65); // Average of confidences
    });

    it('should use rule emotion when no tag provided', () => {
      const ruleEmotion: Emotion = {
        type: 'concerned',
        intensity: 'medium',
        confidence: 0.5,
      };

      const result = combineEmotions(null, ruleEmotion);
      expect(result).toEqual(ruleEmotion);
    });
  });
});
