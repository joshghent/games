import { dailyFor, dayKey, dayName, streak } from "./daily";
import { dailyId, finishedDays, finishedPictures, savedProgress } from "./progress";
import { GALLERY, LEVELS, levelOf, pictureUrl, shareDone, type Painting } from "./sheet";

/** Only the hardest pictures have enough colours to be worth counting. */
const MANY_COLOURS = 40;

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
    const share = saved ? shareDone(painting, saved.painted) : 0;
    return `<a class="painting${done ? " done" : saved ? " started" : ""}" href="#paint/${painting.id}" aria-label="${painting.title}">
        <img src="${pictureUrl(painting)}" alt="" />
        <span class="name">${painting.title}${painting.artist ? `<small>${painting.artist}</small>` : ""}${painting.colours.length > MANY_COLOURS ? `<small><b>${painting.colours.length} colours</b></small>` : ""}</span>
        ${done ? '<span class="tick">✓</span>' : ""}
        ${saved ? `<span class="progress"><span style="width:${Math.round(share * 100)}%"></span></span>` : ""}
      </a>`;
  };

  const levels = LEVELS.map((name, level) => {
    const own = GALLERY.filter((painting) => levelOf(painting) === level);
    return `<h2 class="level" data-level="${level}">${name} <span>${"★".repeat(level + 1)}</span></h2>
      <div class="gallery">${own.map(tile).join("")}</div>`;
  });

  root.innerHTML = `
    <div class="bar"><button data-action="home">‹ Home</button><h1>Paint by Numbers</h1></div>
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
          <p class="level">${LEVELS[levelOf(dailyFor(today))]} <span>${"★".repeat(levelOf(dailyFor(today)) + 1)}</span></p>
          <a class="big-button" href="#daily/${today}">${todayDone ? "Look" : "Paint"}</a>
          <a class="big-button" href="#daily">Calendar</a>
        </div>
      </div>
      ${started.length ? `<h2>Carry on</h2><div class="gallery">${started.map(tile).join("")}</div>` : ""}
      <div class="levels">${LEVELS.map((name, level) => `<button data-to="${level}">${name}</button>`).join("")}</div>
      ${levels.join("")}
    </main>`;
  root.querySelector(".bar")!.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).dataset.action === "home") goHome();
  });
  root.querySelector(".levels")!.addEventListener("click", (event) => {
    const to = (event.target as HTMLElement).dataset.to;
    if (to) root.querySelector(`[data-level="${to}"]`)!.scrollIntoView({ behavior: "smooth" });
  });
  return () => {};
}
