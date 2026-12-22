// the sea, the sky and the map, and the whole voyage at the top of the README
import { CREAM, GOLD, INK, RED, at, box, clamp, dot, during, ease, line, mix, n, oval, paint, range, shape, text, turned } from "./drawing.mjs";
import { cannonball, banner, hump, monster, ship, splash } from "./crew.mjs";
import { ISLANDS } from "./islands.mjs";

// seconds at each island, and the five the ship calls at
const STOP = 3.8;
const CALLS = ["sweet-ranker", "hot-sauce-3d", "op-shop-guide", "clash-hub", "diego"];
const [SWEETS, SAUCE, OPSHOP, CLASH, OWL] = CALLS.map((_, i) => i * STOP);
export const LENGTH = STOP * CALLS.length;
export const STILL = SAUCE + 2.5;

export const cloud = shape("M-150 22Q-176 6 -140 -8Q-146 -44 -104 -44Q-92 -84 -46 -74Q-16 -108 26 -82Q66 -92 78 -56Q118 -58 122 -20Q168 -8 150 22Q140 32 120 30H-128Q-146 32 -150 22z", paint("cloud")) + line("M-128 0q-6 -26 20 -28q18 0 14 18M-60 -40q0 -26 28 -26q24 2 16 26q-8 12 -20 4M36 -44q6 -24 30 -16q18 10 6 28M84 -16q14 -14 28 0", "#fff3d2", 5, 'opacity=".75"') + shape("M-152 20Q-140 10 -110 14Q-60 2 0 16T150 20Q142 32 120 30H-128Q-146 32 -152 20z", "#8a5a6a", 'opacity=".45"');
const clouds = (moves, w, length, list) => list.map(([start, y, size]) => moves(t => {
  const wide = w + 400, x = ((start * wide - t / length * wide + 2 * wide) % wide) - 200;
  return { x, y, wide: size, tall: size, see: x < -185 || x > w + 185 ? 0 : 1 };
}, cloud)).join("");
export const sky = (w, horizon, sun = 0.68) => box(0, 0, w, horizon + 20, paint("sky")) + at(w * sun, horizon - 34, dot(0, 0, 230, paint("sun")) + dot(0, 0, 40, "#fff6cf"));

// a row of waves: how far apart, how tall, how deep the water under them, how many go past in a loop
const WAVES = { far: [150, 9, 120, 14, 2, 0.35, 0], mid: [190, 17, 170, 19, 4, 0.6, 1], near: [230, 24, 190, 27, 5, 0.8, 2], front: [280, 30, 300, 33, 6, 0.95, 3] };
export function waves({ moves, drifts, time }, name, w, y) {
  const [gap, tall, depth, speed, bob, foam, lag] = WAVES[name];
  const each = range(Math.ceil(w / gap) + 2);
  const top = `M${-gap} ${y}${each.map(() => `q${n(gap * 0.2)} ${n(-tall * 0.2)} ${n(gap * 0.36)} ${-tall}q${n(gap * 0.12)} ${n(-tall * 0.1)} ${n(gap * 0.22)} ${n(tall * 0.5)}q${n(gap * 0.16)} ${n(tall * 0.5)} ${n(gap * 0.42)} ${n(tall * 0.5)}`).join("")}`;
  const crests = each.map(i => { const x = (i - 1) * gap;
    return shape(`M${n(x + gap * 0.1)} ${n(y - tall * 0.12)}q${n(gap * 0.12)} ${n(-tall * 0.2)} ${n(gap * 0.26)} ${n(-tall * 0.88)}q${n(gap * 0.12)} ${n(-tall * 0.1)} ${n(gap * 0.22)} ${n(tall * 0.5)}q${n(-gap * 0.14)} ${n(-tall * 0.12)} ${n(-gap * 0.2)} ${n(tall * 0.1)}q${n(-gap * 0.08)} ${n(tall * 0.36)} ${n(-gap * 0.28)} ${n(tall * 0.28)}z`, "#e6fff4", `opacity="${foam}"`)
      + line(`M${n(x + gap * 0.5)} ${n(y + tall * 0.55)}q${n(gap * 0.12)} ${n(tall * 0.3)} ${n(gap * 0.3)} ${n(tall * 0.12)}M${n(x + gap * 0.12)} ${n(y + tall * 0.9)}q${n(gap * 0.1)} ${n(tall * 0.3)} ${n(gap * 0.24)} ${n(tall * 0.1)}`, "#8ff0d8", n(Math.max(2, tall * 0.09)), `opacity="${n(foam * 0.7)}"`); }).join("");
  const goes = Math.max(1, Math.round(speed * time.length / LENGTH));
  return moves(t => ({ y: bob * time.swing(t, 2.7, lag) }), drifts(gap, goes, shape(`${top}V${y + depth}H${-gap}z`, paint(name)) + crests));
}
const night = (w, h, low) => box(0, 0, w, h, "#0f2340") + range(Math.round(w / 17)).map(i => dot((i * 83.7) % w, 14 + (i * 61) % low, 1.4 + (i % 3) * 0.8, "#fff6d8")).join("") + at(w * 0.2, 110, dot(0, 0, 70, paint("lamp"), 'opacity=".5"') + dot(0, 0, 30, "#fff3cf") + dot(-8, -6, 6, "#e0cfa0") + dot(9, 8, 4, "#e0cfa0"));
export const speckles = (w, h, count) => range(count).map(i => dot((i * 137.5) % w, (i * 89.3) % h, 0.8 + (i % 4) * 0.4, i % 3 ? CREAM : "#2b1310", 'opacity=".2"')).join("");

