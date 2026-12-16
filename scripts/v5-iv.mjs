// V4 IV catalog (/iv-therapy-cabo/ and /es/sueroterapia-a-domicilio-cabo/): hero with the H1, Hotel or villa / Clinic /
// Groups 6+ selector that changes prices without reloading (assets/site.js), filters by need and a 2-4 column grid.
// Replaces the old hero, menu, trust strip and final call-to-action; keeps the notes under the menu and every other section.
// Idempotent (markers <!--pd5:iv-->). Usage: node scripts/v5-iv.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// The catalog: seven standard drips (mixable in a group) and NAD+ (assessment first, never in the group rate).
// No Jet Lag, Muscle Recovery, Glutathione or Total Wellness products: they have no protocol or price of their own.
const DRIPS = [
  { id: 'rapid-hydration', name: 'Rapid Hydration', goal: 'hydration flight', en: 'Fluids and electrolytes after sun, heat or travel.', es: 'Líquidos y electrolitos tras sol, calor o viaje.' },
  { id: 'hangover-rescue', name: 'Hangover Rescue', goal: 'night hydration', en: 'Fluids and vitamins for the morning after.', es: 'Líquidos y vitaminas para la mañana siguiente.' },
  { id: 'myers-cocktail', name: 'Myers Cocktail', goal: 'wellness energy', en: 'The classic vitamin and mineral drip.', es: 'El suero clásico de vitaminas y minerales.' },
  { id: 'immunity-armor', name: 'Immunity Armor', goal: 'wellness', en: 'Vitamin C and zinc for run-down travel days.', es: 'Vitamina C y zinc para días de desgaste.' },
  { id: 'energy-b12', name: 'Energy & B12', goal: 'energy flight', en: 'B12 and B-complex after a long flight.', es: 'B12 y complejo B tras un vuelo largo.' },
  { id: 'performance-recovery', name: 'Performance & Recovery', goal: 'sport', en: 'Muscle and athletic recovery after golf or training.', es: 'Recuperación muscular tras golf o ejercicio.' },
  { id: 'beauty-glow', name: 'Beauty Glow', goal: 'beauty', en: 'Our drip with glutathione and vitamin C.', es: 'Nuestro suero con glutatión y vitamina C.' },
  { id: 'nad-plus', name: 'NAD+', goal: 'wellness energy', nad: true, en: 'Doctor’s assessment first. Not charged at booking.', es: 'Valoración médica primero. No se cobra al reservar.' },
];
const FILTERS = [
  ['all', 'All', 'Todos'], ['hydration', 'Hydration', 'Hidratación'], ['night', 'After a night out', 'Después de una fiesta'],
  ['flight', 'After a flight', 'Después de un vuelo'], ['energy', 'Energy', 'Energía'], ['sport', 'Muscle recovery', 'Recuperación muscular'],
  ['beauty', 'Beauty', 'Belleza'], ['wellness', 'Wellness', 'Bienestar'],
];
const PAGES = {
  'iv-therapy-cabo': {
    lang: 'en', book: '/book/', h1: 'IV Therapy in Cabo San Lucas', sub: 'Mobile IV drips at your hotel, villa or clinic in Los Cabos.',
    alt: 'Nurse preparing an IV for guests at a villa overlooking the Arch of Cabo San Lucas (illustrative image)',
  },
  'es/sueroterapia-a-domicilio-cabo': {
    lang: 'es', book: '/es/reservar/', h1: 'Sueroterapia en Cabo San Lucas', sub: 'Sueros a domicilio en tu hotel o villa, o en nuestra clínica en Los Cabos.',
    alt: 'Enfermera preparando un suero para huéspedes en una villa con vista al Arco de Cabo San Lucas (imagen ilustrativa)',
  },
};

