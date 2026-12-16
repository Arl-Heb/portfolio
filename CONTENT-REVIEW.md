# Case study content review

Branch `content-review`, from `main` at `a83e471`. This branch changes content and evidence only. The design, artwork and animations are untouched.

## How claims were checked

| Source | Used to check |
|---|---|
| `img/cr-survey.webp` (survey charts) and the Clash Hub group document | A/B vote counts and the test plan |
| the client usability test report (.docx) | Participants, task completion and SUS for online car insurance |
| `trademe-listing-checker` repo, with tests run and rules run on test listings | Rule results, AI fallback trigger, rate limits, test counts, screenshot |
| `testing.md` | First paint and Lighthouse results for this site |
| `FixItGroupProject` repo | Page ownership (5 of 12 page folders) |
| UX Principles assessment PDF (EcoLiving) | Sketch feedback from five people |
| C++ assessment file | 2,803 lines |

## What changed

**All case studies.** The summary box at the top now shows the problem, **my role**, what I did and the result, plus a full-width **Strongest evidence** line with a "See it" link that jumps to the section that backs it up. The role was already in the data but never shown.

**Clash Hub.**
- The 63% is now explained as 15 of 24 screen votes from 6 people (4 screens each), not 63% of people.
- Added the missing Player Profile result (4 to 2 for B).
- Added a plain note that 6 is a small sample used to steer the design, not to prove anything.
- "Around 40 test cases" is now the exact 38, all passed, one after a fix.

**Online car insurance.** The summary, test section and SUS label now say the results come from one moderated session with one participant. A note says it isn't statistically meaningful and that testing with more people is the next step. "Ran a full usability test" became "ran a moderated usability session".

**Trade Me Listing Checker.**
- New section, "What the rules catch":
  - a real screenshot of the running app flagging a test-suite listing as high risk;
  - a table of 7 test-suite listings run through the real rules, with the exact text each rule returned, the risk level, and whether the AI second opinion would be asked.
- The AI fallback is described precisely: it only runs when no rule finds a high risk.
- Added the rate limits (20 checks, 5 imports per 10 minutes).
- Testing now shows 22 of 22 passing (13 rule tests, 9 importer tests) and what they cover.

**How I built this site.** First paint (5.6s to 1.5s on a phone) is in the summary. The Testing section splits Lighthouse properly: 100 for accessibility, best practices and SEO on phone and desktop. Performance gets its own honest line (mid 90s desktop, about 50 to 70 in simulated phone runs) with the reason.

**FixIt.** Role is "Front-end lead and UX/UI designer for the core flow, in a team of three". It's clear what's mine (five core screens, repo, shared styles) and that Georgia and Bradley built their own pages in the same structure. The commit count stat is removed.

**NZFTC.** Role is "Scrum Master and lead developer", with my teammate credited for leading the hi-fi designs.

**EcoLiving.** "Opinions were split" is replaced with the real feedback: 2 to 2 at first glance with one no preference, and 3 of 5 found direction B easier to use. No names.

**Op Shop Guide.** Removed "in 17 commits". The parser bug section is kept as is.

## Files changed

- `js/projects.js`: all the content above, a `ruleTable()` helper and the `tm-check.webp` size entry
- `index.html`: summary box shows role and evidence (2 column grid plus a full-width evidence row), and styles for `.cs-note` and the risk badges
- `img/tm-check.webp` and `img/sm/tm-check.webp`: new screenshot of the Trade Me checker running
- `CONTENT-REVIEW.md`: this file

## Still needed from Arleia

- Live URLs for the Op Shop Guide, FixIt and Diego (on Vercel).
- FixIt "the team finished 40 cards": still in, but not confirmed by anything I could see.
- Car insurance: whether the second session ran, and its results if so.
- This site: a phone Lighthouse performance score from a real phone.
- Trade Me: a screenshot of the AI second opinion's output, if one exists.

## Notes

- The 320px badge overflow on FixIt and EcoLiving is fixed on the `tech-repairs` branch, not here.
- Commit counts are not used anywhere, as requested.
