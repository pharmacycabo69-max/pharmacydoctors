# Informe V5 — Motor de reserva, móvil, Sofía, conversión

Fecha: 13 de diciembre de 2026. Rama `v5-booking-engine` (desde `main` 207e3d8). La propina va aparte, en la rama `v5-tip-zero`.
**Nada de esto está publicado en producción.** Solo hay vistas previa (Preview) de Vercel.

## 1. Problemas encontrados

- **Sofía no cerraba.** El CSS que inyectaba `sofia-ui.js` ponía `#pdai-panel{display:flex}`, y esa regla ganaba a `panel.hidden = true`. El panel seguía visible y tapaba la página.
- **Sofía abría el teclado** al abrirse (enfocaba el campo de texto) y no existía una función de cierre que otros scripts pudieran llamar.
- **Errores del cerebro de Sofía**:
  - `doctora?` coincidía con «doctor» y respondía en español en páginas inglesas.
  - `m[eé]dic` captaba «medication» y lo trataba como una visita del doctor.
  - «Doctor price at my hotel» devolvía los precios de IV.
  - No había respuestas para bótox, rellenos, estética, aclaramiento ni NAD+.
- **Cada botón «Book» llevaba a otra página** (`/book/` o `#book`). No había una forma única de reservar sin salir de la página.
- **El catálogo IV y la estética preseleccionaban opciones**: Rapid Hydration y Lip Fillers venían elegidos por defecto.
- **El CTA principal de farmacia** bajaba a un formulario (`#quote`) en lugar de abrir WhatsApp.
- **La barra móvil no tenía «Book Now»** y Sofía ocupaba un hueco flotante aparte.
- **Faltaban eventos de analítica**: `book_now_click`, `select_iv`, `select_date`, `sofia_*` y otros.

## 2. Problemas corregidos

Todos los anteriores, además de:

- Las tarjetas de la portada reservan sin salir de la página.
- Se añadió el selector de cantidad para mezclar sueros, con el total en vivo.
- Pasos claros en dos tiempos: «1 of 2 · Your visit» y «2 of 2 · Your details».
- Los botones Atrás del navegador y del móvil funcionan dentro de la hoja.
- El foco queda atrapado en la hoja y la página de fondo no se desplaza.
- La hoja se adapta al teclado.
- Se agrandaron los objetivos táctiles pequeños (ver punto 15).

## 3. Archivos modificados

| Archivo | Cambio |
|---|---|
| `assets/book-engine.js` (nuevo) | Hoja global «Book Now»: selector, catálogo IV, estética, farmacia y formulario |
| `assets/booking.js` | Se puede montar dentro de la hoja; dos pasos; sin preselección; mezcla de sueros; `select_date` |
| `assets/sofia-ui.js` | Ventana nueva, un solo `closeSofia()`, acciones hacia el motor |
| `assets/sofia-brain.js` | Reescrito: idioma de la página, intenciones por prioridad, acciones con id estable |
| `assets/site.js` | `pdMenuClose()`; el menú cierra Sofía y la hoja |
| `assets/v5.css` | Estilos de la hoja, la barra, las tarjetas, Sofía y los objetivos táctiles |
| `assets/v5/aesthetic-*` (nuevas) | Miniaturas de estética |
| `scripts/v5-chrome.mjs` | Barra móvil con Book Now; botón «Book» en la cabecera; carga de `book-engine.js` |
| `scripts/v5-service.mjs` | El CTA de farmacia es WhatsApp; «Send a list online» queda como segunda opción |
| `scripts/pages/home-*.html` → `index.html`, `es/index.html` | Portadas con 4 tarjetas |
| 89 páginas HTML | Regeneradas por los scripts: cabecera, barra y scripts |
| `tests/sofia-brain.test.mjs` (nuevo) | 41 pruebas de intención e idioma |

Rama `v5-tip-zero`: `assets/booking.js`, `api/_lib/catalog.mjs` y `assets/v5.css`.

