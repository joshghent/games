import { describe, expect, it } from "vitest";
import { COUNTS, fits, isEdge, newPuzzle, sidesOf, trayPieces } from "../src/jigsaw/puzzle";

describe("puzzle", () => {
  it("uses a wider grid for landscape pictures", () => {
    expect(newPuzzle(24, true, 1)).toMatchObject({ cols: 6, rows: 4 });
    expect(newPuzzle(24, false, 1)).toMatchObject({ cols: 4, rows: 6 });
  });

  it("gives neighbours matching tabs and blanks, with flat outer sides", () => {
    const puzzle = newPuzzle(48, true, 7);
    for (let i = 0; i < puzzle.pieces.length; i++) {
      const [top, right, bottom, left] = sidesOf(puzzle, i);
      const col = i % puzzle.cols;
      const row = Math.floor(i / puzzle.cols);
      if (col < puzzle.cols - 1) expect(sidesOf(puzzle, i + 1)[3]).toBe(-right);
      if (row < puzzle.rows - 1) expect(sidesOf(puzzle, i + puzzle.cols)[0]).toBe(-bottom);
      expect(top === 0).toBe(row === 0);
      expect(left === 0).toBe(col === 0);
      expect(isEdge(puzzle, i)).toBe(top === 0 || right === 0 || bottom === 0 || left === 0);
    }
  });

  it("fits a piece dropped near its home and not one dropped next door", () => {
    const puzzle = newPuzzle(12, true, 1);
    expect(fits(puzzle, 5, 1.2, 0.8)).toBe(true);
    expect(fits(puzzle, 5, 2, 1)).toBe(false);
  });

  it("starts with every piece in the tray in a shuffled order", () => {
    const puzzle = newPuzzle(24, true, 1);
    expect(puzzle.tray.slice().sort((a, b) => a - b)).toEqual(puzzle.pieces.map((_, i) => i));
    expect(puzzle.tray).not.toEqual(puzzle.pieces.map((_, i) => i));
  });

  it("shows only edge pieces from the tray when asked", () => {
    const puzzle = newPuzzle(24, true, 1);
    expect(trayPieces(puzzle, true)).toHaveLength(16);
    expect(trayPieces(puzzle, true).every((i) => isEdge(puzzle, i))).toBe(true);
    expect(trayPieces(puzzle, false)).toHaveLength(24);
  });
});

describe("puzzle sizes", () => {
  it("makes the number of pieces asked for at every size", () => {
    for (const count of COUNTS) {
      expect(newPuzzle(count, true, 1).pieces).toHaveLength(count);
      expect(newPuzzle(count, false, 1).pieces).toHaveLength(count);
    }
  });
});
