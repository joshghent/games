import { load, save } from "./storage";

export type Sound = "card_place" | "card_flip" | "card_foundation" | "deal" | "win";

const FILES = [
  "card_place",
  "card_place-2",
  "card_place-3",
  "card_flip",
  "card_foundation",
  "deal",
  "win",
];
const VARIANTS: Partial<Record<Sound, string[]>> = {
  card_place: ["card_place", "card_place-2", "card_place-3"],
};

const AudioContextClass: typeof AudioContext =
  window.AudioContext ||
  (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

let context: AudioContext | null = null;
const buffers: Record<string, AudioBuffer> = {};

export const isSoundOn = () => load("sound", true);
export const setSoundOn = (on: boolean) => save("sound", on);

function loadFile(audio: AudioContext, name: string) {
  fetch(`sfx/${name}.m4a`)
    .then((response) => response.arrayBuffer())
    .then((data) =>
      audio.decodeAudioData(
        data,
        (buffer) => {
          buffers[name] = buffer;
        },
        () => console.error(`could not decode sound ${name}`),
      ),
    );
}

export function wakeSound() {
  if (!context) {
    context = new AudioContextClass();
    for (const name of FILES) loadFile(context, name);
  }
  if (context.state === "suspended") context.resume();
}

export function play(sound: Sound) {
  if (!context || !isSoundOn()) return;
  const names = VARIANTS[sound] ?? [sound];
  const buffer = buffers[names[Math.floor(Math.random() * names.length)]];
  if (!buffer) return;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start(0);
}
