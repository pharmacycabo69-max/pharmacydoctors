# V5 — Motor de reserva, móvil, Sofía y conversión · PharmacyDoctors.com

Rama `v5-booking-engine` (desde `main` 207e3d8). **No está fusionada ni publicada en producción.**
Incluye la propina opcional para el equipo (aprobada el 13 de diciembre de 2026).

- Vista previa (protegida por Vercel): `https://pharmacydoctors-git-v5-booking-engine-cabo-pharmacy.vercel.app/`
- En los Preview no hay clave de Stripe de prueba (`/api/pay-config` → `mode: null`): allí doctor e IV se envían como **solicitud**, sin cobro. El pago se probó en local con Stripe y Resend simulados.
- Capturas móviles reales (390 × 844, táctil): `screens/`.

## Commits

| Commit | Qué hace |
|---|---|
| `22f976b` | Motor de reserva: una sola hoja «Book Now» global que reutiliza el formulario de reserva |
| `3170eac` | Portada: cuatro tarjetas que reservan sin salir de la página; «More care» con iconos y precios |
| `50f4874` | Sofía: cierra de verdad, menú de concierge que pasa al motor; cerebro reescrito y 41 pruebas |
| `e11df5c` | Farmacia: el botón principal abre WhatsApp con el mensaje preparado |
| `0c4c478` | Analítica: `select_date` |
| `979335a` | Rendimiento: el cerebro de Sofía se carga después de la página |
| `a0f7894` | Objetivos táctiles y primera pintura más rápida del formulario |
| `58c4f2d`, `1b67633` | Propina opcional para el equipo, sin preselección |

## Informe (los 21 puntos)

Ver `INFORME.md`.
