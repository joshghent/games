import data from "./words.json";

export type Mark = "right" | "near" | "wrong";

export interface Game {
  answer: string;
  guesses: string[];
  hint: number;
}

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;
export const ANSWERS: string[] = data.answers;
const GUESSES: string[] = data.guesses;

export function newGame(next: () => number = Math.random): Game {
  return { answer: ANSWERS[Math.floor(next() * ANSWERS.length)], guesses: [], hint: -1 };
}

export const isWord = (word: string) => ANSWERS.indexOf(word) >= 0 || GUESSES.indexOf(word) >= 0;

export function marksFor(guess: string, answer: string): Mark[] {
  const marks: Mark[] = [];
  const unmatched: Record<string, number> = {};
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (guess[i] === answer[i]) marks[i] = "right";
    else unmatched[answer[i]] = (unmatched[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (marks[i]) continue;
    if (unmatched[guess[i]]) {
      marks[i] = "near";
      unmatched[guess[i]]--;
    } else {
      marks[i] = "wrong";
    }
  }
  return marks;
}

export function keyMarks(game: Game) {
  const rank: Record<Mark, number> = { wrong: 1, near: 2, right: 3 };
  const found: Record<string, Mark> = {};
  for (const guess of game.guesses) {
    marksFor(guess, game.answer).forEach((mark, i) => {
      const letter = guess[i];
      if (!found[letter] || rank[mark] > rank[found[letter]]) found[letter] = mark;
    });
  }
  if (game.hint >= 0) found[game.answer[game.hint]] = "right";
  return found;
}

export const isWon = (game: Game) => game.guesses.indexOf(game.answer) >= 0;
export const isLost = (game: Game) => !isWon(game) && game.guesses.length >= MAX_GUESSES;

export function hintFor(game: Game, next: () => number = Math.random) {
  const known = game.guesses.reduce<boolean[]>(
    (all, guess) => all.map((seen, i) => seen || guess[i] === game.answer[i]),
    [false, false, false, false, false],
  );
  const open = known.map((seen, i) => (seen ? -1 : i)).filter((i) => i >= 0);
  return open.length ? open[Math.floor(next() * open.length)] : -1;
}
