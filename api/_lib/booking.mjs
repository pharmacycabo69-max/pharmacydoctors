import { createHash } from 'node:crypto';
import { CANCELLATION_POLICY, CHARGE_VIDEO, DEFAULT_TIP_PCT, REF, TIP_PCTS, bookingRef, merchantNotice, payMode, priceCart, tipCents } from './catalog.mjs';
import { emailTeam } from './notify.mjs';
import { checkoutParams, createCheckout } from './stripe.mjs';

/**
 * Booking with direct payment (RMC model):
 *  1. The full booking is emailed to the team (Resend). If that email is not accepted, nothing is charged.
 *  2. If the cart has fixed-price services and payments are on, the guest goes straight to Stripe Checkout for 100 %
 *     of those services plus the optional tip. Amounts come only from the catalog.
 *  3. Items never charged online (video, aesthetics, pharmacy, nurse, imaging) travel in the same email as a request.
 */

const str = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const txt = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const AES = ['lips', 'botox', 'rejuvenation', 'brightening'];
const digest = (v) => createHash('sha256').update(v).digest('hex').slice(0, 24);
const money = (cents) => `$${(cents / 100).toFixed(2)} USD`;
const DRIP_NAMES = { 'rapid-hydration': 'Rapid Hydration', 'hangover-rescue': 'Hangover Rescue', 'myers-cocktail': 'Myers Cocktail', 'immunity-armor': 'Immunity Armor', 'energy-b12': 'Energy & B12', 'performance-recovery': 'Performance & Recovery', 'beauty-glow': 'Beauty Glow', 'nad-plus': 'NAD+' };

/** Validates the browser's booking. Returns { ok, booking } or { ok: false, error, field }. */
export function parseBooking(raw) {
  const b = raw && typeof raw === 'object' ? raw : {};
  const lang = b.lang === 'es' ? 'es' : 'en';
  const where = b.where === 'clinic' ? 'clinic' : 'door';
  const booking = {
    lang,
    where,
    cart: { where, drips: b.drips && typeof b.drips === 'object' ? b.drips : {}, doctor: b.doctor === true, video: b.video === true },
    video: b.video === true,
    pharmacy: b.pharmacy === true,
    pharmacyList: txt(b.pharmacyList, 1000),
    nurse: b.nurse === true,
    aesthetics: Array.isArray(b.aesthetics) ? b.aesthetics.filter((a) => AES.includes(a)) : [],
    imaging: b.imaging === true,
    guests: Math.min(Math.max(Math.floor(Number(b.guests)) || 0, 0), 60),
    date: str(b.date, 40),
    time: str(b.time, 60),
    name: str(b.name, 120),
    phone: str(b.phone, 40),
    email: str(b.email, 160),
    area: str(b.area, 120),
    address: str(b.address, 300),
    notes: txt(b.notes, 2000),
    tip: b.tip,
    tipUsd: b.tipUsd,
    referrer: str(b.referrer, 60),
    page: str(b.page, 300),
  };
  if (booking.name.length < 2) return { ok: false, error: 'name required', field: 'name' };
  if (!/^\S+@\S+\.\S+$/.test(booking.email)) return { ok: false, error: 'valid email required', field: 'email' };
  if (booking.phone.replace(/\D/g, '').length < 8) return { ok: false, error: 'valid phone required', field: 'phone' };
  const priced = priceCart(booking.cart);
  // A video call needs no address; a pharmacy delivery always does, even next to a clinic appointment.
  booking.videoOnly = booking.video && !booking.cart.doctor && !Object.values(booking.cart.drips).some((q) => Number(q) > 0) && !booking.pharmacy && !booking.nurse && !booking.imaging && !booking.aesthetics.length;
  if (((where === 'door' && !booking.videoOnly) || booking.pharmacy) && (!booking.area || !booking.address)) return { ok: false, error: 'address required', field: 'address' };
  if (!booking.date || !booking.time) return { ok: false, error: 'date and time required', field: 'date' };
  // La Paz, Costa Palmas and the East Cape (owner, 2026-12-11): pharmacy (manual quote), IV therapy at the Los Cabos
  // prices and video. La Ribera / East Cape is charged only after the team confirms coverage. No doctor house calls.
  booking.regional = REGIONAL_AREA.test(booking.area);
  booking.coverageFirst = COVERAGE_FIRST.test(booking.area);
  if (booking.regional && (booking.nurse || booking.imaging || booking.aesthetics.length || booking.cart.doctor === true)) return { ok: false, error: 'only pharmacy, IV therapy and video in this area', field: 'area' };
  const requested = priced.review.length || booking.video || booking.pharmacy || booking.nurse || booking.aesthetics.length || booking.imaging;
  if (!priced.lines.length && !requested) return { ok: false, error: 'choose a service', field: 'items' };
  return { ok: true, booking, priced };
}

