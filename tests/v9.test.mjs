// V9 (2026-12-26): clinic identity, related care, measurement without personal data, catalog bridge, accuracy audit.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CLINIC_PAGES, CLINIC, RELATED } from '../scripts/v9-growth.mjs';

const root = new URL('../', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
const ld = (h) => [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test('clinic module on the ten pages: address, 9–23 hours, in-clinic prices, doctors with cédula, who does what', () => {
  assert.equal(CLINIC_PAGES.length, 10);
  for (const [f, lang] of CLINIC_PAGES) {
    const h = read(f);
    const m = /<!--pd9:clinic-->([\s\S]*?)<!--\/pd9:clinic-->/.exec(h);
    assert.ok(m, f);
    const b = m[1];
    assert.match(b, /Francisco I\. Madero S\/N, Centro, 23450 Cabo San Lucas/, f);
    assert.match(b, lang === 'es' ? /De 9:00 a 23:00/ : /9 AM–11 PM/, f);
    assert.match(b, /\$99/); assert.match(b, /\$129/);
    assert.match(b, /cédula 14796516/); assert.match(b, /cédula 11664989/);
    assert.match(b, /https:\/\/www\.cabowalkinclinic\.com\/\?utm_source=pharmacydoctors&utm_medium=referral&utm_campaign=clinic_module/);
    assert.ok(b.includes(CLINIC.map), f + ': directions to the clinic’s own Maps place');
    assert.doesNotMatch(b, /COFEPRIS|board[- ]certified|24 hours|24 horas/i, f);
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, f + ': still one H1');
  }
});

test('clinic JSON-LD: the clinic’s own @id, Service provider = clinic, broker = PharmacyDoctors; every block parses', () => {
  for (const [f, , variant] of CLINIC_PAGES) {
    const all = ld(read(f));
    const g = all.flatMap((j) => j['@graph'] || [j]);
    const clinic = g.find((n) => n['@id'] === CLINIC.id);
    assert.ok(clinic && [].concat(clinic['@type']).includes('MedicalClinic'), f);
    assert.equal(clinic.openingHours, 'Mo-Su 09:00-23:00');
    const svc = g.find((n) => n['@type'] === 'Service' && n.provider && n.provider['@id'] === CLINIC.id);
    assert.ok(svc, f);
    assert.equal(svc.broker['@id'], 'https://www.pharmacydoctors.com/#business');
    assert.equal(svc.offers.price, variant === 'iv' ? '129' : '99');
  }
});

test('no second location, no cross-domain canonical: canonicals stay on pharmacydoctors.com', () => {
  for (const [f] of CLINIC_PAGES) {
    const c = /<link rel="canonical" href="([^"]+)"/.exec(read(f));
    assert.ok(c && c[1].startsWith('https://www.pharmacydoctors.com/'), f);
  }
  const v = JSON.parse(read('vercel.json'));
  assert.ok(!(v.redirects || []).some((r) => /cabowalkinclinic/.test(r.destination)), 'no redirect to the clinic domain');
});

test('related care: every link exists as a page (or the catalog), ES pages link ES pages', () => {
  for (const [slug, [lang, links]] of Object.entries(RELATED)) {
    const h = read(`${slug}/index.html`);
    assert.match(h, /<!--pd9:rel-->/, slug);
    for (const [href] of links) {
      if (href === '/tienda/') continue;
      assert.ok(fs.existsSync(new URL(`.${href}index.html`, root)), `${slug} → ${href}`);
    }
    if (lang === 'es') assert.match(h, /También en Los Cabos/);
  }
});

test('v9.js sends a category or a source host only, never what was typed or a name', () => {
  const js = read('assets/v9.js');
  for (const e of ['ai_referral', 'clinic_referral', 'clinic_module_click']) assert.ok(js.includes(e), e);
  assert.doesNotMatch(js, /\.value|innerText|textContent|document\.cookie|localStorage/);
  for (const f of ['index.html', 'es/index.html', 'rapid-hydration/index.html', '404.html']) assert.match(read(f), /<script src="\/assets\/v9\.js" defer><\/script>/, f);
});

test('generators V9 and V8-SEO are idempotent', () => {
  const run = (s, a = []) => execFileSync(process.execPath, [fileURLToPath(new URL('scripts/' + s, root)), ...a], { cwd: fileURLToPath(root) });
  run('v9-growth.mjs', ['--check']);
  run('v8-seo.mjs', ['--check']);
});

