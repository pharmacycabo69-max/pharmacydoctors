// V4: the booking form inside the two service pages that are written as articles (video $59, clinic $99).
// The article text, H1 and JSON-LD stay as they are; the form sits right after the article header.
// Idempotent: between <!--pd5:book--> markers.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = {
  'video-doctor-consultation-cabo': { service: 'video', h2: 'Request a video consultation', price: ['$59', 'USD, tax included · the doctor confirms a time with you'] },
  'walk-in-clinic-cabo-san-lucas': { service: 'clinic', h2: 'Book a visit at our clinic', price: ['$99', 'USD, tax included · downtown Cabo San Lucas, 9 AM–11 PM'] },
};
const block = (c) => `<!--pd5:book-->
<section class="art-book5" id="book" aria-labelledby="book-h">
  <h2 id="book-h" class="bk5-h2">${c.h2}</h2>
  <p class="bk5-lead">${c.price[0]} USD, ${c.price[1].replace(/^USD, /, '')}</p>
  <div id="bk-app" data-service="${c.service}" data-embed><noscript><p>Turn on JavaScript to book online, or message us on <a href="https://wa.me/526242261023">WhatsApp</a>.</p></noscript></div>
</section>
<!--/pd5:book-->`;

for (const [slug, c] of Object.entries(PAGES)) {
  const f = path.join(ROOT, slug, 'index.html');
  const raw = fs.readFileSync(f, 'utf8');
  let s = raw.replace(/\r\n/g, '\n');
  if (s.includes('<!--pd5:book-->')) s = s.replace(/<!--pd5:book-->[\s\S]*?<!--\/pd5:book-->/, () => block(c));
  else {
    const i = s.indexOf('</header>', s.indexOf('<header class="art-head">'));
    if (i < 0) throw new Error('no art-head in ' + slug);
    s = s.slice(0, i + 9) + '\n' + block(c) + s.slice(i + 9);
  }
  s = s.replace(/<script src="\/assets\/booking\.js" defer><\/script>\n?/g, '');
  s = s.replace('</body>', '<script src="/assets/booking.js" defer></script>\n</body>');
  if (!/<main id="main" data-service=/.test(s)) s = s.replace('<main id="main">', `<main id="main" data-service="${c.service}">`);
  fs.writeFileSync(f, raw.includes('\r\n') ? s.replace(/\n/g, '\r\n') : s);
  console.log('ok', slug);
}
