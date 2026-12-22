// the picture inside each fold, and the button that opens it
import { INK, RED, at, box, dot, during, ease, line, paint, shape, text } from "./drawing.mjs";
import { banner, monster, splash } from "./crew.mjs";
import { ISLANDS } from "./islands.mjs";
import { cloud, sky, speckles, waves } from "./sea.mjs";

export const LOOP = 6;
export const RESTING = 4.4;

const cross = line("M-7 -7Q0 -1 7 7M7 -8Q0 0 -7 7", RED, 4.5);
const torn = "M0 8L30 2L58 9L96 1L140 8L176 2L214 9L236 3L240 40L235 92L241 150L234 214L239 262L236 300L200 296L164 302L120 295L78 303L40 296L2 301L6 250L-1 196L5 140L0 84L4 40z";
export function closeUp(animation, { slug, island, notes, title }) {
  const { moves, time } = animation;
  const [w, h] = [560, 420];
  const names = title.length > 23 ? [title.slice(0, title.lastIndexOf(" ", 23)), title.slice(title.lastIndexOf(" ", 23) + 1)] : [title];
  const top = 78 + names.length * 25;
  const map = at(300, 42, shape(torn, "#1a0d0a", 'opacity=".45" transform="translate(5 7)"') + shape(torn, paint("paper")) + line(torn, "#6a3a1c", 4, 'opacity=".55"')
    + text(120, 48, island, 35, "#4a1f12") + at(120, 64, banner(86, "#8a2c1c")) + names.map((words, i) => text(120, 92 + i * 25, words, 21, "#8a2c1c", "Words")).join("")
    + notes.map((words, i) => { const y = top + 38 + i * 36; return moves(t => { const u = (t - 0.7 - i * 0.55) / 0.35; return { x: 22, y: y - 6, wide: 1.8 - 0.8 * ease(u), tall: 1.8 - 0.8 * ease(u), see: ease(u) * (1 - ease((t - LOOP + 0.3) / 0.25)) }; }, cross) + text(38, y, words, 18.5, INK, "Words", "start"); }).join(""));
  const under = t => 150 * (1 - during(t, 2.7, 5.3, 0.5));
  const peeking = moves(t => ({ x: 62, y: 414 + under(t), wide: 0.5, tall: 0.5 }), monster(moves, { look: t => during(t, 3.4, 4.6), jaw: t => 4 + 14 * during(t, 3.6, 4.6, 0.2), brow: t => during(t, 3.5, 4.7, 0.2), tilt: t => -8 * during(t, 3.5, 4.7) }));
  const wet = moves(t => { const u = (t - 2.75) / 0.7; return { x: 62, y: 408, wide: 0.45 + 0.3 * u, tall: 0.6 * Math.sin(Math.max(0, Math.min(1, u)) * Math.PI), see: u > 0 && u < 1 ? 1 : 0 }; }, splash());
  return { w, h, title: `${island}: ${title}. ${notes.join(". ")}.`, art: sky(w, 250, 0.3) + moves(t => ({ x: 120 + 10 * time.swing(t, LOOP), y: 60, wide: 0.6, tall: 0.6 }), cloud) + waves(animation, "far", w, 258)
    + moves(t => ({ x: 158, y: 292 + 2.5 * time.swing(t, 3), wide: 0.94, tall: 0.94 }), ISLANDS[slug](moves, time)) + waves(animation, "mid", w, 318) + peeking + wet + waves(animation, "front", w, 392) + map + speckles(w, h, 34) };
}

const scrap = "M4 10L40 4L92 9L150 3L210 8L268 4L330 9L374 5L371 30L376 52L370 78L318 74L262 79L196 74L140 80L84 75L36 79L3 74L7 46z";
export function button(animation, { slug, island, title }) {
  const { moves, time } = animation;
  const [w, h] = [380, 84];
  const small = title.length > 30 ? 16 : title.length > 26 ? 17.5 : 21;
  const porthole = dot(46, 41, 36, INK) + `<clipPath id="glass"><circle cx="46" cy="41" r="31"/></clipPath><g clip-path="url(#glass)">${box(14, 10, 64, 64, paint("sky")) + at(46, 58, ISLANDS[slug](moves, time), " scale(.21)") + shape("M10 60q9 -5 18 0t18 0t18 0t18 0V80H10z", "#1f9a98") + line("M10 60q9 -5 18 0t18 0t18 0t18 0", "#d8fff0", 2)}</g>` + dot(46, 41, 33, "none", 'stroke="#c08a3a" stroke-width="6"') + dot(46, 41, 35.5, "none", 'stroke="#ffe3a0" stroke-width="1.5"')
    + [45, 135, 225, 315].map(a => dot(46 + 33 * Math.cos(a * Math.PI / 180), 41 + 33 * Math.sin(a * Math.PI / 180), 2.4, "#6a4020")).join("");
  return { w, h, title: `${island}: ${title}`, art: shape(scrap, "#1a0d0a", 'opacity=".4" transform="translate(3 4)"') + shape(scrap, paint("paper")) + line(scrap, "#6a3a1c", 3, 'opacity=".6"') + porthole
    + text(94, 41, island, 33, "#4a1f12", "Title", "start") + text(94, 65, title, small, "#8a2c1c", "Words", "start") + line("M340 34l9 10l9 -10", "#8a2c1c", 5) };
}
