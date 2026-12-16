// ~~~ Sent message flight (Contact page) ~~~
// when a message sends, an ink line lifts off the Send button and turns into
// a little bird. it flies out over the sea and joins the flock in the coast
// drawing under the form, and stays there. one bird for every message sent
// this visit, so the flock grows. if the drawing is below the fold it climbs
// into the sky and leaves a star instead. with motion turned down the bird
// is just added to the flock, no flight
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const INK = "#ebe6da";
  const GOLD = "#ffd98a";             // the warm glow used for the lighthouse and Matariki
  const FLOCK_Y = 165;                // height of the flock in the coast drawing (1600 x 440)
  const MAX_BIRDS = 6;                // after this many sends, no more join
  const FLIGHT_MS = 3000;
  let sent = 0;

  function el(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  }

  // a bird is two curved strokes, the same as the ones in the drawings.
  // lift moves the wing tips up and down for the flap
  function birdPath(size, lift) {
    const s = size;
    const tip = -s * (0.35 + lift * 0.55);
    return "M" + (-s) + " " + (-tip * 0.2) + "Q" + (-s * 0.5) + " " + tip + " 0 0Q" + (s * 0.5) + " " + tip + " " + s + " " + (-tip * 0.2);
  }

  // the flying bird, drawn in more detail, like a seabird in ink: wings
  // bent at the elbow with a soft wash inside, splayed feathers at the tips,
  // a small head and a forked tail. flap goes from 1 (wings up) to -1
  // (wings down past the body), so it really beats its wings
  function flyingBird(size, flap) {
    const s = size;
    const n = v => v.toFixed(1);
    const elbowY = -s * (0.08 + 0.34 * flap);
    const tipY = -s * (0.72 * flap - 0.06);
    const midY = (elbowY + tipY) / 2;
    let d = "";
    for (const k of [-1, 1]) {
      // leading edge out to the tip, trailing edge back to the body
      d += "M0 " + n(-s * 0.04) +
        "Q" + n(k * s * 0.2) + " " + n(elbowY - s * 0.12) + " " + n(k * s * 0.42) + " " + n(elbowY) +
        "Q" + n(k * s * 0.72) + " " + n(midY - s * 0.1) + " " + n(k * s) + " " + n(tipY) +
        "Q" + n(k * s * 0.64) + " " + n(midY + s * 0.2) + " " + n(k * s * 0.38) + " " + n(elbowY + s * 0.25) +
        "Q" + n(k * s * 0.16) + " " + n(s * 0.2) + " 0 " + n(s * 0.16);
      // three wingtip feathers, splayed
      for (let f = 0; f < 3; f++) {
        const fx = k * s * (0.8 - f * 0.1);
        const fy = tipY + (midY - tipY) * (0.25 + f * 0.2) + s * 0.07;
        d += "M" + n(fx) + " " + n(fy) + "l" + n(k * s * (0.16 - f * 0.03)) + " " + n(s * (0.07 + f * 0.04));
      }
    }
    // head, body and a forked tail
    d += "M0 " + n(-s * 0.2) + "Q" + n(s * 0.06) + " " + n(s * 0.08) + " 0 " + n(s * 0.34);
    d += "M0 " + n(s * 0.34) + "l" + n(-s * 0.08) + " " + n(s * 0.11) + "M0 " + n(s * 0.34) + "l" + n(s * 0.08) + " " + n(s * 0.11);
    return d;
  }

  // where this bird settles: in the sky over the sea, in whatever part of
  // the drawing this screen shows (phones only see the middle of it),
  // spread round so the birds don't stack
  function spot(vista, n) {
    const ctm = vista.getScreenCTM();
    let x0 = 0, x1 = 1600;
    if (ctm && ctm.a) {
      x0 = Math.max(0, (16 - ctm.e) / ctm.a);
      x1 = Math.min(1600, (window.innerWidth - 16 - ctm.e) / ctm.a);
    }
    const spread = Math.min(1, (x1 - x0) / 900);
    const angle = n * 2.4;
    const r = (14 + n * 8) * spread;
    return { x: x0 + (x1 - x0) * 0.68 + Math.cos(angle) * r * 1.8, y: FLOCK_Y + Math.sin(angle) * r * 0.6 };
  }

  // the bird that stays, drawn into the coast svg itself so it scrolls and
  // resizes with the drawing
  function settle(vista, at, instant) {
    const bird = el("path", {
      d: birdPath(5.5, 0.5),
      transform: "translate(" + at.x.toFixed(1) + " " + at.y.toFixed(1) + ")",
      class: "sent-bird",
      fill: "none",
      stroke: INK,
      "stroke-width": 0.9,
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    }, vista);
    // the flying bird lands exactly here, so it takes over with no fade.
    // otherwise it fades in (next frame, so the fade runs)
    if (instant) bird.classList.add("settled", "now");
    else requestAnimationFrame(() => requestAnimationFrame(() => bird.classList.add("settled")));
    return bird;
  }

  // a point in the coast drawing's own units, as a point on the screen
  function onScreen(vista, x, y) {
    const ctm = vista.getScreenCTM();
    if (!ctm || !ctm.a) return null;
    const point = vista.createSVGPoint();
    point.x = x;
    point.y = y;
    const p = point.matrixTransform(ctm);
    return { x: p.x, y: p.y, scale: ctm.a };
  }

  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  window.sendFlight = function (button) {
    const vista = document.querySelector('svg[data-vista="coast"]');
    if (!vista || !vista.dataset.built || sent >= MAX_BIRDS) return;
    const target = spot(vista, sent++);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) return settle(vista, target);

    // where it starts and ends on screen. if the drawing is below the fold
    // the bird climbs into the night sky and fades out among the stars
    // instead, and is already in the flock when they scroll down
    const box = button.getBoundingClientRect();
    const from = { x: box.right - 22, y: box.top + box.height / 2 };
    const end = onScreen(vista, target.x, target.y);
    const lands = !!end && end.y > 80 && end.y < window.innerHeight - 20;
    const to = lands ? end : { x: Math.min(window.innerWidth - 40, from.x + window.innerWidth * 0.35), y: Math.max(90, window.innerHeight * 0.12) };
    const endSize = lands ? 5.5 * end.scale : 3;
    const endWidth = lands ? 0.9 * end.scale : 0.9;
    // big and close as it leaves the button, a bit smaller on phones
    const BIG = Math.max(26, Math.min(40, window.innerWidth * 0.03));

    // a run forward off the button like a take off, then a wide climbing arc
    const c1 = { x: from.x + 160, y: from.y + 30 };
    const c2 = lands
      ? { x: to.x - 220, y: Math.min(from.y, to.y) - 200 }
      : { x: to.x + 120, y: from.y - (from.y - to.y) * 0.25 };
    const curve = "M" + from.x + " " + from.y + "C" + c1.x + " " + c1.y + " " + c2.x + " " + c2.y + " " + to.x + " " + to.y;

    const layer = el("svg", { class: "send-flight", "aria-hidden": "true" }, document.body);
    // the ink tail follows the bird, a short stroke rather than a line across the page
    const tail = el("path", { d: curve, fill: "none", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round", "stroke-opacity": 0.5 }, layer);
    const sparks = el("g", {}, layer);
    const bird = el("path", { fill: INK, "fill-opacity": 0.14, stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, layer);
    const length = tail.getTotalLength();
    const TAIL = Math.min(140, length * 0.28);
    tail.style.strokeDasharray = TAIL + " " + (length + TAIL);

    const start = performance.now();
    let lastSpark = 0, beat = 0, lastT = 0;
    function frame(now) {
      const t = Math.min(1, (now - start) / FLIGHT_MS);
      const along = ease(t);
      const at = length * along;
      const p = tail.getPointAtLength(at);
      const ahead = tail.getPointAtLength(Math.min(length, at + 4));
      tail.style.strokeDashoffset = TAIL - at;
      // grows out of the button, flies big and near, then smaller in the distance
      const grow = Math.min(1, t / 0.1);
      const size = (BIG + (endSize - BIG) * Math.pow(along, 2.6)) * grow;
      // strong beats on take off that slow into a glide near the end
      beat += (t - lastT) * (16 - 10 * t) * Math.PI * 2 * 0.55;
      lastT = t;
      const flap = Math.sin(beat) * (1 - Math.pow(t, 2) * 0.75);
      // leans into the turn, a little
      const tilt = Math.max(-25, Math.min(25, Math.atan2(ahead.y - p.y, ahead.x - p.x) * 57.3 * 0.3));
      bird.setAttribute("d", flyingBird(Math.max(0.5, size), flap));
      bird.setAttribute("transform", "translate(" + p.x.toFixed(1) + " " + p.y.toFixed(1) + ") rotate(" + tilt.toFixed(1) + ")");
      bird.setAttribute("stroke-width", (1.6 + (endWidth - 1.6) * along).toFixed(2));
      // a trail of little gold sparks, like the lighthouse glow, that drift and fade
      if (at - lastSpark > 10 && t < 0.92) {
        lastSpark = at;
        const spark = el("circle", { cx: (p.x + (Math.random() - 0.5) * 8).toFixed(1), cy: (p.y + (Math.random() - 0.2) * 8).toFixed(1), r: (1.3 + Math.random() * 1.8 * (1 - along * 0.6)).toFixed(2), fill: GOLD, class: "send-spark" }, sparks);
        spark.addEventListener("animationend", () => spark.remove(), { once: true });
      }
      // heading for the stars, it fades out over the last part of the climb
      if (!lands) bird.setAttribute("opacity", Math.min(1, (1 - t) / 0.3).toFixed(2));
      if (t < 1) return requestAnimationFrame(frame);
      // landed: the drawn bird takes over in the same spot, the tail fades
      settle(vista, target, lands);
      bird.remove();
      // up in the sky it leaves a star behind that twinkles and fades
      if (!lands) {
        el("circle", { cx: to.x, cy: to.y, r: 12, fill: "url(#ink-glow)", class: "send-star" }, layer);
        el("circle", { cx: to.x, cy: to.y, r: 1.6, fill: INK, class: "send-star" }, layer);
      }
      setTimeout(() => layer.classList.add("done"), lands ? 300 : 1100);
      setTimeout(() => layer.remove(), lands ? 1500 : 2300);
    }
    requestAnimationFrame(frame);
  };
})();
