import { deal, fitsColumn, isRed, rankOf, suitOf, type Card, type Game } from "./klondike";

interface Position {
  talon: Card[];
  foundations: number[];
  columns: { down: Card[]; up: Card[] }[];
}

const keyOf = (position: Position) =>
  position.foundations.join(",") +
  "|" +
  position.columns.map((column) => column.down.length + ":" + column.up.join(",")).join("|");

const copy = (position: Position): Position => ({
  talon: position.talon.slice(),
  foundations: position.foundations.slice(),
  columns: position.columns.map((column) => ({ down: column.down.slice(), up: column.up.slice() })),
});

const fitsHome = (position: Position, card: Card) =>
  rankOf(card) === position.foundations[suitOf(card)] + 1;

function isSafeHome(position: Position, card: Card) {
  if (!fitsHome(position, card)) return false;
  const rank = rankOf(card);
  if (rank <= 2) return true;
  return position.foundations.every(
    (length, suit) => isRed(suit * 13) === isRed(card) || length >= rank - 1,
  );
}

function reveal(column: { down: Card[]; up: Card[] }) {
  if (column.up.length === 0 && column.down.length > 0) column.up.push(column.down.pop()!);
}

function playSafeCards(position: Position) {
  let played = true;
  while (played) {
    played = false;
    for (const column of position.columns) {
      const top = column.up[column.up.length - 1];
      if (top !== undefined && isSafeHome(position, top)) {
        column.up.pop();
        reveal(column);
        position.foundations[suitOf(top)]++;
        played = true;
      }
    }
    for (let index = position.talon.length - 1; index >= 0; index--) {
      const card = position.talon[index];
      if (isSafeHome(position, card)) {
        position.talon.splice(index, 1);
        position.foundations[suitOf(card)]++;
        played = true;
      }
    }
  }
  return position;
}

function nextPositions(position: Position): Position[] {
  const results: Position[] = [];

  position.columns.forEach((column, from) => {
    const top = column.up[column.up.length - 1];
    if (top !== undefined && fitsHome(position, top)) {
      const next = copy(position);
      next.columns[from].up.pop();
      next.foundations[suitOf(top)]++;
      reveal(next.columns[from]);
      results.push(next);
    }
  });

  position.columns.forEach((column, from) => {
    column.up.forEach((card, index) => {
      const revealsCard = index === 0 && column.down.length > 0;
      const freesHomeCard = index > 0 && fitsHome(position, column.up[index - 1]);
      if (!revealsCard && !freesHomeCard) return;
      position.columns.forEach((target, to) => {
        if (to === from || !fitsColumn(target, card)) return;
        const next = copy(position);
        next.columns[to].up.push(...next.columns[from].up.splice(index));
        reveal(next.columns[from]);
        results.push(next);
      });
    });
  });

  position.talon.forEach((card, index) => {
    if (fitsHome(position, card)) {
      const next = copy(position);
      next.talon.splice(index, 1);
      next.foundations[suitOf(card)]++;
      results.push(next);
    }
    position.columns.forEach((target, to) => {
      if (!fitsColumn(target, card)) return;
      const next = copy(position);
      next.talon.splice(index, 1);
      next.columns[to].up.push(card);
      results.push(next);
    });
  });

  return results.map(playSafeCards);
}

const allFaceUp = (position: Position) =>
  position.columns.every((column) => column.down.length === 0);

export function isWinnable(game: Game, nodeLimit = 5000): boolean {
  const start = playSafeCards(
    copy({
      talon: game.stock.concat(game.waste),
      foundations: game.foundations.map((pile) => pile.length),
      columns: game.columns,
    }),
  );
  const seen = new Set([keyOf(start)]);
  const stack = [start];
  while (stack.length > 0 && seen.size < nodeLimit) {
    const position = stack.pop()!;
    if (allFaceUp(position)) return true;
    const children = nextPositions(position);
    for (let i = children.length - 1; i >= 0; i--) {
      const key = keyOf(children[i]);
      if (seen.has(key)) continue;
      seen.add(key);
      stack.push(children[i]);
    }
  }
  return false;
}

// ponytail: tries up to 50 seeds then accepts an unchecked deal; the solver only makes
// moves that reveal a card or free one, so a few winnable deals get skipped.
export function dealWinnable(seed: number): { game: Game; seed: number } {
  for (let attempt = 0; attempt < 50; attempt++) {
    const game = deal(seed + attempt);
    if (isWinnable(game)) return { game, seed: seed + attempt };
  }
  return { game: deal(seed), seed };
}