export const REGIONAL_AREA = /La Paz|Costa Palmas|La Ribera|East Cape|Cabo del Este/i;
export const COVERAGE_FIRST = /La Ribera|East Cape|Cabo del Este/i;

/** The team email: everything the team needs to attend the booking. Goes only to the team, never to Stripe. */
export function teamEmail(ref, bk, priced, charging, tipC) {
  const lines = priced.lines.map((l) => {
    if (l.label === 'video') return `• Videoconsulta — ${money(l.unitCents)}`;
    const name = l.label === 'doctor' ? `Consulta médica (${bk.where === 'door' ? 'a domicilio' : 'en clínica'})` : `${DRIP_NAMES[l.id]} IV × ${l.qty}`;
    return `• ${name} — ${money(l.unitCents * l.qty)}${priced.group && l.label === 'iv' && l.id !== 'nad-plus' ? ' (precio de grupo)' : ''}`;
  });
  const requests = [
    ...priced.review.map((r) => `• ${DRIP_NAMES[r.id]} IV × ${r.qty} (${money(r.unitCents)} c/u) — VALORACIÓN MÉDICA PRIMERO; no se cobró en línea`),
    bk.video && !CHARGE_VIDEO && '• Videoconsulta ($59) — no se cobra en línea',
    bk.pharmacy && `• Farmacia a domicilio — cotizar${bk.pharmacyList ? `: ${bk.pharmacyList}` : ''}`,
    bk.nurse && '• Enfermera privada — cotizar',
    ...bk.aesthetics.map((a) => `• Valoración estética: ${a} — valoración primero`),
    bk.imaging && '• Rayos X portátil — confirmar viabilidad y cotizar',
  ].filter(Boolean);
  const pay = charging
    ? `PAGO: el cliente fue enviado a Stripe por ${money(priced.totalCents + tipC)} (servicio ${money(priced.totalCents)} + propina ${money(tipC)}). Llegará otro correo "NUEVO PAGO" cuando se cobre.`
    : priced.lines.length
      ? 'PAGO: no se cobró en línea (pagos desactivados). Enviar enlace de pago o cobrar en la visita.'
      : 'PAGO: nada que cobrar en línea; cotizar y confirmar.';
  const pharmacyOnly = bk.pharmacy && !priced.lines.length && !bk.video && !bk.nurse && !bk.aesthetics.length && !bk.imaging;
  const subject = `PharmacyDoctors · ${charging ? 'Reserva con pago' : pharmacyOnly ? 'Pedido de farmacia' : 'Nueva solicitud'} ${ref} — ${bk.date} ${bk.time}`;
  const text = [
    `Folio: ${ref}`,
    `Dónde: ${bk.videoOnly ? 'Videoconsulta (en línea)' : bk.where === 'door' ? `${bk.area} — ${bk.address}` : 'Clínica del centro'}`,
    ...(bk.pharmacy && bk.where === 'clinic' ? [`Entrega de farmacia: ${bk.area} — ${bk.address}`] : []),
    ...(bk.regional ? [`ZONA REGIONAL: sueros al precio de Los Cabos; farmacia con cotización manual (sin envío gratis ni tiempos de Los Cabos).${bk.coverageFirst ? ' COBERTURA POR CONFIRMAR: no se cobró en línea; cobrar después de confirmar.' : ''}`] : []),
    `Horario preferido (hora de Cabo, SIN confirmar): ${bk.date} · ${bk.time}`,
    ...(bk.guests ? [`Personas en el grupo: ${bk.guests}`] : []),
    '',
    ...(lines.length ? ['Servicios con precio:', ...lines, `Subtotal: ${money(priced.totalCents)} (IVA incl.)`, ''] : []),
    ...(requests.length ? ['Solicitudes sin cobro en línea:', ...requests, ''] : []),
    pay,
    '',
    `Nombre: ${bk.name}`,
    `Teléfono: ${bk.phone}`,
    `Correo: ${bk.email}`,
    `Notas: ${bk.notes || '-'}`,
    `Idioma: ${bk.lang === 'es' ? 'Español' : 'Inglés'}`,
    `Referido por: ${bk.referrer || '-'}`,
    `Página: ${bk.page || '-'}`,
  ].join('\n');
  return { subject, text, replyTo: bk.email };
}

