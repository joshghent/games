import data from "./paintings.json";

export type Region = [colour: number, x: number, y: number, radius: number];

export interface Painting {
  id: string;
  title: string;
  artist: string;
  width: number;
  height: number;
  colours: string[];
  regions: Region[];
}

export const PAINTINGS = data as unknown as Painting[];

export function decodeRuns(buffer: ArrayBuffer, size: number) {
  const runs = new Uint16Array(buffer);
  const regionOf = new Uint16Array(size);
  let at = 0;
  for (let i = 0; i < runs.length; i += 2) {
    regionOf.fill(runs[i], at, at + runs[i + 1]);
    at += runs[i + 1];
  }
  if (at !== size) throw new Error(`painting data has ${at} pixels, expected ${size}`);
  return regionOf;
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
