import {
  parseEmotionFromText,
  extractEmotionTag,
  removeEmotionTags,
} from '@/features/emotion-engine/parser';

describe('Emotion Parser', () => {
  describe('parseEmotionFromText', () => {
    it('should parse happy emotion tag', () => {
      const result = parseEmotionFromText('[happy] 太好了，你今天感觉不错！');
      expect(result.emotion.type).toBe('happy');
      expect(result.cleanText).toBe('太好了，你今天感觉不错！');
    });

    it('should parse sad emotion tag', () => {
      const result = parseEmotionFromText('[sad] 很遗憾听到这个消息。');
      expect(result.emotion.type).toBe('sad');
      expect(result.cleanText).toBe('很遗憾听到这个消息。');
    });

    it('should parse concerned emotion tag', () => {
      const result = parseEmotionFromText('[concerned] 您需要注意休息。');
      expect(result.emotion.type).toBe('concerned');
      expect(result.cleanText).toBe('您需要注意休息。');
    });

    it('should parse encouraging emotion tag', () => {
      const result = parseEmotionFromText('[encouraging] 加油，你一定可以的！');
      expect(result.emotion.type).toBe('encouraging');
      expect(result.cleanText).toBe('加油，你一定可以的！');
    });

    it('should parse thoughtful emotion tag', () => {
      const result = parseEmotionFromText('[thoughtful] 让我想想这个问题。');
      expect(result.emotion.type).toBe('thoughtful');
      expect(result.cleanText).toBe('让我想想这个问题。');
    });

    it('should return neutral for text without emotion tag', () => {
      const result = parseEmotionFromText('这是一段普通的文字。');
      expect(result.emotion.type).toBe('neutral');
      expect(result.emotion.confidence).toBe(0.5);
      expect(result.cleanText).toBe('这是一段普通的文字。');
    });

    it('should handle empty string', () => {
      const result = parseEmotionFromText('');
      expect(result.emotion.type).toBe('neutral');
      expect(result.cleanText).toBe('');
    });

    it('should have high confidence for tagged emotions', () => {
      const result = parseEmotionFromText('[happy] 很高兴见到你！');
      expect(result.emotion.confidence).toBe(1.0);
    });
  });

  describe('extractEmotionTag', () => {
    it('should extract happy emotion', () => {
      expect(extractEmotionTag('[happy] Hello')).toBe('happy');
    });

    it('should extract very_happy as happy', () => {
      expect(extractEmotionTag('[very_happy] Great!')).toBe('happy');
    });

    it('should extract sad emotion', () => {
      expect(extractEmotionTag('[sad] Sorry')).toBe('sad');
    });

    it('should return null for invalid tag', () => {
      expect(extractEmotionTag('[invalid] Test')).toBeNull();
    });

    it('should return null for text without tag', () => {
      expect(extractEmotionTag('No tag here')).toBeNull();
    });

    it('should be case insensitive', () => {
      expect(extractEmotionTag('[HAPPY] Test')).toBe('happy');
    });
  });

  describe('removeEmotionTags', () => {
    it('should remove single emotion tag', () => {
      expect(removeEmotionTags('[happy] Hello')).toBe('Hello');
    });

    it('should handle text without tags', () => {
      expect(removeEmotionTags('No tags here')).toBe('No tags here');
    });

    it('should handle multiple tags at start', () => {
      expect(removeEmotionTags('[happy] [sad] Text')).toBe('[sad] Text');
    });

    it('should preserve tags in middle of text', () => {
      expect(removeEmotionTags('Hello [happy] World')).toBe('Hello [happy] World');
    });

    it('should trim whitespace after removal', () => {
      expect(removeEmotionTags('[happy]   Lots of spaces')).toBe('Lots of spaces');
    });
  });
});
