export type StepKind = 'learn' | 'listen' | 'pinyin' | 'read' | 'write' | 'speak';

export type StepStatus = 'learned' | 'correct' | 'wrong' | 'skipped';

export interface StepResult {
  kind: StepKind;
  status: StepStatus;
  /** First-attempt result for scored activities. */
  firstTry?: boolean;
  itemId?: string;
  char?: string;
  attempts?: number;
}

/** What kind of memory a step trains. */
export type StepSkill = 'recognition' | 'production';

export type ReviewMode = 'due' | 'all' | 'weak' | 'missed' | 'speak';

export type SessionSpec =
  | { type: 'mission'; missionId: string }
  | { type: 'review'; mode: ReviewMode; take?: number; ids?: string[] };

export interface SavedSession {
  spec: SessionSpec;
  /** Fixed review batch, so a resumed review asks the same words again. */
  itemIds?: string[];
  index: number;
  results: StepResult[];
  savedAt: number;
}
