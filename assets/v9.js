/* V9 measurement (2026-12-26). Sends only a category and a source host: never symptoms, medicines, names or contact data. */
(function () {
  'use strict';
  function ev(name, data) { try { if (typeof window.gtag === 'function') window.gtag('event', name, data || {}); } catch (e) {} }
  function once(key) { try { if (sessionStorage.getItem(key)) return false; sessionStorage.setItem(key, '1'); } catch (e) {} return true; }

  // Visits referred by AI assistants or by cabowalkinclinic.com (once per session).
  var AI = [
    [/(^|\.)chatgpt\.com$|(^|\.)chat\.openai\.com$/, 'chatgpt'],
    [/(^|\.)perplexity\.ai$/, 'perplexity'],
    [/(^|\.)gemini\.google\.com$/, 'gemini'],
    [/(^|\.)copilot\.microsoft\.com$/, 'copilot'],
    [/(^|\.)claude\.ai$/, 'claude'],
    [/(^|\.)you\.com$/, 'you'],
  ];
  var host = '';
  try { host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ''; } catch (e) {}
  var src = '';
  try { src = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase().slice(0, 40); } catch (e) {}
  for (var i = 0; i < AI.length; i++) {
    if (AI[i][0].test(host) || src === AI[i][1] || (AI[i][1] === 'chatgpt' && src === 'chatgpt.com')) {
      if (once('pd9-ai')) ev('ai_referral', { ai_source: AI[i][1] });
      break;
    }
  }
  if (/(^|\.)cabowalkinclinic\.com$/.test(host) || src === 'cabowalkinclinic') {
    if (once('pd9-cwc')) ev('clinic_referral', { referral_source: 'cabowalkinclinic' });
  }

  // Clicks in the Cabo Walk-In Clinic module: book, directions or the clinic's site.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-pd9]') : null;
    if (a) ev('clinic_module_click', { target: a.getAttribute('data-pd9'), page: location.pathname });
  }, true);
})();
