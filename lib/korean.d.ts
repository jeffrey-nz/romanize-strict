/** Korean Hangul in the Revised Romanization, as said: sound changes inside a word applied. */
export class KoreanRomanizer {
  /**
   * @returns the romanization, with anything that is not Hangul kept as it is; null when
   * there is no Hangul, when Hanja is left outside a bracketed gloss, or when Hangul is
   * left that the rules cannot read (archaic letters, a double final standing alone).
   */
  static romanize(text: string | null | undefined): string | null;
}
export function romanize(text: string | null | undefined): string | null;
export default KoreanRomanizer;
