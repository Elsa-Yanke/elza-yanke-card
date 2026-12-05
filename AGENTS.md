# AGENTS.md — instructions for AI coding assistants (Bolt.new, Claude, others)

Read this file before every task. If a prompt conflicts with this file, follow this file and say so.

## 1. Project and scope
- Personal website of **Elza Yanke**, a 3rd-year KBTU student, in **Kazakh (kk), Russian (ru) and English (en)**.
- Static multi-page site: plain **HTML + CSS + JavaScript ES modules**. **No framework** (no React/Vue/Angular), **no Tailwind**, no TypeScript, no bundler output for production.
- Production = the `site/` folder uploaded as-is to InfinityFree (Apache, static files, HTTPS). Nothing outside `site/` is deployed.
- Out of scope: login/authentication, database, backend code, analytics, cookies, blog, CMS.

## 2. Repository map
| Path | Purpose |
|---|---|
| `site/*.html` | 7 pages + `404.html`; `<body data-page="home|education|subjects|interests|projects|plans|contact|notFound">` |
| `site/css/fonts.css`, `tokens.css`, `main.css` | Self-hosted fonts, design tokens and styles |
| `site/js/main.js`, `i18n.js`, `nav.js`, `render.js`, `contact.js`, `dom.js` | Small ES modules (see docs/03-design.md §3–4) |
| `site/content/{kk,ru,en}.json` | **All visible texts** (same keys in each file) |
| `site/content/site.json` | URLs, technology names, photo, form limits (language-neutral) |
| `site/assets/img`, `site/assets/fonts` | Images and self-hosted fonts |
| `site/.htaccess` | HTTPS redirect, 404, security headers |
| `docs/` | Requirements (FR/NFR/US/AC), privacy review, design, diagrams, wireframes — **read-only for agents** |
| `tools/check-i18n.mjs` | Content checker (keys, HTML keys, project ids, https) |
| `tests/e2e_test.py` | End-to-end tests T01–T19 mapped to AC-01…AC-15 and NFRs |

## 3. Commands
- Install: `npm install` (only the dev server `vite` is installed)
- Preview: `npm run dev` (serves `site/` on a local port; Vite is a dev server only)
- Content check: `npm run check:i18n` → must print `OK` (same keys in kk/ru/en, HTML keys exist, project ids, https URLs)
- Static checks: `npm test` (content check + html-validate)
- End-to-end tests: serve `site/` (`python3 -m http.server 8765` inside site/) and run `npm run test:e2e` (Playwright, 19 tests, writes `tests/results-local.json`); for the live site: `python3 tests/e2e_test.py https://elza-yanke.free.nf --deployed`
- There is no build step. Do not add one.

## 4. Content rules (very important)
- **Never invent content.** Do not add achievements, skills, jobs, grades, dates, numbers, quotes, testimonials, social links or any fact that is not already in `site/content/*.json`.
- Do not write visible text in HTML or JS. Every visible string (including `alt`, `aria-label`, `title`, button and error texts) comes from the JSON files through `data-i18n` / `data-i18n-attr`. Exception: the `<noscript>` notice and the built-in "texts could not be loaded" message in `i18n.js` (both in kk, ru, en).
- If a text is missing, add the key to **all three** JSON files and tell the human; never leave placeholder text such as "Lorem ipsum" or "TODO" in pages.
- An empty list (e.g. `interests.achievements`) hides its whole group; it is not filled with examples.
- No personal data beyond the JSON files: no phone, address, email address, student ID, grades or documents.

## 5. Coding conventions
- Semantic HTML: `header`, `nav`, `main#main`, `section`, `article`, `footer`; one `h1` per page; skip link first in `<body>`.
- Insert text only with `textContent` / `setAttribute`. **Never use `innerHTML`, `insertAdjacentHTML` or `eval`** with content or user input.
- No inline `<script>` code, no `onclick=` attributes, no inline `style=` (a Content Security Policy forbids them).
- CSS: use the variables from `tokens.css`; mobile-first; breakpoints 560, 768, 900 and 1200 px (full menu from 1200 px); no `!important` except in the reduced-motion block and `.visually-hidden`.
- Colours: text `--ink`/`--muted` on `--cream`/`--paper`; headings, links, buttons and focus `--wine`; on wine panels use `--cream`/`--petal`; `--rose` and `--dusty` are decoration / large text only.
- Modules are initialised **once** per page load (`initNav()`, `initContact(getDict, site)`); a language switch only re-renders texts. Never attach listeners inside `renderPage()`.
- Accessibility: visible `:focus-visible` outline, touch targets ≥ 44 px, `aria-current="page"` on the current link, `aria-expanded` on the menu button, `aria-pressed` on language buttons, `lang` attribute on each language button, `prefers-reduced-motion` respected.
- External links: `target="_blank" rel="noopener noreferrer"` + visually hidden `ui.newTab` text.
- Files and functions: small, named by purpose, English names, 2-space indentation, ES modules with explicit imports.

## 6. Acceptance criteria (summary — full text in docs/01-requirements.md)
AC-01 language switch keeps the page and changes all texts, title and `<html lang>` · AC-02 language kept between pages and reloads · AC-03 education content · AC-04 subjects with descriptions, no grades · AC-05 project links open safely in a new tab · AC-06 form errors per field, in the current language, nothing sent · AC-07 success / failure messages · AC-08 privacy statement reachable from every footer · AC-09 360 px: no horizontal scroll, menu button, 44 px targets · AC-10 keyboard: skip link, visible focus, Enter/Space work · AC-11 new JSON item appears without HTML/CSS changes · AC-12 `check:i18n` OK · AC-13 404 page · AC-14 HTTPS redirect · AC-15 message + "Try again" if texts fail to load.

## 7. Forbidden actions
- Adding dependencies, frameworks, CDNs, analytics, trackers or cookies (unless the human explicitly asks).
- Editing `docs/` or `site/content/*.json` texts without being asked (adding missing keys is allowed only when reported).
- Committing secrets, passwords, `.env` files or hosting credentials.
- Deleting files or tests the human did not mention; rewriting the whole project when a small change is asked.
- Publishing/deploying on behalf of the human.

## 8. Review gates
1. Before editing: list the files you will change and why (one change per task).
2. After editing: list changed files and functions, and confirm `npm run check:i18n` prints `OK`.
3. Read-only tasks (reviews, analysis) must not change any file.
4. A human checks the preview in all three languages on desktop and mobile width before the change is kept.
