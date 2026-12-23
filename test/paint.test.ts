import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FIRST_DAY,
  dailyFor,
  dayKey,
  isOpen,
  monthDays,
  moveMonth,
  streak,
} from "../src/paint/daily";
import {
  DAILY,
  FIRST_REGION,
  GALLERY,
  biggestLeft,
  colourDone,
  colourProgress,
  isDone,
  nextColour,
  unpackRows,
  type Painting,
} from "../src/paint/sheet";

const tiny: Painting = {
  id: "tiny",
  title: "Tiny",
  width: 4,
  height: 1,
  colours: ["#fff", "#f00"],
  regions: [
    [0, 0, 0, 1],
    [1, 1, 0, 2],
    [0, 3, 0, 3],
  ],
};

const bytes = (list: number[]) => new Uint8Array(list).buffer;

describe("paint by numbers", () => {
  it("unpacks full rows and rows that only shift the row above", () => {
    const data = bytes([3, 2, 1, 0, 2, 3, 1, 0, 1, 255]);
    expect(Array.from(unpackRows(data, 4, 2))).toEqual([2, 0, 0, 3, 2, 2, 3, 3]);
  });

  it("refuses data that does not cover the picture", () => {
    expect(() => unpackRows(bytes([1, 2, 3]), 4, 1)).toThrow();
    expect(() => unpackRows(bytes([1, 2, 4]), 4, 2)).toThrow();
  });

  it("tracks each colour and the whole picture", () => {
    const painted = [true, false, false];
    expect(colourProgress(tiny, painted, 0)).toEqual({ done: 1, total: 2 });
    expect(colourDone(tiny, painted, 0)).toBe(false);
    expect(nextColour(tiny, [true, true, false], 1)).toBe(0);
    expect(isDone(tiny, [true, true, true])).toBe(true);
  });

  it("finds the biggest area still to paint in a colour", () => {
    expect(biggestLeft(tiny, [false, false, false], 0)).toBe(2);
    expect(biggestLeft(tiny, [false, false, true], 0)).toBe(0);
    expect(biggestLeft(tiny, [true, false, true], 0)).toBe(-1);
  });

  it("ships data that matches every picture", () => {
    for (const painting of GALLERY.concat(DAILY)) {
      const { id, width, height, regions, colours } = painting;
      const file = readFileSync(`public/paint/${id}.bin`);
      const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
      const sheet = unpackRows(buffer as ArrayBuffer, width, height);
      const wrong = regions.filter(([colour, ...spots], i) => {
        const missed = spots.some(
          (x, at) => at % 3 === 0 && sheet[spots[at + 1] * width + x] !== i + FIRST_REGION,
        );
        return missed || spots.length % 3 !== 0 || !colours[colour];
      });
      expect(wrong, id).toEqual([]);
      expect(sheet.reduce((a, b) => Math.max(a, b), 0)).toBe(regions.length + FIRST_REGION - 1);
      expect(existsSync(`public/paint/${id}.jpg`), id).toBe(true);
    }
  });

  it("keeps pictures detailed, with shapes big enough to tap", () => {
    for (const { id, regions, colours } of GALLERY.concat(DAILY)) {
      expect(regions.length, id).toBeGreaterThan(50);
      expect(regions.length, id).toBeLessThan(254);
      expect(colours.length, id).toBeLessThanOrEqual(20);
      expect(Math.min(...regions.map(([, , , radius]) => radius)), id).toBeGreaterThanOrEqual(8);
    }
  });
});

describe("daily pictures", () => {
  it("uses the player's own day", () => {
    expect(dayKey(new Date(2026, 11, 5, 23, 59))).toBe("2026-12-05");
  });

  it("opens days from the first one up to today", () => {
    expect(isOpen(FIRST_DAY, "2026-12-23")).toBe(true);
    expect(isOpen("2026-12-23", "2026-12-23")).toBe(true);
    expect(isOpen("2026-12-24", "2026-12-23")).toBe(false);
    expect(isOpen("2026-11-30", "2026-12-23")).toBe(false);
    expect(isOpen("2027-02-31", "2027-03-23")).toBe(false);
    expect(isOpen("nonsense", "2026-12-23")).toBe(false);
  });

  it("gives every day its own picture until they have all been used", () => {
    expect(dailyFor(FIRST_DAY)).toBe(DAILY[0]);
    expect(dailyFor("2027-01-01")).toBe(DAILY[31]);
    expect(new Set(DAILY.map(({ id }) => id)).size).toBe(DAILY.length);
    const gallery = GALLERY.map(({ id }) => id);
    expect(DAILY.filter(({ id }) => gallery.indexOf(id) >= 0)).toEqual([]);
  });

  it("counts days in a row, forgiving today until it is over", () => {
    const done = ["2026-12-30", "2026-12-31", "2027-01-01"];
    expect(streak(done, "2027-01-01")).toBe(3);
    expect(streak(done, "2027-01-02")).toBe(3);
    expect(streak(done, "2027-01-03")).toBe(0);
  });

  it("lays months out from Monday", () => {
    const december = monthDays("2026-12");
    expect(december.slice(0, 2)).toEqual([null, "2026-12-01"]);
    expect(december).toHaveLength(32);
    expect(moveMonth("2026-12", 1)).toBe("2027-01");
    expect(moveMonth("2027-01", -1)).toBe("2026-12");
  });
});
