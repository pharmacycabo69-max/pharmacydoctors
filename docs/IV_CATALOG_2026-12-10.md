# Catálogo de sueros — 2026-12-10

Rama `iv-catalog` (sobre `price-intent`, PR 13). Nada publicado en producción.

## 1. Productos reales

Fuente: `api/_lib/catalog.mjs` (servidor), `assets/booking.js` (formulario) y las fichas. Los tres coinciden. No hay catálogo en Supabase ni productos creados en Stripe: el servidor calcula el total y Stripe recibe solo folio, tipo genérico (`iv`) e importe.

| ID | Nombre | URL | Hotel/villa | Clínica | Grupo 6+ | Revisión | Cobro |
|---|---|---|---|---|---|---|---|
| `rapid-hydration` | Rapid Hydration | /rapid-hydration/ | $159 | $129 | $119 | Preguntas de salud | 100 % en línea |
| `hangover-rescue` | Hangover Rescue | /hangover-rescue/ | $159 | $129 | $119 | Preguntas de salud | 100 % en línea |
| `myers-cocktail` | Myers Cocktail | /myers-cocktail/ | $159 | $129 | $119 | Preguntas de salud | 100 % en línea |
| `immunity-armor` | Immunity Armor | /immunity-armor/ | $159 | $129 | $119 | Preguntas de salud | 100 % en línea |
| `energy-b12` | Energy & B12 | /energy-b12/ | $159 | $129 | $119 | Preguntas de salud | 100 % en línea |
| `performance-recovery` | Performance & Recovery | /performance-recovery/ | $159 | $129 | $119 | Preguntas de salud; analgésico solo con aprobación médica | 100 % en línea |
| `beauty-glow` | Beauty Glow | /beauty-glow/ | $159 | $129 | $119 | Preguntas de salud | 100 % en línea |
| `nad-plus` | NAD+ | sin ficha | $279 | $279 | No aplica ni cuenta para los 6 | Valoración médica primero | No se cobra en línea; solicitud (dueño, 2026-12-10) |

## 2. Matriz de nombres

| Nombre revisado | Resolución | Producto |
|---|---|---|
| Rapid Hydration | Producto | `rapid-hydration` |
| Hydration Boost | No existe en esta marca; intención cubierta por el filtro «Hydration» | `rapid-hydration` |
| Jet Lag Recovery, Post-Flight Reset, After a Long Flight | Intención de búsqueda | `energy-b12` (ficha) y `rapid-hydration` (filtro) |
| Hangover Rescue | Producto | `hangover-rescue` |
| Hangover Recovery | Alias de búsqueda | `hangover-rescue` |
| Performance & Recovery | Producto | `performance-recovery` |
| Muscle Recovery, Athletic Recovery, Athletic Performance | Intención de búsqueda; mismo servicio deportivo | `performance-recovery` |
| Recovery IV | Ambiguo: no se usa como nombre | — |
| Energy & B12 | Producto | `energy-b12` |
| B-Complex Energy, Energy Boost | No existen; intención cubierta | `energy-b12` |
| Focus & Clarity | No existe; sin producto equivalente verificado | Pendiente 4 |
| Myers' Cocktail | Producto | `myers-cocktail` |
| Multivitamin, Total Wellness | No existen; no se equiparan a Myers sin ficha clínica | Pendiente 4 |
| Rejuvenation, Stress Relief | No existen | Pendiente 4 |
| Immunity Armor | Producto | `immunity-armor` |
| Immunity Boost, Immunity Pro | No existen | — |
| Beauty Glow | Producto; contiene glutatión | `beauty-glow` |
| Skin Health | No existe; intención cubierta | `beauty-glow` |
| Glutathione IV | Ingrediente de Beauty Glow; no se vende como infusión aparte | `beauty-glow` |
| Glutathione Add-On | No existe en el cobro | Pendiente 2 |
| NAD+ IV | Producto sin ficha | `nad-plus` |
| Detox, Detox & Reset | No existen | Pendiente 4 |
| Feeling Sick, Stomach Illness at My Hotel | Entrada a valoración médica, no a un suero | /home-doctor-cabo-san-lucas/, /food-poisoning-cabo-san-lucas/ |

## 3. Cambios

