import {
  COUNTS,
  fits,
  homeOf,
  isDone,
  newPuzzle,
  sidesOf,
  trayPieces,
  type Area,
  type Puzzle,
  type Side,
} from "./puzzle";
import { finishedIds, pictureUrl, saveKey } from "./pictures";
import { load, save } from "../storage";
import { play } from "../sound";

interface Saved extends Puzzle {
  updated: number;
}

interface Layout {
  size: number;
  left: number;
  top: number;
  table: Area;
  trayBox: number;
}

interface Press {
  index: number;
  x: number;
  y: number;
  fromTray: boolean;
  dragging: boolean;
  dx: number;
  dy: number;
}

type Point = [number, number];

const PAD = 0.3;
const PIECES_KEY = "jigsawPieces";
const PIECE_ICON = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 22h13a7 7 0 1 1 14 0h13v13a7 7 0 1 1 0 14v5H10z"/></svg>`;

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("could not load picture " + url));
    image.src = url;
  });
}

function outline(context: CanvasRenderingContext2D, sides: Side[], size: number) {
  const corners: Point[] = [
    [0, 0],
    [size, 0],
    [size, size],
    [0, size],
  ];
  context.moveTo(0, 0);
  sides.forEach((side, i) => {
    const [x0, y0] = corners[i];
    const [x1, y1] = corners[(i + 1) % 4];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const at = (t: number, h: number): Point => [
      x0 + dx * t + dy * h * side,
      y0 + dy * t - dx * h * side,
    ];
    const curve = (a: Point, b: Point, c: Point) =>
      context.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]);
    if (side !== 0) {
      context.lineTo(...at(0.38, 0));
      curve(at(0.42, 0), at(0.43, 0.07), at(0.4, 0.12));
      curve(at(0.36, 0.2), at(0.42, 0.27), at(0.5, 0.27));
      curve(at(0.58, 0.27), at(0.64, 0.2), at(0.6, 0.12));
      curve(at(0.57, 0.07), at(0.58, 0), at(0.62, 0));
    }
    context.lineTo(x1, y1);
  });
  context.closePath();
}

const isPhone = () => Math.min(window.innerWidth, window.innerHeight) < 600;
const pixelRatio = () => Math.min(2, window.devicePixelRatio || 1);

