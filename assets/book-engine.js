/* PharmacyDoctors booking sheet, V5 (2026-12-13). One global "Book Now" on every page.
   - Phones: a bottom sheet (fixed header, 48 px close, back, the call to action always in reach, safe areas,
     iOS keyboard). Desktop: a centred dialog. Focus stays inside, Esc and the browser's Back close it or go one
     view back, focus and scroll return to where they were, and it never adds more than one history entry.
   - It reuses the site's booking form (assets/booking.js, loaded on first use): there is one booking system.
   - Opening it creates nothing: bookings exist only after "Continue to payment" / "Send request" on the server.
   - Its views change no URL, so search engines index nothing new; /book/ and /es/reservar/ keep working without JS.
   API: window.openBooking({ service, drip, drips, where, qty, area, treatment, source, view })
        window.closeBooking()
   Links to /book/… or /es/reservar/… and elements with data-book="service=doctor&where=door" open it.
   Analytics: service ids, drip ids and where it was opened from; never names, contacts, addresses or symptoms. */
(function () {
  'use strict';
  if (window.openBooking) return;
  var d = document, b = d.body, html = d.documentElement;
  var ES = (html.lang || '').toLowerCase().indexOf('es') === 0;
  function t(en, es) { return ES ? es : en; }
  // The one WhatsApp / phone line (same as the header, the bar and Sofia).
  var WA = '526242261023', TEL = '+526242261023';
  var BOOK = ES ? '/es/reservar/' : '/book/';
  function wa(text) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); }
  function ev(name, data) { if (typeof window.gtag === 'function') window.gtag('event', name, data || {}); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  var PHARMACY_MSG = t('Hi PharmacyDoctors! I need pharmacy delivery in Los Cabos. Could you please confirm availability, the total including delivery, and the estimated delivery time?',
    '¡Hola, PharmacyDoctors! Necesito una entrega de farmacia en Los Cabos. ¿Me podrían confirmar disponibilidad, precio total con envío y tiempo estimado de entrega?');

  // ---------- catalog (prices mirror /prices/ and api/_lib/catalog.mjs; the server recomputes every amount) ----------
  var IV = [
    { id: 'rapid-hydration', name: 'Rapid Hydration', en: 'Fluids and electrolytes after sun, heat or travel.', es: 'Líquidos y electrolitos tras sol, calor o viaje.', url: '/rapid-hydration/' },
    { id: 'hangover-rescue', name: 'Hangover Rescue', en: 'Fluids and vitamins for the morning after.', es: 'Líquidos y vitaminas para la mañana siguiente.', url: '/hangover-rescue/' },
    { id: 'myers-cocktail', name: 'Myers Cocktail', en: 'The classic vitamin and mineral drip.', es: 'El suero clásico de vitaminas y minerales.', url: '/myers-cocktail/' },
    { id: 'immunity-armor', name: 'Immunity Armor', en: 'Vitamin C and zinc for run-down travel days.', es: 'Vitamina C y zinc para días de desgaste.', url: '/immunity-armor/' },
    { id: 'energy-b12', name: 'Energy & B12', en: 'B12 and B-complex after a long flight.', es: 'B12 y complejo B tras un vuelo largo.', url: '/energy-b12/' },
    { id: 'performance-recovery', name: 'Performance & Recovery', en: 'Muscle and athletic recovery after golf or training.', es: 'Recuperación muscular tras golf o ejercicio.', url: '/performance-recovery/' },
    { id: 'beauty-glow', name: 'Beauty Glow', en: 'Our drip with glutathione and vitamin C.', es: 'Nuestro suero con glutatión y vitamina C.', url: '/beauty-glow/' },
    { id: 'nad-plus', name: 'NAD+', nad: true, en: 'Doctor’s assessment first. Not charged at booking.', es: 'Valoración médica primero. No se cobra al reservar.', url: '/nad-plus-iv-therapy-cabo/' }
  ];
  var IV_WHERE = { door: 159, clinic: 129, group: 119 };
  // Aesthetic medicine: reference prices from /aesthetic-medicine-cabo/. The evaluation in person sets the final price.
  var AES = [
    { id: 'lips', img: 'lip-fillers', name: t('Lip fillers', 'Relleno de labios'), line: t('Natural volume and definition with hyaluronic acid.', 'Volumen y definición naturales con ácido hialurónico.'), price: t('Reference price: $600 USD', 'Precio de referencia: $600 USD'),
      msg: t("Hi PharmacyDoctors! I'm interested in lip fillers. Could you please confirm pricing and availability for an in-person evaluation in Cabo San Lucas?", '¡Hola, PharmacyDoctors! Me interesa el relleno de labios. ¿Me podrían confirmar precio y disponibilidad para una valoración presencial en Cabo San Lucas?') },
    { id: 'botox', img: 'botox-face', name: t('Botox', 'Bótox'), line: t('Softens expression lines on the upper face.', 'Suaviza las líneas de expresión del tercio superior.'), price: t('Reference: upper face $550 · small areas from $170', 'Referencia: tercio superior $550 · zonas pequeñas desde $170'),
      msg: t("Hi PharmacyDoctors! I'm interested in Botox treatment. Could you please send me information about pricing and available appointments?", '¡Hola, PharmacyDoctors! Me interesa el tratamiento con bótox. ¿Me podrían enviar información sobre precios y citas disponibles?') },
    { id: 'rejuvenation', img: 'facial-rejuvenation', name: t('Facial rejuvenation', 'Rejuvenecimiento facial'), line: t('Skin quality and collagen treatments, such as polynucleotides.', 'Tratamientos de calidad de piel y colágeno, como polinucleótidos.'), price: t('Reference: from $300 · polynucleotides $350', 'Referencia: desde $300 · polinucleótidos $350'),
      msg: t("Hi PharmacyDoctors! I'm interested in facial rejuvenation treatments. Could you please provide more information and appointment availability?", '¡Hola, PharmacyDoctors! Me interesan los tratamientos de rejuvenecimiento facial. ¿Me podrían dar más información y disponibilidad de citas?') },
    { id: 'brightening', img: 'skin-brightening', name: t('Skin brightening (Cosmelan)', 'Aclaramiento facial (Cosmelan)'), line: t('A depigmenting peel for dark spots.', 'Peeling despigmentante para manchas.'), price: t('Reference: Cosmelan $1,500', 'Referencia: Cosmelan $1,500'),
      msg: t("Hi PharmacyDoctors! I'm interested in your skin brightening treatments. Could you please confirm pricing and availability for an evaluation?", '¡Hola, PharmacyDoctors! Me interesan sus tratamientos de aclaramiento facial. ¿Me podrían confirmar precio y disponibilidad para una valoración?') }
  ];
  var AES_HELP = t("Hi PharmacyDoctors! I'm interested in aesthetic medicine but I'm not sure which treatment is right for me. Could you help me choose and tell me about availability for an evaluation?",
    '¡Hola, PharmacyDoctors! Me interesa la medicina estética, pero no sé qué tratamiento es para mí. ¿Me ayudan a elegir y me dicen la disponibilidad para una valoración?');

  // ---------- icons ----------
  var P = {
    x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="M9 5l7 7-7 7"/>',
    wa: null, cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3"/>',
    clinic: '<rect x="3" y="6" width="18" height="15" rx="2.5"/><path d="M9 6V4h6v2M12 10v7M8.5 13.5h7"/>',
    people: '<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6M15 14.3c3 .1 6 2 6 5.7"/>',
    nurse: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 21c.8-4 3.8-6 7.5-6s6.7 2 7.5 6M12 2.5v2M11 3.5h2"/>',
    xray: '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M12 7v10M8.5 9.5h7M8.5 12h7M8.5 14.5h7"/>',
    chat: '<path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1121 12z"/>', tel: '<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/>'
  };
  function ic(k, cls) { return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + P[k] + '</svg>'; }
  var WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-wa"/></svg>';

  // ---------- the sheet ----------
  var root, sheet, head, kick, ttl, bodyEl, backBtn, xBtn, live;
  var stack = [], booking = null, opener = null, isOpen = false, scrollY0 = 0, inerted = [], armed = false, skipPop = 0, source = '';
  function build() {
    root = d.createElement('div');
    root.className = 'bx5'; root.id = 'bx5'; root.hidden = true;
    root.innerHTML = '<div class="bx5-bg" data-bx-close></div>'
      + '<div class="bx5-sh" role="dialog" aria-modal="true" aria-labelledby="bx5-t">'
      + '<div class="bx5-hd"><span class="bx5-grab" aria-hidden="true"></span>'
      + '<button type="button" class="bx5-ib bx5-bk" aria-label="' + t('Back', 'Atrás') + '">' + ic('back') + '</button>'
      + '<div class="bx5-ht"><p class="bx5-k"></p><h2 id="bx5-t" class="bx5-t" tabindex="-1"></h2><div class="bx8-prog" hidden aria-hidden="true"><i></i><i></i></div></div>'
      + '<button type="button" class="bx5-ib bx5-x" aria-label="' + t('Close', 'Cerrar') + '">' + ic('x') + '</button></div>'
      + '<div class="bx5-bd"></div><p class="sr5" aria-live="polite"></p></div>';
    b.appendChild(root);
    sheet = $('.bx5-sh', root); head = $('.bx5-hd', root); kick = $('.bx5-k', root); ttl = $('.bx5-t', root);
    bodyEl = $('.bx5-bd', root); backBtn = $('.bx5-bk', root); xBtn = $('.bx5-x', root); live = $('.sr5', root);
    xBtn.onclick = function () { close(); };
    backBtn.onclick = function () { back(); };
    root.addEventListener('click', function (e) { if (e.target.closest('[data-bx-close]')) close(); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = $$('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]', sheet).filter(function (x) { return x.offsetParent !== null && !x.closest('[hidden]') && x.tabIndex >= 0; });
      if (!f.length) return;
      if (e.shiftKey && (d.activeElement === f[0] || d.activeElement === ttl)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    // A field brought into view above the iOS keyboard.
    sheet.addEventListener('focusin', function (e) {
      if (!e.target.matches('input,select,textarea')) return;
      setTimeout(function () { if (d.activeElement === e.target) e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 280);
    });
    if (window.visualViewport) {
      var vv = window.visualViewport, fit = function () {
        if (!isOpen) return;
        var kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        sheet.style.setProperty('--kb', kb + 'px');
        root.classList.toggle('kb', kb > 80);
      };
      vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
    }
  }

  function setHead(k, title, info) {
    kick.textContent = k || ''; ttl.textContent = title || '';
    // V8: a two-segment progress bar while a paid booking (doctor, IV) goes from the visit to details and payment.
    var pg = root && $('.bx8-prog', root); if (!pg) return;
    pg.hidden = !(info && info.of > 1);
    if (!pg.hidden) $$('i', pg).forEach(function (x, i) { x.classList.toggle('on', i < info.n); });
  }
  function paintBack() { backBtn.hidden = stack.length < 2 && !(booking && booking.step() === 2); }
  function focusTitle() { try { ttl.focus({ preventScroll: true }); } catch (e) {} }
  function show(view, push) {
    if (push) stack.push(view); else stack[stack.length - 1] = view;
    render(view);
  }
  function render(view) {
    if (booking && view.type !== 'form') { booking.abandon(); booking = null; }
    bodyEl.innerHTML = ''; bodyEl.scrollTop = 0;
    sheet.setAttribute('data-view', view.type);
    VIEWS[view.type](view);
    paintBack(); focusTitle();
  }

  // ---------- views ----------
  var VIEWS = {};
  function row(o) {
    // One link or button per row: the row is the control (no nested links).
    var tag = o.href ? 'a' : 'button';
    var x = d.createElement(tag); x.className = 'bx5-row' + (o.cls ? ' ' + o.cls : '');
    if (o.href) { x.href = o.href; if (o.ext) { x.target = '_blank'; x.rel = 'noopener'; } } else x.type = 'button';
    x.innerHTML = (o.img ? '<img src="' + o.img + '" alt="" width="56" height="56" loading="lazy" decoding="async">' : '<span class="bx5-ri">' + o.icon + '</span>')
      + '<span class="bx5-rt"><b>' + esc(o.title) + '</b><small>' + esc(o.sub) + '</small></span>' + (o.end || ic('chev', 'bx5-ch'));
    if (o.on) x.addEventListener('click', o.on);
    return x;
  }
  VIEWS.chooser = function () {
    setHead('PharmacyDoctors', t('What do you need?', '¿Qué necesitas?'));
    var list = d.createElement('div'); list.className = 'bx5-list';
    list.appendChild(row({ img: '/assets/v5/hotel-doctor-visit-los-cabos-360.webp', title: t('Hotel Doctor', 'Doctor en tu hotel'), sub: t('$189 USD · Choose a time', '$189 USD · Elige el horario'),
      on: function () { ev('select_service', { service: 'doctor', source: 'chooser' }); go({ service: 'doctor', where: 'door' }); } }));
    list.appendChild(row({ img: '/assets/iv/rapid-hydration-thumb.webp', title: t('IV Therapy', 'Sueroterapia'), sub: t('From $159 USD · Compare IVs and prices', 'Desde $159 USD · Compara sueros y precios'),
      on: function () { ev('select_service', { service: 'iv', source: 'chooser' }); show({ type: 'iv', where: 'door' }, true); } }));
    list.appendChild(row({ img: '/assets/v5/pharmacy-delivery-bag-los-cabos-360.webp', title: t('Pharmacy Delivery', 'Farmacia a domicilio'), sub: t('Get a quote on WhatsApp', 'Cotiza por WhatsApp'), href: waLink(PHARMACY_MSG), ext: true, end: '<span class="bx5-wa">' + WA_ICON + '</span>',
      on: function () { ev('select_service', { service: 'pharmacy', source: 'chooser' }); ev('pharmacy_whatsapp_click', { source: 'booking_sheet' }); } }));
    list.appendChild(row({ img: '/assets/v5/aesthetic-lip-fillers-112.webp', title: t('Aesthetic Medicine', 'Medicina estética'), sub: t('Choose a treatment', 'Elige un tratamiento'),
      on: function () { ev('select_service', { service: 'aesthetic', source: 'chooser' }); show({ type: 'aesthetic' }, true); } }));
    bodyEl.appendChild(list);
    var h = d.createElement('p'); h.className = 'bx5-sub'; h.textContent = t('More ways we can help', 'Otras opciones'); bodyEl.appendChild(h);
    var more = d.createElement('div'); more.className = 'bx5-grid2';
    [[ 'video', t('Video visit', 'Videoconsulta'), '$59', { service: 'video' } ],
     [ 'clinic', t('Clinic visit', 'Consulta en clínica'), '$99', { service: 'doctor', where: 'clinic' } ],
     [ 'people', t('Group IVs · 6+', 'Sueros para grupos · 6+'), t('$119 each', '$119 c/u'), { view: 'iv', where: 'group' } ],
     [ 'nurse', t('Private nurse', 'Enfermera privada'), t('Quote', 'Cotización'), { service: 'nurse' } ],
     [ 'xray', t('Portable X-ray', 'Rayos X portátiles'), t('Quote', 'Cotización'), { service: 'imaging' } ],
     [ 'cal', t('All prices', 'Todos los precios'), 'USD', { href: '/prices/' } ]
    ].forEach(function (m) {
      var o = m[3], x;
      if (o.href) { x = d.createElement('a'); x.href = o.href; } else { x = d.createElement('button'); x.type = 'button'; }
      x.className = 'bx5-tile'; x.innerHTML = ic(m[0]) + '<b>' + esc(m[1]) + '</b><small>' + esc(m[2]) + '</small>';
      if (!o.href) x.onclick = function () { ev('select_service', { service: o.service || 'iv_group', source: 'chooser' }); if (o.view === 'iv') { ev('select_group', { source: 'chooser' }); show({ type: 'iv', where: 'group' }, true); } else go(o); };
      more.appendChild(x);
    });
    bodyEl.appendChild(more);
    var s = d.createElement('button'); s.type = 'button'; s.className = 'b5 b5-out b5-block bx5-sofia';
    s.innerHTML = '<img src="/wp-content/uploads/2026/11/sofia-avatar.jpg" alt="" width="28" height="28" loading="lazy">' + t('Ask Sofía', 'Pregúntale a Sofía');
    s.onclick = function () { close(true); if (window.pdSofiaOpen) window.pdSofiaOpen(opener); };
    bodyEl.appendChild(s);
    foot(t('Prices in USD, tax included. Nothing is charged until you confirm.', 'Precios en USD, IVA incluido. No se cobra nada hasta que confirmas.'));
  };
  VIEWS.iv = function (v) {
    setHead(t('IV therapy · USD', 'Sueroterapia · USD'), t('Choose your IV', 'Elige tu suero'));
    var w = v.where || 'door';
    var seg = d.createElement('div'); seg.className = 'bx5-seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', t('Where', 'Dónde'));
    [['door', t('Hotel / villa', 'Hotel / villa'), '$159'], ['clinic', t('Clinic', 'Clínica'), '$129'], ['group', t('Group 6+', 'Grupo 6+'), '$119']].forEach(function (o) {
      var x = d.createElement('button'); x.type = 'button'; x.setAttribute('aria-pressed', String(o[0] === w)); x.setAttribute('data-w', o[0]);
      x.innerHTML = '<b>' + esc(o[1]) + '</b><small>' + o[2] + '</small>';
      x.onclick = function () { v.where = o[0]; ev('select_iv_location', { where: o[0] }); if (o[0] === 'group') ev('select_group', { source: 'iv_catalog' }); render(v); live.textContent = o[1]; var p = $('.bx5-seg [data-w="' + o[0] + '"]', bodyEl); if (p) p.focus(); };
      seg.appendChild(x);
    });
    bodyEl.appendChild(seg);
    var note = d.createElement('p'); note.className = 'bx5-note';
    note.textContent = w === 'group' ? t('Price per guest for 6 or more IVs at one address. You can mix drips. NAD+ requires an assessment and is not in the group rate.', 'Precio por persona con 6 sueros o más en un mismo domicilio. Puedes combinarlos. El NAD+ requiere valoración y no entra en el precio de grupo.')
      : w === 'clinic' ? t('Price per guest at our downtown clinic (9 AM–11 PM). NAD+ requires an assessment.', 'Precio por persona en nuestra clínica del centro (9:00–23:00). El NAD+ requiere valoración.')
      : t('Price per guest. NAD+ requires an assessment.', 'Precio por persona. El NAD+ requiere valoración.');
    bodyEl.appendChild(note);
    var cart = v.cart || (v.cart = {});
    var grid = d.createElement('ul'); grid.className = 'bx5-ivg';
    var bar = d.createElement('div'); bar.className = 'pd-total';
    bar.innerHTML = '<span aria-live="polite"></span><button type="button" class="b5">' + t('Continue','Continuar') + ' →</button>';
    var next = $('button',bar);
    var rows = [];
    function refresh() {
      var n = IV.reduce(function(sum,x){return sum + (cart[x.id] || 0);},0);
      var group = w !== 'clinic' && n >= 6;
      var price = IV_WHERE[group ? 'group' : w === 'clinic' ? 'clinic' : 'door'];
      rows.forEach(function(row){
        var count = cart[row.id] || 0;
        row.minus.disabled = !count;
        row.plus.disabled = n >= 30;
        row.li.classList.toggle('pd-picked', count > 0);
        $('output',row.li).textContent = count;
        $('.bx5-pr b',row.li).textContent = '$' + price;
      });
      next.disabled = !n;
      $('span',bar).textContent = n + ' × $' + price + ' = $' + (n * price) + ' USD' +
        (group ? t(' · Group rate',' · Precio grupal') : w === 'group' ? t(' · Add ',' · Agrega ') + (6-n) + t(' for $119 each',' para $119 c/u') : '');
    }
    next.onclick = function(){
      ev('iv_cart_continue',{where:w});
      go({service:'iv',where:w === 'clinic' ? 'clinic':'door', drips:Object.assign({},cart)});
    };
    IV.forEach(function(x){
      var li = d.createElement('li'); li.className = 'bx5-iv';
      li.innerHTML = '<img src="/assets/iv/'+x.id+'-iv-pharmacydoctors.webp" alt="" width="320" height="320" loading="lazy">'+
        '<div class="bx5-ivt"><h3>'+esc(x.name)+'</h3><p>'+esc(x[ES?'es':'en'])+'</p>'+
        '<p class="bx5-pr"><b>$279</b> USD</p>'+
        (x.nad ? '<button type="button" class="b5 bx5-go">'+t('Assessment','Valoración')+'</button>' :
        '<div class="pd-qty"><button type="button" aria-label="'+t('Remove ','Quitar ')+esc(x.name)+'">−</button><output>0</output><button type="button" aria-label="'+t('Add ','Agregar ')+esc(x.name)+'">+</button></div>')+
        '<a class="bx5-det" href="'+x.url+'">'+t('Details','Detalles')+'<span class="sr5"> '+esc(x.name)+'</span></a></div>';
      var btn = $$('button',li);
      if(x.nad) btn[0].onclick = function(){go({service:'iv',drip:x.id,where:w==='clinic'?'clinic':'door'});};
      else {
        rows.push({id:x.id,li:li,minus:btn[0],plus:btn[1]});
        btn.forEach(function(b,i){b.onclick = function(){
          cart[x.id] = Math.max(0, (cart[x.id] || 0) + (i ? 1 : -1));
          // One select_iv per drip chosen (0 → 1), not one per tap on +.
          if (i && cart[x.id] === 1) ev('select_iv', { drip: x.id, where: w });
          refresh();
        };});
      }
      grid.appendChild(li);
    });
    bodyEl.appendChild(grid);
    refresh();
    foot(t('USD, tax included. IV drips are paid when you book; if we cannot attend you, we refund 100%.', 'USD, IVA incluido. Los sueros se pagan al reservar; si no podemos atenderte, te reembolsamos el 100 %.'));
    bodyEl.appendChild(bar);
  };
  VIEWS.aesthetic = function () {
    setHead(t('Consultation first', 'Valoración primero'), t('Aesthetic Medicine', 'Medicina estética'));
    var p = d.createElement('p'); p.className = 'bx5-lead';
    p.textContent = t('Choose a treatment to ask about pricing and an in-person evaluation.', 'Elige un tratamiento para preguntar precio y agendar una valoración presencial.');
    bodyEl.appendChild(p);
    var list = d.createElement('ul'); list.className = 'bx5-aes';
    AES.forEach(function (a) {
      var li = d.createElement('li');
      li.innerHTML = '<img src="/assets/v5/aesthetic-' + a.img + '-160.webp" alt="" width="72" height="90" loading="lazy" decoding="async">'
        + '<div><h3>' + esc(a.name) + '</h3><p>' + esc(a.line) + '</p><p class="bx5-ref">' + esc(a.price) + '</p>'
        + '<div class="bx5-acts"><a class="b5 bx5-wab" href="' + esc(waLink(a.msg)) + '" target="_blank" rel="noopener">' + WA_ICON + t('Ask on WhatsApp', 'Preguntar por WhatsApp') + '</a>'
        + '<button type="button" class="lk5 bx5-eval">' + t('Request an evaluation', 'Solicitar valoración') + '</button></div></div>';
      $('a', li).addEventListener('click', function () { ev('aesthetic_whatsapp_click', { treatment: a.id, source: 'booking_sheet' }); });
      $('.bx5-eval', li).onclick = function () { ev('select_service', { service: 'aesthetic', treatment: a.id, source: 'aesthetic_list' }); go({ service: 'aesthetic', treatment: a.id }); };
      list.appendChild(li);
    });
    bodyEl.appendChild(list);
    var help = row({ icon: WA_ICON, title: t('I’m not sure — help me choose', 'No estoy seguro/a — ayúdame a elegir'), sub: t('Ask our team on WhatsApp', 'Pregunta al equipo por WhatsApp'), href: waLink(AES_HELP), ext: true, cls: 'bx5-help',
      on: function () { ev('aesthetic_whatsapp_click', { treatment: 'help', source: 'booking_sheet' }); } });
    bodyEl.appendChild(help);
    foot(t('Reference prices in USD, tax included. The doctor confirms the final price at your in-person evaluation. Nothing is charged online. Led by Dr. Rosibel Núñez Rojo.', 'Precios de referencia en USD, IVA incluido. La doctora confirma el precio final en la valoración presencial. No se cobra nada en línea. A cargo de la Dra. Rosibel Núñez Rojo.'));
  };
  VIEWS.pharmacy = function () {
    setHead(t('Free delivery over $99', 'Envío gratis desde $99'), t('Pharmacy Delivery', 'Farmacia a domicilio'));
    var p = d.createElement('p'); p.className = 'bx5-lead';
    p.textContent = t('Message us on WhatsApp: we confirm availability, the total with delivery and the delivery time before you pay.', 'Escríbenos por WhatsApp: confirmamos disponibilidad, el total con envío y el tiempo de entrega antes de que pagues.');
    bodyEl.appendChild(p);
    var a = d.createElement('a'); a.className = 'b5 b5-block b5-lg'; a.href = waLink(PHARMACY_MSG); a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = WA_ICON + t('WhatsApp quote', 'Cotizar por WhatsApp') + ' <span aria-hidden="true">&rarr;</span>';
    a.addEventListener('click', function () { ev('pharmacy_whatsapp_click', { source: 'booking_sheet' }); });
    bodyEl.appendChild(a);
    var s = d.createElement('button'); s.type = 'button'; s.className = 'b5 b5-out b5-block'; s.textContent = t('Send a list online', 'Enviar una lista en línea');
    s.onclick = function () { go({ service: 'pharmacy' }); };
    bodyEl.appendChild(s);
    foot(t('Nothing is charged now. Prescription medicines need a valid prescription.', 'No se cobra nada ahora. Los medicamentos con receta requieren receta válida.'));
  };
  VIEWS.form = function (v) {
    var host = d.createElement('div'); host.className = 'bx5-form'; bodyEl.appendChild(host);
    setHead(t('Loading…', 'Cargando…'), '');
    need(function () {
      if (!isOpen || stack[stack.length - 1] !== v) return;
      var o = {}; for (var k in v.opts) o[k] = v.opts[k];
      o.modal = true;
      o.onStep = function (n, info) { setHead(info.kicker, info.title, info); paintBack(); bodyEl.scrollTop = 0; if (n) focusTitle(); };
      o.onScreen = function () { setHead('PharmacyDoctors', ''); bodyEl.scrollTop = 0; paintBack(); };
      booking = window.pdBooking.mount(host, o);
      paintBack(); focusTitle();
    });
  };
  function foot(text) { var f = d.createElement('p'); f.className = 'bx5-fine'; f.textContent = text; bodyEl.appendChild(f); }
  function waLink(text) { return wa(text); }
  // booking.js on first use (pages with a form already have it).
  var loading = null;
  function need(cb) {
    if (window.pdBooking) { requestAnimationFrame(function () { setTimeout(cb, 0); }); return; }
    if (!loading) {
      loading = [];
      var s = d.createElement('script'); s.src = '/assets/booking.js'; s.async = true;
      s.onload = function () { var q = loading; loading = null; q.forEach(function (f) { f(); }); };
      s.onerror = function () { loading = null; bodyEl.innerHTML = '<p class="bx5-lead">' + t('We could not load the booking form. Please call or message us: ', 'No pudimos cargar el formulario. Llámanos o escríbenos: ') + '<a href="tel:' + TEL + '">+52 624 226 1023</a></p>'; };
      d.head.appendChild(s);
    }
    loading.push(cb);
  }

  // ---------- what to open ----------
  function go(o) { show(viewFor(o), true); }
  function viewFor(o) {
    o = o || {};
    var svc = o.service || '';
    if (o.view === 'chooser') return { type: 'chooser' };
    if (o.view === 'iv' || ((svc === 'iv' || svc === 'group' || svc === 'iv_group') && !o.drip && !o.drips)) return { type: 'iv', where: (svc === 'group' || svc === 'iv_group' || o.group) ? 'group' : (o.where === 'clinic' ? 'clinic' : 'door') };
    if (svc === 'nad') return { type: 'form', opts: { service: 'iv', drip: 'nad-plus', where: o.where } };
    if (svc === 'aesthetic' && !o.treatment) return { type: 'aesthetic' };
    if (svc === 'pharmacy' && !o.form) return { type: 'pharmacy' };
    if (svc === 'clinic') return { type: 'form', opts: { service: 'doctor', where: 'clinic' } };
    if (['doctor', 'video', 'nurse', 'imaging', 'aesthetic', 'pharmacy', 'iv'].indexOf(svc) >= 0 || o.drip || o.drips) {
      var p = {}; ['service', 'drip', 'drips', 'where', 'qty', 'area', 'treatment', 'group', 'stay', 'items'].forEach(function (k) { if (o[k] != null && o[k] !== '') p[k] = o[k]; });
      if (!p.service) p.service = 'iv';
      return { type: 'form', opts: p };
    }
    return { type: 'chooser' };
  }
  // The page's own service, for the generic Book Now (bar, header).
  function fromPage() {
    var m = $('main[data-service]'), s = m ? m.getAttribute('data-service') : '';
    if (s.indexOf('iv_') === 0) return { service: 'iv', drip: s.slice(3) };
    return ({ doctor: { service: 'doctor', where: 'door' }, clinic: { service: 'doctor', where: 'clinic' }, video: { service: 'video' }, iv: { view: 'iv' }, group: { service: 'group' },
      pharmacy: { service: 'pharmacy' }, aesthetic: { service: 'aesthetic' }, nurse: { service: 'nurse' }, imaging: { service: 'imaging' } })[s] || { view: 'chooser' };
  }

  // ---------- open / close / back ----------
  function lockScroll(on) {
    if (on) {
      scrollY0 = window.scrollY || html.scrollTop;
      b.style.top = -scrollY0 + 'px'; b.classList.add('bx5-lock');
    } else {
      b.classList.remove('bx5-lock'); b.style.top = '';
      window.scrollTo({ top: scrollY0, left: 0, behavior: 'instant' });
    }
  }
  function setInert(on) {
    if (on) { inerted = [].filter.call(b.children, function (x) { return x !== root && x.tagName !== 'SCRIPT' && !x.hasAttribute('inert'); }); inerted.forEach(function (x) { x.setAttribute('inert', ''); }); }
    else { inerted.forEach(function (x) { x.removeAttribute('inert'); }); inerted = []; }
  }
  function open(o, from) {
    o = o || {};
    if (!root) build();
    // Never two dialogs at once: Sofia and the menu close first.
    if (window.pdSofiaClose) window.pdSofiaClose(true);
    if (window.pdMenuClose) window.pdMenuClose(true);
    source = o.source || (from && from.getAttribute && (from.getAttribute('data-src') || (from.closest('.bar5') ? 'mobile_bar' : from.closest('header') ? 'header' : from.closest('main') ? 'page' : 'other'))) || 'script';
    var v = viewFor(o);
    if (!isOpen) {
      opener = from || d.activeElement;
      isOpen = true; stack = [];
      root.hidden = false; lockScroll(true); setInert(true);
      b.classList.add('bx5-open');
      // One history entry while open: Back closes it or goes one view back.
      if (!armed) { try { history.pushState({ bx5: 1 }, ''); armed = true; } catch (e) {} }
      requestAnimationFrame(function () { root.classList.add('in'); });
      ev('booking_open', { service: v.type === 'form' ? (v.opts.service || '') + (v.opts.drip ? '_' + v.opts.drip : '') : v.type, source: source, page_path: location.pathname });
    }
    show(v, true);
  }
  function close(silent, fromPop) {
    if (!isOpen) return;
    if (booking) { booking.abandon(); booking = null; }
    isOpen = false; stack = [];
    root.classList.remove('in', 'kb');
    var done = function () { if (isOpen) return; root.hidden = true; bodyEl.innerHTML = ''; };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) done(); else setTimeout(done, 200);
    setInert(false); b.classList.remove('bx5-open'); lockScroll(false);
    if (armed && !fromPop) { armed = false; skipPop++; try { history.back(); } catch (e) { skipPop--; } }
    if (!silent) ev('booking_close', { page_path: location.pathname });
    if (!silent && opener && opener.focus && d.contains(opener)) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
  }
  function back() {
    if (booking && booking.back()) { paintBack(); return; }
    if (stack.length > 1) { stack.pop(); render(stack[stack.length - 1]); return; }
    close();
  }
  window.addEventListener('popstate', function () {
    if (skipPop) { skipPop--; return; }
    if (!isOpen) return;
    armed = false;
    if ((booking && booking.step() === 2) || stack.length > 1) {
      back();
      try { history.pushState({ bx5: 1 }, ''); armed = true; } catch (e) {}
    } else close(false, true);
  });

  // Back from Stripe or a reload: the sheet's history entry is spent, the page stays as it is.
  try { if (history.state && history.state.bx5) history.replaceState(null, ''); } catch (e) {}
  window.openBooking = function (o) { open(o || { view: 'chooser' }, null); };
  window.closeBooking = function (silent) { close(silent); };
  window.pdBookOpen = function () { return isOpen; };
  // V7: the site search and the request list open the sheet directly (o: the same options as data-book, plus items).
  window.pdBookGo = function (o, from) { open(o, from); };

  // ---------- triggers: links to the booking page and [data-book] ----------
  function optsFromQuery(q) {
    var o = {};
    q.forEach(function (v, k) { if (['service', 'drip', 'drips', 'where', 'qty', 'area', 'treatment', 'group', 'view', 'source'].indexOf(k) >= 0) o[k] = v; });
    if (o.group) o.service = 'group';
    return o;
  }
  d.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('[data-book], a[href]');
    if (!a) return;
    if (a.hasAttribute('data-stay')) {
      e.preventDefault();
      var st = a.getAttribute('data-stay');
      // The hotel directory also sets where the guest is staying for this visit (name only; assets/v7.js shows it).
      if (st) try { sessionStorage.setItem('pd-stay', JSON.stringify({ n: st, z: (a.closest('[data-zone]') || {}).id || '' })); } catch (x) {}
      open({ service: 'pharmacy', form: true, stay: st }, a);
      return;
    }
    var o = null;
    if (a.hasAttribute('data-book')) {
      var spec = a.getAttribute('data-book');
      o = spec ? optsFromQuery(new URLSearchParams(spec)) : fromPage();
      ev('book_now_click', { source: a.closest('.bar5') ? 'mobile_bar' : a.closest('header') ? 'header' : 'page', service: o.service || o.view || '', page_path: location.pathname });
    } else {
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
      if (u.origin !== location.origin || (u.pathname !== '/book/' && u.pathname !== '/es/reservar/')) return;
      if (location.pathname === u.pathname) return;                   // the booking page keeps its own form
      if (u.searchParams.get('paid') || u.searchParams.get('cancelled')) return;
      if (a.closest('#bk-app') || a.closest('.bx5')) return;
      o = optsFromQuery(u.searchParams);
    }
    e.preventDefault();
    open(o, a);
  });
  // Load the form while the finger is still on a Book button.
  d.addEventListener('pointerdown', function (e) { if (!window.pdBooking && e.target.closest && e.target.closest('[data-book], a[href^="/book/"], a[href^="/es/reservar/"]')) need(function () {}); }, { passive: true });
})();
