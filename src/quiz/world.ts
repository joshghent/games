import { WORLD_TOPICS } from "./questions";
import { TOP_TENS, PLACES } from "./topten";
import { bestTopTen } from "./toptenView";
import { bestRun } from "./view";

const link = (href: string, title: string, best: string) =>
  `<a class="topic" href="${href}">${title}<small>${best}</small></a>`;

export function mountWorld(root: HTMLElement, goHome: () => void): () => void {
  root.innerHTML = `
    <div class="bar"><button data-action="home">‹ Home</button><h1>World Quiz</h1></div>
    <main class="topics">
      <h2>Quick quizzes</h2>
      ${WORLD_TOPICS.map((topic) =>
        link(`#world/${topic.id}`, topic.title, `Best: ${bestRun(topic.id)} in a row`),
      ).join("")}
      <h2>Find the top ten</h2>
      ${TOP_TENS.map((list) =>
        link(`#topten/${list.id}`, list.title, `Best: ${bestTopTen(list.id)} of ${PLACES}`),
      ).join("")}
    </main>`;
  root.querySelector("button")!.addEventListener("click", goHome);
  return () => {};
}
