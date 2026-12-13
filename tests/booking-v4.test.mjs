// V4 single-form booking (2026-12-12): "Next available" or "Pick a time", the short pharmacy quote, and the
// charging rules the owner asked to verify (6 standard IVs = $714, NAD+ never discounted, pharmacy never charged).
import test from 'node:test';
import assert from 'node:assert/strict';
import { submitBooking, parseWhen, inferArea } from '../api/_lib/booking.mjs';
import { priceCart } from '../api/_lib/catalog.mjs';

const TEST = { STRIPE_SECRET_KEY: 'sk_test_x', RESEND_API_KEY: 're_x' };
// 2026-12-12 15:00 in Los Cabos (UTC-7) = 22:00 UTC.
const now = new Date('2026-12-12T22:00:00Z');
const guest = { lang: 'en', name: 'QA Test', phone: '+1 555 010 0000', email: 'qa@example.com', address: 'QA hotel, Medano', tip: '0' };

function mock() {
  const emails = [], sessions = [];
  const f = async (url, init = {}) => {
    if (String(url).includes('/emails')) { emails.push(JSON.parse(init.body)); return new Response('{"id":"e"}', { status: 200 }); }
    if (String(url).includes('checkout/sessions')) { sessions.push(init.body.toString()); return new Response('{"url":"https://checkout.stripe.com/c/pay/cs_test_1"}', { status: 200 }); }
    throw new Error('unexpected ' + url);
  };
  return { f, emails, sessions };
}

test('next available: no invented date or time; the team is told to confirm', async () => {
  const m = mock();
  const r = await submitBooking({ ...guest, where: 'door', when: 'next', drips: { 'rapid-hydration': 1 } }, TEST, { fetchImpl: m.f, now });
  assert.equal(r.status, 200);
  assert.ok(r.body.url, 'IV at the hotel is paid when booking');
  assert.match(m.emails[0].text, /PRIMERA DISPONIBILIDAD/);
  assert.match(m.emails[0].text, /SIN confirmar/);
  assert.doesNotMatch(m.emails[0].subject, /undefined|null/);
  assert.match(m.sessions[0], /unit_amount%5D=15900/);
});

test('pick a time: Cabo time, never in the past, within 92 days, clinic 9 AM to 10:30 PM', () => {
  const p = (b, clinic = false) => parseWhen({ when: 'pick', ...b }, { clinic, now });
  assert.equal(p({ day: '2026-12-12', slot: '14:00' }).field, 'when', 'past slot today');
  assert.equal(p({ day: '2026-12-12', slot: '15:00' }).field, 'when', 'now is too soon');
  assert.equal(p({ day: '2026-12-12', slot: '16:00' }).when, 'pick');
  assert.equal(p({ day: '2026-12-13', slot: '07:00' }).label, '2026-12-13 07:00');
  assert.equal(p({ day: '2026-12-13', slot: '08:30' }, true).field, 'when', 'clinic opens at 9');
  assert.equal(p({ day: '2026-12-13', slot: '23:00' }, true).field, 'when', 'clinic last start 10:30 PM');
  assert.equal(p({ day: '2026-12-13', slot: '22:30' }, true).when, 'pick');
  assert.equal(p({ day: '2027-06-01', slot: '10:00' }).field, 'when', 'too far');
  assert.equal(p({ day: '2026-02-30', slot: '10:00' }).field, 'when', 'impossible date');
  assert.equal(p({ day: '2026-12-13', slot: '10:15' }).field, 'when', 'only :00 and :30');
  assert.equal(parseWhen({}, { now }).field, 'when');
  assert.equal(parseWhen({ date: 'Mon, Dec 14', time: '10:00 AM' }, { now }).when, 'legacy', 'older pages keep working');
});

test('a picked time reaches the team email; a clinic time outside hours is refused', async () => {
  const m = mock();
  const ok = await submitBooking({ ...guest, where: 'clinic', address: '', when: 'pick', day: '2026-12-13', slot: '10:30', doctor: true }, TEST, { fetchImpl: m.f, now });
  assert.equal(ok.status, 200);
  assert.match(m.emails[0].text, /2026-12-13 · 10:30/);
  assert.match(m.sessions[0], /unit_amount%5D=9900/);
  const late = await submitBooking({ ...guest, where: 'clinic', when: 'pick', day: '2026-12-13', slot: '23:30', doctor: true }, TEST, { fetchImpl: mock().f, now });
  assert.deepEqual([late.status, late.body.field], [400, 'when']);
});

