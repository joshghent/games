import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PAINTINGS,
  biggestLeft,
  colourDone,
  colourProgress,
  decodeRuns,
  isDone,
  nextColour,
  type Painting,
} from "../src/paint/sheet";

const tiny: Painting = {
  id: "tiny",
  title: "Tiny",
  artist: "",
  width: 4,
  height: 1,
  colours: ["#fff", "#f00"],
  regions: [
    [0, 0, 0, 1],
    [1, 1, 0, 2],
    [0, 3, 0, 3],
  ],
};

const runsOf = (pairs: number[]) => new Uint16Array(pairs).buffer;

describe("paint by numbers", () => {
  it("unpacks run lengths into a region for every pixel", () => {
    expect(Array.from(decodeRuns(runsOf([0, 1, 1, 2, 2, 1]), 4))).toEqual([0, 1, 1, 2]);
  });

  it("refuses data that does not cover the picture", () => {
    expect(() => decodeRuns(runsOf([0, 3]), 4)).toThrow();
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

  it("ships data that matches every painting", () => {
    for (const painting of PAINTINGS) {
      const file = readFileSync(`public/paintings/${painting.id}.bin`);
      const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
      const regionOf = decodeRuns(buffer, painting.width * painting.height);
      painting.regions.forEach(([colour, x, y], i) => {
        expect(regionOf[y * painting.width + x], `${painting.id} label ${i}`).toBe(i);
        expect(colour).toBeLessThan(painting.colours.length);
      });
      expect(regionOf.reduce((a, b) => Math.max(a, b), 0)).toBe(painting.regions.length - 1);
    }
  });
});