const MARKS = {
  "sweet-ranker": shape("M-26 12Q-22 -14 0 -20Q22 -14 26 12z", "#8a5138") + dot(-12, -22, 9, "#e2475a") + line("M-12 -13V8", INK, 2.5) + dot(12, -18, 7, "#4fb3a4") + line("M12 -11V8", INK, 2.5),
  "hot-sauce-3d": shape("M-28 12L-8 -26H8L28 12z", "#6a3a34") + shape("M-8 -26H8L5 -8L0 -2L-5 -10z", "#d9391c"),
  "op-shop-guide": shape("M-28 12Q0 -8 28 12z", "#8a5138") + shape("M-14 4V-14H14V4z", "#4f9a92") + shape("M-19 -13L-10 -26H10L19 -13z", "#c0553a"),
  "clash-hub": shape("M-28 12Q0 -6 28 12z", "#8a5138") + shape("M-18 4V-22H-6V4z", "#3f7fc6") + shape("M6 4V-22H18V4z", "#cf4a3a") + line("M-6 -8H6", INK, 3),
  diego: shape("M-22 12Q-26 -10 -18 -28L-8 -20H8L18 -28Q26 -10 22 12z", "#6a4a4a") + dot(-8, -8, 6, "#ffcf4a") + dot(8, -8, 6, "#ffcf4a") + dot(-8, -8, 2.5, INK) + dot(8, -8, 2.5, INK),
};
const compass = (moves, { swing }) => dot(0, 0, 34, "none", 'stroke="#5a3018" stroke-width="3"') + range(8).map(i => turned(i * 45, shape(i % 2 ? "M0 -24L4 -4H-4z" : "M0 -44L6 -6L0 0L-6 -6z", i % 2 ? "#a56f3a" : "#5a3018"))).join("") + moves(t => ({ turn: 18 * swing(t, 1.7) + 8 * swing(t, 3.8) }), shape("M0 -28L5 0H-5z", RED) + shape("M0 28L5 0H-5z", CREAM)) + dot(0, 0, 4, GOLD);

function chart({ moves, time }, { w, h, map, points, bends, compassAt, nameAt }, sailed) {
  const { swing } = time;
  const torn = [22, 8, 18, 4, 14, 2, 20, 8, 4, 16, 2, 12, 4, 18];
  const steps = Math.ceil((w + 40) / 58);
  const edge = `M-10 ${map + 22}${range(steps).map(i => `L${n(-10 + (i + 1) * (w + 20) / steps + (i < steps - 1 ? i * 7 % 16 : 0))} ${map + torn[(i + 1) % torn.length]}`).join("")}V${h + 10}H-10z`;
  const route = `M${points[0]}${bends.map((bend, i) => `Q${bend} ${points[i + 1]}`).join("")}`;
  const along = p => {
    if (p < 0) return [points[0][0] + p * 70, points[0][1] - p * 20];
    if (p >= 4) return [points[4][0] + (p - 4) * 110, points[4][1] + (p - 4) * 30];
    const i = Math.floor(p), u = p - i;
    return [0, 1].map(k => (1 - u) ** 2 * points[i][k] + 2 * u * (1 - u) * bends[i][k] + u * u * points[i + 1][k]);
  };
  return shape(edge, "#1a0d0a", 'opacity=".5" transform="translate(0 -9)"') + shape(edge, paint("paper")) + line(edge, "#6a3a1c", 5, 'opacity=".55"')
    + range(Math.round(w / 58)).map(i => line(`M${(i * 97) % (w - 40) + 10} ${map + 46 + (i * 53) % (h - map - 70)}q6 -7 12 0t12 0`, "#8a5a30", 2.4, 'opacity=".6"')).join("") + line(route, "#8a2c1c", 4.5, 'stroke-dasharray="3 13"')
    + points.map(([x, y], i) => at(x, y, line("M-34 14Q0 22 34 14", "#5a3018", 3) + MARKS[CALLS[i]], " scale(1.15)") + moves(t => ({ x, y: y - 6, wide: 1 + 0.08 * swing(t, 1), tall: 1 + 0.08 * swing(t, 1), see: during(t, i * STOP + 0.1, i * STOP + 3.1, 0.2) }), oval(0, 0, 47, 40, "none", 'stroke="#b5281a" stroke-width="5" stroke-dasharray="60 6"'))).join("")
    + moves(t => { const [x, y] = along(sailed(t) - 0.3); return { x: x - 8, y: y + 4, see: t > 0.6 && t < LENGTH - 0.6 ? 1 : 0, turn: 6 * swing(t, 1.4) }; }, line("M-22 6q6 -16 12 0M-6 6q6 -16 12 0", "#1d3f4d", 5) + line("M10 8V-10q2 -10 12 -6", "#1d3f4d", 6) + dot(20, -13, 1.6, "#ffe08a"))
    + moves(t => { const [x, y] = along(sailed(t)); return { x, y: y - 42, see: clamp(t / 0.3) * clamp((LENGTH - t) / 0.3), turn: 5 * swing(t, 1.2) }; }, shape("M-20 0Q0 6 22 -2L14 14H-12z", "#4a2418") + line("M-2 0V-28", INK, 3) + shape("M0 -28Q18 -18 0 -6z", CREAM, 'stroke="#4a2418" stroke-width="2"') + shape("M-4 -25Q-16 -16 -4 -6z", "#c0553a"))
    + text(nameAt, h - 26, "The voyage of Arleia Hebberd", 40, "#4a1f12") + line(`M${nameAt - 262} ${h - 38}h54M${nameAt + 208} ${h - 38}h54`, "#8a2c1c", 3) + at(...compassAt, compass(moves, time)) + box(0, map - 10, w, h - map + 20, paint("burnt"));
}

