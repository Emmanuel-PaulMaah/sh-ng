import { ArrowRight, BookOpen } from 'lucide-react';
import type { WordItem } from '../../data/course';
import { hanziCount } from '../../lib/pinyin';
import { PinyinText } from '../PinyinText';
import { SpeakButton } from '../SpeakerButton';

interface LearnStepProps {
  item: WordItem;
  onContinue: () => void;
}

export function LearnStep({ item, onContinue }: LearnStepProps) {
  const kindLabel = item.kind === 'phrase' ? 'phrase' : item.kind === 'number' ? 'number' : 'word';
  const isLong = hanziCount(item.hanzi) > 3;

  return (
    <div className="activity activity--learn">
      <div className="activity__head">
        <div className="activity-tags">
          <span className="activity-tag">
            <BookOpen size={16} aria-hidden="true" />
            Learn
          </span>
          <span className="activity-skill">Recognition</span>
        </div>
        <h1 className="activity__title">Listen. Then repeat.</h1>
        <p className="activity__sub">Say it out loud once before you move on. Your mouth learns faster than your eyes.</p>
      </div>

      <div className="card learn-card">
        <div className="learn-card__top">
          <span className="meta-label">New {kindLabel}</span>
          <SpeakButton text={item.hanzi} size="md" variant="soft" label="Hear it" />
        </div>

        <div className="learn-card__hero">
          <div className={`hanzi learn-card__hanzi ${isLong ? 'hanzi--long' : ''}`.trim()} lang="zh-Hans">
            {item.hanzi}
          </div>
          <PinyinText pinyin={item.pinyin} className="pinyin-display" />
          <div className="learn-card__meaning">{item.meaning}</div>
        </div>

        <div className="learn-card__notes">
          {item.literal ? (
            <div className="note-row">
              <span className="note-label">Literally</span>
              <span className="note-text">{item.literal}</span>
            </div>
          ) : null}
          <div className="note-row">
            <span className="note-label">Sound note</span>
            <span className="note-text">{item.note}</span>
          </div>
        </div>
      </div>

      <div className="activity__actions">
        <button type="button" className="btn btn--primary" onClick={onContinue}>
          Next
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
