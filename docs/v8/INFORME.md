# PharmacyDoctors V8: ventas, catálogo visual y visibilidad en IA

Fecha: 18 de diciembre de 2026. Rama `v8-sales`, basada en main d71bce3.

**Producción no se ha tocado.** Esta versión no se fusiona con main ni se publica hasta que Sergio la revise y la autorice.

- Vista previa privada (protegida por Vercel): https://pharmacydoctors-git-v8-sales-cabo-pharmacy.vercel.app
- Capturas: `docs/v8/capturas/` (7 de móvil y 6 de escritorio).
- Auditoría previa (18 dic): `docs/AUDITORIA-2026-12-18.md`.

> **Nota sobre las instrucciones.** El archivo `PharmacyDoctors-Claude-V8.txt` no llegó adjunto: no está en el chat ni en el equipo. En Descargas solo está `CMC-Claude-V2.txt`, que es de CMC y no se usó. La V8 se hizo con las 10 prioridades del mensaje, más la petición de aparecer en las búsquedas con IA. Si el archivo trae algo distinto, se ajusta sobre esta misma rama.

## 1. Qué se mejoró

### 1. Catálogo visual de farmacia
Afecta a /pharmacy-delivery-cabo-san-lucas/, /es/farmacia-a-domicilio-cabo/ y /san-jose-del-cabo/.

- Bloque «Shop by need / Compra por necesidad» con 16 categorías y la opción «Todo». Cada categoría lleva su icono de línea y un color propio.
  - Categorías: dolor y fiebre, gripa, estómago, alergia, mareo, hidratación, sol, después del sol, botiquín, bebé, salud femenina, cuidado personal, ojos, viaje, piel y equipo médico.
- Cada producto de la lista muestra la miniatura de su categoría. En móvil las categorías van en dos filas deslizables; en escritorio, en dos filas completas.
- Los iconos son SVG en línea, unos 4 KB en total, sin descargas de imágenes. No se usaron fotos de marcas ni de productos.
- No se muestran precios: el aviso «no es una lista de existencias, confirmamos producto, receta, precio y entrega antes de pagar» se mantiene.

### 2. Catálogo premium de sueros: «¿Qué suero me conviene?»
Afecta a /iv-therapy-cabo/ y a /es/sueroterapia-a-domicilio-cabo/.

- Siete situaciones, cada una con su suero:

  | Situación | Suero |
  |---|---|
  | Después de una noche de fiesta | Hangover Rescue |
  | Vuelo largo o jet lag | Energy & B12 |
  | Mucho sol o calor | Rapid Hydration |
  | Sentirse decaído | Immunity Armor |
  | Golf, surf o ejercicio | Performance & Recovery |
  | Lucir bien para una boda o evento | Beauty Glow |
  | El clásico completo | Myers Cocktail |

- Cada tarjeta muestra «$159 a domicilio · $129 en clínica» y un botón **Reservar**. El botón abre la reserva con ese suero ya elegido, a domicilio.
- Debajo: un botón para preguntar a Sofía, un enlace a grupos (6 o más a $119 cada uno) y la nota «la enfermera confirma que el suero le conviene; en una emergencia, 911».

### 3. Reserva interactiva
- Barra de progreso de dos segmentos en la hoja de reserva de doctor y de sueros, junto al texto «1 de 2» o «2 de 2».
- No cambió nada del cobro, los precios, la propina ni los datos que se envían.

### 4. Sofía como concierge de ventas
- Entiende síntomas comunes en inglés y español: estómago o intoxicación, sol o insolación, gripa o resfriado.
- Ante un síntoma responde en este orden:
  1. el doctor primero: $189 en hotel o villa, $99 en clínica;
  2. el suero que el doctor podría sugerir: Rapid Hydration o Immunity Armor, a $159;
  3. la entrega de medicinas;
  4. la nota de cuándo llamar al 911.
- Si se trata de un niño, **no sugiere suero**.
- Si se pide un suero directamente, sigue yendo al catálogo de sueros. Las emergencias siguen teniendo prioridad.
- Si el cliente ya eligió su hotel, Sofía lo menciona («Vamos a Nobu Hotel Los Cabos»). No promete acceso a la habitación ni hora de llegada.

