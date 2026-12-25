import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Volume2, XCircle } from 'lucide-react';
import { TONE_GYM_POOL, type ToneGymOption } from '../data/pinyinLab';
import { useProgress } from '../lib/ProgressContext';
import { useMandarinPlayer } from './useMandarinPlayer';
import { ToneContour } from './ToneContour';

type GymTone = 1 | 2 | 3 | 4;

interface Question {
  baseIndex: number;
  base: string;
  tone: GymTone;
  option: ToneGymOption;
  options: readonly ToneGymOption[];
}

const ROUNDS = 10;
const ORDINALS: Record<GymTone, string> = { 1: 'first', 2: 'second', 3: 'third', 4: 'fourth' };
const CONTOURS: Record<GymTone, number[]> = { 1: [5, 5, 5, 5], 2: [3, 3.3, 4, 5], 3: [2.2, 1.4, 1.1, 3.8], 4: [5, 3.8, 2, 1] };

function buildQuestions(): Question[] {
  const questions: Question[] = [];
  let previous = '';
  for (let index = 0; index < ROUNDS; index += 1) {
    let baseIndex = 0;
    let tone: GymTone = 1;
    let key = '';
    do {
      baseIndex = Math.floor(Math.random() * TONE_GYM_POOL.length);
      tone = (Math.floor(Math.random() * 4) + 1) as GymTone;
      key = `${baseIndex}-${tone}`;
    } while (key === previous);
    previous = key;
    const pool = TONE_GYM_POOL[baseIndex];
    questions.push({
      baseIndex,
      base: pool.base,
      tone,
      option: pool.options[tone - 1],
      options: pool.options,
    });
  }
  return questions;
}

function verdictFor(score: number): [string, string] {
  if (score >= 9) {
    return ['A sharp ear.', 'You are hearing the shape of each tone, not guessing. Come back tomorrow and try for ten.'];
  }
  if (score >= 7) {
    return ['A good ear.', 'Most tones landed. Next time, hum the contour in your head before you pick.'];
  }
  if (score >= 4) {
    return ['Getting there.', 'Tones take repetition. Look over the five contours above, then try another round — the sounds are random every time.'];
  }
  return ['Keep training.', 'Everyone starts here. Listen for four shapes: high-flat, rising, dipping, falling.'];
}

