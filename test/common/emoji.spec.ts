import { describe, expect, it } from 'vitest';
import { CODE_LENGTH, EMOJI_SET, generateEmojiCode, parseEmojiCode } from '../../src/common/auth/emoji.js';

describe('emoji code', () => {
  it('has a 30-emoji set', () => expect(new Set(EMOJI_SET).size).toBe(30));
  it('generates 20 distinct emojis from the set', () => {
    for (let i = 0; i < 50; i++) {
      const c = generateEmojiCode();
      expect(c).toHaveLength(CODE_LENGTH);
      expect(new Set(c).size).toBe(CODE_LENGTH);
      expect(c.every((e) => (EMOJI_SET as readonly string[]).includes(e))).toBe(true);
    }
  });
  it('parses a code and ignores whitespace', () => {
    const c = generateEmojiCode();
    expect(parseEmojiCode(c.join(' \n'))).toEqual(c);
  });
  it('rejects short, repeated and foreign emojis', () => {
    expect(parseEmojiCode('🍎🍌')).toBeNull();
    expect(parseEmojiCode('🍎'.repeat(20))).toBeNull();
    expect(parseEmojiCode(generateEmojiCode().slice(0, 19).join('') + '😀')).toBeNull();
  });
});
