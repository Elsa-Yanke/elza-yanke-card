// Entry point: reads data-page, loads site.json and the language in parallel,
// renders the page and starts the modules once (docs/03-design.md §3-4).
import { resolveLanguage, applyLanguage, showLoadError, hideLoadError, updateInternalLinks } from './i18n.js';
import { renderPage } from './render.js';
import { initNav } from './nav.js';
import { initContact } from './contact.js';

let site = null;
let lang = resolveLanguage();
let current = null; // dictionary of the language that is shown now
let request = 0;    // counter: a slower, older language load must not win (R-10)

const langButtons = document.querySelectorAll('.lang-switch__btn');

// The menu works even if the texts fail to load (R-9)
initNav();

async function loadSite() {
  if (site) return site;
  const response = await fetch('content/site.json');
  if (!response.ok) throw new Error(`site.json HTTP ${response.status}`);
  site = await response.json();
  return site;
}

// Loads `next`, applies it and re-renders. `lang` changes only after success (R-3).
async function show(next) {
  const id = ++request;
  try {
    const [, dict] = await Promise.all([loadSite(), applyLanguage(next, () => id === request)]);
    if (id !== request || !dict) return; // a newer click is already being handled
    lang = next;
    current = dict;
    renderPage(dict, site);
    updateInternalLinks(lang); // links created by render.js keep ?lang= too (DEF-05)
    initContact(() => current, site); // attaches listeners only the first time
    document.querySelector('[data-contact-form]')?.dispatchEvent(new Event('languagechange'));
    hideLoadError();
    for (const btn of langButtons) btn.disabled = false;
  } catch {
    if (id === request) {
      showLoadError(next, () => show(next));
      for (const btn of langButtons) btn.disabled = false;
    }
  }
}

// Language buttons stay disabled until the first load has finished (R-10)
for (const btn of langButtons) {
  btn.disabled = true;
  btn.addEventListener('click', () => {
    if (btn.dataset.lang !== lang) show(btn.dataset.lang);
  });
}

show(lang).then(() => {
  // The page is built by JS, so jump to #privacy (etc.) again after the first render
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
});
