// V9 growth layer (2026-12-26). Idempotent: blocks live between <!--pd9:name--> markers. Usage: node scripts/v9-growth.mjs [--check]
// Run after v5-service → v6-stays → v7-concierge → v8-sales → v8-seo.
//  1. Clinic identity: a "Cabo Walk-In Clinic" module on the pages where an in-person visit is offered (home, doctor,
//     walk-in clinic, urgent care, IV hubs, contact, about). It says who does what: PharmacyDoctors books and charges,
//     the clinic is the physical place, the doctors are named with their cédula, medicines are quoted by hand.
//     JSON-LD: the clinic's own @id (https://www.cabowalkinclinic.com/#clinic, as published on cabowalkinclinic.com)
//     and the in-clinic Service with provider = clinic, broker = PharmacyDoctors.
//  2. assets/v9.js on every page: clinic-module clicks, visits referred by AI assistants and by cabowalkinclinic.com
//     (source host only; never symptoms, medicines or personal data).
//  3. Related care: a short list of links between the pages of one intent cluster (EN and ES), before the footer.
//  4. Copy: "reachable 24/7" → requests are taken 24/7 (care times are confirmed by the team).
// No URL, title, H1, canonical or hreflang changes (the 28-day measurement window runs to 5 Jan 2027).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const SITE = 'https://www.pharmacydoctors.com';

// ---------- verified clinic data (cabowalkinclinic.com JSON-LD and its master data, read 2026-12-26) ----------
export const CLINIC = {
  id: 'https://www.cabowalkinclinic.com/#clinic',
  name: 'Cabo Walk-In Clinic',
  url: 'https://www.cabowalkinclinic.com/',
  street: 'Francisco I. Madero S/N, Centro',
  postal: '23450',
  between: { en: 'between Vicente Guerrero and Miguel Hidalgo', es: 'entre Vicente Guerrero y Miguel Hidalgo' },
  phone: '+52 624 226 1023',
  tel: '+526242261023',
  geo: [22.8827602, -109.9133287],
  hours: 'Mo-Su 09:00-23:00',
  map: 'https://www.google.com/maps/search/?api=1&query=Cabo+Walk-In+Clinic&query_place_id=ChIJJxfywoZLr4YR04qw_ptwW-A',
  doctors: [
    { name: 'Dr. Kevin González Adame', cedula: '14796516' },
    { name: 'Dra. Myriam Aisse Palacios Alarcón', cedula: '11664989', backup: true },
  ],
};
const P = { clinic: 99, ivClinic: 129, iv: 159, group: 119, doctor: 189 };
const utm = (slug) => `?utm_source=pharmacydoctors&utm_medium=referral&utm_campaign=clinic_module&utm_content=${encodeURIComponent(slug || 'home')}`;

