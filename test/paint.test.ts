import { existsSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startStopwatch, timeText } from "../src/paint/stopwatch";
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
  GALLERY,
  biggestLeft,
  colourDone,
  progressOf,
  isDone,
  nextColour,
  isSpeck,
  levelOf,
  outlinesUrl,
  pictureUrl,
  shareDone,
  type Painting,
} from "../src/paint/sheet";
import { isInside, readOutlines } from "../src/paint/shapes";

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
  it("reads shapes that share a line, walking it backwards for one of them", () => {
    // Two boxes side by side, 1 unit wide and tall. Steps are eighths, doubled when positive.
    const lines = [2, 16, 0, 0, 16, 4, 0, 0, 15, 0, 0, 15, 16, 0, 4, 0, 0, 16, 0, 0, 16, 15, 0];
    const shapes = [2, 1, 2, 0, 2, 1, 2, 1, 4];
    const { regions, sides } = readOutlines(bytes([3, ...lines, ...shapes, 0, 0]));
    expect(sides).toEqual([[0, 1], [0], [1]]);
    expect(isInside(regions[0], 0.5, 0.5)).toBe(true);
    expect(isInside(regions[1], 0.5, 0.5)).toBe(false);
    expect(isInside(regions[1], 1.5, 0.5)).toBe(true);
    expect(isInside(regions[0], 1.5, 0.5)).toBe(false);
  });

  it("refuses data that stops early", () => {
    expect(() => readOutlines(bytes([1, 2, 16]))).toThrow();
  });

  it("never asks for specks that are too small to paint", () => {
    const specks: Painting = { ...tiny, regions: [...tiny.regions, [1, 0, 0, 0]] };
    expect(isDone(specks, [true, true, true, false])).toBe(true);
    expect(progressOf(specks, [false, false, false, false])[1]).toEqual({ done: 0, total: 1 });
    expect(shareDone(specks, [0, 3])).toBeCloseTo(1 / 3);
  });

  it("tracks each colour and the whole picture", () => {
    const painted = [true, false, false];
    expect(progressOf(tiny, painted)[0]).toEqual({ done: 1, total: 2 });
    expect(colourDone(tiny, painted, 0)).toBe(false);
    expect(nextColour(tiny, [true, true, false], 1)).toBe(0);
    expect(isDone(tiny, [true, true, true])).toBe(true);
  });

  it("finds the biggest area still to paint in a colour", () => {
    expect(biggestLeft(tiny, [false, false, false], 0)).toBe(2);
    expect(biggestLeft(tiny, [false, false, true], 0)).toBe(0);
    expect(biggestLeft(tiny, [true, false, true], 0)).toBe(-1);
  });

  it("ships outlines that match every picture", () => {
    for (const painting of GALLERY.concat(DAILY)) {
      const { id, regions, colours } = painting;
      const file = readFileSync(`public/${outlinesUrl(painting)}`);
      const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
      const outlines = readOutlines(buffer as ArrayBuffer);
      expect(outlines.regions.length, id).toBe(regions.length);
      const wrong = regions.filter((region, i) => {
        const [colour, ...spots] = region;
        if (isSpeck(region)) return outlines.regions[i].length > 0;
        const missed = spots.some(
          (x, at) => at % 3 === 0 && !isInside(outlines.regions[i], x + 0.5, spots[at + 1] + 0.5),
        );
        return missed || spots.length % 3 !== 0 || !colours[colour];
      });
      expect(wrong, id).toEqual([]);
      expect(existsSync(`public/${pictureUrl(painting)}`), id).toBe(true);
    }
  });

  it("keeps every shape big enough to tap", () => {
    for (const painting of GALLERY.concat(DAILY)) {
      const { id, regions, colours } = painting;
      const master = levelOf(painting) === 4;
      const radii = regions.filter((region) => !isSpeck(region)).map(([, , , radius]) => radius);
      expect(radii.length, id).toBeGreaterThan(30);
      if (master) expect(colours.length, id).toBeGreaterThanOrEqual(100);
      else expect(colours.length, id).toBeLessThanOrEqual(20);
      expect(Math.min(...radii), id).toBeGreaterThanOrEqual(master ? 5 : 7);
    }
  });

  it("lists the gallery from easy to hard, with something at every level", () => {
    const levels = GALLERY.map(levelOf);
    expect(levels).toEqual(levels.slice().sort());
    expect([...new Set(levels)]).toEqual([0, 1, 2, 3, 4]);
  });
});

describe("painting time", () => {
  let now = 0;
  let hidden = false;
  const listeners: Record<string, () => void> = {};
  const fake = {
    addEventListener: (name: string, run: () => void) => (listeners[name] = run),
    removeEventListener: () => {},
  };
  const wait = (seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      now += 1000;
      if (!hidden) vi.advanceTimersByTime(1000);
    }
  };
  const setHidden = (value: boolean) => {
    hidden = value;
    listeners.visibilitychange();
  };

  beforeEach(() => {
    now = 0;
    hidden = false;
    vi.useFakeTimers();
    vi.stubGlobal("performance", { now: () => now });
    vi.stubGlobal("document", Object.defineProperty({ ...fake }, "hidden", { get: () => hidden }));
    vi.stubGlobal("window", { ...fake, setInterval });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("carries on from before and stops while the app is away", () => {
    const paused = vi.fn();
    const watch = startStopwatch(60000, paused);
    wait(30);
    setHidden(true);
    expect(paused).toHaveBeenCalledTimes(1);
    wait(3600);
    setHidden(false);
    wait(10);
    expect(watch.read()).toBe(100000);
    watch.reset();
    wait(5);
    expect(watch.read()).toBe(5000);
    watch.stop();
  });

  it("does not count a sleep that nothing announced", () => {
    const watch = startStopwatch(0, () => {});
    wait(10);
    now += 3600000;
    expect(watch.read()).toBe(12000);
    watch.stop();
  });

  it("reads well at any length", () => {
    expect(timeText(45400)).toBe("45 sec");
    expect(timeText(725000)).toBe("12 min 5 sec");
    expect(timeText(3840000)).toBe("1 hr 4 min");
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
