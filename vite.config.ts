import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { defineConfig, type Plugin } from "vite";

const listFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });

function serviceWorker(): Plugin {
  return {
    name: "service-worker",
    apply: "build",
    closeBundle() {
      const files = listFiles("dist").filter(
        (file) => !file.endsWith("_headers") && !file.endsWith("index.html"),
      );
      const hash = createHash("sha256");
      for (const file of files) hash.update(readFileSync(file));
      const urls = ["./", ...files.map((file) => relative("dist", file))];
      const source = readFileSync("src/service-worker.js", "utf8")
        .replace("__VERSION__", hash.digest("hex").slice(0, 12))
        .replace('["__FILES__"]', JSON.stringify(urls));
      writeFileSync("dist/sw.js", source);
    },
  };
}

export default defineConfig({
  base: "./",
  build: { target: "safari12" },
  plugins: [serviceWorker()],
});
