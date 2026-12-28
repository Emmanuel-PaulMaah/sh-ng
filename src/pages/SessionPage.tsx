import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Download, X } from 'lucide-react';
import { MISSION_BY_ID, MISSIONS, getItem } from '../data/course';
import { formatDueAt, formatPercent, pluralize } from '../lib/format';
import {
  dueItemIds,
  learnedItemIdsByDue,
  nextMission,
  REVIEW_LIMIT,
  summarizeResults,
  weakItemIds,
  type Progress,
} from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { buildMissionSteps, buildReviewSteps, buildSpeakReviewSteps, type SessionStep } from '../lib/session';
import { REVIEW_MODE_LABEL, sameSessionSpec } from '../lib/sessionSpec';
import type { ReviewMode, SavedSession, SessionSpec, StepResult } from '../lib/types';
import { downloadProgressBackup } from '../components/BackupControls';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PinyinText } from '../components/PinyinText';
import { Seal } from '../components/Seal';
import { SpeakButton } from '../components/SpeakerButton';
import { ChoiceStep } from '../components/steps/ChoiceStep';
import { LearnStep } from '../components/steps/LearnStep';
import { SpeakStep } from '../components/steps/SpeakStep';
import { WriteStep } from '../components/steps/WriteStep';

type Plan =
  | {
      kind: 'mission';
      mission: NonNullable<(typeof MISSION_BY_ID)[string]>;
      steps: SessionStep[];
      exitTo: string;
      barTitle: string;
    }
  | {
      kind: 'review';
      mode: ReviewMode;
      itemIds: string[];
      steps: SessionStep[];
      exitTo: string;
      barTitle: string;
    }
  | {
      kind: 'empty';
      barTitle: string;
      title: string;
      body: string;
      exitTo: string;
      primary: { label: string; to: string };
      secondary?: { label: string; to: string };
    };

function resolvePlan(spec: SessionSpec, progress: Progress, saved: SavedSession | null): Plan {
  if (spec.type === 'mission') {
    const mission = MISSION_BY_ID[spec.missionId];
    if (!mission) {
      return {
        kind: 'empty',
        barTitle: 'Mission',
        title: 'That mission isn\u2019t here.',
        body: 'It may have been renamed, or the link had a typo. Pick a mission from the list and you\u2019re set.',
        exitTo: '/missions',
        primary: { label: 'See all missions', to: '/missions' },
      };
    }
    return {
      kind: 'mission',
      mission,
      steps: buildMissionSteps(mission),
      exitTo: `/missions/${mission.id}`,
      barTitle: `Mission ${mission.number} \u00b7 ${mission.title}`,
    };
  }

  const mode = spec.mode;
  const learned = learnedItemIdsByDue(progress);
  const take = Math.max(1, Math.min(20, spec.take ?? REVIEW_LIMIT));
  const savedIds =
    saved?.spec.type === 'review' && saved.itemIds?.length
      ? saved.itemIds.filter((id) => Boolean(progress.records[id]))
      : null;
  let ids: string[];
  if (savedIds?.length) ids = savedIds;
  else if (mode === 'all') ids = learned;
  else if (mode === 'weak') ids = weakItemIds(progress).slice(0, take);
  else if (mode === 'missed') ids = (spec.ids ?? []).slice(0, take);
  else if (mode === 'speak') ids = learned.slice(0, take);
  else ids = dueItemIds(progress).slice(0, take);
  const barTitle = `Review \u00b7 ${REVIEW_MODE_LABEL[mode].toLowerCase()}`;

  if (ids.length === 0) {
    if (mode === 'weak') {
      return {
        kind: 'empty',
        barTitle,
        title: 'No weak words yet.',
        body: 'When you miss a word in review, it joins this deck so you can practise it again whenever you like.',
        exitTo: '/review',
        primary: { label: 'Back to review', to: '/review' },
        secondary: { label: 'Back to Today', to: '/today' },
      };
    }
    if (learned.length === 0) {
      return {
        kind: 'empty',
        barTitle,
        title: mode === 'speak' ? 'No words to speak yet.' : 'Nothing to review yet.',
        body: 'Meet a few words in a mission first. They come back here ten minutes later, then again after a day, three days, and a week.',
        exitTo: '/review',
        primary: { label: 'Open the first mission', to: '/missions/hello' },
        secondary: { label: 'Back to Today', to: '/today' },
      };
    }
    const now = Date.now();
    const nextDue = learned
      .map((id) => progress.records[id]?.dueAt ?? 0)
      .filter((dueAt) => dueAt > now)
      .sort((a, b) => a - b)[0];
    const when = nextDue ? ` Your next review is ${formatDueAt(nextDue, now)}.` : '';
    return {
      kind: 'empty',
      barTitle,
      title: 'Nothing is due right now.',
      body: `${when} You can come back then, or practice all ${pluralize(learned.length, 'learned word')} now.`.trim(),
      exitTo: '/review',
      primary: { label: `Practice all ${learned.length} words`, to: '/session/review?mode=all' },
      secondary: { label: 'Back to review', to: '/review' },
    };
  }

  return {
    kind: 'review',
    mode,
    itemIds: ids,
    steps:
      mode === 'speak'
        ? buildSpeakReviewSteps(ids)
        : buildReviewSteps(ids, `review-${mode}-${ids.join('-')}`),
    exitTo: '/review',
    barTitle,
  };
}

