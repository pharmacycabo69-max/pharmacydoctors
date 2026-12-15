# V6 — Directorio de hoteles, carrito de sueros y Sofía por servicio

Rama `v6-hotels-delivery` sobre `main` 52d6dcf (la misma base que `PD.patch`). **Producción sin cambios** hasta que Sergio apruebe.

## Qué se hizo

1. **`PD.patch` aplicado tal cual** (`git apply --check` sin errores): commit `e3d916f`.
2. **Integración con los generadores** (`610e5ad`). Al volver a ejecutarlos, cuatro cambios del parche se perdían; ahora viven en su fuente:

   | Cambio del parche | Fuente donde vive ahora |
   |---|---|
   | Menú y pie: directorio, Todos Santos, doctor Airbnb | `scripts/v5-chrome.mjs` (las 88 páginas en inglés) |
   | Enlace bajo el H1 de doctor (Airbnb) y farmacia («Find your hotel») | `scripts/v5-service.mjs` (`h1link`) |
   | Título visible «Mobile IV drips in Cabo» + «Mix drips & see your total» | `scripts/v5-iv.mjs` |
   | «Find your hotel» en la portada | `scripts/pages/home-en.html` |
   | Directorio, lista de Todos Santos, zonas del hub de farmacia y sugerencias del formulario | **una sola fuente**: `scripts/data/stays.mjs` → `scripts/v6-stays.mjs` |

   Se ejecutaron todos los generadores dos veces: la segunda pasada no cambia nada (son idempotentes). El blog diario copia el menú de una página ya generada, así que los posts nuevos también saldrán con él.
3. **Menú sin duplicados.** El parche ponía el directorio dos veces (en Farmacia y en Zonas). Ahora aparece una sola vez, en Zonas: «Find your hotel». En las 6 páginas inglesas que aún enlazaban «Cabo San Lucas hotels» a IV, la tarjeta ahora apunta al directorio. El enlace específico de IV se conserva: en el menú de IV figura como «In-suite IV at your hotel» y sigue enlazado desde 88 páginas. El menú en español no cambia, porque no hay versión española de las guías nuevas.
4. **Inventario de hoteles** (verificado en la web):
   - Ahora son **147 lugares en 7 zonas**; el parche tenía 136.
   - **11 añadidos:** Park Hyatt Cabo del Sol, The Towers at Pueblo Bonito Pacifica, Kadún, City Express Suites, Casa Bella, Mar de Cortez, Club Regina, Casa Costa Azul, Laiva San José, Kimpton Mas Olas (antes Rancho Pescadero) y Vidanta East Cape.
   - **8 renombrados al nombre actual.** El nombre anterior se conserva como alias de búsqueda (por ejemplo, Royal Decameron → Grand Decameron, Welk Sirena del Mar → Hyatt Vacation Club).
   - **2 cambiados de zona:** Holiday Inn Express y Hacienda Beach Club pasan a Médano.
   - **Alias útiles:** «Ritz-Carlton», «Rosewood», «Villa Valencia», «Barceló Gran Faro», «Wyndham Cabo San Lucas»…
   - **No se añadieron (sin apertura confirmada):** St. Regis Quivira, Grand Hyatt Oleada y Soho House (solo para socios).
   - **Cerrado:** Holiday Inn Resort Los Cabos.
   - **Sin páginas por hotel:** una sola página de directorio; no se crean cientos de páginas que solo cambian el nombre.
5. **Ajustes al parche:**
   - `select_iv` se envía una vez por suero elegido, no en cada «+».
   - Las sugerencias de hotel del formulario se cargan de `/assets/stays.json` solo al abrirse el formulario, en vez de ir dentro de `booking.js`.
   - Se corrigió el buscador del directorio cuando un hotel no tiene alias.
   - La página Airbnb ahora tiene imagen social.
   - Los enlaces «volver» tienen un área táctil de 44 px.
6. **Sitemap:** 92 URL; `lastmod` 2026-12-14 en las 3 páginas nuevas y en las 10 cuyo contenido cambió.

## Pruebas

| Prueba | Resultado |
|---|---|
| `node --test tests/` | 67/67 |
| E2E nuevo (`e2e6`, local con Stripe/Resend simulados) | 32/32 |
| E2E V5 (regresión, 37) | 36/37. Las 2 pruebas del catálogo anterior se adaptaron al «− / +». La que falla es la respuesta al toque de Book Now (ver nota) |
| E2E en la **Preview** (sin enviar nada: POST a `/api/book` y `/api/pay` bloqueados) | 27/28. La que falla es esperada: la Preview no tiene claves de Stripe, así que los sueros se piden como solicitud sin total |
| Preview: páginas, redirección, 404, canonical, `noindex` | 200 en las páginas clave y las nuevas; 308 a la barra final; 404 correcto; canonical a producción; `X-Robots-Tag: noindex` solo en la Preview |
| Anchos 320–1440 (21 vistas, incluidas las páginas nuevas, el carrito, el hotel prellenado y Sofía en IV) | sin desborde horizontal |
| SEO `main` vs V6 | 0 cambios en H1, canonical, hreflang, JSON-LD y robots; 0 enlaces rotos; 0 huérfanas; 92/92 indexables en el sitemap |

