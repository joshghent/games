import { PICTURES, boardOf, colourDone, isDone, type Board, type Picture } from "./regions";
import { load, save } from "../storage";
import { play } from "../sound";

interface Saved {
  painted: boolean[];
  updated: number;
}

const FINISHED_KEY = "paintFinished";
const UNPAINTED = "#ffffff";
const HIGHLIGHT = "#cdd5e0";
const BORDER = "#8a94a6";

const saveKey = (id: string) => "paint:" + id;
const finishedIds = () => load<string[]>(FINISHED_KEY, []);
const pixelRatio = () => Math.min(2, window.devicePixelRatio || 1);

function isDark(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  const r = value >> 16;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return r * 0.299 + g * 0.587 + b * 0.114 < 140;
}

function draw(
  canvas: HTMLCanvasElement,
  board: Board,
  painted: boolean[],
  cell: number,
  selected: number,
  labels: boolean,
) {
  const { width, height, regions, cellRegion, colours } = board;
  const scale = pixelRatio();
  canvas.width = width * cell * scale;
  canvas.height = height * cell * scale;
  canvas.style.width = width * cell + "px";
  canvas.style.height = height * cell + "px";
  const context = canvas.getContext("2d")!;
  context.scale(scale, scale);
  for (let i = 0; i < width * height; i++) {
    const regionIndex = cellRegion[i];
    const region = regions[regionIndex];
    context.fillStyle = painted[regionIndex]
      ? colours[region.colour]
      : region.colour === selected
        ? HIGHLIGHT
        : UNPAINTED;
    context.fillRect((i % width) * cell, Math.floor(i / width) * cell, cell + 0.5, cell + 0.5);
  }
  if (isDone(painted)) return;
  context.strokeStyle = BORDER;
  context.lineWidth = Math.max(1, cell / 24);
  context.beginPath();
  for (let i = 0; i < width * height; i++) {
    const x = (i % width) * cell;
    const y = Math.floor(i / width) * cell;
    if (i % width < width - 1 && cellRegion[i + 1] !== cellRegion[i]) {
      context.moveTo(x + cell, y);
      context.lineTo(x + cell, y + cell);
    }
    if (i + width < width * height && cellRegion[i + width] !== cellRegion[i]) {
      context.moveTo(x, y + cell);
      context.lineTo(x + cell, y + cell);
    }
  }
  context.rect(0, 0, width * cell, height * cell);
  context.stroke();
  if (!labels) return;
  context.textAlign = "center";
  context.textBaseline = "middle";
  regions.forEach((region, i) => {
    if (painted[i]) return;
    const x = (region.label % width) * cell + cell / 2;
    const y = Math.floor(region.label / width) * cell + cell / 2;
    const number = String(region.colour + 1);
    context.font = `${region.colour === selected ? 800 : 600} ${Math.round(cell * (number.length > 1 ? 0.5 : 0.62))}px -apple-system, Helvetica, Arial, sans-serif`;
    context.fillStyle = region.colour === selected ? "#14233f" : "#4a5568";
    context.fillText(number, x, y + 1);
  });
}

function paintedFor(id: string, board: Board) {
  if (finishedIds().indexOf(id) >= 0 && !localStorage.getItem(saveKey(id))) {
    return board.regions.map(() => true);
  }
  return load<Saved>(saveKey(id), { painted: board.regions.map(() => false), updated: 0 }).painted;
}

export function mountPaintList(root: HTMLElement, goHome: () => void): () => void {
  const started = PICTURES.filter((p) => localStorage.getItem(saveKey(p.id)) !== null).sort(
    (a, b) =>
      load<Saved>(saveKey(b.id), { painted: [], updated: 0 }).updated -
      load<Saved>(saveKey(a.id), { painted: [], updated: 0 }).updated,
  );
  const finished = finishedIds();
  const tiles = (pictures: Picture[]) =>
    pictures
      .map(
        (p) =>
          `<a class="picture square" href="#paint/${p.id}"><canvas data-id="${p.id}"></canvas>${
            finished.indexOf(p.id) >= 0 ? '<span class="tick">✓</span>' : ""
          }</a>`,
      )
      .join("");

  root.innerHTML = `
    <div class="bar"><button data-action="home">‹ Home</button></div>
    <main class="pictures">
      ${started.length ? `<h2>Carry on</h2>${tiles(started)}` : ""}
      <h2>Pictures</h2>
      ${tiles(PICTURES)}
    </main>`;

  for (const canvas of Array.from(root.querySelectorAll<HTMLCanvasElement>("canvas"))) {
    const picture = PICTURES.filter((p) => p.id === canvas.dataset.id)[0];
    const board = boardOf(picture);
    draw(canvas, board, paintedFor(picture.id, board), 8, -1, false);
  }

  root.querySelector(".bar")!.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).dataset.action === "home") goHome();
  });
  return () => {};
}

