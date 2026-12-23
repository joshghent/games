import { startStopwatch, timeText } from "./stopwatch";
import { makeArtist, rgbOf, type Place } from "./artist";
import { readOutlines, type Outlines } from "./shapes";
import {
  GALLERY,
  LEVELS,
  biggestLeft,
  blankSheet,
  colourDone,
  progressOf,
  isDone,
  isSpeck,
  levelOf,
  nextColour,
  outlinesUrl,
  shapeCount,
  type Painting,
} from "./sheet";
import { dailyFor, dayKey, dayName, isOpen, streak } from "./daily";
import {
  dailyId,
  finishDay,
  finishPicture,
  finishedDays,
  finishedPictures,
  forget,
  paintTime,
  savePaintTime,
  saveProgress,
  savedProgress,
} from "./progress";
import { load, save } from "../storage";
import { play, playTone } from "../sound";

/** One picture to paint, from the gallery or from the calendar. */
interface Job {
  painting: Painting;
  saveId: string;
  note: string;
  finished: boolean;
  finish: () => void;
  moreLabel: string;
}

const SMALLEST_NUMBER = 8;
const LARGEST_NUMBER = 30;
const MOST_ZOOM = 10;
/** The smallest shape can always be brought up to this size, half way across, under a finger. */
const ROOMY_RADIUS = 24;
/** With more colours than this, finished ones leave the bar and the numbers get smaller. */
const MANY_COLOURS = 40;
/** Three digits need smaller figures to stay inside their shape. */
const LONG_NUMBER = 0.78;
const ZOOM_STEP = 1.6;
const FIND_SIZE = 40;
const FIND_PULSE_MS = 1400;
const POUR_MS = 420;
const HOLD_MS = 320;
const MOVE_SLOP = 8;
const FINGER = 12;
const ROOMY = 9;
const ZOOM_ROOM = 58;
const WALL_ROOM = 34;
const REPLAY_WAIT_MS = 1500;
const REPLAY_MS = 4200;
const CONFETTI = 70;
const CONFETTI_COLOURS = ["#ffd43a", "#ff7d6b", "#7ed957", "#3f97e8", "#c08cf0", "#ffffff"];
const HINT_MS = 3500;
const HELD_KEY = "paintHeld";
const RING = 2 * Math.PI * 22;
const FONT = "-apple-system, Helvetica, Arial, sans-serif";

const pixelRatio = () => Math.min(2, window.devicePixelRatio || 1);

const isDark = (hex: string) => {
  const [r, g, b] = rgbOf(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 < 140;
};

export function mountGalleryPaint(
  root: HTMLElement,
  id: string,
  goBack: () => void,
  goHome: () => void,
) {
  const painting = GALLERY.filter((p) => p.id === id)[0];
  if (!painting) {
    goBack();
    return () => {};
  }
  const job = {
    painting,
    saveId: id,
    note: "",
    finished: finishedPictures().indexOf(id) >= 0,
    finish: () => finishPicture(id),
    moreLabel: "More pictures",
  };
  return mountPaint(root, job, goBack, goHome);
}

export function mountDailyPaint(
  root: HTMLElement,
  day: string,
  goBack: () => void,
  goHome: () => void,
) {
  if (!isOpen(day, dayKey(new Date()))) {
    goBack();
    return () => {};
  }
  const job = {
    painting: dailyFor(day),
    saveId: dailyId(day),
    note: dayName(day),
    finished: finishedDays().indexOf(day) >= 0,
    finish: () => finishDay(day),
    moreLabel: "Calendar",
  };
  return mountPaint(root, job, goBack, goHome);
}

function mountPaint(root: HTMLElement, job: Job, goBack: () => void, goHome: () => void) {
  const { painting } = job;
  let stopped = false;
  let stop = () => {};
  root.innerHTML = `<div class="bar"><button data-action="back">‹ Back</button></div>`;
  root.querySelector(".bar")!.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).dataset.action === "back") goBack();
  });
  fetch(outlinesUrl(painting))
    .then((response) => response.arrayBuffer())
    .then((buffer) => {
      if (stopped) return;
      stop = startPainting(root, job, readOutlines(buffer), goBack, goHome);
    });
  return () => {
    stopped = true;
    stop();
  };
}

