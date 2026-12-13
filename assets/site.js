/* PharmacyDoctors V4 site chrome (2026-12-12): drawer menu, desktop "More care" menu, mobile action bar and
   service analytics. Analytics carry page paths and service ids only: never names, contacts, lists or symptoms. */
(function () {
  'use strict';
  var d = document, b = d.body;
  function ev(name, data) { if (typeof window.gtag === 'function') window.gtag('event', name, data || {}); }

  // ---------- Drawer (mobile menu): a modal dialog, keyboard and screen-reader friendly ----------
  var m = d.getElementById('m5'), burger = d.querySelector('.h5-burger'), lastFocus = null;
  function focusables() { return [].filter.call(m.querySelectorAll('a[href],button:not([disabled])'), function (x) { return x.offsetParent !== null; }); }
  function setOpen(o) {
    if (!m) return;
    m.classList.toggle('open', o); m.setAttribute('aria-hidden', String(!o)); b.classList.toggle('m5-open', o);
    if (burger) burger.setAttribute('aria-expanded', String(o));
    [].forEach.call(d.querySelectorAll('body > header, body > main, body > footer'), function (x) { if (o) x.setAttribute('inert', ''); else x.removeAttribute('inert'); });
    if (o) { lastFocus = d.activeElement; var x = m.querySelector('.m5-x'); if (x) x.focus(); ev('menu_open', { page_path: location.pathname }); }
    else if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  // Never two dialogs at once: the booking sheet and Sofia close the menu, and the menu closes them.
  window.pdMenuClose = function (quiet) { if (!m || !m.classList.contains('open')) return; if (quiet) lastFocus = null; setOpen(false); };
  if (m && burger) {
    burger.addEventListener('click', function () {
      if (window.pdSofiaClose) window.pdSofiaClose(true);
      if (window.closeBooking) window.closeBooking(true);
      setOpen(true);
    });
    m.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) return setOpen(false);
      var acc = e.target.closest('.m5-acc');
      if (acc) {
        var sub = d.getElementById(acc.getAttribute('aria-controls')), open = acc.getAttribute('aria-expanded') !== 'true';
        acc.setAttribute('aria-expanded', String(open)); if (sub) sub.hidden = !open;
        return;
      }
      if (e.target.closest('a[href]')) setOpen(false);
    });
    m.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { setOpen(false); return; }
      if (e.key !== 'Tab') return;
      var f = focusables(); if (!f.length) return;
      if (e.shiftKey && d.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
  }

  // ---------- Desktop "More care" menu ----------
  var mb = d.querySelector('.h5-more'), mm = mb && d.getElementById(mb.getAttribute('aria-controls'));
  function mmSet(o) { if (!mm) return; mm.hidden = !o; mb.setAttribute('aria-expanded', String(o)); }
  if (mb && mm) {
    mb.addEventListener('click', function () { mmSet(mm.hidden); });
    d.addEventListener('click', function (e) { if (!mm.hidden && !e.target.closest('.h5-more') && !e.target.closest('#' + mm.id)) mmSet(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mm.hidden) { mmSet(false); mb.focus(); } });
    mm.addEventListener('focusout', function (e) { if (e.relatedTarget && !mm.contains(e.relatedTarget) && e.relatedTarget !== mb) mmSet(false); });
  }

  // ---------- Mobile action bar: never on top of a form, a price or the footer ----------
  var bar = d.querySelector('.bar5'), sof = d.querySelector('.sofia5');
  if (bar || sof) {
    if (bar) b.classList.add('has-bar5');
    var blockers = d.querySelectorAll('form, #bk-app, [data-no-bar], .f5r'), seen = new Set();
    var paint = function () { var off = seen.size > 0; if (bar) bar.classList.toggle('off', off); if (sof) sof.classList.toggle('off', off); };
    if ('IntersectionObserver' in window && blockers.length) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }); paint(); });
      [].forEach.call(blockers, function (x) { io.observe(x); });
    }
    d.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('input,textarea,select')) { seen.add(e.target); paint(); } });
    d.addEventListener('focusout', function (e) { if (seen.has(e.target)) { seen.delete(e.target); paint(); } });
  }

  // ---------- Service analytics ----------
  // Visit by service: the page declares it (data-service on <main>). Selection: any link or button with data-ev.
  var main = d.querySelector('main[data-service]');
  if (main) ev('view_service', { service: main.getAttribute('data-service'), page_path: location.pathname });
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-ev]'); if (!a) return;
    ev(a.getAttribute('data-ev'), { service: a.getAttribute('data-svc') || '', drip: a.getAttribute('data-drip') || '', where: a.getAttribute('data-where') || '', page_path: location.pathname });
  });
  // ---------- IV catalog: Hotel or villa / Clinic / Groups 6+ and filters, without reloading ----------
  var seg = d.querySelector('.seg5[data-cat]');
  if (seg) {
    var ES = (d.documentElement.lang || '').indexOf('es') === 0;
    var L = ES ? { door: 'USD · hotel o villa', clinic: 'USD · en la clínica', group: 'USD por persona · 6+', nad: 'USD · no entra en el precio de grupo', n: function (k) { return k + (k === 1 ? ' suero' : ' sueros'); } }
      : { door: 'USD · hotel or villa', clinic: 'USD · at the clinic', group: 'USD per person · 6+', nad: 'USD · not in the group rate', n: function (k) { return k + (k === 1 ? ' IV drip' : ' IV drips'); } };
    var cards = [].slice.call(d.querySelectorAll('.ivc5[data-id]')), count = d.querySelector('[data-count]');
    var setW = function (w) {
      [].forEach.call(seg.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-w') === w)); });
      [].forEach.call(d.querySelectorAll('.seg5-note'), function (n) { n.hidden = n.getAttribute('data-note') !== w; });
      cards.forEach(function (c) {
        var p = c.querySelector('.pr'), nad = p.hasAttribute('data-nad'), price = p.getAttribute('data-' + w);
        p.querySelector('b').textContent = '$' + price;
        p.querySelector('small').textContent = nad && w === 'group' ? L.nad : L[w];
        var a = c.querySelector('a.b5'), u = a.getAttribute('href').split('?')[0], id = c.getAttribute('data-id');
        a.setAttribute('href', u + '?drip=' + id + (w === 'clinic' ? '&where=clinic' : w === 'group' && !nad ? '&where=door&qty=6' : '&where=door'));
        a.setAttribute('data-where', w);
      });
      ev('iv_location', { where: w, page_path: location.pathname });
    };
    seg.addEventListener('click', function (e) { var b = e.target.closest('button[data-w]'); if (b) setW(b.getAttribute('data-w')); });
    var flt = d.querySelector('.flt5');
    if (flt) flt.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-f]'); if (!b) return;
      var f = b.getAttribute('data-f'), n = 0;
      [].forEach.call(flt.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      cards.forEach(function (c) { var on = f === 'all' || (' ' + c.getAttribute('data-goal') + ' ').indexOf(' ' + f + ' ') >= 0; c.hidden = !on; if (on) n++; });
      if (count) count.textContent = L.n(n);
      ev('iv_filter', { filter: f, page_path: location.pathname });
    });
  }
  // ---------- IV page: where + guests -> total and the Book link (the form opens with the same choice) ----------
  var fx = d.querySelector('.fx5[data-id]');
  if (fx) {
    var fxN = 1, fxW = 'door', nadFx = fx.hasAttribute('data-nad');
    var fxPaint = function () {
      var unit = +fx.getAttribute('data-' + fxW), group = !nadFx && fxW === 'door' && fxN >= 6;
      if (group) unit = 119;
      fx.querySelector('output').textContent = fxN;
      fx.querySelector('[data-step="-1"]').disabled = fxN <= 1;
      fx.querySelector('[data-step="1"]').disabled = fxN >= 30;
      fx.querySelector('[data-total]').textContent = '$' + (unit * fxN) + ' USD';
      fx.querySelector('.tot5 small').textContent = group ? 'tax included · $119 each, group rate' : fxN > 1 ? 'tax included · $' + unit + ' each' : 'tax included';
      [].forEach.call(fx.querySelectorAll('.loc5 .bk5-ro'), function (l) { l.classList.toggle('on', l.querySelector('input').checked); });
      var gn = fx.querySelector('[data-group-note]'); if (gn) gn.hidden = fxW !== 'door';
      var a = fx.querySelector('[data-book]');
      a.setAttribute('href', a.getAttribute('href').split('?')[0] + '?drip=' + fx.getAttribute('data-id') + '&where=' + fxW + '&qty=' + fxN);
      a.setAttribute('data-where', fxW);
    };
    fx.addEventListener('change', function (e) { if (e.target.name === 'fx-where') { fxW = e.target.value; fxPaint(); } });
    fx.addEventListener('click', function (e) { var b = e.target.closest('[data-step]'); if (!b) return; fxN = Math.max(1, Math.min(30, fxN + +b.getAttribute('data-step'))); fxPaint(); });
    fxPaint();
  }
})();