- `/iv-therapy-cabo/`: selector por necesidad (Browse all IVs, After a long flight, After golf or a workout, Hydration, After a night out, Contains glutathione, Wellness); selector hotel/villa o clínica que cambia precio y enlace de reserva; botones «Book [nombre]» y «View details»; filtro y modalidad se conservan al volver.
- `/performance-recovery/`: título y H1 con «muscle & athletic recovery»; se retiran promesas («faster muscle recovery», «no more cramps», «the IV the pros use»).
- `/beauty-glow/`: título y H1 con glutatión; aclara que está incluido sin cargo extra; se retira «delivers what creams and pills cannot».
- `/energy-b12/`: título «Post-Flight IV Hydration in Los Cabos»; fecha de llegada y hora de Los Cabos; se retira «Jet Lag Relief» y «No crash».
- Las 7 fichas decían «No payment now»; la reserva cobra el 100 %. Corregido.
- Analítica: `iv_filter`, `iv_place`, `drip` en `book_link_click` y `drips` en los eventos de reserva. Solo ids de catálogo y rutas.
- `scripts/dev-server.mjs`: rutas de Windows.

## 4. Pruebas (local, 375 px, Stripe y correo simulados; sin cargos ni avisos reales)

| Caso | Resultado |
|---|---|
| a) Ficha Muscle → clínica → pago | $129 en página, servidor y Stripe simulado; doble toque = 1 sesión; rechazo → reintento = misma sesión; 1 correo al equipo con el producto; 1 evento `purchase`, no se repite al recargar |
| b) Contains glutathione | Solo Beauty Glow; $159; sin cargo adicional; al volver se conserva el filtro |
| c) After a long flight | Energy & B12 y Rapid Hydration; reserva de Energy & B12 con fecha, hora de Los Cabos y zona hasta la revisión |
| d) Grupo mixto | 5 = $795; 6 (2+2+2) = $714; 6 + NAD+ = $993 en página, servidor y Stripe simulado; 1 reserva |
| e) Valoración previa | NAD+ solo: solicitud sin sesión de pago. NAD+ con otros sueros: se cobra el resto y NAD+ queda como saldo tras la valoración |
| Automáticas | 18/18 |

Sin probar: Stripe en modo de prueba real (la vista previa no tiene clave de prueba), webhook real, entrega real de correos, Safari/iPhone físico.

## 5. Pendientes del negocio

1. NAD+: resuelto el 2026-12-10, valoración primero y sin cobro en línea. Falta decidir cómo se cobra tras la valoración (hoy lo indica el equipo) y si se aprueba una ficha propia.
2. Immunity Armor: la ficha dice «+ Glutathione» en la entrada y «Glutathione (optional)» en la composición; la tarjeta no lo lista. ¿Lo incluye, es opcional sin costo o tiene cargo? Hasta saberlo no aparece en «Contains glutathione».
3. ¿Se vende glutatión solo o como complemento? Hoy no.
4. ¿Existen en esta marca Focus & Clarity, Total Wellness, Multivitamin, Stress Relief, Rejuvenation o Detox? No están en el catálogo y no se publicaron.
5. Las fichas de Rapid Hydration, Hangover Rescue, Myers Cocktail e Immunity Armor conservan textos de beneficio sin respaldo en «Why guests choose it». Falta la misma revisión.
6. Catálogo en español: conserva las etiquetas anteriores del filtro.

## 6. Segunda pasada de diseño (2026-12-10)

- `/iv-therapy-cabo/` y `/es/sueroterapia-a-domicilio-cabo/`: portada compacta con foto, selector «Hotel or villa / At the clinic» junto al catálogo, cuadrícula de ocho fotos (2 columnas en móvil, 3–4 en escritorio), filtros cortos con contador y «Show all IVs», «Compare» solo al activarlo. En 390 px las tarjetas empiezan en 602 px (antes 2569 px).
- Ocho fichas con la misma primera pantalla: foto, nombre, intención, modalidad, precio y botón del producto. Barra inferior solo cuando el botón principal sale de pantalla.
- Ficha nueva `/nad-plus-iv-therapy-cabo/` (valoración primero, sin cobro al solicitar).
- Rapid Hydration, Hangover Rescue, Myers Cocktail e Immunity Armor: se retiraron las promesas de «Why guests choose it» (resuelve el pendiente 5).
- Menú «IV Therapy» en todo el sitio: «View all IVs», los ocho sueros y «Group IV visits»; «Pharmacy delivery» directo en el menú móvil.
- Imágenes en `assets/iv/` (WebP 480/960 + JPG, 4:3), hechas con fotos que ya estaban en el proyecto. No se generó ninguna imagen nueva.

### Fotos que faltan (se usa la mejor disponible)

| Tarjeta | Foto actual | Falta |
|---|---|---|
| Energy & B12 | Alberca de villa | Suite con maleta de cabina («After a long flight») |
| Performance & Recovery | Visita real bajo palapa | Equipo con bolsa de golf o terraza deportiva |
| Hangover Rescue | Habitación con una persona en cama | Habitación sin persona, equipo preparado |
| Immunity Armor | Sala con una persona | Preparación clínica en tonos claros |
| Beauty Glow | Visita real en terraza | Entorno sereno sin huéspedes |

Capturas de antes y después: `docs/iv-design-2026-12-10/`.
