import { cp, mkdir, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const target = new URL("dist/", root);
await mkdir(target, { recursive: true });

for (const name of ["index.html", "styles.css", "escape.css", "lab.css", "assets", "js"]) {
  await cp(new URL(name, root), new URL(name, target), { recursive: true, force: true });
}
await writeFile(new URL(".nojekyll", target), "");
console.log("Statický web je pripravený v dist/.");