**No se tocó** `api/` en la V5, ni `vercel.json`, `sitemap.xml` ni `robots.txt`.

## 4. Cómo funciona el nuevo motor de reserva

`window.openBooking({service, drip, drips, where, qty, treatment, view, source})` abre una hoja inferior en móvil (panel centrado en escritorio) sobre la página actual, sin recargarla.

Vistas:
- **Selector**: 4 servicios principales y 6 mosaicos (video, clínica, grupos, enfermería, rayos X, precios), más «Ask Sofía».
- **Catálogo IV**: hotel $159, clínica $129 y grupo $119, en dos columnas.
- **Estética**.
- **Farmacia**.
- **Formulario**: `booking.js` se carga solo al primer uso y se monta dentro de la hoja. Es el mismo formulario y el mismo servidor de reservas y pagos de la V4.

Comportamiento:
- Una sola entrada en el historial: Atrás vuelve un paso o cierra.
- La X, Esc y el fondo cierran la hoja.
- Bloquea el scroll de fondo, atrapa el foco y lo devuelve al botón de origen.
- Al abrirse cierra Sofía y el menú.
- Si `booking.js` no carga, muestra un teléfono y WhatsApp.

## 5. Cómo funciona el nuevo Book Now

Responden:
- «Book Now» de la barra móvil y «Book» de la cabecera;
- cualquier elemento con `data-book`;
- cualquier enlace a `/book/` o `/es/reservar/`.

Abren la hoja con el servicio de la página: en la ficha del doctor, el doctor; en una ficha IV, ese suero; en la portada, el selector. Las páginas `/book/` siguen existiendo y funcionan sin JavaScript.

## 6. Hotel Doctor

1. «Book Now» → «1 of 2 · Your visit · When works for you?». Muestra la tarjeta del servicio ($189, editable), «Next available» o «Pick a time» (hoy, mañana u otra fecha, y hora de Los Cabos) y el botón «Continue · $189 USD →».
2. «2 of 2 · Your details and payment»: dirección, nombre, teléfono con país, email, nota opcional, propina, política y «Continue to payment».

## 7. Catálogo IV

- Segmentos Hotel/villa $159, Clínica $129 y Grupo 6+ $119.
- Tarjetas con foto, precio, Book Now y Details.
- Al elegir un suero: «Your IV visit», con el suero elegido y `[−] n [+]`, «+ Add a different IV (mix drips)» y el total en vivo.
- Comprobado:
  - 1 = $159, 2 = $318, 5 = $795, 6 = $714, 8 = $952, 10 = $1,190;
  - en clínica, 2 = $258;
  - con NAD+, el total no cambia: no entra en el precio de grupo y no se cobra al reservar.

## 8. Farmacia

El botón principal abre `wa.me/526242261023` con el mensaje exacto, en inglés o en español según la página, desde:
- la portada;
- la hoja;
- las 7 páginas de farmacia;
- las páginas de zona;
- Sofía.

No hay página intermedia, ni cobro, ni pedido automático. «Send a list online» abre el formulario de cotización, sin cobro. El enlace solo lleva el texto preparado: nunca medicamentos, síntomas ni datos del visitante.

## 9. Estética

- Cuatro tratamientos con precio de referencia:
  - labios: $600;
  - bótox del tercio superior: $550 (zonas pequeñas desde $170);
  - rejuvenecimiento: desde $300;
  - Cosmelan: $1,500.
- Cada uno tiene su mensaje de WhatsApp, más «Request an evaluation» (solicitud sin cobro) y «I'm not sure — help me choose».
- Nada viene preseleccionado.
- Se indica la valoración presencial con la Dra. Rosibel Núñez Rojo.

## 10. Sofía

