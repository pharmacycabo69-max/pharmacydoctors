import { createHmac, timingSafeEqual } from 'node:crypto';
import { REF, SITE, SITE_HOSTS, bookPath } from './catalog.mjs';

/** Stripe API base. Only local tests (never on Vercel) may point it at a mock on this machine. */
export const stripeBase = (env) =>
  env.STRIPE_API_BASE && !env.VERCEL && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(env.STRIPE_API_BASE) ? env.STRIPE_API_BASE : 'https://api.stripe.com';

/** PharmacyDoctors websites, including its Vercel previews. */
export const isSiteHost = (host) => SITE_HOSTS.has(host) || /^pharmacydoctors[a-z0-9-]*\.vercel\.app$/.test(host);

/** Where the customer returns: the site that opened the payment if it is ours, otherwise the production site. */
export function returnOrigin(requestUrl) {
  try {
    const u = new URL(requestUrl);
    if (isSiteHost(u.hostname)) return u.origin;
  } catch {}
  return SITE;
}

/**
 * Stripe Checkout form body. Stripe receives only the folio, the generic type of service and the amounts: no name,
 * phone, address, symptoms or treatment. The tip is a separate line.
 */
export function checkoutParams({ ref, lang, priced, tipC, origin = SITE }) {
  const es = lang === 'es';
  const page = `${origin}${bookPath(lang)}`;
  const types = [...new Set(priced.lines.map((l) => l.label))].join('+');
  const p = new URLSearchParams({
    mode: 'payment',
    locale: es ? 'es' : 'en',
    success_url: `${page}?paid=1&sid={CHECKOUT_SESSION_ID}`,
    cancel_url: `${page}?cancelled=1&ref=${ref}`,
    client_reference_id: ref,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(priced.totalCents),
    'line_items[0][price_data][product_data][name]': es ? `Reserva de servicio de salud ${ref}` : `Health service booking ${ref}`,
    'metadata[kind]': 'service_payment',
    'metadata[site]': 'pharmacydoctors',
    'metadata[ref]': ref,
    'metadata[type]': types,
    'metadata[group]': priced.group ? '1' : '0',
    'metadata[price_usd]': (priced.totalCents / 100).toFixed(2),
    'metadata[tip_usd]': (tipC / 100).toFixed(2),
    'payment_intent_data[metadata][ref]': ref,
    'payment_intent_data[metadata][site]': 'pharmacydoctors',
    'payment_intent_data[description]': `PharmacyDoctors health service booking ${ref}`,
  });
  if (tipC > 0) {
    p.set('line_items[1][quantity]', '1');
    p.set('line_items[1][price_data][currency]', 'usd');
    p.set('line_items[1][price_data][unit_amount]', String(tipC));
    p.set('line_items[1][price_data][product_data][name]', es ? 'Propina para el equipo (opcional)' : 'Tip for the care team (optional)');
  }
  return p;
}

/** Creates a Checkout session. The idempotency key makes a repeated request return the same session (no double charge). */
export async function createCheckout(params, env, fetchImpl = fetch, idempotencyKey = '') {
  const open = (key) =>
    fetchImpl(`${stripeBase(env)}/v1/checkout/sessions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded', ...(key ? { 'Idempotency-Key': key } : {}) },
      body: params,
    });
  try {
    let r = await open(idempotencyKey);
    // Stripe also remembers a 5xx under the key, so a later attempt needs another one.
    if (r.status >= 500 && idempotencyKey) r = await open(`${idempotencyKey}-r`);
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.url) {
      console.error('stripe session failed', r.status, data.error && data.error.type);
      return null;
    }
    return data.url;
  } catch {
    console.error('stripe session failed: network');
    return null;
  }
}

/** Generic service of a paid session for analytics: iv, iv_group, doctor, doctor+iv. Nothing about the treatment. */
function paidService(m) {
  const types = String(m.type || '').split('+');
  const iv = types.includes('iv') ? (m.group === '1' ? 'iv_group' : 'iv') : '';
  return [types.includes('doctor') && 'doctor', iv, types.includes('video') && 'video'].filter(Boolean).join('+') || 'other';
}

/** Asks Stripe whether a Checkout session of this site was really paid (for the return page). */
export async function paymentStatus(sessionId, env, fetchImpl = fetch) {
  if (typeof sessionId !== 'string' || !/^cs_(test|live)_[A-Za-z0-9]{10,}$/.test(sessionId)) return { status: 400, body: { paid: false } };
  if (!env.STRIPE_SECRET_KEY) return { status: 503, body: { paid: false } };
  try {
    const r = await fetchImpl(`${stripeBase(env)}/v1/checkout/sessions/${sessionId}`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } });
    if (!r.ok) return { status: 502, body: { paid: false } };
    const s = await r.json();
    const m = s.metadata || {};
    const paid = s.payment_status === 'paid' && m.kind === 'service_payment' && m.site === 'pharmacydoctors' && REF.test(m.ref || '');
    return { status: 200, body: paid ? { paid, ref: m.ref, amount: (s.amount_total || 0) / 100, service: paidService(m) } : { paid: false } };
  } catch {
    return { status: 502, body: { paid: false } };
  }
}

const TOLERANCE_SECONDS = 300;

/** Verifies a Stripe-Signature header ("t=<ts>,v1=<hmac>") against the raw body. */
export function verifyStripeSignature(raw, header, secret, now = Date.now() / 1000) {
  if (!header || !secret) return false;
  const pairs = header.split(',').map((p) => p.trim().split('='));
  const t = (pairs.find((p) => p[0] === 't') || [])[1];
  const sigs = pairs.filter((p) => p[0] === 'v1').map((p) => p[1] || '');
  if (!t || !sigs.length || Math.abs(now - Number(t)) > TOLERANCE_SECONDS) return false;
  const expected = Buffer.from(createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex'));
  return sigs.some((s) => {
    const b = Buffer.from(s);
    return b.length === expected.length && timingSafeEqual(expected, b);
  });
}
