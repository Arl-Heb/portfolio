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

  function stop(box) {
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
    frame.addEventListener("load", () => box.classList.add("loaded"));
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
