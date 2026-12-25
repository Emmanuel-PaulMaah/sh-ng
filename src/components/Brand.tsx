import { Seal } from './Seal';
import { navigate } from '../lib/router';

interface BrandProps {
  compact?: boolean;
}

export function Brand({ compact = false }: BrandProps) {
  return (
    <a
      className={`brand ${compact ? 'brand--compact' : ''}`.trim()}
      href="#/today"
      onClick={(event) => {
        event.preventDefault();
        navigate('/today');
      }}
      aria-label="shēng — go to Today"
    >
      <Seal char="声" tone="filled" size={compact ? 34 : 42} className="brand__seal" />
      <span className="brand__text">
        <span className="brand__word" lang="zh-Latn-pinyin">
          shēng
        </span>
        {!compact ? <span className="brand__tagline">Mandarin, from the first sound.</span> : null}
      </span>
    </a>
  );
}
