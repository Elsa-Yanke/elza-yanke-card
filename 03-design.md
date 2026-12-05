# 03 · Software design

Version 1.2 · 2026-12-05 (v1.0: 2026-11-30, v1.1: 2026-12-03) · Owner: Elza Yanke
Diagrams: `docs/diagrams/` (editable PlantUML `.puml` and Mermaid `.mmd` sources, PNG renders). Wireframes: `docs/wireframes/` (SVG + PNG).

## 1. Sitemap

Seven main pages and an error page. Every main page links to every other main page through the header menu (NFR-02: one click). Source: `diagrams/sitemap.mmd`.

| Page | File | Content (requirement) |
|---|---|---|
| Home | `index.html` | Greeting, introduction, photo, cards to sections (FR-01) |
| Education | `education.html` | KBTU, SITE, program, year, previous school (FR-04) |
| Subjects | `subjects.html` | Completed subjects with descriptions (FR-05) |
| Interests | `interests.html` | Hobbies, extracurricular, achievements (FR-06) |
| Projects | `projects.html` | Projects, technologies, public links (FR-07) |
| Plans | `plans.html` | "Now" and "Later" plans (FR-08) |
| Contact | `contact.html` | LinkedIn, Telegram, form, privacy statement `#privacy` (FR-09, FR-10) |
| Not found | `404.html` | Message and link to Home (FR-13) |

## 2. Wireframes (low fidelity)

| ID | File | Shows |
|---|---|---|
| WF-01 | `wireframes/wf-01-home-desktop` | Header with menu and language buttons, hero text + photo, 4 section cards, footer |
| WF-02 | `wireframes/wf-02-home-mobile` | Header with "Menu" button; language buttons always visible under the header; stacked content |
| WF-03 | `wireframes/wf-03-menu-mobile` | Opened mobile menu with 48 px rows |
| WF-04 | `wireframes/wf-04-list-page-desktop` | Template for Subjects / Interests / Projects / Plans: heading, intro, two-column cards |
| WF-05 | `wireframes/wf-05-contact-mobile` | Contact links, form with an inline error, status area, privacy section |

Breakpoints: mobile < 768 px (one column, menu button), tablet 768–1199 px (two columns, menu button), desktop ≥ 1200 px (full menu in the header). The menu breakpoint moved from 1024 to 1200 px on 2026-12-03 because the Kazakh menu labels did not fit at 1024 px (horizontal scroll found by the overflow test).

## 3. Architecture

A **static multi-page website** without a framework and without a build step. The browser loads an HTML page, the shared CSS and a few small JavaScript modules; the texts come from one JSON file per language. Source: `diagrams/component.puml`.

```
site/                      ← this folder is uploaded to InfinityFree htdocs as-is
├── index.html, education.html, subjects.html, interests.html,
│   projects.html, plans.html, contact.html, 404.html
├── .htaccess              ← HTTPS redirect, ErrorDocument 404, security headers, UTF-8
├── css/
│   ├── fonts.css          ← self-hosted @font-face rules
│   ├── tokens.css         ← colours, fonts, spacing, radius (design tokens)
│   └── main.css           ← layout, components, motion
├── js/
│   ├── main.js            ← entry point: reads data-page, starts the modules once
│   ├── dom.js             ← fade-in helper
│   ├── i18n.js            ← resolve / load / apply / persist language
│   ├── nav.js             ← mobile menu, current page, ?lang on internal links
│   ├── render.js          ← renders lists and cards from JSON (textContent only)
│   └── contact.js         ← form validation and sending to Formspree
├── content/
│   ├── kk.json, ru.json, en.json   ← all texts (same keys)
│   └── site.json          ← URLs, technology names, photo, form limits
└── assets/
    ├── img/               ← elza-portrait.webp / .jpg, decorative SVG
    └── fonts/             ← self-hosted Lora and Nunito (woff2, OFL)
docs/   tools/   README.md   AGENTS.md   ← not uploaded to the hosting
```

**Page structure.** Every HTML page has the same skeleton: skip link → `<header>` (site name, `<nav aria-label>`, language buttons) → `<main id="main">` → `<footer>` (note, Privacy link). The `<body data-page="...">` attribute tells `main.js` which renderer to run. Text elements have `data-i18n="path.to.key"`; lists have containers such as `<ul data-list="subjects.items">`. HTML contains no hard-coded visible text except a `<noscript>` notice in all three languages.

