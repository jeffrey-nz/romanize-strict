/**
 * Korean in the Revised Romanization, AS IT IS SAID: the sound changes across syllables
 * inside a word applied, which is what the official system requires and what a learner
 * reading the romanization needs.
 *
 * WHY THE SOUND CHANGES MATTER. A romanizer that works one syllable block at a time
 * spells the Hangul instead of the word, and a learner repeats what it writes out loud:
 *
 *     word        block by block   as said
 *     물로        mulro         →  mullo           ㄹ + ㄹ is ll
 *     있나요       itnayo        →  innayo          a stop before ㄴ/ㅁ becomes nasal
 *     좋은        joheun        →  joeun           ㅎ before a vowel is silent
 *     어떻게       eotteotge     →  eotteoke        ㅎ + ㄱ is k
 *     같이        gati          →  gachi           ㄷ/ㅌ before 이 palatalise
 *     의사        euisa         →  uisa            ㅢ is ui
 *
 * This is a table and a dozen rules, with no judgement in it.
 *
 * WHAT IT APPLIES, within one eojeol (a space-separated word; RR romanizes each apart):
 *
 *   liaison           a final moves onto a following vowel        한국어 hangugeo, 읽어 ilgeo
 *   ㅎ                silent before a vowel, aspirates ㄱㄷㅈ, makes ㅅ ss, and is aspirated
 *                     by a stop before it                          좋아 joa, 좋다 jota, 좋습니다
 *                                                                  josseumnida, 축하 chuka
 *   palatalisation    ㄷ/ㅌ + 이 → ji/chi                             굳이 guji, 같이 gachi
 *   neutralisation    a final is k, t, p, n, l, m or ng              옷 ot, 부엌 bueok
 *   nasalisation      k/t/p before ㄴ/ㅁ → ng/n/m                     국물 gungmul, 합니다 hamnida
 *   ㄹ                ㄴ+ㄹ and ㄹ+ㄴ are ll; ㅁ/ㅇ+ㄹ is n; k/p+ㄹ is ng-n/m-n  신라 silla,
 *                                                                  종로 jongno, 국립 gungnip
 *
 * WHAT IT DOES NOT: tensification (RR does not write it: 학교 hakgyo), ㄴ-insertion in
 * compounds (꽃잎 kkonnip, which needs to know where the compound joins), or guessing
 * which words are nouns. Only the nouns listed below keep h after k/t/p.
 */

const S_BASE = 0xac00;

const INITIALS = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const VOWELS = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const FINALS = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const I_VOWEL = 20; // ㅣ

const ONSET = {
  ㄱ: 'g', ㄲ: 'kk', ㄴ: 'n', ㄷ: 'd', ㄸ: 'tt', ㄹ: 'r', ㅁ: 'm', ㅂ: 'b', ㅃ: 'pp', ㅅ: 's',
  ㅆ: 'ss', ㅇ: '', ㅈ: 'j', ㅉ: 'jj', ㅊ: 'ch', ㅋ: 'k', ㅌ: 't', ㅍ: 'p', ㅎ: 'h',
};
const CODA = { '': '', ㄱ: 'k', ㄴ: 'n', ㄷ: 't', ㄹ: 'l', ㅁ: 'm', ㅂ: 'p', ㅇ: 'ng' };

// A double final splits in two before a vowel: the first stays, the second moves on.
const SPLIT = {
  ㄳ: ['ㄱ', 'ㅅ'], ㄵ: ['ㄴ', 'ㅈ'], ㄶ: ['ㄴ', 'ㅎ'], ㄺ: ['ㄹ', 'ㄱ'], ㄻ: ['ㄹ', 'ㅁ'],
  ㄼ: ['ㄹ', 'ㅂ'], ㄽ: ['ㄹ', 'ㅅ'], ㄾ: ['ㄹ', 'ㅌ'], ㄿ: ['ㄹ', 'ㅍ'], ㅀ: ['ㄹ', 'ㅎ'], ㅄ: ['ㅂ', 'ㅅ'],
};
// Before a consonant (or at the end) only one of the two is said.
const REDUCE = {
  ㄳ: 'ㄱ', ㄵ: 'ㄴ', ㄶ: 'ㄴ', ㄺ: 'ㄱ', ㄻ: 'ㅁ', ㄼ: 'ㄹ', ㄽ: 'ㄹ', ㄾ: 'ㄹ', ㄿ: 'ㅂ', ㅀ: 'ㄹ', ㅄ: 'ㅂ',
};
// The seven sounds a final can have.
const NEUTRAL = {
  ㄱ: 'ㄱ', ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㄴ: 'ㄴ', ㄷ: 'ㄷ', ㅅ: 'ㄷ', ㅆ: 'ㄷ', ㅈ: 'ㄷ', ㅊ: 'ㄷ', ㅌ: 'ㄷ',
  ㅎ: 'ㄷ', ㄹ: 'ㄹ', ㅁ: 'ㅁ', ㅂ: 'ㅂ', ㅍ: 'ㅂ', ㅇ: 'ㅇ',
};
const ASPIRATE = { ㄱ: 'ㅋ', ㄷ: 'ㅌ', ㅈ: 'ㅊ', ㅂ: 'ㅍ' };
const NASAL = { ㄱ: 'ㅇ', ㄷ: 'ㄴ', ㅂ: 'ㅁ' };

