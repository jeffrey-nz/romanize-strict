export interface ArabicOptions {
  /**
   * Reproduce an earlier, simpler rule set (tāʾ marbūṭa always "h", no lookup of the name
   * of God, no relative-pronoun or hamzat al-waṣl rules). Only for recognising readings
   * that rule set wrote.
   */
  legacy?: boolean;
}

/** Fully vowelled Arabic to Latin. Unvowelled Arabic is refused. */
export class ArabicRomanizer {
  /**
   * @returns the romanization, or null when the text is not Arabic, when any word carries
   * no short vowels, or when it romanizes to nothing.
   */
  static romanize(text: string | null | undefined, options?: ArabicOptions): string | null;
  /** Does this word carry the short vowels that make it transliterable? */
  static isVocalised(word: string): boolean;
}
export function romanize(text: string | null | undefined, options?: ArabicOptions): string | null;
export function isVocalised(word: string): boolean;
export default ArabicRomanizer;
