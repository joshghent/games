import "./style.css";
import { mountSolitaire } from "./solitaire/view";
import { mountPictureList } from "./jigsaw/list";
import { mountJigsaw } from "./jigsaw/play";
import { mountPaint, mountPaintList } from "./paint/view";
import { mountWords } from "./words/view";
import { mountToss } from "./toss/view";
import { bestScore, mountFly } from "./fly/view";
import { FIRST, FLAG, WORLD_TOPICS } from "./quiz/questions";
import { TOP_TENS } from "./quiz/topten";
import { mountTopTen } from "./quiz/toptenView";
import { bestRun, mountQuiz } from "./quiz/view";
import { mountWorld } from "./quiz/world";
import { VOCABULARY } from "./vocab/quiz";
import { mountLesson, mountVocab, wordsLearned } from "./vocab/view";
import { PHOTOS } from "./years/game";
import { bestYears, mountYears } from "./years/view";
import { load } from "./storage";
import { isSoundOn, setSoundOn, wakeSound } from "./sound";

const app = document.getElementById("app")!;
let unmount = () => {};

const inSafariTab = (navigator as unknown as { standalone?: boolean }).standalone === false;

const soundLabel = () => (isSoundOn() ? "🔊 Sound on" : "🔇 Sound off");

const yearsTile = () => `<a class="tile" href="#years">
        <svg class="tile-icon" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <path d="M22 12h20l4 8H18z" fill="#6b7785" />
          <rect x="6" y="18" width="52" height="36" rx="6" fill="#14233f" />
          <circle cx="32" cy="36" r="13" fill="#fff" />
          <circle cx="32" cy="36" r="9" fill="#3a7bd5" />
          <circle cx="50" cy="25" r="3" fill="#ffd23f" />
        </svg>
        What Year?
        <small>Best: ${bestYears().toLocaleString("en-GB")} points</small>
      </a>`;

