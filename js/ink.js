/*
  ink.js
  All the white ink art. The alps behind my name, the vistas between
  sections, Taranaki on the projects page and the sprint spiral on About.
  It's all SVG made in code so no image files, and each line inks in.
  Seeded random so it looks hand drawn but is the same every load.
*/

(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const BG = "#151412";      // has to match the body background so shapes hide the stars behind them
  const INK = "#ebe6da";     // warm off white, like chalk or white ink
  const GLOW = "#ffd98a";    // warm gold for the dragon fire and lights

  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // Helpers
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

  // seeded random (mulberry32). same seed = same drawing every time
  function seeded(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // smooth noise so lines wobble like a real pen
  function makeNoise(rnd) {
    const values = Array.from({ length: 256 }, rnd);
    return function (x) {
      const i = Math.floor(x);
      const t = x - i;
      const s = (1 - Math.cos(t * Math.PI)) / 2;
      return values[i & 255] * (1 - s) + values[(i + 1) & 255] * s - 0.5;
    };
  }

  // makes an svg element and sets its attributes in one go
  function el(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  }

  // turns a list of points into one smooth curve (catmull-rom to bezier)
  function smooth(points, closed) {
    if (points.length < 2) return "";
    const p = points.map(pt => pt.map(n => Math.round(n * 10) / 10));
    let d = "M" + p[0][0] + " " + p[0][1];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i];
      const b = p[i];
      const c = p[i + 1];
      const e = p[i + 2] || c;
      const c1x = b[0] + (c[0] - a[0]) / 6;
      const c1y = b[1] + (c[1] - a[1]) / 6;
      const c2x = c[0] - (e[0] - b[0]) / 6;
      const c2y = c[1] - (e[1] - b[1]) / 6;
      d += "C" + c1x.toFixed(1) + " " + c1y.toFixed(1) + " " + c2x.toFixed(1) + " " + c2y.toFixed(1) + " " + c[0] + " " + c[1];
    }
    return closed ? d + "Z" : d;
  }

  // straight-ish polyline, for jagged things like the alps
  function poly(points) {
    return "M" + points.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
  }

  // a drawing "pen". keeps track of the group, the random and the timing,
  // so every stroke knows when to start inking in
  function pen(group, rnd) {
    return {
      g: group,
      rnd: rnd,
      noise: makeNoise(rnd),

      // a solid line that draws itself in
      ink(d, o) {
        o = o || {};
        const path = el("path", {
          d: d,
          class: "ink",
          pathLength: 1,
          fill: o.fill || "none",
          stroke: o.stroke || INK,
          "stroke-width": o.w || 1.2,
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }, o.into || this.g);
        if (o.opacity) path.setAttribute("stroke-opacity", o.opacity);
        // only the main lines draw themselves in. thin detail (hatching,
        // spurs, trees) just fades in, which is much lighter for the browser
        if ((o.w || 1.2) < 1.1 || (o.opacity && o.opacity < 0.6)) path.classList.add("ink-soft");
        if (o.stroke === GLOW) path.classList.add("gold");
        path.style.setProperty("--at", (o.at || 0).toFixed(2) + "s");
        path.style.setProperty("--dur", (o.dur || 1.4).toFixed(2) + "s");
        return path;
      },

      // a filled shape with no outline, to hide whatever is behind it
      mask(d, at) {
        return el("path", { d: d, fill: BG, class: "ink-fill" }, this.g);
      },

      // dotted lines fade in instead of drawing, the stipple shading
      dots(d, o) {
        o = o || {};
        const path = el("path", {
          d: d,
          class: "ink-dots",
          fill: "none",
          stroke: o.stroke || INK,
          "stroke-width": o.w || 1.3,
          "stroke-linecap": "round",
          "stroke-dasharray": o.dash || "0.01 " + (o.gap || 5),
          "stroke-opacity": o.opacity || 0.45
        }, o.into || this.g);
        path.style.setProperty("--at", (o.at || 0).toFixed(2) + "s");
        if (o.stroke === GLOW) path.classList.add("gold");
        return path;
      },

      // a random number between a and b
      r(a, b) {
        return a + this.rnd() * (b - a);
      }
    };
  }

  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // Small pieces
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

  // tiny pine, like the ^ trees along a ridge
  function pine(p, x, y, size, at) {
    const s = size;
    p.ink("M" + x + " " + y + "L" + x + " " + (y - s) +
      "M" + (x - s * 0.38) + " " + (y - s * 0.35) + "L" + x + " " + (y - s) + "L" + (x + s * 0.38) + " " + (y - s * 0.35) +
      "M" + (x - s * 0.3) + " " + (y - s * 0.62) + "L" + x + " " + (y - s * 0.95), { w: 1, at: at, dur: 0.5 });
  }

  // one blade of grass or flax, curving out from the base
  function blade(p, x, y, len, lean, at, w) {
    const tipX = x + lean * len;
    const tipY = y - len * (1 - Math.abs(lean) * 0.35);
    const midX = x + lean * len * 0.25;
    const midY = y - len * 0.75;
    p.ink("M" + x.toFixed(1) + " " + y.toFixed(1) + "Q" + midX.toFixed(1) + " " + midY.toFixed(1) + " " + tipX.toFixed(1) + " " + tipY.toFixed(1), { w: w || 1, at: at, dur: 0.7 });
  }

  // a tussock clump, a fan of blades
  function tussock(p, x, y, size, at) {
    const count = Math.round(p.r(9, 15));
    for (let i = 0; i < count; i++) {
      const lean = (i / (count - 1) - 0.5) * 1.6 + p.r(-0.12, 0.12);
      blade(p, x + p.r(-3, 3), y, size * p.r(0.6, 1), lean, at + i * 0.03, 0.9);
    }
  }

  // jiggles a line a bit so it doesn't look ruled
  function wobble(p, points, amount) {
    const out = [];
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[i + 1];
      for (let k = 0; k < 4; k++) {
        const t = k / 4;
        out.push([x0 + (x1 - x0) * t + p.r(-amount, amount), y0 + (y1 - y0) * t + p.r(-amount, amount)]);
      }
    }
    out.push(points[points.length - 1]);
    return out;
  }

  function label(p, text, x, y, o) {
    o = o || {};
    const node = el("text", {
      x: x,
      y: y,
      class: "ink-label",
      "font-size": o.size || 15,
      "letter-spacing": o.spacing || 6,
      "text-anchor": "middle",
      fill: INK,
      "fill-opacity": o.opacity || 0.7
    }, p.g);
    if (o.rotate) node.setAttribute("transform", "rotate(" + o.rotate + " " + x + " " + y + ")");
    node.style.setProperty("--at", (o.at || 1.4) + "s");
    node.textContent = text;
    return node;
  }

  function compass(p, x, y, r, at) {
    el("circle", { cx: x, cy: y, r: r, fill: BG, class: "ink-fill" }, p.g);
    p.ink("M" + (x - r) + " " + y + "a" + r + " " + r + " 0 1 0 " + r * 2 + " 0a" + r + " " + r + " 0 1 0 " + (-r * 2) + " 0", { w: 1, at: at, dur: 1.2 });
    p.ink("M" + (x - r * 0.82) + " " + y + "a" + r * 0.82 + " " + r * 0.82 + " 0 1 0 " + r * 1.64 + " 0a" + r * 0.82 + " " + r * 0.82 + " 0 1 0 " + (-r * 1.64) + " 0", { w: 0.6, opacity: 0.6, at: at + 0.1, dur: 1.2 });
    // ticks round the edge
    let ticks = "";
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const inner = i % 4 === 0 ? 0.74 : 0.82;
      ticks += "M" + (x + Math.cos(a) * r * inner).toFixed(1) + " " + (y + Math.sin(a) * r * inner).toFixed(1) + "L" + (x + Math.cos(a) * r).toFixed(1) + " " + (y + Math.sin(a) * r).toFixed(1);
    }
    p.ink(ticks, { w: 0.6, opacity: 0.6, at: at + 0.3, dur: 0.8 });
    // long points for N/S/E/W, short ones between
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const len = i % 2 === 0 ? r * 0.95 : r * 0.55;
      const side = i % 2 === 0 ? r * 0.13 : r * 0.09;
      const tip = [x + Math.cos(a) * len, y + Math.sin(a) * len];
      const l = [x + Math.cos(a - Math.PI / 2) * side, y + Math.sin(a - Math.PI / 2) * side];
      const rr = [x + Math.cos(a + Math.PI / 2) * side, y + Math.sin(a + Math.PI / 2) * side];
      const d = "M" + l[0].toFixed(1) + " " + l[1].toFixed(1) + "L" + tip[0].toFixed(1) + " " + tip[1].toFixed(1) + "L" + rr[0].toFixed(1) + " " + rr[1].toFixed(1);
      p.mask(d + "L" + x + " " + y + "Z");
      p.ink(d + "M" + x + " " + y + "L" + tip[0].toFixed(1) + " " + tip[1].toFixed(1), { w: 0.9, at: at + 0.5 + i * 0.05, dur: 0.6 });
    }
    // north in gold
    el("path", { d: "M" + x + " " + (y - r * 0.95) + "L" + (x + r * 0.13) + " " + y + "L" + x + " " + y + "Z", fill: GLOW, "fill-opacity": 0.75, class: "ink-glow" }, p.g).style.setProperty("--at", (at + 1) + "s");
    label(p, "N", x, y - r - 8, { size: 15, spacing: 0, opacity: 0.85, at: at + 0.9 });
  }

  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // Buildings
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

  // draws into its own group so a shape can be moved and scaled as one
  function sub(p, x, y, s, seed) {
    const g = el("g", { transform: "translate(" + x + " " + y + ") scale(" + s + ")" }, p.g);
    return pen(g, seeded(seed || 1));
  }

  // a lit window, tiny gold square with a glow round it
  function windowLight(p, x, y, size, at) {
    el("circle", { cx: x, cy: y, r: size * 4, fill: "url(#ink-glow)", class: "ink-glow" }, p.g).style.setProperty("--at", at + "s");
    el("rect", { x: x - size / 2, y: y - size / 2, width: size, height: size * 1.3, fill: GLOW, class: "ink-glow" }, p.g).style.setProperty("--at", at + "s");
  }

  // a few small houses with steep roofs, some with the lights on
  function village(p, x, y, count, at, lit) {
    const v = sub(p, x, y, 1, 31 + count);
    for (let i = 0; i < count; i++) {
      const hx = (i - (count - 1) / 2) * 13 + v.r(-3, 3);
      const hy = (i % 2) * 5 + v.r(-2, 2);
      const w = v.r(7, 10);
      const h = v.r(6, 8);
      const d = "M" + (hx - w / 2) + " " + hy + "V" + (hy - h) + "L" + hx + " " + (hy - h - w * 0.7) + "L" + (hx + w / 2) + " " + (hy - h) + "V" + hy + "Z";
      v.mask(d);
      v.ink(d, { w: 0.9, at: at + i * 0.08, dur: 0.6 });
      if (lit !== false && v.rnd() < 0.7) windowLight(v, hx, hy - h * 0.45, 1.8, at + 1 + i * 0.1);
    }
  }

  // road with little stones along it
  function road(p, points, at) {
    p.ink(smooth(wobble(p, points, 2)), { w: 0.9, opacity: 0.75, at: at, dur: 1.6 });
    p.dots(smooth(points.map(([x, y]) => [x, y + 4])), { at: at + 0.6, opacity: 0.4, gap: 7, w: 1.2 });
  }

  // the dragon, flying left and breathing gold fire
  function dragon(p, x, y, s, at) {
    const holder = el("g", { class: "ink-dragon", transform: "translate(" + x + " " + y + ") scale(" + s + ")" }, p.g);
    const d = pen(holder, seeded(41));

    // the far wing, behind the body
    const farWing = "M100 -32L92 -74L112 -104M92 -74L132 -94M92 -74L140 -70";
    d.mask("M100 -32L92 -74L112 -104Q114 -96 132 -94Q128 -80 140 -70Q124 -54 118 -34Z");
    d.ink(farWing + "M112 -104Q114 -96 132 -94Q128 -80 140 -70Q124 -54 118 -34", { w: 0.9, opacity: 0.7, at: at, dur: 1.2 });

    // tail
    const tail = "M158 -24Q196 -22 210 -2Q222 14 242 10L254 2L251 13L260 20L242 16Q214 22 200 6Q188 -8 160 -11";
    d.mask(tail + "Z");
    d.ink(tail, { w: 1.2, at: at + 0.1, dur: 1.4 });

    // body and neck in one outline, with the head on the end
    const body = "M44 -4Q60 -26 92 -30Q126 -42 160 -24L160 -11Q128 2 96 -8Q70 -10 46 6" +
      "L32 5Q22 6 12 10L5 6L16 1Q8 0 -1 -3L12 -9Q22 -12 30 -10L40 -20L37 -8Q42 -6 44 -4Z";
    d.mask(body);
    d.ink(body, { w: 1.3, at: at + 0.2, dur: 1.6 });
    // belly scales and the spikes down its back
    d.ink("M60 -2Q64 -8 70 -10M74 -6Q78 -10 84 -11M92 -8Q96 -12 102 -12M110 -7Q114 -11 120 -10M128 -6Q132 -10 138 -10M146 -9Q149 -13 154 -13", { w: 0.6, opacity: 0.6, at: at + 0.8, dur: 0.6 });
    d.ink("M58 -20L60 -27L65 -23M74 -26L77 -33L81 -28M92 -30L96 -37L99 -32M110 -34L114 -40L117 -35M128 -34L132 -40L135 -34M146 -29L150 -34L152 -28M170 -21L174 -25L176 -19M188 -14L193 -17L193 -11", { w: 0.8, at: at + 0.9, dur: 0.6 });
    // legs tucked up underneath
    d.ink("M108 -5L112 9L104 13M108 13L112 9M140 -9L147 5L139 9M139 9L147 5L150 10", { w: 1, at: at + 1, dur: 0.6 });
    // eye
    el("circle", { cx: 24, cy: -6, r: 1.4, fill: GLOW, class: "ink-glow" }, holder).style.setProperty("--at", (at + 1.4) + "s");

    // the near wing, over the body
    d.mask("M106 -32L122 -80L154 -112Q158 -96 174 -92Q172 -78 184 -66Q174 -56 174 -42Q158 -36 142 -30Z");
    d.ink("M106 -32L122 -80L154 -112M122 -80L174 -92M122 -80L184 -66M122 -80L174 -42", { w: 1.2, at: at + 0.4, dur: 1.2 });
    d.ink("M154 -112Q158 -96 174 -92Q172 -78 184 -66Q174 -56 174 -42Q158 -36 142 -30", { w: 1.1, at: at + 0.6, dur: 1.2 });
    // faint lines in the wing skin
    d.ink("M130 -84Q150 -86 164 -96M132 -74Q154 -72 172 -76M134 -64Q152 -58 170 -54", { w: 0.5, opacity: 0.45, at: at + 1.1, dur: 0.8 });

    // fire
    const fire = el("g", { class: "ink-fire" }, holder);
    el("circle", { cx: -46, cy: 4, r: 52, fill: "url(#ink-glow)", class: "ink-glow" }, fire).style.setProperty("--at", (at + 1.6) + "s");
    const f = pen(fire, seeded(43));
    ["M-1 2Q-20 -6 -36 2Q-50 10 -70 -2", "M1 5Q-22 8 -40 14Q-56 20 -78 12", "M0 3Q-26 2 -48 6Q-64 8 -88 4",
      "M-30 0Q-40 -10 -54 -6", "M-34 12Q-44 22 -60 22"].forEach(function (line, i) {
      f.ink(line, { w: i < 3 ? 1.4 : 0.9, stroke: GLOW, opacity: 0.9 - i * 0.12, at: at + 1.5 + i * 0.08, dur: 0.5 });
    });
  }

  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // The landscape behind my name
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // the Southern Alps with Aoraki, foothills, plains and the dragon

  // ~~~ Engraving detail for any mountain range ~~~
  // spurs, hatching on the shadow side and rock ledges.
  // makes them look carved not just outlined
  function engrave(p, points, base, at, strength) {
    const s = strength || 1;
    let spurs = "";
    let hatch = "";
    let rocks = "";
    for (let i = 3; i < points.length - 3; i++) {
      const [x, y] = points[i];
      const h = base - y;
      if (h < 40 || !(y <= points[i - 1][1] && y <= points[i + 1][1] && y < points[i - 3][1] && y < points[i + 3][1])) continue;

      // spurs: wobbly lines running down from the peak, some with a branch
      const count = h > 120 ? 3 : 2;
      for (let k = 0; k < count; k++) {
        const dir = k === 0 ? -1 : k === 1 ? 1 : (p.rnd() < 0.5 ? -1 : 1) * 0.4;
        const len = h * p.r(0.45, 0.85);
        const pts = [[x, y + 2]];
        for (let j = 1; j <= 4; j++) {
          const t = j / 4;
          pts.push([x + dir * len * 0.55 * t + p.r(-3, 3), y + 2 + len * t]);
        }
        spurs += smooth(pts);
        if (len > 50) {
          const mid = pts[2];
          spurs += "M" + mid[0].toFixed(1) + " " + mid[1].toFixed(1) + "l" + (dir * p.r(10, 22)).toFixed(1) + " " + p.r(14, 26).toFixed(1);
        }
      }

      // shadow hatching down the right face, packed tight near the top
      const rows = Math.min(26, Math.round(h / 5));
      for (let k = 1; k <= rows; k++) {
        const t = k / rows;
        const hx = x + t * h * 0.42 + p.r(-1.5, 1.5);
        const hy = y + t * h * 0.82;
        const len = 5 + t * h * 0.16;
        hatch += "M" + hx.toFixed(1) + " " + hy.toFixed(1) + "l" + (-len * 0.55).toFixed(1) + " " + (len * 0.8).toFixed(1);
      }

      // rock ledges, little broken steps on the lit side
      for (let k = 0; k < Math.round(h / 30); k++) {
        const t = p.r(0.15, 0.75);
        const rx = x - t * h * 0.4 + p.r(-4, 4);
        const ry = y + t * h * 0.8;
        rocks += "M" + rx.toFixed(1) + " " + ry.toFixed(1) + "l" + p.r(5, 10).toFixed(1) + " " + p.r(-1, 2).toFixed(1) + "l" + p.r(1, 3).toFixed(1) + " " + p.r(3, 6).toFixed(1);
      }
    }
    if (spurs) p.ink(spurs, { w: 0.8 * s, opacity: 0.75, at: at, dur: 1.4 });
    if (hatch) p.ink(hatch, { w: 0.5 * s, opacity: 0.55, at: at + 0.3, dur: 1.2 });
    if (rocks) p.ink(rocks, { w: 0.6 * s, opacity: 0.6, at: at + 0.5, dur: 0.8 });
  }

  function drawLandscape(svg) {
    const W = 1600;
    const H = 700;
    // the sky above 120 is empty, so the view starts there
    svg.setAttribute("viewBox", "0 120 " + W + " " + (H - 120));
    svg.setAttribute("preserveAspectRatio", "xMidYMax slice");
    const defs = el("defs", {}, svg);
    const p = pen(el("g", {}, svg), seeded(7));

    // one range of mountains. each peak is a centre, a height and a width
    function rangePoints(peaks, base, jag, step) {
      const points = [];
      for (let x = -20; x <= W + 20; x += step) {
        let h = 0;
        peaks.forEach(function (peak) {
          const t = Math.abs(x - peak.c) / peak.w;
          if (t < 1) h = Math.max(h, peak.h * Math.pow(1 - t, 1.2));
        });
        const rough = (p.rnd() - 0.5) * jag * Math.min(1, h / 120) + p.noise(x / 55) * 9 * Math.min(1, h / 80);
        points.push([x, base - Math.max(0, h + rough)]);
      }
      return points;
    }

    // dotted contours and streaks, clipped to the mountain
    function shade(points, base, id, at, rows, opacity) {
      const clip = el("clipPath", { id: id }, defs);
      el("path", { d: poly(points) + "L" + (W + 20) + " " + (H + 20) + "L-20 " + (H + 20) + "Z" }, clip);
      const g = el("g", { "clip-path": "url(#" + id + ")" }, p.g);
      for (let k = 1; k <= rows; k++) {
        const row = [];
        for (let i = 0; i < points.length; i += 2) {
          const [x, y] = points[i];
          if (base - y > 10) row.push([x, y + k * 13 + p.noise(x / 80 + k) * 7]);
        }
        if (row.length > 2) p.dots(smooth(row), { into: g, at: at + k * 0.07, opacity: opacity * (1 - k / (rows + 3)), gap: 5.5 });
      }
      for (let i = 0; i < points.length; i += 2) {
        const [x, y] = points[i];
        const h = base - y;
        if (h > 60 && p.rnd() < 0.5) p.dots("M" + x + " " + (y + 6) + "L" + (x + p.r(-3, 3)) + " " + (y + 6 + h * p.r(0.25, 0.65)), { into: g, at: at + 0.4, opacity: opacity * 0.6, gap: 4 });
      }
    }

    // snow gullies running down from the high points
    function gullies(points, base, at, opacity) {
      for (let i = 2; i < points.length - 2; i++) {
        const [x, y] = points[i];
        if (base - y > 130 && y < points[i - 1][1] && y < points[i + 1][1] && p.rnd() < 0.8) {
          for (let j = 0; j < 2; j++) {
            const dir = j === 0 ? -1 : 1;
            const len = p.r(16, 50);
            p.ink(smooth([[x, y + 3], [x + dir * len * 0.3, y + len * 0.5], [x + dir * len * 0.45, y + len]]), { w: 0.7, opacity: opacity, at: at + j * 0.1, dur: 0.9 });
          }
        }
      }
    }

    function drawRange(peaks, base, o) {
      const points = rangePoints(peaks, base, o.jag || 20, o.step || 8);
      p.mask(poly(points) + "L" + (W + 20) + " " + (H + 20) + "L-20 " + (H + 20) + "Z");
      if (o.shade) shade(points, base, o.id, o.at + 0.8, o.shade, o.dots || 0.4);
      // only ink the bits that rise, flat bits look like stray lines
      let run = [];
      const runs = [];
      points.forEach(function (pt) {
        if (base - pt[1] > 1.5) run.push(pt);
        else if (run.length) { runs.push(run); run = []; }
      });
      if (run.length) runs.push(run);
      runs.filter(seg => seg.length > 3).forEach(seg => p.ink(poly(seg), { w: o.w || 1.2, opacity: o.opacity || 1, at: o.at, dur: 2.4 }));
      if (o.gullies) gullies(points, base, o.at + 1, o.gullies);
      if (o.engrave) engrave(p, points, base, o.at + 1.1, o.engrave);
      return points;
    }

    // mist sits in front of a range, a soft blurry band
    function mist(y, at) {
      for (let i = 0; i < 5; i++) {
        const m = el("ellipse", {
          cx: p.r(100, 1500), cy: y + p.r(-10, 10), rx: p.r(220, 420), ry: p.r(16, 30),
          fill: INK, "fill-opacity": p.r(0.04, 0.08), filter: "url(#ink-blur)", class: "ink-mist"
        }, p.g);
        m.style.setProperty("--at", at + "s");
        m.style.setProperty("--drift", (p.r(18, 34)).toFixed(0) + "s");
      }
    }

    // ~~~ Far away ranges ~~~
    // left side stays low so my name and intro have clear sky behind them
    drawRange([{ c: 980, h: 220, w: 300 }, { c: 1250, h: 215, w: 280 }, { c: 1490, h: 200, w: 240 }, { c: 700, h: 150, w: 260 }, { c: 400, h: 70, w: 240 }, { c: 1720, h: 170, w: 200 }],
      400, { at: 0.1, w: 0.8, opacity: 0.32, jag: 14 });
    mist(380, 1.0);

    // a few lights way off in the distance
    [[760, 398], [1100, 396], [1380, 397]].forEach(([lx, ly], i) => windowLight(p, lx, ly, 1.3, 2.8 + i * 0.2));

    drawRange([{ c: 860, h: 210, w: 250 }, { c: 1130, h: 205, w: 260 }, { c: 1390, h: 210, w: 230 }, { c: 600, h: 120, w: 220 }, { c: 1620, h: 150, w: 200 }],
      445, { at: 0.4, w: 1, opacity: 0.6, shade: 5, dots: 0.32, id: "ink-r2", gullies: 0.45, engrave: 0.7 });
    mist(430, 1.3);

    // ~~~ The main range ~~~
    // Aoraki is the tallest, road goes through the pass to its left
    const main = drawRange([{ c: 740, h: 200, w: 230 }, { c: 1050, h: 300, w: 250 }, { c: 1340, h: 185, w: 210 }, { c: 480, h: 90, w: 200 }, { c: 1580, h: 130, w: 180 }],
      492, { at: 0.7, w: 1.4, shade: 8, dots: 0.45, id: "ink-r3", gullies: 0.75, engrave: 1.1 });
    const summit = main.filter(([x]) => x > 980 && x < 1120).reduce((a, b) => (b[1] < a[1] ? b : a));

    // a glacier spilling off Aoraki, with crevasses across it
    const ice = [[summit[0] - 6, summit[1] + 40], [summit[0] - 40, summit[1] + 110], [summit[0] - 90, summit[1] + 190], [summit[0] - 120, 470]];
    p.ink(smooth(ice) + smooth(ice.map(([x, y], i) => [x + 14 + i * 6, y + 4])), { w: 0.8, opacity: 0.8, at: 1.8, dur: 1.4 });
    let crevasses = "";
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      const cx = summit[0] - 6 - t * 114;
      const cy = summit[1] + 40 + t * (470 - summit[1] - 40);
      crevasses += "M" + (cx + 2).toFixed(1) + " " + cy.toFixed(1) + "q" + (6 + t * 4).toFixed(1) + " 3 " + (12 + t * 10).toFixed(1) + " -1";
    }
    p.ink(crevasses, { w: 0.6, opacity: 0.6, at: 2.2, dur: 0.8 });

    // ~~~ Foothills ~~~
    const valley = [];
    for (let x = 540; x <= 1120; x += 12) {
      const t = (x - 540) / 580;
      valley.push([x, 540 - Math.sin(t * Math.PI) * 44 - p.noise(x / 40) * 8]);
    }
    p.mask(smooth(valley) + "L1120 " + (H + 20) + "L540 " + (H + 20) + "Z");
    p.dots(smooth(valley.filter((_, i) => i % 2 === 0).map(([x, y]) => [x, Math.min(538, y + 12)])), { at: 2, opacity: 0.3, gap: 4.5 });
    p.ink(smooth(valley), { w: 1.2, at: 1.3, dur: 1.4 });
    village(p, 760, 506, 4, 2.2);
    village(p, 980, 512, 3, 2.4);

    // the road, zigzagging up from the plains into the pass
    road(p, [[820, 700], [880, 650], [900, 600], [850, 572], [905, 548], [960, 524], [915, 500], [935, 472], [905, 446]], 1.8);

    // ~~~ The plains ~~~
    // farmland across the front. loose patches, gentle rises, braided riverbed and shelter belts.
    // things get bigger closer up
    const edge = [[-30, 556], [300, 550], [540, 553], [800, 548], [1100, 553], [1400, 548], [1640, 551]];
    p.mask(smooth(edge) + "L1640 " + (H + 20) + "L-30 " + (H + 20) + "Z");
    p.dots(smooth(edge), { at: 1.5, opacity: 0.55, gap: 3.5, w: 1.2 });
    const depth = y => 0.4 + (y - 552) / 110;

    // long gentle rises across the plain, dotted like contour lines
    for (let k = 0; k < 5; k++) {
      const yBase = 566 + k * k * 5.5 + k * 8;
      const row = [];
      for (let x = -20; x <= W + 20; x += 40) row.push([x, yBase + p.noise(x / 260 + k * 3) * (8 + k * 4)]);
      p.dots(smooth(row), { at: 1.7 + k * 0.1, opacity: 0.22 + k * 0.03, gap: 5 + k, w: 1 });
    }

    // riverbed comes out of the mountains on the right and widens left.
    // channels weave inside it
    const bed = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      bed.push([1180 - t * 1270 + Math.sin(t * 6) * 26, 554 + t * t * 140 + Math.sin(t * 5) * 4]);
    }
    const spread = t => 2.5 + t * t * 30;
    [[0, 1.1, 0.95], [2.4, 0.7, 0.6]].forEach(function ([phase, width, opacity], c) {
      const ch = bed.map(([x, y], i) => {
        const t = i / 40;
        const swing = Math.sin(i * 0.55 + phase) * 0.75 + Math.sin(i * 1.3 + phase * 2) * 0.15;
        return [x, y + swing * spread(t)];
      });
      p.ink(smooth(ch), { w: width, opacity: opacity, at: 1.7 + c * 0.15, dur: 2 });
    });
    let gravel = "";
    bed.forEach(([x, y], i) => {
      const t = i / 40;
      for (let g = 0; g < 1 + t * 3; g++) gravel += "M" + (x + p.r(-14, 14)).toFixed(1) + " " + (y + p.r(-0.85, 0.85) * spread(t)).toFixed(1) + "h0.1";
    });
    p.dots(gravel, { at: 2.2, opacity: 0.4, gap: 3, w: 1.3 });
    const nearRiver = (x, y) => bed.some(([rx, ry], i) => Math.abs(rx - x) < 24 && Math.abs(ry - y) < spread(i / 40) + 9);
    const nearRoad = (x, y) => Math.abs(x - (880 + (y - 600) * -0.6)) < 34 && y > 548;

    // tall pines with layered branches
    function tallPine(x, y, h, at) {
      let d = "M" + x.toFixed(1) + " " + y.toFixed(1) + "V" + (y - h).toFixed(1);
      const tiers = Math.max(3, Math.round(h / 8));
      for (let i = 1; i <= tiers; i++) {
        const ty = y - h + (h * 0.85) * (i / tiers);
        const w = (h * 0.3) * (i / tiers) + 1.5;
        d += "M" + (x - w).toFixed(1) + " " + ty.toFixed(1) + "L" + x.toFixed(1) + " " + (ty - h * 0.15).toFixed(1) + "L" + (x + w).toFixed(1) + " " + ty.toFixed(1);
      }
      p.mask("M" + x.toFixed(1) + " " + (y - h).toFixed(1) + "L" + (x + h * 0.32).toFixed(1) + " " + (y - h * 0.12).toFixed(1) + "V" + y.toFixed(1) + "H" + (x - h * 0.32).toFixed(1) + "V" + (y - h * 0.12).toFixed(1) + "Z");
      p.ink(d, { w: 0.8, at: at, dur: 0.5 });
    }

    // the plains are kept quiet on purpose: open ground, a few small stands
    // of pines out on it, and tussock at the front. the calm space lets the
    // picture fade gently into the page
    const trees = [];
    [[230, 590, 5], [470, 620, 4], [1290, 600, 6], [1080, 640, 3], [720, 660, 3]].forEach(function ([cx, cy, n]) {
      for (let i = 0; i < n; i++) {
        const x = cx + p.r(-24, 24);
        const y = cy + p.r(-4, 4);
        if (!nearRiver(x, y) && !nearRoad(x, y)) trees.push([x, y, p.r(14, 24) * depth(y)]);
      }
    });
    for (let i = 0; i < 5; i++) trees.push([p.r(-20, 90), p.r(668, 710), p.r(40, 66)]);
    for (let i = 0; i < 5; i++) trees.push([p.r(1510, 1620), p.r(668, 710), p.r(40, 66)]);
    trees.sort((a, b) => a[1] - b[1]).forEach(([x, y, size], i) => tallPine(x, y, size, 2.1 + i * 0.03));
    [[160, 690], [380, 700], [600, 694], [1000, 698], [1240, 690], [1420, 700]].forEach(([x, y], i) => {
      if (!nearRiver(x, y)) tussock(p, x, y, p.r(16, 24), 2.4 + i * 0.08);
    });

    // ~~~ Map labels ~~~
    // names with a leader line to the place, old map style
    function callout(text, sub, fx, fy, lx, ly, anchor, at) {
      el("circle", { cx: fx, cy: fy, r: 2.4, class: "ink-fill callout-dot" }, p.g);
      p.ink("M" + fx.toFixed(1) + " " + fy.toFixed(1) + "L" + lx.toFixed(1) + " " + (ly + 4).toFixed(1) + "h" + (anchor === "end" ? -6 : 6), { w: 0.6, opacity: 0.6, at: at, dur: 0.6 });
      p.ink("M" + (fx - 2.4).toFixed(1) + " " + fy.toFixed(1) + "a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0", { w: 0.8, at: at, dur: 0.4 });
      const tx = lx + (anchor === "end" ? -10 : 10);
      const t = el("text", { x: tx, y: ly + 8, class: "ink-label vista-label", "text-anchor": anchor }, p.g);
      t.style.setProperty("--at", (at + 0.4) + "s");
      t.textContent = text;
      if (sub) {
        const t2 = el("text", { x: tx, y: ly + 22, class: "ink-label vista-sub", "text-anchor": anchor }, p.g);
        t2.style.setProperty("--at", (at + 0.5) + "s");
        t2.textContent = sub;
      }
    }
    callout("Aoraki", "mount cook", summit[0] + 2, summit[1] + 4, summit[0] + 64, Math.max(summit[1] - 20, 136), "start", 2.6);
    const plains = el("text", { x: 400, y: 690, class: "ink-label vista-sub plains-label", "text-anchor": "middle" }, p.g);
    plains.style.setProperty("--at", "3.2s");
    plains.textContent = "ngā pākihi whakatekateka o waitaha";
    const range = el("text", { x: 560, y: 352, class: "ink-label vista-label", "text-anchor": "middle" }, p.g);
    range.style.setProperty("--at", "3s");
    range.textContent = "Kā Tiritiri o te Moana";
    const range2 = el("text", { x: 560, y: 368, class: "ink-label vista-sub", "text-anchor": "middle" }, p.g);
    range2.style.setProperty("--at", "3.1s");
    range2.textContent = "the southern alps";

    // a low mist so the picture fades softly into the page
    mist(668, 2.4);

    // a small compass up in the sky corner
    compass(p, 1530, 186, 28, 2.4);

    // the dragon
    dragon(p, 1240, 232, 0.95, 2.6);
  }


  // not used right now but keeping these two for later

  // lettering that follows a curve, like a river name on a map
  // function curvedLabel(p, id, text, points, o) {
  //   o = o || {};
  //   const svg = p.g.ownerSVGElement;
  //   el("path", { id: id, d: smooth(points), fill: "none" }, svg.querySelector("defs"));
  //   const node = el("text", {
  //     class: "ink-label",
  //     "font-size": o.size || 13,
  //     "letter-spacing": o.spacing || 4,
  //     fill: INK,
  //     "fill-opacity": o.opacity || 0.6
  //   }, p.g);
  //   node.style.setProperty("--at", (o.at || 1.6) + "s");
  //   const tp = el("textPath", { href: "#" + id, startOffset: "50%", "text-anchor": "middle" }, node);
  //   tp.textContent = text;
  // }

  // the decorated frame around a place name, double border, cut corners and curls
  // function cartouche(p, x, y, w, h, title, sub, at) {
  //   const l = x - w / 2;
  //   const t = y - h / 2;
  //   const c = 9; // size of the cut corners
  //   const frame = function (inset) {
  //     const L = l + inset;
  //     const T = t + inset;
  //     const R = l + w - inset;
  //     const B = t + h - inset;
  //     const k = Math.max(2, c - inset * 0.6);
  //     return "M" + (L + k) + " " + T + "H" + (R - k) + "A" + k + " " + k + " 0 0 0 " + R + " " + (T + k) + "V" + (B - k) +
  //       "A" + k + " " + k + " 0 0 0 " + (R - k) + " " + B + "H" + (L + k) + "A" + k + " " + k + " 0 0 0 " + L + " " + (B - k) +
  //       "V" + (T + k) + "A" + k + " " + k + " 0 0 0 " + (L + k) + " " + T + "Z";
  //   };
  //   p.mask(frame(-14));
  //   p.ink(frame(0), { w: 1.2, at: at, dur: 1.4 });
  //   p.ink(frame(5), { w: 0.6, opacity: 0.6, at: at + 0.2, dur: 1.4 });
  //   // curls on each end
  //   [-1, 1].forEach(function (side) {
  //     const ex = side < 0 ? l : l + w;
  //     p.ink("M" + ex + " " + y + "c" + (side * 10) + " -2 " + (side * 14) + " -12 " + (side * 6) + " -14c" + (side * -6) + " -1 " + (side * -8) + " 6 " + (side * -3) + " 7" +
  //       "M" + ex + " " + y + "c" + (side * 10) + " 2 " + (side * 14) + " 12 " + (side * 6) + " 14c" + (side * -6) + " 1 " + (side * -8) + " -6 " + (side * -3) + " -7" +
  //       "M" + ex + " " + y + "h" + (side * 22), { w: 0.9, at: at + 0.6, dur: 0.8 });
  //   });
  //   label(p, title, x, y + (sub ? 1 : 6), { size: 17, spacing: 7, opacity: 0.9, at: at + 0.5 });
  //   if (sub) label(p, sub, x, y + 18, { size: 10, spacing: 4, opacity: 0.55, at: at + 0.7 });
  // }

  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // Vistas
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // hero style carried down the page between sections. fades at the
  // edges (.vista in the CSS) and inks in when you scroll to it

  // the tools every vista uses: ranges with stippled shading, mist, pines
  function kit(svg, p, W, H) {
    const defs = el("defs", {}, svg);
    let clips = 0;

    function rangePoints(peaks, base, jag, step) {
      const points = [];
      for (let x = -20; x <= W + 20; x += step) {
        let h = 0;
        peaks.forEach(function (peak) {
          const t = Math.abs(x - peak.c) / peak.w;
          if (t < 1) h = Math.max(h, peak.h * Math.pow(1 - t, 1.2));
        });
        const rough = (p.rnd() - 0.5) * jag * Math.min(1, h / 120) + p.noise(x / 55) * 9 * Math.min(1, h / 80);
        points.push([x, base - Math.max(0, h + rough)]);
      }
      return points;
    }

    function shade(points, base, at, rows, opacity) {
      const id = "vclip-" + Math.random().toString(36).slice(2, 8) + clips++;
      const clip = el("clipPath", { id: id }, defs);
      el("path", { d: poly(points) + "L" + (W + 20) + " " + (H + 20) + "L-20 " + (H + 20) + "Z" }, clip);
      const g = el("g", { "clip-path": "url(#" + id + ")" }, p.g);
      for (let k = 1; k <= rows; k++) {
        const row = [];
        for (let i = 0; i < points.length; i += 2) {
          const [x, y] = points[i];
          if (base - y > 6) row.push([x, y + k * 12 + p.noise(x / 80 + k) * 7]);
        }
        if (row.length > 2) p.dots(smooth(row), { into: g, at: at + k * 0.07, opacity: opacity * (1 - k / (rows + 3)), gap: 5 });
      }
      for (let i = 0; i < points.length; i += 2) {
        const [x, y] = points[i];
        const h = base - y;
        if (h > 50 && p.rnd() < 0.55) p.dots("M" + x + " " + (y + 5) + "L" + (x + p.r(-3, 3)) + " " + (y + 5 + h * p.r(0.25, 0.7)), { into: g, at: at + 0.4, opacity: opacity * 0.6, gap: 4 });
      }
    }

    function gullies(points, base, at, opacity) {
      for (let i = 2; i < points.length - 2; i++) {
        const [x, y] = points[i];
        if (base - y > 90 && y < points[i - 1][1] && y < points[i + 1][1] && p.rnd() < 0.8) {
          for (let j = 0; j < 2; j++) {
            const dir = j === 0 ? -1 : 1;
            const len = p.r(14, 44);
            p.ink(smooth([[x, y + 3], [x + dir * len * 0.3, y + len * 0.5], [x + dir * len * 0.45, y + len]]), { w: 0.7, opacity: opacity, at: at + j * 0.1, dur: 0.9 });
          }
        }
      }
    }

    return {
      // ragged skyline, lots of different sized peaks
      peaks: function (count, from, to, hMin, hMax, wMin, wMax) {
        const list = [];
        for (let i = 0; i < count; i++) {
          // uneven spacing and the odd big peak so it doesn't look like a pattern
          const big = p.rnd() < 0.25 ? 1.25 : 1;
          list.push({ c: from + (to - from) * (i + p.r(-0.6, 0.6)) / (count - 1), h: p.r(hMin, hMax) * big, w: p.r(wMin, wMax) * p.r(0.8, 1.3) });
        }
        return list;
      },

      range: function (peaks, base, o) {
        const points = rangePoints(peaks, base, o.jag || 18, o.step || 7);
        p.mask(poly(points) + "L" + (W + 20) + " " + (H + 20) + "L-20 " + (H + 20) + "Z");
        if (o.shade) shade(points, base, o.at + 0.6, o.shade, o.dots || 0.42);
        let run = [];
        const runs = [];
        points.forEach(pt => {
          if (base - pt[1] > 1.5) run.push(pt);
          else if (run.length) { runs.push(run); run = []; }
        });
        if (run.length) runs.push(run);
        runs.filter(seg => seg.length > 3).forEach(seg => p.ink(poly(seg), { w: o.w || 1.2, opacity: o.opacity || 1, at: o.at, dur: 2.2 }));
        if (o.gullies) gullies(points, base, o.at + 0.9, o.gullies);
        if (o.engrave) engrave(p, points, base, o.at + 1, o.engrave);
        return points;
      },

      // a smooth rolling hill, for the gentler country
      hill: function (points, at, rows) {
        p.mask(smooth(points) + "L" + points[points.length - 1][0] + " " + (H + 20) + "L" + points[0][0] + " " + (H + 20) + "Z");
        for (let k = 1; k <= (rows || 3); k++) {
          p.dots(smooth(points.map(([x, y]) => [x, y + k * 11 + p.noise(x / 60 + k) * 5])), { at: at + 0.3 + k * 0.1, opacity: 0.34 - k * 0.05, gap: 4.5 });
        }
        p.ink(smooth(points), { w: 1.2, at: at, dur: 1.6 });
      },

      mist: function (y, count, at) {
        for (let i = 0; i < count; i++) {
          const m = el("ellipse", {
            cx: p.r(80, W - 80), cy: y + p.r(-12, 12), rx: p.r(200, 380), ry: p.r(14, 28),
            "fill-opacity": p.r(0.04, 0.08), filter: "url(#ink-blur)", class: "ink-mist"
          }, p.g);
          m.style.setProperty("--at", at + "s");
          m.style.setProperty("--drift", p.r(18, 34).toFixed(0) + "s");
        }
      },

      // tall pine with layered boughs
      pine: function (x, y, h, at) {
        let d = "M" + f2(x) + " " + f2(y) + "V" + f2(y - h);
        const tiers = Math.max(3, Math.round(h / 9));
        for (let i = 1; i <= tiers; i++) {
          const ty = y - h + (h * 0.85) * (i / tiers);
          const w = (h * 0.3) * (i / tiers) + 2;
          d += "M" + f2(x - w) + " " + f2(ty) + "L" + f2(x) + " " + f2(ty - h * 0.15) + "L" + f2(x + w) + " " + f2(ty);
        }
        p.mask("M" + f2(x) + " " + f2(y - h) + "L" + f2(x + h * 0.32) + " " + f2(y - h * 0.12) + "V" + f2(y) + "H" + f2(x - h * 0.32) + "V" + f2(y - h * 0.12) + "Z");
        p.ink(d, { w: 0.9, at: at, dur: 0.6 });
      },

      // a thin waterfall dropping off a ledge, with spray at the bottom
      waterfall: function (x, top, bottom, at) {
        p.ink("M" + x + " " + top + "C" + (x + 2) + " " + (top + 20) + " " + (x - 1) + " " + (bottom - 30) + " " + x + " " + bottom +
          "M" + (x + 4) + " " + (top + 2) + "C" + (x + 6) + " " + (top + 24) + " " + (x + 3) + " " + (bottom - 28) + " " + (x + 4) + " " + bottom, { w: 0.8, at: at, dur: 1.4 });
        let spray = "";
        for (let i = 0; i < 14; i++) spray += "M" + f2(x + p.r(-14, 18)) + " " + f2(bottom + p.r(-6, 8)) + "h0.1";
        p.dots(spray, { at: at + 1.2, opacity: 0.6, gap: 3, w: 1.4 });
      },

      // little birds, two curved strokes each
      birds: function (x, y, count, at) {
        let d = "";
        for (let i = 0; i < count; i++) {
          const bx = x + p.r(-80, 80);
          const by = y + p.r(-30, 30);
          const s = p.r(4, 7);
          d += "M" + f2(bx - s) + " " + f2(by) + "q" + f2(s * 0.5) + " " + f2(-s * 0.6) + " " + f2(s) + " 0q" + f2(s * 0.5) + " " + f2(-s * 0.6) + " " + f2(s) + " 0";
        }
        p.ink(d, { w: 0.9, opacity: 0.8, at: at, dur: 0.8 });
      },

      // a cabbage tree, thin forked trunk with spiky heads
      cabbage: function (x, y, h, forks, at) {
        const top = [x + p.r(-6, 6), y - h * 0.55];
        p.ink(smooth([[x, y], [x + p.r(-4, 4), y - h * 0.25], top]), { w: 1.4, at: at, dur: 0.8 });
        for (let fk = 0; fk < forks; fk++) {
          const spread = (fk / Math.max(1, forks - 1) - 0.5) * 2;
          const tip = [top[0] + spread * h * 0.26 + p.r(-5, 5), top[1] - h * p.r(0.32, 0.45)];
          p.ink(smooth([top, [top[0] + spread * h * 0.1, top[1] - h * 0.18], tip]), { w: 1.1, at: at + 0.5, dur: 0.6 });
          let leaves = "";
          const n = Math.round(p.r(18, 24));
          for (let l = 0; l < n; l++) {
            const a = (l / n) * Math.PI * 2;
            const len = p.r(11, 20) * (h / 160);
            const droop = Math.sin(a) > 0.2 ? len * 0.5 : 0;
            leaves += "M" + f2(tip[0]) + " " + f2(tip[1]) + "Q" + f2(tip[0] + Math.cos(a) * len * 0.6) + " " + f2(tip[1] + Math.sin(a) * len * 0.5) + " " + f2(tip[0] + Math.cos(a) * len) + " " + f2(tip[1] + Math.sin(a) * len * 0.8 + droop);
          }
          p.ink(leaves, { w: 0.7, at: at + 0.9, dur: 0.7 });
        }
      },

      // the name and its subtitle sit in one group so they can be nudged
      // back on screen together if the drawing gets cropped (see fitLabels)
      label: function (text, sub, x, y, at) {
        const tag = el("g", { class: "vista-tag" }, p.g);
        const t = el("text", { x: x, y: y, class: "ink-label vista-label", "text-anchor": "middle" }, tag);
        t.style.setProperty("--at", at + "s");
        t.textContent = text;
        if (sub) {
          const s2 = el("text", { x: x, y: y + 16, class: "ink-label vista-sub", "text-anchor": "middle" }, tag);
          s2.style.setProperty("--at", (at + 0.2) + "s");
          s2.textContent = sub;
        }
      }
    };
  }

  const f2 = n => Math.round(n * 10) / 10;

  const vistas = {
    // ~~~ the high country ~~~
    // ridges stacked into the distance, mist between them, a waterfall off
    // a ledge, pines on the cliffs either side and birds over the valley
    alps: function (svg, W, H) {
      const p = pen(el("g", {}, svg), seeded(101));
      const k = kit(svg, p, W, H);
      k.range(k.peaks(9, -40, 1640, 120, 260, 140, 230), 300, { at: 0, w: 0.7, opacity: 0.3, jag: 14 });
      k.mist(282, 5, 0.8);
      k.range(k.peaks(8, -40, 1640, 90, 200, 120, 200), 336, { at: 0.25, w: 0.9, opacity: 0.55, shade: 4, dots: 0.3, gullies: 0.4, engrave: 0.6 });
      k.mist(320, 5, 1.0);
      k.range(k.peaks(7, -40, 1640, 70, 150, 110, 180), 372, { at: 0.45, w: 1.1, opacity: 0.8, shade: 5, dots: 0.38, gullies: 0.55, engrave: 0.8 });
      k.mist(360, 4, 1.2);
      const near = k.range([{ c: 120, h: 170, w: 230 }, { c: 380, h: 120, w: 170 }, { c: 1230, h: 110, w: 170 }, { c: 1500, h: 180, w: 230 }], 430, { at: 0.7, w: 1.4, shade: 8, dots: 0.45, gullies: 0.75, engrave: 1 });
      // a still tarn in the middle with the peaks reflected in it
      p.mask("M560 440Q600 400 800 398Q1000 400 1040 440Z");
      p.ink("M560 440Q600 400 800 398Q1000 400 1040 440", { w: 1, at: 1.2, dur: 1.2 });
      let reflect = "";
      for (let i = 0; i < 30; i++) {
        const rx = p.r(610, 990);
        reflect += "M" + f2(rx) + " " + f2(p.r(408, 432)) + "h" + f2(p.r(8, 26));
      }
      p.ink(reflect, { w: 0.6, opacity: 0.45, at: 1.6, dur: 0.8 });
      // waterfall off the right hand cliff
      const ledge = near.find(([x]) => x >= 1400);
      if (ledge) k.waterfall(ledge[0], ledge[1] + 18, 420, 1.6);
      // pines along the near cliffs
      near.forEach(([x, y], i) => {
        if (i % 2 === 0 && (x < 330 || x > 1330) && y < 400 && p.rnd() < 0.7) k.pine(x + p.r(-4, 4), y + 4, p.r(22, 42), 1.4 + i * 0.004);
      });
      k.birds(760, 110, 5, 2.2);
      k.label("Kā Tiritiri o te Moana", "the southern alps", 900, 48, 2.4);
    },

    // ~~~ the valley ~~~
    // rolling hills, a braided river winding towards you, a hut with the
    // light on, cabbage trees and tussock in front
    valley: function (svg, W, H) {
      const p = pen(el("g", {}, svg), seeded(202));
      const k = kit(svg, p, W, H);
      k.range(k.peaks(8, -40, 1640, 90, 170, 130, 220), 220, { at: 0, w: 0.7, opacity: 0.3, jag: 14 });
      k.range(k.peaks(7, -40, 1640, 60, 120, 120, 200), 252, { at: 0.2, w: 0.85, opacity: 0.5, shade: 3, dots: 0.3, engrave: 0.6 });
      k.mist(240, 5, 0.7);
      k.hill([[-20, 300], [200, 268], [440, 280], [640, 300], [800, 312]], 0.4, 3);
      k.hill([[760, 316], [960, 290], [1200, 262], [1420, 270], [1620, 286]], 0.5, 3);

      // river comes out of the hills and widens
      const centre = [];
      for (let i = 0; i <= 22; i++) {
        const t = i / 22;
        centre.push([790 + Math.sin(t * 5.2) * (40 + t * 160) + t * 60, 300 + t * t * 160]);
      }
      const width = t => 4 + t * t * 70;
      const left = centre.map(([x, y], i) => [x - width(i / 22), y]);
      const right = centre.map(([x, y], i) => [x + width(i / 22), y]);
      p.mask(smooth(left) + "L" + right.slice().reverse().map(pt => f2(pt[0]) + " " + f2(pt[1])).join("L") + "Z");
      p.ink(smooth(left), { w: 1.1, at: 0.9, dur: 1.8 });
      p.ink(smooth(right), { w: 1.1, at: 1.0, dur: 1.8 });
      // braids and gravel inside the river
      let braid = "";
      for (let c = 0; c < 3; c++) {
        braid += smooth(centre.map(([x, y], i) => [x + Math.sin(i * 0.9 + c * 2) * width(i / 22) * 0.55, y]).slice(4));
      }
      p.ink(braid, { w: 0.6, opacity: 0.55, at: 1.4, dur: 1.6 });
      let gravel = "";
      centre.forEach(([x, y], i) => {
        if (i > 6) for (let g = 0; g < 3; g++) gravel += "M" + f2(x + p.r(-1, 1) * width(i / 22) * 0.8) + " " + f2(y + p.r(-4, 4)) + "h0.1";
      });
      p.dots(gravel, { at: 1.8, opacity: 0.5, gap: 3, w: 1.6 });

      // a hut on the right hill with smoke from the chimney
      village(p, 1300, 270, 1, 1.6);
      p.ink(smooth([[1306, 254], [1300, 242], [1309, 230], [1302, 216], [1311, 204]]), { w: 0.8, opacity: 0.5, at: 2.4, dur: 1.4 });
      // a fence running down the left hill
      let fence = "";
      for (let i = 0; i < 16; i++) {
        const fx = 200 + i * 26;
        const fy = 290 + i * 6 + Math.sin(i) * 3;
        fence += "M" + fx + " " + fy + "v-9";
        if (i) fence += "M" + (fx - 26) + " " + (fy - 12) + "L" + fx + " " + (fy - 6);
      }
      p.ink(fence, { w: 0.7, opacity: 0.7, at: 1.7, dur: 1.2 });
      // pines on the far side, cabbage trees and tussock in the front
      for (let i = 0; i < 16; i++) k.pine(p.r(1380, 1580), p.r(276, 300), p.r(16, 30), 1.3 + i * 0.03);
      k.cabbage(260, 420, 170, 3, 1.8);
      k.cabbage(380, 430, 120, 2, 2.0);
      k.cabbage(1360, 425, 150, 3, 2.1);
      [[120, 430], [480, 436], [560, 420], [1180, 430], [1480, 432]].forEach(([x, y], i) => tussock(p, x, y, p.r(18, 30), 2.2 + i * 0.1));
      // sheep dotted over the far hill, it is Aotearoa after all
      let sheep = "";
      for (let i = 0; i < 18; i++) sheep += "M" + f2(p.r(980, 1240)) + " " + f2(p.r(286, 300)) + "h0.1";
      p.dots(sheep, { at: 2.2, opacity: 0.7, gap: 2, w: 2.4 });
      k.birds(1000, 120, 4, 2.4);
      k.label("Waimakariri", "", 1010, 380, 2.6);
    },

    // ~~~ the coast ~~~
    // hills running down to the sea, a lighthouse on the headland, rocks,
    // a whale's tail and long ripples heading out to the horizon
    coast: function (svg, W, H) {
      const p = pen(el("g", {}, svg), seeded(303));
      const k = kit(svg, p, W, H);
      const horizon = 300;
      k.range([{ c: 260, h: 150, w: 280 }, { c: 600, h: 110, w: 240 }], horizon, { at: 0, w: 0.9, opacity: 0.5, jag: 12, shade: 3, dots: 0.3, engrave: 0.6 });
      k.hill([[-20, 250], [200, 230], [420, 250], [620, 290], [760, 318], [860, 330]], 0.4, 4);
      // the sea
      let shoreline = "";
      let x = 860;
      while (x < W + 20) {
        const len = p.r(120, 320);
        shoreline += "M" + x + " " + horizon + "H" + Math.min(W + 20, x + len);
        x += len + p.r(14, 40);
      }
      p.ink(shoreline, { w: 1, opacity: 0.8, at: 0.6, dur: 1.4 });
      for (let i = 0; i < 70; i++) {
        const depth = Math.pow(p.rnd(), 1.3);
        const ry = horizon + 12 + depth * (H - horizon - 20);
        const rx = p.r(760 - depth * 500, W);
        const s = 3 + depth * 7;
        p.ink("M" + f2(rx) + " " + f2(ry) + "q" + s + " " + f2(-s * 0.5) + " " + f2(s * 2) + " 0q" + s + " " + f2(-s * 0.5) + " " + f2(s * 2) + " 0", { w: 0.8, opacity: 0.3 + depth * 0.3, at: 1.2 + p.r(0, 0.8), dur: 0.5 });
      }
      // headland running into the sea with a lighthouse on it
      const head = [[600, 440], [700, 380], [820, 350], [900, 338], [960, 346], [1000, 372], [1010, 440]];
      p.mask(smooth(head) + "Z");
      for (let i = 0; i < 14; i++) {
        const hx = p.r(720, 990);
        p.dots("M" + f2(hx) + " " + f2(360 + p.r(0, 20)) + "v" + f2(p.r(20, 60)), { at: 1.4, opacity: 0.3, gap: 4 });
      }
      p.ink(smooth(head), { w: 1.3, at: 0.9, dur: 1.4 });
      p.mask("M938 340L942 296H954L958 340Z");
      p.ink("M938 340L942 296H954L958 340M940 318H956M941 296L948 286L955 296", { w: 1, at: 1.6, dur: 0.6 });
      el("circle", { cx: 948, cy: 302, r: 30, fill: "url(#ink-glow)", class: "ink-glow" }, p.g).style.setProperty("--at", "2.2s");
      el("rect", { x: 945.5, y: 299, width: 5, height: 6, fill: GLOW, class: "ink-glow" }, p.g).style.setProperty("--at", "2.2s");
      // rocks in the water
      [[1100, 400, 40, 18], [1180, 410, 22, 10], [560, 430, 50, 22]].forEach(([rx, ry, rw, rh], i) => {
        const d = "M" + (rx - rw / 2) + " " + ry + "C" + (rx - rw / 2) + " " + (ry - rh) + " " + (rx + rw / 2) + " " + (ry - rh) + " " + (rx + rw / 2) + " " + ry;
        p.mask(d + "Z");
        p.ink(d, { w: 1.1, at: 1.5 + i * 0.1, dur: 0.6 });
      });
      // a whale's tail coming up out of the water
      const fluke = "M1339 388Q1341 374 1343 362Q1330 362 1314 346Q1332 349 1343 356Q1354 349 1372 346Q1356 362 1343 362Q1345 374 1347 388";
      p.mask(fluke + "Z");
      p.ink(fluke + "M1322 392q10 -4 20 0q10 4 22 0", { w: 1.1, at: 2.0, dur: 1 });
      // islands out on the horizon
      [[1180, 34, 10], [1460, 60, 16], [1520, 22, 7]].forEach(([ix, iw, ih], i) => {
        const d = "M" + (ix - iw) + " " + horizon + "Q" + (ix - iw * 0.3) + " " + (horizon - ih) + " " + ix + " " + (horizon - ih * 0.9) + "Q" + (ix + iw * 0.4) + " " + (horizon - ih) + " " + (ix + iw) + " " + horizon;
        p.mask(d + "Z");
        p.ink(d, { w: 0.9, opacity: 0.7, at: 1.0 + i * 0.1, dur: 0.6 });
      });
      // pōhutukawa leaning off the headland
      p.ink("M884 344Q872 320 850 306M872 322Q880 300 900 290", { w: 1.3, at: 1.8, dur: 0.8 });
      let canopy = "";
      [[842, 296, 20], [862, 286, 22], [888, 284, 20], [906, 290, 16], [826, 302, 14]].forEach(([cx, cy, cr]) => {
        canopy += "M" + (cx - cr) + " " + cy + "q" + cr * 0.2 + " " + (-cr * 0.9) + " " + cr + " " + (-cr * 0.8) + "q" + cr * 0.9 + " " + (-cr * 0.1) + " " + cr + " " + cr * 0.8;
      });
      p.ink(canopy, { w: 0.9, at: 2.0, dur: 1 });
      // layers in the cliff face
      let strata = "";
      for (let i = 0; i < 6; i++) strata += "M" + f2(980 - i * 6) + " " + f2(356 + i * 13) + "q" + f2(-30 - i * 8) + " " + f2(-4) + " " + f2(-70 - i * 12) + " 2";
      p.ink(strata, { w: 0.6, opacity: 0.5, at: 1.7, dur: 0.8 });
      // flax and tussock on the near hill
      for (let i = 0; i < 9; i++) blade(p, 180 + p.r(-4, 4), 440, p.r(40, 70), (i / 8 - 0.5) * 1.3, 1.8 + i * 0.04, 1);
      [[60, 440], [330, 438], [460, 440]].forEach(([tx, ty], i) => tussock(p, tx, ty, p.r(20, 30), 1.9 + i * 0.1));
      k.birds(1200, 150, 6, 2.3);
      k.label("Te Moana-nui-a-Kiwa", "the pacific", 1240, 270, 2.5);
    }
  };

  // ~~~ Takapō, for the bottom of the home page ~~~
  // the lake under the alps with the mountains reflected in it, the little
  // stone church on the shore and lupins. it's a dark sky reserve too, which
  // suits the stars
  vistas.takapo = function (svg, W, H) {
    const p = pen(el("g", {}, svg), seeded(707));
    const k = kit(svg, p, W, H);
    const shore = 290;

    // far range and the main range behind the lake
    k.range(k.peaks(9, 40, W - 40, 50, 90, 90, 150), shore - 30, { at: 0, w: 0.8, opacity: 0.45, jag: 10 });
    const ridge = k.range([{ c: 330, h: 120, w: 260 }, { c: 700, h: 170, w: 300 }, { c: 1040, h: 140, w: 260 }, { c: 1380, h: 110, w: 240 }],
      shore, { at: 0.3, w: 1.1, shade: 3, dots: 0.32, engrave: 0.55, jag: 14 });

    // the far shore, then the mountains again upside down in the water, dotted and faint
    p.ink("M-20 " + shore + "H" + (W + 20), { w: 0.9, opacity: 0.7, at: 0.9, dur: 1.6 });
    const mirror = ridge.filter((pt, i) => i % 2 === 0).map(([x, y]) => [x, shore + (shore - y) * 0.42 + p.noise(x / 40) * 2]);
    p.dots(smooth(mirror), { at: 1.4, opacity: 0.32, gap: 5 });
    // ripples across the lake, longer and further apart as they come closer
    for (let i = 0; i < 46; i++) {
      const depth = Math.pow(p.rnd(), 1.4);
      const ry = shore + 8 + depth * 95;
      const rx = p.r(-20, W);
      p.ink("M" + f2(rx) + " " + f2(ry) + "h" + f2(14 + depth * 46), { w: 0.7, opacity: 0.22 + depth * 0.25, at: 1.5 + p.r(0, 0.7), dur: 0.5 });
    }

    // the near shore
    const near = [[-20, 402], [240, 396], [520, 404], [820, 398], [1120, 406], [1400, 398], [W + 20, 404]];
    p.mask(smooth(near) + "L" + (W + 20) + " " + (H + 20) + "L-20 " + (H + 20) + "Z");
    p.ink(smooth(near), { w: 1.2, at: 1.0, dur: 1.6 });

    // the stone church, small and plain with a bell on the end wall
    const cx = 470, cy = 400;
    const church = "M" + (cx - 34) + " " + cy + "V" + (cy - 22) + "L" + (cx - 18) + " " + (cy - 38) + "H" + (cx + 22) + "L" + (cx + 34) + " " + (cy - 24) + "V" + cy + "Z";
    p.mask(church);
    p.ink(church + "M" + (cx - 18) + " " + (cy - 38) + "L" + (cx - 2) + " " + (cy - 22) + "V" + cy + "M" + (cx - 34) + " " + (cy - 22) + "H" + (cx - 2) +
      "M" + (cx + 34) + " " + (cy - 24) + "L" + (cx - 2) + " " + (cy - 22), { w: 1.1, at: 1.8, dur: 1 });
    // bell frame on the gable, a window and some stonework
    p.ink("M" + (cx - 22) + " " + (cy - 34) + "V" + (cy - 50) + "H" + (cx - 14) + "V" + (cy - 34) + "M" + (cx - 18) + " " + (cy - 50) + "V" + (cy - 56), { w: 0.9, at: 2.2, dur: 0.5 });
    p.ink("M" + (cx - 22) + " " + (cy - 4) + "V" + (cy - 14) + "Q" + (cx - 18) + " " + (cy - 19) + " " + (cx - 14) + " " + (cy - 14) + "V" + (cy - 4) + "Z", { w: 0.8, at: 2.3, dur: 0.4 });
    let stones = "";
    for (let i = 0; i < 12; i++) stones += "M" + f2(cx + p.r(2, 30)) + " " + f2(cy - p.r(3, 20)) + "h" + f2(p.r(3, 6));
    p.ink(stones, { w: 0.6, opacity: 0.6, at: 2.4, dur: 0.4 });
    el("rect", { x: cx - 21, y: cy - 13, width: 6, height: 8, fill: GLOW, class: "ink-glow", opacity: 0.8 }, p.g).style.setProperty("--at", "2.6s");

    // lupins along the shore: tall spikes of little dots, leaning a bit
    function lupins(x0, x1, count, at) {
      for (let i = 0; i < count; i++) {
        const x = p.r(x0, x1);
        const y = 404 + p.r(4, 30);
        const h = p.r(26, 50) * (0.7 + (y - 404) / 60);
        const lean = p.r(-5, 5);
        p.ink("M" + f2(x) + " " + f2(y) + "q" + f2(lean * 0.3) + " " + f2(-h * 0.5) + " " + f2(lean) + " " + f2(-h * 0.55), { w: 0.8, opacity: 0.7, at: at + p.r(0, 0.5), dur: 0.4 });
        p.dots("M" + f2(x + lean) + " " + f2(y - h * 0.55) + "l" + f2(lean * 0.4) + " " + f2(-h * 0.45), { w: 2.4, gap: 3.4, opacity: 0.85, at: at + 0.4 + p.r(0, 0.5) });
        // a few leaves at the bottom
        p.ink("M" + f2(x) + " " + f2(y - 4) + "l-7 -3M" + f2(x) + " " + f2(y - 4) + "l7 -3M" + f2(x) + " " + f2(y - 6) + "l-2 -8", { w: 0.6, opacity: 0.5, at: at + 0.2, dur: 0.3 });
      }
    }
    lupins(40, 380, 16, 2.0);
    lupins(560, 700, 6, 2.2);
    lupins(1180, 1560, 16, 2.1);

    // a few pines by the church and tussock to finish
    [[560, 402, 44], [590, 404, 34], [380, 400, 30]].forEach(([x, y, h], i) => k.pine(x, y, h, 1.9 + i * 0.1));
    [[860, 430], [1020, 428]].forEach(([tx, ty], i) => tussock(p, tx, ty, p.r(18, 26), 2.3 + i * 0.1));
    k.label("Takapō", "lake tekapo", 1240, 150, 2.5);
  };

  // ~~~ Taranaki Maunga, for the Projects page ~~~
  // the cone with gullies, Fanthams Peak, forest ring and a tarn reflection.
  // project stars sit above it
  vistas.taranaki = function (svg, W, H) {
    const p = pen(el("g", {}, svg), seeded(505));
    const k = kit(svg, p, W, H);
    const cx = 960;
    const top = 175;
    const base = 400;
    const coneY = x => {
      const d = Math.abs(x - cx);
      let y = top + (base - top) * (1 - Math.exp(-d / 230));
      y -= 30 * Math.exp(-Math.pow((x - 1110) / 40, 2));       // Fanthams Peak, Panitahi
      if (d < 9) y = top + 2;                                   // the flat crater top
      return y + p.noise(x / 40) * 3;
    };

    // low ranges behind, the Pouakai on the left
    k.range(k.peaks(6, -40, 1640, 30, 80, 160, 260), base + 10, { at: 0, w: 0.7, opacity: 0.32, jag: 10 });
    k.mist(base - 30, 4, 0.6);

    const cone = [];
    for (let x = -20; x <= 1620; x += 5) cone.push([x, coneY(x)]);
    p.mask(poly(cone) + "L1620 " + (H + 20) + "L-20 " + (H + 20) + "Z");

    // radial gullies running down from the summit, tight near the top
    let gullies = "";
    // each gully starts at a different height on the slope and runs a short
    // way down it, so they spread out like the real mountain's ridges
    for (let i = 0; i < 60; i++) {
      const side = p.rnd() < 0.5 ? -1 : 1;
      const d0 = p.r(6, 120);
      const d1 = d0 + p.r(30, 150) * (1 + d0 / 120);
      const x0 = cx + side * d0;
      const x1 = cx + side * d1;
      const y0 = coneY(x0) + p.r(3, 8);
      const y1 = coneY(x1) + p.r(6, 22);
      gullies += "M" + x0.toFixed(1) + " " + y0.toFixed(1) + "Q" + ((x0 + x1) / 2 + side * p.r(-6, 6)).toFixed(1) + " " + ((y0 + y1) / 2 + p.r(2, 8)).toFixed(1) + " " + x1.toFixed(1) + " " + y1.toFixed(1);
    }
    p.ink(gullies, { w: 0.6, opacity: 0.55, at: 1.0, dur: 1.6 });

    // snow line, a ragged edge where the gullies thin out
    const snow = [];
    for (let x = cx - 110; x <= cx + 110; x += 9) snow.push([x, coneY(x) + 16 + p.r(-5, 8)]);
    p.ink(poly(snow), { w: 0.7, opacity: 0.6, at: 1.4, dur: 1.2 });

    // dotted shading down the right hand (shadow) side
    for (let row = 1; row <= 7; row++) {
      const line = [];
      for (let x = cx + 20; x <= 1600; x += 10) line.push([x, coneY(x) + row * 12]);
      p.dots(smooth(line), { at: 1.2 + row * 0.08, opacity: 0.34 - row * 0.03, gap: 5 });
    }
    p.ink(poly(cone.filter(([x, y]) => y < base - 2)), { w: 1.4, at: 0.3, dur: 2.4 });
    k.mist(250, 3, 1.6);

    // the round forest at the foot of the mountain
    const trees = [];
    // in clumps with gaps, not a neat row
    for (let x = 380; x <= 1580; x += p.r(6, 14)) {
      if (p.noise(x / 70) < -0.18) continue;
      trees.push([x, base + p.r(-6, 22), p.r(9, 20) * (0.8 + p.noise(x / 50 + 3))]);
    }
    trees.sort((a, b) => a[1] - b[1]).forEach(([x, y, h], i) => k.pine(x, y, h, 1.8 + i * 0.004));

    // a still tarn at the front with the mountain upside down in it
    const tx = 560;
    const ty = 428;
    p.mask("M" + (tx - 170) + " " + ty + "Q" + tx + " " + (ty - 22) + " " + (tx + 170) + " " + ty + "Q" + tx + " " + (ty + 18) + " " + (tx - 170) + " " + ty + "Z");
    p.ink("M" + (tx - 170) + " " + ty + "Q" + tx + " " + (ty - 22) + " " + (tx + 170) + " " + ty, { w: 1, at: 1.6, dur: 1 });
    const mirror = [];
    for (let x = tx - 120; x <= tx + 120; x += 6) {
      const d = Math.abs(x - tx);
      mirror.push([x, ty - 8 + 60 * Math.exp(-d / 46) * 0.5]);
    }
    p.dots(smooth(mirror), { at: 2.2, opacity: 0.5, gap: 4 });
    let ripples = "";
    for (let i = 0; i < 12; i++) ripples += "M" + (tx + p.r(-130, 110)).toFixed(1) + " " + (ty - 10 + p.r(0, 14)).toFixed(1) + "h" + p.r(10, 26).toFixed(1);
    p.ink(ripples, { w: 0.5, opacity: 0.45, at: 2.3, dur: 0.6 });
    [[360, 436], [760, 438], [1240, 436]].forEach(([x, y], i) => tussock(p, x, y, p.r(16, 24), 2.4 + i * 0.1));

    // off to the right in the open sky so it doesn't sit on the slope
    k.label("Taranaki Maunga", "", 1340, 255, 2.6);
  };

  function drawVista(svg) {
    const type = svg.dataset.vista;
    if (!vistas[type]) return;
    const W = 1600;
    const H = 440;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "xMidYMax slice");
    vistas[type](svg, W, H);
    svg.dataset.built = "1";
    fitLabels(svg);
  }

  // the vistas fill their box and crop whatever doesn't fit. on very wide
  // screens that cuts off the top, which is where the place names are, and
  // on narrow ones the sides. this works out what's actually showing and
  // moves the name just inside it
  function fitLabels(svg) {
    const box = svg.getBoundingClientRect();
    if (!box.width || !box.height) return; // its page is hidden, do it when it shows
    const W = 1600, H = 440, pad = 22;
    const scale = Math.max(box.width / W, box.height / H);
    const visW = box.width / scale;
    const visH = box.height / scale;
    const left = (W - visW) / 2;     // xMid: cropped evenly both sides
    const top = H - visH;            // YMax: the bottom always shows
    svg.querySelectorAll(".vista-tag").forEach(function (tag) {
      const b = tag.getBBox();
      let dx = 0, dy = 0;
      if (b.y < top + pad) dy = top + pad - b.y;
      if (b.x < left + pad) dx = left + pad - b.x;
      else if (b.x + b.width > left + visW - pad) dx = left + visW - pad - (b.x + b.width);
      tag.setAttribute("transform", dx || dy ? "translate(" + dx.toFixed(1) + " " + dy.toFixed(1) + ")" : "");
    });
    thinLines(svg);
  }

  // the drawings scale up to fill the screen and their lines scale with them,
  // so on a really wide screen everything got bold. this caps how thick a
  // line can get on screen. phones and smaller windows don't change at all
  const LINE_CAP = 0.95; // lines never draw thicker than 0.95x their size in the code
  function thinLines(svg) {
    const ctm = svg.getScreenCTM && svg.getScreenCTM();
    if (!ctm || !ctm.a) return; // hidden page, do it when it shows
    const thin = ctm.a > LINE_CAP ? Math.round((LINE_CAP / ctm.a) * 50) / 50 : 1;
    if (svg.dataset.thin === String(thin)) return;
    svg.dataset.thin = thin;
    svg.querySelectorAll(".ink, .ink-dots").forEach(function (path) {
      if (!path.dataset.w) path.dataset.w = path.getAttribute("stroke-width");
      path.setAttribute("stroke-width", (path.dataset.w * thin).toFixed(2));
    });
  }

  function fitAllLabels() {
    document.querySelectorAll('svg[data-vista][data-built="1"]').forEach(fitLabels);
    if (landscape) thinLines(landscape);
    if (dragonLayer) thinLines(dragonLayer);
  }

  let fitQueued = false;
  function queueFit() {
    if (fitQueued) return;
    fitQueued = true;
    requestAnimationFrame(() => { fitQueued = false; fitAllLabels(); });
  }
  window.addEventListener("resize", queueFit);
  window.addEventListener("hashchange", () => setTimeout(queueFit, 60)); // pages that were hidden now have a size
  if (document.fonts) document.fonts.ready.then(queueFit);

  // shared glow and blur, in their own svg so hidden pages can use them too
  const shared = el("svg", { width: 0, height: 0, "aria-hidden": "true" }, document.body);
  shared.style.position = "absolute"; // through the style API, the security policy blocks style=""
  const sharedDefs = el("defs", {}, shared);
  const glow = el("radialGradient", { id: "ink-glow" }, sharedDefs);
  el("stop", { offset: "0", "stop-color": GLOW, "stop-opacity": "0.5" }, glow);
  el("stop", { offset: "1", "stop-color": GLOW, "stop-opacity": "0" }, glow);
  const blurFilter = el("filter", { id: "ink-blur", x: "-50%", y: "-50%", width: "200%", height: "200%" }, sharedDefs);
  el("feGaussianBlur", { stdDeviation: "14" }, blurFilter);

  const landscape = document.getElementById("landscape");
  // the dragon gets its own svg laid exactly over the landscape. its glide
  // and fire flicker were moving shapes inside the big hero drawing, which
  // made the browser repaint the hero every frame. on its own layer the
  // graphics card just slides it. it's drawn last anyway so it sits on top
  let dragonLayer = null;
  if (landscape) {
    drawLandscape(landscape);
    const dragonArt = landscape.querySelector(".ink-dragon");
    if (dragonArt) {
      dragonLayer = el("svg", { class: "landscape dragon-layer", "aria-hidden": "true", viewBox: landscape.getAttribute("viewBox") }, null);
      landscape.after(dragonLayer);
      dragonLayer.appendChild(dragonArt);
      // follows the landscape as it gets drawn in and goes on and off screen
      const mirror = () => ["drawn", "live"].forEach(c => dragonLayer.classList.toggle(c, landscape.classList.contains(c)));
      new MutationObserver(mirror).observe(landscape, { attributes: true, attributeFilter: ["class"] });
      mirror();
    }
    // phones only fit part of it, show the right side with the dragon.
    // bigger screens keep the top (sky, dragon, labels) and lose a bit of
    // the plains at the bottom, which fades out anyway
    // tall tablets keep the right side too so the dragon isn't cut off
    const narrow = window.matchMedia("(max-width: 600px)");
    const tall = window.matchMedia("(orientation: portrait)");
    const fit = () => {
      [landscape, dragonLayer].forEach(function (svg) {
        if (!svg) return;
        svg.setAttribute("preserveAspectRatio",
          narrow.matches ? "xMaxYMax slice" : tall.matches ? "xMaxYMin slice" : "xMidYMin slice");
        thinLines(svg);
      });
    };
    fit();
    narrow.addEventListener("change", fit);
    tall.addEventListener("change", fit);
  }

  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // The sprint spiral (About page)
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // how I work, as a constellation. seven stages (discover, plan, design,
  // build, test, release, reflect) around a loop, lit up as you scroll

  function drawSprint(svg) {
    const W = 400;
    const H = 600;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    const g = el("g", {}, svg);
    const rnd = seeded(77);

    // seven stages as stars around a loop, like the project constellation.
    // it's a loop on purpose: reflect feeds straight back into discover
    const stops = [
      ["discover", "M-4 -4a5 5 0 1 0 0.1 0M0 0l6 6"],
      ["plan", "M-6 -5h3M-1 -5h7M-6 0h3M-1 0h7M-6 5h3M-1 5h7"],
      ["design", "M-6 6l2 -6l8 -8l4 4l-8 8zM2 -6l4 4"],
      ["build", "M-3 -6l-5 6l5 6M3 -6l5 6l-5 6"],
      ["test", "M-6 0l4 4l8 -9"],
      ["release", "M-5 7v-14M-5 -7h10l-3 4l3 4h-10"],
      ["reflect", "M6 -2a6 6 0 1 0 -1 5M6 -7v5h-5"]
    ];
    const cx = 200, cy = 300, rx = 128, ry = 220;
    const points = stops.map(function (stop, k) {
      // a little uneven so it looks like a real constellation, not a clock
      const a = -Math.PI / 2 + (k / stops.length) * Math.PI * 2 + (rnd() - 0.5) * 0.18;
      const r = 1 + (rnd() - 0.5) * 0.14;
      return { a: a, x: cx + Math.cos(a) * rx * r, y: cy + Math.sin(a) * ry * r };
    });

    // faint dotted guide for the whole loop, always there
    const ring = points.map(p => p.x.toFixed(1) + " " + p.y.toFixed(1));
    el("path", { d: "M" + ring.join("L") + "Z", class: "sprint-guide" }, g);

    // the joining lines that ink in as you scroll, one per step
    const links = points.map(function (p, k) {
      const q = points[(k + 1) % points.length];
      return el("path", {
        d: "M" + p.x.toFixed(1) + " " + p.y.toFixed(1) + "L" + q.x.toFixed(1) + " " + q.y.toFixed(1),
        class: "sprint-trace" + (k === points.length - 1 ? " sprint-return" : ""),
        pathLength: 1
      }, g);
    });

    // the stars, with their icon sitting just outside the loop
    const star = s => "M0 " + (-s) + "Q" + (s * 0.12) + " " + (-s * 0.12) + " " + s + " 0Q" + (s * 0.12) + " " + (s * 0.12) +
      " 0 " + s + "Q" + (-s * 0.12) + " " + (s * 0.12) + " " + (-s) + " 0Q" + (-s * 0.12) + " " + (-s * 0.12) + " 0 " + (-s) + "Z";
    const nodes = points.map(function (p, k) {
      const node = el("g", { class: "sprint-stop", transform: "translate(" + p.x.toFixed(1) + " " + p.y.toFixed(1) + ")" }, g);
      el("circle", { r: 16, class: "sprint-glow" }, node);
      el("path", { d: star(9), class: "sprint-star" }, node);
      const ix = Math.cos(p.a) * 40;
      const iy = Math.sin(p.a) * 34;
      const icon = el("g", { transform: "translate(" + ix.toFixed(1) + " " + iy.toFixed(1) + ")" }, node);
      el("path", { d: stops[k][1], class: "sprint-icon" }, icon);
      return node;
    });

    // a few tiny background stars so the loop sits in a bit of sky
    for (let i = 0; i < 26; i++) {
      el("circle", { cx: (rnd() * W).toFixed(1), cy: (rnd() * H).toFixed(1), r: (0.6 + rnd() * 1.1).toFixed(2), class: "sprint-dust" }, g);
    }

    // as you scroll the About text, each stage lights up and the line
    // to the next one inks in. the last line closes the loop
    const section = svg.closest("section");
    function update() {
      if (!section || section.closest("[hidden]")) return;
      const box = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (vh * 0.75 - box.top) / (box.height * 0.85)));
      const reached = progress * stops.length;
      nodes.forEach((n, k) => n.classList.toggle("on", reached >= k + 0.15));
      links.forEach(function (link, k) {
        const part = Math.min(1, Math.max(0, reached - k - 0.3));
        link.style.strokeDashoffset = (1 - part).toFixed(3);
      });
    }
    // one update per frame at most, scroll can fire several times a frame
    let queued = false;
    window.addEventListener("scroll", function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        update();
      });
    }, { passive: true });
    window.addEventListener("hashchange", () => setTimeout(update, 60));
    // also catch it the moment the page is shown, eg landing straight on #about
    new IntersectionObserver(entries => { if (entries[0].isIntersecting) update(); }).observe(svg);
    update();
  }

  const sprint = document.getElementById("sprintSketch");
  if (sprint) drawSprint(sprint);

  // each vista is only built when it's getting close to the screen (or its
  // page is opened), not all at once on load. building them all up front kept
  // the browser busy for over a second on phones before you could scroll
  const build = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        drawVista(entry.target);
        build.unobserve(entry.target);
      }
    });
  }, { rootMargin: "900px 0px" });
  document.querySelectorAll("svg[data-vista]").forEach(svg => build.observe(svg));

  // then they ink themselves in as they scroll into view
  const seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("drawn");
        seen.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll("svg[data-vista]").forEach(svg => seen.observe(svg));

  // "live" while on screen, so the CSS can pause the dragon and fire when
  // nobody can see them
  const onScreen = new IntersectionObserver(function (entries) {
    entries.forEach(entry => entry.target.classList.toggle("live", entry.isIntersecting));
  });
  document.querySelectorAll("svg[data-vista], #landscape").forEach(svg => onScreen.observe(svg));

  // first visit the hero inks in once the star warp has settled. after that
  // (same tab) the drawings just show, no point making people watch it again
  let seenBefore = false;
  try { seenBefore = sessionStorage.getItem("inked") === "1"; } catch (e) {}
  if (seenBefore) document.documentElement.classList.add("no-draw");

  window.inkLandscape = function () {
    if (!landscape) return;
    setTimeout(() => landscape.classList.add("drawn"), seenBefore ? 0 : 700);
    try { sessionStorage.setItem("inked", "1"); } catch (e) {}
  };
})();
