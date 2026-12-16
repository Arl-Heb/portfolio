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
  const FLOCK_Y = 165;                // height of the flock in the coast drawing (1600 x 440)
  const MAX_BIRDS = 6;                // after this many sends, no more join
  const FLIGHT_MS = 2600;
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
    const endSize = lands ? 5.5 * end.scale : 2;
    const endWidth = lands ? 0.9 * end.scale : 0.8;

    // a little run forward off the button like a take off, then up and round
    const c1 = { x: from.x + 120, y: from.y + 10 };
    const c2 = lands
      ? { x: to.x - 160, y: Math.min(from.y, to.y) - 140 }
      : { x: to.x + 60, y: from.y - (from.y - to.y) * 0.4 };
    const curve = "M" + from.x + " " + from.y + "C" + c1.x + " " + c1.y + " " + c2.x + " " + c2.y + " " + to.x + " " + to.y;

    const layer = el("svg", { class: "send-flight", "aria-hidden": "true" }, document.body);
    // the ink tail follows the bird, a short stroke rather than a line across the page
    const tail = el("path", { d: curve, fill: "none", stroke: INK, "stroke-width": 1, "stroke-linecap": "round", "stroke-opacity": 0.45 }, layer);
    const bird = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, layer);
    const length = tail.getTotalLength();
    const TAIL = Math.min(110, length * 0.25);
    tail.style.strokeDasharray = TAIL + " " + (length + TAIL);

    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / FLIGHT_MS);
      const along = ease(t);
      const at = length * along;
      const p = tail.getPointAtLength(at);
      tail.style.strokeDashoffset = TAIL - at;
      // it grows out of the button, flies big and near, then gets smaller in the distance
      const grow = Math.min(1, t / 0.12);
      const size = (16 + (endSize - 16) * Math.pow(along, 1.4)) * grow;
      const flap = Math.sin(t * Math.PI * 2 * 5) * 0.5 + 0.5;
      bird.setAttribute("d", birdPath(Math.max(0.5, size), flap * (1 - along * 0.7)));
      bird.setAttribute("transform", "translate(" + p.x.toFixed(1) + " " + p.y.toFixed(1) + ")");
      bird.setAttribute("stroke-width", (1.5 + (endWidth - 1.5) * along).toFixed(2));
      // heading for the stars, it fades out over the last part of the climb
      if (!lands) bird.setAttribute("stroke-opacity", Math.min(1, (1 - t) / 0.3).toFixed(2));
      if (t < 1) return requestAnimationFrame(frame);
      // landed: the drawn bird takes over in the same spot, the tail fades
      settle(vista, target, lands);
      bird.remove();
      // up in the sky it leaves a star behind that twinkles and fades
      if (!lands) {
        el("circle", { cx: to.x, cy: to.y, r: 9, fill: "url(#ink-glow)", class: "send-star" }, layer);
        el("circle", { cx: to.x, cy: to.y, r: 1.3, fill: INK, class: "send-star" }, layer);
      }
      setTimeout(() => layer.classList.add("done"), lands ? 0 : 900);
      setTimeout(() => layer.remove(), lands ? 1200 : 2100);
    }
    requestAnimationFrame(frame);
  };
})();
