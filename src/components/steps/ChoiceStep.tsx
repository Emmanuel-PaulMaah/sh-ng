import { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Ear,
  Eye,
  Headphones,
  Lightbulb,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type { SessionStep } from '../../lib/session';
import type { StepResult } from '../../lib/types';
import { cleanSyllables, hanziCount } from '../../lib/pinyin';
import { PinyinText } from '../PinyinText';
import { SpeakButton } from '../SpeakerButton';

type ChoiceStepData = Extract<SessionStep, { kind: 'listen' | 'pinyin' | 'read' }>;

interface ChoiceStepProps {
  step: ChoiceStepData;
  onDone: (result: StepResult) => void;
}

export function ChoiceStep({ step, onDone }: ChoiceStepProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const continueRef = useRef<HTMLButtonElement>(null);
  const answered = selected !== null;
  const correct = answered && selected === step.answerIndex;
  const firstTryCorrect = correct && attempts === 1;
  const canRetry = answered && !correct && attempts === 1;
  const { item } = step;
  const firstSyllable = cleanSyllables(item.pinyin)[0] ?? item.pinyin;
  const hintText =
    step.kind === 'pinyin' ? `Meaning: “${item.meaning}”. Listen again for the tone.` : `It starts with “${firstSyllable}”.`;

  const choose = (index: number) => {
    if (answered) return;
    setSelected(index);
    setAttempts((value) => value + 1);
    window.setTimeout(() => continueRef.current?.focus({ preventScroll: true }), 0);
  };

  const retry = () => {
    setSelected(null);
    setShowHint(false);
  };

  const finish = () => {
    if (selected === null) return;
    onDone({
      kind: step.kind,
      status: firstTryCorrect ? 'correct' : 'wrong',
      firstTry: firstTryCorrect,
      itemId: item.id,
      attempts,
    });
  };

  const tag =
    step.kind === 'listen' ? (
      <>
        <Headphones size={16} aria-hidden="true" />
        Listen
      </>
    ) : step.kind === 'pinyin' ? (
      <>
        <Ear size={16} aria-hidden="true" />
        Pinyin
      </>
    ) : (
      <>
        <Eye size={16} aria-hidden="true" />
        Read
      </>
    );

  const title =
    step.kind === 'listen'
      ? 'What did you hear?'
      : step.kind === 'pinyin'
        ? 'Which pinyin do you hear?'
        : 'What does this say?';

  const sub =
    step.kind === 'listen'
      ? 'Play the word, then choose its meaning.'
      : step.kind === 'pinyin'
        ? 'Listen for the tone as well as the letters.'
        : 'Read the characters, then choose the meaning.';

  const isLong = hanziCount(item.hanzi) > 3;

  return (
    <div className={`activity activity--${step.kind}`}>
      <div className="activity__head">
        <div className="activity-tags">
          <span className="activity-tag">{tag}</span>
          <span className="activity-skill">{step.skill === 'production' ? 'Production' : 'Recognition'}</span>
        </div>
        <h1 className="activity__title">{title}</h1>
        <p className="activity__sub">{sub}</p>
      </div>

      <div className="card quiz-card">
        {step.kind === 'read' ? (
          <div className="read-prompt">
            <div className={`hanzi read-prompt__hanzi ${isLong ? 'hanzi--long' : ''}`.trim()} lang="zh-Hans">
              {item.hanzi}
            </div>
          </div>
        ) : (
          <div className="play-prompt">
            <SpeakButton
              text={item.hanzi}
              size="xl"
              variant="solid"
              ariaLabel={step.kind === 'listen' ? 'Play the word' : 'Play the pinyin'}
            />
            <span className="play-prompt__caption">
              {step.kind === 'listen' ? 'Play the word' : 'Play the syllable or phrase'}
            </span>
          </div>
        )}

        <div className="options" role="group" aria-label="Answer choices">
          {step.options.map((option, index) => {
            const isCorrectOption = index === step.answerIndex;
            const isSelected = selected === index;
            const stateClass = !answered
              ? ''
              : isCorrectOption
                ? 'is-correct'
                : isSelected
                  ? 'is-wrong'
                  : 'is-dimmed';
            return (
              <button
                key={`${option}-${index}`}
                type="button"
                className={`option ${step.kind === 'pinyin' ? 'option--pinyin' : ''} ${stateClass}`.trim()}
                onClick={() => choose(index)}
                disabled={answered}
              >
                <span className="option__text">
                  {step.kind === 'pinyin' ? <PinyinText pinyin={option} plain /> : option}
                </span>
                {answered && isCorrectOption ? (
                  <span className="option__mark option__mark--correct" aria-hidden="true">
                    <Check size={18} strokeWidth={2.4} />
                  </span>
                ) : null}
                {answered && isSelected && !isCorrectOption ? (
                  <span className="option__mark option__mark--wrong" aria-hidden="true">
                    <X size={18} strokeWidth={2.4} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {!answered && !showHint ? (
          <div className="quiz-hint-row">
            <button type="button" className="text-btn text-btn--quiet" onClick={() => setShowHint(true)}>
              <Lightbulb size={15} aria-hidden="true" />
              Need a hint?
            </button>
          </div>
        ) : null}
        {!answered && showHint ? (
          <p className="quiz-hint" role="status">
            <Lightbulb size={15} aria-hidden="true" />
            {hintText}
          </p>
        ) : null}

        {answered ? (
          <div className={`feedback ${correct ? 'feedback--correct' : 'feedback--wrong'}`} aria-live="polite">
            <div className="feedback__head">
              {correct ? (
                <CheckCircle2 size={20} aria-hidden="true" />
              ) : (
                <XCircle size={20} aria-hidden="true" />
              )}
              <span>
                {correct
                  ? attempts > 1
                    ? 'Correct on retry. Your first try still counts as a miss.'
                    : 'Correct'
                  : 'Not quite'}
              </span>
            </div>
            {!correct ? <p className="feedback__hint">Hint: {hintText}</p> : null}

            <div className="feedback__word">
              <div className="feedback__hanzi hanzi" lang="zh-Hans">
                {item.hanzi}
              </div>
              <div className="feedback__details">
                <PinyinText pinyin={item.pinyin} className="feedback__pinyin" />
                <div className="feedback__meaning">{item.meaning}</div>
                <p className="feedback__note">{item.note}</p>
              </div>
              <SpeakButton text={item.hanzi} size="sm" variant="soft" />
            </div>

            <div className="feedback__actions">
              {canRetry ? (
                <>
                  <button type="button" className="btn btn--primary" onClick={retry}>
                    <RotateCcw size={17} aria-hidden="true" />
                    Try once more
                  </button>
                  <button ref={continueRef} type="button" className="btn btn--ghost" onClick={finish}>
                    Continue
                  </button>
                </>
              ) : (
                <button ref={continueRef} type="button" className="btn btn--primary" onClick={finish}>
                  Continue
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
