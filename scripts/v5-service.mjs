// V4 top of a service page: photo, H1 + subtitle, price, what is included and the booking form on the page itself.
// It replaces the old hero, the trust strip and the final call-to-action block (repeated buttons). Everything else
// on the page (sections, FAQ that matches the JSON-LD, internal links) is kept as it is.
// Idempotent: the new top sits between <!--pd5:top--> markers and is rebuilt on every run.
// Usage: node scripts/v5-service.mjs [slug ...]   (no argument = every page configured below)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const esc = (s) => String(s).replace(/&(?![a-z#0-9]+;)/gi, '&amp;').replace(/"/g, '&quot;');

const IMG = {
  doctor: { base: '/assets/v5/hotel-doctor-visit-los-cabos', w: 562, h: 344, sizes: [360, 562] },
  pharmacy: { base: '/assets/v5/pharmacy-delivery-bag-los-cabos', w: 562, h: 344, sizes: [360, 562] },
};

export const PAGES = {
  'home-doctor-cabo-san-lucas': {
    lang: 'en', img: IMG.doctor, alt: 'English-speaking doctor talking with a guest at a Los Cabos hotel',
    h1: 'Home Doctor in Cabo San Lucas', sub: 'English-speaking medical visits at your hotel, villa or home.',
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
    h1: 'Pharmacy Delivery in Cabo San Lucas', sub: 'We confirm stock, price and delivery time before you pay.',
    price: ['Free', 'delivery on orders over $99 USD in Los Cabos'],
    ticks: ['Nothing is charged until you approve the price', 'Prescription medicines only with a valid prescription', 'Hotels, villas, homes and the marina, every day', 'Pay by secure link or on delivery: card, USD or pesos'],
    book: { id: 'quote', h2: 'Get a pharmacy quote', service: 'pharmacy' },
    altsH: 'Need a doctor first?',
    alts: [['Hotel doctor visit', '$189', '/home-doctor-cabo-san-lucas/'], ['Video consultation', '$59', '/video-doctor-consultation-cabo/']],
  },
  'es/farmacia-a-domicilio-cabo': {
    lang: 'es', img: IMG.pharmacy, alt: 'Integrante del equipo PharmacyDoctors entregando una bolsa de farmacia a un huésped',
    h1: 'Farmacia a domicilio en Cabo San Lucas y San José del Cabo', sub: 'Confirmamos existencias, precio y hora de entrega antes de que pagues.',
    price: ['Gratis', 'el envío en pedidos de más de $99 USD en Los Cabos'],
    ticks: ['No se cobra nada hasta que apruebas el precio', 'Medicamentos con receta solo con receta válida', 'Hoteles, villas, casas y la marina, todos los días', 'Pagas con enlace seguro o al recibir: tarjeta, USD o pesos'],
    book: { id: 'quote', h2: 'Pide tu cotización de farmacia', service: 'pharmacy' },
    altsH: '¿Necesitas primero un doctor?',
    alts: [['Doctor a domicilio', '$189', '/es/doctor-a-domicilio-cabo/'], ['Videoconsulta', '$59', '/video-doctor-consultation-cabo/']],
  },
};

function picture(c, eager) {
  const set = (ext) => c.img.sizes.map((w) => `${c.img.base}-${w}.${ext} ${w}w`).join(', ');
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="(min-width:1024px) 600px, 100vw"><source type="image/webp" srcset="${set('webp')}" sizes="(min-width:1024px) 600px, 100vw"><img src="${c.img.base}-${c.img.w}.jpg" alt="${esc(c.alt)}" width="${c.img.w}" height="${c.img.h}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}></picture>`;
}
export function preloadFor(c) {
  return `<link rel="preload" as="image" type="image/avif" imagesrcset="${c.img.sizes.map((w) => `${c.img.base}-${w}.avif ${w}w`).join(', ')}" imagesizes="(min-width:1024px) 600px, 100vw" fetchpriority="high">`;
}
export function top(c) {
  const es = c.lang === 'es';
  return `<!--pd5:top-->
<section class="s5 sp5" aria-labelledby="pg-h"><div class="w5"><div class="sp5-top">
  <figure class="sp5-img">${picture(c, true)}</figure>
  <div class="sp5-head">
    <h1 id="pg-h">${c.h1}</h1>
    <p class="lead5">${c.sub}</p>
    <p class="price5"><b>${c.price[0]}${/^\$/.test(c.price[0]) ? '<small>USD</small>' : ''}</b><span>${c.price[1]}</span></p>
    <ul class="ticks5">${c.ticks.map((t) => `<li>${t}</li>`).join('')}</ul>
    <a class="b5 b5-block b5-lg sp5-go" href="#${c.book.id}" data-ev="open_booking" data-svc="${c.book.service}">${c.book.service === 'pharmacy' ? (es ? 'Pedir cotización' : 'Request a quote') : (es ? 'Reservar' : 'Book now')} <span aria-hidden="true">&darr;</span></a>
  </div>
</div></div></section>
<section class="s5 s5-alt bk5-sec" id="${c.book.id}" aria-labelledby="${c.book.id}-h"><div class="w5">
  <h2 id="${c.book.id}-h" class="bk5-h2">${c.book.h2}</h2>
  <div id="bk-app" data-service="${c.book.service}" data-embed><noscript><p>${es ? 'Activa JavaScript para reservar en línea, o escríbenos por' : 'Turn on JavaScript to book online, or message us on'} <a href="https://wa.me/526242261023">WhatsApp</a>.</p></noscript></div>
  <div class="bk5-more"><h3>${c.altsH}</h3><div class="alt5">${c.alts.map((a) => `<a href="${a[2]}">${a[0]} <b>${a[1]}</b></a>`).join('')}</div></div>
</div></section>
<!--/pd5:top-->`;
}

export function apply(s, c) {
  let out = s.replace(/\r\n/g, '\n');
  if (out.includes('<!--pd5:top-->')) {
    out = out.replace(/<!--pd5:top-->[\s\S]*?<!--\/pd5:top-->/, () => top(c));
  } else {
    const hero = /<section class="(?:hero svh|ae-hero)"[\s\S]*?<\/section>\n?/;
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
  out = out.replace('</body>', '<script src="/assets/booking.js" defer></script>\n</body>');
  if (!/<main id="main" data-service=/.test(out)) out = out.replace('<main id="main">', `<main id="main" data-service="${c.book.service}">`);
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
