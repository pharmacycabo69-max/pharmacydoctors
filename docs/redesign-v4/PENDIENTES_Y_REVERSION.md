# Pendientes, decisiones y reversión

## Decisiones tomadas (revisables)

- **Propina**: fila compacta de chips (0 / 10 / 15 / 20 % / Other) con el 15 % preseleccionado, como en la configuración del servidor. El botón muestra el total real con la propina incluida («Continue to payment · $182.85 USD»), para que no haya sorpresas en Stripe.
- **Sin pantalla de revisión**: la tarjeta con Edit arriba del formulario hace de resumen.
- **Cuándo**: solo «Next available» y «Pick a time» (Today / Tomorrow / Other date + hora, hora de Cabo). En la clínica y en estética se pide hora. En farmacia no se pide fecha.
- **«Hotel or address»** es texto libre: no hay una fuente fiable de hoteles, así que no hay autocompletado de hoteles ni se nombra ningún hotel como socio.
- **Apple Pay / Google Pay** no se mencionan: no está verificado que estén activos en la cuenta de Stripe.
- **Páginas de zona** (San José, Corredor, Palmilla, Pedregal, Marina, In‑suite, Book before you arrive): en lugar de un formulario, tres opciones (doctor $189, IV desde $159, farmacia con cotización) que abren el formulario con la zona ya puesta.
- **Video y clínica** son artículos del blog con URL posicionada: se dejó el artículo tal cual y se añadió el formulario después de la cabecera.
- **H1 de estética**: «Aesthetic Medicine in Cabo San Lucas» en lugar de «Look rested, not changed» (ver `SEO_REPORT.md`).

## Pendientes

1. **Aprobación del dueño** del Preview y de los H1 cambiados antes de fusionar.
2. **Blog diario**: los posts nuevos que lleguen a `main` después de la fusión saldrán con la plantilla de la tarea que los genera (no está en este repositorio). Hay que actualizar esa plantilla al diseño V4 o ejecutar `node scripts/v5-chrome.mjs` sobre cada post nuevo. Antes de fusionar, si `main` ha recibido posts nuevos, ejecutar `v5-chrome.mjs` también sobre ellos.
3. **Stripe en el Preview**: sin clave de prueba, el Preview no puede mostrar el pago. Opcional: añadir una clave **de prueba** solo al entorno Preview de Vercel (lo decide el dueño).
4. **Prueba de pago real** después de publicar (una visita real o un cobro mínimo con reembolso) y comprobar el correo real de Resend.
5. **GA4**: sigue sin acceso. Cuando lo haya, comprobar que llegan `begin_checkout`, `purchase`, `generate_lead`, `pharmacy_request`, `whatsapp_click` y `booking_abandon`, y marcarlos como conversiones.
6. **Imágenes**: algunas fotos solo existen en baja resolución (hero de estética 1080 px, fotos reales de IV 765–960 px, fotos del equipo 96 px). Hacen falta los originales para servir versiones nítidas en pantallas grandes. La foto del Dr. Kevin con el logo modificado no se usa.
7. **Rayos X** usa como foto la del doctor en el hotel; conviene una foto real del equipo portátil (sin marcas de terceros).
8. **Asunto del correo de farmacia**: dice «Primera disponibilidad» aunque la farmacia no lleva fecha. Es un texto del servidor (`api/_lib/booking.mjs`); cambio menor que se puede hacer después.
9. **Laboratorio**: no hay servicio de laboratorio, así que no se ha creado ninguna página ni opción.
10. **Lighthouse / axe y PageSpeed Insights** sobre producción después de publicar (el Preview está protegido).
11. **Indexación**: usar `INDEXACION.md` después de publicar y fuera del 12–14 de diciembre.
12. **Portada**: si se quiere recuperar texto, añadir la frase de cada suero en las tarjetas del menú IV (ver `SEO_REPORT.md`).

## Cómo publicar (solo con la aprobación expresa del dueño)

```powershell
git checkout main
git pull
git merge --no-ff v4-redesign
git push origin main
```

Hacerlo **fuera de las 07:04**, que es cuando la tarea del blog diario hace commit a `main`. Vercel despliega producción al recibir el push.

## Cómo revertir

- **Todo el rediseño**: `git revert -m 1 <commit-de-la-fusión>` y push a `main`. Vercel vuelve a desplegar la versión anterior. Como no cambia ninguna URL, no hay redirecciones que deshacer.
- **Inmediato, sin git**: en Vercel → Deployments, «Promote to Production» del despliegue anterior a la fusión.
- **Solo el formulario**: el formulario V3 sigue en `assets/booking-v3-legacy.js` (y su CSS `assets/booking.css`). El servidor V4 acepta los campos de V3, así que se puede volver a enlazar en `book/index.html` y `es/reservar/index.html`.
- **Una página concreta**: `git checkout <commit-anterior> -- <carpeta>/index.html`.
