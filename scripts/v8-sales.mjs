// V8 sales and answer layer. Idempotent (markers <!--pd8:…-->). Usage: node scripts/v8-sales.mjs
//  - "Quick facts" under the hero of the doctor, IV and pharmacy hubs (EN/ES): the answer first, then price, area,
//    timing, who, payment. Search engines and AI assistants quote this kind of block; guests decide faster with it.
//    The doctor and IV hubs also get the "Staying at…" line (assets/v7.js), so the hotel follows the guest.
//  - "Which IV is right for me?" on the IV hubs: one situation → one drip → book.
//  - The business entity (#business JSON-LD) gets sameAs and hasMap only for profiles the owner controls. Empty since
//    2026-12-26: the "Pharmacy Doctors" Maps listing (cid 4439939351210564756) is managed by another account (audits of
//    18 dic) and the Facebook page is unconfirmed, so both are removed until the owner confirms them.
//  - llms.txt (a plain summary for AI assistants) and robots.txt rules for AI search crawlers.
// Prices come from scripts/data/catalog.mjs and the published price list; no new claims.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATS, ITEMS } from './data/catalog.mjs';


const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://www.pharmacydoctors.com';
export const SAME_AS = []; // add a profile here only once the owner confirms the account is theirs
export const HAS_MAP = '';
const P = { doctor: 189, clinic: 99, video: 59, iv: 159, ivClinic: 129, group: 119, groupMin: 6, nad: 279, free: 99 };
const AREAS_EN = 'Cabo San Lucas, Pedregal, the Tourist Corridor, Palmilla, San José del Cabo and Puerto Los Cabos';
const AREAS_ES = 'Cabo San Lucas, Pedregal, el Corredor Turístico, Palmilla, San José del Cabo y Puerto Los Cabos';

// Pages keep their line endings (some are CRLF); blocks are built with \n and converted on write.
const EOL = new Map();
const read = (f) => { const raw = fs.readFileSync(path.join(ROOT, f), 'utf8'); EOL.set(f, raw.includes('\r\n')); return raw.replace(/\r\n/g, '\n'); };
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), EOL.get(f) ? s.replace(/\n/g, '\r\n') : s);
function put(html, name, block, after) {
  const re = new RegExp(`<!--pd8:${name}-->[\\s\\S]*?<!--/pd8:${name}-->\\n?`);
  const b = `<!--pd8:${name}-->\n${block}\n<!--/pd8:${name}-->\n`;
  if (re.test(html)) return html.replace(re, b);
  const i = html.indexOf(after);
  if (i < 0) throw new Error(`anchor not found: ${after}`);
  return html.slice(0, i + after.length) + '\n' + b + html.slice(i + after.length);
}

