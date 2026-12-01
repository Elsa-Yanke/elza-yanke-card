# 02 · Content, privacy and ethical review

Version 1.0 · 2026-11-30 · Owner: Elza Yanke

## 1. Content inventory

All texts are stored in `site/content/{kk,ru,en}.json` (one file per language, same keys). Language-neutral data (URLs, technology names, photo path, form limits) is in `site/content/site.json`. `tools/check-i18n.mjs` checks that the three files have the same keys (result on 2026-11-30: **OK, 128 text keys each**).

| ID | Item | Page | EN | RU | KK | Source | Owner |
|---|---|---|---|---|---|---|---|
| C-01 | Name, greeting, introduction | Home | ✔ | ✔ | ✔ (review) | Elza's questionnaire, 2026-11-30 | Elza Yanke |
| C-02 | Portrait photo (`elza-portrait.webp/.jpg`) + alt text | Home | ✔ | ✔ | ✔ (review) | Selfie taken by Elza herself; cropped to 600×800, metadata removed | Elza Yanke |
| C-03 | University, school, program, year | Education | ✔ | ✔ | ✔ (review) | Questionnaire; official KBTU names to be checked by Elza | Elza Yanke |
| C-04 | Previous school ("a gymnasium in Astana", no school number) | Education | ✔ | ✔ | ✔ (review) | Questionnaire | Elza Yanke |
| C-05 | 5 completed subjects with descriptions | Subjects | ✔ | ✔ | ✔ (review) | Elza's own descriptions, simplified by AI (Claude), checked by Elza | Elza Yanke |
| C-06 | Hobbies: knitting, programming, reading | Interests | ✔ | ✔ | ✔ (review) | Questionnaire | Elza Yanke |
| C-07 | Extracurricular: book club | Interests | ✔ | ✔ | ✔ (review) | Questionnaire | Elza Yanke |
| C-08 | Achievements | Interests | — | — | — | Not provided yet; group hidden while empty (FR-06) | Elza Yanke |
| C-09 | Project: Smart Campus Room Availability Checker + links | Projects | ✔ | ✔ | ✔ (review) | Elza's coursework (GitHub `Elsa-Yanke/smart-campus-13`, Bolt demo) | Elza Yanke |
| C-10 | Project: this website + link | Projects | ✔ | ✔ | ✔ (review) | This project | Elza Yanke |
| C-11 | Future plans | Plans | ✔ | ✔ | ✔ (review) | Elza's text, simplified by AI, checked by Elza | Elza Yanke |
| C-12 | LinkedIn and Telegram links | Contact | ✔ | ✔ | ✔ | Elza's public profiles | Elza Yanke |
| C-13 | Contact form labels, validation, success/error messages | Contact | ✔ | ✔ | ✔ (review) | Written for this project | Elza Yanke |
| C-14 | Privacy statement | Contact | ✔ | ✔ | ✔ (review) | Written for this project | Elza Yanke |
| C-15 | Navigation, buttons, page titles and descriptions, 404 texts | all | ✔ | ✔ | ✔ (review) | Written for this project | Elza Yanke |
| C-16 | Colour palette (Soft Blush, Old Rose, Pale Slate, Cool Steel, Taupe Grey) | all | — | — | — | Palette picture chosen by Elza; only the colour values are used (colours are not copyrightable) | — |
| C-17 | Decorative SVG: granny-square pattern, four-point sparkle, "stitch" borders | all | — | — | — | Drawn for this project in code | Elza Yanke |
| C-18 | Fonts: Lora (headings), Nunito (text) | all | — | — | — | Google Fonts / Fontsource | SIL Open Font License 1.1 |
| C-19 | Formspree form endpoint | Contact | — | — | — | External service (free plan) | Formspree terms of service |

"(review)" = written in Kazakh by AI from the English/Russian text; must be reviewed by a fluent Kazakh speaker before release (NFR-09, risk RK-03). No icons, stock photos, certificates or images of other people are used.

## 2. Classification of personal details

| Detail | Class | Decision and reason |
|---|---|---|
| Full name (Elza Yanke / Эльза Янке) | Public | Needed to identify the site owner |
| Own photo | Public | Elza's own selfie, published by her choice. Cropped to remove most of the room; EXIF/location data removed (checked: no metadata in the output files). No other people in the photo |
| University, school, program, year of study | Public | Required content; no group number or schedule |
| Previous school | Public (general) | Only "a gymnasium in Astana"; the school number is omitted |
| Completed subjects (names and what was learned) | Public | Required content; **grades omitted** |
| Hobbies, book club | Public | Required content; book-club members are not named or shown |
| Projects and their public links | Public | Only repositories and demos that are already public and contain fictional data only |
| Future plans | Public | Required content |
| LinkedIn profile | Public | Professional contact |
| Telegram username (@keelsayan) | Public | Elza's choice of contact; risk of spam accepted (see R-01) |
| Email address | Private | Used only inside Formspree; never shown in the page or source code |
| Student ID, IIN, grades, transcripts, documents | Omitted | Not needed; forbidden by the brief |
| Phone number, home address, date of birth, exact city of residence | Omitted | Not needed; forbidden by the brief |
| Private photos | Omitted | No authenticated area exists, so nothing private is uploaded |
| Information or photos of other people | Omitted | Nobody else appears; if this changes, written permission is required first |

## 3. Privacy and ethical risk assessment

| ID | Risk | Example | Mitigation | Residual risk |
|---|---|---|---|---|
| R-01 | Oversharing | Telegram username invites spam; photo shows part of a room | Only details in the "Public" class; photo cropped; no address, phone, school number; Telegram can be removed at any time | Low |
| R-02 | Copyright | Using a template, stock photos, brand logos or fonts without a licence | Own design and SVG drawings; OFL fonts; no stock images; licences listed in `docs/03-design.md` and README | Low |
| R-03 | False claims | AI adds an award, a skill level or a job that is not true | AGENTS.md forbids inventing content; all texts come from Elza's questionnaire; the achievements group stays empty until Elza provides real items; Elza reviews every page before launch | Low after review |
| R-04 | Bias in generated text | AI tends to exaggerate ("passionate expert"), use clichés or the wrong grammatical gender, or translate unnaturally | Simple first-person style; Russian and Kazakh forms checked for a female speaker; Kazakh reviewed by a fluent speaker; no AI-generated opinions about other people | Medium until the Kazakh review |
| R-05 | Account security | Someone takes over GitHub, Bolt, InfinityFree or Formspree and changes the site | Unique passwords and 2FA on GitHub; hosting password is not shared or committed; no secrets in the repository (the Formspree form ID is public by design); access only from Elza's devices | Low |
| R-06 | Visitor data | Form messages could leak or be kept forever | Only name, email and message are collected; sent over HTTPS to Formspree; no analytics or cookies; privacy statement explains this; messages deleted after answering | Low |
| R-07 | Data given to AI tools | Personal data is pasted into Bolt or Claude prompts | Only information that is already planned to be public is given to AI tools | Low |

## 4. Contact method

The Contact page offers three channels, none of which shows Elza's email or phone:
1. **LinkedIn** (professional contact).
2. **Telegram** `@keelsayan` (quick contact).
3. **Contact form** → Formspree → Elza's private email. The form has client-side validation, length limits, a hidden honeypot field against bots and a privacy note. PHP `mail()` is not used because InfinityFree restricts it on free hosting, and an SMTP password would be a secret on the server.
