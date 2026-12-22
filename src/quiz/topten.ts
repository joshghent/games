import { COUNTRIES, bigNumber, shuffle, type Country } from "./questions";

export interface TopTen {
  id: string;
  title: string;
  prompt: string;
  region?: string;
  measure: "people" | "area";
}

export interface Tile {
  name: string;
  rank: number;
  value: string;
}

export const PLACES = 10;
export const LIVES = 3;
const DECOYS = 8;
// A country this close to tenth place could overtake it by next year.
const CLOSE_CALL = 0.95;

export const TOP_TENS: TopTen[] = [
  {
    id: "people",
    title: "Most people",
    prompt: "the 10 countries with the most people",
    measure: "people",
  },
  {
    id: "area",
    title: "Most land",
    prompt: "the 10 largest countries by area",
    measure: "area",
  },
  {
    id: "people-europe",
    title: "Most people in Europe",
    prompt: "the 10 European countries with the most people",
    region: "Europe",
    measure: "people",
  },
  {
    id: "people-africa",
    title: "Most people in Africa",
    prompt: "the 10 African countries with the most people",
    region: "Africa",
    measure: "people",
  },
  {
    id: "people-asia",
    title: "Most people in Asia",
    prompt: "the 10 Asian countries with the most people",
    region: "Asia",
    measure: "people",
  },
  {
    id: "people-americas",
    title: "Most people in the Americas",
    prompt: "the 10 countries in the Americas with the most people",
    region: "Americas",
    measure: "people",
  },
];

/** The ten right answers and eight wrong ones, in name order. Wrong ones have rank 0. */
export function tilesFor(list: TopTen, random: () => number = Math.random): Tile[] {
  const size = (country: Country) => country[list.measure]!;
  const ranked = COUNTRIES.filter(
    (country) =>
      country[list.measure] && country.tier < 2 && (!list.region || country.region === list.region),
  ).sort((a, b) => size(b) - size(a));
  const cutOff = size(ranked[PLACES - 1]) * CLOSE_CALL;
  const decoys = ranked.slice(PLACES).filter((country) => size(country) < cutOff);
  const tile = (country: Country, rank: number): Tile => ({
    name: country.name,
    rank,
    value: bigNumber(size(country)) + (list.measure === "area" ? " km²" : ""),
  });
  return ranked
    .slice(0, PLACES)
    .map((country, i) => tile(country, i + 1))
    .concat(
      shuffle(decoys.slice(0, DECOYS * 2), random)
        .slice(0, DECOYS)
        .map((country) => tile(country, 0)),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}
