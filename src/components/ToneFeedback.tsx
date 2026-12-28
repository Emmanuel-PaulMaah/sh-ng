import { CheckCircle2, CircleAlert, Info, LoaderCircle, XCircle } from 'lucide-react';
import type { ToneFeedback, ToneIssue } from '../lib/aiTutor';
import type { MicTone } from '../lib/useMicTone';

const ISSUE_LABEL: Record<ToneIssue, string> = {
  none: 'Clear',
  tone: 'Tone off',
  initial: 'Start sound',
  final: 'End sound',
  missing: 'Not heard',
  extra: 'Extra',
  unknown: 'Not sure',
};

function syllableState(entry: ToneFeedback['syllables'][number]): 'ok' | 'off' | 'unsure' {
  if (entry.issue === 'none' && entry.toneOk !== false) return 'ok';
  if (entry.issue === 'unknown' || entry.toneOk === null) return 'unsure';
  return 'off';
}

/**
 * Shows Gemini tone feedback for the clip that was just scored.
 * This is an AI estimate, not a pitch meter, and the UI says so.
 */
export function ToneFeedbackCard({ feedback, className }: { feedback: ToneFeedback; className?: string }) {
  return (
    <div className={`ai-tone__result ${className ?? ''}`.trim()} role="status">
      <div className="ai-tone__result-head">
        <div className="ai-tone__score">
          <span className="ai-tone__score-num">{feedback.score}</span>
          <span className="ai-tone__score-label">/ 100 · AI estimate</span>
        </div>
        <p className="ai-tone__heard">
          {feedback.heardHanzi ? (
            <>
              Heard <strong className="hanzi-inline" lang="zh-Hans">{feedback.heardHanzi}</strong>
            </>
          ) : (
            'No clear Mandarin was heard in the clip.'
          )}
        </p>
      </div>

      <ol className="ai-tone__syllables" aria-label="Tone feedback by character">
        {feedback.syllables.map((entry, index) => {
          const state = syllableState(entry);
          return (
            <li key={`${entry.char}-${index}`} className={`ai-tone__syllable is-${state}`}>
              <span className="ai-tone__syllable-pinyin" lang="zh-Latn-pinyin">
                {entry.pinyin || '·'}
              </span>
              <span className="ai-tone__syllable-hanzi hanzi" lang="zh-Hans">
                {entry.char}
              </span>
              <span className="ai-tone__syllable-state">
                {state === 'ok' ? <CheckCircle2 size={13} aria-hidden="true" /> : null}
                {state === 'off' ? <XCircle size={13} aria-hidden="true" /> : null}
                {ISSUE_LABEL[entry.issue]}
              </span>
              {entry.note ? <span className="ai-tone__syllable-note">{entry.note}</span> : null}
            </li>
          );
        })}
      </ol>

      {feedback.tips.length ? (
        <ul className="ai-tone__tips">
          {feedback.tips.map((tip, index) => (
            <li key={`${index}-${tip}`}>{tip}</li>
          ))}
        </ul>
      ) : null}

      <p className="privacy-note ai-tone__note">
        <Info size={14} aria-hidden="true" />
        <span>
          An AI listened to this clip for one check. The clip is not saved. This is an estimate, not a pitch meter —
          use your ear and your teacher as the final judge.
        </span>
      </p>
    </div>
  );
}

/**
 * Inline tone check state for a mic attempt. Renders nothing without a Gemini
 * key or before the first attempt.
 */
export function MicToneFeedback({ tone, className }: { tone: MicTone; className?: string }) {
  if (!tone.available || tone.phase === 'idle') return null;
  if (tone.phase === 'checking') {
    return (
      <p className={`ai-tone__checking ${className ?? ''}`.trim()} aria-live="polite">
        <LoaderCircle size={14} className="spin" aria-hidden="true" />
        Checking your tones from the same clip…
      </p>
    );
  }
  if (tone.phase === 'error') {
    return (
      <p className={`ai-tone__error ${className ?? ''}`.trim()} role="alert">
        <CircleAlert size={15} aria-hidden="true" />
        Tone check did not finish: {tone.error}
      </p>
    );
  }
  if (!tone.feedback) return null;
  return <ToneFeedbackCard feedback={tone.feedback} className={className} />;
}
