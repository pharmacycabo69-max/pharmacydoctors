# Coherencia de horario y cobro, y recuperación en Google (2026-12-08)

Rama `consistency-pay-hours` (desde `main` c4ebffc). **PUBLICADO** con aprobación del dueño: merge 1adb80c, despliegue de producción `pharmacydoctors-3fmgkzhdt` creado el 2026-12-08 22:04:25 MST.

Etiquetas usadas: **PUBLICADO**, **RASTREADO**, **INDEXADO**, **RESERVA** (solo con evidencia), **PENDIENTE DE ACCESO**, **VOLUMEN INSUFICIENTE**.

## 1. Lo que afectaba al cliente hoy

### Reglas reales contrastadas

| Tema | Fuente | Regla vigente |
|---|---|---|
| Cobro | `/api/pay-config/` en producción (8-dic: `mode: live`, `video: false`) y `docs/PAYMENTS.md` | IV, NAD+, grupos y médico (domicilio $189 / clínica $99) se pagan **al 100 % al reservar en línea** con Stripe, con propina opcional. Si no podemos atenderte, reembolso del 100 %. Cancelación con 24 h o más: 100 %; con menos: caso por caso. **Sin anticipo.** |
| No se cobra en línea | Igual | Videoconsulta, farmacia, enfermería, estética e imagen: el equipo confirma y cotiza antes de cobrar. |
| Farmacia | Dueño, 2026-12-07 | Confirmación manual de existencias, precio y hora antes de pagar. Envío gratis desde $99. WhatsApp 24/7, entrega todos los días; de 22:00 a 7:00 según disponibilidad y con posible cargo. |
| Grupos | Página de grupos | 6 o más: $119 por persona (NAD+ fuera del grupo). Reservar en línea al precio publicado, o planearlo antes por WhatsApp. |
| Horario de clínica | Dueño, 2026-12-07 (commit ed39aff, igual que el Perfil de Google) | Clínica 9:00–23:00. Solicitudes 24/7 por WhatsApp o teléfono. El schema del negocio (00:00–23:59) es decisión del dueño y no se toca. |
| Hora de llegada | V4 | Se confirma al reservar; nunca se prometen minutos. |

### Contradicciones corregidas (EN y ES)

