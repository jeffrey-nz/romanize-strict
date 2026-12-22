import { KoreanRomanizer } from './lib/korean.js';
import { ArabicRomanizer } from './lib/arabic.js';
import { HebrewRomanizer } from './lib/hebrew.js';
import { RussianRomanizer } from './lib/russian.js';
import { UkrainianRomanizer } from './lib/ukrainian.js';

/** The language codes `romanize` accepts. */
export type Language = 'ko' | 'ar' | 'he' | 'ru' | 'uk';

/** The language codes `romanize` accepts: ko, ar, he, ru, uk. */
export const languages: readonly Language[];

/**
 * Romanize `text` by the rules of `lang`.
 *
 * @param text the text to romanize
 * @param lang ko, ar, he, ru or uk. Case and a region are ignored ("ko-KR").
 * @returns the romanization, or null when the text does not carry what the language's
 * rules need: no text or none of the language's script; unvowelled Arabic; unpointed
 * Hebrew; Hanja or unreadable Hangul in Korean; a Ukrainian letter in Russian; a Russian
 * letter in Ukrainian.
 * @throws Error when `lang` is not a known language code
 */
export function romanize(text: string | null | undefined, lang: Language | (string & {})): string | null;

export {
  KoreanRomanizer,
  ArabicRomanizer,
  HebrewRomanizer,
  RussianRomanizer,
  UkrainianRomanizer,
};
