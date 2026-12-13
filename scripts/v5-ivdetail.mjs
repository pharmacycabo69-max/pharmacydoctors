// V4 top of each IV page (same URLs): back to the catalog, photo, the same H1, Hotel or villa / Clinic with prices,
// guests, live total (group rate from 6 at one address, NAD+ apart) and Book with the choice carried to the form.
// Replaces the old .fx hero, the trust strip, the final call-to-action and the floating .fx-bar; keeps the rest.
// Idempotent (markers <!--pd5:fx-->). Usage: node scripts/v5-ivdetail.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SLUGS = ['rapid-hydration', 'hangover-rescue', 'myers-cocktail', 'immunity-armor', 'energy-b12', 'performance-recovery', 'beauty-glow', 'nad-plus-iv-therapy-cabo'];

function top(o) {
  const nad = o.id === 'nad-plus';
  const name = o.name;
  return `<!--pd5:fx-->
<section class="s5 fx5" data-no-bar aria-labelledby="iv-h" data-id="${o.id}" data-door="${nad ? 279 : 159}" data-clinic="${nad ? 279 : 129}"${nad ? ' data-nad' : ''}><div class="w5">
  <a class="back5" href="/iv-therapy-cabo/">All IV drips</a>
  <div class="sp5-top">
    <figure class="sp5-img">${o.picture}</figure>
    <div class="sp5-head">
      <h1 id="iv-h">${o.h1}</h1>
      <p class="lead5">${o.lead}</p>
      <fieldset class="bk5-rg loc5"><legend>Where would you like it?</legend>
        <label class="bk5-ro on"><input type="radio" name="fx-where" value="door" checked><span><b>Hotel, villa or yacht</b><small>A licensed nurse comes to you</small></span><em>$${nad ? 279 : 159}</em></label>
        <label class="bk5-ro"><input type="radio" name="fx-where" value="clinic"><span><b>Our downtown clinic</b><small>Cabo San Lucas, 9 AM&ndash;11 PM</small></span><em>$${nad ? 279 : 129}</em></label>
      </fieldset>
      <div class="qty5"><span id="fx-g">Guests</span><div class="stp5" role="group" aria-labelledby="fx-g"><button type="button" data-step="-1" aria-label="One guest fewer" disabled>&minus;</button><output aria-live="polite">1</output><button type="button" data-step="1" aria-label="One guest more">+</button></div></div>
      ${nad ? '<p class="note5">NAD+ is $279 per session, tax included. Our doctor reviews your health first, so <b>nothing is charged when you book</b>. It does not count toward the group rate.</p>' : '<p class="note5" data-group-note>6 or more IVs at one hotel, villa or yacht: <b>$119 each</b>. Guests can mix any of the seven drips. <a class="lk5" href="/group-iv-therapy-cabo/">Group IV therapy</a></p>'}
      <p class="tot5"><span>Total</span> <b data-total>$${nad ? 279 : 159} USD</b> <small>tax included</small></p>
      <a class="b5 b5-block b5-lg" data-book href="/book/?drip=${o.id}&amp;where=door&amp;qty=1" data-ev="select_service" data-svc="iv" data-drip="${o.id}">${nad ? 'Request NAD+ IV' : 'Book ' + name}</a>
      <ul class="facts5">
        <li><b>Duration</b><span>${nad ? 'Set by the doctor after your assessment' : 'About 45&ndash;60 minutes once the nurse is with you'}</span></li>
        <li><b>Health check</b><span>${nad ? 'A doctor reviews your health before it is confirmed' : 'The nurse asks about your symptoms, medicines and conditions first'}</span></li>
        <li><b>Coverage</b><span>Cabo San Lucas, Pedregal, the Tourist Corridor, Palmilla, San Jos&eacute; del Cabo and Puerto Los Cabos</span></li>
      </ul>
    </div>
  </div>
  ${o.medsup}
</div></section>
<!--/pd5:fx-->`;
}

for (const slug of SLUGS) {
  const f = path.join(ROOT, slug, 'index.html');
  const raw = fs.readFileSync(f, 'utf8');
  let s = raw.replace(/\r\n/g, '\n');
  const cur = /<!--pd5:fx-->[\s\S]*?<!--\/pd5:fx-->/.exec(s) || /<section class="fx"[\s\S]*?\n<\/div><\/section>/.exec(s);
  if (!cur) throw new Error('no hero in ' + slug);
  const h = cur[0];
  const pick = (re) => { const m = re.exec(h); if (!m) throw new Error(re + ' in ' + slug); return m[1]; };
  const o = {
    id: pick(/data-id="([^"]+)"/),
    h1: pick(/<h1 id="iv-h">([\s\S]*?)<\/h1>/),
    lead: pick(/<p class="(?:fx-lead|lead5)">([\s\S]*?)<\/p>/),
    picture: pick(/<figure class="(?:fx-img|sp5-img)">([\s\S]*?)<\/figure>/),
    medsup: (/<p class="med-sup">[\s\S]*?<\/p>/.exec(h) || [''])[0],
  };
  o.name = o.h1.replace(/<span>[\s\S]*$/, '').trim();
  s = s.replace(h, () => top(o));
  s = s.replace(/<section class="trust"[\s\S]*?<\/section>\n?/, '');
  s = s.replace(/<section class="final"[\s\S]*?<\/section>\n?/, '');
  s = s.replace(/<div class="fx-bar"[\s\S]*?<\/div>\n?/, '');
  if (!/<main id="main" data-service=/.test(s)) s = s.replace('<main id="main">', `<main id="main" data-service="iv_${o.id}">`);
  fs.writeFileSync(f, raw.includes('\r\n') ? s.replace(/\n/g, '\r\n') : s);
  console.log('ok', slug, '|', o.name);
}
