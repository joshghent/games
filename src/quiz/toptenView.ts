import { LIVES, PLACES, tilesFor, type Tile, type TopTen } from "./topten";
import { load, save } from "../storage";
import { play } from "../sound";

const bestKey = (id: string) => "topten-" + id;
export const bestTopTen = (id: string) => load(bestKey(id), 0);

export function mountTopTen(root: HTMLElement, list: TopTen, goBack: () => void): () => void {
  let tiles: Tile[];
  let tapped: number[];

  root.innerHTML = `
    <div class="quiz">
      <div class="bar">
        <button data-action="back">‹ Back</button>
        <span class="score"></span>
      </div>
      <div class="quiz-body"></div>
    </div>`;
  const wrapper = root.querySelector(".quiz") as HTMLElement;
  const score = root.querySelector(".score") as HTMLElement;
  const body = root.querySelector(".quiz-body") as HTMLElement;

  const found = () => tapped.filter((i) => tiles[i].rank).length;
  const lives = () => LIVES - (tapped.length - found());
  const isOver = () => found() === PLACES || lives() === 0;

  function render() {
    const over = isOver();
    score.innerHTML = `${found()} of ${PLACES} <span class="lives" aria-label="${lives()} lives left">${"♥\uFE0E".repeat(
      lives(),
    )}<i>${"♥\uFE0E".repeat(LIVES - lives())}</i></span>`;
    body.innerHTML = `
      <div class="ask"><h2>Tap ${list.prompt}</h2></div>
      <div class="ranks">
        ${tiles
          .map((tile, i) => {
            const seen = tapped.indexOf(i) >= 0;
            const mark = seen ? (tile.rank ? "right" : "wrong") : over && tile.rank ? "missed" : "";
            return `
              <button class="rank ${mark}" data-tile="${i}">
                ${tile.name}
                ${mark ? `<small>${tile.rank ? `${tile.rank}. ` : ""}${tile.value}</small>` : ""}
              </button>`;
          })
          .join("")}
      </div>
      <div class="after">${
        over
          ? `<h2>${lives() ? "All ten found!" : `You found ${found()} of ${PLACES}`}</h2>
             <p>Best: ${bestTopTen(list.id)} of ${PLACES}</p>
             <button class="big-button" data-action="again">Play again</button>`
          : `<p>You can miss ${LIVES - 1} times. The third miss ends the game.</p>`
      }</div>`;
    if (over) body.querySelector(".after")!.scrollIntoView();
  }

  function start() {
    tiles = tilesFor(list);
    tapped = [];
    render();
    body.scrollTop = 0;
  }

  function tap(index: number) {
    if (isOver() || tapped.indexOf(index) >= 0) return;
    tapped.push(index);
    if (isOver()) save(bestKey(list.id), Math.max(found(), bestTopTen(list.id)));
    if (found() === PLACES) play("win");
    else play(tiles[index].rank ? "foundation_up" : "bump");
    const scroll = body.scrollTop;
    render();
    if (!isOver()) body.scrollTop = scroll;
  }

  wrapper.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const action = target.dataset.action;
    if (action === "back") goBack();
    if (action === "again") start();
    const tile = target.closest<HTMLElement>("[data-tile]");
    if (tile) tap(Number(tile.dataset.tile));
  });

  start();
  return () => {};
}
