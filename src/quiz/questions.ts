import countryData from "./countries.json";
import languageData from "./languages.json";
import { EVENTS, yearText, type HistoricEvent } from "./events";
import { RELIGION_NAMES, religionOf } from "./religions";

export interface Country {
  id: string;
  name: string;
  region: string;
  tier: number;
  capital: string | null;
  people: number | null;
  area: number | null;
  flag: boolean;
}

export interface Choice {
  text: string;
  stamp?: string;
}

export interface Question {
  prompt: string;
  flag?: string;
  passage?: string;
  choices: Choice[];
  answer: number;
  note?: string;
  onMiss?: () => void;
}

type Random = () => number;
export type Deck = (streak: number) => Question | null;

export interface Topic {
  id: string;
  title: string;
  rule: string;
  seconds?: number;
  makeDeck: (random: Random) => Deck;
}

export const COUNTRIES: Country[] = countryData;
export const LANGUAGES = languageData.languages;

const CHOICES = 4;
const TIER_SPREAD = 1.5;
const EASY_STREAK = 5;
const SAME_FLAGS = [
  ["td", "ro"],
  ["id", "mc"],
];
const TOO_CLOSE_LANGUAGES = [["Spanish", "Catalan"]];

const paired = (pairs: string[][], a: string, b: string) =>
  a !== b && pairs.some((pair) => pair.indexOf(a) >= 0 && pair.indexOf(b) >= 0);

export function shuffle<T>(items: T[], random: Random): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const pick = <T>(items: T[], random: Random) => items[Math.floor(random() * items.length)];

