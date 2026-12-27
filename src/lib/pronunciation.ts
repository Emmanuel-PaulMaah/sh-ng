import { toneLabel, toneOf, toneless } from './pinyin';

/**
 * Sentence-level pronunciation scoring.
 *
 * The Web Speech API hands back Hanzi, not acoustics. So this compares what the
 * browser heard, character by character, against the line the learner was
 * asked to say. It can tell a clean match from a homophone, a tone slip, a
 * near-miss consonant/final, a different word, or a missing word. It does not
 * claim to measure pitch directly; tones are inferred from the recognised
 * characters, so the UI says so plainly.
 */

export interface ReadTarget {
  hanzi: string;
  pinyin: string;
}

export type CharStatus = 'exact' | 'sound' | 'tone' | 'close' | 'wrong' | 'missing';

export interface CharScore {
  char: string;
  pinyin: string;
  status: CharStatus;
  heard?: string;
  heardPinyin?: string;
  /** 0–1 credit for this character. */
  points: number;
}

export interface ExtraSound {
  char: string;
  pinyin: string;
}

export interface SpeechScoreResult {
  /** 0–100. Exact and homophone characters earn full credit; extras dilute. */
  score: number;
  exact: boolean;
  targetHanzi: string;
  targetPinyin: string;
  heard: string;
  heardHanzi: string;
  heardPinyin: string;
  chars: CharScore[];
  extras: ExtraSound[];
  /** Characters fully right by sound (exact or homophone). */
  strongCount: number;
  total: number;
}

export const STATUS_LABEL: Record<CharStatus, string> = {
  exact: 'Clear',
  sound: 'Same sound',
  tone: 'Tone differs',
  close: 'Close sound',
  wrong: 'Different sound',
  missing: 'Not heard',
};

export const STATUS_POINTS: Record<CharStatus, number> = {
  exact: 1,
  sound: 1,
  tone: 0.7,
  close: 0.45,
  wrong: 0,
  missing: 0,
};

const HAN = /\p{Script=Han}/gu;
const SYLLABLE = /[\p{Script=Latin}\p{M}\d]+/gu;

export function hanCharsOf(text: string): string[] {
  return text.match(HAN) ?? [];
}

export function stripHan(text: string): string {
  return hanCharsOf(text).join('');
}

export function extractSyllables(pinyinText: string): string[] {
  return pinyinText.match(SYLLABLE) ?? [];
}

function cleanSyllable(syllable: string): string {
  return syllable
    .toLowerCase()
    .normalize('NFC')
    .replace(/u:/g, 'ü')
    .replace(/v/g, 'ü');
}

function baseOf(syllable: string): string {
  return toneless(cleanSyllable(syllable)).replace(/[^a-zü]/g, '');
}

/** Folds the classic learner confusions so near-misses can be told apart from wrong words. */
function fuzzyBase(base: string): string {
  return base
    .replace(/zh/g, 'z')
    .replace(/ch/g, 'c')
    .replace(/sh/g, 's')
    .replace(/iang/g, 'ian')
    .replace(/uang/g, 'uan')
    .replace(/ing/g, 'in')
    .replace(/eng/g, 'en')
    .replace(/ang/g, 'an')
    .replace(/iong/g, 'ion')
    .replace(/ong/g, 'on')
    .replace(/^l/, 'n');
}

function classify(
  targetChar: string,
  targetSyllable: string,
  heardChar: string,
  heardSyllable: string,
): CharStatus {
  if (targetChar === heardChar) return 'exact';
  const targetFull = cleanSyllable(targetSyllable);
  const heardFull = cleanSyllable(heardSyllable);
  if (targetFull && targetFull === heardFull) return 'sound';
  const targetBase = baseOf(targetSyllable);
  const heardBase = baseOf(heardSyllable);
  if (targetBase && targetBase === heardBase) return 'tone';
  if (targetBase && heardBase && fuzzyBase(targetBase) === fuzzyBase(heardBase)) return 'close';
  return 'wrong';
}

async function heardReadings(hanzi: string): Promise<string[]> {
  if (!hanzi) return [];
  const { pinyin } = await import('pinyin-pro');
  try {
    const reading = pinyin(hanzi, { toneType: 'symbol', type: 'array', toneSandhi: false });
    return (Array.isArray(reading) ? reading : [String(reading)]).map((value) => String(value));
  } catch {
    return [];
  }
}