const T = {
  en: {
    kick: 'Our clinic',
    h: 'In person: Cabo Walk-In Clinic, downtown Cabo San Lucas',
    lead: {
      doctor: `Prefer to come to us? The doctor visit at the clinic ($${P.clinic}) takes place at Cabo Walk-In Clinic, where our doctors see patients. PharmacyDoctors takes your booking and payment; the clinic’s doctor sees you.`,
      iv: `IV drips at the clinic ($${P.ivClinic} each) are given at Cabo Walk-In Clinic in downtown Cabo San Lucas. At your hotel, villa or yacht a nurse comes to you instead ($${P.iv}; $${P.group} each for 6 or more).`,
      general: `Clinic visits booked here take place at Cabo Walk-In Clinic in downtown Cabo San Lucas, where our doctors see patients. House calls, IV at your hotel and pharmacy delivery are booked here at PharmacyDoctors.`,
    },
    dl: (c) => [
      ['Address', `${c.street}, ${c.postal} Cabo San Lucas, B.C.S. (${c.between.en})`],
      ['Hours', '9 AM–11 PM, every day. Requests by WhatsApp 24/7; the team confirms the time with you.'],
      ['At the clinic', `Doctor visit $${P.clinic} · IV drip $${P.ivClinic} · X-ray on request, with a written quote (USD, tax included)`],
      ['Phone and WhatsApp', `<a href="tel:${c.tel}">${c.phone}</a>`],
      ['Doctors', c.doctors.map((d) => `${d.name} (cédula ${d.cedula}${d.backup ? ', when available' : ''})`).join(' · ')],
    ],
    whoH: 'Who does what',
    who: [
      ['PharmacyDoctors', 'books and charges your visit, sends a doctor or nurse to your hotel or villa, and quotes pharmacy delivery.'],
      ['Cabo Walk-In Clinic', 'is the physical clinic, for walk-in and booked visits.'],
      ['Medicines', 'are quoted by our team and confirmed by hand before you pay. Prescription medicines need a valid prescription.'],
    ],
    book: { doctor: [`Book a clinic visit · $${P.clinic}`, '/book/?service=clinic'], iv: [`Book an IV at the clinic · $${P.ivClinic}`, '/book/?service=iv&amp;where=clinic'], general: [`Book a clinic visit · $${P.clinic}`, '/book/?service=clinic'] },
    dir: 'Directions',
    site: 'cabowalkinclinic.com',
    more: [['Clinic services', 'walk-in-clinic-doctor-cabo-san-lucas/'], ['Clinic team', 'about/']],
    svc: { doctor: 'Doctor visit at Cabo Walk-In Clinic', iv: 'IV drip at Cabo Walk-In Clinic' },
  },
  es: {
    kick: 'Nuestra clínica',
    h: 'En persona: Cabo Walk-In Clinic, centro de Cabo San Lucas',
    lead: {
      doctor: `¿Prefieres venir? La consulta en clínica ($${P.clinic}) es en Cabo Walk-In Clinic, donde atienden nuestros doctores. PharmacyDoctors recibe tu reserva y el pago; te atiende el médico de la clínica.`,
      iv: `Los sueros en clínica ($${P.ivClinic} c/u) se aplican en Cabo Walk-In Clinic, en el centro de Cabo San Lucas. En tu hotel, villa o yate la enfermera va contigo ($${P.iv}; $${P.group} c/u con 6 o más).`,
      general: `Las consultas en clínica que reservas aquí son en Cabo Walk-In Clinic, en el centro de Cabo San Lucas, donde atienden nuestros doctores. El doctor a domicilio, los sueros en tu hotel y la farmacia a domicilio se reservan aquí, en PharmacyDoctors.`,
    },
    dl: (c) => [
      ['Dirección', `${c.street}, ${c.postal} Cabo San Lucas, B.C.S. (${c.between.es})`],
      ['Horario', 'De 9:00 a 23:00, todos los días. Solicitudes por WhatsApp 24/7; el equipo te confirma la hora.'],
      ['En la clínica', `Consulta $${P.clinic} · Suero $${P.ivClinic} · Rayos X a solicitud, con cotización por escrito (USD, IVA incluido)`],
      ['Teléfono y WhatsApp', `<a href="tel:${c.tel}">${c.phone}</a>`],
      ['Médicos', c.doctors.map((d) => `${d.name} (cédula ${d.cedula}${d.backup ? ', según disponibilidad' : ''})`).join(' · ')],
    ],
    whoH: 'Quién hace qué',
    who: [
      ['PharmacyDoctors', 'recibe y cobra tu reserva, envía al doctor o la enfermera a tu hotel o villa y cotiza la farmacia a domicilio.'],
      ['Cabo Walk-In Clinic', 'es la clínica física, para consultas sin cita o reservadas.'],
      ['Medicamentos', 'los cotiza nuestro equipo y se confirman a mano antes de pagar. Los de receta requieren receta válida.'],
    ],
    book: { doctor: [`Reservar consulta en clínica · $${P.clinic}`, '/es/reservar/?service=clinic'], iv: [`Reservar suero en clínica · $${P.ivClinic}`, '/es/reservar/?service=iv&amp;where=clinic'], general: [`Reservar consulta en clínica · $${P.clinic}`, '/es/reservar/?service=clinic'] },
    dir: 'Cómo llegar',
    site: 'cabowalkinclinic.com',
    more: [['Servicios de la clínica', 'es/'], ['Equipo de la clínica', 'about/']],
    svc: { doctor: 'Consulta en Cabo Walk-In Clinic', iv: 'Suero en Cabo Walk-In Clinic' },
  },
};

