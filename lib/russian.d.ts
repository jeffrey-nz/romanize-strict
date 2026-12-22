/** Russian Cyrillic to Latin by BGN/PCGN without diacritics, keeping stress marks. */
export class RussianRomanizer {
  /**
   * @returns the romanization, or null when the text has no Cyrillic, carries a Ukrainian
   * letter (і, ї, є, ґ), or comes back unchanged.
   */
  static romanize(text: string | null | undefined): string | null;
  /** Is this text Russian Cyrillic that can be transliterated in full? */
  static canRomanize(text: string | null | undefined): boolean;
}
export function romanize(text: string | null | undefined): string | null;
export function canRomanize(text: string | null | undefined): boolean;
export default RussianRomanizer;
