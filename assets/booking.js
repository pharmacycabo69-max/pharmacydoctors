/* PharmacyDoctors.com booking, V5 (2026-12-13): two short steps before Stripe — 1. your visit (service and time),
   2. your details and payment. Doctor and IV visits use both steps; quotes (pharmacy, nurse, X-ray, aesthetics) stay one step.
   Mount on a page: <div id="bk-app" data-service="doctor|iv|pharmacy|video|nurse|imaging|aesthetic" [data-drip] [data-where]>.
   Mount anywhere else: window.pdBooking.mount(el, {service, drip, drips, where, qty, area, treatment, modal, onStep, onScreen})
   — the global booking sheet (assets/book-engine.js) uses this, so there is one booking system, not two.
   URL parameters (older links keep working): service, drip, qty, drips=id:n,id:n, group, where, area, treatment.
   Nothing is preselected: an IV booking with no drip chosen asks for one.
   The server (api/_lib/booking.mjs + catalog.mjs) recomputes every amount; prices here only mirror it for display.
   Analytics never receive names, contact details, addresses, symptoms, medicines or anything typed in the form.
   The 4-step wizard it replaces is kept as assets/booking-v3-legacy.js for rollback. */
(function () {
  'use strict';
  var WA = '526242261023';
  var ES = (document.documentElement.lang || '').toLowerCase().indexOf('es') === 0;
  function t(en, es) { return ES ? es : en; }
  var BOOK_PATH = ES ? '/es/reservar/' : '/book/';
  var HOME = ES ? '/es/' : '/';
  var REF_RE = /^PD-\d{6}-[0-9A-Z]{6}$/;

  // ---------- catalog (mirrors /prices/ and api/_lib/catalog.mjs) ----------
  var DRIPS = [
    { id: 'rapid-hydration', name: 'Rapid Hydration', door: 159, clinic: 129 },
    { id: 'hangover-rescue', name: 'Hangover Rescue', door: 159, clinic: 129 },
    { id: 'myers-cocktail', name: 'Myers Cocktail', door: 159, clinic: 129 },
    { id: 'immunity-armor', name: 'Immunity Armor', door: 159, clinic: 129 },
    { id: 'energy-b12', name: 'Energy & B12', door: 159, clinic: 129 },
    { id: 'performance-recovery', name: 'Performance & Recovery', door: 159, clinic: 129 },
    { id: 'beauty-glow', name: 'Beauty Glow', door: 159, clinic: 129 },
    { id: 'nad-plus', name: 'NAD+', door: 279, clinic: 279, noGroup: true, review: true }
  ];
  var GROUP_MIN = 6, GROUP_PRICE = 119;
  var DOCTOR = { door: 189, clinic: 99 }, VIDEO = 59;
  var AES = [
    { id: 'lips', name: t('Lip fillers', 'Relleno de labios'), price: t('ref. $600', 'ref. $600') },
    { id: 'botox', name: t('Botox', 'Bótox'), price: t('ref. upper face $550 · small areas from $170', 'ref. tercio superior $550 · zonas pequeñas desde $170') },
    { id: 'rejuvenation', name: t('Facial rejuvenation', 'Rejuvenecimiento facial'), price: t('ref. from $300', 'ref. desde $300') },
    { id: 'brightening', name: t('Skin brightening (Cosmelan)', 'Aclaramiento facial (Cosmelan)'), price: t('ref. $1,500', 'ref. $1,500') }
  ];
  // Deep links from area pages (/book/?area=san-jose). Sent as the area; the server also infers it from the address.
  var AREAS = {
    'cabo-san-lucas': 'Cabo San Lucas (downtown / Medano / Marina)', 'pedregal': 'Pedregal',
    'corridor': 'Tourist Corridor (Cabo Real, Chileno, Palmilla)', 'palmilla': 'Tourist Corridor (Cabo Real, Chileno, Palmilla)',
    'san-jose': 'San José del Cabo', 'puerto-los-cabos': 'Puerto Los Cabos / Costa Azul', 'costa-azul': 'Puerto Los Cabos / Costa Azul',
    'la-paz': 'La Paz, Baja California Sur', 'four-seasons-costa-palmas': 'Four Seasons Resort Los Cabos at Costa Palmas',
    'costa-palmas': 'Costa Palmas / La Ribera / East Cape · coverage confirmed first', 'la-ribera': 'Costa Palmas / La Ribera / East Cape · coverage confirmed first',
    'east-cape': 'Costa Palmas / La Ribera / East Cape · coverage confirmed first'
  };
  var AREA_NAMES = { 'cabo-san-lucas': 'Cabo San Lucas', 'pedregal': 'Pedregal', 'corridor': t('Tourist Corridor', 'Corredor Turístico'), 'palmilla': 'Palmilla', 'san-jose': 'San José del Cabo', 'puerto-los-cabos': 'Puerto Los Cabos', 'costa-azul': 'Costa Azul', 'la-paz': 'La Paz', 'four-seasons-costa-palmas': 'Four Seasons Costa Palmas', 'costa-palmas': 'Costa Palmas', 'la-ribera': 'La Ribera', 'east-cape': t('East Cape', 'Cabo del Este') };
  var COVERAGE_FIRST = /la ribera|east cape|cabo del este|los barriles/i;
  var REGIONAL = /\bla paz\b|costa palmas|la ribera|east cape|cabo del este|los barriles/i;

  // ---------- one booking form (a page can hold one, the booking sheet another) ----------
  function mount(rootEl, init) {
  var MODAL = !!(init && init.modal);
  // ---------- state ----------
  var S = {
    svc: '',              // iv | doctor | pharmacy | nurse | imaging | aesthetic   ('video' is doctor with mode video)
    mode: 'door',         // doctor: door | clinic | video
    where: 'door',        // iv: door | clinic
    qty: {}, aes: '',      // aesthetics: nothing chosen until the guest picks a treatment
    areaSlug: '',
    when: 'next', day: 'today', other: '', slot: '',
    tip: 0, tipOpen: false, tipOther: '', agree: false,
    step: 1, moreIv: false, groupIntent: false
  };
  DRIPS.forEach(function (d) { S.qty[d.id] = 0; });
  var F = { address: '', items: '', name: '', cc: ES ? '+52' : '+1', phone: '', email: '', notes: '' };
  var PAY = null, payKnown = false, TIP_PCTS = [0, 10, 15, 20];
  var ref = '', started = false, submitted = false, busy = false, editOpen = false, lastField = '';

  // ---------- helpers ----------
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs || {}) { if (attrs[k] == null || attrs[k] === false) continue; if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]); } if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(n) { n = Math.round(n * 100) / 100; return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function emit(name, data) { if (typeof window.gtag === 'function') window.gtag('event', name, data || {}); }
  function store(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function load(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function newRef() {
    var A = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', b = new Uint8Array(6), r = '';
    (window.crypto || window.msCrypto).getRandomValues(b);
    for (var i = 0; i < 6; i++) r += A[b[i] % 32];
    return 'PD-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + r;
  }
  // Los Cabos (America/Mazatlan) is UTC-7 all year: a Date whose local getters read Cabo's clock.
  function caboNow() { var n = new Date(); return new Date(n.getTime() + (n.getTimezoneOffset() - 420) * 60000); }
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function fmtDay(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]).toLocaleDateString(ES ? 'es-MX' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }
  function fmtSlot(s) { var p = s.split(':'); return new Date(2000, 0, 1, +p[0], +p[1]).toLocaleTimeString(ES ? 'es-MX' : 'en-US', { hour: 'numeric', minute: '2-digit' }); }
  function entryPath() {
    var s = 'direct';
    try {
      var r = document.referrer ? new URL(document.referrer) : null;
      if (r && r.host === location.host && r.pathname !== location.pathname) { s = r.pathname.slice(0, 80); sessionStorage.setItem('pd-entry', s); }
      else s = sessionStorage.getItem('pd-entry') || (location.pathname !== BOOK_PATH ? location.pathname.slice(0, 80) : 'direct');
    } catch (e) {}
    return s;
  }
  // WhatsApp opens from a button: the text may carry the guest's details and link addresses reach analytics.
  function openWa(text, where) {
    var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
    if (window.pdTagWa) url = window.pdTagWa(url);
    emit('whatsapp_click', { link_url: 'https://wa.me/' + WA, link_text: where || 'booking', page_path: location.pathname });
    var w = window.open(url, '_blank'); if (w) w.opener = null; else location.href = url;
  }
  var ICON = {
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-wa"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3"/></svg>',
    clinic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="6" width="18" height="15" rx="2.5"/><path d="M9 6V4h6v2M12 10v7M8.5 13.5h7"/></svg>',
    nurse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 21c.8-4 3.8-6 7.5-6s6.7 2 7.5 6M12 2.5v2M11 3.5h2"/></svg>',
    xray: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M12 7v10M8.5 9.5h7M8.5 12h7M8.5 14.5h7"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/></svg>'
  };

  // ---------- what is being booked ----------
  function ivCount() { var n = 0; for (var k in S.qty) n += S.qty[k]; return n; }
  function groupCount() { var n = 0; DRIPS.forEach(function (d) { if (!d.noGroup) n += S.qty[d.id]; }); return n; }
  function isGroup() { return S.svc === 'iv' && S.where === 'door' && groupCount() >= GROUP_MIN; }
  function dripUnit(d) { return (isGroup() && !d.noGroup) ? GROUP_PRICE : (S.where === 'door' ? d.door : d.clinic); }
  function atClinic() { return (S.svc === 'iv' && S.where === 'clinic') || (S.svc === 'doctor' && S.mode === 'clinic') || S.svc === 'aesthetic'; }
  function isVideo() { return S.svc === 'doctor' && S.mode === 'video'; }
  function isPharm() { return S.svc === 'pharmacy'; }
  // Visits with a time and a price take two steps; quotes stay on one.
  function stepped() { return S.svc === 'doctor' || S.svc === 'iv'; }
  function onStep(n) { return !stepped() || S.step === n; }
  function needsAddress() { return !atClinic() && !isVideo(); }
  function coverageFirst() { return needsAddress() && (COVERAGE_FIRST.test(F.address) || COVERAGE_FIRST.test(AREAS[S.areaSlug] || '')); }
  // Charged now: IV drips (not NAD+) and doctor visits; video only when the server says so. Never pharmacy or quotes.
  function payTotal() {
    if (!(PAY && PAY.mode) || coverageFirst()) return 0;
    if (S.svc === 'iv') { var n = 0; DRIPS.forEach(function (d) { if (S.qty[d.id] && !d.review) n += S.qty[d.id] * dripUnit(d); }); return n; }
    if (S.svc === 'doctor') return S.mode === 'video' ? (PAY.video ? VIDEO : 0) : DOCTOR[S.mode];
    return 0;
  }
  function listTotal() {
    if (S.svc === 'iv') { var n = 0; DRIPS.forEach(function (d) { n += S.qty[d.id] * dripUnit(d); }); return n; }
    if (S.svc === 'doctor') return S.mode === 'video' ? VIDEO : DOCTOR[S.mode];
    return 0;
  }
  function tipAmount() {
    var base = payTotal(); if (!base) return 0;
    if (S.tip === 'other') { var v = parseFloat(String(S.tipOther).replace(',', '.')); return (isFinite(v) && v > 0) ? Math.min(Math.round(v * 100) / 100, base) : 0; }
    return Math.round(base * S.tip) / 100;
  }
  function svcKey() { return S.svc === 'iv' ? (isGroup() ? 'iv_group' : 'iv') : S.svc === 'doctor' ? (S.mode === 'video' ? 'video' : 'doctor') : (S.svc || 'none'); }
  function dripIds() { return DRIPS.filter(function (d) { return S.qty[d.id] > 0; }).map(function (d) { return d.id; }).join(',') || 'none'; }
  function title() {
    if (S.svc === 'iv') {
      var picked = DRIPS.filter(function (d) { return S.qty[d.id] > 0; });
      if (!picked.length) return t('IV therapy', 'Sueroterapia');
      if (picked.length === 1) return picked[0].name + ' IV' + (S.qty[picked[0].id] > 1 ? ' × ' + S.qty[picked[0].id] : '');
      return t('IV therapy: ', 'Sueros: ') + picked.map(function (d) { return d.name + ' × ' + S.qty[d.id]; }).join(', ');
    }
    if (S.svc === 'doctor') return S.mode === 'video' ? t('Video consultation', 'Videoconsulta') : S.mode === 'clinic' ? t('Doctor visit at our clinic', 'Consulta en nuestra clínica') : t('Hotel doctor visit', 'Doctor a domicilio');
    if (S.svc === 'pharmacy') return t('Pharmacy delivery quote', 'Cotización de farmacia a domicilio');
    if (S.svc === 'nurse') return t('Private nurse', 'Enfermera privada');
    if (S.svc === 'imaging') return t('Portable X-ray quote', 'Cotización de rayos X portátiles');
    if (S.svc === 'aesthetic') { var a = AES.filter(function (x) { return x.id === S.aes; })[0]; return a ? t('Aesthetic evaluation: ', 'Valoración estética: ') + a.name : t('Aesthetic evaluation', 'Valoración estética'); }
    return t('Choose a service', 'Elige un servicio');
  }
  function placeText() {
    if (isVideo()) return t('By video, wherever you are', 'Por video, donde estés');
    if (atClinic()) return t('Our clinic · Downtown Cabo San Lucas', 'Nuestra clínica · Centro de Cabo San Lucas');
    if (F.address.trim()) return F.address.trim();
    if (S.areaSlug && AREA_NAMES[S.areaSlug]) return t('Your place in ', 'Tu ubicación en ') + AREA_NAMES[S.areaSlug];
    return t('Your hotel, villa or home', 'Tu hotel, villa o casa');
  }
  function peopleText() {
    if (S.svc === 'iv') { var n = ivCount(); return n + ' ' + (n === 1 ? t('guest', 'persona') : t('guests', 'personas')); }
    if (S.svc === 'doctor' || S.svc === 'nurse' || S.svc === 'aesthetic' || S.svc === 'imaging') return '1 ' + t('patient', 'paciente');
    return '';
  }
  function priceText() {
    var now = payTotal(), list = listTotal();
    if (S.svc === 'iv' && !ivCount()) return t('Choose your IV', 'Elige tu suero');
    if (S.svc === 'iv' && S.qty['nad-plus'] && S.qty['nad-plus'] === ivCount()) return money(279 * ivCount()) + ' · ' + t('assessment first', 'valoración primero');
    if (now) return money(now) + ' USD';
    if (list) return money(list) + ' USD';
    // Aesthetics: a reference price, never the cost of the evaluation; the doctor confirms the final price in person.
    if (S.svc === 'aesthetic') { var a = AES.filter(function (x) { return x.id === S.aes; })[0]; return a ? a.price + t(' · final price at your evaluation', ' · precio final en tu valoración') : t('Evaluation first', 'Valoración primero'); }
    return t('Quote first', 'Cotización primero');
  }
  function thumb() {
    if (S.svc === 'iv') { var d = DRIPS.filter(function (x) { return S.qty[x.id] > 0; })[0] || DRIPS[0]; return '<img src="/assets/iv/' + d.id + '-thumb.webp" alt="" width="72" height="72">'; }
    if (S.svc === 'doctor' && S.mode === 'door') return '<img src="/assets/v5/hotel-doctor-visit-los-cabos-360.webp" alt="" width="72" height="72">';
    if (S.svc === 'pharmacy') return '<img src="/assets/v5/pharmacy-delivery-bag-los-cabos-360.webp" alt="" width="72" height="72">';
    return '<span class="bk5-ico">' + (isVideo() ? ICON.video : S.svc === 'doctor' ? ICON.clinic : S.svc === 'nurse' ? ICON.nurse : S.svc === 'imaging' ? ICON.xray : ICON.spark) + '</span>';
  }

  // ---------- times (Los Cabos time, no past times, each service's hours) ----------
  function slotsFor(dayStr) {
    var now = caboNow(), today = ymd(now), out = [];
    var clinic = atClinic();
    var minM = dayStr === today ? now.getHours() * 60 + now.getMinutes() + 60 : -1;
    for (var m = 0; m < 1440; m += 30) {
      if (clinic && (m < 540 || m > 1350)) continue;      // clinic 9 AM - 11 PM, last start 10:30 PM
      if (m < minM) continue;
      out.push(('0' + Math.floor(m / 60)).slice(-2) + ':' + (m % 60 ? '30' : '00'));
    }
    // House calls, video and delivery run 24/7: list from 7 AM, the small hours last.
    if (!clinic) out.sort(function (a, b) { var x = +a.slice(0, 2) < 7, y = +b.slice(0, 2) < 7; return x === y ? (a < b ? -1 : 1) : x ? 1 : -1; });
    return out;
  }
  function pickedDay() {
    var now = caboNow();
    if (S.day === 'today') return ymd(now);
    if (S.day === 'tomorrow') return ymd(addDays(now, 1));
    return S.other;
  }
  function whenLabel() {
    if (S.when === 'next') return isPharm() ? t('As soon as possible', 'Lo antes posible') : t('Next available', 'Primera disponibilidad');
    var d = pickedDay(); return (d ? fmtDay(d) : '') + (S.slot ? ' · ' + fmtSlot(S.slot) : '');
  }

  // ---------- DOM ----------
  var root, form, card, editBox, ivBox, stepHead, payBox, btn, btnLabel, statusEl;
  function field(key, label, input, hint, opt) {
    var li = el('li', { class: 'bk5-f', 'data-f': key });
    li.appendChild(el('label', { class: 'bk5-l', for: 'bk-' + key }, esc(label) + (opt ? ' <span class="bk5-opt">' + t('(optional)', '(opcional)') + '</span>' : '')));
    li.appendChild(input);
    if (hint) li.appendChild(el('p', { class: 'bk5-hint', id: 'bk-' + key + '-hint' }, hint));
    li.appendChild(el('p', { class: 'err5', id: 'bk-' + key + '-err', hidden: true }));
    input.setAttribute('aria-describedby', (hint ? 'bk-' + key + '-hint ' : '') + 'bk-' + key + '-err');
    return li;
  }
  var stays = ["Grand Solmar Pacific Dunes Resort, Golf and Spa", "Grand Solmar Pacific Dunes The Residences", "Diamante Cabo San Lucas", "Nobu Hotel Los Cabos", "Hard Rock Hotel Los Cabos", "Pueblo Bonito Pacífica Golf & Spa Resort", "Montecristo Estates Luxury Villas", "Pueblo Bonito Sunset Beach Golf & Spa Resort", "Nobu Residences Los Cabos", "Waldorf Astoria Los Cabos Pedregal", "Tesoro Los Cabos", "Sandos Finisterra Los Cabos", "Playa Grande Resort & Grand Spa", "The Ridge Luxury Villas at Playa Grande", "Solmar Resort", "Grand Solmar Land’s End Resort & Spa", "Breathless Cabo San Lucas Resort & Spa", "Hacienda Beach Club & Residences", "Marina Fiesta Resort & Spa", "Pedregal private villa", "Marina Cabo Plaza", "Cabo Vista Hotel", "Hotel Los Milagros", "Siesta Suites Hotel", "Fairfield by Marriott Los Cabos", "Seven Crown Express & Suites Cabo San Lucas", "The Bungalows Hotel", "Cabo Inn Hotel", "Corazón Cabo Resort & Spa", "Médano Hotel & Suites", "Bahía Hotel & Beach House", "Casa Dorada Los Cabos Resort & Spa", "ME Cabo by Meliá", "Pueblo Bonito Los Cabos (Blanco)", "Pueblo Bonito Rosé All Suites Resort & Spa", "Club Cascadas de Baja", "Villa del Arco Beach Resort & Spa", "Villa del Palmar Beach Resort & Spa", "Villa La Estancia Beach Resort & Spa", "City Express Plus and Suites Los Cabos", "Riu Palace Baja California", "Riu Santa Fe", "Hotel Riu Palace Cabo San Lucas", "Cabo Villas Beach Resort", "Cabo San Lucas Airbnb", "Los Cabos Golf Resort", "Holiday Inn Express Cabo San Lucas", "The Cape, A Thompson Hotel", "Sunrock Condo Hotel", "Sirena Del Mar Welk Resort Cabo", "Esperanza Resort, Auberge Resorts Collection", "Hacienda Encantada Resort & Residences", "The Residences at Hacienda Encantada", "Vista Encantada Spa Resort & Residences", "Four Seasons Resort & Residences Cabo San Lucas at Cabo del Sol", "Hacienda del Mar Los Cabos Autograph Collection", "The Club at Hacienda del Mar Los Cabos", "Grand Fiesta Americana Los Cabos All Inclusive Golf & Spa", "Montage Los Cabos", "Chileno Bay Resort, Auberge Resorts Collection", "Grand Velas Los Cabos", "Mar del Cabo by Velas Resorts", "Grand Velas Boutique Hotel Los Cabos", "Garza Blanca Resort & Spa Los Cabos", "Le Blanc Spa Resort Los Cabos", "Solaz, a Luxury Collection Resort, Los Cabos", "The Club at Solaz", "Dreams Los Cabos Suites Golf Resort & Spa", "Zoëtry Casa del Mar Los Cabos", "Las Ventanas Al Paraíso, A Rosewood Resort", "Paradisus Los Cabos", "Hilton Los Cabos Beach & Golf Resort", "Marquis Los Cabos All Inclusive Resort & Spa", "Hampton Inn & Suites by Hilton Los Cabos", "The Westin Resort & Spa Los Cabos", "Villa La Valencia Beach Resort & Spa", "Chileno Bay Residences", "Maravilla Los Cabos", "Cabo del Sol private villa", "El Encanto All Inclusive Resort at Hacienda Encantada", "Live Aqua Private Residences Los Cabos", "Hilton Grand Vacations Club La Pacifica Los Cabos", "One&Only Palmilla", "Cabo Surf Hotel & Spa", "Krystal Grand Los Cabos", "Santa María Hotel & Suites", "Hyatt Place Los Cabos", "Royal Decameron Los Cabos", "Hyatt Ziva Los Cabos", "Posada Real Los Cabos", "Viceroy Los Cabos", "GR Solaris Lighthouse Los Cabos", "Casa Natalia", "Tropicana Los Cabos, Tapestry Collection by Hilton", "Royal Solaris Los Cabos All Inclusive Resort & Spa", "Cabo Azul Resort", "Vidanta Los Cabos", "Palmilla Estates", "El Encanto Inn & Suites", "Hotel Casa Ceci Inn", "Hotel Posada Señor Mañana", "Drift San José del Cabo", "Hotel Aeropuerto Los Cabos", "Hotel & Suites Las Palmas", "Six Two Four Urban Beach Hotel", "Hotel Posada Terranova", "Marisol Hotel Boutique", "Acre Resort", "Hotel El Ganzo", "La Marina Inn", "Secrets Puerto Los Cabos Golf & Spa Resort", "JW Marriott Los Cabos Beach Resort & Spa", "Zadún, A Ritz-Carlton Reserve", "Casa Maat at JW Marriott", "Fundadores Puerto Los Cabos", "Puerto Los Cabos private villa"];
  if (MODAL && init.stay) F.address = init.stay;
  function textInput(key, type, ac, extra) {
    var i = el(type === 'textarea' ? 'textarea' : 'input', Object.assign({ id: 'bk-' + key, class: 'in5', name: key, autocomplete: ac }, type === 'textarea' ? { rows: '3' } : { type: type }, extra || {}));
    if (key === 'address') {
      var list = document.createElement('datalist');
      list.id = MODAL ? 'pd-modal-stays' : 'pd-page-stays';
      stays.forEach(function(name){list.appendChild(new Option(name,name));});
      form.appendChild(list);
      i.setAttribute('list',list.id);
    }
    i.value = F[key] || '';
    i.addEventListener('input', function () { F[key] = i.value; markStarted(key); clearErr(key); if (key === 'address') { paintCard(); paintPay(); } });
    return i;
  }
  function build() {
    root.innerHTML = '';
    root.classList.add('bk5-root');
    form = el('form', { class: 'bk5', novalidate: true, 'aria-label': t('Book your visit', 'Reserva tu visita') });
    // Step heading: the booking sheet shows its own, a page shows this one.
    stepHead = el('div', { class: 'bk5-stephead', hidden: MODAL || null });
    stepHead.innerHTML = '<button type="button" class="bk5-back" hidden><span aria-hidden="true">&larr;</span> ' + t('Back', 'Atrás') + '</button><p class="bk5-kick"></p><h2 class="bk5-st" tabindex="-1"></h2>';
    $('.bk5-back', stepHead).onclick = function () { goStep(1); };
    card = el('div', { class: 'bk5-card' });
    editBox = el('div', { class: 'bk5-edit', id: 'bk5-edit', hidden: true });
    ivBox = el('div', { class: 'bk5-ivbox', hidden: true });
    form.appendChild(stepHead); form.appendChild(card); form.appendChild(editBox); form.appendChild(ivBox);

    var ol = el('ol', { class: 'bk5-fields' });
    ol.appendChild(field('address', t('Hotel or address', 'Hotel o dirección'),
      textInput('address', 'text', 'street-address', { placeholder: t('e.g. Hotel name, villa or street', 'p. ej. nombre del hotel, villa o calle'), 'aria-required': 'true' }),
      t('Type any hotel, resort, villa or home. Room number optional.', 'Escribe cualquier hotel, resort, villa o casa. El número de habitación es opcional.')));
    ol.appendChild(field('items', t('What do you need?', '¿Qué necesitas?'),
      textInput('items', 'textarea', 'off', { placeholder: t('Products and quantities, e.g. Pedialyte x4, ibuprofen 400 mg x1', 'Productos y cantidades, p. ej. Electrolit x4, ibuprofeno 400 mg x1'), 'aria-required': 'true' }),
      t('Prescription medicines need a valid prescription: you can send a photo on WhatsApp.', 'Los medicamentos con receta requieren receta válida: puedes enviar una foto por WhatsApp.')));
    ol.appendChild(whenField());
    ol.appendChild(field('name', t('Full name', 'Nombre completo'), textInput('name', 'text', 'name', { 'aria-required': 'true' })));
    ol.appendChild(phoneField());
    ol.appendChild(field('email', t('Email', 'Correo electrónico'), textInput('email', 'email', 'email', { inputmode: 'email', 'aria-required': 'true' }), t('For your receipt and confirmation. No account needed.', 'Para tu recibo y confirmación. No necesitas cuenta.')));
    form.appendChild(ol);

    var notes = el('details', { class: 'bk5-notes' });
    notes.appendChild(el('summary', {}, t('Room number or a note', 'Habitación o una nota') + ' <span class="bk5-opt">' + t('(optional)', '(opcional)') + '</span>'));
    var ni = textInput('notes', 'textarea', 'off', { 'aria-label': t('Room number or a note for our team', 'Habitación o nota para el equipo') });
    notes.appendChild(ni);
    if (F.notes) notes.open = true;
    form.appendChild(notes);

    payBox = el('div', { class: 'bk5-pay' });
    form.appendChild(payBox);
    var hp = el('input', { type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off', class: 'bk5-hp', 'aria-hidden': 'true' });
    form.appendChild(hp);
    btn = el('button', { type: 'submit', class: 'b5 b5-block b5-lg bk5-go' });
    form.appendChild(btn);
    form.appendChild(el('p', { class: 'bk5-fine' }));
    statusEl = el('p', { class: 'bk5-status', role: 'status', 'aria-live': 'polite' });
    form.appendChild(statusEl);
    var alt = el('p', { class: 'bk5-alt' }, t('Prefer to talk first? ', '¿Prefieres hablar antes? '));
    var wb = el('button', { type: 'button', class: 'lk5' }, t('Message us on WhatsApp', 'Escríbenos por WhatsApp'));
    wb.onclick = function () { openWa(t('Hi! I would like to book: ', '¡Hola! Quiero reservar: ') + title() + (needsAddress() && F.address ? ' · ' + F.address : ''), 'booking_alt'); };
    alt.appendChild(wb); form.appendChild(alt);
    // Pharmacy: the same list can go straight to WhatsApp instead.
    var wl = el('button', { type: 'button', class: 'b5 b5-out b5-block bk5-walist' }, ICON.wa + '<span>' + t('Send list on WhatsApp', 'Enviar lista por WhatsApp') + '</span>');
    wl.onclick = function () { openWa(t('Hi! I need a pharmacy delivery quote.', '¡Hola! Necesito una cotización de farmacia a domicilio.') + (F.items.trim() ? '\n' + F.items.trim() : '') + (F.address.trim() ? '\n' + t('Deliver to: ', 'Entregar en: ') + F.address.trim() : ''), 'pharmacy_list'); };
    form.insertBefore(wl, alt);
    form.addEventListener('submit', function (e) { e.preventDefault(); if (hp.value) return; submit(); });
    root.appendChild(form);
    paintAll();
  }

  function whenField() {
    var li = el('li', { class: 'bk5-f', 'data-f': 'when' });
    var fs = el('fieldset', { class: 'bk5-when', 'aria-describedby': 'bk-when-note bk-when-err' });
    fs.appendChild(el('legend', { class: 'bk5-l' }));
    var opts = el('div', { class: 'bk5-opts' });
    [['next', ''], ['pick', '']].forEach(function (o) {
      var lab = el('label', { class: 'bk5-opt5' });
      var r = el('input', { type: 'radio', name: 'when', value: o[0] });
      r.checked = S.when === o[0];
      r.onchange = function () { S.when = o[0]; markStarted('when'); clearErr('when'); paintWhen(); if (o[0] === 'next') emit('select_date', { service: svcKey(), when: 'next' }); };
      lab.appendChild(r); lab.appendChild(el('span', { class: 'bk5-opt5-t' }));
      opts.appendChild(lab);
    });
    fs.appendChild(opts);
    var pick = el('div', { class: 'bk5-pick', hidden: true });
    var days = el('div', { class: 'bk5-days', role: 'radiogroup', 'aria-label': t('Day', 'Día') });
    [['today', t('Today', 'Hoy')], ['tomorrow', t('Tomorrow', 'Mañana')], ['other', t('Other date', 'Otra fecha')]].forEach(function (o) {
      var lab = el('label', { class: 'chip5' });
      var r = el('input', { type: 'radio', name: 'day', value: o[0] });
      r.onchange = function () { S.day = o[0]; clearErr('when'); paintWhen(); if (o[0] === 'other') { var di = $('#bk-date', root); if (di) di.focus(); } };
      lab.appendChild(r); lab.appendChild(el('span', {}, o[1]));
      days.appendChild(lab);
    });
    pick.appendChild(days);
    var dateWrap = el('div', { class: 'bk5-date', hidden: true });
    dateWrap.appendChild(el('label', { for: 'bk-date', class: 'bk5-sl' }, t('Date', 'Fecha')));
    var di = el('input', { id: 'bk-date', type: 'date', class: 'in5' });
    di.onchange = di.oninput = function () { S.other = di.value; clearErr('when'); paintSlots(); paintCard(); };
    dateWrap.appendChild(di); pick.appendChild(dateWrap);
    var slotWrap = el('div', { class: 'bk5-slot' });
    slotWrap.appendChild(el('label', { for: 'bk-slot', class: 'bk5-sl' }, t('Preferred time', 'Hora preferida')));
    var sel = el('select', { id: 'bk-slot', class: 'in5' });
    sel.onchange = function () { S.slot = sel.value; clearErr('when'); paintCard(); if (S.slot) emit('select_date', { service: svcKey(), when: 'pick', day: S.day }); };
    slotWrap.appendChild(sel); pick.appendChild(slotWrap);
    pick.appendChild(el('p', { class: 'bk5-hint bk5-tz' }));
    fs.appendChild(pick);
    fs.appendChild(el('p', { class: 'note5', id: 'bk-when-note' }));
    fs.appendChild(el('p', { class: 'err5', id: 'bk-when-err', hidden: true }));
    li.appendChild(fs);
    return li;
  }

  function phoneField() {
    var li = el('li', { class: 'bk5-f', 'data-f': 'phone' });
    li.appendChild(el('label', { class: 'bk5-l', for: 'bk-phone' }, t('Phone or WhatsApp', 'Teléfono o WhatsApp')));
    var row = el('div', { class: 'bk5-tel' });
    var cc = el('select', { id: 'bk-cc', class: 'in5', 'aria-label': t('Country code', 'Código de país'), autocomplete: 'tel-country-code' });
    [['+1', t('+1 US / Canada', '+1 EE. UU. / Canadá')], ['+52', t('+52 Mexico', '+52 México')], ['other', t('Other country', 'Otro país')]].forEach(function (o) {
      var op = el('option', { value: o[0] }, o[1]); if (F.cc === o[0]) op.selected = true; cc.appendChild(op);
    });
    var ph = textInput('phone', 'tel', F.cc === 'other' ? 'tel' : 'tel-national', { inputmode: 'tel', 'aria-required': 'true' });
    cc.onchange = function () { F.cc = cc.value; ph.setAttribute('autocomplete', F.cc === 'other' ? 'tel' : 'tel-national'); ph.placeholder = phHint(); clearErr('phone'); };
    ph.placeholder = phHint();
    row.appendChild(cc); row.appendChild(ph); li.appendChild(row);
    li.appendChild(el('p', { class: 'bk5-hint', id: 'bk-phone-hint' }, t('We confirm your visit by phone or WhatsApp.', 'Confirmamos tu visita por teléfono o WhatsApp.')));
    li.appendChild(el('p', { class: 'err5', id: 'bk-phone-err', hidden: true }));
    ph.setAttribute('aria-describedby', 'bk-phone-hint bk-phone-err');
    return li;
  }
  function phHint() { return F.cc === 'other' ? '+44 20 1234 5678' : F.cc === '+52' ? '624 123 4567' : '555 123 4567'; }
  function fullPhone() {
    var p = F.phone.trim();
    if (F.cc === 'other' || /^\+/.test(p) || /^00/.test(p)) return p;
    return F.cc + ' ' + p;
  }

  // ---------- painting ----------
  function paintAll() { paintStepHead(); paintCard(); paintEdit(); paintIv(); paintFields(); paintWhen(); paintPay(); var wl = $('.bk5-walist', form), alt = $('.bk5-alt', form); if (wl) wl.hidden = !isPharm(); if (alt) alt.hidden = isPharm(); }
  function stepInfo() {
    if (!stepped()) return { n: 0, of: 0, kicker: t('Request · nothing charged now', 'Solicitud · sin cobro ahora'), title: title() };
    if (S.step === 1) return { n: 1, of: 2, kicker: t('1 of 2 · Your visit', '1 de 2 · Tu visita'), title: S.svc === 'iv' ? t('Your IV visit', 'Tu visita de sueroterapia') : t('When works for you?', '¿Cuándo te viene bien?') };
    return { n: 2, of: 2, kicker: t('2 of 2 · Your details', '2 de 2 · Tus datos'), title: payTotal() ? t('Your details and payment', 'Tus datos y pago') : t('Your details', 'Tus datos') };
  }
  function paintStepHead() {
    var i = stepInfo();
    stepHead.hidden = MODAL || !i.n;
    $('.bk5-kick', stepHead).textContent = i.kicker; $('.bk5-st', stepHead).textContent = i.title;
    $('.bk5-back', stepHead).hidden = S.step !== 2;
  }
  function goStep(n, quiet) {
    if (!stepped()) n = 1;
    var moved = S.step !== n;
    S.step = n; editOpen = false;
    statusEl.textContent = '';
    paintAll();
    if (moved) emit('booking_step', { service: svcKey(), step: n });
    if (init && init.onStep) init.onStep(n, stepInfo());
    if (quiet || MODAL) return;   // the sheet moves focus to its own heading
    var h = $('.bk5-st', stepHead); stepHead.scrollIntoView({ block: 'start' }); if (h) h.focus({ preventScroll: true });
  }
  function paintCard() {
    var people = peopleText();
    card.innerHTML = '<div class="bk5-th">' + thumb() + '</div><div class="bk5-ct"><b>' + esc(title()) + '</b>'
      + '<span>' + ICON.pin + esc(placeText()) + '</span>'
      + (people ? '<span>' + ICON.user + esc(people) + '</span>' : '')
      + (S.svc ? '<span class="bk5-pr">' + esc(priceText()) + (payTotal() || listTotal() ? ' <small>' + t('tax incl.', 'IVA incl.') + '</small>' : '') + '</span>' : '')
      + (S.when === 'pick' && S.slot ? '<span class="bk5-wh">' + esc(whenLabel()) + '</span>' : '') + '</div>';
    if (stepped() && S.step === 2) {
      var c = el('button', { type: 'button', class: 'bk5-editbtn' }, t('Change', 'Cambiar'));
      c.setAttribute('aria-label', t('Change your visit: ', 'Cambiar tu visita: ') + title());
      c.onclick = function () { goStep(1); };
      card.appendChild(c); return;
    }
    var b = el('button', { type: 'button', class: 'bk5-editbtn', 'aria-expanded': String(editOpen), 'aria-controls': 'bk5-edit' }, editOpen ? t('Done', 'Listo') : t('Edit', 'Editar'));
    b.setAttribute('aria-label', (editOpen ? t('Close editing: ', 'Cerrar edición: ') : t('Edit service: ', 'Editar servicio: ')) + title());
    b.onclick = function () { setEdit(!editOpen); };
    card.appendChild(b);
  }
  function setEdit(open, focusFirst) {
    if (!S.svc) open = true;
    editOpen = open; editBox.hidden = !open; paintCard(); paintEdit();
    if (open && focusFirst !== false) { var f = editBox.querySelector('input,button,select'); if (f) f.focus(); }
    if (!open) { var e = $('.bk5-editbtn', card); if (e) e.focus(); }
    if (open) emit('booking_edit', { service: svcKey() });
  }
  function radioGroup(name, label, items, cur, onPick) {
    var fs = el('fieldset', { class: 'bk5-rg' }); fs.appendChild(el('legend', {}, label));
    items.forEach(function (o) {
      var lab = el('label', { class: 'bk5-ro' + (o[0] === cur ? ' on' : '') });
      var r = el('input', { type: 'radio', name: name, value: o[0] }); r.checked = o[0] === cur;
      r.onchange = function () { onPick(o[0]); };
      lab.appendChild(r); lab.appendChild(el('span', {}, '<b>' + esc(o[1]) + '</b>' + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '')));
      if (o[3]) lab.appendChild(el('em', {}, esc(o[3])));
      fs.appendChild(lab);
    });
    return fs;
  }
  function paintEdit() {
    editBox.hidden = !editOpen;
    if (!editOpen) return;
    var keep = document.activeElement && editBox.contains(document.activeElement) ? (document.activeElement.name || '') + '|' + (document.activeElement.value || document.activeElement.getAttribute('data-k') || '') : '';
    editBox.innerHTML = '';
    editBox.appendChild(radioGroup('svc', t('Service', 'Servicio'), [
      ['iv', t('IV therapy', 'Sueroterapia'), '', t('from $129', 'desde $129')],
      ['doctor', t('Doctor', 'Doctor'), t('At your hotel, at our clinic or by video', 'En tu hotel, en la clínica o por video'), t('from $59', 'desde $59')],
      ['pharmacy', t('Pharmacy delivery', 'Farmacia a domicilio'), t('Price confirmed before you pay', 'Precio confirmado antes de pagar'), t('Quote', 'Cotización')],
      ['nurse', t('Private nurse', 'Enfermera privada'), '', t('Quote', 'Cotización')],
      ['imaging', t('Portable X-ray', 'Rayos X portátiles'), '', t('Quote', 'Cotización')],
      ['aesthetic', t('Aesthetic medicine', 'Medicina estética'), t('Evaluation at our clinic', 'Valoración en nuestra clínica'), t('from $170', 'desde $170')]
    ], S.svc, function (v) {
      // No drip is chosen for the guest: picking IV therapy shows the drips to choose from.
      S.svc = v; S.step = 1;
      if (v === 'iv' && !ivCount()) { editOpen = false; S.moreIv = true; }
      changed();
    }));
    if (S.svc === 'doctor') {
      editBox.appendChild(radioGroup('mode', t('Where', 'Dónde'), [
        ['door', t('At your hotel, villa or home', 'En tu hotel, villa o casa'), t('English-speaking doctor comes to you', 'Un doctor bilingüe va a tu ubicación'), '$189'],
        ['clinic', t('At our downtown clinic', 'En nuestra clínica del centro'), t('Open 9 AM–11 PM', 'Abierta de 9:00 a 23:00'), '$99'],
        ['video', t('Video consultation', 'Videoconsulta'), t('From anywhere', 'Desde donde estés'), '$59']
      ], S.mode, function (v) { S.mode = v; changed(); }));
    }
    if (S.svc === 'aesthetic') {
      editBox.appendChild(radioGroup('aes', t('Treatment', 'Tratamiento'), AES.map(function (a) { return [a.id, a.name, '', a.price]; }), S.aes, function (v) { S.aes = v; changed(); }));
    }
    var done = el('button', { type: 'button', class: 'b5 b5-out bk5-done' }, t('Done', 'Listo'));
    done.onclick = function () { setEdit(false); };
    if (S.svc) editBox.appendChild(done);
    if (keep) { var same = $$('input,button', editBox).filter(function (x) { return (x.name || '') + '|' + (x.value || x.getAttribute('data-k') || '') === keep; })[0]; if (same) same.focus(); }
  }
  // IV visit (step 1): where, the drips chosen with [−] n [+], mixed drips and the group rate, with a live total.
  function paintIv() {
    var on = S.svc === 'iv' && onStep(1);
    ivBox.hidden = !on;
    if (!on) { ivBox.innerHTML = ''; return; }
    var keep = document.activeElement && ivBox.contains(document.activeElement) ? (document.activeElement.name || '') + '|' + (document.activeElement.value || document.activeElement.getAttribute('data-k') || '') : '';
    ivBox.innerHTML = '';
    if (S.svc === 'iv') {
      ivBox.appendChild(radioGroup('where', t('Where', 'Dónde'), [
        ['door', t('Hotel or villa', 'Hotel o villa'), t('6 or more IVs at one address: $119 each', '6 sueros o más en un domicilio: $119 c/u'), '$159'],
        ['clinic', t('Our clinic', 'Nuestra clínica'), t('Downtown Cabo San Lucas', 'Centro de Cabo San Lucas'), '$129']
      ], S.where, function (v) { S.where = v; changed(); }));
      var all = S.moreIv || !ivCount();
      var fs = el('fieldset', { class: 'bk5-rg bk5-drips' }); fs.appendChild(el('legend', {}, all ? t('Choose IV drips · one per guest', 'Elige los sueros · uno por persona') : t('Your IV drips · one per guest', 'Tus sueros · uno por persona')));
      DRIPS.filter(function (d) { return all || S.qty[d.id] > 0; }).forEach(function (d) {
        var row = el('div', { class: 'bk5-drip' + (S.qty[d.id] ? ' on' : '') });
        row.innerHTML = '<img src="/assets/iv/' + d.id + '-thumb.webp" alt="" width="44" height="44" loading="lazy"><span><b>' + esc(d.name) + '</b><small>' + (d.review ? t('$279 · doctor’s assessment first, not charged now', '$279 · valoración médica primero, no se cobra ahora') : money(dripUnit(d)) + (isGroup() && !d.noGroup ? t(' group rate', ' precio de grupo') : '')) + '</small></span>';
        var q = el('div', { class: 'stp5' });
        var minus = el('button', { type: 'button', 'data-k': d.id + '-', 'aria-label': t('One fewer ', 'Uno menos de ') + d.name }, '−');
        var n = el('output', { 'aria-live': 'polite', 'aria-label': d.name }, String(S.qty[d.id]));
        var plus = el('button', { type: 'button', 'data-k': d.id + '+', 'aria-label': t('One more ', 'Uno más de ') + d.name }, '+');
        minus.disabled = S.qty[d.id] === 0 || ivCount() === 1 && S.qty[d.id] === 1;
        plus.disabled = S.qty[d.id] >= 30;
        minus.onclick = function () { S.qty[d.id] = Math.max(0, S.qty[d.id] - 1); changed(); };
        plus.onclick = function () { S.qty[d.id] = Math.min(30, S.qty[d.id] + 1); changed(); };
        q.appendChild(minus); q.appendChild(n); q.appendChild(plus); row.appendChild(q); fs.appendChild(row);
      });
      ivBox.appendChild(fs);
      if (!all) {
        var more = el('button', { type: 'button', class: 'lk5 bk5-more', 'data-k': 'more' }, t('+ Add a different IV (mix drips)', '+ Agregar otro suero (combinar)'));
        more.onclick = function () { S.moreIv = true; paintIv(); var f = $('.bk5-drips button:not([disabled])', ivBox); if (f) f.focus(); };
        ivBox.appendChild(more);
      }
      var left = GROUP_MIN - groupCount();
      if (S.where === 'door' && left > 0 && groupCount() > 0) ivBox.appendChild(el('p', { class: 'note5' }, t('Add ' + left + ' more at the same address and every IV is $119. You can mix drips; NAD+ does not count.', 'Agrega ' + left + ' más en el mismo domicilio y cada suero cuesta $119. Puedes combinarlos; el NAD+ no cuenta.')));
      if (isGroup()) ivBox.appendChild(el('p', { class: 'note5 ok' }, t('Group rate applied: $119 per IV, tax included.', 'Precio de grupo aplicado: $119 por suero, IVA incluido.')));
      if (S.where === 'clinic' && groupCount() >= GROUP_MIN) ivBox.appendChild(el('p', { class: 'note5' }, t('The $119 group rate is for visits at your hotel or villa. At the clinic each IV is $129.', 'El precio de grupo de $119 es a domicilio. En la clínica cada suero cuesta $129.')));
      if (S.groupIntent && S.where === 'door' && !groupCount()) ivBox.appendChild(el('p', { class: 'note5' }, t('Group rate: 6 or more IVs at one address are $119 each, tax included. You can mix drips; NAD+ does not count.', 'Precio de grupo: 6 sueros o más en un mismo domicilio cuestan $119 c/u, IVA incluido. Puedes combinarlos; el NAD+ no cuenta.')));
      var n = ivCount(), amt = stepAmount();
      if (n) ivBox.appendChild(el('p', { class: 'bk5-ivtot', 'aria-live': 'polite' }, '<span>' + n + ' ' + (n === 1 ? t('guest', 'persona') : t('guests', 'personas')) + (S.qty['nad-plus'] ? '<small>' + t('NAD+ is confirmed after an assessment, not charged now', 'El NAD+ se confirma tras una valoración y no se cobra ahora') + '</small>' : '') + '</span><b>' + (amt ? money(amt) + ' USD' : t('Assessment first', 'Valoración primero')) + '</b>'));
    }
    if (keep) { var same = $$('input,button', ivBox).filter(function (x) { return (x.name || '') + '|' + (x.value || x.getAttribute('data-k') || '') === keep; })[0]; if (same) same.focus(); }
  }
  // The visit price shown in step 1 (tax included, no tip; NAD+ is not charged when booking).
  function stepAmount() {
    if (S.svc === 'iv') { var n = 0; DRIPS.forEach(function (d) { if (S.qty[d.id] && !d.review) n += S.qty[d.id] * dripUnit(d); }); return n; }
    return listTotal();
  }
  function changed() { markStarted('edit'); paintAll(); }
  function show(key, on) { var li = $('[data-f="' + key + '"]', form); if (li) li.hidden = !on; }
  function paintFields() {
    // Step 1: the visit (service and time). Step 2: where, who and payment. Quotes show everything at once.
    show('address', needsAddress() && onStep(2));
    show('items', isPharm());
    // Pharmacy quote: hotel or address, the list and a phone. No date, no email needed.
    show('when', !isPharm() && onStep(1));
    if (isPharm()) S.when = 'next';
    show('name', onStep(2));
    show('phone', onStep(2));
    show('email', (!isPharm() || !!F.email) && onStep(2));
    var nt = $('.bk5-notes', form); if (nt) nt.hidden = !onStep(2);
    payBox.hidden = !onStep(2);
    var pharm = isPharm();
    $('[data-f="name"] .bk5-l', form).innerHTML = esc(t('Full name', 'Nombre completo')) + (pharm ? ' <span class="bk5-opt">' + t('(optional)', '(opcional)') + '</span>' : '');
    $('[data-f="email"] .bk5-l', form).innerHTML = esc(t('Email', 'Correo electrónico')) + (pharm ? ' <span class="bk5-opt">' + t('(optional)', '(opcional)') + '</span>' : '');
    $('#bk-name', form).setAttribute('aria-required', String(!pharm));
    $('#bk-email', form).setAttribute('aria-required', String(!pharm));
    $('#bk-phone-hint', form).textContent = pharm ? t('We send your quote by WhatsApp or phone.', 'Te enviamos la cotización por WhatsApp o llamada.') : t('We confirm your visit by phone or WhatsApp.', 'Confirmamos tu visita por teléfono o WhatsApp.');
    $('[data-f="address"] .bk5-l', form).textContent = pharm ? t('Delivery address or hotel', 'Dirección de entrega u hotel') : t('Hotel or address', 'Hotel o dirección');
  }
  function paintWhen() {
    var li = $('[data-f="when"]', form);
    var legend = isPharm() ? t('When do you need it?', '¿Cuándo lo necesitas?') : isVideo() ? t('When would you like your video call?', '¿Cuándo quieres tu videoconsulta?') : atClinic() ? t('When would you like to come in?', '¿Cuándo quieres venir?') : t('When would you like us to come?', '¿Cuándo quieres que vayamos?');
    $('legend', li).textContent = legend;
    var labels = {
      next: [isPharm() ? t('As soon as possible', 'Lo antes posible') : t('Next available', 'Primera disponibilidad'), atClinic() ? t('We tell you the first open time', 'Te damos la primera hora libre') : t('Our team calls or messages you with the earliest time', 'Te llamamos o escribimos con la hora más próxima')],
      pick: [t('Pick a time', 'Elegir hora'), t('Choose the day and time, Los Cabos time', 'Elige día y hora, hora de Los Cabos')]
    };
    $$('.bk5-opt5', li).forEach(function (lab) { var r = $('input', lab); r.checked = S.when === r.value; lab.classList.toggle('on', r.checked); $('.bk5-opt5-t', lab).innerHTML = '<b>' + esc(labels[r.value][0]) + '</b><small>' + esc(labels[r.value][1]) + '</small>'; });
    var pick = $('.bk5-pick', li); pick.hidden = S.when !== 'pick';
    $('#bk-when-note', li).textContent = isPharm() ? t('We confirm stock, price and delivery time before you pay.', 'Confirmamos existencias, precio y hora de entrega antes de que pagues.') : t('We\'ll confirm your visit time by phone or WhatsApp.', 'Confirmaremos la hora de tu visita por teléfono o WhatsApp.');
    $('.bk5-tz', li).textContent = atClinic() ? t('Los Cabos time. Clinic hours 9 AM–11 PM.', 'Hora de Los Cabos. Clínica de 9:00 a 23:00.') : t('Los Cabos time (Mountain Standard Time, UTC−7).', 'Hora de Los Cabos (UTC−7).');
    // "Today" disappears when nothing is left today (e.g. the clinic after 9:30 PM).
    var now = caboNow(), todayLeft = slotsFor(ymd(now)).length > 0;
    if (!todayLeft && S.day === 'today') S.day = 'tomorrow';
    $$('.bk5-days input', li).forEach(function (r) { r.checked = S.day === r.value; r.parentNode.classList.toggle('on', r.checked); if (r.value === 'today') { r.disabled = !todayLeft; r.parentNode.hidden = !todayLeft; } });
    var dw = $('.bk5-date', li); dw.hidden = S.day !== 'other';
    var di = $('#bk-date', li); di.min = ymd(addDays(now, 2)); di.max = ymd(addDays(now, 90)); if (S.other) di.value = S.other;
    paintSlots(); paintCard();
  }
  function paintSlots() {
    var sel = $('#bk-slot', form), day = pickedDay(), list = day ? slotsFor(day) : [];
    sel.innerHTML = '';
    sel.appendChild(el('option', { value: '' }, day ? t('Choose a time', 'Elige una hora') : t('Choose a date first', 'Primero elige la fecha')));
    var groups = {};
    list.forEach(function (s) {
      var h = +s.slice(0, 2), g = h < 7 ? t('Overnight', 'Madrugada') : h < 12 ? t('Morning', 'Mañana') : h < 18 ? t('Afternoon', 'Tarde') : t('Evening', 'Noche');
      if (!groups[g]) { groups[g] = el('optgroup', { label: g }); sel.appendChild(groups[g]); }
      var o = el('option', { value: s }, fmtSlot(s)); if (s === S.slot) o.selected = true; groups[g].appendChild(o);
    });
    if (S.slot && list.indexOf(S.slot) < 0) S.slot = '';
    sel.disabled = !day;
  }
  function paintPay() {
    var now = payTotal(), tip = tipAmount();
    payBox.innerHTML = '';
    var notes = [];
    if (S.svc === 'iv' && S.qty['nad-plus']) notes.push(t('NAD+ is not charged now: our doctor reviews your health first and confirms it with you.', 'El NAD+ no se cobra ahora: nuestro médico revisa tu salud primero y lo confirma contigo.'));
    if (coverageFirst()) notes.push(t('For La Ribera and the East Cape we confirm coverage before anything is charged.', 'Para La Ribera y Cabo del Este confirmamos cobertura antes de cobrar.'));
    if (needsAddress() && REGIONAL.test(F.address) && (S.svc === 'doctor' || S.svc === 'nurse' || S.svc === 'imaging')) notes.push(t('In La Paz and Costa Palmas we offer IV therapy, pharmacy delivery and video consultations only.', 'En La Paz y Costa Palmas solo ofrecemos sueroterapia, farmacia a domicilio y videoconsultas.'));
    if (isPharm()) notes.push(t('Nothing is charged now. Free delivery on orders over $99 USD in Los Cabos; we confirm stock, price and delivery time first.', 'No se cobra nada ahora. Envío gratis en pedidos de más de $99 USD en Los Cabos; primero confirmamos existencias, precio y hora de entrega.'));
    if (now) {
      // Tip: none by default, percentages optional (owner approved 2026-12-13). Folded until the guest opens it or has chosen one.
      var tipOpen = S.tipOpen || (S.tip !== 0 && S.tip !== '0');
      var tgl = el('button', { type: 'button', class: 'bk5-tipadd', 'aria-expanded': String(tipOpen), 'aria-controls': 'bk-tips' }, (tip ? t('Tip for the care team', 'Propina para el equipo') + ' · ' + money(tip) : t('Tip for the care team (optional)', 'Propina para el equipo (opcional)')) + ' <span aria-hidden="true">' + (tipOpen ? '&minus;' : '+') + '</span>');
      tgl.onclick = function () { S.tipOpen = !tipOpen; paintPay(); var b = $('.bk5-tipadd', form); if (b) b.focus(); };
      payBox.appendChild(tgl);
      var tips = el('fieldset', { class: 'bk5-tips', id: 'bk-tips' });
      tips.hidden = !tipOpen;
      tips.appendChild(el('legend', { class: 'sr5' }, t('Tip for the care team', 'Propina para el equipo')));
      var row = el('div', { class: 'bk5-tiprow' });
      TIP_PCTS.concat(['other']).forEach(function (v) {
        var lab = el('label', { class: 'chip5' + (String(S.tip) === String(v) ? ' on' : '') });
        var r = el('input', { type: 'radio', name: 'tip', value: String(v) }); r.checked = String(S.tip) === String(v);
        r.onchange = function () { S.tip = v === 'other' ? 'other' : v; S.tipSet = true; paintPay(); var f = v === 'other' ? $('#bk-tip-other', form) : $('input[name=tip]:checked', form); if (f) f.focus(); };
        lab.appendChild(r); lab.appendChild(el('span', {}, v === 'other' ? t('Other', 'Otra') : v ? v + '%' : t('No tip', 'Sin propina')));
        row.appendChild(lab);
      });
      tips.appendChild(row);
      if (S.tip === 'other') {
        var oi = el('input', { id: 'bk-tip-other', class: 'in5 bk5-tipin', type: 'text', inputmode: 'decimal', 'aria-label': t('Tip amount in USD', 'Propina en USD'), placeholder: t('Amount in USD', 'Monto en USD') });
        oi.value = S.tipOther;
        oi.oninput = function () { S.tipOther = oi.value; paintTotal(); };
        tips.appendChild(oi);
      }
      tips.appendChild(el('p', { class: 'bk5-sum' }));
      payBox.appendChild(tips);
      var pol = (PAY.policy && PAY.policy[ES ? 'es' : 'en']) || [];
      var ag = el('div', { class: 'chk5 bk5-agree' });
      var cb = el('input', { type: 'checkbox', id: 'bk-agree', 'aria-describedby': 'bk-agree-err' }); cb.checked = S.agree;
      cb.onchange = function () { S.agree = cb.checked; clearErr('agree'); };
      ag.appendChild(cb);
      ag.appendChild(el('label', { for: 'bk-agree' }, t('I accept the ', 'Acepto la ') + '<a href="/refund-policy/" target="_blank" rel="noopener">' + t('cancellation and refund policy', 'política de cancelación y reembolso') + '</a>. ' + t('If we cannot attend you, we refund 100%.', 'Si no podemos atenderte, te reembolsamos el 100 %.')));
      payBox.appendChild(ag);
      payBox.appendChild(el('p', { class: 'err5', id: 'bk-agree-err', hidden: true }));
      var md = el('details', { class: 'bk5-merchant' });
      md.innerHTML = '<summary>' + t('Who charges and the cancellation policy', 'Quién cobra y política de cancelación') + '</summary><p><b>' + t('Charged by', 'Cobra') + ':</b> ' + esc(PAY.merchant || '') + '</p>' + (pol.length ? '<ul>' + pol.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + (PAY.mode === 'test' ? '<p><b>TEST MODE</b></p>' : '');
      payBox.appendChild(md);
    }
    notes.forEach(function (n) { payBox.appendChild(el('p', { class: 'note5' }, esc(n))); });
    paintTotal();
  }
  function paintTotal() {
    var now = payTotal(), tip = tipAmount(), sum = now + tip;
    var s = $('.bk5-sum', payBox); if (s) s.innerHTML = t('Services', 'Servicios') + ' ' + money(now) + (tip ? ' + ' + t('tip', 'propina') + ' ' + money(tip) : '') + ' = <b>' + money(sum) + ' USD</b>';
    if (busy) return;
    if (!S.svc) { btn.innerHTML = t('Choose a service', 'Elige un servicio'); btn.disabled = false; return; }
    var fine0 = $('.bk5-fine', form);
    if (stepped() && S.step === 1) {
      var amt = stepAmount();
      btn.innerHTML = S.svc === 'iv' && !ivCount() ? '<span>' + t('Choose an IV to continue', 'Elige un suero para continuar') + '</span>'
        : '<span>' + t('Continue', 'Continuar') + (amt ? ' · ' + money(amt) + ' USD' : '') + '</span><span class="ar5" aria-hidden="true">&rarr;</span>';
      if (fine0) fine0.textContent = amt ? t('Tax included · Nothing is charged in this step', 'IVA incluido · En este paso no se cobra nada') : t('Nothing is charged in this step', 'En este paso no se cobra nada');
      return;
    }
    if (now) btn.innerHTML = ICON.lock + '<span>' + t('Continue to payment', 'Continuar al pago') + ' · ' + money(sum) + ' USD</span>';
    else btn.innerHTML = '<span>' + (isPharm() ? t('Request a quote', 'Solicitar cotización') : S.svc === 'nurse' || S.svc === 'imaging' ? t('Request a quote', 'Solicitar cotización') : t('Send booking request', 'Enviar solicitud de reserva')) + '</span>';
    var fine = $('.bk5-fine', form); if (!fine) { fine = el('p', { class: 'bk5-fine' }); btn.parentNode.insertBefore(fine, btn.nextSibling); }
    fine.innerHTML = now ? t('Tax included · Secure checkout by Stripe', 'IVA incluido · Pago seguro con Stripe')
      : payKnown && !(PAY && PAY.mode) && listTotal() ? t('Nothing is charged now. Our team confirms your time and sends a secure payment link.', 'No se cobra nada ahora. Nuestro equipo confirma tu horario y te envía un enlace de pago seguro.')
      : t('Nothing is charged now.', 'No se cobra nada ahora.');
  }

  // ---------- validation & submit ----------
  function setErr(key, msg) {
    var e = $('#bk-' + key + '-err', form); if (!e) return;
    e.textContent = msg; e.hidden = !msg;
    var inp = key === 'when' ? null : key === 'agree' ? $('#bk-agree', form) : $('#bk-' + key, form);
    if (inp) { if (msg) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
  }
  function clearErr(key) { setErr(key, ''); }
  function validate() {
    var bad = [], pharm = isPharm();
    if (needsAddress() && F.address.trim().length < 2) bad.push(['address', t('Tell us your hotel or address.', 'Indica tu hotel o dirección.')]);
    if (needsAddress() && REGIONAL.test(F.address) && (S.svc === 'doctor' || S.svc === 'nurse' || S.svc === 'imaging')) bad.push(['address', t('This service is not available in that area. Choose IV therapy, pharmacy or a video consultation, or message us.', 'Este servicio no está disponible en esa zona. Elige sueroterapia, farmacia o videoconsulta, o escríbenos.')]);
    if (pharm && F.items.trim().length < 2) bad.push(['items', t('Tell us what you need.', 'Dinos qué necesitas.')]);
    if (S.when === 'pick') { if (!pickedDay()) bad.push(['when', t('Choose a date.', 'Elige una fecha.')]); else if (!S.slot) bad.push(['when', t('Choose a time, or select Next available.', 'Elige una hora, o selecciona Primera disponibilidad.')]); }
    if (!pharm && F.name.trim().length < 2) bad.push(['name', t('Enter your full name.', 'Escribe tu nombre completo.')]);
    if (F.phone.replace(/\D/g, '').length < 7 || fullPhone().replace(/\D/g, '').length < 8) bad.push(['phone', t('Enter a phone number we can call or message.', 'Escribe un teléfono al que podamos llamar o escribir.')]);
    var em = F.email.trim();
    if ((!pharm || em) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) bad.push(['email', t('Enter a valid email, like name@example.com.', 'Escribe un correo válido, como nombre@ejemplo.com.')]);
    if (payTotal() && !S.agree) bad.push(['agree', t('Please accept the cancellation policy to continue.', 'Acepta la política de cancelación para continuar.')]);
    return bad;
  }
  function showErrors(bad) {
    // An error on the other step brings that step back first.
    if (bad.length && stepped()) { var need = bad[0][0] === 'when' ? 1 : 2; if (S.step !== need) goStep(need, true); }
    ['address', 'items', 'when', 'name', 'phone', 'email', 'agree'].forEach(clearErr);
    bad.forEach(function (b) { setErr(b[0], b[1]); });
    if (!bad.length) return;
    var k = bad[0][0], f = k === 'when' ? ($('#bk-slot', form).disabled ? $('#bk-date', form) : $('#bk-slot', form)) : k === 'agree' ? $('#bk-agree', form) : $('#bk-' + k, form);
    if (f && f.offsetParent === null) f = $('[data-f="' + k + '"] input', form);
    if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'center' }); }
    statusEl.textContent = t('Please check the highlighted field.', 'Revisa el campo marcado.');
  }
  function body() {
    var drips = {};
    if (S.svc === 'iv') DRIPS.forEach(function (d) { if (S.qty[d.id]) drips[d.id] = S.qty[d.id]; });
    var doc = S.svc === 'doctor' && S.mode !== 'video';
    return {
      ref: ref, lang: ES ? 'es' : 'en',
      where: atClinic() ? 'clinic' : 'door',
      drips: drips, guests: S.svc === 'iv' ? ivCount() : 0,
      doctor: doc, video: isVideo(), pharmacy: isPharm(), pharmacyList: isPharm() ? F.items.trim() : '',
      nurse: S.svc === 'nurse', imaging: S.svc === 'imaging', aesthetics: S.svc === 'aesthetic' ? [S.aes] : [],
      when: S.when, day: S.when === 'pick' ? pickedDay() : '', slot: S.when === 'pick' ? S.slot : '',
      name: F.name.trim(), phone: fullPhone(), email: F.email.trim(),
      area: needsAddress() ? (AREAS[S.areaSlug] || '') : '', address: needsAddress() ? F.address.trim() : '',
      notes: F.notes.trim(), tip: String(S.tip), tipUsd: S.tip === 'other' ? S.tipOther : '',
      referrer: window.PD_REF || '', page: location.origin + location.pathname
    };
  }
  // A snapshot to show after Stripe and to edit after a cancelled payment (this tab only, never sent anywhere).
  function snapshot(r, b) {
    return { ref: r, at: Date.now(), S: S, F: F, absDay: S.when === 'pick' ? pickedDay() : '', view: { title: title(), place: placeText(), people: peopleText(), when: whenLabel(), whenPicked: S.when === 'pick', total: payTotal() + tipAmount(), svc: svcKey() }, pay: { ref: r, lang: b.lang, where: b.where, drips: b.drips, doctor: b.doctor, video: b.video, tip: b.tip, tipUsd: b.tipUsd } };
  }
  function submit() {
    if (busy) return;
    if (!S.svc) { setEdit(true); return; }
    if (S.svc === 'aesthetic' && !S.aes) { setEdit(true); statusEl.textContent = t('Choose a treatment.', 'Elige un tratamiento.'); return; }
    if (S.svc === 'iv' && !ivCount()) {
      if (S.step !== 1) goStep(1, true);
      statusEl.textContent = t('Choose at least one IV drip.', 'Elige al menos un suero.');
      var fd = $('.bk5-drips button:not([disabled])', ivBox); if (fd) fd.focus();
      return;
    }
    // Step 1 checks only the visit, then moves to the guest's details.
    if (stepped() && S.step === 1) {
      var b1 = validate().filter(function (x) { return x[0] === 'when'; });
      if (b1.length) { showErrors(b1); return; }
      markStarted('when'); goStep(2); return;
    }
    var bad = validate();
    if (bad.length) { showErrors(bad); emit('booking_error', { service: svcKey(), field: bad[0][0] }); return; }
    ['address', 'items', 'when', 'name', 'phone', 'email', 'agree'].forEach(clearErr);
    if (!ref) ref = newRef();
    var b = body(), paying = payTotal() > 0, payload = JSON.stringify(b);
    busy = true; btn.disabled = true; btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = '<span>' + (paying ? t('Opening secure checkout…', 'Abriendo pago seguro…') : t('Sending…', 'Enviando…')) + '</span>';
    statusEl.textContent = '';
    var call = function () { return fetch('/api/book/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload }); };
    // A lost answer is retried once with the same folio: the server sends one email and opens one checkout.
    call().catch(function () { return new Promise(function (ok) { setTimeout(ok, 1200); }).then(call); })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j || {} }; }, function () { return { ok: false, j: {} }; }); })
      .then(function (res) {
        var j = res.j;
        if (res.ok && j.ok) {
          if (j.ref) ref = j.ref;
          var snap = snapshot(ref, b);
          store('pd-bk', snap);
          requested(b);
          if (j.url) {
            store('pd-pay', snap.pay);
            emit('begin_checkout', { value: payTotal() + tipAmount(), currency: 'USD', service: svcKey(), drips: dripIds(), where: b.where, entry: entryPath() });
            submitted = true;
            location.href = j.url; return;
          }
          submitted = true;
          doneScreen(snap, j.payError);
          return;
        }
        busy = false; btn.disabled = false; btn.removeAttribute('aria-busy'); paintTotal();
        if (j.field) {
          var map = { date: 'when', time: 'when', area: 'address', items: isPharm() ? 'items' : 'edit', guests: 'edit' };
          var k = map[j.field] || j.field;
          if (k === 'edit') { if (stepped()) goStep(1, true); if (S.svc !== 'iv') setEdit(true); statusEl.textContent = t('Please check your selection.', 'Revisa tu selección.'); return; }
          var msg = k === 'address' && /area/i.test(j.error || '') ? t('This service is not available in that area. Choose IV therapy, pharmacy or a video consultation, or message us.', 'Este servicio no está disponible en esa zona. Elige sueroterapia, farmacia o videoconsulta, o escríbenos.')
            : k === 'when' ? t('That time is no longer available. Choose a later time or Next available.', 'Esa hora ya no está disponible. Elige una hora más tarde o Primera disponibilidad.')
            : t('Please check this field.', 'Revisa este campo.');
          showErrors([[k, msg]]);
          return;
        }
        failed();
      })
      .catch(function () { busy = false; btn.disabled = false; btn.removeAttribute('aria-busy'); paintTotal(); failed(); });
  }
  function failed() {
    statusEl.innerHTML = '';
    statusEl.appendChild(document.createTextNode(t('We could not send it. Nothing was charged and your details are still here: try again, or ', 'No pudimos enviarla. No se cobró nada y tus datos siguen aquí: intenta de nuevo o ')));
    var w = el('button', { type: 'button', class: 'lk5' }, t('send it on WhatsApp', 'envíala por WhatsApp'));
    w.onclick = function () { openWa(t('Hi! I would like to book: ', '¡Hola! Quiero reservar: ') + title() + ' · ' + whenLabel() + (needsAddress() ? ' · ' + F.address : '') + ' · ' + F.name, 'booking_failed'); };
    statusEl.appendChild(w); statusEl.appendChild(document.createTextNode('.'));
    emit('booking_failed', { service: svcKey() });
  }
  var sentRef = '';
  function requested(b) {
    if (sentRef === ref) return; sentRef = ref;
    emit('generate_lead', { method: 'online_booking', currency: 'USD', value: listTotal() });
    emit(isPharm() ? 'pharmacy_request' : 'booking_request', { service: svcKey(), drips: dripIds(), where: b.where, when: S.when, entry: entryPath() });
  }

  // ---------- screens after sending ----------
  function statusList(items) { return '<ul class="bk5-states">' + items.map(function (i) { return '<li class="' + (i[0] ? 'ok' : 'wait') + '"><span aria-hidden="true">' + (i[0] ? '✓' : '…') + '</span>' + i[1] + '</li>'; }).join('') + '</ul>'; }
  function detailRows(v, extra) {
    var rows = [[t('Service', 'Servicio'), esc(v.title)]].concat(v.people ? [[t('Quantity', 'Cantidad'), esc(v.people)]] : []).concat([[t('Location', 'Ubicación'), esc(v.place)], [t('Time', 'Horario'), esc(v.when) + (v.whenPicked ? ' · ' + t('Los Cabos time, to be confirmed', 'hora de Los Cabos, por confirmar') : '')]]).concat(extra || []);
    return '<dl class="bk5-dl">' + rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>';
  }
  function screen(html) {
    if (!MODAL) document.body.classList.add('bk-page');
    root.innerHTML = '<div class="bk5-done">' + html + '</div>';
    var h = $('h2', root); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    if (MODAL) { if (init.onScreen) init.onScreen(); } else root.scrollIntoView({ block: 'start' });
  }
  function actions(waText) {
    var row = el('div', { class: 'bk5-acts' });
    var w = el('button', { type: 'button', class: 'b5' }, ICON.wa + t('Contact our team', 'Contactar al equipo'));
    w.onclick = function () { openWa(waText, 'booking_done'); };
    row.appendChild(w);
    row.appendChild(el('a', { class: 'b5 b5-out', href: HOME }, t('Back to home', 'Volver al inicio')));
    return row;
  }
  function doneScreen(snap, payError) {
    var v = snap.view, pharm = snap.S.svc === 'pharmacy';
    screen('<div class="bk5-ok">' + ICON.check + '</div><p class="bk5-kick">' + (pharm ? t('QUOTE REQUEST RECEIVED', 'SOLICITUD DE COTIZACIÓN RECIBIDA') : t('REQUEST RECEIVED', 'SOLICITUD RECIBIDA')) + '</p>'
      + '<h2>' + (pharm ? t('We\'ll send your quote by WhatsApp.', 'Te enviaremos la cotización por WhatsApp.') : t('We\'ll confirm your visit time by WhatsApp.', 'Confirmaremos la hora de tu visita por WhatsApp.')) + '</h2>'
      + detailRows(v, [[t('Status', 'Estado'), pharm ? t('Our team checks stock, price and delivery time', 'El equipo revisa existencias, precio y hora de entrega') : t('Waiting for our team to confirm', 'Pendiente de confirmación del equipo')], [t('Payment', 'Pago'), payError ? t('We could not open the card checkout. Nothing was charged; we will send you a secure payment link.', 'No pudimos abrir el pago con tarjeta. No se cobró nada; te enviaremos un enlace de pago seguro.') : t('Nothing charged now', 'No se cobró nada')], [t('Reference', 'Folio'), '<b>' + esc(snap.ref) + '</b>']])
      + statusList([[1, t('Request received', 'Solicitud recibida')], [0, pharm ? t('Quote: on its way', 'Cotización: en camino') : t('Time: our team confirms it', 'Horario: lo confirma el equipo')], [0, t('Payment: nothing charged yet', 'Pago: aún sin cobro')]])
      + '<p class="fine5">' + t('Questions? Call', '¿Dudas? Llama al') + ' <a href="tel:+526242261023">+52 624 226 1023</a> (24/7). ' + t('In a life-threatening emergency call 911.', 'En una emergencia que ponga en riesgo la vida llama al 911.') + '</p>');
    $('.bk5-done', root).insertBefore(actions(t('Hi! I just sent a request on your website. Reference: ', '¡Hola! Acabo de enviar una solicitud en su sitio. Folio: ') + snap.ref), $('.fine5', root));
  }
  // Coming back from Stripe proves nothing: "paid" only once the server has checked the session with Stripe.
  function paidScreen(sid, tries) {
    if (!tries) screen('<p role="status" class="bk5-wait">' + t('Checking your payment…', 'Verificando tu pago…') + '</p>');
    fetch('/api/pay-status/?sid=' + encodeURIComponent(sid)).then(function (r) { return r.json(); }).catch(function () { return {}; }).then(function (j) {
      var ok = j && j.paid;
      if (!ok && (tries || 0) < 3) { setTimeout(function () { paidScreen(sid, (tries || 0) + 1); }, 2500); return; }
      var snap = load('pd-bk'); if (!snap || !ok || snap.ref !== j.ref) snap = ok ? { ref: j.ref, view: null } : snap;
      if (ok) {
        var seen = false; try { seen = sessionStorage.getItem('pd-paid') === j.ref; sessionStorage.setItem('pd-paid', j.ref); } catch (e) {}
        store('pd-pay', null);
        if (snap && snap.view) store('pd-bk', { ref: snap.ref, view: snap.view });
        if (!seen) emit('purchase', { transaction_id: j.ref, value: j.amount, currency: 'USD', service: j.service || 'other', entry: entryPath() });
        var v = snap.view;
        screen('<div class="bk5-ok">' + ICON.check + '</div><p class="bk5-kick">' + t('PAYMENT RECEIVED', 'PAGO RECIBIDO') + '</p><h2>' + t('We\'ll confirm your visit time by WhatsApp.', 'Confirmaremos la hora de tu visita por WhatsApp.') + '</h2>'
          + (v ? detailRows(v, [[t('Confirmation', 'Confirmación'), t('Pending: our team confirms the time with you', 'Pendiente: el equipo confirma la hora contigo')], [t('Total paid', 'Total pagado'), '<b>' + money(j.amount) + ' USD</b>'], [t('Reference', 'Folio'), '<b>' + esc(j.ref) + '</b>']])
            : '<dl class="bk5-dl"><div><dt>' + t('Total paid', 'Total pagado') + '</dt><dd><b>' + money(j.amount) + ' USD</b></dd></div><div><dt>' + t('Reference', 'Folio') + '</dt><dd><b>' + esc(j.ref) + '</b></dd></div><div><dt>' + t('Confirmation', 'Confirmación') + '</dt><dd>' + t('Pending: our team confirms the time with you', 'Pendiente: el equipo confirma la hora contigo') + '</dd></div></dl>')
          + statusList([[1, t('Request received', 'Solicitud recibida')], [1, t('Payment confirmed', 'Pago confirmado')], [0, t('Visit time: our team confirms it by WhatsApp or phone', 'Hora de la visita: el equipo la confirma por WhatsApp o llamada')]])
          + '<p class="fine5">' + t('Stripe emails your receipt. If we cannot attend you, we refund 100%.', 'Stripe te envía el recibo por correo. Si no podemos atenderte, te reembolsamos el 100 %.') + '</p>');
        $('.bk5-done', root).insertBefore(actions(t('Hi! I just paid my booking ', '¡Hola! Acabo de pagar mi reserva ') + j.ref), $('.fine5', root));
        return;
      }
      screen('<div class="bk5-ok wait">…</div><h2>' + t('We are confirming your payment', 'Estamos confirmando tu pago') + '</h2><p>' + t('We could not verify it yet. If you completed the payment, Stripe emails your receipt and our team will contact you. Please do not pay twice.', 'Aún no pudimos verificarlo. Si completaste el pago, Stripe te envía el recibo y nuestro equipo te contactará. Por favor no pagues dos veces.') + '</p>'
        + statusList([[1, t('Request received', 'Solicitud recibida')], [0, t('Payment: being verified', 'Pago: en verificación')], [0, t('Time: not confirmed yet', 'Horario: sin confirmar')]]) + '<p class="fine5"></p>');
      $('.bk5-done', root).insertBefore(actions(t('Hi! I have a question about my payment', '¡Hola! Tengo una duda sobre mi pago')), $('.fine5', root));
    });
  }
  function cancelledScreen(r) {
    var pay = load('pd-pay'), snap = load('pd-bk');
    if (pay && pay.ref !== r) pay = null;
    if (snap && snap.ref !== r) snap = null;
    emit('checkout_cancelled', { service: snap ? snap.view.svc : 'unknown' });
    screen('<p class="bk5-kick warn">' + t('PAYMENT NOT COMPLETED', 'PAGO NO COMPLETADO') + '</p><h2>' + t('Nothing was charged. Your request is saved.', 'No se cobró nada. Tu solicitud está guardada.') + '</h2>'
      + (snap ? detailRows(snap.view, [[t('Reference', 'Folio'), '<b>' + esc(r) + '</b>']]) : '<p>' + t('Reference', 'Folio') + ' <b>' + esc(r) + '</b></p>')
      + statusList([[1, t('Request received', 'Solicitud recibida')], [0, t('Payment: not completed', 'Pago: sin completar')], [0, t('Time: not confirmed', 'Horario: sin confirmar')]])
      + '<div class="bk5-acts bk5-retry"></div><p class="fine5"></p>');
    var box = $('.bk5-retry', root);
    if (pay) {
      var b = el('button', { type: 'button', class: 'b5 b5-lg' }, ICON.lock + '<span>' + t('Pay now', 'Pagar ahora') + (snap && snap.view.total ? ' · ' + money(snap.view.total) + ' USD' : '') + '</span>');
      b.onclick = function () {
        if (b.disabled) return;
        b.disabled = true; b.innerHTML = '<span>' + t('Opening secure checkout…', 'Abriendo pago seguro…') + '</span>';
        fetch('/api/pay/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pay) })
          .then(function (x) { return x.json(); }).then(function (j) { if (j && j.url) { emit('begin_checkout', { value: snap ? snap.view.total : 0, currency: 'USD', service: snap ? snap.view.svc : 'other', retry: true }); location.href = j.url; } else throw 0; })
          .catch(function () { b.disabled = false; b.innerHTML = '<span>' + t('Checkout unavailable: please message us', 'Pago no disponible: escríbenos') + '</span>'; });
      };
      box.appendChild(b);
    }
    if (snap && snap.S) {
      var e = el('button', { type: 'button', class: 'b5 b5-out' }, t('Edit booking', 'Editar reserva'));
      e.onclick = function () { restore(snap); ref = snap.ref; history.replaceState(null, '', location.pathname); build(); markStarted('restore'); };
      box.appendChild(e);
    }
    var w = el('button', { type: 'button', class: 'b5 b5-out' }, ICON.wa + 'WhatsApp');
    w.onclick = function () { openWa(t('Hi! About my booking ', '¡Hola! Sobre mi reserva ') + r, 'booking_cancelled'); };
    box.appendChild(w);
  }
  function restore(snap) {
    var s = snap.S || {}, f = snap.F || {};
    for (var k in s) if (k !== 'qty') S[k] = s[k];
    if (s.qty) DRIPS.forEach(function (d) { S.qty[d.id] = Math.max(0, Math.min(30, +s.qty[d.id] || 0)); });
    for (var g in F) if (typeof f[g] === 'string') F[g] = f[g];
    // "Today" / "Tomorrow" were relative to the day it was booked: keep the same calendar date.
    if (snap.absDay) { var now = caboNow(); S.day = snap.absDay === ymd(now) ? 'today' : snap.absDay === ymd(addDays(now, 1)) ? 'tomorrow' : 'other'; if (S.day === 'other') S.other = snap.absDay; }
  }

  // ---------- analytics: start and abandonment (no field contents, ever) ----------
  function markStarted(key) {
    if (key && key !== 'edit') lastField = key;
    if (started) return; started = true;
    emit('booking_start', { service: svcKey(), drips: dripIds(), where: atClinic() ? 'clinic' : 'door', entry: entryPath() });
  }
  window.addEventListener('pagehide', function () {
    if (started && !submitted) emit('booking_abandon', { service: svcKey(), last_field: lastField || 'none', transport_type: 'beacon' });
  });

  // ---------- boot ----------
  function boot() {
    root = rootEl;
    // The booking page hides Sofia and the floating bars; inside a service page site.js hides them while the form is on screen.
    if (!MODAL && !root.hasAttribute('data-embed')) document.body.classList.add('bk-page');
    entryPath();
    // The booking sheet passes its choice in `init`; a page form reads the address bar and its data- attributes.
    var q = MODAL ? new URLSearchParams() : new URLSearchParams(location.search), ds = MODAL ? init : (root.dataset || {});
    if (MODAL) {
      var dr = init.drips;
      if (dr && typeof dr === 'object') dr = Object.keys(dr).map(function (k) { return k + ':' + dr[k]; }).join(',');
      if (dr) q.set('drips', dr);
      if (init.group) q.set('group', '1');
    } else if (ds.drips && !q.get('drips')) q.set('drips', ds.drips);
    // Payments on/off, who charges and the policy come from the server; until then the form works as a request.
    fetch('/api/pay-config/').then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
      payKnown = true;
      if (c && c.mode) { PAY = c; if (c.tipPcts) TIP_PCTS = c.tipPcts; if (c.defaultTip != null && !S.tipSet) S.tip = c.defaultTip; }
      if (form && root.contains(form)) { paintCard(); paintPay(); }
    }).catch(function () { payKnown = true; if (form && root.contains(form)) paintPay(); });
    if (q.get('paid') === '1' && q.get('sid')) { paidScreen(q.get('sid')); return; }
    if (q.get('cancelled') === '1' && REF_RE.test(q.get('ref') || '')) { cancelledScreen(q.get('ref')); return; }

    var svc = q.get('service') || ds.service || '', drip = q.get('drip') || ds.drip || '';
    var qty = Math.max(1, Math.min(30, parseInt(q.get('qty') || ds.qty || '1', 10) || 1));
    var known = DRIPS.some(function (d) { return d.id === drip; });
    if (known) S.qty[drip] = qty;
    (q.get('drips') || '').split(',').forEach(function (p) {
      var a = p.split(':'), n = Math.max(0, Math.min(30, parseInt(a[1], 10) || 0));
      if (n && DRIPS.some(function (d) { return d.id === a[0]; })) { S.qty[a[0]] = n; known = true; }
    });
    var where = q.get('where') || ds.where || '';
    // Groups: the guests choose their drips (mixing is fine); nothing is chosen for them.
    if (q.get('group') || svc === 'group' || svc === 'iv_group') { svc = 'iv'; S.groupIntent = true; where = 'door'; }
    if (known || svc === 'iv' || svc === 'nad') { S.svc = 'iv'; if (svc === 'nad') S.qty['nad-plus'] = Math.max(1, S.qty['nad-plus']); if (!ivCount()) S.moreIv = true; S.where = where === 'clinic' ? 'clinic' : 'door'; }
    else if (svc === 'doctor' || svc === 'clinic') { S.svc = 'doctor'; S.mode = (where === 'clinic' || svc === 'clinic') ? 'clinic' : 'door'; }
    else if (svc === 'video') { S.svc = 'doctor'; S.mode = 'video'; }
    else if (['pharmacy', 'nurse', 'imaging', 'aesthetic'].indexOf(svc) >= 0) S.svc = svc;
    var tr = q.get('treatment') || ds.treatment; if (AES.some(function (a) { return a.id === tr; })) S.aes = tr;
    var ar = q.get('area') || ds.area; if (ar && AREAS[ar]) S.areaSlug = ar;
    S.when = atClinic() && S.svc !== 'aesthetic' ? 'pick' : 'next';
    if (S.svc === 'aesthetic') S.when = 'pick';

    // Left Stripe with the back button: offer to finish that payment instead of sending a second request.
    var un = load('pd-pay');
    if (un && REF_RE.test(un.ref || '')) {
      var note = el('p', { class: 'note5 bk5-unpaid' }, t('We already have your request ', 'Ya tenemos tu solicitud ') + '<b>' + esc(un.ref) + '</b>' + t(', but the payment was not completed. ', ', pero el pago no se completó. ') + '<a href="' + BOOK_PATH + '?cancelled=1&amp;ref=' + encodeURIComponent(un.ref) + '">' + t('Finish paying', 'Terminar el pago') + '</a>');
      root.parentNode.insertBefore(note, root);
    }
    build();
    if (!S.svc || (S.svc === 'aesthetic' && !S.aes)) setEdit(true, false);
    if (init && init.onStep) init.onStep(S.step, stepInfo());
    // The sheet reports booking_open itself (with where it was opened from).
    if (!MODAL) emit('booking_open', { service: svcKey(), drips: dripIds(), entry: entryPath() });
    window.addEventListener('pageshow', function (e) { if (e.persisted && busy) { busy = false; btn.disabled = false; btn.removeAttribute('aria-busy'); paintTotal(); } });
  }
  boot();
  return {
    // Browser or sheet "back": step 2 returns to step 1; anything else is the sheet's to handle.
    back: function () { if (stepped() && S.step === 2 && form && root.contains(form)) { goStep(1); return true; } return false; },
    step: function () { return stepped() ? S.step : 0; },
    service: function () { return svcKey(); },
    started: function () { return started && !submitted; },
    abandon: function () { if (started && !submitted) emit('booking_abandon', { service: svcKey(), last_field: lastField || 'none', step: S.step }); started = false; }
  };
  }

  window.pdBooking = { mount: mount };
  function auto() { var r = document.getElementById('bk-app'); if (r && !r.__pd) { r.__pd = 1; mount(r, null); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