// page → language, variant, anchor (the module goes right before it)
export const CLINIC_PAGES = [
  ['index.html', 'en', 'general', '<section class="s5" aria-labelledby="team-h">'],
  ['es/index.html', 'es', 'general', '<section class="s5" aria-labelledby="team-h">'],
  ['home-doctor-cabo-san-lucas/index.html', 'en', 'doctor', '<section class="sec team-sec" aria-labelledby="team-h">'],
  ['es/doctor-a-domicilio-cabo/index.html', 'es', 'doctor', '<section class="sec team-sec" aria-labelledby="team-h">'],
  ['walk-in-clinic-cabo-san-lucas/index.html', 'en', 'doctor', '<section class="sec svc-sec" aria-labelledby="svc-h">'],
  ['urgent-care-cabo-san-lucas/index.html', 'en', 'doctor', '<section class="sec svc-sec" aria-labelledby="svc-h">'],
  ['iv-therapy-cabo/index.html', 'en', 'iv', '<section class="sec" aria-labelledby="ivp-h">'],
  ['es/sueroterapia-a-domicilio-cabo/index.html', 'es', 'iv', '<section class="sec" aria-labelledby="ivp-h">'],
  ['contact/index.html', 'en', 'general', '<section class="sec" aria-labelledby="rv-h">'],
  ['about-us/index.html', 'en', 'general', '<section class="sec team-sec" aria-labelledby="team-h">'],
];

