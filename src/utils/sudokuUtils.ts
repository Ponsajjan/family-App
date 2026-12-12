// Sudoku generation and solving helpers, for 6×6 and 9×9 boards.
// A grid is a flat array of size×size numbers, 0 = empty, read row by row.

export type Grid = number[];
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export type BoardSize = 6 | 9;

export const SIZES: { key: BoardSize; label: string }[] = [
  { key: 6, label: 'Small (6×6)' },
  { key: 9, label: 'Large (9×9)' },
];

/** Target number of given clues per difficulty, for each board size. */
export const DIFFICULTIES: { key: Difficulty; label: string; clues: Record<BoardSize, number> }[] = [
  { key: 'easy', label: 'Easy', clues: { 6: 20, 9: 40 } },
  { key: 'medium', label: 'Medium', clues: { 6: 16, 9: 32 } },
  { key: 'hard', label: 'Hard', clues: { 6: 13, 9: 27 } },
  { key: 'expert', label: 'Expert', clues: { 6: 11, 9: 23 } },
];

export type Layout = {
  size: BoardSize;
  cells: number;   // size × size
  boxRows: number; // rows in one box (2 for 6×6, 3 for 9×9)
  boxCols: number; // columns in one box (3 for both)
  digits: number[];
  rowOf: (i: number) => number;
  colOf: (i: number) => number;
  boxOf: (i: number) => number;
  /** For each cell, the indexes of every other cell in its row, column or box. */
  peers: number[][];
};

const layouts = new Map<BoardSize, Layout>();

export function getLayout(size: BoardSize): Layout {
  const cached = layouts.get(size);
  if (cached) return cached;
  const boxRows = size === 6 ? 2 : 3;
  const boxCols = 3;
  const cells = size * size;
  const rowOf = (i: number) => Math.floor(i / size);
  const colOf = (i: number) => i % size;
  const boxOf = (i: number) => Math.floor(rowOf(i) / boxRows) * (size / boxCols) + Math.floor(colOf(i) / boxCols);
  const peers = Array.from({ length: cells }, (_, i) => {
    const out: number[] = [];
    for (let j = 0; j < cells; j++) {
      if (j !== i && (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i))) out.push(j);
    }
    return out;
  });
  const layout: Layout = {
    size, cells, boxRows, boxCols, rowOf, colOf, boxOf, peers,
    digits: Array.from({ length: size }, (_, k) => k + 1),
  };
  layouts.set(size, layout);
  return layout;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Backtracking solver. Fills `grid` in place and returns how many solutions
 * it found, stopping at `limit`. Always branches on the cell with the fewest
 * candidates, which keeps it fast enough to run hundreds of times per puzzle.
 */
function solve(L: Layout, grid: Grid, limit: number, randomize: boolean): number {
  const all = ((1 << (L.size + 1)) - 1) & ~1; // bits 1..size
  let best = -1;
  let bestMask = 0;
  let bestCount = L.size + 1;
  for (let i = 0; i < L.cells; i++) {
    if (grid[i]) continue;
    let used = 0;
    for (const p of L.peers[i]) if (grid[p]) used |= 1 << grid[p];
    const free = all & ~used;
    let count = 0;
    for (let d = 1; d <= L.size; d++) if (free & (1 << d)) count++;
    if (count === 0) return 0;
    if (count < bestCount) { best = i; bestMask = free; bestCount = count; if (count === 1) break; }
  }
  if (best === -1) return 1; // no empty cells: solved

  let digits = L.digits.filter(d => bestMask & (1 << d));
  if (randomize) digits = shuffle(digits);

  let found = 0;
  for (const d of digits) {
    grid[best] = d;
    found += solve(L, grid, limit - found, randomize);
    if (found >= limit) return found; // leave the grid filled with the solution
  }
  grid[best] = 0;
  return found;
}

export function countSolutions(grid: Grid, size: BoardSize, limit = 2): number {
  return solve(getLayout(size), [...grid], limit, false);
}

/** Make a puzzle with exactly one solution. */
export function generatePuzzle(difficulty: Difficulty, size: BoardSize): { puzzle: Grid; solution: Grid } {
  const L = getLayout(size);
  const solution: Grid = Array(L.cells).fill(0);
  solve(L, solution, 1, true);

  const target = DIFFICULTIES.find(d => d.key === difficulty)?.clues[size] ?? Math.round(L.cells * 0.4);
  const puzzle = [...solution];
  let clues = L.cells;
  // Remove cells one at a time, putting a cell back if removing it would
  // allow a second solution. Stops at the target, or when nothing more can go.
  for (const i of shuffle(Array.from({ length: L.cells }, (_, k) => k))) {
    if (clues <= target) break;
    const keep = puzzle[i];
    puzzle[i] = 0;
    if (solve(L, [...puzzle], 2, false) !== 1) puzzle[i] = keep;
    else clues--;
  }
  return { puzzle, solution };
}

/** Cells whose value clashes with the same value elsewhere in its row, column or box. */
export function findConflicts(grid: Grid, size: BoardSize): Set<number> {
  const L = getLayout(size);
  const out = new Set<number>();
  for (let i = 0; i < L.cells; i++) {
    if (!grid[i]) continue;
    for (const p of L.peers[i]) if (grid[p] === grid[i]) { out.add(i); break; }
  }
  return out;
}

export function formatTime(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
