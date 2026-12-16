// tells the CSS scripts are running. the hero only hides itself (to fade in
// after the stars) when this is set, so with no JavaScript it just shows.
// a tiny blocking script in the head so it's set before the first paint
document.documentElement.classList.add("js");
