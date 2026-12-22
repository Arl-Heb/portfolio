// ~~~ live demos (case studies) ~~~
// the real app, running inside the page in a phone or browser frame. nothing
// is loaded from the other site until "Try it here" is pressed, so a visitor
// who never presses it pays nothing for it. app.js fetches this file and
// css/live-demo.css when a live demo is near the screen, then calls
// liveDemo(box). if they fail to load, the box keeps its link out
(function () {
  const running = new Set();

  // the embedded app can run scripts and forms like it does on its own site,
  // but it can't send this page somewhere else
  const SANDBOX = "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox";

  const WAITING = "Loading the live app…";

  function stop(box) {
    clearTimeout(box.slowTimer);
    box.querySelector(".live-wait").textContent = WAITING;
    const frame = box.querySelector("iframe");
    if (frame) frame.remove();
    box.classList.remove("on", "loaded");
    box.querySelector(".live-bar").hidden = true;
    box.querySelector(".live-start").hidden = false;
    running.delete(box);
  }

  function start(box) {
    const screen = box.querySelector(".live-screen");
    const frame = document.createElement("iframe");
    frame.title = box.dataset.name + ", live demo";
    frame.setAttribute("sandbox", SANDBOX);
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    // only FixIt asks where you are, for its map pin. the browser still asks first
    if (box.dataset.allow) frame.allow = box.dataset.allow;
    frame.addEventListener("load", function () {
      clearTimeout(box.slowTimer);
      box.classList.add("loaded");
    });
    // the app is on another site, so it can be slow to wake up or not there
    // at all. say so instead of leaving "Loading" up for ever
    const wait = box.querySelector(".live-wait");
    if (navigator.onLine === false) {
      wait.textContent = "You look to be offline, so the live app can't load. It'll be here when you're back online.";
    } else {
      box.slowTimer = setTimeout(function () {
        if (!box.classList.contains("loaded")) wait.textContent = "Still loading. If it doesn't appear, the link below opens it in its own tab.";
      }, 10000);
    }
    frame.src = box.dataset.live;
    screen.appendChild(frame);
    box.classList.add("on");
    box.querySelector(".live-start").hidden = true;
    const bar = box.querySelector(".live-bar");
    bar.hidden = false;
    running.add(box);
    // focus stays somewhere useful once the button it was on is hidden
    bar.querySelector(".live-close").focus();
  }

  window.liveDemo = function (box) {
    if (box.liveReady) return;
    box.liveReady = true;
    box.classList.add("live-mounted");
    box.querySelector(".live-start").addEventListener("click", () => start(box));
    box.querySelector(".live-restart").addEventListener("click", function () {
      stop(box);
      start(box);
      box.querySelector(".live-restart").focus();
    });
    box.querySelector(".live-close").addEventListener("click", function () {
      stop(box);
      box.querySelector(".live-start").focus();
    });
  };

  // leaving the page turns the demos off, so nothing keeps running (Diego
  // draws 60 frames a second) behind another page
  window.addEventListener("hashchange", () => [...running].forEach(stop));
})();
