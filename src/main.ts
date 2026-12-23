import "./style.css";
import { mountSolitaire } from "./solitaire/view";
import { mountPictureList } from "./jigsaw/list";
import { mountJigsaw } from "./jigsaw/play";
import { mountCalendar } from "./paint/calendar";
import { mountPaintList } from "./paint/list";
import { mountDailyPaint, mountGalleryPaint } from "./paint/view";
import { mountWords } from "./words/view";
import { mountToss } from "./toss/view";
import { mountFly } from "./fly/view";
import { FIRST, FLAG, WORLD_TOPICS } from "./quiz/questions";
import { TOP_TENS } from "./quiz/topten";
import { mountTopTen } from "./quiz/toptenView";
import { mountQuiz } from "./quiz/view";
import { mountWorld } from "./quiz/world";
import { VOCABULARY } from "./vocab/quiz";
import { mountLesson, mountVocab } from "./vocab/view";
import { PHOTOS } from "./years/game";
import { mountYears } from "./years/view";
import { mountHome } from "./home/view";
import { playTone, wakeSound } from "./sound";
import { useTheme } from "./theme";

const app = document.getElementById("app")!;
let unmount = () => {};

const iosApp = (navigator as unknown as { standalone?: boolean }).standalone === true;
document.documentElement.classList.toggle("ios-app", iosApp);

const goHome = () => {
  location.hash = "";
};
const goToPictures = () => {
  location.hash = "#jigsaw";
};
const goToWorld = () => {
  location.hash = "#world";
};
const goToVocab = () => {
  location.hash = "#vocab";
};
const goToPaintings = () => {
  location.hash = "#paint";
};
const goToCalendar = () => {
  location.hash = "#daily";
};

function route() {
  unmount();
  unmount = () => {};
  const hash = location.hash;
  useTheme(hash);
  const topic = WORLD_TOPICS.filter(({ id }) => hash === "#world/" + id)[0];
  const topTen = TOP_TENS.filter(({ id }) => hash === "#topten/" + id)[0];
  if (hash === "#solitaire") {
    unmount = mountSolitaire(app, goHome);
  } else if (hash === "#jigsaw") {
    unmount = mountPictureList(app, goHome);
  } else if (hash.indexOf("#jigsaw/") === 0) {
    unmount = mountJigsaw(app, hash.slice(8), goToPictures, goHome);
  } else if (hash === "#fly") {
    unmount = mountFly(app, goHome);
  } else if (hash === "#toss") {
    unmount = mountToss(app, goHome);
  } else if (hash === "#words") {
    unmount = mountWords(app, goHome);
  } else if (hash === "#paint") {
    unmount = mountPaintList(app, goHome);
  } else if (hash.indexOf("#paint/") === 0) {
    unmount = mountGalleryPaint(app, hash.slice(7), goToPaintings, goHome);
  } else if (hash === "#daily") {
    unmount = mountCalendar(app, goToPaintings);
  } else if (hash.indexOf("#daily/") === 0) {
    unmount = mountDailyPaint(app, hash.slice(7), goToCalendar, goHome);
  } else if (hash === "#first") {
    unmount = mountQuiz(app, FIRST, "Home", goHome);
  } else if (hash === "#vocab") {
    unmount = mountVocab(app, goHome);
  } else if (hash === "#vocab/learn") {
    unmount = mountLesson(app, goToVocab);
  } else if (hash === "#vocab/quiz") {
    unmount = mountQuiz(app, VOCABULARY, "Back", goToVocab);
  } else if (hash === "#years" && PHOTOS.length) {
    unmount = mountYears(app, goHome);
  } else if (hash === "#flags") {
    unmount = mountQuiz(app, FLAG, "Home", goHome);
  } else if (topic) {
    unmount = mountQuiz(app, topic, "Back", goToWorld);
  } else if (topTen) {
    unmount = mountTopTen(app, topTen, goToWorld);
  } else if (hash === "#world") {
    unmount = mountWorld(app, goHome);
  } else {
    unmount = mountHome(app);
  }
}

/** Every button clicks and bounces, unless it makes its own sound. */
function pressed(event: Event) {
  const target = event.target as HTMLElement;
  const button = target.closest && target.closest<HTMLElement>("button, a");
  if (!button) return;
  if (button.dataset.sound !== "none") playTone("tap");
  button.classList.remove("pressed");
  void button.offsetWidth;
  button.classList.add("pressed");
}

function showProblem() {
  app.innerHTML = `
    <main class="home">
      <h1>Something went wrong</h1>
      <button class="big-button" onclick="location.reload()">Start again</button>
    </main>`;
}

function watchForUpdates() {
  let controlled = Boolean(navigator.serviceWorker.controller);
  let updated = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (controlled) updated = true;
    controlled = true;
  });
  navigator.serviceWorker.register("sw.js").then((registration) => {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;
      if (updated) location.reload();
      else registration.update();
    });
  });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
}

window.addEventListener("error", showProblem);
window.addEventListener("unhandledrejection", showProblem);
document.addEventListener("touchend", wakeSound);
document.addEventListener("click", wakeSound);
document.addEventListener("click", pressed);
// Safari only shows :active styles on a page that listens for touches.
document.addEventListener("touchstart", () => {}, { passive: true });
window.addEventListener("hashchange", route);
if (import.meta.env.PROD && "serviceWorker" in navigator) watchForUpdates();
route();
