import { describe, expect, it } from "vitest";
import { LESSON, dueCount, learnedCount, lessonFor, mark, type Cards } from "../src/vocab/trainer";
import { VOCABULARY } from "../src/vocab/quiz";
import { WORDS } from "../src/vocab/words";

describe("vocabulary", () => {
  it("has a full, unique entry for every word", () => {
    expect(WORDS.length).toBeGreaterThanOrEqual(180);
    expect(new Set(WORDS.map(({ word }) => word)).size).toBe(WORDS.length);
    expect(new Set(WORDS.map(({ meaning }) => meaning)).size).toBe(WORDS.length);
    for (const { word, kind, meaning, example } of WORDS) {
      expect(kind, word).toBeTruthy();
      expect(meaning.length, word).toBeLessThanOrEqual(46);
      expect(example, word).toMatch(/[.?]$/);
      expect(example.toLowerCase(), word).toContain(word);
    }
  });

  it("starts with new words and brings a missed word back the same day", () => {
    const first = lessonFor({}, 100);
    expect(first.length).toBeGreaterThan(0);
    const cards = mark({}, first[0].word, false, 100);
    expect(dueCount(cards, 100)).toBe(1);
    expect(lessonFor(cards, 100)[0]).toBe(first[0]);
  });

  it("waits longer each time a word is known", () => {
    let cards: Cards = {};
    let day = 100;
    const waits = [1, 2, 3, 4].map(() => {
      cards = mark(cards, "candid", true, day);
      const wait = cards.candid.due - day;
      day = cards.candid.due;
      return wait;
    });
    expect(waits).toEqual([1, 3, 7, 16]);
    expect(learnedCount(cards)).toBe(1);
    expect(cards.candid.due > day - 1 && dueCount(cards, day - 1)).toBe(0);
  });

  it("keeps lessons short when a lot is due", () => {
    let cards: Cards = {};
    for (const { word } of WORDS.slice(0, 40)) cards = mark(cards, word, false, 1);
    expect(lessonFor(cards, 5)).toHaveLength(LESSON);
  });

  it("quizzes on every word with four different meanings", () => {
    const deck = VOCABULARY.makeDeck(Math.random);
    for (let i = 0; i < WORDS.length; i++) {
      const question = deck(i)!;
      expect(new Set(question.choices.map(({ text }) => text)).size).toBe(4);
    }
    expect(deck(WORDS.length)).toBeNull();
  });
});
