import { getCatalog } from './_lib/inventory.mjs';

// GET /api/catalog  The public pharmacy catalog (search terms; no prices, no prescription items).
// Static today; Supabase or the RMC feed once the owner sets their variables (see api/_lib/inventory.mjs).
export async function GET() {
  const c = await getCatalog(process.env);
  return Response.json(c, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' } });
}