**Navigation.** Header menu on desktop; on screens below 1024 px a "Menu" button (`aria-expanded`, `aria-controls`) opens the list; `Esc` closes it. The current page link gets `aria-current="page"`. The language buttons are always visible (also on mobile) so that switching takes one click. The footer links to `contact.html#privacy`.

## 4. Language-switching mechanism

Source: `diagrams/sequence-language-switch.mmd`.

1. **Resolve** on page load: `?lang=` in the URL (if `kk`, `ru` or `en`) → saved value in `localStorage` (`lang`) → first browser language starting with `kk` or `ru` → `en`.
2. **Load** `content/{lang}.json` with `fetch` (kept in memory after the first load).
3. **Apply:** set `<html lang>`, `<title>` and `<meta name="description">` from `meta.{page}`; fill every `[data-i18n]` element with `textContent` (never `innerHTML`); re-render lists; set `aria-pressed="true"` on the active language button; translate `alt` and `aria-label` attributes through `data-i18n-attr`.
4. **Persist:** save the language in `localStorage` (inside `try/catch`, because storage can be blocked) and update the URL with `history.replaceState` (`?lang=kk`). Internal links get `?lang=` too, so the language is kept even if storage is blocked.
5. **Fail gently:** if the JSON cannot be loaded, show a short message with a "Try again" button (the message is built into `i18n.js` in all three languages, because the dictionary itself is missing) (AC-15).

Each language button has its own `lang` attribute (`<button lang="kk">ҚАЗ</button>`), so screen readers pronounce it correctly.

## 5. Storage approach

| Data | Where it is stored | Why |
|---|---|---|
| Page texts (3 languages) | `site/content/*.json` in the repository, deployed as static files | Content separate from presentation; easy to update; versioned in Git |
| URLs, technology names, limits | `site/content/site.json` | One place for language-neutral data (no duplication in three files) |
| Visitor's language | Browser `localStorage`, key `lang` (+ `?lang=` in the URL) | No cookies and no server needed |
| Contact messages | Not stored on the website; sent to Formspree, forwarded to Elza's private email | PHP `mail()` is restricted on InfinityFree; no database or secrets on the server |
| Source code and history | GitHub repository + Bolt.new project; release ZIP | Backup and traceability |

No database, no cookies, no server-side code.

## 6. Visual design (redesigned 2026-12-03, decision D-06)

The first version used Elza's first palette and a "knitted" look. After reviewing it, Elza found it looked cheap and gave new reference pictures (floral "story cards", wine-and-petal gradient palette). The site was redesigned to that style; the knitting motifs were removed.

**Palette.** Contrast values were calculated with the WCAG formula.

| Token | Value | Use |
|---|---|---|
| `--wine` | `#850E35` | Headings, buttons, links, page-hero panels, footer (9.20:1 on cream) |
| `--rose` | `#EE6983` | Decoration only (2.78:1 on cream — never text) |
| `--dusty` (derived) | `#B5566B` | Large decorative text only (signature, card numbers; 4.31:1, large text needs 3:1) |
| `--petal` | `#FFC4C4` | Pills, headings on wine (6.60:1), strips |
| `--blush` (derived) | `#FBE4E1` | Hover and message backgrounds |
| `--cream` | `#FFF5E4` | Page background; text on wine (9.20:1) |
| `--paper` (derived) | `#FFFBF5` | Cards |
| `--ink` (derived) | `#4A1D2A` | Body text (12.95:1 on cream) |
| `--muted` (derived) | `#7A4552` | Secondary text (6.94:1) |

**Typography** (self-hosted, SIL OFL 1.1): *Cormorant Garamond* 500/600 for uppercase display headings, *Montserrat* 400/600 for text, menu and buttons, *Great Vibes* only for the decorative Latin signature "Elza" (`aria-hidden`). Cormorant Garamond and Montserrat contain all Kazakh letters (ә ғ қ ң ө ұ ү һ і — checked with fontTools); `unicode-range` splits each family so the browser loads only the needed subsets.

**Motifs (own SVG drawings, no stock images).** `lily.svg` (silhouette on the wine panels, like the reference card), `blossom.svg` (five-petal flower: logo, favicon, section titles), `petal.svg` (floating petals). Numbered "story cards" `[01]`, `[02]` with a petal strip, technology "pills", a polaroid photo with tape strips, and a taped paper card for the form. Animations (fade-in, floating petals) are off with `prefers-reduced-motion: reduce`.

## 7. Design decisions and trade-offs

