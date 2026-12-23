// charts for the case studies, drawn in code instead of screenshots so
// they stay sharp at any size and match the site. data comes from my
// Figma files and test report. text passed in is escaped with esc() (in
// projects.js, which runs before any chart is drawn), so it shows as text

// ~~~ Journey map ~~~
// the emotion curve from my current state journey map. stages along the
// top, a face for how she felt, and what happened at each stage under it
function journeyChart(stages) {
  const w = 900, top = 70, happy = 92, flat = 172;
  const xs = stages.map((s, i) => 90 + i * 180);
  const ys = stages.map(s => s.mood === "happy" ? happy : flat);

  // smooth curve through the faces
  let path = `M${xs[0]} ${ys[0]}`;
  for (let i = 1; i < xs.length; i++) {
    const mid = (xs[i - 1] + xs[i]) / 2;
    path += ` C${mid} ${ys[i - 1]} ${mid} ${ys[i]} ${xs[i]} ${ys[i]}`;
  }

  const face = (x, y, mood) => `
    <g transform="translate(${x} ${y})">
      <circle r="17" class="jc-face ${mood}"/>
      <circle cx="-6" cy="-4" r="1.8" class="jc-eye"/><circle cx="6" cy="-4" r="1.8" class="jc-eye"/>
      ${mood === "happy"
        ? `<path d="M-7 4 Q0 11 7 4" class="jc-mouth"/>`
        : `<path d="M-7 6 H7" class="jc-mouth"/>`}
    </g>`;

  const svg = `<svg viewBox="0 0 ${w} 220" class="jc-svg" role="img" aria-label="Emotion curve: happy at awareness and consideration, drops at acquisition and service, back up at loyalty">
    <defs><linearGradient id="jcLine" x1="0" x2="1">
      <stop offset="0" stop-color="#7fe3d4"/><stop offset="0.5" stop-color="#ffd98a"/><stop offset="1" stop-color="#7fe3d4"/>
    </linearGradient></defs>
    ${xs.map(x => `<line x1="${x}" x2="${x}" y1="${top - 10}" y2="210" class="jc-grid"/>`).join("")}
    <text x="8" y="${happy + 4}" class="jc-axis">Happy</text>
    <text x="8" y="${flat + 4}" class="jc-axis">Unsure</text>
    ${stages.map((s, i) => `<text x="${xs[i]}" y="30" text-anchor="middle" class="jc-stage">${esc(s.name)}</text>`).join("")}
    <path d="${path}" class="jc-curve"/>
    ${stages.map((s, i) => face(xs[i], ys[i], s.mood)).join("")}
  </svg>`;

  const notes = stages.map(s => `<div class="jc-note ${esc(s.mood)}"><b>${esc(s.name)}</b>${esc(s.note)}</div>`).join("");
  return `<div class="cs-chart jc">${svg}<div class="jc-notes">${notes}</div></div>`;
}

// ~~~ Sitemap ~~~
// information architecture as a tree. each page is [name, flags, children]
// flags: "changed", "new", "stack" (many pages, same layout)
// features (not pages) and shortcut links hang off a page too. those (extra)
// and the legend are markup built in code, the names are escaped
function iaChart(root, sections, legend) {
  const page = (p, level) => {
    const [name, flags, kids, extra] = p;
    const cls = ["ia-node", "l" + level].concat((flags || "").split(" ").filter(Boolean)).join(" ");
    const marker = (flags || "").includes("new") ? `<i class="ia-new" role="img" aria-label="new page"></i>` : "";
    return `<li><span class="${esc(cls)}">${esc(name)}${marker}</span>${extra || ""}${kids && kids.length
      ? `<ul>${kids.map(k => page(k, level + 1)).join("")}</ul>` : ""}</li>`;
  };
  const cols = sections.map(([name, kids]) => `<div class="ia-col">
      <span class="ia-node l1">${esc(name)}</span>
      <ul>${kids.map(k => page(k, 2)).join("")}</ul>
    </div>`).join("");
  return `<div class="cs-chart ia">
    <div class="ia-root"><span class="ia-node l0">${esc(root)}</span><span class="ia-feature">Header and footer on every page</span></div>
    <div class="ia-cols">${cols}</div>
    <div class="chart-key">${legend}</div>
  </div>`;
}