export function mountJigsaw(root: HTMLElement, id: string, goBack: () => void, goHome: () => void) {
  let stopped = false;
  let cleanup = () => {};

  root.innerHTML = `<div class="bar"><button data-action="back">‹ Back</button></div>`;
  root.querySelector(".bar")!.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).dataset.action === "back") goBack();
  });

  pictureUrl(id)
    .then(loadImage)
    .then((image) => {
      if (stopped) return;
      const saved = load<Saved | null>(saveKey(id), null);
      if (saved) cleanup = startGame(saved, image);
      else chooseSize(image);
    });

  function chooseSize(image: HTMLImageElement) {
    const landscape = image.width >= image.height;
    const counts = isPhone() ? COUNTS.slice(0, 3) : COUNTS;
    const seed = Date.now();
    let count = load(PIECES_KEY, 24);
    if (counts.indexOf(count) < 0) count = counts[counts.length - 1];
    root.innerHTML = `
      <div class="bar"><button data-action="back">‹ Back</button></div>
      <main class="choose">
        <canvas class="preview"></canvas>
        <h2>How many pieces?</h2>
        <div class="counts">
          ${counts.map((n) => `<button class="count" data-count="${n}">${PIECE_ICON}<span>${n}</span></button>`).join("")}
        </div>
        <button class="big-button start" data-action="start">Start</button>
      </main>`;
    const main = root.querySelector(".choose") as HTMLElement;
    const preview = root.querySelector(".preview") as HTMLCanvasElement;

    function show() {
      const puzzle = newPuzzle(count, landscape, seed);
      const crop = cropFor(image, puzzle.cols / puzzle.rows);
      const size = Math.floor(
        Math.min(
          Math.min(main.clientWidth * 0.92, 640) / puzzle.cols,
          (window.innerHeight * 0.42) / puzzle.rows,
        ),
      );
      const scale = pixelRatio();
      preview.width = puzzle.cols * size * scale;
      preview.height = puzzle.rows * size * scale;
      preview.style.width = puzzle.cols * size + "px";
      preview.style.height = puzzle.rows * size + "px";
      const context = preview.getContext("2d")!;
      context.scale(scale, scale);
      context.drawImage(
        image,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        puzzle.cols * size,
        puzzle.rows * size,
      );
      context.lineWidth = 1.5;
      context.strokeStyle = "rgba(0, 0, 0, 0.6)";
      puzzle.pieces.forEach((_, index) => {
        const home = homeOf(puzzle, index);
        context.save();
        context.translate(home.x * size, home.y * size);
        context.beginPath();
        outline(context, sidesOf(puzzle, index), size);
        context.stroke();
        context.restore();
      });
      const buttons = root.querySelectorAll<HTMLElement>(".count");
      for (let i = 0; i < buttons.length; i++) {
        buttons[i].classList.toggle("on", Number(buttons[i].dataset.count) === count);
      }
    }

    root.querySelector(".bar")!.addEventListener("click", goBack);
    main.addEventListener("click", (event) => {
      const button = (event.target as HTMLElement).closest("button") as HTMLElement | null;
      if (!button) return;
      if (button.dataset.count) {
        count = Number(button.dataset.count);
        save(PIECES_KEY, count);
        show();
      }
      if (button.dataset.action === "start") {
        const puzzle = newPuzzle(count, landscape, seed);
        cleanup = startGame({ ...puzzle, updated: 0 }, image);
      }
    });
    show();
  }

  function startGame(state: Saved, image: HTMLImageElement) {
    let layout: Layout;
    let picture: HTMLCanvasElement;
    let order = state.pieces.map((_, i) => i);
    let press: Press | null = null;
    let confirmTimer = 0;
    let edgesOnly = false;
    let peek = false;
    let moved = false;
    const crop = cropFor(image, state.cols / state.rows);
    if (!state.tray) {
      state.tray = state.pieces.map((_, i) => i).filter((i) => !state.pieces[i].placed);
    }

    root.innerHTML = `
      <div class="jigsaw">
        <div class="bar">
          <button data-action="back">‹ Back</button>
          <span>
            <button data-action="edges">Edges</button>
            <button data-action="peek">Picture</button>
            <button data-action="restart">Start again</button>
          </span>
        </div>
        <div class="table">
          <div class="frame"><div class="guide"></div></div>
        </div>
        <div class="tray"><div class="strip"></div><p class="tray-note" hidden></p></div>
        <div class="win bottom" hidden>
          <h2>Well done!</h2>
          <span>
            <button class="big-button" data-action="more">More pictures</button>
            <button class="big-button" data-action="home">Home</button>
          </span>
        </div>
      </div>`;

    const wrapper = root.querySelector(".jigsaw") as HTMLElement;
    const table = root.querySelector(".table") as HTMLElement;
    const frame = root.querySelector(".frame") as HTMLElement;
    const tray = root.querySelector(".tray") as HTMLElement;
    const strip = root.querySelector(".strip") as HTMLElement;
    const trayNote = root.querySelector(".tray-note") as HTMLElement;
    const edgesButton = root.querySelector('[data-action="edges"]') as HTMLButtonElement;
    const peekButton = root.querySelector('[data-action="peek"]') as HTMLButtonElement;
    const restartButton = root.querySelector('[data-action="restart"]') as HTMLButtonElement;
    const winPanel = root.querySelector(".win") as HTMLElement;
    (root.querySelector(".guide") as HTMLElement).style.backgroundImage = `url("${image.src}")`;

    const canvases = state.pieces.map((_, index) => {
      const canvas = document.createElement("canvas");
      canvas.className = "piece";
      canvas.dataset.index = String(index);
      return canvas;
    });

    const boardBox = () => Math.ceil(layout.size * (1 + 2 * PAD));
    const inTray = (index: number) => state.tray.indexOf(index) >= 0;
    const isDragged = (index: number) => press !== null && press.dragging && press.index === index;

    function measure(): Layout {
      const width = table.clientWidth;
      const height = table.clientHeight;
      const { cols, rows } = state;
      const size = Math.floor(Math.min((width * 0.94) / cols, (height * 0.94) / rows));
      const left = Math.round((width - cols * size) / 2);
      const top = Math.round((height - rows * size) / 2);
      const area = {
        left: -left / size,
        top: -top / size,
        right: (width - left) / size,
        bottom: (height - top) / size,
      };
      return { size, left, top, table: area, trayBox: strip.clientHeight - 12 };
    }

    function drawPiece(index: number) {
      const { size } = layout;
      const canvas = canvases[index];
      const scale = pixelRatio();
      const box = boardBox();
      canvas.width = box * scale;
      canvas.height = box * scale;
      const context = canvas.getContext("2d")!;
      context.scale(scale, scale);
      context.translate(PAD * size, PAD * size);
      context.beginPath();
      outline(context, sidesOf(state, index), size);
      context.save();
      context.clip();
      const home = homeOf(state, index);
      context.drawImage(
        picture,
        -home.x * size,
        -home.y * size,
        state.cols * size,
        state.rows * size,
      );
      context.restore();
      if (!state.pieces[index].placed) {
        context.lineWidth = 1.5;
        context.strokeStyle = "rgba(0, 0, 0, 0.45)";
        context.stroke();
      }
    }

    function scaledPicture() {
      const scale = pixelRatio();
      const canvas = document.createElement("canvas");
      canvas.width = state.cols * layout.size * scale;
      canvas.height = state.rows * layout.size * scale;
      canvas
        .getContext("2d")!
        .drawImage(
          image,
          crop.x,
          crop.y,
          crop.width,
          crop.height,
          0,
          0,
          canvas.width,
          canvas.height,
        );
      return canvas;
    }

    function setBox(canvas: HTMLCanvasElement, box: number) {
      canvas.style.width = box + "px";
      canvas.style.height = box + "px";
    }

    function placeOnTable(index: number) {
      const { size, left, top } = layout;
      const piece = state.pieces[index];
      const canvas = canvases[index];
      if (canvas.parentNode !== table) table.appendChild(canvas);
      canvas.classList.remove("in-tray", "dragging");
      canvas.hidden = false;
      setBox(canvas, boardBox());
      canvas.style.left = left + (piece.x - PAD) * size + "px";
      canvas.style.top = top + (piece.y - PAD) * size + "px";
      canvas.style.zIndex = piece.placed ? "1" : String(10 + order.indexOf(index));
    }

    function render() {
      const done = isDone(state);
      const shown = trayPieces(state, edgesOnly);
      state.pieces.forEach((_, index) => {
        if (!isDragged(index) && !inTray(index)) placeOnTable(index);
      });
      state.tray.forEach((index) => {
        if (isDragged(index)) return;
        const canvas = canvases[index];
        canvas.classList.add("in-tray");
        canvas.classList.remove("dragging");
        canvas.style.left = "";
        canvas.style.top = "";
        canvas.style.zIndex = "";
        canvas.hidden = shown.indexOf(index) < 0;
        setBox(canvas, layout.trayBox);
        strip.appendChild(canvas);
      });
      trayNote.hidden = shown.length > 0 || state.tray.length === 0;
      trayNote.textContent = "All the edge pieces are out. Tap Edges to see the rest.";
      edgesButton.classList.toggle("on", edgesOnly);
      peekButton.classList.toggle("on", peek);
      table.classList.toggle("peek", peek);
      table.classList.toggle("done", done);
      tray.hidden = done;
      winPanel.hidden = !done;
    }

    function still(change: () => void) {
      wrapper.classList.add("still");
      change();
      void wrapper.offsetWidth;
      wrapper.classList.remove("still");
    }

    function clampLoose() {
      const { table: area } = layout;
      state.pieces.forEach((piece, index) => {
        if (piece.placed || inTray(index)) return;
        piece.x = Math.max(area.left, Math.min(area.right - 1, piece.x));
        piece.y = Math.max(area.top, Math.min(area.bottom - 1, piece.y));
      });
    }

    function relayout() {
      layout = measure();
      const { size, left, top } = layout;
      frame.style.left = left + "px";
      frame.style.top = top + "px";
      frame.style.width = state.cols * size + "px";
      frame.style.height = state.rows * size + "px";
      picture = scaledPicture();
      state.pieces.forEach((_, index) => drawPiece(index));
      clampLoose();
      still(render);
    }

    function persist() {
      if (isDone(state)) return;
      state.updated = Date.now();
      save(saveKey(id), state);
    }

    function finished() {
      localStorage.removeItem(saveKey(id));
      const ids = finishedIds();
      if (ids.indexOf(id) < 0) save("jigsawFinished", ids.concat(id));
      save("jigsawCount", load("jigsawCount", 0) + 1);
      setTimeout(() => play("win"), 300);
    }

    function hitTable(x: number, y: number) {
      const rect = table.getBoundingClientRect();
      const u = (x - rect.left - layout.left) / layout.size;
      const v = (y - rect.top - layout.top) / layout.size;
      for (let i = order.length - 1; i >= 0; i--) {
        const piece = state.pieces[order[i]];
        if (piece.placed || inTray(order[i])) continue;
        if (u >= piece.x - 0.1 && u <= piece.x + 1.1 && v >= piece.y - 0.1 && v <= piece.y + 1.1) {
          return order[i];
        }
      }
      return -1;
    }

    function follow(current: Press, x: number, y: number) {
      const canvas = canvases[current.index];
      canvas.style.left = x - current.dx + "px";
      canvas.style.top = y - current.dy + "px";
    }

    function startDrag(current: Press, x: number, y: number) {
      const canvas = canvases[current.index];
      const box = boardBox();
      if (current.fromTray) {
        current.dx = box / 2;
        current.dy = box * 0.8;
      } else {
        const rect = canvas.getBoundingClientRect();
        current.dx = current.x - rect.left;
        current.dy = current.y - rect.top;
      }
      current.dragging = true;
      order = order.filter((i) => i !== current.index).concat(current.index);
      canvas.classList.remove("in-tray");
      canvas.classList.add("dragging");
      canvas.hidden = false;
      canvas.style.zIndex = "";
      setBox(canvas, box);
      wrapper.appendChild(canvas);
      follow(current, x, y);
      play("piece_pickup");
    }

    function pressStart(target: EventTarget | null, x: number, y: number) {
      if (press || isDone(state)) return;
      const element = target as HTMLElement;
      if (element.parentNode === strip && element.dataset.index) {
        const index = Number(element.dataset.index);
        press = { index, x, y, fromTray: true, dragging: false, dx: 0, dy: 0 };
        return;
      }
      const index = hitTable(x, y);
      if (index < 0) return;
      press = { index, x, y, fromTray: false, dragging: false, dx: 0, dy: 0 };
      startDrag(press, x, y);
    }

    function pressMove(x: number, y: number, decideNow: boolean) {
      if (!press) return false;
      if (!press.dragging) {
        const across = Math.abs(x - press.x);
        const up = Math.abs(y - press.y);
        if (!decideNow && across + up < 6) return false;
        if (decideNow && across >= up) {
          press = null;
          return false;
        }
        startDrag(press, x, y);
      }
      follow(press, x, y);
      return true;
    }

    function pressEnd(x: number, y: number) {
      const current = press;
      press = null;
      if (!current || !current.dragging) return;
      const index = current.index;
      const piece = state.pieces[index];
      state.tray = state.tray.filter((i) => i !== index);
      if (y >= tray.getBoundingClientRect().top) {
        state.tray.unshift(index);
        still(render);
        strip.scrollLeft = 0;
        persist();
        return;
      }
      const rect = table.getBoundingClientRect();
      const { size, table: area } = layout;
      const u = (x - current.dx - rect.left - layout.left) / size + PAD;
      const v = (y - current.dy - rect.top - layout.top) / size + PAD;
      piece.x = Math.max(area.left, Math.min(area.right - 1, u));
      piece.y = Math.max(area.top, Math.min(area.bottom - 1, v));
      still(render);
      if (fits(state, index, piece.x, piece.y)) {
        const home = homeOf(state, index);
        piece.x = home.x;
        piece.y = home.y;
        piece.placed = true;
        drawPiece(index);
        play("piece_snap");
        render();
        if (isDone(state)) finished();
      }
      persist();
    }

    wrapper.addEventListener(
      "touchstart",
      (event) => {
        const touch = event.changedTouches[0];
        moved = false;
        pressStart(event.target, touch.clientX, touch.clientY);
        if (table.contains(event.target as Node)) event.preventDefault();
      },
      { passive: false },
    );
    wrapper.addEventListener(
      "touchmove",
      (event) => {
        const touch = event.changedTouches[0];
        const first = !moved;
        moved = true;
        if (pressMove(touch.clientX, touch.clientY, first)) event.preventDefault();
      },
      { passive: false },
    );
    const touchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      pressEnd(touch.clientX, touch.clientY);
    };
    wrapper.addEventListener("touchend", touchEnd);
    wrapper.addEventListener("touchcancel", touchEnd);
    wrapper.addEventListener("mousedown", (event) => {
      if ((event.target as HTMLElement).tagName === "BUTTON") return;
      event.preventDefault();
      pressStart(event.target, event.clientX, event.clientY);
    });
    const mouseMove = (event: MouseEvent) => pressMove(event.clientX, event.clientY, false);
    const mouseUp = (event: MouseEvent) => pressEnd(event.clientX, event.clientY);
    window.addEventListener("mousemove", mouseMove);
    window.addEventListener("mouseup", mouseUp);

    root.querySelector(".bar")!.addEventListener("click", (event) => {
      const action = (event.target as HTMLElement).dataset.action;
      if (action === "back") goBack();
      if (action === "edges") {
        edgesOnly = !edgesOnly;
        strip.scrollLeft = 0;
        render();
      }
      if (action === "peek") {
        peek = !peek;
        render();
      }
      if (action === "restart") {
        if (!confirmTimer && !isDone(state)) {
          restartButton.textContent = "Tap again";
          confirmTimer = window.setTimeout(() => {
            confirmTimer = 0;
            restartButton.textContent = "Start again";
          }, 3000);
          return;
        }
        localStorage.removeItem(saveKey(id));
        stop();
        chooseSize(image);
      }
    });
    winPanel.addEventListener("click", (event) => {
      const action = (event.target as HTMLElement).dataset.action;
      if (action === "more") goBack();
      if (action === "home") goHome();
    });

    window.addEventListener("resize", relayout);
    relayout();
    persist();

    function stop() {
      clearTimeout(confirmTimer);
      window.removeEventListener("resize", relayout);
      window.removeEventListener("mousemove", mouseMove);
      window.removeEventListener("mouseup", mouseUp);
    }
    return stop;
  }

  return () => {
    stopped = true;
    cleanup();
  };
}

function cropFor(image: HTMLImageElement, aspect: number) {
  const imageAspect = image.width / image.height;
  const width = imageAspect > aspect ? image.height * aspect : image.width;
  const height = imageAspect > aspect ? image.height : image.width / aspect;
  return { x: (image.width - width) / 2, y: (image.height - height) / 2, width, height };
}
