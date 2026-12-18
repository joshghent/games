import {
  BIRD_RADIUS,
  BIRD_X,
  GROUND,
  HEARTS,
  HEDGE_WIDTH,
  PACES,
  flap,
  newFlight,
  scrollSpeed,
  step,
  type Flight,
  type Speed,
} from "./flight";
import { load, save } from "../storage";
import { play } from "../sound";

interface Record {
  speed: Speed;
  best: { gentle: number; steady: number; brisk: number };
}

const SAVE_KEY = "fly";
const SPEEDS: [Speed, string][] = [
  ["gentle", "Gentle"],
  ["steady", "Steady"],
  ["brisk", "Brisk"],
];
const CLOUDS = [
  [0.2, 0.12, 0.07],
  [0.9, 0.22, 0.05],
  [1.5, 0.08, 0.08],
  [2.2, 0.28, 0.05],
];
const INK = "#2b2b2b";
const COLOURS = {
  sky: "#cfe6ea",
  sun: "#e0a93b",
  cloud: "#f7f4ea",
  farHill: "#8fb8a4",
  nearHill: "#9cc47a",
  ground: "#c9a46a",
  grass: "#6f9e4f",
  hedge: "#4f8a4a",
  hedgeLight: "#67a35c",
  body: "#e0a93b",
  belly: "#f7f4ea",
  wing: "#3f8f8a",
  beak: "#c8553d",
};
const FLOWERS = ["#c8553d", "#f7f4ea", "#e0a93b"];
const BIRD_ACROSS = 0.22;
const WIDE_ENOUGH = 0.9;

export const bestScore = () => {
  const { best } = load<Record>(SAVE_KEY, {
    speed: "gentle",
    best: { gentle: 0, steady: 0, brisk: 0 },
  });
  return Math.max(best.gentle, best.steady, best.brisk);
};