export function mountPaint(root: HTMLElement, id: string, goBack: () => void, goHome: () => void) {
  const picture = PICTURES.filter((p) => p.id === id)[0];
  if (!picture) {
    goBack();
    return () => {};
  }
  const board = boardOf(picture);
  let painted = load<Saved>(saveKey(id), {
    painted: board.regions.map(() => false),
    updated: 0,
  }).painted;
  let cell = 0;
  let selected = firstUnfinished();

  root.innerHTML = `
    <div class="paint">
      <div class="bar">
        <button data-action="back">‹ Back</button>
        <button data-action="restart">Start again</button>
      </div>
      <div class="easel"><canvas class="art"></canvas></div>
      <div class="palette">
        ${board.colours
          .map(
            (colour, i) =>
              `<button class="swatch${isDark(colour) ? " dark" : ""}" data-colour="${i}" style="background:${colour}"></button>`,
          )
          .join("")}
      </div>
      <div class="win bottom" hidden>
        <h2>Well done!</h2>
        <span>
          <button class="big-button" data-action="more">More pictures</button>
          <button class="big-button" data-action="home">Home</button>
        </span>
      </div>
    </div>`;

  const easel = root.querySelector(".easel") as HTMLElement;
  const art = root.querySelector(".art") as HTMLCanvasElement;
  const palette = root.querySelector(".palette") as HTMLElement;
  const swatches = Array.from(root.querySelectorAll<HTMLElement>(".swatch"));
  const restartButton = root.querySelector('[data-action="restart"]') as HTMLButtonElement;
  const winPanel = root.querySelector(".win") as HTMLElement;
  let confirmTimer = 0;

  function firstUnfinished(after = -1) {
    for (let step = 1; step <= board.colours.length; step++) {
      const colour = (after + step) % board.colours.length;
      if (!colourDone(board, painted, colour)) return colour;
    }
    return -1;
  }

  function render() {
    const done = isDone(painted);
    draw(art, board, painted, cell, selected, true);
    swatches.forEach((swatch, i) => {
      const finished = colourDone(board, painted, i);
      swatch.textContent = finished ? "✓" : String(i + 1);
      swatch.classList.toggle("finished", finished);
      swatch.classList.toggle("on", i === selected);
    });
    palette.hidden = done;
    winPanel.hidden = !done;
  }

  function relayout() {
    cell = Math.floor(
      Math.min(
        (easel.clientWidth * 0.96) / board.width,
        (easel.clientHeight * 0.96) / board.height,
      ),
    );
    render();
  }

  function persist() {
    save(saveKey(id), { painted, updated: Date.now() });
  }

  function finished() {
    localStorage.removeItem(saveKey(id));
    const ids = finishedIds();
    if (ids.indexOf(id) < 0) save(FINISHED_KEY, ids.concat(id));
    save("paintCount", load("paintCount", 0) + 1);
    setTimeout(() => play("win"), 300);
  }

  function tap(x: number, y: number) {
    if (isDone(painted) || selected < 0) return;
    const rect = art.getBoundingClientRect();
    const col = Math.floor((x - rect.left) / cell);
    const row = Math.floor((y - rect.top) / cell);
    if (col < 0 || row < 0 || col >= board.width || row >= board.height) return;
    const regionIndex = board.cellRegion[row * board.width + col];
    if (painted[regionIndex]) return;
    if (board.regions[regionIndex].colour !== selected) {
      const swatch = swatches[selected];
      swatch.classList.remove("shake");
      void swatch.offsetWidth;
      swatch.classList.add("shake");
      return;
    }
    painted = painted.slice();
    painted[regionIndex] = true;
    play("paint_fill");
    if (colourDone(board, painted, selected)) selected = firstUnfinished(selected);
    if (isDone(painted)) finished();
    else persist();
    render();
  }

  art.addEventListener("click", (event) => tap(event.clientX, event.clientY));
  palette.addEventListener("click", (event) => {
    const colour = (event.target as HTMLElement).dataset.colour;
    if (colour === undefined || colourDone(board, painted, Number(colour))) return;
    selected = Number(colour);
    render();
  });
  root.querySelector(".bar")!.addEventListener("click", (event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "back") goBack();
    if (action === "restart") {
      if (!confirmTimer && !isDone(painted)) {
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
      painted = board.regions.map(() => false);
      selected = firstUnfinished();
      localStorage.removeItem(saveKey(id));
      render();
    }
  });
  winPanel.addEventListener("click", (event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "more") goBack();
    if (action === "home") goHome();
  });

  window.addEventListener("resize", relayout);
  relayout();

  return () => {
    clearTimeout(confirmTimer);
    window.removeEventListener("resize", relayout);
  };
}
