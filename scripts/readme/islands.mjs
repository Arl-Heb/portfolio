// one island for each project. they stand on 0,0, about 290 wide and 200 tall.
// `moves(where, what)` animates a piece, `swing(t, seconds)` goes from -1 to 1 and
// back, and `again(t, seconds)` counts from 0 to 1 over and over
import { CREAM, FOAM, GOLD, INK, at, box, dot, line, n, oval, paint, range, shape, text, turned } from "./drawing.mjs";

const shore = (w, sand) => shape(`M${-w} 8Q${n(-w * 0.8)} -16 ${n(-w * 0.45)} -14T${n(w * 0.2)} -18T${n(w * 0.8)} -12Q${w} -6 ${n(w * 1.05)} 8z`, sand) + shape(`M${n(-w * 1.1)} 10Q${n(-w * 0.6)} -2 0 4T${n(w * 1.12)} 10z`, FOAM, 'opacity=".7"');
const palm = (leaf, trunk = "#6a4030") => line("M0 0Q6 -34 -2 -66", trunk, 8) + at(-2, -66, [-100, -50, 0, 45, 95].map(a => turned(a, shape("M0 0Q10 -20 32 -18Q18 -4 0 0z", leaf))).join(""));
const pine = (x, y, size) => at(x, y, box(-4, -10, 8, 12, "#3a2420") + range(3).map(i => shape(`M${-30 + i * 7} ${-8 - i * 26}Q0 ${-22 - i * 26} ${30 - i * 7} ${-8 - i * 26}L0 ${-58 - i * 24}z`, paint("pine"))).join("") + shape("M0 -106L30 -8Q14 -16 2 -16z", "#0e2a30", 'opacity=".35"'), ` scale(${size})`);
const crate = (x, y, size, colour = "#a5653a") => at(x, y, box(-size / 2, -size, size, size, colour, 2) + line(`M${n(-size * 0.4)} ${n(-size * 0.9)}L${n(size * 0.4)} ${n(-size * 0.1)}`, "#6a3a26", size * 0.12) + box(-size / 2, -size, size, size, "none", 2, `stroke="#6a3a26" stroke-width="${n(size * 0.12)}"`));
const pants = colour => shape("M-10 0H10L16 20Q20 36 10 42H3L0 26L-3 42H-10Q-20 36 -16 20z", colour) + box(-10, -2, 20, 5, INK, 1, 'opacity=".35"') + line("M-10 42h7M3 42h7", GOLD, 2.4);

function lollies() {
  const lollipop = (x, y, r, colour) => at(x, y, line(`M0 0L4 ${r + 88}`, "#f7ead2", 8) + line(`M3 0L7 ${r + 88}`, "#c9a98a", 2.5) + dot(0, 0, r, "#fff1dc") + line(`M0 0q${n(r * 0.3)} ${n(-r * 0.35)} ${n(r * 0.5)} 0t${n(-r * 0.55)} ${n(r * 0.55)}t${n(-r * 0.6)} ${n(-r * 0.65)}t${n(r * 0.9)} ${n(-r * 0.65)}t${n(r * 0.6)} ${n(r * 0.95)}`, colour, n(r * 0.2)) + shape(`M${n(-r * 0.6)} ${n(-r * 0.5)}q${n(r * 0.3)} ${n(-r * 0.4)} ${n(r * 0.7)} ${n(-r * 0.35)}q${n(-r * 0.4)} ${n(r * 0.1)} ${n(-r * 0.7)} ${n(r * 0.35)}z`, "#fff", 'opacity=".7"'));
  return shape("M-120 -8Q-104 -70 -66 -104Q-46 -150 -8 -168Q30 -160 48 -112Q92 -80 116 -8z", paint("chocolate")) + shape("M-8 -168Q30 -160 48 -112Q92 -80 116 -8H40Q34 -90 -8 -168z", "#2f1718", 'opacity=".35"')
    + shape("M-66 -104Q-46 -150 -8 -168Q30 -160 48 -112q-6 16 -14 0q-8 -10 -14 8q-6 26 -16 4q-6 -16 -16 0q-6 34 -18 6q-8 -18 -18 -2q-10 12 -18 -8z", "#f79ab0") + shape("M-46 -122Q-30 -150 -8 -160Q-22 -138 -30 -116z", "#ffd5dc")
    + shore(140, "#f6d9b0") + lollipop(-86, -122, 34, "#e2475a") + lollipop(94, -96, 26, "#35a08f")
    + at(58, -8, line("M0 0Q-8 -40 4 -78", "#fff4e4", 13) + line("M-3 -8l10 -7M-5 -28l11 -7M-4 -48l11 -7M0 -68l10 -7", "#e2475a", 6) + at(5, -80, [-70, -30, 15, 60, 100].map(a => turned(a, shape("M0 0Q8 -26 34 -26Q20 -10 0 0z", "#6cbf5a"))).join("")) + dot(2, -74, 6, "#e8622d") + dot(11, -70, 6, "#e8622d"))
    + [[-112, -10, 13], [-90, -6, 10], [20, -8, 15], [40, -4, 10]].map(([x, y, r], i) => dot(x, y, r, i % 2 ? "#f0c93c" : "#e8552d") + dot(x - r * 0.3, y - r * 0.35, r * 0.28, "#fff", 'opacity=".7"')).join("")
    + at(-34, -6, shape("M-11 0V-22q0 -6 5 -9v-9h12v9q5 3 5 9V0z", "#fffaf0") + shape("M3 0V-40h3v9q5 3 5 9V0z", "#e2cdb4"));
}

