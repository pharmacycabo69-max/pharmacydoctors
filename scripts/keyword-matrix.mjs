// Keyword → URL matrix (one page per intent). Usage: node scripts/keyword-matrix.mjs [out.csv]
// Reads the static site for: page exists, indexable, in sitemap, title, inbound internal links, links from the primary
// page to its related pages. Search Console figures are the last ones read by a person (audit of 18 Dec 2026, 28 days
// 19 Nov–16 Dec); "s/d" = no data for that query. Competitors: live Google results noted in that audit.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const out = process.argv[2] || 'docs/growth-2026-12-26/KEYWORD_MATRIX.csv';
const page = (u) => path.join(root, u === '/' ? '' : u, 'index.html');
const read = (u) => { try { return fs.readFileSync(page(u), 'utf8'); } catch { return ''; } };
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');

// Inbound internal links per URL (all pages).
const inbound = new Map();
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['.git', '.claude', 'node_modules', 'docs', 'scripts', 'tests', 'api', 'assets', 'wp-content', 'wp-includes'].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') {
      const html = fs.readFileSync(p, 'utf8').replace(/<!--pd5:header-->[\s\S]*?<!--\/pd5:header-->|<!--pd5:footer-->[\s\S]*?<!--\/pd5:footer-->/g, '');
      const self = '/' + path.relative(root, path.dirname(p)).replace(/\\/g, '/');
      const seen = new Set();
      for (const m of html.matchAll(/href="(?:https:\/\/www\.pharmacydoctors\.com)?(\/[^"#?]*)/g)) {
        const u = m[1].endsWith('/') ? m[1] : m[1] + '/';
        if (u === self + '/' || seen.has(u)) continue;
        seen.add(u);
        inbound.set(u, (inbound.get(u) || 0) + 1);
      }
    }
  }
})(root);

const GSC = { // query: [impressions, position, clicks] — Search Console 28 days to 16 Dec 2026
  'pharmacy near me': [68, 9.0, 0], 'farmacia 24 horas cabo san lucas': [24, 3.3, 0], 'iv hangover near me': [21, 9.8, 0],
  'pharmacy in cabo san lucas': [18, 9.3, 0], 'iv therapy cabo': [8, 11.8, 0], 'cabo doctor concierge': [60, 50, 0],
};
const PAGE_GSC = { '/': [8, 343, 9.6], '/iv-therapy-cabo/': [2, 103, 12.0], '/es/farmacia-a-domicilio-cabo/': [1, 171, 7.1], '/home-doctor-cabo-san-lucas/': [1, 58, 22.3], '/pharmacies-in-cabo-san-lucas/': [0, 344, 8.5], '/insect-bites-mosquitoes-cabo/': [4, 363, 6.3] };
const IV_COMP = 'Blue Net; ivtherapycabo.mx; Drip Hydration; Pure Cabo; Liquid Lounge; Cabo Nursing Care; The Drip Spa';

