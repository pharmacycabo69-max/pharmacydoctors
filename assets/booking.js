/* PharmacyDoctors.com online booking: catalog + cart + calendar + details -> /api/book (team email by Resend, then Stripe
   Checkout for 100 % of the fixed-price services + optional tip). WhatsApp is always the second option.
   If /api/book is unavailable, the old path (Web3Forms; FormSubmit if no key) + WhatsApp keeps bookings coming in.
   Prices mirror /prices/ and api/_lib/catalog.mjs (the server recomputes every amount). Language from <html lang>. */
(function () {
  'use strict';
  var ORDER_EMAIL_ENDPOINT = 'https://formsubmit.co/ajax/cmccompanydental@gmail.com';
  // Web3Forms lets us set the sender name. Paste the free access key here to switch providers.
  var WEB3FORMS_KEY = '61ecefdf-b8ed-4b03-b9e9-b83c05a29c0f';
  // V4 (2026-11-25): no deposit. Nothing is charged online at request time; after the team confirms
  // availability it sends a secure payment link for 100% of the confirmed price (or the guest pays at the visit).
  var DEPOSIT_URL = '';
  var DEPOSIT = 50;
  // Direct payment (2026-12-07): filled from /api/pay-config. null = payments off (bookings are only emailed).
  var PAY = null;
  var TIP_PCTS = [0, 10, 15, 20];
  var tipSel = { pct: 15, other: '' };
  var SENDER_NAME = 'Pharmacy & Doctors Cabo – Bookings';
  var WA = '526242261023';
  var ES = (document.documentElement.lang || '').toLowerCase().indexOf('es') === 0;
  function t(en, es) { return ES ? es : en; }

  var DRIPS = [
    { id: 'rapid-hydration', name: 'Rapid Hydration', door: 159, clinic: 129, tag: t('Hydration', 'Hidratación'), desc: t('Fluids + electrolytes for sun, heat and travel.', 'Líquidos y electrolitos para sol, calor y viaje.') },
    { id: 'hangover-rescue', name: 'Hangover Rescue', door: 159, clinic: 129, tag: t('Recovery', 'Recuperación'), desc: t('Rehydration, vitamins and anti-nausea support.', 'Rehidratación, vitaminas y apoyo contra la náusea.') },
    { id: 'myers-cocktail', name: 'Myers Cocktail', door: 159, clinic: 129, tag: t('Wellness', 'Bienestar'), desc: t('The classic vitamin & mineral wellness drip.', 'El suero clásico de vitaminas y minerales.') },
    { id: 'immunity-armor', name: 'Immunity Armor', door: 159, clinic: 129, tag: t('Immunity', 'Inmunidad'), desc: t('High-dose vitamin C, zinc and antioxidants.', 'Vitamina C en dosis alta, zinc y antioxidantes.') },
    { id: 'energy-b12', name: 'Energy & B12', door: 159, clinic: 129, tag: t('Energy', 'Energía'), desc: t('B-complex recharge for jet lag and fatigue.', 'Complejo B para jet lag y cansancio.') },
    { id: 'performance-recovery', name: 'Performance & Recovery', door: 159, clinic: 129, tag: t('Athletic', 'Deportivo'), desc: t('Recover after golf, fishing or training.', 'Recuperación después de golf, pesca o ejercicio.') },
    { id: 'beauty-glow', name: 'Beauty Glow', door: 159, clinic: 129, tag: t('Beauty', 'Belleza'), desc: t('Hydration with antioxidants for your skin.', 'Hidratación con antioxidantes para la piel.') },
    { id: 'nad-plus', name: 'NAD+', door: 279, clinic: 279, noGroup: true, tag: t('Premium', 'Premium'), desc: t('Ask our team whether NAD+ is right for you.', 'Pregunta a nuestro equipo si el NAD+ es adecuado para ti.') }
  ];
  var GROUP_MIN = 6, GROUP_PRICE = 119;
  var DOCTOR = { door: 189, clinic: 99 };
  var VIDEO = 59;
  var AREAS = ['Cabo San Lucas (downtown / Medano / Marina)', 'Pedregal', 'Tourist Corridor (Cabo Real, Chileno, Palmilla)', 'San José del Cabo', 'Puerto Los Cabos / Costa Azul', t('Other (tell us below)', 'Otra (indícala abajo)')];
  // Deep links from area pages (/book/?area=san-jose) pre-select the Area field; the guest can still change it.
  var AREA_SLUGS = { 'cabo-san-lucas': 0, 'pedregal': 1, 'corridor': 2, 'palmilla': 2, 'san-jose': 3, 'puerto-los-cabos': 4, 'costa-azul': 4 };
  var AREA_NAMES = { 0: 'Cabo San Lucas', 1: 'Pedregal', 2: t('the Tourist Corridor', 'el Corredor Turístico'), 3: 'San José del Cabo', 4: 'Puerto Los Cabos / Costa Azul' };
  var areaIdx = null, wantIV = false, wantPharm = false, started = false;

  var AES = [
    { id: 'lips', name: t('Lip fillers', 'Relleno de labios'), price: '$600', desc: t('Hyaluronic acid lip fillers', 'Ácido hialurónico para labios') },
    { id: 'botox', name: t('Facial Botox', 'Botox facial'), price: '$550', desc: t('Upper face from $550 · other areas from $170', 'Tercio superior $550 · otras zonas desde $170') },
    { id: 'rejuvenation', name: t('Facial rejuvenation', 'Rejuvenecimiento facial'), price: t('from $300', 'desde $300'), desc: t('NCTF, polynucleotides, Radiesse, Sculptra', 'NCTF, polinucleótidos, Radiesse, Sculptra') },
    { id: 'brightening', name: t('Skin brightening', 'Aclaramiento facial'), price: '$1,500', desc: t('Cosmelan depigmenting peel', 'Peeling despigmentante Cosmelan') }
  ];
  var state = { where: 'door', qty: {}, aes: {}, imaging: false, doctor: false, video: false, pharmacy: false, nurse: false, pharmacyList: '', date: null, time: '', step: 1 };
  DRIPS.forEach(function (d) { state.qty[d.id] = 0; });

  // ---------- helpers ----------
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs || {}) { if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; }
  function money(n) { return '$' + (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0); }
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function totalIV() { var n = 0; for (var k in state.qty) n += state.qty[k]; return n; }
  function groupIV() { var n = 0; DRIPS.forEach(function (d) { if (!d.noGroup) n += state.qty[d.id]; }); return n; }
  function isGroup() { return groupIV() >= GROUP_MIN && state.where === 'door'; }
  function lines() {
    var out = [], group = isGroup();
    DRIPS.forEach(function (d) {
      var q = state.qty[d.id]; if (!q) return;
      var g = group && !d.noGroup, unit = g ? GROUP_PRICE : (state.where === 'door' ? d.door : d.clinic);
      out.push({ label: d.name + ' IV × ' + q, unit: unit, amount: unit * q, note: g ? t('group rate, tax incl.', 'precio de grupo, IVA incl.') : t('tax incl.', 'IVA incl.') });
    });
    if (state.doctor) out.push({ label: t('Doctor visit', 'Consulta médica') + (state.where === 'door' ? t(' at your location', ' a domicilio') : t(' at the clinic', ' en la clínica')), unit: DOCTOR[state.where], amount: DOCTOR[state.where], note: '' });
    if (state.video) out.push({ label: t('Video consultation', 'Videoconsulta'), unit: VIDEO, amount: VIDEO, note: '' });
    if (state.pharmacy) out.push({ label: t('Pharmacy delivery', 'Farmacia a domicilio'), unit: 0, amount: 0, note: t('items priced on confirmation · free delivery over $99', 'productos se cotizan al confirmar · envío gratis desde $99') });
    if (state.nurse) out.push({ label: t('Private nurse', 'Enfermera privada'), unit: 0, amount: 0, note: t('quoted on confirmation', 'se cotiza al confirmar') });
    AES.forEach(function (a) {
      if (state.aes[a.id]) out.push({ label: t('Aesthetic evaluation: ', 'Valoración estética: ') + a.name, unit: 0, amount: 0, note: t('evaluation first · listed price ', 'valoración primero · precio publicado ') + a.price + t(' (tax incl.)', ' (IVA incl.)') });
    });
    if (state.imaging) out.push({ label: t('X-ray quote request', 'Solicitud de cotización de rayos X'), unit: 0, amount: 0, note: t('Portable X-ray · quoted on confirmation', 'rayos X portátil · se cotiza al confirmar') });
    return out;
  }
  function pharmBox(main) {
    var ta = el('textarea', { class: 'bk-in', rows: '3', 'aria-label': t('Your pharmacy list', 'Tu lista de farmacia'), placeholder: t('What do you need from the pharmacy? (product names, or say you will send a prescription photo)', '¿Qué necesitas de la farmacia? (productos, o di que mandarás foto de la receta)') });
    ta.value = state.pharmacyList; ta.oninput = function () { state.pharmacyList = ta.value; }; main.appendChild(ta);
  }
  function areaSlug() { if (areaIdx === null) return 'unknown'; for (var k in AREA_SLUGS) if (AREA_SLUGS[k] === areaIdx) return k; return 'unknown'; }
  function total() { return lines().reduce(function (s, l) { return s + l.amount; }, 0); }
  function hasAes() { return AES.some(function (a) { return state.aes[a.id]; }); }
  function pharmOnly() { return state.pharmacy && !state.doctor && !state.video && !state.nurse && !state.imaging && !totalIV() && !hasAes(); }
  // service name for analytics: never names, contact details, lists or symptoms
  function svcName() { return state.doctor ? (totalIV() ? 'doctor+iv' : 'doctor') : totalIV() ? 'iv' : state.pharmacy ? 'pharmacy' : state.video ? 'video' : 'other'; }
  function hasItems() { return totalIV() > 0 || state.doctor || state.video || state.pharmacy || state.nurse || hasAes() || state.imaging; }
  // the $50 deposit only applies to IV drips, doctor and video visits
  function payable() { return totalIV() > 0 || state.doctor || state.video; }
  // Direct payment: IV drips and doctor visits (and video once enabled on the server) are paid 100 % when booking.
  function payOn() { return !!(PAY && PAY.mode); }
  function payTotal() {
    if (!payOn()) return 0;
    var n = 0, group = isGroup();
    DRIPS.forEach(function (d) { var q = state.qty[d.id]; if (q) n += q * ((group && !d.noGroup) ? GROUP_PRICE : (state.where === 'door' ? d.door : d.clinic)); });
    if (state.doctor) n += DOCTOR[state.where];
    if (state.video && PAY.video) n += VIDEO;
    return n;
  }
  function tipAmount() {
    var base = payTotal();
    if (tipSel.pct === 'other') { var v = parseFloat(String(tipSel.other).replace(',', '.')); return (isFinite(v) && v > 0) ? Math.min(Math.round(v * 100) / 100, base) : 0; }
    return Math.round(base * tipSel.pct) / 100;
  }
  function unpaidItems() {
    var u = [];
    if (state.video && !(PAY && PAY.video)) u.push(t('Video consultation', 'Videoconsulta'));
    if (state.pharmacy) u.push(t('Pharmacy', 'Farmacia'));
    if (state.nurse) u.push(t('Private nurse', 'Enfermera privada'));
    if (hasAes()) u.push(t('Aesthetic evaluation', 'Valoración estética'));
    if (state.imaging) u.push(t('X-ray', 'Rayos X'));
    return u;
  }

  // ---------- render ----------
  var root;
  function render() {
    root.innerHTML = '';
    var steps = [t('Choose', 'Elige'), t('Date & time', 'Fecha y hora'), t('Your details', 'Tus datos'), t('Confirm', 'Confirmar')];
    var prog = el('ol', { class: 'bk-steps', 'aria-label': t('Booking steps', 'Pasos de la reserva') });
    steps.forEach(function (s, i) { prog.appendChild(el('li', { class: (i + 1 === state.step ? 'on' : '') + (i + 1 < state.step ? ' done' : '') }, '<span>' + (i + 1) + '</span>' + s)); });
    root.appendChild(prog);
    var grid = el('div', { class: 'bk-grid' });
    var main = el('div', { class: 'bk-main' });
    var side = el('aside', { class: 'bk-side', 'aria-label': t('Your booking', 'Tu reserva') });
    grid.appendChild(main); grid.appendChild(side); root.appendChild(grid);
    [stepChoose, stepDate, stepDetails, stepReview][state.step - 1](main);
    renderSummary(side);
    if (lastStep !== null && lastStep !== state.step) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    lastStep = state.step;
  }
  var lastStep = null;

  function renderSummary(side) {
    var ls = lines();
    var h = '<h3>' + t('Your booking', 'Tu reserva') + '</h3>';
    h += '<div class="bk-where">' + (state.where === 'door' ? t('At your hotel, villa or yacht', 'En tu hotel, villa o yate') : t('At our downtown clinic', 'En nuestra clínica del centro')) + '</div>';
    if (!ls.length) h += '<p class="bk-empty">' + t('Nothing selected yet.', 'Aún no seleccionas nada.') + '</p>';
    else h += '<ul class="bk-lines">' + ls.map(function (l) { return '<li><span>' + esc(l.label) + (l.note ? '<small>' + esc(l.note) + '</small>' : '') + '</span><b>' + (l.amount ? money(l.amount) : '—') + '</b></li>'; }).join('') + '</ul>';
    if (state.date) h += '<div class="bk-when">📅 ' + fmtDate(state.date) + (state.time ? ' · ' + esc(state.time) : '') + '</div>';
    var tot = total();
    if (tot) h += '<div class="bk-total"><span>' + t('Estimated total', 'Total estimado') + '</span><b>' + money(tot) + ' USD</b></div><p class="bk-fine">' + t('All prices include tax.', 'Todos los precios incluyen IVA.') + ' ' + (payTotal() ? t('You pay 100% when you book, by secure card checkout. If we cannot attend you, we refund 100%.', 'Pagas el 100 % al reservar, con pago seguro con tarjeta. Si no podemos atenderte, te reembolsamos el 100 %.') : (DEPOSIT_URL && payable()) ? t('$' + DEPOSIT + ' deposit secures your time; it is deducted at the visit.', 'Un anticipo de $' + DEPOSIT + ' asegura tu horario y se descuenta en la visita.') : t('Nothing is charged now. We confirm availability first, then you pay the full price by secure card link or at the visit.', 'No se cobra nada ahora. Primero confirmamos disponibilidad y después pagas el precio total con enlace seguro o en la visita.')) + '</p>';
    var left = GROUP_MIN - groupIV();
    if (state.where === 'door' && groupIV() > 0 && left > 0) h += '<div class="bk-nudge">👥 ' + t('Add ' + left + ' more IV' + (left > 1 ? 's' : '') + ' and everyone pays $119 (tax incl.)', 'Agrega ' + left + ' suero' + (left > 1 ? 's' : '') + ' más y todos pagan $119 (IVA incl.)') + '</div>';
    if (isGroup()) h += '<div class="bk-nudge ok">🎉 ' + t('Group rate applied: $119 per person, tax included', 'Precio de grupo aplicado: $119 por persona, IVA incluido') + '</div>';
    side.innerHTML = h;
  }

  function navButtons(main, canNext, nextLabel, onNext) {
    var row = el('div', { class: 'bk-nav' });
    if (state.step > 1) { var b = el('button', { type: 'button', class: 'bk-back' }, '← ' + t('Back', 'Atrás')); b.onclick = function () { state.step--; render(); }; row.appendChild(b); }
    var n = el('button', { type: 'button', class: 'bk-next' + (canNext ? '' : ' off') }, nextLabel);
    n.onclick = function () { if (!canNext) { var m = $('.bk-msg', main); if (m) { m.style.display = 'block'; } return; } onNext(); };
    row.appendChild(n); main.appendChild(row);
  }

  // Step 1: catalog
  function stepChoose(main) {
    main.appendChild(el('h2', {}, t('What would you like?', '¿Qué necesitas?')));
    var tog = el('div', { class: 'bk-toggle', role: 'radiogroup' });
    [['door', t('At my hotel / villa / yacht', 'En mi hotel / villa / yate')], ['clinic', t('At your downtown clinic', 'En su clínica del centro')]].forEach(function (o) {
      var b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(state.where === o[0]), class: state.where === o[0] ? 'on' : '' }, o[1]);
      b.onclick = function () { state.where = o[0]; render(); }; tog.appendChild(b);
    });
    main.appendChild(tog);
    if (areaIdx !== null && state.where === 'door') main.appendChild(el('p', { class: 'bk-area' }, '📍 ' + (pharmOnly() ? t('We deliver in ', 'Entregamos en ') + '<b>' + AREA_NAMES[areaIdx] + '</b> · ' + t('free delivery over $99 USD', 'envío gratis desde $99 USD') : t('We come to you in ', 'Vamos a tu ubicación en ') + '<b>' + AREA_NAMES[areaIdx] + '</b> · ' + t('same prices, tax included', 'mismos precios, IVA incluido'))));
    if (wantPharm && state.pharmacy) { main.appendChild(el('p', { class: 'bk-hint' }, t('Write your list below, or say you will send a photo of the box or prescription on WhatsApp. Nothing is charged now: we confirm stock, final price and delivery time first.', 'Escribe tu lista abajo, o indica que mandarás foto de la caja o la receta por WhatsApp. No se cobra nada ahora: primero confirmamos existencias, precio final y hora de entrega.'))); pharmBox(main); }
    if (wantIV && !totalIV()) main.appendChild(el('p', { class: 'bk-hint' }, t('Choose your drip: tap + on the one you want (one per person).', 'Elige tu suero: toca + en el que quieras (uno por persona).')));
    main.appendChild(el('h3', { class: 'bk-h' }, t('IV drips', 'Sueros') + ' <small>' + t('one per person', 'uno por persona') + '</small>'));
    var cat = el('div', { class: 'bk-cat' });
    DRIPS.forEach(function (d) {
      var q = state.qty[d.id], price = (isGroup() && !d.noGroup) ? GROUP_PRICE : (state.where === 'door' ? d.door : d.clinic);
      var c = el('div', { class: 'bk-item' + (q ? ' sel' : '') });
      c.innerHTML = '<div class="bk-item-t"><span class="bk-tag">' + d.tag + '</span><b>' + esc(d.name) + '</b><small>' + esc(d.desc) + '</small></div>'
        + '<div class="bk-item-p"><b>' + money(price) + '</b><small>' + t('tax incl.', 'IVA incl.') + '</small></div>'
        + '<div class="bk-qty"><button type="button" aria-label="' + t('Remove one', 'Quitar uno') + ' ' + esc(d.name) + '">−</button><span aria-live="polite">' + q + '</span><button type="button" aria-label="' + t('Add one', 'Agregar uno') + ' ' + esc(d.name) + '">+</button></div>';
      var bs = c.querySelectorAll('button');
      bs[0].onclick = function () { if (state.qty[d.id] > 0) { state.qty[d.id]--; render(); } };
      bs[1].onclick = function () { if (state.qty[d.id] < 30) { state.qty[d.id]++; render(); } };
      cat.appendChild(c);
    });
    main.appendChild(cat);
    main.appendChild(el('h3', { class: 'bk-h' }, t('Doctors, pharmacy & nursing', 'Doctor, farmacia y enfermería')));
    var ex = el('div', { class: 'bk-extras' });
    [['doctor', t('Doctor visit', 'Consulta médica'), money(DOCTOR[state.where]) + ' USD', t('English-speaking doctor, every day', 'Doctor bilingüe, todos los días')],
     ['video', t('Video consultation', 'Videoconsulta'), money(VIDEO) + ' USD', t('See a doctor by video from anywhere', 'Consulta con un doctor por video desde donde estés')],
     ['pharmacy', t('Pharmacy delivery', 'Farmacia a domicilio'), t('Free over $99', 'Gratis desde $99'), t('Medications & essentials to your room', 'Medicinas y productos a tu habitación')],
     ['nurse', t('Private nurse', 'Enfermera privada'), t('Quote', 'Cotización'), t('Wound care, injections, monitoring', 'Curaciones, inyecciones, monitoreo')]].forEach(function (o) {
      var lab = el('label', { class: 'bk-check' + (state[o[0]] ? ' sel' : '') });
      lab.innerHTML = '<input type="checkbox"' + (state[o[0]] ? ' checked' : '') + '><span><b>' + o[1] + '</b><small>' + o[3] + '</small></span><em>' + o[2] + '</em>';
      lab.querySelector('input').onchange = function (e) { state[o[0]] = e.target.checked; render(); };
      ex.appendChild(lab);
    });
    main.appendChild(ex);
    main.appendChild(el('h3', { class: 'bk-h' }, t('Aesthetic medicine', 'Medicina estética') + ' <small>' + t('evaluation first · Dra. Rosibel Núñez Rojo', 'valoración primero · Dra. Rosibel Núñez Rojo') + '</small>'));
    var ae = el('div', { class: 'bk-extras' });
    AES.forEach(function (a) {
      var lab = el('label', { class: 'bk-check' + (state.aes[a.id] ? ' sel' : '') });
      lab.innerHTML = '<input type="checkbox"' + (state.aes[a.id] ? ' checked' : '') + '><span><b>' + a.name + '</b><small>' + a.desc + '</small></span><em>' + a.price + '<small style="display:block;font-weight:500;font-size:.72em">' + t('tax incl.', 'IVA incl.') + '</small></em>';
      lab.querySelector('input').onchange = function (e) { state.aes[a.id] = e.target.checked; render(); };
      ae.appendChild(lab);
    });
    var im = el('label', { class: 'bk-check' + (state.imaging ? ' sel' : '') });
    im.innerHTML = '<input type="checkbox"' + (state.imaging ? ' checked' : '') + '><span><b>' + t('X-ray quote', 'Cotización de rayos X') + '</b><small>' + t('Portable X-ray at your location when feasible, or at Clínica San José; quoted first', 'Rayos X portátil a domicilio si es viable, o en Clínica San José; con cotización previa') + '</small></span><em>' + t('Quote', 'Cotización') + '</em>';
    im.querySelector('input').onchange = function (e) { state.imaging = e.target.checked; render(); };
    ae.appendChild(im);
    main.appendChild(ae);
    if (hasAes()) main.appendChild(el('p', { class: 'bk-fine' }, t('Aesthetic treatments are only done after an in-person evaluation; the evaluation fee and your final plan are confirmed by our team.', 'Los tratamientos estéticos se hacen solo después de una valoración presencial; el costo de la valoración y tu plan final los confirma nuestro equipo.')));
    if (state.pharmacy && !wantPharm) pharmBox(main);
    main.appendChild(el('p', { class: 'bk-msg' }, t('Choose at least one service to continue.', 'Elige al menos un servicio para continuar.')));
    navButtons(main, hasItems(), pharmOnly() ? t('Choose delivery time →', 'Elegir hora de entrega →') : t('Choose date & time →', 'Elegir fecha y hora →'), function () {
      // "Booking started": only what was picked and the area slug, never personal or clinical data.
      if (!started && typeof window.gtag === 'function') { started = true; window.gtag('event', 'booking_start', { service: svcName(), where: state.where, area: areaSlug() }); }
      state.step = 2; render();
    });
  }

  // Step 2: calendar
  var viewMonth = null;
  function fmtDate(d) { return d.toLocaleDateString(ES ? 'es-MX' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }
  function sameDay(a, b) { return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function stepDate(main) {
    main.appendChild(el('h2', {}, pharmOnly() ? t('When should we deliver?', '¿Cuándo te lo entregamos?') : t('When should we come?', '¿Cuándo vamos?')));
    if (pharmOnly()) main.appendChild(el('p', { class: 'bk-sub' }, t('We answer 24/7 and deliver every day. Late-night delivery (10 PM–7 AM) depends on availability and may add a fee; we tell you before you confirm.', 'Respondemos 24/7 y entregamos todos los días. La entrega de noche (22:00–7:00) depende de disponibilidad y puede tener un cargo; te lo decimos antes de confirmar.')));
    main.appendChild(el('p', { class: 'bk-sub' }, t('You can request care 24/7. Times are Cabo time (Mountain Time, same as Denver/Phoenix). We confirm the arrival time when we confirm your booking.', 'Puedes solicitar atención 24/7. Horario de Los Cabos. Confirmamos la hora de llegada al confirmar tu reserva.')));
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var max = new Date(today); max.setDate(max.getDate() + 90);
    if (!viewMonth) viewMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    var cal = el('div', { class: 'bk-cal' });
    var head = el('div', { class: 'bk-cal-h' });
    var prev = el('button', { type: 'button', 'aria-label': t('Previous month', 'Mes anterior') }, '‹'), next = el('button', { type: 'button', 'aria-label': t('Next month', 'Mes siguiente') }, '›');
    var title = el('b', {}, viewMonth.toLocaleDateString(ES ? 'es-MX' : 'en-US', { month: 'long', year: 'numeric' }));
    prev.disabled = viewMonth <= new Date(today.getFullYear(), today.getMonth(), 1);
    next.disabled = viewMonth >= new Date(max.getFullYear(), max.getMonth(), 1);
    prev.onclick = function () { viewMonth.setMonth(viewMonth.getMonth() - 1); render(); };
    next.onclick = function () { viewMonth.setMonth(viewMonth.getMonth() + 1); render(); };
    head.appendChild(prev); head.appendChild(title); head.appendChild(next); cal.appendChild(head);
    var gridc = el('div', { class: 'bk-cal-g', role: 'grid' });
    (ES ? ['L', 'M', 'M', 'J', 'V', 'S', 'D'] : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']).forEach(function (w) { gridc.appendChild(el('span', { class: 'bk-dow' }, w)); });
    var first = new Date(viewMonth), offset = (first.getDay() + 6) % 7;
    for (var i = 0; i < offset; i++) gridc.appendChild(el('span', {}));
    var dim = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate();
    for (var dd = 1; dd <= dim; dd++) {
      (function (day) {
        var d = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), day);
        var off = d < today || d > max;
        var b = el('button', { type: 'button', class: (sameDay(d, state.date) ? 'on' : '') + (sameDay(d, today) ? ' today' : ''), 'aria-label': fmtDate(d) }, String(day));
        if (off) b.disabled = true;
        b.onclick = function () { state.date = d; state.time = ''; render(); };
        gridc.appendChild(b);
      })(dd);
    }
    cal.appendChild(gridc); main.appendChild(cal);
    if (state.date) {
      main.appendChild(el('h3', { class: 'bk-h' }, t('Choose a time', 'Elige la hora')));
      var slots = el('div', { class: 'bk-slots' });
      var now = new Date(), isToday = sameDay(state.date, now);
      var opts = [];
      if (isToday) opts.push(t('As soon as possible (we confirm the time)', 'Lo antes posible (confirmamos la hora)'));
      for (var hi = 0; hi < 24; hi++) for (var mm = 0; mm < 60; mm += 30) {
        var hh = (hi + 7) % 24;   // list starts at 7:00 AM, late-night slots at the end
        if (state.where === "clinic" && (hh < 9 || hh >= 23)) continue;   // clinic 9 AM-11 PM (owner 2026-12-07); last start 10:30 PM, same 30-min rule as before
        if (isToday && hh < 7) continue;
        if (isToday && (hh * 60 + mm) < now.getHours() * 60 + now.getMinutes() + 60) continue;
        var dt = new Date(2000, 0, 1, hh, mm);
        opts.push(dt.toLocaleTimeString(ES ? 'es-MX' : 'en-US', { hour: 'numeric', minute: '2-digit' }));
      }
      opts.forEach(function (o) { var b = el('button', { type: 'button', class: state.time === o ? 'on' : '' }, o); b.onclick = function () { state.time = o; render(); }; slots.appendChild(b); });
      main.appendChild(slots);
      if (state.where === "clinic") main.appendChild(el("p", { class: "bk-sub" }, t("Clinic hours: 9 AM–11 PM. Need another time? Message us on WhatsApp.", "Horario de clínica: 9:00–23:00. ¿Necesitas otra hora? Escríbenos por WhatsApp.")));
    }
    main.appendChild(el('p', { class: 'bk-msg' }, t('Pick a date and a time.', 'Elige fecha y hora.')));
    navButtons(main, !!(state.date && state.time), t('Your details →', 'Tus datos →'), function () { state.step = 3; render(); });
  }

  // Step 3: details
  var form = { name: '', email: '', phone: '', area: '', address: '', people: '', notes: '' };
  function stepDetails(main) {
    main.appendChild(el('h2', {}, t('Where and who?', '¿Dónde y quién?')));
    var f = el('div', { class: 'bk-form' });
    function field(key, label, type, ph, req, opts) {
      var w = el('label', { class: 'bk-f' }); w.appendChild(el('span', {}, label + (req ? ' *' : '')));
      var inp;
      if (opts) { inp = el('select', { class: 'bk-in' }); inp.appendChild(el('option', { value: '' }, t('Select…', 'Selecciona…'))); opts.forEach(function (o) { var op = el('option', { value: o }, o); if (form[key] === o) op.selected = true; inp.appendChild(op); }); }
      else if (type === 'textarea') { inp = el('textarea', { class: 'bk-in', rows: '3', placeholder: ph || '' }); }
      else { inp = el('input', { class: 'bk-in', type: type, placeholder: ph || '', autocomplete: { name: 'name', email: 'email', phone: 'tel' }[key] || 'off' }); }
      if (!opts) inp.value = form[key];
      inp.oninput = inp.onchange = function () { form[key] = inp.value; };
      w.appendChild(inp); f.appendChild(w); return inp;
    }
    field('name', t('Full name', 'Nombre completo'), 'text', '', true);
    field('phone', t('Phone / WhatsApp (with country code)', 'Teléfono / WhatsApp (con lada)'), 'tel', '+1 555 123 4567', true);
    field('email', t('Email', 'Correo'), 'email', 'you@example.com', true);
    if (state.where === 'door') {
      field('area', t('Area', 'Zona'), '', '', true, AREAS);
      field('address', pharmOnly() ? t('Delivery point: hotel & room, villa or home address, or marina & slip', 'Punto de entrega: hotel y habitación, dirección de villa o casa, o marina y muelle') : t('Hotel & room, villa address or yacht slip', 'Hotel y habitación, dirección de la villa o muelle del yate'), 'text', '', true);
    }
    field('notes', pharmOnly() ? t('Delivery notes (lobby or front desk, gate, name on the reservation)', 'Notas de entrega (lobby o recepción, caseta, nombre de la reservación)') : t('Anything we should know? (symptoms, allergies, medications, group details)', '¿Algo que debamos saber? (síntomas, alergias, medicamentos, detalles del grupo)'), 'textarea', '', false);
    main.appendChild(f);
    main.appendChild(el('p', { class: 'bk-msg' }, t('Please fill in the required fields (*) with a valid email and phone.', 'Llena los campos obligatorios (*) con correo y teléfono válidos.')));
    navButtons(main, true, pharmOnly() ? t('Review order →', 'Revisar pedido →') : t('Review booking →', 'Revisar reserva →'), function () {
      var ok = form.name.trim().length > 1 && /\S+@\S+\.\S+/.test(form.email) && form.phone.replace(/\D/g, '').length >= 8 && (state.where !== 'door' || (form.area && form.address.trim()));
      if (!ok) { $('.bk-msg', main).style.display = 'block'; return; }
      state.step = 4; render();
    });
  }

  // Step 4: review + submit
  var orderId = null;
  function summaryText() {
    var L = lines().map(function (l) { return '• ' + l.label + (l.amount ? ' — ' + money(l.amount) : '') + (l.note ? ' (' + l.note + ')' : ''); }).join('\n');
    return [
      (pharmOnly() ? t('Order', 'Pedido') : t('Booking', 'Reserva')) + ' ' + orderId,
      t('Where', 'Dónde') + ': ' + (state.where === 'door' ? (form.area + ' — ' + form.address) : t('Downtown clinic', 'Clínica del centro')),
      t('When', 'Cuándo') + ': ' + fmtDate(state.date) + ' · ' + state.time,
      L,
      state.pharmacy && state.pharmacyList ? t('Pharmacy list', 'Lista de farmacia') + ': ' + state.pharmacyList : '',
      pharmOnly() ? t('Total: priced when we confirm your order', 'Total: se cotiza al confirmar tu pedido') : t('Estimated total', 'Total estimado') + ': ' + money(total()) + ' USD ' + t('(tax incl.)', '(IVA incl.)'),
      t('Name', 'Nombre') + ': ' + form.name, t('Phone', 'Teléfono') + ': ' + form.phone, 'Email: ' + form.email,
      form.notes ? t('Notes', 'Notas') + ': ' + form.notes : ''
    ].filter(Boolean).join('\n');
  }
  function stepReview(main) {
    if (!orderId) { var d = new Date(); orderId = 'PD-' + String(d.getFullYear()).slice(2) + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(); }
    main.appendChild(el('h2', {}, pharmOnly() ? t('Review and send your order', 'Revisa y envía tu pedido') : t('Review and send', 'Revisa y envía')));
    var pre = el('div', { class: 'bk-review' }); pre.textContent = summaryText(); main.appendChild(pre);
    var paying = payTotal() > 0, unpaid = unpaidItems();
    var assure = pharmOnly() ? '<li>' + t('Nothing is charged now. We confirm stock, the final price (products plus any delivery fee; free over $99 USD) and the delivery time by WhatsApp or phone before you pay.', 'No se cobra nada ahora. Confirmamos existencias, precio final (productos más el envío, si aplica; gratis desde $99 USD) y hora de entrega por WhatsApp o llamada antes de que pagues.') + '</li><li>' + t('Prescription medicines are only supplied with a valid prescription.', 'Los medicamentos con receta solo se entregan con receta válida.') + '</li><li>' + t('In a life-threatening emergency call 911.', 'En una emergencia que ponga en riesgo la vida llama al 911.') + '</li>' : '<li>' + (paying
      ? t('You pay 100% of the services above now, by secure card checkout (Stripe). If we cannot attend you, we refund 100%.', 'Pagas ahora el 100 % de los servicios de arriba, con pago seguro con tarjeta (Stripe). Si no podemos atenderte, te reembolsamos el 100 %.')
      : t('Nothing is charged now. After we confirm availability you pay the full confirmed price — by secure card link or at the visit (card, USD or pesos). No deposit.', 'No se cobra nada ahora. Cuando confirmamos disponibilidad pagas el precio total — con enlace seguro o en la visita (tarjeta, USD o pesos). Sin anticipo.')) + '</li>'
      + (paying && unpaid.length ? '<li>' + t('Not charged now, our team quotes and confirms it: ', 'No se cobra ahora, nuestro equipo lo cotiza y confirma: ') + esc(unpaid.join(', ')) + '.</li>' : '')
      + (paying ? '' : '<li>' + t('We confirm availability by WhatsApp or phone before you pay.', 'Confirmamos disponibilidad por WhatsApp o llamada antes de que pagues.') + '</li>')
      + '<li>' + t('Licensed doctors and nurses.', 'Equipo con licencia.') + '</li><li>' + t('In a life-threatening emergency call 911.', 'En una emergencia que ponga en riesgo la vida llama al 911.') + '</li>';
    main.appendChild(el('ul', { class: 'bk-assure' }, assure));
    var payBlock = null, payBtnLabel = null, paint = function () {};
    if (paying) {
      payBlock = el('div', { class: 'bk-pay bk-pay-now' });
      var tips = el('div', { class: 'bk-tips', role: 'radiogroup', 'aria-label': t('Tip for the care team (optional)', 'Propina para el equipo (opcional)') });
      var totalEl = el('div', { class: 'bk-total' });
      var otherIn = el('input', { class: 'bk-in bk-tip-other', type: 'text', inputmode: 'decimal', placeholder: t('Amount in USD', 'Monto en USD'), 'aria-label': t('Other tip amount in USD', 'Otra propina en USD') });
      otherIn.value = tipSel.other;
      paint = function () {
        Array.prototype.forEach.call(tips.querySelectorAll('button'), function (b) { var on = String(tipSel.pct) === b.getAttribute('data-v'); b.className = on ? 'on' : ''; b.setAttribute('aria-checked', String(on)); });
        otherIn.style.display = tipSel.pct === 'other' ? 'block' : 'none';
        var tip = tipAmount(), sum = payTotal() + tip;
        totalEl.innerHTML = '<span>' + t('Services', 'Servicios') + ' ' + money(payTotal()) + (tip ? ' + ' + t('tip', 'propina') + ' ' + money(tip) : '') + '</span><b>' + money(sum) + ' USD</b>';
        if (payBtnLabel) payBtnLabel.textContent = t('Pay ', 'Pagar ') + money(sum) + ' USD';
      };
      TIP_PCTS.concat(['other']).forEach(function (v) {
        var b = el('button', { type: 'button', role: 'radio', 'data-v': String(v) }, v === 'other' ? t('Other', 'Otra') : (v ? v + '%' : t('No tip', 'Sin propina')));
        b.onclick = function () { tipSel.pct = v; paint(); if (v === 'other') otherIn.focus(); };
        tips.appendChild(b);
      });
      otherIn.oninput = function () { tipSel.other = otherIn.value; paint(); };
      payBlock.appendChild(el('b', {}, t('Tip for the care team (optional)', 'Propina para el equipo (opcional)')));
      payBlock.appendChild(tips); payBlock.appendChild(otherIn); payBlock.appendChild(totalEl);
      var pol = (PAY.policy && PAY.policy[ES ? 'es' : 'en']) || [];
      payBlock.appendChild(el('div', { class: 'bk-merchant' }, '<p><b>' + t('Charged by', 'Cobra') + ':</b> ' + esc(PAY.merchant || t('legal name pending (test mode)', 'razón social pendiente (modo de prueba)')) + '</p>'
        + '<p><b>' + t('Cancellation policy', 'Política de cancelación') + '</b></p><ul>' + pol.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
        + '<p><a href="/refund-policy/" target="_blank" rel="noopener">' + t('Full refund policy', 'Política de reembolso completa') + '</a> · ' + t('Secure checkout by Stripe. We do not see your card.', 'Pago seguro con Stripe. No vemos tu tarjeta.') + (PAY.mode === 'test' ? ' · <b>TEST MODE</b>' : '') + '</p>'));
      main.appendChild(payBlock);
    }
    var hp = el('input', { type: 'text', name: '_honey', tabindex: '-1', autocomplete: 'off', style: 'position:absolute;left:-9999px', 'aria-hidden': 'true' }); main.appendChild(hp);
    var status = el('p', { class: 'bk-status', role: 'status' }); main.appendChild(status);
    var row = el('div', { class: 'bk-nav' });
    var back = el('button', { type: 'button', class: 'bk-back' }, '← ' + t('Back', 'Atrás')); back.onclick = function () { state.step = 3; render(); };
    var send = el('button', { type: 'button', class: 'bk-next' + (paying ? ' bk-paybtn-main' : '') }, paying ? '' : pharmOnly() ? t('Send pharmacy order', 'Enviar pedido de farmacia') : t('Send booking request', 'Enviar solicitud de reserva'));
    if (paying) { send.innerHTML = '🔒 <span></span>'; payBtnLabel = send.querySelector('span'); }
    row.appendChild(back); row.appendChild(send); main.appendChild(row);
    // WhatsApp, always the second option (owner, 2026-12-07)
    main.appendChild(el('p', { class: 'bk-alt' }, t('Prefer to talk first?', '¿Prefieres hablar antes?') + ' <a class="bk-wa-alt" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(t('Hi! I would like to book:', '¡Hola! Quiero reservar:') + '\n' + summaryText()) + '" target="_blank" rel="noopener">' + t('Book on WhatsApp', 'Reservar por WhatsApp') + '</a>'));
    paint();
    function bookingBody() {
      var aes = []; AES.forEach(function (a) { if (state.aes[a.id]) aes.push(a.id); });
      var drips = {}; DRIPS.forEach(function (d) { if (state.qty[d.id]) drips[d.id] = state.qty[d.id]; });
      return { lang: ES ? 'es' : 'en', where: state.where, drips: drips, doctor: state.doctor, video: state.video, pharmacy: state.pharmacy, pharmacyList: state.pharmacyList, nurse: state.nurse, aesthetics: aes, imaging: state.imaging,
        date: fmtDate(state.date), time: state.time, name: form.name, phone: form.phone, email: form.email, area: form.area, address: form.address, notes: form.notes,
        tip: String(tipSel.pct), tipUsd: tipSel.other, referrer: window.PD_REF || '', page: location.href, hp: hp.value };
    }
    function legacySend() {
      var payload = {
        _subject: 'PharmacyDoctors.com · New booking ' + orderId + ' — ' + form.name + ' — ' + fmtDate(state.date) + ' ' + state.time + (window.PD_REF ? ' · ref ' + window.PD_REF : ''),
        _template: 'table', _captcha: 'false', _replyto: form.email,
        Booking: orderId, Name: form.name, Phone: form.phone, Email: form.email,
        Where: state.where === 'door' ? 'At customer location' : 'Downtown clinic', Area: form.area || '-', Address: form.address || '-',
        Date: fmtDate(state.date), Time: state.time,
        Services: lines().map(function (l) { return l.label + (l.amount ? ' ' + money(l.amount) : '') + (l.note ? ' (' + l.note + ')' : ''); }).join(' | '),
        'Pharmacy list': state.pharmacyList || '-', 'Estimated total USD': money(total()) + (isGroup() ? ' (group rate, tax incl.)' : ' (tax incl.)'),
        Payment: (DEPOSIT_URL && payable()) ? ('$' + DEPOSIT + ' deposit link shown — check Stripe for ' + orderId) : 'Full price after confirmation (send secure payment link or collect at visit)', 'Referred by': window.PD_REF || '-', Notes: form.notes || '-', Language: ES ? 'Spanish' : 'English', Page: location.href
      };
      var url = ORDER_EMAIL_ENDPOINT, body = payload;
      if (WEB3FORMS_KEY) {
        url = 'https://api.web3forms.com/submit';
        body = { access_key: WEB3FORMS_KEY, from_name: SENDER_NAME, subject: payload._subject, replyto: form.email, botcheck: '' };
        for (var k in payload) if (k.charAt(0) !== '_') body[k] = payload[k];
      }
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (j) { done(j && (j.success === true || j.success === 'true')); })
        .catch(function () { done(false); });
    }
    send.onclick = function () {
      if (hp.value) return;
      send.disabled = true; send.textContent = paying ? t('Opening secure checkout…', 'Abriendo pago seguro…') : t('Sending…', 'Enviando…');
      var body = bookingBody();
      fetch('/api/book/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }, function () { return { ok: false, j: {} }; }); })
        .then(function (res) {
          if (res.ok && res.j && res.j.ok) {
            if (res.j.ref) orderId = res.j.ref;
            if (res.j.url) {
              try { sessionStorage.setItem('pd-pay', JSON.stringify({ ref: res.j.ref, lang: body.lang, where: body.where, drips: body.drips, doctor: body.doctor, video: body.video, tip: body.tip, tipUsd: body.tipUsd })); } catch (e) {}
              if (typeof window.gtag === 'function') window.gtag('event', 'begin_checkout', { value: payTotal() + tipAmount(), currency: 'USD' });
              location.href = res.j.url; return;
            }
            done(true, res.j.payError);
            return;
          }
          if (res.j && res.j.field) { send.disabled = false; state.step = 3; render(); return; }
          legacySend();
        })
        .catch(function () { legacySend(); });
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'generate_lead', { method: 'online_booking', value: total(), currency: 'USD' });
        window.gtag('event', 'booking_request', { value: total(), currency: 'USD', items: totalIV(), service: svcName() });
      }
    };
    function done(ok, payError) {
      var waUrl = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t('Hi! I just sent a booking request on your website:', '¡Hola! Acabo de enviar una solicitud de reserva en su sitio:') + '\n' + summaryText());
      var payUrl = (DEPOSIT_URL && payable()) ? DEPOSIT_URL + '?client_reference_id=' + encodeURIComponent(orderId + (window.PD_REF ? '_ref-' + window.PD_REF : '')) + (form.email ? '&prefilled_email=' + encodeURIComponent(form.email) : '') : '';
      var nextBox = pharmOnly() ? '<div class="bk-next-steps"><b>' + t('What happens next', 'Qué sigue') + '</b><ol><li>' + t('A person on our team checks stock and confirms the final price and delivery time.', 'Una persona del equipo revisa existencias y confirma precio final y hora de entrega.') + '</li><li>' + t('You accept, then pay by secure link or on delivery (card, USD or pesos).', 'Aceptas y pagas con enlace seguro o al recibir (tarjeta, USD o pesos).') + '</li><li>' + t('We deliver to the point we agreed with you.', 'Entregamos en el punto acordado contigo.') + '</li></ol></div>' : '<div class="bk-next-steps"><b>' + t('What happens next', 'Qué sigue') + '</b><ol><li>' + t('We check availability and confirm your date and time.', 'Revisamos disponibilidad y confirmamos fecha y hora.') + '</li><li>' + t('You receive a secure payment link for the full confirmed price — or you pay at the visit.', 'Recibes un enlace seguro para pagar el precio total confirmado — o pagas en la visita.') + '</li><li>' + t('Your nurse or doctor arrives at the confirmed time.', 'Tu enfermera o doctor llega a la hora confirmada.') + '</li></ol></div>';
      var payBox = payUrl ? '<div class="bk-pay"><b>' + t('Secure your appointment', 'Asegura tu cita') + '</b><p>' + t('Pay a $' + DEPOSIT + ' USD deposit by card. It is deducted from your total at the visit.', 'Paga un anticipo de $' + DEPOSIT + ' USD con tarjeta. Se descuenta de tu total en la visita.') + '</p><a class="btn bk-paybtn" href="' + payUrl + '" target="_blank" rel="noopener">💳 ' + t('Pay $' + DEPOSIT + ' deposit', 'Pagar anticipo de $' + DEPOSIT) + '</a><small>' + t('Secure checkout by Stripe · Full refund if you cancel 24+ hours before', 'Pago seguro con Stripe · Reembolso completo si cancelas con 24 h o más') + ' (<a href="/refund-policy/" target="_blank">' + t('policy', 'política') + '</a>)</small></div>' : '';
      main.innerHTML = '<div class="bk-done"><div class="bk-ok">✓</div><h2>' + (ok ? t('Request received!', '¡Solicitud recibida!') : t('Almost done — send it on WhatsApp', 'Casi listo — envíala por WhatsApp')) + '</h2>'
        + '<p>' + (ok ? t('Your booking number is', 'Tu número de reserva es') + ' <b>' + orderId + '</b>. ' + t('We will confirm by WhatsApp or phone shortly.', 'Te confirmamos por WhatsApp o llamada en breve.') : t('We could not send it by email from your browser. Tap below to send the same booking on WhatsApp — it takes one tap.', 'No pudimos enviarla por correo desde tu navegador. Toca abajo para mandar la misma reserva por WhatsApp.')) + '</p>'
        + (ok && payError ? '<p class="bk-fine">' + t('We could not open the card checkout right now. Nothing was charged; we will send you a secure payment link.', 'No pudimos abrir el pago con tarjeta en este momento. No se cobró nada; te enviaremos un enlace de pago seguro.') + '</p>' : '')
        + (ok ? nextBox + payBox + '<p class="bk-fine">' + t('For the fastest confirmation, also send it on WhatsApp:', 'Para confirmar más rápido, envíala también por WhatsApp:') + '</p>' : '')
        + '<a class="btn btn-wa" href="' + waUrl + '" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg>' + t('Send on WhatsApp', 'Enviar por WhatsApp') + '</a>'
        + '<p class="bk-fine">' + t('Questions? Call', '¿Dudas? Llama al') + ' <a href="tel:+526242261023">+52 624 226 1023</a> (24/7).</p></div>';
    }
  }

  // ---------- return from Stripe ----------
  function waBtn(text) { return '<a class="btn btn-wa" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg>WhatsApp</a>'; }
  function paidScreen(sid) {
    root.innerHTML = '<div class="bk-done"><p role="status">' + t('Checking your payment…', 'Verificando tu pago…') + '</p></div>';
    fetch('/api/pay-status/?sid=' + encodeURIComponent(sid)).then(function (r) { return r.json(); }).catch(function () { return {}; }).then(function (j) {
      var ok = j && j.paid;
      if (ok) { try { sessionStorage.removeItem('pd-pay'); } catch (e) {} if (typeof window.gtag === 'function') window.gtag('event', 'purchase', { transaction_id: j.ref, value: j.amount, currency: 'USD' }); }
      root.innerHTML = '<div class="bk-done"><div class="bk-ok">✓</div><h2>' + (ok ? t('Payment received — you are booked!', '¡Pago recibido — tu reserva está hecha!') : t('We are confirming your payment', 'Estamos confirmando tu pago')) + '</h2>'
        + '<p>' + (ok ? t('Booking', 'Reserva') + ' <b>' + esc(j.ref) + '</b> · ' + money(j.amount) + ' USD. ' + t('Stripe emails your receipt. Our team will confirm the arrival time by WhatsApp or phone.', 'Stripe te envía el recibo por correo. Nuestro equipo te confirma la hora de llegada por WhatsApp o llamada.') : t('If you completed the payment, Stripe emails your receipt and our team will contact you. Questions? Message us on WhatsApp.', 'Si completaste el pago, Stripe te envía el recibo y nuestro equipo te contactará. ¿Dudas? Escríbenos por WhatsApp.')) + '</p>'
        + '<p class="bk-fine">' + t('If we cannot attend you, we refund 100%.', 'Si no podemos atenderte, te reembolsamos el 100 %.') + '</p>'
        + waBtn(t('Hi! I just paid my booking ', '¡Hola! Acabo de pagar mi reserva ') + (ok ? j.ref : '')) + '</div>';
    });
  }
  function cancelledScreen(ref) {
    var saved = null; try { saved = JSON.parse(sessionStorage.getItem('pd-pay') || 'null'); } catch (e) {}
    if (saved && saved.ref !== ref) saved = null;
    root.innerHTML = '<div class="bk-done"><h2>' + t('Payment not completed', 'Pago no completado') + '</h2><p>' + t('Nothing was charged. We received your booking', 'No se cobró nada. Recibimos tu reserva') + ' <b>' + esc(ref) + '</b>. ' + t('You can pay now to secure it, or message us on WhatsApp.', 'Puedes pagar ahora para asegurarla, o escribirnos por WhatsApp.') + '</p><div class="bk-retry"></div>'
      + waBtn(t('Hi! About my booking ', '¡Hola! Sobre mi reserva ') + ref) + '</div>';
    if (!saved) return;
    var b = el('button', { type: 'button', class: 'bk-next bk-paybtn-main' }, '🔒 ' + t('Pay now', 'Pagar ahora'));
    b.onclick = function () {
      b.disabled = true; b.textContent = t('Opening secure checkout…', 'Abriendo pago seguro…');
      fetch('/api/pay/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(saved) })
        .then(function (r) { return r.json(); }).then(function (j) { if (j && j.url) location.href = j.url; else throw 0; })
        .catch(function () { b.textContent = t('Checkout unavailable — use WhatsApp', 'Pago no disponible — usa WhatsApp'); });
    };
    root.querySelector('.bk-retry').appendChild(b);
  }

  // ---------- boot ----------
  function boot() {
    root = document.getElementById('bk-app'); if (!root) return;
    var q = new URLSearchParams(location.search);
    if (q.get('paid') === '1' && q.get('sid')) { paidScreen(q.get('sid')); return; }
    if (q.get('cancelled') === '1' && /^PD-\d{6}-[0-9A-Z]{6}$/.test(q.get('ref') || '')) { cancelledScreen(q.get('ref')); return; }
    if (q.get('where') === 'clinic') state.where = 'clinic';
    var drip = q.get('drip'), qty = parseInt(q.get('qty') || '1', 10);
    DRIPS.forEach(function (d) { if (d.id === drip) state.qty[d.id] = Math.max(1, Math.min(30, qty || 1)); });
    if (q.get('group')) { var g = DRIPS[1]; if (!drip) state.qty[g.id] = GROUP_MIN; }
    if (q.get('service') === 'aesthetic') state.where = 'clinic';   // mobile X-ray is requested from where the guest is staying
    var tr = q.get('treatment'); AES.forEach(function (a) { if (a.id === tr) state.aes[a.id] = true; });
    var ar = q.get('area'); if (ar && AREA_SLUGS.hasOwnProperty(ar)) { areaIdx = AREA_SLUGS[ar]; form.area = AREAS[areaIdx]; }
    var s = q.get('service'); if (s === 'iv' && !drip) wantIV = true; if (s === 'aesthetic' && !tr) state.aes.lips = true; if (s === 'imaging') state.imaging = true; if (s === 'doctor') state.doctor = true; if (s === 'video') state.video = true; if (s === 'pharmacy') { state.pharmacy = true; wantPharm = true; } if (s === 'nurse') state.nurse = true;
    render();
    root.scrollIntoView = root.scrollIntoView || function () {};
    // Payments on/off, who charges and the policy come from the server; until then the page works as a request form.
    fetch('/api/pay-config/').then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
      if (c && c.mode) { PAY = c; if (c.tipPcts) TIP_PCTS = c.tipPcts; if (c.defaultTip != null) tipSel.pct = c.defaultTip; render(); }
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
