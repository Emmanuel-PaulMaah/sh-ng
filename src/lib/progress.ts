import { ALL_ITEMS, CHARACTER_INFO, MISSIONS, type Mission } from '../data/course';
import { CALLS } from '../data/calls';
import { GRAMMAR_LESSONS } from '../data/grammar';
import { STORIES } from '../data/stories';
import type { DrillRecord, DrillRecords, DrillResult } from './drills';
import { applyDrillResults } from './drills';
import type { SavedSession, StepResult } from './types';

export interface SrsRecord {
  /** 1–6. Level 1 is the short "just learned" step. */
  level: number;
  dueAt: number;
  reps: number;
  lapses: number;
}

export interface MissionCompletion {
  completedAt: number;
  attempts: number;
  bestAccuracy: number;
  lastAccuracy: number;
}

export interface DayActivity {
  sessions: number;
  steps: number;
  correct: number;
  scored: number;
}

export interface CallCompletion {
  completedAt: number;
  attempts: number;
  /** Average first-attempt score across scored turns, 0–100. Null if every turn was self-rated. */
  bestScore: number | null;
  lastScore: number | null;
  scoredTurns: number;
  totalTurns: number;
}

export interface StoryCompletion {
  completedAt: number;
  attempts: number;
  /** Average first-read score across scored sentences, 0–100. Null if every line was self-rated. */
  bestScore: number | null;
  lastScore: number | null;
  scoredSentences: number;
  totalSentences: number;
}

export interface GrammarCompletion {
  completedAt: number;
  attempts: number;
  bestCorrect: number;
  total: number;
}

export type GlossaryRating = 'known' | 'learning';

export interface ItemSkills {
  seen: boolean;
  hear: boolean;
  read: boolean;
  write: boolean;
  speak: boolean;
}

export interface ReminderPrefs {
  enabled: boolean;
  hour: number;
}

export interface Progress {
  version: 1;
  records: Record<string, SrsRecord>;
  completed: Record<string, MissionCompletion>;
  activity: Record<string, DayActivity>;
  toneGymBest: number | null;
  /** Accuracy by weak-sound bucket from the Pinyin Lab drills. */
  drillRecords: DrillRecords;
  calls: Record<string, CallCompletion>;
  stories: Record<string, StoryCompletion>;
  onboardingDone: boolean;
  firstWinAt: number | null;
  backupAsked: boolean;
  lastBackupAt: number | null;
  bookmarks: string[];
  glossaryKnown: Record<string, GlossaryRating>;
  grammar: Record<string, GrammarCompletion>;
  session: SavedSession | null;
  streakRepairs: Record<string, number>;
  skills: Record<string, ItemSkills>;
  reminders: ReminderPrefs;
}

export const STORAGE_KEY = 'sheng-progress-v1';

/** Minutes to days. Index = SRS level. */
export const SRS_INTERVALS_MS: number[] = [
  0,
  10 * 60 * 1000,
  24 * 60 * 60 * 1000,
  3 * 24 * 60 * 60 * 1000,
  7 * 24 * 60 * 60 * 1000,
  14 * 24 * 60 * 60 * 1000,
  30 * 24 * 60 * 60 * 1000,
];

export const REVIEW_LIMIT = 8;

export function emptyProgress(): Progress {
  return {
    version: 1,
    records: {},
    completed: {},
    activity: {},
    toneGymBest: null,
    drillRecords: {},
    calls: {},
    stories: {},
    onboardingDone: false,
    firstWinAt: null,
    backupAsked: false,
    lastBackupAt: null,
    bookmarks: [],
    glossaryKnown: {},
    grammar: {},
    session: null,
    streakRepairs: {},
    skills: {},
    reminders: { enabled: false, hour: 19 },
  };
}

export function cloneProgress(progress: Progress): Progress {
  return JSON.parse(JSON.stringify(progress)) as Progress;
}

export function dateKey(input: number | Date = Date.now()): string {
  const date = input instanceof Date ? input : new Date(input);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(date: Date, amount: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + amount);
  return next;
}