Ventana:
- Foto, «Sofía» y «PharmacyDoctors Virtual Concierge».
- Saludo breve: «Hi, I'm Sofía! How can I help you today?».
- Aviso «I'm a virtual assistant».
- 6 opciones con icono y flecha.
- Campo «Type your question…», «Back to menu», Call, WhatsApp, «For emergencies in Mexico, call 911.» y «Close chat».
- En móvil es una hoja inferior y en escritorio un panel lateral.

Comportamiento:
- Nunca se abre sola ni abre el teclado.
- Un único `closeSofia()` (expuesto como `window.pdSofiaClose`) para la X de 48 × 48 px, Esc, «Close chat», el toque fuera y cada paso al motor.
- Cerrada: `hidden = true` y `display: none`, sin superficie que bloquee clics.

Cerebro:
- Manda el idioma de la página. Las palabras compartidas (doctor, hotel, Los Cabos, IV, NAD+, Botox) no lo cambian; un texto claramente en el otro idioma sí.
- Intenciones por prioridad, con límites de palabra: emergencia → persona → estética → NAD+ → grupo → video → farmacia → seguro → cancelación → ubicación → enfermería → rayos X → IV → doctor → pago → horario → cobertura → precio.
- Respuestas breves con acciones: sin diagnósticos, recetas, dosis, inventario ni tiempos de llegada.
- Las emergencias dan el 911 sin botones de compra.
- Se carga después de la página, para no afectar a la velocidad.

## 11. Cómo se conecta Sofía al motor

Las opciones usan acciones con identificador estable, no el texto del botón:

| Acción | Resultado |
|---|---|
| `open_booking {service, where, drip}` | Abre el formulario del servicio |
| `open_iv_catalog` | Abre el catálogo IV |
| `open_group_catalog` | Abre el catálogo en modo grupo |
| `open_aesthetic_catalog` | Abre los tratamientos estéticos |
| `open_whatsapp {topic}` | Abre WhatsApp con el mensaje preparado |
| `call` | Llama al equipo |

Antes de abrir la hoja, Sofía se cierra: nunca quedan dos ventanas abiertas. «Talk to Our Team» muestra Call now y WhatsApp.

## 12. Mejoras de diseño

- Hoja inferior con asa y cabecera fija (rótulo, título, atrás y X).
- CTA fijo abajo con el precio.
- Microinteracciones de pulsación y transiciones de 200 ms, respetando `prefers-reduced-motion`.
- Barra móvil blanca: Book Now, Call, WhatsApp y Sofía con su foto.
- Hero de la portada más bajo y 4 tarjetas de servicio con foto y precio.
- «More care» con iconos y precios.
- Sofía con el estilo del PDF (lista con iconos verdes, botón de contorno «Close chat»).

## 13. Mejoras adicionales detectadas (no hechas)

- Migrar el blog diario para que salga ya con la cabecera V5 (el generador no está en este repositorio): hasta entonces, ejecutar `node scripts/v5-chrome.mjs` tras cada post.
- Unificar los textos de WhatsApp en un solo archivo de datos: ahora están en `sofia-brain.js`, `book-engine.js` y `v5-service.mjs`, todos iguales.
- Probar en Safari de un iPhone real.

## 14. SEO

Inventario de las 89 páginas antes (main 207e3d8) y después:

- **0 cambios** en URL, título, descripción, robots, canonical, hreflang, H1, JSON-LD, sitemap, enlaces rotos o imágenes sin alt.
- Solo cambian el número de palabras (textos de la barra y la cabecera) y los enlaces internos de 2 páginas (las tarjetas de la portada).
- La hoja no crea URLs nuevas: usa `history.pushState` con la misma URL.

## 15. Pruebas ejecutadas

