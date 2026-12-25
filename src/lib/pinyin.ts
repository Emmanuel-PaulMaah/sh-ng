export type Tone = 0 | 1 | 2 | 3 | 4;

const TONE_1 = /[āēīōūǖ]/;
const TONE_2 = /[áéíóúǘ]/;
const TONE_3 = /[ǎěǐǒǔǚ]/;
const TONE_4 = /[àèìòùǜ]/;
const TONE_MARKS = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g;

const TONELESS_MAP: Record<string, string> = {
  ā: 'a', á: 'a', ǎ: 'a', à: 'a',
  ē: 'e', é: 'e', ě: 'e', è: 'e',
  ī: 'i', í: 'i', ǐ: 'i', ì: 'i',
  ō: 'o', ó: 'o', ǒ: 'o', ò: 'o',
  ū: 'u', ú: 'u', ǔ: 'u', ù: 'u',
  ǖ: 'ü', ǘ: 'ü', ǚ: 'ü', ǜ: 'ü',
};

export function toneOf(syllable: string): Tone {
  if (TONE_1.test(syllable)) return 1;
  if (TONE_2.test(syllable)) return 2;
  if (TONE_3.test(syllable)) return 3;
  if (TONE_4.test(syllable)) return 4;
  return 0;
}

export function toneLabel(tone: Tone): string {
  return tone === 0 ? 'neutral' : `tone ${tone}`;
}

/** Removes all tone marks and lower-cases a pinyin string, keeping spaces. */
export function toneless(syllable: string): string {
  return syllable
    .toLowerCase()
    .replace(TONE_MARKS, (mark) => TONELESS_MAP[mark] ?? mark)
    .replace(/u:/g, 'ü')
    .replace(/v/g, 'ü');
}

export function splitPinyin(pinyin: string): string[] {
  return pinyin.trim().split(/\s+/).filter(Boolean);
}

/** Syllables with punctuation removed. */
export function cleanSyllables(pinyin: string): string[] {
  return splitPinyin(pinyin)
    .map((token) => token.replace(/[?.!,，。？！]/g, ''))
    .filter(Boolean);
}

export function normalizePinyin(pinyin: string): string {
  return cleanSyllables(pinyin).map((syllable) => syllable.toLowerCase()).join(' ');
}

export function tonelessPinyin(pinyin: string): string {
  return cleanSyllables(pinyin).map((syllable) => toneless(syllable)).join(' ');
}

export function hanziCount(text: string): number {
  return (text.match(/\p{Script=Han}/gu) ?? []).length;
}

export function pickToneColor(tone: Tone): string {
  return `var(--tone-${tone})`;
}