function volcano(moves, { again }) {
  const chillies = [-14, 2, 16].map((x, i) => shape(`M${x - 4} -60q-2 24 ${i % 2 ? 8 : -4} 30q8 -10 9 -30z`, "#d92f22")).join("");
  return range(3).map(i => moves(t => { const u = again(t, 2.4, i / 3); return { x: -6 + u * 50, y: -190 - u * 110, wide: 0.5 + u * 1.3, tall: 0.5 + u * 1.3, see: Math.sin(u * Math.PI) * 0.85 }; }, shape("M-34 14Q-46 -8 -22 -14Q-14 -36 8 -26Q34 -30 32 -6Q44 12 20 16z", "#5a3b46") + shape("M-22 -14Q-14 -36 8 -26Q-2 -20 -6 -8z", "#e08a5a"))).join("")
    + shape("M-132 -8Q-84 -40 -62 -108L-34 -186H26L52 -112Q80 -44 128 -8z", paint("volcano")) + shape("M-34 -186H26L52 -112Q80 -44 128 -8H44Q30 -100 -4 -186z", "#1a1020", 'opacity=".4"') + oval(-4, -186, 31, 9, "#ffb02e")
    + shape("M-32 -186Q-4 -174 26 -186Q34 -150 26 -128q-6 14 -11 -2q-5 -20 -12 0Q8 -70 -6 -44q-12 16 -14 -10Q-16 -96 -26 -110q-8 18 -12 2Q-40 -150 -32 -186z", "#e23c1b") + line("M-22 -178Q-26 -140 -20 -122M-2 -172Q-6 -110 -10 -64M16 -176Q20 -156 18 -138", "#ff9a3c", 5)
    + range(5).map(i => moves(t => { const u = again(t, 1.25, i / 5); return { x: -4 + (i - 2) * 30 * u, y: -188 - Math.sin(u * Math.PI) * (58 + i % 3 * 16) + u * 22, see: u < 0.92 ? 1 : 0 }; }, dot(0, 0, 6 - i % 3, "#ff8a2e"))).join("") + shore(146, "#c98a5a")
    + [[-98, 1], [92, -0.9], [62, 0.7]].map(([x, size]) => at(x, -8, palm("#4f8a4a") + chillies, ` scale(${size} ${Math.abs(size)})`)).join("")
    + at(-40, -2, box(-13, -42, 26, 42, "#c8321f", 6) + box(-13, -30, 26, 18, "#f6e3b0") + text(0, -15, "HOT", 14, "#8a1c14") + box(-6, -52, 12, 11, "#c8321f") + oval(0, -56, 10, 8, "#7a4a2c"));
}

