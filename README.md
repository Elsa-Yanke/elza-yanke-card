# Elza Yanke · personal website

A gentle personal website in **Kazakh, Russian and English**, built with a documented vibe-coding workflow for **TSIS #01 (Software Engineering, KBTU)**.

- Public URL (after launch): https://elza-yanke.free.nf
- Hosting: InfinityFree (free subdomain, HTTPS)
- Vibe-coding platform: Bolt.new (free plan) for the first version; Claude (Opus 5.5) as coding assistant after the Bolt token limit was reached
- Author: Elza Yanke

## Status

| Date | Milestone |
|---|---|
| 2026-11-29 | InfinityFree account and subdomain `elza-yanke.free.nf` created |
| 2026-11-30 | Requirements baseline, content in 3 languages, privacy review, design and UML |
| 2026-12-01 | First version generated with Bolt.new (commit `d804147`); Bolt monthly token limit reached |
| 2026-12-03 | Repository cleaned up; 4 defects fixed; floral redesign with self-hosted fonts; content update |
| 2026-12-05 | Agentic code review (20 findings, see docs/04-agentic-review.md) and fixes; end-to-end test suite; Formspree form connected; release v1.0 |

## Repository structure

```
docs/            requirements, privacy review, design, diagrams (PlantUML/Mermaid), wireframes
site/            the website (uploaded to hosting as-is)
  content/       kk.json, ru.json, en.json (all texts) + site.json (URLs, limits)
  assets/img/    images
tools/           check-i18n.mjs (translation completeness check)
AGENTS.md        rules for AI coding assistants
```

## Commands

```bash
npm install          # installs the local dev server (Vite) only
npm run dev          # preview the site from ./site
npm run check:i18n   # content checker: same keys in kk/ru/en, HTML keys exist, project ids, https URLs
npm test             # content checker + html-validate (rules for JS-filled text are off, see .htmlvalidate.json)
# end-to-end tests (needs Python 3, `pip install playwright`, Chrome):
(cd site && python3 -m http.server 8765) &   # then:
npm run test:e2e     # 19 tests mapped to AC-01..AC-15; results in tests/results-local.json
```

## Deployment

Upload the **contents** of `site/` (including `.htaccess`) into `htdocs/` with the InfinityFree File Manager or FTP. Do not upload `docs/`, `tools/`, `node_modules/` or this README.

## Documentation

1. [Requirements baseline and Agile plan](docs/01-requirements.md)
2. [Content, privacy and ethical review](docs/02-content-privacy.md)
3. [Software design and UML](docs/03-design.md)
4. [Agentic code review log](docs/04-agentic-review.md)

## Licences

- Source code: MIT (see `LICENSE`).
- Portrait photo and personal texts: © 2026 Elza Yanke, all rights reserved.
- Fonts Cormorant Garamond, Montserrat, Great Vibes: SIL Open Font License 1.1.
