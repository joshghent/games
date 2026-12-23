const TICK_MS = 1000;
/** A longer gap than this means the app was asleep, even if nothing said so. */
const MOST_GAP_MS = 2000;

/** Counts time spent looking at the picture. Leaving the app or locking the screen pauses it. */
export function startStopwatch(before: number, onPause: () => void) {
  let total = before;
  let last = performance.now();

  function count() {
    const now = performance.now();
    if (!document.hidden) total += Math.min(now - last, MOST_GAP_MS);
    last = now;
  }
  function shown() {
    last = performance.now();
    if (document.hidden) onPause();
  }
  const timer = window.setInterval(count, TICK_MS);
  document.addEventListener("visibilitychange", shown);
  window.addEventListener("pagehide", onPause);

  return {
    read() {
      count();
      return Math.round(total);
    },
    reset() {
      count();
      total = 0;
    },
    stop() {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", shown);
      window.removeEventListener("pagehide", onPause);
    },
  };
}

export function timeText(ms: number) {
  const seconds = Math.round(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60) return `${Math.floor(minutes / 60)} hr ${minutes % 60} min`;
  if (minutes) return `${minutes} min ${seconds % 60} sec`;
  return `${seconds} sec`;
}
