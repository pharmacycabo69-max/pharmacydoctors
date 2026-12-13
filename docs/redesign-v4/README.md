# Rediseño V4 — PharmacyDoctors.com

Rama `v4-redesign` (desde `main` 328d7e6). **No está fusionada ni publicada en producción.**

- Vista previa (protegida por Vercel): `https://pharmacydoctors-git-v4-redesign-cabo-pharmacy.vercel.app/`
  - El Preview no tiene clave de Stripe de prueba (`/api/pay-config` → `mode: null`): allí el formulario envía la reserva como **solicitud**, sin cobro. El pago con Stripe se probó en local con Stripe y Resend simulados (ver `PRUEBAS_RESERVA_PAGO.md`).
- Capturas antes (producción) / después (rama), móvil 390 px y escritorio 1366 px: `screens/`.

## Informes

| Archivo | Contenido |
|---|---|
| `SEO_REPORT.md` | Auditoría antes/después, URLs protegidas, H1 cambiados con su riesgo, keywords por página, contenido retirado |
| `SEO_INVENTORY_BEFORE.csv` / `SEO_INVENTORY_AFTER.csv` | Inventario de las 88 páginas (título, descripción, canonical, hreflang, H1, JSON-LD, enlaces, sitemap…) |
| `INDEXACION.md` | Lista de URLs para pedir indexación después de publicar (no pedirla el 12, 13 ni 14 de diciembre) |
| `PRUEBAS_RESERVA_PAGO.md` | Flujos probados: reserva, Stripe, cancelado, farmacia, NAD+, grupos, servicios sin cobro |
| `RENDIMIENTO_ACCESIBILIDAD.md` | LCP / CLS medidos, desbordes, tamaños táctiles, teclado, flotantes |
| `PENDIENTES_Y_REVERSION.md` | Lo que queda pendiente, decisiones tomadas y cómo revertir |

## Commits de la rama

1. `357f0e9` Servidor de reservas V4 + inventario SEO
2. `dcc5815` Sistema de diseño y cabecera/menú/pie/barra en las 88 páginas
3. `bb7b1c9` Portada EN
4. `35e738e` Portada ES y enlace de idioma desde el hreflang
5. `39d1a79` Formulario único «Book your visit» con Stripe
6. `00f8ccd` Doctor a domicilio y farmacia (EN/ES)
7. `a82326f` Catálogo IV (EN/ES)
8. `ec75027` 8 fichas IV
9. `e78aa09` Grupos, enfermería, adultos mayores, rayos X, estética, farmacias, zonas, video y clínica

## Scripts (idempotentes, se pueden volver a ejecutar)

- `scripts/v5-chrome.mjs` — cabecera, menú lateral, pie y barra móvil en todas las páginas. **Hay que volver a ejecutarlo sobre cada post nuevo del blog diario** que llegue a `main` después de la fusión.
- `scripts/splice-main.mjs` + `scripts/pages/home-*.html` — portadas.
- `scripts/v5-service.mjs` — cabecera V4 y formulario en páginas de servicio.
- `scripts/v5-iv.mjs`, `scripts/v5-ivdetail.mjs` — catálogo y fichas IV.
- `scripts/v5-article-book.mjs` — formulario dentro de las páginas de video y clínica.
- `scripts/seo-inventory.mjs` — inventario SEO.
