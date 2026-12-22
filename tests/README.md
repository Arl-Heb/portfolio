# Tests

Browser tests for the portfolio, run with [Playwright](https://playwright.dev). Nothing here is part of the site visitors download.

## Running them

```bash
npm install
npx playwright install chromium   # once, or set CHROME_PATH to an installed Chrome
npm test                          # every browser test, desktop and phone
npm run test:a11y                 # just the axe accessibility scans
npm run lint                      # ESLint and HTML validation
npm run test:visual               # screenshots of every page vs main (see below)
npm run test:monkey               # a robot that clicks around at random (see below)
```

`npm test` starts its own local server (`tests/serve.mjs`) on port 4173.

## What's covered

| File | What it checks |
| --- | --- |
| `navigation.spec.js` | Every route loads with one `h1` and no errors, direct links, old `#work` links, unknown hashes and paths, Back and Forward, scroll reset, focus and announcements on page change, skip link, nav links |
| `projects.spec.js` | Each filter shows exactly its projects, cards open their case study, the home orbit (one lit card, keyboard, drag, hover), project stars (hover and click, tap to peek then fly), the phone swipe row |
| `lightbox.spec.js` | The image viewer: click, Enter and Space open it, Tab stays inside, Escape and the close button shut it, focus returns, the page behind is inert, a page change closes it |
| `contact.spec.js` | Validation, one send only, success, failure keeps what was typed, a 15 second timeout, the spam trap. Formspree is mocked, so no real email is sent |
| `responsive.spec.js` | No sideways scrolling or content past the edge at 320, 357, 375, 390, 768, 1024, 1440 and 1920px on every route, and on sharp screens (a phone at 3x, a laptop at 2x) the layout holds, the stars stay within their sharpness limit and the sharper picture is fetched |
| `orbit-controls.spec.js` | The project ring without dragging: previous and next buttons, arrow keys, what a screen reader hears, and that dragging still works as before |
| `stars.spec.js` | The star field: the quality level picked for the device, stars drawn, drift and twinkle, and stillness with reduced motion |
| `content.spec.js` | The home introduction and About: what they say, and that every skill group links to real projects |
| `case-rail.spec.js` | The list of sections that follows you down a case study on wide screens: when it shows, the section it marks, jumping, and staying clear of the text |
| `images.spec.js` | Every picture has its real size on record, the page is as tall before its pictures load as after, and a jump to a late section lands on it |
| `reduced-motion.spec.js` | With reduced motion, nothing animates and nothing is left hidden |
| `security.spec.js` | No CSP violations or console errors; the policy allows no inline code and only this site for scripts, styles and fonts; no inline scripts, style blocks or event handlers; loading pages sends nothing to other sites; three.js carries an integrity hash and a changed copy is refused; testing log text can't become markup |
| `live-demo.spec.js` | The live demos on case studies: nothing loads until the button is pressed, the right app opens in its frame, start again, close, keyboard, leaving the page turns it off, and the security policy lists exactly the apps that are framed |
| `tm-demo.spec.js` | The Trade Me rules demo: same findings as the real checker, empty and bad input, listing text never run as HTML, and its script only fetched on that page |
| `compare.spec.js` | Before and after pictures you wipe between: same size pictures, slider and keyboard, drag, touch |
| `signposts.spec.js` | The result line on each project (every number in it must appear in its case study), the "Try it inside" mark, and the "Try it on this page" button reaching and loading the demo |
| `checklist.spec.js` | The standing checklist in `CHECKLIST.md`: no secrets, form length limits, no leftover files, exact versions, the Christchurch clock across daylight saving, no missing files or placeholder text |
| `testing-log.spec.js` | The testing log starts as a short preview of the strongest tests, opens to every row in full and closes again |
| `a11y.spec.js` | axe (WCAG 2.2 AA and best practices) on every route at 390 and 1440px |

## Other browsers

`npm test` runs in Chromium, as a desktop and as a Pixel 7. GitHub Actions also runs the behaviour tests (pages, keyboard, forms, layout, accessibility) in Firefox and in WebKit, Safari's engine, as a job that reports without blocking a deploy. To run them yourself: `npx playwright install firefox webkit`, then `CROSS_BROWSER=1 npx playwright test --project=firefox`. The tests that read WebGL pixels stay Chromium-only. WebKit on Linux isn't Safari on an iPhone, so a real phone check is still done by hand.

## Speed

`node tests/perf.mjs` loads pages as a mid-range phone on slow 4G (4x slower processor, 1.6 Mbps) and prints first paint, largest paint, layout shift, time the page was busy, requests and kilobytes. Run it before and after a change that adds weight. It runs without a graphics card here, so paint times are slower than a real phone: compare runs with each other, not with a real device.

Passing axe isn't proof of full accessibility. Screen reader and real-device checks are still done by hand.

## Monkey testing

`npm run test:monkey` sets a robot loose on the site like an impatient visitor: random clicks, taps, double clicks, drags (including on the project ring), scrolling, key presses, typing junk into the contact form and sending it, Back and Forward, made up `#links` and paths, window resizes, pinch zoom and switching reduced motion on and off, on desktop and a Pixel 7. After every action it checks nothing has broken: no script or console errors, exactly one page showing and it's the one the address asks for, one `h1`, no `undefined` or `NaN` on screen, the page isn't left unclickable, focus isn't lost or stuck behind the image viewer, nothing in the project ring goes `NaN`, and every tenth step that nothing scrolls sideways, no heading is left invisible, no image is broken and pages zoom back out.

Anything those checks find is looked at again 1.5 seconds later and only counts if it's still wrong, as a check can land in the middle of a page change. Errors count straight away. A robot step that takes over 20 seconds is abandoned, and a page that stops responding for 15 seconds is reported.

Each run is seeded, so a problem can be replayed exactly: `node tests/monkey.mjs --seed 12 --device mobile --runs 1`. Options: `--runs` (default 20 seeds, each on desktop and phone), `--steps` (150 per run), `--workers` (2). Formspree is mocked with a mix of sent, refused, down and slow replies, and links to other sites are stopped, so nothing leaves the machine. Results and a screenshot of each first problem land in `tests/.monkey/`. It's not part of `npm test` as it takes about half an hour.

## Visual regression

`npm run test:visual -- <git ref>` checks out the given version (default `main`) into a temporary worktree, screenshots all 14 pages at 390 and 1440px on both versions with the clock frozen and the stars seeded, and reports any pixel differences. Images of anything that changed land in `tests/.visual/`. The WebGL canvas is masked, as tiny differences there are expected.

## Offline machines

With `OFFLINE=1`, requests to Google Fonts are answered empty and, if `THREE_LOCAL` points at a copy of `three.min.js` r128, that copy is served in place of the CDN. Handy on machines without internet access.
