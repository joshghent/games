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

export interface Level {
  distance: number;
  wind: number;
  gusty: boolean;
  moving: boolean;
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

export const LEVELS: Level[] = [
  { distance: 3.5, wind: 0, gusty: false, moving: false },
  { distance: 4.5, wind: 0, gusty: false, moving: false },
  { distance: 4, wind: 1, gusty: false, moving: false },
  { distance: 5, wind: -1.5, gusty: false, moving: false },
  { distance: 5.5, wind: 2, gusty: false, moving: false },
  { distance: 4.5, wind: 2, gusty: true, moving: false },
  { distance: 6, wind: 2.5, gusty: false, moving: false },
  { distance: 5, wind: 1, gusty: false, moving: true },
  { distance: 6.5, wind: 3, gusty: true, moving: false },
  { distance: 6, wind: 2.5, gusty: true, moving: true },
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

export const binX = (level: Level, seconds: number) =>
  level.moving ? MOVE_RANGE * Math.sin(seconds * MOVE_SPEED) : 0;

export function windFor(level: Level, next: () => number) {
  return level.gusty ? Math.round((next() * 2 - 1) * level.wind * 2) / 2 : level.wind;
}

export function step(ball: Ball, dt: number, wind: number, bin: { x: number; z: number }): Hit {
  if (ball.state === "ready") return null;
  const before = { ...ball.p };
  const flying = ball.state === "flying";
  if (flying) ball.v.x += wind * dt;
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

export function landing(aim: number, power: number, wind: number, bin: { x: number; z: number }) {
  const ball = newBall();
  ball.state = "flying";
  ball.v = launch(aim, power);
  for (let i = 0; i < 600; i++) {
    const hit = step(ball, 1 / 120, wind, bin);
    if (hit === "in" || hit === "floor") return hit;
  }
  return null;
}
