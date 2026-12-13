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

/** Los Cabos is UTC-7 all year (no daylight saving since 2022): "now" as Cabo wall-clock minutes since the epoch. */
const caboMinutes = (now) => Math.floor(now.getTime() / 60000) - 7 * 60;
export const CLINIC_FIRST = 9 * 60;          // 9:00 AM
export const CLINIC_LAST = 22 * 60 + 30;     // last start 10:30 PM (clinic closes at 11 PM)
const MAX_DAYS = 92;

/**
 * When the guest wants us (V4 booking, 2026-12-12). Nothing here is an appointment: the team confirms the time.
 *  - "next": first availability. No date or time is invented; the team calls or writes to confirm.
 *  - "pick": a preferred day (YYYY-MM-DD) and a 30-minute slot (HH:MM), Cabo time, not in the past, within 92 days
 *    and, at the clinic, within its hours.
 *  - Older pages send free "date" and "time" text: still accepted.
 * Returns { when, date, time, label } or { error, field }.
 */
export function parseWhen(b, { clinic = false, now = new Date(), optional = false } = {}) {
  if (b.when === 'next' || (optional && !b.when && !b.date && !b.time)) return { when: 'next', date: '', time: '', label: 'PRIMERA DISPONIBILIDAD' };
  if (b.when === 'pick') {
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(b.day || ''));
    const slot = /^([01]\d|2[0-3]):(00|30)$/.exec(String(b.slot || ''));
    if (!day || !slot) return { error: 'date and time required', field: 'when' };
    const dayMs = Date.UTC(+day[1], +day[2] - 1, +day[3]);
    if (!Number.isFinite(dayMs) || new Date(dayMs).getUTCDate() !== +day[3]) return { error: 'date and time required', field: 'when' };
    const mins = +slot[1] * 60 + +slot[2];
    const at = dayMs / 60000 + mins;
    const nowC = caboMinutes(now);
    if (at < nowC + 30) return { error: 'time in the past', field: 'when' };
    if (at > nowC + MAX_DAYS * 1440) return { error: 'date too far', field: 'when' };
    if (clinic && (mins < CLINIC_FIRST || mins > CLINIC_LAST)) return { error: 'outside clinic hours', field: 'when' };
    const date = `${day[1]}-${day[2]}-${day[3]}`, time = `${slot[1]}:${slot[2]}`;
    return { when: 'pick', date, time, label: `${date} ${time}` };
  }
  const date = str(b.date, 40), time = str(b.time, 60);
  if (date && time) return { when: 'legacy', date, time, label: `${date} ${time}` };
  return { error: 'date and time required', field: 'when' };
}

/**
 * Area from the hotel or address text when the guest did not pick one (the V4 form has a single free-text field).
 * Only places outside the core service area matter here: they change what can be booked or charged.
 */
export function inferArea(address) {
  const a = String(address || '');
  if (/la ribera|east cape|cabo del este|los barriles/i.test(a)) return 'Costa Palmas / La Ribera / East Cape · coverage confirmed first';
  if (/four seasons.*costa palmas|costa palmas/i.test(a)) return 'Four Seasons Resort Los Cabos at Costa Palmas';
  if (/\bla paz\b/i.test(a) && !/cabo|san jos/i.test(a)) return 'La Paz, Baja California Sur';
  return '';
}

