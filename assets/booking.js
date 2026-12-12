/* PharmacyDoctors.com online booking: catalog + cart + calendar + details -> /api/book (team email by Resend, then Stripe
   Checkout for 100 % of the fixed-price services + optional tip). WhatsApp is always the second option.
   If /api/book is unavailable, the old path (Web3Forms; FormSubmit if no key) + WhatsApp keeps bookings coming in.
   Prices mirror /prices/ and api/_lib/catalog.mjs (the server recomputes every amount). Language from <html lang>. */
(function () {
  'use strict';
  var ORDER_EMAIL_ENDPOINT = 'https://formsubmit.co/ajax/cmccompanydental@gmail.com';
  // Web3Forms lets us set the sender name. Paste the free access key here to switch providers.
  var WEB3FORMS_KEY = '61ecefdf-b8ed-4b03-b9e9-b83c05a29c0f';
  // No deposit (2026-11-25). The old deposit link stays off here.
  var DEPOSIT_URL = '';
  var DEPOSIT = 50;
  // Direct payment (2026-12-07): filled from /api/pay-config. null = payments off (bookings are only emailed).
  var PAY = null, payKnown = false;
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
    { id: 'energy-b12', name: 'Energy & B12', door: 159, clinic: 129, tag: t('Energy', 'Energía'), desc: t('B vitamins and fluids after a long flight or a low-energy day.', 'Vitaminas B y líquidos después de un vuelo largo o un día de cansancio.') },
    { id: 'performance-recovery', name: 'Performance & Recovery', door: 159, clinic: 129, tag: t('Athletic', 'Deportivo'), desc: t('Muscle & athletic recovery after golf, fishing or training.', 'Recuperación muscular y deportiva después de golf, pesca o ejercicio.') },
    { id: 'beauty-glow', name: 'Beauty Glow', door: 159, clinic: 129, tag: t('Beauty', 'Belleza'), desc: t('Contains glutathione, included in the price.', 'Contiene glutatión, incluido en el precio.') },
    { id: 'nad-plus', name: 'NAD+', door: 279, clinic: 279, noGroup: true, review: true, tag: t('Assessment first', 'Valoración primero'), desc: t('Our doctor reviews your health first. Not charged when you book.', 'Nuestro médico revisa tu salud primero. No se cobra al reservar.') }
  ];
  var GROUP_MIN = 6, GROUP_PRICE = 119;
  var DOCTOR = { door: 189, clinic: 99 };
  var VIDEO = 59;
  var AREAS = ['Cabo San Lucas (downtown / Medano / Marina)', 'Pedregal', 'Tourist Corridor (Cabo Real, Chileno, Palmilla)', 'San José del Cabo', 'Puerto Los Cabos / Costa Azul', t('My area isn’t listed (tell us below)', 'Mi zona no está en la lista (indícala abajo)'),
    // Regional areas (owner, 2026-12-11): pharmacy delivery, IV therapy and video. Nothing is charged online there: the
    // team confirms coverage and price first. No doctor house calls, nurse, X-ray or aesthetics.
    t('La Paz, Baja California Sur · price confirmed first', 'La Paz, Baja California Sur · precio por confirmar'),
    t('Four Seasons Resort Los Cabos at Costa Palmas · price confirmed first', 'Four Seasons Resort Los Cabos at Costa Palmas · precio por confirmar'),
    t('Costa Palmas / La Ribera / East Cape · coverage and price confirmed first', 'Costa Palmas / La Ribera / Cabo del Este · cobertura y precio por confirmar')];
  var REGIONAL = [6, 7, 8];
  // Deep links from area pages (/book/?area=san-jose) pre-select the Area field; the guest can still change it.
  var AREA_SLUGS = { 'cabo-san-lucas': 0, 'pedregal': 1, 'corridor': 2, 'palmilla': 2, 'san-jose': 3, 'puerto-los-cabos': 4, 'costa-azul': 4, 'la-paz': 6, 'four-seasons-costa-palmas': 7, 'costa-palmas': 8, 'la-ribera': 8, 'east-cape': 8 };
  var AREA_NAMES = { 0: 'Cabo San Lucas', 1: 'Pedregal', 2: t('the Tourist Corridor', 'el Corredor Turístico'), 3: 'San José del Cabo', 4: 'Puerto Los Cabos / Costa Azul', 6: 'La Paz', 7: 'Four Seasons Resort Los Cabos at Costa Palmas', 8: 'Costa Palmas / La Ribera' };
  var areaIdx = null, started = false;
  // Where the guest came from: the booking opens on that service; everything else stays one tap away.
  var entryDrip = '', ENTRY = '';   // '', 'iv', 'group', 'doctor', 'video', 'pharmacy', 'imaging', 'nurse', 'aesthetic'

  var AES = [
    { id: 'lips', name: t('Lip fillers', 'Relleno de labios'), price: '$600', desc: t('Hyaluronic acid lip fillers', 'Ácido hialurónico para labios') },
    { id: 'botox', name: t('Facial Botox', 'Botox facial'), price: '$550', desc: t('Upper face from $550 · other areas from $170', 'Tercio superior $550 · otras zonas desde $170') },
    { id: 'rejuvenation', name: t('Facial rejuvenation', 'Rejuvenecimiento facial'), price: t('from $300', 'desde $300'), desc: t('NCTF, polynucleotides, Radiesse, Sculptra', 'NCTF, polinucleótidos, Radiesse, Sculptra') },
    { id: 'brightening', name: t('Skin brightening', 'Aclaramiento facial'), price: '$1,500', desc: t('Cosmelan depigmenting peel', 'Peeling despigmentante Cosmelan') }
  ];
  var state = { where: 'door', qty: {}, aes: {}, imaging: false, doctor: false, video: false, pharmacy: false, nurse: false, pharmacyList: '', guests: 0, date: null, time: '', step: 1 };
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
      out.push({ label: d.name + ' IV × ' + q, unit: unit, amount: unit * q, note: money(unit) + t(' each', ' c/u') + ' · ' + (d.review ? t('assessment first, not charged today', 'valoración primero, no se cobra hoy') : regionalArea() ? t('Los Cabos price; our team confirms the price for your area', 'precio de Los Cabos; nuestro equipo confirma el precio para tu zona') : g ? t('group rate, tax incl.', 'precio de grupo, IVA incl.') : t('tax incl.', 'IVA incl.')) });
    });
    if (state.doctor) out.push({ label: t('Doctor visit', 'Consulta médica') + (state.where === 'door' ? t(' at your location', ' a domicilio') : t(' at the clinic', ' en la clínica')), unit: DOCTOR[state.where], amount: DOCTOR[state.where], note: t('tax incl.', 'IVA incl.') });
    if (state.video) out.push({ label: t('Video consultation', 'Videoconsulta'), unit: VIDEO, amount: VIDEO, note: t('tax incl.', 'IVA incl.') });
    if (state.pharmacy) out.push({ label: t('Pharmacy delivery', 'Farmacia a domicilio'), unit: 0, amount: 0, note: regionalArea() ? t('our team sends you the price and the delivery cost first', 'primero te enviamos el precio y el costo de envío') : t('our team sends you the price first · free delivery over $99', 'primero te enviamos el precio · envío gratis en pedidos de más de $99') });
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
  function regionalArea() { return REGIONAL.some(function (i) { return form.area === AREAS[i]; }); }
  // Regional areas are offered for pharmacy and IV orders, never with a doctor visit, nurse, X-ray or aesthetics.
  function regionalOk() { return !state.doctor && !state.nurse && !state.imaging && !hasAes(); }
  function areaOptions() { return AREAS.filter(function (a, i) { return REGIONAL.indexOf(i) < 0 || regionalOk(); }).sort(function (a, b) { return (a === AREAS[5]) - (b === AREAS[5]); }); }
  function total() { return lines().reduce(function (s, l) { return s + l.amount; }, 0); }
  function hasAes() { return AES.some(function (a) { return state.aes[a.id]; }); }
  function videoOnly() { return state.video && !state.doctor && !state.pharmacy && !state.nurse && !state.imaging && !totalIV() && !hasAes(); }
  // A video call needs no address; a pharmacy delivery always does.
  function needsAddress() { return (state.where === 'door' && !videoOnly()) || state.pharmacy; }
  function pharmOnly() { return state.pharmacy && !state.doctor && !state.video && !state.nurse && !state.imaging && !totalIV() && !hasAes(); }
  // service name for analytics: never names, contact details, lists or symptoms
  // Product ids picked (catalog ids only), for analytics by product.
  function dripIds() { return DRIPS.filter(function (d) { return state.qty[d.id] > 0; }).map(function (d) { return d.id; }).join(',') || 'none'; }
  function svcName() { var iv = totalIV() ? (isGroup() ? 'iv_group' : 'iv') : ''; return state.doctor ? (iv ? 'doctor+' + iv : 'doctor') : iv || (state.pharmacy ? 'pharmacy' : state.video ? 'video' : state.imaging ? 'imaging' : state.nurse ? 'nurse' : hasAes() ? 'aesthetic' : 'other'); }
  function hasItems() { return totalIV() > 0 || state.doctor || state.video || state.pharmacy || state.nurse || hasAes() || state.imaging; }
  function payable() { return totalIV() > 0 || state.doctor || state.video; }
  // Direct payment: IV drips and doctor visits (and video once enabled on the server) are paid 100 % when booking.
  function payOn() { return !!(PAY && PAY.mode); }
  function payTotal() {
    if (!payOn() || regionalArea()) return 0;   // regional areas: the team confirms coverage and price before any charge
    var n = 0, group = isGroup();
    DRIPS.forEach(function (d) { var q = state.qty[d.id]; if (q && !d.review) n += q * ((group && !d.noGroup) ? GROUP_PRICE : (state.where === 'door' ? d.door : d.clinic)); });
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
    DRIPS.forEach(function (d) { if (d.review && state.qty[d.id]) u.push(d.name + t(' (doctor\'s assessment first)', ' (valoración médica primero)')); });
    if (state.video && !(PAY && PAY.video)) u.push(t('Video consultation', 'Videoconsulta'));
    if (state.pharmacy) u.push(t('Pharmacy', 'Farmacia'));
    if (state.nurse) u.push(t('Private nurse', 'Enfermera privada'));
    if (hasAes()) u.push(t('Aesthetic evaluation', 'Valoración estética'));
    if (state.imaging) u.push(t('X-ray', 'Rayos X'));
    return u;
  }

  // Los Cabos is UTC-7 all year. A date whose local fields read Cabo's clock, whatever the guest's phone says.
  function caboNow() { var n = new Date(); return new Date(n.getTime() + (n.getTimezoneOffset() - 420) * 60000); }
  // WhatsApp opens from a button, not a link: the message may carry personal data and link addresses reach analytics.
  function openWa(text) {
    var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
    if (window.pdTagWa) url = window.pdTagWa(url);
    if (typeof window.gtag === 'function') window.gtag('event', 'whatsapp_click', { link_url: 'https://wa.me/' + WA, link_text: 'booking', page_path: location.pathname });
    var w = window.open(url, '_blank'); if (w) w.opener = null; else location.href = url;
  }
  function waButton(label, textFn, cls) { var b = el('button', { type: 'button', class: cls }, label); b.onclick = function () { openWa(textFn()); }; return b; }
  var WA_ICON = '<svg><use href="#i-wa"/></svg>';
  // The folio is made here so a retry after a lost answer keeps it: the team gets one request and Stripe one checkout.
  function newFolio() {
    var A = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', b = new Uint8Array(6), r = '';
    (window.crypto || window.msCrypto).getRandomValues(b);
    for (var i = 0; i < 6; i++) r += A[b[i] % 32];
    return 'PD-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + r;
  }
  function emit(name, data) { if (typeof window.gtag === 'function') window.gtag('event', name, data); }
  // Which page of this site sent the guest to the booking: the path only, never the query. Kept for the tab so the
  // purchase after Stripe can carry it. "direct" when they came from outside or typed the address.
  function entryPath() {
    var s = 'direct';
    try {
      var r = document.referrer ? new URL(document.referrer) : null;
      if (r && r.host === location.host && !/^\/(book|es\/reservar)\//.test(r.pathname)) { s = r.pathname.slice(0, 80); sessionStorage.setItem('pd-entry', s); }
      else s = sessionStorage.getItem('pd-entry') || 'direct';
    } catch (e) {}
    return s;
  }

  // ---------- render ----------
  var root, lastStep = 0;
  var FOCUSABLE = 'button,input,select,textarea,summary';
  function focusKey(x) { return x.tagName + '|' + (x.getAttribute('aria-label') || x.getAttribute('data-k') || (x.closest('label') || x).textContent || ''); }
  function render() {
    // The whole step is repainted on every tap: keep the keyboard where it was.
    var act = document.activeElement, key = act && act !== document.body && root.contains(act) ? focusKey(act) : '';
    root.innerHTML = '';
    var steps = [t('Choose', 'Elige'), pharmOnly() ? t('Delivery time', 'Entrega') : t('Preferred time', 'Horario'), t('Your details', 'Tus datos'), t('Confirm', 'Confirmar')];
    var prog = el('ol', { class: 'bk-steps', 'aria-label': t('Booking steps', 'Pasos de la reserva') });
    steps.forEach(function (s, i) { prog.appendChild(el('li', { class: (i + 1 === state.step ? 'on' : '') + (i + 1 < state.step ? ' done' : '') }, '<span>' + (i + 1) + '</span>' + s)); });
    root.appendChild(prog);
    var grid = el('div', { class: 'bk-grid' });
    var main = el('div', { class: 'bk-main' });
    var side = el('aside', { class: 'bk-side', 'aria-label': t('Your booking', 'Tu reserva') });
    grid.appendChild(main); grid.appendChild(side); root.appendChild(grid);
    if (state.step === 2 || state.step === 3) main.appendChild(strip());
    [stepChoose, stepDate, stepDetails, stepReview][state.step - 1](main);
    renderSummary(side);
    document.body.classList.toggle('bk-focused', !!ENTRY || state.step > 1);
    if (lastStep && lastStep !== state.step) {
      var h2 = $('h2', main); if (h2) { h2.tabIndex = -1; h2.focus({ preventScroll: true }); }
      root.scrollIntoView({ block: 'start' });
    } else if (key) {
      var same = Array.prototype.filter.call(root.querySelectorAll(FOCUSABLE), function (x) { return focusKey(x) === key; })[0];
      if (same) same.focus({ preventScroll: true });
    }
    lastStep = state.step;
  }

  // What is being booked, with a way to change it (the full summary sits below the step on phones).
  function strip() {
    var ls = lines(), p = payTotal() || total();
    var what = ls.map(function (l) { return esc(l.label); }).join(', ');
    var where = videoOnly() ? t('By video', 'Por video') : needsAddress() ? (areaIdx !== null ? AREA_NAMES[areaIdx] : form.area ? esc(form.area) : t('Your hotel, villa or yacht', 'Tu hotel, villa o yate')) : t('Downtown clinic, Cabo San Lucas', 'Clínica del centro, Cabo San Lucas');
    var d = el('div', { class: 'bk-strip' }, '<div><b>' + what + '</b><small>' + where + (p ? ' · ' + money(p) + ' USD, ' + t('tax included', 'IVA incluido') : ' · ' + t('price confirmed by our team', 'precio confirmado por nuestro equipo')) + '</small></div>');
    var b = el('button', { type: 'button' }, t('Change', 'Cambiar')); b.onclick = function () { state.step = 1; render(); }; d.appendChild(b);
    return d;
  }

  // On the last step the amount includes the tip, so it matches the pay button.
  function payNow() {
    var tip = state.step === 4 ? tipAmount() : 0;
    return '<span>' + t('Pay today', 'Pagas hoy') + '<small>' + (tip ? t('includes an optional tip of ', 'incluye propina opcional de ') + money(tip) : t('plus an optional tip', 'más una propina opcional')) + '</small></span><b>' + money(payTotal() + tip) + '</b>';
  }

  function renderSummary(side) {
    var ls = lines();
    var h = '<h3>' + t('Your booking', 'Tu reserva') + '</h3>';
    if (ls.length) h += '<div class="bk-where">' + (videoOnly() ? t('By video', 'Por video') : needsAddress() ? t('At your hotel, villa or yacht', 'En tu hotel, villa o yate') : t('At our downtown clinic', 'En nuestra clínica del centro')) + '</div>';
    if (!ls.length) h += '<p class="bk-empty">' + t('Nothing selected yet.', 'Aún no seleccionas nada.') + '</p>';
    else h += '<ul class="bk-lines">' + ls.map(function (l) { return '<li><span>' + esc(l.label) + (l.note ? '<small>' + esc(l.note) + '</small>' : '') + '</span><b>' + (l.amount ? money(l.amount) : t('Quote', 'Cotización')) + '</b></li>'; }).join('') + '</ul>';
    if (state.date) h += '<div class="bk-when">📅 ' + fmtDate(state.date) + (state.time ? ' · ' + esc(state.time) : '') + '<small>' + t('Preferred time, Cabo local time', 'Horario preferido, hora de Cabo') + '</small></div>';
    var tot = total(), now = payTotal();
    if (tot) {
      h += '<div class="bk-total"><span>' + t('Total', 'Total') + '</span><b>' + money(tot) + ' USD</b></div>';
      if (now) h += '<ul class="bk-lines bk-paylines"><li class="bk-now">' + payNow() + '</li><li><span>' + t('Balance later', 'Saldo después') + '</span><b>' + money(tot - now) + '</b></li></ul>';
      h += '<p class="bk-fine">' + t('All prices include tax.', 'Todos los precios incluyen IVA.');
      if (now) h += ' ' + t('You pay by secure card checkout when you book. If we cannot attend you, we refund 100%.', 'Pagas con tarjeta de forma segura al reservar. Si no podemos atenderte, te reembolsamos el 100 %.');
      else if (payKnown) h += ' ' + t('Nothing is charged now. Our team confirms your time and how to pay.', 'No se cobra nada ahora. Nuestro equipo confirma tu horario y la forma de pago.');
      h += '</p>';
    }
    if (pharmOnly()) h += '<p class="bk-fine">' + t('Nothing is charged now. You approve the price before you pay.', 'No se cobra nada ahora. Tú apruebas el precio antes de pagar.') + '</p>';
    var left = GROUP_MIN - groupIV();
    if (state.where === 'door' && groupIV() > 0 && left > 0 && ENTRY !== 'doctor') h += '<div class="bk-nudge">👥 ' + t('Add ' + left + ' more IV' + (left > 1 ? 's' : '') + ' at the same address and each is $119 (tax incl.). NAD+ does not count.', 'Agrega ' + left + ' suero' + (left > 1 ? 's' : '') + ' más en el mismo domicilio y cada uno cuesta $119 (IVA incl.). El NAD+ no cuenta.') + '</div>';
    if (isGroup()) h += '<div class="bk-nudge ok">' + t('Group rate applied: $119 per IV, tax included', 'Precio de grupo aplicado: $119 por suero, IVA incluido') + '</div>';
    side.innerHTML = h;
  }

  function navButtons(main, canNext, nextLabel, onNext) {
    var row = el('div', { class: 'bk-nav' });
    if (state.step > 1) { var b = el('button', { type: 'button', class: 'bk-back' }, '← ' + t('Back', 'Atrás')); b.onclick = function () { state.step--; render(); }; row.appendChild(b); }
    var n = el('button', { type: 'button', class: 'bk-next' + (canNext ? '' : ' off') }, nextLabel);
    n.onclick = function () { if (!canNext) { var m = $('.bk-msg', main); if (m) { m.style.display = 'block'; m.scrollIntoView({ block: 'center' }); } return; } onNext(); };
    row.appendChild(n); main.appendChild(row);
  }

  // Step 1: catalog. The service the guest came for goes first; the rest is inside "Add another service".
  function whereToggle(main) {
    var iv = ENTRY === 'iv' || ENTRY === 'group' || (totalIV() > 0 && !state.doctor);
    var price = function (w) { if (state.doctor && !totalIV()) return ' · ' + money(DOCTOR[w]); if (ENTRY === 'group' && w === 'door') return ' · ' + t('$119 each for 6+', '$119 c/u con 6+'); return iv ? ' · ' + t('from ', 'desde ') + money(w === 'door' ? 159 : 129) : ''; };
    var tog = el('div', { class: 'bk-toggle', role: 'radiogroup', 'aria-label': t('Where', 'Dónde') });
    [['door', t('At my hotel, villa or yacht', 'En mi hotel, villa o yate')], ['clinic', t('At your downtown clinic', 'En su clínica del centro')]].forEach(function (o) {
      var b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(state.where === o[0]), class: state.where === o[0] ? 'on' : '' }, o[1] + price(o[0]));
      b.onclick = function () { state.where = o[0]; render(); }; tog.appendChild(b);
    });
    main.appendChild(tog);
    if (state.where === 'clinic' && (ENTRY === 'group' || groupIV() >= GROUP_MIN)) main.appendChild(el('p', { class: 'bk-hint' }, t('The $119 group rate is for visits at your hotel, villa or yacht. At the clinic each IV is $129.', 'El precio de grupo de $119 es para visitas en tu hotel, villa o yate. En la clínica cada suero cuesta $129.')));
  }
  function areaPill(main) {
    if (areaIdx === null || !(state.where === 'door' || state.pharmacy) || videoOnly()) return;
    main.appendChild(el('p', { class: 'bk-area' }, '📍 ' + (pharmOnly() ? t('We deliver in ', 'Entregamos en ') + '<b>' + AREA_NAMES[areaIdx] + '</b> · ' + (REGIONAL.indexOf(areaIdx) >= 0 ? t('delivery quoted for this area before you pay', 'el envío a esta zona se cotiza antes de pagar') : t('free delivery over $99 USD', 'envío gratis en pedidos de más de $99 USD')) : t('We come to you in ', 'Vamos a tu ubicación en ') + '<b>' + AREA_NAMES[areaIdx] + '</b> · ' + (REGIONAL.indexOf(areaIdx) >= 0 ? t('our team confirms coverage and price before anything is charged', 'nuestro equipo confirma cobertura y precio antes de cobrar') : t('same prices, tax included', 'mismos precios, IVA incluido')))));
  }
  function groupPanel(main) {
    var min = Math.max(1, totalIV()), box = el('div', { class: 'bk-group' });
    box.innerHTML = '<div class="bk-group-r"><b>' + t('How many guests want an IV?', '¿Cuántas personas quieren suero?') + '</b><div class="bk-qty"><button type="button" aria-label="' + t('One guest fewer', 'Una persona menos') + '">−</button><span aria-live="polite">' + state.guests + '</span><button type="button" aria-label="' + t('One more guest', 'Una persona más') + '">+</button></div></div>'
      + '<p>' + t('Choose one drip per guest below: ', 'Elige abajo un suero por persona: ') + '<b>' + totalIV() + ' ' + t('of', 'de') + ' ' + state.guests + '</b> ' + t('chosen.', 'elegidos.') + '</p>'
      + '<p class="bk-fine">' + t('Six or more of the seven drips at one address are $119 each, and you can mix them. NAD+ is $279 each and does not count toward the six.', 'Seis o más de los siete sueros en un mismo domicilio cuestan $119 cada uno y se pueden combinar. El NAD+ cuesta $279 y no cuenta para los seis.') + '</p>';
    var bs = box.querySelectorAll('button');
    bs[0].onclick = function () { if (state.guests > min) { state.guests--; render(); } };
    bs[1].onclick = function () { if (state.guests < 30) { state.guests++; render(); } };
    main.appendChild(box);
  }
  function ivList(main) {
    var cat = el('div', { class: 'bk-cat' }), grp = ENTRY === 'group' && state.where === 'door';
    // The drip chosen on the page the guest came from goes first.
    DRIPS.slice().sort(function (a, b) { return (b.id === entryDrip) - (a.id === entryDrip); }).forEach(function (d) {
      var q = state.qty[d.id], price = (isGroup() && !d.noGroup) ? GROUP_PRICE : (state.where === 'door' ? d.door : d.clinic);
      var c = el('div', { class: 'bk-item' + (q ? ' sel' : '') });
      c.innerHTML = '<div class="bk-item-t"><span class="bk-tag">' + d.tag + '</span><b>' + esc(d.name) + '</b><small>' + esc(d.desc) + '</small></div>'
        + '<div class="bk-item-p"><b>' + money(price) + '</b><small>' + (grp && !isGroup() && !d.noGroup ? t('$119 with 6+', '$119 con 6+') : t('tax incl.', 'IVA incl.')) + '</small></div>'
        + '<div class="bk-qty"><button type="button" aria-label="' + t('Remove one', 'Quitar uno') + ' ' + esc(d.name) + '">−</button><span aria-live="polite">' + q + '</span><button type="button" aria-label="' + t('Add one', 'Agregar uno') + ' ' + esc(d.name) + '">+</button></div>';
      var bs = c.querySelectorAll('button');
      var set = function (n) { state.qty[d.id] = Math.max(0, Math.min(30, n)); if (ENTRY === 'group') state.guests = Math.min(30, Math.max(state.guests, totalIV())); render(); };
      bs[0].onclick = function () { set(state.qty[d.id] - 1); };
      bs[1].onclick = function () { set(state.qty[d.id] + 1); };
      var left = state.guests - totalIV();
      if (ENTRY === 'group' && left > 1) {
        var all = el('button', { type: 'button', class: 'bk-all' }, totalIV() ? t('Add for the other ' + left, 'Para los otros ' + left) : t('Same for all ' + left, 'El mismo para los ' + left));
        all.setAttribute('aria-label', all.textContent + ': ' + d.name);
        all.onclick = function () { set(state.qty[d.id] + left); };
        c.querySelector('.bk-qty').insertBefore(all, bs[0]);
      }
      cat.appendChild(c);
    });
    main.appendChild(cat);
  }
  function check(parent, key, title, sub, price) {
    var lab = el('label', { class: 'bk-check' + (state[key] ? ' sel' : '') });
    lab.innerHTML = '<input type="checkbox"' + (state[key] ? ' checked' : '') + '><span><b>' + title + '</b><small>' + sub + '</small></span><em>' + price + '</em>';
    lab.querySelector('input').onchange = function (e) { state[key] = e.target.checked; render(); };
    parent.appendChild(lab);
  }
  var SERVICE = {
    doctor: function (p) { check(p, 'doctor', t('Doctor visit', 'Consulta médica'), t('English-speaking doctor, every day', 'Doctor bilingüe, todos los días'), money(DOCTOR[state.where]) + ' USD'); },
    video: function (p) { check(p, 'video', t('Video consultation', 'Videoconsulta'), t('See a doctor by video from anywhere', 'Consulta con un doctor por video desde donde estés'), money(VIDEO) + ' USD'); },
    pharmacy: function (p) { check(p, 'pharmacy', t('Pharmacy quote', 'Cotización de farmacia'), t('Medicines and essentials to your hotel or villa', 'Medicinas y productos a tu hotel o villa'), t('Quote', 'Cotización')); },
    nurse: function (p) { check(p, 'nurse', t('Private nurse', 'Enfermera privada'), t('Wound care, injections, monitoring', 'Curaciones, inyecciones, monitoreo'), t('Quote', 'Cotización')); },
    imaging: function (p) { check(p, 'imaging', t('X-ray quote', 'Cotización de rayos X'), t('Portable X-ray at your location when feasible, or at Clínica San José; quoted first', 'Rayos X portátil a domicilio si es viable, o en Clínica San José; con cotización previa'), t('Quote', 'Cotización')); }
  };
  function doctorModes(main) {
    var cur = state.doctor ? state.where : state.video ? 'video' : '';
    var box = el('div', { class: 'bk-modes', role: 'radiogroup', 'aria-label': t('How to see the doctor', 'Cómo ver al doctor') });
    [['door', t('At my hotel or villa', 'En mi hotel o villa'), t('The doctor comes to you', 'El doctor va a donde estás'), DOCTOR.door],
     ['clinic', t('At your downtown clinic', 'En su clínica del centro'), t('You come to us in Cabo San Lucas, 9 AM–11 PM', 'Vienes a Cabo San Lucas, 9:00–23:00'), DOCTOR.clinic],
     ['video', t('Online, by video', 'En línea, por video'), t('No visit; nothing is charged online', 'Sin visita; no se cobra en línea'), VIDEO]].forEach(function (o) {
      var b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(cur === o[0]), class: cur === o[0] ? 'on' : '' }, '<span><b>' + o[1] + '</b><small>' + o[2] + '</small></span><em>' + money(o[3]) + ' USD</em>');
      b.onclick = function () { state.doctor = o[0] !== 'video'; state.video = o[0] === 'video'; state.where = o[0] === 'clinic' ? 'clinic' : 'door'; render(); };
      box.appendChild(b);
    });
    main.appendChild(box);
  }
  function aesSection(main) {
    main.appendChild(el('h3', { class: 'bk-h' }, t('Aesthetic medicine', 'Medicina estética') + ' <small>' + t('evaluation first · Dra. Rosibel Núñez Rojo', 'valoración primero · Dra. Rosibel Núñez Rojo') + '</small>'));
    var ae = el('div', { class: 'bk-extras' });
    AES.forEach(function (a) {
      var lab = el('label', { class: 'bk-check' + (state.aes[a.id] ? ' sel' : '') });
      lab.innerHTML = '<input type="checkbox"' + (state.aes[a.id] ? ' checked' : '') + '><span><b>' + a.name + '</b><small>' + a.desc + '</small></span><em>' + a.price + '<small style="display:block;font-weight:500;font-size:.72em">' + t('tax incl.', 'IVA incl.') + '</small></em>';
      lab.querySelector('input').onchange = function (e) { state.aes[a.id] = e.target.checked; render(); };
      ae.appendChild(lab);
    });
    main.appendChild(ae);
    if (hasAes()) main.appendChild(el('p', { class: 'bk-fine' }, t('Aesthetic treatments are only done after an in-person evaluation; the evaluation fee and your final plan are confirmed by our team.', 'Los tratamientos estéticos se hacen solo después de una valoración presencial; el costo de la valoración y tu plan final los confirma nuestro equipo.')));
  }
  function services(main, keys) { var ex = el('div', { class: 'bk-extras' }); keys.forEach(function (k) { SERVICE[k](ex); }); main.appendChild(ex); }
  function pharmIntro(main) {
    main.appendChild(el('p', { class: 'bk-hint' }, t('Write your list, even if you are not sure of the name. You can also send a photo of the box or prescription on WhatsApp. Nothing is charged now: we confirm stock, prescription needs, the final price, any delivery fee and the delivery time first.', 'Escribe tu lista, aunque no sepas el nombre exacto. También puedes mandar foto de la caja o la receta por WhatsApp. No se cobra nada ahora: primero confirmamos existencias, si requiere receta, precio final, envío y hora de entrega.')));
    pharmBox(main);
  }
  var moreOpen = false;
  function stepChoose(main) {
    var title = { iv: t('Choose your IV', 'Elige tu suero'), group: t('Build your group IV visit', 'Arma tu visita de grupo'), doctor: t('How would you like to see the doctor?', '¿Cómo quieres ver al doctor?'), pharmacy: t('What do you need from the pharmacy?', '¿Qué necesitas de la farmacia?') };
    title.video = title.doctor;
    main.appendChild(el('h2', {}, title[ENTRY] || t('What would you like?', '¿Qué necesitas?')));
    var rest = function (m, keys, iv, aes) {
      if (iv) { m.appendChild(el('h3', { class: 'bk-h' }, t('IV drips', 'Sueros') + ' <small>' + t('one per person', 'uno por persona') + '</small>')); ivList(m); }
      if (keys.length) { m.appendChild(el('h3', { class: 'bk-h' }, t('Doctors, pharmacy & nursing', 'Doctor, farmacia y enfermería'))); services(m, keys); }
      if (state.pharmacy && ENTRY !== 'pharmacy') pharmBox(m);
      if (aes) aesSection(m);
    };
    var more = function (keys, iv) {
      var d = el('details', { class: 'bk-more' }); d.open = moreOpen; d.appendChild(el('summary', {}, t('Add another service', 'Agregar otro servicio')));
      d.ontoggle = function () { moreOpen = d.open; };
      rest(d, keys, iv, true); main.appendChild(d);
    };
    if (ENTRY === 'iv' || ENTRY === 'group') {
      whereToggle(main); areaPill(main);
      if (ENTRY === 'group') groupPanel(main);
      else if (!totalIV()) main.appendChild(el('p', { class: 'bk-hint' }, t('Tap + on the drip you want, one per guest.', 'Toca + en el suero que quieras, uno por persona.')));
      ivList(main);
      more(['doctor', 'video', 'pharmacy', 'nurse', 'imaging'], false);
    } else if (ENTRY === 'doctor' || ENTRY === 'video') {
      doctorModes(main); areaPill(main);
      more(['pharmacy', 'nurse', 'imaging'], true);
    } else if (ENTRY === 'pharmacy') {
      areaPill(main); if (state.pharmacy) pharmIntro(main); else services(main, ['pharmacy']);
      more(['doctor', 'video', 'nurse', 'imaging'], true);
    } else if (ENTRY === 'imaging' || ENTRY === 'nurse') {
      areaPill(main); services(main, [ENTRY]);
      more(['doctor', 'video', 'pharmacy', ENTRY === 'nurse' ? 'imaging' : 'nurse'], true);
    } else if (ENTRY === 'aesthetic') {
      whereToggle(main); aesSection(main); rest(main, ['doctor', 'video', 'pharmacy', 'nurse', 'imaging'], true, false);
    } else {
      whereToggle(main); areaPill(main); rest(main, ['doctor', 'video', 'pharmacy', 'nurse', 'imaging'], true, true);
    }
    var missing = ENTRY === 'group' && totalIV() < state.guests && totalIV() > 0;
    var noList = state.pharmacy && !state.pharmacyList.trim();
    main.appendChild(el('p', { class: 'bk-msg', role: 'alert' }, missing ? t('Choose a drip for each guest (' + totalIV() + ' of ' + state.guests + '), or change the number of guests.', 'Elige un suero por persona (' + totalIV() + ' de ' + state.guests + ') o cambia el número de personas.') : t('Choose at least one service to continue.', 'Elige al menos un servicio para continuar.')));
    navButtons(main, hasItems() && !missing, pharmOnly() ? t('Choose delivery time →', 'Elegir hora de entrega →') : t('Choose date & time →', 'Elegir fecha y hora →'), function () {
      if (state.pharmacy && !state.pharmacyList.trim()) { var m = $('.bk-msg', main); m.textContent = t('Tell us what you need from the pharmacy, or write that you will send a photo.', 'Dinos qué necesitas de la farmacia, o escribe que mandarás una foto.'); m.style.display = 'block'; var ta = $('textarea', main); if (ta) ta.focus(); return; }
      markStarted(); state.step = 2; render();
    });
  }
  // "Booking started": only what was picked and the area slug, never personal or clinical data.
  function markStarted() { if (started) return; started = true; emit('booking_start', { service: svcName(), where: state.where, area: areaSlug(), drips: dripIds(), entry: entryPath() }); }

  // Step 2: calendar
  var viewMonth = null;
  function fmtDate(d) { return d.toLocaleDateString(ES ? 'es-MX' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }
  function sameDay(a, b) { return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function stepDate(main) {
    markStarted();
    main.appendChild(el('h2', {}, pharmOnly() ? t('When would you like it?', '¿Cuándo lo quieres?') : t('Choose your preferred time', 'Elige tu horario preferido')));
    if (pharmOnly() && regionalArea()) main.appendChild(el('p', { class: 'bk-sub' }, t('This is your preferred time. Our team confirms whether and when we can deliver to your area before you pay.', 'Esta es tu hora preferida. Nuestro equipo confirma si podemos entregar en tu zona y a qué hora antes de que pagues.')));
    else if (pharmOnly()) main.appendChild(el('p', { class: 'bk-sub' }, t('We answer 24/7 and deliver every day. Late-night delivery (10 PM–7 AM) depends on availability and may add a fee; we tell you before you confirm.', 'Respondemos 24/7 y entregamos todos los días. La entrega de noche (22:00–7:00) depende de disponibilidad y puede tener un cargo; te lo decimos antes de confirmar.')));
    main.appendChild(el('p', { class: 'bk-sub' }, t('All times are local time in Los Cabos, Mexico. This is your preferred time: our team confirms it by WhatsApp or phone after you send your ', 'Todos los horarios son hora local de Los Cabos. Es tu horario preferido: nuestro equipo lo confirma por WhatsApp o llamada después de que envíes tu ') + (pharmOnly() ? t('request.', 'solicitud.') : t('booking.', 'reserva.'))));
    var today = caboNow(); today.setHours(0, 0, 0, 0);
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
      var now = caboNow(), isToday = sameDay(state.date, now);
      var clinic = state.where === 'clinic' && !videoOnly();
      var asap = isToday ? [t('As soon as possible (we confirm the time)', 'Lo antes posible (confirmamos la hora)')] : [], day = [], early = [];
      for (var hi = 0; hi < 24; hi++) for (var mm = 0; mm < 60; mm += 30) {
        var hh = (hi + 7) % 24;   // 7:00 AM first; 12:00-6:30 AM of the same date go under their own heading
        if (clinic && (hh < 9 || hh >= 23)) continue;   // clinic 9 AM-11 PM (owner 2026-12-07); last start 10:30 PM
        if (isToday && (hh * 60 + mm) < now.getHours() * 60 + now.getMinutes() + 60) continue;
        (hh < 7 ? early : day).push(new Date(2000, 0, 1, hh, mm).toLocaleTimeString(ES ? 'es-MX' : 'en-US', { hour: 'numeric', minute: '2-digit' }));
      }
      if (state.time && asap.concat(day, early).indexOf(state.time) < 0) state.time = '';   // e.g. 3 AM picked for the hotel, then changed to the clinic
      var addSlots = function (list, cls) { list.forEach(function (o) { var b = el('button', { type: 'button', class: cls + (state.time === o ? ' on' : ''), 'aria-pressed': String(state.time === o) }, o); b.onclick = function () { state.time = o; render(); }; slots.appendChild(b); }); };
      addSlots(asap, 'asap'); addSlots(day, 'day');
      if (early.length) { slots.appendChild(el('p', { class: 'bk-early' }, t('Early morning of ', 'Madrugada del ') + fmtDate(state.date))); addSlots(early, 'early'); }
      main.appendChild(slots);
      if (clinic) main.appendChild(el("p", { class: "bk-sub" }, t("Clinic hours: 9 AM–11 PM. Need another time? Message us on WhatsApp.", "Horario de clínica: 9:00–23:00. ¿Necesitas otra hora? Escríbenos por WhatsApp.")));
    }
    main.appendChild(el('p', { class: 'bk-msg' }, t('Pick a date and a time.', 'Elige fecha y hora.')));
    navButtons(main, !!(state.date && state.time), t('Your details →', 'Tus datos →'), function () { state.step = 3; render(); });
    var picked = $('.bk-slots .on', main); if (picked) picked.parentNode.scrollTop = Math.max(0, picked.offsetTop - picked.parentNode.offsetTop - 60);
  }

  // Step 3: details
  var form = { name: '', email: '', phone: '', area: '', address: '', people: '', notes: '' };
  function stepDetails(main) {
    main.appendChild(el('h2', {}, needsAddress() ? t('Where are you staying?', '¿Dónde te hospedas?') : t('Your details', 'Tus datos')));
    var f = el('div', { class: 'bk-form' });
    function field(key, label, type, ph, req, opts) {
      var w = el('label', { class: 'bk-f' }); w.appendChild(el('span', {}, label + (req ? ' *' : '')));
      var inp;
      if (opts) { inp = el('select', { class: 'bk-in' }); inp.appendChild(el('option', { value: '' }, t('Select…', 'Selecciona…'))); opts.forEach(function (o) { var op = el('option', { value: o }, o); if (form[key] === o) op.selected = true; inp.appendChild(op); }); }
      else if (type === 'textarea') { inp = el('textarea', { class: 'bk-in', rows: '3', placeholder: ph || '' }); }
      else { inp = el('input', { class: 'bk-in', type: type, placeholder: ph || '', autocomplete: { name: 'name', email: 'email', phone: 'tel' }[key] || 'off' }); }
      if (!opts) inp.value = form[key];
      inp.oninput = inp.onchange = function () { form[key] = inp.value; };
      inp.setAttribute('data-k', key); if (req) inp.setAttribute('aria-required', 'true');
      w.appendChild(inp); f.appendChild(w); return inp;
    }
    field('name', t('Full name', 'Nombre completo'), 'text', '', true);
    field('phone', t('Phone / WhatsApp (with country code)', 'Teléfono / WhatsApp (con lada)'), 'tel', '+1 555 123 4567', true);
    field('email', t('Email', 'Correo'), 'email', 'you@example.com', true);
    if (needsAddress()) {
      if (regionalArea() && !regionalOk()) { form.area = ''; areaIdx = null; }
      field('area', t('Area', 'Zona'), '', '', true, areaOptions());
      field('address', pharmOnly() ? t('Delivery point: hotel & room, villa or home address, or marina & slip', 'Punto de entrega: hotel y habitación, dirección de villa o casa, o marina y muelle') : t('Hotel & room, villa address or yacht slip', 'Hotel y habitación, dirección de la villa o muelle del yate'), 'text', '', true);
      f.appendChild(el('p', { class: 'bk-fine bk-help' }, t('My hotel or villa isn’t listed? There is no list: type the name of any hotel, resort, villa or rental. If you do not know it yet, write “to be confirmed”.', '¿Tu hotel o villa no aparece? No hay lista: escribe el nombre de cualquier hotel, resort, villa o renta. Si aún no lo sabes, escribe “por confirmar”.')));
    }
    field('notes', pharmOnly() ? t('Delivery notes (lobby or front desk, gate, name on the reservation)', 'Notas de entrega (lobby o recepción, caseta, nombre de la reservación)') : t('Anything we should know? (symptoms, allergies, medications, group details)', '¿Algo que debamos saber? (síntomas, alergias, medicamentos, detalles del grupo)'), 'textarea', '', false);
    main.appendChild(f);
    main.appendChild(el('p', { class: 'bk-msg', role: 'alert' }, t('Please fill in the required fields (*) with a valid email and phone.', 'Llena los campos obligatorios (*) con correo y teléfono válidos.')));
    navButtons(main, true, pharmOnly() ? t('Review order →', 'Revisar pedido →') : t('Review booking →', 'Revisar reserva →'), function () {
      var wrong = [];
      if (form.name.trim().length < 2) wrong.push('name');
      if (form.phone.replace(/\D/g, '').length < 8) wrong.push('phone');
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) wrong.push('email');
      if (needsAddress()) { if (!form.area) wrong.push('area'); if (!form.address.trim()) wrong.push('address'); }
      Array.prototype.forEach.call(f.querySelectorAll('[data-k]'), function (i) { var w = wrong.indexOf(i.getAttribute('data-k')) >= 0; i.classList.toggle('bk-bad', w); if (w) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); });
      if (wrong.length) { $('.bk-msg', main).style.display = 'block'; f.querySelector('[data-k="' + wrong[0] + '"]').focus(); return; }
      form.email = form.email.trim();
      state.step = 4; render();
    });
  }

  // Step 4: review + submit
  var orderId = null, sentFolio = null;
  function summaryText() {
    var L = lines().map(function (l) { return '• ' + l.label + (l.amount ? ' — ' + money(l.amount) : '') + (l.note ? ' (' + l.note + ')' : ''); }).join('\n');
    return [
      (pharmOnly() ? t('Order', 'Pedido') : t('Booking', 'Reserva')) + ' ' + orderId,
      t('Where', 'Dónde') + ': ' + (videoOnly() ? t('By video', 'Por video') : state.where === 'door' ? (form.area + ' — ' + form.address) : t('Downtown clinic', 'Clínica del centro') + (state.pharmacy ? ' · ' + t('Pharmacy to ', 'Farmacia a ') + form.area + ' — ' + form.address : '')),
      t('Preferred time (Cabo)', 'Horario preferido (Cabo)') + ': ' + fmtDate(state.date) + ' · ' + state.time,
      ENTRY === 'group' && totalIV() ? t('Guests', 'Personas') + ': ' + totalIV() : '',
      L,
      state.pharmacy && state.pharmacyList ? t('Pharmacy list', 'Lista de farmacia') + ': ' + state.pharmacyList : '',
      total() ? t('Total', 'Total') + ': ' + money(total()) + ' USD ' + t('(tax incl.)', '(IVA incl.)') : t('Total: our team confirms the price first', 'Total: nuestro equipo confirma primero el precio'),
      t('Name', 'Nombre') + ': ' + form.name, t('Phone', 'Teléfono') + ': ' + form.phone, 'Email: ' + form.email,
      form.notes ? t('Notes', 'Notas') + ': ' + form.notes : ''
    ].filter(Boolean).join('\n');
  }
  function stepReview(main) {
    if (!orderId) orderId = newFolio();
    main.appendChild(el('h2', {}, pharmOnly() ? t('Review your quote request', 'Revisa tu solicitud de cotización') : payTotal() > 0 ? t('Review and pay', 'Revisa y paga') : t('Review and send', 'Revisa y envía')));
    var pre = el('div', { class: 'bk-review' }); pre.textContent = summaryText(); main.appendChild(pre);
    var paying = payTotal() > 0, unpaid = unpaidItems();
    var assure = pharmOnly() ? '<li>' + (regionalArea() ? t('Nothing is charged now. We confirm coverage, stock, the final price (products plus the delivery cost for your area) and the delivery time by WhatsApp or phone before you pay.', 'No se cobra nada ahora. Confirmamos cobertura, existencias, precio final (productos más el costo de envío a tu zona) y hora de entrega por WhatsApp o llamada antes de que pagues.') : t('Nothing is charged now. We confirm stock, the final price (products plus any delivery fee; free over $99 USD) and the delivery time by WhatsApp or phone before you pay.', 'No se cobra nada ahora. Confirmamos existencias, precio final (productos más el envío, si aplica; gratis en pedidos de más de $99 USD) y hora de entrega por WhatsApp o llamada antes de que pagues.')) + '</li><li>' + t('Prescription medicines are only supplied with a valid prescription.', 'Los medicamentos con receta solo se entregan con receta válida.') + '</li><li>' + t('In a life-threatening emergency call 911.', 'En una emergencia que ponga en riesgo la vida llama al 911.') + '</li>' : '<li>' + (paying
      ? t('You pay 100% of the services above now, by secure card checkout (Stripe). If we cannot attend you, we refund 100%.', 'Pagas ahora el 100 % de los servicios de arriba, con pago seguro con tarjeta (Stripe). Si no podemos atenderte, te reembolsamos el 100 %.')
      : t('Nothing is charged now. Our team confirms the time, the price and how to pay by WhatsApp or phone.', 'No se cobra nada ahora. Nuestro equipo confirma el horario, el precio y la forma de pago por WhatsApp o llamada.')) + '</li>'
      + (paying && unpaid.length ? '<li>' + t('Not charged now, our team quotes and confirms it: ', 'No se cobra ahora, nuestro equipo lo cotiza y confirma: ') + esc(unpaid.join(', ')) + '.</li>' : '')
      + (paying ? '<li>' + t('The time above is your preference. Our team confirms it by WhatsApp or phone after you pay.', 'El horario de arriba es tu preferencia. Nuestro equipo lo confirma por WhatsApp o llamada después de que pagues.') + '</li>' : '')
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
        var now = $('.bk-now', root); if (now) now.innerHTML = payNow();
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
    var send = el('button', { type: 'button', class: 'bk-next' + (paying ? ' bk-paybtn-main' : '') }, paying ? '' : pharmOnly() ? t('Request a pharmacy quote', 'Solicitar cotización') : t('Send booking request', 'Enviar solicitud de reserva'));
    if (paying) { send.innerHTML = '🔒 <span></span>'; payBtnLabel = send.querySelector('span'); }
    row.appendChild(back); row.appendChild(send); main.appendChild(row);
    // WhatsApp, always the second option (owner, 2026-12-07)
    var alt = el('p', { class: 'bk-alt' }, t('Prefer to talk first?', '¿Prefieres hablar antes?') + ' ');
    alt.appendChild(waButton(t('Book on WhatsApp', 'Reservar por WhatsApp'), function () { return t('Hi! I would like to book:', '¡Hola! Quiero reservar:') + '\n' + summaryText(); }, 'bk-wa-alt'));
    main.appendChild(alt);
    paint();
    function bookingBody() {
      var aes = []; AES.forEach(function (a) { if (state.aes[a.id]) aes.push(a.id); });
      var drips = {}; DRIPS.forEach(function (d) { if (state.qty[d.id]) drips[d.id] = state.qty[d.id]; });
      return { ref: orderId, guests: ENTRY === 'group' ? totalIV() : 0, lang: ES ? 'es' : 'en', where: state.where, drips: drips, doctor: state.doctor, video: state.video, pharmacy: state.pharmacy, pharmacyList: state.pharmacyList, nurse: state.nurse, aesthetics: aes, imaging: state.imaging,
        date: fmtDate(state.date) + ', ' + state.date.getFullYear(), time: state.time, name: form.name, phone: form.phone, email: form.email, area: form.area, address: form.address, notes: form.notes,
        tip: String(tipSel.pct), tipUsd: tipSel.other, referrer: window.PD_REF || '', page: location.href, hp: hp.value };
    }
    function legacySend() {
      var payload = {
        _subject: 'PharmacyDoctors.com · New booking ' + orderId + ' — ' + form.name + ' — ' + fmtDate(state.date) + ' ' + state.time + (window.PD_REF ? ' · ref ' + window.PD_REF : ''),
        _template: 'table', _captcha: 'false', _replyto: form.email,
        Booking: orderId, Name: form.name, Phone: form.phone, Email: form.email,
        Where: videoOnly() ? 'Video' : state.where === 'door' ? 'At customer location' : 'Downtown clinic', Area: form.area || '-', Address: form.address || '-',
        Date: fmtDate(state.date), Time: state.time + ' (preferred, not confirmed)',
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
      var payload = JSON.stringify(body);
      var call = function () { return fetch('/api/book/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload }); };
      // If the answer is lost, ask once more with the same folio: the server does not repeat the email or the checkout.
      call().catch(function () { return new Promise(function (ok) { setTimeout(ok, 1200); }).then(call); })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }, function () { return { ok: false, j: {} }; }); })
        .then(function (res) {
          if (res.ok && res.j && res.j.ok) {
            if (res.j.ref) orderId = res.j.ref;
            if (res.j.url) {
              try { sessionStorage.setItem('pd-pay', JSON.stringify({ ref: res.j.ref, lang: body.lang, where: body.where, drips: body.drips, doctor: body.doctor, video: body.video, tip: body.tip, tipUsd: body.tipUsd })); } catch (e) {}
              received();
              emit('begin_checkout', { value: payTotal() + tipAmount(), currency: 'USD', service: svcName(), drips: dripIds(), where: state.where, entry: entryPath() });
              location.href = res.j.url; return;
            }
            done(true, res.j.payError);
            return;
          }
          if (res.j && res.j.field) { send.disabled = false; state.step = res.j.field === 'date' ? 2 : res.j.field === 'items' ? 1 : 3; render(); return; }
          legacySend();
        })
        .catch(function () { legacySend(); });
    };
    // "Request received": only once the team's inbox accepted it, one time per folio.
    function received() {
      if (sentFolio === orderId) return; sentFolio = orderId;
      emit('generate_lead', { method: 'online_booking', value: total(), currency: 'USD' });
      emit('booking_request', { value: total(), currency: 'USD', items: totalIV(), service: svcName(), drips: dripIds(), entry: entryPath() });
    }
    function done(ok, payError) {
      if (ok) received();
      var quote = state.nurse || state.imaging || hasAes(), steps;
      if (pharmOnly()) steps = [t('Our team checks stock and whether you need a prescription, then sends you the total, any delivery fee and the delivery time by WhatsApp or phone.', 'Nuestro equipo revisa existencias y si necesitas receta, y te envía el total, el envío y la hora de entrega por WhatsApp o llamada.'), t('You accept the quote by replying to that message. Nothing is ordered until you do.', 'Aceptas la cotización respondiendo ese mensaje. Nada se pide hasta que lo hagas.'), t('You pay by secure link or on delivery (card, USD or pesos).', 'Pagas con enlace seguro o al recibir (tarjeta, USD o pesos).')];
      else if (videoOnly()) steps = [t('Our team confirms your video time and how to pay the $59 by WhatsApp or phone.', 'Nuestro equipo confirma el horario de tu videoconsulta y cómo pagar los $59 por WhatsApp o llamada.'), t('You receive the video link for the confirmed time.', 'Recibes el enlace de video para el horario confirmado.')];
      else if (quote) steps = [t('Our team confirms what is feasible and sends you the price.', 'Nuestro equipo confirma qué es viable y te envía el precio.'), t('You approve it and we confirm the time.', 'Tú lo apruebas y confirmamos el horario.')];
      else steps = [t('Our team confirms your time by WhatsApp or phone.', 'Nuestro equipo confirma tu horario por WhatsApp o llamada.'), t('You receive a secure payment link.', 'Recibes un enlace de pago seguro.')];
      main.innerHTML = '<div class="bk-done"><div class="bk-ok">' + (ok ? '✓' : '!') + '</div><h2 tabindex="-1">' + (ok ? (pharmOnly() ? t('Quote request received', 'Solicitud de cotización recibida') : t('Request received', 'Solicitud recibida')) : t('Not sent yet', 'Aún no se envía')) + '</h2>'
        + '<p>' + (ok ? t('Your reference is', 'Tu folio es') + ' <b>' + esc(orderId) + '</b>.' : t('We could not send it from your browser. Nothing was charged and your details are still here: try again, or send the same request on WhatsApp.', 'No pudimos enviarla desde tu navegador. No se cobró nada y tus datos siguen aquí: intenta de nuevo o envía la misma solicitud por WhatsApp.')) + '</p>'
        + (ok && payError ? '<p class="bk-fine">' + t('We could not open the card checkout right now. Nothing was charged; we will send you a secure payment link.', 'No pudimos abrir el pago con tarjeta en este momento. No se cobró nada; te enviaremos un enlace de pago seguro.') + '</p>' : '')
        + (ok ? statusList([[1, t('Request received', 'Solicitud recibida')], [0, t('Time: our team confirms it', 'Horario: lo confirma nuestro equipo')], [0, t('Payment: nothing charged yet', 'Pago: aún no se cobra nada')]]) + '<div class="bk-next-steps"><b>' + t('What happens next', 'Qué sigue') + '</b><ol><li>' + steps.join('</li><li>') + '</li></ol></div>' : '')
        + '<div class="bk-retry"></div><p class="bk-fine">' + t('Questions? Call', '¿Dudas? Llama al') + ' <a href="tel:+526242261023">+52 624 226 1023</a> (24/7).</p></div>';
      var acts = main.querySelector('.bk-retry');
      if (ok) acts.appendChild(waButton(WA_ICON + t('Message us about this request', 'Escríbenos sobre esta solicitud'), function () { return t('Hi! I just sent a request on your website. Reference: ', '¡Hola! Acabo de enviar una solicitud en su sitio. Folio: ') + orderId; }, 'btn btn-wa'));
      else {
        var again = el('button', { type: 'button', class: 'bk-next' }, t('Try again', 'Intentar de nuevo')); again.onclick = function () { state.step = 4; render(); };
        acts.appendChild(again);
        acts.appendChild(waButton(WA_ICON + t('Send on WhatsApp', 'Enviar por WhatsApp'), function () { return t('Hi! I would like to book:', '¡Hola! Quiero reservar:') + '\n' + summaryText(); }, 'btn btn-wa'));
      }
      root.scrollIntoView({ block: 'start' }); main.querySelector('h2').focus({ preventScroll: true });
    }
  }
  // Request, time and payment are three different things and may be confirmed in any order.
  function statusList(items) { return '<ul class="bk-status-list">' + items.map(function (i) { return '<li class="' + (i[0] ? 'ok' : 'wait') + '"><span aria-hidden="true">' + (i[0] ? '✓' : '…') + '</span>' + i[1] + '</li>'; }).join('') + '</ul>'; }

  // ---------- return from Stripe ----------
  function waBtn(text) { return '<a class="btn btn-wa" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener">' + WA_ICON + 'WhatsApp</a>'; }
  // Coming back from Stripe proves nothing: the screen says "paid" only when the server checked it with Stripe.
  function paidScreen(sid, tries) {
    if (!tries) root.innerHTML = '<div class="bk-done"><p role="status">' + t('Checking your payment…', 'Verificando tu pago…') + '</p></div>';
    fetch('/api/pay-status/?sid=' + encodeURIComponent(sid)).then(function (r) { return r.json(); }).catch(function () { return {}; }).then(function (j) {
      var ok = j && j.paid;
      if (!ok && (tries || 0) < 3) { setTimeout(function () { paidScreen(sid, (tries || 0) + 1); }, 2500); return; }
      if (ok) {
        var seen = false; try { seen = sessionStorage.getItem('pd-paid') === j.ref; sessionStorage.setItem('pd-paid', j.ref); sessionStorage.removeItem('pd-pay'); } catch (e) {}
        if (!seen) emit('purchase', { transaction_id: j.ref, value: j.amount, currency: 'USD', service: j.service || 'other', entry: entryPath() });
      }
      root.innerHTML = '<div class="bk-done"><div class="bk-ok">' + (ok ? '✓' : '…') + '</div><h2>' + (ok ? t('Payment received. Thank you!', '¡Pago recibido, gracias!') : t('We are confirming your payment', 'Estamos confirmando tu pago')) + '</h2>'
        + '<p>' + (ok ? t('Reference', 'Folio') + ' <b>' + esc(j.ref) + '</b> · ' + money(j.amount) + ' USD. ' + t('Stripe emails your receipt.', 'Stripe te envía el recibo por correo.') : t('We could not verify it yet. If you completed the payment, Stripe emails your receipt and our team will contact you; do not pay twice.', 'Aún no pudimos verificarlo. Si completaste el pago, Stripe te envía el recibo y nuestro equipo te contactará; no pagues dos veces.')) + '</p>'
        + statusList([[ok, t('Request received', 'Solicitud recibida')], [ok, ok ? t('Payment confirmed', 'Pago confirmado') : t('Payment: being verified', 'Pago: en verificación')], [0, t('Time: our team confirms it by WhatsApp or phone', 'Horario: nuestro equipo lo confirma por WhatsApp o llamada')]])
        + '<p class="bk-fine">' + t('If we cannot attend you, we refund 100%.', 'Si no podemos atenderte, te reembolsamos el 100 %.') + '</p>'
        + waBtn(ok ? t('Hi! I just paid my booking ', '¡Hola! Acabo de pagar mi reserva ') + j.ref : t('Hi! I have a question about my payment', '¡Hola! Tengo una duda sobre mi pago')) + '</div>';
    });
  }
  function cancelledScreen(ref) {
    var saved = null; try { saved = JSON.parse(sessionStorage.getItem('pd-pay') || 'null'); } catch (e) {}
    if (saved && saved.ref !== ref) saved = null;
    root.innerHTML = '<div class="bk-done"><h2>' + t('Payment not completed', 'Pago no completado') + '</h2><p>' + t('Nothing was charged. We received your request', 'No se cobró nada. Recibimos tu solicitud') + ' <b>' + esc(ref) + '</b>. ' + t('You can pay now, or message us on WhatsApp.', 'Puedes pagar ahora o escribirnos por WhatsApp.') + '</p>' + statusList([[1, t('Request received', 'Solicitud recibida')], [0, t('Payment: not completed', 'Pago: sin completar')], [0, t('Time: not confirmed', 'Horario: sin confirmar')]]) + '<div class="bk-retry"></div>'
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
    entryPath();
    var q = new URLSearchParams(location.search);
    if (q.get('paid') === '1' || q.get('cancelled') === '1') document.body.classList.add('bk-focused');
    if (q.get('paid') === '1' && q.get('sid')) { paidScreen(q.get('sid')); return; }
    if (q.get('cancelled') === '1' && /^PD-\d{6}-[0-9A-Z]{6}$/.test(q.get('ref') || '')) { cancelledScreen(q.get('ref')); return; }
    // Left Stripe with the back button: offer to finish that payment instead of sending a second request.
    var un = null; try { un = JSON.parse(sessionStorage.getItem('pd-pay') || 'null'); } catch (e) {}
    if (un && /^PD-\d{6}-[0-9A-Z]{6}$/.test(un.ref || '')) root.parentNode.insertBefore(el('p', { class: 'bk-hint bk-unpaid' }, t('We already have your request ', 'Ya tenemos tu solicitud ') + '<b>' + un.ref + '</b>' + t(', but the payment was not completed. ', ', pero el pago no se completó. ') + '<a href="?cancelled=1&amp;ref=' + un.ref + '">' + t('Finish paying', 'Terminar el pago') + '</a>'), root);
    var s = q.get('service'), drip = q.get('drip'), qty = Math.max(1, Math.min(30, parseInt(q.get('qty') || '1', 10) || 1)), known = DRIPS.some(function (d) { return d.id === drip; });
    if (q.get('where') === 'clinic' || s === 'aesthetic') state.where = 'clinic';   // mobile X-ray is requested from where the guest is staying
    if (known) { state.qty[drip] = qty; entryDrip = drip; }
    // Several drips chosen in the catalog: ?drips=rapid-hydration:2,beauty-glow:4
    (q.get('drips') || '').split(',').forEach(function (p) {
      var a = p.split(':'), n = Math.max(0, Math.min(30, parseInt(a[1], 10) || 0));
      if (n && DRIPS.some(function (d) { return d.id === a[0]; })) { state.qty[a[0]] = n; known = true; }
    });
    if (q.get('group')) { ENTRY = 'group'; state.guests = known ? qty : q.get('qty') ? qty : GROUP_MIN; }
    else if (known || s === 'iv') ENTRY = 'iv';
    else if (['doctor', 'video', 'pharmacy', 'imaging', 'nurse', 'aesthetic'].indexOf(s) >= 0) ENTRY = s;
    if (['doctor', 'video', 'pharmacy', 'imaging', 'nurse'].indexOf(s) >= 0) state[s] = true;
    var tr = q.get('treatment'); AES.forEach(function (a) { if (a.id === tr) state.aes[a.id] = true; });
    if (s === 'aesthetic' && !hasAes()) state.aes.lips = true;
    var ar = q.get('area'); if (ar && AREA_SLUGS.hasOwnProperty(ar)) { areaIdx = AREA_SLUGS[ar]; form.area = AREAS[areaIdx]; }
    // A doctor, video, nurse or X-ray link already says what is wanted: go straight to the time, with "Change" on top.
    if (['doctor', 'video', 'imaging', 'nurse'].indexOf(ENTRY) >= 0) state.step = 2;
    render();
    // Back from Stripe with the browser's back button: the page may come from memory with the button still disabled.
    window.addEventListener('pageshow', function (e) { if (e.persisted && state.step === 4) render(); });
    root.scrollIntoView = root.scrollIntoView || function () {};
    // Payments on/off, who charges and the policy come from the server; until then the page works as a request form.
    fetch('/api/pay-config/').then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
      payKnown = true;
      if (c && c.mode) { PAY = c; if (c.tipPcts) TIP_PCTS = c.tipPcts; if (c.defaultTip != null) tipSel.pct = c.defaultTip; }
      // Repaint unless the guest is already typing.
      if (!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) render();
    }).catch(function () { payKnown = true; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
