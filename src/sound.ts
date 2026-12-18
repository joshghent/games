import { load, save } from "./storage";

export type Sound =
  | "card_place"
  | "card_flip"
  | "foundation_up"
  | "deal"
  | "win"
  | "piece_pickup"
  | "piece_snap"
  | "paint_fill"
  | "paper_scrunch"
  | "paper_throw"
  | "bin_in"
  | "paper_miss"
  | "flap"
  | "hedge_pass"
  | "bump";

const FILES = [
  "card_place",
  "card_place-2",
  "card_place-3",
  "card_flip",
  "foundation_up",
  "deal",
  "win",
  "piece_pickup",
  "piece_snap",
  "paint_fill",
  "paper_scrunch",
  "paper_throw",
  "bin_in",
  "paper_miss",
  "flap",
  "hedge_pass",
  "bump",
];
const VARIANTS: Partial<Record<Sound, string[]>> = {
  card_place: ["card_place", "card_place-2", "card_place-3"],
};

const AudioContextClass: typeof AudioContext =
  window.AudioContext ||
  (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

const VOLUME = 0.7;
const PITCH_WOBBLE = 0.08;
const REPEAT_GAP_MS = 70;

let context: AudioContext | null = null;
let output: GainNode | null = null;
const buffers: Record<string, AudioBuffer> = {};
const lastPlayed: Partial<Record<Sound, number>> = {};

export const isSoundOn = () => load("sound", true);
export const setSoundOn = (on: boolean) => save("sound", on);

function loadFile(audio: AudioContext, name: string) {
  fetch(`sfx/${name}.m4a`)
    .then((response) => response.arrayBuffer())
    .then((data) => {
      const decoding = audio.decodeAudioData(
        data,
        (buffer) => {
          buffers[name] = buffer;
        },
        () => console.error(`could not decode sound ${name}`),
      ) as Promise<AudioBuffer> | undefined;
      if (decoding) decoding.catch(() => {});
    });
}

export function wakeSound() {
  if (!context) {
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
    context = new AudioContextClass();
    output = context.createGain();
    output.gain.value = VOLUME;
    output.connect(context.destination);
    for (const name of FILES) loadFile(context, name);
  }
  if (context.state !== "running") context.resume();
  const silence = context.createBufferSource();
  silence.buffer = context.createBuffer(1, 1, 22050);
  silence.connect(context.destination);
  silence.start(0);
}

export function play(sound: Sound, pitch = 1) {
  if (!context || !output || !isSoundOn()) return;
  const now = Date.now();
  if (now - (lastPlayed[sound] ?? 0) < REPEAT_GAP_MS) return;
  lastPlayed[sound] = now;
  const names = VARIANTS[sound] ?? [sound];
  const buffer = buffers[names[Math.floor(Math.random() * names.length)]];
  if (!buffer) return;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = pitch * (1 + (Math.random() - 0.5) * PITCH_WOBBLE);
  source.connect(output);
  source.start(0);
}