El E2E nuevo cubre:
- mezcla de dos sueros: 3 × $159 = $477;
- 5 → 6 → 5 a domicilio: $795 → $714 con precio de grupo → $795;
- clínica con el mismo carrito: 5 × $129, y 6 × $129 = $774, sin precio de grupo;
- vista de grupo: «Add 1 for $119 each»;
- Continuar → formulario con $714 → volver conserva el carrito;
- pago en Stripe (simulado) por **$714.00** y cancelación con regreso al sitio;
- NAD+ sin cobro;
- directorio: búsqueda «nobu» / «valencia» / sin resultados; un hotel abre la cotización con el hotel ya escrito;
- cambio de dirección sin alterar el total;
- cotización de farmacia enviada sin Stripe;
- Sofía en IV, farmacia y doctor pone primero el servicio de la página; «Cotizar en línea» abre el formulario.
- **Eventos sin duplicar:** `select_iv` 2 veces para 2 sueros, `iv_cart_continue` 1 y `pharmacy_request` 1.

**Nota sobre el toque en Book Now.** Comparé `main` y V6 en la misma corrida, alternando sus archivos JS y CSS, 5 toques cada uno, con la CPU ralentizada 4×:

| Toque | main (mediana) | V6 (mediana) |
|---|---|---|
| Book Now | 168 ms | 200 ms |
| Sofía | 208 ms | 184 ms |
| Book Now en IV | 16 ms | 16 ms |

Ambas versiones varían entre 56 y 312 ms porque el equipo estaba cargado. No hay una diferencia atribuible al parche, que no toca lo que hace ese botón. Conviene repetir la medición en la Preview o en producción con el equipo libre.

**Stripe.** Los pagos se validaron contra la simulación local, que usa el mismo código del servidor: importe $714.00 y cancelación. La Preview **no tiene claves de prueba de Stripe** (`mode: null`). Para probar con el backend real de pruebas de Stripe hay que añadir las claves `sk_test` en las variables de Preview de Vercel. No lo hice porque son secretos y requieren tu autorización.

## Cambios de SEO que conviene que decidas tú

El parche cambia **título y descripción** de 3 páginas clave (H1, URL y canonical no cambian):

| Página | Antes | V6 |
|---|---|---|
| `/home-doctor-cabo-san-lucas/` | English-Speaking Hotel Doctor in Los Cabos \| Pharmacy Doctors | Home Doctor Cabo San Lucas \| Hotel & Airbnb Visits |
| `/iv-therapy-cabo/` | Mobile IV Therapy in Cabo San Lucas & Los Cabos \| Pharmacy Doctors | IV Therapy Cabo San Lucas \| Mobile IV Drips from $159 |
| `/pharmacy-delivery-cabo-san-lucas/` | Pharmacy Delivery to Hotels & Villas in Los Cabos \| Pharmacy Doctors | Pharmacy Delivery Cabo San Lucas \| Hotels & Villas |

Apuntan a las búsquedas prioritarias, pero el título anterior del doctor decía «Hotel Doctor» y el nuevo no. Si prefieres no arriesgar, se puede devolver cualquiera de los tres a su texto anterior.

## Pendiente de confirmar con operaciones (no se cambió nada de esto)

- Horario: la web dice que la clínica abre de 9:00 a 23:00. Hay que confirmar que coincide con la recepción de pedidos en línea y con el servicio a domicilio.
- Envío gratis: la web dice «over $99». Falta confirmar el umbral exacto (más de $99 o desde $99).
- Sueros fuera de Los Cabos (Todos Santos, Cerritos, Costa Palmas, La Paz): las páginas solo prometen revisar ruta y precio.
- Recepción de entregas en hotel: los textos hablan de lobby, recepción o puerta acordados. No prometen acceso a la habitación.
- Calificación 4.9 en la página de grupos: falta comprobar que tiene respaldo.

## Después de publicar

- Pedir indexación de las 3 URL nuevas y de las 3 páginas con título nuevo. IndexNow avisa a Bing solo, con el push a `main`.
- Comparar 28 días contra los 28 anteriores en Search Console, separando por país, dispositivo y búsquedas con o sin la marca.
- Seguir el embudo de IV: `select_iv` → `iv_cart_continue` → `begin_checkout` → pago confirmado.
