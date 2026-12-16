# V7 Concierge — informe (15 dic 2026)

Rama `v7-concierge` (sobre `v6-hotels-delivery`, con `main` del 15 dic incorporado).
Preview: https://pharmacydoctors-git-v7-concierge-cabo-pharmacy.vercel.app (protegida, `noindex`).
Producción sin cambios hasta la aprobación de Sergio. Incluye todo lo de la V6, que sigue pendiente de aprobación.

Fuentes leídas completas: `PharmacyDoctors_Design_y_Estrategia.pdf` (18 páginas), `tecnico/Prompt_Maestro_Claude.md`,
`README.md`, `tecnico/Contrato_Catalogo.md`, `auditoria/*`, `datos/*.csv` y la demo HTML.

## Qué se implementó

| Área | Cambio | Dónde vive (sobrevive a los generadores) |
|---|---|---|
| Portada EN/ES | Buscador «What do you need today? / ¿Qué necesitas hoy?» sobre medicinas, servicios y hoteles; 6 accesos (farmacia, doctor en mi hotel, sueros, videoconsulta, clínica, rayos X). Estética sigue en «Más atención»; Grupos se suma ahí. | `scripts/pages/home-*.html` → `splice-main.mjs` |
| Farmacia EN/ES | «Arma tu lista»: 16 categorías, 67 términos bilingües con alias de marca (Tylenol → paracetamol, Pepto, Imodium, Claritin, Dramamine, Pedialyte, Electrolit…). Sin precios, existencias ni dosis. Cantidades +/−, «no está en la lista» con nombre exacto. Llena el formulario de cotización de la página. | `scripts/data/catalog.mjs` → `v5-service.mjs` (`list: true`) |
| San José del Cabo | La misma lista bajo su sección de farmacia; abre el formulario en la hoja de reserva. No se creó `/pharmacy-delivery-san-jose-del-cabo/`: la sección ya existe y una segunda página competiría con ella. | `v7-concierge.mjs` (`pd7:list`) |
| Hotel como contexto | «¿Te hospedas en un hotel o villa?»: el nombre del lugar (solo eso, sin habitación ni datos de salud) queda en la pestaña y llena la dirección de cualquier formulario. Al elegir hotel aparece «Staying at X?» con 6 servicios. El directorio de hoteles también lo fija. | `assets/v7.js`, `booking.js`, `book-engine.js` |
| Sofía | «IV for eight people at our villa tomorrow» → 8 personas, estimado $952 y botón de sueros para grupo; con menos de 6, precio normal. Emergencias siguen primero (911, sin venta). En farmacia, enlace a la lista. | `sofia-brain.js`, `sofia-ui.js` |
| Diseño | Colores del PDF: navy #123345, teal #006B60, menta #E1F2EC, arena #F5EEE3 (fondo de la lista). Botones ≥ 44 px. Tipografía Public Sans sin cambio (ya se sirve; cambiar a Inter añadiría una fuente más). | `assets/v5.css` |
| Fotos | Se conservan las fotos con la marca PharmacyDoctors (bolsa y polo con logo, doctor con la cruz, suero con etiqueta). Las fotos del paquete no llevan la marca y el propio paquete pide no presentarlas como personal real, así que no se usaron. | — |
| Analítica | Eventos nuevos sin texto escrito ni datos personales: `search_used` (tipo de resultado), `request_add` (categoría), `category_view`, `request_start`, `location_selected` (zona), `stay_service`. El envío sigue siendo `pharmacy_request`. | `assets/v7.js` |
| Rutas | `/hotels/` → directorio de hoteles (redirección temporal 307, por si después se quiere una página propia). Sitemap: fecha 15 dic en las 5 páginas cambiadas. Artículo del blog del 15 dic incorporado con el menú actual. | `vercel.json`, `sitemap.xml` |

## Pruebas

| Prueba | Resultado |
|---|---|
| `node --test tests/` (incluye 8 nuevas en `tests/v7.test.mjs`: datos sin precios ni medicamentos de receta, búsqueda con acentos/plurales/errores, find.json al día, precios publicados, idempotencia de generadores, Sofía 8 → $952 y emergencia primero) | 75/75 |
| E2E V7 local, Edge sin interfaz, 390 px táctil (`e2e7.mjs`): buscador, teclado, lista, hotel → doctor con dirección, suero desde el buscador, San José, español, Sofía, anchos 320–1440 en 5 páginas | 55/55 |
| Regresión V6 (`e2e6.mjs`, carrito de sueros, Stripe simulado $714, NAD+, directorio, Sofía) | 32/32 |
| Regresión V5 (`e2e5.mjs`: doctor → Stripe simulado, errores, teclado, toque en Book Now). La prueba 2 se actualizó porque la tarjeta del doctor ahora es un acceso (`.pd7-tile`) | 37/37 |
| E2E V7 sobre la preview de Vercel (sin enviar reservas) | 55/55 |
| SEO frente a producción (`seo-inventory.mjs`): H1, canonical, hreflang, JSON-LD, robots, enlaces rotos y huérfanas | Sin cambios; solo los 3 títulos de la V6 ya pendientes |
| Preview: páginas 200, sin barra 308, 404, `/hotels/` 307, `X-Robots-Tag: noindex`, canonical a producción | Correcto |

## Bloqueos reales (no se pueden resolver desde el código)

1. **Stripe en la preview**: `pay-config` devuelve `mode: null`; faltan claves `sk_test` en las variables de Preview de Vercel. Son secretos: hace falta tu autorización para añadirlas. Mientras tanto el pago se probó solo con el Stripe simulado local.
2. **Catálogo real (Nadro/RMC/Supabase)**: no hay feed autorizado ni acceso. La lista es de términos de búsqueda, no de existencias, y el envío sigue siendo una solicitud que el equipo confirma.
3. **Datos de operación a confirmar** (no se cambió ningún texto publicado): envío gratis «más de $99» o «desde $99»; horario de clínica 9–23 y WhatsApp 24/7; cobertura y acceso por hotel (la matriz de 37 hoteles del paquete queda como borrador interno, sin publicar notas); origen del «4.9» y de los testimonios.
4. **Laboratorio / Medical Coordination**: no hay proveedor ni alcance confirmados. No se creó `/medical-coordination/` ni se ofrecen análisis; el acceso de la portada dice «X-ray & imaging», que ya existe.
5. **Fotos reales**: los perfiles de doctores con cédula y fotos autorizadas de cada producto dependen de material que hoy no está en el repositorio.

## Fuera de alcance a propósito (con su razón)

- Reordenar la reserva en 3 pasos: el motor actual ya hace selección → datos y pago, con cálculos probados; cambiarlo sin capacidad real de agenda no mejora la conversión y arriesga el cobro.
- Páginas por hotel: el paquete y Google piden no crear páginas que solo cambian el nombre; el directorio único sigue siendo la página indexable.
- Fichas nuevas de sueros (Jet Lag, Glutatión, Total Wellness): sin protocolo aprobado; en la búsqueda «jet lag» lleva a Energy & B12 y «glutathione» a Beauty Glow.

## Para publicar (cuando lo apruebes)

`git merge --no-ff v7-concierge` en `main` (incluye la V6), push, IndexNow automático, y pedir indexación de la portada EN/ES, farmacia EN/ES, San José y las 3 páginas nuevas de la V6. Los artículos que el blog diario publique antes de esa fusión saldrán con el menú anterior: después de fusionar se corre `node scripts/v5-chrome.mjs`.

Volver atrás: `git revert -m 1 <commit de la fusión>`; no hay migraciones ni cambios de base de datos.