| Texto anterior | Dónde | Ahora |
|---|---|---|
| "No payment in advance" / "Sin pago por adelantado" / "No se paga por adelantado" / "No payment before the visit" | Portada EN/ES, /iv-therapy-cabo/, /es/sueroterapia-a-domicilio-cabo/, grupos EN/ES (aviso, paso 2, FAQ), /prices/ (meta ×3), /book-before-you-arrive/ | Se quitó. Grupos: "Book online or plan it on WhatsApp first" / "Reserva en línea o planéalo antes por WhatsApp". /prices/: "Pay securely when you book; 100% refund if we cannot attend you." |
| "Request care any time; we confirm availability and arrival time before you pay" y "Every visit is confirmed by our team before you pay" | Portada EN | "You pay securely when you book, and if we cannot attend you, we refund 100%." (igual que la portada ES) |
| FAQ "How do I pay? … Your nurse confirms the total before starting" / "La enfermera confirma el total antes de empezar" | Portada EN/ES (visible y schema) | IV y médico se pagan completos al reservar en línea; farmacia se cotiza y confirma antes de pagar. |
| "Elige fecha y hora; pagas solo después de que confirmamos" | /es/reservar/ (meta, og, twitter) | "pagas de forma segura al reservar y, si no podemos atenderte, te reembolsamos el 100 %" (igual que /book/) |
| "pagas solo después de que confirmamos tu cita" | /es/sueroterapia-a-domicilio-cabo/ | "pagas de forma segura al reservar" |
| "Do I have to pay in advance? No. You pay securely when you book…" (se contradecía a sí misma) | /book-before-you-arrive/ | "When do I pay? When you book online, IV drips and doctor visits are paid securely by card…" |
| "We confirm the arrival time and the price before you pay" / "Te confirmamos … el precio antes de que pagues" | /home-doctor-cabo-san-lucas/ ×2, /es/doctor-a-domicilio-cabo/ | "The visit is $189 USD, tax included; we confirm the arrival time when you book." |
| "We confirm the full total on WhatsApp before the nurse heads out, and there is no payment in advance" y la señal de alerta "payment required in advance" (describía nuestro propio modelo como mala práctica) | /iv-therapy-cabo-cost/ (visible, schema y JSON fuente) | Pago completo al reservar con reembolso del 100 %; la alerta pasa a ser "no refund if they cannot come". |
| "there is no deposit: once the team confirms availability, you pay … by secure card link or at the visit" | 2 posts (pink-eye, insect-bites) y 9 JSON del blog | La frase vigente de los demás posts. **Causa raíz:** la regla de `.claude/blog/DAILY-POST.md` seguía diciendo "NO deposit … pay at the visit"; se actualizó para que el blog diario no la reintroduzca. |
| "Abierta 24 horas" (clínica) | FAQ de la portada ES (visible y schema) | "La clínica abre de 9:00 a 23:00; las solicitudes por WhatsApp se atienden 24/7." |
| "de 9 a 17 h; fuera de ese horario, con cita" | Tarjeta de clínica, portada ES | "de 9:00 a 23:00" (como la portada EN y el pie) |
| Reserva en clínica limitada a 9:00–16:30 con el texto "Clinic hours: 9 AM–5 PM" | `assets/booking.js` | Horarios de 9:00 a 22:30 (misma regla de media hora antes del cierre). Texto: "Clinic hours: 9 AM–11 PM". |
| Sofía: clínica 9–17; "We are open 24 hours … nights, weekends and holidays"; "No payment until/before the visit"; ES "Un doctor puede ir … 24/7" | `assets/sofia-brain.js` | Clínica 9:00–23:00. Solicitudes 24/7, hora confirmada al reservar, farmacia de noche según disponibilidad. Pago al reservar en línea para IV y médico; farmacia confirmada antes de pagar. |
| "available every day; after hours by appointment" | /strep-sore-throat-doctor-cabo/, /uti-treatment-cabo-san-lucas/ (visible y schema) | "available every day, and you can request a visit 24/7." |
| "Un doctor puede visitarte 24/7" | FAQ de la portada ES | "Puedes solicitar un doctor 24/7" |
| "same-day and around the clock" (farmacia) | /medication-delivery-cabo-san-lucas/ | "every day; late-night delivery (10 PM–7 AM) depends on availability." |
| "…One&Only suite, around the clock." | /medical-concierge-palmilla-los-cabos/ | "Requests are taken 24/7 and the arrival time is confirmed when you book." |
| "confirm … usually within minutes" / "normalmente en minutos" | FAQ de /book/ y /es/reservar/ | Se quitó la promesa de tiempo, que no estaba verificada. |

Sin cambios: Stripe y su candado, confirmación manual de farmacia, precios y condiciones de grupo, títulos y H1. La página de enfermería ("we confirm the visit type and quote … before dispatch") es correcta, porque la enfermería se cotiza.

### Datos comerciales que faltan

1. **Última hora de inicio en clínica.** La reserva ofrece hasta las 22:30, con la misma regla de media hora que se usaba con el cierre a las 17:00. Confirmar si un suero de las 22:30 cabe antes de cerrar a las 23:00.
2. **Días de la clínica.** El pie dice "Clinic 9 AM–11 PM" sin días. ¿Es de lunes a domingo? No se añadió "todos los días".
3. **Pago de IV o médico reservado por WhatsApp.** ¿Enlace de pago antes de la visita o cobro en la visita? El sitio ya no afirma ninguna de las dos cosas.
4. **Efectivo y pesos en visitas a domicilio de IV o médico pagadas por WhatsApp.** Hoy solo consta para la clínica y la farmacia.
5. **Tarifa de envío de farmacia por debajo de $99 por zona.** Pendiente desde el 7-dic; sigue "se cotiza".

Fuera de este encargo, pero contradice una regla del dueño: el menú de unas 80 páginas dice "X-ray & ultrasound" / "Rayos X y ultrasonido", y la página /x-ray-imaging-cabo-san-lucas/ menciona ultrasonido y CT. La regla es solo rayos X portátil (sin ultrasonido, CT ni MRI). Es una página con título y tráfico propios, así que necesita decisión aparte.

### Pruebas (sin cargos reales)

