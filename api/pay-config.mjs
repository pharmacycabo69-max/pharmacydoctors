import { payConfig } from './_lib/booking.mjs';

// GET /api/pay-config  Whether payments are on, who charges and the cancellation policy (shown before paying).
export function GET() {
  return Response.json(payConfig(process.env), { headers: { 'Cache-Control': 'public, max-age=60' } });
}
