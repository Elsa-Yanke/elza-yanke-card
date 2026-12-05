// Resolve / load / apply / persist the language (docs/03-design.md §4)
const STORAGE_KEY = 'lang';
const LANGS = ['kk', 'ru', 'en'];
const cache = new Map();

const LOAD_ERROR_TEXTS = {
  kk: {
    message: 'Кешіріңіз, мәтіндерді жүктеу мүмкін болмады. Інтернет байланысын тексеріп, қайтадан көріңіз.',
    retry: 'Қайтадан көріңіз'
  },
  ru: {
    message: 'Извините, не удалось загрузить тексты. Проверьте интернет-соединение и попробуйте ещё раз.',
    retry: 'Попробовать ещё раз'
  },
  en: {
    message: 'Sorry, the texts could not be loaded. Check your internet connection and try again.',
    retry: 'Try again'
  }
};

export function normalizeLanguage(value) {
  return LANGS.includes(value) ? value : null;
}

export function resolveLanguage() {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  const fromUrlLang = normalizeLanguage(fromUrl);
  if (fromUrlLang) return fromUrlLang;
  let saved = null;
  try {
    saved = normalizeLanguage(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    saved = null;
  }
  if (saved) return saved;
  const preferred = window.navigator.languages || [window.navigator.language];
  for (const tag of preferred) {
    const short = String(tag).slice(0, 2).toLowerCase();
    if (short === 'kk' || short === 'ru') return short;
  }
  return 'en';
}

export async function loadDictionary(lang) {
  if (cache.has(lang)) return cache.get(lang);
  const response = await fetch(`content/${lang}.json`, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  cache.set(lang, data);
  return data;
}

function translateAttrValue(dict, key) {
  let node = dict;
  for (const part of key.split('.')) {
    if (node == null) return null;
    node = node[part];
  }
  return typeof node === 'string' ? node : null;
}

function applyTexts(dict) {
  const page = document.body.dataset.page;
  const meta = dict.meta && dict.meta[page];
  document.documentElement.lang = dict.lang; // even if a meta entry is missing (R-13)
  if (meta) {
    document.title = meta.title;
    const description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute('content', meta.description);
  }
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const value = translateAttrValue(dict, el.dataset.i18n);
    if (value !== null) el.textContent = value;
  }
  for (const el of document.querySelectorAll('[data-i18n-attr]')) {
    // data-i18n-attr="alt:home.photoAlt,aria-label:nav.home"
    for (const pair of el.dataset.i18nAttr.split(',')) {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      const value = translateAttrValue(dict, key);
      if (attr && value !== null) el.setAttribute(attr, value);
    }
  }
}

export function markActiveLanguage(lang) {
  for (const btn of document.querySelectorAll('.lang-switch__btn')) {
    btn.setAttribute('aria-pressed', btn.dataset.lang === lang ? 'true' : 'false');
  }
}

export function urlWithLang(href, lang) {
  try {
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin) return href;
    url.searchParams.set('lang', lang);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return href;
  }
}

export function updateInternalLinks(lang) {
  for (const a of document.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || a.dataset.external === 'true') continue;
    a.setAttribute('href', urlWithLang(href, lang));
  }
}

function persistLanguage(lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // storage can be blocked; ?lang= in the links keeps the choice
  }
}

// The box is created once; the retry handler is replaced on every call,
// so "Try again" always retries the latest failed action (R-3).
let retryHandler = () => {};

export function showLoadError(lang, onRetry) {
  retryHandler = onRetry;
  let box = document.querySelector('.load-error');
  if (!box) {
    box = document.createElement('div');
    box.className = 'load-error';
    box.setAttribute('role', 'alert');
    const text = document.createElement('p');
    text.className = 'load-error__text';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn load-error__retry';
    button.addEventListener('click', () => retryHandler());
    box.append(text, button);
    document.querySelector('main')?.prepend(box);
  }
  const texts = LOAD_ERROR_TEXTS[lang] || LOAD_ERROR_TEXTS.en;
  box.lang = lang in LOAD_ERROR_TEXTS ? lang : 'en'; // correct pronunciation (R-14)
  box.querySelector('.load-error__text').textContent = texts.message;
  box.querySelector('.load-error__retry').textContent = texts.retry;
  box.hidden = false;
}

export function hideLoadError() {
  const box = document.querySelector('.load-error');
  if (box) box.hidden = true;
}

// Loads and applies `lang`; returns the dictionary so callers can re-render.
// isCurrent() lets the caller drop a result that arrived after a newer click (R-10).
export async function applyLanguage(lang, isCurrent = () => true) {
  const dict = await loadDictionary(lang);
  if (!isCurrent()) return null;
  applyTexts(dict);
  markActiveLanguage(lang);
  persistLanguage(lang);
  const url = new URL(window.location.href);
  url.searchParams.set('lang', lang);
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  return dict;
}
