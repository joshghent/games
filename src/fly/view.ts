import {
  BIRD_RADIUS,
  BIRD_X,
  GROUND,
  HEARTS,
  HEDGE_WIDTH,
  PACES,
  flap,
  newFlight,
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
  [0.2, 0.12, 0.09],
  [0.9, 0.22, 0.07],
  [1.5, 0.1, 0.1],
  [2.2, 0.28, 0.06],
];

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

  const unit = () => height;

  function circle(x: number, y: number, radius: number, fill: string) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = fill;
    context.fill();
  }

  function drawBackground() {
    const u = unit();
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#7ec8f2");
    sky.addColorStop(1, "#d7f0fb");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    circle(width - u * 0.14, u * 0.13, u * 0.07, "#ffe066");
    const span = width / u + 0.6;
    for (const [x, y, r] of CLOUDS) {
      const cx = ((((x - clock * 0.02) % span) + span) % span) - 0.3;
      circle(cx * u, y * u, r * u, "#ffffff");
      circle((cx + r) * u, (y + r * 0.2) * u, r * 0.8 * u, "#ffffff");
      circle((cx - r) * u, (y + r * 0.25) * u, r * 0.7 * u, "#ffffff");
    }
    const hillSpan = width / u + 1.2;
    for (let i = 0; i < 4; i++) {
      const cx = ((((i * 0.7 - clock * 0.05) % hillSpan) + hillSpan) % hillSpan) - 0.6;
      circle(cx * u, GROUND * u + 0.18 * u, 0.36 * u, i % 2 ? "#9fd67a" : "#8cc96a");
    }
    context.fillStyle = "#6cc24a";
    context.fillRect(0, GROUND * u, width, height - GROUND * u);
    context.fillStyle = "#4fa84a";
    const stripe = 0.08 * u;
    const offset = (clock * PACES[flight.speed].scroll * u) % (stripe * 2);
    for (let x = -offset; x < width; x += stripe * 2) {
      context.fillRect(x, GROUND * u, stripe, 0.025 * u);
    }
  }

  function drawHedge(x: number, top: number, bottom: number) {
    const u = unit();
    const left = x * u;
    const w = HEDGE_WIDTH * u;
    context.fillStyle = "#2f8f3a";
    context.fillRect(left, top, w, bottom - top);
    context.fillStyle = "#3fae4a";
    for (let y = top + w * 0.25; y < bottom; y += w * 0.45) {
      circle(left + w * 0.3, y, w * 0.2, "#3fae4a");
      circle(left + w * 0.72, y + w * 0.2, w * 0.17, "#3fae4a");
    }
    context.fillStyle = "#256f2e";
    context.fillRect(left, top, w * 0.12, bottom - top);
  }

  function drawHedges() {
    const u = unit();
    const gap = PACES[flight.speed].gap;
    for (const hedge of flight.hedges) {
      drawHedge(hedge.x, 0, (hedge.gapY - gap / 2) * u);
      drawHedge(hedge.x, (hedge.gapY + gap / 2) * u, GROUND * u);
    }
  }

  function drawBird(now: number) {
    const u = unit();
    if (flight.safeFor > 0 && Math.floor(now / 120) % 2) return;
    const x = BIRD_X * u;
    const bob = flight.started ? 0 : Math.sin(now / 300) * 0.015;
    const y = (flight.y + bob) * u;
    const r = BIRD_RADIUS * u * 1.15;
    const tilt = Math.max(-0.5, Math.min(0.6, flight.vy * 0.8));
    context.save();
    context.translate(x, y);
    context.rotate(tilt);
    circle(0, 0, r, "#ffd23f");
    circle(-r * 0.1, r * 0.35, r * 0.55, "#fff1a8");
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
    context.fillStyle = "#f2a91f";
    context.fill();
    circle(r * 0.38, -r * 0.3, r * 0.28, "#ffffff");
    circle(r * 0.46, -r * 0.3, r * 0.13, "#1f2a44");
    context.beginPath();
    context.moveTo(r * 0.85, -r * 0.1);
    context.lineTo(r * 1.35, r * 0.05);
    context.lineTo(r * 0.85, r * 0.25);
    context.closePath();
    context.fillStyle = "#f57f20";
    context.fill();
    context.restore();
  }

  function tick(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    clock += dt;
    const event = step(flight, dt, Math.random, width / unit());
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
