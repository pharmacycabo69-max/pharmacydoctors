# Crecimiento en 3 servicios: farmacia a domicilio, IV y médico a domicilio (2026-12-08)

Rama `growth-3-services` (desde `origin/main` 3ebc805). Objetivo: competir por el primer resultado orgánico y convertir más visitas en pedidos de farmacia y reservas pagadas de médico e IV, con la misma prioridad para Cabo San Lucas (CSL) y San José del Cabo (SJD). Los Cabos es el destino regional y el Corredor una zona de servicio.

Etiquetas: **VERIFICADO** (comprobado hoy con fuente citada), **PENDIENTE DE VERIFICACIÓN**, **PENDIENTE DE ACCESO**, **VOLUMEN INSUFICIENTE**.

## 1. Fechas efectivas de publicación (VERIFICADO con `vercel inspect`)

| Intervención | Commit | Despliegue a producción |
|---|---|---|
| Los Cabos / San José (reserva con servicio y zona) | 2716d81 | 2026-12-07 23:40:25 MST (2026-12-08 06:40 UTC) |
| Consolidación de páginas de médico | 50c2e58 | 2026-12-08 00:08:34 MST (07:08 UTC) |
| Registro documental | 7973655 | 2026-12-08 00:09:59 MST |
| Blog "Insect bites" | 3ebc805 | 2026-12-08 07:36:57 MST |
| Crecimiento en 3 servicios (aprobado por el dueño 2026-12-08) | merge 87f9c61 (c79e209) | **2026-12-08 14:03:56 MST (21:03:56 UTC)**, despliegue dzdvnpk1e |

`main` = dominio público: las 80 URL del sitemap devuelven el mismo HTML en `main` y en https://www.pharmacydoctors.com/ (3 diferencias transitorias de CDN, revisadas de nuevo: OK). Las mejoras de 2716d81 y 50c2e58 se mantienen intactas.

Ventanas completas de 28 días (Search Console usa la hora del Pacífico; ambos despliegues terminaron antes de las 00:00 PT del 8-dic):
- 2716d81 y 50c2e58: **2026-12-08 → 2027-01-04**.
- growth-3-services (desplegado 2026-12-08 13:03 PT): **2026-12-09 → 2027-01-05**. La revisión programada del día 30 corre el 2027-01-08 para tener los datos completos.

Verificación en producción tras el despliegue (2026-12-08, curl): las 10 páginas clave y /es/reservar/ responden 200; /house-call-doctor-cabo/ redirige con 308 a /home-doctor-cabo-san-lucas/; los enlaces de pedido de farmacia (7 en la página EN, 2 con `area=san-jose` en SJD), el botón "Book this IV" y los 5 enlaces de reserva de la guía de médico están en vivo; ya no queda "Entregamos 24/7" en la página ES; el título de la home no cambió.

Indexación: **PENDIENTE**. Search Console respondió "Cuota superada" el 2026-12-08, porque la cuota diaria se gastó en las solicitudes anteriores del día. Hay que pedirla al día siguiente para /pharmacy-delivery-cabo-san-lucas/, /es/farmacia-a-domicilio-cabo/, /san-jose-del-cabo/, /iv-therapy-cabo/ y /sick-at-resort-cabo-hotel-doctor/. Las cinco ya están indexadas y en el sitemap, así que Google también las volverá a rastrear sin esa solicitud.

## 2. Datos de Search Console: histórico frente a reciente

Fuente: GSC, propiedad `sc-domain:pharmacydoctors.com`, consultada el 2026-12-08. El histórico (2026-03-15 → 2026-12-07) incluye el periodo en que el sitio estuvo oculto (retirada del 21-oct al 4-dic). Los datos **posteriores a los despliegues (desde el 8-dic) tienen VOLUMEN INSUFICIENTE**: hay menos de 5 impresiones al día por consulta de servicio, así que no permiten sacar conclusiones.

### Farmacia (filtro `*pharm`, histórico): 153 clics, 7.79k impresiones, posición media 5.4. Títulos con tráfico: no se tocan

