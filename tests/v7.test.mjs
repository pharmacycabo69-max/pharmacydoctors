// V7 concierge (2026-12-15): request list data, site search matching, Sofía group estimate, generators.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CATS, ITEMS, SERVICES } from '../scripts/data/catalog.mjs';

const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');

// v7.js matching, run without a page (boot finds nothing to do).
const ctx = { document: { documentElement: { lang: 'en' }, readyState: 'complete', querySelectorAll: () => [], addEventListener() {} }, sessionStorage: { getItem: () => null } };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(read('assets/v7.js'), ctx);
const V = ctx.pdV7;
const hit = (q, text) => V.score(V.words(q), V.words(text)) > 0;

test('request list: 16 categories, every item in one, no duplicates', () => {
  assert.equal(CATS.length, 16);
  const ids = new Set(CATS.map((c) => c[0]));
  const seen = new Set();
  for (const [c, en, es] of ITEMS) {
    assert.ok(ids.has(c), en + ': unknown category');
    assert.ok(en && es, 'names in both languages');
    assert.ok(!seen.has(en.toLowerCase()), 'listed twice: ' + en);
    seen.add(en.toLowerCase());
  }
});

test('request list: no prices, doses, stock or prescription-only medicines', () => {
  const all = JSON.stringify(ITEMS);
  assert.doesNotMatch(all, /\$\s?\d|\b\d+\s?mg\b|in stock|available now/i);
  assert.doesNotMatch(all, /antibiotic|amoxicillin|azithro|cipro|oxycodone|tramadol|viagra|sildenafil|xanax|alprazolam|clonazepam|codeine|morphine|valium|ozempic/i);
});

test('search: accents, case, plurals, brand aliases and one typo', () => {
  assert.ok(hit('tylenol', 'Paracetamol (acetaminophen) Paracetamol acetaminophen tylenol tempra'));
  assert.ok(hit('TYLENL', 'Paracetamol acetaminophen tylenol'));            // one letter missing
  assert.ok(hit('pedialite', 'Pedialyte Pedialyte electrolytes'));          // one letter wrong
  assert.ok(hit('protector solar', 'Sunscreen Protector solar bloqueador'));
  assert.ok(hit('termometro', 'Thermometer Termómetro'));                   // no accent typed
  assert.ok(hit('bandages', 'Bandages Curitas band aid'));
  assert.ok(hit('curita', 'Bandages Curitas band aid'));                    // singular finds plural
  assert.ok(!hit('oxycodone', 'Paracetamol acetaminophen tylenol'));
  assert.ok(!hit('sun', 'Bottled water Agua embotellada water agua'));
});

test('find.json is up to date with scripts/data (run node scripts/v7-concierge.mjs)', () => {
  const j = JSON.parse(read('assets/find.json'));
  assert.equal(j.p.length, ITEMS.length);
  assert.equal(j.s.length, SERVICES.length);
  assert.deepEqual(j.c, CATS);
  assert.ok(j.h.length >= 140, 'hotels from scripts/data/stays.mjs');
  assert.deepEqual(j.h.map((h) => h[0]), JSON.parse(read('assets/stays.json')), 'same hotels as the booking form');
});

test('service prices in the search match the published prices', () => {
  const note = Object.fromEntries(SERVICES.map((s) => [s[0], s[7]]));
  assert.equal(note.doctor, '$189 USD');
  assert.equal(note.video, '$59 USD');
  assert.equal(note.clinic, '$99 USD');
  assert.equal(note.iv, 'From $159 USD');
  assert.equal(note.nad, '$279 USD');
  assert.equal(note.group, '$119 USD each');
  for (const s of SERVICES) assert.match(s[3], /^\/.*\/$/, s[0] + ': page path');
});

test('home pages: search and six tiles; pharmacy hubs: list above the quote form', () => {
  for (const p of ['index.html', 'es/index.html']) {
    const h = read(p);
    assert.match(h, /<form class="pd7-find"/, p);
    assert.equal((h.match(/class="pd7-tile[ "]/g) || []).length, 6, p + ': six tiles');
    assert.match(h, /<!--pd7:js-->/, p);
  }
  for (const p of ['pharmacy-delivery-cabo-san-lucas/index.html', 'es/farmacia-a-domicilio-cabo/index.html']) {
    const h = read(p);
    const a = h.indexOf('class="s5 pd7-list"'), b = h.indexOf('id="quote"');
    assert.ok(a > 0 && b > a, p + ': list then quote form');
    assert.match(h, /data-form="inline"/);
  }
  assert.match(read('san-jose-del-cabo/index.html'), /data-form="sheet"/);
});

test('generators V5–V8 are idempotent (a second run changes nothing)', () => {
  const files = ['index.html', 'pharmacy-delivery-cabo-san-lucas/index.html', 'es/farmacia-a-domicilio-cabo/index.html', 'san-jose-del-cabo/index.html', 'assets/find.json', 'iv-therapy-cabo/index.html', 'home-doctor-cabo-san-lucas/index.html', 'robots.txt', 'llms.txt', 'api/_lib/catalog-data.mjs'];
  const before = files.map(read);
  const run = (s) => execFileSync(process.execPath, [fileURLToPath(new URL('scripts/' + s, root))], { cwd: fileURLToPath(root) });
  run('v5-service.mjs'); run('v6-stays.mjs'); run('v7-concierge.mjs'); run('v8-sales.mjs');
  files.forEach((f, i) => assert.equal(read(f), before[i], f));
});

test('Sofía: "eight people at our villa tomorrow" is a group of 8 with an estimate; emergencies stay first', () => {
  const c = {};
  vm.createContext(c);
  vm.runInContext(read('assets/sofia-brain.js'), c);
  const r = c.pdSofiaBrain.reply('I need IV therapy for eight people at our villa tomorrow', { lang: 'en' });
  assert.equal(r.intent, 'group');
  assert.equal(r.guests, 8);
  assert.match(r.reply, /\$952 USD/);
  const es = c.pdSofiaBrain.reply('Necesitamos sueros para ocho personas', { lang: 'es' });
  assert.match(es.reply, /\$952 USD/);
  const e = c.pdSofiaBrain.reply('chest pain, we are 8 people', { lang: 'en' });
  assert.equal(e.intent, 'emergency');
  assert.ok(!e.actions.some((a) => a.action === 'open_booking' || a.action === 'open_group_catalog'));
});
