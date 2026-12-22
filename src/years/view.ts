import {
  FIRST_YEAR,
  FULL_MARKS,
  LAST_YEAR,
  ROUND,
  pickRound,
  pointsFor,
  verdict,
  type Photo,
} from "./game";
import { load, save } from "../storage";
import { play } from "../sound";

const BEST_KEY = "yearsBest";
const SEEN_KEY = "yearsSeen";
const START_YEAR = 1930;
const GOOD_POINTS = 750;

export const bestYears = () => load(BEST_KEY, 0);
const photoUrl = (photo: Photo) => `photos/${photo.id}.jpg`;
const score = (points: number) => points.toLocaleString("en-GB");

export function mountYears(root: HTMLElement, goHome: () => void): () => void {
  let photos: Photo[] = [];
  let turn = 0;
  let total = 0;
  let guess = START_YEAR;

  root.innerHTML = `
    <div class="quiz years">
      <div class="bar">
        <button data-action="home">‹ Home</button>
        <span class="score"></span>
      </div>
      <div class="photo"><img alt=""></div>
      <div class="dial"></div>
    </div>`;
  const wrapper = root.querySelector(".years") as HTMLElement;
  const scoreText = root.querySelector(".score") as HTMLElement;
  const image = root.querySelector("img") as HTMLImageElement;
  const dial = root.querySelector(".dial") as HTMLElement;

  function showScore() {
    scoreText.textContent = `Photo ${turn + 1} of ${ROUND} · ${score(total)}`;
  }

  function setGuess(year: number) {
    guess = Math.min(LAST_YEAR, Math.max(FIRST_YEAR, year));
    dial.querySelector(".year")!.textContent = String(guess);
    dial.querySelector("input")!.value = String(guess);
  }

  function ask() {
    image.src = photoUrl(photos[turn]);
    showScore();
    dial.innerHTML = `
      <p>What year was this taken?</p>
      <div class="year-row">
        <button class="big-button" data-step="-1" aria-label="One year earlier">−</button>
        <b class="year"></b>
        <button class="big-button" data-step="1" aria-label="One year later">+</button>
      </div>
      <input type="range" min="${FIRST_YEAR}" max="${LAST_YEAR}" step="1" aria-label="Year">
      <div class="ends"><span>${FIRST_YEAR}</span><span>${LAST_YEAR}</span></div>
      <button class="big-button" data-action="guess">Guess</button>`;
    setGuess(START_YEAR);
  }

  function reveal() {
    const photo = photos[turn];
    const points = pointsFor(guess, photo.year);
    const last = turn === ROUND - 1;
    total += points;
    showScore();
    play(points >= GOOD_POINTS ? "foundation_up" : "bump");
    save(
      SEEN_KEY,
      load<string[]>(SEEN_KEY, [])
        .filter((id) => id !== photo.id)
        .concat(photo.id),
    );
    dial.innerHTML = `
      <b class="stamp">${photo.year}</b>
      <p class="caption">${photo.title}</p>
      <p>You said ${guess}. <b>${verdict(guess, photo.year)}</b></p>
      <p class="points">+${score(points)} points</p>
      <button class="big-button" data-action="next">${last ? "See your score" : "Next photo"}</button>
      <p class="credit">Photo: ${photo.credit}</p>`;
  }

  function showEnd() {
    const best = bestYears();
    const beaten = total > best;
    if (beaten) {
      save(BEST_KEY, total);
      play("win");
    }
    dial.innerHTML = `
      <h2>${score(total)} out of ${score(ROUND * FULL_MARKS)}</h2>
      <p>${beaten ? "Your best yet!" : `Best: ${score(best)}`}</p>
      <button class="big-button" data-action="again">Play again</button>`;
  }

  function start() {
    photos = pickRound(load<string[]>(SEEN_KEY, []));
    turn = 0;
    total = 0;
    ask();
  }

  wrapper.addEventListener("click", (event) => {
    const { action, step } = (event.target as HTMLElement).dataset;
    if (step) setGuess(guess + Number(step));
    if (action === "home") goHome();
    if (action === "guess") reveal();
    if (action === "again") start();
    if (action === "next") {
      turn++;
      if (turn < ROUND) {
        ask();
      } else {
        turn = ROUND - 1;
        showEnd();
      }
    }
  });
  dial.addEventListener("input", (event) => {
    setGuess(Number((event.target as HTMLInputElement).value));
  });

  start();
  return () => {};
}
