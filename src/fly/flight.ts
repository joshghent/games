export type Speed = "gentle" | "steady" | "brisk";

export interface Pace {
  scroll: number;
  gravity: number;
  flap: number;
  gap: number;
  spacing: number;
  drift: number;
}

export interface Hedge {
  x: number;
  gapY: number;
  passed: boolean;
}

export type Event = "pass" | "bump" | "over" | null;

export interface Flight {
  speed: Speed;
  started: boolean;
  y: number;
  vy: number;
  hedges: Hedge[];
  score: number;
  hearts: number;
  safeFor: number;
}

export const PACES: Record<Speed, Pace> = {
  gentle: { scroll: 0.18, gravity: 1.0, flap: 0.42, gap: 0.4, spacing: 0.8, drift: 0.2 },
  steady: { scroll: 0.25, gravity: 1.25, flap: 0.46, gap: 0.34, spacing: 0.7, drift: 0.28 },
  brisk: { scroll: 0.32, gravity: 1.5, flap: 0.5, gap: 0.3, spacing: 0.62, drift: 0.35 },
};

export const BIRD_X = 0.35;
export const BIRD_RADIUS = 0.04;
export const HEDGE_WIDTH = 0.16;
export const GROUND = 0.9;
export const HEARTS = 3;
const MAX_FALL = 0.9;
const SAFE_SECONDS = 1.5;
const FIRST_HEDGE = 1.4;

export const newFlight = (speed: Speed): Flight => ({
  speed,
  started: false,
  y: 0.45,
  vy: 0,
  hedges: [],
  score: 0,
  hearts: HEARTS,
  safeFor: 0,
});

export function flap(flight: Flight) {
  if (flight.hearts <= 0) return;
  flight.started = true;
  flight.vy = -PACES[flight.speed].flap;
}

function nextGap(previous: number, pace: Pace, next: () => number) {
  const lowest = 0.15 + pace.gap / 2;
  const highest = GROUND - 0.1 - pace.gap / 2;
  const wanted = previous + (next() * 2 - 1) * pace.drift;
  return Math.max(lowest, Math.min(highest, wanted));
}

export function hitsHedge(flight: Flight, hedge: Hedge) {
  const gap = PACES[flight.speed].gap;
  const overlapsAcross =
    BIRD_X + BIRD_RADIUS > hedge.x && BIRD_X - BIRD_RADIUS < hedge.x + HEDGE_WIDTH;
  const inGap =
    flight.y - BIRD_RADIUS > hedge.gapY - gap / 2 && flight.y + BIRD_RADIUS < hedge.gapY + gap / 2;
  return overlapsAcross && !inGap;
}

export function step(flight: Flight, dt: number, next: () => number, edge = 1.2): Event {
  if (!flight.started || flight.hearts <= 0) return null;
  const pace = PACES[flight.speed];
  let event: Event = null;
  flight.vy = Math.min(MAX_FALL, flight.vy + pace.gravity * dt);
  flight.y = Math.max(BIRD_RADIUS, flight.y + flight.vy * dt);
  flight.safeFor = Math.max(0, flight.safeFor - dt);

  for (const hedge of flight.hedges) hedge.x -= pace.scroll * dt;
  flight.hedges = flight.hedges.filter((hedge) => hedge.x + HEDGE_WIDTH > -0.5);
  const last = flight.hedges[flight.hedges.length - 1];
  if (!last || last.x + pace.spacing < edge + 0.2) {
    flight.hedges.push({
      x: last ? last.x + pace.spacing : Math.max(FIRST_HEDGE, edge + 0.1),
      gapY: nextGap(last ? last.gapY : 0.5, pace, next),
      passed: false,
    });
  }

  for (const hedge of flight.hedges) {
    if (!hedge.passed && hedge.x + HEDGE_WIDTH < BIRD_X - BIRD_RADIUS) {
      hedge.passed = true;
      flight.score++;
      event = "pass";
    }
  }

  const grounded = flight.y + BIRD_RADIUS >= GROUND;
  if (grounded) {
    flight.y = GROUND - BIRD_RADIUS;
    flight.vy = -pace.flap;
  }
  if (flight.safeFor === 0 && (grounded || flight.hedges.some((h) => hitsHedge(flight, h)))) {
    flight.hearts--;
    flight.safeFor = SAFE_SECONDS;
    event = flight.hearts > 0 ? "bump" : "over";
  }
  return event;
}
