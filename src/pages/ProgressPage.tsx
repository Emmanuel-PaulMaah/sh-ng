import { ArrowRight, CalendarDays, ChartNoAxesColumn, Repeat2 } from 'lucide-react';
import { getItem } from '../data/course';
import { formatPercent, formatShortDate, pluralize } from '../lib/format';
import {
  addDays,
  dateKey,
  dueCount,
  dueForecast,
  getStreak,
  nextMission,
  progressTimeline,
  skillCounts,
  weakItemIds,
  weeklyStats,
  type DayActivity,
} from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { PinyinText } from '../components/PinyinText';
import { SpeakButton } from '../components/SpeakerButton';

const HEATMAP_WEEKS = 18;

interface HeatCell {
  key: string;
  level: 0 | 1 | 2 | 3 | 4;
  steps: number;
  isToday: boolean;
  isFuture: boolean;
  label: string;
}

function buildHeatmap(activity: Record<string, DayActivity>, now: number) {
  const today = new Date(now);
  const todayKey = dateKey(today);
  const mondayOffset = (today.getDay() + 6) % 7;
  const start = addDays(new Date(today.getFullYear(), today.getMonth(), today.getDate()), -mondayOffset - (HEATMAP_WEEKS - 1) * 7);
  const cells: HeatCell[] = [];
  let activeDays = 0;
  let totalSteps = 0;
  for (let week = 0; week < HEATMAP_WEEKS; week += 1) {
    for (let day = 0; day < 7; day += 1) {
      const date = addDays(start, week * 7 + day);
      const key = dateKey(date);
      const entry = activity[key];
      const steps = entry?.steps ?? 0;
      const isFuture = key > todayKey;
      if (!isFuture && steps > 0) {
        activeDays += 1;
        totalSteps += steps;
      }
      const level: HeatCell['level'] = isFuture || steps === 0 ? 0 : steps <= 4 ? 1 : steps <= 12 ? 2 : steps <= 28 ? 3 : 4;
      cells.push({
        key,
        level,
        steps,
        isToday: key === todayKey,
        isFuture,
        label: `${date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}: ${
          isFuture ? 'upcoming' : `${steps} ${steps === 1 ? 'step' : 'steps'}`
        }`,
      });
    }
  }
  return { cells, activeDays, totalSteps };
}

