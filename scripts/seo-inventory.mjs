// SEO inventory of the static site (no network). Usage: node scripts/seo-inventory.mjs [root] [out.csv]
// One row per page: URL, title, meta description, robots, canonical, hreflang, H1, H2 count, JSON-LD types (and
// whether they parse), internal links, broken internal links, in sitemap, inbound links (0 = orphan), images
// without alt, lazy images above the fold, words. Prints a summary of the problems found.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || '.');
const out = process.argv[3];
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

const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const redirects = new Set((vercel.redirects || []).map((r) => r.source.replace(/\/?$/, '/')));
// Rewritten paths such as /tienda/ are served by another project: they exist even without a local page.
const rewrites = (vercel.rewrites || []).map((r) => new RegExp('^' + r.source.replace(/\/$/, '').replace(/\/:\w+\*/g, '(?:/.*)?') + '/?$'));
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const inSitemap = new Set([...sitemap.matchAll(/<loc>https:\/\/www\.pharmacydoctors\.com([^<]*)<\/loc>/g)].map((m) => m[1]));
const urlOf = (f) => '/' + path.relative(root, path.dirname(f)).replace(/\\/g, '/').replace(/^\.?$/, '') + (path.dirname(f) === root ? '' : '/');
const pages = new Set(files.map(urlOf));
const strip = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/gi, "'").replace(/\s+/g, ' ').trim();
const attr = (tag, name) => { const m = new RegExp(`${name}="([^"]*)"`, 'i').exec(tag); return m ? m[1] : ''; };

const rows = [];
const inbound = {};
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  const url = urlOf(f);
  const head = s.slice(0, s.indexOf('</head>'));
  const title = strip((/<title>([\s\S]*?)<\/title>/i.exec(head) || [])[1] || '');
  const desc = attr((/<meta name="description"[^>]*>/i.exec(head) || [''])[0], 'content');
  const robots = attr((/<meta name="robots"[^>]*>/i.exec(head) || [''])[0], 'content');
  const canonical = attr((/<link rel="canonical"[^>]*>/i.exec(head) || [''])[0], 'href');
  const hreflang = [...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => `${m[1]}=${m[2].replace('https://www.pharmacydoctors.com', '')}`).join(' ');
  const body = s.slice(s.indexOf('<body'));
  const h1s = [...body.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => strip(m[1]));
  const h2 = (body.match(/<h2[\s>]/gi) || []).length;
  const ld = [...s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
    try {
      const j = JSON.parse(m[1]);
      const types = [];
      const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (o['@type']) types.push([].concat(o['@type']).join('/')); if (o['@graph']) walk(o['@graph']); } };
      walk(j);
      return types.join('+');
    } catch { return 'INVALID'; }
  });
  const links = [...body.matchAll(/<a\s[^>]*href="([^"#?]*)[^"]*"/gi)].map((m) => m[1]).filter((h) => h.startsWith('/') && !h.startsWith('//'));
  const broken = [...new Set(links.filter((h) => {
    if (/\.(pdf|jpg|png|webp|svg|xml|txt|ico)$/i.test(h)) return !fs.existsSync(path.join(root, h));
    const n = h.endsWith('/') ? h : h + '/';
    return !pages.has(n) && !redirects.has(n) && !rewrites.some((r) => r.test(n));
  }))];
  for (const h of new Set(links)) { const n = h.endsWith('/') ? h : h + '/'; if (n !== url) inbound[n] = (inbound[n] || 0) + 1; }
  const imgs = [...body.matchAll(/<img\s[^>]*>/gi)].map((m) => m[0]);
  const noAlt = imgs.filter((i) => !/\salt=/.test(i)).length;
  const firstImg = imgs[0] || '';
  const words = strip(body.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')).split(' ').length;
  rows.push({ url, title, titleLen: title.length, desc, descLen: desc.length, robots, canonical: canonical.replace('https://www.pharmacydoctors.com', ''), hreflang, h1: h1s.join(' || '), h1Count: h1s.length, h2, jsonld: ld.join(' ; '), links: links.length, broken: broken.join(' '), sitemap: inSitemap.has(url) ? 'yes' : 'no', imgs: imgs.length, noAlt, firstImgLazy: /loading="lazy"/.test(firstImg) ? 'yes' : 'no', words, bytes: s.length });
}
for (const r of rows) r.inbound = inbound[r.url] || 0;
rows.sort((a, b) => a.url.localeCompare(b.url));

const cols = Object.keys(rows[0]);
const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => `"${String(r[c]).replace(/"/g, '""')}"`).join(','))].join('\n');
if (out) fs.writeFileSync(out, csv);

const issues = [];
const titles = {};
for (const r of rows) (titles[r.title] ||= []).push(r.url);
for (const r of rows) {
  const noindex = /noindex/.test(r.robots);
  if (r.h1Count !== 1) issues.push(`${r.url}: ${r.h1Count} H1`);
  if (!noindex && r.canonical !== r.url) issues.push(`${r.url}: canonical ${r.canonical}`);
  if (r.jsonld.includes('INVALID')) issues.push(`${r.url}: JSON-LD inválido`);
  if (r.broken) issues.push(`${r.url}: enlaces rotos ${r.broken}`);
  if (!noindex && r.sitemap === 'no') issues.push(`${r.url}: indexable fuera del sitemap`);
  if (noindex && r.sitemap === 'yes') issues.push(`${r.url}: noindex en el sitemap`);
  if (!noindex && !r.inbound) issues.push(`${r.url}: huérfana`);
  if (r.noAlt) issues.push(`${r.url}: ${r.noAlt} imágenes sin alt`);
  if (r.titleLen > 65) issues.push(`${r.url}: título de ${r.titleLen} caracteres`);
  if (!r.desc) issues.push(`${r.url}: sin meta description`);
}
for (const [t, u] of Object.entries(titles)) if (u.length > 1) issues.push(`Título duplicado (${u.join(', ')}): ${t}`);
for (const u of inSitemap) if (!pages.has(u)) issues.push(`Sitemap: ${u} no existe`);
console.log(`${rows.length} páginas · ${rows.filter((r) => !/noindex/.test(r.robots)).length} indexables · ${inSitemap.size} en el sitemap`);
console.log(issues.length ? issues.join('\n') : 'Sin problemas');
