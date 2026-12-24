# SEO para pacientes internacionales — 23 dic 2026

Publicado el 23 dic 2026 (hora de Los Cabos) con aprobación de Cabo, pull request 20.

## Página asignada a cada búsqueda

| Búsqueda | Página principal | Apoyo |
|---|---|---|
| doctor in Cabo, doctors in Cabo San Lucas, home / hotel / house call / mobile / private doctor, doctor on call, English-speaking doctor, doctor for tourists, doctor near me | `/home-doctor-cabo-san-lucas/` | `/sick-at-resort-cabo-hotel-doctor/`, `/airbnb-doctor-cabo/`, `/hotel-doctor-vs-house-call-vs-hospital-cabo/` |
| doctor open now, doctor available now, same day doctor, medical assistance | `/urgent-care-cabo-san-lucas/` | `/sick-in-cabo-what-to-do/` |
| online doctor Cabo | `/video-doctor-consultation-cabo/` | |
| walk-in, doctor at a clinic | `/walk-in-clinic-cabo-san-lucas/` (la marca principal para esto es cabowalkinclinic.com) | |
| IV therapy / drip / infusion / mobile IV, IV therapy near me, IV fluids | `/iv-therapy-cabo/` | `/in-suite-iv-therapy-concierge-cabo/`, `/iv-therapy-cabo-cost/` |
| IV hydration, rapid hydration | `/rapid-hydration/` | `/heat-exhaustion-dehydration-cabo/` |
| hangover IV | `/hangover-rescue/` | |
| prices of medical care | `/prices/` | `/doctor-house-call-cost-cabo/`, `/iv-therapy-cabo-cost/` |
| pharmacy delivery Cabo | `/pharmacy-delivery-cabo-san-lucas/` | |

"Now" y "same day" se atienden sin prometer disponibilidad.

## Cómo se mantiene

- `node scripts/v8-seo.mjs` aplica los cambios generales y se puede repetir. **Ejecutarlo después de traer artículos nuevos de `main`.** `--check` solo comprueba.
- `tests/v8-seo.test.mjs` vigila las reglas (horario, sin promesa de visita hoy, borradores sin publicar).
- `.claude/blog/drafts/` es para guías pendientes de revisión médica; no se despliegan. Las tres primeras se publicaron el 23 dic, tras confirmar Cabo que el Dr. Kevin González Adame las aprobó.
- El horario del JSON-LD pasa a 09:00–23:00 (clínica). Las 24 horas quedan solo en `contactPoint` (WhatsApp y teléfono). Sustituye la decisión anterior de `CONSISTENCY_AND_RECOVERY_2026-12-08.md`.

## Pendiente

- La medición de 28 días iniciada el 9 dic termina el 5 ene 2027. No se cambiaron títulos ni H1 de las páginas principales. Al publicar antes de esa fecha, la ventana queda partida: comparar 9–22 dic (antes) con los días posteriores al 23 dic (después), y no leer los 28 días como un solo bloque.
- Consolidar `health-tips-…`, `essential-health-tips-…`, `medical-tips-…` y `how-to-stay-healthy-…` con 301, solo después de ver sus consultas en Search Console.
- Proveedor, alcance y precio de laboratorio antes de crear una página propia.
- Pediatría: resuelto el 23 dic. Cabo confirmó que el seguro de viaje no es obligatorio para atender niños y se corrigió la web.
- `/partners/` tiene noindex y además está bloqueada en robots.txt: Google no puede leer el noindex. Igual en `/tienda/`.
