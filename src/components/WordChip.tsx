import { Volume2 } from 'lucide-react';
import { PinyinText } from './PinyinText';

export interface PlayableWord {
  hanzi: string;
  pinyin: string;
  english: string;
  note?: string;
}

interface WordChipProps {
  word: PlayableWord;
  onPlay: (text: string) => void;
}

/** A tappable glossary item: hear the word, read its pinyin, see its meaning. */
export function WordChip({ word, onPlay }: WordChipProps) {
  return (
    <button
      type="button"
      className="word-chip"
      onClick={() => onPlay(word.hanzi)}
      aria-label={`Hear ${word.hanzi}, ${word.pinyin}, ${word.english}`}
      title={word.note}
    >
      <span className="word-chip__hanzi hanzi" lang="zh-Hans">
        {word.hanzi}
      </span>
      <span className="word-chip__body">
        <PinyinText pinyin={word.pinyin} className="word-chip__pinyin" />
        <span className="word-chip__english">{word.english}</span>
      </span>
      <Volume2 size={14} className="word-chip__icon" aria-hidden="true" />
    </button>
  );
}
