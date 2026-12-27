import { Info } from 'lucide-react';
import { pronunciationNotes, type CharStatus, type SpeechScoreResult } from '../lib/pronunciation';

interface ScoreDialProps {
  score: number;
  size?: number;
  tone?: 'jade' | 'amber' | 'cinnabar' | 'cobalt';
  label?: string;
}

const TONE_COLOR: Record<NonNullable<ScoreDialProps['tone']>, string> = {
  jade: 'var(--jade)',
  amber: 'var(--amber)',
  cinnabar: 'var(--cinnabar)',
  cobalt: 'var(--cobalt)',
};

export function ScoreDial({ score, size = 96, tone, label }: ScoreDialProps) {
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, score)) / 100);
  const color = tone ? TONE_COLOR[tone] : score >= 80 ? 'var(--jade)' : score >= 60 ? 'var(--amber)' : 'var(--cinnabar)';

  return (
    <div
      className="score-dial"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.27) }}
      role="img"
      aria-label={label ? `${label}: ${score} out of 100` : `${score} out of 100`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--cobalt-soft)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="score-dial__value" aria-hidden="true">
        {score}
        <small>%</small>
      </span>
    </div>
  );
}

const STATUS_TEXT: Record<CharStatus, string> = {
  exact: 'Clear',
  sound: 'Same sound',
  tone: 'Tone',
  close: 'Close',
  wrong: 'Different',
  missing: 'Missing',
};

interface SpeechScoreProps {
  result: SpeechScoreResult;
  /** Show the dial alongside the character strip. */
  dial?: boolean;
  dialTone?: ScoreDialProps['tone'];
  dialLabel?: string;
  compact?: boolean;
}

/**
 * Character-by-character pronunciation report: what was clear, what only
 * differed by tone or a neighbouring sound, and what did not land.
 */
export function SpeechScore({ result, dial = true, dialTone, dialLabel, compact = false }: SpeechScoreProps) {
  const notes = pronunciationNotes(result);

  return (
    <div className={`speech-score ${compact ? 'speech-score--compact' : ''}`.trim()}>
      {dial ? (
        <div className="speech-score__top">
          <ScoreDial score={result.score} tone={dialTone} label={dialLabel ?? 'Score'} />
          <div className="speech-score__top-copy">
            <p className="speech-score__ratio">
              {result.strongCount} of {result.total} characters clear
            </p>
            {result.heardHanzi ? (
              <p className="speech-score__heard">
                You said <strong className="hanzi-inline" lang="zh-Hans">{result.heardHanzi}</strong>
                {result.heardPinyin ? (
                  <span lang="zh-Latn-pinyin"> · {result.heardPinyin}</span>
                ) : null}
              </p>
            ) : (
              <p className="speech-score__heard">No Mandarin characters were caught. Try again, a little slower.</p>
            )}
          </div>
        </div>
      ) : null}

      <ol className="score-chars" aria-label="Character-by-character feedback">
        {result.chars.map((entry, index) => (
          <li
            key={`${entry.char}-${index}`}
            className={`score-char score-char--${entry.status}`}
            title={STATUS_TEXT[entry.status]}
          >
            <span className="score-char__pinyin" lang="zh-Latn-pinyin">
              {entry.pinyin || '·'}
            </span>
            <span className="score-char__hanzi" lang="zh-Hans">
              {entry.char}
            </span>
            <span className="score-char__status">{STATUS_TEXT[entry.status]}</span>
            {entry.status !== 'exact' && entry.status !== 'missing' && entry.heard ? (
              <span className="score-char__heard">
                <span lang="zh-Hans">{entry.heard}</span>
                {entry.heardPinyin ? <span lang="zh-Latn-pinyin"> {entry.heardPinyin}</span> : null}
              </span>
            ) : null}
            {entry.status === 'missing' ? <span className="score-char__heard">not caught</span> : null}
          </li>
        ))}
      </ol>

      {result.extras.length ? (
        <p className="score-extras">
          Extra in the recording:{' '}
          <span className="hanzi-inline" lang="zh-Hans">
            {result.extras.map((entry) => entry.char).join('')}
          </span>
        </p>
      ) : null}

      {notes.length ? (
        <div className="score-notes-block">
          <p className="score-notes__title">What to change</p>
          <ul className="score-notes">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="score-clear">Every character matched the model in order.</p>
      )}

      <p className="score-method">
        <Info size={14} aria-hidden="true" />
        <span>Scored from the characters the browser heard. Tones are inferred from those characters, not pitch-tracked.</span>
      </p>
    </div>
  );
}
