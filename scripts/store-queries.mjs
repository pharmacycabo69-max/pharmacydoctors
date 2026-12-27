// Probe the central catalog (/tienda/suggest, public, same origin) and write scripts/data/store-queries.mjs and
// assets/store-q.json (read by assets/v7.js):
//  - ITEM_Q: for each item of the request list (scripts/data/catalog.mjs), the store search that finds it, or ''.
//  - TERM_Q: what guests type (US brand, English or Mexican word) → the store search that finds it.
// Only over-the-counter results count (rx:false). Usage: node scripts/store-queries.mjs [--base https://www.pharmacydoctors.com]
// Re-run when the catalog changes; the file records the date and the number of products each search found.
import fs from 'node:fs';
import { ITEMS } from './data/catalog.mjs';

const i = process.argv.indexOf('--base');
const BASE = i > 0 ? process.argv[i + 1] : 'https://www.pharmacydoctors.com';
const cache = new Map();
async function otc(q) {
  if (cache.has(q)) return cache.get(q);
  const r = await fetch(`${BASE}/tienda/suggest/`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q, limit: 24 }) });
  const j = r.ok ? await r.json() : { items: [] };
  // Strict: an over-the-counter result counts only when every word searched starts a word of its name
  // (the store matches inside words: "vida" finds "suavidad", "suero" finds unrelated lotions).
  const qw = norm(q).split(' ');
  const n = (j.items || []).filter((x) => !x.rx && qw.every((w) => new RegExp('(^|[^a-z0-9])' + w).test(norm(x.name + ' ' + (x.presentation || ''))))).length;
  cache.set(q, n);
  await new Promise((res) => setTimeout(res, 120));
  return n;
}
// Loose count (any over-the-counter result) for searches a person reviewed: the store resolves them through its own
// synonyms and abbreviations ("bloqueador" → "Bloq …", "desodorante" → "Desod …"), which a word check cannot see.
async function loose(q) {
  const r = await fetch(`${BASE}/tienda/suggest/`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q, limit: 24 }) });
  const j = r.ok ? await r.json() : { items: [] };
  await new Promise((res) => setTimeout(res, 120));
  return (j.items || []).filter((x) => !x.rx).length;
}
// Reviewed by hand on 2026-12-26 (first results read): item → store search.
const REVIEWED_ITEMS = { 'Sunscreen': 'bloqueador', 'Sunscreen SPF 50': 'bloqueador', 'Mineral sunscreen': 'bloqueador', 'Baby sunscreen': 'bloqueador', 'Insect repellent': 'repelente', 'Deodorant': 'desodorante', 'Shampoo': 'shampoo', 'Oral rehydration solution': 'electrolit' };
const REVIEWED_TERMS = { sunscreen: 'bloqueador', sunblock: 'bloqueador', 'protector solar': 'bloqueador', bloqueador: 'bloqueador', 'insect repellent': 'repelente', 'bug spray': 'repelente', repellent: 'repelente', deet: 'repelente', repelente: 'repelente', deodorant: 'desodorante', shampoo: 'shampoo', 'oral rehydration': 'electrolit', 'suero oral': 'electrolit', electrolytes: 'electrolit', acidez: 'tums', agruras: 'tums', antiacido: 'tums', cetirizine: 'zyrtec', cetirizina: 'zyrtec', tissues: 'kleenex', panuelos: 'kleenex', diapers: 'huggies', panales: 'huggies', 'petroleum jelly': 'vaselina', vaseline: 'vaselina' };
// Searches whose first results are the wrong product (read 2026-12-26): never used, even if they return something.
// curitas → foot deodorant, parches → nicotine patches, formula → vitamins, balsamo → massage balm, cinta → body tape,
// cepillo → hair brushes, lip balm too.
const REJECT = new Set(['curitas', 'parches', 'formula', 'balsamo', 'cinta', 'cepillo', 'pastillas']);
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();

// What guests type → candidate store searches, in order (first with OTC results wins).
const TERMS = {
  acetaminophen: ['paracetamol', 'tylenol'], acetaminofen: ['paracetamol'], tylenol: ['tylenol', 'paracetamol'], tempra: ['tempra', 'paracetamol'],
  advil: ['advil', 'ibuprofeno'], motrin: ['ibuprofeno'], ibuprofen: ['ibuprofeno'], aspirin: ['aspirina'], aleve: ['naproxeno'], naproxen: ['naproxeno'],
  pepto: ['pepto'], 'pepto bismol': ['pepto'], imodium: ['loperamida', 'imodium'], loperamide: ['loperamida'], diarrhea: ['loperamida'], diarrea: ['loperamida'],
  tums: ['tums', 'antiacido'], antacid: ['antiacido', 'tums', 'sal de uvas'], heartburn: ['antiacido', 'omeprazol'], acidez: ['antiacido'], agruras: ['antiacido'],
  dramamine: ['dramamine', 'dimenhidrinato'], dramamina: ['dramamine', 'dimenhidrinato'], 'motion sickness': ['dramamine', 'dimenhidrinato'], seasick: ['dramamine', 'dimenhidrinato'], mareo: ['dramamine', 'dimenhidrinato'], dimenhydrinate: ['dimenhidrinato', 'dramamine'],
  claritin: ['loratadina', 'clarityne'], loratadine: ['loratadina'], zyrtec: ['cetirizina'], cetirizine: ['cetirizina'], allegra: ['fexofenadina', 'allegra'], benadryl: ['difenhidramina', 'benadryl'], antihistamine: ['loratadina'],
  hydrocortisone: ['hidrocortisona'], 'cortisone cream': ['hidrocortisona'], sunscreen: ['bloqueador', 'protector solar'], sunblock: ['bloqueador'], 'after sun': ['after sun', 'aloe'], aloe: ['aloe'], sunburn: ['aloe', 'after sun'],
  'insect repellent': ['repelente'], 'bug spray': ['repelente'], deet: ['repelente'], repellent: ['repelente'],
  electrolytes: ['electrolit', 'suero oral'], 'oral rehydration': ['suero oral', 'electrolit', 'vida suero oral'], pedialyte: ['pedialyte', 'electrolit'], gatorade: ['electrolit'],
  'band aid': ['curitas', 'banditas'], bandaids: ['curitas'], 'band-aid': ['curitas'], bandage: ['venda', 'gasa'], gauze: ['gasa'], thermometer: ['termometro'],
  'eye drops': ['gotas oftalmicas', 'lagrimas', 'lagrimas artificiales'], 'artificial tears': ['lagrimas artificiales', 'lagrimas'], 'contact lens solution': ['solucion multiproposito', 'renu', 'opti free'],
  condoms: ['condones', 'preservativos'], condom: ['condones', 'preservativos'], 'pregnancy test': ['prueba de embarazo'], tampons: ['tampones'], pads: ['toallas femeninas'],
  diapers: ['panales', 'huggies'], 'baby formula': ['formula infantil', 'nan', 'enfamil'], 'cough drops': ['pastillas', 'halls'], 'cough syrup': ['jarabe tos'], vicks: ['vick', 'vaporub'],
  'nasal spray': ['spray nasal', 'solucion salina'], saline: ['solucion salina'], vitamin: ['vitamina'], 'vitamin c': ['vitamina c'], melatonin: ['melatonina'], probiotic: ['probiotico'],
  toothpaste: ['pasta dental', 'colgate'], toothbrush: ['cepillo dental'], deodorant: ['desodorante'], shampoo: ['shampoo'], razor: ['rastrillo'], 'lip balm': ['labial', 'chapstick'], spf: ['fps'],
};

