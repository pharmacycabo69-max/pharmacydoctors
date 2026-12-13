# Informe SEO — antes y después del rediseño V4

Fuente: `scripts/seo-inventory.mjs` sobre el sitio estático (sin red), antes (`SEO_INVENTORY_BEFORE.csv`, rama recién creada desde `main` 328d7e6) y después (`SEO_INVENTORY_AFTER.csv`, commit `e78aa09`).

## Resumen

| Elemento | Antes | Después |
|---|---|---|
| Páginas | 88 (87 indexables, 87 en el sitemap) | 88 (87 indexables, 87 en el sitemap) |
| URLs cambiadas, borradas o redirigidas | — | **0** |
| `<title>` cambiados | — | **0** |
| Meta descripciones cambiadas | — | **0** |
| Canonical / hreflang / robots cambiados | — | **0** |
| JSON-LD (tipos y validez de parseo) cambiados | — | **0** (todos siguen parseando) |
| Enlaces internos rotos | 0 | 0 |
| Páginas con más de un H1 | 0 | 0 |
| `sitemap.xml`, `robots.txt`, `vercel.json` | — | sin cambios |
| H1 cambiados | — | **11** (los pedidos en el brief; tabla abajo) |
| Primera imagen del HTML con `loading="lazy"` (mala para LCP si está arriba) | 86 páginas | 10 (legales, contacto, precios, sobre nosotros, blog y reservar: no tienen imagen arriba; su primera imagen está más abajo) |
| Páginas huérfanas (0 enlaces entrantes) | 1 (`/concierge-pharmacy-delivery-villa-hotel-los-cabos/`) | 0 (el menú lateral enlaza todos los servicios y zonas) |

El contenido principal (H1, texto, precios, FAQ) va en el HTML inicial; el JavaScript solo añade el formulario y los cambios de precio. Las FAQ visibles siguen coincidiendo con su JSON-LD `FAQPage`. No se añadió ningún JSON-LD nuevo ni entidades inventadas.

## URLs protegidas

Ninguna URL se ha movido. Todas estas páginas conservan su URL, título, descripción, canonical, hreflang y JSON-LD: las 88 de `SEO_INVENTORY_AFTER.csv`. En particular, las que más tráfico o intención de reserva tienen:

`/`, `/es/`, `/home-doctor-cabo-san-lucas/`, `/es/doctor-a-domicilio-cabo/`, `/iv-therapy-cabo/`, `/es/sueroterapia-a-domicilio-cabo/`, `/pharmacy-delivery-cabo-san-lucas/`, `/es/farmacia-a-domicilio-cabo/`, `/book/`, `/es/reservar/`, `/group-iv-therapy-cabo/`, `/es/sueros-para-grupos-cabo/`, las 8 fichas IV (`/rapid-hydration/`, `/hangover-rescue/`, `/myers-cocktail/`, `/immunity-armor/`, `/energy-b12/`, `/performance-recovery/`, `/beauty-glow/`, `/nad-plus-iv-therapy-cabo/`), `/aesthetic-medicine-cabo/`, `/video-doctor-consultation-cabo/`, `/walk-in-clinic-cabo-san-lucas/`, las páginas de zona y los 40 artículos del blog.

## H1 cambiados — riesgo (decisión del dueño)

Los títulos (`<title>`), que pesan más para el posicionamiento, **no se han tocado**. Los H1 se cambiaron solo donde el brief lo pide.

| URL | H1 antes | H1 después | Riesgo |
|---|---|---|---|
| `/` | English-speaking medical care at your hotel or villa in Los Cabos | Care that comes to you. *(+ subtítulo «English-speaking doctors, IV therapy and pharmacy delivery in Los Cabos.» dentro del H1)* | Medio: las palabras clave pasan al subtítulo del mismo H1; el título no cambia |
| `/es/` | Atención médica en inglés y español en tu hotel o villa en Los Cabos | Atención que llega a ti. *(+ subtítulo con doctores, sueroterapia y farmacia a domicilio en Los Cabos)* | Medio, igual que EN |
| `/home-doctor-cabo-san-lucas/` | Request an English-speaking doctor at your hotel or villa | Home Doctor in Cabo San Lucas | Bajo: el nuevo H1 coincide con la URL; «English-speaking» sigue en el título y el subtítulo |
| `/iv-therapy-cabo/` | Mobile IV therapy in Los Cabos | IV Therapy in Cabo San Lucas | Bajo |
| `/es/sueroterapia-a-domicilio-cabo/` | Sueroterapia a domicilio en Los Cabos | Sueroterapia en Cabo San Lucas | Bajo: «a domicilio» sigue en el título y el subtítulo |
| `/pharmacy-delivery-cabo-san-lucas/` | Request pharmacy delivery to your hotel or villa | Pharmacy Delivery in Cabo San Lucas | Bajo: coincide con la URL |
| `/book/` | Book IV therapy, a doctor or pharmacy delivery in Cabo | Book your visit | Bajo: es una página transaccional; el título no cambia |
| `/es/reservar/` | Reserva tu suero, doctor o farmacia en Los Cabos | Reserva tu visita | Bajo, igual que EN |
| `/aesthetic-medicine-cabo/` | Look rested, not changed | Aesthetic Medicine in Cabo San Lucas | Positivo: el H1 antiguo no tenía palabras clave |
| `/es/doctor-a-domicilio-cabo/`, `/es/farmacia-a-domicilio-cabo/` | (igual) | (igual) | Ninguno: solo cambia `&eacute;` por «é» |