function block(c, keep) {
  const es = c.lang === 'es', t = (en, sp) => (es ? sp : en);
  const card = (d) => {
    const door = d.nad ? 279 : 159, clinic = d.nad ? 279 : 129, group = d.nad ? 279 : 119;
    const href = d.nad ? '/nad-plus-iv-therapy-cabo/' : `/${d.id}/`;
    return `    <li class="ivc5" data-goal="${d.goal}" data-id="${d.id}">
      <a href="${href}" tabindex="-1" aria-hidden="true"><picture><source type="image/webp" srcset="/assets/iv/${d.id}-iv-pharmacydoctors.webp"><img src="/assets/iv/${d.id}-iv-pharmacydoctors.jpg" alt="" width="640" height="640" loading="lazy" decoding="async"></picture></a>
      <div class="ivc5-t">
        <h3><a href="${href}">${d.name.replace('&', '&amp;')} IV</a></h3>
        <p class="ln">${es ? d.es : d.en}</p>
        <p class="pr" data-door="${door}" data-clinic="${clinic}" data-group="${group}"${d.nad ? ' data-nad' : ''}><b>$${door}</b> <small>${t('USD · hotel or villa', 'USD · hotel o villa')}</small></p>
        <a class="b5" href="${c.book}?drip=${d.id}&amp;where=door" data-ev="select_service" data-svc="iv" data-drip="${d.id}" aria-label="${(d.nad ? t('Request NAD+ IV', 'Solicitar suero NAD+') : t('Book ', 'Reservar ') + d.name.replace('&', '&amp;') + ' IV')}">${d.nad ? t('Request', 'Solicitar') : t('Book', 'Reservar')}</a>
        <a class="lk5" href="${href}">${t('Details', 'Detalles')}<span class="sr5"> ${t('about', 'de')} ${d.name.replace('&', '&amp;')} IV</span></a>
      </div>
    </li>`;
  };
  return `<!--pd5:iv-->
<section class="ivh5" aria-labelledby="hub-h"><picture><source type="image/webp" media="(min-width:800px)" srcset="/assets/iv/hero-1600.webp"><source type="image/webp" srcset="/assets/iv/hero-800.webp"><img src="/assets/iv/hero-800.jpg" alt="${c.alt}" width="800" height="560" fetchpriority="high" decoding="async"></picture>
  <div class="ivh5-in"><h1 id="hub-h">${c.h1}</h1><p>${c.sub}</p></div>
</section>
<section class="s5 ivx5" id="iv-menu" aria-labelledby="menu-h"><div class="w5">
  ${c.lang === 'en' ? `<h2 id="menu-h">Mobile IV drips in Cabo</h2><a class="b5" href="/book/?service=iv">Mix drips &amp; see your total →</a>` : `<h2 id="menu-h" class="sr5">Elige tu suero</h2>`}
  <div class="seg5" role="group" aria-label="${t('Where and how many', 'Dónde y cuántos')}" data-cat>
    <button type="button" data-w="door" aria-pressed="true">${t('Hotel or villa', 'Hotel o villa')}<small>$159</small></button>
    <button type="button" data-w="clinic" aria-pressed="false">${t('Clinic', 'Clínica')}<small>$129</small></button>
    <button type="button" data-w="group" aria-pressed="false">${t('Groups 6+', 'Grupos 6+')}<small>${t('$119 each', '$119 c/u')}</small></button>
  </div>
  <p class="note5 seg5-note" data-note="group" hidden>${t('6 or more IVs at one hotel, villa or yacht: $119 per person, tax included. Mix any of the seven drips; NAD+ is $279 and does not count toward the six.', '6 sueros o más en un mismo hotel, villa o yate: $119 por persona, IVA incluido. Combina cualquiera de los siete sueros; el NAD+ cuesta $279 y no cuenta para los seis.')} <a class="lk5" href="${es ? '/es/sueros-para-grupos-cabo/' : '/group-iv-therapy-cabo/'}">${t('Group IV therapy', 'Sueros para grupos')}</a></p>
  <p class="note5 seg5-note" data-note="clinic" hidden>${t('At our downtown Cabo San Lucas clinic, open 9 AM–11 PM.', 'En nuestra clínica del centro de Cabo San Lucas, abierta de 9:00 a 23:00.')}</p>
  <div class="flt5" role="group" aria-label="${t('Filter by need', 'Filtrar por necesidad')}">
${FILTERS.map((f, i) => `    <button type="button" data-f="${f[0]}" aria-pressed="${i === 0}">${es ? f[2] : f[1]}</button>`).join('\n')}
  </div>
  <p class="count5" aria-live="polite" data-count>${t('8 IV drips', '8 sueros')}</p>
  <ul class="ivg5" data-no-bar>
${DRIPS.map(card).join('\n')}
  </ul>
  <p class="fine5" style="margin-top:16px">${t('Prices in USD per session, tax included. The hotel or villa price includes the nurse visit. Some photos are illustrative.', 'Precios en USD por sesión, IVA incluido. El precio en hotel o villa incluye la visita de la enfermera. Algunas fotos son ilustrativas.')}</p>
${keep}
</div></section>
<!--/pd5:iv-->`;
}

for (const [slug, c] of Object.entries(PAGES)) {
  const f = path.join(ROOT, slug, 'index.html');
  const raw = fs.readFileSync(f, 'utf8');
  let s = raw.replace(/\r\n/g, '\n');
  let keep;
  if (s.includes('<!--pd5:iv-->')) {
    keep = (/<!--pd5:keep-->[\s\S]*?<!--\/pd5:keep-->/.exec(s) || [''])[0];
    s = s.replace(/<!--pd5:iv-->[\s\S]*?<!--\/pd5:iv-->/, () => block(c, keep));
  } else {
    const menu = /<section class="sec ivx" id="iv-menu"[\s\S]*?\n<\/section>\n/.exec(s);
    if (!menu) throw new Error('no menu in ' + slug);
    const parts = [...menu[0].matchAll(/<p class="iv-links">[\s\S]*?<\/p>|<div class="iv-know">(?:<div>[\s\S]*?<\/div>){3}<\/div>|<p class="med-sup">[\s\S]*?<\/p>/g)].map((m) => m[0]);
    keep = `<!--pd5:keep-->\n<div class="ivkeep5">\n${parts.join('\n')}\n</div>\n<!--/pd5:keep-->`;
    s = s.replace(/<section class="cat-hero"[\s\S]*?<\/section>\n/, '');
    s = s.replace(menu[0], () => block(c, keep) + '\n');
    s = s.replace(/<section class="trust"[\s\S]*?<\/section>\n?/, '');
    s = s.replace(/<section class="final"[\s\S]*?<\/section>\n?/, '');
  }
  if (!/<main id="main" data-service=/.test(s)) s = s.replace('<main id="main">', '<main id="main" data-service="iv">');
  fs.writeFileSync(f, raw.includes('\r\n') ? s.replace(/\n/g, '\r\n') : s);
  console.log('ok', slug);
}
