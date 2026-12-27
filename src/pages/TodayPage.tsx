import {
  ArrowRight,
  AudioLines,
  BookOpen,
  CheckCircle2,
  Ear,
  PhoneCall,
  PlayCircle,
  Repeat2,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { ALL_ITEMS, MISSIONS, countActivities, estimateMinutes } from '../data/course';
import { CALLS } from '../data/calls';
import { STORIES } from '../data/stories';
import {
  completedCallCount,
  completedStoryCount,
  dueCount,
  dueForecast,
  getStreak,
  learnedCount,
  learnedItemIdsByDue,
  nextMission,
  REVIEW_LIMIT,
  streakRepairDay,
  weakItemIds,
} from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { formatLongDate, pluralize } from '../lib/format';
import { REVIEW_MODE_LABEL, sessionSpecHref } from '../lib/sessionSpec';
import { HanziDemo } from '../components/HanziDemo';
import { PinyinText } from '../components/PinyinText';
import { Seal } from '../components/Seal';
import { WeekStrip } from '../components/Shell';

export function TodayPage() {
  const { progress, repairStreak } = useProgress();
  const now = Date.now();
  const next = nextMission(progress);
  const due = dueCount(progress, now);
  const learned = learnedCount(progress);
  const streak = getStreak(progress, now);
  const savedSession = progress.session;
  const repairDay = streakRepairDay(progress, now);
  const weak = weakItemIds(progress).slice(0, 8);
  const forecast = dueForecast(progress, now, 3);
  const dueBatch = Math.min(due, REVIEW_LIMIT);
  const callsTaken = completedCallCount(progress);
  const storiesRead = completedStoryCount(progress);
  const bestCallScore = CALLS.reduce<number | null>((best, call) => {
    const score = progress.calls[call.id]?.bestScore;
    if (typeof score !== 'number') return best;
    return best === null ? score : Math.max(best, score);
  }, null);
  const bestStoryScore = STORIES.reduce<number | null>((best, story) => {
    const score = progress.stories[story.id]?.bestScore;
    if (typeof score !== 'number') return best;
    return best === null ? score : Math.max(best, score);
  }, null);
  const nextDueAt = learnedItemIdsByDue(progress)
    .map((id) => progress.records[id]?.dueAt)
    .filter((value): value is number => typeof value === 'number' && value > now)
    .sort((a, b) => a - b)[0];

  // One clear plan for today, sized to the time the learner has.
  const planSteps: { label: string; minutes: number; to: string }[] = [];
  let planTitle = '';
  let planSummary = '';
  let planCta = '';
  let planTo = '/today';
  if (savedSession) {
    if (savedSession.spec.type === 'mission') {
      const savedSpec = savedSession.spec;
      const savedMission = MISSIONS.find((mission) => mission.id === savedSpec.missionId);
      const label = savedMission ? `Mission ${savedMission.number} · ${savedMission.title}` : 'Mission';
      planTitle = 'Pick up where you left off';
      planSummary = `${label} is saved at step ${savedSession.index + 1}. Your place is kept until you finish.`;
      planCta = 'Continue session';
      planTo = sessionSpecHref(savedSession.spec);
      planSteps.push({ label: `Continue ${label}`, minutes: savedMission ? estimateMinutes(savedMission) : 5, to: planTo });
    } else {
      const label = REVIEW_MODE_LABEL[savedSession.spec.mode];
      planTitle = 'Pick up where you left off';
      planSummary = `Your review is saved at step ${savedSession.index + 1}. The same words are waiting.`;
      planCta = 'Continue review';
      planTo = sessionSpecHref(savedSession.spec);
      planSteps.push({ label: `Continue ${label.toLowerCase()}`, minutes: 2, to: planTo });
    }
  } else {
    if (due > 0) {
      planSteps.push({
        label: `Review ${pluralize(dueBatch, 'due word')}`,
        minutes: Math.max(1, Math.round(dueBatch * 0.25)),
        to: '/session/review?mode=due',
      });
    }
    if (next) {
      planSteps.push({
        label: `Mission ${next.number} · ${next.title}`,
        minutes: estimateMinutes(next),
        to: `/session/mission/${next.id}`,
      });
    }
    if (planSteps.length === 0 && weak.length > 0) {
      planSteps.push({ label: `Practice ${pluralize(weak.length, 'weak word')}`, minutes: 2, to: '/session/review?mode=weak' });
    }
    if (planSteps.length === 0) {
      planSteps.push({
        label: learned > 0 ? `Practice all ${learned} learned words` : 'Finish your first lesson',
        minutes: 2,
        to: learned > 0 ? '/session/review?mode=all' : '/start',
      });
    }
    const totalMinutes = planSteps.reduce((sum, step) => sum + step.minutes, 0);
    planTitle = due > 0 ? 'Start with a quick review' : next ? 'One short lesson is your next step' : 'Keep your words warm';
    planSummary = `${due > 0 ? `${pluralize(dueBatch, 'word')} ${dueBatch === 1 ? 'is' : 'are'} ready now. ` : ''}${
      next ? `Then Mission ${next.number}: ${next.promise} ` : ''
    }About ${totalMinutes} ${totalMinutes === 1 ? 'minute' : 'minutes'} in total.`;
    planCta = planSteps.length > 1 ? 'Start today’s plan' : planSteps[0].label;
    planTo = planSteps[0].to;
  }
  const planMinutes = planSteps.reduce((sum, step) => sum + step.minutes, 0);

  const allDone = next === null;
  let heroChar = '谢';
  if (next) {
    const writeSpec = next.script.find((spec) => spec.type === 'write');
    heroChar = writeSpec && writeSpec.type === 'write' ? writeSpec.char : next.title[0];
  }

  return (
    <div className="page page--today">
      <header className="page-head">
        <p className="eyebrow">{formatLongDate()}</p>
        <h1 className="page-title">Today</h1>
        <p className="page-lede">
          {allDone
            ? `All ${MISSIONS.length} missions are met. A short review keeps the sounds warm.`
            : 'A few minutes of sound is a full lesson. Start where you left off.'}
        </p>
      </header>

      <section className="card daily-plan" aria-labelledby="daily-plan-title">
        <div className="daily-plan__head">
          <p className="eyebrow eyebrow--plain">
            <Sparkles size={14} aria-hidden="true" /> Today&rsquo;s plan
          </p>
          <span className="daily-plan__time">About {planMinutes} min</span>
        </div>
        <h2 id="daily-plan-title" className="daily-plan__title">
          {planTitle}
        </h2>
        <p className="daily-plan__summary">{planSummary}</p>
        <ol className="daily-plan__steps">
          {planSteps.map((step, index) => (
            <li key={`${step.to}-${index}`} className="daily-plan__step">
              <span className="daily-plan__num" aria-hidden="true">
                {index + 1}
              </span>
              <span className="daily-plan__label">{step.label}</span>
              <span className="daily-plan__step-time">{step.minutes} min</span>
            </li>
          ))}
        </ol>
        <div className="daily-plan__actions">
          <button type="button" className="btn btn--primary btn--lg" onClick={() => navigate(planTo)}>
            {savedSession ? <PlayCircle size={18} aria-hidden="true" /> : null}
            {planCta}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/progress')}>
            See weekly recap
          </button>
        </div>
        <p className="daily-plan__forecast">
          <span>Review forecast:</span>
          {forecast.map((day) => (
            <span key={day.key}>
              {day.label} · {pluralize(day.count, 'word')}
            </span>
          ))}
        </p>
      </section>

      {repairDay ? (
        <section className="card repair-card" aria-label="Streak repair">
          <div>
            <p className="repair-card__title">
              <Wrench size={16} aria-hidden="true" /> One missed day interrupted your streak
            </p>
            <p className="repair-card__body">
              Use one rest-day repair to reconnect yesterday. No guilt, no lost work.
            </p>
          </div>
          <button type="button" className="btn btn--secondary" onClick={repairStreak}>
            Use rest-day repair
          </button>
        </section>
      ) : null}


      {next ? (
        <section className="mission-hero card" aria-labelledby="today-mission-title">
          <div className="mission-hero__body">
            <div className="mission-hero__kicker">
              <Seal char={next.numeral} tone="outline" size={36} />
              <span className="eyebrow eyebrow--plain">
                Mission {next.number} of {MISSIONS.length} · {next.english}
              </span>
            </div>

            <h2 id="today-mission-title" className="mission-hero__title">
              <span className="hanzi hanzi--hero" lang="zh-Hans">
                {next.title}
              </span>
              <PinyinText pinyin={next.titlePinyin} className="mission-hero__pinyin" />
            </h2>

            <p className="mission-hero__promise">{next.promise}</p>

            <ul className="meta-row" aria-label="Mission details">
              <li>{pluralize(next.items.length, 'new word')}</li>
              <li>{next.script.length} steps</li>
              <li>about {estimateMinutes(next)} minutes</li>
            </ul>

            <div className="mission-hero__actions">
              <button
                type="button"
                className="btn btn--secondary btn--lg"
                onClick={() => navigate(`/session/mission/${next.id}`)}
              >
                Begin mission
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              <a
                className="btn btn--ghost"
                href={`#/missions/${next.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  navigate(`/missions/${next.id}`);
                }}
              >
                Preview words
              </a>
            </div>
          </div>

          <div className="mission-hero__stage">
            <div className="stage-frame">
              <HanziDemo char={heroChar} ariaLabel={`Stroke order for ${heroChar}`}>
                <span className="stage-caption">
                  You&rsquo;ll write <span className="hanzi">{heroChar}</span>
                </span>
              </HanziDemo>
            </div>
            <p className="stage-note">Watch the strokes, then draw them yourself inside the mission.</p>
          </div>
        </section>
      ) : (
        <section className="mission-hero mission-hero--done card" aria-labelledby="today-done-title">
          <div className="mission-hero__body">
            <div className="mission-hero__kicker">
              <span className="eyebrow eyebrow--plain">Course complete</span>
            </div>
            <h2 id="today-done-title" className="mission-hero__title mission-hero__title--done">
              All {MISSIONS.length} missions are yours.
            </h2>
            <p className="mission-hero__promise">
              From {MISSIONS[0].title} to {MISSIONS[MISSIONS.length - 1].title} — {learned} everyday words you can read,
              write, and say. Keep them close with a short review.
            </p>
            <div className="seal-row" aria-label="Completed missions">
              {MISSIONS.map((mission) => (
                <Seal key={mission.id} char={mission.numeral} tone="filled" size={38} label={`Mission ${mission.number} complete`} />
              ))}
            </div>
            <div className="mission-hero__actions">
              <button
                type="button"
                className="btn btn--primary btn--lg"
                onClick={() => navigate(due > 0 ? '/review' : '/session/review?mode=all')}
              >
                {due > 0 ? `Review ${pluralize(due, 'due word')}` : 'Practice all words'}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => navigate('/missions')}>
                Revisit a mission
              </button>
            </div>
          </div>
          <div className="mission-hero__stage">
            <div className="stage-frame">
              <HanziDemo char="谢" ariaLabel="Stroke order for 谢">
                <span className="stage-caption">
                  <span className="hanzi">谢谢</span> for learning
                </span>
              </HanziDemo>
            </div>
          </div>
        </section>
      )}

      <section className="today-desk" aria-labelledby="desk-title">
        <div className="section-head">
          <h2 id="desk-title" className="section-title">
            On the desk
          </h2>
          <span className="section-meta">
            {learned} of {ALL_ITEMS.length} words met
          </span>
        </div>

        <div className="desk-grid">
          <article className="tile tile--wide card">
            <div className="tile__top">
              <span className="tile__icon" aria-hidden="true">
                <PhoneCall size={19} />
              </span>
              <h3 className="tile__title">Call 小满</h3>
            </div>
            <p className="tile__stat">
              {bestCallScore !== null ? (
                <>
                  <span className="stat-number">{bestCallScore}%</span>
                  <span>best first-try average</span>
                </>
              ) : callsTaken > 0 ? (
                <>
                  <span className="stat-number">{callsTaken}</span>
                  <span>{callsTaken === 1 ? 'call taken, self-rated' : 'calls taken, self-rated'}</span>
                </>
              ) : (
                <span className="tile__stat-quiet">Four short role-plays</span>
              )}
            </p>
            <p className="tile__body">
              A scripted call with an illustrated tutor: hear her line, say yours, and see each character the browser
              caught. Greetings, teahouse, restaurant, new friend.
            </p>
            <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/call')}>
              <PhoneCall size={17} aria-hidden="true" />
              {callsTaken > 0 ? 'Open the call studio' : 'Call 小满'}
            </button>
          </article>

          <article className="tile tile--wide card">
            <div className="tile__top">
              <span className="tile__icon" aria-hidden="true">
                <BookOpen size={19} />
              </span>
              <h3 className="tile__title">Stories</h3>
            </div>
            <p className="tile__stat">
              <span className="stat-number">{storiesRead}</span>
              <span>of {STORIES.length} stories read aloud</span>
            </p>
            <p className="tile__body">
              Six graded pieces with pinyin, English, glossary and quick comprehension checks. Read along, or read
              aloud sentence by sentence and hear what landed.
              {bestStoryScore !== null ? ` Best first-read average: ${bestStoryScore}%.` : ''}
            </p>
            <button type="button" className="btn btn--secondary btn--block" onClick={() => navigate('/stories')}>
              <BookOpen size={17} aria-hidden="true" />
              {storiesRead > 0 ? 'Keep reading' : 'Open the reading room'}
            </button>
          </article>

          <article className="tile card">
            <div className="tile__top">
              <span className="tile__icon" aria-hidden="true">
                <Repeat2 size={19} />
              </span>
              <h3 className="tile__title">Review</h3>
            </div>
            {due > 0 ? (
              <>
                <p className="tile__stat">
                  <span className="stat-number">{due}</span>
                  <span>{due === 1 ? 'word is ready' : 'words are ready'}</span>
                </p>
                <p className="tile__body">
                  A two-minute recall check. Get a word right and it moves further out on the calendar.
                </p>
                <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/review')}>
                  Review {pluralize(due, 'word')}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </>
            ) : learned === 0 ? (
              <>
                <p className="tile__stat tile__stat--quiet">
                  <span>Nothing scheduled yet</span>
                </p>
                <p className="tile__body">
                  Words you meet come back here: first after ten minutes, then after a day, three days, a week.
                </p>
                <button type="button" className="btn btn--secondary btn--block" onClick={() => navigate('/review')}>
                  How review works
                </button>
              </>
            ) : (
              <>
                <p className="tile__stat tile__stat--quiet">
                  <span>
                    <CheckCircle2 size={18} aria-hidden="true" /> All caught up
                  </span>
                </p>
                <p className="tile__body">
                  {nextDueAt
                    ? `Next review ${new Date(nextDueAt).toLocaleString('en-US', { weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false })}.`
                    : 'Your next review is on its way.'}{' '}
                  Words spread out to one day, three days, a week, and beyond.
                </p>
                <button type="button" className="btn btn--secondary btn--block" onClick={() => navigate('/review')}>
                  Open review
                </button>
              </>
            )}
          </article>

          <article className="tile card">
            <div className="tile__top">
              <span className="tile__icon" aria-hidden="true">
                <Ear size={19} />
              </span>
              <h3 className="tile__title">Tone Gym</h3>
            </div>
            <p className="tile__stat">
              {progress.toneGymBest !== null ? (
                <>
                  <span className="stat-number">{progress.toneGymBest}</span>
                  <span className="stat-denom">/ 10 best</span>
                </>
              ) : (
                <span className="tile__stat-quiet">Ten rounds</span>
              )}
            </p>
            <p className="tile__body">
              Hear one syllable, pick its tone. Trains the ear that no spelling rule can replace.
            </p>
            <button
              type="button"
              className="btn btn--secondary btn--block"
              onClick={() => navigate('/pinyin?focus=tone-gym')}
            >
              <AudioLines size={17} aria-hidden="true" />
              {progress.toneGymBest !== null ? 'Train again' : 'Train your ear'}
            </button>
          </article>

          <article className="tile card">
            <div className="tile__top">
              <span className="tile__icon" aria-hidden="true">
                <AudioLines size={19} />
              </span>
              <h3 className="tile__title">Pinyin lab</h3>
            </div>
            <p className="tile__stat">
              <span className="tone-peek" aria-hidden="true" lang="zh-Latn-pinyin">
                <span className="tone-1">mā</span>
                <span className="tone-2">má</span>
                <span className="tone-3">mǎ</span>
                <span className="tone-4">mà</span>
                <span className="tone-0">ma</span>
              </span>
            </p>
            <p className="tile__body">
              Five tones, three sound families, and the spelling rules that catch everyone.
            </p>
            <button type="button" className="btn btn--secondary btn--block" onClick={() => navigate('/pinyin')}>
              Open the lab
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </article>
        </div>
      </section>

      <section className="card mobile-week" aria-label="Your week">
        <WeekStrip progress={progress} />
        <p className="mobile-week__note">
          {learned} of {ALL_ITEMS.length} words met · {streak > 0 ? `${streak}-day streak` : 'no streak yet'}
        </p>
      </section>

      <p className="today-footnote">
        {next && countActivities(next).write > 0
          ? `Mission ${next.number} asks you to write ${countActivities(next).write} character${countActivities(next).write === 1 ? '' : 's'} by hand — stroke data is included, nothing to install.`
          : 'No account, no ads. Your progress stays in this browser.'}
      </p>
    </div>
  );
}