const GENERIC = new Set(['gel', 'crema', 'locion', 'solucion', 'toallas', 'pasta', 'spray', 'jabon', 'aceite', 'agua', 'polvo', 'pastillas', 'gotas', 'sales', 'kit', 'bolsa']);
// Aliases used as store searches only when they are a brand name (generic English words find unrelated products).
const BRANDS = new Set(['tylenol', 'tempra', 'advil', 'motrin', 'pepto', 'imodium', 'tums', 'claritin', 'zyrtec', 'allegra', 'dramamine', 'kleenex', 'pedialyte', 'electrolit', 'neti', 'lubriderm', 'cetaphil', 'vaseline', 'vick', 'halls', 'huggies', 'durex', 'renu', 'banditas', 'curitas', 'gatorade', 'vaporub', 'listerine', 'colgate']);
const lines = [];
const ITEM_Q = {};
for (const [, en, es, alias] of ITEMS) {
  // The first Spanish word alone only when it says what the product is ("gel" or "crema" alone would find anything).
  const first = es.split(' ')[0];
  const brands = String(alias || '').split(' ').filter((w) => BRANDS.has(norm(w)));
  const cands = [es, ...brands, GENERIC.has(norm(first)) ? '' : first];
  let pick = '', n = 0;
  for (const c of cands.map(norm)) { if (!c || REJECT.has(c)) continue; n = await otc(c); if (n) { pick = c; break; } }
  if (!pick && REVIEWED_ITEMS[en] && await loose(REVIEWED_ITEMS[en])) { pick = REVIEWED_ITEMS[en]; n = 'revisado'; }
  ITEM_Q[en] = pick;
  lines.push(`${pick ? 'ok ' : 'no '} ${en} → ${pick || '(sin resultados OTC)'} ${n || ''}`);
}
const TERM_Q = {};
for (const k of Object.keys(REVIEWED_TERMS)) if (!TERMS[k]) TERMS[k] = [];
for (const [k, cands] of Object.entries(TERMS)) {
  for (const c of cands) { if (REJECT.has(norm(c))) continue; const n = await otc(norm(c)); if (n) { TERM_Q[norm(k)] = norm(c); break; } }
  if (!TERM_Q[norm(k)] && REVIEWED_TERMS[norm(k)] && !REJECT.has(REVIEWED_TERMS[norm(k)]) && await loose(REVIEWED_TERMS[norm(k)])) TERM_Q[norm(k)] = REVIEWED_TERMS[norm(k)];
  if (!TERM_Q[norm(k)]) lines.push(`no  term ${k} (${cands.join(', ')})`);
}
const date = new Date().toISOString().slice(0, 10);
const found = Object.values(ITEM_Q).filter(Boolean).length;
fs.writeFileSync(new URL('./data/store-queries.mjs', import.meta.url), `// Generated by scripts/store-queries.mjs on ${date} against ${BASE}/tienda/suggest (over-the-counter results only).
// Do not edit by hand: re-run the script. ${found}/${ITEMS.length} request-list items and ${Object.keys(TERM_Q).length}/${Object.keys(TERMS).length} guest terms have a store search.
export const ITEM_Q = ${JSON.stringify(ITEM_Q, null, 0)};
export const TERM_Q = ${JSON.stringify(TERM_Q, null, 0)};
`);
// The browser copy: request-list item (normalized English name) → store search, and guest term → store search.
const itemKey = Object.fromEntries(Object.entries(ITEM_Q).filter((e) => e[1]).map(([k, v]) => [norm(k).replace(/[^a-z0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim(), v]));
fs.writeFileSync(new URL('../assets/store-q.json', import.meta.url), JSON.stringify({ v: date, i: itemKey, t: TERM_Q }) + '\n');
console.log(lines.join('\n'));
console.log(`items ${found}/${ITEMS.length}, terms ${Object.keys(TERM_Q).length}/${Object.keys(TERMS).length}`);
