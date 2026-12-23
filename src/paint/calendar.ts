import {
  FIRST_DAY,
  dailyFor,
  dayKey,
  dayName,
  isOpen,
  monthDays,
  monthName,
  moveMonth,
  streak,
} from "./daily";
import { pictureUrl } from "./sheet";
import { dailyId, finishedDays, savedProgress } from "./progress";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
let lastMonth = "";

export function mountCalendar(root: HTMLElement, goBack: () => void): () => void {
  const today = dayKey(new Date());
  const done = finishedDays();
  const row = streak(done, today);
  const thisMonth = today.slice(0, 7);
  let month = lastMonth || thisMonth;

  root.innerHTML = `
    <div class="bar"><button data-action="back">‹ Back</button></div>
    <main class="pictures calendar">
      <h2>Daily pictures</h2>
      <p>${row ? `🔥 ${row} ${row === 1 ? "day" : "days"} in a row` : "Paint today’s picture to start a run."}</p>
      <div class="month">
        <button data-step="-1" aria-label="Month before">‹</button>
        <h3></h3>
        <button data-step="1" aria-label="Month after">›</button>
      </div>
      <div class="days"></div>
      ${done.indexOf(today) < 0 ? `<a class="big-button" href="#daily/${today}">Paint today’s picture</a>` : ""}
    </main>`;
  const heading = root.querySelector("h3") as HTMLElement;
  const grid = root.querySelector(".days") as HTMLElement;
  const steps = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-step]"));

  function dayCell(day: string | null) {
    if (!day) return "<span></span>";
    const number = Number(day.slice(8));
    if (!isOpen(day, today)) return `<span class="day shut">${number}</span>`;
    const finished = done.indexOf(day) >= 0;
    const painting = dailyFor(day);
    const saved = savedProgress(dailyId(day));
    const share = saved ? Math.round((saved.painted.length / painting.regions.length) * 100) : 0;
    const state = finished ? ", finished" : saved ? `, ${share}% painted` : "";
    return `<a class="day${finished ? " done" : ""}${day === today ? " today" : ""}" href="#daily/${day}" aria-label="${dayName(day)}${state}">
        ${finished ? `<img src="${pictureUrl(painting)}" alt="" />` : ""}
        <b>${number}</b>
        ${saved && !finished ? `<i style="width:${share}%"></i>` : ""}
      </a>`;
  }

  function show() {
    lastMonth = month;
    heading.textContent = monthName(month);
    steps[0].disabled = month <= FIRST_DAY.slice(0, 7);
    steps[1].disabled = month >= thisMonth;
    grid.innerHTML =
      WEEKDAYS.map((name) => `<small>${name}</small>`).join("") +
      monthDays(month).map(dayCell).join("");
  }

  root.querySelector(".bar")!.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).dataset.action === "back") goBack();
  });
  root.querySelector(".month")!.addEventListener("click", (event) => {
    const step = Number((event.target as HTMLElement).dataset.step);
    if (!step) return;
    month = moveMonth(month, step);
    show();
  });
  show();
  return () => {};
}
