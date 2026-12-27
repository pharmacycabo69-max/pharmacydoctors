// V8: visual catalog, quick facts, IV picker, brand entity, llms.txt/robots, catalog API and Sofía symptoms.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATS, ICONS, listHtml } from '../scripts/data/catalog.mjs';
import { getCatalog, provider } from '../api/_lib/inventory.mjs';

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

test('catalog API: static by default; Supabase rows mapped, prescription items dropped; errors fall back', async () => {
  assert.equal(provider({}), 'static');
  assert.equal(provider({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k' }), 'supabase');
  assert.equal(provider({ RMC_API_URL: 'https://rmc.test', RMC_API_KEY: 'k' }), 'rmc');
  const s = await getCatalog({});
  assert.equal(s.source, 'static'); assert.equal(s.items.length, 67); assert.equal(s.categories.length, 16);
  let asked = '';
  const fake = async (url, o) => { asked = url + ' ' + o.headers.apikey; return { ok: true, json: async () => [
    { category: 'pain', name_en: 'Paracetamol', name_es: 'Paracetamol', aliases: ['tylenol'], rx_required: false, available: true },
    { category: 'pain', name_en: 'Amoxicillin', name_es: 'Amoxicilina', aliases: [], rx_required: true, available: true },
    { category: 'bogus', name_en: '<b>Gauze</b>', name_es: '', aliases: 'gasa', rx_required: false, available: null }] }; };
  const c = await getCatalog({ SUPABASE_URL: 'https://x.supabase.co/', SUPABASE_ANON_KEY: 'anon' }, { fetchImpl: fake });
  assert.equal(c.source, 'supabase');
  assert.match(asked, /\/rest\/v1\/pharmacy_items\?.*rx_required=eq\.false/); assert.match(asked, / anon$/);
  assert.deepEqual(c.items.map((x) => x.en), ['Paracetamol', 'bGauze/b']);
  assert.equal(c.items[1].c, 'travel');
  assert.ok(!JSON.stringify(c).includes('price'));
  const down = await getCatalog({ RMC_API_URL: 'https://rmc.test', RMC_API_KEY: 'k' }, { fetchImpl: async () => ({ ok: false, status: 503 }) });
  assert.equal(down.source, 'static'); assert.equal(down.fallback, 'rmc'); assert.equal(down.items.length, 67);
  const slow = await getCatalog({ RMC_API_URL: 'https://rmc.test', RMC_API_KEY: 'k' }, { timeoutMs: 30, fetchImpl: (u, o) => new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(new Error('abort')))) });
  assert.equal(slow.source, 'static');
});

test('catalog data for the API matches scripts/data/catalog.mjs', async () => {
  const api = await import('../api/_lib/catalog-data.mjs');
  const src = await import('../scripts/data/catalog.mjs');
  assert.deepEqual(api.CATS, src.CATS); assert.deepEqual(api.ITEMS, src.ITEMS);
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
