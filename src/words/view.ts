import {
  MAX_GUESSES,
  WORD_LENGTH,
  hintFor,
  isLost,
  isWon,
  isWord,
  keyMarks,
  marksFor,
  newGame,
  type Game,
} from "./game";
import { load, save } from "../storage";
import { play } from "../sound";

const SAVE_KEY = "words";
const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "+zxcvbnm-"];
const REVEAL_STEP = 150;

export function mountWords(root: HTMLElement, goHome: () => void): () => void {
  let game = load<Game>(SAVE_KEY, newGame());
  let typed = "";
  let confirmTimer = 0;
  let busy = false;

  root.innerHTML = `
    <div class="words">
      <div class="bar">
        <button data-action="home">‹ Home</button>
        <span>
          <button data-action="hint">Hint</button>
          <button data-action="new">New word</button>
        </span>
      </div>
      <div class="grid-area"><div class="grid">
        ${Array(MAX_GUESSES)
          .join(".")
          .split(".")
          .map(() => `<div class="row">${'<div class="letter"></div>'.repeat(WORD_LENGTH)}</div>`)
          .join("")}
      </div></div>
      <p class="message"></p>
      <div class="keyboard">
        ${KEY_ROWS.map(
          (row) =>
            `<div class="keys">${row
              .split("")
              .map((key) =>
                key === "+"
                  ? '<button class="key wide" data-key="enter">Enter</button>'
                  : key === "-"
                    ? '<button class="key wide" data-key="back">⌫</button>'
                    : `<button class="key" data-key="${key}">${key}</button>`,
              )
              .join("")}</div>`,
        ).join("")}
      </div>
      <div class="win bottom" hidden>
        <h2></h2>
        <p></p>
        <span>
          <button class="big-button" data-action="new">New word</button>
          <button class="big-button" data-action="home">Home</button>
        </span>
      </div>
    </div>`;

  const wrapper = root.querySelector(".words") as HTMLElement;
  const gridArea = root.querySelector(".grid-area") as HTMLElement;
  const grid = root.querySelector(".grid") as HTMLElement;
  const rows = Array.from(root.querySelectorAll<HTMLElement>(".row"));
  const message = root.querySelector(".message") as HTMLElement;
  const keyboard = root.querySelector(".keyboard") as HTMLElement;
  const hintButton = root.querySelector('[data-action="hint"]') as HTMLButtonElement;
  const newButton = root.querySelector('.bar [data-action="new"]') as HTMLButtonElement;
  const winPanel = root.querySelector(".win") as HTMLElement;
  const over = () => isWon(game) || isLost(game);

  function say(text: string) {
    message.textContent = text;
  }

  function hintText() {
    return game.hint >= 0
      ? `Letter ${game.hint + 1} is ${game.answer[game.hint].toUpperCase()}`
      : "";
  }

  function render() {
    rows.forEach((row, r) => {
      const guess = game.guesses[r];
      const marks = guess ? marksFor(guess, game.answer) : [];
      const tiles = Array.from(row.children) as HTMLElement[];
      tiles.forEach((tile, i) => {
        const current = r === game.guesses.length && !over();
        const hinted = current && i >= typed.length && i === game.hint;
        tile.textContent = guess
          ? guess[i]
          : current
            ? typed[i] || (hinted ? game.answer[i] : "")
            : "";
        tile.className = "letter" + (guess ? " " + marks[i] : "") + (hinted ? " hinted" : "");
        tile.classList.toggle("filled", Boolean(current && typed[i]));
        tile.style.transitionDelay = "";
      });
    });
    const keys = keyMarks(game);
    for (const key of Array.from(keyboard.querySelectorAll<HTMLElement>("[data-key]"))) {
      const mark = keys[key.dataset.key!];
      key.className =
        "key" + (key.dataset.key!.length > 1 ? " wide" : "") + (mark ? " " + mark : "");
    }
    hintButton.disabled = game.hint >= 0 || over();
    keyboard.hidden = over();
    message.hidden = over();
    winPanel.hidden = !over();
    if (over()) {
      const won = isWon(game);
      const count = game.guesses.length;
      winPanel.querySelector("h2")!.textContent = won ? "Well done!" : "The word was";
      winPanel.querySelector("p")!.textContent = won
        ? `You found it in ${count} ${count === 1 ? "guess" : "guesses"}.`
        : game.answer.toUpperCase();
      winPanel.classList.toggle("answer", !won);
    }
  }

  function layout() {
    keyboard.style.setProperty(
      "--key",
      Math.floor(Math.min(keyboard.clientWidth / 10.4, 84)) + "px",
    );
    const gap = 6;
    const size = Math.floor(
      Math.min(
        (gridArea.clientHeight - 2 * gap) / MAX_GUESSES - gap,
        (gridArea.clientWidth - 2 * gap) / WORD_LENGTH - gap,
        84,
      ),
    );
    grid.style.setProperty("--tile", size + "px");
  }

  function shakeRow() {
    const row = rows[game.guesses.length];
    row.classList.remove("shake");
    void row.offsetWidth;
    row.classList.add("shake");
  }

  function submit() {
    if (typed.length < WORD_LENGTH) {
      say("Type 5 letters");
      shakeRow();
      return;
    }
    if (!isWord(typed)) {
      say("Not in the word list");
      shakeRow();
      return;
    }
    const row = rows[game.guesses.length];
    game = { ...game, guesses: game.guesses.concat(typed) };
    typed = "";
    say(hintText());
    render();
    if (over()) {
      localStorage.removeItem(SAVE_KEY);
      if (isWon(game)) save("wordsWon", load("wordsWon", 0) + 1);
    } else {
      save(SAVE_KEY, game);
    }
    const tiles = Array.from(row.children) as HTMLElement[];
    tiles.forEach((tile, i) => {
      tile.style.transitionDelay = i * REVEAL_STEP + "ms";
    });
    winPanel.hidden = true;
    keyboard.hidden = false;
    busy = true;
    wrapper.classList.add("revealing");
    play("card_flip");
    setTimeout(
      () => {
        busy = false;
        wrapper.classList.remove("revealing");
        if (isWon(game)) play("win");
        render();
      },
      WORD_LENGTH * REVEAL_STEP + 300,
    );
  }

  function press(key: string) {
    if (busy || over()) return;
    if (key === "enter") submit();
    else if (key === "back") typed = typed.slice(0, -1);
    else if (typed.length < WORD_LENGTH) typed += key;
    if (key !== "enter") {
      say(hintText());
      render();
    }
  }

  function startNew() {
    clearTimeout(confirmTimer);
    confirmTimer = 0;
    newButton.textContent = "New word";
    game = newGame();
    typed = "";
    save(SAVE_KEY, game);
    say("");
    render();
  }

  keyboard.addEventListener("click", (event) => {
    const key = (event.target as HTMLElement).dataset.key;
    if (key) press(key);
  });
  const typeKey = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Enter") press("enter");
    else if (event.key === "Backspace") press("back");
    else if (/^[a-zA-Z]$/.test(event.key)) press(event.key.toLowerCase());
  };
  window.addEventListener("keydown", typeKey);

  wrapper.addEventListener("click", (event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "home") goHome();
    if (action === "hint" && game.hint < 0 && !over()) {
      game = { ...game, hint: hintFor(game) };
      save(SAVE_KEY, game);
      say(hintText());
      render();
    }
    if (action === "new") {
      const started = game.guesses.length > 0 && !over();
      if (started && !confirmTimer && event.target === newButton) {
        newButton.textContent = "Tap again";
        confirmTimer = window.setTimeout(() => {
          confirmTimer = 0;
          newButton.textContent = "New word";
        }, 3000);
        return;
      }
      startNew();
    }
  });

  window.addEventListener("resize", layout);
  save(SAVE_KEY, game);
  say(hintText());
  layout();
  render();

  return () => {
    clearTimeout(confirmTimer);
    window.removeEventListener("resize", layout);
    window.removeEventListener("keydown", typeKey);
  };
}