- `node --test tests/`: **67/67**. Incluye las 41 pruebas de Sofía con las 18 frases del encargo y otras 15.
- **Prueba de extremo a extremo** en local, con Stripe y Resend simulados (Chromium/Edge, móvil 390 × 844 táctil): **37/37**.
  1. Book Now: abre sin recargar, elegir servicio, cerrar, reabrir y Atrás.
  2. Doctor: horario visible, mañana a una hora elegida, datos y $189. Inicia Stripe (simulado) con el total correcto; el pago cancelado vuelve a la página y permite reintentar.
  3. IV: dos columnas, Performance & Recovery, cantidad 2 = $318, clínica = $258.
  4. Grupo: 5 = $795, 6 = $714, 8 = $952, mezcla de 8 = $952; NAD+ añadido = 9 sueros y $952.
  5. Farmacia: número, mensaje e idioma correctos (EN y ES), en la hoja y en la página.
  6. Estética: cuatro mensajes distintos, sin preselección, valoración sin cobro.
  7. Sofía: 10 aperturas y cierres (X, Esc, «Close chat», toque fuera), siempre `hidden` y `display:none`. El foco vuelve, nada invisible bloquea la página y en horizontal la X está visible.
  8. Integración: Sofía → doctor, IV, grupos y estética (el chat se cierra y se abre una sola hoja); Sofía → farmacia abre WhatsApp en una pestaña nueva con el mensaje.
  9. Errores:
     - sin `pay-config`, el formulario funciona;
     - si `booking.js` falla, se ofrecen teléfono y WhatsApp;
     - si la API falla, aparece un mensaje claro;
     - el teléfono y el email incorrectos se marcan;
     - no se pueden elegir fechas pasadas.
- **Respuesta al toque** (con la CPU 4× más lenta): Book Now 144 ms, Sofía 88 ms y tarjeta de la portada 144 ms (antes 200 ms; se corrigió).
- **Anchos 320, 375, 390, 393, 414, 430, 768, 1024, 1366 y 1440** en portada EN/ES, doctor, IV, farmacia, la hoja (selector, doctor, IV, estética) y Sofía: sin desborde horizontal.
  - Los objetivos táctiles de la hoja y de Sofía miden ≥ 40 px.
  - Se agrandaron el logo, la hamburguesa, los enlaces sueltos, las migas, el teléfono y los títulos con enlace.
- **Propina** (rama `v5-tip-zero`, en local): $189 sin propina, plegada; abrir → elegir 15 % → $217.35.
- **Preview**: comprobado con la cabecera de bypass (ver punto 20).

## 16. Pruebas que no se pudieron completar

- **WebKit / Safari**: no está instalado y no se descargó nada. Las pruebas son en Chromium (Edge) con emulación móvil. Falta probarlo en un iPhone real.
- **Pago real con Stripe**: no se hizo (está prohibido hacer cobros reales). El Preview no tiene clave de prueba de Stripe, así que allí doctor e IV se envían como solicitud.
- **GA4**: no hay acceso para ver los eventos en tiempo real. Se comprobó que se emiten en `gtag`.
- **Teclado físico de un móvil real**: el ajuste al teclado (`visualViewport`) se comprobó solo en emulación.

## 17. Errores pendientes

- **LCP**: la V5 añade entre 0 y 110 ms en algunas páginas (ver punto 18), por los 3 KB de CSS y los 9 KB de JS comprimidos del motor. Sigue muy por debajo de 2,5 s.
- **Enlaces de texto de 24–27 px de alto** en párrafos y en el pie. Cumplen el mínimo AA (24 px), pero no los 44 px recomendados.

## 18. Rendimiento antes y después

Medición local con el mismo servidor y compresión brotli (como Vercel). Condiciones: móvil 390 × 844, CPU 4× más lenta, red de unos 1,6 Mbps con 150 ms de latencia y caché desactivada. Mediana de 3 pasadas (IV y farmacia: 1 pasada).

| Página | LCP main | LCP V5 | CLS main | CLS V5 |
|---|---|---|---|---|
| Portada EN | 1044 ms | 1128 ms | 0 | 0 |
| Portada ES | 1076 ms | 1184 ms | 0 | 0 |
| Doctor | 1336 ms | 1432 ms | 0 | 0 |
| Catálogo IV | 1384 ms | 1440 ms | 0 | 0 |
| Farmacia | 1188 ms | 1152 ms | 0,006 | 0 |

