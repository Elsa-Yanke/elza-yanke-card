// Checks that kk.json, ru.json and en.json have exactly the same structure
// (same keys, same array lengths and the same item ids) and no empty strings.
// Usage: node tools/check-i18n.mjs   -> exit code 0 = OK, 1 = problems found
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'site', 'content');
const langs = ['en', 'ru', 'kk'];
const data = Object.fromEntries(langs.map((l) => [l, JSON.parse(readFileSync(join(dir, `${l}.json`), 'utf8'))]));

// Flatten an object into "path -> type" pairs; array items are keyed by their id when present.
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
let problems = 0;
for (const l of langs) {
  if (data[l].lang !== l) { console.log(`${l}: "lang" field is "${data[l].lang}"`); problems++; }
  for (const [p, t] of shapes[l]) {
    if (t === 'empty') { console.log(`${l}: empty text at ${p}`); problems++; }
  }
  if (l === 'en') continue;
  for (const [p, t] of ref) {
    if (p === 'lang') continue;
    if (!shapes[l].has(p)) { console.log(`${l}: missing ${p}`); problems++; }
    else if (shapes[l].get(p) !== t) { console.log(`${l}: ${p} is ${shapes[l].get(p)}, en has ${t}`); problems++; }
  }
  for (const p of shapes[l].keys()) {
    if (!ref.has(p) && !p.endsWith('(EMPTY)')) { console.log(`${l}: extra key ${p}`); problems++; }
  }
}
const keys = [...ref.keys()].filter((p) => ref.get(p) === 'string').length;
console.log(problems === 0 ? `OK: ${langs.join(', ')} have the same ${keys} text keys` : `FAILED: ${problems} problem(s)`);
process.exit(problems === 0 ? 0 : 1);
