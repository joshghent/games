export interface Vec {
  x: number;
  y: number;
  z: number;
}

export type BallState = "ready" | "flying" | "in" | "missed";

export interface Ball {
  p: Vec;
  v: Vec;
  state: BallState;
}

export type FanKind = "side" | "ceiling" | "toward" | "behind" | "sweep";

export interface FanRange {
  kind: FanKind;
  min: number;
  max: number;
}

export interface Fan {
  kind: FanKind;
  strength: number;
}

export interface Level {
  distance: [number, number];
  spread: number;
  moving: boolean;
  fans: FanRange[];
}

export interface Setup {
  distance: number;
  binX: number;
  fans: Fan[];
}

export type Hit = "in" | "floor" | "rim" | null;

export const GRAVITY = 9.8;
export const BALL_RADIUS = 0.1;
export const BIN_RADIUS = 0.38;
export const BIN_HEIGHT = 0.55;
export const START: Vec = { x: 0, y: 1, z: 0.3 };
export const IN_A_ROW_TO_LEVEL_UP = 3;
const ELEVATION = (50 * Math.PI) / 180;
const MAX_AIM = 0.5;
const MOVE_RANGE = 1.2;
const MOVE_SPEED = 0.6;
const SWEEP_SPEED = 1.1;

const fan = (kind: FanKind, min: number, max: number): FanRange => ({ kind, min, max });
const level = (
  near: number,
  far: number,
  spread: number,
  fans: FanRange[] = [],
  moving = false,
): Level => ({ distance: [near, far], spread, moving, fans });

export const LEVELS: Level[] = [
  level(3.5, 3.5, 0),
  level(3.5, 4.5, 0.6),
  level(4, 4.5, 0.4, [fan("side", 0.5, 1)]),
  level(4, 5, 0.6, [fan("side", 1, 2)]),
  level(4, 5, 0.4, [fan("ceiling", 2, 3)]),
  level(3.5, 4.5, 0.4, [fan("toward", 1.5, 2.5)]),
  level(4.5, 5.5, 0.4, [fan("behind", 1.5, 2.5)]),
  level(5, 6, 0.6, [fan("side", 1.5, 2.5)]),
  level(4.5, 5, 0.3, [fan("sweep", 1.5, 2)]),
  level(4.5, 5, 0, [fan("side", 0.5, 1)], true),
  level(4.5, 5.5, 0.4, [fan("ceiling", 2, 3), fan("side", 1, 1.5)]),
  level(4, 5, 0.4, [fan("toward", 1.5, 2.5), fan("side", 1, 1.5)]),
  level(4.5, 5.5, 0.3, [fan("sweep", 1.5, 2.5), fan("ceiling", 1.5, 2)]),
  level(4.5, 5.5, 0, [fan("behind", 1.5, 2)], true),
  level(5, 6, 0, [fan("sweep", 1.5, 2), fan("toward", 1, 1.5)], true),
];

export const newBall = (): Ball => ({ p: { ...START }, v: { x: 0, y: 0, z: 0 }, state: "ready" });

export function launch(aim: number, power: number): Vec {
  const speed = 4 + Math.max(0, Math.min(1, power)) * 5;
  const angle = Math.max(-1, Math.min(1, aim)) * MAX_AIM;
  const across = speed * Math.cos(ELEVATION);
  return {
    x: across * Math.sin(angle),
    y: speed * Math.sin(ELEVATION),
    z: across * Math.cos(angle),
  };
}

const between = (min: number, max: number, next: () => number) =>
  Math.round((min + (max - min) * next()) * 2) / 2;

export function rollSetup(level: Level, next: () => number): Setup {
  return {
    distance: between(level.distance[0], level.distance[1], next),
    binX: Math.round((next() * 2 - 1) * level.spread * 10) / 10,
    fans: level.fans.map(({ kind, min, max }) => {
      const strength = between(min, max, next);
      return { kind, strength: kind === "side" && next() < 0.5 ? -strength : strength };
    }),
  };
}

export const binAt = (setup: Setup, moving: boolean, seconds: number) => ({
  x: setup.binX + (moving ? MOVE_RANGE * Math.sin(seconds * MOVE_SPEED) : 0),
  z: setup.distance,
});

export function airAt(fans: Fan[], seconds: number): Vec {
  const air = { x: 0, y: 0, z: 0 };
  for (const { kind, strength } of fans) {
    if (kind === "side") air.x += strength;
    if (kind === "sweep") air.x += strength * Math.sin(seconds * SWEEP_SPEED);
    if (kind === "ceiling") air.y -= strength;
    if (kind === "toward") air.z -= strength;
    if (kind === "behind") air.z += strength;
  }
  return air;
}

export function step(ball: Ball, dt: number, air: Vec, bin: { x: number; z: number }): Hit {
  if (ball.state === "ready") return null;
  const before = { ...ball.p };
  const flying = ball.state === "flying";
  if (flying) {
    ball.v.x += air.x * dt;
    ball.v.y += air.y * dt;
    ball.v.z += air.z * dt;
  }
  ball.v.y -= GRAVITY * dt;
  ball.p.x += ball.v.x * dt;
  ball.p.y += ball.v.y * dt;
  ball.p.z += ball.v.z * dt;
  const distance = (p: Vec) => Math.sqrt(Math.pow(p.x - bin.x, 2) + Math.pow(p.z - bin.z, 2));
  if (ball.state === "in") {
    if (ball.p.y < 0.15) {
      ball.p.y = 0.15;
      ball.v.y = 0;
    }
    return null;
  }
  if (flying && before.y > BIN_HEIGHT && ball.p.y <= BIN_HEIGHT) {
    const across = distance(ball.p);
    if (across < BIN_RADIUS - BALL_RADIUS * 0.3) {
      ball.state = "in";
      ball.v.x = 0;
      ball.v.z = 0;
      return "in";
    }
    if (across < BIN_RADIUS + BALL_RADIUS) {
      ball.p.y = BIN_HEIGHT;
      ball.v.y = Math.abs(ball.v.y) * 0.3;
      ball.v.x = (ball.p.x - bin.x) * 3;
      ball.v.z = (ball.p.z - bin.z) * 3;
      return "rim";
    }
  }
  if (ball.p.y < BIN_HEIGHT && distance(ball.p) < BIN_RADIUS + BALL_RADIUS) {
    ball.p.x = before.x;
    ball.p.z = before.z;
    ball.v.x *= -0.3;
    ball.v.z *= -0.3;
  }
  if (ball.p.y <= BALL_RADIUS) {
    ball.p.y = BALL_RADIUS;
    ball.v.y = Math.abs(ball.v.y) < 0.5 ? 0 : -ball.v.y * 0.35;
    ball.v.x *= 0.6;
    ball.v.z *= 0.6;
    if (flying) {
      ball.state = "missed";
      return "floor";
    }
  }
  return null;
}

export function landing(aim: number, power: number, air: Vec, bin: { x: number; z: number }) {
  const ball = newBall();
  ball.state = "flying";
  ball.v = launch(aim, power);
  for (let i = 0; i < 600; i++) {
    const hit = step(ball, 1 / 120, air, bin);
    if (hit === "in" || hit === "floor") return hit;
  }
  return null;
}