// ---------- quick facts ----------
const FACTS = {
  doctor: {
    en: {
      h: 'Hotel doctor in Cabo: quick facts',
      ans: `An English-speaking doctor visits your hotel, villa, Airbnb or yacht in ${AREAS_EN} for $${P.doctor} USD, tax included. A visit at our downtown Cabo San Lucas clinic is $${P.clinic}, and a video consultation is $${P.video}.`,
      dl: [['Price', `$${P.doctor} at your hotel or villa · $${P.clinic} at the clinic · $${P.video} by video (USD, tax included)`], ['Where', AREAS_EN], ['When', 'Clinic 9 AM–11 PM daily. Requests by WhatsApp 24/7; the team confirms the visit time with you.'], ['Who', 'Licensed Mexican doctors (cédula profesional) who speak English and Spanish'], ['Payment', 'Paid online when you book, by card through secure Stripe checkout. Itemized invoice in English for your insurer.'], ['Emergency', 'If a life is at risk, call 911 first.']],
    },
    es: {
      h: 'Doctor a domicilio en Cabo: datos rápidos',
      ans: `Un doctor que habla inglés y español va a tu hotel, villa, Airbnb o yate en ${AREAS_ES} por $${P.doctor} USD, IVA incluido. La consulta en nuestra clínica del centro de Cabo San Lucas cuesta $${P.clinic} y la videoconsulta $${P.video}.`,
      dl: [['Precio', `$${P.doctor} en tu hotel o villa · $${P.clinic} en la clínica · $${P.video} por video (USD, IVA incluido)`], ['Dónde', AREAS_ES], ['Cuándo', 'Clínica de 9:00 a 23:00 todos los días. Solicitudes por WhatsApp 24/7; el equipo te confirma el horario.'], ['Quién', 'Médicos mexicanos con cédula profesional, en inglés y español'], ['Pago', 'Se paga en línea al reservar, con tarjeta, por Stripe. Factura detallada en inglés para tu aseguradora.'], ['Emergencia', 'Si hay riesgo para la vida, llama primero al 911.']],
    },
  },
  iv: {
    en: {
      h: 'Mobile IV therapy in Cabo: quick facts',
      ans: `A licensed nurse brings your IV drip to your hotel, villa or yacht in Los Cabos. Seven drips cost $${P.iv} USD at your door, $${P.ivClinic} at our downtown clinic, or $${P.group} each for ${P.groupMin} or more at one address. NAD+ is $${P.nad} after a doctor’s assessment. Prices include tax.`,
      dl: [['Price', `$${P.iv} at your door · $${P.ivClinic} at the clinic · $${P.group} each for ${P.groupMin}+ (USD, tax included)`], ['Time', 'About 45 to 60 minutes from setup to finish'], ['Who', 'A licensed nurse, who checks the drip suits you before starting'], ['Where', AREAS_EN], ['Payment', `Paid online when you book. NAD+ ($${P.nad}) is charged only after the doctor’s assessment.`], ['Groups', `${P.groupMin}+ IVs at one address: $${P.group} each; guests can mix drips`]],
    },
    es: {
      h: 'Sueroterapia a domicilio en Cabo: datos rápidos',
      ans: `Una enfermera titulada lleva tu suero a tu hotel, villa o yate en Los Cabos. Siete sueros cuestan $${P.iv} USD a domicilio, $${P.ivClinic} en nuestra clínica del centro o $${P.group} c/u con ${P.groupMin} o más en un mismo domicilio. El NAD+ cuesta $${P.nad}, después de una valoración médica. Precios con IVA.`,
      dl: [['Precio', `$${P.iv} a domicilio · $${P.ivClinic} en la clínica · $${P.group} c/u con ${P.groupMin}+ (USD, IVA incluido)`], ['Duración', 'Entre 45 y 60 minutos, de la preparación al final'], ['Quién', 'Una enfermera titulada, que confirma que el suero es adecuado para ti antes de empezar'], ['Dónde', AREAS_ES], ['Pago', `Se paga en línea al reservar. El NAD+ ($${P.nad}) se cobra solo después de la valoración médica.`], ['Grupos', `${P.groupMin}+ sueros en un domicilio: $${P.group} c/u; se pueden combinar`]],
    },
  },
  pharmacy: {
    en: {
      h: 'Pharmacy delivery in Cabo: quick facts',
      ans: `Send your list and we deliver over-the-counter products, and prescription medicines with a valid prescription, to your hotel, villa or Airbnb in ${AREAS_EN}. We confirm the exact product, the price and the delivery time before you pay. Delivery is free on orders over $${P.free} USD.`,
      dl: [['How', 'Build your list below or send it by WhatsApp; we quote first'], ['Price', `Quoted per order in USD; free delivery on orders over $${P.free}`], ['Prescriptions', 'Prescription medicines need a valid prescription. We never substitute a brand or strength without asking you.'], ['Where', AREAS_EN], ['Payment', 'Nothing is charged online. You pay once you approve the quote.'], ['Requests', 'WhatsApp 24/7; our team confirms the delivery time']],
    },
    es: {
      h: 'Farmacia a domicilio en Cabo: datos rápidos',
      ans: `Envía tu lista y llevamos productos de venta libre, y medicamentos con receta válida, a tu hotel, villa o Airbnb en ${AREAS_ES}. Confirmamos el producto exacto, el precio y la hora de entrega antes de que pagues. El envío es gratis en pedidos de más de $${P.free} USD.`,
      dl: [['Cómo', 'Arma tu lista aquí abajo o mándala por WhatsApp; primero cotizamos'], ['Precio', `Se cotiza cada pedido en USD; envío gratis en pedidos de más de $${P.free}`], ['Recetas', 'Los medicamentos con receta requieren receta válida. Nunca cambiamos marca ni concentración sin preguntarte.'], ['Dónde', AREAS_ES], ['Pago', 'No se cobra nada en línea. Pagas cuando apruebas la cotización.'], ['Solicitudes', 'WhatsApp 24/7; el equipo te confirma la hora de entrega']],
    },
  },
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function factsHtml(kind, lang, stay) {
  const f = FACTS[kind][lang];
  return `<section class="s5 pd8-facts" aria-labelledby="facts-h"><div class="w5">
<h2 id="facts-h">${esc(f.h)}</h2>
<p class="pd8-ans">${esc(f.ans)}</p>
<dl>${f.dl.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
${stay ? '<div class="pd7-stay" data-pd7-stay></div>' : ''}
</div></section>`;
}

// ---------- which IV ----------
const PICK = [
  ['hangover-rescue', 'Hangover Rescue', 'After a night out', 'Después de una fiesta', 'Fluids and vitamins for the morning after.', 'Líquidos y vitaminas para la mañana siguiente.'],
  ['energy-b12', 'Energy & B12', 'Long flight or jet lag', 'Vuelo largo o jet lag', 'B12 and B-complex after a long flight.', 'B12 y complejo B tras un vuelo largo.'],
  ['rapid-hydration', 'Rapid Hydration', 'Too much sun or heat', 'Mucho sol o calor', 'Fluids and electrolytes after sun, heat or travel.', 'Líquidos y electrolitos tras sol, calor o viaje.'],
  ['immunity-armor', 'Immunity Armor', 'Feeling run-down', 'Te sientes con bajas defensas', 'Vitamin C and zinc for run-down travel days.', 'Vitamina C y zinc para días de desgaste.'],
  ['performance-recovery', 'Performance & Recovery', 'Golf, surf or a workout', 'Golf, surf o ejercicio', 'Muscle and athletic recovery after golf or training.', 'Recuperación muscular tras golf o ejercicio.'],
  ['beauty-glow', 'Beauty Glow', 'Glow for a wedding or event', 'Lucir bien en una boda o evento', 'Our drip with glutathione and vitamin C.', 'Nuestro suero con glutatión y vitamina C.'],
  ['myers-cocktail', 'Myers Cocktail', 'The classic all-rounder', 'El clásico para todo', 'The classic vitamin and mineral drip.', 'El suero clásico de vitaminas y minerales.'],
];
function pickHtml(lang) {
  const es = lang === 'es', t = (en, sp) => (es ? sp : en), book = es ? '/es/reservar/' : '/book/';
  const li = PICK.map(([id, name, qen, qes, den, des]) => `<li><span class="q">${esc(t(qen, qes))}</span><span class="n"><a href="/${id}/">${esc(name)} IV</a></span><span class="p">${esc(t(den, des))} $${P.iv} ${t('at your door', 'a domicilio')} · $${P.ivClinic} ${t('clinic', 'clínica')}</span><a class="b5" href="${book}?drip=${id}&amp;where=door" data-ev="select_service" data-svc="iv" data-drip="${id}">${t('Book', 'Reservar')}<span class="sr5"> ${esc(name)} IV</span></a></li>`).join('\n');
  return `<section class="s5 pd8-pick" id="which-iv" aria-labelledby="pick-h"><div class="w5">
<h2 id="pick-h">${t('Which IV is right for me?', '¿Qué suero me conviene?')}</h2>
<p>${t('Pick your situation. The nurse confirms the drip suits you before starting.', 'Elige tu situación. La enfermera confirma que el suero es adecuado para ti antes de empezar.')}</p>
<ul>
${li}
</ul>
<div class="pd8-row"><button type="button" class="b5 b5-ghost" data-sofia>${t('Not sure? Ask Sofía', '¿Dudas? Pregunta a Sofía')}</button><a class="lk5" href="${es ? '/es/sueros-para-grupos-cabo/' : '/group-iv-therapy-cabo/'}">${t(`${P.groupMin} or more people? $${P.group} each →`, `¿${P.groupMin} personas o más? $${P.group} c/u →`)}</a></div>
<p class="fine5">${t('IV therapy is not a treatment for medical emergencies. In an emergency, call 911.', 'La sueroterapia no es un tratamiento para emergencias. En una emergencia, llama al 911.')}</p>
</div></section>`;
}

// ---------- pages ----------
const HUBS = [
  ['home-doctor-cabo-san-lucas/index.html', 'doctor', 'en', '<!--/pd5:top-->', true],
  ['es/doctor-a-domicilio-cabo/index.html', 'doctor', 'es', '<!--/pd5:top-->', true],
  ['pharmacy-delivery-cabo-san-lucas/index.html', 'pharmacy', 'en', '<!--/pd5:top-->', false],
  ['es/farmacia-a-domicilio-cabo/index.html', 'pharmacy', 'es', '<!--/pd5:top-->', false],
  ['iv-therapy-cabo/index.html', 'iv', 'en', '<!--/pd5:iv-->', true],
  ['es/sueroterapia-a-domicilio-cabo/index.html', 'iv', 'es', '<!--/pd5:iv-->', true],
];
const JS = '<script src="/assets/v7.js" defer></script>';
for (const [f, kind, lang, anchor, stay] of HUBS) {
  let h = read(f);
  h = put(h, 'facts', factsHtml(kind, lang, stay), anchor);
  if (kind === 'iv') h = put(h, 'pick', pickHtml(lang), '<!--/pd8:facts-->');
  if (stay && !h.includes('<!--pd7:js-->')) h = put(h, 'js', JS, '<!--/pd5:bar-->');
  write(f, h);
}

// ---------- entity ----------
let ent = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['.git', '.claude', 'node_modules', 'docs', 'scripts', 'tests', 'api', 'assets', 'wp-content', 'wp-includes'].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (e.name !== 'index.html') continue;
    let s = fs.readFileSync(p, 'utf8');
    let changed = false;
    s = s.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (m, body) => {
      let j; try { j = JSON.parse(body); } catch { return m; }
      let hit = false;
      (function visit(o) {
        if (Array.isArray(o)) { o.forEach(visit); return; }
        if (!o || typeof o !== 'object') return;
        if (o['@id'] === `${SITE}/#business` && o.name) {
          // main's own address link stays; only a Maps listing the owner does not control is removed.
          const mapOk = (u) => !u || !/4439939351210564756|[?&]cid=/.test(u);
          const same = JSON.stringify(o.sameAs || []) === JSON.stringify(SAME_AS) && (HAS_MAP ? o.hasMap === HAS_MAP : mapOk(o.hasMap));
          if (!same) {
            hit = true;
            if (SAME_AS.length) o.sameAs = SAME_AS; else delete o.sameAs;
            if (HAS_MAP) o.hasMap = HAS_MAP; else if (!mapOk(o.hasMap)) delete o.hasMap;
          }
        }
        for (const k of Object.keys(o)) if (k !== 'sameAs') visit(o[k]);
      })(j);
      if (!hit) return m;
      changed = true;
      return `<script type="application/ld+json">${JSON.stringify(j)}</script>`;
    });
    if (changed) { fs.writeFileSync(p, s); ent++; }
  }
})(ROOT);

