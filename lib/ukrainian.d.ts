/** Ukrainian Cyrillic to Latin by the 2010 national transliteration. */
export class UkrainianRomanizer {
  /**
   * @returns the romanization, or '' for empty input. A character with no rule is passed
   * through unchanged; ask `canRomanize` first to refuse such text.
   */
  static romanize(text: string | null | undefined): string;
  /** False when the text has no Cyrillic or carries a Russian letter (ы, ъ, э, ё). */
  static canRomanize(text: string | null | undefined): boolean;
}
export function romanize(text: string | null | undefined): string;
export function canRomanize(text: string | null | undefined): boolean;
export default UkrainianRomanizer;