// [keyword, lang, intent, primary, related (;), competitors, conversion event]
const ROWS = [
  ['IV therapy Cabo', 'en', 'transactional', '/iv-therapy-cabo/', '/in-suite-iv-therapy-concierge-cabo/;/iv-therapy-cabo-cost/;/rapid-hydration/', IV_COMP, 'purchase (IV)'],
  ['IV drips Cabo', 'en', 'transactional', '/iv-therapy-cabo/', '/rapid-hydration/;/myers-cocktail/', IV_COMP, 'purchase (IV)'],
  ['mobile IV therapy Los Cabos', 'en', 'transactional', '/iv-therapy-cabo/', '/in-suite-iv-therapy-concierge-cabo/;/yacht-doctor-iv-therapy-marina-cabo-san-lucas/', IV_COMP, 'purchase (IV)'],
  ['hangover IV Cabo', 'en', 'transactional', '/hangover-rescue/', '/iv-therapy-cabo/;/cabo-bachelor-party-iv-doctor-plan/', IV_COMP, 'purchase (IV)'],
  ['group IV Cabo', 'en', 'transactional', '/group-iv-therapy-cabo/', '/es/sueros-para-grupos-cabo/;/cabo-bachelorette-party-iv-therapy/;/cabo-destination-wedding-iv-wellness-plan/', IV_COMP, 'purchase (IV group)'],
  ['bachelorette IV Cabo', 'en', 'transactional', '/cabo-bachelorette-party-iv-therapy/', '/group-iv-therapy-cabo/', IV_COMP, 'purchase (IV group)'],
  ['NAD+ IV Cabo', 'en', 'transactional (assessment first)', '/nad-plus-iv-therapy-cabo/', '/iv-therapy-cabo/', IV_COMP, 'booking_request (NAD+ not charged)'],
  ['home doctor Cabo San Lucas', 'en', 'transactional', '/home-doctor-cabo-san-lucas/', '/sick-at-resort-cabo-hotel-doctor/;/airbnb-doctor-cabo/;/doctor-house-call-cost-cabo/', 'Cabo Walk-In Clinic (own brand, Maps)', 'purchase (doctor)'],
  ['hotel doctor Cabo', 'en', 'transactional', '/home-doctor-cabo-san-lucas/', '/sick-at-resort-cabo-hotel-doctor/;/hotel-doctor-vs-house-call-vs-hospital-cabo/', 'Cabo Walk-In Clinic (own brand, Maps)', 'purchase (doctor)'],
  ['English speaking doctor Cabo', 'en', 'transactional', '/home-doctor-cabo-san-lucas/', '/find-english-speaking-doctor-cabo/;/walk-in-clinic-cabo-san-lucas/', 's/d', 'purchase (doctor)'],
  ['doctor house calls Los Cabos', 'en', 'transactional', '/home-doctor-cabo-san-lucas/', '/doctor-house-call-cost-cabo/;/san-jose-del-cabo/', 'Cabo Walk-In Clinic (own brand, Maps)', 'purchase (doctor)'],
  ['pharmacy delivery Cabo', 'en', 'transactional', '/pharmacy-delivery-cabo-san-lucas/', '/medication-delivery-cabo-san-lucas/;/pharmacy-delivery-cabo-hotels/;/concierge-pharmacy-delivery-villa-hotel-los-cabos/', '"Pharmacy Doctors" Maps listing (other account); RMC/CMC/CVU (own brands)', 'generate_lead (pharmacy quote)'],
  ['online pharmacy Cabo', 'en', 'transactional', '/pharmacy-delivery-cabo-san-lucas/', '/tienda/ (noindex);/prescription-refill-cabo-san-lucas/', 's/d', 'generate_lead (pharmacy quote)'],
  ['walk-in clinic Cabo', 'en', 'local', '/walk-in-clinic-cabo-san-lucas/', 'cabowalkinclinic.com (main brand for this intent);/urgent-care-cabo-san-lucas/', 'Cabo Walk-In Clinic (own brand)', 'purchase (clinic visit)'],
  ['urgent care Cabo', 'en', 'local/urgent', '/urgent-care-cabo-san-lucas/', '/sick-in-cabo-what-to-do/;/walk-in-clinic-cabo-san-lucas/', 's/d', 'purchase (doctor)'],
  ['video doctor Cabo', 'en', 'transactional', '/video-doctor-consultation-cabo/', '/home-doctor-cabo-san-lucas/', 's/d', 'booking_request (video not charged)'],
  ['mobile X-ray Cabo', 'en', 'transactional (quote)', '/x-ray-imaging-cabo-san-lucas/', '/home-doctor-cabo-san-lucas/', 's/d', 'booking_request (quote)'],
  ['laboratory testing Cabo', 'en', 'transactional (quote)', '(sin página: falta proveedor, alcance y precio)', '/home-doctor-cabo-san-lucas/', 's/d', '—'],
  ['doctor San José del Cabo', 'en', 'local', '/san-jose-del-cabo/', '/home-doctor-cabo-san-lucas/;/pharmacy-delivery-cabo-san-lucas/', 's/d', 'purchase (doctor)'],
  ['médico a domicilio Cabo', 'es', 'transaccional', '/es/doctor-a-domicilio-cabo/', '/es/', 's/d', 'purchase (doctor)'],
  ['farmacia a domicilio Cabo', 'es', 'transaccional', '/es/farmacia-a-domicilio-cabo/', '/es/', 'RMC/CMC/CVU (marcas propias)', 'generate_lead (cotización)'],
  ['sueroterapia Cabo', 'es', 'transaccional', '/es/sueroterapia-a-domicilio-cabo/', '/es/sueros-para-grupos-cabo/', IV_COMP, 'purchase (IV)'],
  ['sueros para grupos Cabo', 'es', 'transaccional', '/es/sueros-para-grupos-cabo/', '/es/sueroterapia-a-domicilio-cabo/', IV_COMP, 'purchase (IV group)'],
  ['farmacia 24 horas Cabo San Lucas', 'es', 'local', '/es/farmacia-a-domicilio-cabo/', '/pharmacies-in-cabo-san-lucas/', 'farmacias físicas 24 h', 'generate_lead (cotización)'],
  ['pharmacy near me (Cabo)', 'en', 'local', '/pharmacies-in-cabo-san-lucas/', '/pharmacy-delivery-cabo-san-lucas/', 'fichas de Maps', 'pharmacy_whatsapp_click'],
];

const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
const lines = [['keyword', 'lang', 'intent', 'primary_url', 'exists', 'indexable', 'in_sitemap', 'title', 'inbound_internal_links', 'primary_links_to_related', 'related_urls', 'competitors_seen', 'gsc_query_impr_pos', 'gsc_page_clicks_impr_pos', 'conversion_event'].join(',')];
for (const [kw, lang, intent, url, rel, comp, conv] of ROWS) {
  const html = url.startsWith('/') ? read(url) : '';
  const title = (/<title>([^<]*)<\/title>/.exec(html) || [])[1] || '';
  const noindex = /<meta name="robots" content="[^"]*noindex/i.test(html);
  const related = rel.split(';').filter((r) => r.startsWith('/') && !r.includes(' '));
  const linked = related.filter((r) => html.includes(`href="${r}"`) || html.includes(`href="https://www.pharmacydoctors.com${r}"`)).length;
  const g = GSC[kw.toLowerCase()] || null;
  const pg = PAGE_GSC[url] || null;
  lines.push([q(kw), lang, q(intent), q(url), html ? 'yes' : 'no', html ? (noindex ? 'no' : 'yes') : '-', sitemap.includes(`www.pharmacydoctors.com${url}<`) ? 'yes' : 'no', q(title),
    inbound.get(url) || 0, `${linked}/${related.length}`, q(rel), q(comp), q(g ? `${g[0]} impr · pos ${g[1]}` : 's/d'), q(pg ? `${pg[0]} clics · ${pg[1]} impr · pos ${pg[2]}` : 's/d'), q(conv)].join(','));
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, lines.join('\n') + '\n');
const weak = ROWS.filter(([, , , url, rel]) => { const h = url.startsWith('/') ? read(url) : ''; const r = rel.split(';').filter((x) => x.startsWith('/') && !x.includes(' ')); return h && r.some((x) => !h.includes(`href="${x}"`)); });
console.log(`${ROWS.length} keywords → ${out}; primary pages missing a link to a related page: ${weak.map((w) => w[3]).filter((v, i, a) => a.indexOf(v) === i).join(' ') || 'none'}`);