// Compatibility jamo standing alone — grammar notation such as -(으)ㄹ게요 — read as the
// sound they add.
const JAMO = {
  ㄱ: 'g', ㄲ: 'kk', ㄴ: 'n', ㄷ: 'd', ㄸ: 'tt', ㄹ: 'l', ㅁ: 'm', ㅂ: 'b', ㅃ: 'pp', ㅅ: 's',
  ㅆ: 'ss', ㅇ: 'ng', ㅈ: 'j', ㅉ: 'jj', ㅊ: 'ch', ㅋ: 'k', ㅌ: 't', ㅍ: 'p', ㅎ: 'h',
  ㅏ: 'a', ㅐ: 'ae', ㅑ: 'ya', ㅒ: 'yae', ㅓ: 'eo', ㅔ: 'e', ㅕ: 'yeo', ㅖ: 'ye', ㅗ: 'o', ㅘ: 'wa',
  ㅙ: 'wae', ㅚ: 'oe', ㅛ: 'yo', ㅜ: 'u', ㅝ: 'wo', ㅞ: 'we', ㅟ: 'wi', ㅠ: 'yu', ㅡ: 'eu', ㅢ: 'ui', ㅣ: 'i',
};

const HANGUL_RE = /[가-힣ㄱ-ㆎ]/;

// Match whole runs only: a similar verb must still aspirate (잡혀 japyeo).
const NOUNS_KEEPING_H = {
  // National Institute of Korean Language, Romanization of Korean, 3(1) and 3(6):
  // https://www.korean.go.kr/front_eng/roman/roman_01.do
  묵호: 'mukho', 집현전: 'jiphyeonjeon', 오죽헌: 'ojukheon',
  // Korea Tourism Organization, Bukhansan National Park:
  // https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?menuSn=351&vcontsId=81546
  북한산: 'bukhansan',
};

function decompose(ch) {
  const code = ch.codePointAt(0) - S_BASE;
  return {
    initial: INITIALS[Math.floor(code / 588)],
    vowel: Math.floor((code % 588) / 28),
    final: FINALS[code % 28],
  };
}

/**
 * The sound change where one syllable's final meets the next one's initial.
 * @returns {[string, string, boolean]} the final as said (a key of CODA), the next initial
 *          as said (a key of ONSET), and whether that initial is an ㄹ heard as l.
 */
