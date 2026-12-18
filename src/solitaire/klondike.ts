export type Card = number;

export interface Column {
  down: Card[];
  up: Card[];
}

export interface Game {
  stock: Card[];
  waste: Card[];
  foundations: Card[][];
  columns: Column[];
}

export type Source =
  | { kind: "waste" }
  | { kind: "column"; column: number; index: number }
  | { kind: "foundation"; suit: number };

export type Target = { kind: "foundation" } | { kind: "column"; column: number };

export const SUITS = ["♠", "♥", "♦", "♣"];
export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

export const suitOf = (card: Card) => Math.floor(card / 13);
export const rankOf = (card: Card) => (card % 13) + 1;
export const isRed = (card: Card) => suitOf(card) === 1 || suitOf(card) === 2;

const last = <T>(items: T[]): T | undefined => items[items.length - 1];
const clone = (game: Game): Game => JSON.parse(JSON.stringify(game));

function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function deal(seed: number): Game {
  const next = random(seed);
  const deck: Card[] = [];
  for (let card = 0; card < 52; card++) deck.push(card);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const columns: Column[] = [];
  for (let i = 0; i < 7; i++) {
    columns.push({ down: deck.splice(0, i), up: deck.splice(0, 1) });
  }
  return { stock: deck, waste: [], foundations: [[], [], [], []], columns };
}

export function cardsAt(game: Game, source: Source): Card[] {
  if (source.kind === "waste") return game.waste.slice(-1);
  if (source.kind === "foundation") return game.foundations[source.suit].slice(-1);
  return game.columns[source.column].up.slice(source.index);
}

export function fitsFoundation(game: Game, card: Card): boolean {
  const pile = game.foundations[suitOf(card)];
  return rankOf(card) === pile.length + 1;
}

export function fitsColumn(column: Column, card: Card): boolean {
  const top = last(column.up);
  if (top === undefined) return column.down.length === 0 && rankOf(card) === 13;
  return isRed(top) !== isRed(card) && rankOf(top) === rankOf(card) + 1;
}

function canDrop(game: Game, cards: Card[], target: Target): boolean {
  if (cards.length === 0) return false;
  if (target.kind === "foundation") return cards.length === 1 && fitsFoundation(game, cards[0]);
  return fitsColumn(game.columns[target.column], cards[0]);
}

export function move(game: Game, source: Source, target: Target): Game | null {
  const cards = cardsAt(game, source);
  if (source.kind === "column" && target.kind === "column" && source.column === target.column)
    return null;
  if (source.kind === "foundation" && target.kind === "foundation") return null;
  if (!canDrop(game, cards, target)) return null;

  const next = clone(game);
  if (source.kind === "waste") next.waste.pop();
  if (source.kind === "foundation") next.foundations[source.suit].pop();
  if (source.kind === "column") {
    const column = next.columns[source.column];
    column.up.splice(source.index);
    if (column.up.length === 0 && column.down.length > 0) column.up.push(column.down.pop()!);
  }
  if (target.kind === "foundation") next.foundations[suitOf(cards[0])].push(cards[0]);
  else next.columns[target.column].up.push(...cards);
  return next;
}

export function bestTarget(game: Game, source: Source): Target | null {
  const cards = cardsAt(game, source);
  if (cards.length === 0) return null;
  if (source.kind !== "foundation" && canDrop(game, cards, { kind: "foundation" })) {
    return { kind: "foundation" };
  }
  const kingAlreadyAtBottom =
    source.kind === "column" && source.index === 0 && game.columns[source.column].down.length === 0;
  let emptyColumn: Target | null = null;
  for (let column = 0; column < 7; column++) {
    if (source.kind === "column" && source.column === column) continue;
    const target: Target = { kind: "column", column };
    if (!canDrop(game, cards, target)) continue;
    if (game.columns[column].up.length > 0) return target;
    if (!kingAlreadyAtBottom && !emptyColumn) emptyColumn = target;
  }
  return emptyColumn;
}

export function draw(game: Game): Game | null {
  if (game.stock.length === 0 && game.waste.length === 0) return null;
  const next = clone(game);
  if (next.stock.length === 0) {
    next.stock = next.waste.reverse();
    next.waste = [];
  } else {
    next.waste.push(next.stock.pop()!);
  }
  return next;
}

export const faceDownCount = (game: Game) =>
  game.columns.reduce((sum, column) => sum + column.down.length, 0);

export const isWon = (game: Game) => game.foundations.every((pile) => pile.length === 13);

export const canFinish = (game: Game) => faceDownCount(game) === 0 && !isWon(game);

export function finishStep(game: Game): Game {
  const next = clone(game);
  const piles = [next.stock, next.waste, ...next.columns.map((column) => column.up)];
  for (const pile of piles) {
    for (let i = 0; i < pile.length; i++) {
      const card = pile[i];
      const playable = pile === next.stock || pile === next.waste || i === pile.length - 1;
      if (playable && fitsFoundation(next, card)) {
        pile.splice(i, 1);
        next.foundations[suitOf(card)].push(card);
        return next;
      }
    }
  }
  throw new Error("finishStep called on a game that cannot be finished");
}

export function hasUsefulMove(game: Game): boolean {
  const talon = game.stock.concat(game.waste);
  const fitsSomeColumn = (card: Card, from = -1) =>
    game.columns.some((column, to) => to !== from && fitsColumn(column, card));
  if (talon.some((card) => fitsFoundation(game, card) || fitsSomeColumn(card))) return true;

  return game.columns.some((column, from) =>
    column.up.some((card, index) => {
      if (index === column.up.length - 1 && fitsFoundation(game, card)) return true;
      if (!fitsSomeColumn(card, from)) return false;
      if (index === 0) return column.down.length > 0 || rankOf(card) !== 13;
      const freed = column.up[index - 1];
      const opensSpot = (other: Card) => fitsColumn({ down: [], up: [freed] }, other);
      const otherCards = game.columns
        .filter((_, i) => i !== from)
        .reduce<Card[]>((all, other) => all.concat(other.up), talon);
      return fitsFoundation(game, freed) || otherCards.some(opensSpot);
    }),
  );
}
