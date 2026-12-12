# V4: fotos del catálogo, selección múltiple y farmacia regional — 2026-12-11

Rama `visual-v4` (sobre `iv-catalog`, PR 14). Nada publicado en producción.

## Hecho
- Catálogo IV (EN y ES): las ocho fotos enviadas por el dueño, recortadas en cuadrado (`assets/iv/<id>-iv-pharmacydoctors.webp` + JPG) y en formato ancho para la ficha. 2 columnas de 320 a 430 px, 3 en tablet, 4 en escritorio.
- «Several guests»: cantidades por tarjeta y resumen fijo con total estimado; pasa a la reserva con `?drips=id:cantidad`. El servidor recalcula.
- Zonas de farmacia en el formulario real: La Paz, Four Seasons Resort Los Cabos at Costa Palmas, y Costa Palmas / La Ribera / Cabo del Este. Solo para pedidos de farmacia, con cotización manual; el servidor rechaza sueros o doctor en esas zonas y el correo al equipo lleva «ZONA REGIONAL».
- Páginas nuevas `/pharmacy-delivery-la-paz/` y `/pharmacy-delivery-costa-palmas/`; tarjetas de cobertura en `/pharmacy-delivery-cabo-san-lucas/`.
- `robots.txt`: grupo explícito para OAI-SearchBot y `/api/` fuera del rastreo. Sitemap: 85 URL.

## Pruebas locales (Stripe y correo simulados)
- Catálogo a 320 (el panel emuló 325), 375, 390 y 430 px: 2 tarjetas por fila, fotos cuadradas, sin desbordes ni texto cortado; 820 px = 3 columnas; 1280 px = 4.
- Varios huéspedes: 5 = $795; 6 mixtos = $714 con precio de grupo; NAD+ aparte. La reserva muestra «Pay today $714, Balance later $279».
- Farmacia La Paz: un correo al equipo con zona, dirección, lista y aviso regional; ninguna sesión de pago. Costa Palmas abre con su zona. Una reserva de suero no ofrece zonas regionales.
- 19/19 pruebas automáticas.

## Sin hacer
- Las fotos llegaron como capturas de pantalla (736 px de ancho): faltan los PNG originales para que se vean nítidas en ficha y escritorio. El letrero de las fotos usa un logotipo de texto azul y turquesa, distinto del logotipo oficial del repositorio.
- Landing de farmacia con buscador y catálogo visual de productos: no existe lista de productos ni fotos.
- Home Doctor: sin cambios en esta pasada.
- Bing Webmaster Tools: sin acceso. Vista previa de Vercel, Stripe en modo test, webhook y correo reales: sin probar.
- Jet Lag Recovery, Total Wellness y Glutathione como productos propios: no existen en el catálogo; siguen como intención (Energy & B12) e ingrediente (Beauty Glow).

## Actualización del dueño (2026-12-11)

Videoconsultas, farmacia y sueros también en La Paz, La Ribera y Costa Palmas. Como no hay tarifas regionales aprobadas, los sueros en esas zonas entran como solicitud: no se cobra en línea y el equipo confirma cobertura y precio. Doctor a domicilio sigue sin ofrecerse ahí. Publicación a producción aprobada por el dueño.