function opShop(moves, { swing }) {
  const washing = [[-104, -78, "#e2b03c", 0], [-78, -80, "#c0405a", 1], [84, -90, "#3f7fa6", 0], [104, -92, "#e8dfc4", 1]];
  return shape("M-136 -6Q-110 -50 -60 -56Q-20 -84 40 -66Q104 -56 134 -6z", paint("rock")) + shore(146, "#e9c48a")
    + at(6, -60, shape("M-58 0L-66 -78L52 -88L60 0z", "#5fa39a") + shape("M8 -84L52 -88L60 0H14z", "#2f6a70", 'opacity=".55"') + shape("M-80 -72L-52 -122L44 -132L70 -82z", "#c0553a") + shape("M-4 -127L44 -132L70 -82L8 -78z", "#7d2c2c", 'opacity=".6"') + box(20, -152, 18, 34, "#8a5a48")
      + shape("M-48 -58H-14V-26H-48z", "#ffe08a") + line("M-31 -58V-26M-48 -42H-14", "#5a3324", 4) + shape("M4 0V-46q12 -14 26 0V0z", "#6a3a26") + dot(25, -22, 3, GOLD) + turned(-4, box(-54, -90, 102, 26, CREAM, 3, 'stroke="#5a3324" stroke-width="4"') + text(-3, -70, "OP SHOP", 24, "#8a2c2a")))
    + line("M-128 -12L-124 -92M124 -14L118 -104", "#6a4030", 8) + line("M-124 -90Q-92 -66 -58 -100M66 -106Q92 -78 118 -102", "#f7ead2", 2.5)
    + washing.map(([x, y, colour, trousers], i) => at(x, y, moves(t => ({ turn: 9 * swing(t, 1.4, i) }), shape(trousers ? "M-9 0H9L11 34H2L0 12L-3 34H-12z" : "M-7 0Q0 5 7 0L18 9L13 18L9 14V34H-9V14L-13 18L-18 9z", colour)))).join("")
    + at(-62, -16, shape("M-24 0L-16 -20L0 -26L18 -18L26 0z", "#b0605a") + shape("M-10 -22L6 -34L20 -20z", "#e2b03c") + shape("M-20 -8L-30 -22L-12 -26z", "#3f7fa6"));
}

function castles(moves, { swing }) {
  const tower = (x, colour, dark, side) => at(x, -58, shape("M-32 0L-26 -92H26L32 0z", paint("stone")) + shape("M4 -92H26L32 0H8z", "#4a3a50", 'opacity=".35"') + box(-34, -112, 16, 24, "#d9bf92") + box(-8, -112, 16, 24, "#cdb189") + box(18, -112, 16, 24, "#a68c78") + box(-34, -96, 68, 12, "#b99c7e") + shape("M-9 0V-24q9 -12 18 0V0z", INK)
    + shape("M-12 -80h24v34l-12 10l-12 -10z", colour) + shape("M0 -76l3 8h8l-6 5l2 9l-7 -5l-7 5l2 -9l-6 -5h8z", "#ffe08a") + line("M0 -112V-168", "#5a3324", 5) + moves(t => ({ y: -166, tall: 1 + 0.1 * swing(t, 1.1), turn: 3 * swing(t, 1.6, side) }), shape("M0 0Q18 -8 34 2T62 0L52 14L62 28Q46 24 32 30T0 28z", colour) + shape("M0 28Q18 24 32 30T62 28L56 18Q30 24 0 18z", dark)));
  return shape("M-138 -4L-116 -58L-84 -70L-60 -44L-10 -60L38 -42L70 -78L112 -62L136 -4z", paint("rock")) + shape("M38 -42L70 -78L112 -62L136 -4H30z", "#2f1f36", 'opacity=".35"') + tower(-84, "#3f7fc6", "#24508a", 1) + tower(84, "#cf4a3a", "#8a2430", -1)
    + line("M-54 -86Q0 -60 54 -86", "#6a4030", 7) + line("M-54 -102Q0 -78 54 -102", "#8a5a40", 3) + range(7).map(i => line(`M${-42 + i * 14} ${-96 + [0, 10, 16, 18, 16, 10, 0][i]}v14`, "#8a5a40", 3)).join("") + shore(146, "#dcb87a")
    + at(0, -14, shape("M-26 0h52l-5 -20h-42z", "#7a4a2c") + shape("M-22 -20q22 -20 44 0z", "#a5653a") + box(-3, -24, 7, 10, GOLD) + [[-14, -24], [2, -28], [14, -22]].map(([x, y]) => dot(x, y, 5, GOLD)).join(""));
}

