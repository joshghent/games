import type { Painting } from "./sheet";
import { addLoops, boxOf, isInside, type Box, type Outlines } from "./shapes";

/** Where the picture sits on the canvas, in screen pixels. */
export interface Place {
  x: number;
  y: number;
  scale: number;
  viewWidth: number;
  viewHeight: number;
  ratio: number;
}

export interface Pour {
  region: number;
  x: number;
  y: number;
  reach: number;
}

const INK = "#2b2540";
const LINE = "#8d98a8";
const LINE_WIDTH = 1.3;
const CHECK_DARK = "#c4cbd6";
const CHECK_SIZE = 8;
const GLOW = 0.2;
const SHADE = 0.13;
const REDRAW_MS = 140;
const MOST_PATCHES = 3;

export function rgbOf(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

const mixed = (hex: string, towards: number, amount: number) =>
  `rgb(${rgbOf(hex)
    .map((c) => Math.round(c + (towards - c) * amount))
    .join(",")})`;

/** Draws a picture as shapes rather than pixels, so that it is sharp at any zoom. */
export function makeArtist(screen: CanvasRenderingContext2D, art: Painting, outlines: Outlines) {
  // The last sharp drawing. Most frames only need a part of it changed, or the whole of it moved.
  const still = document.createElement("canvas");
  const context = still.getContext("2d")!;
  let last: { place: Place; painted: boolean[]; selected: number; next: number } | null = null;
  const boxes = outlines.regions.map(boxOf);
  const paths = outlines.regions.map((loops) => addLoops(new Path2D(), loops));
  const lines = outlines.lines.map((line) => addLoops(new Path2D(), [line], false));
  const ink = addLoops(new Path2D(), outlines.ink);
  const white = addLoops(new Path2D(), outlines.white);
  const traced = outlines.ink.length === 0;

  /** Drawn pictures are lit from the top left. Paintings keep their own light. */
  const paints = art.regions.map(([colour], i) => {
    const hex = art.colours[colour];
    if (traced || !outlines.regions[i].length) return hex;
    const [left, top, right, bottom] = boxes[i];
    const paint = context.createLinearGradient(left, top, left + (right - left) * 0.6, bottom);
    paint.addColorStop(0, mixed(hex, 255, GLOW));
    paint.addColorStop(0.45, hex);
    paint.addColorStop(1, mixed(hex, 0, SHADE));
    return paint;
  });

  let checks: { ratio: number; pattern: CanvasPattern } | null = null;
  function checkPattern(ratio: number) {
    if (checks && checks.ratio === ratio) return checks.pattern;
    const cell = CHECK_SIZE * ratio;
    const tile = document.createElement("canvas");
    tile.width = tile.height = cell * 2;
    const brush = tile.getContext("2d")!;
    brush.fillStyle = "#fff";
    brush.fillRect(0, 0, cell * 2, cell * 2);
    brush.fillStyle = CHECK_DARK;
    brush.fillRect(cell, 0, cell, cell);
    brush.fillRect(0, cell, cell, cell);
    checks = { ratio, pattern: context.createPattern(tile, "repeat")! };
    return checks.pattern;
  }

  const toPicture = (brush: CanvasRenderingContext2D, { x, y, scale, ratio }: Place) =>
    brush.setTransform(scale * ratio, 0, 0, scale * ratio, x * ratio, y * ratio);

  const isSeen = ([left, top, right, bottom]: Box, { x, y, scale, viewWidth, viewHeight }: Place) =>
    right * scale + x > 0 &&
    bottom * scale + y > 0 &&
    left * scale + x < viewWidth &&
    top * scale + y < viewHeight;

  const touches = (a: Box, b: Box) =>
    a[2] >= b[0] - 4 && a[0] <= b[2] + 4 && a[3] >= b[1] - 4 && a[1] <= b[3] + 4;

  function fill(brush: CanvasRenderingContext2D, region: number, place: Place) {
    brush.fillStyle = paints[region];
    brush.fill(paths[region], "evenodd");
    if (!traced) return;
    brush.strokeStyle = paints[region];
    brush.lineWidth = 0.8 / place.scale;
    brush.stroke(paths[region]);
  }

  /** Draws the whole picture, or only the part of it round one shape. */
  function redraw(place: Place, painted: boolean[], selected: number, patch?: Box) {
    context.save();
    toPicture(context, place);
    if (patch) {
      // Whole pixels only: an edge part way across one leaves a faint line in the picture.
      const { x, y, scale, ratio } = place;
      const [left, top] = [patch[0] * scale + x - 2, patch[1] * scale + y - 2];
      const [right, bottom] = [patch[2] * scale + x + 2, patch[3] * scale + y + 2];
      const [fromX, fromY] = [Math.floor(left * ratio), Math.floor(top * ratio)];
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.beginPath();
      context.rect(
        fromX,
        fromY,
        Math.ceil(right * ratio) - fromX,
        Math.ceil(bottom * ratio) - fromY,
      );
      context.clip();
      toPicture(context, place);
    }
    context.beginPath();
    context.rect(0, 0, art.width, art.height);
    context.clip();
    context.fillStyle = "#fff";
    context.fillRect(0, 0, art.width, art.height);
    const seen = boxes.map((box) => isSeen(box, place) && (!patch || touches(box, patch)));

    const checked = new Path2D();
    let any = false;
    art.regions.forEach(([colour], i) => {
      if (colour !== selected || painted[i] || !seen[i]) return;
      addLoops(checked, outlines.regions[i]);
      any = true;
    });
    if (any) {
      context.save();
      context.clip(checked, "evenodd");
      context.setTransform(1, 0, 0, 1, place.x * place.ratio, place.y * place.ratio);
      context.fillStyle = checkPattern(place.ratio);
      context.fillRect(
        -place.x * place.ratio,
        -place.y * place.ratio,
        place.viewWidth * place.ratio,
        place.viewHeight * place.ratio,
      );
      context.restore();
    }

    paths.forEach((_, i) => {
      if (painted[i] && seen[i]) fill(context, i, place);
    });
    if (traced) {
      context.strokeStyle = LINE;
      context.lineWidth = LINE_WIDTH / place.scale;
      context.lineJoin = "round";
      lines.forEach((line, i) => {
        const own = outlines.sides[i];
        if (own.some((region) => !painted[region]) && own.some((region) => seen[region])) {
          context.stroke(line);
        }
      });
    } else {
      context.fillStyle = "#fff";
      context.fill(white, "evenodd");
      context.fillStyle = INK;
      context.fill(ink, "evenodd");
    }
    context.restore();
  }

  function refresh(place: Place, painted: boolean[], selected: number) {
    const now = performance.now();
    const sameView =
      last !== null &&
      (Object.keys(place) as (keyof Place)[]).every((key) => place[key] === last!.place[key]);
    if (last && sameView && last.selected === selected) {
      if (last.painted === painted) return true;
      const changed = painted.map((_, i) => i).filter((i) => painted[i] !== last!.painted[i]);
      if (changed.length <= MOST_PATCHES) {
        changed.forEach((i) => redraw(place, painted, selected, boxes[i]));
        last = { ...last, painted };
        return true;
      }
    }
    const moved = last !== null && !sameView && last.selected === selected;
    if (moved && now < last!.next) return false;
    const [wide, tall] = [place.viewWidth * place.ratio, place.viewHeight * place.ratio];
    if (still.width !== Math.round(wide) || still.height !== Math.round(tall)) {
      still.width = Math.round(wide);
      still.height = Math.round(tall);
    } else {
      context.clearRect(0, 0, still.width, still.height);
    }
    redraw(place, painted, selected);
    const done = performance.now();
    last = { place, painted, selected, next: done + REDRAW_MS + (done - now) * 3 };
    return true;
  }

  /** Puts the picture on the screen. Returns whether it is sharp, or needs another go. */
  function draw(place: Place, painted: boolean[], selected: number, pour: Pour | null) {
    const sharp = refresh(place, painted, selected);
    const { ratio, scale } = place;
    const from = last!.place;
    const grown = scale / from.scale;
    screen.save();
    toPicture(screen, place);
    screen.beginPath();
    screen.rect(0, 0, art.width, art.height);
    screen.clip();
    screen.fillStyle = "#fff";
    screen.fillRect(0, 0, art.width, art.height);
    screen.setTransform(1, 0, 0, 1, 0, 0);
    screen.drawImage(
      still,
      (place.x - from.x * grown) * ratio,
      (place.y - from.y * grown) * ratio,
      still.width * grown,
      still.height * grown,
    );
    if (pour) {
      toPicture(screen, place);
      screen.beginPath();
      screen.arc(pour.x, pour.y, pour.reach, 0, Math.PI * 2);
      screen.clip();
      fill(screen, pour.region, place);
      if (!traced) {
        screen.clip(paths[pour.region], "evenodd");
        screen.fillStyle = "#fff";
        screen.fill(white, "evenodd");
        screen.fillStyle = INK;
        screen.fill(ink, "evenodd");
      }
    }
    screen.restore();
    return sharp;
  }

  function regionAt(x: number, y: number) {
    for (let i = 0; i < boxes.length; i++) {
      const [left, top, right, bottom] = boxes[i];
      if (x < left || x > right || y < top || y > bottom) continue;
      if (isInside(outlines.regions[i], x, y)) return i;
    }
    return -1;
  }

  /** How far paint has to spread from a point to fill a shape. */
  function reachOf(region: number, x: number, y: number) {
    const [left, top, right, bottom] = boxes[region];
    return Math.hypot(Math.max(x - left, right - x), Math.max(y - top, bottom - y));
  }

  return { draw, regionAt, reachOf };
}
