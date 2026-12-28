import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Ear,
  Eye,
  Headphones,
  Mic,
  PenLine,
} from 'lucide-react';
import { MISSION_BY_ID, MISSIONS, CHARACTER_INFO } from '../data/course';
import { formatPercent, pluralize } from '../lib/format';
import { useProgress } from '../lib/ProgressContext';
import { navigate } from '../lib/router';
import { PinyinText } from '../components/PinyinText';
import { PracticeGrid } from '../components/PracticeGrid';
import { Seal } from '../components/Seal';
import { SpeakButton } from '../components/SpeakerButton';

const INSIDE_ROWS = [
  { type: 'learn', label: 'Learn', detail: 'A new word with its sound and a note', Icon: BookOpen },
  { type: 'listen', label: 'Listen', detail: 'Hear the word, choose the meaning', Icon: Headphones },
  { type: 'pinyin', label: 'Pinyin', detail: 'Pick the right tones', Icon: Ear },
  { type: 'read', label: 'Read', detail: 'Read the hanzi, choose the meaning', Icon: Eye },
  { type: 'write', label: 'Write', detail: 'Trace a character stroke by stroke', Icon: PenLine },
  { type: 'speak', label: 'Speak', detail: 'Say it aloud and get feedback', Icon: Mic },
] as const;

export function MissionDetailPage({ missionId }: { missionId: string }) {
  const { progress } = useProgress();
  const mission = MISSION_BY_ID[missionId];

  if (!mission) {
    return (
      <div className="page">
        <div className="empty-card card">
          <h1 className="empty-card__title">That mission isn&rsquo;t here.</h1>
          <p className="empty-card__body">It may have been renamed, or the link had a typo.</p>
          <button type="button" className="btn btn--primary" onClick={() => navigate('/missions')}>
            See all missions
          </button>
        </div>
      </div>
    );
  }

  const completion = progress.completed[mission.id];
  const done = Boolean(completion);

  const counts: Record<string, number> = {};
  for (const spec of mission.script) counts[spec.type] = (counts[spec.type] ?? 0) + 1;
  const writeChars = mission.script
    .filter((spec): spec is Extract<typeof spec, { type: 'write' }> => spec.type === 'write')
    .map((spec) => spec.char);
  const insideRows = INSIDE_ROWS.filter((row) => (counts[row.type] ?? 0) > 0);

  return (
    <div className="page page--detail">
      <button type="button" className="back-link" onClick={() => navigate('/missions')}>
        <ArrowLeft size={17} aria-hidden="true" />
        All missions
      </button>

      <header className="detail-head">
        <Seal char={mission.numeral} tone={done ? 'filled' : 'outline'} size={60} className="detail-head__seal" />
        <div className="detail-head__text">
          <p className="eyebrow">Mission {mission.number} of {MISSIONS.length}</p>
          <h1 className="detail-title">
            <span className="hanzi" lang="zh-Hans">
              {mission.title}
            </span>
            <PinyinText pinyin={mission.titlePinyin} className="detail-title__pinyin" />
          </h1>
          <p className="detail-english">{mission.english}</p>
          <p className="detail-promise">{mission.promise}</p>
          <p className="detail-can-do">
            <strong>When you finish:</strong> {mission.canDo}
          </p>
        </div>
      </header>

      <div className="detail-bar">
        <button
          type="button"
          className="btn btn--primary btn--lg"
          onClick={() => navigate(`/session/mission/${mission.id}`)}
        >
          {done ? 'Practice this mission again' : 'Begin mission'}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
        <span className="detail-bar__meta">
          {pluralize(mission.items.length, 'word')} · {mission.script.length} steps · about 5 minutes
        </span>
        {done && completion ? (
          <span className="detail-bar__done">
            <CheckCircle2 size={16} aria-hidden="true" />
            Best {formatPercent(completion.bestAccuracy)} · practiced {completion.attempts}{' '}
            {completion.attempts === 1 ? 'time' : 'times'}
          </span>
        ) : null}
      </div>

      <div className="detail-layout">
        <section className="card word-list" aria-labelledby="word-list-title">
          <div className="card-head">
            <h2 id="word-list-title" className="card-title">
              Words in this mission
            </h2>
            <span className="card-count">{mission.items.length}</span>
          </div>

          <ul className="word-rows">
            {mission.items.map((item) => (
              <li key={item.id} className="word-row">
                <div className="word-row__top">
                  <span className="hanzi word-row__hanzi" lang="zh-Hans">
                    {item.hanzi}
                  </span>
                  <div className="word-row__meta">
                    <PinyinText pinyin={item.pinyin} className="word-row__pinyin" />
                    <span className="word-row__meaning">{item.meaning}</span>
                    {item.literal ? <span className="word-row__literal">literally “{item.literal}”</span> : null}
                  </div>
                  <SpeakButton text={item.hanzi} size="sm" variant="soft" />
                </div>
                <p className="word-row__note">{item.note}</p>
              </li>
            ))}
          </ul>
        </section>

        <aside className="detail-side">
          {writeChars.length > 0 ? (
            <section className="card write-preview" aria-labelledby="write-preview-title">
              <div className="card-head">
                <h2 id="write-preview-title" className="card-title">
                  You&rsquo;ll write
                </h2>
                <span className="card-count">{writeChars.length}</span>
              </div>
              <div className="char-tiles">
                {writeChars.map((char) => {
                  const info = CHARACTER_INFO[char];
                  return (
                    <div key={char} className="char-tile">
                      <div className="char-tile__square">
                        <PracticeGrid />
                        <span className="hanzi char-tile__char" lang="zh-Hans">
                          {char}
                        </span>
                      </div>
                      {info ? (
                        <>
                          <PinyinText pinyin={info.pinyin} className="char-tile__pinyin" />
                          <span className="char-tile__gloss">{info.gloss}</span>
                        </>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          <section className="card inside-preview" aria-labelledby="inside-title">
            <div className="card-head">
              <h2 id="inside-title" className="card-title">
                Inside the mission
              </h2>
            </div>
            <ul className="inside-list">
              {insideRows.map(({ type, label, detail, Icon }) => (
                <li key={type} className="inside-row">
                  <span className="inside-row__icon" aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <span className="inside-row__text">
                    <strong>{label}</strong>
                    <span>{detail}</span>
                  </span>
                  <span className="inside-row__count">{counts[type]}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