// ---------- llms.txt ----------
const llms = `# PharmacyDoctors (Los Cabos, Mexico)

> English-speaking doctors, mobile IV therapy and pharmacy delivery for visitors and residents in Los Cabos, Baja California Sur, Mexico. Visits at hotels, villas, Airbnbs and yachts in ${AREAS_EN}, and at Cabo Walk-In Clinic, our clinic in downtown Cabo San Lucas (Francisco I. Madero S/N, Centro, 23450, between Vicente Guerrero and Miguel Hidalgo). All prices in USD, tax included.

## Prices (USD, tax included)
- Doctor at your hotel, villa or yacht: $${P.doctor}
- Doctor visit at the downtown Cabo San Lucas clinic: $${P.clinic}
- Video consultation: $${P.video}
- IV drips (Rapid Hydration, Hangover Rescue, Myers Cocktail, Immunity Armor, Energy & B12, Performance & Recovery, Beauty Glow): $${P.iv} at your door, $${P.ivClinic} at the clinic, $${P.group} each for ${P.groupMin} or more at one address
- NAD+ IV: $${P.nad}, after a doctor's assessment; not part of the group rate
- Pharmacy delivery: quoted per order; free delivery on orders over $${P.free}. Prescription medicines need a valid prescription.
- Pharmacy catalog: the site's full catalog shows reference prices; stock, the total and the delivery time are confirmed by the team before anything is paid.

## Facts
- Clinic: Cabo Walk-In Clinic (https://www.cabowalkinclinic.com/), same owner, open 9 AM–11 PM daily; walk-in doctor visits $${P.clinic}, IV drips $${P.ivClinic}.
- Who does what: PharmacyDoctors takes requests and coordinates visits at hotels, villas and yachts; visits at the clinic take place at Cabo Walk-In Clinic.
- Not offered: ultrasound, CT or MRI (only portable X-rays).
- Clinic hours: 9 AM–11 PM daily. Requests by WhatsApp 24/7; the team confirms the visit time.
- Doctor visits and IV drips are paid online when booking (card, Stripe). Pharmacy orders are quoted first and nothing is charged online.
- Licensed Mexican doctors (cédula profesional) and licensed nurses, English and Spanish.
- In a life-threatening emergency, call 911.
- Phone and WhatsApp: +52 624 318 6477. Emergencies and complaints: +52 624 226 1023.

## Main pages
- [Home](${SITE}/)
- [Hotel and home doctor in Cabo San Lucas](${SITE}/home-doctor-cabo-san-lucas/)
- [Mobile IV therapy in Cabo](${SITE}/iv-therapy-cabo/)
- [Pharmacy delivery in Cabo San Lucas](${SITE}/pharmacy-delivery-cabo-san-lucas/)
- [Pharmacy delivery to Los Cabos hotels](${SITE}/pharmacy-delivery-cabo-hotels/)
- [San José del Cabo](${SITE}/san-jose-del-cabo/)
- [Walk-in clinic in Cabo San Lucas](${SITE}/walk-in-clinic-cabo-san-lucas/)
- [Urgent care in Cabo San Lucas](${SITE}/urgent-care-cabo-san-lucas/)
- [NAD+ IV therapy](${SITE}/nad-plus-iv-therapy-cabo/)
- [All prices](${SITE}/prices/)
- [Group IV therapy](${SITE}/group-iv-therapy-cabo/)
- [Video doctor consultation](${SITE}/video-doctor-consultation-cabo/)
- [Book online](${SITE}/book/)

## En español
- [Inicio](${SITE}/es/)
- [Doctor a domicilio en Cabo](${SITE}/es/doctor-a-domicilio-cabo/)
- [Sueroterapia a domicilio](${SITE}/es/sueroterapia-a-domicilio-cabo/)
- [Farmacia a domicilio](${SITE}/es/farmacia-a-domicilio-cabo/)

## Optional
- [Health guides for travelers](${SITE}/category/blog/)
- [Refund policy](${SITE}/refund-policy/)
`;
write('llms.txt', llms);

