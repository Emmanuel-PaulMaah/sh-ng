import { useState } from 'react';
import { ArrowRight, CheckCircle2, Ear, PenLine, Mic } from 'lucide-react';
import { CHARACTER_INFO, getItem } from '../data/course';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import type { SessionStep } from '../lib/session';
import { PinyinText } from '../components/PinyinText';
import { Seal } from '../components/Seal';
import { SpeakButton } from '../components/SpeakerButton';
import { SpeakStep } from '../components/steps/SpeakStep';
import { WriteStep } from '../components/steps/WriteStep';

const HELLO = getItem('nihao');

const SPEAK_STEP: Extract<SessionStep, { kind: 'speak' }> = { kind: 'speak', item: HELLO, skill: 'production' };
const WRITE_STEP: Extract<SessionStep, { kind: 'write' }> = {
  kind: 'write',
  char: '你',
  info: CHARACTER_INFO['你'],
  contextItem: HELLO,
  skill: 'production',
};

const ORDER: Stage[] = ['intro', 'speak', 'write', 'done'];
type Stage = 'intro' | 'speak' | 'write' | 'done';

export function OnboardingPage() {
  const { completeOnboarding } = useProgress();
  const [stage, setStage] = useState<Stage>('intro');

  const finish = (to: string = '/today') => {
    completeOnboarding();
    navigate(to);
  };

  return (
    <div className="page onboarding">
      <header className="onboarding__top">
        <div className="onboarding__brand">
          <Seal char="声" tone="filled" size={34} label="shēng" />
          <span>shēng · your first two minutes</span>
        </div>
        {stage !== 'done' ? (
          <button type="button" className="text-btn text-btn--quiet" onClick={() => finish('/today')}>
            Skip for now
          </button>
        ) : null}
      </header>

      <div className="onboarding__steps" aria-label="First lesson progress">
        {ORDER.map((step, index) => {
          const current = ORDER.indexOf(stage);
          const state = index < current ? 'is-done' : index === current ? 'is-current' : '';
          return (
            <span key={step} className={`onboarding__dot ${state}`.trim()} aria-hidden="true">
              {index < current ? <CheckCircle2 size={14} /> : index + 1}
            </span>
          );
        })}
      </div>

      {stage === 'intro' ? (
        <section className="onboarding__card card" aria-labelledby="onboarding-title">
          <p className="eyebrow">One word. Hear it. Say it. Write it.</p>
          <h1 id="onboarding-title" className="onboarding__title">
            Your first word in Mandarin
          </h1>
          <p className="onboarding__lede">
            No account and no long setup. In about two minutes you will greet someone in Chinese.
          </p>

          <div className="onboarding__word">
            <span className="hanzi onboarding__hanzi" lang="zh-Hans">
              {HELLO.hanzi}
            </span>
            <PinyinText pinyin={HELLO.pinyin} className="pinyin-display" />
            <span className="onboarding__meaning">{HELLO.meaning}</span>
            <SpeakButton text={HELLO.hanzi} size="md" variant="soft" label="Hear 你好" />
          </div>

          <div className="tone-legend" aria-label="The five Mandarin tones">
            <span className="tone-legend__label">Five tones</span>
            <span className="tone-1" lang="zh-Latn-pinyin">mā <small>high</small></span>
            <span className="tone-2" lang="zh-Latn-pinyin">má <small>rising</small></span>
            <span className="tone-3" lang="zh-Latn-pinyin">mǎ <small>dip</small></span>
            <span className="tone-4" lang="zh-Latn-pinyin">mà <small>falling</small></span>
            <span className="tone-0" lang="zh-Latn-pinyin">ma <small>light</small></span>
          </div>

          <ul className="onboarding__tips">
            <li>
              <Ear size={16} aria-hidden="true" />
              <span>The coloured marks show the tone: how your voice rises or falls.</span>
            </li>
            <li>
              <Mic size={16} aria-hidden="true" />
              <span>You do not need a perfect accent. If the mic is blocked, record and compare.</span>
            </li>
            <li>
              <PenLine size={16} aria-hidden="true" />
              <span>Then trace one character stroke by stroke.</span>
            </li>
          </ul>

          <div className="onboarding__actions">
            <button type="button" className="btn btn--primary btn--lg" onClick={() => setStage('speak')}>
              Start
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : null}

      {stage === 'speak' ? <SpeakStep step={SPEAK_STEP} onDone={() => setStage('write')} /> : null}

      {stage === 'write' ? <WriteStep step={WRITE_STEP} onDone={() => setStage('done')} /> : null}

      {stage === 'done' ? (
        <section className="onboarding__card onboarding__card--done card" aria-labelledby="onboarding-done-title">
          <Seal char="好" tone="filled" size={72} label="First word complete" />
          <p className="eyebrow">First win</p>
          <h1 id="onboarding-done-title" className="onboarding__title">
            You can say <span className="hanzi" lang="zh-Hans">{HELLO.hanzi}</span>.
          </h1>
          <p className="onboarding__lede">
            That is your first word. Today will now give you one short plan: review words that are ready, then
            one small lesson.
          </p>
          <div className="onboarding__recap">
            <span className="hanzi" lang="zh-Hans">{HELLO.hanzi}</span>
            <PinyinText pinyin={HELLO.pinyin} />
            <span>{HELLO.meaning}</span>
          </div>
          <div className="onboarding__actions">
            <button type="button" className="btn btn--primary btn--lg" onClick={() => finish('/today')}>
              Continue to Today
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : null}

      <p className="onboarding__foot">
        Your progress stays in this browser. You can export a backup from the Progress page at any time.
      </p>
    </div>
  );
}
