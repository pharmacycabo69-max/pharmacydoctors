/* PharmacyDoctors V7 concierge (2026-12-15). Three small parts, each only where its markup is on the page:
   1. Site search on the home page (form.pd7-find): medicines, services and hotels from /assets/find.json, loaded on
      first focus. A medicine goes to the pharmacy request list, a service opens its page or the booking sheet, a hotel
      becomes "where you are staying". Nothing typed is sent anywhere: analytics get the kind of result only.
   2. Pharmacy request list (section.pd7-list): filter, categories, quantities; the list fills the quote form on the
      page (data-form="inline") or opens the pharmacy form in the booking sheet (data-form="sheet"). No prices, no
      stock, no payment: the team confirms everything first. Kept on this device for 7 days (localStorage pd7-list,
      V9); products picked in the full catalog (/tienda/, localStorage pic-store-pharmacydoctors, read only) join the
      same quote with their reference price.
   3. Where you are staying ([data-pd7-stay]): a property name for this tab (sessionStorage pd-stay, never a room
      number or anything about health). The booking form uses it to fill an empty address. Data: scripts/data/. */
(function () {
  'use strict';
  var d = document, w = window;
  var ES = (d.documentElement.lang || '').toLowerCase().indexOf('es') === 0;
  function t(en, es) { return ES ? es : en; }
  var HUB = ES ? '/es/farmacia-a-domicilio-cabo/' : '/pharmacy-delivery-cabo-san-lucas/';
  function ev(n, p) { if (typeof w.gtag === 'function') w.gtag('event', n, p || {}); }
  function store(k, v) {
    try {
      if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || 'null');
      if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v));
    } catch (e) { return null; }
  }
  // V9: the request list survives a closed tab for 7 days, on this device only.
  var LIST_TTL = 7 * 864e5;
  function keepList(v) {
    try {
      if (v === undefined) {
        var o = JSON.parse(localStorage.getItem('pd7-list') || 'null');
        if (o && o.t && Date.now() - o.t < LIST_TTL && Array.isArray(o.L)) return o.L;
        return store('pd7-list');
      }
      store('pd7-list', null);
      if (v === null) localStorage.removeItem('pd7-list'); else localStorage.setItem('pd7-list', JSON.stringify({ t: Date.now(), L: v }));
    } catch (e) { return null; }
  }
  // V9: the full catalog's own list (written by /tienda/, same origin). Read only, tolerant to its format.
  function catalogList() {
    try {
      var o = JSON.parse(localStorage.getItem('pic-store-pharmacydoctors') || 'null');
      if (!o || !Array.isArray(o.i) || (o.t && Date.now() - o.t > LIST_TTL)) return [];
      return o.i.filter(function (x) { return x && x.name; }).slice(0, 50).map(function (x) {
        var p = typeof x.p === 'number' ? x.p : parseFloat(String(x.p || '').replace(/[^0-9.]/g, ''));
        return { n: pretty(String(x.name).slice(0, 120)), q: Math.max(1, Math.min(30, parseInt(x.n, 10) || 1)), p: isFinite(p) && p > 0 ? p : null };
      });
    } catch (e) { return []; }
  }
  // V9: supplier abbreviations made readable, for display only (the catalog keeps its own names).
  var ABBR = { tab: ES ? 'tabletas' : 'tablets', tabs: ES ? 'tabletas' : 'tablets', caps: ES ? 'cápsulas' : 'capsules', cap: ES ? 'cápsulas' : 'capsules', cpr: ES ? 'comprimidos' : 'tablets', grag: ES ? 'grageas' : 'coated tablets', jbe: ES ? 'jarabe' : 'syrup', susp: ES ? 'suspensión' : 'suspension', sol: ES ? 'solución' : 'solution', gts: ES ? 'gotas' : 'drops', bloq: ES ? 'bloqueador' : 'sunscreen', desod: ES ? 'desodorante' : 'deodorant', jbn: ES ? 'jabón' : 'soap', cra: ES ? 'crema' : 'cream', sh: 'shampoo', loc: ES ? 'loción' : 'lotion', repel: ES ? 'repelente' : 'repellent', spy: 'spray', fco: ES ? 'frasco' : 'bottle', pza: ES ? 'pieza' : 'piece', pz: ES ? 'pieza' : 'piece', lgen: ES ? '(genérico)' : '(generic)', eferv: ES ? 'efervescente' : 'effervescent', inf: ES ? 'infantil' : 'children’s' };
  function pretty(name) {
    return String(name).replace(/\bC\/(\d+)/gi, function (m, n) { return (ES ? 'caja con ' : 'pack of ') + n; })
      .replace(/\b(TAB|CAPS|CPR)(\d+)\b/gi, function (m, a, n) { return n + ' ' + ABBR[a.toLowerCase()]; })
      .replace(/\b([A-Za-z]+)\b/g, function (w) { var k = w.toLowerCase(); return Object.prototype.hasOwnProperty.call(ABBR, k) ? ABBR[k] : w; })
      .replace(/\s+/g, ' ').trim();
  }
  // V9: what guests type (US brands, English) → a search the Mexican catalog understands (assets/store-q.json).
  var SQ = null, sqP = null;
  function storeQ(cb) {
    sqP = sqP || fetch('/assets/store-q.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    sqP.then(function (j) { SQ = j || { i: {}, t: {} }; cb(SQ); });
  }
  function toStore(q) {
    var n = norm(q);
    if (!SQ) return q;
    if (SQ.t[n]) return SQ.t[n];
    var out = n.split(' ').filter(function (x) { return x.length > 1; }).map(function (x) { return SQ.t[x] || x; }).join(' ');
    return out || q;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }

  // ---------- matching: accents, case, plurals, prefixes and one typo ----------
  function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim(); }
  function words(s) { return norm(s).split(' ').filter(Boolean); }
  function stem(x) { return x.length > 4 ? x.replace(/(es|s)$/, '') : x; }
  function oneEdit(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  // 0 = no match; otherwise higher is better. Every word typed has to match one word of the entry.
  function score(q, hay) {
    var s = 0;
    for (var i = 0; i < q.length; i++) {
      var k = stem(q[i]), best = 0;
      for (var j = 0; j < hay.length && best < 3; j++) {
        var h = stem(hay[j]);
        if (h === k) best = 3;
        else if (h.indexOf(k) === 0) best = Math.max(best, 2);
        else if (k.length >= 5 && (oneEdit(k, h) || (h.length > k.length && oneEdit(k, h.slice(0, k.length))))) best = Math.max(best, 1);
      }
      if (!best) return 0;
      s += best;
    }
    return s;
  }

  // ---------- data ----------
  var dataP = null, IDX = null, HOTELS = null, ZONES = {};
  function data(cb) {
    dataP = dataP || fetch('/assets/find.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    dataP.then(function (j) {
      if (j && !IDX) {
        IDX = []; HOTELS = [];
        (j.z || []).forEach(function (z) { ZONES[z[0]] = z[1]; });
        j.c.forEach(function (c) { IDX.push({ k: 'c', id: c[0], label: ES ? c[2] : c[1], hay: words(c[1] + ' ' + c[2]) }); });
        j.p.forEach(function (p) { var c = j.c[p[0]]; IDX.push({ k: 'p', cat: c[0], label: ES ? p[2] : p[1], sub: ES ? c[2] : c[1], hay: words(p[1] + ' ' + p[2] + ' ' + p[3]) }); });
        j.s.forEach(function (s) { IDX.push({ k: 's', id: s[0], label: ES ? s[2] : s[1], href: ES ? s[4] : s[3], book: s[5], sub: ES ? s[8] : s[7], hay: words(s[1] + ' ' + s[2] + ' ' + s[6]) }); });
        j.h.forEach(function (h) { HOTELS.push(h[0]); IDX.push({ k: 'h', label: h[0], zone: h[1], sub: ZONES[h[1]] || '', hay: words(h[0] + ' ' + h[2]) }); });
      }
      cb(!!IDX);
    });
  }
  var RANK = { s: 3, p: 2, c: 1, h: 0 };
  function search(q, max) {
    var qw = words(q);
    if (!qw.length || !IDX) return [];
    var out = [];
    IDX.forEach(function (x) { var s = score(qw, x.hay); if (s) out.push([s + RANK[x.k] * 0.1, x]); });
    out.sort(function (a, b) { return b[0] - a[0]; });
    return out.slice(0, max || 8).map(function (a) { return a[1]; });
  }

  // ---------- opening the booking sheet ----------
  function book(spec, from) {
    if (w.pdBookGo) {
      var o = {};
      new URLSearchParams(spec).forEach(function (v, k) { o[k] = v; });
      if (o.group) o.service = 'group';
      o.source = 'search';
      w.pdBookGo(o, from);
      return true;
    }
    return false;
  }
  function go(url) { location.href = url; }

  // ---------- 3. where you are staying ----------
  function stay() { var s = store('pd-stay'); return s && s.n ? s : null; }
  function setStay(name, zone) {
    name = String(name || '').trim().slice(0, 120);
    if (!name) { store('pd-stay', null); paintStay(); return; }
    var z = zone || '';
    if (!z && HOTELS) IDX.forEach(function (x) { if (x.k === 'h' && x.label.toLowerCase() === name.toLowerCase()) z = x.zone; });
    store('pd-stay', { n: name, z: z });
    ev('location_selected', { zone: z || 'other' });
    paintStay();
  }
  var PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  function paintStay() {
    var s = stay();
    $$('[data-pd7-stay]').forEach(function (el) {
      el.innerHTML = s
        ? '<p>' + PIN + '<span>' + t('Staying at', 'Te hospedas en') + ' <b>' + esc(s.n) + '</b></span><button type="button" class="pd7-link" data-pd7-open="services">' + t('Services here', 'Servicios aquí') + '</button><button type="button" class="pd7-link" data-pd7-open="pick">' + t('Change', 'Cambiar') + '</button></p>'
        : '<p>' + PIN + '<span>' + t('Staying at a hotel or villa?', '¿Te hospedas en un hotel o villa?') + '</span><button type="button" class="pd7-link" data-pd7-open="pick">' + t('Choose it', 'Elígelo') + '</button></p>';
    });
  }
  var dlg = null;
  function dialog() {
    if (dlg) return dlg;
    dlg = d.createElement('dialog');
    dlg.className = 'pd7-dlg';
    dlg.setAttribute('aria-labelledby', 'pd7-dlg-h');
    d.body.appendChild(dlg);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });   // tap outside
    return dlg;
  }
  function openPicker(from) {
    var x = dialog(), s = stay();
    x.innerHTML = '<form method="dialog" class="pd7-dlg-in"><h2 id="pd7-dlg-h">' + t('Where are you staying?', '¿Dónde te hospedas?') + '</h2>'
      + '<p>' + t('Type your hotel, villa or area. We use it to fill your request; we confirm access and coverage with you before any visit.', 'Escribe tu hotel, villa o zona. Lo usamos para llenar tu solicitud; confirmamos contigo el acceso y la cobertura antes de cualquier visita.') + '</p>'
      + '<label class="bk5-l" for="pd7-where">' + t('Hotel, villa or area', 'Hotel, villa o zona') + '</label>'
      + '<input id="pd7-where" class="in5" list="pd7-hotels" autocomplete="off" value="' + esc(s ? s.n : '') + '" placeholder="' + t('e.g. Grand Velas, Nobu, Médano Beach', 'p. ej. Grand Velas, Nobu, Playa El Médano') + '">'
      + '<datalist id="pd7-hotels"></datalist>'
      + '<p class="bk5-hint">' + t('No room number needed here.', 'Aquí no hace falta el número de habitación.') + '</p>'
      + '<div class="pd7-dlg-btns"><button class="b5" value="ok">' + t('Use this place', 'Usar este lugar') + '</button>'
      + (s ? '<button class="b5 b5-ghost" value="clear">' + t('Forget it', 'Olvidarlo') + '</button>' : '')
      + '<button class="b5 b5-ghost" value="cancel">' + t('Cancel', 'Cancelar') + '</button></div></form>';
    var inp = $('#pd7-where', x), list = $('#pd7-hotels', x);
    data(function () { (HOTELS || []).forEach(function (n) { list.appendChild(new Option(n, n)); }); });
    x.onclose = function () {
      if (x.returnValue === 'ok' && inp.value.trim()) { setStay(inp.value); openServices(from); }
      else if (x.returnValue === 'clear') setStay('');
      else if (from && from.focus) from.focus();
    };
    x.returnValue = '';
    x.showModal();
    inp.focus();
  }
  // "Staying at X?": the six ways we can help, each opening its form with the place already filled.
  function openServices(from) {
    var s = stay(), x = dialog();
    if (!s) { openPicker(from); return; }
    var rows = [
      ['service=pharmacy', t('Pharmacy delivery', 'Farmacia a domicilio'), t('Quote first', 'Cotización primero')],
      ['service=doctor&where=door', t('Doctor at your hotel', 'Doctor en tu hotel'), '$189 USD'],
      ['service=iv', t('IV therapy', 'Sueroterapia'), t('From $159 USD', 'Desde $159 USD')],
      ['service=video', t('Video consultation', 'Videoconsulta'), '$59 USD'],
      ['service=clinic', t('Clinic visit, Cabo San Lucas', 'Consulta en clínica, Cabo San Lucas'), '$99 USD'],
      ['service=imaging', t('X-ray & imaging', 'Rayos X e imagen'), t('Quote first', 'Cotización primero')]
    ];
    x.innerHTML = '<div class="pd7-dlg-in"><h2 id="pd7-dlg-h">' + t('Staying at ', '¿Te hospedas en ') + esc(s.n) + '?</h2>'
      + '<p class="pd7-note">' + t('Independent service, not affiliated with your hotel. We confirm access and coverage before your visit.', 'Servicio independiente, sin afiliación con tu hotel. Confirmamos el acceso y la cobertura antes de tu visita.') + '</p>'
      + '<ul class="pd7-svc">' + rows.map(function (r) { return '<li><button type="button" data-spec="' + r[0] + '"><b>' + r[1] + '</b><span>' + r[2] + '</span></button></li>'; }).join('') + '</ul>'
      + '<div class="pd7-dlg-btns"><button type="button" class="b5 b5-ghost" data-act="change">' + t('Change place', 'Cambiar lugar') + '</button><button type="button" class="b5 b5-ghost" data-act="close">' + t('Close', 'Cerrar') + '</button></div></div>';
    x.onclose = function () { if (from && from.focus && !x.dataset.went) from.focus(); delete x.dataset.went; };
    x.onclick = function (e) {
      if (e.target === x) { x.close(); return; }
      var b = e.target.closest && e.target.closest('button');
      if (!b) return;
      if (b.dataset.spec) {
        x.dataset.went = '1'; x.close();
        ev('stay_service', { service: b.dataset.spec.split('&')[0].replace('service=', ''), zone: s.z || 'other' });
        if (!book(b.dataset.spec, from)) go('/book/?' + b.dataset.spec);
      } else if (b.dataset.act === 'change') { x.close(); openPicker(from); }
      else if (b.dataset.act === 'close') x.close();
    };
    if (!x.open) x.showModal();
    var first = $('.pd7-svc button', x); if (first) first.focus();
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pd7-open]');
    if (!b) return;
    e.preventDefault();
    data(function () { if (b.getAttribute('data-pd7-open') === 'services') openServices(b); else openPicker(b); });
  });

  // ---------- 1. site search ----------
  var TYPE = { prod: t('Catalog', 'Catálogo'), p: t('Pharmacy', 'Farmacia'), c: t('Category', 'Categoría'), s: t('Service', 'Servicio'), h: t('Hotel', 'Hotel') };
  function initFind(f) {
    var inp = $('input', f), box = $('.pd7-sug', f), items = [], act = -1, last = '', live = [], liveQ = '', timer = 0;
    // V9: up to 3 real over-the-counter products from the central catalog (prescription items are never shown here).
    function fetchLive(q) {
      clearTimeout(timer);
      if (q.length < 3) { live = []; return; }
      timer = setTimeout(function () {
        storeQ(function () {
          var sq = toStore(q);
          fetch('/tienda/suggest/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: sq.slice(0, 80), limit: 8 }) })
            .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
            .then(function (j) {
              if (inp.value.trim() !== q) return;
              live = ((j && j.items) || []).filter(function (x) { return x && x.rx === false && x.url && String(x.url).indexOf('/tienda/') > 0; }).slice(0, 3).map(function (x) {
                return { k: 'prod', label: pretty(x.name), sub: (x.price ? t('Reference price ', 'Precio de referencia ') + x.price + ' · ' : '') + t('stock confirmed in your quote', 'existencia por confirmar'), href: String(x.url).replace(/^https?:\/\/[^/]+/, '') };
              });
              liveQ = q; last = ''; paint();
            });
        });
      }, 250);
    }
    function close() { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); act = -1; }
    function paint() {
      var q = inp.value.trim();
      if (q === last && !box.hidden) return;
      last = q;
      if (!q) { items = []; close(); return; }
      items = search(q, 7);
      if (liveQ === q && live.length) items = items.slice(0, 4).concat(live);
      // catálogo completo del sistema central en /tienda/ (dueño, 2026-12-22); va primero solo si la lista corta no encontró nada
      var all = { k: 'all', label: t('Search “', 'Buscar “') + q + t('” in the full catalog', '” en el catálogo completo'), sub: t('Every product we carry', 'Todo lo que manejamos') };
      if (items.length) items.push(all); else items.unshift(all);
      items.push({ k: 'free', label: items.length ? t('Not listed? Ask the pharmacy for “', '¿No aparece? Pide a la farmacia “') + q + '”' : t('Ask the pharmacy for “', 'Pide a la farmacia “') + q + '”', sub: t('We check it for you', 'Lo revisamos por ti') });
      if (!items.some(function (x) { return x.k === 's'; })) items.push({ k: 'sofia', label: t('Ask Sofía, our virtual assistant', 'Pregunta a Sofía, nuestra asistente virtual'), sub: t('Not a doctor', 'No es médico') });
      box.innerHTML = items.map(function (x, i) {
        return '<li role="option" id="pd7-o' + i + '" class="pd7-o pd7-' + x.k + '" aria-selected="false"><span>' + esc(x.label) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span>' + (TYPE[x.k] ? '<em>' + TYPE[x.k] + '</em>' : '') + '</li>';
      }).join('');
      box.hidden = false; inp.setAttribute('aria-expanded', 'true'); act = -1;
    }
    function mark(i) {
      act = i;
      $$('.pd7-o', box).forEach(function (o, n) { o.setAttribute('aria-selected', n === i ? 'true' : 'false'); });
      if (i >= 0) { inp.setAttribute('aria-activedescendant', 'pd7-o' + i); var o = $('#pd7-o' + i, box); if (o && o.scrollIntoView) o.scrollIntoView({ block: 'nearest' }); }
      else inp.removeAttribute('aria-activedescendant');
    }
    function pick(x) {
      if (!x) return;
      var q = inp.value.trim();
      close();
      ev('search_used', { result_type: { all: 'catalog', prod: 'catalog_product', p: 'product', c: 'category', s: 'service', h: 'hotel', free: 'no_match', sofia: 'assistant' }[x.k], page_path: location.pathname });
      if (x.k === 'p') { store('pd7-add', { n: x.label, c: x.cat }); go(HUB + '#list'); }
      else if (x.k === 'c') { store('pd7-cat', x.id); go(HUB + '#list'); }
      else if (x.k === 'all') { var sq = toStore(q).slice(0, 80); go('/tienda/?' + new URLSearchParams(ES ? { q: sq, l: 'es' } : { q: sq })); }
      else if (x.k === 'prod') { go(x.href); }
      else if (x.k === 'free') { store('pd7-add', { n: q.slice(0, 80), c: '' }); go(HUB + '#list'); }
      else if (x.k === 'sofia') { if (w.pdSofiaOpen) w.pdSofiaOpen(inp); }
      else if (x.k === 'h') { setStay(x.label, x.zone); openServices(inp); }
      else if (x.k === 's') { if (!(x.book && book(x.book, inp))) go(x.href); }
    }
    inp.addEventListener('focus', function () { data(function () { if (inp.value.trim()) { last = ''; paint(); } }); }, { once: false });
    inp.addEventListener('input', function () { data(paint); fetchLive(inp.value.trim()); });
    inp.addEventListener('keydown', function (e) {
      if (box.hidden && (e.key === 'ArrowDown' || e.key === 'Down')) { data(function () { last = ''; paint(); }); return; }
      if (e.key === 'ArrowDown' || e.key === 'Down') { e.preventDefault(); mark(Math.min(items.length - 1, act + 1)); }
      else if (e.key === 'ArrowUp' || e.key === 'Up') { e.preventDefault(); mark(Math.max(-1, act - 1)); }
      else if (e.key === 'Escape' || e.key === 'Esc') { if (!box.hidden) { e.preventDefault(); close(); } }
    });
    // mousedown keeps the focus in the field, so the list is still there when the click lands.
    box.addEventListener('mousedown', function (e) { e.preventDefault(); });
    box.addEventListener('click', function (e) { var o = e.target.closest('.pd7-o'); if (o) pick(items[+o.id.slice(6)]); });
    inp.addEventListener('blur', function () { setTimeout(function () { if (d.activeElement !== inp) close(); }, 150); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      data(function () { last = ''; paint(); pick(act >= 0 ? items[act] : items[0]); });
    });
  }

  // ---------- 2. pharmacy request list ----------
  function initList(sec) {
    var form = sec.getAttribute('data-form'), q = $('#pd7-q', sec), lis = $$('.pd7-items > li', sec);
    var none = $('.pd7-none', sec), free = $('.pd7-free', sec), cart = $('.pd7-cart', sec), lines = $('.pd7-lines', sec);
    var cat = '', L = keepList() || [], S = catalogList();
    lis.forEach(function (li) { li._hay = words(li.getAttribute('data-k')); li._n = $('.pd7-add', li).getAttribute('data-n'); });
    function save() { keepList(L.length ? L : null); }
    function find(n) { for (var i = 0; i < L.length; i++) if (L[i].n === n) return i; return -1; }
    function text() {
      return L.map(function (x) { return x.n + ' x' + x.q; }).concat(S.map(function (x) {
        return x.n + ' x' + x.q + ' (' + t('catalog', 'catálogo') + (x.p ? ', ' + t('ref.', 'ref.') + ' $' + x.p.toFixed(2) + ' USD' : '') + ')';
      })).join('\n');
    }
    function add(n, c, by) {
      n = String(n || '').trim(); if (!n) return;
      var i = find(n);
      if (i < 0) { L.push({ n: n, c: c || '', q: Math.max(1, by || 1) }); ev('request_add', { category: c || 'other' }); }
      else { L[i].q = Math.min(30, L[i].q + (by || 1)); if (L[i].q <= 0) L.splice(i, 1); }
      save(); paint(); sync();
    }
    function sync() { if (form === 'inline') d.dispatchEvent(new CustomEvent('pd7-items', { detail: text() })); }
    function filter() {
      var qw = words(q.value), shown = 0;
      lis.forEach(function (li) {
        var ok = (!cat || li.getAttribute('data-cat') === cat) && (!qw.length || score(qw, li._hay) > 0);
        li.hidden = !ok; if (ok) shown++;
      });
      var v = q.value.trim();
      none.hidden = !(v && !shown);
      if (v) free.textContent = t('Add “', 'Agregar “') + v.slice(0, 80) + t('” to my list', '” a mi lista');
    }
    function paint() {
      lis.forEach(function (li) {
        var i = find(li._n), b = $('.pd7-add', li);
        li.classList.toggle('in', i >= 0);
        b.innerHTML = (i >= 0 ? t('Add 1 more', 'Agregar 1 más') + ' <b>(' + L[i].q + ')</b>' : t('Add', 'Agregar')) + '<span class="sr"> ' + esc(li._n) + '</span>';
      });
      cart.hidden = !L.length && !S.length;
      var sl = $('.pd9-slines', cart);
      if (!sl) {
        sl = d.createElement('div'); sl.className = 'pd9-slines';
        lines.parentNode.insertBefore(sl, lines.nextSibling);
      }
      var tot = S.reduce(function (a, x) { return a + (x.p ? x.p * x.q : 0); }, 0);
      sl.innerHTML = S.length ? '<p class="pd9-sh">' + t('From the full catalog', 'Del catálogo completo') + ' (' + S.length + ') · <a href="/tienda/">' + t('edit there', 'editar allí') + '</a></p><ul>'
        + S.map(function (x) { return '<li><span>' + esc(x.n) + '</span><span>×' + x.q + (x.p ? ' · ≈ $' + x.p.toFixed(2) : '') + '</span></li>'; }).join('') + '</ul>'
        + (tot ? '<p class="pd9-st">' + t('Reference total', 'Total de referencia') + ': ≈ $' + tot.toFixed(2) + ' USD</p>' : '') : '';
      var st = $('.pd9-status', cart);
      if (!st) { st = d.createElement('p'); st.className = 'pd9-status fine5'; cart.appendChild(st); }
      st.textContent = t('Reference prices only. The pharmacy confirms stock, the final total and the delivery time in your quote; nothing is charged until you accept it. Your list stays on this device for 7 days.', 'Precios solo de referencia. La farmacia confirma existencias, el total final y la hora de entrega en tu cotización; no se cobra nada hasta que la aceptes. Tu lista se guarda en este dispositivo 7 días.');
      lines.innerHTML = L.map(function (x, i) {
        return '<li><span>' + esc(x.n) + '</span><span class="pd7-qty"><button type="button" data-i="' + i + '" data-d="-1" aria-label="' + t('One less ', 'Uno menos de ') + esc(x.n) + '">−</button><b aria-live="polite">' + x.q + '</b><button type="button" data-i="' + i + '" data-d="1" aria-label="' + t('One more ', 'Uno más de ') + esc(x.n) + '">+</button></span></li>';
      }).join('');
    }
    w.addEventListener('storage', function (e) { if (e.key === 'pic-store-pharmacydoctors' || e.key === 'pd7-list') { S = catalogList(); L = keepList() || []; paint(); sync(); } });
    w.addEventListener('pageshow', function () { S = catalogList(); paint(); });
    q.addEventListener('input', filter);
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); filter(); } });
    $$('.pd7-chip', sec).forEach(function (b) {
      b.addEventListener('click', function () {
        cat = b.getAttribute('data-cat');
        $$('.pd7-chip', sec).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (cat) ev('category_view', { category: cat });
        filter();
      });
    });
    sec.addEventListener('click', function (e) {
      var a = e.target.closest('.pd7-add');
      if (a) { var li = a.closest('li'); add(li._n, li.getAttribute('data-cat')); return; }
      var m = e.target.closest('.pd7-qty button');
      if (m) { var x = L[+m.getAttribute('data-i')]; if (x) add(x.n, x.c, +m.getAttribute('data-d')); return; }
    });
    free.addEventListener('click', function () { add(q.value.trim().slice(0, 80), ''); q.value = ''; filter(); });
    $('.pd7-use', sec).addEventListener('click', function (e) {
      ev('request_start', { lines: L.length, form: form });
      if (form === 'inline') {
        sync();
        var qf = d.getElementById('quote');
        if (qf) { qf.scrollIntoView({ behavior: 'smooth', block: 'start' }); var ta = qf.querySelector('[name="items"]'); if (ta) setTimeout(function () { ta.focus({ preventScroll: true }); }, 400); }
      } else if (w.pdBookGo) w.pdBookGo({ service: 'pharmacy', form: true, items: text(), source: 'request_list' }, e.target);
      else go(HUB + '#quote');
    });
    // From the home search: one item or one category to show.
    var p = store('pd7-add'); if (p) { store('pd7-add', null); add(p.n, p.c); }
    var c = store('pd7-cat'); if (c) { store('pd7-cat', null); var cb = $('.pd7-chip[data-cat="' + c + '"]', sec); if (cb) cb.click(); }
    storeQ(function (j) {
      lis.forEach(function (li) {
        var k = norm(li.getAttribute('data-k')), hit = '';
        Object.keys(j.i || {}).forEach(function (en) { if (!hit && k.indexOf(en) === 0) hit = j.i[en]; });
        if (!hit || $('.pd9-see', li)) return;
        var a = d.createElement('a');
        a.className = 'pd9-see'; a.href = '/tienda/?' + new URLSearchParams(ES ? { q: hit, l: 'es' } : { q: hit });
        a.textContent = t('Prices in the catalog', 'Precios en el catálogo');
        a.addEventListener('click', function () { ev('catalog_open', { from: 'request_list', category: li.getAttribute('data-cat') || 'other' }); });
        var sm = $('small', li); (sm || li).appendChild(a);
      });
    });
    paint(); filter();
    // The inline form mounts after this script: hand it the list once it is there.
    if (L.length && form === 'inline') { var tries = 0, iv = setInterval(function () { if (d.querySelector('#quote [name="items"]') || ++tries > 20) { clearInterval(iv); sync(); } }, 250); }
    if ((p || c) && sec.scrollIntoView) setTimeout(function () { sec.scrollIntoView({ block: 'start' }); }, 50);
  }

  function boot() {
    $$('form.pd7-find').forEach(initFind);
    $$('section.pd7-list').forEach(initList);
    paintStay();
  }
  w.pdV7 = { norm: norm, words: words, score: score, pretty: pretty, toStore: function (q, j) { SQ = j; return toStore(q); } };   // for tests/v7.test.mjs
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})();
