/* Sofia, PharmacyDoctors' virtual concierge: replies in the browser (no backend), English and Spanish. V5 (2026-12-13).
   - Language: the page decides. Free text switches only when it is clearly the other language; words both
     languages share (doctor, hotel, Los Cabos, IV, NAD+, Botox) never switch it.
   - Intents are checked in a fixed priority order (emergency first, then a specific service before a generic
     price question), with word boundaries, so "medication" is pharmacy and never a doctor visit.
   - Every reply is short and carries actions with stable ids that the chat turns into buttons:
       open_booking {service, where, drip} · open_iv_catalog · open_group_catalog · open_aesthetic_catalog
       open_whatsapp {topic, treatment} · call · open_link {href} · menu
   - It never diagnoses, prescribes, doses, confirms stock or arrival times, or confirms insurance coverage.
   - Nothing typed here is sent anywhere: not to analytics, not into links.
   Tests: tests/sofia-brain.test.mjs */
(function (root) {
  'use strict';
  var WA = '526242261023', PHONE = '+526242261023', PHONE_TXT = '+52 624 226 1023';
  // V9: the clinic is Cabo Walk-In Clinic (same owner, its own site and Maps place). Directions go to that place.
  var MAPS = 'https://www.google.com/maps/search/?api=1&query=Cabo+Walk-In+Clinic&query_place_id=ChIJJxfywoZLr4YR04qw_ptwW-A';
  var CWC = 'https://www.cabowalkinclinic.com/?utm_source=pharmacydoctors&utm_medium=referral&utm_campaign=sofia';
  // Prices in USD, tax included: the same figures as /prices/, assets/booking.js and api/_lib/catalog.mjs.
  var P = { doctor: 189, clinic: 99, video: 59, iv: 159, ivClinic: 129, group: 119, groupMin: 6, nad: 279, freeDelivery: 99,
    lips: 600, botox: 550, botoxSmall: 170, rejuv: 300, pn: 350, cosmelan: 1500 };

  // Prepared WhatsApp messages (never the visitor's own words).
  var MSG = {
    pharmacy: ['Hi PharmacyDoctors! I need pharmacy delivery in Los Cabos. Could you please confirm availability, the total including delivery, and the estimated delivery time?',
      '¡Hola, PharmacyDoctors! Necesito una entrega de farmacia en Los Cabos. ¿Me podrían confirmar disponibilidad, precio total con envío y tiempo estimado de entrega?'],
    lips: ["Hi PharmacyDoctors! I'm interested in lip fillers. Could you please confirm pricing and availability for an in-person evaluation in Cabo San Lucas?",
      '¡Hola, PharmacyDoctors! Me interesa el relleno de labios. ¿Me podrían confirmar precio y disponibilidad para una valoración presencial en Cabo San Lucas?'],
    botox: ["Hi PharmacyDoctors! I'm interested in Botox treatment. Could you please send me information about pricing and available appointments?",
      '¡Hola, PharmacyDoctors! Me interesa el tratamiento con bótox. ¿Me podrían enviar información sobre precios y citas disponibles?'],
    rejuvenation: ["Hi PharmacyDoctors! I'm interested in facial rejuvenation treatments. Could you please provide more information and appointment availability?",
      '¡Hola, PharmacyDoctors! Me interesan los tratamientos de rejuvenecimiento facial. ¿Me podrían dar más información y disponibilidad de citas?'],
    brightening: ["Hi PharmacyDoctors! I'm interested in your skin brightening treatments. Could you please confirm pricing and availability for an evaluation?",
      '¡Hola, PharmacyDoctors! Me interesan sus tratamientos de aclaramiento facial. ¿Me podrían confirmar precio y disponibilidad para una valoración?'],
    aesthetic: ["Hi PharmacyDoctors! I'm interested in aesthetic medicine but I'm not sure which treatment is right for me. Could you help me choose and tell me about availability for an evaluation?",
      '¡Hola, PharmacyDoctors! Me interesa la medicina estética, pero no sé qué tratamiento es para mí. ¿Me ayudan a elegir y me dicen la disponibilidad para una valoración?'],
    doctor: ["Hi PharmacyDoctors! I'd like a doctor visit at my hotel in Los Cabos.", '¡Hola, PharmacyDoctors! Quiero una visita del doctor en mi hotel en Los Cabos.'],
    group: ["Hi PharmacyDoctors! I'd like to book IV therapy for a group in Los Cabos.", '¡Hola, PharmacyDoctors! Quiero reservar sueros para un grupo en Los Cabos.'],
    team: ['Hi PharmacyDoctors! I have a question.', '¡Hola, PharmacyDoctors! Tengo una pregunta.'],
    urgent: ['Hi PharmacyDoctors! I need urgent help in Los Cabos.', '¡Hola, PharmacyDoctors! Necesito ayuda urgente en Los Cabos.']
  };
  function waUrl(topic, lang) { var m = MSG[topic] || MSG.team; return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(m[lang === 'es' ? 1 : 0]); }

  // ---------- text ----------
  function clean(s) {
    // No control characters; accents folded for matching (ñ kept as n).
    return String(s || '').replace(/[\u0000-\u001f\u007f]/g, ' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 500);
  }
  // Words that belong to one language only. Shared words (doctor, hotel, IV, NAD, botox, los cabos, clinic/clinica…) are in neither.
  var ES_ONLY = /\b(hola|buen[oa]s|necesito|necesitamos|quiero|queremos|quisiera|cuanto|cuanta|cuesta|cuestan|precios?|sueros?|sueroterapia|farmacia|medicinas?|medicamentos?|medic[oa]s?|doctora|telefono|numero|llamar|direccion|ubicacion|donde|horario|abren|cierran|grupo|despedida|boda|resaca|cruda|gracias|favor|enfermera|fiebre|dolor|estomago|somos|personas?|tengo|estoy|estamos|hablar|alguien|aqui|manana|hoy|un|una|unos|para|con|que|mi|mis|nos|ustedes|seis|siete|ocho|nueve|diez|labios|relleno|estetica|aclaramiento|manchas|cotizacion|entrega|domicilio|receta|seguro|aceptan|pago|pagar|tarjeta|efectivo|cancelar|reembolso|cubren|llegan|cerca|ayuda|urgente|clinica|videoconsulta|tambien|como|cual|esta|estan)\b/g;
  var EN_ONLY = /\b(hi|hello|hey|need|needs|want|would|like|my|the|how|much|what|where|when|is|are|do|does|can|could|you|your|we|i|me|to|at|for|of|and|with|please|price|prices|cost|delivered|delivery|deliver|medication|medications|medicine|medicines|pharmacy|people|guests|group|talk|speak|person|someone|human|accept|insurance|card|pay|cancel|refund|open|hours|thanks|thank|lip|lips|fillers?|skin|brightening|rejuvenation|aesthetic|treatment|six|seven|eight|nine|ten|help|urgent|near|clinic|video|call|phone|number|address|located)\b/g;
  function count(re, s) { var m = s.match(re); return m ? m.length : 0; }
  function detectLang(msg, current) {
    current = current === 'es' ? 'es' : 'en';
    var raw = String(msg || ''), s = clean(raw);
    var es = count(ES_ONLY, s) + (/[¿¡ñ]/i.test(raw) ? 2 : /[áéíóú]/i.test(raw) ? 1 : 0), en = count(EN_ONLY, s);
    if (es > en) return 'es';
    if (en > es) return 'en';
    return current;                       // ambiguous: keep the language in use
  }

  // ---------- intents, in priority order ----------
  var AES_T = [['lips', /\b(lips?|lip ?fillers?|labios?|relleno de labios|rellenos?)\b/], ['botox', /\b(botox|botulin\w*|toxina|wrinkles?|arrugas?|frown lines?)\b/],
    ['brightening', /\b(cosmelan|skin brightening|brighten\w*|aclaramiento|aclarar|manchas?|melasma|dark spots?|pigment\w*)\b/], ['rejuvenation', /\b(rejuven\w*|polynucleotides?|polinucleotidos?|radiesse|sculptra|collagen|colageno)\b/]];
  var DRIP = [['hangover-rescue', /\b(hangover|resaca|cruda|crudo)\b/], ['energy-b12', /\b(b12|jet ?lag|energy|energia|cansad[oa]|tired)\b/], ['immunity-armor', /\b(immun\w*|inmun\w*|defensas)\b/],
    ['beauty-glow', /\b(beauty glow|glow|glutathione|glutation)\b/], ['performance-recovery', /\b(performance|recovery|golf|workout|recuperacion)\b/], ['myers-cocktail', /\bmyers\b/], ['rapid-hydration', /\b(rapid hydration|dehydrat\w*|deshidrat\w*)\b/]];
  var NUM = '(\\d+|six|seven|eight|nine|ten|eleven|twelve|several|seis|siete|ocho|nueve|diez|once|doce|varias|varios)';
  var R = {
    emergency: /\b(chest pain|can'?t breathe|cannot breathe|not breathing|unconscious|seizure|stroke|heavy bleeding|bleeding a lot|overdose|suicid\w*|anaphyla\w*|dolor de pecho|no puedo respirar|no puede respirar|no respira|inconsciente|convulsi\w*|derrame|sangrado abundante|sangra mucho|sobredosis|emergenc\w*|911)\b/,
    human: /\b(talk|speak|chat) (to|with) (a |an |someone|somebody|a real|real|your|the)|\b(human|real person|live agent|an agent|agente|asesor\w*|operador\w*)\b|hablar con (una |un |alguien|el |la )|\b(persona real|una persona)\b/,
    aesthetic: /\b(aesthetic\w*|esthetic\w*|estetic\w*|cosmetic\w*|cosmetica|fillers?|relleno\w*|lips?|labios?|botox|botulin\w*|cosmelan|brighten\w*|aclaramiento|manchas?|melasma|rejuven\w*|polynucleotides?|polinucleotidos?|wrinkles?|arrugas?)\b/,
    nad: /\bnad\b|nad\+/,
    group: /\b(group|groups|grupo|grupos|bachelor\w*|bachelorette|wedding|weddings|boda|bodas|despedida|party of|friends|amigos|amigas|retreat|corporate)\b/.source,
    pharmacy: /\b(pharmac\w*|farmacia\w*|medications?|medicines?|medicamentos?|medicinas?|meds|prescriptions?|receta\w*|pills?|pastillas?|tablets?|refill|drugstore|deliver\w*|entrega\w*|catalog\w*|catalogo|in stock|stock|existencias?|ibuprofen\w*|paracetamol|acetaminophen|tylenol|advil|aspirin\w*|aspirina|dramamine|pepto\w*|imodium|loperamid\w*|electrolyt\w*|electrolit\w*|oral rehydration|rehydration salts|sunscreen|bloqueador|aloe|antihistamin\w*|benadryl|loratadin\w*|claritin|antiacid\w*|antacid\w*)\b/,
    video: /\b(video|videoconsult\w*|videollamada|telemedicine|telemedicina|online (consult\w*|doctor)|virtual (visit|consult\w*))\b/,
    nurse: /\b(nurse|enfermer[oa]s?|wound care|curaciones?|injections?|inyecciones?)\b/,
    imaging: /\b(x-?rays?|rayos ?x|radiograf\w*|imaging)\b/,
    insurance: /\b(insurance|insured|seguro|seguros|aseguradora|claim|reclamo|blue cross|cigna|aetna|geoblue|allianz)\b/,
    cancel: /\b(cancel\w*|refund\w*|reembols\w*|reschedul\w*|reprogram\w*)\b/,
    payment: /\b(pay|paying|payment|card|cards|credit|debit|cash|stripe|pago|pagar|pagos|tarjeta|tarjetas|efectivo|pesos|factura|invoice|receipt|recibo)\b/,
    location: /\b(where (is|are) (your|the) (clinic|office)|clinic (address|location)|address|located|directions|map|direccion|ubicacion|ubicados|como llego|donde (esta|estan|queda)|mapa)\b/,
    hours: /\b(hours|open|opening|close|closing|schedule|24\/7|horario|horarios|abren|abierto|cierran)\b/,
    coverage: /\b(cover|coverage|serve|come to|cabo san lucas|san jose|sjd|corridor|corredor|palmilla|pedregal|chileno|cabo real|puerto los cabos|costa azul|la paz|costa palmas|east cape|la ribera|todos santos|cobertura|cubren|llegan a|van a|yacht|yate|boat|barco|marina)\b/,
    iv: /\b(iv|ivs|drips?|suero\w*|sueroterapia|infusion\w*|hydrat\w*|hidrata\w*|dehydrat\w*|deshidrat\w*|hangover|resaca|cruda|myers|vitamin\w*|vitamina\w*|b12|immun\w*|glow|recovery|jet ?lag)\b/,
    doctor: /\b(doctors?|doctora?s?|docs?|physicians?|medic[oa]s?|house ?calls?|home visits?|consulta|consultation|sick|ill|fever|fiebre|pain|dolor|vomit\w*|diarrh\w*|diarrea|infection\w*|infeccion\w*|rash|sarpullido|cough|tos|flu|gripe|enferm[oa]s?|injur\w*|herida\w*|stomach|estomago|ear|oido|throat|garganta|urgent care)\b/,
    price: /\b(price|prices|pricing|cost|costs|how much|rates?|fee|fees|precio|precios|cuanto|cuesta|cuestan|tarifa\w*|costo)\b/,
    phone: /\b(phone|number|whats ?app|call you|telefono|numero|celular|whatsapp|contact\w*|contacto)\b/,
    thanks: /\b(thanks|thank you|thx|gracias)\b/,
    greet: /^(hi|hello|hey|hola|buen[oa]s|good (morning|afternoon|evening))\b/
  };
  var GROUP_RE = new RegExp(R.group + '|\\b' + NUM + '\\s+(people|persons|guests|friends|of us|adults|personas|huespedes|amig[oa]s|adultos)\\b');
  // "eight people at our villa" -> 8 (an estimate only; the booking form and the server set the price).
  var NUMW = { six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
  function headcount(s) {
    var m = new RegExp('\\b' + NUM + '\\s+(people|persons|guests|friends|of us|adults|personas|huespedes|amig[oa]s|adultos)\\b').exec(s);
    if (!m) return 0;
    var n = /^\d+$/.test(m[1]) ? parseInt(m[1], 10) : (NUMW[m[1]] || 0);
    return n > 0 && n <= 30 ? n : 0;
  }
  function treatment(s) { for (var i = 0; i < AES_T.length; i++) if (AES_T[i][1].test(s)) return AES_T[i][0]; return ''; }
  function drip(s) { for (var i = 0; i < DRIP.length; i++) if (DRIP[i][1].test(s)) return DRIP[i][0]; return ''; }
  var SYM = [['stomach', /\b(food poisoning|stomach\w*|diarrh\w*|vomit\w*|nause\w*|montezuma\w*|diarrea|estomago|intoxicaci\w*|nausea\w*|vomito\w*)\b/],
    ['sun', /\b(sunburn\w*|sun ?poisoning|sun ?stroke|heat ?exhaustion|quemadur\w* (de|por el) sol|insolacion|golpe de calor)\b/],
    ['cold', /\b(fever|flu|cold|cough\w*|sore throat|sinus\w*|fiebre|gripe|tos|dolor de garganta|resfriad\w*|sinusitis)\b/]];
  function symptom(s) { for (var i = 0; i < SYM.length; i++) if (SYM[i][1].test(s)) return SYM[i][0]; return ''; }

  function classify(msg) {
    var s = clean(msg);
    if (!s) return { intent: 'menu' };
    if (R.emergency.test(s)) return { intent: 'emergency' };
    if (R.human.test(s)) return { intent: 'human' };
    if (R.aesthetic.test(s) && !/\bglow\b/.test(s)) return { intent: 'aesthetic', treatment: treatment(s) };
    if (R.nad.test(s)) return { intent: 'nad' };
    if (GROUP_RE.test(s)) return { intent: 'group', n: headcount(s) };
    // A doctor visit with a price question is the doctor's price, not the general list.
    var doc = R.doctor.test(s), iv = R.iv.test(s);
    if (R.video.test(s)) return { intent: 'video' };
    // Pharmacy words win unless it is about IVs, or a doctor is asked for without anything to deliver.
    if (R.pharmacy.test(s) && !iv && (!doc || /\b(deliver\w*|pharmac\w*|farmacia\w*|entrega\w*|refill)\b/.test(s))) return { intent: 'pharmacy' };
    if (R.insurance.test(s)) return { intent: 'insurance' };
    if (R.cancel.test(s)) return { intent: 'cancel' };
    if (R.location.test(s)) return { intent: 'location' };
    if (R.nurse.test(s)) return { intent: 'nurse' };
    if (R.imaging.test(s)) return { intent: 'imaging' };
    // V8: a common traveler symptom (not an explicit IV or clinic request) gets the doctor first, then IV and pharmacy.
    var sy = symptom(s);
    if (sy && !/\b(iv|ivs|drips?|suero\w*|sueroterapia|infusion\w*|clinic|clinica)\b/.test(s)) return { intent: 'symptom', sym: sy, child: /\b(son|daughter|child|children|kid|kids|baby|toddler|infant|nino|nina|ninos|hijo|hija|hijos|bebe)\b/.test(s) };
    if (iv) return { intent: 'iv', drip: drip(s) };
    if (doc) return { intent: 'doctor', clinic: /\b(clinic|clinica|walk-?in|en la clinica)\b/.test(s) };
    if (R.payment.test(s)) return { intent: 'payment' };
    if (R.hours.test(s)) return { intent: 'hours' };
    if (R.coverage.test(s)) return { intent: 'coverage' };
    if (R.price.test(s)) return { intent: 'price' };
    if (R.phone.test(s)) return { intent: 'human' };
    if (R.thanks.test(s)) return { intent: 'thanks' };
    if (R.greet.test(s)) return { intent: 'greet' };
    return { intent: 'unknown' };
  }

  // ---------- replies (A–P) ----------
  var DRIP_NAMES = { 'rapid-hydration': 'Rapid Hydration', 'hangover-rescue': 'Hangover Rescue', 'myers-cocktail': 'Myers Cocktail', 'immunity-armor': 'Immunity Armor', 'energy-b12': 'Energy & B12', 'performance-recovery': 'Performance & Recovery', 'beauty-glow': 'Beauty Glow' };
  function reply(msg, opts) {
    opts = opts || {};
    var L = opts.quick ? (opts.lang === 'es' ? 'es' : 'en') : detectLang(msg, opts.lang);
    function t(en, es) { return L === 'es' ? es : en; }
    var c = classify(msg), r = { intent: c.intent, lang: L, reply: '', actions: [] };
    function act(o) { r.actions.push(o); }
    var WA_TEAM = { action: 'open_whatsapp', topic: 'team', href: waUrl('team', L), label: t('WhatsApp our team', 'WhatsApp al equipo') };
    var CALL = { action: 'call', href: 'tel:' + PHONE, label: t('Call now', 'Llamar ahora') };
    var PHARM_LIST = (L === 'es' ? '/es/farmacia-a-domicilio-cabo/' : '/pharmacy-delivery-cabo-san-lucas/') + '#list';
    switch (c.intent) {
      case 'emergency':   // O. No booking or payment buttons here.
        r.reply = t('If this is a life-threatening emergency, call 911 now. For urgent care that is not life-threatening, call our team.', 'Si es una emergencia que pone en riesgo la vida, llama al 911 ahora. Para atención urgente que no pone en riesgo la vida, llama a nuestro equipo.');
        act({ action: 'call', href: 'tel:911', label: t('Call 911', 'Llamar al 911'), primary: true }); act({ action: 'call', href: 'tel:' + PHONE, label: t('Call our team', 'Llamar al equipo') });
        break;
      case 'human':       // N.
        r.reply = t('Of course. Our bilingual team answers by phone and WhatsApp at ' + PHONE_TXT + '.', 'Claro. Nuestro equipo bilingüe atiende por teléfono y WhatsApp al ' + PHONE_TXT + '.');
        CALL.primary = true; act(CALL); act(WA_TEAM);
        break;
      case 'aesthetic': { // E.
        var tr = c.treatment;
        var A = {
          lips: t('Lip fillers have a reference price of $' + P.lips + ' USD.', 'El relleno de labios tiene un precio de referencia de $' + P.lips + ' USD.'),
          botox: t('Botox for the upper face has a reference price of $' + P.botox + ' USD; smaller areas start at $' + P.botoxSmall + '.', 'El bótox del tercio superior tiene un precio de referencia de $' + P.botox + ' USD; las zonas pequeñas, desde $' + P.botoxSmall + '.'),
          rejuvenation: t('Facial rejuvenation starts at $' + P.rejuv + ' USD (polynucleotides $' + P.pn + ').', 'El rejuvenecimiento facial va desde $' + P.rejuv + ' USD (polinucleótidos $' + P.pn + ').'),
          brightening: t('Skin brightening with Cosmelan has a reference price of $' + P.cosmelan.toLocaleString('en-US') + ' USD.', 'El aclaramiento con Cosmelan tiene un precio de referencia de $' + P.cosmelan.toLocaleString('en-US') + ' USD.')
        };
        var eval0 = t(' Dr. Rosibel Núñez Rojo evaluates you in person first and confirms the final price.', ' La Dra. Rosibel Núñez Rojo te valora en persona primero y confirma el precio final.');
        r.reply = tr ? A[tr] + eval0 : t('We offer lip fillers, Botox, facial rejuvenation and skin brightening, always after an in-person evaluation with Dr. Rosibel Núñez Rojo.', 'Ofrecemos relleno de labios, bótox, rejuvenecimiento facial y aclaramiento, siempre tras una valoración presencial con la Dra. Rosibel Núñez Rojo.');
        r.treatment = tr || '';
        act({ action: 'open_whatsapp', topic: tr || 'aesthetic', treatment: tr || 'help', href: waUrl(tr || 'aesthetic', L), label: t('Ask on WhatsApp', 'Preguntar por WhatsApp'), primary: true });
        act({ action: 'open_aesthetic_catalog', label: t('See treatments', 'Ver tratamientos') });
        break; }
      case 'nad':         // B (NAD+).
        r.reply = t('NAD+ IV is $' + P.nad + ' USD. It needs a doctor’s assessment first, so it is not charged when you book; our team confirms it with you.', 'El suero NAD+ cuesta $' + P.nad + ' USD. Requiere una valoración médica previa, así que no se cobra al reservar; nuestro equipo lo confirma contigo.');
        act({ action: 'open_booking', service: 'iv', drip: 'nad-plus', where: 'door', label: t('Request NAD+', 'Solicitar NAD+'), primary: true }); act({ action: 'open_iv_catalog', label: t('See all IVs', 'Ver todos los sueros') });
        break;
      case 'group':       // F.
        r.reply = t('For ' + P.groupMin + ' or more IVs at one address, each IV is $' + P.group + ' USD, tax included. Guests can mix drips; NAD+ is not part of the group rate.', 'Con ' + P.groupMin + ' sueros o más en un mismo domicilio, cada suero cuesta $' + P.group + ' USD, IVA incluido. Pueden combinarlos; el NAD+ no entra en el precio de grupo.');
        if (c.n >= P.groupMin) r.reply += ' ' + t('For ' + c.n + ' guests that is about $' + (c.n * P.group) + ' USD in total if everyone has one standard drip; the form shows the exact total.', 'Para ' + c.n + ' personas son unos $' + (c.n * P.group) + ' USD en total si cada una recibe un suero estándar; el formulario muestra el total exacto.');
        else if (c.n > 0) r.reply += ' ' + t('With ' + c.n + ', each IV is $' + P.iv + ' USD at your hotel or villa.', 'Con ' + c.n + ', cada suero cuesta $' + P.iv + ' USD en tu hotel o villa.');
        r.guests = c.n || 0;
        act({ action: 'open_group_catalog', label: t('Choose group IVs', 'Elegir sueros para el grupo'), primary: true }); act({ action: 'open_whatsapp', topic: 'group', href: waUrl('group', L), label: t('Ask on WhatsApp', 'Preguntar por WhatsApp') });
        break;
      case 'video':       // G.
        r.reply = t('A video consultation with one of our doctors is $' + P.video + ' USD. Choose a time and our team confirms it by WhatsApp.', 'Una videoconsulta con uno de nuestros doctores cuesta $' + P.video + ' USD. Elige un horario y el equipo te lo confirma por WhatsApp.');
        act({ action: 'open_booking', service: 'video', label: t('Book a video visit', 'Reservar videoconsulta'), primary: true });
        break;
      case 'pharmacy':    // D.
        r.reply = t('We can help arrange pharmacy delivery to your hotel or villa. Our team will confirm availability, the total and delivery time before payment. Free delivery on orders over $' + P.freeDelivery + ' USD.', 'Podemos llevar tu pedido de farmacia a tu hotel o villa. El equipo confirma disponibilidad, el total y el tiempo de entrega antes del pago. Envío gratis en pedidos de más de $' + P.freeDelivery + ' USD.');
        // V9: one product source. The catalog shows reference prices; I never say an item is in stock.
        r.reply += t(' Our full catalog shows reference prices; stock is confirmed by our team, and prescription medicines are only dispensed with a prescription.', ' El catálogo completo muestra precios de referencia; el equipo confirma existencias, y los medicamentos con receta solo se entregan con receta.');
        act({ action: 'open_whatsapp', topic: 'pharmacy', href: waUrl('pharmacy', L), label: t('Request on WhatsApp', 'Pedir por WhatsApp'), primary: true });
        act({ action: 'open_booking', service: 'pharmacy', form: true, label: t('Send a list online', 'Enviar una lista en línea') });
        act({ action: 'open_link', href: '/tienda/', label: t('Browse the full catalog', 'Ver el catálogo completo') });
        act({ action: 'open_link', href: (L === 'es' ? '/es/farmacia-a-domicilio-cabo/' : '/pharmacy-delivery-cabo-san-lucas/') + '#list', label: t('Traveler essentials list', 'Lista para viajeros') });
        break;
      case 'insurance':   // K.
        r.reply = t('We accept international travel and medical insurance from the US and Canada, subject to verifying your policy and coverage. You receive an itemized invoice in English for your claim.', 'Aceptamos seguros internacionales de viaje y gastos médicos de EE. UU. y Canadá, sujetos a verificar tu póliza y cobertura. Te damos una factura detallada en inglés para tu reclamo.');
        act({ action: 'open_link', href: '/travel-insurance-doctor-cabo/', label: t('How insurance works', 'Cómo funcionan los seguros'), primary: true }); act(WA_TEAM);
        break;
      case 'cancel':      // M.
        r.reply = t('If we cannot attend you, we refund 100%. For changes or cancellations, see our refund policy or message our team.', 'Si no podemos atenderte, te reembolsamos el 100 %. Para cambios o cancelaciones, consulta nuestra política o escribe al equipo.');
        act({ action: 'open_link', href: '/refund-policy/', label: t('Refund policy', 'Política de reembolso'), primary: true }); act(WA_TEAM);
        break;
      case 'location':    // H.
        r.reply = t('Our clinic is Cabo Walk-In Clinic, at Francisco I. Madero S/N, Centro, Cabo San Lucas (between Vicente Guerrero and Miguel Hidalgo), open 9 AM–11 PM. A doctor visit there is $' + P.clinic + ' USD and an IV drip $' + P.ivClinic + ' USD, tax included.', 'Nuestra clínica es Cabo Walk-In Clinic, en Francisco I. Madero S/N, Centro, Cabo San Lucas (entre Vicente Guerrero y Miguel Hidalgo), abierta de 9:00 a 23:00. La consulta ahí cuesta $' + P.clinic + ' USD y un suero $' + P.ivClinic + ' USD, IVA incluido.');
        act({ action: 'open_link', href: MAPS, external: true, label: t('Directions', 'Cómo llegar'), primary: true }); act({ action: 'open_booking', service: 'doctor', where: 'clinic', label: t('Book a clinic visit', 'Reservar en clínica') });
        act({ action: 'open_link', href: CWC, external: true, label: t('Clinic website', 'Sitio de la clínica') });
        break;
      case 'nurse':
        r.reply = t('A private nurse can visit your villa or hotel for wound care, injections or monitoring. We send you a quote first; nothing is charged online.', 'Una enfermera privada puede ir a tu villa u hotel para curaciones, inyecciones o monitoreo. Primero te enviamos una cotización; no se cobra nada en línea.');
        act({ action: 'open_booking', service: 'nurse', label: t('Request a nurse', 'Solicitar enfermera'), primary: true });
        break;
      case 'imaging':
        r.reply = t('We offer portable X-rays at your location when feasible. We send you a quote first; nothing is charged online.', 'Ofrecemos rayos X portátiles en tu ubicación cuando es posible. Primero te enviamos una cotización; no se cobra nada en línea.');
        act({ action: 'open_booking', service: 'imaging', label: t('Request an X-ray quote', 'Cotizar rayos X'), primary: true });
        break;
      case 'iv': {        // B.
        var d = c.drip;
        r.reply = d ? t(DRIP_NAMES[d] + ' is $' + P.iv + ' USD at your hotel or villa, or $' + P.ivClinic + ' at our clinic. Our nurse confirms it suits you before starting.', DRIP_NAMES[d] + ' cuesta $' + P.iv + ' USD en tu hotel o villa, o $' + P.ivClinic + ' en la clínica. La enfermera confirma que es adecuado para ti antes de empezar.')
          : t('Our mobile IV treatments start at $' + P.iv + ' USD at your hotel or villa. You can explore the available IV options and choose your preferred time.', 'Nuestros sueros a domicilio empiezan en $' + P.iv + ' USD en tu hotel o villa. Puedes ver las opciones disponibles y elegir tu horario.');
        if (d) act({ action: 'open_booking', service: 'iv', drip: d, where: 'door', label: t('Book ', 'Reservar ') + DRIP_NAMES[d], primary: true });
        act({ action: 'open_iv_catalog', label: t('Choose an IV', 'Elegir suero'), primary: !d }); act({ action: 'open_group_catalog', label: t('Group IV Therapy', 'Sueros para grupos') });
        break; }
      case 'doctor':      // A.
        r.reply = c.clinic ? t('A doctor visit at our downtown clinic is $' + P.clinic + ' USD, tax included (open 9 AM–11 PM).', 'La consulta en nuestra clínica del centro cuesta $' + P.clinic + ' USD, IVA incluido (abierta de 9:00 a 23:00).')
          : t('An English-speaking doctor can visit your hotel or villa for $' + P.doctor + ' USD, tax included. You can request the next available visit or choose a preferred time.', 'Un doctor puede ir a tu hotel o villa por $' + P.doctor + ' USD, IVA incluido. Puedes pedir la primera disponibilidad o elegir un horario.');
        act({ action: 'open_booking', service: 'doctor', where: c.clinic ? 'clinic' : 'door', label: t('Book Now', 'Reservar'), primary: true });
        act({ action: 'open_whatsapp', topic: 'doctor', href: waUrl('doctor', L), label: t('Ask on WhatsApp', 'Preguntar por WhatsApp') });
        act({ action: 'open_link', href: PHARM_LIST, label: t('Medicine delivered to you', 'Medicinas a tu puerta') });
        break;
      case 'symptom': {   // V8: doctor first; IV and pharmacy as the next step, never as a diagnosis.
        var ivFor = c.sym === 'cold' ? 'immunity-armor' : 'rapid-hydration';
        r.reply = t('Sorry you’re not feeling well. A doctor can see you at your hotel or villa for $' + P.doctor + ' USD (or $' + P.clinic + ' at our clinic), tax included, and prescribe treatment if you need it; we deliver the medicine to you.',
          'Lamento que te sientas mal. Un doctor puede verte en tu hotel o villa por $' + P.doctor + ' USD (o $' + P.clinic + ' en la clínica), IVA incluido, y recetarte tratamiento si lo necesitas; te llevamos las medicinas.');
        if (c.child) ivFor = '';   // no IV suggestion for a child: the doctor decides
        if (c.sym === 'stomach' && ivFor) r.reply += t(' If you are dehydrated, the doctor may suggest an IV for fluids (Rapid Hydration, $' + P.iv + ').', ' Si estás deshidratado/a, el doctor puede sugerir un suero (Rapid Hydration, $' + P.iv + ').');
        if (c.sym === 'sun' && ivFor) r.reply += t(' After too much sun or heat, the Rapid Hydration IV ($' + P.iv + ') replaces fluids, and we deliver aloe and after-sun care.', ' Tras mucho sol o calor, el suero Rapid Hydration ($' + P.iv + ') repone líquidos, y te llevamos aloe y productos para después del sol.');
        if (c.sym === 'cold' && ivFor) r.reply += t(' The doctor checks you first; the Immunity Armor IV ($' + P.iv + ') is an option once you are assessed.', ' El doctor te revisa primero; el suero Immunity Armor ($' + P.iv + ') es una opción después de la valoración.');
        r.reply += t(' If it is severe (trouble breathing, confusion, blood, or a very high fever in a child), call 911.', ' Si es grave (dificultad para respirar, confusión, sangrado o fiebre muy alta en un niño), llama al 911.');
        r.sym = c.sym;
        act({ action: 'open_booking', service: 'doctor', where: 'door', label: t('Book a doctor', 'Reservar doctor'), primary: true });
        if (ivFor) act({ action: 'open_booking', service: 'iv', drip: ivFor, where: 'door', label: t('Book ', 'Reservar ') + DRIP_NAMES[ivFor] });
        act({ action: 'open_link', href: PHARM_LIST, label: t('Pharmacy delivery', 'Farmacia a domicilio') });
        break; }
      case 'payment':     // L.
        r.reply = t('Prices are in USD, tax included, and we take cards. Doctor visits and IV drips booked online are paid when you book through secure Stripe checkout; pharmacy orders are quoted before you pay.', 'Los precios son en USD, IVA incluido, y aceptamos tarjetas. Las consultas y los sueros que reservas en línea se pagan al reservar con pago seguro de Stripe; los pedidos de farmacia se cotizan antes de pagar.');
        act({ action: 'menu', label: t('Book a service', 'Reservar un servicio'), primary: true }); act(WA_TEAM);
        break;
      case 'hours':       // I.
        r.reply = t('Our clinic, Cabo Walk-In Clinic in downtown Cabo San Lucas, is open 9 AM–11 PM. You can send a request any time by WhatsApp or phone, and our team confirms the visit time with you.', 'Nuestra clínica, Cabo Walk-In Clinic en el centro de Cabo San Lucas, abre de 9:00 a 23:00. Puedes enviar una solicitud a cualquier hora por WhatsApp o teléfono y el equipo te confirma el horario.');
        act(WA_TEAM); act(CALL);
        break;
      case 'coverage':    // J.
        r.reply = t('We come to hotels, villas and yachts across Los Cabos: Cabo San Lucas, Pedregal, the Tourist Corridor, Palmilla, San José del Cabo and Puerto Los Cabos. In La Paz and Costa Palmas we offer IV therapy, pharmacy delivery and video consultations on request.', 'Vamos a hoteles, villas y yates en todo Los Cabos: Cabo San Lucas, Pedregal, el Corredor Turístico, Palmilla, San José del Cabo y Puerto Los Cabos. En La Paz y Costa Palmas ofrecemos sueros, farmacia a domicilio y videoconsultas bajo solicitud.');
        act({ action: 'menu', label: t('Book a service', 'Reservar un servicio'), primary: true }); act(WA_TEAM);
        break;
      case 'price':       // C.
        r.reply = t('All prices in USD, tax included: doctor at your hotel $' + P.doctor + ', at the clinic $' + P.clinic + ', by video $' + P.video + '. IV drips $' + P.iv + ' at your hotel or $' + P.ivClinic + ' at the clinic; $' + P.group + ' each for ' + P.groupMin + '+ at one address. Pharmacy orders are quoted first.',
          'Todos los precios en USD, IVA incluido: doctor en tu hotel $' + P.doctor + ', en la clínica $' + P.clinic + ', por video $' + P.video + '. Sueros $' + P.iv + ' en tu hotel o $' + P.ivClinic + ' en la clínica; $' + P.group + ' c/u con ' + P.groupMin + '+ en un domicilio. La farmacia se cotiza primero.');
        act({ action: 'menu', label: t('Book a service', 'Reservar un servicio'), primary: true }); act({ action: 'open_link', href: '/prices/', label: t('All prices', 'Todos los precios') });
        break;
      case 'thanks':
        r.reply = t('You’re welcome! Anything else I can help with?', '¡Con gusto! ¿Te ayudo con algo más?');
        act({ action: 'menu', label: t('Back to menu', 'Volver al menú') });
        break;
      case 'greet': case 'menu':
        r.reply = t('Hi! How can I help you today?', '¡Hola! ¿Cómo puedo ayudarte hoy?');
        act({ action: 'menu', label: t('Show options', 'Ver opciones'), primary: true });
        break;
      default:            // P.
        r.reply = t('I’m not sure I understood. I can help you book a doctor, IV therapy, pharmacy delivery or aesthetic treatments — or our team can help you directly.', 'No estoy segura de haber entendido. Puedo ayudarte a reservar un doctor, sueros, farmacia a domicilio o tratamientos estéticos, o nuestro equipo puede ayudarte directamente.');
        act({ action: 'menu', label: t('Back to menu', 'Volver al menú'), primary: true }); act(WA_TEAM);
    }
    // V8: the place the guest chose on the site ("Staying at…"), only its name; never a room or health detail.
    var stay = String(opts.stay || '').replace(/[<>]/g, '').slice(0, 80).trim();
    if (stay && (c.intent === 'symptom' || c.intent === 'pharmacy' || c.intent === 'iv' || (c.intent === 'doctor' && !c.clinic))) {
      r.reply += t(' We come to you at ' + stay + '.', ' Vamos a ' + stay + '.');
      r.stay = stay;
    }
    return r;
  }

  var api = { reply: reply, classify: classify, detectLang: detectLang, waUrl: waUrl, PRICES: P, MSG: MSG };
  root.pdSofiaBrain = api;
  // Older callers: pdSofiaReply(text) answers in the page's language.
  root.pdSofiaReply = function (msg) { var l = root.document ? ((root.document.documentElement.lang || '').toLowerCase().indexOf('es') === 0 ? 'es' : 'en') : 'en'; return reply(msg, { lang: l }); };
})(typeof window !== 'undefined' ? window : globalThis);
