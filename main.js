// Entry point: reads data-page, loads the language, renders, starts modules
import { resolveLanguage, applyLanguage, showLoadError, hideLoadError, updateInternalLinks } from './i18n.js';
import { renderPage } from './render.js';
import { initNav } from './nav.js';
import { initContact } from './contact.js';

let site = null;
let lang = 'en';
let current = null; // dictionary of the current language
let started = false;

async function start(retry = false) {
  if (!site) {
    const response = await fetch('content/site.json');
    if (!response.ok) throw new Error(`site.json HTTP ${response.status}`);
    site = await response.json();
  }
  if (!retry) lang = resolveLanguage();
  const dict = await applyLanguage(lang);
  current = dict;
  renderPage(dict, site);
  updateInternalLinks(lang); // links created by render.js also keep ?lang= (DEF-05)
  if (!started) {
    // Listeners are attached once; they read the current language through getDict()
    initNav();
    initContact(() => current, site);
    started = true;
  }
  hideLoadError();
}

start().catch(() => {
  showLoadError(lang, () => {
    start(true).catch(() => showLoadError(lang, () => {}));
  });
});

// Language buttons switch the language and re-render the page in place
for (const btn of document.querySelectorAll('.lang-switch__btn')) {
  btn.addEventListener('click', async () => {
    const next = btn.dataset.lang;
    if (next === lang) return;
    lang = next;
    try {
      current = await applyLanguage(lang);
      renderPage(current, site);
      updateInternalLinks(lang);
      document.querySelector('[data-contact-form]')?.dispatchEvent(new Event('languagechange'));
      hideLoadError();
    } catch {
      showLoadError(lang, () => {});
    }
  });
}
