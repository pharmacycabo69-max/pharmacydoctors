// V4 site chrome (2026-12-12): header, drawer menu, footer, mobile action bar and Sofia launcher on every page.
// Idempotent: the blocks it writes sit between <!--pd5:...--> markers and are rewritten on each run.
// Usage: node scripts/v5-chrome.mjs [file ...]   (no files = every page of the site, plus the blog template)
// All menu links are plain HTML links, so crawlers and screen readers see them without JavaScript.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const WA = '526243186477';
const TEL = '+526243186477';

const I = {
  steth: '<path d="M6 3v6a5 5 0 0010 0V3M11 14v2a5 5 0 0010 0v-2"/><circle cx="21" cy="12" r="2"/>',
  drip: '<rect x="7" y="2.5" width="10" height="12" rx="3"/><path d="M12 14.5V19M10 21.5h4M9.5 7h5M9.5 10h5"/>',
  bag: '<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2M12 11v6M9 14h6"/>',
  laptop: '<rect x="4" y="4" width="16" height="11" rx="2"/><path d="M2 19h20"/>',
  heart: '<path d="M12 20.5S3.5 15.3 3.5 9.2A4.7 4.7 0 0112 6.6a4.7 4.7 0 018.5 2.6c0 6.1-8.5 11.3-8.5 11.3z"/>',
  shield: '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.5"/>',
  chat: '<path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1121 12z"/>',
  tel: '<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6M15 14.3c3 .1 6 2 6 5.7"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17M9 14.5l2 2 4-4"/>',
  clinic: '<rect x="3" y="6" width="18" height="15" rx="2.5"/><path d="M9 6V4h6v2M12 10v7M8.5 13.5h7"/>',
};
const svg = (k, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${I[k]}</svg>`;
const WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 01-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 01-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.88 9.88 0 019.88 9.89c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0012.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 005.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41"/></svg>';
const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><defs><linearGradient id="pd5lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22c55e"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs><rect width="64" height="64" rx="17" fill="url(#pd5lg)"/><path d="M25.5 13h13v12.5H51v13H38.5V51h-13V38.5H13v-13h12.5z" fill="#fff"/><path d="M32 23.5c3.6 4.3 5.5 7.2 5.5 9.6a5.5 5.5 0 0 1-11 0c0-2.4 1.9-5.3 5.5-9.6z" fill="#0f766e"/></svg>';

// Menu: the brief's categories. Every URL exists in the site (checked by scripts/seo-inventory.mjs).
const MENU = {
  en: [
    ['steth', 'Doctors', [['Hotel & home doctor', '/home-doctor-cabo-san-lucas/', '$189'], ['Airbnb & villa doctor', '/airbnb-doctor-cabo/'], ['Walk-in clinic', '/walk-in-clinic-cabo-san-lucas/', '$99'], ['Urgent care', '/urgent-care-cabo-san-lucas/'], ['Sick at your resort', '/sick-at-resort-cabo-hotel-doctor/'], ['Senior care', '/senior-doctor-cabo/'], ['House call cost', '/doctor-house-call-cost-cabo/']]],
    ['drip', 'IV Therapy', [['View all IV drips', '/iv-therapy-cabo/'], ['Rapid Hydration', '/rapid-hydration/'], ['Hangover Rescue', '/hangover-rescue/'], ['Myers Cocktail', '/myers-cocktail/'], ['Energy & B12', '/energy-b12/'], ['Immunity Armor', '/immunity-armor/'], ['Beauty Glow', '/beauty-glow/'], ['Performance & Recovery', '/performance-recovery/'], ['NAD+', '/nad-plus-iv-therapy-cabo/'], ['In-suite IV at your hotel', '/in-suite-iv-therapy-concierge-cabo/'], ['Group IV visits', '/group-iv-therapy-cabo/'], ['Bachelorette IV', '/cabo-bachelorette-party-iv-therapy/'], ['IV prices', '/iv-therapy-cabo-cost/']]],
    ['bag', 'Pharmacy Delivery', [['Get a pharmacy quote', '/pharmacy-delivery-cabo-san-lucas/'], ['Medication delivery', '/medication-delivery-cabo-san-lucas/'], ['Villa & hotel concierge pharmacy', '/concierge-pharmacy-delivery-villa-hotel-los-cabos/'], ['Prescription refill', '/prescription-refill-cabo-san-lucas/'], ['Pharmacies in Cabo San Lucas', '/pharmacies-in-cabo-san-lucas/'], ['La Paz', '/pharmacy-delivery-la-paz/'], ['Costa Palmas', '/pharmacy-delivery-costa-palmas/'], ['Todos Santos & Cerritos', '/pharmacy-delivery-todos-santos-cerritos/']]],
    ['laptop', 'Video Visit', [['Video consultation', '/video-doctor-consultation-cabo/', '$59']]],
    ['heart', 'More Care', [['Private nurse', '/private-nurse-care-villa-cabo/'], ['Portable X-ray', '/x-ray-imaging-cabo-san-lucas/'], ['Aesthetic medicine', '/aesthetic-medicine-cabo/'], ['Yacht & marina care', '/yacht-doctor-iv-therapy-marina-cabo-san-lucas/'], ['Book before you arrive', '/book-before-you-arrive/'], ['Health guides', '/category/blog/']]],
    ['shield', 'Prices & Insurance', [['All prices', '/prices/'], ['Travel insurance', '/travel-insurance-doctor-cabo/'], ['US health insurance', '/us-health-insurance-cabo/'], ['Refund policy', '/refund-policy/']]],
    ['pin', 'Areas We Serve', [['Find your hotel', '/pharmacy-delivery-cabo-hotels/'], ['Marina & yachts', '/yacht-doctor-iv-therapy-marina-cabo-san-lucas/'], ['Pedregal', '/private-doctor-pharmacy-concierge-pedregal-cabo/'], ['Tourist Corridor', '/medical-concierge-tourist-corridor-los-cabos/'], ['Palmilla', '/medical-concierge-palmilla-los-cabos/'], ['San José del Cabo', '/san-jose-del-cabo/']]],
    ['info', 'About Us', '/about-us/'],
    ['chat', 'Contact', '/contact/'],
  ],
  es: [
    ['steth', 'Doctores', [['Doctor a domicilio y en hotel', '/es/doctor-a-domicilio-cabo/', '$189'], ['Consulta en clínica', '/walk-in-clinic-cabo-san-lucas/', '$99'], ['Atención urgente', '/urgent-care-cabo-san-lucas/'], ['Enfermo en tu resort', '/sick-at-resort-cabo-hotel-doctor/'], ['Adultos mayores', '/senior-doctor-cabo/'], ['Costo de la visita', '/doctor-house-call-cost-cabo/']]],
    ['drip', 'Sueroterapia', [['Ver todos los sueros', '/es/sueroterapia-a-domicilio-cabo/'], ['Rapid Hydration', '/rapid-hydration/'], ['Hangover Rescue', '/hangover-rescue/'], ['Myers Cocktail', '/myers-cocktail/'], ['Energy & B12', '/energy-b12/'], ['Immunity Armor', '/immunity-armor/'], ['Beauty Glow', '/beauty-glow/'], ['Performance & Recovery', '/performance-recovery/'], ['NAD+', '/nad-plus-iv-therapy-cabo/'], ['Sueros para grupos', '/es/sueros-para-grupos-cabo/'], ['Despedida de soltera', '/cabo-bachelorette-party-iv-therapy/'], ['Precios de sueros', '/iv-therapy-cabo-cost/']]],
    ['bag', 'Farmacia a domicilio', [['Pedir cotización de farmacia', '/es/farmacia-a-domicilio-cabo/'], ['Entrega de medicamentos', '/medication-delivery-cabo-san-lucas/'], ['Farmacia para villas y hoteles', '/concierge-pharmacy-delivery-villa-hotel-los-cabos/'], ['Resurtir receta', '/prescription-refill-cabo-san-lucas/'], ['Farmacias en Cabo San Lucas', '/pharmacies-in-cabo-san-lucas/'], ['La Paz', '/pharmacy-delivery-la-paz/'], ['Costa Palmas', '/pharmacy-delivery-costa-palmas/']]],
    ['laptop', 'Videoconsulta', [['Consulta por video', '/video-doctor-consultation-cabo/', '$59']]],
    ['heart', 'Más servicios', [['Enfermera privada', '/private-nurse-care-villa-cabo/'], ['Rayos X portátil', '/x-ray-imaging-cabo-san-lucas/'], ['Medicina estética', '/aesthetic-medicine-cabo/'], ['Yates y marina', '/yacht-doctor-iv-therapy-marina-cabo-san-lucas/'], ['Reserva antes de llegar', '/book-before-you-arrive/'], ['Guías de salud', '/category/blog/']]],
    ['shield', 'Precios y seguros', [['Todos los precios', '/prices/'], ['Seguro de viaje', '/travel-insurance-doctor-cabo/'], ['Seguro médico de EE. UU.', '/us-health-insurance-cabo/'], ['Política de reembolso', '/refund-policy/']]],
    ['pin', 'Zonas', [['Hoteles de Cabo San Lucas', '/in-suite-iv-therapy-concierge-cabo/'], ['Marina y yates', '/yacht-doctor-iv-therapy-marina-cabo-san-lucas/'], ['Pedregal', '/private-doctor-pharmacy-concierge-pedregal-cabo/'], ['Corredor Turístico', '/medical-concierge-tourist-corridor-los-cabos/'], ['Palmilla', '/medical-concierge-palmilla-los-cabos/'], ['San José del Cabo', '/san-jose-del-cabo/']]],
    ['info', 'Nosotros', '/about-us/'],
    ['chat', 'Contacto', '/contact/'],
  ],
};
const TXT = {
  en: { home: '/', tag: 'LOS CABOS · MEDICAL CARE', homeLabel: 'PharmacyDoctors home', nav: [['Hotel Doctor', '/home-doctor-cabo-san-lucas/'], ['IV Therapy', '/iv-therapy-cabo/'], ['Pharmacy Delivery', '/pharmacy-delivery-cabo-san-lucas/']], more: 'More Care', open: 'Open menu', close: 'Close menu', explore: 'Explore care', call: 'Call', langLabel: 'Ver en español', lang: 'ES', langCode: 'es', main: 'Main', menu: 'Menu', waText: "Hi! I'd like to book a service in Cabo.", ask: 'Ask Sofía', book: 'Book Now', bookAria: 'Book Now: choose a service and time', bookPath: '/book/', actions: 'Book, call or message us', emergency: 'In a life-threatening emergency, call 911.', foot: 'English-speaking doctors, IV therapy and pharmacy delivery for visitors and residents in Los Cabos.', addr: 'Francisco I. Madero, Centro, 23450 Cabo San Lucas, B.C.S., Mexico · Get directions', hours: ['Clinic 9 AM–11 PM', 'WhatsApp requests 24/7'], fcols: [['IV Therapy', 1], ['Doctors & care', [0, 3, 4]], ['Pharmacy', 2], ['Areas', 6]], company: ['Company', [['About us', '/about-us/'], ['All prices', '/prices/'], ['Contact', '/contact/'], ['Health guides', '/category/blog/'], ['Terms of service', '/terms-of-service/'], ['Privacy policy', '/privacy-policy/'], ['Refund policy', '/refund-policy/'], ['Cookie policy', '/cookie-policy/']]] },
  es: { home: '/es/', tag: 'LOS CABOS · ATENCIÓN MÉDICA', homeLabel: 'Inicio de PharmacyDoctors', nav: [['Doctor a domicilio', '/es/doctor-a-domicilio-cabo/'], ['Sueroterapia', '/es/sueroterapia-a-domicilio-cabo/'], ['Farmacia', '/es/farmacia-a-domicilio-cabo/']], more: 'Más servicios', open: 'Abrir menú', close: 'Cerrar menú', explore: 'Explora servicios', call: 'Llamar', langLabel: 'View in English', lang: 'EN', langCode: 'en', main: 'Principal', menu: 'Menú', waText: '¡Hola! Quiero reservar un servicio en Cabo.', ask: 'Pregunta a Sofía', book: 'Reservar', bookAria: 'Reservar: elige servicio y horario', bookPath: '/es/reservar/', actions: 'Reserva, llámanos o escríbenos', emergency: 'En una emergencia que ponga en riesgo la vida, llama al 911.', foot: 'Doctores bilingües, sueroterapia y farmacia a domicilio para visitantes y residentes de Los Cabos.', addr: 'Francisco I. Madero, Centro, 23450 Cabo San Lucas, B.C.S., México · Cómo llegar', hours: ['Clínica 9:00–23:00', 'Solicitudes por WhatsApp 24/7'], fcols: [['Sueroterapia', 1], ['Doctores y cuidados', [0, 3, 4]], ['Farmacia', 2], ['Zonas', 6]], company: ['Empresa', [['Nosotros', '/about-us/'], ['Precios', '/prices/'], ['Contacto', '/contact/'], ['Guías de salud', '/category/blog/'], ['Términos', '/terms-of-service/'], ['Privacidad', '/privacy-policy/'], ['Reembolsos', '/refund-policy/'], ['Cookies', '/cookie-policy/']]] },
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wa = (L) => `https://wa.me/${WA}?text=${encodeURIComponent(TXT[L].waText)}`;
const logo = (L) => `<a class="lg5" href="${TXT[L].home}" aria-label="${TXT[L].homeLabel}">${LOGO}<span><b>Pharmacy<i>Doctors</i></b><small>${TXT[L].tag.replace(' · ', ' &middot; ')}</small></span></a>`;
const linkItem = ([label, href, price], cur) => `<li><a href="${href}"${href === cur ? ' aria-current="page"' : ''}>${esc(label)}${price ? ` <b>${price}</b>` : ''}</a></li>`;

function header(L, cur, langHref) {
  const t = TXT[L];
  const nav = t.nav.map(([l, h]) => `<li><a href="${h}"${h === cur ? ' aria-current="page"' : ''}>${esc(l)}</a></li>`).join('');
  const mm = MENU[L].filter((g) => Array.isArray(g[2])).map((g) => `<div><h3>${esc(g[1])}</h3><ul>${g[2].map((x) => linkItem(x, cur)).join('')}</ul></div>`).join('');
  return `<header class="h5"><div class="h5-in">
  ${logo(L)}
  <nav aria-label="${t.main}"><ul class="h5-nav">${nav}<li><button type="button" class="h5-more" aria-expanded="false" aria-controls="mm5">${esc(t.more)} ${svg('chev')}</button><div class="mm5" id="mm5" hidden>${mm}</div></li></ul></nav>
  <span class="h5-sep" aria-hidden="true"></span>
  <a class="h5-lang" href="${langHref}" hreflang="${t.langCode}" lang="${t.langCode}" data-lang-switch title="${t.langLabel}" aria-label="${t.langLabel}">${t.lang}</a>
  <a class="b5 b5-out h5-wa" href="${wa(L)}" target="_blank" rel="noopener">${WA_SVG}WhatsApp</a>
  <a class="b5 h5-book" href="${t.bookPath}" data-book>${svg('cal')}${t.book}</a>
  <button class="h5-burger" type="button" aria-label="${t.open}" aria-controls="m5" aria-expanded="false">${svg('menu')}</button>
</div></header>`;
}

function drawer(L, cur, langHref) {
  const t = TXT[L];
  const items = MENU[L].map(([ic, label, sub], i) => {
    if (!Array.isArray(sub)) return `<li><a class="m5-link" href="${sub}">${svg(ic)}<span>${esc(label)}</span>${svg('chev', 'ch')}</a></li>`;
    const open = sub.some((x) => x[1] === cur);
    return `<li><button type="button" class="m5-acc" aria-expanded="${open}" aria-controls="m5s${i}">${svg(ic)}<span>${esc(label)}</span>${svg('chev', 'ch')}</button><ul class="m5-sub" id="m5s${i}"${open ? '' : ' hidden'}>${sub.map((x) => linkItem(x, cur)).join('')}</ul></li>`;
  }).join('');
  return `<div class="m5" id="m5" role="dialog" aria-modal="true" aria-label="${t.menu}" aria-hidden="true">
  <div class="m5-bg" data-close></div>
  <div class="m5-panel">
    <div class="m5-head">${logo(L)}<a class="h5-lang" href="${langHref}" hreflang="${t.langCode}" lang="${t.langCode}" aria-label="${t.langLabel}">${t.lang}</a><button class="m5-x" type="button" aria-label="${t.close}" data-close>${svg('x')}</button></div>
    <p class="m5-title" role="heading" aria-level="2">${esc(t.explore)}</p>
    <div class="m5-cta"><a class="b5 b5-navy" href="tel:${TEL}">${svg('tel')}${t.call}</a><a class="b5" href="${wa(L)}" target="_blank" rel="noopener">${WA_SVG}WhatsApp</a></div>
    <nav aria-label="${t.menu}"><ul class="m5-list">${items}</ul></nav>
    <p class="m5-foot">+52 624 318 6477 · ${t.hours.join(' · ')}<br>${t.emergency}</p>
  </div>
</div>`;
}

function footer(L) {
  const t = TXT[L], M = MENU[L];
  const col = (title, idx) => {
    const links = [].concat(...[].concat(idx).map((i) => M[i][2]));
    return `<div><h3>${esc(title)}</h3><ul>${links.map((x) => `<li><a href="${x[1]}">${esc(x[0])}${x[2] ? ` ${x[2]}` : ''}</a></li>`).join('')}</ul></div>`;
  };
  return `<footer class="f5r"><div class="w5">
  <div class="f5r-grid">
    <div>${logo(L)}<p>${esc(t.foot)}</p>
      <address><a href="https://www.google.com/maps/search/?api=1&amp;query=Francisco+I.+Madero%2C+Centro%2C+23450+Cabo+San+Lucas%2C+B.C.S." target="_blank" rel="noopener">${esc(t.addr)}</a><a href="tel:${TEL}">+52 624 318 6477</a><span>${t.hours.join(' · ')}</span></address></div>
    ${t.fcols.map(([title, idx]) => col(title, idx)).join('\n    ')}
  </div>
  <div class="f5r-grid" style="margin-top:22px">${col(M[5][1], 5)}<div><h3>${esc(t.company[0])}</h3><ul>${t.company[1].map((x) => `<li><a href="${x[1]}">${esc(x[0])}</a></li>`).join('')}</ul></div></div>
  <div class="f5r-bot"><span>&copy; 2026 Pharmacy &amp; Doctors Cabo &middot; PharmacyDoctors.com</span><span>${esc(t.emergency)}</span><span>${L === 'es' ? 'Emergencias y quejas' : 'Emergencies and complaints'}: <a href="tel:+526242261023">+52 624 226 1023</a></span></div>
</div></footer>`;
}

// Mobile bar (V5): Book Now first and largest, then Call, WhatsApp and Sofia. Book Now is a real link to the
// booking page; with JavaScript it opens the booking sheet on this page's service (assets/book-engine.js).
function bar(L) {
  const t = TXT[L];
  return `<div class="bar5" role="region" aria-label="${t.actions}"><a class="bar5-book" href="${t.bookPath}" data-book aria-label="${t.bookAria}">${svg('cal')}<span>${t.book}</span></a><a href="tel:${TEL}">${svg('tel')}<span>${t.call}</span></a><a href="${wa(L)}" target="_blank" rel="noopener">${WA_SVG}<span>WhatsApp</span></a><button type="button" data-sofia aria-label="${t.ask}"><img src="/wp-content/uploads/2026/11/sofia-avatar.jpg" alt="" width="30" height="30" loading="lazy"><span>Sofía</span></button></div>
<button class="sofia5" type="button" data-sofia><img src="/wp-content/uploads/2026/11/sofia-avatar.jpg" alt="" width="36" height="36" loading="lazy">${t.ask}</button>`;
}

const FONT = '<link href="https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet">';

export function applyChrome(s, url) {
  const L = /<html lang="es/i.test(s) ? 'es' : 'en';
  // The other language's URL: the page's own hreflang alternate first (it is the source of truth for SEO),
  // then an older switch link, then that language's home.
  const altRe = new RegExp(`<link rel="alternate" hreflang="${L === 'es' ? 'en' : 'es'}" href="https://www\\.pharmacydoctors\\.com([^"]*)"`);
  const langHref = (altRe.exec(s) || /class="h5-lang" href="([^"]+)"/.exec(s) || /data-lang-switch[^>]*href="([^"]+)"/.exec(s) || [])[1] || (L === 'es' ? '/' : '/es/');
  const cur = url;
  const block = (name, html) => `<!--pd5:${name}-->\n${html}\n<!--/pd5:${name}-->`;
  const swap = (name, html, legacy) => {
    const re = new RegExp(`<!--pd5:${name}-->[\\s\\S]*?<!--/pd5:${name}-->`);
    if (re.test(s)) { s = s.replace(re, block(name, html)); return true; }
    if (legacy && legacy.test(s)) { s = s.replace(legacy, block(name, html)); return true; }
    return false;
  };
  // Older chrome out
  s = s.replace(/<div class="topbar">[\s\S]*?<\/div><\/div>\s*/, '');
  s = s.replace(/<div class="drawer" id="drawer"[\s\S]*?<\/nav>\s*<\/div>\s*/, '');
  s = s.replace(/<div class="pd-cta"[^>]*>[\s\S]*?<\/div>\s*/, '');
  s = s.replace(/<script>\s*\(function\(\)\{\s*var d=document\.getElementById\('drawer'\)[\s\S]*?<\/script>\s*/, '');
  s = s.replace(/<!-- PD AI Concierge[^\n]*\n/, '');
  s = s.replace(/<style id="pdai-styles">[\s\S]*?<\/style>\s*/, '');
  s = s.replace(/<div id="pdai-bubble"[\s\S]*?<\/div>\s*/, '');
  s = s.replace(/<button id="pdai-btn"[^>]*><\/button>\s*/, '');
  s = s.replace(/<div id="pdai-panel"[\s\S]*?<\/form>\s*<div class="pdai-disclaimer">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*/, '');
  s = s.replace(/<script>\s*\(function\(\)\{\s*if \(window\.__pdaiBooted\)[\s\S]*?<\/script>\s*/, '');
  // New chrome in
  if (!swap('header', header(L, cur, langHref) + '\n' + drawer(L, cur, langHref), /<header class="hdr">[\s\S]*?<\/header>/)) {
    s = s.replace(/(<body[^>]*>)/, `$1\n${block('header', header(L, cur, langHref) + '\n' + drawer(L, cur, langHref))}`);
  }
  if (!swap('footer', footer(L), /<footer class="ftr">[\s\S]*?<\/footer>/)) s = s.replace(/<\/body>/, `${block('footer', footer(L))}\n</body>`);
  if (!swap('bar', bar(L))) s = s.replace(/<\/body>/, `${block('bar', bar(L))}\n</body>`);
  // Head: one sans serif, the V4 stylesheet last, the chrome scripts
  s = s.replace(/<link href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]*" rel="stylesheet">/, FONT);
  s = s.replace(/<meta name="theme-color" content="[^"]*">/, '<meta name="theme-color" content="#082940">');
  if (!s.includes('/assets/v5.css')) s = s.replace(/<\/head>/, '<link rel="stylesheet" href="/assets/v5.css">\n</head>');
  else { s = s.replace(/<link rel="stylesheet" href="\/assets\/v5\.css">\n?/, ''); s = s.replace(/<\/head>/, '<link rel="stylesheet" href="/assets/v5.css">\n</head>'); }
  if (!s.includes('/assets/site.js')) s = s.replace(/<\/body>/, '<script src="/assets/site.js" defer></script>\n</body>');
  if (!s.includes('/assets/sofia-ui.js')) s = s.replace(/<\/body>/, '<script src="/assets/sofia-ui.js" defer></script>\n</body>');
  if (!s.includes('/assets/book-engine.js')) s = s.replace(/<\/body>/, '<script src="/assets/book-engine.js" defer></script>\n</body>');
  return s;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const SKIP = new Set(['.git', '.claude', 'node_modules', 'docs', 'wp-content', 'wp-includes', 'tests', 'scripts', 'api', 'assets', 'partners']);
  let files = process.argv.slice(2);
  if (!files.length) {
    (function walk(d) {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (SKIP.has(e.name)) continue;
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) files.push(p);
      }
    })(ROOT);
  }
  for (const f of files) {
    const raw = fs.readFileSync(f, 'utf8');
    const crlf = raw.includes('\r\n');
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    const url = rel === '404.html' ? '/404/' : '/' + rel.replace(/index\.html$/, '');
    const out = applyChrome(raw.replace(/\r\n/g, '\n'), url === '/' ? '/' : url);
    fs.writeFileSync(f, crlf ? out.replace(/\n/g, '\r\n') : out);
  }
  console.log(`${files.length} pages`);
}
