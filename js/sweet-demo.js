// ~~~ Sweet Ranker demo (Sweet Ranker case study) ~~~
// a small playable version of the game: 8 lollies and 12 quick picks instead
// of 82 and up to 205. the matchups and the ranking work the same way as the real
// one: Elo chooses the next pair, then every pick is fitted at once for the
// list. a game is a list of picks, so undo just drops the last one.
// app.js loads this file and calls sweetDemo(box) when you scroll near the
// demo. if it fails to load, the box keeps its link to the full game
(function () {
  const LOLLIES = [
    ["Pineapple Lumps", "sd-lumps.webp"], ["Jaffas", "sd-jaffas.webp"], ["Jet Planes", "sd-planes.webp"],
    ["Chocolate Fish", "sd-fish.webp"], ["Pinky", "sd-pinky.webp"], ["Milk Bottles", "sd-bottles.webp"],
    ["Jelly Tip", "sd-jellytip.webp"], ["Minties", "sd-minties.webp"]
  ].map(([name, image], id) => ({ id, name, image }));
  const MIN_LOLLIES = 4;        // you can't set aside more once it's down to this
  const PICKS_PER_LOLLY = 1.5;  // 12 rounds for all 8, fewer when some are set aside
  const SWIPE = 60;             // how far a drag has to go to count as a pick
  const PICK_MS = 320;          // how long the winner shows before the next pair

  const pairKey = (a, b) => Math.min(a, b) + "|" + Math.max(a, b);

  // Elo ratings from the picks so far, only used to choose the next pair
  function ratings(picks) {
    const elo = LOLLIES.map(() => 1000);
    picks.forEach(({ winner, loser }) => {
      const gain = 32 * (1 - 1 / (1 + Math.pow(10, (elo[loser] - elo[winner]) / 400)));
      elo[winner] += gain;
      elo[loser] -= gain;
    });
    return elo;
  }

  // the pair that has been seen least, hasn't met before if possible, and is
  // closest in rating. ties are broken at random so every game is different
  function nextPair(active, picks) {
    const elo = ratings(picks);
    const seen = LOLLIES.map(() => 0);
    const met = {};
    picks.forEach(({ winner, loser }) => {
      seen[winner]++;
      seen[loser]++;
      met[pairKey(winner, loser)] = (met[pairKey(winner, loser)] || 0) + 1;
    });
    let best = null;
    active.forEach((a, i) => active.slice(i + 1).forEach(b => {
      const cost = (met[pairKey(a.id, b.id)] || 0) * 1e6 + (seen[a.id] + seen[b.id]) * 1e4
        + Math.abs(elo[a.id] - elo[b.id]) + Math.random();
      if (!best || cost < best.cost) best = { cost, pair: [a.id, b.id] };
    }));
    return Math.random() < 0.5 ? best.pair : best.pair.reverse();
  }

  // the Bradley-Terry fit: every pick at once, so their order can't matter.
  // each lolly gets a pretend win and loss against an average one, so one
  // that wins every round doesn't shoot off to infinity
  function rank(active, picks) {
    let strength = LOLLIES.map(() => 1);
    for (let round = 0; round < 200; round++) {
      const next = strength.slice();
      active.forEach(({ id }) => {
        let wins = 1;
        let expected = 2 / (strength[id] + 1);
        picks.forEach(({ winner, loser }) => {
          if (winner === id) wins++;
          if (winner === id || loser === id) expected += 1 / (strength[winner] + strength[loser]);
        });
        next[id] = wins / expected;
      });
      strength = next;
    }
    return active.slice().sort((a, b) => strength[b.id] - strength[a.id] || a.name.localeCompare(b.name));
  }

  const card = side => `<button class="sd-card" type="button" data-side="${side}"><img alt="" width="400" height="400" draggable="false"><span></span></button>`;
  const skip = side => `<button class="sd-skip" type="button" data-skip="${side}"></button>`;

  window.sweetDemo = function (box) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let events = [];   // picks and set asides, newest last
    let pair = [];
    let busy = false;  // true while the winner is showing
    let drag = null;
    let dragged = false;

    box.innerHTML = `
      <div class="sd-play">
        <p class="sd-round"></p>
        <div class="sd-bar" aria-hidden="true"><i></i></div>
        <div class="sd-cards" role="group" aria-label="Which would you rather eat?">${card(0)}<span class="sd-vs" aria-hidden="true">VS</span>${card(1)}</div>
        <div class="sd-skips">${skip(0)}${skip(1)}</div>
        <div class="sd-tools"><button class="sd-undo" type="button">Undo</button></div>
        <p class="sd-hint">Swipe, tap or use the arrow keys</p>
      </div>
      <div class="sd-done" hidden>
        <p class="sd-kicker">Your number one</p>
        <img class="sd-winner" alt="" width="400" height="400">
        <p class="sd-name" tabindex="-1"></p>
        <p class="sd-more">That's 8 lollies. The full game has 82.</p>
        <div class="sd-buttons">
          <a class="sd-main" href="https://sweet-ranker-uw98.vercel.app/">Play the full game</a>
          <button class="sd-again" type="button">Play again</button>
        </div>
      </div>
      <div class="sd-side">
        <p class="sd-side-title">Your ranking so far</p>
        <ol class="sd-list"></ol>
      </div>
      <p class="sd-live" aria-live="polite"></p>`;

    const find = selector => box.querySelector(selector);
    const cards = [...box.querySelectorAll(".sd-card")];
    const skips = [...box.querySelectorAll(".sd-skip")];
    const cardRow = find(".sd-cards");
    const list = find(".sd-list");
    const undoButton = find(".sd-undo");
    const rows = LOLLIES.map(lolly => {
      const row = document.createElement("li");
      row.innerHTML = `<img src="img/${lolly.image}" alt="" width="400" height="400" draggable="false"><span>${lolly.name}</span>`;
      return row;
    });

    const state = () => {
      const picks = events.filter(e => e.type === "pick");
      const aside = events.filter(e => e.type === "skip").map(e => e.id);
      const active = LOLLIES.filter(l => !aside.includes(l.id));
      return { picks, active, total: Math.ceil(active.length * PICKS_PER_LOLLY) };
    };

    // redraws the ranking. rows that changed places slide to their new spot
    function drawList(order) {
      const before = new Map(rows.filter(r => r.isConnected).map(r => [r, r.offsetTop]));
      list.replaceChildren(...order.map(l => rows[l.id]));
      if (calm.matches) return;
      order.forEach(({ id }) => {
        const row = rows[id];
        const moved = before.has(row) ? before.get(row) - row.offsetTop : 0;
        if (moved) row.animate([{ transform: `translateY(${moved}px)` }, { transform: "none" }], { duration: 300, easing: "ease-out" });
      });
    }

    function draw() {
      const { picks, active, total } = state();
      const done = picks.length >= total;
      const order = rank(active, picks);
      const hadFocus = box.contains(document.activeElement);
      find(".sd-play").hidden = done;
      find(".sd-done").hidden = !done;
      find(".sd-side-title").textContent = done ? "Your ranking" : "Your ranking so far";
      undoButton.disabled = !events.length;
      // there's one undo button, and it sits with whichever buttons are showing
      const home = find(done ? ".sd-buttons" : ".sd-tools");
      if (undoButton.parentNode !== home) home.appendChild(undoButton);
      find(".sd-bar i").style.transform = `scaleX(${picks.length / total})`;
      box.classList.toggle("sd-fresh", !picks.length);
      drawList(order);

      if (done) {
        find(".sd-winner").src = "img/" + order[0].image;
        find(".sd-name").textContent = order[0].name;
        find(".sd-live").textContent = "";
        // the buttons that were in use are gone, so move on to the result
        if (hadFocus) find(".sd-name").focus({ preventScroll: true });
        return;
      }
      find(".sd-round").textContent = `Round ${picks.length + 1} of ${total}`;
      pair.forEach((id, side) => {
        const lolly = LOLLIES[id];
        cards[side].className = "sd-card";
        cards[side].querySelector("img").src = "img/" + lolly.image;
        cards[side].querySelector("span").textContent = lolly.name;
        skips[side].textContent = "Never tried " + lolly.name;
        skips[side].disabled = active.length <= MIN_LOLLIES;
      });
      if (events.length) find(".sd-live").textContent = `Round ${picks.length + 1} of ${total}. ${LOLLIES[pair[0]].name} or ${LOLLIES[pair[1]].name}?`;
    }

    function add(event) {
      events.push({ ...event, pair });
      const { picks, active, total } = state();
      if (picks.length < total) pair = nextPair(active, picks);
      draw();
    }

    function pick(side) {
      if (busy || find(".sd-play").hidden) return;
      const event = { type: "pick", winner: pair[side], loser: pair[1 - side] };
      if (calm.matches) return add(event);
      busy = true;
      cards[side].classList.add("won");
      cards[1 - side].classList.add("lost");
      setTimeout(function () {
        busy = false;
        add(event);
      }, PICK_MS);
    }

    function undo() {
      if (busy || !events.length) return;
      const wasDone = find(".sd-play").hidden;
      pair = events.pop().pair;
      draw();
      if (wasDone || undoButton.disabled) cards[0].focus({ preventScroll: true });
    }

    function start() {
      events = [];
      pair = nextPair(LOLLIES, []);
      draw();
    }

    cards.forEach((button, side) => button.addEventListener("click", function () {
      // the click at the end of a swipe has already been counted
      if (!dragged) pick(side);
    }));
    skips.forEach((button, side) => button.addEventListener("click", function () {
      if (!busy) add({ type: "skip", id: pair[side] });
    }));
    undoButton.addEventListener("click", undo);
    find(".sd-again").addEventListener("click", function () {
      start();
      cards[0].focus({ preventScroll: true });
    });

    // arrow keys pick, but only while you're using the demo
    box.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        if (find(".sd-play").hidden) return;
        e.preventDefault();
        if (!e.repeat) pick(e.key === "ArrowLeft" ? 0 : 1);
      } else if (e.key === "Backspace" || e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (!e.repeat) undo();
      }
    });

    // swiping: the lolly on the side you drag towards grows, and letting go
    // past SWIPE picks it. up and down still scrolls the page
    function follow(x) {
      cards.forEach((el, side) => {
        const lean = Math.max(-1, Math.min(1, x / 140)) * (side ? 1 : -1);
        el.style.transform = x ? `scale(${1 + lean * 0.08})` : "";
        el.style.opacity = x && lean < 0 ? 1 + lean * 0.5 : "";
      });
    }
    cardRow.addEventListener("pointerdown", function (e) {
      dragged = false;
      if (e.button || busy) return;
      drag = { id: e.pointerId, x: e.clientX };
    });
    window.addEventListener("pointermove", function move(e) {
      // the case study was closed or redrawn, so this demo is finished with
      if (!box.isConnected) return window.removeEventListener("pointermove", move);
      if (!drag || e.pointerId !== drag.id) return;
      const x = e.clientX - drag.x;
      if (Math.abs(x) > 8) dragged = true;
      if (dragged) follow(x);
    });
    ["pointerup", "pointercancel"].forEach(type => window.addEventListener(type, function end(e) {
      if (!box.isConnected) return window.removeEventListener(type, end);
      if (!drag || e.pointerId !== drag.id) return;
      const x = e.clientX - drag.x;
      drag = null;
      follow(0);
      setTimeout(() => { dragged = false; }); // after the click this swipe sets off
      if (type === "pointerup" && Math.abs(x) >= SWIPE) pick(x < 0 ? 0 : 1);
    }));

    start();
  };
})();
