import { load, save } from "../storage";

const LIST_KEY = "jigsawPhotos";
const LONG_SIDE = 1600;
const THUMB_SIDE = 320;

let database: Promise<IDBDatabase> | null = null;

function open() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open("games", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("photos");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return database;
}

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest) {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const request = action(db.transaction("photos", mode).objectStore("photos"));
        request.onsuccess = () => resolve(request.result as T);
        request.onerror = () => reject(request.error);
      }),
  );
}

export const photoIds = () => load<string[]>(LIST_KEY, []);

export const getPhoto = (id: string) => run<string>("readonly", (store) => store.get(id));

export const getThumb = (id: string) =>
  run<string>("readonly", (store) => store.get(id + ":thumb"));

function shrink(image: HTMLImageElement, longSide: number) {
  const scale = Math.min(1, longSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

function readImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => reject(new Error("could not read photo"));
    image.src = url;
  });
}

export function addPhoto(file: File) {
  const id = "photo-" + Date.now();
  return readImage(file)
    .then((image) =>
      run("readwrite", (store) => store.put(shrink(image, LONG_SIDE), id)).then(() =>
        run("readwrite", (store) => store.put(shrink(image, THUMB_SIDE), id + ":thumb")),
      ),
    )
    .then(() => {
      save(LIST_KEY, [id].concat(photoIds()));
      return id;
    });
}
