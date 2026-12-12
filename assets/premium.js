/* Premium interactions: header shadow on scroll, reveal-on-scroll, hero quick-book widget. */
(function () {
  'use strict';
  var ES = (document.documentElement.lang || '').toLowerCase().indexOf('es') === 0;
  function init() {
    // Header state on scroll
    var hdr = document.querySelector('.hdr');
    if (hdr) { var on = function () { hdr.classList.toggle('is-scrolled', window.scrollY > 24); }; on(); window.addEventListener('scroll', on, { passive: true }); }

    // Reveal on scroll
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var items = document.querySelectorAll('.sec-head, .iv, .card, .svc a, .rv, .steps li, .gallery figure, .area-list li, .post, .cway, .faq details');
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
      [].forEach.call(items, function (el, i) {
        if (el.getBoundingClientRect().top < innerHeight) return;   // already visible: no animation
        el.classList.add('rv-in'); el.style.transitionDelay = ((i % 4) * 70) + 'ms'; io.observe(el);
      });
    }

    // Quick-book widget (placeholder element in hero)
    var qb = document.querySelector('[data-quickbook]');
    if (qb) {
      var drips = [['rapid-hydration', 'Rapid Hydration — $159'], ['hangover-rescue', 'Hangover Rescue — $159'], ['myers-cocktail', 'Myers Cocktail — $159'], ['immunity-armor', 'Immunity Armor — $159'],
                   ['energy-b12', 'Energy & B12 — $159'], ['performance-recovery', 'Performance & Recovery — $159'], ['beauty-glow', 'Beauty Glow — $159']];
      var book = ES ? '/es/reservar/' : '/book/';
      var html = '<label>' + (ES ? 'Tu suero' : 'Your IV drip') + '<select name="drip">' + drips.map(function (d) { return '<option value="' + d[0] + '">' + d[1] + '</option>'; }).join('') + '</select></label>'
        + '<label class="qb-n">' + (ES ? 'Personas' : 'People') + '<select name="qty">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20].map(function (n) { return '<option value="' + n + '">' + n + (n >= 6 ? ' ★' : '') + '</option>'; }).join('') + '</select></label>'
        + '<button type="submit">' + (ES ? 'Reservar este suero →' : 'Book this drip →') + '</button>'
        + '<p class="qb-note">' + (ES ? '$159 a domicilio · $129 en clínica, IVA incluido · ' : '$159 at your door · $129 at our clinic, tax included · ') + '<b>' + (ES ? '6+ personas: $119 c/u, IVA incl.' : '6+ people: $119 each, tax incl.') + '</b> · ' + (ES ? 'reserva en línea o planéalo antes por WhatsApp' : 'book online or plan it on WhatsApp first') + '</p>';
      var chip = qb.previousElementSibling;
      if (chip && chip.classList.contains('price-chip')) chip.remove();
      var f = document.createElement('form'); f.className = 'qb'; f.setAttribute('aria-label', ES ? 'Reserva rápida' : 'Quick booking'); f.innerHTML = html;
      f.onsubmit = function (e) { e.preventDefault(); location.href = book + '?' + (+f.qty.value >= 6 ? 'group=1&' : '') + 'where=door&drip=' + f.drip.value + '&qty=' + f.qty.value; };
      f.qty.onchange = function () { var n = +f.qty.value; f.querySelector('button').textContent = n >= 6 ? (ES ? 'Reservar grupo a $119 →' : 'Book group at $119 →') : (ES ? 'Reservar este suero →' : 'Book this drip →'); };
      qb.replaceWith(f);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Partner referral codes: ?ref=CODE is remembered for 30 days and added to
   WhatsApp messages and online bookings so the owner knows who sent the guest. */
(function () {
  var KEY = 'pd_ref', DAYS = 30, ref = '';
  function clean(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40); }
  try {
    // Stripe's cancel address also carries ref=<booking folio>: that is not a partner.
    var FOLIO = /^pd-\d{6}-/, q = clean(new URLSearchParams(location.search).get('ref')); if (FOLIO.test(q)) q = '';
    if (q) { localStorage.setItem(KEY, JSON.stringify({ c: q, t: Date.now() })); ref = q;
      if (typeof window.gtag === 'function') window.gtag('event', 'partner_referral', { ref_code: q }); }
    else { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.c && !FOLIO.test(s.c) && Date.now() - s.t < DAYS * 864e5) ref = clean(s.c); }
  } catch (e) { try { ref = clean(new URLSearchParams(location.search).get('ref')); } catch (e2) {} }
  window.PD_REF = ref;
  window.pdTagWa = function (url) {
    if (!ref || !/wa\.me\//.test(url) || /Ref%3A|Ref:/.test(url)) return url;
    var tag = encodeURIComponent('\n(Ref: ' + ref + ')');
    return /[?&]text=/.test(url) ? url.replace(/([?&]text=[^&#]*)/, '$1' + tag) : url + (url.indexOf('?') < 0 ? '?' : '&') + 'text=' + encodeURIComponent('(Ref: ' + ref + ')');
  };
  if (ref) document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]'); if (a) a.href = window.pdTagWa(a.href);
  }, true);
})();

/* V4: IV drip filter chips + search + compare (up to 3). Runs on the page's own cards; typed text never leaves the browser. */
(function(){
  var es=(document.documentElement.lang||'').slice(0,2)==='es';
  var T=es?{s:'Buscar sueros',ph:'ej. hidratación, vuelo, energía',none:'Ningún suero coincide. Escríbenos por WhatsApp y te ayudamos a elegir.',cmp:'Comparar',title:'Comparar sueros',clear:'Limpiar',more:'Elige un suero más para comparar.',max:'Puedes comparar hasta 3 sueros.',price:'Precio a domicilio',clinic:'En clínica',best:'Se elige para',ing:'Ingredientes clave',note:'USD, impuestos incluidos. El equipo médico confirma que el suero es adecuado para ti.'}
    :{s:'Search drips',ph:'e.g. hydration, flight, energy',none:'No drips match. Message us on WhatsApp and we will help you choose.',cmp:'Compare',title:'Compare drips',clear:'Clear',more:'Pick one more drip to compare.',max:'You can compare up to 3 drips.',price:'Price at your door',clinic:'At the clinic',best:'Often chosen for',ing:'Key ingredients',note:'USD, tax included. Our medical team confirms that a drip suits you.'};
  var norm=function(x){return (x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')};
  var txt=function(c,sel){var e=c.querySelector(sel);return e?e.textContent.replace(/\s+/g,' ').trim():''};
  [].forEach.call(document.querySelectorAll('.iv-filter'),function(bar){
    var grid=bar.nextElementSibling; if(!grid) return;
    var cards=[].slice.call(grid.querySelectorAll('.iv[data-goal]')); if(!cards.length) return;
    var goal='all', q='', picked=[];
    var wrap=document.createElement('div'); wrap.className='iv-search';
    wrap.innerHTML='<label><span>'+T.s+'</span><input type="search" autocomplete="off" spellcheck="false" placeholder="'+T.ph+'"></label>';
    if(!bar.hasAttribute('data-nosearch')) bar.parentNode.insertBefore(wrap,bar);
    var sec=bar.parentNode, cnt=sec.querySelector('.iv-count [data-count]'), allB=sec.querySelector('.iv-count [data-all]'), cmpB=sec.querySelector('.iv-cmp-t');
    var W=es?{one:' suero',many:' sueros'}:{one:' IV',many:' IVs'};
    var none=document.createElement('p'); none.className='iv-none'; none.hidden=true; none.textContent=T.none;
    var panel=document.createElement('div'); panel.className='iv-cmp'; panel.hidden=true; panel.setAttribute('aria-live','polite');
    grid.parentNode.insertBefore(none,grid); grid.parentNode.insertBefore(panel,grid);
    var apply=function(){
      var terms=norm(q).split(/\s+/).filter(Boolean), shown=0;
      cards.forEach(function(c){
        var ok=(goal==='all'||(' '+c.getAttribute('data-goal')+' ').indexOf(' '+goal+' ')>=0)&&terms.every(function(t){return norm(c.textContent).indexOf(t)>=0});
        c.hidden=!ok; if(ok) shown++;
      });
      none.hidden=shown>0;
      if(cnt){var on=bar.querySelector('button[aria-pressed="true"]'), hint=on&&on.getAttribute('data-hint'); cnt.textContent=shown+(shown===1?W.one:W.many)+(goal!=='all'&&on?' · '+on.textContent:'')+(hint?'. '+hint:'')}
      if(allB) allB.hidden=goal==='all';
    };
    var setGoal=function(g){
      var b=bar.querySelector('button[data-f="'+g+'"]'); if(!b) return;
      goal=g; [].forEach.call(bar.querySelectorAll('button'),function(x){x.setAttribute('aria-pressed',String(x===b))}); apply();
    };
    if(allB) allB.addEventListener('click',function(){setGoal('all'); save(); ev('iv_filter',{need:'all'}); var f=bar.querySelector('button'); if(f) f.focus()});
    if(cmpB) cmpB.addEventListener('click',function(){
      var on=cmpB.getAttribute('aria-pressed')!=='true'; cmpB.setAttribute('aria-pressed',String(on)); grid.classList.toggle('cmp-on',on);
      if(!on){picked=[]; cards.forEach(function(c){var i=c.querySelector('.iv-cmp-c input'); if(i) i.checked=false}); render()}
    });
    var esc=function(x){var d=document.createElement('div');d.textContent=x;return d.innerHTML};
    var render=function(msg){
      if(!picked.length&&!msg){panel.hidden=true;return}
      panel.hidden=false;
      var h='<div class="iv-cmp-h"><b>'+T.title+'</b><button type="button" data-clear>'+T.clear+'</button></div>';
      if(msg) h+='<p class="iv-cmp-w" role="alert">'+msg+'</p>';
      if(picked.length===1) h+='<p>'+T.more+'</p>';
      if(picked.length>1){
        var row=function(lbl,f){return '<tr><th scope="row">'+lbl+'</th>'+picked.map(function(c){return '<td>'+esc(f(c))+'</td>'}).join('')+'</tr>'};
        h+='<div class="iv-cmp-t"><table><thead><tr><td></td>'+picked.map(function(c){return '<th scope="col">'+esc(txt(c,'h3'))+'</th>'}).join('')+'</tr></thead><tbody>'
          +row(T.price,function(c){var d=c.getAttribute('data-door');return d?'$'+d:txt(c,'.iv-price b')})
          +row(T.clinic,function(c){var k=c.getAttribute('data-clinic');if(k)return '$'+k;var m=txt(c,'.iv-clinic').match(/\$\s?\d+/);return m?m[0]:'—'})
          +row(T.best,function(c){return txt(c,'.iv-best').replace(/^[^:]+:\s*/,'')||txt(c,'.ivc-line')})
          +row(T.ing,function(c){return c.getAttribute('data-ing')||[].map.call(c.querySelectorAll('.iv-ing li'),function(l){return l.textContent.trim()}).join(', ')})
          +'</tbody></table></div><p class="iv-cmp-n">'+T.note+'</p>';
      }
      panel.innerHTML=h;
    };
    cards.forEach(function(c){
      var btns=c.querySelector('.iv-btns'); if(!btns) return;
      var l=document.createElement('label'); l.className='iv-cmp-c';
      l.innerHTML='<input type="checkbox"> '+T.cmp;
      btns.parentNode.insertBefore(l,btns.nextSibling);
      l.querySelector('input').addEventListener('change',function(e){
        var i=picked.indexOf(c);
        if(e.target.checked){ if(picked.length>=3){e.target.checked=false;render(T.max);return} picked.push(c) }
        else if(i>=0) picked.splice(i,1);
        render();
      });
    });
    panel.addEventListener('click',function(e){
      if(!e.target.closest('[data-clear]')) return;
      picked=[]; cards.forEach(function(c){var i=c.querySelector('.iv-cmp-c input'); if(i) i.checked=false}); render();
    });
    wrap.querySelector('input').addEventListener('input',function(e){q=e.target.value;apply()});
    bar.addEventListener('click',function(e){
      var b=e.target.closest&&e.target.closest('button'); if(!b) return;
      goal=b.getAttribute('data-f');
      [].forEach.call(bar.querySelectorAll('button'),function(x){x.setAttribute('aria-pressed',String(x===b))});
      apply(); save(); ev('iv_filter',{need:goal});
    });
    // The need and the place (hotel/villa or clinic) are kept for the tab, so coming back from a drip page or from
    // the booking shows the same list and prices. Only these two values are stored or sent to analytics.
    var KEY='pd-iv', where='door';
    var save=function(){try{sessionStorage.setItem(KEY,JSON.stringify({g:goal,w:where}))}catch(e){}};
    var ev=function(n,d){if(typeof window.gtag==='function') window.gtag('event',n,d)};
    var P=es?{door:'USD · hotel o villa',clinic:'USD · en la clínica',altC:'en nuestra clínica del centro',altD:'en tu hotel, villa o yate'}
      :{door:'USD · hotel or villa',clinic:'USD · at the clinic',altC:'at our downtown clinic',altD:'at your hotel, villa or yacht'};
    var place=bar.parentNode.querySelector('.iv-place');
    var setWhere=function(w){
      where=w==='clinic'?'clinic':'door';
      if(place)[].forEach.call(place.querySelectorAll('button'),function(x){x.setAttribute('aria-pressed',String(x.getAttribute('data-w')===where))});
      cards.forEach(function(c){
        var d=c.getAttribute('data-door'), k=c.getAttribute('data-clinic'); if(!d||!k) return;
        var b=c.querySelector('.iv-price b'), s=c.querySelector('.iv-price span'), o=c.querySelector('.iv-clinic'), a=c.querySelector('.iv-btns .b1');
        if(b) b.textContent='$'+(where==='clinic'?k:d);
        if(s) s.textContent=where==='clinic'?P.clinic:P.door;
        if(o) o.textContent=where==='clinic'?'$'+d+' '+P.altD:'$'+k+' '+P.altC;
        if(a){var u=a.getAttribute('href').replace('&where=clinic',''); a.setAttribute('href',where==='clinic'?u+'&where=clinic':u)}
      });
    };
    if(place) place.addEventListener('click',function(e){
      var b=e.target.closest&&e.target.closest('button'); if(!b) return;
      setWhere(b.getAttribute('data-w')); save(); ev('iv_place',{where:where}); if(typeof paint==='function') paint();
    });
    // Several guests: a stepper on every card and one summary with the estimated total. The booking page and the
    // server recompute it; NAD+ is listed apart because it is only requested (doctor's assessment first).
    var multiB=sec.querySelector('.iv-multi-t'), sum=sec.querySelector('.iv-sum'), qty={}, multiOn=false;
    var GP=+grid.getAttribute('data-gp')||119, GM=+grid.getAttribute('data-gm')||6;
    var M=es?{iv:' suero',ivs:' sueros',grp:'precio de grupo aplicado',more:function(n){return 'agrega '+n+' más en hotel o villa y cada uno baja a $'+GP},nad:function(n){return 'NAD+ ×'+n+' aparte, con valoración médica (no se cobra al reservar)'},add:'Agregar un ',rem:'Quitar un ',g:'Cantidad de '}
      :{iv:' IV',ivs:' IVs',grp:'group price applied',more:function(n){return 'add '+n+' more at a hotel or villa and each drops to $'+GP},nad:function(n){return 'NAD+ ×'+n+' apart, after the doctor’s assessment (not charged at booking)'},add:'Add one ',rem:'Remove one ',g:'Quantity of '};
    var paint=function(){
      if(!sum) return;
      var n=0,elig=0,rev=0,usd=0,ids=[];
      cards.forEach(function(c){var id=c.getAttribute('data-id'),q=qty[id]||0,o=c.querySelector('.iv-qty output'); if(o) o.textContent=q; if(!q) return; n+=q; ids.push(id+':'+q); if(c.hasAttribute('data-review')) rev+=q; else elig+=q});
      var grp=where==='door'&&elig>=GM;
      cards.forEach(function(c){var q=qty[c.getAttribute('data-id')]||0; if(q&&!c.hasAttribute('data-review')) usd+=q*(grp?GP:+c.getAttribute(where==='clinic'?'data-clinic':'data-door'))});
      sum.hidden=!(multiOn&&n>0); document.body.classList.toggle('iv-sum-on',!sum.hidden);
      var t=[]; if(elig) t.push(elig+(elig===1?M.iv:M.ivs)+' · $'+usd+' USD'); if(grp) t.push(M.grp); else if(where==='door'&&elig>=3&&elig<GM) t.push(M.more(GM-elig)); if(rev) t.push(M.nad(rev));
      sum.querySelector('[data-sum]').textContent=t.join(' · ');
      sum.querySelector('a').setAttribute('href',(es?'/es/reservar/':'/book/')+'?drips='+ids.join(',')+(where==='clinic'?'&where=clinic':''));
    };
    if(multiB&&sum){
      cards.forEach(function(c){
        var btns=c.querySelector('.iv-btns'), name=txt(c,'h3'); if(!btns) return;
        var d=document.createElement('div'); d.className='iv-qty'; d.setAttribute('role','group'); d.setAttribute('aria-label',M.g+name);
        d.innerHTML='<button type="button" data-q="-1" aria-label="'+M.rem+esc(name)+'">&minus;</button><output>0</output><button type="button" data-q="1" aria-label="'+M.add+esc(name)+'">+</button>';
        btns.parentNode.insertBefore(d,btns);
        d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button'); if(!b) return; var id=c.getAttribute('data-id'); qty[id]=Math.max(0,Math.min(30,(qty[id]||0)+(+b.getAttribute('data-q')))); paint()});
      });
      multiB.addEventListener('click',function(){
        multiOn=multiB.getAttribute('aria-pressed')!=='true'; multiB.setAttribute('aria-pressed',String(multiOn)); grid.classList.toggle('multi-on',multiOn);
        if(!multiOn) qty={}; paint(); ev('iv_multi',{on:multiOn?1:0});
      });
    }
    var init=null, need=null;
    try{init=JSON.parse(sessionStorage.getItem(KEY)||'null')}catch(e){}
    try{need=new URLSearchParams(location.search).get('need')}catch(e){}
    var g0=String(need||(init&&init.g)||'').replace(/[^a-z]/g,''), b0=g0&&g0!=='all'?bar.querySelector('button[data-f="'+g0+'"]'):null;
    if(b0){goal=g0;[].forEach.call(bar.querySelectorAll('button'),function(x){x.setAttribute('aria-pressed',String(x===b0))});apply()}
    if(place&&init&&init.w==='clinic') setWhere('clinic');
    if(need&&b0) save();
    if(!b0) apply();
    if(place) document.body.classList.add('iv-ui');
  });
})();

/* Price path: which page sends guests to a service page or to the booking. Only site paths and the preselected
   service travel to analytics, never anything the guest typed. */
(function () {
  var PRICE = /^\/(prices|iv-therapy-cabo-cost|doctor-house-call-cost-cabo)\//, BOOK = /^\/(book|es\/reservar)\//;
  document.addEventListener('click', function (e) {
    if (typeof window.gtag !== 'function' || !e.target.closest) return;
    var a = e.target.closest('a[href]'), u; if (!a) return;
    try { u = new URL(a.href); } catch (x) { return; }
    if (u.host !== location.host || u.pathname === location.pathname) return;
    if (BOOK.test(u.pathname)) {
      var q = u.searchParams, svc = q.get('group') ? 'group' : q.get('drip') ? 'iv' : (q.get('service') || 'none');
      window.gtag('event', 'book_link_click', { from_path: location.pathname, service: svc.replace(/[^a-z-]/g, '').slice(0, 20), drip: (q.get('drip') || 'none').replace(/[^a-z0-9-]/g, '').slice(0, 30), where: q.get('where') === 'clinic' ? 'clinic' : 'door' });
    } else if (PRICE.test(location.pathname)) {
      window.gtag('event', 'price_guide_click', { from_path: location.pathname, to_path: u.pathname.slice(0, 80) });
    }
  });
})();

/* Drip page: hotel/villa or clinic switch (price and booking link follow it, and it is shared with the catalog for the
   tab), and a bottom bar that shows only while the main booking button is off screen. */
(function () {
  var fx = document.querySelector('.fx[data-id]'); if (!fx) return;
  document.body.classList.add('iv-ui');
  var KEY = 'pd-iv', door = fx.getAttribute('data-door'), clinic = fx.getAttribute('data-clinic');
  var book = fx.querySelector('.fx-book'), price = fx.querySelector('.fx-price b'), bar = document.querySelector('.fx-bar');
  var barA = bar && bar.querySelector('a'), barP = bar && bar.querySelector('[data-fx-price]');
  var read = function () { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } };
  var set = function (w, keep) {
    w = w === 'clinic' ? 'clinic' : 'door';
    [].forEach.call(fx.querySelectorAll('.iv-place button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-w') === w)); });
    var p = '$' + (w === 'clinic' ? clinic : door), href = '/book/?drip=' + fx.getAttribute('data-id') + (w === 'clinic' ? '&where=clinic' : '');
    if (price) price.textContent = p;
    if (book) book.setAttribute('href', href);
    if (barA) barA.setAttribute('href', href);
    if (barP) barP.textContent = p + ' USD';
    if (keep) { try { var s = read(); s.w = w; if (!s.g) s.g = 'all'; sessionStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} if (typeof window.gtag === 'function') window.gtag('event', 'iv_place', { where: w }); }
  };
  fx.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.iv-place button'); if (b) set(b.getAttribute('data-w'), true); });
  if (read().w === 'clinic') set('clinic');
  if (bar && book && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { var off = !en[0].isIntersecting; bar.hidden = !off; document.body.classList.toggle('fx-bar-on', off); }).observe(book);
  }
})();
