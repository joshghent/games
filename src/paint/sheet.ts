import traced from "./paintings.json";
import data from "./sheets.json";

/** The roomiest spot for the number, then x, y and radius of any repeats in a wide area. */
export type Region = [colour: number, x: number, y: number, radius: number, ...repeats: number[]];

export interface Painting {
  id: string;
  title: string;
  artist?: string;
  width: number;
  height: number;
  colours: string[];
  regions: Region[];
}

const SHEETS = data as unknown as { gallery: Painting[]; daily: Painting[] };
export const DAILY = SHEETS.daily;

/**
 * Specks too small to tap were folded into the shapes round them. They keep their place in the
 * list, with no radius, so that pictures begun before then still open where they were left.
 */
export const isSpeck = ([, , , radius]: Region) => radius === 0;

export const blankSheet = (painting: Painting) => painting.regions.map(isSpeck);

export const shapeCount = (painting: Painting) =>
  painting.regions.filter((region) => !isSpeck(region)).length;

const FIDDLY = 0.013;

/** How much work a picture is: its shapes, with small ones counting double, and its colours. */
export function effortOf(painting: Painting) {
  const side = Math.max(painting.width, painting.height);
  const shapes = painting.regions.reduce(
    (sum, region) => sum + (isSpeck(region) ? 0 : region[3] / side < FIDDLY ? 2 : 1),
    0,
  );
  return shapes + painting.colours.length;
}

export const LEVELS = ["Easy", "Medium", "Hard", "Expert", "Master"];
const LEVEL_STARTS = [0, 180, 230, 600, 2000];

export function levelOf(painting: Painting) {
  const effort = effortOf(painting);
  return LEVEL_STARTS.filter((start) => effort >= start).length - 1;
}

export const PAINTINGS = (traced as unknown as Painting[]).map((painting) => ({
  ...painting,
  title: painting.title.split(/,? from the series| \(/)[0],
}));

/** Every picture that is not a daily one, from the easiest to the hardest. */
export const GALLERY = SHEETS.gallery
  .concat(PAINTINGS)
  .map((painting) => ({ painting, effort: effortOf(painting) }))
  .sort((a, b) => a.effort - b.effort)
  .map(({ painting }) => painting);

const fileOf = (painting: Painting) => `${painting.artist ? "paintings" : "paint"}/${painting.id}`;
export const pictureUrl = (painting: Painting) => `${fileOf(painting)}.jpg`;
export const outlinesUrl = (painting: Painting) => `${fileOf(painting)}.bin`;

/** How far along every colour is, in one pass, as a picture can have hundreds. */
export function progressOf(painting: Painting, painted: boolean[]) {
  const progress = painting.colours.map(() => ({ done: 0, total: 0 }));
  painting.regions.forEach((region, i) => {
    if (isSpeck(region)) return;
    progress[region[0]].total++;
    if (painted[i]) progress[region[0]].done++;
  });
  return progress;
}

export const colourDone = (painting: Painting, painted: boolean[], colour: number) =>
  painting.regions.every((region, i) => region[0] !== colour || painted[i] || isSpeck(region));

export const isDone = (painting: Painting, painted: boolean[]) =>
  painting.regions.every((region, i) => painted[i] || isSpeck(region));

/** The part of a picture that is painted, from 0 to 1. */
export function shareDone(painting: Painting, painted: number[]) {
  const done = painted.filter((i) => painting.regions[i] && !isSpeck(painting.regions[i])).length;
  return done / shapeCount(painting);
}

export function biggestLeft(painting: Painting, painted: boolean[], colour: number) {
  let best = -1;
  painting.regions.forEach((region, i) => {
    if (region[0] !== colour || painted[i] || isSpeck(region)) return;
    if (best < 0 || region[3] > painting.regions[best][3]) best = i;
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
