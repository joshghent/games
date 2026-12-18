import { describe, expect, it } from "vitest";
import { LEVELS, binX, landing, launch, windFor } from "../src/toss/physics";

function winningThrows(wind: number, bin: { x: number; z: number }) {
  const found: [number, number][] = [];
  for (let aim = -1; aim <= 1; aim += 0.02) {
    for (let power = 0; power <= 1; power += 0.01) {
      if (landing(aim, power, wind, bin) === "in") found.push([aim, power]);
    }
  }
  return found;
}

describe("bin it", () => {
  it("throws harder and further with more power", () => {
    expect(launch(0, 1).z).toBeGreaterThan(launch(0, 0).z);
    expect(launch(0.5, 0.5).x).toBeGreaterThan(0);
  });

  it("lands a straight throw of the right strength in the first bin", () => {
    const throws = winningThrows(0, { x: 0, z: LEVELS[0].distance });
    expect(throws.length).toBeGreaterThan(5);
    expect(throws.some(([aim]) => Math.abs(aim) < 0.03)).toBe(true);
  });

  it("misses a throw that is far too weak", () => {
    expect(landing(0, 0, 0, { x: 0, z: 6 })).toBe("floor");
  });

  it("blows the ball sideways in the wind", () => {
    const calm = winningThrows(0, { x: 0, z: 5 });
    const windy = winningThrows(2, { x: 0, z: 5 });
    const meanAim = (throws: [number, number][]) =>
      throws.reduce((sum, [aim]) => sum + aim, 0) / throws.length;
    expect(meanAim(windy)).toBeLessThan(meanAim(calm) - 0.1);
  });

  it("can be won on every level in the strongest wind it brings", () => {
    LEVELS.forEach((level) => {
      for (const wind of level.gusty ? [-level.wind, level.wind] : [level.wind]) {
        const bin = { x: binX(level, 2), z: level.distance };
        expect(winningThrows(wind, bin).length, `level wind ${wind}`).toBeGreaterThan(0);
      }
    });
  });

  it("keeps gusts within the level's strength", () => {
    const level = LEVELS[5];
    for (let i = 0; i <= 10; i++) {
      expect(Math.abs(windFor(level, () => i / 10))).toBeLessThanOrEqual(level.wind);
    }
  });
});
