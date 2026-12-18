import { describe, expect, it } from "vitest";
import { ANSWERS, hintFor, isLost, isWon, isWord, keyMarks, marksFor } from "../src/words/game";

describe("five letters", () => {
  it("marks right, near and wrong letters", () => {
    expect(marksFor("crane", "cream")).toEqual(["right", "right", "near", "wrong", "near"]);
  });

  it("does not mark a repeated letter near more times than the answer has it", () => {
    expect(marksFor("geese", "shelf")).toEqual(["wrong", "wrong", "right", "near", "wrong"]);
    expect(marksFor("llama", "hello")).toEqual(["near", "near", "wrong", "wrong", "wrong"]);
  });

  it("keeps the best mark for each key", () => {
    const keys = keyMarks({ answer: "cream", guesses: ["aloft", "crane"], hint: -1 });
    expect(keys).toMatchObject({ a: "near", c: "right", l: "wrong" });
  });

  it("knows real words and common plurals", () => {
    expect(isWord("crane")).toBe(true);
    expect(isWord("cards")).toBe(true);
    expect(isWord("xqzvk")).toBe(false);
  });

  it("ends the game on the right word or after six guesses", () => {
    expect(isWon({ answer: "cream", guesses: ["crane", "cream"], hint: -1 })).toBe(true);
    expect(isLost({ answer: "cream", guesses: Array(6).fill("crane"), hint: -1 })).toBe(true);
  });

  it("hints a letter she has not found yet", () => {
    const game = { answer: "cream", guesses: ["crane"], hint: -1 };
    for (let i = 0; i < 20; i++) expect([2, 3, 4]).toContain(hintFor(game, () => i / 20));
  });

  it("has only five-letter lower-case answers", () => {
    expect(ANSWERS.length).toBeGreaterThan(1500);
    for (const word of ANSWERS) expect(word).toMatch(/^[a-z]{5}$/);
  });
});
