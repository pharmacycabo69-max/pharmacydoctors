import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { priceCart, tipCents, payMode, newRef, REF } from '../api/_lib/catalog.mjs';
import { submitBooking, retryPayment, payConfig } from '../api/_lib/booking.mjs';
import { verifyStripeSignature, checkoutParams } from '../api/_lib/stripe.mjs';
import { handleStripeEvent } from '../api/_lib/events.mjs';

const TEST = { STRIPE_SECRET_KEY: 'sk_test_x', RESEND_API_KEY: 're_x' };
const base = { lang: 'en', where: 'door', date: 'Mon, Dec 8', time: '10:00 AM', name: 'QA Test', phone: '+1 555 010 0000', email: 'qa@example.com', area: 'Pedregal', address: 'Villa 1' };

function mock({ resendOk = true, stripeOk = true } = {}) {
  const calls = [];
  const f = async (url, init = {}) => {
    calls.push({ url, init });
    if (url.includes('resend')) return new Response(JSON.stringify(resendOk ? { id: 'e' } : { message: 'x' }), { status: resendOk ? 200 : 500 });
    if (url.includes('checkout/sessions')) return new Response(JSON.stringify(stripeOk ? { url: 'https://checkout.stripe.com/c/pay/cs_test_1' } : { error: { type: 'api_error' } }), { status: stripeOk ? 200 : 500 });
    if (url.includes('payment_intents')) return new Response(JSON.stringify({ metadata: { site: 'pharmacydoctors', ref: 'PD-261207-ABCDEF' } }));
    return new Response('{}', { status: 404 });
  };
  return { f, calls };
}

test('prices come from the catalog: door, clinic, group, NAD+, doctor', () => {
  assert.equal(priceCart({ where: 'door', drips: { 'myers-cocktail': 1 } }).totalCents, 15900);
  assert.equal(priceCart({ where: 'clinic', drips: { 'myers-cocktail': 2 } }).totalCents, 25800);
  const g = priceCart({ where: 'door', drips: { 'myers-cocktail': 6, 'nad-plus': 1 } });
  assert.equal(g.group, true);
  assert.equal(g.totalCents, 6 * 11900, 'NAD+ is not charged online');
  assert.deepEqual(g.review, [{ id: 'nad-plus', qty: 1, unitCents: 27900 }]);
  assert.equal(g.lines.some((l) => l.id === 'nad-plus'), false);
  const n = priceCart({ where: 'clinic', drips: { 'nad-plus': 2 } });
  assert.equal(n.totalCents, 0);
  assert.equal(n.review[0].qty, 2);
  assert.equal(priceCart({ where: 'clinic', drips: { 'myers-cocktail': 6 } }).group, false);
  assert.equal(priceCart({ where: 'door', doctor: true }).totalCents, 18900);
  assert.equal(priceCart({ where: 'clinic', doctor: true }).totalCents, 9900);
  assert.equal(priceCart({ where: 'door', drips: { 'myers-cocktail': -3, fake: 9, 'beauty-glow': 999 } }).totalCents, 30 * 11900, 'capped at 30, group rate');
  assert.equal(priceCart({ where: 'door', video: true }).totalCents, 0, 'video never charged online (owner, 2026-12-07)');
});

test('tip: listed percents, other capped at the price, junk = 0', () => {
  assert.equal(tipCents(15900, '15'), 2385);
  assert.equal(tipCents(15900, '0'), 0);
  assert.equal(tipCents(15900, '50'), 0);
  assert.equal(tipCents(15900, 'other', '20'), 2000);
  assert.equal(tipCents(15900, 'other', '9999'), 15900);
  assert.equal(tipCents(15900, 'other', 'abc'), 0);
});

test('pay mode: test key on; live on (approved); no key off', () => {
  assert.equal(payMode({ STRIPE_SECRET_KEY: 'sk_test_1' }), 'test');
  assert.equal(payMode({ STRIPE_SECRET_KEY: 'sk_live_1' }), 'live', 'policy and merchant notice approved 2026-12-07');
  assert.equal(payMode({ STRIPE_SECRET_KEY: 'sk_live_1', MERCHANT_NOTICE: 'X, Address' }), 'live');
  assert.equal(payMode({}), null);
});

