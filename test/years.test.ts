import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FIRST_YEAR,
  LAST_YEAR,
  PHOTOS,
  ROUND,
  pickRound,
  pointsFor,
  verdict,
} from "../src/years/game";

describe("what year", () => {
  it("gives more points the closer the guess", () => {
    expect(pointsFor(1912, 1912)).toBe(1000);
    expect(pointsFor(1910, 1912)).toBe(950);
    expect(pointsFor(1914, 1912)).toBe(950);
    expect(pointsFor(1840, 1912)).toBe(0);
  });

  it("says how far out the guess was", () => {
    expect(verdict(1912, 1912)).toBe("Spot on!");
    expect(verdict(1911, 1912)).toBe("1 year too early");
    expect(verdict(1920, 1912)).toBe("8 years too late");
  });

  it("shows new photos before any seen ones, then the oldest seen", () => {
    const photos = "abcdefgh".split("").map((id) => ({ id, year: 1900, title: id, credit: id }));
    const ids = photos.map((photo) => photo.id);
    const fresh = ids.slice(0, 3);
    const round = pickRound(ids.slice(3), photos).map((photo) => photo.id);
    expect(round).toHaveLength(ROUND);
    expect(round.slice(0, 3).sort()).toEqual(fresh.sort());
    expect(round.slice(3)).toEqual(ids.slice(3, 5));
  });

  it("has a file, a credit and a year on the slider for every photo", () => {
    expect(PHOTOS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(PHOTOS.map((photo) => photo.id)).size).toBe(PHOTOS.length);
    for (const photo of PHOTOS) {
      expect(existsSync(`public/photos/${photo.id}.jpg`), photo.title).toBe(true);
      expect(photo.credit, photo.title).toBeTruthy();
      expect(photo.title).not.toMatch(/\b(18|19|20)\d\d\b/);
      expect(photo.year).toBeGreaterThanOrEqual(FIRST_YEAR);
      expect(photo.year).toBeLessThanOrEqual(LAST_YEAR);
    }
  });
});