function owl(moves, { again }) {
  const eye = side => shape(`M${side * 2} -100Q${side * 10} -152 ${side * 40} -146Q${side * 68} -134 ${side * 60} -102Q${side * 40} -76 ${side * 2} -100z`, "#3a2636") + moves(t => ({ x: side * 33, y: -116, tall: again(t, 1.9) > 0.9 ? 0.1 : 1 }), dot(0, 0, 20, "#ffcf4a") + dot(0, 0, 20, paint("lamp")) + dot(3, 0, 10, INK) + dot(7, -4, 3.5, "#fff"));
  return pine(-108, -4, 0.9) + pine(110, -6, 1) + shape("M-80 -4Q-92 -80 -74 -128L-82 -186Q-56 -176 -42 -160Q0 -176 42 -160Q56 -176 82 -186L74 -128Q92 -80 80 -4z", paint("rock")) + shape("M20 -168Q34 -164 42 -160Q56 -176 82 -186L74 -128Q92 -80 80 -4H36Q58 -90 20 -168z", "#2a1c36", 'opacity=".4"')
    + eye(-1) + eye(1) + shape("M-60 -146Q-34 -150 -4 -124L4 -124Q34 -150 60 -146Q34 -170 0 -138Q-34 -170 -60 -146z", "#e0a96e") + shape("M-9 -112L9 -112L0 -86z", "#e08a2e")
    + range(3).flatMap(row => range(5 - row % 2).map(i => line(`M${-44 + row % 2 * 11 + i * 22} ${-66 + row * 18}q8 10 16 0`, "#4a3346", 4, 'opacity=".7"'))).join("")
    + shape("M-82 -120Q-104 -70 -84 -20Q-66 -50 -72 -110z", "#6b4650") + shape("M82 -120Q104 -70 84 -20Q66 -50 72 -110z", "#3a2636") + shore(146, "#cfa06a") + pine(-64, 2, 0.6) + pine(62, 4, 0.66) + pine(-130, 2, 0.55);
}

// this site: a pencil for a lighthouse, and mountains drawn in white ink
function lighthouse(moves, { swing }) {
  const beam = side => moves(t => ({ x: 52, y: -168, wide: side * (0.55 + 0.45 * swing(t, 3, side)), tall: 1, see: 0.8 }), shape("M0 -4L150 -34V34L0 4z", paint("beam")));
  return shape("M-136 -6L-98 -92L-74 -62L-34 -150L-6 -98L14 -122L66 -30L128 -6z", "#22343f") + line("M-136 -6L-98 -92L-74 -62L-34 -150L-6 -98L14 -122L66 -30", "#f4ead2", 3.5)
    + line("M-98 -92l-6 30l12 -6l-4 26M-34 -150l-8 34l12 -4l-10 34l14 -8l-8 30M14 -122l-4 26l10 -2l-2 22M-74 -62l-10 30M-54 -100l-8 24M-6 -98l6 28M-116 -46l-4 18", "#f4ead2", 2, 'opacity=".75"')
    + beam(1) + beam(-1) + shore(146, "#dcb87a")
    + at(52, -8, shape("M-18 0V-118L0 -158L18 -118V0z", "#f0c078") + box(-18, -118, 12, 118, "#ffd36b") + box(-6, -118, 12, 118, "#f0b13c") + box(6, -118, 12, 118, "#c27f2c") + shape("M-18 -118q6 8 12 0q6 8 12 0q6 8 12 0L0 -158z", "#f0cf9a") + shape("M-6 -145L0 -160L6 -145z", INK) + box(-20, -22, 40, 12, "#9aa5a8") + box(-20, -10, 40, 12, "#e2788a", 3) + shape("M-7 -22v-22q7 -10 14 0v22z", INK) + box(-5, -82, 10, 14, "#fff3c0", 2, `stroke="${INK}" stroke-width="2.5"`)
      + moves(t => ({ y: -162, wide: 1 + 0.15 * swing(t, 1), tall: 1 + 0.15 * swing(t, 1) }), dot(0, 0, 40, paint("lamp")) + shape("M0 -17l5 12h13l-10 8l4 13l-12 -8l-12 8l4 -13l-10 -8h13z", "#fff6cf")))
    + pine(-96, 0, 0.6) + pine(-118, 2, 0.45) + pine(102, 0, 0.55);
}

