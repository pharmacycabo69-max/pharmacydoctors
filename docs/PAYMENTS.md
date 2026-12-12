# Pagos directos — PharmacyDoctors

Modelo RMC Pharmacy (dueño, 2026-12-07). Estado: **publicado el 2026-12-07; cobro real activado con `sk_live_`. Primer correo real y primer cobro real sin comprobar todavía.**

## Cómo funciona
1. El cliente arma su reserva en `/book/` o `/es/reservar/` (`assets/booking.js`).
2. `POST /api/book/` manda la reserva completa al equipo por correo (Resend). **Si el correo no se acepta, no se cobra nada.**
3. Si la reserva tiene servicios con precio fijo y los pagos están activos, el cliente va directo a Stripe Checkout por el 100 % de esos servicios más la propina opcional (15 % premarcada; 0/10/15/20 % u otra cantidad con tope en el precio). Los importes se calculan siempre en el servidor (`api/_lib/catalog.mjs`).
4. Al volver de Stripe, la página verifica el pago con `GET /api/pay-status/`. Si el cliente sale sin pagar, puede reintentar (`POST /api/pay/`) o escribir por WhatsApp.
5. `POST /api/stripe-webhook/` envía al equipo un correo por cada pago, pago fallido y reembolso. Los pagos de otros sitios de la misma cuenta de Stripe se ignoran.

El botón principal es **Pagar**; WhatsApp siempre aparece como segunda opción (dueño, 2026-12-07). Si `/api/book/` no responde, la página usa el envío anterior (Web3Forms) y WhatsApp, sin cobrar.

## Qué se cobra en línea
| Servicio | Precio (USD, IVA incl.) |
|---|---|
| Sueros IV a domicilio / en clínica | $159 / $129 |
| NAD+ | $279 — **no se cobra en línea**: valoración médica primero (dueño, 2026-12-10) |
| Grupo de 6+ sueros a domicilio | $119 por persona (NAD+ fuera del grupo) |
| Doctor a domicilio / en clínica | $189 / $99 |

**No se cobra en línea** (se envía como solicitud con la misma reserva): videoconsulta (dueño, 2026-12-07: no se cobra en línea en ningún sitio; Stripe restringe la telemedicina en México), estética (valoración primero), farmacia, enfermera privada, estudios de imagen (precio variable).

## Privacidad
Stripe recibe solo el folio (`PD-AAMMDD-XXXXXX`), el tipo genérico (`iv`, `doctor`) y los importes. Nunca nombre, teléfono, correo, dirección, síntomas ni tratamiento. Los datos del cliente viajan solo en el correo al equipo. No se guarda nada en base de datos.

## Variables de entorno (Vercel)
| Variable | Production | Preview |
|---|---|---|
| `STRIPE_SECRET_KEY` | `sk_live_…` | `sk_test_…` |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` del endpoint en modo real | `whsec_…` del endpoint en modo de prueba |
| `RESEND_API_KEY` | `re_…` | `re_…` |
| `NOTIFY_FROM` | remitente de un dominio verificado en Resend | igual |
| `NOTIFY_EMAIL` | opcional; por defecto cmccompanydental@gmail.com | igual |
| `MERCHANT_NOTICE` | opcional; sustituye al aviso fijado en el código | — |

Webhook en Stripe: `https://www.pharmacydoctors.com/api/stripe-webhook/` (con www y barra final). Eventos: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `charge.refunded`.

## Candado del cobro real
Con `sk_test_` todo funciona sin dinero real. Con `sk_live_` solo cobra si:
- `CANCELLATION_POLICY.approved` es `true` (aprobada por el dueño el 2026-12-07), y
- hay aviso de quién cobra y su domicilio (`MERCHANT_NOTICE` en `api/_lib/catalog.mjs` o en la variable). Dueño, 2026-12-07: nombre comercial y dirección de la clínica, sin datos personales ni fiscales.

Ambas condiciones se cumplen desde el 2026-12-07: con `sk_live_` el cobro real está activo.

## Pruebas
- `node --test tests/*.test.mjs` (precios, propina, candado, orden correo→cobro, privacidad de Stripe, webhook).
- Local: `STRIPE_SECRET_KEY=sk_test_… RESEND_API_KEY=… node scripts/dev-server.mjs 8080` y abrir `http://localhost:8080/book/`.

## Siguiente paso (propuesto)
El motor de disponibilidad con la base de datos del dueño puede sustituir `api/_lib/catalog.mjs` como fuente de precios y horarios, y dar precio a lo que hoy se cotiza (farmacia, enfermería, estética, imagen) para cobrarlo con el mismo flujo.
