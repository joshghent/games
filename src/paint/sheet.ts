import data from "./sheets.json";

/** The roomiest spot for the number, then x, y and radius of any repeats in a wide area. */
export type Region = [colour: number, x: number, y: number, radius: number, ...repeats: number[]];

export interface Painting {
  id: string;
  title: string;
  width: number;
  height: number;
  colours: string[];
  regions: Region[];
}

const SHEETS = data as unknown as { gallery: Painting[]; daily: Painting[] };
export const GALLERY = SHEETS.gallery;
export const DAILY = SHEETS.daily;

/** In sheet data 0 is an ink line, 1 is printed white and the first region is 2. */
export const FIRST_REGION = 2;

/** Reads the rows written by pack() in tools/build_paint.py. */
export function unpackRows(buffer: ArrayBuffer, width: number, height: number) {
  const bytes = new Uint8Array(buffer);
  const sheet = new Uint8Array(width * height);
  let at = 0;
  let values: number[] = [];
  let starts: number[] = [];
  const varint = () => {
    let value = 0;
    let shift = 0;
    let byte;
    do {
      byte = bytes[at++];
      value |= (byte & 127) << shift;
      shift += 7;
    } while (byte > 127);
    return value;
  };
  for (let y = 0; y < height; y++) {
    if (at >= bytes.length) throw new Error(`picture data stops at row ${y} of ${height}`);
    const count = varint();
    if (count === 0) {
      starts = starts.map((start, i) => (i === 0 ? 0 : start + ((bytes[at++] << 24) >> 24)));
    } else {
      values = [];
      starts = [];
      let x = 0;
      for (let i = 0; i < count; i++) {
        values.push(bytes[at++]);
        starts.push(x);
        x += varint();
      }
      if (x !== width) throw new Error(`row ${y} has ${x} pixels, expected ${width}`);
    }
    for (let i = 0; i < values.length; i++) {
      const end = i + 1 < starts.length ? starts[i + 1] : width;
      sheet.fill(values[i], y * width + starts[i], y * width + end);
    }
  }
  return sheet;
}

export function colourProgress(painting: Painting, painted: boolean[], colour: number) {
  let total = 0;
  let done = 0;
  painting.regions.forEach(([c], i) => {
    if (c !== colour) return;
    total++;
    if (painted[i]) done++;
  });
  return { done, total };
}

export const colourDone = (painting: Painting, painted: boolean[], colour: number) => {
  const { done, total } = colourProgress(painting, painted, colour);
  return done === total;
};

export const isDone = (painting: Painting, painted: boolean[]) =>
  painting.regions.every((_, i) => painted[i]);

export function biggestLeft(painting: Painting, painted: boolean[], colour: number) {
  let best = -1;
  painting.regions.forEach(([c, , , radius], i) => {
    if (c !== colour || painted[i]) return;
    if (best < 0 || radius > painting.regions[best][3]) best = i;
  });
  return best;
}

export function nextColour(painting: Painting, painted: boolean[], after = -1) {
  for (let step = 1; step <= painting.colours.length; step++) {
    const colour = (after + step) % painting.colours.length;
    if (!colourDone(painting, painted, colour)) return colour;
  }
  return -1;
}
