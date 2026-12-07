import { canEmailTeam } from './_lib/notify.mjs';
import { handleStripeEvent } from './_lib/events.mjs';
import { verifyStripeSignature } from './_lib/stripe.mjs';

// POST /api/stripe-webhook/  Stripe calls this for payments, failed payments and refunds. It verifies the signature
// and emails the team. If the email fails it answers 500 so Stripe retries (up to three days).
// Register it in Stripe as https://www.pharmacydoctors.com/api/stripe-webhook/ (with www and the final slash:
// Stripe does not follow redirects). Events: checkout.session.completed, checkout.session.async_payment_succeeded,
// checkout.session.async_payment_failed, charge.refunded.
export async function POST(request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !canEmailTeam(process.env)) {
    console.error('Webhook not configured: set STRIPE_WEBHOOK_SECRET and RESEND_API_KEY');
    return new Response('Webhook not configured', { status: 500 });
  }
  const raw = await request.text();
  if (!verifyStripeSignature(raw, request.headers.get('stripe-signature'), secret)) return new Response('Invalid signature', { status: 400 });
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response('Bad JSON', { status: 400 });
  }
  const outcome = await handleStripeEvent(event, process.env);
  console.log('stripe event', event.type, outcome.result);
  return new Response(outcome.result, { status: outcome.ok ? 200 : 500 });
}
