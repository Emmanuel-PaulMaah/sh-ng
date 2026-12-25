import { ArrowRight, BookOpen, ChartNoAxesColumn, Languages, PhoneCall } from 'lucide-react';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { BackupControls } from '../components/BackupControls';
import { InstallButton } from '../components/InstallButton';
import { RemindersPanel } from '../components/RemindersPanel';

export function MorePage() {
  const { progress } = useProgress();
  const callsDone = Object.keys(progress.calls).length;
  const storiesDone = Object.keys(progress.stories).length;

  return (
    <div className="page page--more">
      <header className="page-head">
        <p className="eyebrow">More</p>
        <h1 className="page-title">Practice and settings</h1>
        <p className="page-lede">
          Speaking practice, reading, a quick translator, your progress, and the settings for this browser.
        </p>
      </header>

      <div className="hub-grid">
        <article className="card hub-card">
          <span className="hub-card__icon" aria-hidden="true">
            <PhoneCall size={22} />
          </span>
          <h2 className="hub-card__title">Call 小满</h2>
          <p className="hub-card__meta">{callsDone} of 4 calls taken</p>
          <p className="hub-card__body">
            Four short role-plays with a scripted tutor. Hear her line, say yours, and see what the browser caught.
          </p>
          <button type="button" className="btn btn--secondary btn--block" onClick={() => navigate('/call')}>
            Open calls
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </article>

        <article className="card hub-card">
          <span className="hub-card__icon" aria-hidden="true">
            <BookOpen size={22} />
          </span>
          <h2 className="hub-card__title">Stories</h2>
          <p className="hub-card__meta">{storiesDone} of 6 stories read aloud</p>
          <p className="hub-card__body">
            Graded pieces with pinyin and English. Read them, or read aloud sentence by sentence and hear what
            landed.
          </p>
          <button type="button" className="btn btn--secondary btn--block" onClick={() => navigate('/stories')}>
            Open stories
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </article>

        <article className="card hub-card">
          <span className="hub-card__icon" aria-hidden="true">
            <Languages size={22} />
          </span>
          <h2 className="hub-card__title">Translate</h2>
          <p className="hub-card__meta">English to Mandarin</p>
          <p className="hub-card__body">
            Type a short English phrase and get Chinese characters, tone-coloured pinyin, and audio. Works with a
            built-in phrasebook offline.
          </p>
          <button type="button" className="btn btn--secondary btn--block" onClick={() => navigate('/translate')}>
            Open translate
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </article>

        <article className="card hub-card">
          <span className="hub-card__icon" aria-hidden="true">
            <ChartNoAxesColumn size={22} />
          </span>
          <h2 className="hub-card__title">Progress</h2>
          <p className="hub-card__meta">Weekly recap, forecast, and skills</p>
          <p className="hub-card__body">
            See your week, the next days of review, words by skill, and everything you have finished.
          </p>
          <button type="button" className="btn btn--secondary btn--block" onClick={() => navigate('/progress')}>
            Open progress
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </article>
      </div>

      <section className="card settings-card" aria-labelledby="settings-title">
        <div className="section-head">
          <h2 id="settings-title" className="section-title section-title--sm">
            Settings and backup
          </h2>
          <span className="section-meta">Stored in this browser only</span>
        </div>

        <div className="settings-block">
          <h3 className="settings-block__title">Progress backup</h3>
          <p className="settings-block__note">
            Download a JSON file with your missions, review schedule, and settings. Import it on another browser or
            after clearing site data. Importing replaces the progress in this browser.
          </p>
          <BackupControls />
        </div>

        <div className="settings-block">
          <h3 className="settings-block__title">Reminders</h3>
          <RemindersPanel />
        </div>

        <div className="settings-block">
          <h3 className="settings-block__title">Install</h3>
          <p className="settings-block__note">
            Install shēng so it opens like a phone app and keeps working after the first visit. Your browser offers
            this only when it supports installing web apps.
          </p>
          <InstallButton />
        </div>

        <p className="settings-block__note">
          No account, no server, and no tracking. Speech scoring happens in your browser, and recordings are not
          stored.
        </p>
      </section>
    </div>
  );
}