/** Reads old and current progress files. Missing sections simply mean "not started yet". */
export function normalizeProgress(input: unknown): Progress | null {
  if (!input || typeof input !== 'object') return null;
  const parsed = input as Partial<Progress> & { progress?: Partial<Progress> };
  // Accept both a raw progress file and the exported wrapper { app, progress }.
  const source = parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : parsed;
  if (source.version !== 1) return null;
  const base = emptyProgress();
  const objectOr = <T>(value: unknown, fallback: T): T =>
    value && typeof value === 'object' && !Array.isArray(value) ? (value as T) : fallback;
  const reminders = objectOr<Partial<ReminderPrefs>>(source.reminders, {});
  const hour = typeof reminders.hour === 'number' && reminders.hour >= 0 && reminders.hour <= 23 ? Math.round(reminders.hour) : 19;
  return {
    ...base,
    records: objectOr(source.records, base.records),
    completed: objectOr(source.completed, base.completed),
    activity: objectOr(source.activity, base.activity),
    toneGymBest: typeof source.toneGymBest === 'number' ? source.toneGymBest : null,
    drillRecords: normalizeDrillRecords(source.drillRecords),
    calls: objectOr(source.calls, base.calls),
    stories: objectOr(source.stories, base.stories),
    onboardingDone: Boolean(source.onboardingDone),
    firstWinAt: typeof source.firstWinAt === 'number' ? source.firstWinAt : null,
    backupAsked: Boolean(source.backupAsked),
    lastBackupAt: typeof source.lastBackupAt === 'number' ? source.lastBackupAt : null,
    bookmarks: Array.isArray(source.bookmarks) ? source.bookmarks.filter((id): id is string => typeof id === 'string') : [],
    glossaryKnown: objectOr(source.glossaryKnown, base.glossaryKnown),
    grammar: objectOr(source.grammar, base.grammar),
    session: source.session && typeof source.session === 'object' ? (source.session as SavedSession) : null,
    streakRepairs: objectOr(source.streakRepairs, base.streakRepairs),
    skills: objectOr(source.skills, base.skills),
    reminders: { enabled: Boolean(reminders.enabled), hour },
  };
}

export function loadProgress(): Progress {
  if (typeof window === 'undefined') return emptyProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    return normalizeProgress(JSON.parse(raw)) ?? emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress: Progress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Private browsing or blocked storage: progress simply stays in memory for this visit.
  }
}

export function exportProgressFile(progress: Progress, now: number = Date.now()): string {
  return JSON.stringify({ app: 'sheng', exportedAt: new Date(now).toISOString(), progress }, null, 2);
}

