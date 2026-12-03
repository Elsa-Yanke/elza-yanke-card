// Renders page content from the language JSON + site.json.
// Text is inserted only with textContent / setAttribute (never innerHTML).
import { showFadeIn } from './dom.js';

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function get(dict, path) {
  let node = dict;
  for (const part of path.split('.')) node = node?.[part];
  return node;
}

// "[01]", "[02]" ... like the numbered story cards of the design references
function number(index) {
  const span = el('span', 'story-card__num');
  span.setAttribute('aria-hidden', 'true');
  span.textContent = `[${String(index + 1).padStart(2, '0')}]`;
  return span;
}

// A numbered "story card": text on the left, a petal strip on the right.
// `lines` are extra paragraphs (e.g. the university details).
function storyCard(index, title, text, lines = [], tag = 'article', level = 'h2') {
  const card = el(tag, `story-card story-card--v${index % 4} fade-in`);
  const body = el('div', 'story-card__body');
  body.appendChild(number(index));
  const h = el(level, 'story-card__title'); // h2 under the page h1, h3 inside a group
  h.textContent = title;
  body.appendChild(h);
  for (const line of [text, ...lines]) {
    if (!line) continue;
    const p = el('p');
    p.textContent = line;
    body.appendChild(p);
  }
  const strip = el('div', 'story-card__strip');
  strip.setAttribute('aria-hidden', 'true');
  card.append(body, strip);
  return card;
}

function externalLink(href, label, newTabText, className = 'btn') {
  const a = el('a', className);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.dataset.external = 'true';
  a.appendChild(document.createTextNode(label));
  const hidden = el('span', 'visually-hidden');
  hidden.textContent = ` ${newTabText}`;
  a.appendChild(hidden);
  return a;
}

// Lists declared in HTML with data-list="path.to.items" (Subjects, Plans)
function renderLists(dict) {
  for (const container of document.querySelectorAll('[data-list]')) {
    const items = get(dict, container.dataset.list);
    container.replaceChildren();
    if (!Array.isArray(items)) continue;
    items.forEach((item, i) => {
      const li = el('li');
      li.appendChild(storyCard(i, item.title, item.text, [], 'div'));
      container.appendChild(li);
    });
  }
}

function renderSignature(site) {
  for (const node of document.querySelectorAll('[data-signature]')) {
    node.textContent = site.signature || '';
  }
}

// Home: intro, buttons, polaroid photo (webp + jpg), 4 numbered section cards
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

  const actions = document.querySelector('[data-home-actions]');
  if (actions) {
    actions.replaceChildren();
    const primary = el('a', 'btn');
    primary.href = site.pageFiles.projects;
    primary.textContent = dict.home.cards.projects;
    const secondary = el('a', 'btn btn--ghost');
    secondary.href = site.pageFiles.contact;
    secondary.textContent = dict.home.cards.contact;
    actions.append(primary, secondary);
  }

  const picture = document.querySelector('.hero__imgwrap');
  if (picture) {
    let img = picture.querySelector('img');
    if (!img) {
      const source = el('source');
      source.type = 'image/webp';
      source.srcset = site.photo.webp;
      img = el('img', 'polaroid__photo');
      img.src = site.photo.jpg;
      img.width = site.photo.width;
      img.height = site.photo.height;
      img.decoding = 'async';
      picture.append(source, img);
    }
    img.alt = dict.home.photoAlt; // only the text changes on a language switch
  }

  const grid = document.querySelector('[data-home-cards]');
  if (grid) {
    grid.replaceChildren();
    ['education', 'subjects', 'projects', 'contact'].forEach((page, i) => {
      const link = el('a', `story-card story-card--link story-card--v${i % 4} fade-in`);
      link.href = site.pageFiles[page];
      const body = el('span', 'story-card__body');
      body.appendChild(number(i));
      const title = el('span', 'story-card__title');
      title.textContent = dict.home.cards[page];
      const arrow = el('span', 'story-card__arrow');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      body.append(title, arrow);
      const strip = el('span', 'story-card__strip');
      strip.setAttribute('aria-hidden', 'true');
      link.append(body, strip);
      grid.appendChild(link);
    });
  }
}