// Alley Apparel and Canopy: a shop under one enormous tree
function canopy(moves, { swing }) {
  const line2 = [[-92, -62, "#c0405a"], [-60, -54, "#3f7fa6"], [74, -58, "#e2b03c"], [104, -66, "#7a4a86"]];
  return shape("M-138 -4Q-90 -40 0 -44T138 -4z", paint("grass")) + shape("M-16 -20Q-6 -70 -34 -112L-8 -100L4 -130L14 -100L42 -116Q14 -70 24 -20z", "#6a4030") + shape("M6 -20Q14 -70 4 -124L14 -100L42 -116Q14 -70 24 -20z", "#3a2420", 'opacity=".6"')
    + moves(t => ({ turn: 0.8 * swing(t, 3) }), shape("M-140 -92Q-152 -126 -116 -134Q-112 -168 -72 -164Q-50 -200 -4 -188Q36 -206 66 -174Q110 -176 116 -140Q152 -128 136 -94Q104 -74 70 -90Q36 -72 0 -88Q-40 -72 -72 -88Q-108 -72 -140 -92z", paint("pine")) + shape("M-116 -134Q-112 -168 -72 -164Q-50 -200 -4 -188Q-30 -170 -40 -152Q-74 -156 -84 -132Q-102 -138 -116 -134z", "#7fb06a", 'opacity=".8"') + line("M-60 -112q16 -14 32 0M12 -140q18 -14 34 0M60 -112q16 -12 30 0M-104 -108q10 -10 22 0", "#8fc07a", 4, 'opacity=".7"'))
    + line("M-120 -74Q-70 -44 -28 -72M30 -72Q80 -44 124 -80", "#f7ead2", 2.5) + line2.map(([x, y, colour], i) => at(x, y, moves(t => ({ turn: 8 * swing(t, 1.5, i) }), pants(colour)))).join("") + shore(146, "#e9c48a")
    + at(0, -10, box(-34, -34, 68, 34, "#a5653a", 2) + line("M-34 -22H34M-34 -10H34", "#6a3a26", 3) + shape("M-42 -62H42L48 -40H-48z", CREAM) + [-1, 1].map(side => shape(`M${side * 14} -62h${side * 14}l${side * 4} 22h${side * -16}z`, "#cf4a3a")).join("") + line("M-40 -40V0M40 -40V0", "#6a4030", 5) + dot(-14, -37, 6, "#c0405a") + dot(4, -37, 6, "#3f7fa6") + dot(20, -37, 6, "#e2b03c"))
    + crate(-76, -2, 26) + crate(-52, 0, 20, "#b9794a") + crate(78, 0, 28);
}

// Trade Me Listing Checker: someone is selling shoes out of a cave
function smugglers(moves, { swing, again }) {
  return shape("M-138 -4L-124 -64L-96 -112L-60 -120L-28 -162L22 -148L52 -112L92 -98L122 -52L136 -4z", paint("rock")) + shape("M22 -148L52 -112L92 -98L122 -52L136 -4H60Q70 -80 22 -148z", "#2f1f36", 'opacity=".4"') + shape("M-78 -8Q-84 -92 -24 -100Q38 -96 34 -8z", "#1a1018")
    + moves(t => ({ x: -4 + 5 * swing(t, 3), y: -70, tall: again(t, 2) > 0.92 ? 0.1 : 1 }), oval(-12, 0, 9, 7, "#ffe08a") + oval(12, 0, 9, 7, "#ffe08a") + dot(-9, 0, 4, INK) + dot(15, 0, 4, INK)) + line("M-30 -84l18 7M22 -84l-18 7", "#0a0508", 5)
    + shore(146, "#dcb87a") + crate(-58, -4, 34) + crate(-22, -2, 30, "#b9794a") + crate(-62, -38, 28, "#94552f")
    + at(-62, -66, shape("M-20 0Q-22 -14 -10 -16L2 -8Q20 -8 22 0z", "#e2475a") + line("M-20 1H22", CREAM, 4) + line("M-6 -13l5 6M0 -10l4 5", CREAM, 2))
    + at(-104, -4, line("M0 0V-52", "#6a4030", 6) + turned(-7, box(-36, -82, 74, 36, CREAM, 3, 'stroke="#5a3324" stroke-width="4"') + text(1, -66, "100% REAL", 17, "#8a2c2a") + text(1, -51, "(probably)", 14, INK, "Words")))
    + at(76, -10, moves(t => ({ turn: 5 * swing(t, 2.4) }), line("M0 0V-52", "#6a3a26", 13) + line("M-3 0V-50", "#b9794a", 4) + dot(0, -92, 44, "#ffd36b") + dot(0, -92, 35, "#bfe8e0") + at(0, -86, shape("M-24 8Q-26 -8 -12 -11L2 -2Q22 -2 24 8z", "#e2475a") + line("M-24 9H24", CREAM, 5)) + line("M-16 -108l32 32m0 -32l-32 32", "#b5281a", 8) + shape("M-26 -100Q-22 -120 -2 -122Q-14 -112 -18 -96z", "#fff", 'opacity=".8"')));
}

