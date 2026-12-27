/* Sofia, PharmacyDoctors' virtual concierge — the chat window. V5 (2026-12-13).
   - Never opens by itself and never pops the keyboard: the visitor sees the options first.
   - One way to close, closeSofia(): the X (48 px), Esc, "Close chat", a tap outside on phones, and every hand-off
     to the booking sheet. Closed means hidden=true and display:none (styles in /assets/v5.css: #pdai-panel[hidden]).
   - Options run real actions with stable ids (see assets/sofia-brain.js) and close the chat before the booking
     sheet opens, so the two never overlap.
   - Analytics: sofia_open, sofia_close, sofia_service_selected, sofia_booking_started, sofia_human_handoff with
     service ids only. What the visitor types is never sent anywhere. */
(function () {
  'use strict';
  if (window.pdSofiaOpen) return;
  var d = document, b = d.body;
  var ES = (d.documentElement.lang || '').toLowerCase().indexOf('es') === 0;
  var LANG = ES ? 'es' : 'en';
  function t(en, es) { return ES ? es : en; }
  var TEL = '+526242261023';
  function ev(name, data) { if (typeof window.gtag === 'function') window.gtag('event', name, data || {}); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function brain() { return window.pdSofiaBrain; }
  // Same prepared texts as sofia-brain.js, for a tap that comes before the brain has loaded.
  var WA0 = { pharmacy: t('Hi PharmacyDoctors! I need pharmacy delivery in Los Cabos. Could you please confirm availability, the total including delivery, and the estimated delivery time?', '¡Hola, PharmacyDoctors! Necesito una entrega de farmacia en Los Cabos. ¿Me podrían confirmar disponibilidad, precio total con envío y tiempo estimado de entrega?'), team: t('Hi PharmacyDoctors! I have a question.', '¡Hola, PharmacyDoctors! Tengo una pregunta.') };
  function wa(topic) { return brain() ? brain().waUrl(topic, LANG) : 'https://wa.me/526242261023?text=' + encodeURIComponent(WA0[topic] || WA0.team); }
  // The brain (assets/sofia-brain.js) is not on the critical path: it loads after the page, or when the chat opens.
  var brainP = null;
  function loadBrain() {
    if (window.pdSofiaBrain) return Promise.resolve(window.pdSofiaBrain);
    if (!brainP) brainP = new Promise(function (res) {
      var sc = d.createElement('script'); sc.src = '/assets/sofia-brain.js'; sc.async = true;
      sc.onload = function () { res(window.pdSofiaBrain); if (built) fixLinks(); }; sc.onerror = function () { brainP = null; res(null); };
      d.head.appendChild(sc);
    });
    return brainP;
  }
  function fixLinks() { var a = wrap && wrap.querySelector('.pdai-tools [data-handoff=whatsapp]'); if (a) a.href = wa('team'); }
  function later() { (window.requestIdleCallback || function (f) { setTimeout(f, 1500); })(function () { loadBrain(); }, { timeout: 4000 }); }
  if (d.readyState === 'complete') later(); else window.addEventListener('load', later);
  var AVATAR = '/wp-content/uploads/2026/11/sofia-avatar.jpg';
  var I = {
    doctor: '<path d="M6 3v6a5 5 0 0010 0V3M11 14v2a5 5 0 0010 0v-2"/><circle cx="21" cy="12" r="2"/>',
    iv: '<rect x="7" y="2.5" width="10" height="12" rx="3"/><path d="M12 14.5V19M10 21.5h4M9.5 7h5M9.5 10h5"/>',
    pharmacy: '<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2M12 11v6M9 14h6"/>',
    aesthetic: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    group: '<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6M15 14.3c3 .1 6 2 6 5.7"/>',
    team: '<path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1121 12z"/>',
    tel: '<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', chev: '<path d="M9 5l7 7-7 7"/>', send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + I[k] + '</svg>'; }
  var WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-wa"/></svg>';
  // The six options: each a stable action, never a guess from its label.
  var MENU = [
    { id: 'doctor', icon: 'doctor', label: t('Book a Doctor', 'Reservar un doctor'), sub: t('$189 USD at your hotel or villa', '$189 USD en tu hotel o villa'), act: { action: 'open_booking', service: 'doctor', where: 'door' } },
    { id: 'iv', icon: 'iv', label: t('IV Therapy', 'Sueroterapia'), sub: t('From $159 USD · choose your IV', 'Desde $159 USD · elige tu suero'), act: { action: 'open_iv_catalog' } },
    { id: 'pharmacy', icon: 'pharmacy', label: t('Pharmacy Delivery', 'Farmacia a domicilio'), sub: t('Quote on WhatsApp', 'Cotiza por WhatsApp'), act: { action: 'open_whatsapp', topic: 'pharmacy' } },
    { id: 'aesthetic', icon: 'aesthetic', label: t('Aesthetic Medicine', 'Medicina estética'), sub: t('Choose a treatment', 'Elige un tratamiento'), act: { action: 'open_aesthetic_catalog' } },
    { id: 'group', icon: 'group', label: t('Group IV Therapy', 'Sueros para grupos'), sub: t('6+ guests · $119 USD each', '6+ personas · $119 USD c/u'), act: { action: 'open_group_catalog' } },
    { id: 'team', icon: 'team', label: t('Talk to Our Team', 'Hablar con el equipo'), sub: t('Call or WhatsApp', 'Llamada o WhatsApp'), act: { action: 'team' } }
  ];

  var wrap, panel, body, input, opener = null, isOpen = false, built = false, typing = null, scrollY0 = 0, locked = false;
  function build() {
    if (built) return; built = true;
    wrap = d.createElement('div'); wrap.id = 'pdai'; wrap.hidden = true;
    wrap.innerHTML = '<div class="pdai-bg" data-sofia-close></div>'
      + '<section id="pdai-panel" role="dialog" aria-modal="true" aria-labelledby="pdai-name" hidden>'
      + '<header class="pdai-head"><img class="pdai-ava" src="' + AVATAR + '" alt="" width="44" height="44">'
      + '<div class="pdai-id"><h2 id="pdai-name" class="pdai-name" tabindex="-1">Sofía</h2><p class="pdai-sub">' + t('PharmacyDoctors Virtual Concierge', 'Concierge virtual de PharmacyDoctors') + '</p></div>'
      + '<button class="pdai-x" type="button" aria-label="' + t('Close chat', 'Cerrar chat') + '" data-sofia-close>' + ic('x') + '</button></header>'
      + '<div class="pdai-body" aria-live="polite"></div>'
      + '<footer class="pdai-foot"><form class="pdai-form" autocomplete="off"><label class="sr5" for="pdai-input">' + t('Type your question', 'Escribe tu pregunta') + '</label>'
      + '<input class="pdai-input" id="pdai-input" type="text" enterkeyhint="send" maxlength="500" placeholder="' + t('Type your question…', 'Escribe tu pregunta…') + '">'
      + '<button class="pdai-send" type="submit" aria-label="' + t('Send', 'Enviar') + '">' + ic('send') + '</button></form>'
      + '<div class="pdai-tools"><button type="button" data-menu>' + ic('menu') + t('Back to menu', 'Volver al menú') + '</button>'
      + '<a href="tel:' + TEL + '" data-handoff="call">' + ic('tel') + t('Call', 'Llamar') + '</a>'
      + '<a href="' + esc(wa('team')) + '" target="_blank" rel="noopener" data-handoff="whatsapp">' + WA_ICON + 'WhatsApp</a></div>'
      + '<button type="button" class="pdai-close" data-sofia-close>' + t('Close chat', 'Cerrar chat') + '</button></footer></section>';
    b.appendChild(wrap);
    panel = d.getElementById('pdai-panel'); body = panel.querySelector('.pdai-body'); input = panel.querySelector('input');
    wrap.addEventListener('click', function (e) {
      if (e.target.closest('[data-sofia-close]')) { e.preventDefault(); closeSofia(); return; }
      if (e.target.closest('[data-menu]')) { showMenu(true); return; }
      var h = e.target.closest('[data-handoff]'); if (h) ev('sofia_human_handoff', { channel: h.getAttribute('data-handoff') });
    });
    panel.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; send(v); });
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeSofia(); return; }
      if (e.key !== 'Tab') return;
      var f = [].filter.call(panel.querySelectorAll('a[href],button:not([disabled]),input'), function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && (d.activeElement === f[0] || d.activeElement.id === 'pdai-name')) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    if (window.visualViewport) {
      var vv = window.visualViewport, fit = function () { if (!isOpen) return; panel.style.setProperty('--kb', Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + 'px'); };
      vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
    }
  }
  function scrollEnd() { setTimeout(function () { body.scrollTop = body.scrollHeight; }, 30); }
  function bubble(text, who) { var m = d.createElement('div'); m.className = 'pdai-msg pdai-' + who; m.textContent = text; body.appendChild(m); scrollEnd(); return m; }
  function showMenu(again) {
    if (again) body.innerHTML = '';
    var hi = d.createElement('div'); hi.className = 'pdai-hello';
    hi.innerHTML = '<p class="pdai-msg pdai-bot"><b>' + t('Hi, I’m Sofía!', '¡Hola! Soy Sofía.') + '</b> ' + t('How can I help you today?', '¿Cómo puedo ayudarte hoy?') + '</p>'
      + '<p class="pdai-va">' + t('I’m a virtual assistant. Choose an option or type your question.', 'Soy una asistente virtual. Elige una opción o escribe tu pregunta.') + '</p>';
    body.appendChild(hi);
    var ul = d.createElement('ul'); ul.className = 'pdai-menu';
    var main = d.querySelector('main[data-service]');
    var topic = main && main.dataset.service;
    var hint = {
      iv:t('Mix drips for one address. Six eligible mobile IVs cost $714 USD. NAD+ needs a separate review.', 'Combina sueros en un domicilio. Seis sueros participantes cuestan $714 USD. NAD+ requiere valoración aparte.'),
      pharmacy:t('Use your hotel name or rental address. We check stock, delivery fees and timing before payment.', 'Escribe tu hotel o dirección. Confirmamos existencias, envío y horario antes de cobrar.'),
      doctor:t('At a vacation rental? Have the map pin and gate instructions ready for the team.', '¿Estás en una casa de vacaciones? Ten a la mano la ubicación y los datos de acceso para el equipo.')
    };
    if(hint[topic]) bubble(hint[topic],'bot');
    var menu = MENU.filter(function(m){return m.id===topic;}).concat(MENU.filter(function(m){return m.id!==topic;}));
    if(topic==='pharmacy') menu.splice(1,0,{id:'quote',icon:'pharmacy',label:t('Get a quote online','Cotizar en línea'),sub:t('No payment required','Sin pago anticipado'),act:{action:'open_booking',service:'pharmacy',form:true}});
    menu.forEach(function (m) {
      var li = d.createElement('li'), btn = d.createElement('button');
      btn.type = 'button'; btn.className = 'pdai-opt'; btn.setAttribute('data-act', m.id);
      btn.innerHTML = '<span class="pdai-oi">' + ic(m.icon) + '</span><span class="pdai-ot"><b>' + esc(m.label) + '</b><small>' + esc(m.sub) + '</small></span>' + ic('chev');
      btn.onclick = function () { ev('sofia_service_selected', { service: m.id, source: 'menu' }); run(m.act, m.id); };
      li.appendChild(btn); ul.appendChild(li);
    });
    body.appendChild(ul);
    var sos = d.createElement('p'); sos.className = 'pdai-sos'; sos.innerHTML = t('For emergencies in Mexico, call <a href="tel:911">911</a>.', 'En una emergencia en México, llama al <a href="tel:911">911</a>.');
    body.appendChild(sos);
    if (again) body.scrollTop = 0;
  }
  // The structured actions (ids from sofia-brain.js).
  function run(a, from) {
    if (!a) return;
    switch (a.action) {
      case 'open_booking': handoff({ service: a.service, where: a.where, drip: a.drip, form: a.form }, a.service); return;
      case 'open_iv_catalog': handoff({ view: 'iv', where: a.where }, 'iv'); return;
      case 'open_group_catalog': handoff({ service: 'group' }, 'iv_group'); return;
      case 'open_aesthetic_catalog': handoff({ service: 'aesthetic' }, 'aesthetic'); return;
      case 'menu': showMenu(true); return;
      case 'team': {
        bubble(t('Our bilingual team answers by phone and WhatsApp.', 'Nuestro equipo bilingüe atiende por teléfono y WhatsApp.'), 'bot');
        actions([{ action: 'call', href: 'tel:' + TEL, label: t('Call now', 'Llamar ahora'), primary: true }, { action: 'open_whatsapp', topic: 'team', href: wa('team'), label: t('WhatsApp our team', 'WhatsApp al equipo') }]);
        return; }
      case 'open_whatsapp': {
        // From the menu: open WhatsApp at once with the prepared message (a real link click keeps pop-up blockers happy).
        var href = a.href || wa(a.topic);
        var link = d.createElement('a'); link.href = href; link.target = '_blank'; link.rel = 'noopener'; link.hidden = true; panel.appendChild(link);
        if (window.pdTagWa) link.href = window.pdTagWa(link.href);
        if (a.topic === 'pharmacy') ev('pharmacy_whatsapp_click', { source: 'sofia' }); else ev('sofia_human_handoff', { channel: 'whatsapp', topic: a.topic || 'team' });
        link.click(); link.remove();
        return; }
    }
  }
  function handoff(o, svc) {
    ev('sofia_booking_started', { service: svc || o.service || o.view || '' });
    o.source = 'sofia';
    closeSofia(true);
    if (window.openBooking) window.openBooking(o);
    else location.href = (ES ? '/es/reservar/' : '/book/') + (o.service ? '?service=' + encodeURIComponent(o.service) + (o.where ? '&where=' + encodeURIComponent(o.where) : '') + (o.drip ? '&drip=' + encodeURIComponent(o.drip) : '') : '');
  }
  function actions(list) {
    if (!list || !list.length) return;
    var row = d.createElement('div'); row.className = 'pdai-acts';
    list.forEach(function (a) {
      var x;
      if (a.href) {
        x = d.createElement('a'); x.href = a.href;
        if (/^https?:/.test(a.href) && (a.external || /wa\.me/.test(a.href))) { x.target = '_blank'; x.rel = 'noopener'; }
        x.addEventListener('click', function () {
          if (a.action === 'open_whatsapp') { if (a.topic === 'pharmacy') ev('pharmacy_whatsapp_click', { source: 'sofia' }); else if (a.treatment) ev('aesthetic_whatsapp_click', { treatment: a.treatment, source: 'sofia' }); else ev('sofia_human_handoff', { channel: 'whatsapp', topic: a.topic || 'team' }); }
          else if (a.action === 'call') ev('sofia_human_handoff', { channel: a.href === 'tel:911' ? 'emergency' : 'call' });
          else if (a.action === 'open_link') closeSofia(true);   // a link on this site: the panel must not stay over the page
        });
      } else { x = d.createElement('button'); x.type = 'button'; x.onclick = function () { run(a); }; }
      x.className = 'pdai-a' + (a.primary ? ' pri' : '');
      x.innerHTML = (a.action === 'open_whatsapp' ? WA_ICON : a.action === 'call' ? ic('tel') : '') + '<span>' + esc(a.label) + '</span>';
      row.appendChild(x);
    });
    body.appendChild(row); scrollEnd();
  }
  function send(text) {
    text = String(text || '').trim().slice(0, 500); if (!text) return;
    bubble(text, 'user');
    if (typing) clearTimeout(typing);
    var dots = bubble('…', 'bot'); dots.classList.add('pdai-typing'); dots.setAttribute('aria-hidden', 'true');
    var shown = Promise.all([loadBrain(), new Promise(function (r) { typing = setTimeout(r, 350); })]);
    shown.then(function (x) {
      typing = null; dots.remove();
      var B = x[0];
      var stay = ''; try { var sc = JSON.parse(sessionStorage.getItem('pd-stay') || 'null'); if (sc && sc.n) stay = String(sc.n); } catch (e) {}
      answer(B ? B.reply(text, { lang: LANG, stay: stay }) : null);
    });
  }
  function answer(r) {
    if (!r) { bubble(t('Sorry, something went wrong. Please call or WhatsApp us at +52 624 226 1023.', 'Lo siento, algo falló. Llámanos o escríbenos por WhatsApp al +52 624 226 1023.'), 'bot'); return; }
    LANG = r.lang;                         // a clear switch of language carries on
    bubble(r.reply, 'bot'); actions(r.actions);
    ev('sofia_service_selected', { service: r.intent, source: 'text' });
  }
  function lock(on) {
    // Phones: the page under the chat does not scroll. Desktop: the chat is a side panel.
    if (on && !matchMedia('(min-width:768px)').matches) { scrollY0 = window.scrollY; b.style.top = -scrollY0 + 'px'; b.classList.add('bx5-lock'); locked = true; }
    else if (!on && locked) { b.classList.remove('bx5-lock'); b.style.top = ''; window.scrollTo({ top: scrollY0, left: 0, behavior: 'instant' }); locked = false; }
  }
  function openSofia(from) {
    if (window.closeBooking) window.closeBooking(true);
    if (window.pdMenuClose) window.pdMenuClose(true);
    build();
    if (isOpen) { focusHead(); return; }
    opener = from && from.focus ? from : d.activeElement;
    loadBrain();
    if (!body.childNodes.length) showMenu(false);
    wrap.hidden = false; panel.hidden = false; isOpen = true;
    b.classList.add('sofia-open'); lock(true);
    requestAnimationFrame(function () { wrap.classList.add('in'); });
    ev('sofia_open', { page_path: location.pathname });
    focusHead();                              // no keyboard on open: the options come first
  }
  function focusHead() { var h = d.getElementById('pdai-name'); if (h) h.focus({ preventScroll: true }); }
  // The one way to close. quiet: handing over to the booking sheet (no focus return, the sheet takes it).
  function closeSofia(quiet) {
    if (!built || !isOpen) return;
    isOpen = false;
    if (typing) { clearTimeout(typing); typing = null; var tp = body.querySelector('.pdai-typing'); if (tp) tp.remove(); }
    wrap.classList.remove('in'); panel.hidden = true; wrap.hidden = true;
    b.classList.remove('sofia-open'); lock(false);
    if (d.activeElement && wrap.contains(d.activeElement)) d.activeElement.blur();
    ev('sofia_close', { page_path: location.pathname });
    if (!quiet && opener && opener.focus && d.contains(opener)) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
  }
  window.pdSofiaOpen = openSofia;
  window.pdSofiaClose = closeSofia;
  window.closeSofia = closeSofia;
  d.addEventListener('click', function (e) { var x = e.target.closest && e.target.closest('[data-sofia]'); if (x) { e.preventDefault(); openSofia(x); } });
})();
