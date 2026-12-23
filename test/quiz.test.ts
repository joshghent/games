import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EVENTS, yearText } from "../src/quiz/events";
import {
  COUNTRIES,
  FIRST,
  FLAG,
  LANGUAGES,
  WORLD_TOPICS,
  bigNumber,
  capitalPool,
  gapFor,
  varySpot,
} from "../src/quiz/questions";
import { RELIGIONS, RELIGION_NAMES } from "../src/quiz/religions";
import { PLACES, TOP_TENS, tilesFor } from "../src/quiz/topten";

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

describe("quiz questions", () => {
  for (const topic of [FIRST, FLAG].concat(WORLD_TOPICS)) {
    it(`${topic.title} always offers different choices and one answer`, () => {
      for (let seed = 1; seed <= 20; seed++) {
        const deck = topic.makeDeck(seeded(seed));
        for (let streak = 0; streak < 250; streak++) {
          const question = deck(streak);
          if (!question) {
            expect(streak).toBeGreaterThan(40);
            break;
          }
          const texts = question.choices.map((choice) => choice.text);
          expect(texts).toHaveLength(topic === FIRST ? 2 : 4);
          expect(new Set(texts).size).toBe(texts.length);
          expect(texts[question.answer]).toBeTruthy();
        }
      }
    });
  }

  it("never offers two countries that share a flag design", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const deck = FLAG.makeDeck(seeded(seed));
      for (let question = deck(9); question; question = deck(9)) {
        const names = question.choices.map((choice) => choice.text);
        const right = names[question.answer];
        if (right === "Chad") expect(names).not.toContain("Romania");
        if (right === "Monaco") expect(names).not.toContain("Indonesia");
      }
    }
  });

  it("answers with the earlier event and brings the years closer together", () => {
    const years: Record<string, number> = {};
    for (const event of EVENTS) years[event.text] = event.year;
    for (const streak of [0, 5, 10, 20]) {
      const question = FIRST.makeDeck(seeded(streak + 1))(streak)!;
      const [one, two] = question.choices.map((choice) => years[choice.text]);
      expect(question.answer).toBe(one < two ? 0 : 1);
      expect(Math.abs(one - two)).toBeGreaterThanOrEqual(gapFor(streak)[0]);
      expect(Math.abs(one - two)).toBeLessThanOrEqual(gapFor(streak)[1]);
    }
  });
});

describe("where the right answer goes", () => {
  it("is as likely to be first as second in Which Came First?", () => {
    const random = seeded(7);
    let first = 0;
    for (let i = 0; i < 2000; i++) {
      if (FIRST.makeDeck(random)(0)!.answer === 0) first++;
    }
    expect(first / 2000).toBeGreaterThan(0.45);
    expect(first / 2000).toBeLessThan(0.55);
  });

  it("is never the same place three times running with four choices", () => {
    const random = seeded(7);
    const deck = FLAG.makeDeck(random);
    const spots: number[] = [];
    for (let next = deck(0); next; next = deck(0)) {
      const question = varySpot(next, spots, random);
      expect(question.choices[question.answer]).toBe(next.choices[next.answer]);
      expect(spots.slice(-2)).not.toEqual([question.answer, question.answer]);
      spots.push(question.answer);
    }
  });
});

describe("quiz data", () => {
  it("has events in order, each with its own text", () => {
    expect(new Set(EVENTS.map((event) => event.text)).size).toBe(EVENTS.length);
    for (let i = 1; i < EVENTS.length; i++) {
      expect(EVENTS[i].year).toBeGreaterThanOrEqual(EVENTS[i - 1].year);
    }
    expect(yearText(-44)).toBe("44 BC");
  });

  it("has a picture for every flag", () => {
    for (const country of COUNTRIES.filter(({ flag }) => flag)) {
      expect(existsSync(`public/flags/${country.id}.svg`), country.name).toBe(true);
    }
  });

  it("leaves out capitals that give the answer away", () => {
    const names = capitalPool.map((country) => country.name);
    for (const name of ["Mexico", "Djibouti", "São Tomé and Príncipe"]) {
      expect(names).not.toContain(name);
    }
    expect(names).toContain("Brazil");
  });

  it("lists each country under one religion", () => {
    const ids = RELIGION_NAMES.map((name) => RELIGIONS[name].split(" ")).flat();
    expect(new Set(ids).size).toBe(ids.length);
    const known = COUNTRIES.map((country) => country.id);
    for (const id of ids) expect(known).toContain(id);
  });

  it("has every language sample", () => {
    for (const { samples } of LANGUAGES) {
      expect(samples).toHaveLength(3);
      for (const sample of samples) expect(sample.length).toBeGreaterThan(8);
    }
  });

  it("writes big numbers the way people say them", () => {
    expect(bigNumber(1463865525)).toBe("1.46 billion");
    expect(bigNumber(69500000)).toBe("70 million");
    expect(bigNumber(5400000)).toBe("5.4 million");
  });
});

describe("top ten", () => {
  it("has ten ranked answers and eight wrong ones in every list", () => {
    for (const list of TOP_TENS) {
      const tiles = tilesFor(list, seeded(3));
      expect(tiles, list.title).toHaveLength(18);
      const ranks = tiles.map((tile) => tile.rank).filter(Boolean);
      expect(ranks.sort((a, b) => a - b)).toEqual(Array.from({ length: PLACES }, (_, i) => i + 1));
    }
  });

  it("puts India first for people and Russia first for land", () => {
    const first = (i: number) => tilesFor(TOP_TENS[i]).filter((tile) => tile.rank === 1)[0].name;
    expect(first(0)).toBe("India");
    expect(first(1)).toBe("Russia");
  });
});
