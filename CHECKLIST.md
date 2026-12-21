# Standing checklist

Sixteen checks for common faults in web apps. Go through them before merging any change, and in full whenever the site gains something new (a form, a login, a database, a payment, a new package).

This portfolio is a static site on GitHub Pages: no server, database, logins, cookies or payments of its own. Points marked **n/a today** have nothing to check yet. The moment the site gains the thing they're about, they apply in full. `tests/checklist.spec.js` fails if a database, cookie or payment library appears, as a reminder to come back here.

| # | Check | Status here | How it's checked |
| --- | --- | --- | --- |
| 1 | **Secrets.** No keys in browser code or the repo. | Applies | `checklist.spec.js` scans every tracked file for key patterns and secret files. The Formspree form address is public by design. |
| 2 | **Database.** Every table locked down (eg row-level security), no default open access. | n/a today | No database. |
| 3 | **Auth.** Logins, roles and admin pages checked on the server for every page and action. Nobody can sign up as admin. Admins use two-step login. | n/a today | No logins. |
| 4 | **Rate limits** on login, password reset, checkout and any email-sending route. | Applies to the contact form | One send at a time and a hidden spam trap (`contact.spec.js`). The real limit is Formspree's: check its spam settings in the Formspree dashboard. |
| 5 | **Ids.** Users cannot read or change others' data by editing an id. | n/a today | No user data. Made up addresses get the not found page (`navigation.spec.js`). |
| 6 | **Input.** All input validated. Uploads checked by real file type and size, with server-chosen names. | Applies to the contact form | Required fields, a full email address and length limits (name 100, email 254, message 5,000), checked again on send (`contact.spec.js`, `checklist.spec.js`). Text from files is escaped before it's shown (`security.spec.js`). The Trade Me rules demo checks its fields the same way and shows listing text as text, never HTML (`tm-demo.spec.js`). No uploads. |
| 7 | **Prices,** totals and payment status decided only on the server or payment webhook. | n/a today | No payments. |
| 8 | **Leftovers.** No test accounts, seed data, old pages or unused routes in production. | Applies | `checklist.spec.js`: no scratch files, every script is used. The whole repo is published by GitHub Pages, so anything committed is public. |
| 9 | **Errors.** Generic error pages for visitors. Details go to logs only. | Applies | A plain 404 page, and no error details on screen (`navigation.spec.js`, `security.spec.js`). |
| 10 | **Dependencies** updated and audited. CI and build tools pinned to exact versions. | Applies | Exact versions in `package.json` (`.npmrc` keeps new installs exact), Node in `.nvmrc`, actions pinned to commit ids, `npm audit` on every push and every Monday. Three.js is a checked-in copy with an integrity hash, so `npm audit` can't see it: look up its advisories by hand when checking. |
| 11 | **Session cookies** are HttpOnly and Secure. | n/a today | The site sets no cookies. |
| 12 | **Backups** exist and a restore has been tested. Key actions are logged. | Applies | The site is its git history, on GitHub and in working copies. Every change is a commit. Contact messages are kept by Formspree and in the inbox. |
| 13 | **Dates** use the correct local time zone and survive daylight saving changes. | Applies | The Christchurch clock uses `Pacific/Auckland`. `checklist.spec.js` checks it either side of a daylight saving change, from a visitor in another time zone. |
| 14 | **Saves.** Every save checks for errors before showing success. | Applies to the contact form | "Sent" only shows after Formspree confirms. Refused, failed and hung sends are tested (`contact.spec.js`). |
| 15 | **Money** stored in whole cents. | n/a today | No money stored. |
| 16 | **Links.** No broken links, placeholder text or missing database indexes. | Applies | `checklist.spec.js` checks every local file exists and there's no placeholder text. Links to other sites (live demos, GitHub repos, LinkedIn) need a check by hand, as tests don't leave this machine. |

## Using it

- `npm run check` runs the lint and every test, including `tests/checklist.spec.js`.
- For a point a machine can't check (4, 12 and the outside links in 16), check by hand and note it in `testing.md`.
- When a point fails: fix it, add a test that would have caught it, and add a row to `testing.md`.
