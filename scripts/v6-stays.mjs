// Hotel & villa directory (V6, 2026-12-14). One data source, scripts/data/stays.mjs, writes:
//   - /pharmacy-delivery-cabo-hotels/: the zone links and one section per zone (between <!--pd6:stays--> markers),
//   - /pharmacy-delivery-cabo-san-lucas/: the "Where are you staying?" zone links (between <!--pd6:where--> markers),
//   - /pharmacy-delivery-todos-santos-cerritos/: the stays marked ts (between <!--pd6:ts--> markers),
//   - /assets/stays.json: the names the booking form suggests in its address field (loaded only when the form opens).
// Each name opens the pharmacy quote with the name already in the address (assets/book-engine.js, data-stay);
// without JavaScript it is a plain link to the quote form. Idempotent. Usage: node scripts/v6-stays.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZONES } from './data/stays.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QUOTE = '/pharmacy-delivery-cabo-san-lucas/#quote';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const norm = (x) => (typeof x === 'string' ? { name: x } : x);
const link = (x) => `<a data-stay="${esc(x.name)}"${x.alias ? ` data-alias="${esc(x.alias)}"` : ''} href="${QUOTE}">${esc(x.name)}</a>`;

const all = ZONES.flatMap((z) => z.stays.map(norm));
const seen = new Set();
for (const x of all) {
  const k = x.name.toLowerCase();
  if (seen.has(k)) throw new Error('listed twice: ' + x.name);
  seen.add(k);
}

function write(rel, name, html, legacy) {
  const f = path.join(ROOT, rel);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  const block = `<!--pd6:${name}-->\n${html}\n<!--/pd6:${name}-->`;
  const re = new RegExp(`<!--pd6:${name}-->[\\s\\S]*?<!--/pd6:${name}-->`);
  if (re.test(s)) s = s.replace(re, () => block);
  else if (legacy.test(s)) s = s.replace(legacy, () => block);
  else throw new Error(`no place for ${name} in ${rel}`);
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
}

const dir = `<nav class="pd-links" aria-label="Areas">${ZONES.map((z) => `<a href="/pharmacy-delivery-cabo-hotels/#${z.id}">${esc(z.nav)}</a>`).join('')}</nav>\n`
  + ZONES.map((z) => `<section id="${z.id}" data-zone><h2>${esc(z.h2)}</h2><p>${esc(z.p)}</p><div class="pd-stays">${z.stays.map(norm).map(link).join('')}</div></section>`).join('');
write('pharmacy-delivery-cabo-hotels/index.html', 'stays', dir, /<nav class="pd-links">[\s\S]*?<section id="regional" data-zone>[\s\S]*?<\/section>/);

const where = `<section class="w5 pd-guide"><h2>Where are you staying?</h2><p>Check the exact property name before ordering. We agree on a lobby, reception or gate with you after checking access.</p><nav class="pd-links">${ZONES.filter((z) => z.id !== 'regional').map((z) => `<a href="/pharmacy-delivery-cabo-hotels/#${z.id}">${esc(z.h2)}</a>`).join('')}<a href="/pharmacy-delivery-todos-santos-cerritos/">Todos Santos &amp; Cerritos</a><a href="/airbnb-doctor-cabo/">Doctor at an Airbnb</a></nav></section>`;
write('pharmacy-delivery-cabo-san-lucas/index.html', 'where', where, /<section class="w5 pd-guide"><h2>Where are you staying\?<\/h2>[\s\S]*?<\/section>/);

const ts = all.filter((x) => x.ts);
write('pharmacy-delivery-todos-santos-cerritos/index.html', 'ts', `<div class="pd-stays">${ts.map(link).join('')}</div>`, /<div class="pd-stays">[\s\S]*?<\/div>/);

fs.writeFileSync(path.join(ROOT, 'assets/stays.json'), JSON.stringify(all.map((x) => x.name)) + '\n');
console.log(`${all.length} stays in ${ZONES.length} zones; ${ts.length} on the Todos Santos page`);