export function easiestFirst<T extends { tier: number }>(items: T[], random: Random): T[] {
  return items
    .map((item) => ({ item, order: item.tier + random() * TIER_SPREAD }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
}

export function ask(
  question: Omit<Question, "choices" | "answer">,
  right: string,
  wrong: string[],
  random: Random,
): Question {
  const texts = shuffle([right].concat(wrong.slice(0, CHOICES - 1)), random);
  return { ...question, choices: texts.map((text) => ({ text })), answer: texts.indexOf(right) };
}

/** Moves the right answer if it was in the same place for the last two questions. */
export function varySpot(question: Question, spots: number[], random: Random): Question {
  const { choices, answer } = question;
  const [last, before] = spots.slice(-2);
  if (choices.length < CHOICES || answer !== last || answer !== before) return question;
  const spot = (answer + 1 + Math.floor(random() * (choices.length - 1))) % choices.length;
  const moved = choices.slice();
  [moved[answer], moved[spot]] = [moved[spot], moved[answer]];
  return { ...question, choices: moved, answer: spot };
}

/** Look-alikes come first once the easy questions are over. */
export const closest = <T>(near: T[], all: T[], streak: number) =>
  (streak < EASY_STREAK ? all : near.concat(all.filter((item) => near.indexOf(item) < 0))).slice(
    0,
    CHOICES - 1,
  );

/** Wrong answers: any country early on, then neighbours from the same part of the world. */
function rivals(country: Country, pool: Country[], streak: number, random: Random): Country[] {
  const others = shuffle(
    pool.filter((other) => other !== country),
    random,
  );
  const known = others.filter((other) => other.tier <= Math.max(1, country.tier));
  const near = known.filter((other) => other.region === country.region);
  return closest(near, known, streak);
}

function countryDeck(
  pool: Country[],
  random: Random,
  build: (country: Country, streak: number) => Question,
): Deck {
  const queue = easiestFirst(pool, random);
  return (streak) => {
    const country = queue.shift();
    return country ? build(country, streak) : null;
  };
}

function flagDeck(random: Random): Deck {
  const pool = COUNTRIES.filter((country) => country.flag);
  return countryDeck(pool, random, (country, streak) => {
    const fair = pool.filter((other) => !paired(SAME_FLAGS, country.id, other.id));
    const wrong = rivals(country, fair, streak, random).map((other) => other.name);
    return ask({ prompt: "Whose flag is this?", flag: country.id }, country.name, wrong, random);
  });
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const givesItselfAway = (name: string, capital: string) =>
  plain(capital).indexOf(plain(name)) >= 0 || plain(name).indexOf(plain(capital)) >= 0;

/** Mexico City and Djibouti are too easy. */
export const capitalPool = COUNTRIES.filter(
  ({ name, capital }) => capital && !givesItselfAway(name, capital),
);

function capitalDeck(random: Random): Deck {
  return countryDeck(capitalPool, random, (country, streak) => {
    const wrong = rivals(country, capitalPool, streak, random).map((other) => other.capital!);
    return ask(
      { prompt: `What is the capital of ${country.name}?` },
      country.capital!,
      wrong,
      random,
    );
  });
}

function religionDeck(random: Random): Deck {
  const pool = COUNTRIES.filter((country) => religionOf(country.id));
  return countryDeck(pool, random, (country) => {
    const right = religionOf(country.id);
    const wrong = shuffle(
      RELIGION_NAMES.filter((name) => name !== right),
      random,
    );
    return ask({ prompt: `What is the main religion in ${country.name}?` }, right, wrong, random);
  });
}

function languageDeck(random: Random): Deck {
  const queue = easiestFirst(LANGUAGES, random);
  return (streak) => {
    const language = queue.shift();
    if (!language) return null;
    const sample = Math.floor(random() * language.samples.length);
    const others = shuffle(
      LANGUAGES.filter(
        (other) =>
          other !== language &&
          other.tier <= Math.max(1, language.tier) &&
          !paired(TOO_CLOSE_LANGUAGES, language.name, other.name),
      ),
      random,
    );
    const near = others.filter((other) => other.group === language.group);
    const wrong = closest(near, others, streak).map((other) => other.name);
    return ask(
      {
        prompt: "What language is this?",
        passage: language.samples[sample],
        note: `“${languageData.english[sample]}”`,
      },
      language.name,
      wrong,
      random,
    );
  };
}

export function bigNumber(value: number): string {
  if (value >= 1e9) return (value / 1e9).toFixed(2) + " billion";
  if (value >= 1e7) return Math.round(value / 1e6) + " million";
  if (value >= 1e6) return (value / 1e6).toFixed(1) + " million";
  if (value >= 1e4) return Math.round(value / 1e3) + ",000";
  return value.toLocaleString("en-GB");
}

function biggestDeck(random: Random): Deck {
  const pool = COUNTRIES.filter((country) => country.people && country.area && country.tier < 2);
  return (streak) => {
    const byPeople = random() < 0.6;
    const size = (country: Country) => (byPeople ? country.people! : country.area!);
    const gap = streak < EASY_STREAK ? 1.8 : 1.2;
    let four: Country[];
    let ranked: Country[];
    do {
      four = shuffle(pool, random).slice(0, CHOICES);
      ranked = four.slice().sort((a, b) => size(b) - size(a));
    } while (size(ranked[0]) < size(ranked[1]) * gap);
    return {
      prompt: byPeople ? "Which has the most people?" : "Which covers the most land?",
      choices: four.map((country) => ({
        text: country.name,
        stamp: bigNumber(size(country)) + (byPeople ? "" : " km²"),
      })),
      answer: four.indexOf(ranked[0]),
    };
  };
}

/** The gap in years between two events, tightening as the run goes on. */
export function gapFor(streak: number): [number, number] {
  if (streak < 3) return [60, 1000];
  if (streak < 8) return [20, 150];
  if (streak < 15) return [8, 50];
  return [2, 20];
}

function firstDeck(random: Random): Deck {
  let unused = shuffle(EVENTS, random);
  return (streak) => {
    const [least, most] = gapFor(streak);
    let one: HistoricEvent | undefined;
    let two: HistoricEvent | undefined;
    for (const event of unused) {
      const partners = unused.filter((other) => {
        const gap = Math.abs(other.year - event.year);
        return gap >= least && gap <= most;
      });
      if (partners.length) {
        one = event;
        two = pick(partners, random);
        break;
      }
    }
    if (!one || !two) return null;
    const pair = shuffle([one, two], random);
    unused = unused.filter((event) => pair.indexOf(event) < 0);
    return {
      prompt: "Which came first?",
      choices: pair.map((event) => ({ text: event.text, stamp: yearText(event.year) })),
      answer: pair[0].year < pair[1].year ? 0 : 1,
    };
  };
}

export const FIRST: Topic = {
  id: "first",
  title: "Which Came First?",
  rule: "Tap the one that happened first.",
  makeDeck: firstDeck,
};

export const FLAG: Topic = {
  id: "flags",
  title: "Guess the Flag",
  rule: "Tap the country the flag belongs to.",
  makeDeck: flagDeck,
};

const SINGLE_TOPICS: Topic[] = [
  {
    id: "capitals",
    title: "Capitals",
    rule: "Tap the capital city.",
    makeDeck: capitalDeck,
  },
  {
    id: "languages",
    title: "Languages",
    rule: "Read the words and tap the language.",
    makeDeck: languageDeck,
  },
  {
    id: "religions",
    title: "Religions",
    rule: "Tap the religion most people belong to.",
    makeDeck: religionDeck,
  },
  {
    id: "biggest",
    title: "Biggest Country",
    rule: "Tap the one with the most people, or the most land.",
    makeDeck: biggestDeck,
  },
];

export const WORLD_TOPICS: Topic[] = [
  {
    id: "mix",
    title: "A Bit of Everything",
    rule: "Flags, capitals, languages, religions and size, all mixed up.",
    makeDeck: (random) => {
      const decks = [FLAG].concat(SINGLE_TOPICS).map((topic) => topic.makeDeck(random));
      const endless = biggestDeck(random);
      return (streak) => pick(decks, random)(streak) || endless(streak);
    },
  },
  ...SINGLE_TOPICS,
];
