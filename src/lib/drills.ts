import { TONE_GYM_POOL, type ToneGymOption } from '../data/pinyinLab';

/**
 * Weak-sound drills for pinyin and tones.
 *
 * The engine is pure and offline. It picks items from the learner's past
 * mistakes, and the answer is fixed before any AI call. AI only adds tips.
 */

export type DrillKind = 'tone' | 'sound';

export interface DrillChoice {
  key: string;
  label: string;
  hanzi: string;
  pinyin: string;
}

export interface DrillItem {
  id: string;
  kind: DrillKind;
  /** Bucket used to track weakness, e.g. "tone:3" or "sound:zh". */
  skillKey: string;
  promptHanzi: string;
  promptPinyin: string;
  promptGloss: string;
  /** Label for the skill, e.g. "Third tone" or "zh vs z". */
  skillLabel: string;
  answerKey: string;
  choices: DrillChoice[];
  tip: string;
}

export interface DrillRecord {
  attempts: number;
  correct: number;
  lastAt: number;
}

export type DrillRecords = Record<string, DrillRecord>;

export interface DrillResult {
  skillKey: string;
  itemId: string;
  answerKey: string;
  pickedKey: string;
  correct: boolean;
}

const TONE_LABEL: Record<number, string> = {
  1: 'First tone',
  2: 'Second tone',
  3: 'Third tone',
  4: 'Fourth tone',
};

const TONE_TIPS: Record<number, string> = {
  1: 'First tone is high and flat. Hold one steady pitch, like singing “aaah”.',
  2: 'Second tone rises. Start in the middle and climb, like a surprised “huh?”.',
  3: 'Third tone is low and dipping. Sink, then lift. In conversation it is often just low and creaky.',
  4: 'Fourth tone falls. Start high and drop sharply, like a firm “no”.',
};

interface SoundPair {
  group: string;
  label: string;
  tip: string;
  words: Array<{ hanzi: string; pinyin: string; gloss: string }>;
}

/** Same vowel and tone, different consonant. This isolates the sound. */
const SOUND_PAIRS: SoundPair[] = [
  {
    group: 'z-zh',
    label: 'zh vs z',
    tip: 'zh curls the tongue tip up and back. z keeps the tongue flat behind the top teeth, like “ds”.',
    words: [
      { hanzi: '早', pinyin: 'zǎo', gloss: 'early' },
      { hanzi: '找', pinyin: 'zhǎo', gloss: 'to look for' },
    ],
  },
  {
    group: 'c-ch',
    label: 'ch vs c',
    tip: 'ch curls the tongue and pushes out air. c is flat and quick, like “ts”.',
    words: [
      { hanzi: '菜', pinyin: 'cài', gloss: 'dish' },
      { hanzi: '柴', pinyin: 'chái', gloss: 'firewood' },
    ],
  },
  {
    group: 's-sh',
    label: 'sh vs s',
    tip: 'sh curls the tongue with rounded lips. s is flat and thin, like a snake.',
    words: [
      { hanzi: '四', pinyin: 'sì', gloss: 'four' },
      { hanzi: '十', pinyin: 'shí', gloss: 'ten' },
    ],
  },
  {
    group: 'j-q',
    label: 'q vs j',
    tip: 'j is unaspirated, like “jee”. q is the same mouth shape with a strong puff of air.',
    words: [
      { hanzi: '鸡', pinyin: 'jī', gloss: 'chicken' },
      { hanzi: '七', pinyin: 'qī', gloss: 'seven' },
    ],
  },
  {
    group: 'q-x',
    label: 'x vs q',
    tip: 'q starts with a puff of air. x is a soft, smiling “shh” with no puff.',
    words: [
      { hanzi: '七', pinyin: 'qī', gloss: 'seven' },
      { hanzi: '西', pinyin: 'xī', gloss: 'west' },
    ],
  },
  {
    group: 'n-l',
    label: 'l vs n',
    tip: 'n sends air through the nose. l lets air out around the tongue, like “la” in “lava”.',
    words: [
      { hanzi: '脑', pinyin: 'nǎo', gloss: 'brain' },
      { hanzi: '老', pinyin: 'lǎo', gloss: 'old' },
    ],
  },
];

function toneChoices(options: readonly ToneGymOption[]): DrillChoice[] {
  return options.map((option) => ({
    key: String(option.tone),
    label: TONE_LABEL[option.tone] ?? 'Tone',
    hanzi: option.hanzi,
    pinyin: option.pinyin,
  }));
}