function startPainting(
  root: HTMLElement,
  job: Job,
  outlines: Outlines,
  goBack: () => void,
  goHome: () => void,
) {
  const { painting } = job;
  const { width, height, colours, regions } = painting;
  const saved = savedProgress(job.saveId);
  let painted = regions.map((region) => (job.finished && !saved) || isSpeck(region));
  if (saved) saved.painted.forEach((i) => (painted[i] = true));
  const timeBefore = (saved && saved.time) || { ms: 0, partial: saved !== null };
  let partial = timeBefore.partial;
  const stopwatch = startStopwatch(timeBefore.ms, keepTime);
  let selected = nextColour(painting, painted);
  const many = colours.length > MANY_COLOURS;
  const smallest = Math.min(...regions.filter((region) => !isSpeck(region)).map((r) => r[3]));
  const mostZoom = () => Math.max(MOST_ZOOM, ROOMY_RADIUS / (smallest * fit));
  let zoom = 1;
  let pan = { x: 0, y: 0 };
  let fit = 1;
  let viewWidth = 0;
  let viewHeight = 0;
  let footRoom = 0;
  let confirmTimer = 0;
  let holdTimer = 0;
  let hintTimer = 0;
  let frame = 0;
  let found = { region: -1, until: 0 };
  let pour: { region: number; x: number; y: number; reach: number; start: number } | null = null;
  let beforePour = { for: painted, painted };
  let replay = 0;
  let replayTimer = 0;
  const colourOrder = regions
    .map((_, i) => i)
    .filter((i) => !isSpeck(regions[i]))
    .sort((a, b) => regions[a][0] - regions[b][0] || regions[b][3] - regions[a][3]);
  let press: {
    x: number;
    y: number;
    pan: { x: number; y: number };
    sweeping: boolean;
    moved: boolean;
    held: boolean;
  } | null = null;
  let pinch: { distance: number; zoom: number; point: { x: number; y: number } } | null = null;

  const atStart = progressOf(painting, painted);
  root.innerHTML = `
    <div class="paint">
      <div class="bar">
        <button data-action="back">‹ Back</button>
        <span>
          <button data-action="find">Find</button>
          <button data-action="restart">Start again</button>
        </span>
      </div>
      <div class="easel">
        <canvas class="art"></canvas>
        <p class="hint" hidden>Hold a shape to pick its colour</p>
        <div class="zoom">
          <button data-action="zoom-out" aria-label="Zoom out">−</button>
          <button data-action="zoom-in" aria-label="Zoom in">+</button>
        </div>
      </div>
      <div class="palette${many ? " many" : ""}">
        ${colours
          .map(
            (colour, i) => `
          <button class="swatch${atStart[i].total ? "" : " unused"}${isDark(colour) ? " dark" : ""}" data-colour="${i}" data-sound="none" aria-label="Colour ${i + 1}">
            <svg viewBox="0 0 52 52" aria-hidden="true">
              <circle cx="26" cy="26" r="22" class="track" />
              <circle cx="26" cy="26" r="22" class="done" stroke-dasharray="0 ${RING}" transform="rotate(-90 26 26)" />
              <circle cx="26" cy="26" r="17" fill="${colour}" />
            </svg>
            <span>${i + 1}</span>
          </button>`,
          )
          .join("")}
      </div>
      <div class="win bottom finale" hidden>
        <div class="confetti" aria-hidden="true"></div>
        <h2 aria-label="Well done!">${"Well done!"
          .split("")
          .map(
            (letter, i) =>
              `<i style="animation-delay:${i * 60}ms;-webkit-animation-delay:${i * 60}ms">${letter === " " ? "&nbsp;" : letter}</i>`,
          )
          .join("")}</h2>
        <p class="plate"><b>${painting.title}</b>${painting.artist || job.note ? `<br />${painting.artist || job.note}` : ""}</p>
        <p class="tally"></p>
        <span>
          <button class="big-button on" data-action="more">${job.moreLabel}</button>
          <button class="big-button" data-action="replay">▶ Watch again</button>
          <button class="big-button" data-action="restart">Paint again</button>
          <button class="big-button" data-action="home">Home</button>
        </span>
      </div>
    </div>`;

  const easel = root.querySelector(".easel") as HTMLElement;
  const canvas = root.querySelector(".art") as HTMLCanvasElement;
  const context = canvas.getContext("2d")!;
  const palette = root.querySelector(".palette") as HTMLElement;
  const swatches = Array.from(root.querySelectorAll<HTMLElement>(".swatch"));
  const restartButton = root.querySelector('.bar [data-action="restart"]') as HTMLButtonElement;
  const findButton = root.querySelector('[data-action="find"]') as HTMLButtonElement;
  const zoomOutButton = root.querySelector('[data-action="zoom-out"]') as HTMLButtonElement;
  const zoomInButton = root.querySelector('[data-action="zoom-in"]') as HTMLButtonElement;
  const zoomBox = root.querySelector(".zoom") as HTMLElement;
  const hint = root.querySelector(".hint") as HTMLElement;
  const winPanel = root.querySelector(".win") as HTMLElement;
  const confetti = root.querySelector(".confetti") as HTMLElement;
  const artist = makeArtist(context, painting, outlines);
  const scale = () => fit * zoom;
  const corner = () => ({
    x: (viewWidth - width * fit) / 2,
    y: (viewHeight - footRoom - height * fit) / 2,
  });
  const origin = () => ({ x: corner().x + pan.x, y: corner().y + pan.y });

  function toSheet(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect();
    const o = origin();
    return { x: (clientX - rect.left - o.x) / scale(), y: (clientY - rect.top - o.y) / scale() };
  }

  function clampPan() {
    const spareX = Math.max(0, (width * scale() - viewWidth) / 2 + viewWidth * 0.2);
    const spareY = Math.max(0, (height * scale() - viewHeight) / 2 + viewHeight * 0.2);
    const centreX = (width * fit * (1 - zoom)) / 2;
    const centreY = (height * fit * (1 - zoom)) / 2;
    pan.x = Math.max(centreX - spareX, Math.min(centreX + spareX, pan.x));
    pan.y = Math.max(centreY - spareY, Math.min(centreY + spareY, pan.y));
    if (zoom === 1) pan = { x: 0, y: 0 };
  }

  function zoomAround(next: number, clientX: number, clientY: number) {
    const point = toSheet(clientX, clientY);
    zoom = Math.max(1, Math.min(mostZoom(), next));
    const rect = canvas.getBoundingClientRect();
    const base = corner();
    pan.x = clientX - rect.left - base.x - point.x * scale();
    pan.y = clientY - rect.top - base.y - point.y * scale();
    clampPan();
    draw();
  }

  function zoomByButton(factor: number) {
    const rect = canvas.getBoundingClientRect();
    zoomAround(zoom * factor, rect.left + rect.width / 2, rect.top + rect.height / 2);
  }

  /** The gold frame a finished picture hangs in. */
  function drawFrame({ x, y, scale: s }: Place) {
    const wide = width * s;
    const tall = height * s;
    const band = (out: number, colour: string | CanvasGradient) => {
      context.fillStyle = colour;
      context.fillRect(x - out, y - out, wide + out * 2, tall + out * 2);
    };
    const gold = context.createLinearGradient(x, y, x + wide, y + tall);
    ["#ffe58f", "#d99a2b", "#fff0b5", "#c98420", "#ffdf7a"].forEach((colour, i) =>
      gold.addColorStop(i / 4, colour),
    );
    context.save();
    context.shadowColor = "rgba(20, 35, 63, 0.45)";
    context.shadowBlur = 22 * pixelRatio();
    context.shadowOffsetY = 9 * pixelRatio();
    band(20, "#a96a17");
    context.restore();
    band(18, gold);
    band(8, "#a96a17");
    band(6, "#fffaf0");
  }

  /** What to show while the finished picture paints itself again. */
  function replayed(now: number) {
    const shown = blankSheet(painting);
    const share = Math.max(0, Math.min(1, (now - replay) / REPLAY_MS));
    colourOrder.slice(0, Math.round(share * colourOrder.length)).forEach((i) => (shown[i] = true));
    if (share >= 1) replay = 0;
    return shown;
  }

  function draw() {
    cancelAnimationFrame(frame);
    const ratio = pixelRatio();
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const done = isDone(painting, painted) && !pour;
    context.fillStyle = done ? "#f7c9b0" : "#ffeed6";
    context.fillRect(0, 0, viewWidth, viewHeight);
    const o = origin();
    const s = scale();
    const place = { ...o, scale: s, viewWidth, viewHeight, ratio };
    const now = performance.now();
    if (pour && now - pour.start >= POUR_MS) {
      pour = null;
      if (isDone(painting, painted)) return showFinale();
    }
    if (done) drawFrame(place);
    const poured = pour ? Math.pow((now - pour.start) / POUR_MS, 2) : 1;
    if (pour && beforePour.for !== painted) {
      beforePour = { for: painted, painted: painted.slice() };
      beforePour.painted[pour.region] = false;
    }
    const sharp = artist.draw(
      place,
      replay ? replayed(now) : pour ? beforePour.painted : painted,
      selected,
      pour && { ...pour, reach: pour.reach * poured },
    );
    context.strokeStyle = "#2b2540";
    context.lineWidth = done ? 1 : 3;
    context.strokeRect(o.x, o.y, width * s, height * s);
    context.lineJoin = "round";
    context.textAlign = "center";
    context.textBaseline = "middle";
    const label = (colour: number, x: number, y: number, radius: number) => {
      const long = colour >= 99 ? LONG_NUMBER : 1;
      const size = Math.min(LARGEST_NUMBER, radius * s * 1.15) * long;
      if (size < SMALLEST_NUMBER) return;
      const sx = o.x + x * s;
      const sy = o.y + y * s;
      if (sx < -20 || sy < -20 || sx > viewWidth + 20 || sy > viewHeight + 20) return;
      const mine = colour === selected;
      context.font = `${mine ? 800 : 600} ${Math.round(size)}px ${FONT}`;
      if (mine) {
        context.strokeStyle = "#fff";
        context.lineWidth = Math.max(4, size * 0.3);
        context.strokeText(String(colour + 1), sx, sy + 1);
      }
      context.fillStyle = mine ? "#14233f" : "#6b7585";
      context.fillText(String(colour + 1), sx, sy + 1);
    };
    regions.forEach(([colour, ...spots], i) => {
      if (painted[i]) return;
      for (let at = 0; at < spots.length; at += 3) {
        label(colour, spots[at], spots[at + 1], spots[at + 2]);
      }
    });
    if (found.region >= 0 && now < found.until) {
      const [, x, y, radius] = regions[found.region];
      const grow = 1 - (found.until - now) / FIND_PULSE_MS;
      context.beginPath();
      context.arc(o.x + x * s, o.y + y * s, radius * s + 10 + grow * 40, 0, Math.PI * 2);
      context.lineWidth = 5;
      context.strokeStyle = `rgba(200, 85, 61, ${1 - grow})`;
      context.stroke();
      frame = requestAnimationFrame(draw);
    } else if (pour || replay || !sharp) {
      frame = requestAnimationFrame(draw);
    }
    zoomOutButton.disabled = zoom <= 1;
    zoomInButton.disabled = zoom >= mostZoom();
  }

  function showPalette() {
    const done = isDone(painting, painted) && !pour;
    const all = progressOf(painting, painted);
    swatches.forEach((swatch, i) => {
      const progress = all[i];
      const state = `${progress.done} ${i === selected}`;
      if (swatch.dataset.state === state) return;
      swatch.dataset.state = state;
      const finished = progress.done === progress.total;
      const ring = swatch.querySelector(".done") as SVGCircleElement;
      ring.setAttribute("stroke-dasharray", `${(progress.done / progress.total) * RING} ${RING}`);
      (swatch.querySelector("span") as HTMLElement).textContent = finished ? "✓" : String(i + 1);
      swatch.classList.toggle("finished", finished);
      swatch.classList.toggle("on", i === selected);
    });
    if (winPanel.hidden === done) {
      root.querySelector(".paint")!.classList.toggle("finished", done);
      palette.hidden = done;
      winPanel.hidden = !done;
      if (done) showFacts();
      zoomBox.hidden = done;
      restartButton.hidden = done;
      findButton.hidden = done;
      resize();
    }
    const current = swatches[selected];
    if (current) {
      const box = palette.getBoundingClientRect();
      const own = current.getBoundingClientRect();
      if (own.left < box.left || own.right > box.right) {
        palette.scrollLeft += own.left - box.left - box.width / 2 + own.width / 2;
      }
    }
  }

  function render() {
    draw();
    showPalette();
  }

  /** Fits the picture beside the zoom buttons if there is room, or else above them. */
  function fitPicture() {
    const edge = isDone(painting, painted) && !pour ? WALL_ROOM * 2 : 16;
    const fitInto = (tall: number) => Math.min((viewWidth - edge) / width, (tall - edge) / height);
    fit = fitInto(viewHeight);
    const beside = (viewWidth - width * fit) / 2 > ZOOM_ROOM * 2;
    footRoom = beside || zoomBox.hidden ? 0 : ZOOM_ROOM;
    fit = fitInto(viewHeight - footRoom);
  }

  function resize() {
    viewWidth = easel.clientWidth;
    const each = Math.floor((viewWidth - 12) / colours.length) - 4;
    palette.style.setProperty("--swatch", Math.max(42, Math.min(56, each)) + "px");
    viewHeight = easel.clientHeight;
    const ratio = pixelRatio();
    canvas.width = viewWidth * ratio;
    canvas.height = viewHeight * ratio;
    canvas.style.width = viewWidth + "px";
    canvas.style.height = viewHeight + "px";
    fitPicture();
    clampPan();
    draw();
  }

  /** Records a finished picture. The party starts once the last paint has spread. */
  function finished() {
    savePaintTime(job.saveId, timeSoFar());
    forget(job.saveId);
    job.finish();
    save("paintCount", load("paintCount", 0) + 1);
  }

  function showFinale() {
    zoom = 1;
    pan = { x: 0, y: 0 };
    render();
    play("win");
    throwConfetti();
    clearTimeout(replayTimer);
    replayTimer = window.setTimeout(watchAgain, REPLAY_WAIT_MS);
  }

  function watchAgain() {
    clearTimeout(replayTimer);
    replay = performance.now();
    draw();
  }

  function throwConfetti() {
    const any = (most: number) => Math.random() * most;
    confetti.innerHTML = Array.from({ length: CONFETTI }, (_, i) => {
      const timing = `${(2.4 + any(2)).toFixed(2)}s ${any(0.9).toFixed(2)}s`;
      const look = `left:${any(100).toFixed(1)}%;width:${Math.round(7 + any(7))}px;height:${Math.round(9 + any(10))}px;background:${CONFETTI_COLOURS[i % CONFETTI_COLOURS.length]}`;
      return `<i style="${look};-webkit-animation:confetti ${timing} linear both;animation:confetti ${timing} linear both"></i>`;
    }).join("");
  }

  const timeSoFar = () => ({ ms: stopwatch.read(), partial });

  /** Only a picture that has been started has a place to keep its time. */
  function keepTime() {
    if (savedProgress(job.saveId)) saveProgress(job.saveId, painted, timeSoFar());
  }

  function showFacts() {
    const time = paintTime(job.saveId);
    const level = levelOf(painting);
    const days = streak(finishedDays(), dayKey(new Date()));
    const facts = [
      `${LEVELS[level]} ${"★".repeat(level + 1)}`,
      `${shapeCount(painting)} shapes`,
      `${colours.length} colours`,
    ];
    if (time) facts.unshift(`⏱ ${time.partial ? "Over " : ""}${timeText(time.ms)}`);
    if (job.note && days > 1) facts.push(`🔥 ${days} days in a row`);
    root.querySelector(".tally")!.innerHTML = facts.map((fact) => `<b>${fact}</b>`).join(" ");
  }

  function shakeSwatch() {
    const swatch = swatches[selected];
    if (!swatch) return;
    swatch.classList.remove("shake");
    void swatch.offsetWidth;
    swatch.classList.add("shake");
  }

  const isMine = (region: number) =>
    region >= 0 && !painted[region] && regions[region][0] === selected;

  /** The shape under a finger, favouring one that can be painted when a line or its edge is hit. */
  function regionAt(clientX: number, clientY: number) {
    const { x, y } = toSheet(clientX, clientY);
    const at = (px: number, py: number) => artist.regionAt(px, py);
    const exact = at(x, y);
    if (isMine(exact)) return exact;
    let nearest = exact;
    // A tap well inside another empty shape was meant for that shape, not for one beside it.
    const roomy = exact >= 0 && !painted[exact] && regions[exact][3] * scale() >= ROOMY;
    for (let reach = FINGER / 3; reach <= (roomy ? FINGER / 3 : FINGER); reach += FINGER / 3) {
      for (let turn = 0; turn < 8; turn++) {
        const angle = (turn * Math.PI) / 4;
        const near = at(
          x + (Math.cos(angle) * reach) / scale(),
          y + (Math.sin(angle) * reach) / scale(),
        );
        if (isMine(near)) return near;
        if (nearest < 0) nearest = near;
      }
    }
    return nearest;
  }

  function showHint() {
    if (load(HELD_KEY, false)) return;
    clearTimeout(hintTimer);
    hint.hidden = false;
    hintTimer = window.setTimeout(() => (hint.hidden = true), HINT_MS);
  }

  function paintAt(clientX: number, clientY: number, quiet: boolean) {
    const region = regionAt(clientX, clientY);
    if (region < 0 || painted[region]) return;
    if (!isMine(region)) {
      if (quiet) return;
      shakeSwatch();
      playTone("nope");
      showHint();
      return;
    }
    const { x, y } = toSheet(clientX, clientY);
    pour = { region, x, y, reach: artist.reachOf(region, x, y), start: performance.now() };
    painted = painted.slice();
    painted[region] = true;
    play("paint_fill");
    if (colourDone(painting, painted, selected)) selected = nextColour(painting, painted, selected);
    if (isDone(painting, painted)) finished();
    else saveProgress(job.saveId, painted, timeSoFar());
    render();
  }

  function choose(colour: number) {
    if (colour === selected || colourDone(painting, painted, colour)) return;
    selected = colour;
    playTone("pick");
    render();
  }

  function hold() {
    if (!press || press.moved) return;
    const region = regionAt(press.x, press.y);
    if (region < 0 || painted[region] || isMine(region)) return;
    press.held = true;
    choose(regions[region][0]);
    found = { region, until: performance.now() + FIND_PULSE_MS / 2 };
    save(HELD_KEY, true);
    hint.hidden = true;
    draw();
  }

  function restart() {
    painted = blankSheet(painting);
    replay = 0;
    clearTimeout(replayTimer);
    confetti.innerHTML = "";
    selected = nextColour(painting, painted);
    forget(job.saveId);
    stopwatch.reset();
    partial = false;
    render();
  }

  function find() {
    if (selected < 0) return;
    const region = biggestLeft(painting, painted, selected);
    if (region < 0) return;
    const [, x, y, radius] = regions[region];
    zoom = Math.max(zoom, Math.min(mostZoom(), FIND_SIZE / (radius * fit)));
    const base = corner();
    pan.x = viewWidth / 2 - base.x - x * scale();
    pan.y = viewHeight / 2 - base.y - y * scale();
    clampPan();
    found = { region, until: performance.now() + FIND_PULSE_MS };
    draw();
  }

  function pressStart(clientX: number, clientY: number) {
    if (isDone(painting, painted)) return;
    const sweeping = zoom === 1 && isMine(regionAt(clientX, clientY));
    press = { x: clientX, y: clientY, pan: { ...pan }, sweeping, moved: false, held: false };
    clearTimeout(holdTimer);
    holdTimer = window.setTimeout(hold, HOLD_MS);
  }

  function pressMove(clientX: number, clientY: number) {
    if (!press || press.held) return;
    if (!press.moved) {
      if (Math.hypot(clientX - press.x, clientY - press.y) <= MOVE_SLOP) return;
      press.moved = true;
      clearTimeout(holdTimer);
      if (press.sweeping) paintAt(press.x, press.y, true);
    }
    if (press.sweeping) {
      paintAt(clientX, clientY, true);
    } else if (zoom > 1) {
      pan.x = press.pan.x + clientX - press.x;
      pan.y = press.pan.y + clientY - press.y;
      clampPan();
      draw();
    }
  }

  function pressEnd() {
    const current = press;
    press = null;
    clearTimeout(holdTimer);
    if (current && !current.moved && !current.held) paintAt(current.x, current.y, false);
  }

  function pressCancel() {
    press = null;
    clearTimeout(holdTimer);
  }

  function startPinch(touches: TouchList) {
    const [a, b] = [touches[0], touches[1]];
    pressCancel();
    pinch = {
      distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
      zoom,
      point: toSheet((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2),
    };
  }

  function movePinch(touches: TouchList) {
    if (!pinch) return;
    const [a, b] = [touches[0], touches[1]];
    const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    zoom = Math.max(1, Math.min(mostZoom(), (pinch.zoom * distance) / pinch.distance));
    const rect = canvas.getBoundingClientRect();
    const base = corner();
    pan.x = (a.clientX + b.clientX) / 2 - rect.left - base.x - pinch.point.x * scale();
    pan.y = (a.clientY + b.clientY) / 2 - rect.top - base.y - pinch.point.y * scale();
    clampPan();
    draw();
  }

  canvas.addEventListener(
    "touchstart",
    (event) => {
      event.preventDefault();
      if (event.touches.length === 2) return startPinch(event.touches);
      if (pinch) return;
      const touch = event.changedTouches[0];
      pressStart(touch.clientX, touch.clientY);
    },
    { passive: false },
  );
  canvas.addEventListener(
    "touchmove",
    (event) => {
      event.preventDefault();
      if (pinch && event.touches.length === 2) return movePinch(event.touches);
      if (pinch) return;
      const touch = event.changedTouches[0];
      pressMove(touch.clientX, touch.clientY);
    },
    { passive: false },
  );
  canvas.addEventListener("touchend", (event) => {
    if (!pinch) return pressEnd();
    if (event.touches.length === 0) pinch = null;
  });
  canvas.addEventListener("touchcancel", () => {
    pinch = null;
    pressCancel();
  });
  canvas.addEventListener("mousedown", (event) => pressStart(event.clientX, event.clientY));
  const mouseMove = (event: MouseEvent) => pressMove(event.clientX, event.clientY);
  window.addEventListener("mousemove", mouseMove);
  window.addEventListener("mouseup", pressEnd);
  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      zoomAround(zoom * Math.pow(1.002, -event.deltaY), event.clientX, event.clientY);
    },
    { passive: false },
  );

  palette.addEventListener("click", (event) => {
    const swatch = (event.target as HTMLElement).closest(".swatch") as HTMLElement | null;
    if (!swatch) return;
    choose(Number(swatch.dataset.colour));
  });
  zoomBox.addEventListener("click", (event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "zoom-in") zoomByButton(ZOOM_STEP);
    if (action === "zoom-out") zoomByButton(1 / ZOOM_STEP);
  });
  root.querySelector(".bar")!.addEventListener("click", (event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "back") goBack();
    if (action === "find") find();
    if (action === "restart") {
      if (!confirmTimer) {
        restartButton.textContent = "Tap again";
        confirmTimer = window.setTimeout(() => {
          confirmTimer = 0;
          restartButton.textContent = "Start again";
        }, 3000);
        return;
      }
      clearTimeout(confirmTimer);
      confirmTimer = 0;
      restartButton.textContent = "Start again";
      restart();
    }
  });
  winPanel.addEventListener("click", (event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "more") goBack();
    if (action === "restart") restart();
    if (action === "replay") watchAgain();
    if (action === "home") goHome();
  });

  window.addEventListener("resize", resize);
  resize();
  if (saved && isDone(painting, painted)) {
    finished();
    showFinale();
  } else {
    render();
  }
  if (!isDone(painting, painted)) showHint();

  return () => {
    keepTime();
    stopwatch.stop();
    cancelAnimationFrame(frame);
    clearTimeout(confirmTimer);
    clearTimeout(replayTimer);
    clearTimeout(holdTimer);
    clearTimeout(hintTimer);
    window.removeEventListener("resize", resize);
    window.removeEventListener("mousemove", mouseMove);
    window.removeEventListener("mouseup", pressEnd);
  };
}
