import { paymentStatus } from './_lib/stripe.mjs';

// GET /api/pay-status?sid=cs_...  Asks Stripe whether the session was really paid (for the return page).
export async function GET(request) {
  const sid = new URL(request.url).searchParams.get('sid');
  const r = await paymentStatus(sid, process.env);
  return Response.json(r.body, { status: r.status, headers: { 'Cache-Control': 'no-store' } });
}
