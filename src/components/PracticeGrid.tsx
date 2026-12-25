interface PracticeGridProps {
  className?: string;
}

/** A 米字格 practice square: border, centre cross, and diagonals. */
export function PracticeGrid({ className = '' }: PracticeGridProps) {
  return (
    <svg
      className={`practice-grid ${className}`.trim()}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1.25" y="1.25" width="97.5" height="97.5" rx="6" className="practice-grid__border" />
      <line x1="50" y1="0" x2="50" y2="100" className="practice-grid__line" />
      <line x1="0" y1="50" x2="100" y2="50" className="practice-grid__line" />
      <line x1="0" y1="0" x2="100" y2="100" className="practice-grid__line practice-grid__line--dashed" />
      <line x1="100" y1="0" x2="0" y2="100" className="practice-grid__line practice-grid__line--dashed" />
    </svg>
  );
}
