# romanize-strict

**A romaniser that cannot know the reading should say so, not make one up.**

Arabic and Hebrew are normally written without their vowels. A romaniser that
substitutes letter for letter turns the Arabic word for "book", كتاب, into `ktab`, and
the reader has no way to tell that from a real reading. The word is *kitāb* when it means
"book" and *kutub* when it means "books", and nothing on the page says which.

`romanize-strict` is a set of rule-based romanisers for five languages. Each one reads
only what is written. When the text lacks what the rules need, the answer is `null`.

```js
import { romanize } from 'romanize-strict';

romanize('كتاب', 'ar');      // null      unvowelled: kitāb or kutub?
romanize('كِتَاب', 'ar');    // 'kitāb'
romanize('كُتُب', 'ar');     // 'kutub'

romanize('ספר', 'he');       // null      unpointed: sefer or safar?
romanize('סֵפֶר', 'he');     // 'sefer'
romanize('סָפַר', 'he');     // 'safar'
```

A phrase is all or nothing. One unvowelled word in a sentence refuses the whole
sentence, because half a romanised line reads as though the other words have no reading.

It is written for language-learning apps, flashcard and Anki tooling, and anything else
that shows a romanisation beside the original text to someone who will repeat it out
loud. No dependencies. Node 18+. ES modules.

```
npm install romanize-strict
```

## Languages

| Code | Language | What it follows | What the input must have | When there is no reading |
|---|---|---|---|---|
| `ko` | Korean | Revised Romanization, with the sound changes inside a word applied | Hangul | `null` for no Hangul, Hanja outside a bracketed gloss, or archaic letters |
| `ar` | Arabic | Scholarly transliteration with diacritics (ā ī ū, ṣ ḍ ṭ ẓ ḥ, ʾ ʿ) | **Every word fully vowelled** (tashkīl) | `null` |
| `he` | Hebrew | Israeli pronunciation, no diacritics | **Every word pointed** (niqqud) | `null` |
| `ru` | Russian | BGN/PCGN without diacritics; stress marks are kept | Russian Cyrillic; a combining acute for stress if you have it | `null` for no Cyrillic or a Ukrainian letter |
| `uk` | Ukrainian | National transliteration, Cabinet of Ministers resolution 55 of 2010 | Ukrainian Cyrillic | `null` for no Cyrillic or a Russian letter |