function scoreAgainst(target: ReadTarget, heard: string, hearHan: string, hearSyllables: string[]): SpeechScoreResult {
  const targetChars = hanCharsOf(target.hanzi);
  const targetSyllables = extractSyllables(target.pinyin);
  const heardChars = hanCharsOf(hearHan);
  const n = targetChars.length;
  const m = heardChars.length;

  const pointAt = (i: number, j: number): { status: CharStatus; points: number } => {
    const status = classify(targetChars[i], targetSyllables[i] ?? '', heardChars[j], hearSyllables[j] ?? '');
    return { status, points: STATUS_POINTS[status] };
  };

  // Levenshtein alignment over characters. Substitutions cost 1 - credit,
  // deletions and insertions cost 1, so a near-miss stays aligned while a
  // missing or extra syllable shows up in the right place.
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const op: string[][] = Array.from({ length: n + 1 }, () => new Array<string>(m + 1).fill(''));
  for (let i = 0; i <= n; i += 1) {
    dp[i][0] = i;
    op[i][0] = 'del';
  }
  for (let j = 0; j <= m; j += 1) {
    dp[0][j] = j;
    op[0][j] = 'ins';
  }
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const sub = dp[i - 1][j - 1] + (1 - pointAt(i - 1, j - 1).points);
      const del = dp[i - 1][j] + 1;
      const ins = dp[i][j - 1] + 1;
      if (sub <= del && sub <= ins) {
        dp[i][j] = sub;
        op[i][j] = 'sub';
      } else if (del <= ins) {
        dp[i][j] = del;
        op[i][j] = 'del';
      } else {
        dp[i][j] = ins;
        op[i][j] = 'ins';
      }
    }
  }

  const chars: CharScore[] = [];
  const extras: ExtraSound[] = [];
  let i = n;
  let j = m;
  let totalPoints = 0;

  while (i > 0 || j > 0) {
    const move = op[i][j];
    if (i > 0 && j > 0 && move === 'sub') {
      const { status, points } = pointAt(i - 1, j - 1);
      totalPoints += points;
      chars.unshift({
        char: targetChars[i - 1],
        pinyin: targetSyllables[i - 1] ?? '',
        status,
        heard: heardChars[j - 1],
        heardPinyin: hearSyllables[j - 1] ?? '',
        points,
      });
      i -= 1;
      j -= 1;
    } else if (i > 0 && move === 'del') {
      chars.unshift({
        char: targetChars[i - 1],
        pinyin: targetSyllables[i - 1] ?? '',
        status: 'missing',
        points: 0,
      });
      i -= 1;
    } else {
      extras.unshift({ char: heardChars[j - 1], pinyin: hearSyllables[j - 1] ?? '' });
      j -= 1;
    }
  }

  const denominator = Math.max(n, m, 1);
  const score = Math.round((totalPoints / denominator) * 100);
  const exact = n > 0 && n === m && chars.every((entry) => entry.status === 'exact');

  return {
    score: Math.min(100, Math.max(0, score)),
    exact,
    targetHanzi: target.hanzi,
    targetPinyin: target.pinyin,
    heard,
    heardHanzi: hearHan,
    heardPinyin: hearSyllables.join(' '),
    chars,
    extras,
    strongCount: chars.filter((entry) => entry.status === 'exact' || entry.status === 'sound').length,
    total: n,
  };
}

function emptyResult(target: ReadTarget, heard: string): SpeechScoreResult {
  const chars = hanCharsOf(target.hanzi);
  const syllables = extractSyllables(target.pinyin);
  return {
    score: 0,
    exact: false,
    targetHanzi: target.hanzi,
    targetPinyin: target.pinyin,
    heard,
    heardHanzi: '',
    heardPinyin: '',
    chars: chars.map((char, index) => ({
      char,
      pinyin: syllables[index] ?? '',
      status: 'missing' as const,
      points: 0,
    })),
    extras: [],
    strongCount: 0,
    total: chars.length,
  };
}

/**
 * Scores recognised alternatives against one or more acceptable answers and
 * keeps the kindest result. The first target is the model line.
 */