test('retry: same folio and content = one email key and one checkout key; changed content = new keys', async () => {
  const now = new Date('2026-12-09T18:00:00Z');
  const body = { ...base, ref: 'PD-261209-ABCDEF', drips: { 'myers-cocktail': 1 }, tip: '0' };
  const key = (c, i) => c.calls[i].init.headers['Idempotency-Key'];
  const a = mock(), b = mock(), c = mock();
  const ra = await submitBooking(body, TEST, { fetchImpl: a.f, now });
  const rb = await submitBooking(body, TEST, { fetchImpl: b.f, now });
  await submitBooking({ ...body, drips: { 'myers-cocktail': 2 } }, TEST, { fetchImpl: c.f, now });
  assert.equal(ra.body.ref, 'PD-261209-ABCDEF');
  assert.equal(rb.body.ref, ra.body.ref);
  assert.equal(key(a, 0), key(b, 0));
  assert.equal(key(a, 1), key(b, 1));
  assert.ok(key(a, 1));
  assert.notEqual(key(a, 0), key(c, 0));
  assert.notEqual(key(a, 1), key(c, 1));
  const old = await submitBooking({ ...body, ref: 'PD-250101-ABCDEF' }, TEST, { fetchImpl: mock().f, now });
  assert.notEqual(old.body.ref, 'PD-250101-ABCDEF', 'stale folios are not accepted');
  const junk = await submitBooking({ ...body, ref: '<x>' }, TEST, { fetchImpl: mock().f, now });
  assert.match(junk.body.ref, REF);
});

test('group of five, six and seven; NAD+ does not count toward six', () => {
  const cents = (drips, where = 'door') => priceCart({ where, drips }).totalCents;
  assert.equal(cents({ 'myers-cocktail': 5 }), 5 * 15900);
  assert.equal(cents({ 'myers-cocktail': 4, 'beauty-glow': 2 }), 6 * 11900, 'mixed drips count together');
  assert.equal(cents({ 'myers-cocktail': 7 }), 7 * 11900);
  assert.equal(cents({ 'myers-cocktail': 5, 'nad-plus': 1 }), 5 * 15900, 'NAD+ neither counts toward six nor is charged online');
  assert.equal(cents({ 'myers-cocktail': 6 }, 'clinic'), 6 * 12900);
});

test('video only needs no address; pharmacy always does, and neither opens a checkout', async () => {
  const v = mock();
  const r = await submitBooking({ ...base, area: '', address: '', video: true }, TEST, { fetchImpl: v.f });
  assert.deepEqual([r.status, r.body.url], [200, null]);
  assert.match(JSON.parse(v.calls[0].init.body).text, /Videoconsulta \(en línea\)/);
  assert.equal((await submitBooking({ ...base, where: 'clinic', area: '', address: '', pharmacy: true }, TEST, { fetchImpl: mock().f })).body.field, 'address');
  const p = mock();
  const rp = await submitBooking({ ...base, pharmacy: true, pharmacyList: 'sunscreen\nantacid' }, TEST, { fetchImpl: p.f });
  assert.deepEqual([rp.status, rp.body.url, p.calls.length], [200, null, 1], 'one email, no checkout');
  assert.match(JSON.parse(p.calls[0].init.body).text, /sunscreen\nantacid/);
});

test('the team email says the time is only a preference', async () => {
  const m = mock();
  await submitBooking({ ...base, drips: { 'myers-cocktail': 6 }, guests: 6 }, TEST, { fetchImpl: m.f });
  const text = JSON.parse(m.calls[0].init.body).text;
  assert.match(text, /SIN confirmar/);
  assert.match(text, /Personas en el grupo: 6/);
});

test('folio format', () => assert.match(newRef(new Date('2026-12-07T00:00:00Z')), REF));

test('booking: email first, then Stripe with only folio, type and amounts', async () => {
  const { f, calls } = mock();
  const r = await submitBooking({ ...base, drips: { 'hangover-rescue': 2 }, tip: '15', notes: 'allergic to x' }, TEST, { fetchImpl: f });
  assert.equal(r.status, 200);
  assert.ok(r.body.url);
  assert.match(r.body.ref, REF);
  assert.ok(calls[0].url.includes('resend'), 'team email goes first');
  const email = JSON.parse(calls[0].init.body);
  assert.match(email.text, /QA Test/);
  assert.match(email.subject, /Reserva con pago/);
  const stripe = calls[1].init.body.toString().replaceAll(r.body.ref, 'REF'); // the folio is random and may contain QA or 555
  assert.ok(calls[1].url.includes('checkout/sessions'));
  assert.match(stripe, /unit_amount%5D=31800/);
  assert.match(stripe, /unit_amount%5D=4770/);
  for (const secret of ['QA', '555', 'Villa', 'allergic', 'qa%40example', 'Hangover']) assert.ok(!stripe.includes(secret), `Stripe must not get ${secret}`);
});

