# Propuestas para aprobar a mano (no aplicadas)

Nada de este documento se ha cambiado en cuentas externas. Son textos y enlaces listos para que el dueño (o quien administre cada perfil) los revise y los aplique.

## 1. Perfiles de mapas (Google, Apple, Bing)

### Situación observada (26-dic-2026)
- La ficha de Google Maps «Pharmacy Doctors» (cid 4439939351210564756; 5,0 con 17 reseñas; tel. 624 405 0441; «Abierto 24 horas»; sin sitio web) **la administra otra cuenta**. Por eso la web ya no la enlaza en `sameAs` (P0 de esta rama).
- Cabo Walk-In Clinic tiene su propia ficha (place_id `ChIJJxfywoZLr4YR04qw_ptwW-A`), que es la que enlaza el módulo de clínica.
- Apple Business Connect y Bing Places: sin acceso; no verificado.

### Propuesta A: reclamar o aclarar la ficha «Pharmacy Doctors»
1. Desde una cuenta del dueño, pedir acceso a la ficha («¿Eres el propietario?»). Si la administra un socio, pedir que añada al dueño como propietario.
2. Una vez con acceso:
   - Sitio web: `https://www.pharmacydoctors.com/?utm_source=google&utm_medium=organic&utm_campaign=gbp_pharmacydoctors`
   - Teléfono: decidir entre 624 405 0441 y +52 624 226 1023. La web usa el segundo.
   - Horario: «Abierto 24 horas» contradice la web, que dice clínica de 9 a 23 y solicitudes por WhatsApp a cualquier hora. Corregirlo o documentar por qué es cierto.
   - Categoría principal: según lo que sea físicamente ese punto (farmacia o servicio médico a domicilio). Sin dirección de clínica si no es un local con atención al público.
3. Solo después de tener el control, volver a añadir la ficha a `sameAs` en `scripts/v8-sales.mjs` (`SAME_AS`).

### Propuesta B: ficha de Cabo Walk-In Clinic
- Sitio web: `https://www.cabowalkinclinic.com/?utm_source=google&utm_medium=organic&utm_campaign=gbp_cwc`
- Servicios: consulta sin cita ($99), sueros en clínica ($129). Ojo: el propio sitio de CWC publica sueros a $159/$169 y no cobra por adelantado. Unificarlo antes de tocar la ficha.
- Enlace de reserva: `https://www.pharmacydoctors.com/book/?service=clinic&utm_source=google&utm_medium=organic&utm_campaign=gbp_cwc_booking`
- Fotos: solo fotos auténticas del local. La imagen `clinic-interior.jpg` del sitio de CWC parece ilustrativa.

### Propuesta C: Apple Business Connect y Bing Places
- Bing Places permite importar desde Google Business Profile. Hacerlo **después** de corregir la ficha de Google, con estos UTM:
  - `utm_source=bing&utm_medium=organic&utm_campaign=bing_places`
  - `utm_source=apple&utm_medium=organic&utm_campaign=apple_maps`
- Mismo nombre, dirección, teléfono y horario que la web. Para la clínica: Francisco I. Madero S/N, Centro, 23450 Cabo San Lucas, B.C.S. (entre Vicente Guerrero y Miguel Hidalgo), +52 624 226 1023, todos los días de 9:00 a 23:00.

## 2. Módulos de marca y alianzas (para revisar; no publicados)

Regla: sin alianzas inventadas, sin prometer entrada a resorts y sin logos de terceros sin permiso escrito.

| Módulo | Para quién | Qué haría | Requisito antes de publicar |
|---|---|---|---|
| Ficha para conserjes | Conserjería de hoteles y administradores de villas | Página `/partners/` (ya bloqueada a buscadores) con precios, cómo pedir y un enlace de reserva con `utm_source=<hotel>&utm_medium=concierge` | Lista real de hoteles que aceptan; sin nombres hasta tener permiso |
| Tarjeta QR para villas | Administradores de villas o Airbnb | QR a `/book/?utm_source=villa_card&utm_medium=print&utm_campaign=<propiedad>` | Diseño y texto aprobados por el dueño |
| Bodas y grupos | Organizadores de bodas | Bloque en `/group-iv-therapy-cabo/` con $119 c/u desde 6 y NAD+ aparte | Ninguno; ya está en precios publicados |
| Clínica | Viajeros que buscan «walk-in» | Módulo de clínica (hecho en esta rama, 10 páginas) | — |
| Seguros | Viajeros con seguro de EE. UU. o Canadá | Mantener «sujeto a verificar póliza»; factura en inglés | No nombrar aseguradoras como «convenio» sin contrato |

## 3. Asistentes de IA (medición)

- Las 22 preguntas de control están en `AI_CONTROL_QUESTIONS.csv` (las 14 originales más catálogo, disponibilidad, NAD+, laboratorio, radiología, bodas, villas y seguros). Hoy todas están en «no medido»: no hubo acceso a ninguna cuenta para medir.
- Cómo medir, una vez al mes:
  - usar una ventana privada sin sesión iniciada;
  - en cada pregunta, anotar si aparece PharmacyDoctors o Cabo Walk-In Clinic, qué URL cita y si los datos clave salen correctos;
  - no escribir datos de salud propios en las pruebas.
- Medición automática en GA4: el evento `ai_referral` (assets/v9.js) cuenta visitas que llegan desde chatgpt.com, perplexity.ai, gemini.google.com, copilot.microsoft.com, claude.ai y you.com. Solo registra la fuente, nunca lo que se escribió.
- robots.txt:
  - los rastreadores de búsqueda de los asistentes (OAI-SearchBot, PerplexityBot, Claude-SearchBot, Applebot, Bingbot, DuckAssistBot) y sus lectores a petición del usuario (ChatGPT-User, Perplexity-User, Claude-User) tienen un grupo propio;
  - Googlebot y los de entrenamiento (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot) siguen las reglas generales, sin cambios respecto a main;
  - si el dueño quiere excluir el entrenamiento, basta con añadir un grupo `Disallow: /` para esos cinco.
