import { randomInt } from 'node:crypto';

/** The fixed 30-emoji set (see the design's "Emoji set"). */
export const EMOJI_SET = [
  '🍎',
  '🍌',
  '🍇',
  '🍉',
  '🍒',
  '🍋',
  '🥕',
  '🌽',
  '🍄',
  '🌵',
  '🌻',
  '🌙',
  '⭐',
  '🌞',
  '💧',
  '🧊',
  '🔥',
  '🌈',
  '⚡',
  '🎈',
  '🎁',
  '🎵',
  '🔔',
  '🔑',
  '⚓',
  '🚀',
  '🚲',
  '🐱',
  '🐶',
  '🐢',
] as const;
export const CODE_LENGTH = 20;

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
const strip = (s: string) => s.replace(/[\s️]/g, '');

/** 20 distinct emojis from the set in random order (Fisher-Yates with a CSPRNG). */
export function generateEmojiCode(): string[] {
  const pool: string[] = [...EMOJI_SET];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, CODE_LENGTH);
}

/** Splits pasted text into emojis, ignoring whitespace. Returns null unless it is a valid code. */
export function parseEmojiCode(input: string): string[] | null {
  const parts = Array.from(segmenter.segment(strip(input)), (s) => s.segment);
  if (parts.length !== CODE_LENGTH) return null;
  const set = new Set<string>(EMOJI_SET);
  if (!parts.every((p) => set.has(p))) return null;
  return new Set(parts).size === CODE_LENGTH ? parts : null;
}
