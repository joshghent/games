import { describe, expect, it } from "vitest";
import {
  bestTarget,
  canFinish,
  deal,
  draw,
  finishStep,
  hasUsefulMove,
  isWon,
  move,
  type Game,
} from "../src/solitaire/klondike";
import { dealWinnable, isWinnable } from "../src/solitaire/solver";

const card = (rank: number, suit: number) => suit * 13 + rank - 1;
const SPADES = 0;
const HEARTS = 1;

function emptyGame(): Game {
  return {
    stock: [],
    waste: [],
    foundations: [[], [], [], []],
    columns: Array.from({ length: 7 }, () => ({ down: [], up: [] })),
  };
}

describe("deal", () => {
  it("lays out 28 cards in columns and 24 in the stock, all different", () => {
    const game = deal(1);
    const all = game.stock.concat(...game.columns.map((column) => column.down.concat(column.up)));
    expect(game.stock).toHaveLength(24);
    expect(game.columns.map((column) => column.down.length)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(new Set(all).size).toBe(52);
  });

  it("gives the same layout for the same seed", () => {
    expect(deal(7)).toEqual(deal(7));
  });
});

describe("move", () => {
  it("puts a red six on a black seven but not on a red seven", () => {
    const game = emptyGame();
    game.waste = [card(6, HEARTS)];
    game.columns[0].up = [card(7, SPADES)];
    game.columns[1].up = [card(7, 2)];
    expect(move(game, { kind: "waste" }, { kind: "column", column: 0 })?.columns[0].up).toEqual([
      card(7, SPADES),
      card(6, HEARTS),
    ]);
    expect(move(game, { kind: "waste" }, { kind: "column", column: 1 })).toBeNull();
  });

  it("only lets a king into an empty column", () => {
    const game = emptyGame();
    game.waste = [card(12, SPADES), card(13, SPADES)];
    expect(move(game, { kind: "waste" }, { kind: "column", column: 0 })).not.toBeNull();
    game.waste = [card(12, SPADES)];
    expect(move(game, { kind: "waste" }, { kind: "column", column: 0 })).toBeNull();
  });

  it("turns over the next face-down card after moving the last face-up one", () => {
    const game = emptyGame();
    game.columns[0] = { down: [card(9, SPADES)], up: [card(1, HEARTS)] };
    const next = move(game, { kind: "column", column: 0, index: 0 }, { kind: "foundation" });
    expect(next?.columns[0]).toEqual({ down: [], up: [card(9, SPADES)] });
    expect(next?.foundations[HEARTS]).toEqual([card(1, HEARTS)]);
  });

  it("does not change the original game", () => {
    const game = emptyGame();
    game.waste = [card(1, SPADES)];
    move(game, { kind: "waste" }, { kind: "foundation" });
    expect(game.waste).toEqual([card(1, SPADES)]);
  });
});

describe("bestTarget", () => {
  it("sends an ace to its foundation", () => {
    const game = emptyGame();
    game.waste = [card(1, SPADES)];
    expect(bestTarget(game, { kind: "waste" })).toEqual({ kind: "foundation" });
  });

  it("prefers a column with cards over an empty one", () => {
    const game = emptyGame();
    game.waste = [card(12, HEARTS)];
    game.columns[3].up = [card(13, SPADES)];
    expect(bestTarget(game, { kind: "waste" })).toEqual({ kind: "column", column: 3 });
  });

  it("does not move a king that already sits alone at the bottom of a column", () => {
    const game = emptyGame();
    game.columns[0].up = [card(13, SPADES)];
    expect(bestTarget(game, { kind: "column", column: 0, index: 0 })).toBeNull();
  });
});

describe("draw", () => {
  it("turns one card, then puts the pile back when the stock runs out", () => {
    const game = emptyGame();
    game.stock = [card(1, SPADES), card(2, SPADES)];
    const once = draw(game)!;
    expect(once.waste).toEqual([card(2, SPADES)]);
    const empty = draw(draw(once)!)!;
    expect(empty.stock).toEqual([card(1, SPADES), card(2, SPADES)]);
    expect(empty.waste).toEqual([]);
  });
});

describe("finishing", () => {
  it("plays every card home once none are face down", () => {
    let game = deal(3);
    const all = game.stock.concat(...game.columns.map((column) => column.down.concat(column.up)));
    game = emptyGame();
    game.stock = all;
    while (canFinish(game)) game = finishStep(game);
    expect(isWon(game)).toBe(true);
  });
});

describe("solver", () => {
  it("only hands out deals it can win", () => {
    for (let seed = 0; seed < 20; seed++) {
      expect(isWinnable(dealWinnable(seed * 1000).game)).toBe(true);
    }
  });

  it("says a game with every card face up can be won", () => {
    const game = emptyGame();
    game.columns[0].up = [card(2, SPADES)];
    game.stock = [card(1, SPADES)];
    expect(isWinnable(game)).toBe(true);
  });
});

describe("hasUsefulMove", () => {
  it("is false when nothing in the deck or columns can go anywhere", () => {
    const game = emptyGame();
    game.foundations[SPADES] = [card(1, SPADES)];
    game.columns[0] = { down: [card(13, HEARTS)], up: [card(5, HEARTS)] };
    game.columns[1] = { down: [], up: [card(9, SPADES)] };
    game.stock = [card(7, HEARTS)];
    expect(hasUsefulMove(game)).toBe(false);
  });

  it("is true when a deck card fits a column, even deep in the stock", () => {
    const game = emptyGame();
    game.columns[1] = { down: [], up: [card(9, SPADES)] };
    game.stock = [card(8, HEARTS), card(3, HEARTS)];
    expect(hasUsefulMove(game)).toBe(true);
  });

  it("is true when moving a stack turns over a face-down card", () => {
    const game = emptyGame();
    game.columns[0] = { down: [card(2, HEARTS)], up: [card(5, HEARTS)] };
    game.columns[1] = { down: [], up: [card(6, SPADES)] };
    expect(hasUsefulMove(game)).toBe(true);
  });

  it("ignores moving a lone king between empty columns", () => {
    const game = emptyGame();
    game.columns[0] = { down: [], up: [card(13, HEARTS)] };
    game.columns[5] = { down: [card(2, HEARTS)], up: [card(9, HEARTS)] };
    expect(hasUsefulMove(game)).toBe(false);
  });

  it("ignores shuffling a card between two equal places", () => {
    const game = emptyGame();
    game.columns[0] = { down: [], up: [card(13, HEARTS), card(6, SPADES), card(5, HEARTS)] };
    game.columns[1] = { down: [card(2, HEARTS)], up: [card(6, SPADES + 3)] };
    expect(hasUsefulMove(game)).toBe(false);
  });
});