- `node --test tests/*.test.mjs`: 14/14. Sintaxis de `booking.js` y `sofia-brain.js`: OK. JSON-LD válido en los 20 HTML cambiados y en los 10 JSON.
- Comprobación automática: en todo el sitio ya no quedan "no payment in advance", "sin pago por adelantado", "no deposit", "pagas solo después", "nurse confirms the total", "Abierta 24 horas", "9 a 17 h" ni "within minutes".
- **Rama, servidor local, móvil 375×812:** `/book/?service=doctor` → clínica → día 10 → 28 horarios de 9:00 a 22:30, aviso "Clinic hours: 9 AM–11 PM", sin desbordamiento. Sofía responde con el horario y el pago nuevos.
- **Rama, escritorio:** tarjeta de clínica de la portada ES "de 9:00 a 23:00".
- **Producción hasta la revisión, sin pulsar Pagar ni Enviar, con la analítica bloqueada en la pestaña:**
  - escritorio, IV (`?drip=hangover-rescue`): revisión con "You pay 100% … (Stripe)", política de cancelación, quién cobra y botón "Pay $182.85 USD" ($159 más propina del 15 % premarcada);
  - móvil, médico en San José: "Doctor visit at your location — $189", zona San José, botón "Pay $217.35 USD";
  - móvil, farmacia en San José: sin bloque de pago, "Nothing is charged now. We confirm stock, the final price … before you pay", receta válida, botón "Send pharmacy order";
  - móvil ES, grupo: precio de grupo $119 por suero, "Pagas ahora el 100 %…", botón "Pagar".
  - Ningún pedido ni reserva enviados y ningún cobro.

## 2. Recuperación en Google (Search Console, 2026-12-08 ~20:40 MST)

**Retiradas:** ninguna activa. La única solicitud ("Empieza por: https://pharmacydoctors.com/", 21-oct) sigue en "Solicitud cancelada". "Contenido obsoleto" y "Filtro Búsqueda Segura": sin solicitudes en 6 meses.

**Inspección de URL** (rastreador: Googlebot para smartphones; obtención correcta en las 5; horas tal como las muestra Search Console):

