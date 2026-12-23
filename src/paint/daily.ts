import { DAILY, type Painting } from "./sheet";

export const FIRST_DAY = "2026-12-01";
const DAY_MS = 86400000;

const pad = (value: number) => (value < 10 ? "0" : "") + value;

/** The player's own calendar day, such as 2026-12-23. */
export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const utc = (key: string) => {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
};

const isDay = (key: string) =>
  /^\d{4}-\d\d-\d\d$/.test(key) && new Date(utc(key)).toISOString().slice(0, 10) === key;

const dayBefore = (key: string) => new Date(utc(key) - DAY_MS).toISOString().slice(0, 10);

export const isOpen = (key: string, today: string) =>
  isDay(key) && key >= FIRST_DAY && key <= today;

export function dailyFor(key: string): Painting {
  const day = Math.round((utc(key) - utc(FIRST_DAY)) / DAY_MS);
  return DAILY[((day % DAILY.length) + DAILY.length) % DAILY.length];
}

/** Days in a row up to today. Today only counts once it is painted. */
export function streak(done: string[], today: string) {
  let day = done.indexOf(today) >= 0 ? today : dayBefore(today);
  let count = 0;
  while (done.indexOf(day) >= 0) {
    count++;
    day = dayBefore(day);
  }
  return count;
}

/** The days of a month in weeks that start on Monday, with null for the gaps. */
export function monthDays(month: string): (string | null)[] {
  const [year, number] = month.split("-").map(Number);
  const gap = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const days: (string | null)[] = [];
  for (let i = 0; i < gap; i++) days.push(null);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  for (let day = 1; day <= length; day++) days.push(`${month}-${pad(day)}`);
  return days;
}

export function moveMonth(month: string, step: number) {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + step, 1)).toISOString().slice(0, 7);
}

const inWords = (key: string, options: Intl.DateTimeFormatOptions) =>
  new Date(utc(key)).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });

export const dayName = (key: string) =>
  inWords(key, { weekday: "long", day: "numeric", month: "long" });

export const monthName = (month: string) =>
  inWords(month + "-01", { month: "long", year: "numeric" });
