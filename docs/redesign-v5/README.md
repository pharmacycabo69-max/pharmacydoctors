# V5 — Motor de reserva, móvil, Sofía y conversión · PharmacyDoctors.com

Rama `v5-booking-engine` (desde `main` 207e3d8). **No está fusionada ni publicada en producción.**
La propina sin preselección va aparte, en la rama `v5-tip-zero` (un commit encima de la V5), para revisión comercial.

- Vista previa (protegida por Vercel): `https://pharmacydoctors-git-v5-booking-engine-cabo-pharmacy.vercel.app/`
- Vista previa de la propina: `https://pharmacydoctors-git-v5-tip-zero-cabo-pharmacy.vercel.app/`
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
| `faa6e4a` (rama `v5-tip-zero`) | Propina 0 % por defecto, plegada en «Add a tip (optional)» |

## Informe (los 21 puntos)

Ver `INFORME.md`.