| Consulta | Clics | Impr. | Pos. | URL que aparece |
|---|---|---|---|---|
| cabo san lucas pharmacy | 22 | 468 | — | home |
| pharmacy near me | 14 | 1,966 | — | home |
| pharmacy cabo san lucas | 13 | 410 | — | home |
| pharmacies in cabo san lucas | 13 | 273 | — | home / /pharmacies-in-cabo-san-lucas/ |
| cabo pharmacy | 12 | 485 | — | home |
| pharmacy delivery | 3 | 148 | 6.3 | home |
| pharmacy delivery cabo | 2 | 105 | 6.0 | home |
| pharmacy delivery near me | 1 | 131 | — | home |
| pharmacy delivery los cabos | 1 | 67 | — | home |
| medicine delivery cabo | 0 | 73 | — | home |
| farmacia cabo san lucas | 4 | 146 | 5.1 | home |
| farmacia 24 horas cabo san lucas | 0 | 129 | 3.3 | home |
| pharmacy san jose del cabo | 0 | 37 | 12.1 | — |
| san jose del cabo pharmacy | 0 | 20 | 8.6 | — |

- Por página: la home se lleva 150 clics / 7,351 impresiones (pos. 4.7). /pharmacy-delivery-cabo-san-lucas/ tiene 0 clics / 122 impresiones (pos. 9.1).
- Reciente (12-04 → 12-07): consultas de farmacia en torno a la posición 9, sobre /pharmacies-in-cabo-san-lucas/ (34 impr.) y la home (29).
- **Protección:** no se cambia el título ni el H1 de la home, de /pharmacies-in-cabo-san-lucas/ ni de /pharmacy-delivery-cabo-san-lucas/ (que protege "pharmacy in cabo"). Los datos por consulta y página quedan guardados en esta tabla antes de cualquier cambio.

### IV (histórico)

- "iv therapy cabo": 4 clics / 496 impresiones / pos. 6.0.
- La home tiene 19 clics / 2,109 impresiones.
- /iv-therapy-cabo/ tiene 1 clic / 1,042 impresiones / pos. 19.1.
- SJD: "iv san jose del cabo" 0 / 76 / pos. 23; "iv therapy san jose del cabo" 0 / 17 / pos. 20.9.
- Reciente (12-04 → 12-08): "iv therapy near me" 4 impr., pos. 8. **VOLUMEN INSUFICIENTE**.

### Médico (histórico)

| Consulta | Impr. | Pos. |
|---|---|---|
| house call doctor cabo | 69 | 12.1 |
| doctor at hotel cabo | 59 | 12.7 |
| on call doctor los cabos | 55 | 11.6 |
| resort doctor cabo | 36 | 4.4 |

Clics: 0. Datos recientes: **VOLUMEN INSUFICIENTE**. La línea base de la consolidación está en docs/DOCTOR_CONSOLIDATION_2026-12-08.md (~72 impr. en 4 URL, mejor pos. 12).

### Indexación (Inspección de URL, VERIFICADO 2026-12-08)

En todas, el canónico elegido por Google coincide con el declarado:

| URL | Estado |
|---|---|
| /pharmacy-delivery-cabo-san-lucas/ | Indexada (rastreo 12-07) |
| /iv-therapy-cabo/ | Indexada (rastreo 12-08 11:56) |
| /sick-at-resort-cabo-hotel-doctor/ | Indexada |
| /es/farmacia-a-domicilio-cabo/ | Indexada |
| /home-doctor-cabo-san-lucas/ y /san-jose-del-cabo/ | Indexadas, con nueva indexación pedida |

Sitemap: 79 URL, sin las 3 páginas de médico retiradas. Versiones EN/ES enlazadas con hreflang.

## 3. Resultados en vivo: buscador, consulta y origen

- **Google web (en vivo): PENDIENTE DE VERIFICACIÓN.** Google mostró un CAPTCHA y no se resolvió.
- **Google Maps / Perfil de Empresa:** ver sección 6.
- **Bing web, VERIFICADO 2026-12-08:** escritorio, `setlang=en&cc=MX`, IP en Cabo San Lucas. Las consultas "San José del Cabo" se hicieron desde CSL, no desde SJD; por eso "near me" no se midió como local de SJD.

