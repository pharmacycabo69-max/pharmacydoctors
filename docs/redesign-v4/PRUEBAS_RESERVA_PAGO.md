# Pruebas de reserva y pago

Entorno: servidor local con las funciones reales de `api/` y **Stripe y Resend simulados** (127.0.0.1). No se hizo ningún cobro real, no se envió ninguna reserva al equipo y no se usó ninguna clave. Pruebas automáticas: `node --test tests/` → **26/26 correctas** (incluye `tests/booking-v4.test.mjs`).

En el Preview de Vercel no hay clave de prueba de Stripe (`/api/pay-config` → `mode: null`): allí el formulario envía la reserva como solicitud y no muestra «Continue to payment». Para probar el pago en el Preview haría falta una clave **de prueba** en ese entorno (decisión del dueño; no se ha tocado).

## Resultados

| # | Flujo | Resultado esperado | Resultado |
|---|---|---|---|
| 1 | `/book/?drip=rapid-hydration`, a domicilio, propina 15 % | «Continue to payment · $182.85 USD»; un checkout de 18 285 céntimos | ✅ |
| 2 | El mismo envío con doble clic | 1 correo y 1 checkout (bloqueo y clave de idempotencia) | ✅ PD-261213-QN0PHR |
| 3 | Pago simulado completado | «PAYMENT RECEIVED», «We'll confirm your visit time by WhatsApp.», detalles, total pagado y referencia; confirmación de la visita aparte | ✅ |
| 4 | Pago cancelado en Stripe | «PAYMENT NOT COMPLETED» con «Pay now · $X», «Edit booking» (recupera nombre, código +52, día y hora) y WhatsApp; sin reserva duplicada | ✅ |
| 5 | 6 sueros en grupo (3 Rapid Hydration + 3 Beauty Glow) + 1 NAD+, propina 0 | **$714** (6 × $119); NAD+ sin descuento de grupo y sin cobro al reservar | ✅ |
| 6 | Página de grupo `/group-iv-therapy-cabo/` | Tarjeta con 6 personas, $714 | ✅ |
| 7 | Ficha `/rapid-hydration/`, 6 personas a domicilio | Total $714 · $119 c/u; Book → `?drip=rapid-hydration&where=door&qty=6` | ✅ |
| 8 | Ficha NAD+, 2 personas | $558 ($279 c/u, sin precio de grupo); botón «Request NAD+ IV» | ✅ |
| 9 | IV en clínica × 2 desde la ficha | «Continue to payment · $296.70 USD»; checkout 29 670 céntimos ($258 + 15 %) | ✅ |
| 10 | Doctor en clínica | Horas de hoy solo desde ahora + 60 min y dentro de 9:00–22:30; mañana 28 horas | ✅ |
| 11 | Doctor en clínica con propina | $99 → botón $113.85 | ✅ |
| 12 | NAD+ solo | «Send booking request»; solo correo, **sin checkout** | ✅ |
| 13 | Video ($59) | Solicitud; solo correo, sin checkout | ✅ |
| 14 | Enfermería | «Request a quote»; sin checkout | ✅ |
| 15 | Rayos X | «Request a quote»; sin checkout | ✅ |
| 16 | Estética (labios, mañana 9:00) | Solicitud; sin checkout | ✅ |
| 17 | Farmacia ES | «Solicitar cotización»; pantalla de solicitud recibida; sin checkout | ✅ |
| 18 | Farmacia en La Paz (zona a confirmar) | «Request a quote»; sin checkout | ✅ |
| 19 | Validación | Errores por campo con foco en el primero; casilla de la política obligatoria si se paga | ✅ |
| 20 | Datos enviados a Stripe | Solo referencia, tipo, grupo, importe y propina. Sin nombre, email, teléfono, dirección ni suero (el producto se llama «Health service booking PD-…») | ✅ |

## Analítica (gtag GT-5NXQRS23)

Eventos: `booking_open`, `booking_start`, `booking_edit`, `booking_error`, `begin_checkout`, `generate_lead`, `booking_request` / `pharmacy_request`, `booking_failed`, `purchase` (una sola vez por referencia), `checkout_cancelled`, `booking_abandon`, `whatsapp_click`, `iv_location`, `iv_filter`, `select_service`, `open_booking`. Solo envían servicio, ids de sueros, importes y página de entrada; **nunca** el contenido de los campos, ni síntomas ni datos personales. GA4 sigue sin acceso, así que no se ha podido comprobar la recepción.

## Pendiente de probar (requiere decisión del dueño)

- Un pago real de punta a punta en producción después de publicar (por ejemplo, una visita real o un cobro mínimo reembolsado). No se ha hecho.
- El correo real de Resend con el diseño final (en local se simula).
