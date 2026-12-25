import type { CSSProperties } from 'react';

type SealTone = 'filled' | 'outline' | 'pending';

interface SealProps {
  char: string;
  tone?: SealTone;
  size?: number;
  className?: string;
  label?: string;
}

export function Seal({ char, tone = 'outline', size = 40, className = '', label }: SealProps) {
  const style = {
    width: size,
    height: size,
    fontSize: Math.round(size * 0.58),
    borderRadius: Math.max(6, Math.round(size * 0.18)),
  } as CSSProperties;

  return (
    <span
      className={`seal seal--${tone} ${className}`.trim()}
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <span className="seal__char">{char}</span>
    </span>
  );
}