/** POST /api/book */
export async function submitBooking(raw, env, { fetchImpl = fetch, origin, now = new Date() } = {}) {
  const parsed = parseBooking(raw);
  if (!parsed.ok) return { status: 400, body: { error: parsed.error, field: parsed.field } };
  const { booking: bk, priced } = parsed;
  const ref = bookingRef(raw && raw.ref, now);
  const charging = Boolean(payMode(env)) && priced.totalCents > 0 && !bk.coverageFirst;
  const tipC = charging ? tipCents(priced.totalCents, bk.tip, bk.tipUsd) : 0;
  // Same folio + same content = same key: a retry or double tap sends the team one email and opens one checkout.
  const mail = teamEmail(ref, bk, priced, charging, tipC);
  const sent = await emailTeam(mail, `pd-book-${ref}-${digest(mail.text)}`, env, fetchImpl);
  if (!sent) return { status: 502, body: { error: 'notify failed' } };
  if (!charging) return { status: 200, body: { ok: true, ref, url: null } };
  const params = checkoutParams({ ref, lang: bk.lang, priced, tipC, origin });
  const url = await createCheckout(params, env, fetchImpl, `pd-${ref}-${digest(params.toString())}`);
  return { status: 200, body: { ok: true, ref, url, payError: !url } };
}

/** POST /api/pay: pay again for a booking already emailed (after leaving Stripe). Recomputes from the catalog. */
export async function retryPayment(raw, env, { fetchImpl = fetch, origin } = {}) {
  const b = raw && typeof raw === 'object' ? raw : {};
  const ref = String(b.ref || '').toUpperCase();
  if (!REF.test(ref)) return { status: 400, body: { error: 'invalid folio' } };
  if (!payMode(env)) return { status: 503, body: { error: 'payments unavailable' } };
  const lang = b.lang === 'es' ? 'es' : 'en';
  const priced = priceCart({ where: b.where, drips: b.drips, doctor: b.doctor === true, video: b.video === true });
  if (!priced.totalCents) return { status: 400, body: { error: 'nothing to pay' } };
  const tipC = tipCents(priced.totalCents, b.tip, b.tipUsd);
  const params = checkoutParams({ ref, lang, priced, tipC, origin });
  const url = await createCheckout(params, env, fetchImpl, `pd-${ref}-${digest(params.toString())}`);
  return url ? { status: 200, body: { url, ref } } : { status: 502, body: { error: 'payments unavailable' } };
}

/** GET /api/pay-config: what the booking page shows before paying. */
export function payConfig(env) {
  const mode = payMode(env);
  return {
    mode,
    merchant: mode ? merchantNotice(env) : '',
    policy: { en: CANCELLATION_POLICY.en, es: CANCELLATION_POLICY.es },
    tipPcts: TIP_PCTS,
    defaultTip: DEFAULT_TIP_PCT,
    video: CHARGE_VIDEO,
  };
}
