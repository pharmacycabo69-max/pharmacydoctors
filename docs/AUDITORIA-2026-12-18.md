# Auditoría de pharmacydoctors.com — 18 dic 2026

Sitio en producción con la V6 y la V7 (commit cfd4aac y siguientes del blog).
Fuentes: Search Console (28 días, 19 nov–16 dic), Google en vivo (gl=mx, en), medición propia de velocidad (Edge, celular 390 px, CPU 4× más lenta, 4G lento, mediana de 3), código del repositorio y `CLAUDE.md` de Cabo Walk-In Clinic.

## 1. Resumen

El sitio está técnicamente bien: es rápido, está indexado y cobra en línea. No vende en línea por tres razones que están fuera del código:

1. **Casi no llega gente de Google:** 22 clics en 28 días. Con una conversión normal (2–5 %) eso da menos de una reserva al mes.
2. **La gente que llega busca farmacia, y la farmacia no se cobra en línea.** Las búsquedas de doctor y sueros, que sí se cobran, casi no traen visitas.
3. **La ficha de Google Maps de PharmacyDoctors (5.0, 17 reseñas) no tiene sitio web.** Quien la ve no puede llegar al sitio para reservar, y el teléfono de la ficha no es el del sitio.

## 2. Cobro en línea

| Punto | Estado |
|---|---|
| Stripe | Modo live, aviso del comercio visible (PharmacyDoctors, Madero, Centro). Propina 0 por defecto |
| Se cobra en línea | Doctor ($189 hotel, $99 clínica), 7 sueros ($159 / $129 / $119 grupo) |
| No se cobra en línea | Farmacia, NAD+ (después de la valoración), video, enfermería, rayos X, estética |
| Flujo probado | Selección → datos → Stripe (simulado), cancelación con reintento, errores. 37/37 + 55/55 |
| Analítica de conversiones | El sitio envía `begin_checkout`, `purchase` y `generate_lead` a G-2SVKB0616K. Esa propiedad no está en la cuenta de Analytics de pharmacycabo69, así que no se pudo comprobar si alguien inició un pago |

Lo que falta:
- **Prueba real de punta a punta:** una reserva real del dueño (por ejemplo, un suero en clínica de $129) y su reembolso desde Stripe, para confirmar que el dinero llega, que el correo al equipo llega y que la cuenta de Stripe no tiene verificaciones pendientes. Solo el dueño puede hacerla.
- **Cobro de farmacia:** cotizar por WhatsApp y mandar un enlace de pago (Stripe Payment Link) por el monto confirmado. Antes hay que confirmar con Stripe que acepta venta de productos de farmacia sin receta; los medicamentos con receta son negocio restringido.
- **Acceso a la propiedad de Analytics** de PharmacyDoctors, para medir el embudo.

## 3. Posicionamiento (Search Console, 28 días)

22 clics · 2.094 impresiones · CTR 1,1 % · posición media 10. En los 90 días anteriores fueron 112 clics.

| Búsqueda | Impresiones | Posición |
|---|---|---|
| pharmacy near me | 68 | 9,0 |
| cabo doctor concierge | 60 | 50 |
| farmacia 24 horas cabo san lucas | 24 | 3,3 (0 clics) |
| iv hangover near me | 21 | 9,8 |
| pharmacy in cabo san lucas | 18 | 9,3 |
| iv therapy cabo | 8 | 11,8 |

| Página | Clics | Impresiones | Posición |
|---|---|---|---|
| / | 8 | 343 | 9,6 |
| /insect-bites-mosquitoes-cabo/ | 4 | 363 | 6,3 |
| /iv-therapy-cabo/ | 2 | 103 | 12,0 |
| /es/farmacia-a-domicilio-cabo/ | 1 | 171 | 7,1 |
| /home-doctor-cabo-san-lucas/ | 1 | 58 | 22,3 |
| /pharmacies-in-cabo-san-lucas/ | 0 | 344 | 8,5 |

Google en vivo:
- **«iv therapy cabo san lucas»:** PharmacyDoctors sale 8.º. Arriba están Blue Net, ivtherapycabo.mx, Drip Hydration, Pure Cabo, Liquid Lounge, Cabo Nursing Care y The Drip Spa; hay 2 anuncios.
- **«doctor house call cabo san lucas»:** PharmacyDoctors no aparece. Cabo Walk-In Clinic sí aparece, en el mapa.
- **«pharmacy doctors cabo san lucas»:** sale la ficha de Maps de PharmacyDoctors (5.0, 17 reseñas, categoría Farmacia, «Open 24 hours», teléfono 624 405 0441, **sin sitio web**). En la misma página aparecen CMC Pharmacy y CVU Pharmacy, que son otras marcas del dueño.

Indexación: 84 páginas indexadas. Los «duplicados» son copias antiguas sin www y los 404 son URLs viejas de WordPress. No hay errores que corregir en el sitio.

