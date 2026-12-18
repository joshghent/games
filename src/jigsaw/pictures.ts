import list from "./pictures.json";
import { getPhoto, getThumb, photoIds } from "./photos";
import { load } from "../storage";

export interface Picture {
  id: string;
  title: string;
  theme: string;
}

export const THEMES: [string, string][] = [
  ["flowers", "Flowers & Gardens"],
  ["seaside", "Seaside"],
  ["animals", "Animals"],
  ["countryside", "Countryside"],
  ["towns", "Towns & Villages"],
];

export const PICTURES: Picture[] = list;

const isPhoto = (id: string) => id.indexOf("photo-") === 0;

export const pictureUrl = (id: string) =>
  isPhoto(id) ? getPhoto(id) : Promise.resolve(`pictures/${id}.jpg`);

export const thumbUrl = (id: string) =>
  isPhoto(id) ? getThumb(id) : Promise.resolve(`pictures/thumbs/${id}.jpg`);

export const allIds = () => photoIds().concat(PICTURES.map((picture) => picture.id));

export const saveKey = (id: string) => "jigsaw:" + id;

export const finishedIds = () => load<string[]>("jigsawFinished", []);
