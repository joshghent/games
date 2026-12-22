import { shuffle } from "../quiz/questions";
import { WORDS, type Word } from "./words";

/** How well a word is known, and the day it should come back. */
export interface Card {
  box: number;
  due: number;
}

export type Cards = Record<string, Card>;

export const LESSON = 10;
const NEW_PER_LESSON = 6;
// Days until a word returns, by box. Each time it is known it moves up a box.
const GAPS = [0, 1, 3, 7, 16, 35];
const LEARNED_BOX = 3;
const DAY_MS = 86400000;

/** The day number where the player is, so that words come back after midnight. */
export const today = (now = new Date()) =>
  Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / DAY_MS);

export function mark(cards: Cards, word: string, known: boolean, day: number): Cards {
  const old = cards[word];
  const box = known ? Math.min(GAPS.length - 1, (old ? old.box : 0) + 1) : 0;
  return { ...cards, [word]: { box, due: day + GAPS[box] } };
}

const isDue = (cards: Cards, word: Word, day: number) =>
  Boolean(cards[word.word]) && cards[word.word].due <= day;

export const dueCount = (cards: Cards, day: number) =>
  WORDS.filter((word) => isDue(cards, word, day)).length;

export const learnedCount = (cards: Cards) =>
  WORDS.filter(({ word }) => cards[word] && cards[word].box >= LEARNED_BOX).length;

/** Words that are due, then new ones, easiest first. */
export function lessonFor(cards: Cards, day: number, random: () => number = Math.random): Word[] {
  const due = WORDS.filter((word) => isDue(cards, word, day))
    .sort((a, b) => cards[a.word].due - cards[b.word].due)
    .slice(0, LESSON);
  const fresh = shuffle(
    WORDS.filter(({ word }) => !cards[word]),
    random,
  )
    .sort((a, b) => a.tier - b.tier)
    .slice(0, Math.min(NEW_PER_LESSON, LESSON - due.length));
  return due.concat(fresh);
}
