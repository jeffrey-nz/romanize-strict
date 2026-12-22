/** A language code that starts with "ar" or "he". Any other code throws. */
export type VowelMarkLanguage = string;

export interface Cluster {
  /** One base character: a letter, a space, a punctuation mark. */
  base: string;
  /** The vowel marks that follow it, in order; '' when there are none. */
  marks: string;
}

export interface VowelledWord {
  /** The word as the original line writes it. */
  text: string;
  /** The same word as the vowelled line writes it. */
  vowelled: string;
  /** Code-unit offset of the word in the NFC-normalised original. */
  index: number;
}

/** NFC-normalise, and for Hebrew remove cantillation marks. */
export function clean(lang: VowelMarkLanguage, text: string | null | undefined): string;
/** Cut text into base characters with the vowel marks that follow each. */
export function clusters(lang: VowelMarkLanguage, text: string): Cluster[];
/** The text with its vowel marks removed. */
export function strip(lang: VowelMarkLanguage, text: string | null | undefined): string;
/** Does the text carry any vowel mark at all? */
export function hasMarks(lang: VowelMarkLanguage, text: string | null | undefined): boolean;
/** Do at least half the word's letters carry a mark? */
export function wellVowelled(lang: VowelMarkLanguage, word: string): boolean;
/**
 * Why `vowelled` is not `original` with vowel marks added, or null when it is. The message
 * names the first difference.
 */
export function mismatch(lang: VowelMarkLanguage, original: string, vowelled: unknown): string | null;
/**
 * The words of `original` paired with their vowelled spelling, for a line that passed
 * `mismatch`. Empty when the two lines differ in length.
 */
export function words(lang: VowelMarkLanguage, original: string, vowelled: string): VowelledWord[];
/** The mark and letter patterns for a language. Throws for a language without vowel marks. */
export function scriptOf(lang: VowelMarkLanguage): { mark: RegExp; letter: RegExp };
