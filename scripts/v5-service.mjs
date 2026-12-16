// V4 top of a service page: photo, H1 + subtitle, price, what is included and the booking form on the page itself.
// It replaces the old hero, the trust strip and the final call-to-action block (repeated buttons). Everything else
// on the page (sections, FAQ that matches the JSON-LD, internal links) is kept as it is.
// Idempotent: the new top sits between <!--pd5:top--> markers and is rebuilt on every run.
// Usage: node scripts/v5-service.mjs [slug ...]   (no argument = every page configured below)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listHtml } from './data/catalog.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const esc = (s) => String(s).replace(/&(?![a-z#0-9]+;)/gi, '&amp;').replace(/"/g, '&quot;');

const IMG = {
  doctor: { base: '/assets/v5/hotel-doctor-visit-los-cabos', w: 562, h: 344, sizes: [360, 562] },
  pharmacy: { base: '/assets/v5/pharmacy-delivery-bag-los-cabos', w: 562, h: 344, sizes: [360, 562] },
};

export const PAGES = {
  'home-doctor-cabo-san-lucas': {
    lang: 'en', img: IMG.doctor, alt: 'English-speaking doctor talking with a guest at a Los Cabos hotel',
    h1: 'Home Doctor in Cabo San Lucas', h1link: ['/airbnb-doctor-cabo/', 'Staying in an Airbnb? See access tips →'], sub: 'English-speaking medical visits at your hotel, villa or home.',
    price: ['$189', 'per visit, tax included'],
    ticks: ['Next available, or a time you choose', 'Licensed doctor with a verifiable cédula profesional', 'Itemized invoice in English for your travel insurance', 'Same price across Los Cabos, no travel fee'],
    book: { id: 'book', h2: 'Book a hotel doctor', service: 'doctor' },
    altsH: 'Other ways to see a doctor',
    alts: [['Doctor visit at our clinic', '$99', '/walk-in-clinic-cabo-san-lucas/'], ['Video consultation', '$59', '/video-doctor-consultation-cabo/']],
  },
  'es/doctor-a-domicilio-cabo': {
    lang: 'es', img: IMG.doctor, alt: 'Doctor bilingüe conversando con un huésped en un hotel de Los Cabos',
    h1: 'Doctor a domicilio en Cabo San Lucas y San José del Cabo', sub: 'Consultas médicas en español e inglés en tu hotel, villa o casa.',
    price: ['$189', 'por visita, IVA incluido'],
    ticks: ['Primera disponibilidad o la hora que elijas', 'Médico con cédula profesional verificable', 'Factura detallada en inglés para tu seguro de viaje', 'Mismo precio en todo Los Cabos, sin cargo por traslado'],
    book: { id: 'book', h2: 'Reserva un doctor a domicilio', service: 'doctor' },
    altsH: 'Otras formas de ver a un doctor',
    alts: [['Consulta en nuestra clínica', '$99', '/walk-in-clinic-cabo-san-lucas/'], ['Videoconsulta', '$59', '/video-doctor-consultation-cabo/']],
  },
  'pharmacy-delivery-cabo-san-lucas': {
    lang: 'en', img: IMG.pharmacy, alt: 'PharmacyDoctors team member handing a pharmacy bag to a guest',
    h1: 'Pharmacy Delivery in Cabo San Lucas', h1link: ['/pharmacy-delivery-cabo-hotels/', '<b>Find your hotel or villa →</b>'], sub: 'We confirm stock, price and delivery time before you pay.',
    price: ['Free', 'delivery on orders over $99 USD in Los Cabos'],
    ticks: ['Nothing is charged until you approve the price', 'Prescription medicines only with a valid prescription', 'Hotels, villas, homes and the marina, every day', 'Pay by secure link or on delivery: card, USD or pesos'],
    list: true, book: { id: 'quote', h2: 'Get a pharmacy quote', service: 'pharmacy' },
    altsH: 'Need a doctor first?',
    alts: [['Hotel doctor visit', '$189', '/home-doctor-cabo-san-lucas/'], ['Video consultation', '$59', '/video-doctor-consultation-cabo/']],
  },
  'es/farmacia-a-domicilio-cabo': {
    lang: 'es', img: IMG.pharmacy, alt: 'Integrante del equipo PharmacyDoctors entregando una bolsa de farmacia a un huésped',
    h1: 'Farmacia a domicilio en Cabo San Lucas y San José del Cabo', sub: 'Confirmamos existencias, precio y hora de entrega antes de que pagues.',
    price: ['Gratis', 'el envío en pedidos de más de $99 USD en Los Cabos'],
    ticks: ['No se cobra nada hasta que apruebas el precio', 'Medicamentos con receta solo con receta válida', 'Hoteles, villas, casas y la marina, todos los días', 'Pagas con enlace seguro o al recibir: tarjeta, USD o pesos'],
    list: true, book: { id: 'quote', h2: 'Pide tu cotización de farmacia', service: 'pharmacy' },
    altsH: '¿Necesitas primero un doctor?',
    alts: [['Doctor a domicilio', '$189', '/es/doctor-a-domicilio-cabo/'], ['Videoconsulta', '$59', '/video-doctor-consultation-cabo/']],
  },
  // ---- Other services: the H1 and lead already on the page are kept ('keep'); the photo is the page's own. ----
  'group-iv-therapy-cabo': {
    lang: 'en', keep: true, fallbackImg: ['/wp-content/uploads/real-iv/real-iv-living-room.jpg', 765, 1020, 'Group IV therapy session in a vacation rental in Cabo San Lucas'],
    price: ['$119', 'per person for 6 or more IVs at one address, tax included'],
    ticks: ['Mix any of the seven drips in one group', 'NAD+ is $279 and does not count toward the six', 'We send the right number of nurses for your group', 'Paid when you book; 100% refund if we cannot attend you'],
    book: { id: 'book', h2: 'Book a group IV visit', service: 'group' },
    altsH: 'Fewer than 6 guests?', alts: [['IV at your hotel or villa', '$159', '/iv-therapy-cabo/'], ['IV at our clinic', '$129', '/iv-therapy-cabo/']],
  },
  'es/sueros-para-grupos-cabo': {
    lang: 'es', keep: true, fallbackImg: ['/wp-content/uploads/real-iv/real-iv-living-room.jpg', 765, 1020, 'Sesión de sueros en grupo en una casa vacacional en Cabo San Lucas'],
    price: ['$119', 'por persona con 6 sueros o más en un mismo domicilio, IVA incluido'],
    ticks: ['Combina cualquiera de los siete sueros en un grupo', 'El NAD+ cuesta $279 y no cuenta para los seis', 'Enviamos las enfermeras necesarias para tu grupo', 'Se paga al reservar; reembolso del 100 % si no podemos atenderte'],
    book: { id: 'book', h2: 'Reserva sueros para tu grupo', service: 'group' },
    altsH: '¿Menos de 6 personas?', alts: [['Suero en tu hotel o villa', '$159', '/es/sueroterapia-a-domicilio-cabo/'], ['Suero en nuestra clínica', '$129', '/es/sueroterapia-a-domicilio-cabo/']],
  },
  'private-nurse-care-villa-cabo': {
    lang: 'en', keep: true, fallbackImg: ['/wp-content/uploads/real-iv/real-iv-sterile-set.jpg', 960, 1200, 'Sterile single-use set prepared by a gloved nurse'],
    price: ['Quote', 'confirmed with you before anything is charged'],
    ticks: ['Dressings, wound care, injections and monitoring', 'A single visit or a multi-day care plan', 'At your villa, hotel suite or yacht', 'Nothing is charged online'],
    book: { id: 'book', h2: 'Request a private nurse', service: 'nurse' },
    altsH: 'Need a doctor instead?', alts: [['Hotel doctor visit', '$189', '/home-doctor-cabo-san-lucas/'], ['Video consultation', '$59', '/video-doctor-consultation-cabo/']],
  },
  'senior-doctor-cabo': {
    lang: 'en', keep: true, img: 'doctor', sub: 'Unhurried doctor visits at home for older travelers and residents, in English or Spanish.',
    price: ['$189', 'per home visit, tax included'],
    ticks: ['Unhurried visits at home, hotel or villa', 'Next available, or a time you choose', 'Itemized invoice in English for your insurance', 'Same price across Los Cabos, no travel fee'],
    book: { id: 'book', h2: 'Book a home visit', service: 'doctor' },
    altsH: 'Other ways to see a doctor', alts: [['Doctor visit at our clinic', '$99', '/walk-in-clinic-cabo-san-lucas/'], ['Video consultation', '$59', '/video-doctor-consultation-cabo/']],
  },
  'x-ray-imaging-cabo-san-lucas': {
    lang: 'en', keep: true, img: 'doctor',
    price: ['Quote', 'in US dollars, in writing, before you decide'],
    ticks: ['Portable X-ray where you are staying when the study is feasible', 'Otherwise at Clínica San José, San José del Cabo', 'Results reviewed with you by our English-speaking doctors', 'Emergency? Call 911 first'],
    book: { id: 'book', h2: 'Request an X-ray quote', service: 'imaging' },
    altsH: 'See a doctor first', alts: [['Hotel doctor visit', '$189', '/home-doctor-cabo-san-lucas/'], ['Doctor visit at our clinic', '$99', '/walk-in-clinic-cabo-san-lucas/']],
  },
  'aesthetic-medicine-cabo': {
    lang: 'en', keep: true, h1: 'Aesthetic Medicine in Cabo San Lucas',
    price: ['From $170', 'USD, tax included · after an in-person evaluation'],
    ticks: ['Lip fillers $600 · upper-face Botox $550 (smaller areas from $170)', 'Facial rejuvenation from $300 · Cosmelan skin brightening $1,500', 'Evaluation first at our downtown Cabo San Lucas clinic', 'Nothing is charged online'],
    book: { id: 'book', h2: 'Book an aesthetic evaluation', service: 'aesthetic' },
    altsH: 'Also in Cabo', alts: [['Beauty Glow IV', '$159', '/beauty-glow/'], ['All prices', '→', '/prices/']],
  },
  'concierge-pharmacy-delivery-villa-hotel-los-cabos': {
    lang: 'en', keep: true, img: 'pharmacy',
    price: ['Free', 'delivery on orders over $99 USD in Los Cabos'],
    ticks: ['We confirm stock, price and delivery time before you pay', 'Prescription medicines only with a valid prescription', 'Villas, hotels and yachts, every day'],
    book: { id: 'quote', h2: 'Get a pharmacy quote', service: 'pharmacy' },
    altsH: 'Need a doctor first?', alts: [['Hotel doctor visit', '$189', '/home-doctor-cabo-san-lucas/'], ['Video consultation', '$59', '/video-doctor-consultation-cabo/']],
  },
  'medication-delivery-cabo-san-lucas': {
    lang: 'en', keep: true, img: 'pharmacy',
    price: ['Free', 'delivery on orders over $99 USD in Los Cabos'],
    ticks: ['We confirm stock, price and delivery time before you pay', 'Prescription medicines only with a valid prescription', 'Hotels, villas and homes, every day'],
    book: { id: 'quote', h2: 'Get a medication delivery quote', service: 'pharmacy' },
    altsH: 'Need a prescription?', alts: [['Hotel doctor visit', '$189', '/home-doctor-cabo-san-lucas/'], ['Video consultation', '$59', '/video-doctor-consultation-cabo/']],
  },
  'contact-lens-solution-delivery-cabo': {
    lang: 'en', keep: true, img: 'pharmacy',
    price: ['Free', 'delivery on orders over $99 USD in Los Cabos'],
    ticks: ['We confirm stock, price and delivery time before you pay', 'Hotels, villas and homes, every day'],
    book: { id: 'quote', h2: 'Get a quote', service: 'pharmacy' },
    altsH: 'Eye problem?', alts: [['Hotel doctor visit', '$189', '/home-doctor-cabo-san-lucas/'], ['Video consultation', '$59', '/video-doctor-consultation-cabo/']],
  },
  'pharmacy-delivery-la-paz': {
    lang: 'en', keep: true, img: 'pharmacy', area: 'la-paz',
    price: ['Quote', 'products plus the delivery cost for La Paz, confirmed before you pay'],
    ticks: ['We confirm coverage, stock, price and delivery time first', 'Prescription medicines only with a valid prescription', 'Nothing is charged until you approve the price'],
    book: { id: 'quote', h2: 'Get a pharmacy quote in La Paz', service: 'pharmacy' },
    altsH: 'Also in La Paz', alts: [['IV therapy, Los Cabos prices', '$159', '/iv-therapy-cabo/'], ['Video consultation', '$59', '/video-doctor-consultation-cabo/']],
  },
  'pharmacy-delivery-costa-palmas': {
    lang: 'en', keep: true, img: 'pharmacy', area: 'costa-palmas',
    price: ['Quote', 'products plus the delivery cost for your area, confirmed before you pay'],
    ticks: ['We confirm coverage, stock, price and delivery time first', 'Prescription medicines only with a valid prescription', 'Nothing is charged until you approve the price'],
    book: { id: 'quote', h2: 'Get a pharmacy quote in Costa Palmas', service: 'pharmacy' },
    altsH: 'Also in Costa Palmas', alts: [['IV therapy, Los Cabos prices', '$159', '/iv-therapy-cabo/'], ['Video consultation', '$59', '/video-doctor-consultation-cabo/']],
  },
  // Area and concierge pages: the three main services for that area instead of one form.
  'san-jose-del-cabo': { lang: 'en', keep: true, img: 'doctor', area: 'san-jose', cards: true },
  'medical-concierge-tourist-corridor-los-cabos': { lang: 'en', keep: true, img: 'doctor', area: 'corridor', cards: true },
  'medical-concierge-palmilla-los-cabos': { lang: 'en', keep: true, img: 'doctor', area: 'palmilla', cards: true },
  'private-doctor-pharmacy-concierge-pedregal-cabo': { lang: 'en', keep: true, img: 'doctor', area: 'pedregal', cards: true },
  'yacht-doctor-iv-therapy-marina-cabo-san-lucas': { lang: 'en', keep: true, img: 'doctor', area: 'cabo-san-lucas', cards: true },
  'in-suite-iv-therapy-concierge-cabo': { lang: 'en', keep: true, img: 'doctor', area: 'cabo-san-lucas', cards: true },
  'book-before-you-arrive': { lang: 'en', keep: true, img: 'doctor', cards: true },
};

