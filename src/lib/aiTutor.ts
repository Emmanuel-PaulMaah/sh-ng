import { askAiJson, askGeminiJsonWithAudio, AiError, hasAiKey, loadAiConfig } from './ai';
import { blobToWavBase64 } from './audioWav';
import { toPinyin } from './translate';

/**
 * Teaching features that use the optional AI layer.
 *
 * Each function asks for strict JSON, checks the shape, and limits length.
 * Callers must still work when these functions throw: AI is optional.
 */

function cleanSentence(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, maxLength) : '';
}

// ---------------------------------------------------------------------------
// 1. Drill tips: explain missed items. The score is already fixed offline.
// ---------------------------------------------------------------------------

export interface DrillMistake {
  promptHanzi: string;
  promptPinyin: string;
  promptGloss: string;
  skillLabel: string;
  answerLabel: string;
  pickedLabel: string;
  offlineTip: string;
}

const DRILL_TIPS_SYSTEM = [
  'You are a Mandarin pronunciation coach for English-speaking beginners.',
  'The learner just missed some listening or pinyin drill items. Score is already decided; do not change it.',
  'For each mistake, write one short, concrete tip (under 120 characters) that names the sound or tone and says how to fix it.',
  'Use plain English. No pinyin notation other than the syllables given. No markdown.',
  'Return JSON only: {"tips": ["tip 1", "tip 2"]} with exactly one tip per mistake, in the same order.',
].join('\n');

export async function aiDrillTips(mistakes: readonly DrillMistake[]): Promise<string[]> {
  if (!mistakes.length) return [];
  const lines = mistakes.map(
    (mistake, index) =>
      `${index + 1}. Target: ${mistake.promptHanzi} (${mistake.promptPinyin}, “${mistake.promptGloss}”). Skill: ${mistake.skillLabel}. The learner picked “${mistake.pickedLabel}”; the right answer is “${mistake.answerLabel}”. Offline tip: ${mistake.offlineTip}`,
  );

  const tips = await askAiJson<string[]>({
    system: DRILL_TIPS_SYSTEM,
    user: `Mistakes:\n${lines.join('\n')}\nReturn one tip for each mistake.`,
    validate: (value) => {
      const raw = (value as { tips?: unknown } | null)?.tips;
      if (!Array.isArray(raw)) return null;
      const cleaned = raw
        .map((tip) => cleanSentence(tip, 200))
        .filter(Boolean)
        .slice(0, mistakes.length);
      return cleaned.length ? cleaned : null;
    },
  });
  return tips;
}

// ---------------------------------------------------------------------------
// 2. Spoken tone feedback from an audio recording (Gemini audio input)
// ---------------------------------------------------------------------------

export type ToneIssue = 'none' | 'tone' | 'initial' | 'final' | 'missing' | 'extra' | 'unknown';

export interface ToneSyllable {
  char: string;
  pinyin: string;
  /** true = landed, false = off, null = not sure. */
  toneOk: boolean | null;
  issue: ToneIssue;
  note: string;
}

export interface ToneFeedback {
  heardHanzi: string;
  score: number;
  syllables: ToneSyllable[];
  tips: string[];
}

const TONE_ISSUES: ToneIssue[] = ['none', 'tone', 'initial', 'final', 'missing', 'extra', 'unknown'];

const TONE_AUDIO_SYSTEM = [
  'You are a Mandarin pronunciation coach for English-speaking beginners.',
  'You receive an audio clip of a learner saying one Mandarin line, plus the target line and its tone-marked pinyin.',
  'Listen to the clip and judge tone and sounds by character. Be honest: if the audio is unclear, use issue "unknown" and toneOk null.',
  'Return JSON only, with this exact shape:',
  '{"heardHanzi": string, "score": number, "syllables": [{"char": string, "pinyin": string, "toneOk": true | false | null, "issue": string, "note": string}], "tips": [string]}',
  'Rules:',
  '- heardHanzi: the Hanzi you heard, Simplified Chinese only, or "" if nothing was clear.',
  '- score: 0 to 100 for how close the learner was to the target, including tones.',
  '- syllables: one entry per target character, in order. char is the target character. pinyin is the target pinyin. issue is one of: none, tone, initial, final, missing, extra, unknown.',
  '- note: short plain-English note about that character (under 80 characters).',
  '- tips: 1 to 3 short plain-English tips (under 120 characters each).',
  'Do not use markdown. Do not add other keys.',
].join('\n');

function cleanToneFeedback(value: unknown): ToneFeedback | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  const heardHanzi = cleanSentence(data.heardHanzi, 80).replace(/[^\p{Script=Han}]/gu, '');
  const rawScore = Number(data.score);
  if (!Number.isFinite(rawScore)) return null;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  const syllables: ToneSyllable[] = [];
  if (Array.isArray(data.syllables)) {
    for (const entry of data.syllables.slice(0, 40)) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      const char = cleanSentence(row.char, 4);
      const pinyin = cleanSentence(row.pinyin, 20);
      if (!char) continue;
      const issue = TONE_ISSUES.includes(row.issue as ToneIssue) ? (row.issue as ToneIssue) : 'unknown';
      const toneOk = row.toneOk === true ? true : row.toneOk === false ? false : null;
      syllables.push({
        char,
        pinyin,
        toneOk: issue === 'unknown' || issue === 'missing' ? null : toneOk,
        issue,
        note: cleanSentence(row.note, 120),
      });
    }
  }
  if (!syllables.length) return null;

  const tips = Array.isArray(data.tips)
    ? data.tips
        .map((tip) => cleanSentence(tip, 200))
        .filter(Boolean)
        .slice(0, 3)
    : [];

  return { heardHanzi, score, syllables, tips };
}