| Consulta | Posición de Pharmacy Doctors | Quién lidera |
|---|---|---|
| iv therapy cabo | #10 (/iv-therapy-cabo/) | ivtherapycabo.com, .mx, ivhydrationcabo |
| iv therapy san jose del cabo | ausente | purecabo #4, cabobaymedical #5 |
| pharmacy delivery cabo | ausente | pharmacydeliverycabo.com, pharmaexpress, pharmacyloscabos… |
| pharmacy delivery san jose del cabo | ausente | cvupharmacy y cabobaymedical (con página propia de SJD) |
| house call doctor cabo | ausente | cabohomedoctor, cabocaredirect, healtech, purecabo |
| hotel doctor cabo san lucas | #2 y #7 | — |
| farmacia a domicilio san jose del cabo | ausente | — |

En "hotel doctor cabo san lucas", el #2 es una URL antigua que redirige con 308 a /sick-at-resort-cabo-hotel-doctor/ (200) y el #7 es la home.

**Hueco demostrable frente a la competencia:**
1. Los competidores que ganan en SJD tienen un bloque o página de SJD con el servicio concreto y la acción directa.
2. Nuestra página de farmacia empujaba "Book care", tenía reseñas de IV y un módulo de zonas que hablaba de visitas: la intención de "pedir farmacia" no tenía una acción propia.
3. En las páginas de cada suero, la reserva no conservaba el suero.

## 4. Cambios publicados en esta rama (commits b24be22 + el de este documento)

### Farmacia a domicilio (EN /pharmacy-delivery-cabo-san-lucas/ y ES /es/farmacia-a-domicilio-cabo/)

- **Acción principal:**
  - "Order pharmacy delivery" lleva a `/book/?service=pharmacy`, con el texto "nothing is charged until we confirm". En ES: "Pedir farmacia a domicilio" a `/es/reservar/?service=pharmacy`.
  - Cabecera, menú y barra fija también llevan a pedir farmacia.
- **Consulta médica separada:** fila "Medical consultation" y enlace "Book a doctor visit ($189)".
- **Horario y tarifa autorizados:**
  - Respondemos WhatsApp 24/7 y entregamos todos los días.
  - Entre 10 PM y 7 AM la entrega depende de disponibilidad y puede tener cargo; se avisa antes de confirmar.
  - Envío gratis desde $99 USD (dueño, 2026-12-07).
  - Por debajo de $99 la tarifa "se cotiza para tu zona": no se inventa una cifra.
- **Se eliminó lo que no correspondía:**
  - la afirmación de "entrega física 24/7" (también en el bloque final ES, en una entrada de blog y en el generador `blogpost.pl`);
  - el módulo de zonas que hablaba de visitas;
  - las reseñas de IV;
  - la tarjeta de CSL que llevaba a IV.
- **Nueva sección "How to receive your order" / "Cómo recibir tu pedido":** hotel o resort (lobby o recepción, nombre de la reservación), villa o privada (caseta), casa o renta, y yate en la marina. Indica qué ubicación compartir.
- **Zonas:** cada tarjeta lleva a `/book/?service=pharmacy&area=<zona>`, de modo que la zona se conserva.
- **Confirmación manual intacta:** no se cobra en línea; el equipo confirma existencias, precio final y hora antes del pago. Los medicamentos con receta solo se surten con receta válida.
- **Flujo de reserva (`assets/booking.js`):**
  - farmacia preseleccionada con el cuadro de lista arriba;
  - el paso 2 se titula "When should we deliver?" con la nota de madrugada;
  - campos "Delivery point" y "Delivery notes", sin síntomas;
  - revisión "Review and send your order", botón "Review order →", línea "Total: priced when we confirm your order" (antes "$0") y botón "Send pharmacy order".
- **Correo al equipo (`api/_lib/booking.mjs`):** asunto "Pedido de farmacia" en los pedidos que solo son de farmacia.
- **Tarjeta de servicio en todo el sitio (53 EN + 3 ES):** entrega todos los días, gratis desde $99, confirmación previa. En 22 JSON de blog y en `sofia-brain.js`, el umbral pasó de $50 a $99.

### San José del Cabo (/san-jose-del-cabo/)

- Nuevo CTA "Order pharmacy delivery" a `/book/?service=pharmacy&area=san-jose`, junto a médico e IV.
- La tarjeta de farmacia y las 5 tarjetas de zona enlazan a pedir farmacia con la zona conservada.
- FAQ de farmacia ampliada (visible y en schema).
- Tarjeta de médico:
  - "$189 USD per visit, tax included";
  - medicinas y estudios se cotizan aparte;
  - enlace "Who visits you";
  - "Book a doctor in San José →".

### IV