export function SessionPage({ spec }: { spec: SessionSpec }) {
  const { progress, completeMission, finishReview, saveSession, saveMetWords } = useProgress();
  const saved =
    progress.session && sameSessionSpec(progress.session.spec, spec) ? progress.session : null;
  const [plan] = useState<Plan>(() => resolvePlan(spec, progress, saved));
  const planStepCount = plan.kind === 'empty' ? 0 : plan.steps.length;
  const restored = saved && saved.index > 0 && saved.index < planStepCount ? saved : null;
  const [index, setIndex] = useState(restored?.index ?? 0);
  const [results, setResults] = useState<StepResult[]>(restored?.results.slice(0, restored.index) ?? []);
  const [finished, setFinished] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const lockRef = useRef(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    lockRef.current = false;
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [index]);

  const handleDone = useCallback(
    (result: StepResult) => {
      if (lockRef.current || plan.kind === 'empty') return;
      lockRef.current = true;
      const next = [...results, result];
      setResults(next);
      if (index + 1 >= plan.steps.length) {
        if (plan.kind === 'mission') completeMission(plan.mission, next);
        else finishReview(next);
        setFinished(true);
        window.scrollTo(0, 0);
        window.setTimeout(() => mainRef.current?.focus({ preventScroll: true }), 0);
      } else {
        const nextIndex = index + 1;
        setIndex(nextIndex);
        saveSession({
          spec,
          itemIds: plan.kind === 'review' ? plan.itemIds : undefined,
          index: nextIndex,
          results: next,
          savedAt: Date.now(),
        });
      }
    },
    [plan, results, index, completeMission, finishReview, saveSession, spec],
  );

  if (plan.kind === 'empty') {
    return (
      <div className="session">
        <header className="session-bar">
          <div className="session-bar__inner">
            <button
              type="button"
              className="icon-btn"
              aria-label="Go back"
              onClick={() => navigate(plan.exitTo)}
            >
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
            <div className="session-bar__info">
              <div className="session-bar__row">
                <span className="session-bar__title">{plan.barTitle}</span>
              </div>
            </div>
          </div>
        </header>
        <main className="session-main session-main--empty" ref={mainRef} tabIndex={-1}>
          <div className="empty-card card">
            <h1 className="empty-card__title">{plan.title}</h1>
            <p className="empty-card__body">{plan.body}</p>
            <div className="empty-card__actions">
              <button type="button" className="btn btn--primary" onClick={() => navigate(plan.primary.to)}>
                {plan.primary.label}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
              {plan.secondary ? (
                <button type="button" className="btn btn--secondary" onClick={() => navigate(plan.secondary!.to)}>
                  {plan.secondary.label}
                </button>
              ) : null}
            </div>
          </div>
        </main>
      </div>
    );
  }

  const steps = plan.steps;
  const step = steps[index];
  const progressValue = finished ? steps.length : index;
  const progressPercent = steps.length ? (progressValue / steps.length) * 100 : 0;

  const exit = () => {
    setConfirmLeave(false);
    if (plan.kind === 'mission' && results.length > 0) saveMetWords(plan.mission, results);
    navigate(plan.exitTo);
  };

  return (
    <div className="session">
      <header className="session-bar">
        <div className="session-bar__inner">
          <button
            type="button"
            className="icon-btn"
            aria-label={finished ? 'Close summary' : 'Leave session'}
            onClick={() => {
              if (finished) navigate(plan.exitTo);
              else setConfirmLeave(true);
            }}
          >
            <X size={20} aria-hidden="true" />
          </button>
          <div className="session-bar__info">
            <div className="session-bar__row">
              <span className="session-bar__title">
                {plan.kind === 'mission' ? (
                  <>
                    Mission {plan.mission.number} <span className="hanzi session-bar__hanzi">{plan.mission.title}</span>
                  </>
                ) : (
                  plan.barTitle
                )}
              </span>
              <span className="session-bar__count">
                {finished ? 'Complete' : `Step ${index + 1} of ${steps.length}`}
              </span>
            </div>
            <div
              className="progress-track progress-track--session"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={steps.length}
              aria-valuenow={progressValue}
              aria-label="Session progress"
            >
              <span className="progress-track__fill" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        </div>
      </header>

      <main className="session-main" ref={mainRef} tabIndex={-1}>
        <div className="session-stage" key={finished ? 'summary' : `step-${index}`}>
          {finished ? (
            plan.kind === 'mission' ? (
              <MissionSummary mission={plan.mission} results={results} />
            ) : (
              <ReviewSummary
                results={results}
                mode={plan.mode}
                speakTotal={plan.steps.filter((item) => item.kind === 'speak').length}
              />
            )
          ) : step ? (
            <StepView step={step} onDone={handleDone} />
          ) : null}
        </div>
      </main>

      <ConfirmDialog
        open={confirmLeave}
        title="Leave this session?"
        body="Your place is saved. Words you already learned are kept. You can continue from Today whenever you like."
        confirmLabel="Save and leave"
        cancelLabel="Keep going"
        onConfirm={exit}
        onCancel={() => setConfirmLeave(false)}
      />
    </div>
  );
}

