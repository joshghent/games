import { PICTURES, THEMES, allIds, finishedIds, saveKey, thumbUrl } from "./pictures";
import { addPhoto, photoIds } from "./photos";
import { load } from "../storage";

function tiles(ids: string[]) {
  const finished = finishedIds();
  return ids
    .map(
      (id) =>
        `<a class="picture" href="#jigsaw/${id}"><img data-thumb="${id}" alt="">${
          finished.indexOf(id) >= 0 ? '<span class="tick">✓</span>' : ""
        }</a>`,
    )
    .join("");
}

export function mountPictureList(root: HTMLElement, goHome: () => void): () => void {
  const started = allIds()
    .filter((id) => localStorage.getItem(saveKey(id)) !== null)
    .sort(
      (a, b) =>
        load<{ updated: number }>(saveKey(b), { updated: 0 }).updated -
        load<{ updated: number }>(saveKey(a), { updated: 0 }).updated,
    );

  root.innerHTML = `
    <div class="bar"><button data-action="home">‹ Home</button><h1>Jigsaw</h1></div>
    <main class="pictures">
      ${started.length ? `<h2>Carry on</h2>${tiles(started)}` : ""}
      <h2>My photos</h2>
      <label class="picture add">+ Add a photo<input type="file" accept="image/*"></label>
      ${tiles(photoIds())}
      ${THEMES.map(
        ([theme, title]) =>
          `<h2>${title}</h2>${tiles(PICTURES.filter((p) => p.theme === theme).map((p) => p.id))}`,
      ).join("")}
    </main>`;

  for (const image of Array.from(root.querySelectorAll<HTMLImageElement>("[data-thumb]"))) {
    thumbUrl(image.dataset.thumb!).then((url) => {
      image.src = url;
    });
  }

  root.querySelector(".bar")!.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).dataset.action === "home") goHome();
  });

  const input = root.querySelector("input") as HTMLInputElement;
  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (!file) return;
    input.parentElement!.firstChild!.textContent = "Adding…";
    addPhoto(file).then((id) => {
      location.hash = "#jigsaw/" + id;
    });
  });

  return () => {};
}
