import {
  PAINTINGS,
  biggestLeft,
  colourDone,
  colourProgress,
  decodeRuns,
  isDone,
  nextColour,
  type Painting,
} from "./sheet";
import { load, save } from "../storage";
import { play } from "../sound";

interface Saved {
  painted: number[];
  updated: number;
}

const FINISHED_KEY = "paintFinished";
const UNPAINTED = [255, 255, 255];
const HIGHLIGHT = [208, 214, 224];
const LINE = [150, 160, 174];
const SMALLEST_NUMBER = 9;
const LARGEST_NUMBER = 30;
const MOST_ZOOM = 8;
const ZOOM_STEP = 1.6;
const FIND_SIZE = 28;
const FIND_PULSE_MS = 1400;
const RING = 2 * Math.PI * 22;
const FONT = "-apple-system, Helvetica, Arial, sans-serif";

const saveKey = (id: string) => "paintSheet:" + id;
const finishedIds = () => load<string[]>(FINISHED_KEY, []);
const pixelRatio = () => Math.min(2, window.devicePixelRatio || 1);

function rgbOf(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

const isDark = (hex: string) => {
  const [r, g, b] = rgbOf(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 < 140;
};

function savedProgress(id: string) {
  return load<Saved | null>(saveKey(id), null);
}

export function mountPaintList(root: HTMLElement, goHome: () => void): () => void {
  const finished = finishedIds();
  const started = PAINTINGS.filter((p) => savedProgress(p.id)).sort(
    (a, b) => savedProgress(b.id)!.updated - savedProgress(a.id)!.updated,
  );
  const tile = (painting: Painting) => {
    const saved = savedProgress(painting.id);
    const done = finished.indexOf(painting.id) >= 0 && !saved;
    const share = saved ? saved.painted.length / painting.regions.length : 0;
    return `<a class="painting${done ? " done" : saved ? " started" : ""}" href="#paint/${painting.id}">
        <img src="paintings/${painting.id}.jpg" alt="" />
        ${done ? '<span class="tick">✓</span>' : ""}
        ${saved ? `<span class="progress"><span style="width:${Math.round(share * 100)}%"></span></span>` : ""}
      </a>`;
  };

  root.innerHTML = `
    <div class="bar"><button data-action="home">‹ Home</button></div>
    <main class="pictures paintings">
      ${started.length ? `<h2>Carry on</h2><div class="gallery">${started.map(tile).join("")}</div>` : ""}
      <h2>Pictures</h2>
      <div class="gallery">${PAINTINGS.map(tile).join("")}</div>
    </main>`;
  root.querySelector(".bar")!.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).dataset.action === "home") goHome();
  });
  return () => {};
}

export function mountPaint(root: HTMLElement, id: string, goBack: () => void, goHome: () => void) {
  const painting = PAINTINGS.filter((p) => p.id === id)[0];
  if (!painting) {
    goBack();
    return () => {};
  }
  let stopped = false;
  let stop = () => {};
  root.innerHTML = `<div class="bar"><button data-action="back">‹ Back</button></div>`;
  root.querySelector(".bar")!.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).dataset.action === "back") goBack();
  });
  fetch(`paintings/${id}.bin`)
    .then((response) => response.arrayBuffer())
    .then((buffer) => {
      if (stopped) return;
      stop = startPainting(
        root,
        painting,
        decodeRuns(buffer, painting.width * painting.height),
        goBack,
        goHome,
      );
    });
  return () => {
    stopped = true;
    stop();
  };
}