function buildToneItems(): DrillItem[] {
  const items: DrillItem[] = [];
  for (const pool of TONE_GYM_POOL) {
    const choices = toneChoices(pool.options);
    for (const option of pool.options) {
      items.push({
        id: `tone:${pool.base}:${option.tone}`,
        kind: 'tone',
        skillKey: `tone:${option.tone}`,
        promptHanzi: option.hanzi,
        promptPinyin: option.pinyin,
        promptGloss: option.gloss,
        skillLabel: TONE_LABEL[option.tone] ?? 'Tone',
        answerKey: String(option.tone),
        choices,
        tip: TONE_TIPS[option.tone] ?? '',
      });
    }
  }
  return items;
}

function buildSoundItems(): DrillItem[] {
  const items: DrillItem[] = [];
  for (const pair of SOUND_PAIRS) {
    const choices: DrillChoice[] = pair.words.map((word) => ({
      key: word.hanzi,
      label: word.pinyin,
      hanzi: word.hanzi,
      pinyin: word.pinyin,
    }));
    for (const word of pair.words) {
      items.push({
        id: `sound:${pair.group}:${word.hanzi}`,
        kind: 'sound',
        skillKey: `sound:${pair.group}`,
        promptHanzi: word.hanzi,
        promptPinyin: word.pinyin,
        promptGloss: word.gloss,
        skillLabel: pair.label,
        answerKey: word.hanzi,
        choices,
        tip: pair.tip,
      });
    }
  }
  return items;
}

const ALL_ITEMS: DrillItem[] = [...buildToneItems(), ...buildSoundItems()];

export function drillItemById(id: string): DrillItem | null {
  return ALL_ITEMS.find((item) => item.id === id) ?? null;
}

/**
 * How much a learner needs this bucket. New buckets start at a middle value;
 * mistakes raise it, streaks of correct answers lower it.
 */
function weakness(record: DrillRecord | undefined): number {
  if (!record || record.attempts === 0) return 0.6;
  const errors = record.attempts - record.correct;
  return (errors + 0.4) / (record.attempts + 1.4);
}

function sessionOrder(records: DrillRecords, rounds: number, rng: () => number): DrillItem[] {
  const bySkill = new Map<string, DrillItem[]>();
  for (const item of ALL_ITEMS) {
    const list = bySkill.get(item.skillKey) ?? [];
    list.push(item);
    bySkill.set(item.skillKey, list);
  }

  const weights = [...bySkill.keys()].map((key) => ({
    key,
    weight: Math.max(0.1, weakness(records[key])),
  }));

  const picked: DrillItem[] = [];
  const lastBySkill = new Map<string, string>();
  const usedIds = new Set<string>();

  let guard = 0;
  while (picked.length < rounds && guard < rounds * 20) {
    guard += 1;
    const total = weights.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = rng() * total;
    let chosenKey = weights[0].key;
    for (const entry of weights) {
      roll -= entry.weight;
      if (roll <= 0) {
        chosenKey = entry.key;
        break;
      }
    }

    const pool = bySkill.get(chosenKey) ?? [];
    const fresh = pool.filter((item) => !usedIds.has(item.id));
    const candidates = fresh.length ? fresh : pool.filter((item) => item.id !== lastBySkill.get(chosenKey));
    const item = candidates[Math.floor(rng() * candidates.length)] ?? pool[0];
    if (!item) continue;
    if (picked.length > 0 && picked[picked.length - 1]?.id === item.id) continue;

    picked.push(item);
    lastBySkill.set(chosenKey, item.id);
    usedIds.add(item.id);
  }
  return picked;
}

/** Picks a short session that favors the learner's weak tone and sound buckets. */
export function buildDrillSession(records: DrillRecords, rounds = 6, rng: () => number = Math.random): DrillItem[] {
  return sessionOrder(records, Math.max(1, rounds), rng);
}

export function applyDrillResults(
  records: DrillRecords,
  results: readonly DrillResult[],
  now: number = Date.now(),
): DrillRecords {
  const next: DrillRecords = { ...records };
  for (const result of results) {
    const previous = next[result.skillKey] ?? { attempts: 0, correct: 0, lastAt: 0 };
    next[result.skillKey] = {
      attempts: previous.attempts + 1,
      correct: previous.correct + (result.correct ? 1 : 0),
      lastAt: now,
    };
  }
  return next;
}

/** Summarizes the buckets the learner should practice most. */
export function weakestSkills(records: DrillRecords, limit = 3): Array<{ skillKey: string; label: string; accuracy: number }> {
  const labels = new Map<string, string>();
  for (const item of ALL_ITEMS) labels.set(item.skillKey, item.skillLabel);

  return Object.entries(records)
    .filter(([, record]) => record.attempts > 0)
    .map(([skillKey, record]) => ({
      skillKey,
      label: labels.get(skillKey) ?? skillKey,
      accuracy: record.correct / record.attempts,
    }))
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, limit);
}
