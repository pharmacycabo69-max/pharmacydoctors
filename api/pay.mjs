import { retryPayment } from './_lib/booking.mjs';
import { returnOrigin } from './_lib/stripe.mjs';

// POST /api/pay  Pay again for a booking already emailed (the guest left Stripe before paying). Catalog prices only.
export async function POST(request) {
  const body = await request.json().catch(() => null);
  const r = await retryPayment(body, process.env, { origin: returnOrigin(request.url) });
  return Response.json(r.body, { status: r.status, headers: { 'Cache-Control': 'no-store' } });
}