function junction(final, initial, nextVowel) {
  let fin = final;
  let ini = initial;

  // ── the next syllable opens with a vowel: liaison
  if (ini === 'ㅇ') {
    if (fin === '' || fin === 'ㅇ') return [fin, 'ㅇ', false];
    if (fin === 'ㅎ') return ['', 'ㅇ', false];
    if (SPLIT[fin]) {
      const [stay, move] = SPLIT[fin];
      if (move === 'ㅎ') return ['', stay, false]; // the ㅎ is silent: 않아 ana, 싫어 sireo
      return [stay, palatal(move, nextVowel), false];
    }
    return ['', palatal(fin, nextVowel), false];
  }

  // ── ㅎ on either side of a stop aspirates it
  if (ini === 'ㅎ') {
    const base = REDUCE[fin] && fin !== 'ㄶ' && fin !== 'ㅀ' ? fin : null;
    const stay = base ? SPLIT[fin][0] : '';
    const stop = base ? NEUTRAL[SPLIT[fin][1]] || REDUCE[fin] : NEUTRAL[fin];
    if (fin === 'ㅈ' || fin === 'ㅊ') return [stay, 'ㅊ', false];
    if (stop === 'ㄷ') return [stay, nextVowel === I_VOWEL ? 'ㅊ' : 'ㅌ', false];
    if (stop === 'ㄱ' || stop === 'ㅂ') return [base ? stay : '', ASPIRATE[stop], false];
  }
  if (fin === 'ㅎ' || fin === 'ㄶ' || fin === 'ㅀ') {
    const stay = fin === 'ㅎ' ? '' : SPLIT[fin][0];
    if (ASPIRATE[ini] && ini !== 'ㅂ') return [stay, ASPIRATE[ini], false];
    if (ini === 'ㅅ') return [stay, 'ㅆ', false];
    if (ini === 'ㄴ') fin = stay === '' ? 'ㄴ' : stay; // 놓는 nonneun, 않는 anneun, 싫니 → ㄹ + ㄴ
    else fin = stay || 'ㄷ';
  }

  // ── a double final keeps one sound; ㄺ before ㄱ keeps the ㄹ (읽고 ilgo)
  if (fin === 'ㄺ' && ini === 'ㄱ') fin = 'ㄹ';
  else if (REDUCE[fin]) fin = REDUCE[fin];
  fin = NEUTRAL[fin] || fin;

  // ── ㄹ
  if (ini === 'ㄹ') {
    if (fin === 'ㄹ' || fin === 'ㄴ') return ['ㄹ', 'ㄹ', true]; // 물로 mullo, 신라 silla
    if (fin === 'ㅁ' || fin === 'ㅇ') return [fin, 'ㄴ', false]; // 종로 jongno
    if (NASAL[fin]) return [NASAL[fin], 'ㄴ', false]; // 국립 gungnip, 협력 hyeomnyeok
  }
  if (fin === 'ㄹ' && ini === 'ㄴ') return ['ㄹ', 'ㄹ', true]; // 설날 seollal

  // ── a stop before a nasal becomes nasal
  if ((ini === 'ㄴ' || ini === 'ㅁ') && NASAL[fin]) return [NASAL[fin], ini, false];

  return [fin, ini, false];
}

/** ㄷ/ㅌ moving onto 이 are said ㅈ/ㅊ: 굳이 guji, 같이 gachi. */
function palatal(consonant, nextVowel) {
  if (nextVowel !== I_VOWEL) return consonant;
  if (consonant === 'ㄷ') return 'ㅈ';
  if (consonant === 'ㅌ') return 'ㅊ';
  return consonant;
}

/** One run of Hangul syllables, as said. */
function romanizeRun(run) {
  if (NOUNS_KEEPING_H[run]) return NOUNS_KEEPING_H[run];
  const syllables = Array.from(run).map(decompose);
  const onsets = syllables.map((s) => ONSET[s.initial]);
  const codas = syllables.map(() => '');

  for (let i = 0; i < syllables.length; i += 1) {
    const s = syllables[i];
    const next = syllables[i + 1];
    if (!next) {
      const fin = NEUTRAL[REDUCE[s.final] || s.final] || s.final;
      codas[i] = CODA[fin] ?? '';
      break;
    }
    const [fin, ini, liquid] = junction(s.final, next.initial, next.vowel);
    codas[i] = CODA[fin] ?? '';
    onsets[i + 1] = liquid ? 'l' : ONSET[ini];
  }

  return syllables.map((s, i) => onsets[i] + VOWELS[s.vowel] + codas[i]).join('');
}

class KoreanRomanizer {
  /**
   * @returns {string|null} the romanization, with anything that is not Hangul (spaces,
   *          punctuation, digits, Latin) kept as it is; null when there is no Hangul, or
   *          when Hanja is left that it cannot read.
   */
  static romanize(text) {
    if (!text || !HANGUL_RE.test(text)) return null;
    // A HANJA GLOSS IN BRACKETS IS NOT SAID. Dictionary headwords often write it inline —
    // 구제(救濟)하다, 국민(國民) — and passing it through would give "guje(救濟)hada", a
    // reading with Hanja in it. Dropped, the word joins up and is read whole: gujehada.
    // Hanja anywhere else cannot be read from the spelling, so that is refused.
    const plain = String(text).normalize('NFC').replace(/\s*[(（][\p{Script=Han}\s,·]+[)）]/gu, '');
    if (/\p{Script=Han}/u.test(plain)) return null;
    const out = plain.replace(/[가-힣]+/g, (run) => romanizeRun(run));
    const roman = out.replace(/[ㄱ-ㆎ]/g, (j) => JAMO[j] ?? j);
    // What is left in Hangul is what this cannot read — archaic letters (ᄒᆞ, ㅿ), a
    // double final standing alone (ㄳ) — and half a reading in two scripts is not one.
    return /\p{Script=Hangul}/u.test(roman) ? null : roman;
  }
}

/** Korean Hangul in the Revised Romanization, as said; null when it cannot be read. */
const romanize = (text) => KoreanRomanizer.romanize(text);

export { KoreanRomanizer, romanize };
export default KoreanRomanizer;