The last column describes the root `romanize(text, lang)`. The Ukrainian module by
itself behaves slightly differently: see [The API](#the-api).

## Examples

Every line of output below was produced by running the code.

### Korean

The Revised Romanization spells a word as it is said, so the sound changes between
syllables are applied: liaison, the behaviour of ㅎ, palatalisation, neutralised finals,
nasalisation and the ㄹ rules.

```js
romanize('한국어를 좋아합니다', 'ko');   // 'hangugeoreul joahamnida'
romanize('같이 읽어요', 'ko');          // 'gachi ilgeoyo'
romanize('국민(國民)', 'ko');           // 'gungmin'   a bracketed Hanja gloss is dropped
romanize('한國', 'ko');                // null        Hanja cannot be read from the spelling
```

A romaniser that works one syllable block at a time spells the Hangul instead of the
word. For comparison, `aromanize` 0.1.5 gives the middle column here:

| Word | Block by block | romanize-strict | Rule |
|---|---|---|---|
| 물로 | mulro | mullo | ㄹ + ㄹ is ll |
| 있나요 | itnayo | innayo | a stop before ㄴ becomes n |
| 좋은 | joheun | joeun | ㅎ before a vowel is silent |
| 어떻게 | eotteotge | eotteoke | ㅎ + ㄱ is k |
| 같이 | gati | gachi | ㅌ before 이 is ch |
| 의사 | euisa | uisa | ㅢ is ui |

### Arabic

```js
romanize('السَّلَامُ عَلَيْكُم', 'ar');           // 'as-salāmu ʿalaykum'
romanize('أَيْنَ مَحَطَّةُ الْقِطَارِ؟', 'ar');    // 'ʾayna maḥaṭṭatu al-qiṭāri?'
romanize('السلام عليكم', 'ar');                 // null
```

Handled: the article with sun and moon letters (`as-salāmu`, `al-qamar`), shadda, long
vowels and the diphthongs ay and aw, tanwīn and the silent alif after it, hamza on any
seat, tāʾ marbūṭa (`h` in pause, `t` when it carries a vowel), hamzat al-waṣl after a
one-letter prefix (`wal-kitābu`, `bish-shamsi`), the name of God in its usual spellings,
and Arabic punctuation.

### Hebrew

```js
romanize('שָׁלוֹם, מַה שְּׁלוֹמְךָ?', 'he');   // 'shalom, ma shlomkha?'
romanize('תּוֹדָה רַבָּה', 'he');              // 'toda raba'
romanize('שלום', 'he');                      // null
```

This follows Israeli speech, not an academic scheme: א and ע are silent, ח and כ are
both `kh`, a dagesh chooses b/k/p over v/kh/f and never doubles, and a final ה is silent.
Geresh sounds (ג׳ `j`, צ׳ `ch`, ז׳ `zh`) are read, including when typed with an
apostrophe. A sheva is `e` only where it is said: זְמַן is `zman`, יְלָדִים is `yeladim`.

### Russian

```js
romanize('за́мок', 'ru');           // 'zámok'    a castle
romanize('замо́к', 'ru');           // 'zamók'    a lock
romanize('Достое́вский', 'ru');     // 'Dostoyévskiy'
romanize('ещё', 'ru');              // 'yeshcho'
romanize('Київ', 'ru');             // null       that is Ukrainian
```

If the text marks stress with a combining acute (U+0301), as learner material does, the
mark moves onto the Latin vowel. Text without stress marks is transliterated without
them. е is `ye` at the start of a word and after a vowel, й, ъ or ь, and `e` elsewhere;
ё is `yo`, or `o` after ж ч ш щ.

### Ukrainian

```js
romanize('Запоріжжя', 'uk');   // 'Zaporizhzhia'
romanize('Юрій', 'uk');        // 'Yurii'
romanize('дякую', 'uk');       // 'diakuiu'
romanize('мыло', 'uk');        // null       ы is not a Ukrainian letter
```

This is the system on Ukrainian passports and road signs, so place names come out as
English already spells them: Kyiv, Lviv, Kharkiv, Odesa. г is `h` and ґ is `g`.
є ї й ю я are `ye yi y yu ya` at the start of a word and `ie i i iu ia` inside it.
зг is `zgh`. The soft sign and the apostrophe are dropped.

## The API

### `romanize(text, lang)`

```js
import { romanize, languages } from 'romanize-strict';
```

Returns the romanisation as a string, or `null` when there is none to give. `lang` is
one of `ko`, `ar`, `he`, `ru`, `uk`; case and a region are ignored
(`'ko-KR'`). Any other code throws an `Error` that lists the known ones. Text that is
empty, not a string, or has none of the language's script gives `null`.

`languages` is the frozen list of codes.

### One language at a time

Each language is its own entry point, which loads only that language:

```js
import { romanize } from 'romanize-strict/korean';
import { romanize, isVocalised } from 'romanize-strict/arabic';
import { romanize, canRomanize } from 'romanize-strict/hebrew';
import { romanize, canRomanize } from 'romanize-strict/russian';
import { romanize, canRomanize } from 'romanize-strict/ukrainian';
```

Each module also exports its class as the default and by name (`KoreanRomanizer`,
`ArabicRomanizer`, `HebrewRomanizer`, `RussianRomanizer`, `UkrainianRomanizer`), with
the same functions as static methods. The root entry re-exports the five classes.

| Module | `romanize` returns | Also |
|---|---|---|
| `/korean` | string or `null` | |
| `/arabic` | string or `null` | `isVocalised(word)`: does the word carry a short vowel? `romanize(text, { legacy: true })` reproduces an earlier, simpler rule set, for recognising readings it wrote. |
| `/hebrew` | string or `null` | `canRomanize(text)` |
| `/russian` | string or `null` | `canRomanize(text)` |
| `/ukrainian` | string, `''` for empty input | `canRomanize(text)` |

The Ukrainian module never returns `null`. It romanises the letters it knows and passes
every other character through unchanged, so that a stray one is visible in the output:
`romanize('мыло')` from `/ukrainian` gives `mыlo`. Ask `canRomanize` first, which is
`false` for that word. The root `romanize(text, lang)` does this for you and gives
`null`.

### `romanize-strict/vowel-marks`

If you get your vowels from a diacritiser or a language model, the risk is that it also
changes the text: fixes a hamza seat, modernises a spelling, drops a word. This module
proves that a vowelled Arabic or Hebrew line is the original line with only marks added.

```js
import { mismatch, words, strip, hasMarks, wellVowelled } from 'romanize-strict/vowel-marks';

const original = 'السلام عليكم';

mismatch('ar', original, 'السَّلَامُ عَلَيْكُمْ');   // null: the same letters, marks added
mismatch('ar', 'إلى', 'الى');
// 'letter 1 changed: the original has "إ" (U+0625) where you wrote "ا" (U+0627), near "إلى". …'

words('ar', original, 'السَّلَامُ عَلَيْكُمْ');
// [ { text: 'السلام', vowelled: 'السَّلَامُ', index: 0 },
//   { text: 'عليكم', vowelled: 'عَلَيْكُمْ', index: 7 } ]
```

- `mismatch(lang, original, vowelled)` returns `null` when the base characters are
  identical and every mark the original had is still on its letter. Otherwise it returns
  a sentence naming the first difference, worded so it can be sent back to whoever
  produced the line.
- `words(lang, original, vowelled)` pairs each word of the original with its vowelled
  spelling. Word boundaries come from `Intl.Segmenter`.
- `strip(lang, text)` removes the marks. `hasMarks(lang, text)` says whether there are
  any. `wellVowelled(lang, word)` is true when at least half the letters carry one.
- `clean(lang, text)` normalises to NFC and removes Hebrew cantillation.
  `clusters(lang, text)` gives the base characters with their marks.

`lang` starts with `ar` or `he`. Anything else throws.

### Types

`index.d.ts` and a declaration file for each entry point are included.

## Limits

These are reading aids for learners. They apply spelling rules, and where a reading
depends on knowing the word, they do not have it.

**All languages.** Input is not checked for being in the language named: `romanize(text,
'ru')` will transliterate Bulgarian. Numbers are not spelled out.

**Korean.** Three things need the word's structure, which the spelling does not carry.
Tensification is not written in the Revised Romanization anyway (학교 is `hakgyo`). The
ㄴ inserted where a compound joins is not added (꽃잎 comes out `kkochip`, not
`kkonnip`). The exception that keeps `h` in a noun after k, t, p applies only to a
short list of whole words: 묵호 `mukho`, 집현전 `jiphyeonjeon`, 오죽헌 `ojukheon`
and 북한산 `bukhansan`. Other words still follow the sound rules (잡혀 `japyeo`).
Sound changes stop at a space. Names are not capitalised.

**Arabic.** Only fully vowelled text. A word counts as vowelled when it carries at least
one short vowel, so a partly vowelled word is read from the marks it has: use
`wellVowelled` from `/vowel-marks` to be stricter. Case endings are written as they
appear, with no pausal forms beyond tāʾ marbūṭa. The article after a word ending in a
vowel is still written `al-`. Only two unvowelled words are looked up, لا and الآن, and
the name of God.

**Hebrew.** Only pointed text. Qamats qatan is read `o` only where it is certain:
before a hataf qamats (צָהֳרַיִם), where the text uses the separate mark U+05C7, and in a
short list of common words (כָּל `kol`, חָכְמָה `khokhma`). Elsewhere it is read `a`, so
עָמְקוֹ comes out `amko`, not `omko`. Stress is not marked, because Hebrew does not write
it. The sheva follows everyday Israeli speech, not the classical rules. An opening בְּ or כְּ
is taken as the prefix `be-` or `ke-` except in a short list of words (כְּבָר `kvar`).

**Russian.** BGN/PCGN with its diacritics and apostrophes dropped, so ъ and ь vanish and
мать and мат both come out `mat`. ё after ж ч ш щ is `o`, which departs from the letter
of BGN/PCGN to follow speech. Stress is carried over only if it is in the input. ё must
be written as ё.

**Ukrainian.** The national standard drops the soft sign and the apostrophe, so the
result cannot be turned back into Cyrillic. Stress is not marked. The standard's `zgh`
rule is the only context rule besides word-initial position.

## Licence

MIT: see [LICENSE](LICENSE).