export function ToneGym() {
  const { progress, saveToneGym } = useProgress();
  const { play } = useMandarinPlayer();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<GymTone | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const savedRef = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);

  const current = questions && !finished ? questions[round] : null;
  const currentKey = current ? `${round}-${current.option.hanzi}` : '';

  // Play each new sound once. Replays are explicit taps so nothing talks over the learner.
  useEffect(() => {
    if (!current) return;
    play(current.option.hanzi, 0.72);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKey]);

  useEffect(() => {
    if (picked === null) return;
    const timer = window.setTimeout(() => nextRef.current?.focus({ preventScroll: true }), 0);
    return () => window.clearTimeout(timer);
  }, [picked]);

  const start = () => {
    savedRef.current = false;
    setQuestions(buildQuestions());
    setRound(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  };

  const choose = (tone: GymTone) => {
    if (!current || picked !== null) return;
    setPicked(tone);
    if (tone === current.tone) setScore((value) => value + 1);
  };

  const advance = () => {
    if (!questions || picked === null) return;
    if (round + 1 >= questions.length) {
      setFinished(true);
      if (!savedRef.current) {
        savedRef.current = true;
        saveToneGym(score, questions.length);
      }
      window.setTimeout(() => startRef.current?.focus({ preventScroll: true }), 0);
      return;
    }
    setRound(round + 1);
    setPicked(null);
  };

  const best = progress.toneGymBest;

  // Idle ----------------------------------------------------------------
  if (!questions) {
    return (
      <div className="gym card">
        <div className="gym__idle">
          <div className="gym__idle-copy">
            <p className="eyebrow eyebrow--plain">Tone Gym</p>
            <h3 className="gym__title">Ten sounds. Can your ear name each tone?</h3>
            <p className="gym__body">
              One syllable plays at a time — drawn from <em>ma</em>, <em>ba</em>, <em>yi</em>, and <em>tang</em>. Pick
              the tone mark you heard. Replay it as often as you like; the aim is to hear the shape, not to rush.
            </p>
            <div className="gym__idle-actions">
              <button ref={startRef} type="button" className="btn btn--primary btn--lg" onClick={start}>
                Start ten rounds
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              {best !== null ? (
                <span className="gym__best">
                  Your best so far: <strong>{best}</strong> / {ROUNDS}
                </span>
              ) : (
                <span className="gym__best">About two minutes, headphones optional</span>
              )}
            </div>
          </div>

          <div className="gym__preview" aria-hidden="true">
            {TONE_GYM_POOL[0].options.map((option) => (
              <div key={option.tone} className={`gym__preview-item tone-${option.tone}`}>
                <ToneContour contour={CONTOURS[option.tone as GymTone]} tone={option.tone} width={70} height={34} />
                <span className="gym__preview-pinyin">{option.pinyin}</span>
              </div>
            ))}
            <p className="gym__preview-caption">The four tones of ma</p>
          </div>
        </div>
      </div>
    );
  }

  // Finished ------------------------------------------------------------
  if (finished) {
    const [headline, advice] = verdictFor(score);
    const percent = Math.round((score / ROUNDS) * 100);
    return (
      <div className="gym gym--done card" role="status">
        <div className="gym__done-score" aria-label={`${score} out of ${ROUNDS}`}>
          <span className="gym__done-number">{score}</span>
          <span className="gym__done-of">/ {ROUNDS}</span>
        </div>
        <p className="eyebrow eyebrow--plain">Tone Gym · round complete</p>
        <h3 className="gym__title">{headline}</h3>
        <p className="gym__body gym__body--center">{advice}</p>

        <div className="gym__meter" aria-hidden="true">
          <span style={{ width: `${percent}%` }} />
        </div>

        <p className="gym__best gym__best--center">
          {best !== null ? (
            <>
              Best so far: <strong>{best}</strong> / {ROUNDS}
            </>
          ) : null}
        </p>

        <div className="gym__done-actions">
          <button ref={startRef} type="button" className="btn btn--primary btn--lg" onClick={start}>
            Play another ten
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              startRef.current?.blur();
              setQuestions(null);
              setFinished(false);
              document.getElementById('tones')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            Review the five tones
          </button>
        </div>
      </div>
    );
  }

  // Playing -------------------------------------------------------------
  if (!current) return null;
  const answered = picked !== null;
  const correct = answered && picked === current.tone;

  return (
    <div className="gym card">
      <div className="gym__top">
        <div>
          <p className="eyebrow eyebrow--plain">Tone Gym</p>
          <h3 className="gym__title">Which tone did you hear?</h3>
        </div>
        <div className="gym__meta">
          <span>
            Round <strong>{round + 1}</strong> of {questions.length}
          </span>
          <span>
            Score <strong>{score}</strong>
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
          onClick={() => play(current.option.hanzi, 0.72)}
          aria-label="Replay the syllable"
        >
          <Volume2 size={28} aria-hidden="true" />
          <span>Replay</span>
        </button>

        <div className="gym__reveal" aria-live="polite">
          {answered ? (
            <>
              <span className="hanzi gym__reveal-hanzi" lang="zh-Hans">
                {current.option.hanzi}
              </span>
              <span className={`gym__reveal-pinyin tone-${current.tone}`}>{current.option.pinyin}</span>
              <span className="gym__reveal-gloss">{current.option.gloss}</span>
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
              <span className="gym__waiting-text">Listen, then choose the tone you heard.</span>
            </>
          )}
        </div>
      </div>

      <div className="gym__options" role="group" aria-label="Choose the tone you heard">
        {([1, 2, 3, 4] as GymTone[]).map((tone) => {
          const option = current.options[tone - 1];
          const isCorrect = answered && tone === current.tone;
          const isWrongPick = answered && picked === tone && tone !== current.tone;
          const stateClass = !answered ? '' : isCorrect ? 'is-correct' : isWrongPick ? 'is-wrong' : 'is-dimmed';
          return (
            <button
              key={tone}
              type="button"
              className={`gym-option tone-${tone} ${stateClass}`.trim()}
              onClick={() => choose(tone)}
              disabled={answered}
              aria-label={`${ORDINALS[tone]} tone, ${option.pinyin}`}
            >
              <ToneContour contour={CONTOURS[tone]} tone={tone} width={72} height={36} />
              <span className="gym-option__pinyin">{option.pinyin}</span>
              <span className="gym-option__label">{ORDINALS[tone]} tone</span>
              {isCorrect ? (
                <span className="gym-option__mark" aria-hidden="true">
                  <CheckCircle2 size={18} />
                </span>
              ) : null}
              {isWrongPick ? (
                <span className="gym-option__mark" aria-hidden="true">
                  <XCircle size={18} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {answered ? (
        <div className={`gym__feedback ${correct ? 'is-correct' : 'is-wrong'}`} aria-live="polite">
          <div className="gym__feedback-text">
            <strong>
              {correct ? 'Yes' : 'Not quite'} — <span className="hanzi">{current.option.hanzi}</span> is{' '}
              <span className={`tone-${current.tone}`}>{current.option.pinyin}</span>, {ORDINALS[current.tone]} tone.
            </strong>
            <span>
              Base syllable “{current.base}” · {current.option.gloss}
            </span>
          </div>
          <button ref={nextRef} type="button" className="btn btn--primary" onClick={advance}>
            {round + 1 >= questions.length ? 'See my score' : 'Next sound'}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