// ---------- robots.txt ----------
const BOTS = ['OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User', 'Applebot', 'Bingbot', 'DuckAssistBot'];
let rb = read('robots.txt');
const ai = `# pd8:ai — search crawlers and user-request fetchers of AI assistants may read the public pages.\n# Googlebot and training crawlers (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot) follow the general group above.\n${BOTS.map((b) => `User-agent: ${b}`).join('\n')}\nAllow: /\nDisallow: /wp-admin/\nDisallow: /partners/\nDisallow: /api/\nDisallow: /tienda/\n# /pd8:ai`;
rb = rb.replace(/# Search crawlers of AI assistants may read the public pages\.\r?\nUser-agent: OAI-SearchBot\r?\nAllow: \/\r?\nDisallow: \/partners\/\r?\nDisallow: \/api\/\r?\n\r?\n/, '');
if (/# pd8:ai[\s\S]*?# \/pd8:ai/.test(rb)) rb = rb.replace(/# pd8:ai[\s\S]*?# \/pd8:ai/, ai);
else rb = rb.replace(/\nSitemap:/, `\n${ai}\n\nSitemap:`);
write('robots.txt', rb);

// The V8 catalog API (api/catalog.mjs + a copy of the request list) was removed on 2026-12-26: the owner chose the
// central inventory (/tienda/, Pharmacy Inventory Core) as the only product source.

console.log(`facts on ${HUBS.length} hubs, IV picker on 2, entity on ${ent} pages, llms.txt ${llms.length} bytes, robots: ${BOTS.length} AI crawlers`);
