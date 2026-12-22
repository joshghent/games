import { bestRun } from "../quiz/view";
import { save } from "../storage";
import { play } from "../sound";
import { CARDS_KEY, VOCABULARY, loadCards } from "./quiz";
import { dueCount, learnedCount, lessonFor, mark, today } from "./trainer";
import { WORDS, type Word } from "./words";

export const wordsLearned = () => learnedCount(loadCards());

export function mountVocab(root: HTMLElement, goHome: () => void): () => void {
  const cards = loadCards();
  const due = dueCount(cards, today());
  const started = WORDS.filter(({ word }) => cards[word]);
  root.innerHTML = `
    <div class="bar"><button data-action="home">‹ Home</button></div>
    <main class="topics">
      <h2>Vocabulary</h2>
      <a class="topic" href="#vocab/learn">Learn words<small>${
        due ? `${due} to go over again today` : "Cards with new words and old ones to remember"
      }</small></a>
      <a class="topic" href="#vocab/quiz">${VOCABULARY.title}<small>Best: ${bestRun(
        VOCABULARY.id,
      )} in a row</small></a>
      <p class="learned">Learned: ${learnedCount(cards)} of ${WORDS.length} words</p>
      ${started.length ? "<h2>My words</h2>" : ""}
      ${started
        .map(({ word, meaning }) => `<p class="my-word"><b>${word}</b> ${meaning}</p>`)
        .join("")}
    </main>`;
  root.querySelector("button")!.addEventListener("click", goHome);
  return () => {};
}

export function mountLesson(root: HTMLElement, goBack: () => void): () => void {
  let queue: Word[] = [];
  let size = 0;

  root.innerHTML = `
    <div class="quiz lesson">
      <div class="bar">
        <button data-action="back">‹ Back</button>
        <span class="score"></span>
      </div>
      <div class="quiz-body"></div>
    </div>`;
  const wrapper = root.querySelector(".lesson") as HTMLElement;
  const score = root.querySelector(".score") as HTMLElement;
  const body = root.querySelector(".quiz-body") as HTMLElement;

  function showCard(turned: boolean) {
    const { word, kind, meaning, example } = queue[0];
    const isNew = !loadCards()[word];
    score.textContent = `${size - queue.length} of ${size} done`;
    body.innerHTML = `
      <div class="flash">
        <small>${isNew ? "New word" : "Do you remember?"}</small>
        <h2>${word}</h2>
        <i>${kind}</i>
        ${turned ? `<p>${meaning}</p><p class="example">${example}</p>` : ""}
      </div>
      <div class="turn">
        ${
          turned
            ? `<button class="big-button" data-action="missed">Not yet</button>
               <button class="big-button" data-action="known">I knew it</button>`
            : '<button class="big-button" data-action="turn">Show meaning</button>'
        }
      </div>`;
  }

  function showEnd() {
    const more = lessonFor(loadCards(), today()).length > 0;
    score.textContent = "";
    body.innerHTML = `
      <div class="quiz-start">
        <h1>${size ? "Lesson done!" : "All done for today"}</h1>
        <p>${
          size
            ? `You went over ${size} ${size === 1 ? "word" : "words"}. They will come back tomorrow, then less often as you remember them.`
            : "Come back tomorrow for more words."
        }</p>
        <p>Learned so far: ${wordsLearned()} of ${WORDS.length}</p>
        ${more ? '<button class="big-button" data-action="more">Another lesson</button>' : ""}
        <button class="big-button" data-action="back">Back</button>
      </div>`;
  }

  function start() {
    queue = lessonFor(loadCards(), today());
    size = queue.length;
    if (size) showCard(false);
    else showEnd();
  }

  function answer(known: boolean) {
    const card = queue.shift()!;
    save(CARDS_KEY, mark(loadCards(), card.word, known, today()));
    if (!known) {
      queue.push(card);
    }
    play(known ? "foundation_up" : "card_flip");
    if (queue.length) {
      showCard(false);
    } else {
      play("win");
      showEnd();
    }
  }

  wrapper.addEventListener("click", (event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "back") goBack();
    if (action === "turn") {
      play("card_flip");
      showCard(true);
    }
    if (action === "known") answer(true);
    if (action === "missed") answer(false);
    if (action === "more") start();
  });

  start();
  return () => {};
}
