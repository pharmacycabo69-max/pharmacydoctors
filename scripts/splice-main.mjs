// Replace a page's <main> with a V4 template (scripts/pages/*.html), keeping its <head>, chrome and JSON-LD.
// Optional: --preload "<link ...>" replaces the page's image preload (the LCP image of the new layout).
// Usage: node scripts/splice-main.mjs scripts/pages/home-en.html index.html [--preload '<link ...>']
import fs from 'node:fs';
const [src, dst, flag, preload] = process.argv.slice(2);
const raw = fs.readFileSync(dst, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const main = fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n').trim();
if (!/<main[\s>][\s\S]*?<\/main>/.test(s)) throw new Error('no <main> in ' + dst);
s = s.replace(/<main[\s>][\s\S]*?<\/main>/, () => main);
if (flag === '--preload') {
  s = s.replace(/<link rel="preload" as="image"[^>]*>\n?/g, '');
  if (preload) s = s.replace('</title>', `</title>\n${preload}`);
}
fs.writeFileSync(dst, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok', dst);