// little bits that hang off a page in the sitemap
const iaFeature = text => `<span class="ia-feature">${esc(text)}</span>`;
const iaShortcut = text => `<span class="ia-shortcut">${esc(text)}</span>`;

// ~~~ User flow ~~~
// drawn top to bottom so it fits the page and reads on a phone.
// main path down the middle, side paths left and right
// opts can change what the chart is called for screen readers and the key
// label for actions, eg when the steps are the system's rather than a user's
function flowChart(nodes, links, opts) {
  const o = Object.assign({ name: "User flow", label: "User flow for buying car insurance from a car listing", action: "Action the user takes", path: "Direction of the journey" }, opts);
  const W = 760, colX = { L: 118, C: 380, R: 642 }, pitch = 84, top = 46;
  const boxW = 212, boxH = 54, dW = 206, dH = 80;
  const pos = {};
  nodes.forEach(n => { pos[n.id] = { x: colX[n.col], y: top + n.row * pitch, n }; });
  const H = top + Math.max(...nodes.map(n => n.row)) * pitch + 50;

  // only the columns in use are drawn. a chart with nothing down the left
  // used to keep that third empty, so on a phone it opened on a blank space
  // with the main path cut off at the edge
  const xs = nodes.map(n => colX[n.col]).concat(links.flatMap(l => (l[5] || []).map(p => p[0])));
  const edge = boxW / 2 + 38;
  const x0 = Math.min(...xs) < colX.C - edge ? 0 : colX.C - edge;
  const x1 = Math.max(...xs) > colX.C + edge ? W : colX.C + edge;
  const cols = Math.round((x1 - x0) / 262);
  // how far across the main path sits, 0 to 1. app.js scrolls to it
  const mid = ((colX.C - x0) / (x1 - x0)).toFixed(3);

  // wrap text to lines that fit the shape
  const wrap = (text, max) => {
    const words = text.split(" "), lines = [];
    let line = "";
    words.forEach(w => {
      if ((line + " " + w).trim().length > max) { lines.push(line); line = w; }
      else line = (line + " " + w).trim();
    });
    lines.push(line);
    return lines;
  };
  const label = (x, y, text, max, cls) => {
    const lines = wrap(text, max);
    return `<text x="${x}" y="${y - (lines.length - 1) * 8 + 4.5}" text-anchor="middle" class="${cls}">${lines.map((l, i) =>
      `<tspan x="${x}" dy="${i ? 16 : 0}">${esc(l)}</tspan>`).join("")}</text>`;
  };

  // edge points of each shape
  const half = n => n.type === "decision" ? { w: dW / 2, h: dH / 2 } : { w: boxW / 2, h: (n.type === "end" ? 44 : boxH) / 2 };
  const side = (id, s) => {
    const p = pos[id], h = half(p.n);
    return s === "top" ? [p.x, p.y - h.h] : s === "bottom" ? [p.x, p.y + h.h]
      : s === "left" ? [p.x - h.w, p.y] : [p.x + h.w, p.y];
  };

  const shapes = nodes.map(n => {
    const { x, y } = pos[n.id];
    if (n.type === "decision") {
      return `<path d="M${x} ${y - dH / 2} L${x + dW / 2} ${y} L${x} ${y + dH / 2} L${x - dW / 2} ${y} Z" class="fc-decision"/>
        ${label(x, y, n.text, 16, "fc-dtext")}`;
    }
    const h = n.type === "end" ? 44 : boxH;
    return `<rect x="${x - boxW / 2}" y="${y - h / 2}" width="${boxW}" height="${h}" rx="${n.type === "end" ? h / 2 : 10}" class="fc-${n.type}"/>
      ${label(x, y, n.text, 27, n.type === "end" ? "fc-etext" : "fc-text")}`;
  }).join("");

  // each link: [from, fromSide, to, toSide, label, via] via = extra corner points
  const arrows = links.map(([a, as, b, bs, text, via]) => {
    const p1 = side(a, as), p2 = side(b, bs);
    const pts = [p1].concat(via || []);
    // square corners: go across then down, or down then across
    if (!via) {
      if (p1[0] !== p2[0] && p1[1] !== p2[1]) {
        pts.push(as === "top" || as === "bottom" ? [p1[0], p2[1]] : [p2[0], p1[1]]);
      }
    }
    pts.push(p2);
    const d = "M" + pts.map(p => p.join(" ")).join(" L");
    let tag = "";
    if (text) {
      const [lx, ly] = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2];
      // short drops get the label beside the line, sideways links get a pill
      tag = pts[0][0] === pts[1][0]
        ? `<g class="fc-tag"><text x="${lx + 9}" y="${ly + 4}">${esc(text)}</text></g>`
        : `<g class="fc-tag"><rect x="${lx - 17}" y="${ly - 10}" width="34" height="20" rx="10"/><text x="${lx}" y="${ly + 4}" text-anchor="middle">${esc(text)}</text></g>`;
    }
    return `<path d="${d}" class="fc-line" marker-end="url(#fcArrow)"/>${tag}`;
  }).join("");

  return `<div class="cs-chart fc"><p class="fc-hint">Swipe sideways to see every path ↔</p><div class="fc-scroll" tabindex="0" role="region" aria-label="${esc(o.name)}, scrolls sideways" data-mid="${mid}"><svg viewBox="${x0} 0 ${x1 - x0} ${H}" class="fc-svg fc-cols-${cols}" role="img" aria-label="${esc(o.label)}">
    <defs><marker id="fcArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0 L10 5 L0 10 z" class="fc-head"/></marker></defs>
    ${arrows}${shapes}
  </svg></div>
  <div class="chart-key"><span><i class="k-end"></i>Start or end</span><span><i class="k-action"></i>${esc(o.action)}</span><span><i class="k-decision"></i>Decision</span><span><i class="k-arrow"></i>${esc(o.path)}</span></div>
  </div>`;
}

