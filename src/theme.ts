/** Each game keeps the colours of its card on the home page. Bar, then its darker edge. */
const THEMES: Record<string, [bar: string, edge: string]> = {
  home: ["#ee4f6b", "#c93753"],
  solitaire: ["#0f6a39", "#0a4e29"],
  jigsaw: ["#6a42c1", "#4f2d99"],
  paint: ["#0878a8", "#065c82"],
  daily: ["#d02a68", "#a81d51"],
  words: ["#1f4a5c", "#16303d"],
  toss: ["#c23a1e", "#982b14"],
  fly: ["#1f64b5", "#17529c"],
  first: ["#d23434", "#a82424"],
  years: ["#4b3c78", "#33294f"],
  flags: ["#1c7c41", "#13602f"],
  world: ["#39439a", "#252c66"],
  vocab: ["#7238b8", "#57278f"],
};

export function useTheme(hash: string) {
  const game = hash.slice(1).split("/")[0];
  const name = game === "topten" ? "world" : THEMES[game] ? game : "home";
  const [bar, edge] = THEMES[name];
  const page = document.documentElement;
  page.dataset.theme = name;
  page.style.setProperty("--bar", bar);
  page.style.setProperty("--edge", edge);
  document.querySelector('meta[name="theme-color"]')!.setAttribute("content", bar);
}