function StepView({ step, onDone }: { step: SessionStep; onDone: (result: StepResult) => void }) {
  switch (step.kind) {
    case 'learn':
      return (
        <LearnStep
          item={step.item}
          onContinue={() => onDone({ kind: 'learn', status: 'learned', itemId: step.item.id })}
        />
      );
    case 'listen':
    case 'pinyin':
    case 'read':
      return <ChoiceStep step={step} onDone={onDone} />;
    case 'write':
      return <WriteStep step={step} onDone={onDone} />;
    case 'speak':
      return <SpeakStep step={step} onDone={onDone} />;
  }
}

// ---------------------------------------------------------------------------
// Summary screens
// ---------------------------------------------------------------------------

function MissionSummary({
  mission,
  results,
}: {
  mission: {
    id: string;
    number: number;
    numeral: string;
    title: string;
    titlePinyin: string;
    english: string;
    canDo: string;
  };
  results: StepResult[];
}) {
  const { progress, markBackupAsked } = useProgress();
  const stats = summarizeResults(results);
  const next = nextMission(progress);
  const writeTotal = results.filter((result) => result.kind === 'write').length;
  const speakTotal = results.filter((result) => result.kind === 'speak').length;
  const learnedTotal = results.filter((result) => result.kind === 'learn').length;

  return (
    <section className="summary" aria-labelledby="summary-title">
      <div className="summary__seal">
        <Seal char={mission.numeral} tone="filled" size={92} className="seal--stamp" label={`Mission ${mission.number} complete`} />
      </div>

      <p className="eyebrow">
        Mission {mission.number} of {MISSIONS.length} · {mission.english}
      </p>
      <h1 id="summary-title" className="summary__title">
        Mission complete.
      </h1>
      <p className="summary__lede">
        <span className="hanzi summary__word" lang="zh-Hans">
          {mission.title}
        </span>{' '}
        <PinyinText pinyin={mission.titlePinyin} /> is yours. {mission.canDo} Your new words return in ten minutes
        for a quick review, then space out over the following days.
      </p>

      <div className="summary__word-card card">
        <div className="summary__word-main">
          <span className="hanzi summary__word-hanzi" lang="zh-Hans">
            {mission.title}
          </span>
          <div>
            <PinyinText pinyin={mission.titlePinyin} className="pinyin-display pinyin-display--sm" />
            <div className="summary__word-english">{mission.english}</div>
          </div>
        </div>
        <SpeakButton text={mission.title} size="md" variant="soft" label="Hear it again" />
      </div>

      <dl className="summary__stats">
        <div className="summary-stat card">
          <dt>Accuracy</dt>
          <dd>
            <span className="summary-stat__value">
              {stats.accuracy === null ? '—' : formatPercent(stats.accuracy)}
            </span>
            <span className="summary-stat__sub">
              {stats.scored ? `${stats.correct} of ${stats.scored} checks` : 'no scored checks'}
            </span>
          </dd>
        </div>
        <div className="summary-stat card">
          <dt>Words practiced</dt>
          <dd>
            <span className="summary-stat__value">{learnedTotal}</span>
            <span className="summary-stat__sub">with sound and notes</span>
          </dd>
        </div>
        <div className="summary-stat card">
          <dt>Characters written</dt>
          <dd>
            <span className="summary-stat__value">
              {stats.written}
              <span className="summary-stat__of"> / {writeTotal}</span>
            </span>
            <span className="summary-stat__sub">stroke by stroke</span>
          </dd>
        </div>
        <div className="summary-stat card">
          <dt>Phrases spoken</dt>
          <dd>
            <span className="summary-stat__value">
              {stats.spoken}
              <span className="summary-stat__of"> / {speakTotal}</span>
            </span>
            <span className="summary-stat__sub">out loud</span>
          </dd>
        </div>
      </dl>

      {stats.skipped > 0 ? (
        <p className="summary__skipped">
          You skipped {pluralize(stats.skipped, 'step')}. Nothing is lost — every word from this mission still joins
          your review queue.
        </p>
      ) : null}

      {!progress.backupAsked ? (
        <div className="card backup-prompt">
          <div>
            <p className="backup-prompt__title">Keep this progress safe</p>
            <p className="backup-prompt__body">
              Your progress lives in this browser only. Download a backup file now so a cleared browser cannot
              erase it.
            </p>
          </div>
          <div className="backup-prompt__actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => {
                downloadProgressBackup(progress);
                markBackupAsked();
              }}
            >
              <Download size={16} aria-hidden="true" />
              Download backup
            </button>
            <button type="button" className="text-btn text-btn--quiet" onClick={markBackupAsked}>
              Not now
            </button>
          </div>
        </div>
      ) : null}

      <div className="summary__actions">
        {next ? (
          <>
            <button
              type="button"
              className="btn btn--primary btn--lg"
              onClick={() => navigate(`/missions/${next.id}`)}
            >
              Next: Mission {next.number} · {next.title}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate('/today')}>
              Back to Today
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn--primary btn--lg" onClick={() => navigate('/today')}>
              Back to Today
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => navigate('/review')}>
              Open review
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function ReviewSummary({
  results,
  mode,
  speakTotal,
}: {
  results: StepResult[];
  mode: ReviewMode;
  speakTotal: number;
}) {
  const stats = summarizeResults(results);
  const missedIds = Array.from(
    new Set(
      results
        .filter((result) => result.status === 'wrong' && result.itemId)
        .map((result) => result.itemId as string),
    ),
  );
  const missed = missedIds.map((id) => getItem(id));

  let title = 'Review finished.';
  if (stats.scored > 0) title = `${stats.correct} of ${stats.scored} recalled.`;

  return (
    <section className="summary" aria-labelledby="summary-title">
      <div className="summary__seal">
        <Seal char="好" tone="filled" size={92} className="seal--stamp" label="Review complete" />
      </div>

      <p className="eyebrow">Review · {REVIEW_MODE_LABEL[mode].toLowerCase()}</p>
      <h1 id="summary-title" className="summary__title">
        {title}
      </h1>
      <p className="summary__lede">
        {stats.scored > 0
          ? 'Words you recalled move further out on the calendar — up to a month. '
          : 'Nothing was scored this round. '}
        {missed.length > 0
          ? `${pluralize(missed.length, 'word')} will come back at ${formatDueAt(Date.now() + 10 * 60 * 1000)} and again until ${missed.length === 1 ? 'it feels' : 'they feel'} solid.`
          : stats.scored > 0
            ? 'Everything you answered is on track.'
            : 'Skipped words stay right where they were.'}
      </p>

      {missed.length > 0 ? (
        <div className="card missed-card">
          <div className="card-head">
            <h2 className="card-title">Worth another look</h2>
            <span className="card-count">{missed.length}</span>
          </div>
          <ul className="missed-list">
            {missed.map((item) => (
              <li key={item.id} className="missed-row">
                <span className="hanzi missed-row__hanzi" lang="zh-Hans">
                  {item.hanzi}
                </span>
                <span className="missed-row__meta">
                  <PinyinText pinyin={item.pinyin} />
                  <span>{item.meaning}</span>
                </span>
                <SpeakButton text={item.hanzi} size="sm" variant="soft" />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <dl className={`summary__stats ${speakTotal > 0 ? '' : 'summary__stats--three'}`.trim()}>
        <div className="summary-stat card">
          <dt>Recalled</dt>
          <dd>
            <span className="summary-stat__value">
              {stats.correct}
              <span className="summary-stat__of"> / {stats.scored}</span>
            </span>
            <span className="summary-stat__sub">
              {stats.scored ? formatPercent(stats.accuracy ?? 0) : 'not scored'}
            </span>
          </dd>
        </div>
        {speakTotal > 0 ? (
          <div className="summary-stat card">
            <dt>Spoken</dt>
            <dd>
              <span className="summary-stat__value">
                {stats.spoken}
                <span className="summary-stat__of"> / {speakTotal}</span>
              </span>
              <span className="summary-stat__sub">out loud</span>
            </dd>
          </div>
        ) : null}
        <div className="summary-stat card">
          <dt>To revisit</dt>
          <dd>
            <span className="summary-stat__value">{missed.length}</span>
            <span className="summary-stat__sub">
              {missed.length > 0 ? 'back in ten minutes' : stats.scored > 0 ? 'all clear' : 'nothing to retry'}
            </span>
          </dd>
        </div>
        <div className="summary-stat card">
          <dt>Skipped</dt>
          <dd>
            <span className="summary-stat__value">{stats.skipped}</span>
            <span className="summary-stat__sub">kept in place</span>
          </dd>
        </div>
      </dl>

      <div className="summary__actions">
        <button type="button" className="btn btn--primary btn--lg" onClick={() => navigate('/today')}>
          <CheckCircle2 size={18} aria-hidden="true" />
          Back to Today
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/review')}>
          View review schedule
        </button>
      </div>
    </section>
  );
}