// ~~~ Severity ~~~
// Jakob Nielsen's 0 to 4 scale with each problem placed on it
function severityChart(problems) {
  const scale = ["Not a problem", "Cosmetic", "Minor", "Major", "Catastrophe"];
  return `<div class="cs-chart sev">
    ${problems.map(([name, score]) => `<div class="sev-row">
      <span class="sev-name">${esc(name)}</span>
      <div class="sev-track" role="img" aria-label="${esc(name)}: severity ${esc(score)} of 4, ${scale[score]}">
        ${scale.map((s, i) => `<span class="sev-step${i <= score ? " on" : ""}${i === score ? " hit" : ""}" data-i="${i}"></span>`).join("")}
      </div>
      <b class="sev-score">${esc(score)} · ${scale[score]}</b>
    </div>`).join("")}
    <div class="sev-row sev-foot"><span></span><div class="sev-scale">${scale.map((s, i) => `<span>${i} ${s}</span>`).join("")}</div><b class="sev-score" aria-hidden="true"></b></div>
  </div>`;
}

// ~~~ Bar chart ~~~
// simple horizontal bars, eg how many shops sell each kind of thing. wide
// leaves more room for long names
function barChart(rows, total, label, wide) {
  const max = Math.max(...rows.map(r => r[1]));
  return `<div class="cs-chart bars${wide ? " wide-names" : ""}" role="img" aria-label="${esc(label)}">
    ${rows.map(([name, n]) => `<div class="bar-row">
      <span class="bar-name">${esc(name)}</span>
      <span class="bar-track"><span class="bar-fill" data-w="${(n / max) * 100}"></span></span>
      <b class="bar-num">${esc(n)}<small> of ${esc(total)}</small></b>
    </div>`).join("")}
  </div>`;
}

// ~~~ Opening hours ~~~
// shows the hours text a shop wrote, and the days my parser pulls out of it
function hoursChart(examples) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return `<div class="cs-chart hours">
    ${examples.map(([text, open, note, bad]) => `<div class="hours-row${bad ? " bad" : ""}">
      <code class="hours-text">${esc(text)}</code>
      <span class="hours-days">${days.map(d => `<i class="${open.includes(d) ? "on" : ""}">${d}</i>`).join("")}</span>
      <span class="hours-note">${esc(note)}</span>
    </div>`).join("")}
  </div>`;
}

