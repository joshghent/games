import { describe, expect, it } from "vitest";
import {
  LEVELS,
  airAt,
  binAt,
  landing,
  launch,
  rollSetup,
  type Fan,
  type Vec,
} from "../src/toss/physics";

const still: Vec = { x: 0, y: 0, z: 0 };

function winningThrows(air: Vec, bin: { x: number; z: number }) {
  const found: [number, number][] = [];
  for (let aim = -1; aim <= 1; aim += 0.02) {
    for (let power = 0; power <= 1; power += 0.01) {
      if (landing(aim, power, air, bin) === "in") found.push([aim, power]);
    }
  }
  return found;
}

function canWin(air: Vec, bin: { x: number; z: number }) {
  for (let aim = -1; aim <= 1; aim += 0.02) {
    for (let power = 0; power <= 1; power += 0.01) {
      if (landing(aim, power, air, bin) === "in") return true;
    }
  }
  return false;
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

function hardestCases(level: (typeof LEVELS)[number]) {
  const cases: { air: Vec; bin: { x: number; z: number } }[] = [];
  for (const sign of [-1, 1]) {
    for (const sway of [-1, 1]) {
      const fans: Fan[] = level.fans.map(({ kind, max }) => ({
        kind,
        strength: kind === "side" ? sign * max : max,
      }));
      const air = airAt(fans, sway > 0 ? Math.PI / 2 / 1.1 : (3 * Math.PI) / 2 / 1.1);
      for (const distance of level.distance) {
        for (const x of [-level.spread, level.spread]) {
          const moved = binAt({ distance, binX: x, fans }, level.moving, sway > 0 ? 2.6 : 7.9);
          cases.push({ air, bin: moved });
        }
      }
    }
  }
  return cases;
}

describe("bin it", () => {
  it("throws harder and further with more power", () => {
    expect(launch(0, 1).z).toBeGreaterThan(launch(0, 0).z);
    expect(launch(0.5, 0.5).x).toBeGreaterThan(0);
  });

  it("lands a straight throw of the right strength in the first bin", () => {
    const throws = winningThrows(still, { x: 0, z: LEVELS[0].distance[0] });
    expect(throws.length).toBeGreaterThan(5);
    expect(throws.some(([aim]) => Math.abs(aim) < 0.03)).toBe(true);
  });

  it("misses a throw that is far too weak", () => {
    expect(landing(0, 0, still, { x: 0, z: 6 })).toBe("floor");
  });

  it("blows the ball sideways in a side wind", () => {
    const bin = { x: 0, z: 5 };
    const calm = winningThrows(still, bin).map(([aim]) => aim);
    const windy = winningThrows({ x: 2, y: 0, z: 0 }, bin).map(([aim]) => aim);
    expect(mean(windy)).toBeLessThan(mean(calm) - 0.1);
  });

  it("needs a harder throw into a fan and a softer one with a fan behind", () => {
    const bin = { x: 0, z: 4.5 };
    const power = (air: Vec) => mean(winningThrows(air, bin).map(([, p]) => p));
    expect(power({ x: 0, y: 0, z: -2 })).toBeGreaterThan(power(still) + 0.05);
    expect(power({ x: 0, y: 0, z: 2 })).toBeLessThan(power(still) - 0.05);
  });

  it("needs a harder throw under a ceiling fan", () => {
    const bin = { x: 0, z: 4.5 };
    const power = (air: Vec) => mean(winningThrows(air, bin).map(([, p]) => p));
    expect(power({ x: 0, y: -3, z: 0 })).toBeGreaterThan(power(still) + 0.03);
  });

  it("can be won on every level at its hardest", { timeout: 60000 }, () => {
    LEVELS.forEach((level, index) => {
      for (const { air, bin } of hardestCases(level)) {
        expect(canWin(air, bin), `level ${index + 1} ${JSON.stringify({ air, bin })}`).toBe(true);
      }
    });
  });

  it("keeps each throw's setup within the level's range", () => {
    LEVELS.forEach((level) => {
      for (let i = 0; i <= 10; i++) {
        const setup = rollSetup(level, () => i / 10);
        expect(setup.distance).toBeGreaterThanOrEqual(level.distance[0]);
        expect(setup.distance).toBeLessThanOrEqual(level.distance[1]);
        expect(Math.abs(setup.binX)).toBeLessThanOrEqual(level.spread);
        setup.fans.forEach((fan, f) => {
          expect(Math.abs(fan.strength)).toBeLessThanOrEqual(level.fans[f].max);
          expect(Math.abs(fan.strength)).toBeGreaterThanOrEqual(level.fans[f].min);
        });
      }
    });
  });
});
