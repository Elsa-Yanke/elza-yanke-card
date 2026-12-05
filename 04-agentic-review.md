# 04 · Agentic code review log

- **Date:** 2026-12-05
- **Reviewer agent:** Claude (claude.ai, new chat outside this project, Opus 5.5). It got the repository ZIP of 2026-12-03 (commit `52558e8`) and a prompt with context: AGENTS.md, the requirements, the repository map and the constraints. Its job was to review only, without rewriting code.
- **Full prompt and answer:** 03_AI_Evidence.pdf, exchange E6.
- **Scope:** requirements and acceptance criteria, security, accessibility, maintainability.
- **Verification:** Elza and Claude (the coding assistant in the main project chat) checked each important finding. They read the code, ran the end-to-end tests (`tests/e2e_test.py`), measured contrast with the WCAG formula, and ran a before/after check where possible.

| ID | Finding (short) | Sev. | Decision | Reason / evidence | Change |
|---|---|---|---|---|---|
| R-1 | Formspree endpoint still a placeholder; detection by string search | High | **Accepted** | True for the deployed release (FR-09, AC-07 success path impossible) | Real endpoint `f/mnpvaelz` in site.json; strict pattern check `^https://formspree.io/f/[A-Za-z0-9]+$`; T07 passes |
| R-2 | Wine focus ring invisible on wine footer and 404 hero; 404 button wine on wine | High | **Accepted** | Contrast ring/background 1.00:1 (calculated) | `.site-footer :focus-visible, .page-hero :focus-visible { outline-color: cream }` (9.20:1); cream button in page heroes |
| R-3 | Failed language switch: `lang` changed before success, empty retry callback, retry bound only once | Medium | **Accepted** | Confirmed by reading `main.js`/`i18n.js` | `lang` set only after success; retry handler stored and replaced on each error; T15 (blocked kk.json → retry recovers) passes |
| R-4 | 404 page uses relative paths, breaks for nested URLs like `/a/b` | Medium | **Accepted** | Correct for Apache ErrorDocument (served at the missing URL) | `<base href="/">` in 404.html (allowed by `base-uri 'self'`); deployed test T13 checks `/a/b/c` |
| R-5 | Form field borders 1.61:1 | Medium | **Accepted** | Recalculated: 1.61:1 on white; WCAG 1.4.11 needs 3:1 | Border `--dusty` (4.66:1 on white) |
| R-6 | Language buttons 40 px, below own 44 px rule | Medium | **Accepted** | Matches our NFR-01 | `min-height: 44px`; T09 finds no target < 44 px at 360 px |
| R-7 | Role switching on one live region; summary focus overwritten; summary not hidden | Medium | **Accepted** | Confirmed in `contact.js` | Two permanent regions (`role=status`, `role=alert`); summary has `role=alert`, focus goes only to first invalid field; summary hides when errors are fixed |
| R-8 | Current page shown only by 2 px rose underline (2.78:1) | Medium (unsure) | **Corrected** | Elza thought this was nit-picking, but the indicator does carry meaning, so it should not use a decoration-only colour | 3 px `--wine` underline + wine text instead of the agent's petal background (keeps the desktop look) |
| R-9 | Menu does not work if texts fail to load | Medium-low | **Accepted** | Confirmed: `initNav()` ran only after a successful load | `initNav()` runs at start-up, independent of JSON |
| R-10 | Language buttons active before site.json loads; out-of-order responses | Low-medium | **Accepted** | Race is real in the code | Buttons disabled until the first load; request counter drops stale results |
| R-11 | Headers: no HSTS, redirect uses `HTTP_HOST`, `data:` in img-src, no `Options -Indexes`, no caching | Low | **Corrected** | Applied: `data:` removed (no data: URIs are used), `Options -Indexes`, `mod_expires` caching. Not applied: **HSTS**, because the site runs on a shared free subdomain behind InfinityFree's SSL proxy (a wrong HSTS cannot be undone for visitors); **fixed host**, because `HTTP_HOST` can only be our own domain on this account | `.htaccess` updated |
| R-12 | Client-side-only honeypot; suggests Formspree reCAPTCHA; add `method="post"` | Low | **Rejected** (reCAPTCHA part) | reCAPTCHA loads Google scripts and cookies, against NFR-04 (no trackers) and our CSP; Formspree already validates and filters spam on its side; the CSP `form-action` blocks a no-JS GET leak | Only `method="post"` added |
| R-13 | Empty meta description for non-JS clients; `lang` set only inside `if (meta)` | Low | **Accepted** | Confirmed | English default description in each HTML file; `lang` set unconditionally |
| R-14 | Mixed-language noscript without `lang`; load-error box without `lang` | Low | **Accepted** | WCAG 3.1.2 | `<span lang="kk/ru/en">`; `box.lang` set |
| R-15 | Checker does not verify HTML keys, project ids, https; no `npm test`; html-validate not pinned | Low | **Accepted** | True | `check-i18n.mjs` extended (4 checks); `npm test` = checker + html-validate (pinned); e2e suite added. The 3 html-validate rules for JS-filled text stay off (reason in README) |
| R-16 | Dead code: `notFound` mapping, unused `ui.menuClose`, unused site.json keys, double `updateInternalLinks`, timer not cleared on failure | Low | **Accepted** | All confirmed | Removed / fixed; site.json `languages` now used by the checker |
| R-17 | Stray 1180 px breakpoint, hard-coded colours, "Company" label text in HTML | Low | **Accepted** (label kept) | Breakpoint and colours confirmed. The honeypot label stays: it is inside `aria-hidden` and off-screen, only bots read it | 1200 px; new tokens `--wine-dark`, `--error-bg`, `--ok-bg`, `--ok-ink` |
| R-18 | `@import` waterfall; site.json and dictionary loaded one after another | Low | **Accepted** | True | Three `<link>` stylesheets; `Promise.all` for site.json + dictionary |
| R-19 | `#privacy` anchor may land in the wrong place because content is built by JS (agent unsure) | Low | **Accepted after testing** | Before the fix (commit `52558e8`): footer link → privacy section top at 887 px in an 800 px phone viewport, i.e. **not visible**; at 1280 px it was at 453 px, not at the top | Re-scroll to `location.hash` after the first render; T08 now passes on all 7 pages |
| R-20 | docs/02 still lists the old palette and fonts | Low | **Accepted** | True | C-16–C-18 updated |

**Summary:** 17 accepted (R-19 only after our own test showed it was real), 2 corrected (R-8, R-11), 1 rejected (R-12, the reCAPTCHA suggestion). Elza also disagreed with the severity of R-1: the placeholder was planned until release. It was still fixed, because the reviewer judged the release, not the work in progress.

**What the agent could not do:** it did not run the site and had no network access. Our own runs covered this: e2e tests in Chrome, axe-core, html-validate, and checks on the deployed site.
