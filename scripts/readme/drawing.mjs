// small drawing helpers for the README pictures, and the colours they share
export const n = v => +(+v).toFixed(2);
const more = extra => extra ? " " + extra : "";
export const shape = (d, fill, extra) => `<path d="${d}" fill="${fill}"${more(extra)}/>`;
export const line = (d, colour, width, extra) => shape(d, "none", `stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more(extra)}`);
export const box = (x, y, w, h, fill, round = 0, extra = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${round ? ` rx="${round}"` : ""}${more(extra)}/>`;
export const dot = (x, y, r, fill, extra) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${more(extra)}/>`;
export const oval = (x, y, rx, ry, fill, extra) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="${fill}"${more(extra)}/>`;
export const at = (x, y, what, extra = "") => `<g transform="translate(${n(x)} ${n(y)})${extra}">${what}</g>`;
export const turned = (angle, what) => `<g transform="rotate(${angle})">${what}</g>`;
export const text = (x, y, words, size, fill, font = "Title", anchor = "middle", extra = "") => `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}" font-family="${font}"${anchor === "start" ? "" : ` text-anchor="${anchor}"`}${more(extra)}>${String(words).replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`;
export const range = count => Array.from({ length: count }, (_, i) => i);
export const mix = (a, b, u) => a + (b - a) * u;
export const clamp = u => Math.max(0, Math.min(1, u));
export const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };
export const spring = u => { u = clamp(u); return 1 + 2.9 * (u - 1) ** 3 + 1.9 * (u - 1) ** 2; };
// goes up to 1 at the start and back to 0 at the end
export const during = (t, from, to, fade = 0.3) => ease((t - from) / fade) * (1 - ease((t - to + fade) / fade));

export const INK = "#2b1d1a";
export const CREAM = "#fff0cb";
export const GOLD = "#ffd36b";
export const RED = "#b5281a";
export const FOAM = "#d8fff0";

const stops = list => list.map(([offset, colour, see]) => `<stop offset="${offset}" stop-color="${colour}"${see === undefined ? "" : ` stop-opacity="${see}"`}/>`).join("");
const DOWN = [0, 1], ACROSS = [1, 0], SLANT = [1, 1], BACK = [-1, 1];
const LINES = {
  sky: [DOWN, [[0, "#17465a"], [0.35, "#3c8a8d"], [0.62, "#d9a566"], [0.85, "#ffcf7d"], [1, "#ffe6a6"]]],
  far: [DOWN, [[0, "#e6b56a"], [0.12, "#5fb1a0"], [1, "#1f7f86"]]],
  mid: [DOWN, [[0, "#55cdb6"], [0.3, "#1f9a98"], [1, "#12636f"]]],
  near: [DOWN, [[0, "#4fd3bb"], [0.35, "#178a8c"], [1, "#0d4f5e"]]],
  front: [DOWN, [[0, "#5fe0c3"], [0.3, "#148084"], [1, "#083b49"]]],
  cloud: [DOWN, [[0, "#fff0cb"], [0.45, "#f0b987"], [1, "#a8757a"]]],
  hull: [DOWN, [[0, "#a5653a"], [0.5, "#74402a"], [1, "#3b2020"]]],
  sail: [SLANT, [[0, "#fff1cf"], [0.6, "#e8c88f"], [1, "#b98a5c"]]],
  redsail: [SLANT, [[0, "#d2553a"], [1, "#8a2c2a"]]],
  scales: [ACROSS, [[0, "#1d3f4d"], [0.55, "#2f6f74"], [1, "#58a596"]]],
  belly: [DOWN, [[0, "#f0cf8c"], [1, "#b9794a"]]],
  paper: [DOWN, [[0, "#ecd29a"], [0.6, "#dcb87a"], [1, "#b98750"]]],
  burnt: [DOWN, [[0, "#3a1a0c", 0], [0.75, "#3a1a0c", 0], [1, "#3a1a0c", 0.45]]],
  rock: [BACK, [[0, "#d79a63"], [0.5, "#8b5a52"], [1, "#4a3346"]]],
  chocolate: [BACK, [[0, "#9a5a38"], [1, "#4a261e"]]],
  volcano: [BACK, [[0, "#7a4a44"], [1, "#2f1f2c"]]],
  stone: [BACK, [[0, "#e0c79a"], [1, "#7b6a70"]]],
  pine: [BACK, [[0, "#4f8a5c"], [1, "#1c3f3d"]]],
  grass: [BACK, [[0, "#9ab857"], [1, "#3c6b45"]]],
  beam: [ACROSS, [[0, "#ffe89a"], [1, "#ffe89a", 0]]],
  fire: [ACROSS, [[0, "#fff3a8"], [0.4, "#ffb02e"], [1, "#e23c1b"]]],
};
const GLOWS = {
  sun: [[0, "#fff6cf"], [0.25, "#ffe39a", 0.95], [1, "#ffb95e", 0]],
  lamp: [[0, "#ffe89a", 0.9], [1, "#ffb347", 0]],
};
export const paint = name => `url(#${name})`;
// only the gradients a picture uses
export function defsFor(art) {
  const used = name => art.includes(`url(#${name})`);
  return Object.entries(LINES).filter(([name]) => used(name)).map(([name, [[x, y], list]]) => `<linearGradient id="${name}" x1="0" y1="0" x2="${x}" y2="${y}">${stops(list)}</linearGradient>`).join("")
    + Object.entries(GLOWS).filter(([name]) => used(name)).map(([name, list]) => `<radialGradient id="${name}">${stops(list)}</radialGradient>`).join("");
}