export function voyage(animation, layout, projects) {
  const { moves, time } = animation;
  const { swing } = time;
  const { w, h, horizon, levels, isle, boat, beast, title } = layout;
  // which island is in front, counting up. it slows right down at each one
  const sailed = t => { const stop = Math.floor(t / STOP), u = t / STOP - stop; return stop + (u < 0.76 ? mix(-0.06, 0.06, u / 0.76) : mix(0.06, 0.94, ease((u - 0.76) / 0.24))); };

  // the monster's day out: steals a lolly, eats a volcano's worth of chilli, finds a hat, gets hit by a cannonball
  const bonk = CLASH + 1.75;
  const hurt = t => { const u = (t - bonk) / 0.5; return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; };
  const snatch = t => during(t, 1.05, 1.5, 0.2);
  const under = t => Math.min(250, 250 * (1 - ease((t - 0.35) / 0.7)) + 250 * ease((t - OWL - 2.3) / 1.2) + 205 * during(t, 2.7, SAUCE + 0.9, 0.5) + 215 * during(t, OPSHOP - 0.5, OPSHOP + 1.35, 0.45) + 70 * during(t, CLASH - 0.4, CLASH + 0.8, 0.4));
  const breathing = t => during(t, SAUCE + 1.9, SAUCE + 3, 0.18);
  const dressed = OPSHOP + 1.5;
  const acting = {
    hot: t => during(t, SAUCE + 1.35, SAUCE + 3.2, 0.5),
    fire: breathing,
    jaw: t => 4 + 20 * snatch(t) + 24 * during(t, SAUCE + 1.25, SAUCE + 3.05, 0.2) + 10 * during(t, dressed + 0.1, dressed + 1.2, 0.2) + 16 * hurt(t) + 14 * during(t, OWL + 1, OWL + 2.2, 0.2),
    tilt: t => 3 * swing(t, 1.9) - 16 * snatch(t) - 10 * during(t, SAUCE + 1.2, SAUCE + 1.85) + 8 * during(t, SAUCE + 1.9, SAUCE + 3, 0.2) - 18 * hurt(t) + 5 * Math.sin(t * 14) * during(t, 1.7, 2.7, 0.2),
    look: t => during(t, CLASH + 0.6, CLASH + 1.9, 0.2) + during(t, OWL + 0.7, OWL + 3) - 0.2,
    brow: t => during(t, SAUCE + 1.2, SAUCE + 1.9, 0.2) + hurt(t) + during(t, OWL + 0.9, OWL + 3.2, 0.2),
    lolly: t => t > SWEETS + 1.5 && t < SAUCE + 1.2,
    dressed: t => t > dressed,
  };
  const dark = t => during(t, OWL - 0.7, LENGTH - 0.05, 0.8);
  const recoil = t => during(t, SAUCE + 1.95, SAUCE + 3.2);

  const islands = CALLS.map((slug, i) => moves(t => {
    const away = ((i - sailed(t) + CALLS.length * 1.5) % CALLS.length) - CALLS.length / 2;
    return { x: isle[0] + away * w * 1.02, y: isle[1] + 3 * swing(t, 3.2, i), wide: isle[2], tall: isle[2], see: Math.abs(away) < 0.92 ? 1 : 0 };
  }, ISLANDS[slug](moves, time))).join("");
  const ball = moves(t => {
    const coming = (t - bonk + 0.8) / 0.8, falling = (t - bonk) / 0.7, [x, y] = [beast[0] + 52, beast[1] - 268];
    if (coming < 0 || falling > 1) return { see: 0 };
    if (falling < 0) return { x: mix(isle[0] - 60, x, coming), y: mix(isle[1] - 150, y, coming) - Math.sin(coming * Math.PI) * 60 };
    return { x: x + falling * 110, y: y - 60 * Math.sin(falling * Math.PI) + falling * falling * 300 };
  }, cannonball());
  const ours = moves(t => ({ x: boat[0] + 12 * swing(t, 6.3) + 20 * recoil(t), y: boat[1] + 7 * swing(t, 2.1), turn: 2.6 * swing(t, 2.1, 1.1) - 3 * recoil(t), wide: boat[2], tall: boat[2] }), ship(moves, time));
  const theirs = moves(t => ({ x: beast[0] - 104 + 4 * swing(t, 2.4), y: beast[1] + 8 + 7 * swing(t, 1.6) + 30 * ease((under(t) - 120) / 60) }), hump())
    + moves(t => ({ x: beast[0] + 3 * swing(t, 2.4), y: beast[1] + under(t) + 5 * swing(t, 1.7), wide: beast[2], tall: beast[2], turn: 2 * swing(t, 2.4, 1) }), monster(moves, acting));
  const splashes = [0.35, SAUCE + 0.95, OPSHOP + 1.4, OWL + 3.1].map(start => moves(t => { const u = (t - start) / 0.7; return { x: beast[0], y: beast[1] + 6, wide: 0.7 + u * 0.7, tall: Math.sin(clamp(u) * Math.PI), see: u > 0 && u < 1 ? 1 : 0 }; }, splash())).join("");
  const names = CALLS.map((slug, i) => {
    const { island, title: project } = projects.find(p => p.slug === slug);
    return moves(t => { const u = during(t, i * STOP + 0.15, i * STOP + 3.05); return { x: title[0], y: title[1], wide: 0.9 + 0.1 * u, tall: 0.9 + 0.1 * u, see: u }; },
      text(0, 6, island, 62, "#2b1310", "Title", "middle", 'stroke="#2b1310" stroke-width="12" stroke-linejoin="round" opacity=".55"') + text(0, 6, island, 62, CREAM) + at(0, 24, banner(150)) + text(0, 56, project, 25, CREAM, "Words", "middle", 'stroke="#2b1310" stroke-width="5" paint-order="stroke" stroke-linejoin="round"'));
  }).join("");

  return sky(w, horizon) + clouds(moves, w, LENGTH, [[0.12, 150, 0.8], [0.55, 96, 1.05], [0.9, 190, 0.7], [0.32, 250, 0.6]]) + moves(t => ({ see: 0.82 * dark(t) }), night(w, horizon + 20, horizon - 60))
    + waves(animation, "far", w, levels[0]) + islands + waves(animation, "mid", w, levels[1]) + ball + ours + waves(animation, "near", w, levels[2]) + theirs + waves(animation, "front", w, levels[3]) + splashes
    + moves(t => ({ see: 0.42 * dark(t) }), box(0, 0, w, h, "#0b1f3c")) + moves(t => ({ x: boat[0] - 130, y: boat[1] - 100, see: dark(t) }), dot(0, 0, 90, paint("lamp"), 'opacity=".6"'))
    + names + chart(animation, layout, sailed) + speckles(w, h, Math.round(w * h / 7000));
}
export const WIDE = { w: 1000, h: 790, horizon: 334, levels: [342, 382, 496, 556], isle: [488, 358, 1], boat: [700, 508, 0.86], beast: [286, 552, 1], map: 588, title: [500, 62], nameAt: 520, compassAt: [82, 690], points: [[208, 694], [364, 654], [520, 694], [680, 654], [850, 692]], bends: [[270, 616], [440, 728], [596, 624], [780, 616]] };
export const PHONE = { w: 640, h: 950, horizon: 372, levels: [380, 424, 548, 610], isle: [318, 398, 1.04], boat: [414, 560, 0.9], beast: [118, 604, 1.02], map: 646, title: [320, 66], nameAt: 320, compassAt: [72, 712], points: [[92, 846], [212, 768], [330, 852], [440, 770], [556, 852]], bends: [[146, 758], [262, 886], [380, 754], [512, 758]] };
