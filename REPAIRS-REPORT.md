# Technical repairs report

Branch `tech-repairs`, compared against `main` at `a83e471` (the live site on 16 December 2026).
No redesign. Every change is to reliability, accessibility, performance or a genuinely broken small-screen layout.

## How it was tested

The sandbox can't reach the Three.js CDN or Google Fonts, so both versions were tested through the same harness: a copy of the site with the same Three.js (r128) and the same Sora and Inter fonts served locally. Before and after went through identical steps.

- **Visual regression:** full-page screenshots of all 14 pages (home, projects, about, contact and all 10 case studies) at 390px and 1440px, before and after. The clock and `Math.random` were frozen and CSS transitions were run instantly, so each shot shows the settled design. The baseline was captured twice. Pixels that differ between those two identical runs (the spinning orbit, twinkling stars, the Diego video) are noise and are subtracted before comparing.
- **Accessibility:** axe-core 4 (WCAG 2.0/2.1/2.2 A and AA plus best practice) on 10 pages at both widths, plus scripted keyboard tests.
- **Lighthouse:** run before and after, mobile (default 4x CPU throttling) twice and desktop once.
- **Failure tests:** no WebGL, Three.js blocked, `charts.js` blocked, `projects.js` blocked, images failing, fonts failing, JavaScript off, and the WebGL context being lost and restored.
- **Responsive:** every page at 320, 360, 375, 390, 430, 640, 768, 1024, 1280, 1440 and 1920px. 640px and 320px stand in for 200% and 400% zoom on a 1280px screen.
- **Contact form:** Formspree mocked for success, a server error and a hung request, plus a double click.

## Issues found, causes and fixes

### Fixed and tested

