import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, LoaderCircle, Sparkles, Volume2, XCircle } from 'lucide-react';
import {
  buildDrillSession,
  drillItemById,
  weakestSkills,
  type DrillItem,
  type DrillResult,
} from '../lib/drills';
import { hasAiKey } from '../lib/ai';
import { aiDrillTips, type DrillMistake } from '../lib/aiTutor';
import { useProgress } from '../lib/ProgressContext';
import { useMandarinPlayer } from './useMandarinPlayer';

const ROUNDS = 6;

type Status = 'idle' | 'playing' | 'done';

/**
 * Weak-sound drills: short tone and sound listening questions chosen from the
 * learner's past mistakes. The answer is fixed offline; AI only adds tips.
 */
export function WeakSoundsDrill() {
  const { progress, saveDrillResults } = useProgress();
  const { play } = useMandarinPlayer();
  const [status, setStatus] = useState<Status>('idle');
  const [questions, setQuestions] = useState<DrillItem[]>([]);
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [results, setResults] = useState<DrillResult[]>([]);
  const [aiTips, setAiTips] = useState<string[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const savedRef = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);

  const current = status === 'playing' ? questions[round] : null;
  const currentId = current?.id ?? '';

  const weakSummary = useMemo(() => weakestSkills(progress.drillRecords, 3), [progress.drillRecords]);
  const aiAvailable = hasAiKey();

  useEffect(() => {
    if (!current) return;
    play(current.promptHanzi, 0.75);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId]);

  useEffect(() => {
    if (picked === null) return;
    const timer = window.setTimeout(() => nextRef.current?.focus({ preventScroll: true }), 0);
    return () => window.clearTimeout(timer);
  }, [picked]);

  const start = () => {
    savedRef.current = false;
    setQuestions(buildDrillSession(progress.drillRecords, ROUNDS));
    setRound(0);
    setPicked(null);
    setResults([]);
    setAiTips([]);
    setAiError('');
    setStatus('playing');
  };

  const choose = (choiceKey: string) => {
    if (!current || picked !== null) return;
    setPicked(choiceKey);
    setResults((list) => [
      ...list,
      {
        skillKey: current.skillKey,
        itemId: current.id,
        answerKey: current.answerKey,
        pickedKey: choiceKey,
        correct: choiceKey === current.answerKey,
      },
    ]);
  };

  const advance = () => {
    if (!current || picked === null) return;
    if (round + 1 >= questions.length) {
      if (!savedRef.current) {
        savedRef.current = true;
        saveDrillResults(results);
      }
      setStatus('done');
      return;
    }
    setRound(round + 1);
    setPicked(null);
  };

  const askAi = async () => {
    const mistakes: DrillMistake[] = [];
    for (const result of results) {
      if (result.correct) continue;
      const item = drillItemById(result.itemId);
      if (!item) continue;
      const answer = item.choices.find((choice) => choice.key === item.answerKey);
      const wrong = item.choices.find((choice) => choice.key === result.pickedKey);
      mistakes.push({
        promptHanzi: item.promptHanzi,
        promptPinyin: item.promptPinyin,
        promptGloss: item.promptGloss,
        skillLabel: item.skillLabel,
        answerLabel: answer ? `${answer.label} (${answer.hanzi})` : item.answerKey,
        pickedLabel: wrong ? `${wrong.label} (${wrong.hanzi})` : result.pickedKey,
        offlineTip: item.tip,
      });
    }
    if (!mistakes.length) return;

    setAiBusy(true);
    setAiError('');
    try {
      setAiTips(await aiDrillTips(mistakes));
    } catch (error) {
      setAiError(error instanceof Error ? error.message : 'The AI tutor could not answer. Try again.');
    } finally {
      setAiBusy(false);
    }
  };

  if (status === 'idle') {
    return (
      <div className="gym card weak-drill">
        <div className="gym__idle">
          <div className="gym__idle-copy">
            <p className="eyebrow eyebrow--plain">Weak sounds</p>
            <h3 className="gym__title">Short rounds that target your tricky tones and sounds</h3>
            <p className="gym__body">
              Six listening questions. The app picks them from the tones and consonant pairs you miss most, so a round
              takes about a minute. Replay each sound as often as you like.
            </p>
            {weakSummary.length ? (
              <p className="weak-drill__focus">
                Focus so far:{' '}
                {weakSummary
                  .map((entry) => `${entry.label} (${Math.round(entry.accuracy * 100)}%)`)
                  .join(' · ')}
              </p>
            ) : (
              <p className="weak-drill__focus">No history yet. This first round is a mix of tones and tricky sounds.</p>
            )}
            <div className="gym__idle-actions">
              <button type="button" className="btn btn--primary btn--lg" onClick={start}>
                Start {ROUNDS} rounds
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'done') {
    const correct = results.filter((result) => result.correct).length;
    const mistakes = results
      .filter((result) => !result.correct)
      .map((result) => ({ result, item: drillItemById(result.itemId) }))
      .filter((entry): entry is { result: DrillResult; item: DrillItem } => Boolean(entry.item));

    return (
      <div className="gym gym--done card weak-drill" role="status">
        <div className="gym__done-score" aria-label={`${correct} out of ${results.length}`}>
          <span className="gym__done-number">{correct}</span>
          <span className="gym__done-of">/ {results.length}</span>
        </div>
        <p className="eyebrow eyebrow--plain">Weak sounds · round complete</p>
        <h3 className="gym__title">
          {correct === results.length
            ? 'Every sound landed.'
            : correct >= results.length - 2
              ? 'Strong round.'
              : 'Good practice. Mistakes guide the next round.'}
        </h3>

        {mistakes.length ? (
          <ul className="weak-drill__mistakes">
            {mistakes.map(({ result, item }) => {
              const answer = item.choices.find((choice) => choice.key === item.answerKey);
              const wrong = item.choices.find((choice) => choice.key === result.pickedKey);
              return (
                <li key={item.id} className="weak-drill__mistake">
                  <div className="weak-drill__mistake-head">
                    <span className="hanzi" lang="zh-Hans">
                      {item.promptHanzi}
                    </span>
                    <span className="weak-drill__mistake-pinyin">
                      {item.promptPinyin} · {item.skillLabel}
                    </span>
                  </div>
                  <p className="weak-drill__mistake-detail">
                    You picked {wrong?.label ?? result.pickedKey}. Right answer: {answer?.label ?? item.answerKey} ({item.promptGloss}).
                  </p>
                  <p className="weak-drill__tip">{item.tip}</p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="gym__body gym__body--center">Tones and tricky sounds are getting clearer. Try another round later.</p>
        )}

        {mistakes.length && aiAvailable ? (
          <div className="weak-drill__ai">
            {aiTips.length ? (
              <ul className="weak-drill__ai-tips">
                {aiTips.map((tip, index) => (
                  <li key={`${index}-${tip}`}>{tip}</li>
                ))}
              </ul>
            ) : (
              <button type="button" className="btn btn--secondary" onClick={() => void askAi()} disabled={aiBusy}>
                {aiBusy ? (
                  <LoaderCircle size={16} className="spin" aria-hidden="true" />
                ) : (
                  <Sparkles size={16} aria-hidden="true" />
                )}
                {aiBusy ? 'Asking the AI tutor…' : 'Ask the AI tutor for extra tips'}
              </button>
            )}
            {aiError ? (
              <p className="weak-drill__ai-error" role="alert">
                {aiError}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="gym__done-actions">
          <button type="button" className="btn btn--primary btn--lg" onClick={start}>
            Play another six
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => setStatus('idle')}>
            Back to overview
          </button>
        </div>
      </div>
    );
  }

  if (!current) return null;
  const answered = picked !== null;
  const isCorrect = answered && picked === current.answerKey;
  const answerChoice = current.choices.find((choice) => choice.key === current.answerKey);

  return (
    <div className="gym card weak-drill">
      <div className="gym__top">
        <div>
          <p className="eyebrow eyebrow--plain">Weak sounds · {current.skillLabel}</p>
          <h3 className="gym__title">
            {current.kind === 'tone' ? 'Which tone did you hear?' : 'Which sound did you hear?'}
          </h3>
        </div>
        <div className="gym__meta">
          <span>
            Round <strong>{round + 1}</strong> of {questions.length}
          </span>
        </div>
      </div>

      <div className="gym__meter gym__meter--live" aria-hidden="true">
        <span style={{ width: `${((round + (answered ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>

      <div className="gym__stage">
        <button
          type="button"
          className="gym__play"
          onClick={() => play(current.promptHanzi, 0.75)}
          aria-label="Replay the sound"
        >
          <Volume2 size={28} aria-hidden="true" />
          <span>Replay</span>
        </button>

        <div className="gym__reveal" aria-live="polite">
          {answered ? (
            <>
              <span className="hanzi gym__reveal-hanzi" lang="zh-Hans">
                {current.promptHanzi}
              </span>
              <span className="gym__reveal-pinyin">{current.promptPinyin}</span>
              <span className="gym__reveal-gloss">{current.promptGloss}</span>
            </>
          ) : (
            <>
              <span className="gym__waiting-lines" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
              <span className="gym__waiting-text">Listen, then pick the answer.</span>
            </>
          )}
        </div>
      </div>

      <div className="weak-drill__choices" role="group" aria-label="Choose the answer">
        {current.choices.map((choice) => {
          const choiceCorrect = answered && choice.key === current.answerKey;
          const choiceWrong = answered && picked === choice.key && choice.key !== current.answerKey;
          const stateClass = !answered ? '' : choiceCorrect ? 'is-correct' : choiceWrong ? 'is-wrong' : 'is-dimmed';
          return (
            <button
              key={choice.key}
              type="button"
              className={`weak-drill__choice ${stateClass}`.trim()}
              onClick={() => choose(choice.key)}
              disabled={answered}
            >
              <span className="hanzi weak-drill__choice-hanzi" lang="zh-Hans">
                {choice.hanzi}
              </span>
              <span className="weak-drill__choice-label">{choice.label}</span>
              {choiceCorrect ? <CheckCircle2 size={18} aria-hidden="true" /> : null}
              {choiceWrong ? <XCircle size={18} aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>

      {answered ? (
        <div className={`gym__feedback ${isCorrect ? 'is-correct' : 'is-wrong'}`} aria-live="polite">
          <div className="gym__feedback-text">
            <strong>
              {isCorrect ? 'Yes' : 'Not quite'} —{' '}
              <span className="hanzi" lang="zh-Hans">
                {current.promptHanzi}
              </span>{' '}
              is {answerChoice?.label ?? current.answerKey}.
            </strong>
            <span>{current.tip}</span>
          </div>
          <button ref={nextRef} type="button" className="btn btn--primary" onClick={advance}>
            {round + 1 >= questions.length ? 'See my score' : 'Next'}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