- Todas las páginas de suero reservan con el suero preseleccionado (`/book/?drip=<id>`). El botón principal ahora dice "Book this IV" y la barra fija también.
- /iv-therapy-cabo/, /in-suite-iv/, /iv-therapy-cabo-cost/ y la página de despedidas llevan a `/book/?service=iv`. Grupos llevan a `/book/?group=1`.
- /iv-therapy-cabo/: nueva FAQ "Can the nurse come to my hotel, and what should I tell the front desk?".

### Médico a domicilio

- /home-doctor-cabo-san-lucas/: "Prices include tax. Medicines, and any tests or imaging the doctor recommends, are quoted separately."
- Guía /sick-at-resort-cabo-hotel-doctor/: lista con precio ($189, impuestos incluidos), quién visita (enlace al equipo), qué se cotiza aparte, cómo se coordina el acceso, y enlaces de reserva de médico y pedido de farmacia. Los dos CTA del artículo tienen "Book a doctor visit" a `/book/?service=doctor`. El JSON fuente se actualizó (`book` / `book_label`), y el generador admite ahora un botón de reserva en los CTA.
- **Promesas de "menos de 1 hora" cerradas** en los 6 artículos antiguos, cuya fuente es el HTML: benefits-in-home, doctor-pharmacy-support, exploring-wellness, finding-best-pharmacy, guide-otc y pharmacies-in-cabo. Ahora dicen "time confirmed when you book/order". También se cerraron las de los JSON de blog (17 reemplazos) y se corrigieron los títulos "24/7 / every day Pharmacy Delivery" de 4 artículos.

## 5. Tabla por servicio y ciudad

