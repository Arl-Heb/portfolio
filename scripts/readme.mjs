// draws the sea voyage at the top of the README, and writes the islands under it.
//   node scripts/readme.mjs
// GitHub doesn't run scripts in a README, so everything that moves is css
// animation inside a picture. run it again after adding or renaming a project
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import vm from "node:vm";
import { animator } from "./readme/animation.mjs";
import { LOOP, RESTING, button, closeUp } from "./readme/closeups.mjs";
import { defsFor } from "./readme/drawing.mjs";
import { ISLANDS } from "./readme/islands.mjs";
import { NOTES } from "./readme/projects.mjs";
import { LENGTH, PHONE, STILL, WIDE, voyage } from "./readme/sea.mjs";

const SITE = "https://arleiahebberd.nz";
const FONTS = { Title: "pirata-one", Words: "almendra" };

// the project data, loaded the same way the browser does
const page = { window: {}, document: {}, fetch: () => Promise.reject(new Error("no fetch")), console };
vm.createContext(page);
vm.runInContext(readFileSync("js/charts.js", "utf8") + "\n" + readFileSync("js/projects.js", "utf8"), page);
const projects = page.window.PROJECTS.filter(p => p.sections && p.sections.length).map(p => {
  if (!ISLANDS[p.slug] || !NOTES[p.slug]) throw new Error(`${p.slug} has no island yet. draw one in scripts/readme/islands.mjs and name it in projects.mjs`);
  return { slug: p.slug, title: p.title, short: p.short, result: p.result, ...NOTES[p.slug] };
});

const fontsFor = art => Object.entries(FONTS).filter(([name]) => art.includes(`font-family="${name}"`))
  .map(([name, file]) => `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${readFileSync(`scripts/readme/${file}.woff2`).toString("base64")}) format("woff2")}`).join("\n");
const plain = words => String(words).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function save(file, { w, h, title, art }, styles = "", corner = 0) {
  const edge = corner ? `<clipPath id="edge"><rect width="${w}" height="${h}" rx="${corner}"/></clipPath>` : "";
  writeFileSync(`readme/${file}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${plain(title)}</title>
<style>${fontsFor(art)}
${styles}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<defs>${defsFor(art)}${edge}</defs>
<g${corner ? ' clip-path="url(#edge)"' : ""}>${art}</g>
</svg>
`);
}

mkdirSync("readme", { recursive: true });
const STORY = "The voyage of Arleia Hebberd. A pirate ship sails between islands made from Arleia's projects while a sea monster follows it, stealing a lollipop, breathing hot sauce and finding a hat.";
for (const [file, layout] of [["voyage", WIDE], ["m-voyage", PHONE]]) {
  const animation = animator(LENGTH, STILL);
  const art = voyage(animation, layout, projects);
  save(file, { w: layout.w, h: layout.h, title: STORY, art }, animation.styles(), 8);
}

// buttons stay still, so each piece is just put where it rests
const still = { moves: (where, what) => { const { x = 0, y = 0, turn = 0, wide = 1, tall = 1, see = 1 } = where(0.6); return see ? `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${wide} ${tall})" opacity="${see}">${what}</g>` : ""; }, time: { swing: () => 0, again: (t, seconds, lag = 0) => (0.3 + lag) % 1, length: 1 } };
for (const project of projects) {
  const animation = animator(LOOP, RESTING);
  const picture = closeUp(animation, project);
  save(project.slug, picture, animation.styles(), 8);
  save(`${project.slug}-button`, button(still, project));
}

const islands = projects.map(({ slug, island, title, short, result, notes }) => `<details>
<summary><picture><img src="./readme/${slug}-button.svg" height="66" align="middle" alt="${plain(`${island}: ${title}`)}"></picture></summary>
<br>

<picture><img src="./readme/${slug}.svg" width="560" alt="${plain(`${island}. ${notes.join(". ")}.`)}"></picture>

**${title}.** ${short} ${result}

[Read the case study](${SITE}/work/${slug}/)

</details>
`).join("\n");
const readme = readFileSync("README.md", "utf8");
const [START, END] = ["<!-- islands: written by scripts/readme.mjs -->", "<!-- end of islands -->"];
if (!readme.includes(START) || !readme.includes(END)) throw new Error("README.md is missing the islands markers");
writeFileSync("README.md", `${readme.split(START)[0]}${START}\n${islands}${END}${readme.split(END)[1]}`);