| ID | Decision | Alternatives considered | Why chosen | Trade-off accepted |
|---|---|---|---|---|
| D-01 | Plain HTML, CSS and JavaScript modules, no framework, no build step | React + Vite SPA (Bolt default); PHP templates | InfinityFree serves static files; files can be uploaded as they are; the code is small enough to explain line by line; no `node_modules` in production | Header markup is repeated in 8 HTML files; must be kept consistent (checked by tests) |
| D-02 | Texts in one JSON file per language, rendered by JavaScript | Separate static pages per language (`/kk/`, `/ru/`, `/en/`); PHP rendering on the server | One HTML structure for three languages (no triple copies); content is separate from presentation; a new item needs only JSON changes (AC-11); can be previewed in Bolt (Bolt cannot run PHP) | The site needs JavaScript; without it the visitor sees a `<noscript>` notice. Search engines see less text (not a goal of this site) |
| D-03 | Language stored in `?lang=` + `localStorage` | Cookie; language prefix in the path | No cookies → no cookie banner; works on static hosting; a link with `?lang=ru` can be shared | URLs carry a parameter; if storage is blocked, the parameter alone keeps the language |
| D-04 | Contact form through Formspree (free plan) | PHP `mail()`; PHPMailer with Gmail SMTP; `mailto:` link only | PHP `mail()` is restricted on InfinityFree free hosting; SMTP would need a password stored on the server; `mailto:` would publish the email address | Depends on an external service (50 submissions/month on the free plan); messages pass through a third party (stated in the privacy statement) |
| D-05 | Self-hosted fonts (done 2026-12-03) | Google Fonts CDN | No request to a third party, so visitors' IP addresses are not sent to Google (NFR-04); works with a strict Content Security Policy | 17 font files (≈330 KB total, only the needed subsets are downloaded) are stored in the repository |
| D-06 | Floral redesign with a new palette (2026-12-03) | Keep the first "knitted" design from Bolt; buy a template | The owner rejected the first look; the new style follows her own reference pictures; all drawings are original SVG, so there are no licence problems; palette checked for contrast before use | More decorative assets to maintain; `--rose` and `--dusty` must never be used for normal text |

## 8. Security and dependability design

- `.htaccess`: redirect HTTP → HTTPS; `ErrorDocument 404 /404.html`; `AddDefaultCharset UTF-8`; headers `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `X-Frame-Options: DENY`, and a Content Security Policy: `default-src 'self'; img-src 'self'; connect-src 'self' https://formspree.io; form-action https://formspree.io; base-uri 'self'; object-src 'none'; frame-ancestors 'none'`.
- No inline scripts or `on…=` attributes (so the CSP can forbid them); user input and JSON texts are inserted only with `textContent`.
- External links: `target="_blank" rel="noopener noreferrer"` plus a visually hidden "(opens in a new tab)".
- Form: `maxlength` on inputs, validation in `contact.js`, honeypot field, 10 s timeout, error message with alternatives.
- No secrets in the repository: the Formspree form ID is public by design; hosting and account passwords are never committed.
- `Options -Indexes` (no directory listings), `mod_expires` caching for fonts and images; the 404 page uses `<base href="/">` so it also works for nested missing addresses (review findings R-4, R-11).
- HSTS is deliberately **not** set: the site runs on a shared free subdomain behind InfinityFree's SSL proxy (R-11).
- Backups: GitHub repository, Bolt project versions, tagged release ZIP.

## 9. Reuse and licences

| Component | Used for | Licence / terms |
|---|---|---|
| Cormorant Garamond (Christian Thalmann) | Display headings | SIL Open Font License 1.1 |
| Montserrat (Julieta Ulanovsky et al.) | Text, menu, buttons | SIL Open Font License 1.1 |
| Great Vibes (Robert Leuschke) | Decorative signature | SIL Open Font License 1.1 |
| Font files packaged by Fontsource | Self-hosted fonts | MIT (packaging) / OFL (fonts) |
| Palette reference picture "color pallette by salmverse" and "Case stories" picture by @by_marishhh | Inspiration only (colour values, layout idea); no image or text copied | Colours are not copyrightable; no assets used |
| Formspree | Contact form delivery | Formspree Terms of Service (free plan) |
| Vite (if Bolt uses it for preview) | Local development server only, not deployed | MIT |
| Own SVG drawings, CSS and JS | Whole site | MIT (code) |
| Portrait photo, personal texts | Home and all pages | © 2026 Elza Yanke, all rights reserved (not covered by the MIT licence) |
