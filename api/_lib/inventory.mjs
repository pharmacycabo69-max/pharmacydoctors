/**
 * V8: one door for the pharmacy catalog, ready for Supabase and the RMC/Nadro feed, OFF until the owner connects them.
 *
 * - static (default): the 67 search terms in scripts/data/catalog.mjs. No prices, no stock.
 * - supabase: read-only REST on table `pharmacy_items` (schema in docs/v8/supabase-schema.sql), only when
 *   SUPABASE_URL and SUPABASE_ANON_KEY are set. Row Level Security must expose active, non-prescription rows only.
 * - rmc: the RMC/Nadro product feed, only when RMC_API_URL and RMC_API_KEY are set. Its exact format is not known yet:
 *   fromRmc() maps the fields we expect ({ sku, name, name_es, category, rx, available }) and drops anything else.
 *
 * Rules, whatever the source: prescription items never reach the public catalog; prices are never published here
 * (the team quotes each order); any error or slow answer falls back to the static list, so the site never breaks.
 * Nothing here writes, charges or stores patient data.
 */
import { CATS, ITEMS } from './catalog-data.mjs';   // written by scripts/v8-sales.mjs (scripts/ is not deployed)

const CAT_IDS = new Set(CATS.map((c) => c[0]));
const clip = (s, n) => String(s == null ? '' : s).replace(/[<>]/g, '').trim().slice(0, n);

export function provider(env = {}) {
  if (env.CATALOG_SOURCE === 'static') return 'static';
  if (env.SUPABASE_URL && env.SUPABASE_ANON_KEY) return 'supabase';
  if (env.RMC_API_URL && env.RMC_API_KEY) return 'rmc';
  return 'static';
}

export function staticItems() {
  return ITEMS.map(([c, en, es, al]) => ({ c, en, es, al, available: null }));
}

function clean(row) {
  const c = CAT_IDS.has(row.c) ? row.c : 'travel';
  const en = clip(row.en, 90), es = clip(row.es || row.en, 90);
  if (!en || row.rx) return null;
  return { c, en, es, al: clip(row.al, 160).toLowerCase(), available: typeof row.available === 'boolean' ? row.available : null };
}

export function fromSupabase(r) {
  return { c: r.category, en: r.name_en, es: r.name_es, al: Array.isArray(r.aliases) ? r.aliases.join(' ') : r.aliases, rx: r.rx_required === true, available: r.available };
}
export function fromRmc(r) {
  return { c: r.category, en: r.name, es: r.name_es, al: r.keywords || '', rx: r.rx === true || r.rx_required === true, available: r.available };
}

async function getJson(url, headers, fetchImpl, ms) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetchImpl(url, { headers, signal: ctl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally { clearTimeout(timer); }
}

/** { source, items, categories, fallback? }. Never throws. */
export async function getCatalog(env = {}, { fetchImpl = globalThis.fetch, timeoutMs = 2500 } = {}) {
  const src = provider(env);
  const categories = CATS.map(([id, en, es]) => ({ id, en, es }));
  if (src === 'static') return { source: 'static', items: staticItems(), categories };
  try {
    let rows;
    if (src === 'supabase') {
      const base = String(env.SUPABASE_URL).replace(/\/+$/, '');
      const url = `${base}/rest/v1/pharmacy_items?select=category,name_en,name_es,aliases,rx_required,available&active=eq.true&rx_required=eq.false&limit=1000`;
      rows = (await getJson(url, { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` }, fetchImpl, timeoutMs)).map(fromSupabase);
    } else {
      const base = String(env.RMC_API_URL).replace(/\/+$/, '');
      const data = await getJson(`${base}/products?public=1`, { Authorization: `Bearer ${env.RMC_API_KEY}` }, fetchImpl, timeoutMs);
      rows = (Array.isArray(data) ? data : data.items || []).map(fromRmc);
    }
    const items = rows.map(clean).filter(Boolean);
    if (!items.length) throw new Error('empty catalog');
    return { source: src, items, categories };
  } catch (e) {
    return { source: 'static', fallback: src, items: staticItems(), categories };
  }
}
