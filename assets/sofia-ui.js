/* Sofia, the site's automated concierge (V4, 2026-12-12). Formerly an inline block repeated on every page.
   - Never opens by itself and shows no teaser bubble: only the "Ask Sofia" buttons open it.
   - The panel is built on first use, so pages load without it. Replies come from /assets/sofia-brain.js.
   - Nothing typed here is sent to analytics. */
(function () {
  'use strict';
  if (window.pdSofiaOpen) return;
  var ES = (document.documentElement.lang || '').toLowerCase().indexOf('es') === 0;
  var WA_NUM = '526242261023';
  var T = ES ? {
    name: 'Sofía · Pharmacy &amp; Doctors', sub: 'Concierge virtual', ph: 'Describe lo que necesitas…', send: 'Enviar', close: 'Cerrar',
    disc: 'Asistente automático · Una enfermera responde por WhatsApp 24/7. En una emergencia llama al 911.',
    hello: '¡Hola! Soy Sofía, tu concierge de Pharmacy & Doctors. Cuéntame qué necesitas — sueros, medicinas a domicilio o un doctor en tu hotel — y te oriento. También puedes llamarnos o escribirnos por WhatsApp 24/7 al +52 624 226 1023.',
    chips: ['Suero de hidratación', 'Tengo resaca', 'Doctor a mi hotel', 'Farmacia a domicilio', 'Precio para grupos', 'Teléfono'],
    oops: 'Hubo un problema de conexión — escríbenos por WhatsApp al +52 624 226 1023.', more: 'Ver detalles', book: 'Reservar por WhatsApp',
    human: 'Habla con una persona', humanSub: 'Nuestro equipo bilingüe responde 24/7 por WhatsApp o teléfono.', call: 'Llamar', clinic: 'Clínica', mobile: 'A domicilio'
  } : {
    name: 'Sofia · Pharmacy &amp; Doctors', sub: 'Virtual concierge', ph: 'Describe what you need…', send: 'Send', close: 'Close',
    disc: 'Automated assistant · A nurse replies on WhatsApp 24/7. In an emergency call 911.',
    hello: "Hi! I'm Sofia, your concierge at Pharmacy & Doctors. Tell me what you need — IV drips, medicine delivery, a doctor at your hotel — and I'll point you to the right care. You can also call or WhatsApp us 24/7 at +52 624 226 1023.",
    chips: ['Hydration IV', 'Hangover help', 'Doctor to my hotel', 'Pharmacy delivery', 'Group rates (6+)', 'Phone number'],
    oops: 'Connection hiccup — please WhatsApp +52 624 226 1023.', more: 'View details', book: 'Book via WhatsApp',
    human: 'Talk to a person', humanSub: 'Our bilingual team answers 24/7 by WhatsApp or phone.', call: 'Call', clinic: 'Clinic', mobile: 'Mobile'
  };
  var CSS = '#pdai-panel{position:fixed;right:18px;bottom:18px;z-index:95;width:380px;height:620px;max-height:calc(100vh - 36px);background:#fff;border:1px solid #d9e1e7;border-radius:18px;box-shadow:0 20px 50px rgba(8,41,64,.25);display:flex;flex-direction:column;overflow:hidden;font-family:var(--f5,system-ui,sans-serif);color:#082940}'
    + '@media(max-width:520px){#pdai-panel{inset:0;width:100%;height:100%;max-height:none;border-radius:0;border:0}}'
    + '.pdai-head{background:#082940;color:#fff;padding:10px 12px;display:flex;align-items:center;gap:10px}.pdai-ava{width:42px;height:42px;border-radius:50%;background:#fff url(/wp-content/uploads/2026/11/sofia-avatar.jpg) center/cover;flex:none}'
    + '.pdai-id{flex:1;min-width:0}.pdai-name{font-weight:700;font-size:16px}.pdai-sub{font-size:13px;opacity:.9}'
    + '.pdai-x{background:none;border:0;color:#fff;width:48px;height:48px;font-size:28px;line-height:1;cursor:pointer;border-radius:10px}'
    + '.pdai-body{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#f4f7f9}'
    + '.pdai-msg{max-width:86%;padding:10px 13px;border-radius:14px;font-size:16px;line-height:1.45;word-wrap:break-word}'
    + '.pdai-bot{background:#fff;border:1px solid #d9e1e7;align-self:flex-start}.pdai-user{background:#082940;color:#fff;align-self:flex-end}'
    + '.pdai-chips{display:flex;flex-wrap:wrap;gap:8px}.pdai-chip{min-height:44px;background:#fff;border:1px solid #c9d4dc;color:#082940;padding:8px 14px;border-radius:999px;font:600 15px inherit;font-family:inherit;cursor:pointer}.pdai-chip:hover{border-color:#006751;background:#e4f4ee}'
    + '.pdai-card{background:#fff;border:1px solid #d9e1e7;border-radius:12px;padding:12px 14px;display:grid;gap:8px}.pdai-card b{font-size:16px}.pdai-card p{margin:0;font-size:15px;color:#36505f}'
    + '.pdai-btns{display:flex;gap:8px}.pdai-btns a{flex:1;display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:10px;font-weight:700;font-size:14px;text-decoration:none;background:#082940;color:#fff}.pdai-btns a+a{background:#006751}'
    + '.pdai-typing{align-self:flex-start;padding:12px 14px;background:#fff;border:1px solid #d9e1e7;border-radius:14px;color:#566b79}'
    + '.pdai-foot{border-top:1px solid #d9e1e7;padding:10px 12px;background:#fff}.pdai-form{display:flex;gap:8px}'
    + '.pdai-input{flex:1;min-height:48px;border:1px solid #9fb0bc;border-radius:12px;padding:10px 14px;font:16px inherit;font-family:inherit}'
    + '.pdai-send{min-height:48px;padding:0 16px;border:0;border-radius:12px;background:#006751;color:#fff;font-weight:700;font-family:inherit;cursor:pointer}'
    + '.pdai-disc{font-size:12px;color:#566b79;margin:6px 0 0;text-align:center}';
  var panel, body, input, history = [], opener = null;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function scroll() { setTimeout(function () { body.scrollTop = body.scrollHeight; }, 30); }
  function msg(text, who) { body.appendChild(el('div', 'pdai-msg pdai-' + who, esc(text).replace(/\n/g, '<br>'))); scroll(); }
  function chips(list) {
    var c = el('div', 'pdai-chips');
    list.forEach(function (l) { var b = el('button', 'pdai-chip', esc(l)); b.type = 'button'; b.onclick = function () { send(l); }; c.appendChild(b); });
    body.appendChild(c); scroll();
  }
  function card(c) {
    var p = [c.price_clinic && T.clinic + ' ' + c.price_clinic, c.price_mobile && T.mobile + ' ' + c.price_mobile].filter(Boolean).join(' · ');
    var d = el('div', 'pdai-card', '<b>' + esc(c.title) + '</b>' + (p ? '<p>' + esc(p) + '</p>' : '') + (c.short ? '<p>' + esc(c.short) + '</p>' : '')
      + '<div class="pdai-btns"><a href="' + esc(c.url) + '">' + T.more + '</a><a href="' + esc(c.wa_prefill) + '" target="_blank" rel="noopener">' + T.book + '</a></div>');
    body.appendChild(d); scroll();
  }
  function human(phone, wa) {
    body.appendChild(el('div', 'pdai-card', '<b>' + T.human + '</b><p>' + T.humanSub + '</p><div class="pdai-btns"><a href="tel:' + esc(phone || '+' + WA_NUM) + '">' + T.call + '</a><a href="' + esc(wa || 'https://wa.me/' + WA_NUM) + '" target="_blank" rel="noopener">WhatsApp</a></div>'));
    scroll();
  }
  function send(text) {
    text = String(text || '').trim().slice(0, 500); if (!text) return;
    msg(text, 'user'); history.push({ role: 'user', content: text });
    var t = el('div', 'pdai-typing', '…'); body.appendChild(t); scroll();
    setTimeout(function () {
      t.remove();
      var j = window.pdSofiaReply ? window.pdSofiaReply(text) : null;
      if (!j) { msg(T.oops, 'bot'); return; }
      if (j.reply) { msg(j.reply, 'bot'); history.push({ role: 'assistant', content: j.reply }); }
      if (Array.isArray(j.cards)) j.cards.forEach(card);
      if (j.escalate) human(j.phone, j.whatsapp);
      if (Array.isArray(j.quick_replies) && j.quick_replies.length) chips(j.quick_replies);
    }, 500);
  }
  function build() {
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    panel = el('div'); panel.id = 'pdai-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'false'); panel.setAttribute('aria-label', ES ? 'Sofía, concierge virtual' : 'Sofia, virtual concierge');
    panel.innerHTML = '<div class="pdai-head"><div class="pdai-ava" aria-hidden="true"></div><div class="pdai-id"><div class="pdai-name">' + T.name + '</div><div class="pdai-sub">' + T.sub + '</div></div><button class="pdai-x" type="button" aria-label="' + T.close + '">&times;</button></div>'
      + '<div class="pdai-body" aria-live="polite"></div><div class="pdai-foot"><form class="pdai-form" autocomplete="off"><label class="sr5" for="pdai-input">' + T.ph + '</label><input class="pdai-input" id="pdai-input" type="text" placeholder="' + T.ph + '" maxlength="500"><button class="pdai-send" type="submit">' + T.send + '</button></form><p class="pdai-disc">' + T.disc + '</p></div>';
    document.body.appendChild(panel);
    body = panel.querySelector('.pdai-body'); input = panel.querySelector('input');
    panel.querySelector('.pdai-x').onclick = close;
    panel.querySelector('form').onsubmit = function (e) { e.preventDefault(); var v = input.value; input.value = ''; send(v); };
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    msg(T.hello, 'bot'); chips(T.chips);
  }
  function open(from) {
    opener = from || document.activeElement;
    if (!panel) build();
    panel.hidden = false; document.body.classList.add('sofia-open');
    if (typeof window.gtag === 'function') window.gtag('event', 'sofia_open', { page_path: location.pathname });
    input.focus();
  }
  function close() { panel.hidden = true; document.body.classList.remove('sofia-open'); if (opener && opener.focus) opener.focus(); }
  window.pdSofiaOpen = open;
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-sofia]'); if (b) { e.preventDefault(); open(b); } });
})();