### 5. Búsqueda inteligente y experiencia de hotel
- El aviso «Hospedado en …» ahora también aparece en las páginas de doctor y de sueros, en inglés y español. Si el cliente eligió su hotel en otra página, lo ve aquí.
- El buscador de la portada y el de la lista de farmacia se mantienen de la V7.

### 6, 7 y 8. Farmacia, Doctor y SEO: «datos rápidos»
- Cada página principal (doctor, sueros y farmacia, en inglés y español) abre con una respuesta corta y directa, seguida de 5 o 6 datos: precio, zona, horario, quién atiende, pago y emergencia.
- Este formato es el que Google y las IA citan con más facilidad. Solo usa precios publicados:
  - doctor $189 / $99 / $59 video;
  - sueros $159 / $129 / $119 en grupo;
  - NAD+ $279 tras valoración;
  - envío gratis desde $99.
- Datos estructurados: en 31 páginas, la ficha de la empresa (`#business`) ahora incluye `sameAs` (Google Business Profile y Facebook) y `hasMap`. Esto ayuda a Google y a las IA a reconocer que web, mapa y Facebook son el mismo negocio.
- Sitemap: se actualizó la fecha de modificación de las 7 páginas que cambiaron.
- No cambió ningún título, descripción, canonical, hreflang ni H1.

### Visibilidad en IA (ChatGPT, Perplexity, Claude, Apple, Bing/Copilot, DuckDuckGo)
- `robots.txt` permite explícitamente a sus buscadores (OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, Claude-SearchBot, Claude-User, Applebot, Bingbot y DuckAssistBot). Solo quedan cerrados /partners/ y /api/.
- Nuevo `/llms.txt`: resumen en texto plano con los servicios, los precios, la zona, el pago, las emergencias y las páginas principales en inglés y español.
- Los «datos rápidos» y la ficha de empresa completa apuntan al mismo fin.

### 9. Listo para Supabase y RMC (sin conectar)
- Nueva API `/api/catalog/`. Hoy sirve el catálogo fijo: 67 productos y 16 categorías.
- Lee Supabase cuando existan `SUPABASE_URL` y `SUPABASE_ANON_KEY`, o RMC cuando existan `RMC_API_URL` y `RMC_API_KEY`. Hoy no hay ninguna de estas variables.
- Reglas:
  - nunca publica productos con receta;
  - no expone precios;
  - limpia los textos;
  - si la fuente tarda más de 2,5 s o falla, vuelve al catálogo fijo sin dar error.
- Esquema propuesto para Supabase: `docs/v8/supabase-schema.sql`, con una tabla `pharmacy_items` y una política que solo deja leer productos activos sin receta. **No se aplicó.**

### 10. Conversión en móvil
- Todas las zonas nuevas se probaron a 320, 390, 768 y 1440 px, sin desplazamiento horizontal.
- Los botones miden al menos 44 px de alto.

## 2. Pruebas realizadas

| Prueba | Dónde | Resultado |
|---|---|---|
| Pruebas unitarias (`node --test tests/`; incluye que los generadores V5–V8 dejen todo igual al repetirse) | local | **83 / 83** |
| V8 en navegador (Edge, móvil táctil): catálogo, filtro, lista, selector de sueros → reserva paso 1 y 2, datos rápidos, hotel, Sofía con síntomas, español, llms/robots/API, 4 anchos × 5 páginas | local | **32 / 32** |
| V8 en navegador | **preview protegido** | **32 / 32** |
| V7 (buscador, lista, hotel, Sofía de grupos, reserva sin envío) | local y **preview** | **55 / 55** y **55 / 55** |
| V6 (carrito de sueros 5→6→5, clínica, grupos, pago simulado) | local, Stripe simulado | **32 / 32** |
| V5 (reserva doctor/sueros, pago simulado, Sofía 10 aperturas y cierres, accesibilidad) | local, Stripe simulado | **37 / 37** |
| SEO: inventario de 96 páginas, 95 indexables, 95 en sitemap; JSON-LD válido en las 33 páginas modificadas | local | sin errores nuevos |
| Preview: páginas clave, llms.txt, robots.txt, sitemap, /api/catalog/ | curl con bypass | 200; sin bypass, 302 (protección activa) |

