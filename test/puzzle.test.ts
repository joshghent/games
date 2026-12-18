import { describe, expect, it } from "vitest";
import { fits, isEdge, newPuzzle, random, scatter, sidesOf } from "../src/jigsaw/puzzle";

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

  it("scatters pieces around the frame when there is room", () => {
    const puzzle = newPuzzle(12, true, 1);
    scatter(puzzle, { left: -4, top: -1, right: 8, bottom: 4 }, random(3));
    for (const piece of puzzle.pieces) {
      const onFrame = piece.x + 1 > 0 && piece.x < 4 && piece.y + 1 > 0 && piece.y < 3;
      expect(onFrame).toBe(false);
    }
  });

  it("puts edge pieces in the first slots when gathering edges", () => {
    const puzzle = newPuzzle(24, true, 1);
    scatter(puzzle, { left: -8, top: -1, right: 14, bottom: 5 }, random(3), true);
    const order = puzzle.pieces
      .map((piece, i) => ({ i, key: piece.y * 100 + piece.x }))
      .sort((a, b) => a.key - b.key)
      .map(({ i }) => isEdge(puzzle, i));
    expect(order.indexOf(false)).toBe(16);
  });
});
