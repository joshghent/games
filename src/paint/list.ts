import { dailyFor, dayKey, dayName, streak } from "./daily";
import { dailyId, finishedDays, finishedPictures, savedProgress } from "./progress";
import { GALLERY, type Painting } from "./sheet";

export const pictureUrl = (painting: Painting) => `cartoons/${painting.id}.svg`;

export function mountPaintList(root: HTMLElement, goHome: () => void): () => void {
  const finished = finishedPictures();
  const started = GALLERY.filter((p) => savedProgress(p.id)).sort(
    (a, b) => savedProgress(b.id)!.updated - savedProgress(a.id)!.updated,
  );
  const today = dayKey(new Date());
  const days = finishedDays();
  const todayDone = days.indexOf(today) >= 0;
  const row = streak(days, today);
  const todayText = todayDone
    ? "Finished! Come back tomorrow."
    : savedProgress(dailyId(today))
      ? "Carry on painting"
      : "A new picture every day";

  const tile = (painting: Painting) => {
    const saved = savedProgress(painting.id);
    const done = finished.indexOf(painting.id) >= 0 && !saved;
    const share = saved ? saved.painted.length / painting.regions.length : 0;
    return `<a class="painting${done ? " done" : saved ? " started" : ""}" href="#paint/${painting.id}" aria-label="${painting.title}">
        <img src="${pictureUrl(painting)}" alt="" />
        ${done ? '<span class="tick">✓</span>' : ""}
        ${saved ? `<span class="progress"><span style="width:${Math.round(share * 100)}%"></span></span>` : ""}
      </a>`;
  };

  root.innerHTML = `
    <div class="bar"><button data-action="home">‹ Home</button></div>
    <main class="pictures paintings">
      <div class="todays">
        <a class="painting${todayDone ? " done" : ""}" href="#daily/${today}" aria-label="Today's picture">
          <img src="${pictureUrl(dailyFor(today))}" alt="" />
          ${todayDone ? '<span class="tick">✓</span>' : ""}
        </a>
        <div>
          <h2>Today’s picture</h2>
          <p>${dayName(today)}</p>
          <p>${row > 1 ? `🔥 ${row} days in a row` : todayText}</p>
          <a class="big-button" href="#daily/${today}">${todayDone ? "Look" : "Paint"}</a>
          <a class="big-button" href="#daily">Calendar</a>
        </div>
      </div>
      ${started.length ? `<h2>Carry on</h2><div class="gallery">${started.map(tile).join("")}</div>` : ""}
      <h2>Pictures</h2>
      <div class="gallery">${GALLERY.map(tile).join("")}</div>
    </main>`;
  root.querySelector(".bar")!.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).dataset.action === "home") goHome();
  });
  return () => {};
}