function startPainting(
  root: HTMLElement,
  painting: Painting,
  regionOf: Uint16Array,
  goBack: () => void,
  goHome: () => void,
) {
  const { width, height, colours, regions } = painting;
  const saved = savedProgress(painting.id);
  let painted = regions.map(() => false);
  if (saved) saved.painted.forEach((i) => (painted[i] = true));
  let selected = nextColour(painting, painted);
  let zoom = 1;
  let pan = { x: 0, y: 0 };
  let fit = 1;
  let viewWidth = 0;
  let viewHeight = 0;
  let confirmTimer = 0;
  let frame = 0;
  let found = { region: -1, until: 0 };
  let press: {
    x: number;
    y: number;
    pan: { x: number; y: number };
    painting: boolean;
    moved: boolean;
  } | null = null;
  let pinch: { distance: number; zoom: number; point: { x: number; y: number } } | null = null;

  root.innerHTML = `
    <div class="paint">
      <div class="bar">
        <button data-action="back">‹ Back</button>
        <span>
          <button data-action="find">Find</button>
          <button data-action="zoom-out" aria-label="Zoom out">−</button>
          <button data-action="zoom-in" aria-label="Zoom in">+</button>
          <button data-action="restart">Start again</button>
        </span>
      </div>
      <div class="easel"><canvas class="art"></canvas></div>
      <div class="palette">
        ${colours
          .map(
            (colour, i) => `
          <button class="swatch${isDark(colour) ? " dark" : ""}" data-colour="${i}">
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
        <p>${painting.title}${painting.artist ? `, by ${painting.artist}` : ""}</p>
        <span>
          <button class="big-button" data-action="more">More pictures</button>
          <button class="big-button" data-action="home">Home</button>
        </span>
      </div>
    </div>`;

  const easel = root.querySelector(".easel") as HTMLElement;
  const canvas = root.querySelector(".art") as HTMLCanvasElement;
  const context = canvas.getContext("2d")!;
  const palette = root.querySelector(".palette") as HTMLElement;
  const swatches = Array.from(root.querySelectorAll<HTMLElement>(".swatch"));
  const restartButton = root.querySelector('[data-action="restart"]') as HTMLButtonElement;
  const winPanel = root.querySelector(".win") as HTMLElement;
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = height;
  const sheetContext = sheet.getContext("2d")!;
  const pixels = sheetContext.createImageData(width, height);
  const fills = colours.map(rgbOf);
  const edge = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const x = i % width;
    if (x < width - 1 && regionOf[i + 1] !== regionOf[i]) edge[i] = 1;
    if (i + width < width * height && regionOf[i + width] !== regionOf[i]) edge[i] = 1;
  }

  function paintSheet() {
    const data = pixels.data;
    for (let i = 0; i < width * height; i++) {
      const region = regionOf[i];
      let rgb = painted[region]
        ? fills[regions[region][0]]
        : regions[region][0] === selected
          ? HIGHLIGHT
          : UNPAINTED;
      if (edge[i]) {
        const right = i % width < width - 1 ? regionOf[i + 1] : region;
        const below = i + width < width * height ? regionOf[i + width] : region;
        if (!painted[region] || !painted[right] || !painted[below]) rgb = LINE;
      }
      data[i * 4] = rgb[0];
      data[i * 4 + 1] = rgb[1];
      data[i * 4 + 2] = rgb[2];
      data[i * 4 + 3] = 255;
    }
    sheetContext.putImageData(pixels, 0, 0);
  }

  const scale = () => fit * zoom;
  const origin = () => ({
    x: (viewWidth - width * fit) / 2 + pan.x,
    y: (viewHeight - height * fit) / 2 + pan.y,
  });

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
    const base = { x: (viewWidth - width * fit) / 2, y: (viewHeight - height * fit) / 2 };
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
    context.fillStyle = "#e9e4d8";
    context.fillRect(0, 0, viewWidth, viewHeight);
    const o = origin();
    const s = scale();
    context.imageSmoothingEnabled = true;
    context.drawImage(sheet, o.x, o.y, width * s, height * s);
    context.strokeStyle = "rgba(0, 0, 0, 0.25)";
    context.lineWidth = 1;
    context.strokeRect(o.x, o.y, width * s, height * s);
    context.textAlign = "center";
    context.textBaseline = "middle";
    regions.forEach(([colour, x, y, radius], i) => {
      if (painted[i]) return;
      const size = Math.min(LARGEST_NUMBER, radius * s * 1.15);
      if (size < SMALLEST_NUMBER) return;
      const sx = o.x + (x + 0.5) * s;
      const sy = o.y + (y + 0.5) * s;
      if (sx < -20 || sy < -20 || sx > viewWidth + 20 || sy > viewHeight + 20) return;
      const mine = colour === selected;
      context.font = `${mine ? 800 : 600} ${Math.round(size)}px ${FONT}`;
      context.fillStyle = mine ? "#14233f" : "#6b7585";
      context.fillText(String(colour + 1), sx, sy + 1);
    });
    const now = performance.now();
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
    }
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
    palette.hidden = done;
    winPanel.hidden = !done;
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

  function resize() {
    viewWidth = easel.clientWidth;
    viewHeight = easel.clientHeight;
    const ratio = pixelRatio();
    canvas.width = viewWidth * ratio;
    canvas.height = viewHeight * ratio;
    canvas.style.width = viewWidth + "px";
    canvas.style.height = viewHeight + "px";
    fit = Math.min((viewWidth * 0.96) / width, (viewHeight * 0.96) / height);
    clampPan();
    draw();
  }

  function persist() {
    const list: number[] = [];
    painted.forEach((done, i) => done && list.push(i));
    save(saveKey(painting.id), { painted: list, updated: Date.now() });
  }

  function finished() {
    localStorage.removeItem(saveKey(painting.id));
    const ids = finishedIds();
    if (ids.indexOf(painting.id) < 0) save(FINISHED_KEY, ids.concat(painting.id));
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

  function regionAt(clientX: number, clientY: number) {
    const { x, y } = toSheet(clientX, clientY);
    if (x < 0 || y < 0 || x >= width || y >= height) return -1;
    return regionOf[Math.floor(y) * width + Math.floor(x)];
  }

  function paintAt(clientX: number, clientY: number, quiet: boolean) {
    const region = regionAt(clientX, clientY);
    if (region < 0 || painted[region]) return;
    if (regions[region][0] !== selected) {
      if (!quiet) shakeSwatch();
      return;
    }
    painted = painted.slice();
    painted[region] = true;
    play("paint_fill");
    if (colourDone(painting, painted, selected)) selected = nextColour(painting, painted, selected);
    if (isDone(painting, painted)) finished();
    else persist();
    render();
  }

  function find() {
    if (selected < 0) return;
    const region = biggestLeft(painting, painted, selected);
    if (region < 0) return;
    const [, x, y, radius] = regions[region];
    zoom = Math.max(zoom, Math.min(MOST_ZOOM, FIND_SIZE / (radius * fit)));
    const base = { x: (viewWidth - width * fit) / 2, y: (viewHeight - height * fit) / 2 };
    pan.x = viewWidth / 2 - base.x - (x + 0.5) * scale();
    pan.y = viewHeight / 2 - base.y - (y + 0.5) * scale();
    clampPan();
    found = { region, until: performance.now() + FIND_PULSE_MS };
    draw();
  }

  function pressStart(clientX: number, clientY: number) {
    if (isDone(painting, painted)) return;
    const region = regionAt(clientX, clientY);
    const onMine = region >= 0 && !painted[region] && regions[region][0] === selected;
    press = { x: clientX, y: clientY, pan: { ...pan }, painting: onMine, moved: false };
    if (onMine) paintAt(clientX, clientY, true);
  }

  function pressMove(clientX: number, clientY: number) {
    if (!press) return;
    if (Math.abs(clientX - press.x) + Math.abs(clientY - press.y) > 8) press.moved = true;
    if (press.painting) {
      paintAt(clientX, clientY, true);
      return;
    }
    if (zoom > 1) {
      pan.x = press.pan.x + clientX - press.x;
      pan.y = press.pan.y + clientY - press.y;
      clampPan();
      draw();
    }
  }

  function pressEnd() {
    const current = press;
    press = null;
    if (current && !current.painting && !current.moved) paintAt(current.x, current.y, false);
  }

  function startPinch(touches: TouchList) {
    const [a, b] = [touches[0], touches[1]];
    press = null;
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
    const base = { x: (viewWidth - width * fit) / 2, y: (viewHeight - height * fit) / 2 };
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
  const touchEnd = (event: TouchEvent) => {
    if (pinch) {
      if (event.touches.length === 0) pinch = null;
      return;
    }
    pressEnd();
  };
  canvas.addEventListener("touchend", touchEnd);
  canvas.addEventListener("touchcancel", touchEnd);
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
    const colour = Number(swatch.dataset.colour);
    if (colourDone(painting, painted, colour)) return;
    selected = colour;
    render();
  });
  root.querySelector(".bar")!.addEventListener("click", (event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "back") goBack();
    if (action === "find") find();
    if (action === "zoom-in") zoomByButton(ZOOM_STEP);
    if (action === "zoom-out") zoomByButton(1 / ZOOM_STEP);
    if (action === "restart") {
      if (!confirmTimer && !isDone(painting, painted)) {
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
      painted = regions.map(() => false);
      selected = nextColour(painting, painted);
      localStorage.removeItem(saveKey(painting.id));
      render();
    }
  });
  winPanel.addEventListener("click", (event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "more") goBack();
    if (action === "home") goHome();
  });

  window.addEventListener("resize", resize);
  resize();
  render();

  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(confirmTimer);
    window.removeEventListener("resize", resize);
    window.removeEventListener("mousemove", mouseMove);
    window.removeEventListener("mouseup", pressEnd);
  };
}