function picture(c, eager) {
  if (c.plain) return `<img src="${c.plain[0]}" alt="${esc(c.plain[3])}" width="${c.plain[1]}" height="${c.plain[2]}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
  const set = (ext) => c.img.sizes.map((w) => `${c.img.base}-${w}.${ext} ${w}w`).join(', ');
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="(min-width:1024px) 600px, 100vw"><source type="image/webp" srcset="${set('webp')}" sizes="(min-width:1024px) 600px, 100vw"><img src="${c.img.base}-${c.img.w}.jpg" alt="${esc(c.alt)}" width="${c.img.w}" height="${c.img.h}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}></picture>`;
}
export function preloadFor(c) {
  if (c.plain) return `<link rel="preload" as="image" href="${c.plain[0]}" fetchpriority="high">`;
  return `<link rel="preload" as="image" type="image/avif" imagesrcset="${c.img.sizes.map((w) => `${c.img.base}-${w}.avif ${w}w`).join(', ')}" imagesizes="(min-width:1024px) 600px, 100vw" fetchpriority="high">`;
}
// Pharmacy: the main button opens WhatsApp with a prepared message (never anything the visitor typed); the form stays as the second option.
const WA_PHARMACY = {
  en: 'Hi PharmacyDoctors! I need pharmacy delivery in Los Cabos. Could you please confirm availability, the total including delivery, and the estimated delivery time?',
  es: '¡Hola, PharmacyDoctors! Necesito una entrega de farmacia en Los Cabos. ¿Me podrían confirmar disponibilidad, precio total con envío y tiempo estimado de entrega?',
};
const waPharmacy = (lang) => 'https://wa.me/526242261023?text=' + encodeURIComponent(WA_PHARMACY[lang === 'es' ? 'es' : 'en']).replace(/'/g, '%27');
const WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-wa"/></svg>';
function go(c, es) {
  if (c.book.service === 'pharmacy') return `<div class="sp5-gos"><a class="b5 b5-block b5-lg sp5-go" href="${waPharmacy(c.lang)}" target="_blank" rel="noopener" data-ev="pharmacy_whatsapp_click" data-src="pharmacy_page">${WA_SVG}${es ? 'Cotizar por WhatsApp' : 'Get a quote on WhatsApp'}</a>
    <a class="b5 b5-out b5-block sp5-go" href="#${c.book.id}" data-ev="select_service" data-svc="pharmacy">${es ? 'Enviar una lista en línea' : 'Send a list online'} <span aria-hidden="true">&darr;</span></a></div>`;
  return `<a class="b5 b5-block b5-lg sp5-go" href="#${c.book.id}" data-ev="open_booking" data-svc="${c.book.service}">${es ? 'Reservar' : 'Book now'} <span aria-hidden="true">&darr;</span></a>`;
}
function cards(c) {
  const q = c.area ? '&amp;area=' + c.area : '';
  return `<ul class="svc5 pick5">
      <li><a href="/book/?service=doctor${q}" data-ev="select_service" data-svc="doctor"><b>Hotel doctor</b><span>English-speaking doctor at your hotel, villa or yacht</span><em>$189</em></a></li>
      <li><a href="/book/?service=iv${q}" data-ev="select_service" data-svc="iv"><b>IV therapy</b><span>Choose your drip; 6 or more at one address $119 each</span><em>From $159</em></a></li>
      <li><a href="${waPharmacy('en')}" target="_blank" rel="noopener" data-ev="pharmacy_whatsapp_click" data-src="area_page"><b>Pharmacy delivery</b><span>We confirm stock and price before you pay</span><em>Quote</em></a></li>
    </ul>`;
}
export function top(c) {
  const es = c.lang === 'es';
  const head = `<section class="s5 sp5" aria-labelledby="pg-h"><div class="w5"><div class="sp5-top">
  <figure class="sp5-img">${picture(c, true)}</figure>
  <div class="sp5-head">
    <h1 id="pg-h">${c.h1}</h1>${c.h1link ? `<p><a href="${c.h1link[0]}">${c.h1link[1]}</a></p>` : ''}
    <p class="lead5">${c.sub}</p>
    ${c.price ? `<p class="price5"><b>${c.price[0]}${/^\$\d/.test(c.price[0]) ? '<small>USD</small>' : ''}</b><span>${c.price[1]}</span></p>` : ''}
    ${c.ticks ? `<ul class="ticks5">${c.ticks.map((t) => `<li>${t}</li>`).join('')}</ul>` : ''}
    ${c.cards ? cards(c) : go(c, es)}
  </div>
</div></div></section>`;
  if (c.cards) return `<!--pd5:top-->\n${head}\n<!--/pd5:top-->`;
  // V7: the pharmacy request list (scripts/data/catalog.mjs) sits between the top and the quote form it fills.
  return `<!--pd5:top-->
${head}${c.list ? '\n' + listHtml(c.lang, 'inline') : ''}
<section class="s5 s5-alt bk5-sec" id="${c.book.id}" aria-labelledby="${c.book.id}-h"><div class="w5">
  <h2 id="${c.book.id}-h" class="bk5-h2">${c.book.h2}</h2>
  <div id="bk-app" data-service="${c.book.service}"${c.area ? ` data-area="${c.area}"` : ''} data-embed><noscript><p>${es ? 'Activa JavaScript para reservar en línea, o escríbenos por' : 'Turn on JavaScript to book online, or message us on'} <a href="https://wa.me/526242261023">WhatsApp</a>.</p></noscript></div>
  <div class="bk5-more"><h3>${c.altsH}</h3><div class="alt5">${c.alts.map((x) => `<a href="${x[2]}">${x[0]} <b>${x[1]}</b></a>`).join('')}</div></div>
</div></section>
<!--/pd5:top-->`;
}

// 'keep': the H1, lead and photo already on the page (from the old hero, or from the V4 top on a re-run).
function resolve(c, s) {
  if (!c.keep) return c;
  const blk = (/<!--pd5:top-->[\s\S]*?<!--\/pd5:top-->/.exec(s) || /<section class="(?:hero svh|ae-hero|rd-hero)"[\s\S]*?<\/section>/.exec(s) || [''])[0];
  const h1 = (/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(blk) || [])[1];
  const lead = (/<p class="(?:lead|lead5)">([\s\S]*?)<\/p>/.exec(blk) || [])[1];
  if (!h1 || !(lead || c.sub)) throw new Error('keep: no h1/lead');
  const out = Object.assign({}, c, { h1: c.h1 || h1.replace(/<\/?em>/g, '').trim(), sub: c.sub || lead.trim() });
  if (c.img === 'doctor' || c.img === 'pharmacy') { out.img = IMG[c.img]; out.alt = c.img === 'doctor' ? 'English-speaking doctor talking with a guest at a Los Cabos hotel' : 'PharmacyDoctors team member handing a pharmacy bag to a guest'; return out; }
  if (c.img) return out;
  const im = /<img src="([^"]+)" alt="([^"]*)" width="(\d+)" height="(\d+)"/.exec(blk);
  out.plain = im ? [im[1], im[3], im[4], im[2]] : c.fallbackImg;
  if (!out.plain) throw new Error('keep: no image');
  return out;
}

export function apply(s, c0) {
  let out = s.replace(/\r\n/g, '\n');
  const c = resolve(c0, out);
  if (!c.book) c.book = { service: 'none' };
  if (out.includes('<!--pd5:top-->')) {
    out = out.replace(/<!--pd5:top-->[\s\S]*?<!--\/pd5:top-->/, () => top(c));
  } else {
    const hero = /<section class="(?:hero svh|ae-hero|rd-hero)"[\s\S]*?<\/section>\n?/;
    if (!hero.test(out)) throw new Error('no hero section');
    out = out.replace(hero, () => top(c) + '\n');
    out = out.replace(/<section class="(?:trust|ae-trust)"[\s\S]*?<\/section>\n?/, '');
  }
  out = out.replace(/<section class="final"[\s\S]*?<\/section>\n?/, '');
  // Crumbs in the V4 container.
  out = out.replace('<div class="wrap crumbs">', '<div class="w5 crumbs">');
  // The new LCP image.
  out = out.replace(/<link rel="preload" as="image"[^>]*>\n?/g, '');
  out = out.replace('</title>', '</title>\n' + preloadFor(c));
  // The booking form.
  out = out.replace(/<script src="\/assets\/booking\.js" defer><\/script>\n?/g, '');
  if (!c.cards) out = out.replace('</body>', '<script src="/assets/booking.js" defer></script>\n</body>');
  if (!/<main id="main" data-service=/.test(out)) out = out.replace('<main id="main">', `<main id="main" data-service="${c.cards ? 'area' : c.book.service}">`);
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const only = process.argv.slice(2);
  for (const [slug, c] of Object.entries(PAGES)) {
    if (only.length && !only.includes(slug)) continue;
    const f = path.join(ROOT, slug, 'index.html');
    const raw = fs.readFileSync(f, 'utf8');
    const out = apply(raw, c);
    fs.writeFileSync(f, raw.includes('\r\n') ? out.replace(/\n/g, '\r\n') : out);
    console.log('ok', slug);
  }
}
