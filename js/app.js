// the site's main script: projects, case study pages, the router, stars,
// night to storm and the contact form. moved out of index.html so the
// content security policy can block inline scripts
// waits for the deferred scripts before it runs
document.addEventListener("DOMContentLoaded", function () {
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // Projects
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

  const projects = window.PROJECTS || [];

  // Te iwa o Matariki, the nine stars, at their real positions in the sky
  const MATARIKI = [
    { name: "Matariki", west: "Alcyone", ra: 56.871, dec: 24.105, mag: 2.87 },
    { name: "Pōhutukawa", west: "Sterope", ra: 56.477, dec: 24.555, mag: 5.76 },
    { name: "Tupuānuku", west: "Pleione", ra: 57.297, dec: 24.137, mag: 5.05 },
    { name: "Tupuārangi", west: "Atlas", ra: 57.291, dec: 24.054, mag: 3.62 },
    { name: "Waitī", west: "Maia", ra: 56.457, dec: 24.368, mag: 3.87 },
    { name: "Waitā", west: "Taygeta", ra: 56.302, dec: 24.467, mag: 4.30 },
    { name: "Waipuna-ā-rangi", west: "Electra", ra: 56.219, dec: 24.113, mag: 3.70 },
    { name: "Ururangi", west: "Merope", ra: 56.582, dec: 23.948, mag: 4.18 },
    { name: "Hiwa-i-te-rangi", west: "Celaeno", ra: 56.201, dec: 24.289, mag: 5.45 }
  ];

  // names shown on the badges
  const badgeNames = { dev: "Development", design: "UX/UI", ba: "Business analysis", data: "Data analysis" };

  function badgesFor(project) {
    return project.types.map(type => `<span class="badge badge-${esc(type)}">${esc(badgeNames[type])}</span>`).join("");
  }

  // a small tag beside a project's name for one that's still being built,
  // eg status: "Ongoing" in projects.js
  const statusFor = project => project.status ? ` <span class="project-status">${esc(project.status)}</span>` : "";

  // the part of a case study you can use yourself, if it has one: a live
  // demo, the Trade Me rules, the Sweet Ranker game, the Canopy screens or
  // the Peptide Lab mitochondrion
  const DEMO_BOXES = ".live-demo, .tm-demo, .sweet-demo, .canopy-demo, .mitochondrion-demo";
  const hasDemo = project => project.sections.some(section => /class="[^"]*\b(live-demo|tm-demo|sweet-demo|canopy-demo|mitochondrion-demo)\b/.test(section.html));

  // build a card for every project. the whole title links to its case study,
  // unless it doesn't have one yet
  const projectList = document.getElementById("projectList");

  // every field from the project data is plain text, so it goes in through
  // esc(). only a section's html is markup, and that's written in projects.js
  // older study work has its own short list further down, and so do the
  // extra 3D sites (shelf: "3d"), so the main list stays the strongest work
  const earlierProjects = projects.filter(p => p.earlier);
  const shelfProjects = projects.filter(p => p.shelf === "3d" && !p.earlier);
  const mainProjects = projects.filter(p => !p.earlier && !shelfProjects.includes(p));

  projectList.innerHTML = mainProjects.map(function (project) {
    const tagsHTML = project.tags.map(tag => `<li>${esc(tag)}</li>`).join("");
    const hasPage = project.sections.length > 0;

    const titleHTML = hasPage
      ? `<a href="#${esc(project.slug)}">${esc(project.title)}</a>`
      : esc(project.title);

    const linkHTML = hasPage
      ? `<a class="project-link" href="#${esc(project.slug)}">Read the case study →</a>`
      : `<span class="project-soon">Case study coming soon</span>`;

    return `
      <li class="project drift" data-types="${esc(project.types.join(" "))}">
        ${project.cover
          ? `<img class="project-thumb" src="img/${esc(project.cover)}"${imgSet(project.cover, "(max-width: 760px) 260px, 340px")}${dims(project.cover)} alt="" loading="lazy" decoding="async">`
          : `<div class="project-thumb project-thumb-empty">${esc(project.tags[0])}</div>`}
        <div>
          <h2 class="project-title">${titleHTML}${statusFor(project)}</h2>
          <div class="project-info">${esc(project.info)}</div>
          ${linkHTML}
          ${hasDemo(project) ? `<span class="project-demo">Try it inside</span>` : ""}
        </div>
        <div>
          <p>${esc(project.short)}</p>
          ${project.result ? `<p class="project-result"><span>Result</span>${esc(project.result)}</p>` : ""}
          <ul class="tags">${tagsHTML}</ul>
        </div>
        <div class="badges">${badgesFor(project)}</div>
      </li>`;
  }).join("");

  // the short lists under the main one, "3D websites" then "Earlier work":
  // one line each, and the whole line opens the case study
  const shortLists = [["threeDWork", "threeDList", shelfProjects], ["earlierWork", "earlierList", earlierProjects]].map(function ([sectionId, listId, list]) {
    const section = document.getElementById(sectionId);
    document.getElementById(listId).innerHTML = list.map(project => `
      <li class="earlier-item" data-types="${esc(project.types.join(" "))}">
        <a class="earlier-link" href="#${esc(project.slug)}">
          <h3 class="earlier-name">${esc(project.title)}${statusFor(project)}</h3>
          <span class="earlier-info">${esc(project.info)}</span>
          <span class="earlier-short">${esc(project.short)}</span>
          <span class="earlier-go" aria-hidden="true">Open the case study →</span>
        </a>
      </li>`).join("");
    section.hidden = !list.length;
    return section;
  });

  // ~~~ Project Orbit ~~~
  // cards on an ellipse. works out each card's angle then its x and z,
  // so the front one is big and bright and the back ones are small
  const orbitEl = document.getElementById("orbit");
  const orbitRing = document.getElementById("orbitRing");
  // every main project with a page, apart from any marked orbit: false in projects.js
  const orbitProjects = mainProjects.filter(p => p.sections.length && p.orbit !== false);

  // a card is never wider than 400px and the 800px picture is sharp at up to
  // 3 times that, so this asks for the small one. saying "400px" made phones
  // with dense screens (2.6x and up) fetch the full 2000px covers, about
  // 450 KB the home page didn't need
  const ORBIT_SIZES = "260px";

  orbitRing.innerHTML = orbitProjects.map(p => `
    <a class="orbit-card" href="#${esc(p.slug)}" draggable="false">
      ${p.cover ? `<img src="img/${esc(p.cover)}"${imgSet(p.cover, ORBIT_SIZES)} alt="" draggable="false" loading="lazy" decoding="async">` : `<div class="orbit-noimg">${esc(p.tags[0])}</div>`}
      <span class="orbit-shade" aria-hidden="true"></span>
      <div class="orbit-text">
        <span class="orbit-label">Project ${String(orbitProjects.indexOf(p) + 1).padStart(2, "0")}</span>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.short)}</p>
      </div>
    </a>`).join("");

  const orbitCards = [...orbitRing.children];
  orbitCards.forEach(card => card.shade = card.querySelector(".orbit-shade"));
  const orbitPath = document.getElementById("orbitPath");
  const orbitMotion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let orbitAngle = 0;       // where the whole ring is turned to
  let orbitSpeed = 0;       // radians per 60fps frame right now, it eases towards a target speed
  let orbitPaused = false;
  let lastScroll = window.scrollY;
  // a mouse wheel scrolls in jumps of about 100px. pushing the ring with
  // each jump made it lurch, so the scroll speed is smoothed out first
  let scrollPush = 0;
  // when a card is tabbed to, the ring glides round to it instead of snapping
  let seekAngle = null;
  // the last angle the cards were drawn at, so a still ring isn't redrawn
  let placedAngle = NaN;

  // sizes only change on resize, so they're worked out then and not every
  // frame. reading clientWidth each frame was making the browser re-layout
  let radiusX = 0, radiusZ = 0, phoneRing = false, swipeRow = false;
  const step = (Math.PI * 2) / orbitCards.length;

  function sizeOrbit() {
    placedAngle = NaN; // sizes changed, so the next draw has to happen
    const width = orbitEl.clientWidth;
    // phones get a plain swipe row instead of the ring (see .orbit in the
    // phone CSS), so wipe anything the ring set and stop spinning
    swipeRow = window.innerWidth < 600;
    orbitEl.classList.toggle("swipe-row", swipeRow);
    if (swipeRow) {
      orbitCards.forEach(card => {
        card.style.transform = "";
        card.style.opacity = "";
        card.shade.style.opacity = "";
        card.classList.remove("orbit-front");
        card.isFront = false;
      });
      return;
    }
    // the ring scales with the screen, so it fills wide monitors too
    phoneRing = width < 600;
    radiusX = Math.min(960, width * (phoneRing ? 0.44 : 0.38));
    // phones get a deeper ring so the back cards sit further away and
    // shrink more, instead of bunching up behind the front one
    radiusZ = phoneRing ? radiusX * 0.9 : Math.max(radiusX * 0.52, 140);
    orbitEl.style.perspective = Math.round(Math.max(1100, width * 0.85)) + "px";
    // the path is a flat ellipse the same size as the ring, laid down in 3D
    orbitPath.style.width = Math.round(radiusX * 2) + "px";
    orbitPath.style.height = Math.round(radiusZ * 2) + "px";
  }

  // how far round the back a card is before it stops taking presses
  const BACK_DEPTH = 0.12;

  function placeOrbit() {
    if (swipeRow || orbitAngle === placedAngle) return;
    placedAngle = orbitAngle;
    // only the single nearest card is the front one. with ten cards two of
    // them used to light up at once as they passed the middle
    let nearest = -1, nearestDepth = 0.92;
    for (let i = 0; i < orbitCards.length; i++) {
      const d = (Math.cos(orbitAngle + i * step) + 1) / 2;
      if (d > nearestDepth) { nearestDepth = d; nearest = i; }
    }
    for (let i = 0; i < orbitCards.length; i++) {
      const card = orbitCards[i];
      const angle = orbitAngle + i * step;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const depth = (cos + 1) / 2;   // 0 at the back, 1 at the front
      // cards at the sides turn slightly, like they're travelling round the ring.
      // 2 decimals so slow movement glides instead of stepping a tenth of a px at a time
      card.style.transform = "translate(-50%, -50%) translate3d(" +
        (sin * radiusX).toFixed(2) + "px, " + (cos * -18).toFixed(2) + "px, " + (cos * radiusZ).toFixed(2) + "px) rotateY(" +
        (sin * -28).toFixed(2) + "deg) scale(" + ((phoneRing ? 0.5 : 0.66) + depth * (phoneRing ? 0.5 : 0.34)).toFixed(4) + ")";
      // back cards get a dark layer over them instead of a filter, much cheaper
      card.shade.style.opacity = ((1 - depth) * 0.7).toFixed(3);
      // on phones the ones right at the back fade away so it stays tidy
      if (phoneRing) card.style.opacity = Math.min(1, Math.max(0, (depth - 0.15) / 0.6)).toFixed(3);
      else if (card.style.opacity) card.style.opacity = "";
      // the cards right round the back are mostly hidden behind the others.
      // a sliver of one is too small to press on purpose, so they sit out
      // until they come round. the buttons, arrow keys and Tab still reach them
      const back = depth < BACK_DEPTH;
      if (back !== card.isBack) {
        card.isBack = back;
        card.classList.toggle("orbit-back", back);
      }
      const front = i === nearest;
      if (front !== card.isFront) {
        card.isFront = front;
        card.classList.toggle("orbit-front", front);
      }
    }
  }

  // only spin while the orbit is on screen and home is showing. the loop
  // stops completely otherwise instead of ticking away doing nothing
  let orbitOnScreen = false;
  let orbitLoop = false;
  let lastFrame = 0;
  const baseSpeed = 0.0025;

  // eases a value towards a target. "keep" is how much of the gap is left
  // after one 60fps frame, worked out for however many frames really passed
  function ease(keep, frames) {
    return 1 - Math.pow(keep, frames);
  }

  function spinOrbit(now) {
    if (currentView !== "home" || !orbitOnScreen) {
      orbitLoop = false;
      return;
    }
    // time based, so it spins the same speed on 60hz and 120hz screens
    const frames = lastFrame ? Math.min(3, (now - lastFrame) / 16.667) : 1;
    lastFrame = now;
    const scrolled = window.scrollY - lastScroll;
    lastScroll = window.scrollY;
    scrollPush += (scrolled / frames - scrollPush) * ease(0.85, frames);

    if (dragging) {
      // follows the pointer closely but smoothly. pointer events don't land
      // on every frame, so jumping straight to them looked steppy
      orbitAngle += (dragAngle - orbitAngle) * ease(0.5, frames);
    } else if (seekAngle !== null) {
      const gap = seekAngle - orbitAngle;
      orbitAngle += gap * ease(0.88, frames);
      orbitSpeed = 0;
      if (Math.abs(gap) < 0.0004) {
        orbitAngle = seekAngle;
        seekAngle = null;
      }
    } else if (orbitMotion) {
      // scrolling speeds it up for a moment, hovering slows it to a stop.
      // it eases between them, it used to freeze dead and jump back to speed
      const push = Math.max(-0.03, Math.min(0.03, scrollPush * 0.0004));
      const target = orbitPaused || now < holdUntil ? 0 : baseSpeed + push;
      // a flick coasts for a bit, everything else settles a little quicker
      const keep = Math.abs(orbitSpeed) > Math.abs(target) + 0.01 ? 0.975 : 0.95;
      orbitSpeed += (target - orbitSpeed) * ease(keep, frames);
      orbitAngle += orbitSpeed * frames;
    }
    placeOrbit();
    requestAnimationFrame(spinOrbit);
  }

  function startOrbit() {
    if (orbitLoop || swipeRow || currentView !== "home" || !orbitOnScreen) return;
    orbitLoop = true;
    lastFrame = 0;
    lastScroll = window.scrollY;
    scrollPush = 0;
    requestAnimationFrame(spinOrbit);
  }

  new IntersectionObserver(function (entries) {
    orbitOnScreen = entries[0].isIntersecting;
    startOrbit();
  }).observe(orbitEl);
  new ResizeObserver(function () {
    sizeOrbit();
    placeOrbit();
  }).observe(orbitEl);
  window.addEventListener("hashchange", () => setTimeout(startOrbit, 50));

  // drag to spin, works with a mouse or a finger. the pointer sets where the
  // ring should be and the frame loop glides it there. when you let go it
  // keeps the speed you flicked it at and slows back down, like a real spin
  let dragging = false, dragStartX = 0, dragStartAngle = 0, dragMoved = false;
  let dragAngle = 0, dragTrail = [];

  orbitEl.addEventListener("pointerdown", function (event) {
    if (swipeRow) return; // the row scrolls itself
    dragging = true;
    seekAngle = null;
    holdUntil = 0;
    startOrbit();
    dragMoved = false;
    dragStartX = event.clientX;
    dragStartAngle = dragAngle = orbitAngle;
    dragTrail = [[performance.now(), dragAngle]];
  });

  window.addEventListener("pointermove", function (event) {
    if (!dragging) return;
    const moved = event.clientX - dragStartX;
    if (Math.abs(moved) > 6) dragMoved = true;
    dragAngle = dragStartAngle + moved * 0.006;
    // keeps the last moments of the drag for working out the flick
    const now = performance.now();
    dragTrail.push([now, dragAngle]);
    while (dragTrail.length > 2 && now - dragTrail[0][0] > 120) dragTrail.shift();
  }, { passive: true });

  // the flick is how far the pointer went over the last ~0.1s, so one
  // uneven pointer event can't spoil it. holding still before letting go
  // means no flick, like on a phone
  function flickSpeed() {
    const now = performance.now();
    const last = dragTrail[dragTrail.length - 1];
    if (!last || now - last[0] > 90) return 0;
    const first = dragTrail[0];
    const ms = last[0] - first[0];
    if (ms < 10) return 0;
    return (last[1] - first[1]) / ms * 16.667;
  }

  function stopDrag() {
    if (!dragging) return;
    dragging = false;
    // a flick hands its speed to the ring, capped so it can't go wild.
    // a tap with no drag picks up gently from still
    // the ring carries on from where it is, not from where it was heading
    dragAngle = orbitAngle;
    orbitSpeed = dragMoved ? Math.max(-0.08, Math.min(0.08, flickSpeed())) : 0;
  }

  window.addEventListener("pointerup", stopDrag);
  // the browser cancels the pointer when it decides you're scrolling the page
  // instead, without this the ring thinks you're still holding it
  window.addEventListener("pointercancel", stopDrag);

  // the cards are links, and browsers let you drag a link (to drop it in
  // another tab). that drag showed its own cursor and ghost image and
  // cancelled the pointer, so the ring stopped mid spin. draggable="false"
  // on the cards turns it off, this catches anything else (eg selected text)
  orbitEl.addEventListener("dragstart", event => event.preventDefault());

  // a drag shouldn't count as a click on whichever card you let go over
  orbitRing.addEventListener("click", function (event) {
    if (dragMoved) event.preventDefault();
  });

  // hovering slows it to a stop so you can read (mouse only, a finger
  // "hovers" on every tap), tabbing to a card glides it round to the front
  orbitCards.forEach(function (card, i) {
    card.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") orbitPaused = true; });
    card.addEventListener("pointerleave", () => orbitPaused = false);
    card.addEventListener("focus", function () {
      // pressing a card with a mouse or finger focuses it too, as it's a
      // link. only keyboard focus should glide it to the front, a press is
      // the start of a drag, and gliding then threw away the spin and left
      // the ring stopped until you clicked somewhere else
      if (dragging) return;
      orbitPaused = true;
      // the nearest way round, so it never spins the long way
      const front = -i * step;
      seekAngle = front + Math.round((orbitAngle - front) / (Math.PI * 2)) * Math.PI * 2;
      if (!orbitMotion) {
        orbitAngle = seekAngle;
        seekAngle = null;
      }
      startOrbit();
    });
    card.addEventListener("blur", () => orbitPaused = false);
  });

  // ~~~ previous and next ~~~
  // the ring could only be turned by dragging, which not everyone can do, so
  // there are two buttons as well and the arrow keys work when the ring or a
  // card has focus. a step glides the next card to the front and holds it
  // there for a few seconds before the ring carries on by itself
  const orbitStatus = document.getElementById("orbitStatus");
  let holdUntil = 0;

  function stepOrbit(by) {
    if (swipeRow) {
      // on phones the cards are a row you swipe, so a step scrolls one card
      const card = orbitCards[0].getBoundingClientRect().width + 16;
      orbitEl.scrollBy({ left: by * card, behavior: orbitMotion ? "smooth" : "auto" });
      return;
    }
    // from where it's heading, so quick presses add up instead of being lost
    const from = seekAngle !== null ? seekAngle : orbitAngle;
    const index = Math.round(-from / step) + by;
    seekAngle = -index * step;
    holdUntil = performance.now() + 4000;
    if (!orbitMotion) {
      orbitAngle = seekAngle;
      seekAngle = null;
      placeOrbit();
    }
    startOrbit();
    const front = ((index % orbitCards.length) + orbitCards.length) % orbitCards.length;
    orbitStatus.textContent = orbitProjects[front].title + ", project " + (front + 1) + " of " + orbitCards.length;
  }

  document.getElementById("orbitPrev").addEventListener("click", () => stepOrbit(-1));
  document.getElementById("orbitNext").addEventListener("click", () => stepOrbit(1));

  // left and right arrows move between the cards, like tabs do
  orbitEl.addEventListener("keydown", function (event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const on = orbitCards.indexOf(document.activeElement);
    if (on === -1) return;
    event.preventDefault();
    const by = event.key === "ArrowRight" ? 1 : -1;
    orbitCards[(on + by + orbitCards.length) % orbitCards.length].focus();
  });

  sizeOrbit();
  placeOrbit();
  // waits a frame so the page views below are set up first
  requestAnimationFrame(() => startOrbit());

  // ~~~ Cards drifting in ~~~
  // cards start far back and settle in as they scroll into view
  const driftWatcher = new IntersectionObserver(function (entries) {
    entries.forEach(entry => entry.target.classList.toggle("arrived", entry.isIntersecting));
  }, { threshold: 0.12 });

  document.querySelectorAll(".drift").forEach(function (card, i) {
    if (!card.style.getPropertyValue("--delay")) card.style.setProperty("--delay", (i % 3) * 90 + "ms");
    driftWatcher.observe(card);
  });

  // a flow chart wider than the screen (they all are on a phone) opens with
  // its main path in the middle of the view, not at its left edge, which is
  // often a side path or nothing. data-left and data-right on the chart say
  // which sides have more to swipe to, for the fades and the hint in the css
  function setUpFlowChart(scroller) {
    const chart = scroller.parentElement;
    let moved = false;
    function mark() {
      chart.dataset.left = scroller.scrollLeft > 4;
      chart.dataset.right = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 4;
    }
    function centre() {
      const spare = scroller.scrollWidth - scroller.clientWidth;
      if (spare > 1) scroller.scrollLeft = Math.max(0, Math.min(spare, scroller.scrollWidth * scroller.dataset.mid - scroller.clientWidth / 2));
      mark();
    }
    // once the reader has moved it themselves it stays where they put it
    ["pointerdown", "touchstart", "wheel", "keydown"].forEach(name => scroller.addEventListener(name, () => { moved = true; }, { passive: true }));
    scroller.addEventListener("scroll", mark, { passive: true });
    // runs when the chart first gets a size, and again if the screen turns
    new ResizeObserver(() => (moved ? mark() : centre())).observe(scroller);
  }

  // filter buttons: All, and the four kinds of work
  const filterButtons = document.querySelectorAll(".filters button");
  const filterStatus = document.getElementById("filterStatus");

  // each button says how many projects it would show, so nobody has to press
  // one to find out
  filterButtons.forEach(function (button) {
    const filter = button.dataset.filter;
    const count = [...document.querySelectorAll(".project, .earlier-item")].filter(item => filter === "all" || item.dataset.types.split(" ").includes(filter)).length;
    const badge = document.createElement("span");
    badge.className = "filter-count";
    badge.textContent = count;
    // read out as "Development, 9 projects" rather than "Development 9"
    badge.setAttribute("aria-label", ", " + count + " projects");
    button.appendChild(badge);
  });

  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      const filter = button.dataset.filter;

      // highlight the button that was clicked
      filterButtons.forEach(b => b.setAttribute("aria-pressed", b === button));

      // show a project if it matches, hide it if it doesn't
      let showing = 0;
      document.querySelectorAll(".project, .earlier-item").forEach(function (item) {
        const types = item.dataset.types.split(" ");
        item.hidden = !(filter === "all" || types.includes(filter));
        if (!item.hidden) showing++;
      });
      // no point in a "3D websites" or "Earlier work" heading with nothing under it
      shortLists.forEach(section => { section.hidden = !section.querySelector(".earlier-item:not([hidden])"); });
      // screen readers hear what changed, the list is below the buttons
      filterStatus.textContent = "Showing " + showing + (showing === 1 ? " project" : " projects");
    });
  });


  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // Case Study Pages
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

  // the Now line on home and About, from js/projects.js
  // (guarded, if projects.js didn't load NOW won't exist and this used to stop the whole script)
  if (typeof NOW === "string") document.querySelectorAll(".now-text").forEach(el => el.textContent = NOW);

  // ~~~ Back to top ~~~
  // shows after about a screen and a half, but only on pages long enough to
  // need it. smooth scroll unless they've asked for less motion
  const toTop = document.querySelector(".to-top");
  let toTopQueued = false;
  // how long the page is only gets measured when its size changes, not on
  // every scroll frame. reading scrollHeight while scrolling makes the
  // browser work out the layout again each time
  let longPage = false;
  function measurePage() {
    longPage = document.documentElement.scrollHeight > window.innerHeight * 3;
    checkToTop();
  }
  function checkToTop() {
    toTopQueued = false;
    toTop.classList.toggle("show", longPage && window.scrollY > window.innerHeight * 1.5);
  }
  window.addEventListener("scroll", function () {
    if (toTopQueued) return;
    toTopQueued = true;
    requestAnimationFrame(checkToTop);
  }, { passive: true });
  window.addEventListener("hashchange", () => setTimeout(measurePage, 80));
  window.addEventListener("resize", measurePage);
  // the page grows as images load and case studies render, so watch for that too
  let measureQueued = false;
  new ResizeObserver(function () {
    if (measureQueued) return;
    measureQueued = true;
    requestAnimationFrame(function () { measureQueued = false; measurePage(); });
  }).observe(document.getElementById("main-content"));
  toTop.addEventListener("click", function () {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    const main = document.getElementById("main-content");
    if (main) main.focus({ preventScroll: true });
  });

  // the skip link moves focus to the content without touching the address.
  // as a plain #main-content link it changed the hash, which the router
  // doesn't know, so keyboard users on any other page were sent to Home
  const skipLink = document.querySelector(".skip-link");
  if (skipLink) skipLink.addEventListener("click", function (e) {
    e.preventDefault();
    const main = document.getElementById("main-content");
    main.focus();
    main.scrollIntoView();
  });

  // ~~~ Image viewer ~~~
  // click a case study image to see it full size. click anywhere, the close
  // button or Esc closes it. works from the keyboard too: tab to an image,
  // Enter or Space opens it, focus stays inside until it closes, then goes
  // back to the image you opened
  // a before and after picture: the slider under it, or a drag across the
  // picture itself, moves the line between the two versions
  function setUpCompare(box) {
    const frame = box.querySelector(".compare-frame");
    const range = box.querySelector(".compare-range");
    const show = () => frame.style.setProperty("--split", range.value + "%");
    range.addEventListener("input", show);
    show();
    function dragTo(event) {
      const rect = frame.getBoundingClientRect();
      range.value = Math.round(Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * 100);
      show();
    }
    frame.addEventListener("pointerdown", function (event) {
      if (event.button) return;
      frame.setPointerCapture(event.pointerId);
      frame.classList.add("dragging");
      dragTo(event);
    });
    frame.addEventListener("pointermove", event => { if (frame.classList.contains("dragging")) dragTo(event); });
    ["pointerup", "pointercancel"].forEach(type => frame.addEventListener(type, () => frame.classList.remove("dragging")));
    // stops the browser dragging the picture itself away
    frame.addEventListener("dragstart", event => event.preventDefault());
  }

  // (a film's still picture isn't one of these: pressing it plays the film)
  const zoomable = ".cs-fig:not(.phone):not(.live-demo):not(.cs-compare):not(.cs-film) img";
  let lightboxOpen = null;
  let closeLightbox = null;

  function openLightbox(img) {
    if (lightboxOpen) return;
    const box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", img.alt || "Image");
    // built with DOM calls rather than a string, so nothing in the alt text can turn into markup
    const big = document.createElement("img");
    big.src = img.src; // the full size one, same as before
    big.alt = img.alt;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "lightbox-close";
    closeBtn.setAttribute("aria-label", "Close image");
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    box.append(big, closeBtn);
    document.body.appendChild(box);

    // everything behind it can't be clicked, tabbed to or read out while it's open
    const behind = [document.querySelector(".navbar"), document.getElementById("main-content"), document.querySelector("footer"), toTop].filter(Boolean);
    behind.forEach(el => el.inert = true);

    const close = function () {
      if (lightboxOpen !== box) return;
      lightboxOpen = null;
      closeLightbox = null;
      behind.forEach(el => el.inert = false);
      document.removeEventListener("keydown", onKey);
      box.classList.remove("open");
      setTimeout(() => box.remove(), 250);
      if (document.contains(img)) img.focus({ preventScroll: true });
    };
    const onKey = function (ev) {
      if (ev.key === "Escape") { ev.preventDefault(); close(); }
      // the close button is the only thing to focus in here, so Tab stays on it
      else if (ev.key === "Tab") { ev.preventDefault(); closeBtn.focus(); }
    };
    // a double click or double tap on an image used to open it and shut it
    // straight away, as the second click landed on the viewer. clicks on the
    // backdrop or picture right after it opens are ignored, the close button
    // always works
    // pressing the backdrop or picture would move focus off the close button
    // to nothing, so keyboard and screen reader users lose their place
    box.addEventListener("mousedown", function (ev) {
      if (!ev.target.closest(".lightbox-close")) ev.preventDefault();
    });
    const openedAt = performance.now();
    box.addEventListener("click", function (ev) {
      if (!ev.target.closest(".lightbox-close") && performance.now() - openedAt < 400) return;
      close();
    });
    document.addEventListener("keydown", onKey);
    lightboxOpen = box;
    closeLightbox = close;
    requestAnimationFrame(() => box.classList.add("open"));
    closeBtn.focus({ preventScroll: true });
  }

  document.addEventListener("click", function (e) {
    const img = e.target.closest(zoomable);
    if (img) openLightbox(img);
  });
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(zoomable)) {
      e.preventDefault();
      openLightbox(e.target);
    }
  });
  // a page change closes it rather than leaving it over the new page
  window.addEventListener("hashchange", function () {
    if (closeLightbox) closeLightbox();
  });

  // each case study is at #slug (eg #clash-hub). hash pages so the stars
  // keep running instead of restarting on every click
  const homeView = document.getElementById("homeView");
  const caseView = document.getElementById("caseView");
  let currentView = "home"; // the stars read this to know what to show

  // ~~~ the rail beside a case study ~~~
  // a case study can be eleven sections long and the list of them is only at
  // the top, so on wide screens a slim copy sits in the left margin once
  // you've scrolled past that list, and marks the section you're reading
  let railWatchers = [];

  function setUpRail() {
    railWatchers.forEach(watcher => watcher.disconnect());
    railWatchers = [];
    const rail = caseView.querySelector(".cs-rail");
    if (!rail || !("IntersectionObserver" in window)) return;
    const buttons = [...rail.querySelectorAll("button")];
    const sections = [...caseView.querySelectorAll(".cs-section")];

    // the section crossing a line a third of the way down the screen is the
    // one being read. before the first section reaches that line (you're
    // still at the top, where the full list is) nothing is, so the rail hides
    const crossing = new Set();
    const reading = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) crossing.add(entry.target);
        else crossing.delete(entry.target);
      });
      const at = sections.findIndex(section => crossing.has(section));
      rail.classList.toggle("show", at !== -1);
      if (at === -1) return;
      buttons.forEach(function (button, i) {
        button.classList.toggle("on", i === at);
        if (i === at) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });
    }, { rootMargin: "-33% 0px -66% 0px" });
    sections.forEach(section => reading.observe(section));
    railWatchers = [reading];
  }

  // long technical detail sits in parts that start closed (more() in
  // projects.js). under the section list a line says how many there are, with
  // one button to open or close the lot, for anyone who wants it all at once
  function setUpFolded() {
    const parts = [...caseView.querySelectorAll("details.cs-more")];
    const line = caseView.querySelector(".cs-folded");
    if (parts.length < 2) return;
    const button = line.querySelector("button");
    line.querySelector("span").textContent = `${parts.length} parts of this page with extra detail start closed, to keep it short.`;
    line.hidden = false;
    function label() {
      const allOpen = parts.every(part => part.open);
      button.textContent = allOpen ? "Close them all" : "Open them all";
      button.setAttribute("aria-pressed", String(allOpen));
    }
    button.addEventListener("click", function () {
      const open = !parts.every(part => part.open);
      parts.forEach(part => { part.open = open; });
      label();
    });
    parts.forEach(part => part.addEventListener("toggle", label));
  }
  // printing a case study prints the closed parts too
  window.addEventListener("beforeprint", function () {
    caseView.querySelectorAll("details.cs-more").forEach(part => { part.open = true; });
  });

  // project links only ever go to web pages or email, so anything else
  // (eg a javascript: link) is dropped rather than put on the page
  function safeUrl(url) {
    try {
      const parsed = new URL(url, location.href);
      return ["https:", "http:", "mailto:"].includes(parsed.protocol) ? url : "#";
    } catch {
      return "#";
    }
  }

  // a demo has its own css and js, eg css/sweet-demo.css and js/sweet-demo.js.
  // they download once you scroll within about a screen of the demo, so no
  // other page pays for them. if they fail, what was in the box stays
  const demoFiles = {};
  // the ?v= on this file, so theirs match it
  const version = new URL(document.querySelector('script[src*="js/app.js"]').src).search;
  function demoFile(tag, attributes) {
    return new Promise(function (resolve, reject) {
      const el = Object.assign(document.createElement(tag), attributes);
      el.onload = resolve;
      el.onerror = reject;
      document.head.appendChild(el);
    });
  }
  function loadDemo(box, name, mount) {
    const near = new IntersectionObserver(function (entries) {
      if (!entries.some(entry => entry.isIntersecting)) return;
      near.disconnect();
      demoFiles[name] = demoFiles[name] || Promise.all([
        demoFile("link", { rel: "stylesheet", href: `css/${name}.css${version}` }),
        demoFile("script", { src: `js/${name}.js${version}` })
      ]);
      demoFiles[name].then(function () {
        if (!box.isConnected) return; // moved on to another page while it loaded
        mount();
        box.classList.add("demo-ready");
      }).catch(function () {
        delete demoFiles[name]; // try again next time the page opens
        box.classList.add("demo-ready"); // stop holding the space
      });
    }, { rootMargin: "800px 0px" });
    near.observe(box);
  }

  function renderCase(project) {
    // the quick summary already gives my role, so the facts row doesn't say it again
    const sayRoleOnce = project.tldr && project.tldr.role;
    const factsHTML = project.facts.filter(([label]) => !(sayRoleOnce && label === "My role")).map(([label, value]) =>
      `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("");

    // a case study with something to try gets a button that goes straight to it
    const tryHTML = hasDemo(project) ? `<button type="button" class="btn btn-main cs-try">Try it on this page ↓</button>` : "";
    const linksHTML = tryHTML + project.links.map(([label, url]) =>
      `<a class="btn btn-second" href="${esc(safeUrl(url))}">${esc(label)}</a>`).join("");

    // section ids come from their titles, eg "The API wall" becomes cs-the-api-wall
    const sectionId = title => "cs-" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    const processHTML = project.sections.map((section, i) =>
      `<li><button type="button" data-jump="${esc(sectionId(section.title))}"><span>${i + 1}</span>${esc(section.title)}</button></li>`).join("");

    // the same list again, for the rail that follows you down a long case study
    const railHTML = project.sections.map((section, i) =>
      `<li><button type="button" data-jump="${esc(sectionId(section.title))}"><span aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>${esc(section.title)}</button></li>`).join("");

    const sectionsHTML = project.sections.map((section, i) => `
      <section class="cs-section" id="${esc(sectionId(section.title))}">
        <div class="cs-num" aria-hidden="true">${String(i + 1).padStart(2, "0")}</div>
        <div class="cs-body">
          <h2>${esc(section.title)}</h2>
          ${section.html}
        </div>
      </section>`).join("");

    // the 30 second version, for anyone skimming before they decide to read on
    const t = project.tldr;
    // problem, my role, what I did and the result, then the strongest
    // evidence with a jump to the section that backs it up
    const evidenceHTML = t && t.evidence ? `
        <div class="cs-tldr-evidence"><span>Strongest evidence</span><p>${esc(t.evidence[0])}
          <button type="button" class="cs-tldr-jump" data-jump="${esc(sectionId(t.evidence[1]))}">See it →</button></p></div>` : "";
    const tldrHTML = t ? `
      <div class="cs-tldr" aria-label="Quick summary">
        <div><span>Problem</span><p>${esc(t.problem)}</p></div>
        ${t.role ? `<div><span>My role</span><p>${esc(t.role)}</p></div>` : ""}
        <div><span>What I did</span><p>${esc(t.did)}</p></div>
        <div class="cs-tldr-result"><span>Result</span><p>${esc(t.result)}</p></div>${evidenceHTML}
      </div>` : "";

    // next project at the bottom, skipping any without a page
    // "Next project" runs through the main projects first, then the other 3D
    // sites, then the earlier ones
    const withPages = mainProjects.concat(shelfProjects, earlierProjects).filter(p => p.sections.length);
    const next = withPages[(withPages.indexOf(project) + 1) % withPages.length];

    caseView.innerHTML = `
      <div class="container">
        <a class="cs-back" href="#projects">← All projects</a>
        <header class="cs-head">
          <div class="badges cs-badges">${badgesFor(project)}${project.status ? `<span class="badge badge-status">${esc(project.status)}</span>` : ""}</div>
          <h1>${esc(project.title)}</h1>
          <p class="cs-lede">${esc(project.summary)}</p>
          <div class="buttons">${linksHTML}</div>
        </header>
        ${project.cover ? `<img class="cs-cover" src="img/${esc(project.cover)}"${imgSet(project.cover, "(max-width: 760px) 100vw, 1100px")}${dims(project.cover)} alt="${esc(project.title)}">` : ""}
        ${tldrHTML}
        <dl class="cs-facts">${factsHTML}</dl>
        <nav class="cs-process" aria-label="Case study sections">
          <h2>The process</h2>
          <ol>${processHTML}</ol>
          <p class="cs-folded" hidden><span></span> <button type="button" class="cs-open-all" aria-pressed="false">Open them all</button></p>
        </nav>
        ${sectionsHTML}
        <nav class="cs-rail" aria-label="On this page">
          <ol>${railHTML}</ol>
        </nav>
        <a class="cs-back cs-back-end" href="#projects">← All projects</a>
        <a class="cs-next" href="#${esc(next.slug)}">
          <span>Next project</span>
          <b>${esc(next.title)} →</b>
        </a>
      </div>`;

    // each plain figure gets its shape and real width as CSS variables, so
    // the stylesheet can size it before it loads (see img.sized in site.css).
    // framed and side by side pictures already have a set width
    caseView.querySelectorAll(".cs-fig img[width][height]").forEach(function (img) {
      if (img.closest(".cs-pair, .cs-trio, .frame-browser, .frame-phone, .cs-compare, .live-demo")) return;
      img.style.setProperty("--ratio", (img.getAttribute("width") / img.getAttribute("height")).toFixed(4));
      // a picture with a small and a big version is drawn at the width its
      // "sizes" says (760px, see imgSet in projects.js), not its real width
      img.style.setProperty("--natural", img.hasAttribute("srcset") ? "760px" : img.getAttribute("width") + "px");
      img.classList.add("sized");
    });

    // chart widths and staggers, set through the style API (see charts.js)
    applyChartStyles(caseView);
    caseView.querySelectorAll(".fc-scroll").forEach(setUpFlowChart);

    setUpRail();
    setUpFolded();

    // images that open full size can be reached and opened from the keyboard
    caseView.querySelectorAll(zoomable).forEach(function (img) {
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-label", "View full size: " + (img.alt || "image"));
    });

    // before and after pictures you wipe between
    caseView.querySelectorAll(".cs-compare").forEach(setUpCompare);

    // testing logs fill themselves in from testing.md
    caseView.querySelectorAll(".test-log").forEach(loadTestLog);

    // the demos only download when you get near them
    caseView.querySelectorAll(".sweet-demo").forEach(box => loadDemo(box, "sweet-demo", () => window.sweetDemo(box)));
    caseView.querySelectorAll(".canopy-demo").forEach(box => loadDemo(box, "canopy-demo", () => window.CanopyDemo.mount(box)));
    caseView.querySelectorAll(".tm-demo").forEach(box => loadDemo(box, "tm-demo", () => window.tmDemo(box)));
    caseView.querySelectorAll(".mitochondrion-demo").forEach(box => loadDemo(box, "mitochondrion-demo", () => window.mitochondrionDemo(box)));
    caseView.querySelectorAll(".live-demo").forEach(box => loadDemo(box, "live-demo", () => window.liveDemo(box)));

    // clips play on their own (muted has to be set in code for browsers to
    // allow that), unless motion is turned down, then they wait with controls
    const stillPlease = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // a film waits for its play button. the video is only made, and so only
    // fetched, when that's pressed. it takes the still picture's place
    caseView.querySelectorAll(".cs-film").forEach(function (box) {
      const frame = box.querySelector(".film-box");
      const still = frame.querySelector(".film-poster");
      frame.querySelector(".film-play").addEventListener("click", function () {
        const video = document.createElement("video");
        video.controls = true;
        video.muted = true;
        video.playsInline = true;
        video.poster = still.currentSrc || still.src;
        if (still.width && still.height) { video.width = still.width; video.height = still.height; }
        video.src = box.dataset.film;
        frame.replaceChildren(video);
        video.play().catch(() => {});
        // keyboard users land on the film's own controls
        video.focus();
      });
    });

    caseView.querySelectorAll(".cs-clip:not(.cs-film) video").forEach(function (video) {
      video.muted = true;
      if (stillPlease) {
        video.removeAttribute("autoplay");
        video.pause();
        video.controls = true;
      } else {
        video.play().catch(() => { video.controls = true; });
      }
    });

    // the process steps scroll to their section (the address bar is already
    // being used for the page, so these can't be normal #links)
    // "Try it on this page" scrolls to the demo itself, which loads as it
    // comes near, and moves keyboard focus there too
    const tryButton = caseView.querySelector(".cs-try");
    if (tryButton) {
      tryButton.addEventListener("click", function () {
        const demo = caseView.querySelector(DEMO_BOXES);
        demo.scrollIntoView({ behavior: calmMotion.matches ? "auto" : "smooth", block: "center" });
        demo.setAttribute("tabindex", "-1");
        demo.focus({ preventScroll: true });
      });
    }

    caseView.querySelectorAll("[data-jump]").forEach(function (button) {
      button.addEventListener("click", function () {
        const section = document.getElementById(button.dataset.jump);
        section.scrollIntoView({ behavior: "smooth" });
        // keyboard users land in the section too, not back at the button
        const heading = section.querySelector("h2");
        if (heading) {
          heading.setAttribute("tabindex", "-1");
          heading.classList.add("focus-target");
          heading.focus({ preventScroll: true });
        }
      });
    });
  }

  // every "page" is a view, only one shows at a time
  const views = {
    home: homeView,
    projects: document.getElementById("workView"),
    about: document.getElementById("aboutView"),
    contact: document.getElementById("contactView"),
    case: caseView,
    notfound: document.getElementById("notFoundView")
  };

  // links that point at a section inside a page, eg #skills lives on About
  const sectionPages = { skills: "about", "say-hello": "home" };

  // new pages start at the top straight away. the site scrolls smoothly
  // everywhere else, which made a new page glide up from the old spot
  function jumpToTop() {
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // the page you land on fades and rises in, instead of just switching.
  // skipped on first load and for anyone who has motion turned down
  let firstView = true;
  // read every page change, so turning reduced motion on while the site is
  // open counts straight away (the CSS stops the fade, so it never ended)
  const calmMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function showView(name) {
    // a page you leave mid fade drops its fade, so it isn't left half faded
    Object.entries(views).forEach(([key, el]) => {
      el.hidden = key !== name;
      if (key !== name) el.classList.remove("page-in");
    });
    const el = views[name];
    if (!firstView && !calmMotion.matches) {
      el.classList.remove("page-in");
      void el.offsetWidth; // restarts the animation if it's the same page, eg next project
      el.classList.add("page-in");
      // only the page's own fade ending counts: animations inside the page
      // bubble up here too and used to cut the fade short. added once per
      // page, it used to add another listener every visit
      if (!el.pageInDone) {
        el.pageInDone = function (ev) {
          if (ev.target === el && ev.animationName === "page-in") el.classList.remove("page-in");
        };
        el.addEventListener("animationend", el.pageInDone);
      }
    }
    firstView = false;
    currentView = name;
    document.body.dataset.view = name;
    fadeImages(el);
  }

  // and turned on part way through a fade, the CSS stops it there, so it
  // never ends. drop it
  calmMotion.addEventListener("change", function () {
    if (calmMotion.matches) Object.values(views).forEach(el => el.classList.remove("page-in"));
  });

  // images fade in as they load instead of popping in
  function fadeImages(root) {
    root.querySelectorAll("img:not(.loaded)").forEach(function (img) {
      const done = () => img.classList.add("loaded");
      if (img.complete && img.naturalWidth) done();
      else {
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      }
    });
  }

  // ~~~ About timeline ~~~
  // on phones and tablets the teal star moves down the list as you scroll,
  // to whichever step has passed a line 40% of the way down the screen, and
  // the dotted line it has come down turns teal. on a computer the top one
  // stays teal (what I'm doing now), as there the list fits on screen
  const timeline = document.querySelector(".timeline");
  const touchScreen = window.matchMedia("(hover: none)");
  if (timeline) {
    const steps = [...timeline.children];
    let queued = false;
    const lightStep = function () {
      queued = false;
      if (!timeline.classList.contains("follow")) return;
      let lit = 0;
      // the steps have no size while About is hidden, so it starts at the top
      if (currentView === "about") {
        const line = window.innerHeight * 0.4;
        steps.forEach((step, i) => { if (step.getBoundingClientRect().top + 12 <= line) lit = i; });
        // the last steps can't reach the line on a short page, so the
        // bottom of the page lights the last one
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) lit = steps.length - 1;
      }
      steps.forEach((step, i) => {
        step.classList.toggle("lit", i === lit);
        step.classList.toggle("passed", i < lit);
      });
    };
    const follow = function () {
      timeline.classList.toggle("follow", touchScreen.matches);
      if (!touchScreen.matches) steps.forEach(step => step.classList.remove("lit", "passed"));
      lightStep();
    };
    // at most once a frame, however fast the scroll events come in
    window.addEventListener("scroll", function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(lightStep);
    }, { passive: true });
    window.addEventListener("hashchange", () => requestAnimationFrame(lightStep));
    touchScreen.addEventListener("change", follow);
    follow();
  }

  // looks at the address and shows the right page
  function route() {
    // old links to #work still land on the Projects page
    const slug = location.hash.slice(1) === "work" ? "projects" : location.hash.slice(1);
    const project = projects.find(p => p.slug === slug && p.sections.length);

    if (project) {
      renderCase(project);
      showView("case");
      document.title = project.title + " · Arleia Hebberd";
      jumpToTop();
    } else if (views[slug] && slug !== "case" && slug !== "notfound") {
      showView(slug);
      document.title = (slug === "home" ? "" : slug[0].toUpperCase() + slug.slice(1) + " · ") + "Arleia Hebberd";
      jumpToTop();
    } else if (!slug || sectionPages[slug] || document.getElementById(slug)) {
      // no hash is home. a hash for a section (eg #skills) shows its page
      // and scrolls to it
      showView(sectionPages[slug] || "home");
      document.title = "Arleia Hebberd · Portfolio";
      const target = slug && document.getElementById(slug);
      if (target) requestAnimationFrame(() => target.scrollIntoView());
      else jumpToTop();
    } else {
      // anything else is a link that doesn't go anywhere. it used to quietly
      // show Home, which looked like the link worked but went to the wrong place
      showView("notfound");
      document.title = "Page not found · Arleia Hebberd";
      jumpToTop();
    }
  }

  // after a page change, focus goes to the new page's heading so keyboard
  // and screen reader users carry on from the top of the new page instead
  // of a link that's no longer on screen, and the page name is announced.
  // not on first load, the browser handles that itself
  const pageAnnounce = document.getElementById("pageAnnounce");
  let routedOnce = false;
  function arrive(target) {
    if (!routedOnce) { routedOnce = true; return; }
    const view = views[currentView];
    const heading = target || view.querySelector("h1") || view.querySelector("h2");
    if (heading) {
      if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
      heading.classList.add("focus-target");
      heading.focus({ preventScroll: true });
    }
    // cleared first so the same page name is still read out if it repeats
    pageAnnounce.textContent = "";
    setTimeout(() => { pageAnnounce.textContent = document.title.replace(" · Arleia Hebberd", "") + " page"; }, 60);
  }

  // the site changes page without reloading, so a phone stays pinch zoomed
  // in when you open a new page. on a page change it briefly caps the zoom
  // at 1, which makes the browser zoom back out, then puts the normal
  // setting straight back so you can still pinch to zoom on the new page
  let viewportMeta = document.querySelector('meta[name="viewport"]');
  const viewportDefault = viewportMeta.getAttribute("content");
  let zoomRestore = 0, zoomFlip = false;
  // swaps in a fresh tag, as the browser can skip a setting it's already seen
  function setViewport(content) {
    const fresh = viewportMeta.cloneNode();
    fresh.setAttribute("content", content);
    viewportMeta.replaceWith(fresh);
    viewportMeta = fresh;
  }
  function resetZoom() {
    const vv = window.visualViewport;
    if (!vv || vv.scale <= 1.01) return;
    // two ways of saying the same cap, so it's never a repeat
    zoomFlip = !zoomFlip;
    setViewport(viewportDefault + (zoomFlip ? ", maximum-scale=1" : ", maximum-scale=1.0"));
    clearTimeout(zoomRestore);
    zoomRestore = setTimeout(() => setViewport(viewportDefault), 300);
  }

  // the Back button used to bring the old zoom back, as the browser saves
  // the zoom and scroll of each page in its history and puts them back
  // after the page has changed. every page change already sets its own
  // scroll, so the browser's saved one isn't needed
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  // after Back or Forward the browser keeps putting the saved zoom back for
  // a moment, so it keeps checking for about a second after a page change
  let zoomWatch = 0;
  function watchZoom() {
    const until = performance.now() + 1000;
    clearInterval(zoomWatch);
    resetZoom();
    zoomWatch = setInterval(function () {
      resetZoom();
      if (performance.now() > until) clearInterval(zoomWatch);
    }, 100);
  }

  // visitor stats with GoatCounter: no cookies, nothing stored on the
  // visitor's device and no personal data, so no cookie banner is needed.
  // rather than loading their script, this sends the one request it would
  // make, so no outside code runs on the site.
  // to stop counting your own visits on a device, open the site once with
  // ?nostats on the end of the address (and ?stats to start again)
  const STATS_CODE = "";
  try {
    const q = new URLSearchParams(location.search);
    if (q.has("nostats")) localStorage.setItem("nostats", "1");
    if (q.has("stats")) localStorage.removeItem("nostats");
  } catch (e) { /* storage blocked, just carry on */ }
  let countedOnce = false;
  function countVisit() {
    let skip = false;
    try { skip = localStorage.getItem("nostats") === "1"; } catch (e) {}
    // not on a test copy, a robot browser or your own devices
    if (!STATS_CODE || skip || navigator.webdriver || location.protocol === "file:" ||
        /^(localhost|127\.|\[::1\]|.*\.local$)/.test(location.hostname)) return;
    const params = new URLSearchParams({
      p: "/" + (location.hash.slice(1) || "home"),
      t: document.title,
      s: [screen.width, screen.height, window.devicePixelRatio || 1].join(","),
      rnd: Math.random().toString(36).slice(2)
    });
    // where they came from, eg LinkedIn or a job site, on the first page only
    if (!countedOnce && document.referrer && !document.referrer.startsWith(location.origin)) params.set("r", document.referrer);
    countedOnce = true;
    const url = "https://" + STATS_CODE + ".goatcounter.com/count?" + params;
    try {
      if (!(navigator.sendBeacon && navigator.sendBeacon(url))) fetch(url, { mode: "no-cors", keepalive: true }).catch(() => {});
    } catch (e) { /* stats should never break the site */ }
  }

  window.addEventListener("hashchange", function () {
    watchZoom();
    route();
    arrive(sectionTarget());
    countVisit();
  });
  route();
  arrive();
  countVisit();

  // links to a section inside a page (eg #skills) focus that section
  function sectionTarget() {
    const slug = location.hash.slice(1);
    if (!sectionPages[slug]) return null;
    const section = document.getElementById(slug);
    return section && (section.querySelector("h2") || section);
  }


  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // Stars
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

  // if someone's device is set to reduce motion, they get a still sky instead
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // adds "loaded" to the body, which fades the hero text in (see the CSS),
  // then types my name out one letter at a time and inks in the landscape
  // wait for the fonts (or 1.5s max) so the name doesn't jump when Sora swaps in
  const fontsReady = Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise(r => setTimeout(r, 1500))
  ]);

  let typingStarted = false;
  function showHeroText() {
    if (typingStarted) return;
    typingStarted = true;
    fontsReady.then(startHero);
  }

  function startHero() {
    document.body.classList.add("loaded");
    if (window.inkLandscape) window.inkLandscape();

    const nameEl = document.getElementById("typedName");
    const hero = document.querySelector(".hero");
    const fullName = nameEl.textContent;
    if (reduceMotion) {
      hero.classList.add("typed");
      nameEl.classList.add("done");
      return;
    }

    nameEl.textContent = "";
    let i = 0;
    function typeNext() {
      nameEl.textContent = fullName.slice(0, ++i);
      if (i < fullName.length) {
        // a tiny bit of random so it feels like real typing, and a pause at the space
        const wait = fullName[i - 1] === " " ? 220 : 70 + Math.random() * 70;
        setTimeout(typeNext, wait);
      } else {
        setTimeout(() => hero.classList.add("typed"), 250);
        // the cursor goes once the name is done
        setTimeout(() => nameEl.classList.add("done"), 1400);
      }
    }
    setTimeout(typeNext, 500);
  }

  // live Christchurch time in the top line, like a little status bar
  function updateClock() {
    const time = new Intl.DateTimeFormat("en-NZ", {
      timeZone: "Pacific/Auckland",
      hour: "numeric",
      minute: "2-digit",
      weekday: "short"
    }).format(new Date());
    document.getElementById("nzTime").textContent = time.replace(",", " ·");
    document.querySelectorAll(".nz-time").forEach(el => el.textContent = time.replace(",", " ·"));
  }
  updateClock();
  setInterval(updateClock, 30000);


  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // Night to storm
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // the page goes from night to a stormy slate near the bottom

  const night = { night: "#0c0f15", inkLine: "#ebe6da", trail: "#ffd98a", text: "#efebe2", textSoft: "#cfcabe", grey: "#a29d92", aqua: "#7fe3d4" };
  // text stays light the whole way so it doesn't feel like a jump
  const storm = { night: "#3d474f", inkLine: "#e9eef1", trail: "#ffd98a", text: "#f3f5f6", textSoft: "#d6dde1", grey: "#b3bdc4", aqua: "#86ece0" };

  function mix(a, b, t) {
    const from = parseInt(a.slice(1), 16);
    const to = parseInt(b.slice(1), 16);
    const channel = shift => Math.round(((from >> shift) & 255) + (((to >> shift) & 255) - ((from >> shift) & 255)) * t);
    return "#" + ((1 << 24) + (channel(16) << 16) + (channel(8) << 8) + channel(0)).toString(16).slice(1);
  }

  let lastJourney = -1;

  // tied to the last drawing on the page (Takapō on home, alps on About) so
  // it changes over art not text. eases a bit each frame so it's smooth
  let journeyNow = 0;
  let journeyTarget = 0;
  let journeyRunning = false;

  function journeyGoal() {
    let scene = null;
    if (currentView === "home") scene = homeView.querySelector('svg[data-vista="takapo"]');
    if (currentView === "about") scene = document.querySelector('#aboutView svg[data-vista="alps"]');
    if (!scene) return 0;
    const box = scene.getBoundingClientRect();
    const vh = window.innerHeight;
    // spread over the drawing plus most of a screen of scrolling, so the
    // storm eases in gradually. phones used to flip it all at once, which
    // looked like a patch switching on
    const t = Math.min(1, Math.max(0, (vh * 0.9 - box.top) / (box.height + vh * 0.9)));
    return t * t * (3 - 2 * t);
  }

  function updateJourney() {
    journeyTarget = journeyGoal();
    if (!journeyRunning) {
      journeyRunning = true;
      requestAnimationFrame(stepJourney);
    }
  }

  let journeyTick = 0;
  function stepJourney(now) {
    // per second rather than per frame, so it's the same on fast screens
    const frames = journeyTick ? Math.min(4, (now - journeyTick) / 16.667) : 1;
    journeyTick = now;
    journeyNow += (journeyTarget - journeyNow) * (reduceMotion ? 1 : 1 - Math.pow(0.94, frames));
    if (Math.abs(journeyTarget - journeyNow) < 0.001) journeyNow = journeyTarget;
    paintJourney(journeyNow);
    if (journeyNow !== journeyTarget) requestAnimationFrame(stepJourney);
    else {
      journeyRunning = false;
      journeyTick = 0;
    }
  }

  let lastPainted = -1;
  function paintJourney(t) {
    // only repaint in small steps. each change restyles the whole page
    // (that was most of the lag on About), and 40 steps across the whole
    // change is still too fine to see
    const colourSteps = window.innerWidth < 760 ? 24 : 40; // phones get fewer
    t = Math.round(t * colourSteps) / colourSteps;
    if (t === lastPainted) return;
    lastPainted = t;
    document.querySelector(".storm").classList.toggle("off", t < 0.01);
    document.documentElement.classList.toggle("no-storm", t < 0.01);
    if (Math.abs(t - lastJourney) < 0.001) return;
    lastJourney = t;

    // text flips quickly around the middle so it's always readable
    const textT = Math.min(1, Math.max(0, (t - 0.35) / 0.3));
    const root = document.documentElement.style;
    root.setProperty("--night", mix(night.night, storm.night, t));
    root.setProperty("--ink-line", mix(night.inkLine, storm.inkLine, t));
    root.setProperty("--trail", mix(night.trail, storm.trail, t));
    root.setProperty("--text", mix(night.text, storm.text, textT));
    root.setProperty("--text-soft", mix(night.textSoft, storm.textSoft, textT));
    root.setProperty("--grey", mix(night.grey, storm.grey, textT));
    root.setProperty("--aqua", mix(night.aqua, storm.aqua, textT));
    root.setProperty("--line", "rgba(235, 238, 240, " + (0.12 + t * 0.04).toFixed(3) + ")");
    root.setProperty("--age", t.toFixed(3));
    // the stars fade out as the mist comes in
    document.getElementById("stars").style.opacity = (1 - t * 0.9).toFixed(3);
    document.documentElement.style.colorScheme = "dark";
  }

  // ~~~ Contact form ~~~
  // sends through Formspree (free, no server needed) straight to my inbox.
  // if that ever fails it opens their mail app instead
  const FORM_ENDPOINT = "https://formspree.io/f/maejjpdj";
  const MY_EMAIL = "arleia.hebberd@outlook.com";

  const contactForm = document.getElementById("contactForm");
  const formNote = contactForm.querySelector(".form-note");
  const formButton = contactForm.querySelector("button");
  if (FORM_ENDPOINT) formNote.textContent = "Goes straight to my inbox. I'll reply within a couple of days.";

  function openMailApp(data) {
    const subject = "Hello from " + data.get("name");
    const body = data.get("message") + "\n\n" + data.get("name") + "\n" + data.get("email");
    window.location.href = "mailto:" + MY_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  // the browser accepts an email like "a@b", but Formspree wants a full
  // address with a dot in the domain, so check for that before sending
  const emailInput = contactForm.querySelector("input[name=email]");
  emailInput.addEventListener("input", () => emailInput.setCustomValidity(""));

  // Formspree says why it turned a message down (eg the email isn't valid).
  // that reason is shown, as the person can fix it, instead of opening
  // their email app
  class Refused extends Error {}
  async function refusal(response) {
    try {
      const body = await response.json();
      const reasons = (body.errors || []).map(e => e.message).filter(Boolean);
      return reasons.length ? reasons.join(". ") : body.error || "";
    } catch {
      return "";
    }
  }

  let sending = false;
  contactForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    // one send at a time, a double click or double Enter won't send it twice
    if (sending) return;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailInput.value.trim())) {
      emailInput.setCustomValidity("Please enter your full email address, like name@example.com");
      emailInput.reportValidity();
      return;
    }
    const data = new FormData(contactForm);
    // maxlength only stops typing and pasting, so the limits are checked
    // here too in case a script filled the form in
    const tooLong = [...contactForm.querySelectorAll("[maxlength]")].find(field => field.value.length > field.maxLength);
    if (tooLong) {
      formNote.textContent = "That's a bit long to send. Please shorten your " + tooLong.name + " and try again.";
      return;
    }
    // the hidden box only gets filled in by spam bots
    if (data.get("_gotcha")) return;
    if (!FORM_ENDPOINT) return openMailApp(data);

    sending = true;
    formButton.disabled = true;
    formButton.textContent = "Sending...";
    contactForm.setAttribute("aria-busy", "true");
    // gives up after 15 seconds so the button can't get stuck on Sending...
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), 15000);
    try {
      const response = await fetch(FORM_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" }, signal: timeout.signal });
      // 4xx: Formspree got it but won't send it, so say why. anything else
      // (it's down, no connection) falls back to their email app below
      if (response.status >= 400 && response.status < 500) throw new Refused(await refusal(response));
      if (!response.ok) throw new Error(response.status);
      contactForm.reset();
      formNote.textContent = "Thanks, that's sent. I'll be in touch soon.";
      formButton.textContent = "Sent ✓";
      // the message flies off as a bird and joins the flock in the drawing
      // below. it's only decoration, so if it ever fails the send still
      // counts as sent
      try { if (window.sendFlight) window.sendFlight(formButton); } catch { /* the message is still sent */ }
      // the button comes back after a few seconds so they can send another
      setTimeout(function () {
        formButton.textContent = "Send message";
        formButton.disabled = false;
      }, 4000);
    } catch (error) {
      if (error instanceof Refused) {
        // what they typed stays in the form so they can fix it and resend
        formNote.textContent = "That didn't send" + (error.message ? ": " + error.message + "." : ".") + " Please check your details and try again.";
        formButton.textContent = "Send message";
        formButton.disabled = false;
        return;
      }
      // what they typed stays in the form, and their email app opens with it too
      formNote.textContent = "That didn't send, so I've opened your email app instead.";
      formButton.textContent = "Send message";
      formButton.disabled = false;
      openMailApp(data);
    } finally {
      clearTimeout(timer);
      sending = false;
      contactForm.removeAttribute("aria-busy");
    }
  });

  let journeyQueued = false;
  window.addEventListener("scroll", function () {
    if (journeyQueued) return;
    journeyQueued = true;
    requestAnimationFrame(function () {
      journeyQueued = false;
      updateJourney();
    });
  }, { passive: true });
  window.addEventListener("resize", updateJourney);
  window.addEventListener("hashchange", () => requestAnimationFrame(updateJourney));
  updateJourney();

  // if three.js fails to load for any reason, still show the text so the page works
  if (!window.THREE) {
    showHeroText();
  } else {
    // every three.js project needs these three things: a scene, a camera, and a renderer
    const canvas = document.getElementById("stars");
    // alpha so the deep navy gradient behind the canvas (in the CSS) shows through.
    // if WebGL isn't available this throws, so the whole starfield is wrapped
    // in a try and the page carries on without it (see the catch at the end)
    try {
    // antialiasing only smooths hard edges, and the scene is all soft star
    // dots and glows, so phones go without it. it's one of the most
    // expensive settings for a phone's graphics chip
    const phoneScreen = window.innerWidth < 760 || window.matchMedia("(pointer: coarse)").matches;

    // ~~~ Rendering quality ~~~
    // four levels, picked once from what the device says about itself.
    // stars: how many background stars. sharpness: the most canvas pixels
    // drawn per screen pixel. smooth: antialiasing, which only softens hard
    // edges and costs a phone's graphics chip a lot. the frame-rate check in
    // animate() still turns the sharpness down on any device that struggles,
    // so a wrong guess here corrects itself
    const QUALITY = {
      low: { stars: 1000, sharpness: 1.5, smooth: false },
      balanced: { stars: window.innerWidth < 600 ? 1800 : 3000, sharpness: 2, smooth: false },
      high: { stars: 4500, sharpness: 2, smooth: true },
      ultra: { stars: 7000, sharpness: 2, smooth: true }
    };
    const cores = navigator.hardwareConcurrency || 4;
    const memory = navigator.deviceMemory || 4; // in GB, browsers cap what they report at 8
    const savingData = navigator.connection && navigator.connection.saveData;
    const qualityName = savingData || memory <= 2 || cores <= 2 ? "low"
      : phoneScreen ? "balanced"
        : cores >= 12 && memory >= 8 && window.innerWidth >= 1920 ? "ultra"
          : "high";
    const quality = QUALITY[qualityName];
    // so it can be seen in the browser's inspector, and by the tests
    document.documentElement.dataset.quality = qualityName;

    // ask for the WebGL context here, with the same settings three.js would
    // use, and hand it over. that way a browser with no WebGL (found by
    // running the tests in Firefox on a machine with no graphics card) is
    // spotted quietly, without three.js writing an error to the console
    const glSettings = { alpha: true, depth: true, stencil: true, antialias: quality.smooth, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "default" };
    const gl = canvas.getContext("webgl2", glSettings) || canvas.getContext("webgl", glSettings) || canvas.getContext("experimental-webgl", glSettings);
    if (!gl) throw new Error("WebGL isn't available in this browser");
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, context: gl, antialias: quality.smooth, alpha: true });
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.z = 60;

    // star images are drawn on small hidden canvases, no image files needed.
    // drawn big (128-512px) so they stay sharp on retina screens
    function canvasTexture(size, draw) {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      draw(c.getContext("2d"), size);
      const texture = new THREE.CanvasTexture(c);
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      return texture;
    }

    // background stars: a crisp bright point with a faint halo, not a blurry blob
    const starTexture = canvasTexture(128, function (ctx, size) {
      const half = size / 2;
      const glow = ctx.createRadialGradient(half, half, 0, half, half, half);
      glow.addColorStop(0, "rgba(255, 255, 255, 1)");
      glow.addColorStop(0.08, "rgba(255, 255, 255, 1)");
      glow.addColorStop(0.22, "rgba(255, 255, 255, 0.45)");
      glow.addColorStop(0.5, "rgba(255, 255, 255, 0.08)");
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);
    });

    // bright stars (Matariki, project stars): wider glow plus the thin
    // four-point spikes you see on bright stars in telescope photos
    const brightTexture = canvasTexture(256, function (ctx, size) {
      const half = size / 2;
      const glow = ctx.createRadialGradient(half, half, 0, half, half, half);
      glow.addColorStop(0, "rgba(255, 255, 255, 1)");
      glow.addColorStop(0.05, "rgba(255, 255, 255, 1)");
      glow.addColorStop(0.15, "rgba(255, 255, 255, 0.5)");
      glow.addColorStop(0.4, "rgba(255, 255, 255, 0.1)");
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);

      ctx.globalCompositeOperation = "lighter";
      [0, Math.PI / 2].forEach(function (angle) {
        ctx.save();
        ctx.translate(half, half);
        ctx.rotate(angle);
        const spike = ctx.createLinearGradient(-half, 0, half, 0);
        spike.addColorStop(0, "rgba(255, 255, 255, 0)");
        spike.addColorStop(0.5, "rgba(255, 255, 255, 0.55)");
        spike.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = spike;
        ctx.fillRect(-half, -1, size, 2);
        ctx.restore();
      });
    });

    // project stars: same spikes but a tight core, the glow drops off
    // fast so there's no fuzzy halo round them
    const crispTexture = canvasTexture(256, function (ctx, size) {
      const half = size / 2;
      const glow = ctx.createRadialGradient(half, half, 0, half, half, half);
      glow.addColorStop(0, "rgba(255, 255, 255, 1)");
      glow.addColorStop(0.035, "rgba(255, 255, 255, 1)");
      glow.addColorStop(0.08, "rgba(255, 255, 255, 0.25)");
      glow.addColorStop(0.16, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);

      ctx.globalCompositeOperation = "lighter";
      [0, Math.PI / 2].forEach(function (angle) {
        ctx.save();
        ctx.translate(half, half);
        ctx.rotate(angle);
        const spike = ctx.createLinearGradient(-half, 0, half, 0);
        spike.addColorStop(0.1, "rgba(255, 255, 255, 0)");
        spike.addColorStop(0.5, "rgba(255, 255, 255, 0.7)");
        spike.addColorStop(0.9, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = spike;
        ctx.fillRect(-half, -1, size, 2);
        ctx.restore();
      });
    });

    // the haze around Matariki: lots of soft overlapping blobs so it looks
    // like a cloud rather than a perfect circle
    const hazeTexture = canvasTexture(512, function (ctx, size) {
      for (let i = 0; i < 26; i++) {
        const x = size * (0.3 + Math.random() * 0.4);
        const y = size * (0.3 + Math.random() * 0.4);
        const rad = size * (0.12 + Math.random() * 0.2);
        const blob = ctx.createRadialGradient(x, y, 0, x, y, rad);
        blob.addColorStop(0, "rgba(255, 255, 255, 0.09)");
        blob.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = blob;
        ctx.fillRect(0, 0, size, size);
      }
    });

    // ~~~ Starfield ~~~
    // how many depends on the quality level, so a phone isn't asked for 4500
    const starCount = quality.stars;
    const starPositions = new Float32Array(starCount * 3); // x, y, z for every star
    const starColours = new Float32Array(starCount * 3);   // r, g, b for every star
    const starPhases = new Float32Array(starCount);        // where each star is in its twinkle

    // white, pale blue, pale aqua and pale violet, so it's not all plain white
    const tints = [[1, 1, 1], [0.85, 0.9, 1], [0.75, 0.95, 0.92], [0.85, 0.8, 1]];

    for (let i = 0; i < starCount; i++) {
      // scatter each star somewhere in a big box in front of the camera
      starPositions[i * 3] = (Math.random() - 0.5) * 320;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 220;
      starPositions[i * 3 + 2] = -400 + Math.random() * 450;

      // random brightness, tinted one of the four colours above
      const tint = tints[i % 4];
      // cubed so most stars are faint and only a few are bright, like a real sky
      const brightness = 0.22 + Math.random() ** 3 * 0.9;
      starColours[i * 3] = tint[0] * brightness;
      starColours[i * 3 + 1] = tint[1] * brightness;
      starColours[i * 3 + 2] = tint[2] * brightness;
      starPhases[i] = Math.random();
    }

    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute("color", new THREE.BufferAttribute(starColours, 3));
    starGeometry.setAttribute("phase", new THREE.BufferAttribute(starPhases, 1));

    // the stars drift towards you and twinkle. both used to be done (or not
    // done at all, for the twinkle) in JavaScript: every frame it moved all
    // 4500 stars one by one and sent the whole list to the graphics card
    // again. now the card does it in this small shader from two numbers,
    // how far the sky has drifted and what the time is, so nothing is
    // re-sent and each star can twinkle to its own beat for free
    const starMaterial = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: starTexture },
        drift: { value: 0 },      // how far the stars have moved towards the camera
        size: { value: 1.4 },     // star size in scene units
        scale: { value: 1 },      // turns scene units into pixels, set on resize
        time: { value: 0 },
        opacity: { value: 1 },
        twinkle: { value: reduceMotion ? 0 : 0.4 } // how much a star dims at the bottom of a twinkle
      },
      vertexShader: `
        attribute float phase;
        uniform float drift;
        uniform float size;
        uniform float scale;
        uniform float time;
        uniform float twinkle;
        varying vec3 starColour;
        void main() {
          // a star that passes the camera (z 60) comes back in at the far end
          vec3 place = position;
          place.z = mod(place.z + drift + 390.0, 450.0) - 390.0;
          vec4 seen = modelViewMatrix * vec4(place, 1.0);
          gl_Position = projectionMatrix * seen;
          // further away is smaller
          gl_PointSize = size * scale / -seen.z;
          // mostly full brightness, with a short dip now and then. each star
          // has its own speed and starting point so they never pulse together
          float wave = sin(time * (0.7 + phase * 1.6) + phase * 44.0) * 0.5 + 0.5;
          starColour = color * (1.0 - twinkle * smoothstep(0.6, 1.0, wave));
        }`,
      fragmentShader: `
        uniform sampler2D map;
        uniform float opacity;
        varying vec3 starColour;
        void main() {
          gl_FragColor = vec4(starColour, opacity) * texture2D(map, gl_PointCoord);
        }`,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending // overlapping stars glow brighter instead of covering each other
    });
    let starDrift = 0;

    const starGroup = new THREE.Group();
    const starPoints = new THREE.Points(starGeometry, starMaterial);
    // the shader moves the stars, so three.js can't work out for itself
    // whether they're in view. they always are
    starPoints.frustumCulled = false;
    starGroup.add(starPoints);
    scene.add(starGroup);

    // ~~~ Shared star sprites ~~~
    // bright stars are sprites so each can have its own size and hover
    function makeStar(colour, texture) {
      const material = new THREE.SpriteMaterial({
        map: texture || brightTexture,
        color: colour,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      return new THREE.Sprite(material);
    }

    // ~~~ Matariki ~~~
    // Te iwa o Matariki, the nine stars, at their real positions in the sky.
    // ra/dec are the actual sky coordinates (degrees), mag is brightness
    // (smaller = brighter). the names and what each star is connected to are
    // from Te Papa and the Science Learning Hub. no lines between them on
    // purpose, connecting stars with lines is a Western constellation thing
    const matariki = MATARIKI;

    // turn sky coordinates into flat x/y around the middle of the cluster.
    // flipped both ways because from Aotearoa we see it "upside down"
    // compared to the northern hemisphere star charts
    const raMid = 56.75, decMid = 24.25;
    matariki.forEach(function (star) {
      star.x = (star.ra - raMid) * Math.cos(star.dec * Math.PI / 180);
      star.y = -(star.dec - decMid);
    });

    const matarikiGroup = new THREE.Group();
    scene.add(matarikiGroup);

    // the soft blue haze the cluster sits in (it really does have one)
    const haze = makeStar(0x6f9dff, hazeTexture);
    matarikiGroup.add(haze);

    matariki.forEach(function (star, i) {
      star.sprite = makeStar(0xdff6ff);
      star.sprite.userData = { kind: "matariki", index: i };
      matarikiGroup.add(star.sprite);
    });

    // ~~~ Project Stars (Projects page) ~~~
    // click a star, the camera flies to it and the case study opens
    // the nine project stars sit where Matariki's nine stars are, as seen
    // from Aotearoa. brightest star for the first project, and so on down.
    // no lines between them, same as Matariki above
    const byBrightness = [...matariki].sort((a, b) => a.mag - b.mag);
    // one star each for the strongest projects (hasStar: false in projects.js
    // leaves one out), and never more projects than stars, or two would sit
    // on the same spot and only one of them could be opened
    const projectStars = mainProjects.filter(p => p.sections.length && p.hasStar !== false).slice(0, byBrightness.length);

    const projectGroup = new THREE.Group();
    scene.add(projectGroup);

    projectStars.forEach(function (project, i) {
      project.sky = byBrightness[i % byBrightness.length];
      project.star = makeStar(0xeef6ff, crispTexture);
      project.star.userData = { kind: "project", index: i };
      projectGroup.add(project.star);
    });

    // took the blue haze off here, looked blurry. still on Matariki up top
    // const projectHaze = makeStar(0x6f9dff, hazeTexture);
    // projectHaze.renderOrder = -1;
    // projectGroup.add(projectHaze);

    // ~~~ Resize ~~~
    // fits the canvas to the window and places both star groups for the screen size
    let unit = 1; // base star size, worked out from the screen
    let pixelDrop = 0;
    let isMobile = false; // phone sized, set on resize
    let pxToWorld = 0.1; // how far one pixel of scrolling is in the 3D scene

    function resize() {
      const width = window.innerWidth;
      const height = window.innerHeight;
      isMobile = width < 760;

      // capped at 2. phones used to be 1.5 but the stars came out fuzzy when
      // stretched to the screen, so they get 2 and draw less often instead.
      // pixelDrop goes up if the device is struggling (see animate below)
      renderer.setPixelRatio(Math.max(1, Math.min(window.devicePixelRatio, quality.sharpness) - pixelDrop));
      renderer.setSize(width, height, false);
      starMaterial.uniforms.scale.value = renderer.getPixelRatio() * height * 0.5;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      // works out how much of the scene the camera can actually see
      const halfHeight = Math.tan(Math.PI / 6) * 60;
      const halfWidth = halfHeight * camera.aspect;
      unit = halfHeight * 0.06;
      pxToWorld = (halfHeight * 2) / height;

      // Matariki: right of the text on desktop, above it on phones
      const mCentreX = isMobile ? 0 : halfWidth * 0.5;
      const mCentreY = isMobile ? halfHeight * 0.52 : halfHeight * 0.08;
      const mScale = isMobile ? halfWidth * 1.15 : Math.min(halfWidth * 0.5, halfHeight * 0.85);

      matariki.forEach(function (star) {
        star.sprite.position.set(mCentreX + star.x * mScale, mCentreY + star.y * mScale, 0);
        const size = unit * (4.4 - star.mag * 0.5);
        star.sprite.scale.set(size, size, 1);
        star.baseSize = size;
      });
      // centre the haze on the middle of the stars, not the middle of the sky box
      const midX = matariki.reduce((sum, star) => sum + star.x, 0) / matariki.length;
      const midY = matariki.reduce((sum, star) => sum + star.y, 0) / matariki.length;
      haze.position.set(mCentreX + midX * mScale, mCentreY + midY * mScale, -2);
      haze.scale.set(mScale * 1.25, mScale * 1.0, 1);

      // project stars: the Matariki cluster up in the sky band. on desktop it
      // sits over the left shoulder of the mountain, on phones in the middle
      const pScale = isMobile ? halfWidth * 0.95 : Math.min(halfWidth * 0.6, halfHeight * 0.68);
      const pCentreX = isMobile ? 0 : -halfWidth * 0.26;
      const pCentreY = halfHeight * (isMobile ? 0.56 : 0.46);

      projectStars.forEach(function (project) {
        project.star.position.set(pCentreX + project.sky.x * pScale, pCentreY + project.sky.y * pScale, 0);
        const size = unit * (4.2 - project.sky.mag * 0.5) * (isMobile ? 0.78 : 1);
        project.star.scale.set(size, size, 1);
        project.star.baseSize = size;
      });
    }

    resize();
    // resize fires loads while dragging a window, once a frame is plenty
    let resizeQueued = false;
    window.addEventListener("resize", function () {
      if (resizeQueued) return;
      resizeQueued = true;
      requestAnimationFrame(function () {
        resizeQueued = false;
        resize();
      });
    });

    // ~~~ Hover and Click ~~~
    // finds the star closest to the pointer on screen (within 28px)
    const tip = document.getElementById("starTip");
    let hovered = null;
    let mouseX = 0;
    let mouseY = 0;

    function starsYouCanTouch() {
      if (currentView === "projects" && window.scrollY < window.innerHeight * 0.3) return projectStars.map(p => p.star);
      return [];
    }

    const screenPos = new THREE.Vector3();
    function findStar(px, py, reach) {
      let best = null, bestDist = reach || 28;
      starsYouCanTouch().forEach(function (sprite) {
        sprite.getWorldPosition(screenPos).project(camera);
        const sx = (screenPos.x + 1) / 2 * window.innerWidth;
        const sy = (1 - screenPos.y) / 2 * window.innerHeight;
        const dist = Math.hypot(sx - px, sy - py);
        if (dist < bestDist) { best = sprite; bestDist = dist; }
      });
      return best;
    }

    function showTip(sprite, px, py) {
      tip.replaceChildren();
      const title = document.createElement("b");
      const sub = document.createElement("span");
      const body = document.createElement("p");

      {
        const project = projectStars[sprite.userData.index];
        title.textContent = project.title;
        sub.textContent = project.info;
        body.textContent = project.short + " Click to open.";
      }

      tip.append(title, sub, body);
      tip.hidden = false;
      // keep it on screen near the edges
      const x = Math.min(px + 18, window.innerWidth - tip.offsetWidth - 12);
      const y = Math.min(py + 18, window.innerHeight - tip.offsetHeight - 12);
      tip.style.transform = `translate(${x}px, ${y}px)`;
    }

    function hideTip() {
      tip.hidden = true;
      tip.classList.remove("peek");
      hovered = null;
      peeked = null;
    }

    // phones can't hover, so the first tap on a star "peeks": it lights up
    // and a small tag with its name shows beside it. tap again (or the tag)
    // to fly in. before this a tap flew off with no idea which project it was
    let peeked = null;
    let lastPointer = "mouse";
    window.addEventListener("pointerdown", e => { lastPointer = e.pointerType; }, { passive: true });

    function peek(sprite) {
      const project = projectStars[sprite.userData.index];
      tip.replaceChildren();
      const title = document.createElement("b");
      const sub = document.createElement("span");
      title.textContent = project.title;
      sub.textContent = project.info;
      tip.append(title, sub);
      tip.classList.add("peek");
      tip.hidden = false;
      hovered = sprite;
      peeked = sprite;
      // above the star if there's room, otherwise below it
      sprite.getWorldPosition(screenPos).project(camera);
      const sx = (screenPos.x + 1) / 2 * window.innerWidth;
      const sy = (1 - screenPos.y) / 2 * window.innerHeight;
      const x = Math.max(12, Math.min(sx - tip.offsetWidth / 2, window.innerWidth - tip.offsetWidth - 12));
      const y = sy - tip.offsetHeight - 16 > 70 ? sy - tip.offsetHeight - 16 : sy + 18;
      tip.style.transform = `translate(${x}px, ${y}px)`;
    }

    function flyTo(sprite) {
      const project = projectStars[sprite.userData.index];
      hideTip();
      if (reduceMotion) { location.hash = project.slug; return; }
      flight = { start: performance.now(), from: camera.position.clone(), to: sprite.getWorldPosition(new THREE.Vector3()), slug: project.slug };
    }

    window.addEventListener("pointermove", function (event) {
      // a finger dragging around is scrolling, not hovering, so skip the star
      // search and the tilt for touch. taps still open stars (see the click below)
      if (event.pointerType === "touch") return;
      mouseX = event.clientX / window.innerWidth - 0.5;
      mouseY = event.clientY / window.innerHeight - 0.5;

      // don't fight with real buttons and links under the pointer
      if (event.target.closest("a, button, input, .project, .feature-card")) { hideTip(); return; }

      hovered = findStar(event.clientX, event.clientY);
      if (hovered) showTip(hovered, event.clientX, event.clientY);
      else hideTip();
      document.body.style.cursor = hovered && hovered.userData.kind === "project" ? "pointer" : "";
    });

    window.addEventListener("scroll", hideTip, { passive: true });
    window.addEventListener("hashchange", hideTip);

    // clicking a project star flies the camera into it, then opens the case study
    let flight = null;

    window.addEventListener("click", function (event) {
      // tapping the peek tag opens that project
      if (peeked && event.target.closest(".star-tip")) { flyTo(peeked); return; }
      if (event.target.closest("a, button, input, .project, .feature-card")) { if (peeked) hideTip(); return; }
      const touch = lastPointer !== "mouse";
      const sprite = findStar(event.clientX, event.clientY, touch ? 38 : 28); // fingers are less exact
      if (touch) {
        if (!sprite) { if (peeked) hideTip(); return; }
        if (sprite !== peeked) { peek(sprite); return; }
      }
      if (sprite) flyTo(sprite);
    });

    // ~~~ Animation ~~~
    const startTime = performance.now();
    let textShown = false;
    let isRunning = true;

    // how visible each group is right now, eased towards where it should be
    const fade = { matariki: 0, projects: 0, sky: 1 };
    // Matariki is off for now, it clashed with the mountains. true brings it back
    const showMatariki = false;
    const ease = (current, target, amount) => current + (target - current) * amount;

    // only ever one loop running. requestLoop asks for the next frame unless
    // one's already been asked for. before this, coming back to the tab
    // started a second loop next to the first, which doubled the work and
    // made the stars drift twice as fast
    let frameRequested = false;
    let contextLost = false;
    let redrawAfterRestore = function () {};
    function requestLoop() {
      if (frameRequested || !isRunning || contextLost) return;
      frameRequested = true;
      requestAnimationFrame(animate);
    }

    // stops animating when the tab is hidden, no point drawing stars nobody can see
    document.addEventListener("visibilitychange", function () {
      isRunning = !document.hidden;
      if (!isRunning) return;
      if (reduceMotion) redrawAfterRestore();
      else requestLoop();
    });

    // how many 60fps frames have passed since the last draw. the stars used
    // to move a set amount per frame, so they drifted 2 to 3 times faster
    // on 120 and 144hz screens and slowed right down on pages that draw
    // less often. now everything is per second, whatever the screen
    let lastDrawTime = 0;
    // the drift slows a little on the quieter pages, eased so it never jumps
    let driftPace = 1;

    function drawFrame(time) {
      const seconds = (time - startTime) / 1000;
      const frames = lastDrawTime ? Math.min(4, Math.max(0.25, (time - lastDrawTime) / 16.667)) : 1;
      lastDrawTime = time;
      const perFrame = keep => 1 - Math.pow(keep, frames);

      // warp goes from 1 down to 0 over about 2.5 seconds,
      // cubed so it starts really fast and eases into a slow drift
      const warp = Math.max(0, 1 - seconds / 2.6);
      let speed = reduceMotion ? 0 : 0.08 + warp ** 3 * 9;

      // ~~~ flying into a project star ~~~
      if (flight) {
        const t = Math.min(1, (time - flight.start) / 750);
        const eased = t * t * (3 - 2 * t);
        camera.position.set(
          flight.from.x + (flight.to.x - flight.from.x) * eased,
          flight.from.y + (flight.to.y - flight.from.y) * eased,
          flight.from.z + (flight.to.z + 6 - flight.from.z) * eased
        );
        speed += eased * 6; // the stars streak past like the opening warp
        if (t === 1) {
          location.hash = flight.slug;
          camera.position.set(0, 0, 60);
          flight = null;
        }
      }

      const quiet = currentView !== "home" && currentView !== "projects" && currentView !== "about";
      driftPace += ((quiet && !flight ? 0.4 : 1) - driftPace) * perFrame(0.97);
      const moveBy = frames * driftPace;
      // the shader places every star from this one number (see starMaterial).
      // kept within one lap of the sky so it stays exact however long the tab is open
      starDrift = (starDrift + speed * moveBy) % 450;
      starMaterial.uniforms.drift.value = starDrift;
      starMaterial.uniforms.time.value = seconds;
      starMaterial.uniforms.size.value = 1.4 + warp * 1.6 + (flight ? 1 : 0); // bigger stars while warping feels faster

      // ~~~ what each page should show ~~~
      const intro = reduceMotion ? 1 : Math.min(1, Math.max(0, (seconds - 2.0) / 2.4));
      const scroll = window.scrollY / window.innerHeight;
      const amount = reduceMotion ? 1 : perFrame(0.92);
      fade.matariki = ease(fade.matariki, showMatariki && currentView === "home" ? 1 : 0, amount);
      fade.projects = ease(fade.projects, currentView === "projects" ? Math.max(0, 1 - scroll * 1.6) : 0, amount);
      // About keeps more of the sky than contact and case studies
      const skyGoal = currentView === "home" || currentView === "projects" ? 1 : currentView === "about" ? 0.8 : 0.45;
      fade.sky = ease(fade.sky, skyGoal, amount);
      starMaterial.uniforms.opacity.value = fade.sky;

      // Matariki stars appear one by one after the warp, brightest first
      matariki.forEach(function (star, i) {
        const appear = Math.min(1, Math.max(0, intro * 9 - i));
        const twinkle = 0.85 + Math.sin(seconds * 1.7 + i * 1.3) * 0.15;
        star.lit = (star.lit || 1) + ((hovered === star.sprite ? 1.35 : 1) - (star.lit || 1)) * (reduceMotion ? 1 : perFrame(0.78));
        const lit = star.lit;
        star.sprite.material.opacity = appear * fade.matariki * twinkle;
        star.sprite.scale.setScalar(star.baseSize * lit * (0.6 + appear * 0.4));
      });
      haze.material.opacity = intro * fade.matariki * 0.55;

      projectStars.forEach(function (project, i) {
        // grows when you point at it instead of popping straight to size
        project.lit = (project.lit || 1) + ((hovered === project.star ? 1.4 : 1) - (project.lit || 1)) * (reduceMotion ? 1 : perFrame(0.78));
        const lit = project.lit;
        const twinkle = 0.85 + Math.sin(seconds * 1.7 + i * 1.3) * 0.15;
        project.star.material.opacity = fade.projects * twinkle;
        project.star.scale.setScalar(project.star.baseSize * lit);
      });

      // bring the hero text in once the warp is basically finished
      if (!textShown && (reduceMotion || seconds > 2.4)) {
        textShown = true;
        showHeroText();
      }

      // ease towards the mouse a little each frame, the bright stars move more
      // than the background ones which gives it that 3D depth feel
      [matarikiGroup, projectGroup].forEach(function (group) {
        group.rotation.y += (mouseX * 0.18 - group.rotation.y) * perFrame(0.95);
        group.rotation.x += (mouseY * 0.12 - group.rotation.x) * perFrame(0.95);
      });
      starGroup.rotation.y += (mouseX * 0.08 - starGroup.rotation.y) * perFrame(0.95);
      starGroup.rotation.x += (mouseY * 0.05 - starGroup.rotation.x) * perFrame(0.95);
      // on phones the drift eases into place, as the stars pause while you
      // scroll (see animate) and would otherwise jump when they start again
      const driftTo = window.scrollY * 0.01;
      starGroup.position.y = isMobile ? starGroup.position.y + (driftTo - starGroup.position.y) * perFrame(0.85) : driftTo;
      // the project stars scroll up with the page so they stay over
      // Taranaki, instead of sitting still and sliding down onto it
      projectGroup.position.y = window.scrollY * pxToWorld;

      renderer.render(scene, camera);
    }

    // on Contact and case studies the stars are faded right back, so only
    // draw every third frame there. keeps scrolling smooth on phones
    let frameCount = 0;
    // if the device keeps missing frames after the intro, draw the stars at
    // a slightly lower resolution. nobody can tell, but it's much smoother
    let slowFrames = 0, lastTime = 0;
    // on phones the stars hold still while you're scrolling (they're a fixed
    // background, so nothing looks different), which leaves the phone free
    // to scroll smoothly, and pick up again as soon as you stop. not on
    // Projects, where they have to keep up with Taranaki
    let lastScrolled = -1000;
    window.addEventListener("scroll", () => { lastScrolled = performance.now(); }, { passive: true });
    function animate(time) {
      frameRequested = false;
      if (!isRunning || contextLost) return;
      frameCount++;
      if (lastTime && time - startTime > 7000 && pixelDrop < 0.75 && !document.hidden) {
        slowFrames = time - lastTime > 24 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames > 40) {
          pixelDrop += 0.25;
          slowFrames = 0;
          resize();
        }
      }
      lastTime = time;
      const settled = time - startTime > 6000 && !flight;
      const quietPage = currentView !== "home" && currentView !== "projects" && currentView !== "about";
      // phones: every second frame except on Projects, where the stars have
      // to keep up with Taranaki as you scroll
      const phoneSkip = isMobile && currentView !== "projects";
      const skip = !settled ? 1 : quietPage ? 3 : phoneSkip ? 2 : 1;
      const scrollingPhone = isMobile && settled && currentView !== "projects" && time - lastScrolled < 150;
      if (frameCount % skip === 0 && !scrollingPhone) drawFrame(time);
      if (!reduceMotion) requestLoop();
    }

    if (reduceMotion) {
      // reduced motion: draw one finished frame and only redraw when something
      // changes, at most once a frame (it used to redraw on every scroll and
      // mouse event, which is a lot of full redraws)
      let redrawQueued = false;
      const redraw = function () {
        if (redrawQueued || !isRunning) return;
        redrawQueued = true;
        requestAnimationFrame(function () {
          redrawQueued = false;
          drawFrame(startTime + 6000);
        });
      };
      drawFrame(startTime + 6000);
      ["scroll", "resize", "hashchange", "pointermove"].forEach(e => window.addEventListener(e, redraw, { passive: true }));
      redrawAfterRestore = redraw;
    } else {
      requestLoop();
    }

    // the graphics card can drop the WebGL context (driver reset, too many
    // tabs, laptop waking up). three.js rebuilds its side when it comes
    // back, this pauses the loop while it's gone and starts it again after
    canvas.addEventListener("webglcontextlost", function (event) {
      event.preventDefault(); // tells the browser we want it back
      contextLost = true;
    });
    canvas.addEventListener("webglcontextrestored", function () {
      contextLost = false;
      if (reduceMotion) redrawAfterRestore();
      else requestLoop();
    });
    } catch (error) {
      // no stars, but everything else works. the CSS background shows instead
      console.warn("Stars couldn't start, carrying on without them:", error);
      canvas.style.display = "none";
      document.documentElement.dataset.quality = "none";
      showHeroText();
    }
  }

  // little hello for any developers who open the console (:
  console.log("%c✦ Hey, fellow dev. These stars are plain Three.js, no frameworks. Code's on my GitHub: github.com/Arl-Heb", "color: #7fe3d4; font-size: 13px");
});