test('booking: if the team email fails, nothing is charged', async () => {
  const { f, calls } = mock({ resendOk: false });
  const r = await submitBooking({ ...base, doctor: true }, TEST, { fetchImpl: f });
  assert.equal(r.status, 502);
  assert.ok(!calls.some((c) => c.url.includes('stripe')));
});

test('booking without payments or with only quoted items: emailed, no checkout', async () => {
  const a = mock();
  const r1 = await submitBooking({ ...base, doctor: true }, { RESEND_API_KEY: 're_x' }, { fetchImpl: a.f });
  assert.deepEqual([r1.status, r1.body.url], [200, null]);
  assert.ok(!a.calls.some((c) => c.url.includes('stripe')));
  const b = mock();
  const r2 = await submitBooking({ ...base, pharmacy: true, imaging: true }, TEST, { fetchImpl: b.f });
  assert.deepEqual([r2.status, r2.body.url], [200, null]);
  assert.ok(!b.calls.some((c) => c.url.includes('stripe')));
});

test('booking validation', async () => {
  const { f } = mock();
  assert.equal((await submitBooking({ ...base, email: 'x', doctor: true }, TEST, { fetchImpl: f })).body.field, 'email');
  assert.equal((await submitBooking({ ...base, address: '', doctor: true }, TEST, { fetchImpl: f })).body.field, 'address');
  assert.equal((await submitBooking({ ...base }, TEST, { fetchImpl: f })).body.field, 'items');
});

test('stripe down after the email: booking kept, payError', async () => {
  const { f } = mock({ stripeOk: false });
  const r = await submitBooking({ ...base, doctor: true }, TEST, { fetchImpl: f });
  assert.equal(r.body.ok, true);
  assert.equal(r.body.payError, true);
});

test('retry payment recomputes from the catalog and needs a valid folio', async () => {
  const { f, calls } = mock();
  assert.equal((await retryPayment({ ref: 'bad', doctor: true }, TEST, { fetchImpl: f })).status, 400);
  const r = await retryPayment({ ref: 'PD-261207-ABCDEF', where: 'clinic', doctor: true, tip: '0', amount: 1 }, TEST, { fetchImpl: f });
  assert.equal(r.status, 200);
  assert.match(calls.at(-1).init.body.toString(), /unit_amount%5D=9900/);
});

test('pay config hides the merchant when payments are off', () => {
  assert.equal(payConfig({}).mode, null);
  assert.equal(payConfig(TEST).mode, 'test');
});

test('checkout returns to the site that opened it', () => {
  const p = checkoutParams({ ref: 'PD-261207-ABCDEF', lang: 'es', priced: priceCart({ doctor: true }), tipC: 0, origin: 'https://www.pharmacydoctors.com' });
  assert.equal(p.get('success_url'), 'https://www.pharmacydoctors.com/es/reservar/?paid=1&sid={CHECKOUT_SESSION_ID}');
  assert.equal(p.get('line_items[1][quantity]'), null, 'no tip line when tip is 0');
});

test('webhook signature', () => {
  const raw = '{"a":1}', t = Math.floor(Date.now() / 1000);
  const sig = createHmac('sha256', 'whsec').update(`${t}.${raw}`).digest('hex');
  assert.equal(verifyStripeSignature(raw, `t=${t},v1=${sig}`, 'whsec'), true);
  assert.equal(verifyStripeSignature(raw, `t=${t},v1=${sig}`, 'other'), false);
  assert.equal(verifyStripeSignature(raw, `t=${t - 1000},v1=${sig}`, 'whsec'), false);
});

const session = (extra = {}) => ({ id: 'cs_1', payment_status: 'paid', amount_total: 18285, payment_intent: 'pi_1', success_url: 'https://www.pharmacydoctors.com/book/?paid=1', client_reference_id: 'PD-261207-ABCDEF', metadata: { site: 'pharmacydoctors', kind: 'service_payment', ref: 'PD-261207-ABCDEF', type: 'iv', tip_usd: '23.85' }, ...extra });