export function mountFly(root: HTMLElement, goHome: () => void): () => void {
  const record = load<Record>(SAVE_KEY, {
    speed: "gentle",
    best: { gentle: 0, steady: 0, brisk: 0 },
  });
  let flight: Flight = newFlight(record.speed);
  let frame = 0;
  let last = 0;
  let clock = 0;
  let wingUntil = 0;
  let width = 0;
  let height = 0;

  root.innerHTML = `
    <div class="fly">
      <div class="bar">
        <button data-action="home">‹ Home</button>
        <span class="score"></span>
      </div>
      <div class="sky-area">
        <canvas class="sky"></canvas>
        <div class="choose-speed">
          <p>Tap the screen to flap.</p>
          <span>
            ${SPEEDS.map(([speed, label]) => `<button class="big-button" data-speed="${speed}">${label}</button>`).join("")}
          </span>
        </div>
        <div class="win bottom" hidden>
          <h2>Well flown!</h2>
          <p></p>
          <span>
            <button class="big-button" data-action="again">Fly again</button>
            <button class="big-button" data-action="home">Home</button>
          </span>
        </div>
      </div>
    </div>`;

  const canvas = root.querySelector(".sky") as HTMLCanvasElement;
  const context = canvas.getContext("2d")!;
  const score = root.querySelector(".score") as HTMLElement;
  const chooser = root.querySelector(".choose-speed") as HTMLElement;
  const panel = root.querySelector(".win") as HTMLElement;
  const speedButtons = Array.from(root.querySelectorAll<HTMLElement>("[data-speed]"));

  function showScore() {
    const hearts = "♥".repeat(flight.hearts) + "♡".repeat(HEARTS - flight.hearts);
    score.textContent = `${hearts}  ${flight.score}`;
  }

  function showChooser() {
    speedButtons.forEach((button) =>
      button.classList.toggle("on", button.dataset.speed === flight.speed),
    );
    chooser.hidden = flight.started;
  }

  function resize() {
    const scale = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    context.setTransform(scale, 0, 0, scale, 0, 0);
  }

  const unit = () => Math.min(height, width * WIDE_ENOUGH);
  const top = () => height - unit();
  const screenX = (x: number) => (x - BIRD_X) * unit() + width * BIRD_ACROSS;
  const screenY = (y: number) => top() + y * unit();
  const ceiling = () => -top() / unit();
  const edge = () => BIRD_X + (width * (1 - BIRD_ACROSS)) / unit() + HEDGE_WIDTH;

  function circle(x: number, y: number, radius: number, fill: string, outline = true) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = fill;
    context.fill();
    if (outline) {
      context.lineWidth = 2.5;
      context.strokeStyle = INK;
      context.stroke();
    }
  }

  function blob(circles: number[][], fill: string) {
    context.lineWidth = 5;
    context.strokeStyle = INK;
    for (const [x, y, r] of circles) {
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = fill;
    for (const [x, y, r] of circles) {
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
    }
  }

  function hills(base: number, size: number, speed: number, fill: string) {
    const u = unit();
    const span = width / u + size * 4;
    const circles = [];
    for (let i = 0; i < 6; i++) {
      const cx = ((((i * size * 1.6 - clock * speed) % span) + span) % span) - size * 2;
      circles.push([cx * u, screenY(base), size * u]);
    }
    blob(circles, fill);
  }

  function drawBackground() {
    const u = unit();
    const scroll = scrollSpeed(flight);
    context.fillStyle = COLOURS.sky;
    context.fillRect(0, 0, width, height);
    circle(width - u * 0.16, Math.max(u * 0.14, top() * 0.5), u * 0.07, COLOURS.sun);
    const span = width / u + 0.6;
    for (const [x, y, r] of CLOUDS) {
      const cx = ((((x - clock * scroll * 0.1) % span) + span) % span) - 0.3;
      const cy = screenY(y) - top() * 0.5;
      blob(
        [
          [cx * u, cy, r * u],
          [(cx + r * 1.1) * u, cy + r * 0.3 * u, r * 0.75 * u],
          [(cx - r * 1.1) * u, cy + r * 0.35 * u, r * 0.65 * u],
        ],
        COLOURS.cloud,
      );
    }
    hills(GROUND, 0.3, scroll * 0.15, COLOURS.farHill);
    hills(GROUND, 0.18, scroll * 0.35, COLOURS.nearHill);
    const groundTop = screenY(GROUND);
    context.fillStyle = COLOURS.ground;
    context.fillRect(0, groundTop, width, height - groundTop);
    context.fillStyle = COLOURS.grass;
    context.fillRect(0, groundTop, width, 0.03 * u);
    context.fillStyle = INK;
    context.fillRect(0, groundTop - 1, width, 2.5);
    context.fillRect(0, groundTop + 0.03 * u, width, 2);
    const tick = 0.1 * u;
    const offset = (clock * scroll * u) % tick;
    context.lineWidth = 2;
    context.strokeStyle = "rgba(43, 43, 43, 0.35)";
    for (let x = -offset; x < width; x += tick) {
      context.beginPath();
      context.moveTo(x, groundTop + 0.05 * u);
      context.lineTo(x - 0.02 * u, groundTop + 0.08 * u);
      context.stroke();
    }
  }

  function drawHedge(hedge: { x: number; gapY: number }, from: number, to: number, cap: number) {
    const u = unit();
    const left = screenX(hedge.x);
    const w = HEDGE_WIDTH * u;
    context.beginPath();
    context.rect(left, from, w, to - from);
    context.fillStyle = COLOURS.hedge;
    context.fill();
    context.lineWidth = 2.5;
    context.strokeStyle = INK;
    context.stroke();
    const lip = w * 0.12;
    context.beginPath();
    context.rect(left - lip, cap === from ? from : to - w * 0.3, w + lip * 2, w * 0.3);
    context.fillStyle = COLOURS.hedgeLight;
    context.fill();
    context.stroke();
    let seed = Math.floor(hedge.gapY * 1000) + (cap === from ? 7 : 3);
    for (let y = from + w * 0.5; y < to - w * 0.4; y += w * 0.55) {
      seed = (seed * 16807) % 2147483647;
      const fx = left + w * (0.2 + (seed % 60) / 100);
      circle(fx, y, w * 0.12, COLOURS.hedgeLight, false);
      if (seed % 3 === 0) circle(fx, y, w * 0.05, FLOWERS[seed % FLOWERS.length], false);
    }
  }

  function drawHedges() {
    const gap = PACES[flight.speed].gap;
    for (const hedge of flight.hedges) {
      const gapTop = screenY(hedge.gapY - gap / 2);
      const gapBottom = screenY(hedge.gapY + gap / 2);
      drawHedge(hedge, -10, gapTop, gapTop);
      drawHedge(hedge, gapBottom, screenY(GROUND), gapBottom);
    }
  }

  function drawBird(now: number) {
    const u = unit();
    if (flight.safeFor > 0 && Math.floor(now / 120) % 2) return;
    const bob = flight.started ? 0 : Math.sin(now / 300) * 0.015;
    const r = BIRD_RADIUS * u * 1.15;
    const tilt = Math.max(-0.5, Math.min(0.7, flight.vy * 0.6));
    context.save();
    context.translate(width * BIRD_ACROSS, screenY(flight.y + bob));
    context.rotate(tilt);
    context.lineWidth = 2.5;
    context.strokeStyle = INK;
    context.beginPath();
    context.moveTo(r * 0.85, -r * 0.15);
    context.lineTo(r * 1.45, r * 0.08);
    context.lineTo(r * 0.85, r * 0.3);
    context.closePath();
    context.fillStyle = COLOURS.beak;
    context.fill();
    context.stroke();
    circle(0, 0, r, COLOURS.body);
    context.beginPath();
    context.arc(-r * 0.05, r * 0.3, r * 0.55, 0.2, Math.PI - 0.2);
    context.fillStyle = COLOURS.belly;
    context.fill();
    const wingUp = now < wingUntil;
    context.beginPath();
    context.ellipse(
      -r * 0.3,
      wingUp ? -r * 0.35 : r * 0.1,
      r * 0.55,
      r * 0.3,
      wingUp ? -0.6 : 0.3,
      0,
      Math.PI * 2,
    );
    context.fillStyle = COLOURS.wing;
    context.fill();
    context.stroke();
    circle(r * 0.38, -r * 0.3, r * 0.26, "#ffffff");
    circle(r * 0.46, -r * 0.3, r * 0.11, INK, false);
    context.restore();
  }

  function tick(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    clock += dt;
    const event = step(flight, dt, Math.random, edge(), ceiling());
    if (event === "pass") {
      play("hedge_pass");
      showScore();
    }
    if (event === "bump") {
      play("bump");
      showScore();
    }
    if (event === "over") {
      play("bump");
      finish();
    }
    drawBackground();
    drawHedges();
    drawBird(now);
    frame = requestAnimationFrame(tick);
  }

  function finish() {
    const best = record.best[flight.speed];
    const isBest = flight.score > best && flight.score > 0;
    record.best[flight.speed] = Math.max(best, flight.score);
    save(SAVE_KEY, record);
    showScore();
    const passed = `You passed ${flight.score} ${flight.score === 1 ? "hedge" : "hedges"}.`;
    panel.querySelector("p")!.textContent = isBest
      ? `${passed} Your best yet!`
      : `${passed} Best: ${record.best[flight.speed]}.`;
    panel.hidden = false;
    if (isBest) setTimeout(() => play("win"), 400);
  }

  function restart(speed: Speed) {
    flight = newFlight(speed);
    record.speed = speed;
    save(SAVE_KEY, record);
    panel.hidden = true;
    showChooser();
    showScore();
  }

  function tap() {
    if (flight.hearts <= 0) return;
    flap(flight);
    wingUntil = performance.now() + 150;
    play("flap");
    chooser.hidden = true;
  }

  canvas.addEventListener(
    "touchstart",
    (event) => {
      event.preventDefault();
      tap();
    },
    { passive: false },
  );
  canvas.addEventListener("mousedown", tap);
  const key = (event: KeyboardEvent) => {
    if (event.key === " " || event.key === "ArrowUp") {
      event.preventDefault();
      tap();
    }
  };
  window.addEventListener("keydown", key);

  chooser.addEventListener("click", (event) => {
    const speed = (event.target as HTMLElement).dataset.speed as Speed | undefined;
    if (speed) restart(speed);
  });
  root.querySelector(".fly")!.addEventListener("click", (event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "home") goHome();
    if (action === "again") restart(flight.speed);
  });

  window.addEventListener("resize", resize);
  resize();
  showChooser();
  showScore();
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("keydown", key);
  };
}