// ~~~ Share bars ~~~
// like barChart, but each row has its own total, eg 25 of 87
function shareChart(rows, label) {
  return `<div class="cs-chart shares" role="img" aria-label="${esc(label)}">
    ${rows.map(([name, n, total, weak]) => {
      const pct = Math.round((n / total) * 100);
      return `<div class="bar-row">
        <span class="bar-name">${esc(name)}</span>
        <span class="bar-track"><span class="bar-fill${weak ? " weak" : ""}" data-w="${pct}"></span></span>
        <b class="bar-num">${pct}%<small> ${esc(n)} of ${esc(total)}</small></b>
      </div>`;
    }).join("")}
  </div>`;
}

// ~~~ Stacked bars ~~~
// one full bar per row, split into parts. parts are [name, class], rows are
// [name, [a number for each part]]
function stackChart(parts, rows, label) {
  return `<div class="cs-chart stacks" role="img" aria-label="${esc(label)}">
    ${rows.map(([name, values]) => {
      const total = values.reduce((sum, v) => sum + v, 0);
      return `<div class="stack-row">
        <span class="bar-name">${esc(name)}</span>
        <span class="stack-track">${values.map((v, i) => v
          ? `<span class="stack-part ${esc(parts[i][1])}" data-w="${(v / total) * 100}">${v / total >= 0.08 ? esc(v) : ""}</span>` : "").join("")}</span>
      </div>`;
    }).join("")}
    <div class="chart-key">${parts.map(([name, cls]) => `<span><i class="${esc(cls)}"></i>${esc(name)}</span>`).join("")}</div>
  </div>`;
}

// ~~~ Confidence dots ~~~
// every wrong answer, placed by how sure the model said it was. rows are
// [name, [[label, confidence, wasUnsure, labelBelow], ...]]. from is where
// "confident" starts
function dotChart(rows, from, label) {
  return `<div class="cs-chart dots" role="img" aria-label="${esc(label)}">
    ${rows.map(([name, dots]) => `<div class="dot-row">
      <span class="bar-name">${esc(name)}</span>
      <span class="dot-track"><span class="dot-zone" data-x="${esc(from)}"></span>${dots.map(([text, conf, unsure, below]) =>
        `<span class="dot${unsure ? " unsure" : ""}${below ? " below" : ""}" data-x="${esc(conf)}"><b>${esc(text)}</b></span>`).join("")}</span>
    </div>`).join("")}
    <div class="dot-row dot-foot"><span></span><span class="dot-scale"><span>0</span><span>Confidence given</span><span>100</span></span></div>
    <div class="chart-key"><span><i class="k-wrong"></i>Wrong answer</span><span><i class="k-unsure"></i>Said "not sure"</span><span><i class="k-zone"></i>Confident mistake, ${esc(from)} or more</span></div>
  </div>`;
}

// ~~~ Interval plot ~~~
// a result with the range it could really be. rows are
// [name, low, value, high, note, expected]. expected is optional and draws a
// tick where the result was meant to land. from and to are the ends of the scale
function intervalChart(rows, from, to, scale, key, label) {
  const at = n => ((n - from) / (to - from)) * 100;
  return `<div class="cs-chart intervals" role="img" aria-label="${esc(label)}">
    ${rows.map(([name, low, value, high, note, expected]) => `<div class="int-row">
      <span class="bar-name">${esc(name)}</span>
      <span class="int-track"><span class="int-range" data-x="${at(low)}" data-w="${at(high) - at(low)}"></span>${expected === undefined ? ""
        : `<span class="int-expected" data-x="${at(expected)}"></span>`}<span class="int-dot" data-x="${at(value)}"></span></span>
      <b class="bar-num">${esc(note)}</b>
    </div>`).join("")}
    <div class="int-row int-foot"><span></span><span class="dot-scale"><span>${esc(from)}</span><span>${esc(scale)}</span><span>${esc(to)}</span></span><b class="bar-num"></b></div>
    <div class="chart-key">${key.map(([cls, name]) => `<span><i class="${esc(cls)}"></i>${esc(name)}</span>`).join("")}</div>
  </div>`;
}

