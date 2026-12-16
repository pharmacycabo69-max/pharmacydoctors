// V7 concierge (2026-12-15): site search, pharmacy request list and the "where are you staying" context.
// Data: scripts/data/catalog.mjs (request list + services) and scripts/data/stays.mjs (hotels). This script writes:
//   - /assets/find.json: what the search on the home page and the request list look up (loaded on first use),
//   - /san-jose-del-cabo/: the request list under the pharmacy section (between <!--pd7:list--> markers),
//   - the <script src="/assets/v7.js"> tag on the pages that use it (between <!--pd7:js--> markers).
// The pharmacy hubs get their list from scripts/v5-service.mjs (inside the pd5:top block, above the quote form).
// Idempotent. Run after scripts/v5-service.mjs and scripts/v6-stays.mjs. Usage: node scripts/v7-concierge.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATS, ITEMS, SERVICES, listHtml } from './data/catalog.mjs';
import { ZONES } from './data/stays.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function write(rel, name, html, place) {
  const f = path.join(ROOT, rel);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  const block = `<!--pd7:${name}-->\n${html}\n<!--/pd7:${name}-->`;
  const re = new RegExp(`<!--pd7:${name}-->[\\s\\S]*?<!--/pd7:${name}-->`);
  if (re.test(s)) s = s.replace(re, () => block);
  else {
    const i = place(s);
    if (i < 0) throw new Error(`no place for pd7:${name} in ${rel}`);
    s = s.slice(0, i) + block + '\n' + s.slice(i);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
}

// ---- search index ----
const catIx = Object.fromEntries(CATS.map((c, i) => [c[0], i]));
for (const it of ITEMS) if (!(it[0] in catIx)) throw new Error('unknown category ' + it[0]);
const hotels = ZONES.flatMap((z) => z.stays.map((x) => (typeof x === 'string' ? { name: x } : x)).map((x) => [x.name, z.id, x.alias || '']));
const find = {
  v: 1,
  c: CATS,
  p: ITEMS.map(([c, en, es, al]) => [catIx[c], en, es, al]),
  s: SERVICES,
  z: ZONES.map((z) => [z.id, z.nav]),
  h: hotels
};
fs.writeFileSync(path.join(ROOT, 'assets/find.json'), JSON.stringify(find) + '\n');

// ---- San José del Cabo: the list under its pharmacy section (no quote form on that page: the list opens the sheet) ----
write('san-jose-del-cabo/index.html', 'list', listHtml('en', 'sheet'), (s) => {
  const h = s.indexOf('id="ph-h"');
  if (h < 0) return -1;
  const end = s.indexOf('</section>', h);
  return end < 0 ? -1 : end + '</section>'.length + 1;
});

// ---- the script, on the pages that use it ----
const PAGES = ['index.html', 'es/index.html', 'pharmacy-delivery-cabo-san-lucas/index.html', 'es/farmacia-a-domicilio-cabo/index.html', 'san-jose-del-cabo/index.html'];
for (const p of PAGES) write(p, 'js', '<script src="/assets/v7.js" defer></script>', (s) => s.lastIndexOf('</body>'));

console.log(`find.json: ${ITEMS.length} items in ${CATS.length} categories, ${SERVICES.length} services, ${hotels.length} stays; v7.js on ${PAGES.length} pages`);
