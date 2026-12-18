# Testing log

Everything I've tested or fixed on this site, newest first. The table on the "How I built this site" page is built straight from this file, so adding a row here adds it there.

- **Result** is `pass`, `fixed` or `improved`
- **★** marks the strongest tests. Those show first on the site and the rest are behind "Show all tests"
- Add new rows at the top so the log stays in date order

| Date | Test | Where | What happened | Result | ★ |
| --- | --- | --- | --- | --- | :---: |
| 19 Dec 2026 | Scrolling on phones | 5 pages, Pixel 7 at a mid-range phone's speed | Scrolling felt clunky on phones. Timing every frame showed the WebGL stars were the whole cost (with them off every page scrolled at 60fps). On phones the stars now hold still while you scroll, except on Projects where they follow Taranaki, and draw without antialiasing (only soft dots, no visible difference). Typical frame on Home went from 83ms to 33ms, About from 67ms to 17ms, slow frames on Projects from 30 to 8. | improved |  |
| 19 Dec 2026 | Teal star on the About timeline | Phones and tablets | The teal star now moves down the experience list to the step you've scrolled to, and the dotted line it's come down turns teal. On a computer the top step stays teal. Tested scrolling down and back up. | pass |  |
| 19 Dec 2026 | Pressing a card to drag the ring | Desktop, mouse | Also from the tester: pressing a card focused it (it's a link), which set off the keyboard behaviour that glides a focused card to the front. Letting go threw away the spin, slid that card forward and left the ring stopped until you clicked elsewhere, which could look like the page briefly resizing. Only keyboard focus moves the ring now, and a test covers it. | fixed |  |
| 19 Dec 2026 | Dragging the project ring by a card | Desktop, mouse | Reported by a tester: dragging above or below the cards spun the ring, but dragging on a card showed the browser's link drag cursor and the ring stopped mid spin. The cards are links, which browsers let you drag. Turned that off on the cards, and added a test that drags on a card and checks the ring follows the whole way. | fixed |  |
| 17 Dec 2026 | Canopy design boards | Alley Apparel case study, desktop and phone | Added seven boards from Figma (planning, sign in, stock, deliveries, desktop, states and the style kit) with captions, and more on the design process and style kit. Every image loads at phone size from its smaller copy, opens in the image viewer, and axe stays clean. | pass |  |
| 17 Dec 2026 | Alley Apparel and Canopy case study | Desktop and phone | Added the shop and back office case study as project 2, with its own page, share image and sitemap entry. The checkout chart reuses the user flow chart with its own screen reader label. Every page still loads with no errors or blocked content, axe is clean on the new page, and all 127 tests pass. | pass |  |
| 17 Dec 2026 | Case study pages for search and sharing | 10 case studies | Each case study has its own address (eg /work/clash-hub/) with its own title, description, share image and structured data, and opens the case study exactly as the site does. The sitemap lists them all, and CI fails if the pages fall out of date with the project data. 122 tests pass and the screenshots match. | pass | ★ |
| 17 Dec 2026 | Own domain | arleiahebberd.nz | Moved the site to its own address. The 404 page linked its files from the old /portfolio/ path, so it now links from the site root; a test checks its styles load and its links work. Added a canonical link, sitemap and robots.txt with the new address. | fixed |  |
| 17 Dec 2026 | Contact form refusals | Contact, live site | A short test message was turned down by Formspree and the site opened the email app without saying why. It now checks for a full email address before sending, and if Formspree turns a message down it shows the reason and keeps what was typed. The email app only opens if Formspree is down. | fixed |  |
| 17 Dec 2026 | Sent message bird | Contact, phone and desktop | Made the bird bigger and more detailed: an ink seabird with bent wings, feathered tips and a forked tail that beats its wings, leans into the turn and leaves a trail of gold sparks. | improved |  |
| 16 Dec 2026 | Automated test suite | Chrome, desktop and phone | 107 browser tests on every push: every page and link, the project ring and stars, the image viewer, the contact form (mocked, no real email), no sideways scrolling from 320px to 1920px, reduced motion, security, and axe accessibility scans of every page. All pass. | pass | ★ |
| 16 Dec 2026 | Before and after screenshots | 14 pages, phone and desktop | Compared every page against the version before the day's changes. Identical apart from motion (the spinning ring, a video frame) and the new rows in this log. Lighthouse speed the same, accessibility, best practices and SEO still 100. | pass |  |
| 16 Dec 2026 | Mistyped link | Any #address that doesn't exist | Quietly showed Home, so it looked like the link worked. It now shows a not found page with links home and to projects. | fixed |  |
| 16 Dec 2026 | Sent message bird | Contact, phone and desktop | A sent message flies off the button as an ink bird and joins the flock over the sea in the coast drawing. With the drawing below the fold it climbs into the sky and leaves a star. Failed sends don't add a bird, and with motion turned down it just appears in the flock. | pass |  |
| 16 Dec 2026 | Skip to content link | Keyboard, every page but Home | Pressing Skip to content on About, Projects or a case study jumped to the Home page instead of the content. It now moves focus to the content on the same page. Found by the new automated tests. | fixed |  |
| 16 Dec 2026 | Strict security policy | 14 pages, phone and desktop | No inline code, and scripts, styles and fonts only load from the site itself. Three.js and the fonts are now hosted here, so no visitor request goes to a CDN or Google. Every page loads with nothing blocked and looks the same as before. | pass | ★ |
| 16 Dec 2026 | Text that tries to become code | Testing log and project data | Fed the testing table a row with a hidden image tag that runs code. Before, the code ran. Now every field is shown as plain text. | fixed |  |
| 16 Dec 2026 | Pinch zoom between pages | Phone, 390px | Zooming in, say on a star, then opening a page or pressing Back kept the page zoomed in at 2.5x. It now zooms back out on every page change, Back and Forward included, and you can still pinch to zoom after. | fixed |  |
| 16 Dec 2026 | Tampered library | three.js from the CDN | Served a changed copy of three.js. The integrity check stopped it running and the site carried on without the stars. Every page loads with the new security policy and nothing blocked. | pass |  |
| 16 Dec 2026 | Full regression pass | 14 pages, phone and desktop | Screenshots matched the version from before the day's changes apart from the intended fixes. No script errors, page heights unchanged, axe clean on every page, layout fine from 320px to 2560px. | pass |  |
| 16 Dec 2026 | First Tab stop | All pages | The hidden back to top button was the first thing Tab reached, before Skip to content. It's now last and can't be focused while it's hidden. | fixed |  |
| 16 Dec 2026 | Hero animation cost | Home, desktop | The dragon's glide repainted the whole hero drawing every frame. On its own layer, repaints at the top of the page dropped from about 90 to 8 a second. | improved |  |
| 16 Dec 2026 | Project orbit motion | Home, desktop | Hovering froze it dead, a mouse wheel jolted it and two cards could light up at once. It now eases to a stop, speeds up gently and lights one card. | improved |  |
| 16 Dec 2026 | Star speed on fast screens | All pages | The stars drifted 2 to 3 times faster on 120 and 144hz screens. Everything is now timed per second instead of per frame. | fixed |  |
| 16 Dec 2026 | Taranaki on wide screens | Projects, 1920px and up | The summit was cut off with a hard edge through the project stars. It now stays whole and fades out at the sides. | fixed |  |
| 16 Dec 2026 | Stars or a script failing | No WebGL, blocked scripts, JS off | The hero text stayed invisible if the stars couldn't start or a script failed. It now always shows, and the rest of the site keeps working. | fixed | ★ |
| 16 Dec 2026 | Keyboard and screen readers | Image viewer, page changes, headings | Image viewer works from the keyboard with focus kept inside, page changes are announced, heading levels fixed. axe scan clean apart from contrast. | fixed | ★ |
| 16 Dec 2026 | Section number contrast | Case studies | Big section numbers were 2.5:1, under the 3:1 needed. Nudged them just bright enough to pass. | fixed |  |
| 16 Dec 2026 | Small phones | 320px wide | My name, the contact email and case study badges ran off the edge. All fit now, nothing changes from 357px up. | fixed |  |
| 16 Dec 2026 | Hero drawing on phones | Home, 390px | Only the right side shows on a phone, so lines drawn from the left arrived in a rush. They now draw from the visible end. | improved |  |
| 16 Dec 2026 | Contact form | Mocked send, error and hang | Button used to stick on Sent or Sending. It now recovers, can't double send, and keeps what was typed if it fails. | fixed |  |
| 2026-12-16 | Home buttons not hoverable | Home, 1440px | The mountain drawing sat on top of the buttons and caught the mouse, so hovers never reached them. Drawings now let the mouse straight through. | fixed | ★ |
| 2026-12-16 | Button hover feedback | Home and Contact, desktop | Main button gets a soft mint glow and both slide in a small arrow. Mouse only so it doesn't stick after a tap. | improved |  |
| 2026-12-16 | Project stars on phones | Projects, 390px | First tap shows a small tag with the project name, tap again or tap the tag to fly in. Tapping anywhere else closes it. | improved | ★ |
| 2026-12-16 | Storm on phones | About and Home, 390px | Storm used to flip on all at once and looked like a patch switching on. It now eases in with the scroll. | fixed |  |
| 2026-12-16 | Line weight on wide screens | 2352px wide | Lines scaled up with the drawing and looked bold. They now stay laptop-thin on wide screens, phones unchanged. | fixed |  |
| 2026-12-16 | Place names on wide screens | 2352px, 1440px and 390px wide | Takapō's name was cropped off on a very wide screen. Names now move just inside the visible part of each drawing, all 5 names showing at every width. | fixed | ★ |
| 2026-12-16 | Drawing speed | Home, Projects, About, Contact | Drawings further down the page ink in about 30% faster and start sooner as you scroll. The hero keeps its pace to match the star warp. | improved |  |
| 2026-12-16 | Star cursor on the header | Desktop, Chrome | Header shows a small star cursor and the links a bigger glowing one. Off on touch screens, falls back to the normal cursor if the image can't load. | pass |  |
| 2026-12-16 | Op Shop Guide case study | Desktop and phone | Added the data, design decisions, blog and build story, with a category bar chart and an opening hours chart. Checked every claim against the project's code and commits. | pass |  |
| 2026-12-16 | Page changes | Every page, desktop and phone | New pages appeared at the old scroll spot then glided to the top. Now they start at the top and fade up in. | fixed | ★ |
| 2026-12-16 | Images fading in | Case studies and Projects list | Images fade in as they load instead of popping in. Checked none get stuck hidden after scrolling the whole page. | improved |  |
| 2026-12-16 | Project order | Projects page and home spinner | Reordered so the strongest case studies come first, every list and the stars follow it. | pass |  |
| 2026-12-16 | Case study charts | Desktop and phone | Journey map, sitemap, user flow and severity charts drawn in code, sharp at any zoom, no console errors. | pass | ★ |
| 2026-12-16 | User flow on a phone | Case study, 390px | Flow was cut off with no sign it scrolled. Added a swipe hint and a fade on the right edge. | fixed |  |
| 2026-12-16 | Sitemap rails | Case study, desktop | Rail lines ran past the last page in each column. Moved the rail onto each item so it stops at the last one. | fixed |  |
| 2026-12-16 | Image sharpness | Case study | Saved screenshots at full size and higher quality, phone screens doubled for retina. | improved |  |
| 2026-12-16 | Project stars, no haze | Projects page, desktop | Took the blue haze off and tightened each star's glow, stars now sharp with fine spikes, no halos. | improved |  |
| 2026-12-16 | Car insurance case study rename | Every page | No dealer name or teammate names left anywhere on the site, logos blurred on every image. | pass | ★ |
| 2026-12-16 | Interview themes as text | Case study, phone | Swapped slide images for numbered theme cards with the quotes, easy to read at 390px. | improved |  |
| 16 Dec 2026 | Phone screenshots in case studies | Desktop and phone | An earlier image size change squashed phone screens into a wide box. Phone frames now keep their own shape. | fixed |  |
| 16 Dec 2026 | Demo clip on the Diego page | Desktop and phone | Didn't start on its own when opening the page. Setting muted in code lets it play, and it shows controls instead if motion is turned down. | fixed |  |
| 16 Dec 2026 | Car insurance case study | Desktop and phone | All images load as you scroll, the phone versions load the smaller copies. | pass |  |
| 16 Dec 2026 | First paint | Lighthouse, phone | Nothing showed for 5.6s while the scripts loaded. Loading them in the background brought it to 1.5s. | improved | ★ |
| 16 Dec 2026 | Scrolling About on a slow phone | Phone, CPU slowed 4× | The colour change restyled the whole page on almost every scroll. Fewer steps roughly halved the work, and phones now get one quick fade instead. | improved | ★ |
| 16 Dec 2026 | Accessibility, best practices, SEO | Lighthouse | Scored 100 in all three, on phone and desktop. | pass | ★ |
| 16 Dec 2026 | Project spinner on a phone | Phone, 390px | The cards bunched into each other. Phones now get a swipe row, the ring stays on bigger screens. | fixed | ★ |
| 16 Dec 2026 | Back to top button | Phone and desktop | Shows after a screen and a half on long pages, stays hidden on Contact. | pass |  |
| 16 Dec 2026 | Project stars on a phone | Phone, 390px | Looked fuzzy because they were drawn small and stretched. They now draw at full sharpness with a softer glow. | fixed |  |
| 16 Dec 2026 | Testing log on the site | Phone and desktop | Shows the 10 strongest tests, the button opens all of them and Show fewer closes them again. | pass |  |
| 15 Dec 2026 | Hero on a wide monitor | Desktop, 2560px | The top of the mountains and the dragon were cut off. The landscape now grows with the screen width. | fixed | ★ |
| 15 Dec 2026 | Spinner smoothness | Desktop | It read the page width every frame, which made the browser redo the layout. It now measures only on resize. | fixed | ★ |
| 15 Dec 2026 | Mist in the drawings | Desktop and phone | Moving blurred mist meant re-blurring every frame. Kept it still, the movement was barely visible. | fixed | ★ |
| 15 Dec 2026 | Updates on the live site | Live site | The browser kept an old copy of the drawing script after an update. The script links now have version numbers. | fixed | ★ |
| 15 Dec 2026 | Project type labels | Desktop | Lost their colours after I cleaned out unused code, the class names are built in code so the check missed them. Restyled as star pills. | fixed | ★ |
| 15 Dec 2026 | Contact form | Live site | A test message arrived in my inbox. | pass | ★ |
| 15 Dec 2026 | Project filters on a phone | Phone, 390px | The buttons wrapped onto two lines. They now scroll sideways in one row. | fixed |  |
| 15 Dec 2026 | Broken link | Live site | Shows the ink 404 page with links back home. | pass |  |
| 15 Dec 2026 | Case study images | Desktop | Open full size on click, close with a click or Esc. | pass |  |
| 15 Dec 2026 | Hero on a tall tablet | Tablet, 1024 × 1366 | Big empty gap under the text and the dragon was cut off. The landscape is taller on upright tablets and keeps the right side in view. | fixed |  |
| 15 Dec 2026 | Hero text over the mountains | Laptop, 1617 × 765 | The intro text sat over the peak lines and was harder to read. The text now sits above the peaks. | fixed |  |
| 15 Dec 2026 | Project spinner on a wide monitor | Desktop, 2560px | The cards looked small in all that space. The ring and cards now scale with the screen. | improved |  |
| 15 Dec 2026 | Projects title on a phone | Phone, 390px | The sky and Taranaki filled the whole first screen. The sky band is shorter on phones so the title shows straight away. | fixed |  |
| 15 Dec 2026 | White diagrams in case studies | Desktop | Glared on the dark page and some were huge. Capped the size and toned them down, full brightness on hover. | improved |  |
| 15 Dec 2026 | Screenshots in a browser frame | Desktop | The image didn't fill its frame. The frame is now capped instead of the image. | fixed |  |
| 15 Dec 2026 | Project stars while scrolling | Desktop | The stars stayed still while the page moved, so they slid down onto Taranaki. They now scroll with the page. | fixed |  |
| 15 Dec 2026 | Taranaki label | Desktop | Sat on the slope of the mountain. Moved into open sky. | fixed |  |
| 15 Dec 2026 | How I work on About | Desktop | The stages didn't light up when landing straight on About. They now update as soon as the page shows. | fixed |  |
| 15 Dec 2026 | How I work column | Desktop | Too tall to stay put while reading. Made it smaller so the whole column stays in view. | fixed |  |
| 15 Dec 2026 | Link preview | Live site | The preview image loads, so links shared on LinkedIn or Messenger show the hero art. | pass |  |
