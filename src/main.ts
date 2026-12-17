import "./style.css";
import { mountSolitaire } from "./solitaire/view";
import { load } from "./storage";
import { isSoundOn, setSoundOn, wakeSound } from "./sound";

const app = document.getElementById("app")!;
let unmount = () => {};

const soundLabel = () => (isSoundOn() ? "🔊 Sound on" : "🔇 Sound off");

function showHome() {
  app.innerHTML = `
    <main class="home">
      <h1>Games</h1>
      <a class="tile" href="#solitaire">
        <span class="tile-icon">♠&#xFE0E;<span class="red">♥&#xFE0E;</span></span>
        Solitaire
        <small>Games won: ${load("solitaireWins", 0)}</small>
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

function route() {
  unmount();
  unmount = () => {};
  if (location.hash === "#solitaire") {
    unmount = mountSolitaire(app, () => {
      location.hash = "";
    });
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
