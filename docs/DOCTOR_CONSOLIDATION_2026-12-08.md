# Consolidación de páginas de médico — 2026-12-08

Oportunidad 2 del informe `GEO_LOS_CABOS_2026-12-07.md`.

Rama: `doctor-consolidation`. **Publicada el 2026-12-08** (merge 50c2e58, aprobada por el propietario).

## Problema

Cinco URLs competían por la misma búsqueda ("house call doctor / hotel doctor / private doctor Cabo"). Google repartía las señales entre ellas, ninguna pasaba de la posición 12 y tres apenas tenían impresiones.

## Datos (Search Console, últimos 16 meses, por página)

| URL | Impresiones de médico | Nota | Decisión |
|---|---|---|---|
| /home-doctor-cabo-san-lucas/ | ~40 | También ~130 de farmacia, una intención que no le corresponde | **Página principal** |
| /24-7-private-house-call-doctor-villa-cabo/ | 31 | house call physician cabo 9, house call doctor cabo 7, private doctor cabo 5; posición 12–18 | 301 → principal |
| /english-speaking-concierge-doctor-los-cabos/ | 1 | — | 301 → principal |
| /house-call-doctor-cabo/ | 0 | Artículo genérico antiguo | 301 → principal |
| /sick-at-resort-cabo-hotel-doctor/ | 0 en GSC | En vivo está en el #2 para "hotel doctor los cabos" (7-dic) | **Se conserva**: es una guía con otra intención y enlaza a la reserva |

## Cambios

### Redirecciones y sitemap

- Las 3 URLs (con y sin barra final) hacen 301 a `/home-doctor-cabo-san-lucas/`.
- Las 13 reglas antiguas que apuntaban a esas páginas ahora van directas a la principal, sin cadenas. Son, entre otras: villa-doctor, private-doctor-cabo-san-lucas, 24-hour-doctor, after-hours-doctor, doctor-house-call-cabo, el-tezal, querencia, diamante-quivira, cabo-del-sol y family-doctor.
- Las 3 carpetas se eliminaron y salieron del sitemap, que pasa de 82 a 79 URLs.
- `docs/REDIRECT_MAP.csv` está actualizado.

### Enlaces internos

- Se quitó el enlace del pie "Concierge doctor" / "Doctor concierge", que duplicaba "House-call doctor $189": 77 páginas en inglés y 6 en español.
- Se corrigieron 3 tarjetas de servicio que llevaban a la página de villa con un texto que no correspondía:
  - "Individual IV drips" → /iv-therapy-cabo/
  - "Weddings & large groups" → /group-iv-therapy-cabo/
  - "Meet the doctors" → /about-us/
- Quedan 0 enlaces internos a las URLs retiradas.

### Página principal

- Nuevo bloque "Before the doctor arrives", con información verificable:
  - dónde estás;
  - tus medicamentos y alergias;
  - un tutor presente si el paciente es un niño;
  - factura detallada en USD para el seguro.
- Botón de reserva (`/book/?service=doctor`).
- El contenido de villa queda en la sección `#private-care`, donde la tarjeta "Private doctor at your villa" ahora reserva directamente.
- En la tabla comparativa, la fila "Arrival 30–60 min" ahora dice "Time confirmed when you book".

### Promesas de minutos de llegada eliminadas

La regla es que la hora de llegada se confirma al reservar.

- 9 posts del blog: CTA final y párrafo de "doctor at your hotel", incluido el FAQ en schema de sinusitis y mareo.
- concierge-pharmacy-delivery: se quitaron los rangos de entrega de 30–150 minutos (visible y schema).
- finding-best-pharmacy:
  - se quitó "Emergency healthcare arrives within approximately 30 minutes";
  - el precio de IV "$200 and up" se corrigió a "from $159 USD, tax included".
- ES `/es/doctor-a-domicilio-cabo/`: "llega en ~30–60 min" y "en unos 45 minutos" ahora dicen "hora confirmada al reservar".

### Generador del blog

- `.claude/tools/blogpost.pl` usa como plantilla `pink-eye-conjunctivitis-cabo/index.html`, porque la anterior se eliminó.
- El CTA por defecto ya no promete minutos.
- `.claude/blog/DAILY-POST.md` prohíbe prometer minutos de llegada.
- Los JSON publicados recientes quedaron alineados.
- Probado: se regeneró el post de pink-eye y el índice del blog quedó con 38 posts.

## Verificación en el preview (2026-12-08)

- Las URLs `/24-7-private…/`, `/english-speaking-concierge…/`, `/house-call-doctor-cabo/`, `/villa-doctor-cabo-san-lucas/`, `/after-hours-doctor-cabo-san-lucas/` y `/medical-concierge-el-tezal-cabo/` devuelven 308 y llevan a `/home-doctor-cabo-san-lucas/`, que responde 200.
- Sin barra final: hay un salto previo a la versión con barra (`trailingSlash`), igual que el resto del sitio.
- `/sick-at-resort-cabo-hotel-doctor/` responde 200.
- El sitemap del preview tiene 79 URLs.
- Vista móvil de la página principal (nuevo bloque) y del índice del blog revisada, sin errores de consola.
- `node --test tests/`: 14/14.

## Pendiente fuera de esta rama

- Siguen promesas genéricas tipo "under an hour" / "within an hour" en 6 artículos antiguos (2026-07/08), dentro de la reescritura de posts antiguos que ya estaba pendiente:
  - benefits-in-home;
  - doctor-pharmacy-support;
  - exploring-wellness;
  - finding-best-pharmacy (entrega);
  - guide-otc;
  - pharmacies-in-cabo.
  - Además, benefits-in-home cuenta un caso ("the doctor arrived within an hour") que no se puede verificar.
- El testimonio "nurse showed up in 40 minutes" se mantiene como cita real de cliente.
- Indexación de `/home-doctor-cabo-san-lucas/` solicitada en GSC el 2026-12-08 (en cola de rastreo prioritaria).

## Verificación en producción (2026-12-08)

- Las 3 URLs retiradas y las redirecciones antiguas (villa-doctor, after-hours, el-tezal) responden 308 y llevan a `/home-doctor-cabo-san-lucas/`, que responde 200.
- `/sick-at-resort-cabo-hotel-doctor/`, `/category/blog/` y `/es/doctor-a-domicilio-cabo/` responden 200.
- El sitemap tiene 79 URLs.
- El bloque "Before the doctor arrives" está visible.
- El pago sigue en modo live, sin cambios.

## Medición (28 días tras publicar: 2027-01-05)

Comparar en GSC el total de clics e impresiones de las búsquedas de médico (house call / hotel / private / villa doctor Cabo) con la línea base de las 4 URLs:

- ~72 impresiones de médico en 16 meses;
- mejor posición: 12.

Se espera que se concentren en la página principal con mejor posición. En GA4, usar `booking_start` con service=doctor.
