import { REF } from './catalog.mjs';
import { emailTeam } from './notify.mjs';
import { isSiteHost, stripeBase } from './stripe.mjs';

/**
 * What a verified Stripe event does: it emails the team. Nothing is stored. The email carries the folio, the type, the
 * amounts (service and tip apart) and the Stripe link, never personal data. The Stripe account may be shared with
 * other websites of the group, so only PharmacyDoctors payments are handled; the rest are ignored.
 * The same event twice sends one email (Resend idempotency with the event id, 24 h).
 */
export const WEBHOOK_EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed', 'charge.refunded'];

const usd = (cents) => `$${((cents || 0) / 100).toFixed(2)} USD`;
const TYPE_NAMES = { iv: 'Sueros IV', doctor: 'Consulta médica', video: 'Videoconsulta' };
const typeName = (t) => String(t || '').split('+').map((x) => TYPE_NAMES[x]).filter(Boolean).join(' + ') || '-';
const caboTime = (d) => d.toLocaleString('es-MX', { timeZone: 'America/Mazatlan', dateStyle: 'medium', timeStyle: 'short' });

function message(title, lines, ref) {
  return { subject: `PHARMACYDOCTORS — ${title}${ref ? ` · ${ref}` : ''}`, text: [`PHARMACYDOCTORS — ${title}`, '', ...lines].join('\n') };
}

function hostOf(url) {
  try {
    return new URL(url || '').hostname.toLowerCase();
  } catch {
    return '';
  }
}

/** True when a Checkout session belongs to this website. */
export function isOurs(session) {
  const m = session.metadata || {};
  if (m.site === 'pharmacydoctors' && REF.test(m.ref || '')) return true;
  return isSiteHost(hostOf(session.success_url)) && REF.test(session.client_reference_id || '');
}

/** The folio of a refunded charge: from the charge, or from its PaymentIntent (charges do not always carry it). */
async function refundRef(charge, env, fetchImpl) {
  const m = charge.metadata || {};
  if (m.site === 'pharmacydoctors' && REF.test(m.ref || '')) return m.ref;
  const pi = typeof charge.payment_intent === 'string' ? charge.payment_intent : '';
  if (!/^pi_[A-Za-z0-9]+$/.test(pi) || !env.STRIPE_SECRET_KEY) return '';
  try {
    const r = await fetchImpl(`${stripeBase(env)}/v1/payment_intents/${pi}`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } });
    if (!r.ok) return '';
    const p = await r.json();
    const pm = p.metadata || {};
    return pm.site === 'pharmacydoctors' && REF.test(pm.ref || '') ? pm.ref : '';
  } catch {
    return '';
  }
}

export async function handleStripeEvent(event, env, fetchImpl = fetch, now = new Date()) {
  const o = (event.data && event.data.object) || {};
  const at = `Fecha y hora: ${caboTime(event.created ? new Date(event.created * 1000) : now)}`;
  const key = `pd-stripe-${event.id || o.id || ''}`;
  const stripe = `Stripe: https://dashboard.stripe.com/payments/${o.payment_intent || ''}`;
  const send = async (m, result) => ((await emailTeam(m, key, env, fetchImpl)) ? { ok: true, result } : { ok: false, result: 'email failed' });

  if (event.type === 'charge.refunded') {
    const ref = await refundRef(o, env, fetchImpl);
    if (!ref) return { ok: true, result: 'ignored: refund of another site' };
    return send(message('REEMBOLSO', [`Folio: ${ref}`, `Reembolsado: ${usd(o.amount_refunded)} de ${usd(o.amount)}`, at, stripe, 'Acción requerida: Confirmar con el cliente'], ref), 'refund emailed');
  }

  const paid = event.type === 'checkout.session.async_payment_succeeded' || (event.type === 'checkout.session.completed' && o.payment_status === 'paid');
  const failed = event.type === 'checkout.session.async_payment_failed';
  if (!paid && !failed) return { ok: true, result: `ignored: ${event.type}` };
  if (!isOurs(o)) return { ok: true, result: 'ignored: payment of another site' };

  const m = o.metadata || {};
  const ref = REF.test(m.ref || '') ? m.ref : o.client_reference_id;
  if (failed) {
    return send(message('PAGO NO COMPLETADO', [`Folio: ${ref}`, `Importe: ${usd(o.amount_total)}`, at, stripe, 'Acción requerida: Contactar al cliente (la reserva llegó antes por correo)'], ref), 'failure emailed');
  }
  const tip = Math.round(Number(m.tip_usd || 0) * 100) || 0;
  return send(
    message('NUEVO PAGO', [
      `Folio: ${ref}`,
      `Servicio: ${typeName(m.type)}`,
      `Servicio cobrado: ${usd((o.amount_total || 0) - tip)}`,
      `Propina: ${usd(tip)}`,
      `Total cobrado: ${usd(o.amount_total)}`,
      at,
      stripe,
      'Acción requerida: Coordinar la atención (los datos de la reserva llegaron en el correo con el mismo folio)',
    ], ref),
    'payment emailed',
  );
}