| # | Issue | Root cause | Fix | File |
|---|---|---|---|---|
| 1 | Hero (name, intro, buttons) stays invisible for good if WebGL is missing or fails | `.hero-text` and `.hero-after` start at opacity 0 and only fade in when the star loop calls `showHeroText()`. `new THREE.WebGLRenderer` threw, the loop never ran | Starfield wrapped in `try/catch`, the catch shows the hero and hides the canvas. A separate 6s safety script shows the hero if it still hasn't appeared | index.html |
| 2 | Hero invisible with JavaScript off | Same opacity 0 rule with nothing to undo it | Rule only applies under `html.js`, set by a one-line script in `<head>`. Identical with JS on | index.html |
| 3 | If `projects.js` fails, the whole site breaks (hero blank, navigation dead) | `NOW` is read unguarded, the `ReferenceError` stopped the main script before routing started | `typeof NOW` guard | index.html |
| 4 | If `charts.js` fails, every case study is empty | `projects.js` calls the chart helpers while building, the error left `window.PROJECTS` undefined | Blank stand-ins for the chart helpers if they're missing, so the text still renders | js/projects.js |
| 5 | Switching tabs away and back stacks up star loops (6 running after 5 switches) | `visibilitychange` always requested a new frame while the old loop's frame was still queued | One loop only: `requestLoop()` with a `frameRequested` flag | index.html |
| 6 | Nothing handles the WebGL context being lost | No listeners | `webglcontextlost` pauses the loop, `webglcontextrestored` restarts it (three.js rebuilds its side) | index.html |
| 7 | Reduced-motion mode redraws the whole sky on every scroll and mouse event (200 moves gave 200 redraws) | Redraw called directly from each event | Throttled to one redraw per frame (200 moves now give 1) | index.html |
| 8 | Image viewer can't be used by keyboard: no focus handling, no close control, and the page behind stays interactive | Viewer opened on click only, built from a string | Images can be focused and open with Enter/Space. Proper dialog (`aria-modal`), focus moves to a close button and stays there, Esc closes, focus returns to the image, the page behind is made `inert`. Built with DOM calls, so the alt text can't become markup | index.html |
| 9 | Page changes aren't announced and focus stays on a link that's gone off screen | Hash routing swaps views silently | Polite live region announces the page name, and focus moves to the new page's heading (no outline on headings) | index.html |
| 10 | Process buttons in case studies scroll but leave focus behind | Scroll only | Focus moves to the section heading too | index.html |
| 11 | Heading levels skip (axe heading-order: About, project cards, decision boxes) | h1 to h3, h2 to h4 | `role="heading"` with `aria-level` on those, so the tags and their look stay the same | index.html, js/projects.js |
| 12 | Sitemap "new page" marker has a label but no role (axe) | `aria-label` on a plain `<i>` | `role="img"` | js/charts.js |
| 13 | User flow chart on phones scrolls sideways but can't be reached by keyboard (axe) | Scroll box with no focusable content | `tabindex="0"`, `role="region"` and a label | js/charts.js |
| 14 | Contact form stuck on "Sent ✓" for good after a successful send | Button never re-enabled | Back to "Send message" after 4s | index.html |
| 15 | Contact form stuck on "Sending..." for good if the request hangs | No timeout | 15s `AbortController` timeout. Typed text is kept and the email app fallback opens | index.html |
| 16 | Duplicate sends possible | Only `disabled` guarded it | A `sending` flag as well, and `aria-busy` while sending | index.html |
| 17 | Name cut off at 320px | `white-space: nowrap` with a 40px minimum font size | Minimum is `min(40px, 11.2vw)`, so it's unchanged at 357px and wider | index.html |
| 18 | Contact page scrolls sideways at 320px | Long email and LinkedIn links couldn't wrap | `overflow-wrap: anywhere` on those links | index.html |
| 19 | Case study badges hang off the edge at 320 to 360px | Single row, no wrap | `flex-wrap: wrap` (only takes effect where they didn't fit) | index.html |
| 20 | Caption text put straight into `alt=""` | No escaping | Escaped | js/projects.js |
| 21 | Back-to-top read `scrollHeight` on every scroll frame | Measured inside the scroll handler | Measured on resize, page change and `ResizeObserver` only | index.html |
| 22 | Orbit cover images loaded straight away although they sit below the hero | No `loading` attribute | `loading="lazy" decoding="async"` | index.html |

### Measured results

| Check | Before | After |
|---|---|---|
| Star loops running after 5 tab switches | 6 per frame | 1 per frame |
| Reduced motion: sky redraws for 200 mouse moves | 200 | 1 |
| No WebGL: hero visible | no | yes |
| JS off: hero visible | no | yes |
| `projects.js` blocked: hero / navigation work | no / no | yes / yes |
| `charts.js` blocked: case study sections shown | 0 | 10 |
| Context lost then restored: stars drawing | yes | yes |
| Form after success: usable again | no | yes, after 4s |
| Form when the request hangs: recovers | no | yes, after 15s, text kept |
| Pages with sideways overflow at 320px | 3 (home name, contact, badges) | 0 |
| axe violations (excluding the colour issue below) | heading-order 16, aria-prohibited-attr 4, scrollable-region-focusable 1 | 0 |
| Lighthouse accessibility / best practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 |
| Lighthouse desktop performance | 97 (LCP 1.3s, TBT 30ms, CLS 0) | 95 (LCP 1.5s, TBT 30ms, CLS 0) |
| Lighthouse mobile performance (two runs) | 65, 61 (LCP 6.0s, 6.1s) | 59, 69 (LCP 6.2s, 7.1s) |
| Scrolling 80 steps on a case study | 2 layouts, about 124 style recalcs | 2 layouts, about 119 style recalcs |

The Lighthouse performance numbers are within run-to-run noise. They aren't a fair measure here: the sandbox has no GPU, so WebGL is drawn in software and counted as about 9.8s of main-thread "Other" work on the throttled mobile run. That swamps everything else, and a real phone does that work on its GPU. The real improvements are the ones measured directly above.

### Visual regression

All 28 screenshots (14 pages at 390px and 1440px) are the same height before and after, so no layout or section height moved.

- **Identical, 0 changed pixels:** 12 of the 28 shots, including every case study at 390px.
- **Under 10 changed pixels** (single twinkling stars at the top of the sky): car insurance, EcoLiving, FixIt, Op Shop and Trade Me at 1440px.
- **Moving parts that differ even between two identical baseline runs:**
  - Home: the orbit's angle, checked by eye. All three captures sit at different angles and every card image renders fully.
  - About, Contact and Projects: leftover star twinkle near the top of the sky.
  - Diego: the frame of the turning video.

### Visible changes, documented separately

These are the only changes anyone can see, and each comes from a requirement in the brief:

1. **Image viewer close button:** a 42px round button in the top-right corner while an image is open. It's styled like the back-to-top button. It was required (visible close control).
2. **Below 357px wide only:** your name shrinks so it fits (about 36px at 320px, was 40px and cut off), and the contact links and case study badges wrap instead of overflowing.
3. **Keyboard focus ring:** case study images now show the site's existing aqua ring when tabbed to, because they can be focused now.

## Remaining issues

- **Colour contrast, needs your decision.** The big section numbers in case studies ("01", "02"...) measure 2.52:1 (aqua at 35% opacity on the background). Large text needs 3:1. The smallest fix is about 40% opacity (#426a62, 3.04:1), which is slightly brighter. Per the brief this wasn't changed. They're now hidden from screen readers because the process list already gives the order.
- **Pausing motion (WCAG 2.2.2).** The orbit pauses on hover and on keyboard focus and stops with reduced motion. The stars, cloud drift and orbit have no on-page pause control for people who haven't turned on reduced motion. Adding one would be a new visible control, so it's left for you to decide.
- **Layout shift in case study images.** The images have no width and height attributes. Their sizing relies on combined `max-width` and `max-height` rules, and adding attributes would change how some of them scale, so they were left alone. Lighthouse CLS on the home page is 0.
- **Duplicate image text.** Case study images use the caption as alt text and also show it as a visible caption, so screen readers hear it twice. Left as is, because changing the alt text also changes the viewer's label. It can be done if you want.

## Tests that couldn't be done here

- Lighthouse and performance on a real phone and a real GPU. The sandbox draws WebGL in software, so mobile performance needs checking on your phone or with Chrome DevTools on your own computer.
- Safari and Firefox. Only Chrome is available here. `inert`, `AbortController` and `ResizeObserver` are supported in current versions of both.
- Real screen readers (VoiceOver, NVDA). The structure was checked with axe and scripted tests, not by listening.
- A real Formspree submission. It was mocked so nothing actually sent.
- INP. That needs real user interaction data.

## Files changed

- `index.html`: items 1–3, 5–11, 14–19, 21–22
- `js/projects.js`: items 4, 11 (decision boxes), 20
- `js/charts.js`: items 12–13