INP (respuesta al toque, CPU 4× más lenta): 88–144 ms, por debajo de 200 ms.

Objetivos del encargo: LCP < 2,5 s ✔, INP < 200 ms ✔, CLS < 0,1 ✔.

## 19. Estado real de Stripe

- La V5 **no toca el servidor de pagos**. El importe lo calcula el servidor (`priceCart` y `tipCents`): nunca se confía en el precio del navegador. Hay clave de idempotencia contra cobros dobles, y a Stripe solo llegan el folio, el tipo de servicio y los importes.
- Se cobra al reservar: doctor ($189 hotel, $99 clínica) e IV.
- No se cobra al reservar: NAD+, video, farmacia, enfermería, estética y rayos X.
- Producción está en modo real (sin cambios). El Preview no tiene clave de prueba (`mode: null`): las reservas van como solicitud.
- **Propina**: en producción y en la V5 sigue el 15 % preseleccionado ($159 → $182.85; $189 → $217.35). La rama `v5-tip-zero` la deja en 0 % por defecto y plegada en «Add a tip (optional)» (No tip / 10 / 15 / 20 % / Other). `DEFAULT_TIP_PCT` pasa a 0 en el servidor, y una configuración que llegue tarde no sustituye la elección del cliente. **Necesita tu aprobación comercial.**

## 20. Estado real del despliegue

- **Producción (www.pharmacydoctors.com): sin cambios.** Sigue en `main`.
- Vista previa de la V5: `https://pharmacydoctors-git-v5-booking-engine-cabo-pharmacy.vercel.app/`
- Vista previa de la propina: `https://pharmacydoctors-git-v5-tip-zero-cabo-pharmacy.vercel.app/`
- Ambas están protegidas por Vercel.

## 21. Cómo revertir

- **Antes de publicar**: no hace falta nada; basta con no fusionar las ramas.
- **Después de publicar**: `git revert -m 1 <commit de la fusión>` en `main` y push. Vercel vuelve a publicar la versión anterior. Ningún cambio de la V5 afecta a datos, pagos ni URLs, así que revertir no rompe enlaces.
- **Si llega a publicarse la propina**: revertir solo su commit (rama `v5-tip-zero`).
- **Tras revertir**: ejecutar `node scripts/v5-chrome.mjs` si después llegó algún post nuevo del blog.

## Capturas (móvil real, 390 × 844)

En `screens/`:

| Archivo | Vista |
|---|---|
| `01-home.jpg` | Portada |
| `02-bar.jpg` | Barra inferior |
| `03-book-now-chooser.jpg` | Book Now global |
| `04-doctor-step1.jpg` | Reserva de doctor, paso 1 |
| `05-doctor-pick-time.jpg` | Selección de horario |
| `06-iv-catalog.jpg` | Catálogo IV |
| `07-iv-selected.jpg` | Suero seleccionado |
| `08-group.jpg` | Reserva de grupo |
| `09-pharmacy.jpg` | Farmacia en la hoja |
| `10-aesthetic.jpg` | Estética |
| `11-sofia-open.jpg` | Sofía abierta |
| `12-sofia-answer.jpg` | Respuesta de Sofía |
| `13-sofia-closed.jpg` | Sofía cerrada |
| `14-sofia-to-booking.jpg` | Sofía pasando al motor |
| `15-sofia-es.jpg` | Sofía en español |
| `16-pharmacy-page.jpg`, `17-farmacia-page.jpg` | Páginas de farmacia EN y ES |
| `18-payment-summary.jpg` | Resumen de pago (V5, propina 15 %) |
| `19-tip-optional-branch-v5-tip-zero.jpg` | Propina opcional (rama `v5-tip-zero`) |