| Servicio × ciudad | Consulta prioritaria | URL objetivo (URL que aparece hoy) | Problema demostrado | Cambio publicado | Recorrido móvil probado (375×812, hasta la revisión, sin enviar) | Métrica de negocio |
|---|---|---|---|---|---|---|
| Farmacia × CSL | pharmacy delivery cabo / to my hotel | /pharmacy-delivery-cabo-san-lucas/ (hoy: home, pos. 6) | 0 clics en la página objetivo; la acción principal era "Book care"; reseñas de IV; zona hablaba de visitas; afirmación de entrega 24/7 | Acción "Order pharmacy delivery", sección para recibir en el hotel, zonas a pedir con área, FAQ | OK: tarjeta CSL → `/book/?service=pharmacy&area=cabo-san-lucas`; farmacia marcada; lista; "When should we deliver?"; revisión con "Total: priced when we confirm your order"; booking_start {service: pharmacy, area: cabo-san-lucas} | Pedidos de farmacia confirmados (correos "Pedido de farmacia", conciliados en CRM) |
| Farmacia × SJD | pharmacy san jose del cabo / farmacia a domicilio san josé del cabo | /san-jose-del-cabo/ y /es/farmacia-a-domicilio-cabo/ (hoy: ninguna, pos. 8–12) | Sin acceso directo a farmacia desde SJD; en Bing, ausentes y la competencia tiene página SJD | CTA de pedido y 5 zonas con `area=san-jose`; FAQ | OK: hero SJD → `/book/?service=pharmacy&area=san-jose`; zona "San José del Cabo" conservada en detalles y revisión | Igual, filtrando por zona SJD |
| IV × CSL | iv therapy cabo | /iv-therapy-cabo/ (pos. 19; la home pos. 6) | El suero no se conservaba al pasar a reservar | `?drip=` en las páginas de suero; "Book this IV"; FAQ de hotel | OK: /hangover-rescue/ → `/book/?drip=hangover-rescue`; revisión "Hangover Rescue IV × 1 — $159 (tax incl.)", zona CSL | Reservas IV pagadas (Stripe `purchase`, ref PD-…) |
| IV × SJD | iv therapy san jose del cabo | /san-jose-del-cabo/ (pos. 21–23) | En Bing ausentes; purecabo y cabobaymedical en el top 5 | Ya publicado en 2716d81; sin cambios nuevos | OK: `/book/?service=iv&area=san-jose` → elegir suero → revisión con $159 y zona San José | Igual, zona SJD |
| Médico × CSL | house call doctor cabo / hotel doctor cabo san lucas | /home-doctor-cabo-san-lucas/ y /sick-at-resort-cabo-hotel-doctor/ (Bing #2) | La guía no llevaba a reservar; no decía quién visita, qué se cobra aparte ni cómo se entra al hotel; promesas de minutos | Lista con precio, equipo, extras y acceso; 2 CTA de reserva; promesas eliminadas | OK: guía → `/book/?service=doctor`; "Doctor visit at your location — $189", zona CSL | Reservas de médico pagadas (Stripe) |
| Médico × SJD | doctor san jose del cabo / palmilla doctor | /san-jose-del-cabo/ | Precio sin aclarar extras | Tarjeta con $189, extras y "Who visits you" | OK: `/book/?service=doctor&area=san-jose` → zona San José en la revisión | Igual, zona SJD |

- **Los Cabos (regional) y Corredor:** no hay datos diferenciados suficientes, así que se reportan dentro de CSL/SJD. "pharmacy delivery los cabos" tuvo 1 clic / 67 impr. sobre la home. El Corredor conserva su zona (`area=corridor` / `palmilla`) en las tarjetas de farmacia.
- **Recorridos:** se probaron en el servidor local de la rama (misma salida estática que el Preview de Vercel), con `gtag` interceptado. Ningún pedido ni reserva se envió (no hubo correos al equipo ni Stripe). El pago completo en modo de prueba queda **PENDIENTE**: el Preview no tiene clave de prueba de Stripe y la introduce el dueño.

## 6. Perfil de Empresa en Google (Maps): valores exactos para el administrador

**PENDIENTE DEL DUEÑO.** La cuenta con sesión iniciada solo administra RMC Pharmacy, que es otro negocio. No se crea ninguna ficha nueva ni duplicada, ni con la ubicación de Cabo Walk-In Clinic.

Hallado en la ficha pública "Pharmacy Doctors - Delivery & IV Therapy Cabo":
- teléfono 624 405 0441, distinto del sitio (+52 624 226 1023);
- sin sitio web;
- nombre con palabras clave.

Correcciones que debe aplicar quien administre la ficha:

| Campo | Valor |
|---|---|
| Nombre | el nombre real del negocio, tal como aparece en la fachada y los documentos (sin "Delivery & IV Therapy Cabo") |
| Sitio web | https://www.pharmacydoctors.com/ |
| Teléfono principal | +52 624 226 1023 |
| Enlace de citas | https://www.pharmacydoctors.com/book/ |
| Servicios | Farmacia a domicilio (gratis desde $99 USD); Médico a domicilio $189 USD; Terapia IV desde $159 USD (impuestos incluidos) |

Bing Places y Bing Webmaster Tools: **PENDIENTE DE ACCESO**, sin sesión.

## 7. Medición: de la consulta al pedido o reserva pagada

- **Pedido de farmacia confirmado** (métrica final):
  - Cada pedido llega al equipo con el asunto "Pedido de farmacia" y la ref PD-…
  - Se cuenta como confirmado cuando el equipo lo marca en el CRM o la hoja tras confirmar existencias y precio.
  - No se cobra en línea.
- **Reserva pagada de médico o IV:** Stripe `purchase` (ref PD-…); una sola venta por ref.
- **Intermedios en GA4:**
  - `booking_start` {service: pharmacy | iv | doctor | doctor+iv | video, where, area};
  - `booking_request` {value, currency, items, service};
  - `whatsapp_click`.
  - Un WhatsApp sin ref se registra como "sin atribución".
- **Origen:**
  - Google orgánico: GSC.
  - Maps: estadísticas del Perfil de Empresa (PENDIENTE DE ACCESO).
  - Bing: Webmaster Tools (PENDIENTE DE ACCESO).
  - Para "near me", anotar siempre la ubicación de la consulta.
- **Privacidad:** la analítica no recibe lista de medicamentos, síntomas, nombre, teléfono ni correo. Esos datos van solo al correo interno del equipo. Las URL solo llevan `service`, `drip`, `area` y `group`.

## 8. Notas técnicas

- Los JSON de blog de noviembre no coinciden con el HTML publicado: **no regenerar** esas entradas sin revisarlas, porque reintroducirían texto viejo.
- `blogpost.pl`: el CTA por defecto dice "pharmacy delivery every day", sin minutos; admite `book` / `book_label`.
- Pruebas de `api/` (14/14) en verde tras el cambio de asunto.

## 9. Pendientes del dueño

1. Corregir el Perfil de Empresa (sección 6).
2. Confirmar la tarifa de envío por debajo de $99 USD por zona; hasta entonces "se cotiza".
3. Pedir reseñas reales de farmacia con una petición neutral, sin incentivos ni datos clínicos.
4. Clave de PRUEBA de Stripe en el Preview, para validar el pago completo.
5. Acceso a Bing Webmaster y Bing Places.

## 10. Próximas 3 oportunidades (por potencial de pedidos o reservas y evidencia)

1. **Bloque "Pharmacy delivery to your hotel in San José del Cabo" en /san-jose-del-cabo/, o página propia si el día 30 muestra impresiones.** Evidencia: en Bing, los competidores con página SJD de farmacia ocupan el top. Nuestra demanda histórica en SJD: 57 impresiones en pos. 8–12, sin página dedicada.
2. **Ficha de Google corregida (web, teléfono, enlace de citas).** Evidencia: la mayoría de los clics de farmacia vienen de consultas "near me" y de marca, donde Maps decide; la ficha hoy no enlaza al sitio y tiene otro teléfono.
3. **/iv-therapy-cabo/ en el top 10 de "iv therapy cabo":** con 1,042 impresiones en pos. 19, el CTR es casi 0. Siguiente paso: comparar a los 28 días si el suero preseleccionado y la FAQ de hotel suben la conversión. Después, enlazar desde la home a la página de IV con el texto "IV therapy in Cabo".

## 11. Bloque de farmacia a domicilio en San José del Cabo (rama `sjd-pharmacy`, oportunidad 1)

- Nueva sección `#pharmacy-sjd` en /san-jose-del-cabo/, entre "Everything we bring to you" y "Where you are staying". Lleva el H2 "Pharmacy delivery to your hotel in San José del Cabo".
- Contenido:
  - tres pasos: enviar la lista; confirmar existencias, precio, tarifa y hora antes de pagar (con receta válida para medicamentos con receta); entrega en recepción, lobby, caseta o puerta;
  - condiciones autorizadas: gratis desde $99 USD; por debajo de $99 se cotiza la tarifa de la zona; WhatsApp 24/7 y entrega todos los días; de 10 PM a 7 AM según disponibilidad, con posible cargo;
  - cómo recibir en un resort, con enlace a /pharmacy-delivery-cabo-san-lucas/#receive;
  - opción de médico en San José ($189).
- Botones y enlaces:
  - "Order pharmacy delivery in San José" lleva a `/book/?service=pharmacy&area=san-jose` (data-track `sjd_pharmacy_order`);
  - WhatsApp con texto de San José;
  - enlaces de pedido para Puerto Los Cabos y Costa Azul, y a la versión en español.
- La tarjeta de farmacia de la misma página enlaza al bloque con "How it works".
- **No se tocaron** el título, la meta descripción ni el H1. El H1 ya incluye "pharmacy delivery in San José del Cabo", y cambiar el título dentro de la ventana de 28 días de 2716d81 mezclaría el efecto de ambos cambios. Tampoco se crea una página nueva: primero se mide si este bloque gana impresiones en "pharmacy san jose del cabo" y "pharmacy delivery san jose del cabo".
- Probado en el servidor local de la rama: móvil 375×812 (una columna, sin desbordamiento, botones a todo el ancho) y escritorio 1280. El botón abre la reserva con farmacia marcada, la lista arriba y "We deliver in San José del Cabo".
- **Publicado** con aprobación del dueño: merge 80aff79, despliegue de producción `pharmacydoctors-iiamqyokk` creado el 2026-12-08 20:02:12 MST.
- Verificación en producción:
  - /san-jose-del-cabo/ responde 200 con `#pharmacy-sjd`;
  - enlaces de pedido: san-jose ×6, puerto-los-cabos ×2, costa-azul ×2; `sjd_pharmacy_order` ×1;
  - JSON-LD válido; título y H1 sin cambios;
  - /, /book/, /pharmacy-delivery-cabo-san-lucas/ y /es/farmacia-a-domicilio-cabo/ responden 200.
- Ventana de 28 días completos para este cambio: 2026-12-09 → 2027-01-05. Coincide con la de growth-3-services, así que en el informe del día 30 se lee junto a ella, separando las consultas de farmacia en San José.
- La indexación de /san-jose-del-cabo/ ya está incluida en la tarea programada del 2026-12-09 10:00 MST.
