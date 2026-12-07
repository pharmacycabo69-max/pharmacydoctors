/** Team email through Resend. Nothing personal is ever logged. */

const SANDBOX_SENDER = 'PharmacyDoctors <onboarding@resend.dev>';
/** Already public on the site (contact page). NOTIFY_EMAIL overrides it (comma separated). */
const DEFAULT_TO = 'cmccompanydental@gmail.com';

export const canEmailTeam = (env) => Boolean(env.RESEND_API_KEY);

/** Senders in order: NOTIFY_FROM, then Resend's test sender (delivers only to the Resend account owner). */
export function senders(env) {
  return [...new Set([env.NOTIFY_FROM, SANDBOX_SENDER].map((s) => (s || '').trim()).filter(Boolean))];
}

const recipients = (env) => (env.NOTIFY_EMAIL || DEFAULT_TO).split(',').map((s) => s.trim()).filter(Boolean);
const scrub = (s) => String(s || '').replace(/[^\s<>()'"]+@[^\s<>()'"]+/g, '[email]').slice(0, 200);

/**
 * Sends one email to the team. True only when Resend accepted it: a booking is never charged, nor shown as
 * received, unless this is true. `idempotencyKey` makes Resend drop repeats for 24 h.
 */
export async function emailTeam({ subject, text, replyTo }, idempotencyKey, env, fetchImpl = fetch) {
  if (!canEmailTeam(env)) return false;
  const base = env.RESEND_API_BASE && !env.VERCEL ? env.RESEND_API_BASE : 'https://api.resend.com';
  const send = (from, key) =>
    fetchImpl(`${base}/emails`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': key.slice(0, 256) },
      body: JSON.stringify({ from, to: recipients(env), subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
  try {
    for (const [i, from] of senders(env).entries()) {
      const key = i ? `${idempotencyKey.slice(0, 250)}-s${i}` : idempotencyKey;
      let r = await send(from, key);
      if (r.status === 429) {
        await new Promise((ok) => setTimeout(ok, 1100));
        r = await send(from, key);
      }
      if (r.ok) return true;
      const body = await r.json().catch(() => null);
      console.error(`team email failed ${r.status}: ${scrub(body && body.message)}`);
      if (r.status !== 403 && r.status !== 422) return false;
    }
    return false;
  } catch {
    console.error('team email failed: network');
    return false;
  }
}