**Pagos.** Todas las pruebas de cobro se hicieron con Stripe y Resend simulados en local. En el preview se bloquearon los envíos a `/api/book` y `/api/pay`. No hubo ningún cobro real ni se envió ninguna reserva al equipo.

**Nota de método.** Al correr dos pruebas de navegador a la vez contra el mismo servidor local, la V6 y la V5 dieron fallas falsas: las páginas no terminaban de cargar. Corridas una por una, pasan completas.

**Velocidad.** Ver la tabla del apartado 5: CLS 0 en todas las páginas y ninguna pérdida de velocidad fuera de la variación normal.

## 3. Archivos principales

- Generador nuevo: `scripts/v8-sales.mjs`. Orden de generadores: `v5-service → v6-stays → v7-concierge → v8-sales`. Al repetirse no cambia nada.
- Iconos de catálogo: `scripts/data/catalog.mjs`.
- Estilos: `assets/v5.css` (bloque V8).
- Reserva: `assets/book-engine.js`.
- Sofía: `assets/sofia-brain.js` y `assets/sofia-ui.js`.
- API: `api/catalog.mjs`, `api/_lib/inventory.mjs` y `api/_lib/catalog-data.mjs` (generado).
- Archivos nuevos en la raíz: `llms.txt` y `robots.txt`.
- Pruebas: `tests/v8.test.mjs`.

## 4. Pendiente y decisiones del dueño

1. **Revisar el preview y autorizar** la publicación. Al aprobar: `git merge --no-ff v8-sales` en main, fuera de las 07:04 (hora del blog diario).
2. **Google Business Profile.** Agregar el sitio web `https://www.pharmacydoctors.com/`, revisar el teléfono y el horario, y reclamar la ficha si aparece «¿Es el propietario?». Es lo que más ayuda a la entidad de marca. Solo lo puede hacer el dueño.
3. **Teléfono y Cabo Walk-In Clinic.** El sitio usa el mismo teléfono que la clínica. No se cambió nada; falta la decisión sobre el número propio y sobre cómo nombrar la clínica.
4. **Claves de prueba de Stripe en el Preview de Vercel.** Hacen falta para probar el pago completo en el preview. Son secretos y requieren tu autorización.
5. **Supabase o RMC.** Para conectar el inventario: crear la tabla con `docs/v8/supabase-schema.sql` y poner las variables en Vercel. Requiere autorización.
6. **GA4.** El sitio envía datos a G-2SVKB0616K, una propiedad que no está en la cuenta pharmacycabo69. Hay que dar acceso o confirmar quién la administra.
7. **El archivo V8.txt**, si existe, para comparar con lo hecho.

## 5. Velocidad (producción contra V8)

Medición local con Edge: móvil 390×844, 4G lento (150 ms, 1,6 Mbps), CPU 4 veces más lenta, sin caché. Cada cifra es la mediana de 3 cargas.

| Página | LCP producción | LCP V8 | CLS V8 | Peso producción → V8 |
|---|---|---|---|---|
| Doctor a domicilio | 2,62 s | 2,31 s | 0 | 167 → 178 KB |
| Sueros | 3,40 s | 2,51 s | 0 | 415 → 426 KB |
| Farmacia | 1,36 s | 1,63 s | 0 | 171 → 174 KB |
| San José del Cabo | 1,78 s | 1,98 s | 0 | 135 → 139 KB |

- La V8 suma entre 3 y 11 KB por página. Las diferencias de LCP, de ±0,3 s y en ambos sentidos, están dentro de la variación normal entre cargas en estas condiciones.
- El diseño no se mueve al cargar (CLS 0).
- La página de sueros sigue siendo la más pesada (415 KB, sobre todo por las fotos de los sueros). Aligerar esas imágenes queda como mejora siguiente.
