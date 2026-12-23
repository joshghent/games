import { bestScore } from "../fly/view";
import { dailyFor, dayKey } from "../paint/daily";
import { pictureUrl } from "../paint/sheet";
import { finishedDays } from "../paint/progress";
import { bestRun } from "../quiz/view";
import { isSoundOn, setSoundOn } from "../sound";
import { load } from "../storage";
import { wordsLearned } from "../vocab/view";
import { PHOTOS } from "../years/game";
import { bestYears } from "../years/view";
import { ART } from "./art";

interface Card {
  link: string;
  title: string;
  art: string;
  background: string;
  colour: string;
  /** Shown once there is something to be proud of. */
  score?: string;
  sticker?: string;
}

const inSafariTab = (navigator as unknown as { standalone?: boolean }).standalone === false;
const NEAR_END = 24;
let lastScroll = 0;

const some = (count: number, words: string) => (count ? words : "");

function cards(): Card[] {
  const today = dayKey(new Date());
  const todayDone = finishedDays().indexOf(today) >= 0;
  const wins = load("solitaireWins", 0);
  const puzzles = load("jigsawCount", 0);
  const pictures = load("paintCount", 0);
  const found = load("wordsWon", 0);
  const level = load("toss", { level: 0 }).level + 1;
  const hops = bestScore();
  const firsts = bestRun("first");
  const flags = bestRun("flags");
  const points = bestYears();
  const learned = wordsLearned();
  const list: Card[] = [
    {
      link: "#solitaire",
      title: "Solitaire",
      art: ART.solitaire,
      background: "#14854a",
      colour: "#ffe27a",
      score: some(wins, `Won ${wins}`),
    },
    {
      link: "#daily/" + today,
      title: "Daily Picture",
      art: ART.daily(Number(today.slice(8)), pictureUrl(dailyFor(today))),
      background: "#ffd9e4",
      colour: "#d02a68",
      sticker: todayDone ? "Done ✓" : "New!",
    },
    {
      link: "#jigsaw",
      title: "Jigsaw",
      art: ART.jigsaw,
      background: "#6a42c1",
      colour: "#ffd43a",
      score: some(puzzles, `Finished ${puzzles}`),
    },
    {
      link: "#paint",
      title: "Paint by Numbers",
      art: ART.paint,
      background: "#c5efff",
      colour: "#0878a8",
      score: some(pictures, `Painted ${pictures}`),
    },
    {
      link: "#words",
      title: "Five Letters",
      art: ART.words,
      background: "#16303d",
      colour: "#7be8a4",
      score: some(found, `Found ${found}`),
    },
    {
      link: "#toss",
      title: "Bin It",
      art: ART.toss,
      background: "#ffd566",
      colour: "#c23a1e",
      score: some(level - 1, `Level ${level}`),
    },
    {
      link: "#fly",
      title: "Hop Along",
      art: ART.fly,
      background: "#86d6fa",
      colour: "#17529c",
      score: some(hops, `Best ${hops}`),
    },
    {
      link: "#first",
      title: "Which Came First?",
      art: ART.first,
      background: "#ffe6d1",
      colour: "#d23434",
      score: some(firsts, `Best ${firsts}`),
    },
  ];
  if (PHOTOS.length) {
    list.push({
      link: "#years",
      title: "What Year?",
      art: ART.years,
      background: "#33294f",
      colour: "#ffb13d",
      score: some(points, `Best ${points.toLocaleString("en-GB")}`),
    });
  }
  return list.concat([
    {
      link: "#flags",
      title: "Guess the Flag",
      art: ART.flags,
      background: "#d5f5df",
      colour: "#1c7c41",
      score: some(flags, `Best ${flags}`),
    },
    {
      link: "#world",
      title: "World Quiz",
      art: ART.world,
      background: "#252c66",
      colour: "#7be8a4",
    },
    {
      link: "#vocab",
      title: "Vocabulary",
      art: ART.vocab,
      background: "#ffefb8",
      colour: "#7238b8",
      score: some(learned, `Learned ${learned}`),
    },
  ]);
}

const cardHtml = (card: Card) => `
  <a class="game" href="${card.link}">
    <span class="game-face" style="background:${card.background}">
      ${card.art}
      <span class="game-title" style="color:${card.colour}">${card.title}</span>
      ${card.score ? `<span class="game-score">${card.score}</span>` : ""}
    </span>
    ${card.sticker ? `<span class="sticker">${card.sticker}</span>` : ""}
  </a>`;

const soundLabel = () => (isSoundOn() ? "🔊 Sound on" : "🔇 Sound off");

export function mountHome(root: HTMLElement): () => void {
  document.body.classList.add("at-home");
  root.innerHTML = `
    <div class="bar home-bar">
      <h1>Games</h1>
      <button class="sound">${soundLabel()}</button>
    </div>
    <main class="home">
      ${inSafariTab ? `<p class="install-tip">To keep your games, add this to your home screen: tap <b>Share</b> <span aria-hidden="true">⬆︎</span> then <b>Add to Home Screen</b>.</p>` : ""}
      <div class="games">${cards().map(cardHtml).join("")}</div>
      <p class="note">No ads. No tracking. Works offline.</p>
    </main>
    <button class="more-games" hidden>More games <i aria-hidden="true">↓</i></button>`;

  const button = root.querySelector(".sound") as HTMLButtonElement;
  const home = root.querySelector(".home") as HTMLElement;
  const more = root.querySelector(".more-games") as HTMLButtonElement;

  button.addEventListener("click", () => {
    setSoundOn(!isSoundOn());
    button.textContent = soundLabel();
  });
  const showMore = () => {
    more.hidden = home.scrollTop + home.clientHeight >= home.scrollHeight - NEAR_END;
  };
  more.addEventListener("click", () => {
    const step = home.clientHeight * 0.75;
    if ("scrollBehavior" in home.style) home.scrollBy({ top: step, behavior: "smooth" });
    else home.scrollTop += step;
  });
  home.addEventListener("scroll", showMore);
  window.addEventListener("resize", showMore);
  home.scrollTop = lastScroll;
  showMore();

  return () => {
    lastScroll = home.scrollTop;
    document.body.classList.remove("at-home");
    window.removeEventListener("resize", showMore);
  };
}