// Education: university card (with details) + previous school card
function renderEducation(dict) {
  const grid = document.querySelector('[data-education-cards]');
  if (!grid) return;
  const uni = dict.education.university;
  const prev = dict.education.previous;
  grid.replaceChildren(
    storyCard(0, uni.label, uni.name, [uni.school, uni.program, uni.year]),
    storyCard(1, prev.label, prev.name, [prev.text])
  );
}

// Interests: 3 groups; an empty group hides its whole section (FR-06)
function renderInterests(dict) {
  const groups = [
    ['interests.hobbiesHeading', 'interests.hobbies'],
    ['interests.extraHeading', 'interests.extracurricular'],
    ['interests.achievementsHeading', 'interests.achievements']
  ];
  const root = document.querySelector('[data-interests-groups]');
  if (!root) return;
  root.replaceChildren();
  for (const [headingKey, listKey] of groups) {
    const items = get(dict, listKey);
    if (!Array.isArray(items) || items.length === 0) continue;
    const section = el('section', 'section');
    const h = el('h2', 'section-title');
    h.textContent = get(dict, headingKey);
    const list = el('ul', 'story-grid story-grid--two');
    items.forEach((item, i) => {
      const li = el('li');
      li.appendChild(storyCard(i, item.title, item.text, [], 'div', 'h3'));
      list.appendChild(li);
    });
    section.append(h, list);
    root.appendChild(section);
  }
}

// Projects: technology pills from site.json + safe external links
function renderProjects(dict, site) {
  const grid = document.querySelector('[data-projects-cards]');
  if (!grid) return;
  grid.replaceChildren();
  dict.projects.items.forEach((item, i) => {
    const extra = site.projects[item.id] || {};
    const card = storyCard(i, item.title, item.text);
    const body = card.querySelector('.story-card__body');
    if (Array.isArray(extra.tech) && extra.tech.length > 0) {
      const tags = el('ul', 'tags');
      for (const tech of extra.tech) {
        const li = el('li');
        li.textContent = tech;
        tags.appendChild(li);
      }
      body.appendChild(tags);
    }
    const links = el('p', 'btn-row');
    for (const [key, href] of Object.entries(extra.links || {})) {
      const label = key === 'source' ? dict.ui.linkSource : dict.ui.linkDemo;
      const style = key === 'source' ? 'btn btn--small' : 'btn btn--small btn--ghost';
      links.appendChild(externalLink(href, label, dict.ui.newTab, style));
    }
    if (links.childNodes.length > 0) body.appendChild(links);
    grid.appendChild(card);
  });
}

// Contact: LinkedIn / Telegram buttons and privacy statement
function renderContact(dict, site) {
  const channels = document.querySelector('[data-contact-channels]');
  if (channels) {
    channels.replaceChildren(
      externalLink(site.social.linkedin, dict.contact.linkedin, dict.ui.newTab),
      externalLink(site.social.telegram, dict.contact.telegram, dict.ui.newTab, 'btn btn--ghost')
    );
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

// 404: link home
function renderNotFound(dict, site) {
  const link = document.querySelector('[data-notfound-link]');
  if (!link) return;
  link.href = site.pageFiles.home;
  link.textContent = dict.notFound.link;
}

export function renderPage(dict, site) {
  renderSignature(site);
  renderLists(dict);
  const page = document.body.dataset.page;
  if (page === 'home') renderHome(dict, site);
  if (page === 'education') renderEducation(dict);
  if (page === 'interests') renderInterests(dict);
  if (page === 'projects') renderProjects(dict, site);
  if (page === 'contact') renderContact(dict, site);
  if (page === 'notFound') renderNotFound(dict, site);
  showFadeIn();
}
