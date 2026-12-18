import {
  BALL_RADIUS,
  BIN_HEIGHT,
  BIN_RADIUS,
  IN_A_ROW_TO_LEVEL_UP,
  LEVELS,
  START,
  airAt,
  binAt,
  launch,
  rollSetup,
  type Fan,
  newBall,
  step,
  type Ball,
} from "./physics";
import {
  BACK_WALL,
  INK,
  PALETTE,
  drawCeilingFan,
  drawDeskFan,
  drawFanBehind,
  drawFloorFan,
  drawRoom,
  project,
  shape,
  type View,
} from "./scene";
import { load, save } from "../storage";
import { play } from "../sound";

interface Progress {
  level: number;
  scored: number;
  streak: number;
  best: number;
}

const SAVE_KEY = "toss";
const CAMERA = { y: 3.2, z: -1.2, pitch: 0.45 };
const CRUMPLE = [1, 0.82, 0.97, 0.88, 1.04, 0.85, 0.99, 0.8, 0.95, 0.9, 1.02, 0.86];
const STEP = 1 / 120;
const RESULT_PAUSE = 1300;
const STREAK_BOX = { x: 6, near: 0.5, far: 9 };
const WHERE: Record<Fan["kind"], string> = {
  side: "",
  sweep: "swinging",
  ceiling: "from above",
  toward: "at you",
  behind: "from behind",
};
const FONT = "-apple-system, Helvetica, Arial, sans-serif";

const ring = (x: number, y: number, z: number, radius: number, from = 0, to = Math.PI * 2) =>
  Array.from({ length: 25 }, (_, i) => {
    const angle = from + ((to - from) * i) / 24;
    return { x: x + Math.cos(angle) * radius, y, z: z + Math.sin(angle) * radius };
  });

