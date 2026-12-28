import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Mission } from '../data/course';
import {
  addItemsToReview,
  applyMissionSession,
  applyPartialMission,
  applyReviewSession,
  clearSession,
  cloneProgress,
  completeOnboarding,
  emptyProgress,
  loadProgress,
  markBackupAsked,
  markBackupMade,
  rateGlossary as rateGlossaryEntry,
  recordCall,
  recordDrillResults,
  recordGrammar,
  recordStory,
  recordToneGym,
  repairStreak as repairStreakProgress,
  saveProgress,
  saveSession as saveSessionProgress,
  STORAGE_KEY,
  toggleBookmark as toggleBookmarkProgress,
  updateReminders,
  type GlossaryRating,
  type Progress,
  type SpokenRoundInput,
} from './progress';
import type { DrillResult } from './drills';
import type { SavedSession, StepResult } from './types';

interface ProgressContextValue {
  progress: Progress;
  completeMission: (mission: Mission, results: readonly StepResult[]) => void;
  finishReview: (results: readonly StepResult[]) => void;
  saveMetWords: (mission: Mission, results: readonly StepResult[]) => void;
  saveSession: (session: SavedSession) => void;
  clearSavedSession: () => void;
  addToReview: (itemIds: readonly string[]) => number;
  saveToneGym: (score: number, total: number) => void;
  saveDrillResults: (results: readonly DrillResult[]) => void;
  saveCall: (callId: string, input: SpokenRoundInput) => void;
  saveStory: (storyId: string, input: SpokenRoundInput) => void;
  toggleBookmark: (entryId: string) => void;
  rateGlossary: (entryId: string, rating: GlossaryRating | null) => void;
  saveGrammar: (lessonId: string, correct: number, total: number) => void;
  completeOnboarding: () => void;
  markBackupAsked: () => void;
  markBackupMade: () => void;
  repairStreak: () => void;
  setReminders: (enabled: boolean, hour?: number) => void;
  importProgress: (next: Progress) => void;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const ref = useRef(progress);
  ref.current = progress;

  const commit = useCallback((next: Progress) => {
    ref.current = next;
    saveProgress(next);
    setProgress(next);
  }, []);

  const completeMission = useCallback(
    (mission: Mission, results: readonly StepResult[]) => {
      commit(applyMissionSession(ref.current, mission, results));
    },
    [commit],
  );

  const finishReview = useCallback(
    (results: readonly StepResult[]) => {
      commit(applyReviewSession(ref.current, results));
    },
    [commit],
  );

  const saveMetWords = useCallback(
    (mission: Mission, results: readonly StepResult[]) => {
      commit(applyPartialMission(ref.current, mission, results));
    },
    [commit],
  );

  const saveSession = useCallback(
    (session: SavedSession) => {
      commit(saveSessionProgress(ref.current, session));
    },
    [commit],
  );

  const clearSavedSession = useCallback(() => {
    if (!ref.current.session) return;
    commit(clearSession(ref.current));
  }, [commit]);

  const addToReview = useCallback(
    (itemIds: readonly string[]) => {
      const result = addItemsToReview(ref.current, itemIds);
      if (result.added === 0 && result.progress === ref.current) return 0;
      commit(result.progress);
      return result.added;
    },
    [commit],
  );

  const saveToneGym = useCallback(
    (score: number, total: number) => {
      commit(recordToneGym(ref.current, score, total));
    },
    [commit],
  );

  const saveDrillResults = useCallback(
    (results: readonly DrillResult[]) => {
      if (!results.length) return;
      commit(recordDrillResults(ref.current, results));
    },
    [commit],
  );

  const saveCall = useCallback(
    (callId: string, input: SpokenRoundInput) => {
      commit(recordCall(ref.current, callId, input));
    },
    [commit],
  );

  const saveStory = useCallback(
    (storyId: string, input: SpokenRoundInput) => {
      commit(recordStory(ref.current, storyId, input));
    },
    [commit],
  );

  const toggleBookmark = useCallback(
    (entryId: string) => {
      commit(toggleBookmarkProgress(ref.current, entryId));
    },
    [commit],
  );

  const rateGlossary = useCallback(
    (entryId: string, rating: GlossaryRating | null) => {
      commit(rateGlossaryEntry(ref.current, entryId, rating));
    },
    [commit],
  );

  const saveGrammar = useCallback(
    (lessonId: string, correct: number, total: number) => {
      commit(recordGrammar(ref.current, lessonId, correct, total));
    },
    [commit],
  );

  const finishOnboarding = useCallback(() => {
    commit(completeOnboarding(ref.current));
  }, [commit]);

  const markAsked = useCallback(() => {
    commit(markBackupAsked(ref.current));
  }, [commit]);

  const markMade = useCallback(() => {
    commit(markBackupMade(ref.current));
  }, [commit]);

  const repairStreak = useCallback(() => {
    commit(repairStreakProgress(ref.current));
  }, [commit]);

  const setReminders = useCallback(
    (enabled: boolean, hour?: number) => {
      commit(updateReminders(ref.current, enabled, hour));
    },
    [commit],
  );

  const importProgress = useCallback(
    (next: Progress) => {
      commit(next);
    },
    [commit],
  );

  const resetProgress = useCallback(() => {
    commit(emptyProgress());
  }, [commit]);

  // Keep two open tabs in step without a backend.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const next = loadProgress();
      ref.current = next;
      setProgress(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      progress,
      completeMission,
      finishReview,
      saveMetWords,
      saveSession,
      clearSavedSession,
      addToReview,
      saveToneGym,
      saveDrillResults,
      saveCall,
      saveStory,
      toggleBookmark,
      rateGlossary,
      saveGrammar,
      completeOnboarding: finishOnboarding,
      markBackupAsked: markAsked,
      markBackupMade: markMade,
      repairStreak,
      setReminders,
      importProgress,
      resetProgress,
    }),
    [
      progress,
      completeMission,
      finishReview,
      saveMetWords,
      saveSession,
      clearSavedSession,
      addToReview,
      saveToneGym,
      saveDrillResults,
      saveCall,
      saveStory,
      toggleBookmark,
      rateGlossary,
      saveGrammar,
      finishOnboarding,
      markAsked,
      markMade,
      repairStreak,
      setReminders,
      importProgress,
      resetProgress,
    ],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const value = useContext(ProgressContext);
  if (!value) throw new Error('useProgress must be used inside ProgressProvider');
  return value;
}

/** Convenience for the rare case where a snapshot copy is handy. */
export function snapshotProgress(progress: Progress): Progress {
  return cloneProgress(progress);
}
