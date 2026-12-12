# Recorridos de reserva — 2026-12-09

Rama `booking-journeys`, commit 570fc5e. Preview: deployment `dpl_51Ss7VAgwgPFK8jhxKaJkEAcYeuo`, listo.
**Publicado en producción el 2026-12-10** con aprobación del dueño: merge b11fc6e, deployment `dpl_8d8gef4ft5Rm3UouZo5123NxuGqh`.

## 1. Qué se cobra y cuándo

USD, IVA incluido. El servidor recalcula el importe; el navegador no lo decide. La propina es opcional (15 % preseleccionado).

| Oferta EN / ES | Tarifa | Se paga hoy en línea | Saldo | Horario |
|---|---|---|---|---|
| Mobile IV / Suero a domicilio | $159 | 100 % | $0 | Preferencia, 24 h; confirma el equipo por WhatsApp o llamada |
| Clinic IV / Suero en clínica | $129 | 100 % | $0 | 9 AM–11 PM; último inicio ofrecido 10:30 PM |
| NAD+ | $279 | 100 % | $0 | Igual que el suero |
| Group 6+ / Grupo 6+ (a domicilio) | $119 c/u; NAD+ no cuenta | 100 % | $0 | Preferencia |
| Hotel doctor / Doctor en hotel | $189 | 100 % | $0 | Preferencia |
| Clinic doctor / Doctor en clínica | $99 | 100 % | $0 | 9 AM–11 PM |
| Video | $59 | Nada | $59, el equipo indica cómo | Preferencia |
| Pharmacy / Farmacia | Cotización | Nada | Se aprueba el precio antes | Lo confirma el equipo |
| Portable X-ray / Rayos X; enfermera; estética | Cotización | Nada | Según cotización | Lo confirma el equipo |

Cancelación: si no podemos atender, 100 %; con 24 h o más, 100 %; con menos, caso por caso (/refund-policy/).

## 2. Contradicciones corregidas

- "Payment at the time of service" en Corredor, Palmilla, Pedregal, marina y farmacia concierge.
- "Arrival time confirmed when you book" en todo el sitio: ahora "after you book".
- Acceso a resorts dado por hecho y lista de hoteles que sugería relación: retirados.
- "IV therapy from $129 delivered": el domicilio es $159.
- Envío gratis en español "desde $99" → "en pedidos de más de $99", igual que en inglés.
- "Pagas hoy" ya incluye la propina en el último paso y coincide con el botón de pago.

## 3. Títulos anteriores (para comparar)

| URL | Título anterior |
|---|---|
| /iv-therapy-cabo/ | Mobile IV Therapy Los Cabos \| Cabo San Lucas & San José, $159 |
| /home-doctor-cabo-san-lucas/ | House Call & Hotel Doctor in Los Cabos \| Cabo San Lucas, $189 |
| /pharmacy-delivery-cabo-san-lucas/ | Pharmacy in Cabo San Lucas \| Daily Delivery to Your Hotel |

Datos por consulta y página previos: CONSISTENCY_AND_RECOVERY_2026-12-08.md y SEO_AUDIT_2026-12-04.md.

## 4. Pruebas

Emulación de 360 y 390 px en Chromium, con Stripe y correo simulados. Sin cobros ni avisos al equipo.

| Prueba | Resultado |
|---|---|
| Suero a domicilio, 1 | $159 + propina $23.85 = $182.85 en página, servidor y Stripe simulado; cancelar y pagar |
| Suero en clínica, 2 | $258; pago hoy coincide con y sin propina |
| Grupo | 5 = $795; 6 = $714; 6 + NAD+ = $993; 5 + NAD+ = $1,074 |
| Doctor San José, villa sin lista | $189 + $28.35 = $217.35; conserva datos al cambiar de modalidad |
| Farmacia Corredor | Un solo aviso, sin sesión de pago; reintento tras fallo; doble toque seguro |
| Respuesta perdida | Un folio, un correo, una sesión de pago |
| Retorno con sesión falsa | No confirma pago ni registra compra |
| Teclado y errores | Foco visible y conservado; campos vacíos marcados |
| 26 pantallas × 2 anchos | Sin desplazamiento horizontal |
| 82 páginas | JSON-LD válido, sin enlaces internos rotos, hreflang recíproco |
| Pruebas automáticas | 18/18, incluido webhook (firma, pago, fallo, reembolso) |

Lighthouse móvil local (antes → después): portada 96 → 96; suero 89 → 89; doctor 79 → 100 (el 79 fue ruido de bloqueo del equipo); farmacia 100 → 100; reserva 99 → 99.

**No se probó:** Stripe test real (Preview sin clave de prueba), WebKit/Safari, teléfono físico, entrega real de correos.

## 5. Pendiente del dueño

