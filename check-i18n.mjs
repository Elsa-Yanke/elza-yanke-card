// Content checks (AC-12, NFR-07, NFR-09). Usage: node tools/check-i18n.mjs -> exit 0 = OK
// 1. kk.json, ru.json and en.json have the same keys, array lengths and item ids, and no empty texts
// 2. every data-i18n / data-i18n-attr key used in site/*.html exists in the dictionaries
// 3. every project id in the dictionaries has an entry in site.json and the other way round
// 4. every URL in site.json uses https://
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
const read = (file) => JSON.parse(readFileSync(join(root, 'content', file), 'utf8'));
const site = read('site.json');
const langs = site.languages.map((l) => l.code); // single source of the language list
const data = Object.fromEntries(langs.map((l) => [l, read(`${l}.json`)]));
let problems = 0;
const fail = (msg) => { console.log(msg); problems++; };

// 1. same structure
function shape(value, path = '', out = new Map()) {
  if (Array.isArray(value)) {
    out.set(path, `array(${value.length})`);
    value.forEach((item, i) => shape(item, `${path}[${item && item.id ? item.id : i}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) shape(v, path ? `${path}.${k}` : k, out);
  } else {
    out.set(path, typeof value);
    if (typeof value === 'string' && value.trim() === '') out.set(`${path} (EMPTY)`, 'empty');
  }
  return out;
}
const shapes = Object.fromEntries(langs.map((l) => [l, shape(data[l])]));
const ref = shapes.en;
for (const l of langs) {
  if (data[l].lang !== l) fail(`${l}: "lang" field is "${data[l].lang}"`);
  for (const [p, t] of shapes[l]) if (t === 'empty') fail(`${l}: empty text at ${p}`);
  if (l === 'en') continue;
  for (const [p, t] of ref) {
    if (p === 'lang') continue;
    if (!shapes[l].has(p)) fail(`${l}: missing ${p}`);
    else if (shapes[l].get(p) !== t) fail(`${l}: ${p} is ${shapes[l].get(p)}, en has ${t}`);
  }
  for (const p of shapes[l].keys()) if (!ref.has(p) && !p.endsWith('(EMPTY)')) fail(`${l}: extra key ${p}`);
}

// 2. keys used in HTML exist
const get = (dict, path) => path.split('.').reduce((n, k) => (n == null ? n : n[k]), dict);
let used = 0;
for (const file of readdirSync(root).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(join(root, file), 'utf8');
  const keys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]);
  for (const m of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
    for (const pair of m[1].split(',')) keys.push(pair.split(':')[1].trim());
  }
  for (const key of keys) {
    used++;
    for (const l of langs) if (typeof get(data[l], key) !== 'string') fail(`${file}: key ${key} missing in ${l}.json`);
  }
}

// 3. project ids match site.json
const dictIds = data.en.projects.items.map((p) => p.id).sort().join(',');
const siteIds = Object.keys(site.projects).sort().join(',');
if (dictIds !== siteIds) fail(`project ids differ: dictionaries [${dictIds}] vs site.json [${siteIds}]`);

// 4. https only
JSON.stringify(site).replace(/"(https?:\/\/[^"]+)"/g, (_, url) => {
  if (!url.startsWith('https://')) fail(`site.json: not https: ${url}`);
  return _;
});

const keys = [...ref.keys()].filter((p) => ref.get(p) === 'string').length;
console.log(problems === 0
  ? `OK: ${langs.join(', ')} have the same ${keys} text keys; ${used} HTML key uses found; project ids and URLs OK`
  : `FAILED: ${problems} problem(s)`);
process.exit(problems === 0 ? 0 : 1);