export async function scoreSpeech(alternatives: string[], targets: readonly ReadTarget[]): Promise<SpeechScoreResult> {
  const model = targets[0] ?? { hanzi: '', pinyin: '' };
  const candidates = alternatives.map((raw) => raw.trim()).filter(Boolean);
  if (!candidates.length || !targets.length) return emptyResult(model, candidates[0] ?? '');

  let best: SpeechScoreResult | null = null;
  for (const raw of candidates) {
    const hearHan = stripHan(raw);
    if (!hearHan) {
      const blank = emptyResult(model, raw);
      if (!best || blank.score > best.score) best = blank;
      continue;
    }
    const readings = await heardReadings(hearHan);
    for (const target of targets) {
      // Align readings even if pinyin-pro returned fewer entries than characters.
      const padded = hanCharsOf(hearHan).map((_, index) => readings[index] ?? '');
      const result = scoreAgainst(target, raw, hearHan, padded);
      if (
        !best ||
        result.score > best.score ||
        (result.score === best.score && result.exact && !best.exact) ||
        (best.score < 100 &&
          result.score === best.score &&
          !result.exact &&
          result.extras.length < best.extras.length)
      ) {
        best = result;
      }
    }
  }
  return best ?? emptyResult(model, candidates[0] ?? '');
}

/**
 * True when every character was heard with the right sound and tone, with no
 * extra syllables. Homophones (same syllable, different character) count.
 */
export function isSpeechClear(result: SpeechScoreResult): boolean {
  return (
    result.total > 0 &&
    result.extras.length === 0 &&
    result.chars.every((entry) => entry.status === 'exact' || entry.status === 'sound')
  );
}

/** 1–3 short things to work on, derived from the aligned result. */
export function pronunciationNotes(result: SpeechScoreResult): string[] {
  const notes: string[] = [];
  const strong = result.strongCount;
  if (result.exact || isSpeechClear(result)) return notes;

  const tone = result.chars.filter((entry) => entry.status === 'tone');
  const close = result.chars.filter((entry) => entry.status === 'close');
  const wrong = result.chars.filter((entry) => entry.status === 'wrong');
  const missing = result.chars.filter((entry) => entry.status === 'missing');

  if (tone.length) {
    const sample = tone
      .slice(0, 3)
      .map((entry) => {
        const want = entry.pinyin ? toneLabel(toneOf(entry.pinyin)) : 'the right tone';
        const said = entry.heardPinyin ? `you said ${entry.heardPinyin}` : 'the tone was off';
        return `${entry.char} (${entry.pinyin || '?'}): ${said} — aim for ${want}`;
      })
      .join('; ');
    notes.push(`Fix the tone. ${sample}.`);
  }
  if (close.length) {
    const sample = close
      .slice(0, 3)
      .map((entry) => {
        const said = entry.heardPinyin ? `you said ${entry.heardPinyin}` : 'it was close';
        return `${entry.char}: target ${entry.pinyin || '?'}, ${said}`;
      })
      .join('; ');
    notes.push(`Sharpen the sound. ${sample}. Round out the consonant or final.`);
  }
  if (wrong.length) {
    const sample = wrong
      .slice(0, 3)
      .map((entry) => {
        const said = entry.heard
          ? `you said ${entry.heard}${entry.heardPinyin ? ` (${entry.heardPinyin})` : ''}`
          : 'it was a different sound';
        return `${entry.char} (${entry.pinyin || '?'}): ${said}`;
      })
      .join('; ');
    notes.push(`Say these again. ${sample}.`);
  }
  if (missing.length) {
    const list = missing.map((entry) => `${entry.char} (${entry.pinyin || '?'})`).join(', ');
    notes.push(`Say every character clearly. Not caught: ${list}.`);
  }
  if (result.extras.length) {
    const extra = result.extras.map((entry) => `${entry.char}${entry.pinyin ? ` (${entry.pinyin})` : ''}`).join(', ');
    notes.push(`Leave out the extra sound: ${extra}. Keep to the target line.`);
  }
  if (!notes.length && strong < result.total) {
    notes.push('Listen once more and match each syllable.');
  }
  return notes.slice(0, 3);
}

export interface WeakSound {
  key: string;
  char: string;
  pinyin: string;
  status: CharStatus;
  count: number;
}

/** Most frequent tone, close, wrong, or missing characters across first attempts. */
export function aggregateWeakSounds(
  results: readonly (SpeechScoreResult | null | undefined)[],
  limit = 8,
): WeakSound[] {
  const map = new Map<string, WeakSound>();
  for (const result of results) {
    if (!result) continue;
    for (const entry of result.chars) {
      if (entry.status === 'exact' || entry.status === 'sound') continue;
      const key = `${entry.char}|${entry.pinyin}|${entry.status}`;
      const existing = map.get(key);
      if (existing) existing.count += 1;
      else map.set(key, { key, char: entry.char, pinyin: entry.pinyin, status: entry.status, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}
