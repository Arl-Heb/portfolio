// the ship and the sea monster. both stand on the water at 0,0 and face right
import { CREAM, GOLD, INK, at, box, dot, line, mix, n, oval, paint, range, shape, turned } from "./drawing.mjs";

const lantern = (moves, { swing }, x, y, size) => at(x, y, moves(t => ({ turn: 8 * swing(t, 1.9, x) }), dot(0, 14, 34, paint("lamp")) + line("M0 0V6", INK, 2.5) + shape("M-6 6H6L8 22H-8z", "#ffe08a") + line("M-7 6H7M-8 22H8M0 6V22", "#4a2a1c", 2.5)), ` scale(${size})`);
const sail = (moves, { swing }, x, y, w, h, colour, lag, extra = "") => at(x, y, line(`M${-w / 2 - 6} 0H${w / 2 + 6}`, "#5a3324", 7) + moves(t => ({ wide: 1 + 0.05 * swing(t, 2.1, lag), tall: 1 + 0.015 * swing(t, 2.7, lag) }),
  shape(`M${-w / 2} 0H${w / 2}Q${w / 2 + 30} ${h * 0.5} ${w / 2 + 4} ${h}Q0 ${h - 22} ${-w / 2 + 4} ${h}Q${-w / 2 + 30} ${h * 0.5} ${-w / 2} 0z`, paint(colour))
  + shape(`M${n(w * 0.12)} 0H${w / 2}Q${w / 2 + 30} ${h * 0.5} ${w / 2 + 4} ${h}Q${n(w * 0.4)} ${h - 10} ${n(w * 0.18)} ${h - 11}Q${n(w * 0.4)} ${h * 0.5} ${n(w * 0.12)} 0z`, "#5a2a20", 'opacity=".18"')
  + line(`M${n(-w * 0.22)} 3Q${n(-w * 0.08)} ${h * 0.5} ${n(-w * 0.2)} ${h - 10}M${n(w * 0.08)} 3Q${n(w * 0.28)} ${h * 0.5} ${n(w * 0.14)} ${h - 12}`, "#6a4030", 2, 'opacity=".45"') + extra));

export function ship(moves, time) {
  const { swing } = time;
  const patch = shape("M-36 18l18 -3l3 18l-18 3z", "#4f9a92") + line("M-36 18l18 -3l3 18l-18 3z", "#6a4030", 1.6, 'stroke-dasharray="3 4"');
  const star = at(6, 40, shape("M0 -26l6 18h19l-15 12l6 19l-16 -11l-16 11l6 -19l-15 -12h19z", "#ffe3a0"));
  const flag = shape("M0 -26Q-20 -34 -38 -24T-76 -26L-64 -10L-76 6Q-56 10 -38 6T0 6z", "#22303c") + at(-32, -10, line("M-13 -8L13 8M13 -8L-13 8", "#ffe3a0", 4) + shape("M13 8l5 5l-6 -2zM-13 8l-5 5l6 -2z", "#ffe3a0") + dot(0, -10, 4.5, "#ffe3a0"));
  const masts = line("M-36 -60L-44 -246M52 -56L50 -286", "#4f2c1e", 11) + line("M-39 -60L-46 -246M49 -56L47 -286", "#8a5a3a", 3) + line("M50 -280L142 -86M50 -280L-44 -240L-116 -96M-44 -240L-120 -104M50 -240L118 -84", "#3a2420", 2);
  const sails = sail(moves, time, -42, -214, 84, 66, "redsail", 1) + sail(moves, time, -40, -144, 100, 62, "sail", 2, patch) + sail(moves, time, 52, -256, 90, 70, "sail", 3) + sail(moves, time, 54, -180, 116, 90, "redsail", 4, star);
  const hull = shape("M-150 -112Q-140 -40 -104 14Q0 34 96 14Q138 -14 158 -70Q126 -58 92 -58L88 -44H-52L-62 -78H-96L-104 -108z", paint("hull")) + shape("M-104 14Q0 34 96 14Q138 -14 158 -70Q150 -62 140 -62Q118 -18 84 -8Q0 8 -112 -6z", "#231216", 'opacity=".5"')
    + line("M-142 -84Q-120 -72 -98 -74M-136 -62Q-90 -40 -54 -40M-52 -28Q20 -18 100 -36M-122 -24Q0 6 122 -30", "#2f1a1a", 3, 'opacity=".75"') + line("M-150 -112L-104 -108L-96 -78H-62L-52 -44H88L92 -58Q126 -58 158 -70", "#e0a35a", 6);
  const bow = shape("M158 -70Q178 -88 196 -84Q186 -76 188 -68Q176 -60 160 -58z", "#e0a35a") + line("M140 -66L214 -112", "#5a3324", 7) + shape("M142 -76L206 -110L112 -214z", paint("sail")) + shape("M172 -92L206 -110L112 -214z", "#5a2a20", 'opacity=".16"');
  const windows = [[-124, -92], [-104, -86]].map(([x, y]) => shape(`M${x - 8} ${y + 18}v-14q8 -10 15 0v14z`, GOLD) + line(`M${x} ${y + 18}v-18`, "#4a2a1c", 2)).join("");
  const cannons = range(4).map(i => at(-32 + i * 34, -22 - Math.abs(i - 1.5), box(-9, -8, 18, 16, "#2a1618", 2) + box(-9, -12, 18, 5, "#c0553a", 1) + dot(4, 1, 5, "#5a5560") + dot(5, 1, 2.5, "#1a1216"))).join("");
  return masts + sails + moves(t => ({ x: 50, y: -284, tall: 1 + 0.12 * swing(t, 1), turn: 4 * swing(t, 1.5) }), flag) + hull + bow + windows + cannons
    + lantern(moves, time, -146, -132, 1) + lantern(moves, time, 96, -86, 0.8) + line("M-146 -112V-134", "#5a3324", 5);
}

