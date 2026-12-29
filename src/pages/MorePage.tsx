import { ArrowRight, Moon, Sun } from 'lucide-react';
import { CALLS } from '../data/calls';
import { STORIES } from '../data/stories';
import { useProgress } from '../lib/ProgressContext';
import { useTheme } from '../lib/theme';
import { navigate } from '../lib/router';
import { AiSettings } from '../components/AiSettings';
import { BackupControls } from '../components/BackupControls';
import { InstallButton } from '../components/InstallButton';
import { RemindersPanel } from '../components/RemindersPanel';

export function MorePage() {
  const { progress } = useProgress();
  const { theme, setTheme } = useTheme();
  const callsDone = Object.keys(progress.calls).length;
  const storiesDone = Object.keys(progress.stories).length;

  return (
    <div className="page page--more">
      <header className="page-head">
        <h1 className="page-title">Practice and settings</h1>
        <p className="page-lede">Practice rooms, reference tools, progress, and settings for this browser.</p>
      </header>

      <div className="path-list">
        <article className="path-row">
          <div className="path-row__text">
            <h2 className="path-row__title">Call 小满</h2>
            <p className="path-row__meta">{callsDone} of {CALLS.length} calls taken</p>
            <p className="path-row__body">
              Four short role-plays with a scripted tutor. Say your line and see what the browser caught.
            </p>
          </div>
          <button
            type="button"
            className="btn btn--secondary path-row__action"
            onClick={() => navigate('/call')}
          >
            Open calls
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </article>

        <article className="path-row">
          <div className="path-row__text">
            <h2 className="path-row__title">Stories</h2>
            <p className="path-row__meta">{storiesDone} of {STORIES.length} stories read aloud</p>
            <p className="path-row__body">
              Six graded pieces with pinyin and English. Read along, or read aloud sentence by sentence.
            </p>
          </div>
          <button
            type="button"
            className="btn btn--secondary path-row__action"
            onClick={() => navigate('/stories')}
          >
            Open stories
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </article>

        <article className="path-row">
          <div className="path-row__text">
            <h2 className="path-row__title">Translate</h2>
            <p className="path-row__meta">English to Mandarin</p>
            <p className="path-row__body">
              Type a short English phrase for Chinese characters, tone-coloured pinyin, and audio. A built-in
              phrasebook works offline.
            </p>
          </div>
          <button
            type="button"
            className="btn btn--secondary path-row__action"
            onClick={() => navigate('/translate')}
          >
            Open translate
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </article>

        <article className="path-row">
          <div className="path-row__text">
            <h2 className="path-row__title">Progress</h2>
            <p className="path-row__meta">Weekly recap, forecast, and skills</p>
            <p className="path-row__body">
              Your week, the next days of review, words by skill, and everything you have finished.
            </p>
          </div>
          <button
            type="button"
            className="btn btn--secondary path-row__action"
            onClick={() => navigate('/progress')}
          >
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
          <h3 className="settings-block__title">Appearance</h3>
          <p className="settings-block__note">
            Choose the warm porcelain light theme or the low-light charcoal theme. The choice is remembered in this
            browser, and the toggle is always one tap away in the header.
          </p>
          <div className="theme-picker" role="group" aria-label="Theme">
            <button
              type="button"
              className={`theme-picker__btn ${theme === 'light' ? 'is-active' : ''}`.trim()}
              aria-pressed={theme === 'light'}
              onClick={() => setTheme('light')}
            >
              <Sun size={17} aria-hidden="true" />
              Light
            </button>
            <button
              type="button"
              className={`theme-picker__btn ${theme === 'dark' ? 'is-active' : ''}`.trim()}
              aria-pressed={theme === 'dark'}
              onClick={() => setTheme('dark')}
            >
              <Moon size={16} aria-hidden="true" />
              Dark
            </button>
          </div>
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
          <h3 className="settings-block__title">AI tutor (optional)</h3>
          <p className="settings-block__note">
            Add a free Gemini or Groq API key to get better translations, word breakdowns, and short tips. This is
            optional: everything else works without a key.
          </p>
          <AiSettings />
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
          stored. AI keys are optional and stay in this browser.
        </p>
      </section>
    </div>
  );
}
