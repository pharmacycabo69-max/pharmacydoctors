// One source for the pharmacy request list (V7) and the site search.
//
// This is a list of things guests ask for, not a stock list: no prices, no availability, no doses, no SKUs.
// The pharmacy team confirms the exact product, presentation, stock, prescription needs, price, fee and ETA
// before anything is paid. Prescription-only and controlled medicines are never listed here.
// Terms come from the strategy package (datos/Catalogo_busquedas.csv, 15 Dec 2026). Aliases are search terms only:
// a brand name finds the generic line and the other way round, but nothing is substituted automatically.
//
// CATS: [id, English, Spanish]
// ITEMS: [category id, English name, Spanish name, search-only aliases]
// SERVICES: [id, English, Spanish, EN page, ES page, data-book spec ('' = just the page), extra search words, EN note, ES note]

export const CATS = [
  ['pain', 'Pain & fever', 'Dolor y fiebre'],
  ['cold', 'Cold & flu', 'Gripe y resfriado'],
  ['stomach', 'Stomach', 'Estómago'],
  ['allergy', 'Allergy', 'Alergia'],
  ['motion', 'Motion sickness', 'Mareo'],
  ['hydration', 'Hydration', 'Hidratación'],
  ['sun', 'Sun protection', 'Protección solar'],
  ['aftersun', 'After sun', 'Después del sol'],
  ['firstaid', 'First aid', 'Primeros auxilios'],
  ['baby', 'Baby & kids', 'Bebés y niños'],
  ['women', 'Women’s health', 'Salud femenina'],
  ['personal', 'Personal care', 'Cuidado personal'],
  ['eye', 'Eye care', 'Ojos'],
  ['travel', 'Travel essentials', 'Para el viaje'],
  ['skin', 'Skin care', 'Piel'],
  ['equipment', 'Medical equipment', 'Equipo médico']
];