// ~~~ Grouped bars ~~~
// two measurements side by side for each row, on one shared scale. names are
// the two things measured, rows are [name, first, second], unit goes after
function pairChart(names, rows, unit, label) {
  const max = Math.max(...rows.flatMap(r => [r[1], r[2]]));
  return `<div class="cs-chart pairs" role="img" aria-label="${esc(label)}">
    ${rows.map(([name, ...values]) => `<div class="pair-row">
      <span class="bar-name">${esc(name)}</span>
      <div>${values.map((v, i) => `<div class="pair-bar"><span class="bar-track"><span class="bar-fill pair-${i}" data-w="${(v / max) * 100}"></span></span><b class="bar-num">${esc(v)}<small>${esc(unit)}</small></b></div>`).join("")}</div>
    </div>`).join("")}
    <div class="chart-key">${names.map((name, i) => `<span><i class="pair-${i}"></i>${esc(name)}</span>`).join("")}</div>
  </div>`;
}

// ~~~ Scatter plot ~~~
// two percentages against each other, so a trade-off shows. points are
// [name, x, y, note, side], and side is where the label goes
function scatterChart(points, xName, yName, label) {
  const W = 620, H = 380, left = 84, right = 24, top = 18, bottom = 54;
  const x = n => left + n / 100 * (W - left - right), y = n => H - bottom - n / 100 * (H - top - bottom);
  const ticks = [0, 25, 50, 75, 100];
  return `<div class="cs-chart scatter"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    ${ticks.map(t => `<path d="M${x(0)} ${y(t)}H${x(100)}" class="sc-grid"/><text x="${left - 10}" y="${y(t) + 4}" text-anchor="end" class="sc-tick">${t}%</text><text x="${x(t)}" y="${H - bottom + 20}" text-anchor="middle" class="sc-tick">${t}%</text>`).join("")}
    <text x="${(x(0) + x(100)) / 2}" y="${H - 10}" text-anchor="middle" class="sc-axis">${esc(xName)}</text>
    <text transform="translate(14 ${(y(0) + y(100)) / 2}) rotate(-90)" text-anchor="middle" class="sc-axis">${esc(yName)}</text>
    ${points.map(([name, px, py, note, side]) => `<circle cx="${x(px)}" cy="${y(py)}" r="8" class="sc-dot"/>
      <text x="${x(px) + (side === "left" ? -16 : 16)}" y="${y(py) + (side === "left" ? 26 : -2)}" text-anchor="${side === "left" ? "end" : "start"}" class="sc-name">${esc(name)}<tspan x="${x(px) + (side === "left" ? -16 : 16)}" dy="1.3em" class="sc-note">${esc(note)}</tspan></text>`).join("")}
  </svg></div>`;
}

// ~~~ Score grid ~~~
// a real table, so it reads properly without the colours. rows are
// [name, [a score for each column]]
function scoreGrid(cols, rows, max, corner) {
  const totals = cols.map((c, i) => rows.reduce((sum, r) => sum + r[1][i], 0));
  return `<div class="cs-chart score-grid"><table>
    <thead><tr><th scope="col">${esc(corner)}</th>${cols.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(([name, scores]) => `<tr><th scope="row">${esc(name)}</th>${scores.map(s =>
      `<td class="lost-${max - s}">${esc(s)}</td>`).join("")}</tr>`).join("")}</tbody>
    <tfoot><tr><th scope="row">Total, of ${rows.length * max}</th>${totals.map(t => `<td>${t}</td>`).join("")}</tr></tfoot>
  </table></div>`;
}

// the security policy blocks style="" attributes in markup, so the two
// values charts need (bar width, step number for the stagger) are written
// as data attributes and set here through the style API, which it allows
function applyChartStyles(root) {
  root.querySelectorAll(".bar-fill[data-w], .stack-part[data-w]").forEach(bar => { bar.style.width = bar.dataset.w + "%"; });
  root.querySelectorAll(".int-range[data-w]").forEach(range => { range.style.width = range.dataset.w + "%"; });
  root.querySelectorAll(".dot[data-x], .dot-zone[data-x], .int-track [data-x]").forEach(dot => { dot.style.left = dot.dataset.x + "%"; });
  root.querySelectorAll(".sev-step[data-i]").forEach(step => { step.style.setProperty("--i", step.dataset.i); });
}