// Online car insurance: a car, a very big umbrella and a coconut
function harbour(moves, { again, swing }) {
  return shape("M-138 -4Q-110 -34 -40 -38T90 -34Q124 -24 138 -4z", paint("rock")) + shore(146, "#efcf96")
    + at(104, -10, line("M0 0Q22 -70 -12 -146", "#8a5a3a", 13) + line("M2 -20l12 -3M7 -46l11 0M7 -74l11 3M1 -102l10 5", "#5a3324", 3) + at(-12, -146, [-120, -75, -30, 20, 65, 110].map(a => turned(a, shape("M0 0Q14 -30 58 -26Q34 -4 0 0z", "#4f9a5a") + line("M4 -2Q24 -18 50 -23", "#2f6a45", 2.5))).join("")) + dot(-18, -136, 8, "#6a4030") + dot(-4, -134, 8, "#5a3324"))
    + moves(t => { const u = again(t, 3); const down = Math.min(1, u / 0.35), off = (u - 0.35) / 0.4; return { x: off > 0 ? 62 - off * 150 : 86 - down * 24, y: off > 0 ? -128 - 60 * Math.sin(Math.min(1, off) * Math.PI) + off * off * 140 : -148 + down * down * 20, turn: u * 500, see: off < 1 ? 1 : 0 }; }, dot(0, 0, 9, "#6a4030") + dot(-3, -3, 1.8, INK) + dot(2, -4, 1.8, INK))
    + at(-18, -12, line("M0 0V-104", "#f7ead2", 7) + moves(t => ({ y: -98, turn: 1.5 * swing(t, 2), wide: 1, tall: 1 }), shape("M-104 14Q-92 -58 0 -66Q92 -58 104 14Q88 0 70 12Q52 -2 35 12Q17 -2 0 12Q-17 -2 -35 12Q-52 -2 -70 12Q-88 0 -104 14z", "#d2553a") + shape("M-35 12Q-38 -50 0 -66Q38 -50 35 12Q17 -2 0 12Q-17 -2 -35 12z", CREAM) + shape("M70 12Q74 -40 0 -66Q92 -58 104 14Q88 0 70 12z", "#8a2c2a", 'opacity=".6"') + line("M0 -66v-10", "#6a4030", 6)))
    + at(-22, -8, shape("M-66 -8Q-70 -30 -44 -32L-28 -54H22L42 -32Q68 -30 66 -8z", "#3f7fc6") + shape("M-66 -8Q-67 -18 -60 -24H64Q67 -18 66 -8z", "#24508a", 'opacity=".55"') + shape("M-34 -33L-22 -48H-4V-33zM2 -33V-48H18L32 -33z", "#d6f2ec") + dot(-36, -7, 13, INK) + dot(36, -7, 13, INK) + dot(-36, -7, 6, "#c9b99a") + dot(36, -7, 6, "#c9b99a") + dot(60, -20, 5, "#ffe08a"))
    + at(-114, -18, dot(0, 0, 18, "#d2553a") + dot(0, 0, 8, "#efcf96") + line("M0 -18V-8M0 8V18M-18 0H-8M8 0H18", CREAM, 7));
}

// FixIt: every street problem in one place
function potholes(moves, { again, swing }) {
  const cone = (x, y, size) => at(x, y, shape("M-14 0H14L4 -34H-4z", "#e8622d") + shape("M-10.500 -11H10.500L8 -20H-8z", CREAM) + box(-18, -3, 36, 6, "#c2481f", 2), ` scale(${size})`);
  return shape("M-140 -4L-126 -40Q-60 -60 0 -56T124 -42L140 -4z", paint("rock")) + shape("M-130 -30Q-40 -58 30 -52T132 -26L136 -6Q60 -30 0 -28T-138 -6z", "#5a5866") + line("M-116 -24Q-50 -42 10 -40T116 -20", "#ffe08a", 4, 'stroke-dasharray="18 14"')
    + shape("M-60 -34q10 -14 34 -12t30 10q-6 14 -32 13t-32 -11z", "#1a1420") + shape("M-60 -34q10 -14 34 -12t30 10q-20 -9 -40 -6t-24 8z", "#8a8494") + shape("M62 -30q8 -8 22 -7t20 9q-8 8 -22 6t-20 -8z", "#1a1420")
    + at(-28, -34, turned(28, line("M-30 -52H-20L-8 -12H26M-4 -4H24", "#c9d0d4", 5) + shape("M-18 -46H36L28 -16H-9z", "none", 'stroke="#c9d0d4" stroke-width="4"') + line("M-14 -36H33M-12 -26H31M-4 -46L0 -16M10 -46V-16M24 -46L19 -16", "#c9d0d4", 2.5) + dot(-4, 0, 5, INK) + dot(22, 0, 5, INK)))
    + shape("M-60 -33q10 11 32 11t32 -13l2 14H-60z", "#5a5866")
    + at(92, -44, line("M0 6Q-4 -70 8 -124Q0 -142 -30 -134", "#4a5560", 8) + shape("M-48 -136h26l4 12h-34z", "#2f3a44") + moves(t => ({ see: [0.1, 0.22, 0.3, 0.7, 0.76].filter(k => again(t, 2) > k).length % 2 ? 1 : 0.08 }), shape("M-50 -124h30L4 -4H-78z", "#ffe89a", 'opacity=".5"') + dot(-35, -122, 9, "#fff6cf")))
    + shore(146, "#dcb87a") + cone(-104, -22, 1) + cone(-84, -10, 1.15) + cone(30, -10, 1.2) + cone(60, -6, 0.9)
    + moves(t => ({ x: -112, y: -58, turn: 4 * swing(t, 2) }), line("M0 40V-40", "#6a4030", 5) + shape("M0 -62L27 -35L0 -8L-27 -35z", "#ffc83c", `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`) + text(0, -26, "OH NO", 17, INK));
}

