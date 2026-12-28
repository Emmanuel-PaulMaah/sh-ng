import { useEffect } from 'react';
import { Volume2 } from 'lucide-react';
import {
  SOUND_COLUMNS,
  SPECIAL_SOUNDS,
  SPELLING_RULES,
  TONE_ROWS,
  type SoundChip,
} from '../data/pinyinLab';
import { usePrefersReducedMotion } from '../lib/hooks';
import { PinyinText } from '../components/PinyinText';
import { SpeakButton } from '../components/SpeakerButton';
import { ToneContour } from '../components/ToneContour';
import { ToneGym } from '../components/ToneGym';
import { WeakSoundsDrill } from '../components/WeakSoundsDrill';
import { useMandarinPlayer } from '../components/useMandarinPlayer';

interface PinyinLabPageProps {
  focusGym?: boolean;
}

const JUMP_LINKS = [
  { id: 'tones', label: 'Five tones' },
  { id: 'sounds', label: 'Tricky sounds' },
  { id: 'spelling', label: 'Spelling rules' },
  { id: 'tone-gym', label: 'Tone Gym' },
  { id: 'weak-sounds', label: 'Weak sounds' },
];

export function PinyinLabPage({ focusGym = false }: PinyinLabPageProps) {
  const reducedMotion = usePrefersReducedMotion();
  const { play } = useMandarinPlayer();

  useEffect(() => {
    if (!focusGym) return;
    let cancelled = false;
    const jump = () => {
      if (cancelled) return;
      document.getElementById('tone-gym')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    };
    const frame = window.requestAnimationFrame(jump);
    // Re-align after web fonts settle, since they change the height of sections above.
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) window.requestAnimationFrame(jump);
      });
    }
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [focusGym]);

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const chipButton = (chip: SoundChip, compact = false) => (
    <li key={`${chip.letter}-${chip.hanzi}`}>
      <button
        type="button"
        className={`sound-chip ${compact ? 'sound-chip--compact' : ''}`.trim()}
        onClick={() => play(chip.hanzi)}
        aria-label={`Hear ${chip.hanzi}, ${chip.syllable}, ${chip.gloss}`}
      >
        <span className="sound-chip__letter" aria-hidden="true">
          {chip.letter}
        </span>
        <span className="sound-chip__body">
          <span className="hanzi sound-chip__hanzi" lang="zh-Hans">
            {chip.hanzi}
          </span>
          <span className="sound-chip__pinyin">{chip.syllable}</span>
          <span className="sound-chip__gloss">{chip.gloss}</span>
        </span>
        <Volume2 size={15} className="sound-chip__icon" aria-hidden="true" />
      </button>
    </li>
  );

  return (
    <div className="page page--lab">
      <header className="page-head page-head--lab">
        <div>
          <h1 className="page-title">The sound of Mandarin</h1>
          <p className="page-lede">
            Pinyin spells how Mandarin sounds. The letters are familiar; the tongue positions and the tone marks are
            not. Start with the five tones — they carry meaning.
          </p>
        </div>
        <div className="tone-mark" aria-hidden="true" lang="zh-Latn-pinyin">
          <span className="tone-1">ā</span>
          <span className="tone-2">á</span>
          <span className="tone-3">ǎ</span>
          <span className="tone-4">à</span>
          <span className="tone-0">a</span>
        </div>
      </header>

      <nav className="jump-nav" aria-label="On this page">
        {JUMP_LINKS.map((link) => (
          <button key={link.id} type="button" className="jump-link" onClick={() => jumpTo(link.id)}>
            {link.label}
          </button>
        ))}
      </nav>

      {/* ---------------------------------------------------------------- */}
      <section id="tones" className="lab-section" aria-labelledby="tones-title">
        <div className="lab-section__head">
          <p className="eyebrow eyebrow--plain">01 · Tones</p>
          <h2 id="tones-title" className="section-title section-title--lg">
            Five tones, five meanings
          </h2>
          <p className="section-lede">
            Every syllable has a pitch shape. Say it with the wrong shape and you have said a different word — or
            nothing at all. The lines below plot pitch from low (1) to high (5).
          </p>
        </div>

        <div className="card tones-card">
          <div className="tone-row tone-row--head" aria-hidden="true">
            <span>Word</span>
            <span>Pitch shape</span>
            <span>How it sounds</span>
            <span className="tone-row__play-head">Listen</span>
          </div>
          {TONE_ROWS.map((row) => {
            const tone = row.tone === 5 ? 0 : row.tone;
            return (
              <div key={row.tone} className={`tone-row tone-${tone}`}>
                <div className="tone-row__word">
                  <span className="tone-badge" aria-hidden="true">
                    {row.tone === 5 ? '·' : row.tone}
                  </span>
                  <span className="hanzi tone-row__hanzi" lang="zh-Hans">
                    {row.hanzi}
                  </span>
                  <span className="tone-row__text">
                    <span className="tone-row__pinyin" lang="zh-Latn-pinyin">
                      {row.syllable}
                    </span>
                    <span className="tone-row__gloss">{row.gloss}</span>
                  </span>
                </div>
                <div className="tone-row__contour">
                  <ToneContour contour={row.contour} tone={tone} width={118} height={50} />
                </div>
                <div className="tone-row__cue">
                  <strong>{row.label}</strong>
                  <span>{row.cue}</span>
                </div>
                <div className="tone-row__play">
                  <SpeakButton text={row.hanzi} size="sm" variant="soft" ariaLabel={`Hear ${row.syllable}, ${row.label.toLowerCase()}`} />
                </div>
              </div>
            );
          })}
        </div>

        <p className="lab-note">
          Audio plays a real word with that tone — 妈 rather than a lone “ma” — because a voice given bare pinyin often
          drops the tone mark. Tone 3 is often just low and creaky in conversation; a learner’s clear dipping shape is
          still understood.
        </p>
      </section>

      {/* ---------------------------------------------------------------- */}
      <section id="sounds" className="lab-section" aria-labelledby="sounds-title">
        <div className="lab-section__head">
          <p className="eyebrow eyebrow--plain">02 · Sounds</p>
          <h2 id="sounds-title" className="section-title section-title--lg">
            Three places for your tongue
          </h2>
          <p className="section-lede">
            English has nothing quite like these. Move the tongue, and the letter almost says itself. Tap any word to
            hear it.
          </p>
        </div>

        <div className="sound-grid">
          {SOUND_COLUMNS.map((column, index) => (
            <article key={column.id} className="card sound-card">
              <div className="sound-card__head">
                <span className="sound-card__num" aria-hidden="true">
                  {String.fromCharCode(65 + index)}
                </span>
                <h3 className="sound-card__title">{column.title}</h3>
              </div>
              <p className="sound-card__hint">{column.hint}</p>
              <ul className="sound-chips">{column.chips.map((chip) => chipButton(chip))}</ul>
            </article>
          ))}
        </div>

        <div className="special-grid">
          {SPECIAL_SOUNDS.map((sound) => (
            <article key={sound.id} className="card special-card">
              <div className="special-card__copy">
                <h3 className="special-card__title">{sound.title}</h3>
                <p className="special-card__body">{sound.body}</p>
              </div>
              <ul className="sound-chips sound-chips--row">
                {sound.chips.map((chip) => chipButton(chip, true))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      <section id="spelling" className="lab-section" aria-labelledby="spelling-title">
        <div className="lab-section__head">
          <p className="eyebrow eyebrow--plain">03 · Spelling</p>
          <h2 id="spelling-title" className="section-title section-title--lg">
            Rules that keep pinyin honest
          </h2>
          <p className="section-lede">
            A handful of conventions. Once these three are automatic, most pinyin you meet is predictable.
          </p>
        </div>

        <ol className="rules-list">
          {SPELLING_RULES.map((rule, index) => (
            <li key={rule.title} className="card rule-card">
              <span className="rule-card__num" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="rule-card__body">
                <h3 className="rule-card__title">{rule.title}</h3>
                <p className="rule-card__text">{rule.body}</p>
                <div className="rule-examples">
                  {rule.examples.map((example) => (
                    <button
                      key={`${example.hanzi}-${example.pinyin}`}
                      type="button"
                      className="example-chip"
                      onClick={() => play(example.hanzi)}
                      aria-label={`Hear ${example.hanzi}, ${example.pinyin}`}
                    >
                      <span className="hanzi example-chip__hanzi" lang="zh-Hans">
                        {example.hanzi}
                      </span>
                      <PinyinText pinyin={example.pinyin} />
                      <Volume2 size={14} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------------------------------------------------------------- */}
      <section id="tone-gym" className="lab-section lab-section--gym" aria-labelledby="gym-title">
        <div className="lab-section__head">
          <p className="eyebrow eyebrow--plain">04 · Tone Gym</p>
          <h2 id="gym-title" className="section-title section-title--lg">
            Train your ear
          </h2>
          <p className="section-lede">
            Reading a tone mark is easy. Hearing one is the real skill. Ten rounds — no timer, replay as often as you
            need.
          </p>
        </div>
        <ToneGym />
      </section>

      {/* ---------------------------------------------------------------- */}
      <section id="weak-sounds" className="lab-section lab-section--gym" aria-labelledby="weak-sounds-title">
        <div className="lab-section__head">
          <p className="eyebrow eyebrow--plain">05 · Weak sounds</p>
          <h2 id="weak-sounds-title" className="section-title section-title--lg">
            Practice what you miss
          </h2>
          <p className="section-lede">
            Short tone and sound rounds chosen from your past mistakes. The right answer is fixed before you pick, and
            an optional AI tutor can add extra tips at the end.
          </p>
        </div>
        <WeakSoundsDrill />
      </section>
    </div>
  );
}