export const ITEMS = [
  ['pain', 'Paracetamol (acetaminophen)', 'Paracetamol', 'acetaminophen tylenol tempra'],
  ['pain', 'Ibuprofen', 'Ibuprofeno', 'advil motrin'],
  ['pain', 'Thermometer', 'Termómetro', 'temperature'],
  ['pain', 'Cold pack', 'Compresa fría', 'ice pack'],
  ['cold', 'Saline nasal spray', 'Solución salina nasal', 'nasal spray'],
  ['cold', 'Cough drops', 'Pastillas para la garganta', 'lozenges sore throat'],
  ['cold', 'Tissues', 'Pañuelos desechables', 'kleenex'],
  ['cold', 'Honey lozenges', 'Pastillas de miel', ''],
  ['cold', 'Cold & flu relief', 'Antigripal', 'cold medicine flu medicine resfriado'],
  ['stomach', 'Bismuth subsalicylate', 'Subsalicilato de bismuto', 'pepto bismol pepto'],
  ['stomach', 'Loperamide', 'Loperamida', 'imodium diarrhea diarrea'],
  ['stomach', 'Antacid', 'Antiácido', 'heartburn acidez agruras tums'],
  ['stomach', 'Probiotic', 'Probiótico', ''],
  ['stomach', 'Oral rehydration salts', 'Sales de rehidratación oral', 'ors vida suero oral'],
  ['allergy', 'Loratadine', 'Loratadina', 'claritin'],
  ['allergy', 'Fexofenadine', 'Fexofenadina', 'allegra'],
  ['allergy', 'Cetirizine', 'Cetirizina', 'zyrtec'],
  ['allergy', 'Saline nasal rinse', 'Lavado nasal', 'neti'],
  ['motion', 'Dimenhydrinate', 'Dimenhidrinato', 'dramamine biodramina seasick boat'],
  ['motion', 'Motion sickness bands', 'Pulseras para el mareo', 'sea band'],
  ['motion', 'Ginger candies', 'Caramelos de jengibre', ''],
  ['hydration', 'Pedialyte', 'Pedialyte', 'electrolytes electrolitos'],
  ['hydration', 'Electrolit', 'Electrolit', 'electrolyte drink suero oral'],
  ['hydration', 'Oral rehydration solution', 'Suero rehidratante', 'ors'],
  ['hydration', 'Bottled water', 'Agua embotellada', 'water agua'],
  ['sun', 'Sunscreen', 'Protector solar', 'bloqueador sunblock spf fps'],
  ['sun', 'Mineral sunscreen', 'Protector solar mineral', 'reef safe zinc'],
  ['sun', 'Sunscreen SPF 50', 'Protector solar FPS 50', 'spf50 fps50'],
  ['sun', 'Lip balm with SPF', 'Bálsamo labial con FPS', 'lip spf'],
  ['aftersun', 'After-sun lotion', 'Loción para después del sol', 'aftersun postsolar sunburn quemadura'],
  ['aftersun', 'Aloe vera gel', 'Gel de aloe vera', 'aloe sabila'],
  ['aftersun', 'Fragrance-free moisturizer', 'Crema hidratante sin fragancia', ''],
  ['firstaid', 'Bandages', 'Curitas', 'band aid band-aid venditas'],
  ['firstaid', 'Gauze', 'Gasas', ''],
  ['firstaid', 'Medical tape', 'Cinta médica', 'micropore'],
  ['firstaid', 'Antiseptic', 'Antiséptico', 'alcohol iodine yodo'],
  ['firstaid', 'Blister patches', 'Parches para ampollas', 'compeed'],
  ['baby', 'Diapers', 'Pañales', 'nappies huggies'],
  ['baby', 'Baby wipes', 'Toallitas húmedas', 'wipes'],
  ['baby', 'Baby sunscreen', 'Protector solar infantil', 'kids sunscreen'],
  ['baby', 'Infant formula', 'Fórmula infantil', 'formula leche'],
  ['baby', 'Digital thermometer', 'Termómetro digital', ''],
  ['women', 'Menstrual pads', 'Toallas sanitarias', 'pads'],
  ['women', 'Tampons', 'Tampones', ''],
  ['women', 'Pregnancy test', 'Prueba de embarazo', ''],
  ['women', 'Intimate wash', 'Higiene íntima', ''],
  ['personal', 'Toothbrush', 'Cepillo de dientes', ''],
  ['personal', 'Toothpaste', 'Pasta de dientes', 'pasta dental'],
  ['personal', 'Deodorant', 'Desodorante', ''],
  ['personal', 'Shampoo', 'Champú', 'shampoo'],
  ['personal', 'Condoms', 'Condones', 'preservativos'],
  ['eye', 'Contact lens solution', 'Solución para lentes de contacto', 'renu opti-free'],
  ['eye', 'Artificial tears', 'Lágrimas artificiales', 'eye drops gotas'],
  ['eye', 'Sleep mask', 'Antifaz', 'eye mask'],
  ['travel', 'Insect repellent', 'Repelente de insectos', 'off deet mosquito mosquitos'],
  ['travel', 'Hand sanitizer', 'Gel antibacterial', 'gel'],
  ['travel', 'Travel toiletries', 'Artículos de viaje', ''],
  ['travel', 'Earplugs', 'Tapones para oídos', ''],
  ['skin', 'Moisturizer', 'Crema hidratante', 'lotion lubriderm'],
  ['skin', 'Gentle cleanser', 'Limpiador suave', 'cetaphil'],
  ['skin', 'Petroleum jelly', 'Vaselina', 'vaseline'],
  ['skin', 'Lip balm', 'Bálsamo labial', 'chapstick'],
  ['equipment', 'Blood pressure monitor', 'Baumanómetro', 'bp monitor presion'],
  ['equipment', 'Pulse oximeter', 'Oxímetro', 'oximeter'],
  ['equipment', 'Glucose meter', 'Glucómetro', 'glucometer'],
  ['equipment', 'Crutches', 'Muletas', ''],
  ['equipment', 'Compression socks', 'Medias de compresión', 'flight socks']
];

