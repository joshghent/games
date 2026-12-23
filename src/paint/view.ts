import {
  FIRST_REGION,
  GALLERY,
  biggestLeft,
  colourDone,
  colourProgress,
  isDone,
  nextColour,
  unpackRows,
  type Painting,
} from "./sheet";
import { dailyFor, dayKey, dayName, isOpen } from "./daily";
import {
  dailyId,
  finishDay,
  finishPicture,
  finishedDays,
  finishedPictures,
  forget,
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

const UNPAINTED = [255, 255, 255];
const INK = [43, 37, 64];
const CHECK_LIGHT = [255, 255, 255];
const CHECK_DARK = [196, 203, 214];
const CHECK_SIZE = 8;
const SMALLEST_NUMBER = 8;
const LARGEST_NUMBER = 30;
const MOST_ZOOM = 6;
const ZOOM_STEP = 1.6;
const FIND_SIZE = 40;
const FIND_PULSE_MS = 1400;
const POUR_MS = 420;
const HOLD_MS = 420;
const MOVE_SLOP = 8;
const FINGER = 12;
const ZOOM_ROOM = 58;
const TONES = 24;
const GLOW = 0.1;
const SHADE = 0.13;
const GRAIN = 2;
const HINT_MS = 3500;
const HELD_KEY = "paintHeld";
const RING = 2 * Math.PI * 22;
const FONT = "-apple-system, Helvetica, Arial, sans-serif";

const pixelRatio = () => Math.min(2, window.devicePixelRatio || 1);

function rgbOf(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

const isDark = (hex: string) => {
  const [r, g, b] = rgbOf(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 < 140;
};

/** The same colour from its lightest tone to its darkest. */
const tonesOf = (rgb: number[]) =>
  Array.from({ length: TONES }, (_, tone) => {
    const light = GLOW - (tone / (TONES - 1)) * (GLOW + SHADE);
    const mix = (c: number) => Math.round(light > 0 ? c + (255 - c) * light * 2 : c * (1 + light));
    return pack(rgb.map(mix));
  });

/** Lights every shape from its top left, with a little grain, so that paint does not look flat. */
function lightOf(regionOf: Uint8Array, width: number, count: number) {
  const first = Array.from({ length: count }, () => Infinity);
  const last = Array.from({ length: count }, () => -Infinity);
  const slant = (i: number) => (i % width) * 0.6 + Math.floor(i / width);
  regionOf.forEach((region, i) => {
    first[region] = Math.min(first[region], slant(i));
    last[region] = Math.max(last[region], slant(i));
  });
  return regionOf.map((region, i) => {
    const along = (slant(i) - first[region]) / Math.max(1, last[region] - first[region]);
    const grain = (Math.random() + Math.random() - 1) * GRAIN;
    return Math.max(0, Math.min(TONES - 1, Math.round(along * (TONES - 1) + grain)));
  });
}

const pack = ([r, g, b]: number[]) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;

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
  fetch(`paint/${painting.id}.bin`)
    .then((response) => response.arrayBuffer())
    .then((buffer) => {
      if (stopped) return;
      const sheet = unpackRows(buffer, painting.width, painting.height);
      stop = startPainting(root, job, sheet, goBack, goHome);
    });
  return () => {
    stopped = true;
    stop();
  };
}

function startPainting(
  root: HTMLElement,
  job: Job,
  regionOf: Uint8Array,
  goBack: () => void,
  goHome: () => void,
) {
  const { painting } = job;
  const { width, height, colours, regions } = painting;
  const saved = savedProgress(job.saveId);
  let painted = regions.map(() => job.finished && !saved);
  if (saved) saved.painted.forEach((i) => (painted[i] = true));
  let selected = nextColour(painting, painted);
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
  let pour: { x: number; y: number; reach: number; start: number } | null = null;
  let press: {
    x: number;
    y: number;
    pan: { x: number; y: number };
    sweeping: boolean;
    moved: boolean;
    held: boolean;
  } | null = null;
  let pinch: { distance: number; zoom: number; point: { x: number; y: number } } | null = null;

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
      <div class="palette">
        ${colours
          .map(
            (colour, i) => `
          <button class="swatch${isDark(colour) ? " dark" : ""}" data-colour="${i}" data-sound="none" aria-label="Colour ${i + 1}">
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
      <div class="win bottom" hidden>
        <h2>Well done!</h2>
        <p>${painting.title}${job.note ? ` · ${job.note}` : ""}</p>
        <span>
          <button class="big-button" data-action="more">${job.moreLabel}</button>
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
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = height;
  const sheetContext = sheet.getContext("2d")!;
  const before = document.createElement("canvas");
  before.width = width;
  before.height = height;
  const image = sheetContext.createImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  const flat = new Uint32Array(width * height);
  const fills = colours.map((colour) => tonesOf(rgbOf(colour)));
  const light = lightOf(regionOf, width, regions.length + FIRST_REGION);
  const borders: number[] = [];
  for (let y = 1; y < height - 1; y++) {
    for (let i = y * width + 1; i < (y + 1) * width - 1; i++) {
      const own = regionOf[i];
      if (
        regionOf[i + 1] !== own ||
        regionOf[i - 1] !== own ||
        regionOf[i + width] !== own ||
        regionOf[i - width] !== own
      ) {
        borders.push(i);
      }
    }
  }

  function paintSheet() {
    const plain = pack(UNPAINTED);
    const checks = [pack(CHECK_LIGHT), pack(CHECK_DARK)];
    const cell = Math.max(4, Math.round(CHECK_SIZE / fit));
    const flatOf = (colour: number) => fills[0].map(() => colour);
    const checked = flatOf(0);
    const blank = flatOf(plain);
    const tones = [flatOf(pack(INK)), blank].concat(
      regions.map(([colour], i) =>
        painted[i] ? fills[colour] : colour === selected ? checked : blank,
      ),
    );
    for (let y = 0, i = 0; y < height; y++) {
      const odd = Math.floor(y / cell);
      for (let x = 0; x < width; x++, i++) {
        flat[i] = tones[regionOf[i]][light[i]] || checks[(odd + Math.floor(x / cell)) & 1];
      }
    }
    pixels.set(flat);
    for (const i of borders) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let row = i - width; row <= i + width; row += width) {
        for (let at = row - 1; at <= row + 1; at++) {
          r += flat[at] & 255;
          g += (flat[at] >> 8) & 255;
          b += (flat[at] >> 16) & 255;
        }
      }
      pixels[i] = pack([Math.round(r / 9), Math.round(g / 9), Math.round(b / 9)]);
    }
    sheetContext.putImageData(image, 0, 0);
  }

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
    zoom = Math.max(1, Math.min(MOST_ZOOM, next));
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

  function draw() {
    cancelAnimationFrame(frame);
    const ratio = pixelRatio();
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.fillStyle = "#ffe9cc";
    context.fillRect(0, 0, viewWidth, viewHeight);
    const o = origin();
    const s = scale();
    context.imageSmoothingEnabled = true;
    const now = performance.now();
    const poured = pour ? Math.min(1, (now - pour.start) / POUR_MS) : 1;
    if (pour && poured < 1) {
      context.drawImage(before, o.x, o.y, width * s, height * s);
      context.save();
      context.beginPath();
      const reach = pour.reach * poured * poured * s;
      context.arc(o.x + pour.x * s, o.y + pour.y * s, reach, 0, Math.PI * 2);
      context.clip();
      context.drawImage(sheet, o.x, o.y, width * s, height * s);
      context.restore();
    } else {
      pour = null;
      context.drawImage(sheet, o.x, o.y, width * s, height * s);
    }
    context.strokeStyle = "#2b2540";
    context.lineWidth = 3;
    context.strokeRect(o.x, o.y, width * s, height * s);
    context.lineJoin = "round";
    context.textAlign = "center";
    context.textBaseline = "middle";
    const label = (colour: number, x: number, y: number, radius: number) => {
      const size = Math.min(LARGEST_NUMBER, radius * s * 1.15);
      if (size < SMALLEST_NUMBER) return;
      const sx = o.x + (x + 0.5) * s;
      const sy = o.y + (y + 0.5) * s;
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
      context.arc(
        o.x + (x + 0.5) * s,
        o.y + (y + 0.5) * s,
        radius * s + 10 + grow * 40,
        0,
        Math.PI * 2,
      );
      context.lineWidth = 5;
      context.strokeStyle = `rgba(200, 85, 61, ${1 - grow})`;
      context.stroke();
      frame = requestAnimationFrame(draw);
    } else if (pour) {
      frame = requestAnimationFrame(draw);
    }
    zoomOutButton.disabled = zoom <= 1;
    zoomInButton.disabled = zoom >= MOST_ZOOM;
  }

  function showPalette() {
    const done = isDone(painting, painted);
    swatches.forEach((swatch, i) => {
      const progress = colourProgress(painting, painted, i);
      const finished = progress.done === progress.total;
      const ring = swatch.querySelector(".done") as SVGCircleElement;
      ring.setAttribute("stroke-dasharray", `${(progress.done / progress.total) * RING} ${RING}`);
      (swatch.querySelector("span") as HTMLElement).textContent = finished ? "✓" : String(i + 1);
      swatch.classList.toggle("finished", finished);
      swatch.classList.toggle("on", i === selected);
    });
    if (winPanel.hidden === done) {
      palette.hidden = done;
      winPanel.hidden = !done;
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
    paintSheet();
    draw();
    showPalette();
  }

  /** Fits the picture beside the zoom buttons if there is room, or else above them. */
  function fitPicture() {
    const fitInto = (tall: number) => Math.min((viewWidth - 16) / width, (tall - 16) / height);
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
    paintSheet();
    clampPan();
    draw();
  }

  function finished() {
    forget(job.saveId);
    job.finish();
    save("paintCount", load("paintCount", 0) + 1);
    zoom = 1;
    pan = { x: 0, y: 0 };
    setTimeout(() => play("win"), 300);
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
    const at = (px: number, py: number) =>
      px < 0 || py < 0 || px >= width || py >= height
        ? -1
        : regionOf[Math.floor(py) * width + Math.floor(px)] - FIRST_REGION;
    const exact = at(x, y);
    if (isMine(exact)) return exact;
    let nearest = exact;
    for (let reach = FINGER / 3; reach <= FINGER; reach += FINGER / 3) {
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
    before.getContext("2d")!.drawImage(sheet, 0, 0);
    const { x, y } = toSheet(clientX, clientY);
    const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    pour = { x, y, reach, start: performance.now() };
    painted = painted.slice();
    painted[region] = true;
    play("paint_fill");
    if (colourDone(painting, painted, selected)) selected = nextColour(painting, painted, selected);
    if (isDone(painting, painted)) finished();
    else saveProgress(job.saveId, painted);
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
    painted = regions.map(() => false);
    selected = nextColour(painting, painted);
    forget(job.saveId);
    render();
  }

  function find() {
    if (selected < 0) return;
    const region = biggestLeft(painting, painted, selected);
    if (region < 0) return;
    const [, x, y, radius] = regions[region];
    zoom = Math.max(zoom, Math.min(MOST_ZOOM, FIND_SIZE / (radius * fit)));
    const base = corner();
    pan.x = viewWidth / 2 - base.x - (x + 0.5) * scale();
    pan.y = viewHeight / 2 - base.y - (y + 0.5) * scale();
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
    zoom = Math.max(1, Math.min(MOST_ZOOM, (pinch.zoom * distance) / pinch.distance));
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
    if (action === "home") goHome();
  });

  window.addEventListener("resize", resize);
  resize();
  render();
  if (!isDone(painting, painted)) showHint();

  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(confirmTimer);
    clearTimeout(holdTimer);
    clearTimeout(hintTimer);
    window.removeEventListener("resize", resize);
    window.removeEventListener("mousemove", mouseMove);
    window.removeEventListener("mouseup", pressEnd);
  };
}
