/**
 * PharmacyDoctors catalog and payment rules (RMC Pharmacy model, owner 2026-12-07).
 *
 * - Services with a published fixed price are paid 100 % when booking, plus an optional tip (none preselected: the guest may add 10, 15, 20 % or an amount).
 * - Amounts are always computed here, from this catalog. The browser only sends ids and quantities.
 * - NAD+ is requested online and charged only after the doctor's assessment (owner, 2026-12-10).
 * - Never charged online: video consultation (telemedicine is restricted by Stripe in Mexico), aesthetics (evaluation
 *   first), pharmacy, private nurse and imaging (variable price, quoted by the team). They are emailed as requests.
 * - Live charges stay blocked until the owner approves the cancellation policy and the merchant notice (who charges and
 *   their address, shown before paying). A test key (sk_test_/rk_test_) runs the whole flow without real money.
 *
 * Keep prices in sync with assets/booking.js and /prices/.
 */

/** IV drips: price at the guest's location (door) and at the downtown clinic, USD, tax included. */
export const DRIPS = {
  'rapid-hydration': { door: 159, clinic: 129 },
  'hangover-rescue': { door: 159, clinic: 129 },
  'myers-cocktail': { door: 159, clinic: 129 },
  'immunity-armor': { door: 159, clinic: 129 },
  'energy-b12': { door: 159, clinic: 129 },
  'performance-recovery': { door: 159, clinic: 129 },
  'beauty-glow': { door: 159, clinic: 129 },
  // review: requested online, charged only after the doctor's assessment (owner, 2026-12-10).
  'nad-plus': { door: 279, clinic: 279, noGroup: true, review: true },
};
export const GROUP_MIN = 6;
export const GROUP_PRICE = 119;
export const DOCTOR = { door: 189, clinic: 99 };
export const VIDEO = 59;
export const MAX_QTY = 30;

/**
 * Video consultation: NOT charged online on any site (owner, 2026-12-07, after weighing that Stripe lists
 * telemedicine as restricted in Mexico). It is booked as a request (team email + WhatsApp).
 */
export const CHARGE_VIDEO = false;

/**
 * Items that are booked but not charged online yet (emailed to the team in the same booking). Aesthetics, pharmacy,
 * nurse and imaging have variable prices; they will be charged once the team can set the price (quote → pay link) or
 * the availability engine and its database provide it.
 */
export const NOT_CHARGED = ['pharmacy', 'nurse', 'aesthetics', 'imaging', ...(CHARGE_VIDEO ? [] : ['video'])];

/**
 * Cancellation policy shown before paying. Mirrors /refund-policy/ (effective 2026-11-25).
 * Approved by the owner on 2026-12-07 in the project thread ("si", keep it as published).
 */
export const CANCELLATION_POLICY = {
  approved: true,
  version: '2026-12-07',
  en: [
    'The service is paid in full when you book. The tip is optional.',
    'If we cannot attend you, we refund 100 %.',
    'Cancel 24 hours or more before your appointment: 100 % refund.',
    'Cancellations less than 24 hours before are reviewed case by case by our team.',
  ],
  es: [
    'El servicio se paga completo al reservar. La propina es opcional.',
    'Si no podemos atenderte, te reembolsamos el 100 %.',
    'Si cancelas con 24 horas o más de anticipación: reembolso del 100 %.',
    'Las cancelaciones con menos de 24 horas las revisa nuestro equipo caso por caso.',
  ],
};

/**
 * Who charges and their address, shown before paying (Mexican consumer law, LFPC art. 76 BIS). Owner, 2026-12-07:
 * trade name and the clinic address already published on the site; no personal name or tax data on the site.
 * MERCHANT_NOTICE in the environment overrides it. Empty = live charges blocked.
 */
export const MERCHANT_NOTICE = 'PharmacyDoctors, Francisco I. Madero, Centro, C.P. 23450, Cabo San Lucas, B.C.S., Mexico';
export const merchantNotice = (env) => (env.MERCHANT_NOTICE || MERCHANT_NOTICE).trim();

