import type { Tone } from '../lib/pinyin';

interface ToneContourProps {
  /** Pitch height at four points, 1 (low) to 5 (high). */
  contour: number[];
  tone: Tone;
  width?: number;
  height?: number;
  className?: string;
}

/** The pitch shape of a tone, drawn as a line on a five-level pitch field. */
export function ToneContour({ contour, tone, width = 120, height = 52, className = '' }: ToneContourProps) {
  const padX = 9;
  const padY = 8;
  const points = contour.map((pitch, index) => {
    const ratio = contour.length > 1 ? index / (contour.length - 1) : 0;
    const x = padX + ratio * (width - padX * 2);
    const y = padY + ((5 - pitch) / 4) * (height - padY * 2);
    return { x, y };
  });
  const path = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(' ');
  const last = points[points.length - 1];

  return (
    <svg
      className={`tone-contour tone-${tone} ${className}`.trim()}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      <line x1={padX} y1={padY} x2={width - padX} y2={padY} className="tone-contour__guide" />
      <line x1={padX} y1={height / 2} x2={width - padX} y2={height / 2} className="tone-contour__guide" />
      <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} className="tone-contour__guide" />
      <path d={path} className="tone-contour__line" fill="none" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last.x} cy={last.y} r={3.6} className="tone-contour__dot" />
    </svg>
  );
}
