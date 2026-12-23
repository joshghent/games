import { ask, closest, easiestFirst, shuffle, type Topic } from "../quiz/questions";
import { load, save } from "../storage";
import { mark, today, type Cards } from "./trainer";
import { WORDS } from "./words";

export const CARDS_KEY = "vocabCards";
export const loadCards = () => load<Cards>(CARDS_KEY, {});

export const VOCABULARY: Topic = {
  id: "vocab",
  title: "Word Quiz",
  rule: "Tap the meaning. Words you miss go into your next lesson.",
  seconds: 15,
  makeDeck: (random) => {
    const queue = easiestFirst(WORDS, random);
    return (streak) => {
      const word = queue.shift();
      if (!word) return null;
      const others = shuffle(
        WORDS.filter((other) => other !== word && other.kind === word.kind),
        random,
      );
      const near = others.filter((other) => other.tier === word.tier);
      return {
        ...ask(
          { prompt: `What does “${word.word}” mean?`, note: word.example },
          word.meaning,
          closest(near, others, streak).map((other) => other.meaning),
          random,
        ),
        onMiss: () => save(CARDS_KEY, mark(loadCards(), word.word, false, today())),
      };
    };
  },
};
