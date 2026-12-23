import {
  RANKS,
  SUITS,
  bestTarget,
  canFinish,
  cardsAt,
  draw,
  faceDownCount,
  finishStep,
  hasUsefulMove,
  isRed,
  isWon,
  move,
  rankOf,
  suitOf,
  type Card,
  type Game,
  type Source,
  type Target,
} from "./klondike";
import { dealWinnable, isWinnable } from "./solver";
import { load, save } from "../storage";
import { play, playTone, type Sound } from "../sound";

interface Saved {
  game: Game;
  history: string[];
}

interface Geometry {
  width: number;
  height: number;
  gap: number;
  left: number;
  top: number;
  tableauTop: number;
  boardHeight: number;
}

type Press = {
  source: Source | "stock";
  x: number;
  y: number;
  elements: HTMLElement[];
  dragging: boolean;
};

const KEY = "solitaire";
const HISTORY_LIMIT = 300;
const TEXT_STYLE = "\uFE0E";
const UNDO_MS = 380;
const UNDO_BUTTON = `<svg class="undo-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4L3 9l5 5M3.5 9H14a6 6 0 0 1 0 12H8" /></svg>Undo`;

const newGame = (): Saved => ({
  game: dealWinnable(Math.floor(Math.random() * 1e9)).game,
  history: [],
});

const columnX = (geometry: Geometry, column: number) =>
  geometry.left + column * (geometry.width + geometry.gap);

function measure(board: HTMLElement): Geometry {
  const boardWidth = board.clientWidth;
  const boardHeight = board.clientHeight;
  const gap = Math.max(4, Math.round(boardWidth * 0.012));
  const widthFromScreen = Math.floor((boardWidth - 8 * gap) / 7);
  const widthFromHeight = Math.floor((boardHeight - 3 * gap) / 3.8 / 1.4);
  const width = Math.min(widthFromScreen, widthFromHeight);
  const height = Math.round(width * 1.4);
  const left = Math.round((boardWidth - 7 * width - 6 * gap) / 2);
  return { width, height, gap, left, top: gap, tableauTop: gap * 2 + height, boardHeight };
}

function pileOfEach(game: Game) {
  const piles: string[] = [];
  const mark = (cards: Card[], pile: string) => cards.forEach((card) => (piles[card] = pile));
  mark(game.stock, "stock");
  mark(game.waste, "waste");
  mark(([] as Card[]).concat(...game.foundations), "foundation");
  game.columns.forEach(({ down, up }, i) => mark(down.concat(up), "column" + i));
  return piles;
}