test('webhook: payment, failure and refund email the team; other sites ignored', async () => {
  const env = { RESEND_API_KEY: 're_x' };
  let m = mock();
  let o = await handleStripeEvent({ id: 'evt_1', type: 'checkout.session.completed', data: { object: session() } }, env, m.f);
  assert.equal(o.result, 'payment emailed');
  const mail = JSON.parse(m.calls[0].init.body);
  assert.match(mail.text, /Propina: \$23\.85/);
  assert.match(mail.text, /Servicio cobrado: \$159\.00/);
  o = await handleStripeEvent({ type: 'checkout.session.completed', data: { object: session({ payment_status: 'unpaid' }) } }, env, mock().f);
  assert.match(o.result, /ignored/);
  o = await handleStripeEvent({ type: 'checkout.session.async_payment_failed', data: { object: session() } }, env, mock().f);
  assert.equal(o.result, 'failure emailed');
  o = await handleStripeEvent({ type: 'checkout.session.completed', data: { object: session({ success_url: 'https://www.cabowalkinclinic.com/x', client_reference_id: 'CW-1', metadata: {} }) } }, env, mock().f);
  assert.match(o.result, /another site/);
  m = mock();
  o = await handleStripeEvent({ type: 'charge.refunded', data: { object: { amount: 18285, amount_refunded: 18285, payment_intent: 'pi_1', metadata: {} } } }, { ...env, STRIPE_SECRET_KEY: 'sk_test_x' }, m.f);
  assert.equal(o.result, 'refund emailed');
  m = mock({ resendOk: false });
  o = await handleStripeEvent({ id: 'evt_2', type: 'checkout.session.completed', data: { object: session() } }, env, m.f);
  assert.equal(o.ok, false, 'email failure → 500 so Stripe retries');
});

test('regional areas: pharmacy quoted by hand, IV at Los Cabos prices, La Ribera charged only after coverage', async () => {
  const emails = []; let sessions = 0;
  const f = async (url, init) => {
    if (String(url).includes('/emails')) { emails.push(JSON.parse(init.body)); return new Response(JSON.stringify({ id: 'e1' }), { status: 200 }); }
    if (String(url).includes('/v1/checkout/sessions')) { sessions++; return new Response(JSON.stringify({ id: 'cs_test_regional000001', url: 'https://checkout.stripe.com/c/pay/x' }), { status: 200 }); }
    throw new Error('unexpected call: ' + url);
  };
  const reg = { lang: 'en', where: 'door', name: 'QA Test', phone: '+1 555 010 0000', email: 'qa@example.com', date: '2026-12-20', time: '10:00 AM', area: 'La Paz, Baja California Sur', address: 'QA hotel', drips: {}, tip: '0' };
  const ph = await submitBooking({ ...reg, ref: 'PD-261211-REG001', pharmacy: true, pharmacyList: 'sunscreen' }, TEST, { fetchImpl: f });
  assert.equal(ph.status, 200);
  assert.equal(ph.body.url, null, 'no checkout for a pharmacy quote');
  assert.match(emails[0].text, /ZONA REGIONAL/);
  const iv = await submitBooking({ ...reg, ref: 'PD-261211-REG002', drips: { 'rapid-hydration': 2 } }, TEST, { fetchImpl: f });
  assert.equal(iv.status, 200);
  assert.ok(iv.body.url, 'an IV in La Paz is paid like in Los Cabos');
  assert.match(emails[1].text, /\$318\.00/);
  const east = await submitBooking({ ...reg, ref: 'PD-261211-REG003', area: 'Costa Palmas / La Ribera / East Cape · coverage confirmed first', drips: { 'rapid-hydration': 1 } }, TEST, { fetchImpl: f });
  assert.equal(east.body.url, null, 'La Ribera: nothing charged until coverage is confirmed');
  assert.match(emails[2].text, /COBERTURA POR CONFIRMAR/);
  assert.equal(sessions, 1);
  const no = await submitBooking({ ...reg, ref: 'PD-261211-REG004', doctor: true }, TEST, { fetchImpl: f });
  assert.equal(no.status, 400, 'no doctor house calls in regional areas');
  assert.equal(emails.length, 3);
});
