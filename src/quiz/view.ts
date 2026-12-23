import { varySpot, type Choice, type Deck, type Question, type Topic } from "./questions";
import { load, save } from "../storage";
import { play } from "../sound";

const SECONDS = 10;
const HURRY_SECONDS = 3;
const NEXT_DELAY = 1400;
const LONGEST_FRAME = 0.1;
const DOUBLE_TAP_MS = 350;
const LONG_TEXT = 34;
const PITCH_STEP = 0.04;
const TOP_PITCH = 1.6;

const bestKey = (id: string) => "best-" + id;
export const bestRun = (id: string) => load(bestKey(id), 0);

function choiceButton(choice: Choice, index: number) {
  return `
    <button class="choice" data-choice="${index}">
      <span>${choice.text}</span>
      ${choice.stamp ? `<b class="stamp">${choice.stamp}</b>` : ""}
    </button>`;
}

export function mountQuiz(
  root: HTMLElement,
  topic: Topic,
  backLabel: string,
  goBack: () => void,
): () => void {
  const seconds = topic.seconds || SECONDS;
  let deck: Deck;
  let spots: number[] = [];
  let question: Question;
  let streak = 0;
  let phase: "start" | "asking" | "right" | "over" = "start";
  let timeLeft = seconds;
  let phaseStarted = 0;
  let frame = 0;
  let lastFrame = 0;
  let nextTimer = 0;

  root.innerHTML = `
    <div class="quiz">
      <div class="bar">
        <button data-action="back">‹ ${backLabel}</button>
        <span class="score"></span>
      </div>
      <div class="clock"><div></div></div>
      <div class="quiz-body"></div>
    </div>`;
  const wrapper = root.querySelector(".quiz") as HTMLElement;
  const score = root.querySelector(".score") as HTMLElement;
  const clock = root.querySelector(".clock") as HTMLElement;
  const hand = clock.firstElementChild as HTMLElement;
  const body = root.querySelector(".quiz-body") as HTMLElement;

  function enter(next: typeof phase) {
    phase = next;
    phaseStarted = Date.now();
  }

  function showScore() {
    score.textContent = `In a row: ${streak}`;
  }

  function showClock() {
    hand.style.transform = `scaleX(${timeLeft / seconds})`;
    clock.classList.toggle("hurry", timeLeft <= HURRY_SECONDS);
  }

  function showStart() {
    body.innerHTML = `
      <div class="quiz-start">
        <h1>${topic.title}</h1>
        <p>${topic.rule}</p>
        <p>You have ${seconds} seconds each time. One wrong answer ends the game.</p>
        <button class="big-button start" data-action="start">Start</button>
        <p>Best: ${bestRun(topic.id)} in a row</p>
      </div>`;
  }

  // Frames stop while the app is in the background, so the clock pauses too.
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    timeLeft -= Math.min(LONGEST_FRAME, (now - lastFrame) / 1000);
    lastFrame = now;
    if (timeLeft <= 0) {
      timeLeft = 0;
      finish(-1);
    }
    showClock();
  }

  function startClock() {
    if (phase !== "asking" || frame) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function stopClock() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function askNext() {
    clearTimeout(nextTimer);
    const next = deck(streak);
    if (!next) {
      showEnd("You answered them all!", "");
      return;
    }
    question = varySpot(next, spots, Math.random);
    spots.push(question.answer);
    timeLeft = seconds;
    enter("asking");
    showScore();
    showClock();
    body.innerHTML = `
      <div class="ask">
        <h2>${question.prompt}</h2>
        ${question.flag ? `<img class="flag" src="flags/${question.flag}.svg" alt="">` : ""}
        ${question.passage ? `<p class="passage" dir="auto">${question.passage}</p>` : ""}
      </div>
      <div class="choices${question.choices.length === 2 ? " pair" : ""}${question.choices.some(({ text }) => text.length > LONG_TEXT) ? " wordy" : ""}">
        ${question.choices.map(choiceButton).join("")}
      </div>
      <div class="after"></div>`;
    const flag = body.querySelector("img");
    if (flag && !flag.complete) {
      flag.addEventListener("load", startClock);
      flag.addEventListener("error", startClock);
    } else {
      startClock();
    }
  }

  function reveal(tapped: number) {
    stopClock();
    const buttons = Array.from(body.querySelectorAll<HTMLButtonElement>(".choice"));
    buttons.forEach((button, i) => {
      button.classList.add(i === question.answer ? "right" : i === tapped ? "wrong" : "other");
    });
    body.querySelector(".choices")!.classList.add("revealed");
  }

  function finish(tapped: number) {
    reveal(tapped);
    if (question.onMiss) question.onMiss();
    play("bump");
    const answer = question.choices[question.answer].text;
    showEnd(
      tapped < 0 ? "Out of time!" : "Not this time",
      question.choices.length > 2 ? `The answer was <b>${answer}</b>.` : "",
    );
  }

  function showEnd(title: string, detail: string) {
    enter("over");
    const best = bestRun(topic.id);
    const beaten = streak > best;
    if (beaten) {
      save(bestKey(topic.id), streak);
      play("win");
    }
    const after = body.querySelector(".after") as HTMLElement;
    after.innerHTML = `
      <h2>${title}</h2>
      <p>${detail} ${question.note || ""}</p>
      <p class="tally">You got <b>${streak}</b> in a row. ${
        beaten ? "Your best yet!" : `Best: ${best}`
      }</p>
      <button class="big-button" data-action="start">Play again</button>`;
    after.scrollIntoView();
  }

  function answer(tapped: number) {
    if (tapped !== question.answer) {
      finish(tapped);
      return;
    }
    reveal(tapped);
    streak++;
    showScore();
    play("foundation_up", Math.min(TOP_PITCH, 1 + streak * PITCH_STEP));
    enter("right");
    if (question.note) body.querySelector(".after")!.innerHTML = `<p>${question.note}</p>`;
    nextTimer = window.setTimeout(askNext, NEXT_DELAY);
  }

  function start() {
    clearTimeout(nextTimer);
    deck = topic.makeDeck(Math.random);
    streak = 0;
    spots = [];
    askNext();
  }

  wrapper.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const action = target.dataset.action;
    if (action === "back") {
      goBack();
      return;
    }
    if (Date.now() - phaseStarted < DOUBLE_TAP_MS) return;
    if (action === "start") {
      start();
    } else if (phase === "right") {
      askNext();
    } else if (phase === "asking") {
      const button = target.closest<HTMLElement>("[data-choice]");
      if (button) answer(Number(button.dataset.choice));
    }
  });

  showStart();

  return () => {
    stopClock();
    clearTimeout(nextTimer);
  };
}