| URL | Estado | Canónica declarada / elegida por Google | Último rastreo | Despliegues que la cambiaron (MST) | ¿Rastreada tras su último cambio? |
|---|---|---|---|---|---|
| / | INDEXADO | la misma / la misma | 2026-12-08 02:39 | 12-07 (ed39aff y otros), 12-08 00:08 (50c2e58), **12-08 14:03 (87f9c61)** | No: vio 50c2e58, no growth-3 |
| /iv-therapy-cabo/ | INDEXADO | la misma / la misma | 2026-12-08 11:56 | 12-07 23:40 (2716d81), 12-08 00:08, **12-08 14:03** | No: falta growth-3 |
| /home-doctor-cabo-san-lucas/ | INDEXADO | la misma / la misma | 2026-12-07 23:45 | 12-07 23:40, **12-08 00:08 (consolidación)**, 12-08 14:03 | **No**: Google aún no vio la consolidación |
| /pharmacy-delivery-cabo-san-lucas/ | INDEXADO | la misma / la misma | 2026-12-07 06:08 | 12-07 08:33–11:05 (#4–#8), 12-08 00:08, **12-08 14:03** | **No**: no vio ningún cambio del 7 y 8 de diciembre |
| /san-jose-del-cabo/ | INDEXADO | la misma / la misma | 2026-12-07 23:43 | 12-07 23:40 (2716d81), 12-08 00:08, 12-08 14:03, **12-08 20:02 (bloque de farmacia)** | No: solo vio 2716d81 |

Que una URL responda 200 no prueba que esté indexada. La indexación de esta tabla sale de la Inspección de URL.

**Acceso, sitemap y enlaces (páginas sin volver a rastrear):**
- `robots.txt` permite todo salvo /wp-admin/ y /partners/.
- Las 5 páginas responden 200 a Googlebot móvil, con `index, follow` y canónica propia.
- Enlaces internos: 74 páginas enlazan a IV, médico y farmacia, y 79 a San José.
- **Problema encontrado:** el sitemap tenía `<lastmod>2026-11-12` en las 80 URL, aunque cambiaron el 7 y 8 de diciembre. Google ignora un `lastmod` que no refleja los cambios. En esta rama cada `lastmod` toma la fecha del último commit de su página: 72 URL quedan en 2026-12-08 y 8 en 2026-12-07.
- La tarea programada del 2026-12-09 10:00 pide indexación de /pharmacy-delivery-cabo-san-lucas/, /es/farmacia-a-domicilio-cabo/, /san-jose-del-cabo/, /iv-therapy-cabo/ y /sick-at-resort-cabo-hotel-doctor/. **/ y /home-doctor-cabo-san-lucas/ no están en esa lista**, y Google tampoco ha visto aún sus últimos cambios. Añadirlas necesita el visto bueno del dueño (cuota de unas 10 al día).

**Datos de structured data:** la barra de Search Console sigue mostrando el informe "Estos datos estructurados no se pueden analizar" (aviso del 16-nov). No se abrió en esta sesión.

## 3. Seis combinaciones servicio × ciudad (Search Console)

Método:
- Filtro regex por servicio; se excluyen las consultas de marca (pharmacy doctors / pharmacydoctors).
- Ciudad: **CSL** si nombra Cabo San Lucas (o Médano o Pedregal); **SJD** si nombra San José, Puerto Los Cabos o Costa Azul.
- **"Near me"** se cuenta aparte: no se puede saber desde dónde se buscó.
- **Regional** ("cabo" o "los cabos" sin ciudad) también aparte.
- La posición es la media ponderada por impresiones.
- Las consultas anónimas de GSC no aparecen en la tabla.

**Periodo A, línea base:** 2026-07-21 → 2026-10-20, los 3 meses antes de la retirada.
**Periodo B, reciente:** 2026-12-04 → 2026-12-08, recuperación antes de los despliegues de esta semana. **VOLUMEN INSUFICIENTE** en todas las filas.

| Servicio × ciudad | Consultas sin marca (principales) | URL que aparece | A: clics / impr. / CTR / pos. | B: clics / impr. / pos. |
|---|---|---|---|---|
| Farmacia × CSL | cabo san lucas pharmacy 9/166/4.6; pharmacy cabo san lucas 4/146/3.1; pharmacy in cabo san lucas 4/125/3.2; pharmacies in cabo san lucas 4/93/4.1; farmacia cabo san lucas 2/64/3.9 | A: home (27/932, pos. 3.8). B: /pharmacies-in-cabo-san-lucas/ (43 impr., pos. 8.4), home (38, 9.2), /es/farmacia-a-domicilio-cabo/ (33, 6.7)¹ | 27 / 941 / 2.9 % / 3.9 | 0 / 48 / 7.4 |
| Farmacia × SJD | pharmacy san jose del cabo 0/9/16.1; farmacia san jose del cabo 0/2/1 | A: home (10 impr., pos. 13.3) | 0 / 11 / 0 % / 13.4 | 0 / 3 / 8.3 (farmacia 24 horas san jose del cabo 2; pharmacy san jose del cabo 1) |
| IV × CSL | iv therapy cabo san lucas 0/3/20.7 | home, /iv-therapy-cabo/, páginas de suero | 0 / 3 / 0 % / 20.7 | 0 / 0 |
| IV × SJD | iv san jose del cabo 0/13/25.7; iv therapy san jose del cabo 0/1/34 | home (9), /iv-therapy-cabo/ (7) | 0 / 14 / 0 % / 26.3 | 0 / 0 |
| Médico × CSL | medical aid cabo san lucas 0/7/1; doctor cabo san lucas 0/3/24.3 | home | 0 / 11 / 0 % / 12.4 | 0 / 4 / 16 (medical aid cabo san lucas) |
| Médico × SJD | medical aid san jose del cabo 0/1/18 | /urgent-medical-care-san-jose-del-cabo/ (redirigida) | 0 / 1 / 0 % / 18 | 0 / 2 / 15 |

¹ Periodo B, todas las consultas de farmacia por página (122 impr.).

**Aparte (sin ciudad atribuible):**

| Servicio | "Near me" (A) | Regional "cabo / los cabos" (A) | Reciente (B) |
|---|---|---|---|
| Farmacia | 11 / 1,324 / 0.8 % / 3.2 (pharmacy near me 6/781/2.2) | 17 / 807 / 2.1 % / 5.8 (cabo pharmacy 3/152/5; pharmacy cabo 5/92/2.9; pharmacy delivery cabo 2/41/5.4) | near me 0/46/7.9; regional 0/13/8.4 |
| IV | 1 / 56 / 1.8 % / 14 | 4 / 454 / 0.9 % / 7.5. **iv therapy cabo: 4 / 280 / 1.4 % / 1.9, casi todo en la home (4/278, pos. 1.8)** | near me 0/7/8.1; cabo iv therapy 0/1/10 (en /iv-therapy-cabo/) |
| Médico | 1 / 49 / 2 % / 4.4 | 1 / 108 / 0.9 % / 11.8 (house call doctor cabo 0/26/11.2; resort doctor cabo 0/15/4.8; doctor at hotel cabo 0/13/13.8) | regional 0/16 (cabo doctor concierge 15 impr., pos. 52.9) |

**Eventos de negocio: no se suman como ventas.**

| Evento | Qué es | Fuente | Dato |
|---|---|---|---|
| Reserva pagada | `purchase`, solo tras verificar el pago con `/api/pay-status/` (folio PD-…); un cobro de Stripe por folio | GA4 G-2SVKB0616K y Stripe | **PENDIENTE DE ACCESO**: la cuenta con sesión solo ve las propiedades GA4 de CMC, RMC y CVU. Stripe no se consultó. |
| Solicitud de farmacia | `booking_request` con `service=pharmacy`, más el correo "Pedido de farmacia" | GA4 y correo del equipo | **PENDIENTE DE ACCESO** |
| Clic en WhatsApp | `whatsapp_click` (intención, no venta) | GA4 | **PENDIENTE DE ACCESO** |

Nota: `booking_request` y `generate_lead` también se disparan al enviar una reserva de IV o médico antes de pagar. Por eso solo `purchase` cuenta como reserva pagada.

No se declara ninguna reserva ni venta: no hay evidencia accesible.

## 4. Decisiones según los datos

1. **Páginas sin volver a rastrear (las 5):** acceso correcto. Se corrige el `lastmod` del sitemap (arriba). Se propone añadir / y /home-doctor-cabo-san-lucas/ a la indexación de mañana.
2. **Dos URL para la misma intención (farmacia en CSL).** En el periodo B aparecen /pharmacies-in-cabo-san-lucas/ (guía), la home y la página ES.
   - La URL que debe posicionar para pedir es la home / /pharmacy-delivery-cabo-san-lucas/ (la home tuvo 150 clics de farmacia antes de la retirada). La guía queda como contenido informativo.
   - **Ajuste de enlaces:** el aviso inicial de la guía, que ya enlazaba a la página de entrega, ahora también lleva a "Order pharmacy delivery" (`/book/?service=pharmacy&area=cabo-san-lucas`).
   - No se tocan títulos de farmacia y no se crea otra página.
3. **Primera página con pocos clics: "iv therapy cabo".** Antes de la retirada, la home estaba en la posición 1.8 con un CTR del 1.4 %. El título de la home en ese periodo era "24/7 Home Doctor & Pharmacy Delivery in Cabo" (no mencionaba IV). Cambió el **11-nov** (9d2af52), con el sitio oculto, a "IV Therapy, NAD+ & Home Doctor in Cabo | Hotel, Villa & Yacht". **No hay datos limpios del título actual**, así que no se cambia otra vez: se mide a los 28 días.
   - **Riesgo a vigilar:** ese mismo cambio quitó "Pharmacy Delivery" del título de la página que recibía casi todo el tráfico de farmacia. Hoy la home aparece en la posición 9.2 para farmacia en CSL, frente a 3.8 antes.
   - Si a los 28 días sigue por encima de 8 con al menos 100 impresiones, proponer al dueño volver a incluir "Pharmacy Delivery" en el título. Ese cambio no se hace en esta rama.
4. **Visitas sin solicitudes:** sin acceso a GA4 no se puede medir. El recorrido de reserva se probó completo (sección 1).
5. **IV en San José como página nueva: no por ahora.**
   - Evidencia: 14 impresiones en 3 meses (posición 26) y 0 en el periodo B. Hace 16 meses fueron 93.
   - /san-jose-del-cabo/ ya tiene IV con reserva `service=iv&area=san-jose`.
   - Una página nueva con tan poca demanda sería contenido casi duplicado, y mezclaría la ventana de 28 días del bloque SJD (publicado el 8-dic).
   - Criterio para reabrirlo el día 28: al menos 30 impresiones de "iv … san jose del cabo" sobre /san-jose-del-cabo/, o la competencia SJD sigue en el top 5 y nosotros fuera del top 20.
6. **Redirecciones de médico y URL con tráfico:** sin cambios.

## 5. Tabla inicial para 7, 14 y 28 días desde el despliegue

El día 0 es el despliegue de esta rama (pendiente). Las ventanas de 2716d81/50c2e58 (12-08 → 01-04) y growth-3/SJD-farmacia (12-09 → 01-05) siguen como estaban. Las tareas programadas `pd-seo-recuperacion-dia-7` (11-dic), `-dia-14` (18-dic) y `-dia-30` (8-ene) leen estos datos.

| Métrica | Línea base (A: 21-jul → 20-oct) | Reciente (B: 4 → 8-dic) | Día 7 | Día 14 | Día 28 |
|---|---|---|---|---|---|
| Farmacia × CSL: clics / impr. / pos. | 27 / 941 / 3.9 | 0 / 48 / 7.4 | | | |
| Farmacia × SJD | 0 / 11 / 13.4 | 0 / 3 / 8.3 | | | |
| IV × CSL | 0 / 3 / 20.7 | 0 / 0 / — | | | |
| IV × SJD | 0 / 14 / 26.3 | 0 / 0 / — | | | |
| Médico × CSL | 0 / 11 / 12.4 | 0 / 4 / 16 | | | |
| Médico × SJD | 0 / 1 / 18 | 0 / 2 / 15 | | | |
| Near me (farmacia / IV / médico) | 11/1,324 · 1/56 · 1/49 | 0/46 · 0/7 · 0/1 | | | |
| "iv therapy cabo": URL / pos. / CTR | home / 1.9 / 1.4 % | /iv-therapy-cabo/ / 10 / — | | | |
| Último rastreo de las 5 URL | — | ver sección 2 | | | |
| Reservas pagadas (`purchase` / Stripe) | PENDIENTE DE ACCESO | PENDIENTE DE ACCESO | | | |
| Solicitudes de farmacia | PENDIENTE DE ACCESO | PENDIENTE DE ACCESO | | | |
| Clics en WhatsApp | PENDIENTE DE ACCESO | PENDIENTE DE ACCESO | | | |

**Estado de esta rama:**
- PUBLICADO: no.
- RASTREADO e INDEXADO: las 5 páginas están indexadas con la versión anterior a sus últimos cambios.
- RESERVA atribuible: sin evidencia.

## 6. Publicación (2026-12-08)

- Merge 1adb80c, aprobado por el dueño. Despliegue de producción `pharmacydoctors-3fmgkzhdt`, creado el **2026-12-08 22:04:25 MST** (21:04 PT).
- Verificación en producción (curl):
  - 16 páginas clave responden 200, con JSON-LD válido y sin ninguna de las frases contradictorias;
  - `booking.js` con horarios de clínica hasta las 22:30 y Sofía con el horario 9–23;
  - sitemap con 72 URL en 2026-12-08 y 8 en 2026-12-07;
  - enlace de pedido en la guía de farmacias;
  - /house-call-doctor-cabo/ redirige con 308 a /home-doctor-cabo-san-lucas/;
  - pago en `mode: live`, sin cambios;
  - título de la home sin cambios.
- Día 0 = 2026-12-08. Ventana de 28 días completos: **2026-12-09 → 2027-01-05**, la misma que growth-3-services y el bloque de farmacia de SJD.
  - Fechas de la tabla de la sección 5: día 7 = 2026-12-15, día 14 = 2026-12-22, día 28 = 2027-01-05.
- RASTREADO e INDEXADO de la versión nueva: pendiente. La indexación programada del 2026-12-09 10:00 cubre 7 URL: la portada y /home-doctor-cabo-san-lucas/ (añadidas con aprobación del dueño el 2026-12-08), farmacia (EN/ES), SJD, IV y la guía de hotel. El resultado se anota en la sección 7.

### Corrección complementaria (publicada el 2026-12-08 22:45 MST)

La revisión del 8-dic encontró textos que la primera pasada no detectó:
- 5 páginas de síntomas (flu-cold-covid, strep, sunburn, swimmers-ear, uti) decían "There is no payment before the visit".
- La lista de /prices/ decía "No payment until the visit".
- El aviso de grupos de `assets/premium.js` decía "no payment upfront" / "sin pago por adelantado".

Ahora dicen "You pay when you book online, or at the clinic if you walk in…" (la frase que ya estaba publicada en /heat-exhaustion-dehydration-cabo/), "Pay securely when you book; 100% refund if we cannot attend you" y "book online or plan it on WhatsApp first". También se alinearon 8 JSON del blog con su HTML publicado.

- Merge 90ad590, junto con xray-only (7f0fbc2). Despliegue `pharmacydoctors-kjur5yitw`, 2026-12-08 22:45:42 MST.
- Producción: 16 páginas clave con 200, JSON-LD válido y 0 frases de "sin pago antes".
- Se mantiene a propósito en `booking.js` "pay … at the visit. No deposit." porque solo se muestra cuando la reserva no tiene nada que cobrar en línea (video, enfermería).
- Estas páginas siguen en la ventana de 28 días del 2026-12-09 al 2027-01-05.

## 7. Indexación solicitada el 2026-12-09

Ejecución programada del 2026-12-09. Antes de pedir nada, las 7 URL respondieron 200 con curl. Search Console (propiedad de dominio `pharmacydoctors.com`, sesión del dueño) aceptó la solicitud de la portada y devolvió "Cuota superada" en la segunda URL, así que se paró ahí. Los dos resultados se confirmaron con captura de pantalla del diálogo.

| # | URL | Estado | Canónica de Google | Último rastreo | Resultado de la solicitud |
|---|-----|--------|--------------------|----------------|---------------------------|
| 1 | https://www.pharmacydoctors.com/ | La URL está en Google (indexada) | URL inspeccionada | 8 dic 2026, 2:39:18 | **Se ha solicitado la indexación** |
| 2 | https://www.pharmacydoctors.com/home-doctor-cabo-san-lucas/ | La URL está en Google (indexada) | URL inspeccionada | 7 dic 2026, 23:45:38 | **Cuota superada** |
| 3 | https://www.pharmacydoctors.com/pharmacy-delivery-cabo-san-lucas/ | No inspeccionada | — | — | Pendiente (no se pidió) |
| 4 | https://www.pharmacydoctors.com/san-jose-del-cabo/ | No inspeccionada | — | — | Pendiente (no se pidió) |
| 5 | https://www.pharmacydoctors.com/iv-therapy-cabo/ | No inspeccionada | — | — | Pendiente (no se pidió) |
| 6 | https://www.pharmacydoctors.com/es/farmacia-a-domicilio-cabo/ | No inspeccionada | — | — | Pendiente (no se pidió) |
| 7 | https://www.pharmacydoctors.com/sick-at-resort-cabo-hotel-doctor/ | No inspeccionada | — | — | Pendiente (no se pidió) |

Notas:
- Los últimos rastreos de las URL 1 y 2 son anteriores a los tres merges del 2026-12-08 (14:03, 20:02 y 22:04 MST): Google todavía tiene la versión antigua de ambas.
- Incidencia de la ejecución: la portada se solicitó **dos veces**. Al cerrar el primer diálogo de éxito, el foco quedó en el botón "VOLVER A SOLICITAR" y la tecla Enter destinada al buscador lo activó; se pulsó "Cancelar", pero la segunda solicitud ya se había completado. Google indica que repetir la solicitud no cambia la posición en la cola. No se puede saber si esa repetición consumió la cuota que habría servido para la URL 2, o si la cuota ya venía casi agotada desde el 2026-12-08.
- Faltan 6 URL (de la 2 a la 7). Hay que repetir la solicitud cuando se renueve la cuota diaria, empezando por la 2.
- No se enviaron sitemaps, no se crearon ni cancelaron retiradas y no se cambió ningún ajuste de Search Console.
