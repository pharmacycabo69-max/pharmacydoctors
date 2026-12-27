// V8 SEO pass for international patients (2026-12-23). Usage, from the site root: node scripts/v8-seo.mjs [--check]
// Idempotent: run it again after merging new daily posts from main. --check writes nothing and exits 1 if a page
// would change. What it does:
//   1. Every page: closing banner without a same-day promise; WhatsApp message with the page's own title.
//   2. JSON-LD: clinic hours 09:00–23:00 (requests by phone and WhatsApp stay 24/7 in contactPoint); each offer links to its page.
//   3. Commercial pages that only had BlogPosting: adds a Service node and a breadcrumb through the doctors page.
//   4. Blocks between <!--pd8:x--> markers in home-doctor, prices and iv-therapy-cabo.
import fs from 'node:fs';
import path from 'node:path';

const B = 'https://www.pharmacydoctors.com';
const check = process.argv.includes('--check');
const SKIP = new Set(['.git', '.claude', 'node_modules', 'docs', 'wp-content', 'wp-includes', 'tests', 'scripts', 'api', 'assets']);
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') files.push(p);
  }
})('.');

const ENT = { amp: '&', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', nbsp: ' ', eacute: 'é', '#8217': '’', '#038': '&' };
const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&([a-z]+|#\d+);/g, (m, k) => ENT[k] ?? m).replace(/\s+/g, ' ').trim();
/** Replace a once-only fragment; throws if the page no longer has it, unless `done` is already there. */
function once(s, from, to, page) {
  if (s.includes(to)) return s;
  if (s.split(from).length !== 2) throw new Error(`${page}: expected exactly one "${from.slice(0, 80)}"`);
  return s.replace(from, () => to);
}
/** Put a marked block right before `anchor`, replacing the previous version of the block. */
function block(s, name, html, anchor, page) {
  const full = `<!--pd8:${name}-->\n${html.trim()}\n<!--/pd8:${name}-->\n`;
  const re = new RegExp(`<!--pd8:${name}-->[\\s\\S]*?<!--/pd8:${name}-->\\r?\\n`);
  if (re.test(s)) return s.replace(re, () => full);
  if (s.split(anchor).length !== 2) throw new Error(`${page}: anchor for ${name} not found once`);
  return s.replace(anchor, () => full + anchor);
}

// ---- 2. structured data ----
const HOURS_OLD = '"opens":"00:00","closes":"23:59"}';
const HOURS_NEW = '"opens":"09:00","closes":"23:00"}';
const CONTACT = ',"contactPoint":{"@type":"ContactPoint","contactType":"customer service","telephone":"+52 624 318 6477","availableLanguage":["en","es"],"hoursAvailable":{"@type":"OpeningHoursSpecification","dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],"opens":"00:00","closes":"23:59"}}';
function schema(s) {
  if (!s.includes('"contactPoint"')) s = s.replace(HOURS_OLD, () => HOURS_NEW + CONTACT);
  s = s.replace(/(\{"@type":"Offer","name":"Doctor consultation at our downtown clinic"[^}]*"url":")[^"]*"/g, `$1${B}/walk-in-clinic-cabo-san-lucas/"`);
  s = s.replace('{"@type":"Offer","name":"Video consultation","price":"59","priceCurrency":"USD"}', `{"@type":"Offer","name":"Video consultation","price":"59","priceCurrency":"USD","url":"${B}/video-doctor-consultation-cabo/"}`);
  return s.replace('{"@type":"Offer","name":"NAD+ IV","price":"279","priceCurrency":"USD"}', `{"@type":"Offer","name":"NAD+ IV","price":"279","priceCurrency":"USD","url":"${B}/nad-plus-iv-therapy-cabo/"}`);
}

// ---- 3. commercial pages published with the article layout ----
const offer = (name, price, slug) => ({ '@type': 'Offer', name, price: String(price), priceCurrency: 'USD', url: `${B}/${slug}/` });
const COMMERCIAL = {
  'walk-in-clinic-cabo-san-lucas': { name: 'Doctor consultation at our downtown clinic in Cabo San Lucas', serviceType: 'Walk-in clinic doctor', offers: [offer('Doctor consultation at our downtown clinic', 99, 'walk-in-clinic-cabo-san-lucas')] },
  'video-doctor-consultation-cabo': { name: 'Video doctor consultation in Cabo', serviceType: 'Online doctor consultation', offers: [offer('Video consultation', 59, 'video-doctor-consultation-cabo')] },
  'urgent-care-cabo-san-lucas': { name: 'Urgent care doctor visits in Cabo San Lucas', serviceType: 'Non-emergency urgent care', offers: [offer('Doctor visit at your hotel, villa or yacht', 189, 'home-doctor-cabo-san-lucas'), offer('Doctor consultation at our downtown clinic', 99, 'walk-in-clinic-cabo-san-lucas')] },
  'travel-insurance-doctor-cabo': null, // an insurance guide, not a service: breadcrumb only
};
function commercial(s, slug) {
  const c = COMMERCIAL[slug];
  s = s.replace(`"position":2,"name":"Blog","item":"${B}/category/blog/"`, `"position":2,"name":"Doctors & Nurses","item":"${B}/home-doctor-cabo-san-lucas/"`);
  s = s.replace('<a href="/">Home</a> &rsaquo; <a href="/category/blog/">Blog</a> &rsaquo;', '<a href="/">Home</a> &rsaquo; <a href="/home-doctor-cabo-san-lucas/">Doctors &amp; Nurses</a> &rsaquo;');
  if (c && !s.includes(`${B}/${slug}/#service"`)) {
    const node = { '@type': 'Service', '@id': `${B}/${slug}/#service`, name: c.name, serviceType: c.serviceType, url: `${B}/${slug}/`, areaServed: ['Cabo San Lucas', 'San José del Cabo', 'Los Cabos'], provider: { '@type': ['MedicalBusiness', 'LocalBusiness'], '@id': `${B}/#business`, name: 'Pharmacy & Doctors Cabo', telephone: '+52 624 318 6477', url: `${B}/`, address: { '@type': 'PostalAddress', streetAddress: 'Francisco I. Madero, Centro', addressLocality: 'Cabo San Lucas', addressRegion: 'Baja California Sur', postalCode: '23450', addressCountry: 'MX' } }, offers: c.offers };
    s = once(s, ',{"@type":"BreadcrumbList"', `,${JSON.stringify(node)},{"@type":"BreadcrumbList"`, slug);
  }
  return s;
}

// ---- 4. page blocks ----
const card = (h, p) => `<div class="card"><h3>${h}</h3><p>${p}</p></div>`;
const table = (caption, rows) => `<div class="seo-tw"><table class="seo-table"><caption>${caption}</caption><thead><tr>${rows[0].map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

const WAYS = `<section class="sec alt" aria-labelledby="ways-h"><div class="wrap"><div class="sec-head"><span class="eyebrow">Same visit, many names</span><h2 id="ways-h">Hotel doctor, house call or doctor on call?</h2><p>Travelers ask for a hotel doctor, a mobile doctor, a private doctor or a doctor on call. With us they are all the same service: an English-speaking doctor who comes to where you are staying, for $189 USD.</p></div><div class="grid-cards">${[
  card('Hotels and resorts', 'The doctor sees you in your room. Let the front desk know you are expecting a visit so they can send the doctor up. See <a href="/what-to-expect-hotel-doctor-visit-cabo/">what to expect from a hotel doctor visit</a>.'),
  card('Villas and Airbnb rentals', 'Send the exact address, the gate code and a contact at the property. See <a href="/airbnb-doctor-cabo/">doctor visits at a rental</a>.'),
  card('Residents and longer stays', 'The same visit at your home, with <a href="/senior-doctor-cabo/">unhurried visits for older adults</a> and <a href="/private-nurse-care-villa-cabo/">nursing care</a> when it is needed.'),
  card('What &ldquo;on call&rdquo; means here', 'You can send a request online or by WhatsApp 24/7. That is not a doctor on standby at your door: visits depend on availability, and our team confirms the time with you.'),
].join('')}</div></div></section>`;

const DOCTOR_TABLE = [
  ['', 'Doctor at your hotel', 'Our downtown clinic', 'Video consultation', 'Hospital emergency room'],
  ['Best for', 'Fever, stomach bugs, infections, when you cannot go out', 'Same problems, when you can walk in', 'Mild problems, questions and next steps that need no physical exam', 'Emergencies: chest pain, trouble breathing, serious injury'],
  ['Price', '<b>$189 USD</b>', '<b>$99 USD</b>', '<b>$59 USD</b>', 'Depends on the hospital'],
  ['Availability', 'Every day, time confirmed', '9 AM to 11 PM, book a time', 'Every day, time confirmed', 'Every day'],
  ['Arrival', 'Our team confirms the time', 'You come to us', 'No travel needed', 'You go to them (call 911)'],
  ['Prescriptions &amp; pharmacy', 'Issued on the spot, delivered to you', 'Issued on the spot', 'If the doctor decides it is appropriate', 'Yes'],
];

const COMPARE = `<section class="sec" aria-labelledby="cmp-h"><div class="wrap"><div class="sec-head"><span class="eyebrow">Compare your options</span><h2 id="cmp-h">Doctor, video, clinic or IV: which one do you need?</h2><p>Start with the problem, not the price. If you are not sure, message us before you book and we will point you to the right one.</p></div>${table('Medical services for visitors in Cabo, in USD with tax included', [
  ['Service', 'Price', 'A good fit when', 'How it is arranged'],
  ['<a href="/home-doctor-cabo-san-lucas/">Doctor at your hotel or villa</a>', '<b>$189</b>', 'You feel too sick to go out, or a child or older adult needs an exam', 'Paid when you book; we confirm the time'],
  ['<a href="/walk-in-clinic-cabo-san-lucas/">Doctor at our downtown clinic</a>', '<b>$99</b>', 'You can come in, 9 AM to 11 PM', 'Paid when you book; we confirm the time'],
  ['<a href="/video-doctor-consultation-cabo/">Video consultation</a>', '<b>$59</b>', 'Mild symptoms, a question, or deciding what to do next', 'Requested online, not charged at booking'],
  ['<a href="/iv-therapy-cabo/">IV hydration</a>', '<b>$159</b> at your door, <b>$129</b> at the clinic', 'Heat, travel or a rough night left you dehydrated. With a fever, strong pain or repeated vomiting, see a doctor first', 'Paid when you book; health questions before it starts'],
  ['<a href="/x-ray-imaging-cabo-san-lucas/">X-ray</a>', 'Quote', 'A fall or injury the doctor wants to check', 'Written quote in USD before you decide'],
  ['Lab tests', 'Quote', 'Only when a doctor who has seen you recommends them', 'Quoted before anything is done'],
  ['<a href="/pharmacy-delivery-cabo-san-lucas/">Pharmacy delivery</a>', 'Free over $99', 'You know what you need, or the doctor prescribed it', 'We confirm stock and price before you pay'],
])}<p class="seo-note">Paying with travel insurance? We accept international policies <a href="/travel-insurance-doctor-cabo/">subject to policy verification and coverage confirmation</a>. Hospitals set their own prices. For chest pain, trouble breathing, confusion or a serious injury, call 911.</p></div></section>`;

const FLUIDS = `<section class="sec alt" aria-labelledby="fluids-h"><div class="wrap"><div class="sec-head"><span class="eyebrow">Hotel, clinic or hospital</span><h2 id="fluids-h">Where to get IV fluids in Cabo San Lucas</h2><p>It depends on how you feel. Mild dehydration can be handled at your hotel or our clinic; warning signs belong in a hospital.</p></div>${table('Three places to get IV fluids in Cabo', [
  ['', 'At your hotel or villa', 'Our downtown clinic', 'Hospital emergency room'],
  ['When', 'You are stable but tired, thirsty or worn out by sun, travel or a late night', 'The same, and you can come to us', 'Confusion, fainting, very little urine, blood in vomit or stool, or you cannot keep any fluid down'],
  ['Who sees you', 'A licensed nurse; a doctor reviews the case when needed', 'A licensed nurse, with a doctor consultation available ($99)', 'The emergency team'],
  ['Price', '<b>$159 USD</b>, tax included', '<b>$129 USD</b>, tax included', 'Set by the hospital'],
  ['How', '<a href="/book/?service=iv&amp;where=door">Book a mobile IV</a>', '<a href="/book/?service=iv&amp;where=clinic">Book at the clinic</a>', 'Call 911'],
])}<p class="seo-note">If you can drink, oral rehydration salts from a pharmacy are often enough. Unsure whether you need a drip or an exam? A <a href="/home-doctor-cabo-san-lucas/">doctor at your hotel</a> can assess you first. More on the signs: <a href="/heat-exhaustion-dehydration-cabo/">heat exhaustion and dehydration</a>.</p></div></section>`;

const HOME_CARDS = [
  ['Fever, infection, stomach distress, urinary symptoms &mdash; evaluation and care plan in your room.', 'Fever, <a href="/flu-cold-covid-symptoms-cabo/">flu and cold symptoms</a>, <a href="/strep-sore-throat-doctor-cabo/">sore throat</a>, <a href="/sinus-infection-doctor-cabo/">sinus infection</a>, <a href="/food-poisoning-cabo-san-lucas/">food poisoning</a>, <a href="/uti-treatment-cabo-san-lucas/">urinary symptoms</a> or a <a href="/migraine-headache-doctor-cabo/">migraine</a>: evaluation and care plan in your room.'],
  ['Sun overexposure, food adjustment, motion sickness, dehydration support during your trip.', '<a href="/heat-exhaustion-dehydration-cabo/">Heat exhaustion and dehydration</a>, <a href="/sunburn-sun-poisoning-cabo/">sunburn</a>, <a href="/seasickness-boat-tour-cabo/">seasickness</a> and <a href="/swimmers-ear-infection-cabo/">swimmer&rsquo;s ear</a>.'],
  ['Pediatric evaluation available with parent/guardian present and valid travel insurance documentation.', '<a href="/child-fever-cabo/">Fever in a child</a> and other pediatric evaluations, with a parent or guardian present. No travel insurance is needed: you can pay for the visit yourself.'],
  ['Rashes, allergic reactions, sunburn evaluation, dermatologic symptom assessment.', '<a href="/allergic-reaction-hives-cabo/">Allergic reactions and hives</a>, <a href="/rash-after-pool-ocean-cabo/">rashes</a>, <a href="/insect-bites-mosquitoes-cabo/">insect bites</a>, <a href="/jellyfish-stingray-sting-cabo/">jellyfish and stingray stings</a> and <a href="/pink-eye-conjunctivitis-cabo/">pink eye</a>.'],
  ['Cuts, sprains, minor injury evaluation, basic wound care, follow-up coordination.', '<a href="/cuts-scrapes-stitches-cabo/">Cuts and scrapes</a>, <a href="/sprained-ankle-cabo/">sprained ankles</a>, basic wound care and <a href="/x-ray-imaging-cabo-san-lucas/">X-ray coordination</a> when the doctor recommends it.'],
];

const PAGES = {
  'home-doctor-cabo-san-lucas'(s, p) {
    for (const [a, b] of HOME_CARDS) s = once(s, a, b, p);
    s = s.replace(/<table class="seo-table"><caption>Where to see a doctor in Cabo San Lucas<\/caption>[\s\S]*?<\/table>/, () => table('Where to see a doctor in Cabo San Lucas', DOCTOR_TABLE).replace(/^<div class="seo-tw">|<\/div>$/g, ''));
    s = once(s, 'Seeing a doctor in Cabo: hotel visit, clinic or hospital?', 'Seeing a doctor in Cabo: hotel visit, clinic, video or hospital?', p);
    s = once(s, 'Visit our <a href="/walk-in-clinic-cabo-san-lucas/">walk-in clinic in Cabo San Lucas</a> ($99), or read', 'Visit our <a href="/walk-in-clinic-cabo-san-lucas/">walk-in clinic in Cabo San Lucas</a> ($99). For a mild problem, start with a <a href="/video-doctor-consultation-cabo/">video doctor consultation</a> ($59), or read', p);
    return block(s, 'ways', WAYS, '<section class="sec" aria-labelledby="dvs-h">', p);
  },
  prices: (s, p) => block(s, 'compare', COMPARE, '<section class="sec alt" aria-labelledby="chg-h">', p),
  'iv-therapy-cabo': (s, p) => block(s, 'fluids', FLUIDS, '<section class="sec faq-sec" aria-labelledby="faq-h">', p),
};

let changed = 0;
for (const f of files) {
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  const before = raw.replace(/\r\n/g, '\n'); // blocks are built with \n; the page keeps its own line endings
  const slug = path.dirname(f) === '.' ? '' : path.dirname(f).replace(/\\/g, '/');
  let s = before;
  s = s.replace('Feeling unwell? We can be there today.', 'Feeling unwell? Tell us where you are.').replace('Feeling rough? We can be there today.', 'Feeling rough? Tell us where you are.');
  const h1 = text((/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(s) || [])[1] || '');
  s = s.replace(/text=Hi%21%20I%20read%20your%20article%20about%20House%20Call%20Doctor%20Cabo%3A%20Your%20Health%20Solutions%20at%20Home%20and%20need%20help%20in%20Cabo\./g, () => 'text=' + encodeURIComponent(`Hi! I read your guide "${h1}" and need help in Cabo.`).replace(/!/g, '%21').replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29'));
  s = schema(s);
  if (slug in COMMERCIAL) s = commercial(s, slug);
  if (PAGES[slug]) s = PAGES[slug](s, slug);
  if (s !== before) { changed++; if (check) console.log('would change', f); else fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s); }
}
console.log(`${files.length} pages, ${changed} ${check ? 'pending' : 'updated'}`);
process.exit(check && changed ? 1 : 0);
