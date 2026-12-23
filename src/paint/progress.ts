import { load, save } from "../storage";

export interface Saved {
  painted: number[];
  updated: number;
  /** Missing from pictures begun before the app kept time. */
  time?: PaintTime;
}

export interface PaintTime {
  ms: number;
  /** Some of the picture was painted before the app kept time, so it took longer than this. */
  partial?: boolean;
}

const GALLERY_DONE = "paintFinished";
const DAILY_DONE = "dailyFinished";
const TIMES = "paintTimes";

const saveKey = (id: string) => "paintSheet:" + id;

export const dailyId = (day: string) => "daily:" + day;
export const savedProgress = (id: string) => load<Saved | null>(saveKey(id), null);
export const forget = (id: string) => localStorage.removeItem(saveKey(id));

export function saveProgress(id: string, painted: boolean[], time: PaintTime) {
  const list: number[] = [];
  painted.forEach((done, i) => done && list.push(i));
  save(saveKey(id), { painted: list, updated: Date.now(), time });
}

const paintTimes = () => load<Record<string, PaintTime | undefined>>(TIMES, {});
export const paintTime = (id: string) => paintTimes()[id];
export const savePaintTime = (id: string, time: PaintTime) =>
  save(TIMES, { ...paintTimes(), [id]: time });

export const finishedPictures = () => load<string[]>(GALLERY_DONE, []);
export const finishedDays = () => load<string[]>(DAILY_DONE, []);

function addTo(key: string, value: string) {
  const list = load<string[]>(key, []);
  if (list.indexOf(value) < 0) save(key, list.concat(value));
}

export const finishPicture = (id: string) => addTo(GALLERY_DONE, id);
export const finishDay = (day: string) => addTo(DAILY_DONE, day);
