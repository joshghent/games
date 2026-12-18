export type Side = -1 | 0 | 1;

export interface Piece {
  x: number;
  y: number;
  placed: boolean;
}

export interface Puzzle {
  cols: number;
  rows: number;
  seed: number;
  pieces: Piece[];
  tray: number[];
}

export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const COUNTS = [12, 24, 48, 96, 150, 216, 300];
export const PHONE_COUNTS = 4;
const GRIDS: Record<number, [number, number]> = {
  12: [4, 3],
  24: [6, 4],
  48: [8, 6],
  96: [12, 8],
  150: [15, 10],
  216: [18, 12],
  300: [20, 15],
};
const SNAP_DISTANCE = 0.35;

export function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newPuzzle(count: number, landscape: boolean, seed: number): Puzzle {
  const [long, short] = GRIDS[count];
  const cols = landscape ? long : short;
  const rows = landscape ? short : long;
  const pieces: Piece[] = [];
  for (let i = 0; i < cols * rows; i++) pieces.push({ x: 0, y: 0, placed: false });
  const tray = pieces.map((_, i) => i);
  shuffle(tray, random(seed + 1));
  return { cols, rows, seed, pieces, tray };
}

export function sidesOf(puzzle: Puzzle, index: number): Side[] {
  const { cols, rows } = puzzle;
  const next = random(puzzle.seed);
  const across: Side[] = [];
  const down: Side[] = [];
  for (let i = 0; i < cols * rows; i++) {
    across.push(next() < 0.5 ? 1 : -1);
    down.push(next() < 0.5 ? 1 : -1);
  }
  const col = index % cols;
  const row = Math.floor(index / cols);
  const top = row === 0 ? 0 : (-down[index - cols] as Side);
  const right = col === cols - 1 ? 0 : across[index];
  const bottom = row === rows - 1 ? 0 : down[index];
  const left = col === 0 ? 0 : (-across[index - 1] as Side);
  return [top, right, bottom, left];
}

export const homeOf = (puzzle: Puzzle, index: number) => ({
  x: index % puzzle.cols,
  y: Math.floor(index / puzzle.cols),
});

export function isEdge(puzzle: Puzzle, index: number) {
  const { x, y } = homeOf(puzzle, index);
  return x === 0 || y === 0 || x === puzzle.cols - 1 || y === puzzle.rows - 1;
}

export function fits(puzzle: Puzzle, index: number, x: number, y: number) {
  const home = homeOf(puzzle, index);
  return Math.abs(x - home.x) < SNAP_DISTANCE && Math.abs(y - home.y) < SNAP_DISTANCE;
}

export const isDone = (puzzle: Puzzle) => puzzle.pieces.every((piece) => piece.placed);

export const trayPieces = (puzzle: Puzzle, edgesOnly: boolean) =>
  puzzle.tray.filter((index) => !edgesOnly || isEdge(puzzle, index));

function shuffle<T>(items: T[], next: () => number) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
}
