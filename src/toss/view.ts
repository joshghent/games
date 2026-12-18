import {
  BALL_RADIUS,
  BIN_HEIGHT,
  BIN_RADIUS,
  IN_A_ROW_TO_LEVEL_UP,
  LEVELS,
  START,
  binX,
  launch,
  newBall,
  step,
  windFor,
  type Ball,
  type Vec,
} from "./physics";
import { load, save } from "../storage";
import { play } from "../sound";

interface Progress {
  level: number;
  scored: number;
  streak: number;
  best: number;
}

const SAVE_KEY = "toss";
const BACK_WALL = 12;
const CAMERA = { y: 2.3, z: -1.6 };
const CRUMPLE = [1, 0.82, 0.97, 0.88, 1.04, 0.85, 0.99, 0.8, 0.95, 0.9, 1.02, 0.86];
const STEP = 1 / 120;
const RESULT_PAUSE = 1300;

export function mountToss(root: HTMLElement, goHome: () => void): () => void {
  let progress = load<Progress>(SAVE_KEY, { level: 0, scored: 0, streak: 0, best: 0 });
  let ball: Ball = newBall();
  let wind = windFor(LEVELS[progress.level], Math.random);
  let drag: { x: number; y: number; aim: number; power: number } | null = null;
  let banner = "";
  let bannerUntil = 0;
  let resetAt = 0;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let fanTurn = 0;
  let width = 0;
  let height = 0;
  let focal = 0;
  let horizon = 0;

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
  const level = () => LEVELS[progress.level];
  const bin = () => ({ x: binX(level(), clock), z: level().distance });

  function showScore() {
    const dots = Array(IN_A_ROW_TO_LEVEL_UP)
      .join(".")
      .split(".")
      .map((_, i) => (i < progress.scored ? "●" : "○"))
      .join("");
    score.textContent = `Level ${progress.level + 1}  ${dots}`;
  }

  function resize() {
    const scale = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    horizon = height * 0.28;
    focal = Math.min(
      width * 1.1,
      ((height * 0.84 - horizon) * (START.z - CAMERA.z)) / (CAMERA.y - START.y),
    );
  }

  function project(p: Vec) {
    const s = focal / (p.z - CAMERA.z);
    return { x: width / 2 + p.x * s, y: horizon + (CAMERA.y - p.y) * s, s };
  }

  function polygon(points: Vec[], fill: string) {
    context.beginPath();
    points.forEach((p, i) => {
      const q = project(p);
      if (i === 0) context.moveTo(q.x, q.y);
      else context.lineTo(q.x, q.y);
    });
    context.closePath();
    context.fillStyle = fill;
    context.fill();
  }

  function drawRoom() {
    context.fillStyle = "#f6e7c1";
    context.fillRect(0, 0, width, height);
    const floorTop = project({ x: 0, y: 0, z: BACK_WALL }).y;
    context.fillStyle = "#6fa8c9";
    context.fillRect(0, floorTop, width, height - floorTop);
    context.fillStyle = "#e2cfa0";
    context.fillRect(0, floorTop - 6, width, 6);
    polygon(
      [
        { x: -2.6, y: 2.6, z: BACK_WALL },
        { x: -0.4, y: 2.6, z: BACK_WALL },
        { x: -0.4, y: 1.2, z: BACK_WALL },
        { x: -2.6, y: 1.2, z: BACK_WALL },
      ],
      "#ffffff",
    );
    polygon(
      [
        { x: -2.45, y: 2.45, z: BACK_WALL },
        { x: -0.55, y: 2.45, z: BACK_WALL },
        { x: -0.55, y: 1.35, z: BACK_WALL },
        { x: -2.45, y: 1.35, z: BACK_WALL },
      ],
      "#9fd8f5",
    );
    polygon(
      [
        { x: -1.53, y: 2.45, z: BACK_WALL },
        { x: -1.47, y: 2.45, z: BACK_WALL },
        { x: -1.47, y: 1.35, z: BACK_WALL },
        { x: -1.53, y: 1.35, z: BACK_WALL },
      ],
      "#ffffff",
    );
    polygon(
      [
        { x: 0.8, y: 2.3, z: BACK_WALL },
        { x: 2.2, y: 2.3, z: BACK_WALL },
        { x: 2.2, y: 1.4, z: BACK_WALL },
        { x: 0.8, y: 1.4, z: BACK_WALL },
      ],
      "#c8553d",
    );
    polygon(
      [
        { x: 0.9, y: 2.2, z: BACK_WALL },
        { x: 2.1, y: 2.2, z: BACK_WALL },
        { x: 2.1, y: 1.5, z: BACK_WALL },
        { x: 0.9, y: 1.5, z: BACK_WALL },
      ],
      "#ffd23f",
    );
  }

  function drawFan(dt: number) {
    if (wind === 0) return;
    const side = wind > 0 ? -1 : 1;
    const centre = project({ x: side * 2.3, y: 1.0, z: Math.max(3, level().distance * 0.6) });
    const foot = project({ x: side * 2.3, y: 0, z: Math.max(3, level().distance * 0.6) });
    const radius = 0.38 * centre.s;
    fanTurn += dt * Math.abs(wind) * 6;
    context.fillStyle = "#5b6472";
    context.fillRect(centre.x - radius * 0.08, centre.y, radius * 0.16, foot.y - centre.y);
    context.fillRect(centre.x - radius * 0.5, foot.y - radius * 0.1, radius, radius * 0.16);
    context.beginPath();
    context.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
    context.fillStyle = "#dfe6ee";
    context.fill();
    context.lineWidth = Math.max(2, radius * 0.08);
    context.strokeStyle = "#5b6472";
    context.stroke();
    context.fillStyle = "#3a7bd5";
    for (let i = 0; i < 3; i++) {
      const angle = fanTurn + (i * Math.PI * 2) / 3;
      context.beginPath();
      context.ellipse(
        centre.x + Math.cos(angle) * radius * 0.45,
        centre.y + Math.sin(angle) * radius * 0.45,
        radius * 0.42,
        radius * 0.18,
        angle,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  }

  function drawWindLabel() {
    const text = wind === 0 ? "No wind" : `Wind ${wind > 0 ? "→" : "←"} ${Math.abs(wind)}`;
    context.font = "800 26px -apple-system, Helvetica, Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    const boxWidth = context.measureText(text).width + 32;
    context.fillStyle = "rgba(20, 35, 63, 0.85)";
    roundRect(width / 2 - boxWidth / 2, 14, boxWidth, 44, 22);
    context.fill();
    context.fillStyle = "#fff";
    context.fillText(text, width / 2, 37);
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

  function ellipseAt(p: Vec, radius: number, fill: string) {
    const centre = project(p);
    const edge = project({ x: p.x, y: p.y, z: p.z + radius });
    context.beginPath();
    context.ellipse(
      centre.x,
      (centre.y + edge.y) / 2,
      radius * centre.s,
      Math.max(1, Math.abs(centre.y - edge.y) / 2 + radius * centre.s * 0.08),
      0,
      0,
      Math.PI * 2,
    );
    context.fillStyle = fill;
    context.fill();
  }

  function drawBinBack() {
    const { x, z } = bin();
    ellipseAt({ x, y: 0, z: z - BIN_RADIUS * 0.4 }, BIN_RADIUS * 1.2, "rgba(0, 0, 0, 0.15)");
    ellipseAt({ x, y: BIN_HEIGHT, z: z - BIN_RADIUS }, BIN_RADIUS, "#1f4f99");
    ellipseAt({ x, y: BIN_HEIGHT, z: z - BIN_RADIUS * 0.9 }, BIN_RADIUS * 0.9, "#14305e");
  }

  function drawBinFront() {
    const { x, z } = bin();
    const top = project({ x, y: BIN_HEIGHT, z: z - BIN_RADIUS * 0.2 });
    const bottom = project({ x, y: 0, z: z - BIN_RADIUS * 0.2 });
    const topHalf = BIN_RADIUS * top.s;
    const bottomHalf = BIN_RADIUS * 0.8 * bottom.s;
    context.beginPath();
    context.moveTo(top.x - topHalf, top.y);
    context.lineTo(top.x + topHalf, top.y);
    context.lineTo(bottom.x + bottomHalf, bottom.y);
    context.quadraticCurveTo(
      bottom.x,
      bottom.y + bottomHalf * 0.25,
      bottom.x - bottomHalf,
      bottom.y,
    );
    context.closePath();
    context.fillStyle = "#3a7bd5";
    context.fill();
    context.fillStyle = "#5aa9e6";
    context.fillRect(top.x - topHalf, top.y, topHalf * 2, Math.max(3, topHalf * 0.14));
  }

  function drawBall() {
    if (ball.state !== "in") {
      ellipseAt({ x: ball.p.x, y: 0, z: ball.p.z }, BALL_RADIUS, "rgba(0, 0, 0, 0.18)");
    }
    const centre = project(ball.p);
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
    context.fillStyle = "#fbfbf7";
    context.fill();
    context.lineWidth = Math.max(1, radius * 0.06);
    context.strokeStyle = "#8e99a8";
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
    context.strokeStyle = "#c3cad4";
    context.stroke();
  }

  function drawPath() {
    if (!drag || drag.power <= 0) return;
    const ghost = newBall();
    ghost.state = "flying";
    ghost.v = launch(drag.aim, drag.power);
    context.fillStyle = "rgba(20, 35, 63, 0.55)";
    for (let i = 1; i < 360; i++) {
      step(ghost, STEP, 0, { x: 1000, z: 1000 });
      if (ghost.state !== "flying") break;
      if (ghost.v.y < 0 && ghost.p.y <= BIN_HEIGHT) {
        const mark = project(ghost.p);
        context.beginPath();
        context.ellipse(
          mark.x,
          mark.y,
          BALL_RADIUS * 1.6 * mark.s,
          BALL_RADIUS * 0.7 * mark.s,
          0,
          0,
          Math.PI * 2,
        );
        context.lineWidth = 4;
        context.strokeStyle = "#ffd84d";
        context.stroke();
        break;
      }
      if (i % 6) continue;
      const q = project(ghost.p);
      context.beginPath();
      context.arc(q.x, q.y, Math.max(3, 0.03 * q.s), 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawBanner(now: number) {
    if (!banner || now > bannerUntil) return;
    context.font = "800 54px -apple-system, Helvetica, Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineWidth = 8;
    context.strokeStyle = "rgba(20, 35, 63, 0.9)";
    context.strokeText(banner, width / 2, height * 0.42);
    context.fillStyle = "#ffd84d";
    context.fillText(banner, width / 2, height * 0.42);
  }

  function draw(now: number, dt: number) {
    drawRoom();
    drawFan(dt);
    const ballBehind = ball.state === "in" || ball.p.z > bin().z;
    drawBinBack();
    if (ballBehind) drawBall();
    drawBinFront();
    if (!ballBehind) drawBall();
    drawPath();
    drawWindLabel();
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
    if (ball.state !== "ready") {
      for (let t = 0; t < dt; t += STEP) {
        const hit = step(ball, STEP, wind, bin());
        if (hit === "in") {
          scored(now);
          resetAt = now + RESULT_PAUSE;
        }
        if (hit === "floor") {
          missed(now);
          resetAt = now + RESULT_PAUSE;
        }
      }
      if (ball.state === "in" && level().moving) ball.p.x = bin().x;
      if (ball.state === "flying" && (ball.p.z > BACK_WALL || Math.abs(ball.p.x) > 8)) {
        ball.state = "missed";
        missed(now);
        resetAt = now + 600;
      }
    }
    if (resetAt && now > resetAt) {
      resetAt = 0;
      ball = newBall();
      wind = windFor(level(), Math.random);
      play("paper_scrunch");
    }
    draw(now, dt);
    frame = requestAnimationFrame(tick);
  }

  function aimFrom(x: number, y: number) {
    if (!drag) return;
    const up = drag.y - y;
    drag.aim = Math.max(-1, Math.min(1, (x - drag.x) / (width * 0.35)));
    drag.power = up < 15 ? 0 : Math.max(0, Math.min(1, up / (height * 0.5)));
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
  say(`Level ${progress.level + 1}`, performance.now(), 1500);
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("mousemove", mouseMove);
    window.removeEventListener("mouseup", pressEnd);
  };
}
