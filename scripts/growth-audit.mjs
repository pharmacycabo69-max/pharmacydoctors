// Accuracy and entity audit of the static site (no network). Usage: node scripts/growth-audit.mjs [--json out.json] [--strict]
// For every page it reports what the brief (2026-12-26) forbids or needs to match the booking rules:
//   - forbidden claims: COFEPRIS, "board-certified", ultrasound/CT/MRI as an offer, arrival-time promises, "open 24 hours"
//   - prices that are not in the published list (USD, tax included)
//   - JSON-LD: parses, @types, sameAs pointing at profiles the owner does not control
//   - Cabo Walk-In Clinic: mentioned, linked, identified as the in-person provider on clinic pages
// --strict exits 1 when any page has a forbidden claim, a JSON-LD parse error or an unlisted price.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const SKIP = new Set(['.git', '.claude', 'node_modules', 'docs', 'wp-content', 'wp-includes', 'tests', 'scripts', 'api', 'assets']);
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') files.push(p);
  }
})(root);

// Published prices (USD, tax included) and amounts that legitimately appear next to "$" (totals, thresholds).
export const PRICES = { doctor: 189, clinic: 99, video: 59, iv: 159, ivClinic: 129, group: 119, nad: 279, freeShip: 99 };
const ALLOWED = new Set([189, 99, 59, 159, 129, 119, 279,
  // group totals shown as examples (6 × 119 … 10 × 119), two clinic IVs, etc.
  795, 714, 833, 952, 1071, 1190, 993, 238, 258, 318, 378,
  // aesthetic medicine, owner-published prices after an evaluation (not charged online)
  170, 300, 550, 600, 1500]);
const FORBIDDEN = [
  ['cofepris', /cofepris/i],
  ['board-certified', /board[- ]certified/i],
  ['imaging not offered', /\b(ultrasound|ultrasonido|CT scan|tomograf[ií]a|\bMRI\b|resonancia magn[eé]tica)\b/i],
  ['arrival promise', /\b(within|en menos de|in under)\s+\d+\s*(min|minutes|minutos)|\b30[–-]45 min/i],
  ['open 24 hours', /open 24 hours|abierto 24 horas|"opens":"00:00"/i],
];
// Negative contexts in which the imaging words are allowed ("no ultrasound, CT or MRI").
const NEG_IMAGING = /(\b(no|not|nor|sin|ni)\b[^.]{0,60}(ultrasound|ultrasonido|CT|MRI|tomograf|resonancia))|(ultrasound|ultrasonido|MRI|resonancia)[^.?]{0,40}\?\s*(No|Not)\b/i;
// A question that is answered right away ("Is urgent care open 24 hours in Cabo? You can send a request…") is not a claim.
const QUESTION = /\?/;
const NOT_OWNED = ['cid=4439939351210564756']; // "Pharmacy Doctors" Maps listing managed by another account (audits 18-dic)

const strip = (s) => s.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const rows = [];
for (const f of files) {
  const html = fs.readFileSync(f, 'utf8');
  const url = '/' + path.relative(root, path.dirname(f)).replace(/\\/g, '/') + (path.dirname(f) === root ? '' : '/');
  const text = strip(html);
  const issues = [];
  for (const [k, re] of FORBIDDEN) {
    const m = re.exec(text);
    if (!m) continue;
    if (k === 'imaging not offered') {
      const around = text.slice(Math.max(0, m.index - 200), m.index + 60);
      if (NEG_IMAGING.test(around) || /hospital|cannot|no puede/i.test(around)) continue; // describing what a hospital does is not an offer
    }
    if (k === 'open 24 hours' && QUESTION.test(text.slice(m.index, m.index + 30))) continue;
    issues.push(`${k}: «${text.slice(Math.max(0, m.index - 40), m.index + 60).trim()}»`);
  }
  const prices = [...text.matchAll(/\$\s?(\d{1,3}(?:,\d{3})+|\d{2,4})(?:\.\d\d)?/g)].map((m) => +m[1].replace(/,/g, ''));
  // The aesthetic-medicine page carries the owner-published aesthetics price list (after an evaluation, never charged online).
  const unlisted = url === '/aesthetic-medicine-cabo/' ? [] : [...new Set(prices.filter((p) => !ALLOWED.has(p)))];
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const types = new Set();
  let ldErr = 0;
  for (const m of ld) {
    try {
      const j = JSON.parse(m[1]);
      (function visit(o) {
        if (Array.isArray(o)) return o.forEach(visit);
        if (o && typeof o === 'object') { [].concat(o['@type'] || []).forEach((t) => types.add(t)); Object.values(o).forEach(visit); }
      })(j);
    } catch { ldErr++; }
  }
  const blog = types.has('BlogPosting') && !types.has('Service');
  const notOwned = NOT_OWNED.filter((s) => html.includes(s));
  rows.push({
    url, blog, issues, unlisted, ldErr, types: [...types].sort(), notOwned,
    cwcMention: /Cabo Walk-In Clinic/i.test(text), cwcLink: /cabowalkinclinic\.com/i.test(html),
    noindex: /<meta name="robots" content="[^"]*noindex/i.test(html),
  });
}

const bad = rows.filter((r) => r.issues.length || r.unlisted.length || r.ldErr || r.notOwned.length);
const sum = {
  pages: rows.length,
  forbidden: rows.filter((r) => r.issues.length).length,
  unlistedPrice: rows.filter((r) => r.unlisted.length && !r.blog).length,
  unlistedPriceInGuides: rows.filter((r) => r.unlisted.length && r.blog).length,
  ldErrors: rows.reduce((a, r) => a + r.ldErr, 0),
  sameAsNotOwned: rows.filter((r) => r.notOwned.length).length,
  cwcMention: rows.filter((r) => r.cwcMention).length,
  cwcLink: rows.filter((r) => r.cwcLink).length,
  noindex: rows.filter((r) => r.noindex).length,
};
for (const r of bad) {
  console.log(r.url);
  for (const i of r.issues) console.log('  ✖ ' + i);
  if (r.unlisted.length) console.log(`  $ not in the price list${r.blog ? ' (guide: third-party or shop prices)' : ''}: ` + r.unlisted.join(', '));
  if (r.ldErr) console.log('  JSON-LD parse errors: ' + r.ldErr);
  if (r.notOwned.length) console.log('  sameAs/hasMap to a profile the owner does not control');
}
console.log(JSON.stringify(sum));
const j = process.argv.indexOf('--json');
if (j > 0) fs.writeFileSync(process.argv[j + 1], JSON.stringify({ summary: sum, rows }, null, 1));
if (process.argv.includes('--strict') && (sum.forbidden || sum.ldErrors || sum.sameAsNotOwned || sum.unlistedPrice)) process.exit(1);