export function ProgressPage() {
  const { progress } = useProgress();
  const now = Date.now();
  const week = weeklyStats(progress, now);
  const forecast = dueForecast(progress, now, 4);
  const skills = skillCounts(progress);
  const timeline = progressTimeline(progress);
  const weak = weakItemIds(progress).slice(0, 8).map((id) => getItem(id));
  const due = dueCount(progress, now);
  const streak = getStreak(progress, now);
  const next = nextMission(progress);
  const skillRows = [
    { label: 'Heard', count: skills.hear, hint: 'listening and pinyin checks' },
    { label: 'Read', count: skills.read, hint: 'learned or read correctly' },
    { label: 'Written', count: skills.write, hint: 'traced stroke by stroke' },
    { label: 'Spoken', count: skills.speak, hint: 'said out loud' },
  ];
  const maxSkill = Math.max(1, skills.met);
  const heatmap = buildHeatmap(progress.activity, now);

  return (
    <div className="page page--progress">
      <header className="page-head">
        <h1 className="page-title">How it is going</h1>
        <p className="page-lede">
          A plain view of your week, your words, and the skills you have used. Everything here stays in this browser.
        </p>
      </header>

      <section className="progress-grid" aria-label="This week">
        <article className="card progress-stat">
          <span className="progress-stat__label">This week</span>
          <span className="progress-stat__value">{week.sessions}</span>
          <span className="progress-stat__sub">
            {week.sessions === 1 ? 'practice session' : 'practice sessions'} over {pluralize(week.activeDays, 'day')}
          </span>
        </article>
        <article className="card progress-stat">
          <span className="progress-stat__label">Recall this week</span>
          <span className="progress-stat__value">
            {week.accuracy === null ? '—' : formatPercent(week.accuracy)}
          </span>
          <span className="progress-stat__sub">
            {week.scored ? `${week.correct} right out of ${week.scored} checks` : 'no scored checks yet'}
          </span>
        </article>
        <article className="card progress-stat">
          <span className="progress-stat__label">Streak</span>
          <span className="progress-stat__value">{streak}</span>
          <span className="progress-stat__sub">{streak === 1 ? 'day in a row' : 'days in a row'}</span>
        </article>
        <article className="card progress-stat">
          <span className="progress-stat__label">Words learned</span>
          <span className="progress-stat__value">{skills.met}</span>
          <span className="progress-stat__sub">{due > 0 ? `${pluralize(due, 'word')} ready now` : 'nothing due right now'}</span>
        </article>
      </section>

      <section className="card progress-recap" aria-labelledby="recap-title">
        <div className="section-head">
          <h2 id="recap-title" className="section-title section-title--sm">
            Weekly recap
          </h2>
          <span className="section-meta">
            <CalendarDays size={15} aria-hidden="true" /> Monday to today
          </span>
        </div>
        <p className="progress-recap__body">
          {week.sessions === 0
            ? 'No sessions yet this week. Start with one short review or one mission. A single session is enough to begin.'
            : `${pluralize(week.steps, 'step')} practiced this week. ${
                week.accuracy !== null ? `You recalled ${formatPercent(week.accuracy)} of scored checks. ` : ''
              }${
                weak.length > 0
                  ? `Your weakest word right now is ${weak[0].hanzi} (${weak[0].pinyin}) — ${weak[0].meaning}.`
                  : 'No weak words are waiting. Keep reviewing when words come due.'
              }`}
        </p>
        <div className="progress-recap__actions">
          {due > 0 ? (
            <button type="button" className="btn btn--primary" onClick={() => navigate('/review')}>
              Review {pluralize(due, 'word')}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          ) : next ? (
            <button type="button" className="btn btn--primary" onClick={() => navigate('/today')}>
              Open today&rsquo;s plan
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={() => navigate('/review')}>
              Open review
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          )}
          {weak.length > 0 ? (
            <button type="button" className="btn btn--secondary" onClick={() => navigate('/session/review?mode=weak')}>
              <Repeat2 size={16} aria-hidden="true" />
              Practice weak words
            </button>
          ) : null}
        </div>
      </section>

      <div className="progress-two-col">
        <section className="card forecast-card" aria-labelledby="forecast-title">
          <div className="section-head">
            <h2 id="forecast-title" className="section-title section-title--sm">
              Review forecast
            </h2>
            <span className="section-meta">Next few days</span>
          </div>
          <ol className="forecast-list">
            {forecast.map((day) => (
              <li key={day.key} className={`forecast-day ${day.isToday ? 'is-today' : ''}`.trim()}>
                <span className="forecast-day__label">{day.label}</span>
                <span className="forecast-day__bar" aria-hidden="true">
                  <span
                    className="forecast-day__fill"
                    style={{ width: `${Math.min(100, day.count * 10)}%` }}
                  />
                </span>
                <span className="forecast-day__count">{pluralize(day.count, 'word')}</span>
              </li>
            ))}
          </ol>
          <p className="forecast-card__note">
            Today includes any word that is already due. A missed word returns sooner, so the bars can move.
          </p>
        </section>

        <section className="card skills-card" aria-labelledby="skills-title">
          <div className="section-head">
            <h2 id="skills-title" className="section-title section-title--sm">
              Words by skill
            </h2>
            <span className="section-meta">Out of {skills.met} learned</span>
          </div>
          <ul className="skills-list">
            {skillRows.map((row) => {
              return (
                <li key={row.label} className="skill-row">
                  <span className="skill-row__head">
                    <span className="skill-row__label">{row.label}</span>
                    <span className="skill-row__count">{row.count}</span>
                  </span>
                  <span className="skill-row__bar" aria-hidden="true">
                    <span className="skill-row__fill" style={{ width: `${Math.min(100, (row.count / maxSkill) * 100)}%` }} />
                  </span>
                  <span className="skill-row__hint">{row.hint}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="card heatmap-card" aria-labelledby="heatmap-title">
        <div className="section-head">
          <h2 id="heatmap-title" className="section-title section-title--sm">
            Practice heatmap
          </h2>
          <span className="section-meta">Last {HEATMAP_WEEKS} weeks</span>
        </div>
        <div className="heatmap">
          <div className="heatmap__days" aria-hidden="true">
            {['Mon', '', 'Wed', '', 'Fri', '', ''].map((label, index) => (
              <span key={`${label}-${index}`}>{label}</span>
            ))}
          </div>
          <div
            className="heatmap__grid"
            role="img"
            aria-label={`${pluralize(heatmap.activeDays, 'active day')} and ${pluralize(heatmap.totalSteps, 'practice step')} in the last ${HEATMAP_WEEKS} weeks`}
          >
            {heatmap.cells.map((cell) => (
              <span
                key={cell.key}
                className={`heatmap__cell is-level-${cell.level}${cell.isToday ? ' is-today' : ''}${cell.isFuture ? ' is-future' : ''}`}
                title={cell.label}
              />
            ))}
          </div>
        </div>
        <div className="heatmap__foot">
          <p className="heatmap__note">
            {heatmap.activeDays > 0
              ? `${pluralize(heatmap.activeDays, 'active day')} and ${pluralize(heatmap.totalSteps, 'practice step')} in the last ${HEATMAP_WEEKS} weeks.`
              : 'Your practice squares fill in as you learn. One short session lights up a day.'}
          </p>
          <span className="heatmap__legend" aria-hidden="true">
            Less
            <i className="heatmap__swatch is-level-0" />
            <i className="heatmap__swatch is-level-1" />
            <i className="heatmap__swatch is-level-2" />
            <i className="heatmap__swatch is-level-3" />
            <i className="heatmap__swatch is-level-4" />
            More
          </span>
        </div>
      </section>

      {weak.length > 0 ? (
        <section className="card weak-words-card" aria-labelledby="weak-words-title">
          <div className="section-head">
            <h2 id="weak-words-title" className="section-title section-title--sm">
              Words to revisit
            </h2>
            <span className="card-count">{weak.length}</span>
          </div>
          <ul className="weak-words-list">
            {weak.map((item) => (
              <li key={item.id} className="weak-word">
                <span className="hanzi weak-word__hanzi" lang="zh-Hans">
                  {item.hanzi}
                </span>
                <span className="weak-word__meta">
                  <PinyinText pinyin={item.pinyin} />
                  <span>{item.meaning}</span>
                </span>
                <SpeakButton text={item.hanzi} size="sm" variant="soft" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="card timeline-card" aria-labelledby="timeline-title">
        <div className="section-head">
          <h2 id="timeline-title" className="section-title section-title--sm">
            What you have finished
          </h2>
          <span className="section-meta">
            <ChartNoAxesColumn size={15} aria-hidden="true" /> {pluralize(timeline.length, 'activity', 'activities')}
          </span>
        </div>
        {timeline.length === 0 ? (
          <p className="timeline-empty">
            Finish a mission, a grammar lesson, a story, or a call and it will appear here as a simple timeline.
          </p>
        ) : (
          <ol className="timeline-list">
            {timeline.slice(0, 12).map((entry) => (
              <li key={entry.id} className="timeline-row">
                <span className={`timeline-row__dot timeline-row__dot--${entry.kind}`} aria-hidden="true" />
                <span className="timeline-row__body">
                  <span className="timeline-row__title">{entry.title}</span>
                  <span className="timeline-row__detail">{entry.detail}</span>
                </span>
                <span className="timeline-row__date">{formatShortDate(entry.when)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <p className="today-footnote">
        No account, no server, no tracking. Use Progress in More to export a backup file before you clear site data.
      </p>
    </div>
  );
}
