/** Fully pointed Hebrew to Latin, Israeli pronunciation. Unpointed Hebrew is refused. */
export class HebrewRomanizer {
  /**
   * @returns the romanization, or null when the text is not Hebrew, when any word is not
   * pointed, or when it romanizes to nothing.
   */
  static romanize(text: string | null | undefined): string | null;
  /** Is this text pointed Hebrew that can be read off the page? */
  static canRomanize(text: string | null | undefined): boolean;
}
export function romanize(text: string | null | undefined): string | null;
export function canRomanize(text: string | null | undefined): boolean;
export default HebrewRomanizer;
