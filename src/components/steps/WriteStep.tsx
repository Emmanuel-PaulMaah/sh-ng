import { useState } from 'react';
import { ArrowRight, PenLine } from 'lucide-react';
import type { SessionStep } from '../../lib/session';
import type { StepResult } from '../../lib/types';
import { HanziTrace } from '../HanziTrace';
import { PinyinText } from '../PinyinText';
import { SpeakButton } from '../SpeakerButton';

type WriteStepData = Extract<SessionStep, { kind: 'write' }>;

interface WriteStepProps {
  step: WriteStepData;
  onDone: (result: StepResult) => void;
}

export function WriteStep({ step, onDone }: WriteStepProps) {
  const [done, setDone] = useState(false);
  const { info, contextItem } = step;

  const skip = () => {
    onDone({ kind: 'write', status: 'skipped', char: step.char });
  };

  const finish = () => {
    onDone({ kind: 'write', status: 'correct', char: step.char, firstTry: true });
  };

  return (
    <div className="activity activity--write">
      <div className="activity__head">
        <div className="activity-tags">
          <span className="activity-tag">
            <PenLine size={16} aria-hidden="true" />
            Write
          </span>
          <span className="activity-skill">Production</span>
        </div>
        <h1 className="activity__title">
          Trace <span className="hanzi title-hanzi">{step.char}</span>
        </h1>
        <p className="activity__sub">Watch once, then draw each stroke in order. Miss a stroke and a red hint will show you the way.</p>
      </div>

      <div className="write-layout">
        <div className="write-info card">
          <div className="write-info__head">
            <div>
              <div className="write-info__pinyin">
                <PinyinText pinyin={info.pinyin} className="pinyin-display pinyin-display--sm" />
              </div>
              <div className="write-info__gloss">{info.gloss}</div>
            </div>
            <SpeakButton text={info.char} size="sm" variant="soft" />
          </div>

          <div className="write-info__context">
            <span className="meta-label">In context</span>
            <div className="write-info__word">
              <span className="hanzi write-info__word-hanzi" lang="zh-Hans">
                {contextItem.hanzi}
              </span>
              <div className="write-info__word-meta">
                <PinyinText pinyin={contextItem.pinyin} />
                <span>{contextItem.meaning}</span>
              </div>
            </div>
          </div>

          <p className="write-info__note">{info.note}</p>
        </div>

        <div className="write-board">
          <HanziTrace char={step.char} onComplete={() => setDone(true)} />
        </div>
      </div>

      <div className="activity__actions activity__actions--split">
        {!done ? (
          <>
            <button type="button" className="text-btn text-btn--quiet" onClick={skip}>
              Skip writing for now
            </button>
            <span className="hint-text">Finish the character to continue.</span>
          </>
        ) : (
          <>
            <span className="hint-text hint-text--success">Stroke by stroke. Well done.</span>
            <button type="button" className="btn btn--primary" onClick={finish}>
              Continue
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