// the NZFTC staff system: a mountain of paperwork with an old computer on top
function paperwork(moves, { again }) {
  const pile = [[0, -14, 128], [4, -34, 112], [-6, -54, 98], [6, -72, 80], [-2, -90, 66]];
  const sheets = (x, y, half) => range(5).map(i => shape(`M${n(x - half + (i * 13) % 11)} ${y - i * 4}l${half * 2 - 8} ${i % 2 ? -2 : 1}l2 5l${-half * 2 + 6} 1z`, ["#fff6dc", "#e8d9b4", "#fffaf0", "#d9c79c", "#f7ead2"][i])).join("");
  return shape("M-138 -4L-96 -60L-60 -98L62 -98L100 -58L138 -4z", "#c9b183") + pile.map(([x, y, half]) => sheets(x, y, half)).join("") + pile.map(([x, y, half], i) => shape(`M${x - half + 20 + i * 14} ${y - 2}l34 -5l4 16l-34 4z`, ["#a9cbd0", "#f0b7a4", "#f2dc6b", "#b9d08a", "#f0b7a4"][i])).join("") + shape("M20 -112H62L100 -58L138 -4H60Q60 -70 20 -112z", "#4a3346", 'opacity=".28"')
    + at(0, -108, box(-40, -14, 80, 16, "#cdbb90", 3) + box(-34, -72, 68, 58, "#e9ddba", 5) + box(-26, -65, 52, 40, INK, 4) + box(-22, -61, 44, 32, "#3f8078", 2) + text(0, -39, "HELP", 21, CREAM) + dot(24, -20, 2.6, "#5fae3c")) + shore(146, "#dcb87a")
    + at(96, -6, box(-24, -78, 48, 78, "#6f8a86", 3) + range(3).map(i => box(-20, -74 + i * 25, 40, 21, "#8fa9a4", 2) + box(-7, -67 + i * 25, 14, 5, INK, 1)).join("") + shape("M-26 -52h52l6 16h-64z", "#a9c2bc") + shape("M-18 -52l4 -16l10 2l2 -8l12 4l6 18z", "#fff6dc"))
    + at(-92, -8, box(-12, -40, 24, 22, "#8a2c2a", 5) + box(-5, -26, 10, 14, "#6a4030") + box(-20, -13, 40, 13, "#5a3324", 2))
    + range(3).map(i => moves(t => { const u = again(t, 3, i / 3); return { x: 10 - 130 * u * (i % 2 ? -1 : 1), y: -150 - 70 * Math.sin(u * 2.6) + 90 * u * u, turn: 260 * u, tall: 0.6 + 0.4 * Math.cos(u * 14), see: Math.min(1, u * 8, (1 - u) * 6) }; }, shape("M-12 -15H12V15H-12z", "#fffaf0") + line("M-7 -7H7M-7 0H7M-7 7H2", "#9a8a72", 2))).join("");
}

