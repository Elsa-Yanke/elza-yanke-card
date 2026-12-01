// Renders page content from the language JSON + site.json (textContent only)
import { sparkles, showFadeIn } from './dom.js';

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function card(title, text) {
  const article = el('article', 'card fade-in');
  const h = el('h3');
  h.append(sparkles());
  h.appendChild(document.createTextNode(title));
  const p = el('p');
  p.textContent = text;
  article.append(h, p);
  return article;
}

function heading(tag, text) {
  const h = el(tag);
  h.append(sparkles());
  h.appendChild(document.createTextNode(text));
  return h;
}

function get(dict, path) {
  let node = dict;
  for (const part of path.split('.')) node = node?.[part];
  return node;
}

function fillStatic(dict) {
  for (const container of document.querySelectorAll('[data-list]')) {
    renderList(dict, container);
  }
}

function renderList(dict, container) {
  const path = container.dataset.list;
  const items = get(dict, path);
  container.replaceChildren();
  if (!Array.isArray(items)) return;
  for (const item of items) {
    const li = el('li');
    if (item && typeof item === 'object') {
      if (item.title) li.appendChild(card(item.title, item.text ?? ''));
      else if (item.text) li.appendChild(document.createTextNode(item.text));
    } else {
      li.textContent = String(item);
    }
    container.appendChild(li);
  }
}

// Home: greeting, intro paragraphs, photo (webp + jpg), 4 section cards
function renderHome(dict, site) {
  const intro = document.querySelector('[data-home-intro]');
  if (intro) {
    intro.replaceChildren();
    for (const paragraph of dict.home.intro) {
      const p = el('p');
      p.textContent = paragraph;
      intro.appendChild(p);
    }
  }
  const picture = document.querySelector('.hero__imgwrap');
  if (picture) {
    picture.replaceChildren();
    const source = el('source');
    source.type = 'image/webp';
    source.srcset = site.photo.webp;
    const img = el('img', 'hero__photo fade-in');
    img.src = site.photo.jpg;
    img.width = site.photo.width;
    img.height = site.photo.height;
    img.alt = dict.home.photoAlt;
    img.loading = 'eager';
    img.setAttribute('data-i18n-attr', 'alt:home.photoAlt');
    picture.append(source, img);
  }
  const grid = document.querySelector('[data-home-cards]');
  if (grid) {
    grid.replaceChildren();
    for (const [page, key] of [
      ['education', 'education'],
      ['subjects', 'subjects'],
      ['projects', 'projects'],
      ['contact', 'contact']
    ]) {
      const link = el('a', 'card fade-in');
      link.href = site.pageFiles[page];
      const h = el('h3');
      h.append(sparkles());
      h.appendChild(document.createTextNode(dict.home.cards[key]));
      link.appendChild(h);
      grid.appendChild(link);
    }
  }
}

// Education: university card + previous school card
function renderEducation(dict) {
  const grid = document.querySelector('[data-education-cards]');
  if (!grid) return;
  grid.replaceChildren();
  const uni = dict.education.university;
  const uniCard = card(uni.label, uni.name);
  const lines = [uni.school, uni.program, uni.year];
  const first = uniCard.querySelector('p');
  for (const line of lines) {
    const p = el('p');
    p.textContent = line;
    uniCard.appendChild(p);
  }
  first.remove();
  const prev = dict.education.previous;
  const prevCard = card(prev.label, prev.name);
  const p = el('p');
  p.textContent = prev.text;
  prevCard.appendChild(p);
  grid.append(uniCard, prevCard);
}

// Interests: 3 groups; an empty group hides its whole section
function renderInterests(dict) {
  const groups = [
    { headingKey: 'interests.hobbiesHeading', listKey: 'interests.hobbies' },
    { headingKey: 'interests.extraHeading', listKey: 'interests.extracurricular' },
    { headingKey: 'interests.achievementsHeading', listKey: 'interests.achievements' }
  ];
  const root = document.querySelector('[data-interests-groups]');
  if (!root) return;
  root.replaceChildren();
  for (const group of groups) {
    const items = get(dict, group.listKey);
    if (!Array.isArray(items) || items.length === 0) continue;
    const section = el('section', 'section');
    section.appendChild(heading('h2', get(dict, group.headingKey)));
    const list = el('ul', 'card-grid card-grid--two');
    for (const item of items) {
      const li = el('li');
      li.appendChild(card(item.title, item.text));
      list.appendChild(li);
    }
    section.appendChild(list);
    root.appendChild(section);
  }
}

// Projects: tech tags from site.json + safe external links
function renderProjects(dict, site) {
  const grid = document.querySelector('[data-projects-cards]');
  if (!grid) return;
  grid.replaceChildren();
  for (const item of dict.projects.items) {
    const extra = site.projects[item.id] || {};
    const article = el('article', 'card fade-in');
    const h = el('h3');
    h.append(sparkles());
    h.appendChild(document.createTextNode(item.title));
    const p = el('p');
    p.textContent = item.text;
    article.append(h, p);
    if (Array.isArray(extra.tech) && extra.tech.length > 0) {
      const tags = el('ul', 'tags');
      for (const tech of extra.tech) {
        const li = el('li');
        li.textContent = tech;
        tags.appendChild(li);
      }
      article.appendChild(tags);
    }
    const links = el('p', 'btn-row');
    for (const [key, href] of Object.entries(extra.links || {})) {
      const keyName = key === 'source' ? 'linkSource' : 'linkDemo';
      const a = el('a', 'btn');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.dataset.external = 'true';
      a.appendChild(document.createTextNode(dict.ui[keyName]));
      const hidden = el('span', 'visually-hidden');
      hidden.textContent = ` ${dict.ui.newTab}`;
      a.appendChild(hidden);
      links.appendChild(a);
    }
    if (links.childNodes.length > 0) article.appendChild(links);
    grid.appendChild(article);
  }
}

// Contact: LinkedIn / Telegram buttons, form, privacy section
function renderContact(dict, site) {
  const channels = document.querySelector('[data-contact-channels]');
  if (channels) {
    channels.replaceChildren();
    for (const [key, href] of [['linkedin', site.social.linkedin], ['telegram', site.social.telegram]]) {
      const a = el('a', 'btn');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.dataset.external = 'true';
      a.appendChild(document.createTextNode(dict.contact[key]));
      const hidden = el('span', 'visually-hidden');
      hidden.textContent = ` ${dict.ui.newTab}`;
      a.appendChild(hidden);
      channels.appendChild(a);
    }
  }
  const privacy = document.querySelector('[data-privacy-paragraphs]');
  if (privacy) {
    privacy.replaceChildren();
    for (const text of dict.contact.privacy.paragraphs) {
      const p = el('p');
      p.textContent = text;
      privacy.appendChild(p);
    }
  }
}

// 404: heading, text, link home
function renderNotFound(dict, site) {
  const link = document.querySelector('[data-notfound-link]');
  if (!link) return;
  link.href = site.pageFiles.home;
  link.textContent = dict.notFound.link;
}

export function renderPage(dict, site) {
  fillStatic(dict);
  const page = document.body.dataset.page;
  if (page === 'home') renderHome(dict, site);
  if (page === 'education') renderEducation(dict);
  if (page === 'interests') renderInterests(dict);
  if (page === 'projects') renderProjects(dict, site);
  if (page === 'contact') renderContact(dict, site);
  if (page === 'notFound') renderNotFound(dict, site);
  showFadeIn();
}
