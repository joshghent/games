import data from "./photos.json";
import { shuffle } from "../quiz/questions";

export interface Photo {
  id: string;
  year: number;
  title: string;
  credit: string;
}

export const PHOTOS: Photo[] = data;
export const ROUND = 5;
export const FIRST_YEAR = 1840;
export const LAST_YEAR = 2020;
export const FULL_MARKS = 1000;
const LOST_PER_YEAR = 25;

/** A thousand points for the exact year, losing 25 for each year out. */
export const pointsFor = (guess: number, year: number) =>
  Math.max(0, FULL_MARKS - LOST_PER_YEAR * Math.abs(guess - year));

/** Photos seen least recently come round first. */
export function pickRound(
  seen: string[],
  photos: Photo[] = PHOTOS,
  random: () => number = Math.random,
): Photo[] {
  return shuffle(photos, random)
    .sort((a, b) => seen.indexOf(a.id) - seen.indexOf(b.id))
    .slice(0, ROUND);
}

export function verdict(guess: number, year: number): string {
  const out = Math.abs(guess - year);
  if (!out) return "Spot on!";
  return `${out} ${out === 1 ? "year" : "years"} too ${guess < year ? "early" : "late"}`;
}