export function mountSolitaire(root: HTMLElement, goHome: () => void): () => void {
  let state = load<Saved | null>(KEY, null) ?? newGame();
  let geometry: Geometry;
  let press: Press | null = null;
  let finishing = 0;
  let confirmTimer = 0;
  let undoTimer = 0;

  root.innerHTML = `
    <div class="bar">
      <button data-action="home">‹ Home</button>
      <span>
        <button class="top-undo" data-action="undo" data-sound="none">${UNDO_BUTTON}</button>
        <button data-action="new">New game</button>
      </span>
    </div>
    <div class="board">
      <div class="slot" data-slot="stock"></div>
      ${SUITS.map((suit) => `<div class="slot" data-slot="foundation">${suit}${TEXT_STYLE}</div>`).join("")}
      ${RANKS.slice(0, 7)
        .map(() => `<div class="slot" data-slot="column">K</div>`)
        .join("")}
    </div>
    <div class="footer"><button data-action="undo" data-sound="none">${UNDO_BUTTON}</button></div>
    <div class="win" hidden>
      <h2>Well done!</h2>
      <button class="big-button" data-action="again">Play again</button>
      <button class="big-button" data-action="home">Home</button>
    </div>
    <div class="win stuck" hidden>
      <h2>No more moves</h2>
      <p>Go back to where this game can still be won, or start a new one.</p>
      <button class="big-button" data-action="back">Go back</button>
      <button class="big-button" data-action="again">New game</button>
    </div>`;

  const board = root.querySelector(".board") as HTMLElement;
  const winPanel = root.querySelector(".win") as HTMLElement;
  const stuckPanel = root.querySelector(".stuck") as HTMLElement;
  const backButton = stuckPanel.querySelector('[data-action="back"]') as HTMLButtonElement;
  const newButton = root.querySelector('[data-action="new"]') as HTMLButtonElement;
  const undoButtons = Array.from(root.querySelectorAll<HTMLElement>('[data-action="undo"]'));
  const stockSlot = board.querySelector('[data-slot="stock"]') as HTMLElement;
  const foundationSlots = Array.from(
    board.querySelectorAll<HTMLElement>('[data-slot="foundation"]'),
  );
  const columnSlots = Array.from(board.querySelectorAll<HTMLElement>('[data-slot="column"]'));

  const cardElements: HTMLElement[] = [];
  for (let card = 0; card < 52; card++) {
    const element = document.createElement("div");
    const suit = SUITS[suitOf(card)] + TEXT_STYLE;
    element.className = "card " + (isRed(card) ? "red" : "black");
    element.dataset.card = String(card);
    element.innerHTML = `<span class="index"><b>${RANKS[rankOf(card) - 1]}</b><i>${suit}</i></span><span class="pip">${suit}</span>`;
    board.appendChild(element);
    cardElements.push(element);
  }

  function replay(element: HTMLElement, animation: string) {
    element.classList.remove(animation);
    void element.offsetWidth;
    element.classList.add(animation);
  }

  function place(element: HTMLElement, x: number, y: number, layer: number, faceDown = false) {
    element.style.left = x + "px";
    element.style.top = y + "px";
    element.style.zIndex = String(layer);
    if (element.classList.contains("down") !== faceDown) {
      element.classList.toggle("down", faceDown);
      replay(element, "turned");
    }
  }

  function render() {
    const game = state.game;
    clearTimeout(undoTimer);
    board.classList.remove("undoing");
    geometry = measure(board);
    const { width, height, top, tableauTop, boardHeight } = geometry;
    board.style.setProperty("--w", width + "px");
    board.style.setProperty("--h", height + "px");
    board.classList.toggle("small", width < 56);

    place(stockSlot, columnX(geometry, 0), top, 0);
    stockSlot.textContent = game.stock.length === 0 && game.waste.length > 0 ? "↻" : "";
    game.stock.forEach((card, i) =>
      place(cardElements[card], columnX(geometry, 0), top, 1 + i, true),
    );
    game.waste.forEach((card, i) => place(cardElements[card], columnX(geometry, 1), top, 1 + i));

    game.foundations.forEach((pile, suit) => {
      const x = columnX(geometry, 3 + suit);
      place(foundationSlots[suit], x, top, 0);
      pile.forEach((card, i) => place(cardElements[card], x, top, 1 + i));
    });

    game.columns.forEach((column, index) => {
      const x = columnX(geometry, index);
      place(columnSlots[index], x, tableauTop, 0);
      let downStep = height * 0.12;
      let upStep = height * 0.32;
      const spread = column.down.length * downStep + (column.up.length - 1) * upStep;
      const room = boardHeight - tableauTop - height - geometry.gap;
      if (spread > room) {
        downStep *= room / spread;
        upStep *= room / spread;
      }
      let y = tableauTop;
      column.down.forEach((card, i) => {
        place(cardElements[card], x, y, 100 + i, true);
        y += downStep;
      });
      column.up.forEach((card, i) => {
        place(cardElements[card], x, y, 100 + column.down.length + i);
        y += upStep;
      });
    });

    winPanel.hidden = !isWon(game);
    stuckPanel.hidden = isWon(game) || canFinish(game) || hasUsefulMove(game);
    backButton.hidden = state.history.length === 0;
    for (const button of undoButtons) button.classList.toggle("empty", !state.history.length);
  }

  function renderWithoutAnimation() {
    board.classList.add("still");
    render();
    for (const element of cardElements) element.classList.remove("turned");
    void board.offsetWidth;
    board.classList.remove("still");
  }

  function persist() {
    save(KEY, state);
  }

  function locate(card: Card): Source | "stock" | null {
    const game = state.game;
    if (game.stock.indexOf(card) >= 0) return "stock";
    if (game.waste[game.waste.length - 1] === card) return { kind: "waste" };
    for (let suit = 0; suit < 4; suit++) {
      const pile = game.foundations[suit];
      if (pile[pile.length - 1] === card) return { kind: "foundation", suit };
    }
    for (let column = 0; column < 7; column++) {
      const index = game.columns[column].up.indexOf(card);
      if (index >= 0) return { kind: "column", column, index };
    }
    return null;
  }

  function foundationPitch(before: Game, after: Game) {
    const grown = after.foundations.find(
      (pile, suit) => pile.length > before.foundations[suit].length,
    );
    return grown ? Math.pow(2, (grown.length - 1) / 12) : 1;
  }

  function commit(next: Game, sound: Sound) {
    const revealed = faceDownCount(next) < faceDownCount(state.game);
    state.history.push(JSON.stringify(state.game));
    if (state.history.length > HISTORY_LIMIT) state.history.shift();
    const pitch = foundationPitch(state.game, next);
    state.game = next;
    play(sound, pitch);
    if (revealed) setTimeout(() => play("card_flip"), 150);
    render();
    persist();
    if (canFinish(next)) finish();
  }

  function finish() {
    finishing = window.setInterval(() => {
      const next = finishStep(state.game);
      play("foundation_up", foundationPitch(state.game, next));
      state.game = next;
      render();
      if (!isWon(state.game)) return;
      clearInterval(finishing);
      finishing = 0;
      won();
    }, 180);
  }

  function won() {
    save("solitaireWins", load("solitaireWins", 0) + 1);
    state.history = [];
    persist();
    setTimeout(() => play("win"), 300);
  }

  function apply(source: Source, target: Target) {
    const next = move(state.game, source, target);
    if (!next) return false;
    commit(next, target.kind === "foundation" ? "foundation_up" : "card_place");
    return true;
  }

  function shake(elements: HTMLElement[]) {
    for (const element of elements) replay(element, "shake");
  }

  function turnStock() {
    const next = draw(state.game);
    if (!next) return;
    state.history.push(JSON.stringify(state.game));
    state.game = next;
    play("card_flip");
    render();
    persist();
  }

  function dropTarget(x: number, y: number): Target | null {
    const { width, height, gap, left, top, tableauTop } = geometry;
    for (let suit = 0; suit < 4; suit++) {
      const fx = columnX(geometry, 3 + suit);
      if (x >= fx - gap && x <= fx + width + gap && y >= top - gap && y <= top + height + gap) {
        return { kind: "foundation" };
      }
    }
    if (y < tableauTop - height / 2) return null;
    const column = Math.floor((x - left + gap / 2) / (width + gap));
    return column >= 0 && column < 7 ? { kind: "column", column } : null;
  }

  function settle(elements: HTMLElement[], dx: number, dy: number) {
    for (const element of elements) {
      element.classList.add("no-anim");
      element.classList.remove("lifted");
      element.style.left = parseFloat(element.style.left) + dx + "px";
      element.style.top = parseFloat(element.style.top) + dy + "px";
      element.style.transform = "";
      void element.offsetWidth;
      element.classList.remove("no-anim");
    }
  }

  function pressStart(x: number, y: number, target: EventTarget | null) {
    if (finishing || isWon(state.game)) return;
    const element = (target as HTMLElement).closest<HTMLElement>(".card, [data-slot=stock]");
    if (!element) return;
    const source =
      element.dataset.slot === "stock" ? "stock" : locate(Number(element.dataset.card));
    if (source === null) return;
    const elements =
      source === "stock" ? [] : cardsAt(state.game, source).map((card) => cardElements[card]);
    press = { source, x, y, elements, dragging: false };
  }

  function pressMove(x: number, y: number) {
    if (!press || press.source === "stock") return;
    const dx = x - press.x;
    const dy = y - press.y;
    if (!press.dragging && dx * dx + dy * dy < 100) return;
    press.dragging = true;
    press.elements.forEach((element, i) => {
      element.classList.add("lifted");
      element.style.zIndex = String(1000 + i);
      element.style.transform = `translate(${dx}px, ${dy}px)`;
    });
  }

  function pressEnd(x: number, y: number) {
    const current = press;
    press = null;
    if (!current) return;
    if (current.source === "stock") return turnStock();
    if (!current.dragging) {
      const target = bestTarget(state.game, current.source);
      if (!target || !apply(current.source, target)) shake(current.elements);
      return;
    }
    settle(current.elements, x - current.x, y - current.y);
    const rect = board.getBoundingClientRect();
    const target = dropTarget(x - rect.left, y - rect.top);
    if (!target || !apply(current.source, target)) render();
  }

  board.addEventListener(
    "touchstart",
    (event) => {
      event.preventDefault();
      const touch = event.changedTouches[0];
      pressStart(touch.clientX, touch.clientY, event.target);
    },
    { passive: false },
  );
  board.addEventListener(
    "touchmove",
    (event) => {
      event.preventDefault();
      const touch = event.changedTouches[0];
      pressMove(touch.clientX, touch.clientY);
    },
    { passive: false },
  );
  const touchEnd = (event: TouchEvent) => {
    const touch = event.changedTouches[0];
    pressEnd(touch.clientX, touch.clientY);
  };
  board.addEventListener("touchend", touchEnd);
  board.addEventListener("touchcancel", touchEnd);

  const mouseMove = (event: MouseEvent) => pressMove(event.clientX, event.clientY);
  const mouseUp = (event: MouseEvent) => pressEnd(event.clientX, event.clientY);
  board.addEventListener("mousedown", (event) =>
    pressStart(event.clientX, event.clientY, event.target),
  );
  window.addEventListener("mousemove", mouseMove);
  window.addEventListener("mouseup", mouseUp);

  function goBack() {
    backButton.textContent = "Thinking…";
    const step = () => {
      const previous = state.history.pop();
      if (previous) state.game = JSON.parse(previous);
      if (previous && !isWinnable(state.game)) return setTimeout(step, 0);
      backButton.textContent = "Go back";
      render();
      persist();
    };
    setTimeout(step, 30);
  }

  /** Slides the cards of the last move back where they came from, over the rest of the table. */
  function undo() {
    if (press || isWon(state.game)) return;
    const previous = state.history.pop();
    if (!previous) {
      shake(undoButtons);
      playTone("nope");
      return;
    }
    const pilesBefore = pileOfEach(state.game);
    state.game = JSON.parse(previous);
    const piles = pileOfEach(state.game);
    render();
    persist();
    playTone("undo");
    setTimeout(() => play("card_place", 0.85), UNDO_MS * 0.7);
    for (const button of undoButtons) replay(button, "undone");

    const returned = cardElements.filter((_, card) => piles[card] !== pilesBefore[card]);
    const layers = returned.map((element) => element.style.zIndex);
    board.classList.add("undoing");
    returned.forEach((element, i) => {
      element.style.zIndex = String(1000 + Number(layers[i]));
      if (returned.length <= 13) replay(element, "returned");
    });
    undoTimer = window.setTimeout(() => {
      board.classList.remove("undoing");
      returned.forEach((element, i) => {
        if (!element.classList.contains("lifted")) element.style.zIndex = layers[i];
      });
    }, UNDO_MS);
  }

  function startNewGame() {
    newButton.textContent = "Shuffling…";
    setTimeout(() => {
      state = newGame();
      persist();
      newButton.textContent = "New game";
      play("deal");
      renderWithoutAnimation();
    }, 30);
  }

  const controlClick = (event: Event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "home") goHome();
    if (action === "undo" && !finishing) undo();
    if (action === "new" && !finishing) {
      const unstarted = state.history.length === 0 || isWon(state.game);
      if (unstarted || confirmTimer) {
        clearTimeout(confirmTimer);
        confirmTimer = 0;
        return startNewGame();
      }
      newButton.textContent = "Tap again";
      confirmTimer = window.setTimeout(() => {
        confirmTimer = 0;
        newButton.textContent = "New game";
      }, 3000);
    }
  };
  root.querySelector(".bar")!.addEventListener("click", controlClick);
  root.querySelector(".footer")!.addEventListener("click", controlClick);
  const panelClick = (event: Event) => {
    const action = (event.target as HTMLElement).dataset.action;
    if (action === "again") startNewGame();
    if (action === "home") goHome();
    if (action === "back" && backButton.textContent === "Go back") goBack();
  };
  winPanel.addEventListener("click", panelClick);
  stuckPanel.addEventListener("click", panelClick);

  window.addEventListener("resize", renderWithoutAnimation);
  renderWithoutAnimation();
  if (canFinish(state.game)) finish();

  return () => {
    clearInterval(finishing);
    clearTimeout(confirmTimer);
    clearTimeout(undoTimer);
    window.removeEventListener("resize", renderWithoutAnimation);
    window.removeEventListener("mousemove", mouseMove);
    window.removeEventListener("mouseup", mouseUp);
  };
}
