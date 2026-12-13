// Sofia (V5, 2026-12-13): intent and language for the phrases the owner listed, plus the bugs found in the audit
// ("doctora?" matched "doctor", "m[eé]dic" caught "medication", a doctor price showed IV prices).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../assets/sofia-brain.js', import.meta.url), 'utf8'), ctx);
const B = ctx.pdSofiaBrain;
const ask = (msg, lang = 'en') => B.reply(msg, { lang });

const CASES = [
  // [phrase, page language, intent, reply language, first action]
  ['Doctor to my hotel', 'en', 'doctor', 'en', 'open_booking'],
  ['I need medication delivered', 'en', 'pharmacy', 'en', 'open_whatsapp'],
  ['How much is a doctor at my hotel?', 'en', 'doctor', 'en', 'open_booking'],
  ['Doctor price at my hotel', 'en', 'doctor', 'en', 'open_booking'],
  ['I need IV therapy', 'en', 'iv', 'en', 'open_iv_catalog'],
  ['We are a group of 8 people', 'en', 'group', 'en', 'open_group_catalog'],
  ['Can you deliver to my hotel?', 'en', 'pharmacy', 'en', 'open_whatsapp'],
  ['I want Botox', 'en', 'aesthetic', 'en', 'open_whatsapp'],
  ['I need lip fillers', 'en', 'aesthetic', 'en', 'open_whatsapp'],
  ['Skin brightening', 'en', 'aesthetic', 'en', 'open_whatsapp'],
  ['NAD+ IV', 'en', 'nad', 'en', 'open_booking'],
  ['I want to talk to a person', 'en', 'human', 'en', 'call'],
  ['Where is your clinic?', 'en', 'location', 'en', 'open_link'],
  ['Do you accept insurance?', 'en', 'insurance', 'en', 'open_link'],
  ['Necesito un doctor', 'en', 'doctor', 'es', 'open_booking'],
  ['Necesito farmacia a domicilio', 'en', 'pharmacy', 'es', 'open_whatsapp'],
  ['Quiero un suero', 'en', 'iv', 'es', 'open_iv_catalog'],
  ['Somos seis personas', 'en', 'group', 'es', 'open_group_catalog'],
  ['Medicina estética', 'en', 'aesthetic', 'es', 'open_whatsapp'],
  ['Quiero hablar con una persona', 'en', 'human', 'es', 'call'],
  ['Necesito un doctor a domicilio', 'es', 'doctor', 'es', 'open_booking'],
  ['NAD+', 'es', 'nad', 'es', 'open_booking'],
  ['Botox', 'es', 'aesthetic', 'es', 'open_whatsapp'],
  ['Doctor', 'es', 'doctor', 'es', 'open_booking'],
  ['chest pain and can\'t breathe', 'en', 'emergency', 'en', 'call'],
  ['Video consultation', 'en', 'video', 'en', 'open_booking'],
  ['What are your hours?', 'en', 'hours', 'en', 'open_whatsapp'],
  ['Can you cancel and refund?', 'en', 'cancel', 'en', 'open_link'],
  ['Do you come to San Jose del Cabo?', 'en', 'coverage', 'en', 'menu'],
  ['How much?', 'en', 'price', 'en', 'menu'],
  ['Hangover help', 'en', 'iv', 'en', 'open_booking'],
  ['Can a doctor prescribe something for my ear?', 'en', 'doctor', 'en', 'open_booking'],
  ['asdfgh', 'en', 'unknown', 'en', 'menu'],
];

for (const [msg, page, intent, lang, first] of CASES) {
  test(`"${msg}" (${page} page) → ${intent} in ${lang}`, () => {
    const r = ask(msg, page);
    assert.equal(r.intent, intent);
    assert.equal(r.lang, lang);
    assert.ok(r.reply.length > 10 && r.reply.length < 360, 'a short reply');
    assert.equal(r.actions[0].action, first);
  });
}

test('shared words never switch the language', () => {
  for (const w of ['doctor', 'hotel', 'Los Cabos', 'IV', 'NAD+', 'Botox', 'Cabo San Lucas hotel']) {
    assert.equal(B.detectLang(w, 'en'), 'en', w);
    assert.equal(B.detectLang(w, 'es'), 'es', w);
  }
});

test('quick replies keep the interface language', () => {
  assert.equal(B.reply('Necesito un doctor', { lang: 'en', quick: true }).lang, 'en');
});

test('a doctor price is the doctor price, not the IV list', () => {
  const r = ask('How much is a doctor at my hotel?');
  assert.match(r.reply, /\$189 USD/);
  assert.doesNotMatch(r.reply, /\$159/);
});

test('group rate: $119 from 6, NAD+ not in it', () => {
  const r = ask('We are a group of 8 people');
  assert.match(r.reply, /6 or more/); assert.match(r.reply, /\$119/); assert.match(r.reply, /NAD\+ is not/);
});

test('emergencies: 911 first, no booking or payment buttons', () => {
  const r = ask('Mi esposo está inconsciente', 'es');
  assert.equal(r.intent, 'emergency');
  assert.equal(r.actions[0].href, 'tel:911');
  assert.ok(r.actions.every((a) => a.action === 'call'));
});

test('WhatsApp links carry prepared text only, never what the visitor typed', () => {
  const secret = 'my passport 123 and fever 39';
  const r = ask('I need medication delivered ' + secret);
  for (const a of r.actions) if (a.href) assert.ok(!decodeURIComponent(a.href).includes('passport'), a.href);
  assert.equal(B.waUrl('pharmacy', 'en'), 'https://wa.me/526242261023?text=' + encodeURIComponent('Hi PharmacyDoctors! I need pharmacy delivery in Los Cabos. Could you please confirm availability, the total including delivery, and the estimated delivery time?'));
});

test('aesthetics: reference prices and an evaluation, nothing charged', () => {
  assert.match(ask('I need lip fillers').reply, /\$600 USD[\s\S]*evaluates you in person/);
  assert.match(ask('I want Botox').reply, /\$550 USD[\s\S]*\$170/);
  assert.match(ask('Medicina estética', 'es').reply, /valoración presencial/);
});

test('no diagnosis or dosing words in any reply', () => {
  for (const [msg, page] of CASES) assert.doesNotMatch(ask(msg, page).reply, /\b(diagnos|mg\b|dose|dosis|you have|tienes una infecci)/i, msg);
});
