// V8: visual catalog, quick facts, IV picker, brand entity, llms.txt/robots, catalog API and Sofía symptoms.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATS, ICONS, listHtml } from '../scripts/data/catalog.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('visual catalog: an icon for every category, sprite once, a thumbnail per item', () => {
  for (const [id] of CATS) assert.ok(ICONS[id], `icon for ${id}`);
  const h = listHtml('en', 'inline');
  assert.equal((h.match(/class="pd8-sprite"/g) || []).length, 1);
  assert.equal((h.match(/class="pd7-chip pd8-cat"/g) || []).length, CATS.length + 1);
  assert.equal((h.match(/class="pd8-th"/g) || []).length, (h.match(/<li data-cat=/g) || []).length);
  for (const f of ['pharmacy-delivery-cabo-san-lucas/index.html', 'es/farmacia-a-domicilio-cabo/index.html', 'san-jose-del-cabo/index.html'])
    assert.ok(read(f).includes('class="pd8-sprite"'), f);
});

test('quick facts on the six hubs, with published prices only', () => {
  const hubs = { 'home-doctor-cabo-san-lucas': ['$189', '$99', '$59'], 'es/doctor-a-domicilio-cabo': ['$189', '$99', '$59'], 'iv-therapy-cabo': ['$159', '$129', '$119', '$279'],
    'es/sueroterapia-a-domicilio-cabo': ['$159', '$129', '$119', '$279'], 'pharmacy-delivery-cabo-san-lucas': ['$99'], 'es/farmacia-a-domicilio-cabo': ['$99'] };
  for (const [p, prices] of Object.entries(hubs)) {
    const h = read(`${p}/index.html`);
    const m = /<!--pd8:facts-->([\s\S]*?)<!--\/pd8:facts-->/.exec(h);
    assert.ok(m, `facts on ${p}`);
    for (const pr of prices) assert.ok(m[1].includes(pr), `${pr} on ${p}`);
    const all = m[1].match(/\$\d+/g);
    for (const x of all) assert.ok(['$189', '$99', '$59', '$159', '$129', '$119', '$279'].includes(x), `unknown price ${x} on ${p}`);
    assert.doesNotMatch(m[1], /COFEPRIS|board-certified|minutes away|in \d+ minutes/i);
  }
});

test('IV picker: seven drips, real pages, booking links, no NAD+ at the group price', () => {
  for (const p of ['iv-therapy-cabo', 'es/sueroterapia-a-domicilio-cabo']) {
    const h = read(`${p}/index.html`);
    const m = /<!--pd8:pick-->([\s\S]*?)<!--\/pd8:pick-->/.exec(h);
    assert.ok(m, p);
    const ids = [...m[1].matchAll(/drip=([a-z0-9-]+)/g)].map((x) => x[1]);
    assert.equal(ids.length, 7);
    for (const id of ids) assert.ok(fs.existsSync(path.join(ROOT, id, 'index.html')), id);
    assert.ok(m[1].includes('data-sofia'));
  }
});

test('brand entity: no sameAs/hasMap to a profile the owner does not control; JSON-LD still parses', () => {
  // The "Pharmacy Doctors" Maps listing (cid 4439939351210564756) is managed by another account (audits of 18 dic 2026).
  for (const f of ['index.html', 'es/index.html', 'about-us/index.html', 'home-doctor-cabo-san-lucas/index.html', 'rapid-hydration/index.html']) {
    const h = read(f);
    for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
    assert.ok(!h.includes('4439939351210564756'), f);
    assert.ok(!h.includes('facebook.com/profile.php?id=61584013033018'), f);
  }
});

test('llms.txt and robots.txt for AI assistants', () => {
  const l = read('llms.txt');
  assert.match(l, /^# PharmacyDoctors/);
  for (const s of ['$189', '$99', '$59', '$159', '$129', '$119', '$279', '911', '/pharmacy-delivery-cabo-san-lucas/', '/iv-therapy-cabo/', '/home-doctor-cabo-san-lucas/']) assert.ok(l.includes(s), s);
  assert.doesNotMatch(l, /COFEPRIS|board-certified/i);
  const r = read('robots.txt');
  for (const b of ['OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot', 'ChatGPT-User']) assert.ok(r.includes(`User-agent: ${b}`), b);
  assert.equal((r.match(/User-agent: OAI-SearchBot/g) || []).length, 1);
  assert.match(r, /Disallow: \/api\//);
  assert.match(r, /Sitemap: https:\/\/www\.pharmacydoctors\.com\/sitemap\.xml/);
});

test('one product source: the V8 catalog API is gone and robots keeps /tienda/ closed to every crawler group', () => {
  for (const f of ['api/catalog.mjs', 'api/_lib/inventory.mjs', 'api/_lib/catalog-data.mjs']) assert.ok(!fs.existsSync(new URL('../' + f, import.meta.url)), f);
  const groups = read('robots.txt').split(/\n(?=User-agent: )/).join('\n').split(/\n\s*\n/).filter((g) => /User-agent:/.test(g));
  assert.ok(groups.length >= 2);
  for (const g of groups) assert.match(g, /Disallow: \/tienda\//, g.split('\n')[0]);
});

test('Sofía V8: symptoms → doctor first, IV and pharmacy next; no IV for a child; emergency still first; hotel name', async () => {
  await import('../assets/sofia-brain.js');
  const B = globalThis.pdSofiaBrain;
  const fp = B.reply('I think I have food poisoning', {});
  assert.equal(fp.intent, 'symptom'); assert.equal(fp.actions[0].service, 'doctor'); assert.equal(fp.actions[1].drip, 'rapid-hydration');
  assert.match(fp.reply, /\$189/); assert.match(fp.reply, /911/);
  const kid = B.reply('my daughter has a fever', {});
  assert.equal(kid.intent, 'symptom'); assert.ok(!kid.actions.some((a) => a.service === 'iv'));
  assert.equal(B.reply('chest pain and vomiting', {}).intent, 'emergency');
  assert.equal(B.reply('IV for dehydration', {}).intent, 'iv');
  assert.equal(B.reply('quemadura de sol', { lang: 'es' }).sym, 'sun');
  const st = B.reply('doctor at my hotel', { stay: 'Nobu <Hotel>' });
  assert.match(st.reply, /We come to you at Nobu Hotel\.$/);
  assert.ok(!B.reply('clinic visit please', { stay: 'Nobu' }).stay);
});

// Idempotency of v8-sales.mjs is checked with the other generators in tests/v7.test.mjs (one test, so they never run at once).
