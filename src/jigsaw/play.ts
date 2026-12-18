import {
  COUNTS,
  fits,
  homeOf,
  isDone,
  isEdge,
  newPuzzle,
  random,
  scatter,
  sidesOf,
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
}

type Point = [number, number];

const PAD = 0.3;
const GUIDE_KEY = "jigsawGuide";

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
    root.innerHTML = `
      <div class="bar"><button data-action="back">‹ Back</button></div>
      <main class="choose">
        <img class="preview" src="${image.src}" alt="">
        <h2>How many pieces?</h2>
        ${counts.map((count) => `<button class="big-button" data-count="${count}">${count}</button>`).join("")}
      </main>`;
    root.querySelector(".bar")!.addEventListener("click", goBack);
    root.querySelector(".choose")!.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      if (!target.dataset.count) return;
      const puzzle = newPuzzle(Number(target.dataset.count), landscape, Date.now());
      cleanup = startGame({ ...puzzle, updated: 0 }, image, true);
    });
  }

  function startGame(state: Saved, image: HTMLImageElement, fresh = false) {
    let layout: Layout;
    let picture: HTMLCanvasElement;
    let order = state.pieces.map((_, i) => i);
    let press: { index: number; x: number; y: number; moved: boolean } | null = null;
    let confirmTimer = 0;
    let guide = load(GUIDE_KEY, true);
    const crop = cropFor(image, state.cols / state.rows);

    root.innerHTML = `
      <div class="bar">
        <button data-action="back">‹ Back</button>
        <span>
          <button data-action="edges">Edges</button>
          <button data-action="guide"></button>
          <button data-action="restart">Start again</button>
        </span>
      </div>
      <div class="table">
        <div class="frame"><div class="guide"></div></div>
      </div>
      <div class="win bottom" hidden>
        <h2>Well done!</h2>
        <span>
          <button class="big-button" data-action="more">More pictures</button>
          <button class="big-button" data-action="home">Home</button>
        </span>
      </div>`;

    const table = root.querySelector(".table") as HTMLElement;
    const frame = root.querySelector(".frame") as HTMLElement;
    const guideElement = root.querySelector(".guide") as HTMLElement;
    const guideButton = root.querySelector('[data-action="guide"]') as HTMLButtonElement;
    const restartButton = root.querySelector('[data-action="restart"]') as HTMLButtonElement;
    const winPanel = root.querySelector(".win") as HTMLElement;
    guideElement.style.backgroundImage = `url("${image.src}")`;

    const canvases = state.pieces.map((_, index) => {
      const canvas = document.createElement("canvas");
      canvas.className = "piece";
      canvas.dataset.index = String(index);
      table.appendChild(canvas);
      return canvas;
    });

    function measure(): Layout {
      const width = table.clientWidth;
      const height = table.clientHeight;
      const { cols, rows } = state;
      const size = Math.floor(
        Math.min(
          (width * 0.92) / cols,
          (height * 0.92) / rows,
          Math.sqrt((0.3 * width * height) / (cols * rows)),
        ),
      );
      const left = Math.round((width - cols * size) / 2);
      const top = Math.round((height - rows * size) / 2);
      const area = {
        left: -left / size,
        top: -top / size,
        right: (width - left) / size,
        bottom: (height - top) / size,
      };
      return { size, left, top, table: area };
    }

    function drawPiece(index: number) {
      const { size } = layout;
      const canvas = canvases[index];
      const scale = Math.min(2, window.devicePixelRatio || 1);
      const box = Math.ceil(size * (1 + 2 * PAD));
      canvas.width = box * scale;
      canvas.height = box * scale;
      canvas.style.width = box + "px";
      canvas.style.height = box + "px";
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
      const scale = Math.min(2, window.devicePixelRatio || 1);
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

    function position(index: number) {
      const { size, left, top } = layout;
      const piece = state.pieces[index];
      const canvas = canvases[index];
      canvas.style.left = left + (piece.x - PAD) * size + "px";
      canvas.style.top = top + (piece.y - PAD) * size + "px";
      canvas.style.zIndex = piece.placed ? "1" : String(10 + order.indexOf(index));
    }

    function render() {
      guideButton.textContent = guide ? "Hide picture" : "Show picture";
      guideElement.hidden = !guide && !isDone(state);
      table.classList.toggle("done", isDone(state));
      state.pieces.forEach((_, index) => position(index));
      winPanel.hidden = !isDone(state);
    }

    function offTable() {
      const { table: area } = layout;
      return state.pieces.some(
        (piece) =>
          !piece.placed &&
          (piece.x < area.left ||
            piece.y < area.top ||
            piece.x + 1 > area.right ||
            piece.y + 1 > area.bottom),
      );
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
      if (offTable()) {
        scatter(state, layout.table, random(Date.now()));
        persist();
      }
      table.classList.add("still");
      render();
      void table.offsetWidth;
      table.classList.remove("still");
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

    function hit(x: number, y: number) {
      const rect = table.getBoundingClientRect();
      const u = (x - rect.left - layout.left) / layout.size;
      const v = (y - rect.top - layout.top) / layout.size;
      for (let i = order.length - 1; i >= 0; i--) {
        const piece = state.pieces[order[i]];
        if (piece.placed) continue;
        if (u >= piece.x - 0.1 && u <= piece.x + 1.1 && v >= piece.y - 0.1 && v <= piece.y + 1.1) {
          return order[i];
        }
      }
      return -1;
    }

    function pressStart(x: number, y: number) {
      if (press || isDone(state)) return;
      const index = hit(x, y);
      if (index < 0) return;
      press = { index, x, y, moved: false };
      order = order.filter((i) => i !== index).concat(index);
      canvases[index].classList.add("lifted");
      position(index);
      play("piece_pickup");
    }

    function pressMove(x: number, y: number) {
      if (!press) return;
      press.moved = true;
      canvases[press.index].style.transform = `translate(${x - press.x}px, ${y - press.y}px)`;
    }

    function pressEnd(x: number, y: number) {
      const current = press;
      press = null;
      if (!current) return;
      const canvas = canvases[current.index];
      const piece = state.pieces[current.index];
      const { size, table: area } = layout;
      piece.x = Math.max(area.left, Math.min(area.right - 1, piece.x + (x - current.x) / size));
      piece.y = Math.max(area.top, Math.min(area.bottom - 1, piece.y + (y - current.y) / size));
      canvas.classList.add("no-anim");
      canvas.classList.remove("lifted");
      canvas.style.transform = "";
      position(current.index);
      void canvas.offsetWidth;
      canvas.classList.remove("no-anim");
      if (fits(state, current.index, piece.x, piece.y)) {
        const home = homeOf(state, current.index);
        piece.x = home.x;
        piece.y = home.y;
        piece.placed = true;
        drawPiece(current.index);
        play("piece_snap");
        render();
        if (isDone(state)) finished();
      }
      persist();
    }

    const touchStart = (event: TouchEvent) => {
      event.preventDefault();
      const touch = event.changedTouches[0];
      pressStart(touch.clientX, touch.clientY);
    };
    const touchMove = (event: TouchEvent) => {
      event.preventDefault();
      const touch = event.changedTouches[0];
      pressMove(touch.clientX, touch.clientY);
    };
    const touchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      pressEnd(touch.clientX, touch.clientY);
    };
    const mouseMove = (event: MouseEvent) => pressMove(event.clientX, event.clientY);
    const mouseUp = (event: MouseEvent) => pressEnd(event.clientX, event.clientY);
    table.addEventListener("touchstart", touchStart, { passive: false });
    table.addEventListener("touchmove", touchMove, { passive: false });
    table.addEventListener("touchend", touchEnd);
    table.addEventListener("touchcancel", touchEnd);
    table.addEventListener("mousedown", (event) => pressStart(event.clientX, event.clientY));
    window.addEventListener("mousemove", mouseMove);
    window.addEventListener("mouseup", mouseUp);

    root.querySelector(".bar")!.addEventListener("click", (event) => {
      const action = (event.target as HTMLElement).dataset.action;
      if (action === "back") goBack();
      if (action === "guide") {
        guide = !guide;
        save(GUIDE_KEY, guide);
        render();
      }
      if (action === "edges" && !isDone(state)) {
        const edgesLast = order
          .filter((i) => !isEdge(state, i))
          .concat(order.filter((i) => isEdge(state, i)));
        order = edgesLast;
        scatter(state, layout.table, random(Date.now()), true);
        render();
        persist();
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
    layout = measure();
    if (fresh) {
      scatter(state, layout.table, random(state.seed));
      persist();
    }
    relayout();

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