export function importProgressFile(raw: string): Progress | null {
  try {
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function learnedCount(progress: Progress): number {
  return Object.keys(progress.records).length;
}

export function isDue(record: SrsRecord, now: number): boolean {
  return record.dueAt <= now;
}

export function dueItemIds(progress: Progress, now: number = Date.now()): string[] {
  return Object.entries(progress.records)
    .filter(([, record]) => record.dueAt <= now)
    .sort((a, b) => a[1].dueAt - b[1].dueAt)
    .map(([id]) => id);
}

export function dueCount(progress: Progress, now: number = Date.now()): number {
  return dueItemIds(progress, now).length;
}

export function learnedItemIdsByDue(progress: Progress): string[] {
  return Object.keys(progress.records).sort((a, b) => progress.records[a].dueAt - progress.records[b].dueAt);
}

export function nextMission(progress: Progress): Mission | null {
  return MISSIONS.find((mission) => !progress.completed[mission.id]) ?? null;
}

function wasActive(progress: Progress, key: string): boolean {
  return Boolean(progress.activity[key]?.sessions || progress.streakRepairs[key]);
}

export function getStreak(progress: Progress, now: number = Date.now()): number {
  const today = new Date(now);
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!wasActive(progress, dateKey(cursor))) cursor = addDays(cursor, -1);

  let streak = 0;
  while (wasActive(progress, dateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Yesterday's date key if one rest-day repair would reconnect the streak. */
export function streakRepairDay(progress: Progress, now: number = Date.now()): string | null {
  const today = new Date(now);
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const yesterday = addDays(todayStart, -1);
  const dayBefore = addDays(todayStart, -2);
  const yesterdayKey = dateKey(yesterday);
  if (wasActive(progress, yesterdayKey)) return null;
  if (!wasActive(progress, dateKey(dayBefore))) return null;
  return yesterdayKey;
}

export function repairStreak(progress: Progress, now: number = Date.now()): Progress {
  const key = streakRepairDay(progress, now);
  if (!key) return progress;
  const next = cloneProgress(progress);
  next.streakRepairs[key] = now;
  return next;
}

export interface WeekDay {
  key: string;
  label: string;
  active: boolean;
  isToday: boolean;
  isFuture: boolean;
}

const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function getWeek(progress: Progress, now: number = Date.now()): WeekDay[] {
  const today = new Date(now);
  const todayKey = dateKey(today);
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const offset = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - offset);

  return WEEK_LABELS.map((label, index) => {
    const day = addDays(monday, index);
    const key = dateKey(day);
    return {
      key,
      label,
      active: wasActive(progress, key),
      isToday: key === todayKey,
      isFuture: key > todayKey,
    };
  });
}

function bumpActivity(
  progress: Progress,
  now: number,
  additions: { sessions: number; steps: number; scored: number; correct: number },
): void {
  const key = dateKey(now);
  const current = progress.activity[key] ?? { sessions: 0, steps: 0, correct: 0, scored: 0 };
  progress.activity[key] = {
    sessions: current.sessions + additions.sessions,
    steps: current.steps + additions.steps,
    scored: current.scored + additions.scored,
    correct: current.correct + additions.correct,
  };
}

export interface SessionSummaryStats {
  scored: number;
  correct: number;
  /** 0–1, or null if every scored activity was skipped. */
  accuracy: number | null;
  learned: number;
  written: number;
  spoken: number;
  skipped: number;
  steps: number;
}

export function summarizeResults(results: readonly StepResult[]): SessionSummaryStats {
  const scoredSteps = results.filter((result) => result.status === 'correct' || result.status === 'wrong');
  const correct = scoredSteps.filter((result) => result.status === 'correct').length;
  return {
    scored: scoredSteps.length,
    correct,
    accuracy: scoredSteps.length ? correct / scoredSteps.length : null,
    learned: results.filter((result) => result.kind === 'learn').length,
    written: results.filter((result) => result.kind === 'write' && result.status === 'correct').length,
    spoken: results.filter((result) => result.kind === 'speak' && result.status === 'correct').length,
    skipped: results.filter((result) => result.status === 'skipped').length,
    steps: results.length,
  };
}

/**
 * Finishes a mission session: every item is now "met", short-term review is due in
 * ten minutes, and any item answered wrong returns to the short step.
 */
function markSkills(next: Progress, results: readonly StepResult[]): void {
  const touch = (itemId: string | undefined, patch: Partial<ItemSkills>) => {
    if (!itemId) return;
    const current = next.skills[itemId] ?? { seen: false, hear: false, read: false, write: false, speak: false };
    next.skills[itemId] = { ...current, ...patch, seen: true };
  };
  for (const result of results) {
    if (result.status === 'skipped' || result.status === 'wrong') continue;
    if (result.kind === 'write' && result.char) {
      const wordId = CHARACTER_INFO[result.char]?.wordId;
      if (wordId) touch(wordId, { write: true });
      continue;
    }
    if (result.kind === 'listen' || result.kind === 'pinyin') touch(result.itemId, { hear: true });
    else if (result.kind === 'read' || result.kind === 'learn') touch(result.itemId, { read: true });
    else if (result.kind === 'speak') touch(result.itemId, { speak: true });
  }
}

/** Records words met so far without marking the mission complete. */
export function applyPartialMission(
  progress: Progress,
  mission: Mission,
  results: readonly StepResult[],
  now: number = Date.now(),
): Progress {
  const met = new Set(
    results
      .filter((result) => result.kind === 'learn' && result.status === 'learned' && result.itemId)
      .map((result) => result.itemId as string),
  );
  if (met.size === 0) return progress;
  const next = cloneProgress(progress);
  for (const item of mission.items) {
    if (met.has(item.id) && !next.records[item.id]) {
      next.records[item.id] = { level: 1, dueAt: now + SRS_INTERVALS_MS[1], reps: 1, lapses: 0 };
    }
  }
  markSkills(next, results);
  return next;
}

export function applyMissionSession(
  progress: Progress,
  mission: Mission,
  results: readonly StepResult[],
  now: number = Date.now(),
): Progress {
  const next = cloneProgress(progress);
  const newlyMet = new Set<string>();

  for (const item of mission.items) {
    if (!next.records[item.id]) {
      next.records[item.id] = {
        level: 1,
        dueAt: now + SRS_INTERVALS_MS[1],
        reps: 1,
        lapses: 0,
      };
      newlyMet.add(item.id);
    }
  }

  const wrongItems = new Set(
    results
      .filter((result) => result.itemId && result.status === 'wrong')
      .map((result) => result.itemId as string),
  );

  for (const id of wrongItems) {
    const record = next.records[id];
    if (!record) continue;
    record.level = 1;
    record.dueAt = now + SRS_INTERVALS_MS[1];
    record.lapses += newlyMet.has(id) ? 0 : 1;
  }

  const stats = summarizeResults(results);
  const accuracy = stats.accuracy ?? 0;
  const previous = next.completed[mission.id];
  next.completed[mission.id] = {
    completedAt: previous?.completedAt ?? now,
    attempts: (previous?.attempts ?? 0) + 1,
    bestAccuracy: previous ? Math.max(previous.bestAccuracy, accuracy) : accuracy,
    lastAccuracy: accuracy,
  };

  markSkills(next, results);
  next.session = null;
  bumpActivity(next, now, {
    sessions: 1,
    steps: results.length,
    scored: stats.scored,
    correct: stats.correct,
  });

  return next;
}

/** Finishes a spaced-review session, moving recalled words further out in time. */
export function applyReviewSession(
  progress: Progress,
  results: readonly StepResult[],
  now: number = Date.now(),
): Progress {
  const next = cloneProgress(progress);

  for (const result of results) {
    if (!result.itemId) continue;
    const record = next.records[result.itemId] ?? {
      level: 1,
      dueAt: now,
      reps: 0,
      lapses: 0,
    };

    if (result.status === 'correct') {
      record.level = Math.min(6, Math.max(1, record.level + 1));
      record.dueAt = now + SRS_INTERVALS_MS[record.level];
      record.reps += 1;
    } else if (result.status === 'wrong') {
      record.level = 1;
      record.dueAt = now + SRS_INTERVALS_MS[1];
      record.lapses += 1;
    }
    next.records[result.itemId] = record;
  }

  markSkills(next, results);
  next.session = null;
  const stats = summarizeResults(results);
  bumpActivity(next, now, {
    sessions: 1,
    steps: results.length,
    scored: stats.scored,
    correct: stats.correct,
  });

  return next;
}

function normalizeDrillRecords(value: unknown): DrillRecords {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const output: DrillRecords = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object') continue;
    const record = raw as Partial<DrillRecord>;
    const attempts = Number(record.attempts);
    const correct = Number(record.correct);
    if (!Number.isFinite(attempts) || !Number.isFinite(correct) || attempts <= 0) continue;
    output[key] = {
      attempts: Math.round(attempts),
      correct: Math.max(0, Math.round(correct)),
      lastAt: typeof record.lastAt === 'number' ? record.lastAt : 0,
    };
  }
  return output;
}

export function recordToneGym(
  progress: Progress,
  score: number,
  total: number,
  now: number = Date.now(),
): Progress {
  const next = cloneProgress(progress);
  next.toneGymBest = Math.max(next.toneGymBest ?? 0, score);
  bumpActivity(next, now, { sessions: 1, steps: total, scored: total, correct: score });
  return next;
}

export function recordDrillResults(
  progress: Progress,
  results: readonly DrillResult[],
  now: number = Date.now(),
): Progress {
  if (!results.length) return progress;
  const next = cloneProgress(progress);
  next.drillRecords = applyDrillResults(next.drillRecords, results, now);
  const correct = results.filter((result) => result.correct).length;
  bumpActivity(next, now, { sessions: 1, steps: results.length, scored: results.length, correct });
  return next;
}

export function completedCallCount(progress: Progress): number {
  return CALLS.filter((call) => Boolean(progress.calls[call.id])).length;
}

export function completedStoryCount(progress: Progress): number {
  return STORIES.filter((story) => Boolean(progress.stories[story.id])).length;
}

export interface SpokenRoundInput {
  /** Average first-attempt score, or null when nothing was scored. */
  score: number | null;
  scored: number;
  correct: number;
  total: number;
}

export function recordCall(
  progress: Progress,
  callId: string,
  input: SpokenRoundInput,
  now: number = Date.now(),
): Progress {
  const next = cloneProgress(progress);
  const previous = next.calls[callId];
  next.calls[callId] = {
    completedAt: previous?.completedAt ?? now,
    attempts: (previous?.attempts ?? 0) + 1,
    bestScore:
      input.score === null ? (previous?.bestScore ?? null) : Math.max(previous?.bestScore ?? 0, input.score),
    lastScore: input.score,
    scoredTurns: input.scored,
    totalTurns: input.total,
  };
  bumpActivity(next, now, {
    sessions: 1,
    steps: input.total,
    scored: input.scored,
    correct: input.correct,
  });
  return next;
}

export function recordStory(
  progress: Progress,
  storyId: string,
  input: SpokenRoundInput,
  now: number = Date.now(),
): Progress {
  const next = cloneProgress(progress);
  const previous = next.stories[storyId];
  next.stories[storyId] = {
    completedAt: previous?.completedAt ?? now,
    attempts: (previous?.attempts ?? 0) + 1,
    bestScore:
      input.score === null ? (previous?.bestScore ?? null) : Math.max(previous?.bestScore ?? 0, input.score),
    lastScore: input.score,
    scoredSentences: input.scored,
    totalSentences: input.total,
  };
  bumpActivity(next, now, {
    sessions: 1,
    steps: input.total,
    scored: input.scored,
    correct: input.correct,
  });
  return next;
}

// ---------------------------------------------------------------------------
// Review helpers, resume, and settings
// ---------------------------------------------------------------------------

/** Words that have been missed at least once, most-lapsed first. */
export function weakItemIds(progress: Progress): string[] {
  return Object.entries(progress.records)
    .filter(([id, record]) => record.lapses > 0 && ALL_ITEMS.some((item) => item.id === id))
    .sort((a, b) => b[1].lapses - a[1].lapses || a[1].dueAt - b[1].dueAt)
    .map(([id]) => id);
}

/** Finds mission items that appear in a call line or story sentence. */
export function reviewItemIdsForText(text: string): string[] {
  let rest = text;
  const found: string[] = [];
  const sorted = [...ALL_ITEMS].sort((a, b) => b.hanzi.length - a.hanzi.length);
  for (const item of sorted) {
    if (rest.includes(item.hanzi)) {
      found.push(item.id);
      rest = rest.split(item.hanzi).join(' ');
    }
  }
  return found;
}

/** Adds missed words to review without pulling back words already on a longer interval. */
export function addItemsToReview(
  progress: Progress,
  itemIds: readonly string[],
  now: number = Date.now(),
): { progress: Progress; added: number } {
  const unique = Array.from(new Set(itemIds)).filter((id) => ALL_ITEMS.some((item) => item.id === id));
  if (unique.length === 0) return { progress, added: 0 };
  const next = cloneProgress(progress);
  let added = 0;
  for (const id of unique) {
    const existing = next.records[id];
    if (existing && existing.dueAt > now + SRS_INTERVALS_MS[1] && existing.level > 1) continue;
    if (!existing) added += 1;
    next.records[id] = { ...(existing ?? { reps: 0, lapses: 0 }), level: 1, dueAt: now + SRS_INTERVALS_MS[1] };
  }
  return { progress: next, added };
}

export function saveSession(progress: Progress, session: SavedSession): Progress {
  const next = cloneProgress(progress);
  next.session = session;
  return next;
}

export function clearSession(progress: Progress): Progress {
  if (!progress.session) return progress;
  const next = cloneProgress(progress);
  next.session = null;
  return next;
}

export function completeOnboarding(progress: Progress, now: number = Date.now()): Progress {
  const next = cloneProgress(progress);
  next.onboardingDone = true;
  next.firstWinAt = next.firstWinAt ?? now;
  return next;
}

export function markBackupAsked(progress: Progress): Progress {
  if (progress.backupAsked) return progress;
  const next = cloneProgress(progress);
  next.backupAsked = true;
  return next;
}

export function markBackupMade(progress: Progress, now: number = Date.now()): Progress {
  const next = cloneProgress(progress);
  next.backupAsked = true;
  next.lastBackupAt = now;
  return next;
}

export function toggleBookmark(progress: Progress, entryId: string): Progress {
  const next = cloneProgress(progress);
  next.bookmarks = next.bookmarks.includes(entryId)
    ? next.bookmarks.filter((id) => id !== entryId)
    : [...next.bookmarks, entryId];
  return next;
}

export function rateGlossary(progress: Progress, entryId: string, rating: GlossaryRating | null): Progress {
  const next = cloneProgress(progress);
  if (rating === null) delete next.glossaryKnown[entryId];
  else next.glossaryKnown[entryId] = rating;
  return next;
}

export function recordGrammar(
  progress: Progress,
  lessonId: string,
  correct: number,
  total: number,
  now: number = Date.now(),
): Progress {
  if (!GRAMMAR_LESSONS.some((lesson) => lesson.id === lessonId)) return progress;
  const next = cloneProgress(progress);
  const previous = next.grammar[lessonId];
  next.grammar[lessonId] = {
    completedAt: previous?.completedAt ?? now,
    attempts: (previous?.attempts ?? 0) + 1,
    bestCorrect: Math.max(previous?.bestCorrect ?? 0, correct),
    total,
  };
  if (!previous) {
    bumpActivity(next, now, { sessions: 1, steps: total, scored: total, correct });
  }
  return next;
}

export function updateReminders(progress: Progress, enabled: boolean, hour?: number): Progress {
  const next = cloneProgress(progress);
  next.reminders = {
    enabled,
    hour: typeof hour === 'number' ? Math.max(0, Math.min(23, Math.round(hour))) : next.reminders.hour,
  };
  return next;
}

export function completedGrammarCount(progress: Progress): number {
  return GRAMMAR_LESSONS.filter((lesson) => progress.grammar[lesson.id]).length;
}

export interface ForecastDay {
  key: string;
  label: string;
  count: number;
  isToday: boolean;
}

export function dueForecast(progress: Progress, now: number = Date.now(), days: number = 3): ForecastDay[] {
  const today = new Date(now);
  const result: ForecastDay[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    const start = addDays(today, offset);
    const end = addDays(today, offset + 1);
    const key = dateKey(start);
    const count = Object.values(progress.records).filter((record) => record.dueAt < end.getTime()).length;
    result.push({
      key,
      label: offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : start.toLocaleDateString('en-US', { weekday: 'short' }),
      count,
      isToday: offset === 0,
    });
  }
  return result;
}

export interface WeeklyStats {
  sessions: number;
  steps: number;
  correct: number;
  scored: number;
  accuracy: number | null;
  activeDays: number;
}

export function weeklyStats(progress: Progress, now: number = Date.now()): WeeklyStats {
  const today = new Date(now);
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const offset = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - offset);
  let sessions = 0;
  let steps = 0;
  let correct = 0;
  let scored = 0;
  let activeDays = 0;
  for (let index = 0; index < 7; index += 1) {
    const key = dateKey(addDays(monday, index));
    const day = progress.activity[key];
    if (day?.sessions) activeDays += 1;
    sessions += day?.sessions ?? 0;
    steps += day?.steps ?? 0;
    correct += day?.correct ?? 0;
    scored += day?.scored ?? 0;
  }
  return { sessions, steps, correct, scored, accuracy: scored ? correct / scored : null, activeDays };
}

export interface SkillCounts {
  met: number;
  hear: number;
  read: number;
  write: number;
  speak: number;
}

export function skillCounts(progress: Progress): SkillCounts {
  const values = Object.values(progress.skills);
  return {
    met: Object.keys(progress.records).length,
    hear: values.filter((skill) => skill.hear).length,
    read: values.filter((skill) => skill.read).length,
    write: values.filter((skill) => skill.write).length,
    speak: values.filter((skill) => skill.speak).length,
  };
}

export interface TimelineEntry {
  id: string;
  when: number;
  kind: 'mission' | 'story' | 'call' | 'grammar';
  title: string;
  detail: string;
}

export function progressTimeline(progress: Progress): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  for (const mission of MISSIONS) {
    const item = progress.completed[mission.id];
    if (item) {
      entries.push({
        id: `mission-${mission.id}`,
        when: item.completedAt,
        kind: 'mission',
        title: `Mission ${mission.number} · ${mission.title}`,
        detail: `Best accuracy ${Math.round(item.bestAccuracy * 100)}% · ${item.attempts} ${item.attempts === 1 ? 'run' : 'runs'}`,
      });
    }
  }
  for (const story of STORIES) {
    const item = progress.stories[story.id];
    if (item) {
      entries.push({
        id: `story-${story.id}`,
        when: item.completedAt,
        kind: 'story',
        title: `Story · ${story.title}`,
        detail: item.bestScore !== null ? `Best first read ${item.bestScore}%` : 'Read aloud, self-rated',
      });
    }
  }
  for (const call of CALLS) {
    const item = progress.calls[call.id];
    if (item) {
      entries.push({
        id: `call-${call.id}`,
        when: item.completedAt,
        kind: 'call',
        title: `Call · ${call.title}`,
        detail: item.bestScore !== null ? `Best first-try average ${item.bestScore}%` : 'Practiced, self-rated',
      });
    }
  }
  for (const lesson of GRAMMAR_LESSONS) {
    const item = progress.grammar[lesson.id];
    if (item) {
      entries.push({
        id: `grammar-${lesson.id}`,
        when: item.completedAt,
        kind: 'grammar',
        title: `Grammar · ${lesson.title}`,
        detail: `Quick checks ${item.bestCorrect} / ${item.total}`,
      });
    }
  }
  return entries.sort((a, b) => b.when - a.when);
}