/** "test", "live" or null (payments off: bookings are only emailed). */
export function payMode(env) {
  const key = env.STRIPE_SECRET_KEY || '';
  if (/^(sk|rk)_test_/.test(key)) return 'test';
  if (/^(sk|rk)_live_/.test(key) && CANCELLATION_POLICY.approved && merchantNotice(env)) return 'live';
  return null;
}

const int = (v, max = MAX_QTY) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0;
};

/**
 * Chargeable lines of a cart, priced from the catalog.
 * cart = { where: 'door'|'clinic', drips: { [id]: qty }, doctor: bool, video: bool }
 * Returns { lines: [{ id, label, qty, unitCents }], totalCents, group, review }.
 * review = drips that need the doctor's assessment first: listed for the team, never in lines or in the total.
 */
export function priceCart(cart) {
  const c = cart && typeof cart === 'object' ? cart : {};
  const where = c.where === 'clinic' ? 'clinic' : 'door';
  const drips = c.drips && typeof c.drips === 'object' ? c.drips : {};
  const qty = {};
  let groupCount = 0;
  for (const id of Object.keys(DRIPS)) {
    const q = int(drips[id]);
    if (!q) continue;
    qty[id] = q;
    if (!DRIPS[id].noGroup) groupCount += q;
  }
  const group = where === 'door' && groupCount >= GROUP_MIN;
  const lines = [], review = [];
  for (const [id, q] of Object.entries(qty)) {
    const d = DRIPS[id];
    if (d.review) { review.push({ id, qty: q, unitCents: d[where] * 100 }); continue; }
    const unit = group && !d.noGroup ? GROUP_PRICE : d[where];
    lines.push({ id, label: 'iv', qty: q, unitCents: unit * 100 });
  }
  if (c.doctor === true) lines.push({ id: `doctor-${where}`, label: 'doctor', qty: 1, unitCents: DOCTOR[where] * 100 });
  if (c.video === true && CHARGE_VIDEO) lines.push({ id: 'video', label: 'video', qty: 1, unitCents: VIDEO * 100 });
  const totalCents = lines.reduce((s, l) => s + l.unitCents * l.qty, 0);
  return { where, lines, totalCents, group, review };
}

export const TIP_PCTS = [0, 10, 15, 20];
export const DEFAULT_TIP_PCT = 0;

/** Tip in cents: a listed percent of the price, or "other" with tipUsd capped at the price. */
export function tipCents(priceCents, tip, tipUsd) {
  if (tip === 'other') {
    const usd = Number(String(tipUsd ?? '').replace(',', '.'));
    if (!Number.isFinite(usd) || usd <= 0) return 0;
    return Math.min(Math.round(usd * 100), priceCents);
  }
  const pct = Number(tip);
  if (!TIP_PCTS.includes(pct)) return 0;
  return Math.round((priceCents * pct) / 100);
}

/** Booking folio: PD-YYMMDD-XXXXXX. */
export const REF = /^PD-\d{6}-[0-9A-HJKMNP-TV-Z]{6}$/;
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function newRef(now = new Date()) {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const d = now.toISOString().slice(2, 10).replace(/-/g, '');
  return `PD-${d}-${Array.from(bytes, (b) => ALPHABET[b % 32]).join('')}`;
}

/**
 * Folio of a booking. The browser may propose one (so a retry after a lost answer keeps the same folio); it is used only
 * when it has the right format and is dated within two days. Otherwise a new one is made.
 */
export function bookingRef(proposed, now = new Date()) {
  const p = typeof proposed === 'string' ? proposed : '';
  if (REF.test(p)) {
    const d = Date.parse(`20${p.slice(3, 5)}-${p.slice(5, 7)}-${p.slice(7, 9)}T12:00:00Z`);
    if (Number.isFinite(d) && Math.abs(now.getTime() - d) < 2 * 864e5) return p;
  }
  return newRef(now);
}

export const SITE = 'https://www.pharmacydoctors.com';
export const SITE_HOSTS = new Set(['www.pharmacydoctors.com', 'pharmacydoctors.com']);
export const bookPath = (lang) => (lang === 'es' ? '/es/reservar/' : '/book/');