export const SERVICES = [
  ['doctor', 'Doctor at your hotel or villa', 'Doctor en tu hotel o villa', '/home-doctor-cabo-san-lucas/', '/es/doctor-a-domicilio-cabo/', 'service=doctor&where=door', 'doctor physician house call home doctor hotel doctor english speaking sick fever medico doctora consulta enfermo', '$189 USD', '$189 USD'],
  ['iv', 'IV therapy at your hotel', 'Sueroterapia en tu hotel', '/iv-therapy-cabo/', '/es/sueroterapia-a-domicilio-cabo/', 'service=iv', 'iv drip drips suero sueros sueroterapia infusion hydration hidratacion vitamins', 'From $159 USD', 'Desde $159 USD'],
  ['rapid-hydration', 'Rapid Hydration IV', 'Suero Rapid Hydration', '/rapid-hydration/', '/rapid-hydration/', 'drip=rapid-hydration', 'dehydration deshidratacion', '$159 USD', '$159 USD'],
  ['hangover-rescue', 'Hangover Rescue IV', 'Suero para la resaca', '/hangover-rescue/', '/hangover-rescue/', 'drip=hangover-rescue', 'hangover resaca cruda', '$159 USD', '$159 USD'],
  ['myers-cocktail', 'Myers Cocktail IV', 'Suero Myers Cocktail', '/myers-cocktail/', '/myers-cocktail/', 'drip=myers-cocktail', 'myers', '$159 USD', '$159 USD'],
  ['energy-b12', 'Energy & B12 IV', 'Suero Energy & B12', '/energy-b12/', '/energy-b12/', 'drip=energy-b12', 'energy b12 jet lag jetlag energia cansancio', '$159 USD', '$159 USD'],
  ['immunity-armor', 'Immunity Armor IV', 'Suero Immunity Armor', '/immunity-armor/', '/immunity-armor/', 'drip=immunity-armor', 'immunity inmunidad defensas', '$159 USD', '$159 USD'],
  ['beauty-glow', 'Beauty Glow IV', 'Suero Beauty Glow', '/beauty-glow/', '/beauty-glow/', 'drip=beauty-glow', 'beauty glow glutathione glutation', '$159 USD', '$159 USD'],
  ['performance-recovery', 'Performance & Recovery IV', 'Suero Performance & Recovery', '/performance-recovery/', '/performance-recovery/', 'drip=performance-recovery', 'performance recovery muscle golf recuperacion', '$159 USD', '$159 USD'],
  ['nad', 'NAD+ IV (assessment first)', 'Suero NAD+ (valoración previa)', '/nad-plus-iv-therapy-cabo/', '/nad-plus-iv-therapy-cabo/', 'service=nad', 'nad nad+', '$279 USD', '$279 USD'],
  ['group', 'Group IV (6 or more)', 'Sueros para grupos (6 o más)', '/group-iv-therapy-cabo/', '/es/sueros-para-grupos-cabo/', 'service=group', 'group grupo bachelorette bachelor wedding boda despedida party villa friends', '$119 USD each', '$119 USD c/u'],
  ['video', 'Video consultation', 'Videoconsulta', '/video-doctor-consultation-cabo/', '/video-doctor-consultation-cabo/', 'service=video', 'video telemedicine online virtual videollamada telemedicina', '$59 USD', '$59 USD'],
  ['clinic', 'Clinic visit in Cabo San Lucas', 'Consulta en clínica en Cabo San Lucas', '/walk-in-clinic-cabo-san-lucas/', '/walk-in-clinic-cabo-san-lucas/', 'service=clinic', 'clinic walk-in walk in clinica consultorio urgent care urgencias', '$99 USD', '$99 USD'],
  ['imaging', 'X-ray & imaging', 'Rayos X e imagen', '/x-ray-imaging-cabo-san-lucas/', '/x-ray-imaging-cabo-san-lucas/', 'service=imaging', 'x-ray xray x ray rayos radiografia imaging ultrasound', 'Quote first', 'Cotización'],
  ['nurse', 'Private nurse', 'Enfermera privada', '/private-nurse-care-villa-cabo/', '/private-nurse-care-villa-cabo/', 'service=nurse', 'nurse enfermera wound injection curacion inyeccion', 'Quote first', 'Cotización'],
  ['airbnb', 'Doctor at an Airbnb or villa', 'Doctor en Airbnb o villa', '/airbnb-doctor-cabo/', '/airbnb-doctor-cabo/', '', 'airbnb vrbo rental villa casa', '$189 USD', '$189 USD'],
  ['insurance', 'Travel insurance', 'Seguro de viaje', '/travel-insurance-doctor-cabo/', '/travel-insurance-doctor-cabo/', '', 'insurance seguro claim reembolso invoice factura', '', ''],
  ['aesthetic', 'Aesthetic medicine', 'Medicina estética', '/aesthetic-medicine-cabo/', '/aesthetic-medicine-cabo/', '', 'botox fillers lips labios relleno estetica', 'Evaluation first', 'Valoración previa'],
  ['pharmacy', 'Pharmacy delivery', 'Farmacia a domicilio', '/pharmacy-delivery-cabo-san-lucas/', '/es/farmacia-a-domicilio-cabo/', '', 'pharmacy farmacia drugstore delivery entrega medicine medicina medication medicamento', 'Quote first', 'Cotización'],
  ['hotels', 'Find your hotel', 'Busca tu hotel', '/pharmacy-delivery-cabo-hotels/', '/pharmacy-delivery-cabo-hotels/', '', 'hotel resort villa directory directorio', '', ''],
  ['prices', 'Prices', 'Precios', '/prices/', '/prices/', '', 'price prices precio precios cost costo how much cuanto', '', '']
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The request list as static HTML: crawlable, works as a plain list without JavaScript; assets/v7.js adds search,
// filters and quantities. `form` says what the "Use this list" button does: 'inline' fills the quote form on the
// page (#quote), 'sheet' opens the pharmacy form in the booking sheet.
export function listHtml(lang, form) {
  const es = lang === 'es', t = (en, sp) => (es ? sp : en);
  const cats = CATS.map(([id, en, sp]) => `<button type="button" class="pd7-chip" data-cat="${id}" aria-pressed="false">${esc(t(en, sp))}</button>`).join('');
  const items = ITEMS.map(([c, en, sp, al]) => {
    const name = t(en, sp), other = es ? en : sp;
    return `<li data-cat="${c}" data-k="${esc(`${en} ${sp} ${al}`.toLowerCase())}"><span class="pd7-n">${esc(name)}</span><small>${esc(other === name ? '' : other)}</small><button type="button" class="pd7-add" data-n="${esc(name)}">${t('Add', 'Agregar')}<span class="sr"> ${esc(name)}</span></button></li>`;
  }).join('');
  return `<section class="s5 pd7-list" id="list" aria-labelledby="list-h" data-form="${form}" data-lang="${lang}"><div class="w5">
<h2 id="list-h">${t('Build your list', 'Arma tu lista')}</h2>
<p class="pd7-lead">${t('Search by brand or ingredient, in English or Spanish. This is not a stock list: we confirm the exact product, availability, any prescription needed, the price and the delivery time before you pay.', 'Busca por marca o ingrediente, en inglés o español. No es una lista de existencias: confirmamos el producto exacto, la disponibilidad, si necesita receta, el precio y el tiempo de entrega antes de que pagues.')}</p>
<div class="pd7-stay" data-pd7-stay></div>
<form class="pd7-q" role="search" onsubmit="return false"><label class="sr" for="pd7-q">${t('Search the pharmacy list', 'Buscar en la lista de farmacia')}</label><input id="pd7-q" class="in5" type="search" autocomplete="off" enterkeyhint="search" placeholder="${t('Tylenol, Pedialyte, sunscreen…', 'Paracetamol, Electrolit, bloqueador…')}"></form>
<div class="pd7-chips" role="group" aria-label="${t('Categories', 'Categorías')}"><button type="button" class="pd7-chip" data-cat="" aria-pressed="true">${t('All', 'Todo')}</button>${cats}</div>
<ul class="pd7-items">${items}</ul>
<div class="pd7-none" hidden><p>${t('Not on the list? Add the exact name and our pharmacist checks it.', '¿No está en la lista? Agrega el nombre exacto y el farmacéutico lo revisa.')}</p><button type="button" class="b5 b5-ghost pd7-free"></button></div>
<div class="pd7-cart" hidden aria-live="polite"><h3>${t('Your list', 'Tu lista')}</h3><ul class="pd7-lines"></ul><button type="button" class="b5 pd7-use">${t('Get a quote for this list', 'Cotizar esta lista')}</button><p class="fine5">${t('No payment now. Prescription medicines need a valid prescription; we never substitute a brand or strength without asking you.', 'No pagas ahora. Los medicamentos con receta requieren una receta válida; nunca cambiamos marca ni concentración sin preguntarte.')}</p></div>
</div></section>`;
}