// EcoLiving Solutions: wind, sun and vegetables
function green(moves, { length }) {
  const turbine = (x, y, size, seconds) => at(x, y, shape("M-5 0L-2 -118H2L5 0z", "#f4ead2") + moves(t => ({ y: -118, turn: 360 * Math.round(length / seconds) * t / length }), [0, 120, 240].map(a => turned(a, shape("M-3 0Q-10 -30 0 -66Q6 -30 3 0z", "#fffaf0") + shape("M0 0L0 -66Q6 -30 3 0z", "#c9b99a"))).join("") + dot(0, 0, 6, "#d9c79c")), ` scale(${size})`);
  return turbine(-62, -58, 1, 3) + turbine(94, -42, 0.8, 2) + shape("M-140 -4Q-118 -66 -56 -72Q-10 -84 34 -56Q92 -62 138 -4z", paint("grass")) + shape("M34 -56Q92 -62 138 -4H50Q60 -34 34 -56z", "#1c3f3d", 'opacity=".35"')
    + at(20, -44, shape("M-34 0V-40H34V0z", "#f0d9a8") + shape("M6 0V-40H34V0z", "#b98a5c", 'opacity=".6"') + shape("M-46 -36L-20 -72H24L46 -36z", "#4f8a5c") + line("M-36 -44q6 -8 12 0M-16 -54q6 -8 12 0M8 -46q6 -8 12 0M-6 -66q6 -7 12 0", "#9ac86a", 4) + shape("M-7 0V-22q7 -9 14 0V0z", "#6a4030") + box(-26, -27, 13, 13, "#ffe08a", 2) + box(16, -27, 13, 13, "#ffe08a", 2))
    + [-112, -78].map((x, i) => at(x, -18 - i * 10, shape("M-18 0L-8 -26H26L18 0z", "#24508a") + line("M-13 -13H22M-1 -26L-6 0M12 -26L7 0", "#8fc0e0", 2) + line("M0 0V12", "#6a4030", 4))).join("") + shore(146, "#e9c48a")
    + at(66, -14, shape("M-40 0Q0 -14 44 0z", "#6a4030") + [-28, -10, 8, 26].map((x, i) => shape(`M${x} -5q-10 -8 -6 -18q6 4 6 10q2 -8 8 -12q4 14 -8 20z`, "#6cbf5a") + dot(x, -4, 5, i % 2 ? "#e8622d" : "#d9503c")).join(""));
}

// Peptide Lab: a cell membrane for a reef. red beads on amber tails, a blue
// protein coiled through it and a peptide drifting overhead
function membrane(moves, { swing }) {
  const rows = range(12).map(i => { const x = -121 + i * 22, y = -62 - 10 * Math.sin((i + 1) / 13 * Math.PI); return [x, y]; });
  const lipid = ([x, y], i) => line(`M${x - 4} ${n(y + 6)}q-5 12 1 22t-1 20M${x + 4} ${n(y + 6)}q5 12 -1 22t1 20`, i % 2 ? "#e08a2e" : "#c8702a", 4) + dot(x, y, 11.5, i % 2 ? "#cf3b2a" : "#b52c20") + dot(x - 4, y - 4, 3, "#ffd5c4", 'opacity=".8"');
  const coil = range(6).map(i => line(`M-15 ${-10 - i * 24}Q0 ${2 - i * 24} 15 ${-14 - i * 24}`, "#3f8fdc", 11) + line(`M15 ${-14 - i * 24}Q0 ${-28 - i * 24} -15 ${-34 - i * 24}`, "#24508a", 8)).reverse().join("");
  return shape("M-138 -4Q-110 -34 -40 -30T60 -32T138 -4z", paint("rock")) + shore(146, "#e9c48a") + rows.map(lipid).join("") + at(34, -4, coil)
    + moves(t => ({ x: -52 + 8 * swing(t, 3), y: -146 + 6 * swing(t, 2.2, 1), turn: 10 * swing(t, 3.4) }), line("M-34 8L-16 -8L4 6L20 -10L38 2", "#8a5a30", 5) + [[-34, 8, "#ffb02e"], [-16, -8, "#e08a2e"], [4, 6, "#ffb02e"], [20, -10, "#3f8fdc"], [38, 2, "#e08a2e"]].map(([x, y, colour]) => dot(x, y, 11, colour) + dot(x - 3, y - 4, 3, "#fff6cf", 'opacity=".8"')).join(""));
}

export const ISLANDS = { "peptide-lab": membrane, "sweet-ranker": lollies, "hot-sauce-3d": volcano, "op-shop-guide": opShop, "clash-hub": castles, diego: owl, "this-site": lighthouse, "alley-apparel": canopy, "trade-me-checker": smugglers, "car-insurance": harbour, fixit: potholes, nzftc: paperwork, ecoliving: green };
