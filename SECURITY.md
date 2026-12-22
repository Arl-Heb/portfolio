# Security notes

What protects this site, what GitHub Pages won't let it do, and what would close the gap. `CHECKLIST.md` is the list to run through before a merge. This page is the reasoning behind the browser side of it.

## What the site is

A static site: HTML, CSS and JavaScript files served by GitHub Pages. No server code, database, logins, cookies or payments. The only thing a visitor can send is the contact form, which posts to Formspree.

## What's in place

| Protection | How | Checked by |
| --- | --- | --- |
| Only this site's code runs | A Content Security Policy in a `<meta>` tag: scripts, styles and fonts from this site only, no inline scripts, no inline styles, no `eval` | `tests/security.spec.js` |
| Third-party code can't be swapped | Three.js is a checked-in copy with an integrity hash, and a changed copy is refused | `tests/security.spec.js` |
| Only known apps can be framed | `frame-src` lists the four live demo addresses and nothing else. Each frame is sandboxed, loads only when asked, and only FixIt may ask for location | `tests/live-demo.spec.js` |
| The form can only post to Formspree | `form-action` and `connect-src` in the policy | `tests/security.spec.js` (no policy violations on any page) |
| Text is never run as code | Text from files and from visitors is escaped or set as text, never as HTML | `tests/security.spec.js`, `tests/tm-demo.spec.js` |
| No secrets in the repo | A scan of every tracked file | `tests/checklist.spec.js` |
| Packages are pinned and audited | Exact versions, `npm audit` on every push and every Monday | `.github/workflows/tests.yml` |
| Links out don't hand over the page | The one link that opens a new tab has `rel="noopener"`, and the referrer policy sends other sites the address of the site only, never the page | `tests/live-demo.spec.js` |

## What GitHub Pages can't do

GitHub Pages gives no way to set response headers. A policy in a `<meta>` tag covers most of the Content Security Policy, but the standard leaves some parts out of the meta version, and some protections only exist as headers.

| Missing | What it would do | Why it's missing | Risk here |
| --- | --- | --- | --- |
| `frame-ancestors` (or `X-Frame-Options`) | Stop other sites showing this one inside a frame (clickjacking) | Ignored in a `<meta>` policy. Header only | Low. There's nothing to click that acts on an account: no login, no payment. The worst case is the site shown inside someone else's page |
| `Permissions-Policy` | Switch off camera, microphone and so on for the page and its frames | Header only | Low. The site asks for none of them, and each framed demo gets only what its `allow` lists |
| `X-Content-Type-Options: nosniff` | Stop a browser guessing a file's type | Header only | Low. Every file is this site's own, served with the right type |
| `Strict-Transport-Security` | Make browsers refuse plain HTTP | Header only, and set by GitHub, not this repo | Low. "Enforce HTTPS" is on in the Pages settings and the policy has `upgrade-insecure-requests` |
| CSP reports (`report-to`) | Tell me when the policy blocks something on a visitor's device | Ignored in a `<meta>` policy | Low. Violations are caught in tests instead |
| `Cross-Origin-Opener-Policy` and friends | Isolate the page from windows it opens | Header only | Low. The site keeps nothing in the page worth reaching |

The headers the live site really sends haven't been read from the development workspace, which can't reach the site. To see them: open the site, then DevTools → Network → the first request → Response Headers, or run the address through securityheaders.com.

## Closing the gap without moving the site

Not done, as each is a change to how the site is served and that's a decision to make on purpose.

1. **Put Cloudflare (free plan) in front of GitHub Pages.** The domain's name servers move to Cloudflare, GitHub Pages stays the host, and a Transform Rule adds the headers above to every response. Nothing in this repo changes. Trade-offs: one more account and service in the path, DNS moves away from the registrar, and the HTTPS certificate set-up needs care so Pages keeps renewing its own.
2. **Host on Cloudflare Pages or Netlify instead.** Both read a `_headers` file from the repo, so the headers live in git next to the code and can be tested. Trade-offs: a hosting move, and the deploy no longer comes from GitHub Pages.
3. **Stay as is.** Reasonable for a portfolio with no accounts or payments. The gaps above are the cost.

If option 1 or 2 is taken, the headers to add:

```
Content-Security-Policy: (the current policy) ; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), payment=(), usb=(), geolocation=(self "https://fix-it-group-project.vercel.app")
Strict-Transport-Security: max-age=31536000
Cross-Origin-Opener-Policy: same-origin-allow-popups
```

## Other things to know

- **The whole repo is public.** GitHub Pages publishes every committed file, tests and notes included. Nothing private goes in.
- **The contact form's real spam limit is Formspree's.** The site allows one send at a time and has a hidden trap field, but a script can post straight to Formspree. Check the spam settings in the Formspree dashboard.
- **Three.js is at r128**, a checked-in copy. `npm audit` can't see it, so its advisories need a look by hand when dependencies are checked.
- **The live demos are other sites.** They're my own apps on Vercel, framed in a sandbox, but what runs inside them is whatever those apps serve.

## Reporting a problem

Email arleia.hebberd@outlook.com.
