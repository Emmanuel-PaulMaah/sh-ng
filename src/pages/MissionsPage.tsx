import { ArrowRight, CheckCircle2, PlayCircle } from 'lucide-react';
import { ALL_ITEMS, MISSIONS, estimateMinutes } from '../data/course';
import { formatPercent, pluralize } from '../lib/format';
import { learnedCount, nextMission } from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { sessionSpecHref } from '../lib/sessionSpec';
import { PinyinText } from '../components/PinyinText';
import { Seal } from '../components/Seal';

export function MissionsPage() {
  const { progress } = useProgress();
  const learned = learnedCount(progress);
  const total = ALL_ITEMS.length;
  const next = nextMission(progress);
  const percent = Math.round((learned / total) * 100);
  const savedSpec = progress.session?.spec.type === 'mission' ? progress.session.spec : null;
  const saved = savedSpec ? progress.session : null;
  const savedMission = savedSpec ? MISSIONS.find((mission) => mission.id === savedSpec.missionId) : null;

  return (
    <div className="page page--missions">
      <header className="page-head">
        <p className="eyebrow">Course</p>
        <h1 className="page-title">{MISSIONS.length} missions</h1>
        <p className="page-lede">
          Everyday Mandarin, from your first hello to asking directions, talking about family, and buying fruit. Each
          mission takes a few minutes and ends with words you can use the same day.
        </p>
      </header>

      <section className="course-meter card" aria-label="Course progress">
        <div className="course-meter__row">
          <span className="course-meter__label">Words met</span>
          <span className="course-meter__value">
            <strong>{learned}</strong> of {total}
          </span>
        </div>
        <div className="progress-track progress-track--slim" aria-hidden="true">
          <span className="progress-track__fill" style={{ width: `${percent}%` }} />
        </div>
      </section>

      {saved && savedSpec && savedMission ? (
        <section className="card hub-resume" aria-label="Continue mission">
          <div>
            <p className="eyebrow eyebrow--plain">Continue where you left off</p>
            <p className="hub-resume__title">
              Mission {savedMission.number} · <span className="hanzi" lang="zh-Hans">{savedMission.title}</span>
            </p>
            <p className="hub-resume__meta">
              Step {saved.index + 1} of {savedMission.script.length} · your place is saved
            </p>
          </div>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => navigate(sessionSpecHref(savedSpec))}
          >
            <PlayCircle size={17} aria-hidden="true" />
            Continue mission
          </button>
        </section>
      ) : null}

      <ol className="mission-list">
        {MISSIONS.map((mission) => {
          const completion = progress.completed[mission.id];
          const done = Boolean(completion);
          const isNext = next?.id === mission.id;
          const meta = `${pluralize(mission.items.length, 'word')} · ${mission.script.length} steps · about ${estimateMinutes(mission)} min`;
          return (
            <li key={mission.id}>
              <article className={`mission-card card ${isNext ? 'is-next' : ''} ${done ? 'is-done' : ''}`.trim()}>
                <div className="mission-card__seal">
                  <Seal char={mission.numeral} tone={done ? 'filled' : 'outline'} size={48} label={`Mission ${mission.number}`} />
                </div>

                <div className="mission-card__body">
                  <p className="mission-card__kicker">
                    <span>Mission {mission.number}</span>
                    {isNext ? <span className="pill pill--cobalt">Up next</span> : null}
                    {done ? (
                      <span className="pill pill--jade">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        Complete
                      </span>
                    ) : null}
                  </p>

                  <h2 className="mission-card__title">
                    <a
                      className="mission-card__link"
                      href={`#/missions/${mission.id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        navigate(`/missions/${mission.id}`);
                      }}
                    >
                      <span className="hanzi mission-card__hanzi" lang="zh-Hans">
                        {mission.title}
                      </span>
                      <PinyinText pinyin={mission.titlePinyin} className="mission-card__pinyin" />
                    </a>
                    <span className="mission-card__english">{mission.english}</span>
                  </h2>

                  <p className="mission-card__promise">{mission.promise}</p>

                  <p className="mission-card__meta">
                    <span>{meta}</span>
                    {done && completion ? (
                      <span className="mission-card__score">
                        Best accuracy {formatPercent(completion.bestAccuracy)}
                      </span>
                    ) : null}
                  </p>
                </div>

                <div className="mission-card__actions">
                  <button
                    type="button"
                    className={`btn ${isNext ? 'btn--primary' : 'btn--secondary'}`}
                    onClick={() => navigate(`/session/mission/${mission.id}`)}
                  >
                    {done ? 'Practice again' : 'Begin mission'}
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => navigate(`/missions/${mission.id}`)}
                  >
                    {done ? 'Mission details' : 'Preview words'}
                  </button>
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