## 4. Velocidad (celular, 4G lento)

| Página | LCP | CLS | Peso |
|---|---|---|---|
| Portada | 1,4 s | 0 | 178 KB |
| Doctor | 2,0 s | 0 | 167 KB |
| Sueros | 1,7 s | 0 | 415 KB |
| Farmacia | 1,7 s | 0 | 171 KB |
| San José | 1,8 s | 0 | 135 KB |
| Reservar | 1,0 s | 0 | 126 KB |
| Artículo de blog | 2,8 s | 0 | 265 KB |

Todo está dentro del umbral «bueno» de Google (LCP menor de 2,5 s), salvo el artículo del blog. La página de sueros pesa más por las fotos.

## 5. Entidad de marca

| Señal | Estado |
|---|---|
| Ficha de Google (PharmacyDoctors) | Existe, 5.0 con 17 reseñas. **Sin sitio web**. Desde la cuenta pharmacycabo69 aparece «Own this business?», o sea que la administra otra cuenta |
| Teléfono | Ficha: 624 405 0441. Sitio: +52 624 226 1023, que **es el mismo de Cabo Walk-In Clinic** |
| Horario | Ficha: 24 horas. Sitio: clínica de 9 a 23 y WhatsApp 24/7 |
| Dirección | Igual en la ficha, el sitio y Cabo Walk-In Clinic (Francisco I. Madero, Centro, sin número) |
| Datos estructurados | Physician, OfferCatalog y FAQ. **Sin `sameAs`** (ficha de Google, Facebook, Instagram) ni logo de organización |
| Otras marcas del dueño | CMC, CVU, RMC, cabopharmacy, pharmacycabo y Cabo Walk-In Clinic venden lo mismo y compiten en las mismas búsquedas |

## 6. Cabo Walk-In Clinic

Situación:
- **Mismo equipo y precios:** las dos marcas comparten doctores, precios, dirección y teléfono.
- **Quién aparece en Google:** para búsquedas de doctor, Google muestra la ficha de la clínica. Para sueros, quien posiciona es PharmacyDoctors (8.º).
- **Regla de la clínica:** su `CLAUDE.md` prohíbe enlaces entre los sitios de farmacia y la clínica, porque la cuenta de Google Ads de la clínica fue suspendida por anunciar sitios de farmacia sin certificación.
- **Enlaces que ya existen:** PharmacyDoctors enlaza a cabowalkinclinic.com/about/ en 2 páginas (doctor a domicilio y nosotros). El enlace es de ida, no de vuelta.

Recomendación: **no redirigir, sí aclarar.**
- **Una marca por servicio:**
  - Doctor y clínica → Cabo Walk-In Clinic.
  - Farmacia y sueros → PharmacyDoctors.
- **En PharmacyDoctors, decirlo con claridad:**
  - «Las visitas de doctor las hacen los médicos de Cabo Walk-In Clinic».
  - «La consulta en clínica es en Cabo Walk-In Clinic, Francisco I. Madero, Centro».
  - Se mantiene el enlace solo de PharmacyDoctors hacia la clínica; la clínica sigue sin mencionar la farmacia.
- **No redirigir todavía las páginas de doctor:** casi no traen tráfico (posición 22) y redirigirlas no mueve la aguja. Se decide en 60–90 días con datos.
- **Teléfono propio para PharmacyDoctors** (el 624 405 0441 de su ficha), si el equipo puede atenderlo, para que Google no mezcle las dos marcas.

## 7. Prioridades

| # | Acción | Quién | Esfuerzo | Efecto |
|---|---|---|---|---|
| 1 | Poner www.pharmacydoctors.com como sitio web en la ficha de Google y confirmar quién la administra | Dueño | 5 min | Alto |
| 2 | Decidir un teléfono y un horario para la marca y que sean iguales en la ficha y el sitio | Dueño → código | 1 día | Alto |
| 3 | Reserva real con reembolso, para comprobar Stripe | Dueño | 15 min | Alto |
| 4 | Pedir reseñas a cada cliente atendido (enlace corto por WhatsApp) | Equipo | Continuo | Alto |
| 5 | Dar acceso a la propiedad G-2SVKB0616K de Analytics | Dueño | 5 min | Medio |
| 6 | `sameAs`, logo y relación con Cabo Walk-In Clinic en los datos estructurados; texto «visitas de doctor por Cabo Walk-In Clinic» | Código | 1 día | Medio |
| 7 | Cobro de farmacia con enlace de pago después de cotizar (confirmar antes con Stripe) | Código + equipo | 3–5 días | Medio |
| 8 | Decidir qué dominios del portafolio se quedan (evitar 7 sitios compitiendo entre sí) | Dueño | Decisión | Alto a mediano plazo |
| 9 | Fotos de la página de sueros más ligeras y LCP del blog | Código | Horas | Bajo |