const esc = (s) => String(s).replace(/&(?![a-z#0-9]+;)/gi, '&amp;');
function clinicLd(lang, variant, slug) {
  const c = CLINIC;
  const clinic = {
    '@type': ['MedicalClinic', 'LocalBusiness'], '@id': c.id, name: c.name, url: c.url, telephone: c.tel, hasMap: c.map,
    address: { '@type': 'PostalAddress', streetAddress: c.street, postalCode: c.postal, addressLocality: 'Cabo San Lucas', addressRegion: 'Baja California Sur', addressCountry: 'MX' },
    geo: { '@type': 'GeoCoordinates', latitude: c.geo[0], longitude: c.geo[1] },
    openingHours: c.hours,
  };
  const iv = variant === 'iv';
  const page = `${SITE}/${slug ? slug + '/' : ''}`;
  const service = {
    '@type': 'Service', '@id': `${page}#clinic-service`, name: T[lang].svc[iv ? 'iv' : 'doctor'],
    serviceType: iv ? 'IV therapy' : 'Walk-in doctor consultation',
    provider: { '@id': c.id }, broker: { '@id': `${SITE}/#business` }, areaServed: 'Cabo San Lucas',
    offers: { '@type': 'Offer', price: String(iv ? P.ivClinic : P.clinic), priceCurrency: 'USD', url: page },
  };
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [clinic, service] })}</script>`;
}

function clinicModule(lang, variant, slug) {
  const t = T[lang];
  const [bookLabel, bookHref] = t.book[variant];
  const u = utm(slug);
  return `<section class="s5 pd9-cwc" id="clinic" aria-labelledby="cwc-h"><div class="w5">
<p class="pd9-kick">${t.kick}</p>
<h2 id="cwc-h">${t.h}</h2>
<p class="pd9-lead">${esc(t.lead[variant])}</p>
<div class="pd9-grid">
<dl class="pd9-dl">${t.dl(CLINIC).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
<div class="pd9-who"><h3>${t.whoH}</h3><ul>${t.who.map(([k, v]) => `<li><b>${k}</b> ${v}</li>`).join('')}</ul></div>
</div>
<p class="pd9-act"><a class="b5" href="${bookHref}" data-pd9="book">${bookLabel}</a> <a class="b5 b5-out" href="${CLINIC.map}" target="_blank" rel="noopener" data-pd9="directions">${t.dir}</a> <a class="b5 b5-out" href="${CLINIC.url}${u}" target="_blank" rel="noopener" data-pd9="site">${t.site} &rarr;</a></p>
<p class="pd9-more">${t.more.map(([k, p]) => `<a href="${CLINIC.url}${p}${u}" target="_blank" rel="noopener" data-pd9="site">${k}</a>`).join(' · ')}</p>
${clinicLd(lang, variant, slug)}
</div></section>`;
}

// ---------- related care: one page per intent, linked from the pages that share the visitor ----------
// [href, English label, Spanish label]
const L = {
  iv: ['/iv-therapy-cabo/', 'Mobile IV therapy in Cabo', 'Sueroterapia a domicilio'],
  ivEs: ['/es/sueroterapia-a-domicilio-cabo/', 'Sueroterapia (español)', 'Sueroterapia a domicilio'],
  hang: ['/hangover-rescue/', 'Hangover IV', 'Suero para la resaca'],
  group: ['/group-iv-therapy-cabo/', 'Group IV, $119 each for 6+', 'Sueros para grupos (en inglés)'],
  groupEs: ['/es/sueros-para-grupos-cabo/', 'Grupos (español)', 'Sueros para grupos, $119 c/u'],
  bach: ['/cabo-bachelorette-party-iv-therapy/', 'Bachelorette party IV plan', 'Despedida de soltera'],
  bachelor: ['/cabo-bachelor-party-iv-doctor-plan/', 'Bachelor party IV and doctor plan', 'Despedida de soltero'],
  wed: ['/cabo-destination-wedding-iv-wellness-plan/', 'Destination wedding IV plan', 'Bodas'],
  nad: ['/nad-plus-iv-therapy-cabo/', 'NAD+ IV (doctor’s assessment first)', 'NAD+ (valoración médica primero)'],
  hydr: ['/rapid-hydration/', 'Rapid Hydration IV', 'Hidratación rápida'],
  cost: ['/iv-therapy-cabo-cost/', 'IV therapy prices', 'Precios de sueros'],
  doc: ['/home-doctor-cabo-san-lucas/', 'Doctor at your hotel, $189', 'Doctor a domicilio (en inglés)'],
  docEs: ['/es/doctor-a-domicilio-cabo/', 'Médico a domicilio (español)', 'Doctor a domicilio, $189'],
  walk: ['/walk-in-clinic-cabo-san-lucas/', 'Walk-in clinic, $99', 'Clínica sin cita (en inglés)'],
  urgent: ['/urgent-care-cabo-san-lucas/', 'Urgent care in Cabo', 'Atención urgente (en inglés)'],
  video: ['/video-doctor-consultation-cabo/', 'Video doctor, $59', 'Videoconsulta (en inglés)'],
  xray: ['/x-ray-imaging-cabo-san-lucas/', 'Mobile X-ray (quote)', 'Rayos X portátil (en inglés)'],
  sjd: ['/san-jose-del-cabo/', 'San José del Cabo', 'San José del Cabo (en inglés)'],
  pharm: ['/pharmacy-delivery-cabo-san-lucas/', 'Pharmacy delivery', 'Farmacia a domicilio (en inglés)'],
  pharmEs: ['/es/farmacia-a-domicilio-cabo/', 'Farmacia a domicilio (español)', 'Farmacia a domicilio'],
  meds: ['/medication-delivery-cabo-san-lucas/', 'Medication delivery to your hotel', 'Entrega de medicamentos'],
  refill: ['/prescription-refill-cabo-san-lucas/', 'Prescription refill', 'Resurtir una receta'],
  shop: ['/tienda/', 'Full pharmacy catalog', 'Catálogo completo de farmacia'],
  sick: ['/sick-in-cabo-what-to-do/', 'Sick in Cabo: what to do', 'Enfermo en Cabo: qué hacer'],
  airbnb: ['/airbnb-doctor-cabo/', 'Doctor for Airbnb and villas', 'Doctor para Airbnb y villas'],
  dcost: ['/doctor-house-call-cost-cabo/', 'House call prices', 'Precio del doctor a domicilio'],
  esHome: ['/es/', 'Inicio en español', 'Inicio'],
};
export const RELATED = {
  'iv-therapy-cabo': ['en', [L.hang, L.group, L.bach, L.nad, L.walk, L.sjd, L.cost, L.ivEs]],
  'hangover-rescue': ['en', [L.iv, L.hydr, L.group, L.bachelor, L.bach, L.doc]],
  'group-iv-therapy-cabo': ['en', [L.bach, L.bachelor, L.wed, L.nad, L.hang, L.groupEs]],
  'nad-plus-iv-therapy-cabo': ['en', [L.iv, L.group, L.doc, L.walk]],
  'cabo-bachelorette-party-iv-therapy': ['en', [L.group, L.hang, L.iv, L.nad, L.doc]],
  'home-doctor-cabo-san-lucas': ['en', [L.urgent, L.walk, L.video, L.xray, L.sjd, L.airbnb, L.dcost, L.pharm, L.docEs]],
  'walk-in-clinic-cabo-san-lucas': ['en', [L.urgent, L.doc, L.video, L.iv, L.xray, L.pharm]],
  'urgent-care-cabo-san-lucas': ['en', [L.walk, L.doc, L.video, L.xray, L.sick, L.pharm]],
  'video-doctor-consultation-cabo': ['en', [L.doc, L.walk, L.urgent, L.refill, L.pharm]],
  'x-ray-imaging-cabo-san-lucas': ['en', [L.doc, L.walk, L.urgent]],
  'san-jose-del-cabo': ['en', [L.doc, L.iv, L.group, L.pharm, L.walk, L.xray]],
  'pharmacy-delivery-cabo-san-lucas': ['en', [L.shop, L.meds, L.refill, L.doc, L.sjd, L.pharmEs]],
  'es/doctor-a-domicilio-cabo': ['es', [L.pharmEs, L.ivEs, L.groupEs, L.walk, L.urgent, L.esHome]],
  'es/farmacia-a-domicilio-cabo': ['es', [L.shop, L.docEs, L.ivEs, L.pharm, L.esHome]],
  'es/sueroterapia-a-domicilio-cabo': ['es', [L.groupEs, L.docEs, L.pharmEs, L.nad, L.esHome]],
  'es/sueros-para-grupos-cabo': ['es', [L.ivEs, L.group, L.docEs, L.pharmEs, L.esHome]],
};
function relatedBlock(lang, links) {
  const h = lang === 'es' ? 'También en Los Cabos' : 'Related care in Los Cabos';
  return `<nav class="s5 pd9-rel" aria-label="${h}"><div class="w5"><h2 class="pd9-rel-h">${h}</h2><ul>${links.map(([href, en, es]) => `<li><a href="${href}">${lang === 'es' ? es : en}</a></li>`).join('')}</ul></div></nav>`;
}

// ---------- helpers (pages keep their own line endings) ----------
function put(html, name, block, anchor, file) {
  const re = new RegExp(`<!--pd9:${name}-->[\\s\\S]*?<!--/pd9:${name}-->\\n`);
  const b = `<!--pd9:${name}-->\n${block}\n<!--/pd9:${name}-->\n`;
  if (re.test(html)) return html.replace(re, () => b);
  if (html.split(anchor).length !== 2) throw new Error(`${file}: anchor for ${name} not found exactly once: ${anchor.slice(0, 70)}`);
  return html.replace(anchor, () => b + anchor);
}
const pages = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['.git', '.claude', 'node_modules', 'docs', 'scripts', 'tests', 'api', 'assets', 'wp-content', 'wp-includes'].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html' || (d === ROOT && e.name === '404.html')) pages.push(path.relative(ROOT, p).replace(/\\/g, '/'));
  }
})(ROOT);

const COPY = [
  ['Pharmacy &amp; Doctors is reachable 24/7 across', 'Pharmacy &amp; Doctors takes requests 24/7 across'],
  ['We hold and are reachable 24/7, including weekends', 'We hold and take requests 24/7, including weekends'],
];

let changed = 0;
const clinicMap = new Map(CLINIC_PAGES.map((r) => [r[0], r]));
for (const f of pages) {
  const raw = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  const before = s;
  const slug = f === 'index.html' ? '' : f.replace(/\/?index\.html$/, '');
  const row = clinicMap.get(f);
  if (row) s = put(s, 'clinic', clinicModule(row[1], row[2], slug), row[3], f);
  if (RELATED[slug]) s = put(s, 'rel', relatedBlock(RELATED[slug][0], RELATED[slug][1]), '<!--pd5:footer-->', f);
  for (const [a, b] of COPY) s = s.split(a).join(b);
  if (s.includes('</body>')) s = put(s, 'js', '<script src="/assets/v9.js" defer></script>', '</body>', f);
  if (s !== before) {
    changed++;
    if (check) console.log('would change', f);
    else fs.writeFileSync(path.join(ROOT, f), crlf ? s.replace(/\n/g, '\r\n') : s);
  }
}
console.log(`${pages.length} pages, ${changed} ${check ? 'pending' : 'updated'}; clinic module on ${CLINIC_PAGES.length}`);
if (check && changed) process.exit(1);
