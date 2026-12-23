/** Outlines of a picture, as lists of x, y, x, y, in picture units. */
export interface Outlines {
  /** Lines shared by two shapes, or by a shape and the edge of the picture. */
  lines: number[][];
  /** The shapes on either side of each line. */
  sides: number[][];
  /** The closed loops round each shape. */
  regions: number[][][];
  white: number[][];
  ink: number[][];
}

const STEPS = 8;

/** Reads what pack_shapes in tools/vectors.py writes. */
export function readOutlines(buffer: ArrayBuffer): Outlines {
  const bytes = new Uint8Array(buffer);
  let at = 0;
  let penX = 0;
  let penY = 0;
  const number = () => {
    let value = 0;
    let shift = 0;
    let byte;
    do {
      if (at >= bytes.length) throw new Error("picture data stops early");
      byte = bytes[at++];
      value |= (byte & 127) << shift;
      shift += 7;
    } while (byte > 127);
    return value;
  };
  const list = <T>(read: () => T) => {
    const items: T[] = [];
    for (let left = number(); left > 0; left--) items.push(read());
    return items;
  };
  const step = () => {
    const value = number();
    return value & 1 ? -(value + 1) / 2 : value / 2;
  };
  const points = () => {
    const spots: number[] = [];
    for (let left = number(); left > 0; left--) {
      penX += step();
      penY += step();
      spots.push(penX / STEPS, penY / STEPS);
    }
    return spots;
  };

  const lines = list(points);
  const sides = lines.map((): number[] => []);
  const regions = list(() => list(() => list(number))).map((rings, region) =>
    rings.map((ring) => {
      const loop: number[] = [];
      for (const ref of ring) {
        const line = lines[ref >> 1];
        sides[ref >> 1].push(region);
        for (let i = 0; i < line.length; i += 2) {
          const from = ref & 1 ? line.length - 2 - i : i;
          loop.push(line[from], line[from + 1]);
        }
      }
      return loop;
    }),
  );
  return { lines, sides, regions, white: list(points), ink: list(points) };
}

export type Box = [left: number, top: number, right: number, bottom: number];

export function boxOf(loops: number[][]): Box {
  const box: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const loop of loops) {
    for (let i = 0; i < loop.length; i += 2) {
      box[0] = Math.min(box[0], loop[i]);
      box[1] = Math.min(box[1], loop[i + 1]);
      box[2] = Math.max(box[2], loop[i]);
      box[3] = Math.max(box[3], loop[i + 1]);
    }
  }
  return box;
}

/** Whether a point is inside the loops, by counting the edges to its right. */
export function isInside(loops: number[][], x: number, y: number) {
  let inside = false;
  for (const loop of loops) {
    let fromX = loop[loop.length - 2];
    let fromY = loop[loop.length - 1];
    for (let i = 0; i < loop.length; i += 2) {
      const toX = loop[i];
      const toY = loop[i + 1];
      if (fromY > y !== toY > y && x < ((toX - fromX) * (y - fromY)) / (toY - fromY) + fromX) {
        inside = !inside;
      }
      fromX = toX;
      fromY = toY;
    }
  }
  return inside;
}

export function addLoops(path: Path2D, loops: number[][], closed = true) {
  for (const loop of loops) {
    path.moveTo(loop[0], loop[1]);
    for (let i = 2; i < loop.length; i += 2) path.lineTo(loop[i], loop[i + 1]);
    if (closed) path.closePath();
  }
  return path;
}
