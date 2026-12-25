import { toneOf } from '../lib/pinyin';

interface PinyinTextProps {
  pinyin: string;
  className?: string;
  /** Set to true when tone colour would give away an answer. */
  plain?: boolean;
}

export function PinyinText({ pinyin, className = '', plain = false }: PinyinTextProps) {
  const tokens = pinyin.trim().split(/\s+/).filter(Boolean);

  return (
    <span className={`pinyin-text ${className}`.trim()} lang="zh-Latn-pinyin">
      {tokens.map((token, index) => {
        const tone = plain ? 0 : toneOf(token);
        return (
          <span key={`${token}-${index}`}>
            <span className={plain ? 'syl syl--plain' : `syl tone-${tone}`}>{token}</span>
            {index < tokens.length - 1 ? ' ' : null}
          </span>
        );
      })}
    </span>
  );
}
