// anyone who lands on the plain http:// version of the site goes straight to
// the secure https:// one, so the browser never shows "Not secure". only on
// the real domain, so local testing (http://localhost) is left alone
if (location.protocol === "http:" && /(^|\.)arleiahebberd\.nz$/.test(location.hostname)) {
  location.replace("https://arleiahebberd.nz" + location.pathname + location.search + location.hash);
}

// case study pages have their own address for search engines and sharing,
// eg /work/clash-hub/. the site itself works with #links, so the address
// becomes /#clash-hub before anything else reads it, and the case study opens
// /work/ on its own is the Projects page
const workPage = location.pathname.match(/^\/work\/(?:([a-z0-9-]+)\/?)?$/);
if (workPage) history.replaceState(history.state, "", "/" + location.search + "#" + (workPage[1] || "projects"));

// tells the CSS scripts are running. the hero only hides itself (to fade in
// after the stars) when this is set, so with no JavaScript it just shows.
// a tiny blocking script in the head so it's set before the first paint
document.documentElement.classList.add("js");