function showHome() {
  app.innerHTML = `
    <main class="home">
      <h1>Games</h1>
      ${inSafariTab ? `<p class="install-tip">To keep your games, add this to your home screen: tap <b>Share</b> <span aria-hidden="true">⬆︎</span> then <b>Add to Home Screen</b>.</p>` : ""}
      <a class="tile" href="#solitaire">
        <span class="tile-icon">♠&#xFE0E;<span class="red">♥&#xFE0E;</span></span>
        Solitaire
        <small>Games won: ${load("solitaireWins", 0)}</small>
      </a>
      <a class="tile" href="#jigsaw">
        <svg class="tile-icon" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <path d="M10 22h13a7 7 0 1 1 14 0h13v13a7 7 0 1 1 0 14v5H10z" fill="#e0902b" />
        </svg>
        Jigsaw
        <small>Puzzles finished: ${load("jigsawCount", 0)}</small>
      </a>
      <a class="tile" href="#paint">
        <svg class="tile-icon" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <path d="M32 8C17 8 6 18 6 31c0 12 10 21 22 21 4 0 5-3 3-6-2-3 0-6 4-6h7c9 0 16-5 16-13C58 16 46 8 32 8z" fill="#f2c48d" />
          <circle cx="20" cy="26" r="5" fill="#e5303a" />
          <circle cx="31" cy="18" r="5" fill="#ffd23f" />
          <circle cx="43" cy="21" r="5" fill="#3a7bd5" />
          <circle cx="47" cy="32" r="4" fill="#3fae4a" />
        </svg>
        Paint by Numbers
        <small>Pictures finished: ${load("paintCount", 0)}</small>
      </a>
      <a class="tile" href="#words">
        <svg class="tile-icon" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <rect x="2" y="22" width="11" height="20" rx="2" fill="#3fae4a" />
          <rect x="14.5" y="22" width="11" height="20" rx="2" fill="#f2b134" />
          <rect x="27" y="22" width="11" height="20" rx="2" fill="#6b7785" />
          <rect x="39.5" y="22" width="11" height="20" rx="2" fill="#3fae4a" />
          <rect x="52" y="22" width="11" height="20" rx="2" fill="#6b7785" />
        </svg>
        Five Letters
        <small>Words found: ${load("wordsWon", 0)}</small>
      </a>
      <a class="tile" href="#toss">
        <svg class="tile-icon" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <path d="M16 26h32l-4 32H20z" fill="#3a7bd5" />
          <rect x="14" y="22" width="36" height="6" rx="3" fill="#5aa9e6" />
          <circle cx="40" cy="12" r="8" fill="#fff" stroke="#9aa5b5" stroke-width="2" />
        </svg>
        Bin It
        <small>Level ${load("toss", { level: 0 }).level + 1}</small>
      </a>
      <a class="tile" href="#fly">
        <svg class="tile-icon" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <circle cx="30" cy="34" r="20" fill="#ffd23f" />
          <ellipse cx="22" cy="36" rx="11" ry="6" fill="#f2a91f" />
          <circle cx="38" cy="28" r="6" fill="#fff" />
          <circle cx="40" cy="28" r="3" fill="#1f2a44" />
          <path d="M48 32l12 4-12 5z" fill="#f57f20" />
        </svg>
        Hop Along
        <small>Best: ${bestScore()}</small>
      </a>
      <a class="tile" href="#first">
        <svg class="tile-icon" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <circle cx="32" cy="34" r="24" fill="#c8102e" />
          <circle cx="32" cy="34" r="18" fill="#fff" />
          <path d="M32 22v12l8 6" fill="none" stroke="#14233f" stroke-width="4" stroke-linecap="round" />
          <rect x="27" y="3" width="10" height="7" rx="2" fill="#14233f" />
        </svg>
        Which Came First?
        <small>Best: ${bestRun("first")} in a row</small>
      </a>
      ${PHOTOS.length ? yearsTile() : ""}
      <a class="tile" href="#flags">
        <svg class="tile-icon" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <rect x="10" y="6" width="5" height="54" rx="2.5" fill="#6b7785" />
          <path d="M15 10h41v10H15z" fill="#e5303a" />
          <path d="M15 20h41v10H15z" fill="#ffd23f" />
          <path d="M15 30h41v10H15z" fill="#3fae4a" />
        </svg>
        Guess the Flag
        <small>Best: ${bestRun("flags")} in a row</small>
      </a>
      <a class="tile" href="#world">
        <svg class="tile-icon" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#3a9bd5" />
          <path d="M14 20c6-10 16-10 20-8 2 5-4 7-5 11s-6 3-7 7-7-2-8-10zM36 28c6-4 14-3 18 1 0 10-7 16-11 18-4-3-2-8-5-11s-4-5-2-8zM22 40c5 0 8 4 7 9l-4 6c-6-3-9-10-3-15z" fill="#3fae4a" />
        </svg>
        World Quiz
        <small>Capitals, languages and more</small>
      </a>
      <a class="tile" href="#vocab">
        <svg class="tile-icon" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <path d="M32 16c-6-5-16-6-26-4v38c10-2 20-1 26 4z" fill="#5aa9e6" />
          <path d="M32 16c6-5 16-6 26-4v38c-10-2-20-1-26 4z" fill="#3a7bd5" />
          <path d="M12 22c5-1 10 0 14 2M12 30c5-1 10 0 14 2M38 24c4-2 9-3 14-2M38 32c4-2 9-3 14-2" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" />
        </svg>
        Vocabulary
        <small>Words learned: ${wordsLearned()}</small>
      </a>
      <button class="big-button sound">${soundLabel()}</button>
      <p class="note">No ads. No tracking. Works offline.</p>
    </main>`;
  const button = app.querySelector(".sound") as HTMLButtonElement;
  button.addEventListener("click", () => {
    setSoundOn(!isSoundOn());
    button.textContent = soundLabel();
  });
}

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

function route() {
  unmount();
  unmount = () => {};
  const hash = location.hash;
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
    unmount = mountPaint(app, hash.slice(7), goToPaintings, goHome);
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
    showHome();
  }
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
window.addEventListener("hashchange", route);
if (import.meta.env.PROD && "serviceWorker" in navigator) watchForUpdates();
route();