const teeth = (from, to, y, count, way, size = 9) => range(count).map(i => { const x = mix(from, to, i / (count - 1)); return shape(`M${n(x - 4)} ${y}L${n(x + 4)} ${y}L${n(x + 1)} ${y + way * (size + (i % 3) * 4)}z`, i === 2 ? "#ffc83c" : "#fff3d6"); }).join("");

// what it's doing, over time. a scene passes in only the parts it needs
const CALM = { jaw: () => 4, tilt: () => 0, look: () => 0, brow: () => 0, hot: () => 0, fire: () => 0, lolly: () => false, dressed: () => false };

export function monster(moves, acting = {}) {
  const act = { ...CALM, ...acting };
  const only = (when, what) => moves(t => ({ see: when(t) ? 1 : 0 }), what);
  const blush = d => moves(t => ({ see: 0.8 * act.hot(t) }), shape(d, "#e8361c"));
  const neck = "M-62 60Q-74 -40 -30 -92Q0 -128 -14 -168Q0 -206 44 -196L58 -150Q40 -110 36 -70Q26 -10 52 60z";
  const upper = "M-34 -6Q-30 -54 14 -58Q46 -62 62 -40Q102 -38 118 -18Q124 -4 114 4L20 8Q-10 14 -34 -6z";
  const jaw = "M-22 -4Q20 6 98 0Q112 0 108 10Q92 26 40 28Q-10 28 -22 -4z";
  const chin = "M-22 -4Q20 14 98 8Q112 0 108 10Q92 26 40 28Q-10 28 -22 -4z";
  const spikes = [[-60, 10, -70], [-62, -30, -65], [-48, -70, -50], [-26, -104, -40], [-14, -140, -62]].map(([x, y, angle]) => at(x, y, turned(angle, shape("M-13 4Q-8 -26 4 -38Q12 -18 13 6z", "#d9603a") + shape("M4 -38Q12 -18 13 6L3 5z", "#8a2c2a")))).join("");
  const belly = shape("M58 -150Q40 -110 36 -70Q26 -10 52 60H14Q0 -10 14 -72Q26 -110 30 -150z", paint("belly")) + range(9).map(i => line(`M${n(30 - i * 2.4 + (i > 5 ? (i - 5) * 4 : 0))} ${-138 + i * 22}q12 7 ${22 - i} 1`, "#8a5138", 3, 'opacity=".7"')).join("");
  const spots = [[-46, -20, 8], [-40, 16, 11], [-34, -60, 7], [-8, -110, 6], [-20, -6, 6]].map(([x, y, r]) => dot(x, y, r, "#8fd6bd", 'opacity=".35"')).join("");
  const scarf = shape("M-22 -146Q10 -128 58 -146L60 -124Q14 -104 -24 -124z", "#d9a13c") + line("M-10 -141l-2 18M8 -136v18M28 -136l2 17M46 -141l3 16", "#c0405a", 6) + shape("M34 -128L58 -132L70 -82L46 -76z", "#d9a13c") + line("M40 -112l24 -5M44 -94l24 -5", "#c0405a", 6);
  const hat = at(14, -54, turned(-8, shape("M-44 6Q0 -12 54 4Q30 16 0 15T-44 6z", "#5b3a6a") + shape("M-24 0Q-26 -38 6 -40Q34 -38 32 0Q4 -8 -24 0z", "#7a4a86") + shape("M-25 -3Q4 -12 33 -3L32 -14Q4 -22 -25 -13z", GOLD) + shape("M28 -12Q58 -34 50 -62Q34 -48 22 -14z", "#4fb3a4")));
  const lolly = at(96, 2, turned(62, line("M0 0V-44", "#f7ead2", 6) + dot(0, -58, 19, "#fff1dc") + line("M0 -58q6 -8 9 0t-10 10t-11 -13t17 -11", "#e2475a", 4)));
  const frill = [-1, 0, 1].map(i => at(-26, -14, turned(-64 + i * 32, shape("M0 0Q-10 -30 4 -58Q18 -30 12 0z", i ? "#d9603a" : "#f0884a")))).join("");
  const mouth = moves(t => ({ x: -6, y: 2, turn: act.jaw(t) }), shape(jaw, "#7a2230") + shape(chin, paint("belly")) + blush(chin) + shape("M20 6Q60 -8 88 8Q60 16 20 10z", "#e2556a") + teeth(48, 102, 6, 5, -1));
  const eye = dot(34, -38, 15, "#ffe08a") + moves(t => ({ x: 34 + act.look(t) * 5, y: -37 }), oval(2, 0, 5, 9, INK)) + moves(t => ({ y: -act.brow(t) * 9 }), shape("M12 -52Q30 -62 56 -40L52 -32Q34 -48 12 -44z", "#163440"));
  const fire = shape("M0 -8Q50 -50 96 -44Q84 -30 128 -30Q176 -26 214 -52Q200 -18 226 0Q196 0 210 28Q170 14 130 34Q132 18 92 34Q50 34 0 10z", paint("fire")) + shape("M4 -4Q50 -24 100 -18Q90 -8 146 -4Q96 4 104 14Q50 16 4 6z", "#fff3a8");
  const head = frill + mouth + only(act.lolly, lolly) + shape(upper, paint("scales")) + blush(upper) + shape("M62 -40Q102 -38 118 -18Q92 -28 62 -26z", "#8fd6bd", 'opacity=".5"') + teeth(34, 110, 3, 7, 1) + oval(104, -22, 5, 3.5, "#12303a") + eye
    + dot(-8, -16, 5, "#8fd6bd", 'opacity=".4"') + dot(4, -8, 4, "#8fd6bd", 'opacity=".4"') + only(act.dressed, hat)
    + moves(t => { const size = act.fire(t); return { x: 112, y: 6, wide: Math.max(0.01, size * (1 + 0.1 * Math.sin(t * 50))), tall: Math.max(0.01, size * (1 + 0.16 * Math.sin(t * 41))), see: size > 0.02 ? 1 : 0 }; }, fire);
  return spikes + shape(neck, paint("scales")) + blush(neck) + belly + spots + only(act.dressed, scarf) + at(16, -188, moves(t => ({ turn: act.tilt(t) }), head));
}
export const hump = () => shape("M-52 40Q-44 -30 0 -32Q44 -30 52 40z", paint("scales")) + shape("M-10 -30Q-6 -58 10 -66Q16 -46 14 -28z", "#d9603a") + dot(-18, -6, 6, "#8fd6bd", 'opacity=".35"') + dot(12, 2, 8, "#8fd6bd", 'opacity=".35"');
export const cannonball = () => dot(0, 0, 11, "#2a2430") + dot(-3, -4, 3, "#8a8494");
export const splash = () => shape("M-90 6Q-96 -50 -60 -74Q-56 -30 -40 -10Q-36 -84 -6 -104Q-4 -40 14 -14Q30 -80 62 -78Q54 -30 90 6Q40 22 0 20T-90 6z", "#d8fff0", 'opacity=".9"') + shape("M-60 8Q-58 -26 -40 -40Q-34 -10 -10 -4Q2 -40 20 -50Q28 -10 60 8Q0 20 -60 8z", "#8ff0d8");
export const banner = (width, colour = CREAM) => line(`M${-width} 0Q${-width * 0.55} -6 -20 0M${width} 0Q${width * 0.55} -6 20 0`, colour, 3) + shape("M0 -8l8 8l-8 8l-8 -8z", GOLD);