Si el dueño prefiere no arriesgar, cualquiera de estos H1 se puede devolver al texto anterior cambiando una línea en `scripts/v5-service.mjs`, `scripts/v5-iv.mjs` o `scripts/pages/home-*.html`.

## Contenido retirado

- **Portada EN/ES: unas 650 palabras menos** (de 2363 a 1693 en EN). Se quitaron:
  - los botones repetidos del hero antiguo;
  - las frases de una línea de cada suero (siguen en el catálogo `/iv-therapy-cabo/` y en cada ficha);
  - la sección «Doctors, nurses and pharmacy delivery, every day», que ahora son las tarjetas «What do you need?» y «More care in Los Cabos»;
  - el bloque final repetido «Feeling rough? We can be there today.».

  Se añadieron «How it works», «Travel insurance from the US and Canada» y «Guides for your trip». Riesgo bajo–medio: la portada sigue cubriendo los mismos temas y enlaza a cada servicio. Si se quiere recuperar texto, lo primero serían las líneas de los sueros dentro de las tarjetas del menú IV.
- **Páginas de servicio**: se quitaron el hero antiguo (su H1 y su entradilla se conservan en la cabecera nueva), la franja de confianza repetida y el bloque final de llamadas a la acción (botones duplicados). Las secciones informativas, FAQ y enlaces internos se mantienen.
- **Fichas IV**: se quitó la barra flotante `.fx-bar`, que tapaba contenido.

## Keywords por página (principal y de apoyo)

| URL | Keyword principal | Apoyo (ya presentes en título, H1, subtítulo o texto) |
|---|---|---|
| `/` | IV therapy Cabo / home doctor Cabo | hotel doctor Los Cabos, pharmacy delivery Cabo, NAD+ Cabo |
| `/es/` | sueroterapia Los Cabos | doctor a domicilio Los Cabos, farmacia a domicilio |
| `/home-doctor-cabo-san-lucas/` | home doctor Cabo San Lucas | hotel doctor Los Cabos, English-speaking doctor Cabo, house call |
| `/es/doctor-a-domicilio-cabo/` | doctor a domicilio Cabo San Lucas | doctor en San José del Cabo, consulta en clínica |
| `/iv-therapy-cabo/` | IV therapy Cabo San Lucas | mobile IV Los Cabos, hangover IV Cabo, IV at hotel |
| `/es/sueroterapia-a-domicilio-cabo/` | sueroterapia Cabo San Lucas | sueros a domicilio, suero para la cruda |
| `/pharmacy-delivery-cabo-san-lucas/` | pharmacy delivery Cabo San Lucas | pharmacy delivery hotel Los Cabos, medication delivery |
| `/es/farmacia-a-domicilio-cabo/` | farmacia a domicilio Cabo San Lucas | farmacia en Cabo San Lucas, envío gratis |
| `/group-iv-therapy-cabo/` | group IV therapy Cabo | bachelorette IV Cabo, IV party Cabo |
| `/rapid-hydration/` | hydration IV Cabo San Lucas | dehydration IV, IV at your hotel |
| `/hangover-rescue/` | hangover IV Cabo San Lucas | hangover drip Cabo |
| `/myers-cocktail/` | Myers cocktail Cabo San Lucas | vitamin IV Cabo |
| `/immunity-armor/` | immunity IV Cabo San Lucas | vitamin C IV, zinc |
| `/energy-b12/` | B12 IV Los Cabos | jet lag IV, post-flight IV |
| `/performance-recovery/` | muscle recovery IV Los Cabos | sports recovery IV |
| `/beauty-glow/` | glutathione IV Los Cabos | beauty IV Cabo |
| `/nad-plus-iv-therapy-cabo/` | NAD+ IV Los Cabos | NAD IV Cabo San Lucas |
| `/aesthetic-medicine-cabo/` | aesthetic medicine Cabo San Lucas | lip fillers Cabo, Botox Cabo |
| `/video-doctor-consultation-cabo/` | online doctor Cabo | video consultation Cabo |
| `/walk-in-clinic-cabo-san-lucas/` | walk-in clinic Cabo San Lucas | doctor visit $99 Cabo |
| `/x-ray-imaging-cabo-san-lucas/` | mobile X-ray Cabo | X-ray at hotel Los Cabos |
| `/senior-doctor-cabo/` | geriatric doctor Cabo San Lucas | senior care at home Cabo |
| `/private-nurse-care-villa-cabo/` | private nurse Cabo San Lucas | nurse at villa Cabo |
| `/san-jose-del-cabo/` | IV therapy San José del Cabo | doctor San José del Cabo |

No se ha cambiado texto solo para meter keywords. Los volúmenes de búsqueda no se han medido: GA4 no tiene acceso y Search Console no se ha consultado para esto.

## Avisos menores (ya existían antes)

Títulos de más de 65 caracteres en `/iv-therapy-cabo/`, `/pharmacy-delivery-cabo-san-lucas/`, `/es/farmacia-a-domicilio-cabo/`, `/pharmacy-delivery-costa-palmas/` y `/pharmacy-delivery-la-paz/`; `/partners/` no tiene meta descripción. No se han tocado para no cambiar títulos posicionados.
