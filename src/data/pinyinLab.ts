export interface ToneRow {
  tone: 1 | 2 | 3 | 4 | 5;
  label: string;
  syllable: string;
  hanzi: string;
  gloss: string;
  cue: string;
  /** Pitch height across four points, from 1 (low) to 5 (high). */
  contour: number[];
}

export const TONE_ROWS: ToneRow[] = [
  {
    tone: 1,
    label: 'First tone',
    syllable: 'mā',
    hanzi: '妈',
    gloss: 'mother',
    cue: 'High and flat. Hold one steady, singing pitch.',
    contour: [5, 5, 5, 5],
  },
  {
    tone: 2,
    label: 'Second tone',
    syllable: 'má',
    hanzi: '麻',
    gloss: 'hemp',
    cue: 'Rising. Start in the middle and climb, like a surprised “huh?”',
    contour: [3, 3.3, 4, 5],
  },
  {
    tone: 3,
    label: 'Third tone',
    syllable: 'mǎ',
    hanzi: '马',
    gloss: 'horse',
    cue: 'Low and dipping. Sink, then lift. In conversation it is often just low and creaky.',
    contour: [2.2, 1.4, 1.1, 3.8],
  },
  {
    tone: 4,
    label: 'Fourth tone',
    syllable: 'mà',
    hanzi: '骂',
    gloss: 'to scold',
    cue: 'Falling. Start high and drop sharply, like a firm “no.”',
    contour: [5, 3.8, 2, 1],
  },
  {
    tone: 5,
    label: 'Neutral tone',
    syllable: 'ma',
    hanzi: '吗',
    gloss: 'question particle',
    cue: 'Light and quick, with no mark. Its pitch drifts with the syllable before it.',
    contour: [3, 3, 3, 3],
  },
];

export interface SoundChip {
  letter: string;
  syllable: string;
  hanzi: string;
  gloss: string;
}

export interface SoundColumn {
  id: string;
  title: string;
  hint: string;
  chips: SoundChip[];
}

export const SOUND_COLUMNS: SoundColumn[] = [
  {
    id: 'retroflex',
    title: 'Curled tongue',
    hint: 'Curl the tip of your tongue up and back, as if you just tasted something sharp.',
    chips: [
      { letter: 'zh', syllable: 'zhè', hanzi: '这', gloss: 'this' },
      { letter: 'ch', syllable: 'chá', hanzi: '茶', gloss: 'tea' },
      { letter: 'sh', syllable: 'shì', hanzi: '是', gloss: 'to be' },
      { letter: 'r', syllable: 'rén', hanzi: '人', gloss: 'person' },
    ],
  },
  {
    id: 'flat',
    title: 'Tongue behind the teeth',
    hint: 'Keep the tongue flat and low behind your top teeth. z sounds like “ds,” c like “ts.”',
    chips: [
      { letter: 'z', syllable: 'zài', hanzi: '再', gloss: 'again' },
      { letter: 'c', syllable: 'cài', hanzi: '菜', gloss: 'dish' },
      { letter: 's', syllable: 'sì', hanzi: '四', gloss: 'four' },
    ],
  },
  {
    id: 'palatal',
    title: 'Flat tongue, lips smiling',
    hint: 'Raise the middle of the tongue toward the roof of your mouth and spread your lips. Never like English “j.”',
    chips: [
      { letter: 'j', syllable: 'jī', hanzi: '鸡', gloss: 'chicken' },
      { letter: 'q', syllable: 'qī', hanzi: '七', gloss: 'seven' },
      { letter: 'x', syllable: 'xǐ', hanzi: '洗', gloss: 'to wash' },
    ],
  },
];

export interface SpecialSound {
  id: string;
  title: string;
  body: string;
  chips: SoundChip[];
}

