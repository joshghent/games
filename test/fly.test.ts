import { describe, expect, it } from "vitest";
import { BIRD_X, HEARTS, PACES, flap, hitsHedge, newFlight, step } from "../src/fly/flight";

const still = () => 0.5;

describe("hop along", () => {
  it("waits for the first tap before falling", () => {
    const flight = newFlight("gentle");
    step(flight, 1, still);
    expect(flight.y).toBe(0.45);
  });

  it("rises on a flap and then falls", () => {
    const flight = newFlight("gentle");
    flap(flight);
    step(flight, 0.1, still);
    expect(flight.y).toBeLessThan(0.45);
    for (let i = 0; i < 30; i++) step(flight, 0.1, still);
    expect(flight.y).toBeGreaterThan(0.45);
  });

  it("counts a hedge once the bird is past it", () => {
    const flight = newFlight("gentle");
    flap(flight);
    flight.hedges = [{ x: BIRD_X + 0.05, gapY: 0.45, passed: false }];
    flight.safeFor = 99;
    let passes = 0;
    for (let i = 0; i < 300; i++) {
      flight.y = 0.45;
      if (step(flight, 1 / 60, still) === "pass") passes++;
    }
    expect(passes).toBeGreaterThan(0);
    expect(flight.hedges[0].passed).toBe(true);
  });

  it("loses a heart on a bump, stays safe for a moment, and ends after three", () => {
    const flight = newFlight("gentle");
    flap(flight);
    flight.hedges = [{ x: BIRD_X - 0.05, gapY: 0.8, passed: false }];
    expect(hitsHedge(flight, flight.hedges[0])).toBe(true);
    expect(step(flight, 0.01, still)).toBe("bump");
    expect(flight.hearts).toBe(HEARTS - 1);
    expect(step(flight, 0.01, still)).not.toBe("bump");
    flight.safeFor = 0;
    step(flight, 0.01, still);
    flight.safeFor = 0;
    expect(step(flight, 0.01, still)).toBe("over");
  });

  it("keeps every gap clear of the ground and the sky", () => {
    for (const speed of ["gentle", "steady", "brisk"] as const) {
      const flight = newFlight(speed);
      flap(flight);
      flight.safeFor = 9999;
      let seed = 1;
      const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 6000; i++) {
        flight.y = 0.45;
        step(flight, 1 / 60, next);
        for (const hedge of flight.hedges) {
          expect(hedge.gapY - PACES[speed].gap / 2).toBeGreaterThan(0.1);
          expect(hedge.gapY + PACES[speed].gap / 2).toBeLessThan(0.85);
        }
      }
    }
  });
});