1. Clave de PRUEBA de Stripe en Vercel Preview.
2. Si el hotel niega la entrada: ¿se reembolsa? Hoy aplicaría "no-show".
3. NAD+: ¿se cobra antes de la revisión médica? ¿reembolso si no es apto?
4. Envío de farmacia por debajo de $99 y umbral exacto; tiempo de respuesta de la cotización.
5. Último inicio en clínica y días de atención.
6. Cómo se paga una reserva hecha por WhatsApp, y si se acepta efectivo a domicilio.
7. /home-doctor pide "valid travel insurance documentation" para menores: ¿es correcto?
8. `generate_lead` se registra con cada clic de WhatsApp o teléfono: no equivale a una solicitud. No se cambió porque puede alimentar conversiones de anuncios.

## 6. Medición

Search Console pidió iniciar sesión: los 28 días contra los 28 anteriores por dispositivo y país siguen pendientes. GA4: sin acceso; la captura automática de formularios y enlaces se configura ahí y no se pudo revisar.

/medication-delivery/ y /concierge-pharmacy/ se conservan: sin datos de tráfico no se justifica redirigir. Ahora una atiende medicinas olvidadas y la otra, villas y estancias largas.

## 7. Reversión

`git revert -m 1 b11fc6e` en main; no hay cambios de datos ni de claves.

## 8. Comprobación en producción (2026-12-10)

- 27 direcciones responden 200 y son idénticas al repositorio; canonical correcto y sin noindex.
- Celular emulado a 390 px: suero llega a la revisión con $159 + $23.85 = $182.85; doctor San José $189; grupo de 6 $714; farmacia Corredor sin cobro; doctor en español $189. Sin errores de consola. No se envió ni pagó nada.
- El webhook rechaza eventos sin firma (400) y /api/book rechaza datos vacíos (400).

## 9. Indexación en Google

Aprobada por el dueño el 2026-12-10. Una sola solicitud por URL, en este orden, hasta agotar la cuota de cada día. Incluye las 6 URL que quedaron pendientes el 2026-12-09.

| # | URL | Estado | Canónica de Google | Último rastreo | Resultado | Fecha |
|---|---|---|---|---|---|---|
| 1 | /iv-therapy-cabo/ | En Google, indexada | — | 10 dic 2026, 1:26 | Solicitada | 2026-12-10 |
| 2 | /home-doctor-cabo-san-lucas/ | En Google, indexada | — | 7 dic 2026, 23:45 | Solicitada (se envió dos veces por error de foco) | 2026-12-10 |
| 3 | /pharmacy-delivery-cabo-san-lucas/ | En Google, indexada | — | 7 dic 2026, 6:08 | Solicitada | 2026-12-10 |
| 4 | /group-iv-therapy-cabo/ | En Google, indexada | — | 6 dic 2026, 14:59 | Solicitada | 2026-12-10 |
| 5 | / | En Google, indexada | — | 9 dic 2026, 10:02 | Solicitada | 2026-12-10 |
| 6 | /book/ | En Google, indexada | — | 6 dic 2026, 14:59 | Solicitada | 2026-12-10 |
| 7 | /prices/ | En Google, indexada | — | 6 dic 2026, 14:59 | Solicitada | 2026-12-10 |
| 8 | /san-jose-del-cabo/ | En Google, indexada | — | 7 dic 2026, 23:43 | Solicitada | 2026-12-10 |
| 9 | /es/ | En Google, indexada | — | 6 dic 2026, 15:01 | Cuota superada el 2026-12-10 y el 2026-12-11; pendiente | 2026-12-11 |
| 10 | /es/sueroterapia-a-domicilio-cabo/ | — | — | — | Pendiente | — |
| 11 | /es/doctor-a-domicilio-cabo/ | — | — | — | Pendiente | — |
| 12 | /sick-at-resort-cabo-hotel-doctor/ | — | — | — | Pendiente | — |
| 13 | /video-doctor-consultation-cabo/ | — | — | — | Pendiente | — |
| 14 | /medical-concierge-tourist-corridor-los-cabos/ | — | — | — | Pendiente | — |
| 15 | /in-suite-iv-therapy-concierge-cabo/ | — | — | — | Pendiente | — |
| 16 | /medication-delivery-cabo-san-lucas/ | — | — | — | Pendiente | — |
| 17 | /concierge-pharmacy-delivery-villa-hotel-los-cabos/ | — | — | — | Pendiente | — |
| 18 | /es/farmacia-a-domicilio-cabo/ | — | — | — | Pendiente | — |
| 19 | /es/sueros-para-grupos-cabo/ | — | — | — | Pendiente | — |
| 20 | /es/reservar/ | — | — | — | Pendiente | — |
| 21 | /book-before-you-arrive/ | — | — | — | Pendiente | — |
| 22 | /cabo-bachelorette-party-iv-therapy/ | — | — | — | Pendiente | — |
| 23 | /medical-concierge-palmilla-los-cabos/ | — | — | — | Pendiente | — |
| 24 | /private-doctor-pharmacy-concierge-pedregal-cabo/ | — | — | — | Pendiente | — |
| 25 | /yacht-doctor-iv-therapy-marina-cabo-san-lucas/ | — | — | — | Pendiente | — |

Las URL 9 a 25 están programadas para el 2026-12-12 a las 8:00 (tarea `pd-indexacion-reservas-2`).
