// turns "where is it at time t" into css keyframes, leaving out the ones a straight line would cover
import { mix, n, range } from "./drawing.mjs";

const STEP = 0.04;
const KEYS = ["x", "y", "turn", "wide", "tall", "see"];
const REST = [0, 0, 0, 1, 1, 1];
const CLOSE = [0.35, 0.35, 0.35, 0.006, 0.006, 0.03];
const css = ([x, y, turn, wide, tall, see]) => `transform:translate(${n(x)}px,${n(y)}px) rotate(${n(turn)}deg) scale(${+wide.toFixed(3)},${+tall.toFixed(3)});opacity:${n(see)}`;

export function animator(length, still) {
  const rules = [];
  const moves = (where, what) => {
    const pose = t => { const p = where(t); return KEYS.map((key, i) => +(p[key] ?? REST[i])); };
    const count = Math.round(length / STEP);
    const list = range(count + 1).map(i => pose(Math.min(i * STEP, length - 0.0001)));
    // nobody sees where a hidden piece is, so it waits where it's needed next, once it has faded out where it was
    for (let i = count - 1; i >= 0; i--) if (list[i][5] === 0) list[i] = [...list[i + 1].slice(0, 5), 0];
    for (let i = count; i > 0; i--) if (list[i][5] === 0 && list[i - 1][5] > 0) list[i] = [...list[i - 1].slice(0, 5), 0];
    const kept = [0];
    while (kept.at(-1) < count) {
      const from = kept.at(-1);
      let to = from + 1;
      const straight = end => range(end - from - 1).every(k => list[from + 1 + k].every((v, i) => Math.abs(v - mix(list[from][i], list[end][i], (k + 1) / (end - from))) <= CLOSE[i]));
      while (to < count && straight(to + 1)) to += 1;
      kept.push(to);
    }
    if (kept.length === 2 && css(list[0]) === css(list[count])) return list[0][5] === 0 ? "" : `<g style="${css(list[0])}">${what}</g>`;
    const name = `m${rules.length}`;
    rules.push(`.${name}{${css(pose(still))};animation:${name} ${length}s linear infinite}@keyframes ${name}{${kept.map(i => `${n(i / count * 100)}%{${css(list[i])}}`).join("")}}`);
    return `<g class="${name}">${what}</g>`;
  };
  // slides left by one repeat of the pattern, over and over, so there is no join to see
  const drifts = (distance, times, what) => {
    const name = `m${rules.length}`;
    rules.push(`.${name}{animation:${name} ${n(length / times)}s linear infinite}@keyframes ${name}{to{transform:translate(${-distance}px,0)}}`);
    return `<g class="${name}">${what}</g>`;
  };
  // both fit a whole number of goes into the loop
  const goes = seconds => Math.max(1, Math.round(length / seconds));
  const swing = (t, seconds, lag = 0) => Math.sin(2 * Math.PI * goes(seconds) * t / length + lag);
  const again = (t, seconds, lag = 0) => (goes(seconds) * t / length + lag) % 1;
  return { moves, drifts, time: { swing, again, length }, styles: () => rules.join("\n") };
}