test('six standard IVs = $714; NAD+ keeps $279, is not discounted and is not charged online', async () => {
  assert.equal(priceCart({ where: 'door', drips: { 'rapid-hydration': 6 } }).totalCents, 71400);
  assert.equal(priceCart({ where: 'door', drips: { 'rapid-hydration': 2, 'myers-cocktail': 2, 'beauty-glow': 2 } }).totalCents, 71400, 'eligible drips can be mixed');
  const mixed = priceCart({ where: 'door', drips: { 'rapid-hydration': 5, 'nad-plus': 1 } });
  assert.equal(mixed.group, false, 'NAD+ does not count toward six');
  assert.equal(mixed.totalCents, 5 * 15900);
  assert.deepEqual(mixed.review, [{ id: 'nad-plus', qty: 1, unitCents: 27900 }]);
  const m = mock();
  const r = await submitBooking({ ...guest, where: 'door', when: 'next', drips: { 'hangover-rescue': 6, 'nad-plus': 1 }, guests: 7 }, TEST, { fetchImpl: m.f, now });
  assert.match(m.sessions[0], /unit_amount%5D=71400/);
  assert.match(m.emails[0].text, /NAD\+ IV × 1 \(\$279\.00 USD c\/u\) — VALORACIÓN MÉDICA PRIMERO/);
  assert.ok(r.body.url);
  const nad = mock();
  const rn = await submitBooking({ ...guest, where: 'door', when: 'next', drips: { 'nad-plus': 1 } }, TEST, { fetchImpl: nad.f, now });
  assert.deepEqual([rn.status, rn.body.url, nad.sessions.length], [200, null, 0], 'NAD+ alone: request, no checkout');
});

test('pharmacy quote (short form): phone, place and list only; one email; never a checkout', async () => {
  const m = mock();
  const r = await submitBooking({ lang: 'en', pharmacy: true, pharmacyList: 'Sunscreen x2, Pedialyte x4', phone: '+1 555 010 0000', address: 'Hotel in Medano' }, TEST, { fetchImpl: m.f, now });
  assert.deepEqual([r.status, r.body.url, m.emails.length, m.sessions.length], [200, null, 1, 0]);
  assert.match(m.emails[0].subject, /Pedido de farmacia/);
  assert.match(m.emails[0].text, /lo antes posible/);
  assert.match(m.emails[0].text, /Pedialyte x4/);
  assert.equal(m.emails[0].reply_to, undefined, 'no email given, no reply-to');
  const noList = await submitBooking({ lang: 'en', pharmacy: true, phone: '+1 555 010 0000', address: 'Hotel' }, TEST, { fetchImpl: mock().f, now });
  assert.equal(noList.body.field, 'items');
  const noPhone = await submitBooking({ lang: 'en', pharmacy: true, pharmacyList: 'x y', phone: '12', address: 'Hotel' }, TEST, { fetchImpl: mock().f, now });
  assert.equal(noPhone.body.field, 'phone');
  const badMail = await submitBooking({ lang: 'en', pharmacy: true, pharmacyList: 'x y', phone: '+1 555 010 0000', email: 'nope', address: 'Hotel' }, TEST, { fetchImpl: mock().f, now });
  assert.equal(badMail.body.field, 'email', 'an email, if given, must be valid');
  const withDrip = await submitBooking({ ...guest, where: 'door', when: 'next', pharmacy: true, drips: { 'rapid-hydration': 1 } }, TEST, { fetchImpl: mock().f, now });
  assert.equal(withDrip.status, 200, 'a pharmacy list is only required when it is the only thing requested');
});

test('area from the address: La Ribera waits for coverage, no house calls in La Paz', async () => {
  assert.equal(inferArea('Villa in La Ribera'), 'Costa Palmas / La Ribera / East Cape · coverage confirmed first');
  assert.equal(inferArea('Calle La Paz, Cabo San Lucas'), '', 'a street name in Cabo is not La Paz');
  assert.equal(inferArea('Hotel in Medano'), '');
  const east = mock();
  const r = await submitBooking({ ...guest, where: 'door', when: 'next', address: 'Rancho in La Ribera', drips: { 'rapid-hydration': 1 } }, TEST, { fetchImpl: east.f, now });
  assert.deepEqual([r.status, r.body.url, east.sessions.length], [200, null, 0]);
  assert.match(east.emails[0].text, /COBERTURA POR CONFIRMAR/);
  const doc = await submitBooking({ ...guest, where: 'door', when: 'next', address: 'Hotel in La Paz', doctor: true }, TEST, { fetchImpl: mock().f, now });
  assert.deepEqual([doc.status, doc.body.field], [400, 'address']);
});

test('double tap: same folio and content = one email key and one checkout key', async () => {
  const keys = [];
  const f = async (url, init) => { keys.push(init.headers['Idempotency-Key']); return new Response(String(url).includes('emails') ? '{"id":"e"}' : '{"url":"https://checkout.stripe.com/c/pay/cs_test_1"}', { status: 200 }); };
  const body = { ...guest, ref: 'PD-261212-ABCDEF', where: 'door', when: 'next', doctor: true, tip: '15' };
  await Promise.all([submitBooking(body, TEST, { fetchImpl: f, now }), submitBooking(body, TEST, { fetchImpl: f, now })]);
  assert.equal(new Set(keys).size, 2, 'two calls each to Resend and Stripe share their keys');
});
