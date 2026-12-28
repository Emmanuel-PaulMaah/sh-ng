import { ArrowRight, BookOpen, Ear, Languages, PlayCircle } from 'lucide-react';
import { GRAMMAR_LESSONS } from '../data/grammar';
import { MISSION_BY_ID, MISSIONS } from '../data/course';
import { completedGrammarCount } from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { REVIEW_MODE_LABEL, sessionSpecHref } from '../lib/sessionSpec';

export function LearnPage() {
  const { progress } = useProgress();
  const doneMissions = Object.keys(progress.completed).length;
  const doneGrammar = completedGrammarCount(progress);
  const saved = progress.session;
  let resumeLabel = '';
  let resumeDetail = '';
  let resumeHref = '';
  if (saved) {
    resumeHref = sessionSpecHref(saved.spec);
    if (saved.spec.type === 'mission') {
      const mission = MISSION_BY_ID[saved.spec.missionId];
      resumeLabel = mission ? `Mission ${mission.number} · ${mission.title}` : 'Mission';
      resumeDetail = `Step ${saved.index + 1} of ${mission?.script.length ?? '—'}`;
    } else {
      resumeLabel = `Review · ${REVIEW_MODE_LABEL[saved.spec.mode]}`;
      resumeDetail = `Step ${saved.index + 1} of ${saved.itemIds?.length ?? '—'}`;
    }
  }

  return (
    <div className="page page--learn">
      <header className="page-head">
        <p className="eyebrow">Learn</p>
        <h1 className="page-title">Pick a path</h1>
        <p className="page-lede">
          Missions give you a guided lesson. Grammar explains how sentences fit together. The pinyin lab trains
          your ear and your tones.
        </p>
      </header>

      {saved ? (
        <section className="card hub-resume" aria-label="Continue learning">
          <div>
            <p className="eyebrow eyebrow--plain">Continue where you left off</p>
            <p className="hub-resume__title">{resumeLabel}</p>
            <p className="hub-resume__meta">{resumeDetail} · your place is saved</p>
          </div>
          <button type="button" className="btn btn--primary" onClick={() => navigate(resumeHref)}>
            <PlayCircle size={17} aria-hidden="true" />
            Continue
          </button>
        </section>
      ) : null}

      <div className="hub-grid">
        <article className="card hub-card">
          <span className="hub-card__icon" aria-hidden="true">
            <BookOpen size={22} />
          </span>
          <h2 className="hub-card__title">Missions</h2>
          <p className="hub-card__meta">
            {doneMissions} of {MISSIONS.length} complete
          </p>
          <p className="hub-card__body">
            {MISSIONS.length} short lessons from your first hello to asking directions and buying fruit. Each mixes
            listening, reading, writing, and speaking.
          </p>
          <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/missions')}>
            Open missions
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </article>

        <article className="card hub-card">
          <span className="hub-card__icon" aria-hidden="true">
            <Languages size={22} />
          </span>
          <h2 className="hub-card__title">Grammar</h2>
          <p className="hub-card__meta">
            {doneGrammar} of {GRAMMAR_LESSONS.length} lessons complete
          </p>
          <p className="hub-card__body">
            Seven short lessons on word order, 是, 的, questions, time and place, adjectives, and measure words.
            Build a sentence in each one.
          </p>
          <button type="button" className="btn btn--secondary btn--block" onClick={() => navigate('/grammar')}>
            Open grammar
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </article>

        <article className="card hub-card">
          <span className="hub-card__icon" aria-hidden="true">
            <Ear size={22} />
          </span>
          <h2 className="hub-card__title">Pinyin lab</h2>
          <p className="hub-card__meta">
            {progress.toneGymBest !== null ? `Tone Gym best ${progress.toneGymBest} / 10` : 'Five tones, ten rounds'}
          </p>
          <p className="hub-card__body">
            Hear the five tones, meet the tricky sound families, and train your ear in the ten-round Tone Gym.
          </p>
          <button type="button" className="btn btn--secondary btn--block" onClick={() => navigate('/pinyin')}>
            Open pinyin lab
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </article>
      </div>

      <p className="today-footnote">
        Need a phrase right now? Open Translate from More. Practice with stories and calls in More too.
      </p>
    </div>
  );
}
