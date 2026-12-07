import { submitBooking } from './_lib/booking.mjs';
import { returnOrigin } from './_lib/stripe.mjs';

// POST /api/book  Emails the booking to the team (Resend) and, when it has fixed-price services and payments are on,
// returns the Stripe Checkout URL for 100 % of them plus the optional tip. If the email fails nothing is charged.
const json = (body, status) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: 'bad json' }, 400);
  if (body.hp) return json({ ok: true, ref: null, url: null }, 200); // honeypot: pretend success, send nothing
  const r = await submitBooking(body, process.env, { origin: returnOrigin(request.url) });
  return json(r.body, r.status);
}