test('catalog bridge: US words become searches the Mexican catalog understands; supplier names read better', () => {
  const c = { document: { documentElement: { lang: 'en' }, readyState: 'complete', querySelectorAll: () => [], addEventListener() {} }, sessionStorage: { getItem: () => null }, addEventListener() {} };
  c.window = c;
  vm.createContext(c);
  vm.runInContext(read('assets/v7.js'), c);
  const j = JSON.parse(read('assets/store-q.json'));
  assert.equal(c.pdV7.toStore('acetaminophen', j), 'paracetamol');
  assert.equal(c.pdV7.toStore('Motion sickness', j), 'dramamine');
  assert.equal(c.pdV7.toStore('mareo', j), 'dramamine');
  assert.equal(c.pdV7.toStore('sunscreen spf 50', j), 'bloqueador fps 50');
  assert.equal(c.pdV7.toStore('ibuprofen 400', j), 'ibuprofeno 400');
  assert.equal(c.pdV7.pretty('Ibuprofeno 600 mg TAB10 Lgen'), 'Ibuprofeno 600 mg 10 tablets (generic)');
  assert.equal(c.pdV7.pretty('Pila Dur Alk Aa C/4'), 'Pila Dur Alk Aa pack of 4');
  // the store searches never include the ones read as wrong products
  for (const bad of ['curitas', 'parches', 'formula', 'balsamo', 'cinta', 'cepillo', 'pastillas']) {
    assert.ok(!Object.values(j.i).includes(bad) && !Object.values(j.t).includes(bad), bad);
  }
});

test('catalog bridge in v7.js: list kept 7 days on this device, catalog list read only, prescription items never suggested', () => {
  const js = read('assets/v7.js');
  assert.match(js, /localStorage\.setItem\('pd7-list'/);
  assert.doesNotMatch(js, /localStorage\.setItem\('pic-store-pharmacydoctors'/);
  assert.match(js, /x\.rx === false/);
  assert.match(js, /Reference prices only/);
  assert.match(js, /nothing is charged until you accept it/);
});

test('accuracy audit: no forbidden claim, no unlisted price on service pages, no sameAs to profiles the owner does not control', () => {
  const out = execFileSync(process.execPath, [fileURLToPath(new URL('scripts/growth-audit.mjs', root)), '--strict'], { cwd: fileURLToPath(root), encoding: 'utf8' });
  const sum = JSON.parse(out.trim().split('\n').pop());
  assert.equal(sum.forbidden, 0);
  assert.equal(sum.unlistedPrice, 0);
  assert.equal(sum.sameAsNotOwned, 0);
  assert.equal(sum.ldErrors, 0);
  assert.ok(sum.cwcLink >= 10);
});

test('Sofía: one price source (the server’s catalog), clinic named with its own Maps place, catalog for products, never "in stock"', async () => {
  await import('../assets/sofia-brain.js');
  const cat = await import('../api/_lib/catalog.mjs');
  const b = globalThis.pdSofiaBrain, P = b.PRICES;
  assert.equal(P.doctor, cat.DOCTOR.door); assert.equal(P.clinic, cat.DOCTOR.clinic); assert.equal(P.video, cat.VIDEO);
  assert.equal(P.group, cat.GROUP_PRICE); assert.equal(P.groupMin, cat.GROUP_MIN);
  const drips = Object.values(cat.DRIPS);
  assert.ok(drips.some((d) => d.door === P.iv && d.clinic === P.ivClinic), 'IV door/clinic prices');
  assert.ok(drips.some((d) => d.noGroup && d.door === P.nad), 'NAD+ price, no group price');
  for (const [q, lang] of [['where is your clinic', 'en'], ['¿Dónde está la clínica?', 'es']]) {
    const r = b.reply(q, { lang });
    assert.match(r.reply, /Cabo Walk-In Clinic/); assert.match(r.reply, /9 AM–11 PM|9:00 a 23:00/);
    assert.ok(r.actions.some((a) => /query_place_id=ChIJJxfywoZLr4YR04qw_ptwW-A/.test(a.href || '')));
    assert.ok(r.actions.some((a) => /cabowalkinclinic\.com\/\?utm_source=pharmacydoctors/.test(a.href || '')));
  }
  for (const q of ['Where can I find oral rehydration salts near the Cabo marina?', 'do you have ibuprofen in stock', '¿Tienen dramamine?']) {
    const r = b.reply(q, {});
    assert.equal(b.classify(q).intent, 'pharmacy', q);
    assert.ok(r.actions.some((a) => a.href === '/tienda/'), q + ': catalog link without the visitor’s words');
    assert.ok(r.actions.every((a) => !/ibuprofen|dramamine|rehydration/i.test(a.href || '')), q);
    assert.doesNotMatch(r.reply, /\b(is|are) in stock\b|\bhay en existencia\b|\bwe have it\b/i, q);
    assert.match(r.reply, /stock is confirmed by our team|el equipo confirma existencias/);
  }
  const h = b.reply('are you open 24/7?', {});
  assert.doesNotMatch(h.reply, /24\/7|24 hours/); assert.match(h.reply, /9 AM–11 PM/);
});

test('phones (main #22): 318 6477 is the main line, 226 1023 only for emergencies/complaints and as the clinic’s own number', () => {
  assert.match(read('llms.txt'), /Phone and WhatsApp: \+52 624 318 6477\. Emergencies and complaints: \+52 624 226 1023\./);
  assert.match(read('assets/sofia-brain.js'), /PHONE_TXT = '\+52 624 318 6477'/);
  // main's own address link on /contact/ stays; only a Maps listing the owner does not control is removed
  assert.match(read('contact/index.html'), /"hasMap":"https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Francisco\+I\.\+Madero/);
});
