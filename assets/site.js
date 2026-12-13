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
  if (m && burger) {
    burger.addEventListener('click', function () { setOpen(true); });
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
})();