export const SPECIAL_SOUNDS: SpecialSound[] = [
  {
    id: 'umlaut',
    title: 'The ü vowel',
    body: 'Say “ee” and round your lips into a tight O. After j, q, x, or y the two dots are dropped in spelling — the sound stays ü.',
    chips: [
      { letter: 'nǚ', syllable: 'nǚ', hanzi: '女', gloss: 'woman' },
      { letter: 'lǜ', syllable: 'lǜ', hanzi: '绿', gloss: 'green' },
      { letter: 'qù', syllable: 'qù', hanzi: '去', gloss: 'to go' },
    ],
  },
  {
    id: 'buzzy-i',
    title: 'The buzzy i',
    body: 'After zh, ch, sh, r, z, c, and s, the letter i is not “ee.” Keep your tongue where it is and let your voice hum through it.',
    chips: [
      { letter: 'shí', syllable: 'shí', hanzi: '十', gloss: 'ten' },
      { letter: 'chī', syllable: 'chī', hanzi: '吃', gloss: 'to eat' },
      { letter: 'sì', syllable: 'sì', hanzi: '四', gloss: 'four' },
    ],
  },
];

export interface SpellingRule {
  title: string;
  body: string;
  examples: { pinyin: string; hanzi: string }[];
}

export const SPELLING_RULES: SpellingRule[] = [
  {
    title: 'Tone marks have a priority order',
    body: 'Mark a, o, or e first. If there is none, mark the last vowel in iu or ui; otherwise mark the first vowel.',
    examples: [
      { pinyin: 'hǎo', hanzi: '好' },
      { pinyin: 'duō', hanzi: '多' },
      { pinyin: 'liù', hanzi: '六' },
      { pinyin: 'shuǐ', hanzi: '水' },
    ],
  },
  {
    title: 'y and w are spelling helpers',
    body: 'When a syllable starts with i, u, or ü and has no consonant, y or w takes its place in writing.',
    examples: [
      { pinyin: 'yī', hanzi: '一' },
      { pinyin: 'wǔ', hanzi: '五' },
      { pinyin: 'yǔ', hanzi: '雨' },
    ],
  },
  {
    title: 'No mark means neutral tone',
    body: 'Neutral syllables are short and light, and they carry no tone mark. Do not give them the full shape of another tone.',
    examples: [
      { pinyin: 'xiè xie', hanzi: '谢谢' },
      { pinyin: 'míng zi', hanzi: '名字' },
    ],
  },
];

export interface ToneGymOption {
  tone: 1 | 2 | 3 | 4;
  hanzi: string;
  pinyin: string;
  gloss: string;
}

export interface ToneGymBase {
  base: string;
  options: [ToneGymOption, ToneGymOption, ToneGymOption, ToneGymOption];
}

export const TONE_GYM_POOL: ToneGymBase[] = [
  {
    base: 'ma',
    options: [
      { tone: 1, hanzi: '妈', pinyin: 'mā', gloss: 'mother' },
      { tone: 2, hanzi: '麻', pinyin: 'má', gloss: 'hemp' },
      { tone: 3, hanzi: '马', pinyin: 'mǎ', gloss: 'horse' },
      { tone: 4, hanzi: '骂', pinyin: 'mà', gloss: 'to scold' },
    ],
  },
  {
    base: 'ba',
    options: [
      { tone: 1, hanzi: '八', pinyin: 'bā', gloss: 'eight' },
      { tone: 2, hanzi: '拔', pinyin: 'bá', gloss: 'to pull' },
      { tone: 3, hanzi: '把', pinyin: 'bǎ', gloss: 'to hold' },
      { tone: 4, hanzi: '爸', pinyin: 'bà', gloss: 'dad' },
    ],
  },
  {
    base: 'yi',
    options: [
      { tone: 1, hanzi: '衣', pinyin: 'yī', gloss: 'clothes' },
      { tone: 2, hanzi: '姨', pinyin: 'yí', gloss: 'aunt' },
      { tone: 3, hanzi: '椅', pinyin: 'yǐ', gloss: 'chair' },
      { tone: 4, hanzi: '意', pinyin: 'yì', gloss: 'meaning' },
    ],
  },
  {
    base: 'tang',
    options: [
      { tone: 1, hanzi: '汤', pinyin: 'tāng', gloss: 'soup' },
      { tone: 2, hanzi: '糖', pinyin: 'táng', gloss: 'sugar' },
      { tone: 3, hanzi: '躺', pinyin: 'tǎng', gloss: 'to lie down' },
      { tone: 4, hanzi: '烫', pinyin: 'tàng', gloss: 'scalding hot' },
    ],
  },
];