export async function scoreRecordedTone(
  blob: Blob,
  target: { hanzi: string; pinyin: string },
): Promise<ToneFeedback> {
  if (!loadAiConfig().geminiKey) {
    throw new AiError('An audio tone check needs a Gemini key. Add one in More → Settings.');
  }
  const audio = await blobToWavBase64(blob);
  return askGeminiJsonWithAudio<ToneFeedback>({
    system: TONE_AUDIO_SYSTEM,
    user: `Target line: ${target.hanzi}\nTarget pinyin: ${target.pinyin}\nEnglish meaning: (not given; judge only the Mandarin). Listen to the clip and return the JSON.`,
    base64: audio.base64,
    mimeType: audio.mimeType,
    validate: cleanToneFeedback,
  });
}

// ---------------------------------------------------------------------------
// 3. Feedback on an open grammar answer
// ---------------------------------------------------------------------------

export interface GrammarError {
  part: string;
  fix: string;
  why: string;
}

export interface GrammarFeedback {
  ok: boolean;
  errors: GrammarError[];
  model: string;
}

const GRAMMAR_SYSTEM = [
  'You are a Mandarin grammar coach for English-speaking beginners.',
  'The learner wrote one Chinese sentence to match an English prompt and a grammar pattern.',
  'Check word order, particles, and word choice. Accept any natural correct sentence, not only one model.',
  'Return JSON only: {"ok": boolean, "errors": [{"part": string, "fix": string, "why": string}], "model": string}',
  'Rules:',
  '- ok: true when the sentence is correct and natural (small punctuation slips are fine).',
  '- errors: at most 3 real errors; use [] when ok is true. part is the wrong text, fix is the corrected text, why is a short plain-English reason (under 120 characters).',
  '- model: one natural correct sentence for the prompt, Simplified Chinese with punctuation.',
  'Do not use markdown. Do not add other keys.',
].join('\n');

function cleanGrammarFeedback(value: unknown): GrammarFeedback | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  const model = cleanSentence(data.model, 120);
  if (!model || !/\p{Script=Han}/u.test(model)) return null;
  const errors: GrammarError[] = [];
  if (Array.isArray(data.errors)) {
    for (const entry of data.errors.slice(0, 3)) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      const part = cleanSentence(row.part, 40);
      const fix = cleanSentence(row.fix, 60);
      const why = cleanSentence(row.why, 200);
      if (!part || !why) continue;
      errors.push({ part, fix, why });
    }
  }
  return { ok: data.ok === true && errors.length === 0, errors, model };
}

export async function checkGrammarAnswer(input: {
  prompt: string;
  pattern: string;
  lesson: string;
  learnerSentence: string;
  vocabulary: readonly string[];
}): Promise<GrammarFeedback> {
  return askAiJson<GrammarFeedback>({
    system: GRAMMAR_SYSTEM,
    user: [
      `Lesson: ${input.lesson}`,
      `Pattern: ${input.pattern}`,
      `Prompt: ${input.prompt}`,
      `Words available: ${input.vocabulary.join(', ')}`,
      `Learner’s sentence: ${input.learnerSentence}`,
    ].join('\n'),
    validate: cleanGrammarFeedback,
  });
}

// ---------------------------------------------------------------------------
// 4. Example sentences on demand
// ---------------------------------------------------------------------------

export interface AiExample {
  hanzi: string;
  pinyin: string;
  english: string;
}

const EXAMPLES_SYSTEM = [
  'You are a Mandarin tutor for English-speaking beginners.',
  'Write short, natural, spoken Simplified Chinese example sentences that use a grammar pattern and the given words.',
  'Return JSON only: {"examples": [{"hanzi": string, "english": string}]}',
  'Rules:',
  '- 3 examples. Each sentence is under 14 characters, uses mostly the given words, and is correct Mandarin.',
  '- hanzi is Simplified Chinese only, with punctuation. Do not include pinyin in hanzi.',
  '- english is a natural English translation (under 80 characters).',
  'Do not use markdown. Do not add other keys.',
].join('\n');

export async function generateExamples(input: {
  pattern: string;
  words: readonly string[];
  lesson: string;
}): Promise<AiExample[]> {
  const raw = await askAiJson<Array<{ hanzi: string; english: string }>>({
    system: EXAMPLES_SYSTEM,
    user: [
      `Lesson: ${input.lesson}`,
      `Pattern: ${input.pattern}`,
      `Words to use: ${input.words.join(', ')}`,
      'Write 3 new examples.',
    ].join('\n'),
    validate: (value) => {
      const list = (value as { examples?: unknown } | null)?.examples;
      if (!Array.isArray(list)) return null;
      const cleaned: Array<{ hanzi: string; english: string }> = [];
      for (const entry of list.slice(0, 3)) {
        if (!entry || typeof entry !== 'object') continue;
        const row = entry as Record<string, unknown>;
        const hanzi = cleanSentence(row.hanzi, 60).replace(/[^\p{Script=Han}。，、；：！？]/gu, '');
        const english = cleanSentence(row.english, 120);
        if (!hanzi || !english || !/\p{Script=Han}/u.test(hanzi)) continue;
        cleaned.push({ hanzi, english });
      }
      return cleaned.length >= 1 ? cleaned : null;
    },
  });

  return Promise.all(
    raw.map(async (entry) => ({
      hanzi: entry.hanzi,
      pinyin: await toPinyin(entry.hanzi),
      english: entry.english,
    })),
  );
}

export function aiReady(): boolean {
  return hasAiKey();
}
