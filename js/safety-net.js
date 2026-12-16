// safety net, kept separate so it still runs if the main script breaks.
// if the hero hasn't shown after 6 seconds (stars failed, a script error,
// a slow network) it shows the text without the typing so the page is usable
setTimeout(function () {
  if (document.body.classList.contains("loaded")) return;
  document.body.classList.add("loaded");
  const hero = document.querySelector(".hero");
  if (hero) hero.classList.add("typed");
  const name = document.getElementById("typedName");
  if (name) { name.textContent = "Arleia Hebberd"; name.classList.add("done"); }
}, 6000);
