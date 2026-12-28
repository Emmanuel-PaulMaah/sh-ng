type Tone = 'blue' | 'red' | 'green' | 'yellow' | 'ink';

interface Tile {
  char: string;
  tone: Tone;
}

const COLUMNS = 8;
const CELLS = 56;

/** Filled tiles sit around the middle, so the stage card does not cover them. */
const FILLED: Record<number, Tile> = {
  0: { char: '你', tone: 'blue' },
  2: { char: '好', tone: 'yellow' },
  6: { char: '谢', tone: 'red' },
  9: { char: '中', tone: 'green' },
  15: { char: '国', tone: 'ink' },
  16: { char: '人', tone: 'blue' },
  18: { char: '山', tone: 'yellow' },
  21: { char: '水', tone: 'red' },
  23: { char: '火', tone: 'ink' },
  25: { char: '木', tone: 'green' },
  30: { char: '书', tone: 'blue' },
  32: { char: '茶', tone: 'yellow' },
  34: { char: '学', tone: 'red' },
  37: { char: '生', tone: 'ink' },
  39: { char: '大', tone: 'blue' },
  41: { char: '小', tone: 'yellow' },
  44: { char: '天', tone: 'green' },
  46: { char: '心', tone: 'red' },
  49: { char: '手', tone: 'blue' },
  51: { char: '口', tone: 'green' },
  54: { char: '日', tone: 'ink' },
};

/**
 * A wall of rounded tiles, shy of the uizze icon grid.
 * Some tiles hold a hanzi, the rest stay empty outlines.
 */
export function TileWall({ className }: { className?: string }) {
  const cells = Array.from({ length: CELLS }, (_, index) => {
    const cell = FILLED[index];
    const col = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    const delay = 40 + (col + row) * 34;
    return (
      <span
        key={index}
        className={cell ? `tile-wall__cell tile-wall__cell--${cell.tone}` : 'tile-wall__cell tile-wall__cell--empty'}
        style={{ animationDelay: `${delay}ms` }}
        aria-hidden="true"
      >
        {cell ? cell.char : null}
      </span>
    );
  });

  return (
    <div className={className ? `tile-wall ${className}` : 'tile-wall'} aria-hidden="true">
      {cells}
    </div>
  );
}