/** Validates the browser's booking. Returns { ok, booking } or { ok: false, error, field }. */
export function parseBooking(raw, now = new Date()) {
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
  const priced = priceCart(booking.cart);
  // A pharmacy quote alone (V4 short form): phone, place and list; name and email are optional, nothing is charged.
  booking.pharmacyOnly = booking.pharmacy && !priced.lines.length && !priced.review.length && !booking.video && !booking.nurse && !booking.imaging && !booking.aesthetics.length;
  if (booking.name.length < 2 && !booking.pharmacyOnly) return { ok: false, error: 'name required', field: 'name' };
  if ((booking.email || !booking.pharmacyOnly) && !/^\S+@\S+\.\S+$/.test(booking.email)) return { ok: false, error: 'valid email required', field: 'email' };
  if (booking.phone.replace(/\D/g, '').length < 8) return { ok: false, error: 'valid phone required', field: 'phone' };
  if (!booking.area) booking.area = inferArea(booking.address);
  // A video call needs no address; a pharmacy delivery always does, even next to a clinic appointment.
  booking.videoOnly = booking.video && !booking.cart.doctor && !Object.values(booking.cart.drips).some((q) => Number(q) > 0) && !booking.pharmacy && !booking.nurse && !booking.imaging && !booking.aesthetics.length;
  if (((where === 'door' && !booking.videoOnly) || booking.pharmacy) && booking.address.length < 2) return { ok: false, error: 'address required', field: 'address' };
  if (booking.pharmacyOnly && booking.pharmacyList.length < 2) return { ok: false, error: 'pharmacy list required', field: 'items' };
  const when = parseWhen(b, { clinic: where === 'clinic' && !booking.videoOnly, now, optional: booking.pharmacyOnly });
  if (when.error) return { ok: false, error: when.error, field: when.field };
  Object.assign(booking, { when: when.when, date: when.date, time: when.time, whenLabel: when.label });
  // La Paz, Costa Palmas and the East Cape (owner, 2026-12-11): pharmacy (manual quote), IV therapy at the Los Cabos
  // prices and video. La Ribera / East Cape is charged only after the team confirms coverage. No doctor house calls.
  booking.regional = REGIONAL_AREA.test(booking.area);
  booking.coverageFirst = COVERAGE_FIRST.test(booking.area);
  if (booking.regional && (booking.nurse || booking.imaging || booking.aesthetics.length || booking.cart.doctor === true)) return { ok: false, error: 'only pharmacy, IV therapy and video in this area', field: booking.address && !raw.area ? 'address' : 'area' };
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
  const whenText = bk.when === 'next' ? (pharmacyOnly ? 'lo antes posible (confirmar hora de entrega)' : 'PRIMERA DISPONIBILIDAD (llamar o escribir para confirmar la hora)') : `${bk.date} · ${bk.time}`;
  const subject = `PharmacyDoctors · ${charging ? 'Reserva con pago' : pharmacyOnly ? 'Pedido de farmacia' : 'Nueva solicitud'} ${ref} — ${bk.when === 'next' ? 'Primera disponibilidad' : `${bk.date} ${bk.time}`}`;
  const text = [
    `Folio: ${ref}`,
    `Dónde: ${bk.videoOnly ? 'Videoconsulta (en línea)' : bk.where === 'door' ? `${bk.area || 'Zona sin indicar'} — ${bk.address}` : 'Clínica del centro'}`,
    ...(bk.pharmacy && bk.where === 'clinic' ? [`Entrega de farmacia: ${bk.area || 'Zona sin indicar'} — ${bk.address}`] : []),
    ...(bk.regional ? [`ZONA REGIONAL: sueros al precio de Los Cabos; farmacia con cotización manual (sin envío gratis ni tiempos de Los Cabos).${bk.coverageFirst ? ' COBERTURA POR CONFIRMAR: no se cobró en línea; cobrar después de confirmar.' : ''}`] : []),
    `Horario solicitado (hora de Cabo, SIN confirmar): ${whenText}`,
    ...(bk.guests ? [`Personas en el grupo: ${bk.guests}`] : []),
    '',
    ...(lines.length ? ['Servicios con precio:', ...lines, `Subtotal: ${money(priced.totalCents)} (IVA incl.)`, ''] : []),
    ...(requests.length ? ['Solicitudes sin cobro en línea:', ...requests, ''] : []),
    pay,
    '',
    `Nombre: ${bk.name || '-'}`,
    `Teléfono: ${bk.phone}`,
    `Correo: ${bk.email || '-'}`,
    `Notas: ${bk.notes || '-'}`,
    `Idioma: ${bk.lang === 'es' ? 'Español' : 'Inglés'}`,
    `Referido por: ${bk.referrer || '-'}`,
    `Página: ${bk.page || '-'}`,
  ].join('\n');
  return { subject, text, replyTo: bk.email || undefined };
}

/** POST /api/book */
export async function submitBooking(raw, env, { fetchImpl = fetch, origin, now = new Date() } = {}) {
  const parsed = parseBooking(raw, now);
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