export function mountToss(root: HTMLElement, goHome: () => void): () => void {
  let progress = load<Progress>(SAVE_KEY, { level: 0, scored: 0, streak: 0, best: 0 });
  let ball: Ball = newBall();
  let throwLevel = LEVELS[progress.level];
  let setup = rollSetup(throwLevel, Math.random);
  const streaks = Array.from({ length: 26 }, (_, i) => ({
    x: (((i * 0.618) % 1) * 2 - 1) * STREAK_BOX.x,
    y: 0.8 + ((i * 0.37) % 1) * 1.4,
    z: STREAK_BOX.near + ((i * 0.53) % 1) * (STREAK_BOX.far - STREAK_BOX.near),
  }));
  let drag: { x: number; y: number; aim: number; power: number } | null = null;
  let banner = "";
  let bannerUntil = 0;
  let resetAt = 0;
  let frame = 0;
  let last = 0;
  let clock = 0;

  root.innerHTML = `
    <div class="toss">
      <div class="bar">
        <button data-action="home">‹ Home</button>
        <span class="score"></span>
      </div>
      <canvas class="room"></canvas>
    </div>`;
  const canvas = root.querySelector(".room") as HTMLCanvasElement;
  const score = root.querySelector(".score") as HTMLElement;
  const context = canvas.getContext("2d")!;
  const view: View = { context, width: 0, height: 0, focal: 1, centreY: 0, camera: CAMERA };
  const level = () => LEVELS[progress.level];
  const bin = () => binAt(setup, throwLevel.moving, clock);
  const air = () => airAt(setup.fans, clock);

  function showScore() {
    const dots = Array.from({ length: IN_A_ROW_TO_LEVEL_UP }, (_, i) =>
      i < progress.scored ? "●" : "○",
    ).join("");
    score.textContent = `Level ${progress.level + 1}  ${dots}`;
  }

  function resize() {
    const scale = Math.min(2, window.devicePixelRatio || 1);
    view.width = canvas.clientWidth;
    view.height = canvas.clientHeight;
    canvas.width = view.width * scale;
    canvas.height = view.height * scale;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    view.focal = Math.min(view.height * 0.8, view.width * 1.3);
    view.centreY = 0;
    view.centreY = view.height * 0.84 - project(view, START).y;
  }

  function roundRect(x: number, y: number, w: number, h: number, r: number) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function moveStreaks(dt: number) {
    const { x, z } = air();
    for (const streak of streaks) {
      streak.x += x * 1.2 * dt;
      streak.z += z * 1.2 * dt;
      if (streak.x > STREAK_BOX.x) streak.x -= STREAK_BOX.x * 2;
      if (streak.x < -STREAK_BOX.x) streak.x += STREAK_BOX.x * 2;
      if (streak.z > STREAK_BOX.far) streak.z -= STREAK_BOX.far - STREAK_BOX.near;
      if (streak.z < STREAK_BOX.near) streak.z += STREAK_BOX.far - STREAK_BOX.near;
    }
  }

  function drawStreaks() {
    const { x, z } = air();
    const strength = Math.sqrt(x * x + z * z);
    if (strength < 0.1) return;
    const length = 0.35 + strength * 0.25;
    const count = Math.min(streaks.length, Math.round(8 + strength * 6));
    context.lineCap = "round";
    for (let i = 0; i < count; i++) {
      const streak = streaks[i];
      const fade = Math.min(
        1,
        (STREAK_BOX.x - Math.abs(streak.x)) / 1.5,
        (streak.z - STREAK_BOX.near) / 1.5,
        (STREAK_BOX.far - streak.z) / 1.5,
      );
      context.beginPath();
      for (let t = 0; t <= 6; t++) {
        const back = (length * t) / 6 / strength;
        const wave = Math.sin(clock * 6 + i + t) * 0.03;
        const q = project(view, {
          x: streak.x - x * back,
          y: streak.y + wave,
          z: streak.z - z * back,
        });
        if (t === 0) context.moveTo(q.x, q.y);
        else context.lineTo(q.x, q.y);
      }
      const q = project(view, streak);
      context.lineWidth = Math.max(2, 0.03 * q.s);
      context.strokeStyle = `rgba(47, 74, 110, ${0.55 * Math.max(0, fade)})`;
      context.stroke();
    }
  }

  function drawFansBehindBin() {
    for (const fan of setup.fans) {
      if (fan.kind === "toward")
        drawFloorFan(view, bin().x, setup.distance + 1.4, fan.strength, clock);
      if (fan.kind === "side")
        drawDeskFan(view, fan.strength > 0 ? -2.0 : 2.0, 3.65, fan.strength, clock);
      if (fan.kind === "sweep") drawDeskFan(view, -2.0, 3.65, air().x, clock);
    }
  }

  function drawFansInFront() {
    for (const fan of setup.fans) {
      if (fan.kind === "ceiling")
        drawCeilingFan(view, 0, (START.z + setup.distance) / 2, fan.strength, clock);
      if (fan.kind === "behind") drawFanBehind(view, fan.strength, clock);
    }
  }
  function arrow(x: number, y: number, angle: number) {
    const pulse = Math.sin(clock * 6) * 3;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.beginPath();
    context.moveTo(-18 + pulse, 0);
    context.lineTo(8 + pulse, 0);
    context.lineWidth = 7;
    context.lineCap = "round";
    context.strokeStyle = PALETTE.terracotta;
    context.stroke();
    context.beginPath();
    context.moveTo(20 + pulse, 0);
    context.lineTo(6 + pulse, -11);
    context.lineTo(6 + pulse, 11);
    context.closePath();
    context.fillStyle = PALETTE.terracotta;
    context.fill();
    context.restore();
  }

  function drawWindCard() {
    const rows = setup.fans.map((fan) => {
      const strength = Math.abs(fan.strength);
      const word = strength <= 1 ? "Light" : strength <= 2 ? "Breezy" : "Strong";
      const push = fan.kind === "sweep" ? air().x : fan.strength;
      const angle =
        fan.kind === "ceiling" || fan.kind === "toward"
          ? Math.PI / 2
          : fan.kind === "behind"
            ? -Math.PI / 2
            : push > 0
              ? 0
              : Math.PI;
      return { text: `${word} ${WHERE[fan.kind]}`.trim(), angle };
    });
    context.font = `800 22px ${FONT}`;
    context.textBaseline = "middle";
    context.textAlign = "left";
    const texts = rows.length ? rows.map((row) => row.text) : ["No wind"];
    const textWidth = Math.max(...texts.map((text) => context.measureText(text).width));
    const w = textWidth + (rows.length ? 64 : 0) + 32;
    const h = 16 + texts.length * 38;
    const x = 12;
    const y = 12;
    roundRect(x, y, w, h, 10);
    context.fillStyle = PALETTE.paper;
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = INK;
    context.stroke();
    texts.forEach((text, i) => {
      const rowY = y + 27 + i * 38;
      if (rows.length) arrow(x + 38, rowY, rows[i].angle);
      context.fillStyle = INK;
      context.fillText(text, x + (rows.length ? 72 : 16), rowY + 1);
    });
  }
  function drawBinBack() {
    const { x, z } = bin();
    shape(view, ring(x, 0.001, z, BIN_RADIUS * 1.1), "rgba(0, 0, 0, 0.12)", false);
    shape(view, ring(x, BIN_HEIGHT, z, BIN_RADIUS), "#5a4628");
    shape(view, ring(x, BIN_HEIGHT * 0.25, z, BIN_RADIUS * 0.85), "#463620", false);
  }

  function drawBinFront() {
    const { x, z } = bin();
    const top = ring(x, BIN_HEIGHT, z, BIN_RADIUS, Math.PI, Math.PI * 2);
    const bottom = ring(x, 0, z, BIN_RADIUS * 0.8, Math.PI, Math.PI * 2).reverse();
    shape(view, top.concat(bottom), PALETTE.mustard);
    for (let i = 1; i < 8; i++) {
      const angle = Math.PI + (i * Math.PI) / 8;
      const a = project(view, {
        x: x + Math.cos(angle) * BIN_RADIUS,
        y: BIN_HEIGHT,
        z: z + Math.sin(angle) * BIN_RADIUS,
      });
      const b = project(view, {
        x: x + Math.cos(angle) * BIN_RADIUS * 0.8,
        y: 0,
        z: z + Math.sin(angle) * BIN_RADIUS * 0.8,
      });
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.lineWidth = 1.5;
      context.strokeStyle = "rgba(43, 43, 43, 0.45)";
      context.stroke();
    }
    context.beginPath();
    ring(x, BIN_HEIGHT, z, BIN_RADIUS).forEach((p, i) => {
      const q = project(view, p);
      if (i === 0) context.moveTo(q.x, q.y);
      else context.lineTo(q.x, q.y);
    });
    context.lineWidth = Math.max(3, 0.03 * project(view, { x, y: BIN_HEIGHT, z }).s);
    context.strokeStyle = INK;
    context.stroke();
  }

  function drawBall() {
    if (ball.state !== "in") {
      shape(view, ring(ball.p.x, 0.001, ball.p.z, BALL_RADIUS), "rgba(0, 0, 0, 0.18)", false);
    }
    const centre = project(view, ball.p);
    const radius = BALL_RADIUS * centre.s;
    const turn = ball.p.z * 2;
    context.beginPath();
    CRUMPLE.forEach((bump, i) => {
      const angle = turn + (i * Math.PI * 2) / CRUMPLE.length;
      const x = centre.x + Math.cos(angle) * radius * bump;
      const y = centre.y + Math.sin(angle) * radius * bump;
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
    context.fillStyle = PALETTE.paper;
    context.fill();
    context.lineWidth = Math.max(1.5, radius * 0.07);
    context.strokeStyle = INK;
    context.stroke();
    context.beginPath();
    for (let i = 0; i < 3; i++) {
      const angle = turn + i * 2.1;
      context.moveTo(
        centre.x + Math.cos(angle) * radius * 0.7,
        centre.y + Math.sin(angle) * radius * 0.7,
      );
      context.lineTo(
        centre.x + Math.cos(angle + 2.4) * radius * 0.25,
        centre.y + Math.sin(angle + 2.4) * radius * 0.25,
      );
    }
    context.lineWidth = Math.max(1, radius * 0.05);
    context.strokeStyle = PALETTE.paperLine;
    context.stroke();
  }

  function drawPath() {
    if (!drag || drag.power <= 0) return;
    const ghost = newBall();
    ghost.state = "flying";
    ghost.v = launch(drag.aim, drag.power);
    context.fillStyle = "rgba(43, 43, 43, 0.5)";
    for (let i = 1; i < 360; i++) {
      step(ghost, STEP, { x: 0, y: 0, z: 0 }, { x: 1000, z: 1000 });
      if (ghost.state !== "flying") break;
      if (ghost.v.y < 0 && ghost.p.y <= BIN_HEIGHT) {
        shape(
          view,
          ring(ghost.p.x, BIN_HEIGHT, ghost.p.z, BALL_RADIUS * 1.4),
          "rgba(200, 85, 61, 0.35)",
        );
        break;
      }
      if (i % 6) continue;
      const q = project(view, ghost.p);
      context.beginPath();
      context.arc(q.x, q.y, Math.max(3, 0.03 * q.s), 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawBanner(now: number) {
    if (!banner || now > bannerUntil) return;
    context.font = `800 48px ${FONT}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    const w = context.measureText(banner).width + 48;
    const y = view.height * 0.42;
    roundRect(view.width / 2 - w / 2, y - 40, w, 80, 12);
    context.fillStyle = PALETTE.mustard;
    context.fill();
    context.lineWidth = 4;
    context.strokeStyle = INK;
    context.stroke();
    context.fillStyle = INK;
    context.fillText(banner, view.width / 2, y + 2);
  }

  function draw(now: number) {
    drawRoom(view, clock);
    drawFansBehindBin();
    drawStreaks();
    const ballBehind = ball.state === "in" || ball.p.z > bin().z;
    drawBinBack();
    if (ballBehind) drawBall();
    drawBinFront();
    if (!ballBehind) drawBall();
    drawPath();
    drawFansInFront();
    drawWindCard();
    drawBanner(now);
  }

  function say(text: string, now: number, length = RESULT_PAUSE) {
    banner = text;
    bannerUntil = now + length;
  }

  function scored(now: number) {
    play("bin_in");
    progress.streak++;
    progress.best = Math.max(progress.best, progress.streak);
    progress.scored++;
    say(progress.streak > 2 ? `In! ${progress.streak} in a row` : "In!", now);
    if (progress.scored >= IN_A_ROW_TO_LEVEL_UP) {
      progress.scored = 0;
      if (progress.level < LEVELS.length - 1) {
        progress.level++;
        say(`Level ${progress.level + 1}!`, now + 700, 1800);
      } else {
        say("Every level done!", now + 700, 2200);
      }
      setTimeout(() => play("win"), 700);
    }
    save(SAVE_KEY, progress);
    showScore();
  }

  function missed(now: number) {
    play("paper_miss");
    progress.streak = 0;
    save(SAVE_KEY, progress);
    say("Missed", now, 900);
  }

  function tick(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    clock += dt;
    moveStreaks(dt);
    if (ball.state !== "ready") {
      for (let t = 0; t < dt; t += STEP) {
        const hit = step(ball, STEP, air(), bin());
        if (hit === "in") {
          scored(now);
          resetAt = now + RESULT_PAUSE;
        }
        if (hit === "floor") {
          missed(now);
          resetAt = now + RESULT_PAUSE;
        }
      }
      if (ball.state === "in" && throwLevel.moving) ball.p.x = bin().x;
      if (ball.state === "flying" && (ball.p.z > BACK_WALL || Math.abs(ball.p.x) > 8)) {
        ball.state = "missed";
        missed(now);
        resetAt = now + 600;
      }
    }
    if (resetAt && now > resetAt) {
      resetAt = 0;
      ball = newBall();
      throwLevel = level();
      setup = rollSetup(throwLevel, Math.random);
      play("paper_scrunch");
    }
    draw(now);
    frame = requestAnimationFrame(tick);
  }

  function aimFrom(x: number, y: number) {
    if (!drag) return;
    const up = drag.y - y;
    drag.aim = Math.max(-1, Math.min(1, (x - drag.x) / (view.width * 0.35)));
    drag.power = up < 15 ? 0 : Math.max(0, Math.min(1, up / (view.height * 0.5)));
  }

  function pressStart(x: number, y: number) {
    if (ball.state !== "ready") return;
    const rect = canvas.getBoundingClientRect();
    drag = { x: x - rect.left, y: y - rect.top, aim: 0, power: 0 };
  }

  function pressMove(x: number, y: number) {
    const rect = canvas.getBoundingClientRect();
    aimFrom(x - rect.left, y - rect.top);
  }

  function pressEnd() {
    const current = drag;
    drag = null;
    if (!current || current.power <= 0 || ball.state !== "ready") return;
    ball.state = "flying";
    ball.v = launch(current.aim, current.power);
    play("paper_throw");
  }

  canvas.addEventListener(
    "touchstart",
    (event) => {
      event.preventDefault();
      const touch = event.changedTouches[0];
      pressStart(touch.clientX, touch.clientY);
    },
    { passive: false },
  );
  canvas.addEventListener(
    "touchmove",
    (event) => {
      event.preventDefault();
      const touch = event.changedTouches[0];
      pressMove(touch.clientX, touch.clientY);
    },
    { passive: false },
  );
  canvas.addEventListener("touchend", pressEnd);
  canvas.addEventListener("touchcancel", () => {
    drag = null;
  });
  canvas.addEventListener("mousedown", (event) => pressStart(event.clientX, event.clientY));
  const mouseMove = (event: MouseEvent) => {
    if (drag) pressMove(event.clientX, event.clientY);
  };
  window.addEventListener("mousemove", mouseMove);
  window.addEventListener("mouseup", pressEnd);
  root.querySelector(".bar")!.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).dataset.action === "home") goHome();
  });

  window.addEventListener("resize", resize);
  resize();
  showScore();
  say(`Level ${progress.level + 1}: get 3 in`, performance.now(), 1800);
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("mousemove", mouseMove);
    window.removeEventListener("mouseup", pressEnd);
  };
}
