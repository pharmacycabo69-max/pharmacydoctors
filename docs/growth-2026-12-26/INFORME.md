# PharmacyDoctors: crecimiento, SEO, búsqueda con IA y autoridad médica (26-dic-2026)

- Rama: `master-growth`, creada desde `main` 14853f9 e incorporando V8 (decisión del dueño: «Main + V8»).
- Preview: https://pharmacydoctors-git-master-growth-cabo-pharmacy.vercel.app (protegido).
- Nada está publicado en producción. Falta la aprobación expresa del dueño para hacer `git merge --no-ff` a `main`.

## 0. Resumen en una línea por estado

| Estado | Qué |
|---|---|
| **Implementado y probado** | <ul><li>V8 integrada sobre main</li><li>Quitados los enlaces `sameAs` a perfiles que el dueño no controla</li><li>Módulo de Cabo Walk-In Clinic en 10 páginas</li><li>Un solo catálogo de productos (el central)</li><li>Buscador EN→MX</li><li>Sugerencias solo sin receta</li><li>Lista de cotización persistente unida a la del catálogo</li><li>Enlaces «También en Los Cabos» en 16 páginas</li><li>Sofía con clínica, catálogo y una sola fuente de precios</li><li>llms.txt y robots.txt</li><li>Medición `ai_referral` / `clinic_referral` / `clinic_module_click` sin datos personales</li><li>Auditoría automática de precisión</li><li>Matriz de palabras clave</li></ul> |
| **Probado en Preview** | <ul><li>19 rutas</li><li>El módulo de clínica está en portada</li><li>Sofía nueva</li><li>robots y llms</li><li>`/tienda/suggest/` responde por el rewrite</li><li>`/api/catalog/` ya no existe (404)</li><li>`pay-config` en modo `null` (sin cobros)</li></ul> |
| **Pendiente (decisión del dueño)** | <ul><li>Publicar</li><li>Ficha de Google Maps</li><li>Revisión legal de los productos controlados y con receta en el catálogo central</li><li>Precios de sueros de CWC</li><li>Visibilidad de la Dra. Rosibel</li><li>Fotos auténticas de la clínica</li></ul> |
| **Sin acceso hoy** | <ul><li>Search Console (la sesión del dueño ya no estaba abierta en el navegador)</li><li>GA4 G-2SVKB0616K (no está en la cuenta del dueño)</li><li>Google Business Profile, Apple Business Connect y Bing Places</li><li>Medición en ChatGPT, Gemini, AI Overviews, Copilot y Perplexity</li></ul> |

## 1. Auditoría antes y después

`node scripts/growth-audit.mjs --json` revisa las 105 páginas:
- afirmaciones prohibidas: COFEPRIS, «board-certified», TC/RM/ultrasonido, promesas de tiempo de llegada, «open 24 hours»;
- precios que no están en la lista oficial;
- JSON-LD válido;
- `sameAs` a perfiles ajenos;
- menciones y enlaces a la clínica;
- páginas noindex.

| Métrica | main (antes) | main + V8 sin corregir | Esta rama |
|---|---|---|---|
| Afirmaciones prohibidas | 0 | 0 | 0 |
| Precios no oficiales en páginas de servicio | 0 | 0 | 0 |
| Precios no oficiales en guías del blog (informativo) | 11 | 11 | 11 |
| JSON-LD con error | 0 | 0 | 0 |
| `sameAs` a perfiles que el dueño no controla | 0 | **34** | 0 |
| Páginas que mencionan / enlazan a Cabo Walk-In Clinic | 3 / 3 | 3 / 3 | **10 / 10** |
| Páginas noindex | 1 | 1 | 1 |

La línea base está en `audit-main-before.json`. La V8 enlazaba la ficha de Google Maps «Pharmacy Doctors» (cid 4439939351210564756), que administra otra cuenta. Esta rama la quita y un test impide que vuelva.

Otros puntos revisados sin cambios:
- sitemap, canonical y hreflang: todos en `www.pharmacydoctors.com`, sin canonical cruzado ni redirecciones hacia la clínica (con test);
- las URLs con tráfico se mantienen;
- no se tocaron títulos, H1 ni URLs de páginas principales: la ventana de medición de 28 días llega al 5-ene-2027.

## 2. Identidad médica: Cabo Walk-In Clinic

- **Módulo de clínica** (`<!--pd9:clinic-->`, `scripts/v9-growth.mjs`). Está en:
  - portada EN/ES;
  - doctor a domicilio EN/ES;
  - walk-in;
  - urgent care;
  - sueros EN/ES;
  - contacto;
  - nosotros.

  Muestra:
  - dirección con calles: Francisco I. Madero S/N, Centro, 23450, entre Vicente Guerrero y Miguel Hidalgo;
  - horario 9:00–23:00;
  - precios en clínica: $99 consulta y $129 suero;
  - teléfono;
  - doctores con cédula: Dr. Kevin González Adame (14796516) y Dra. Myriam Palacios (11664989);
  - «quién hace qué»: PharmacyDoctors coordina, la clínica atiende en su local y la farmacia confirma medicamentos;
  - botones a la reserva, a la ficha de Maps de la clínica y a cabowalkinclinic.com con UTM.
- **JSON-LD**: un `MedicalClinic` con el `@id` propio de la clínica (`https://www.cabowalkinclinic.com/#clinic`) y un `Service` cuyo `provider` es la clínica y cuyo `broker` es PharmacyDoctors. No hay segunda sede, ni redirección, ni canonical cruzado.
- **Texto «24/7»**: se matizó a «recibimos solicitudes 24/7» donde decía «estamos disponibles 24/7».
- **Reserva**: las opciones en clínica dicen «Cabo Walk-In Clinic · 9 AM–11 PM» y «Cabo Walk-In Clinic · centro de Cabo San Lucas».

## 3. SEO por servicio

- Matriz de 25 palabras clave EN/ES: `KEYWORD_MATRIX_before.csv` y `KEYWORD_MATRIX.csv` (`scripts/keyword-matrix.mjs`). Para cada palabra clave indica:
  - URL principal, si es indexable y si está en el sitemap;
  - título;
  - enlaces internos que recibe;
  - competidores vistos;
  - cifras de GSC del 18-dic;
  - evento de conversión.
- Una página por intención; `/iv-therapy-cabo/` queda protegida (sin cambios de título, H1 ni URL).
- Enlaces «También en Los Cabos» (`pd9:rel`) en 16 páginas, entre ellas:
  - sueros, sueros para grupos, NAD+, despedidas;
  - doctor, walk-in, urgent care, video, rayos X;
  - San José y farmacia, más sus versiones en español.

  Antes, urgent care, walk-in, NAD+, despedidas y las páginas en español recibían entre 3 y 13 enlaces internos. Ahora todas tienen enlaces relacionados. Solo `/home-doctor-cabo-san-lucas/` sigue con un enlace relacionado pendiente, a propósito, para no tocar su bloque principal en la ventana de medición.

## 4. Catálogo: una sola fuente de productos

Decisión del dueño: la lista fija de V8 se sustituye por el inventario central (`/tienda/`, Pharmacy Inventory Core).

| Cambio | Detalle |
|---|---|
| API de catálogo V8 eliminada | `api/catalog.mjs`, `api/_lib/inventory.mjs`, `api/_lib/catalog-data.mjs`. El esquema Supabase de V8 queda marcado como «no aplicar». |
| Búsqueda EN→MX | <ul><li>`assets/store-q.json` traduce lo que escribe un turista a lo que entiende el catálogo mexicano, por ejemplo «acetaminophen» → paracetamol, «motion sickness» → dramamine, «spf» → fps.</li><li>Se generó con `scripts/store-queries.mjs` contra el `/tienda/suggest/` real y se revisó a mano.</li><li>Se descartan las coincidencias que daban productos equivocados (curitas, parches, fórmula…).</li><li>Cobertura: 26 de 67 artículos de la lista para viajeros y 69 de 92 términos.</li></ul> |
| Sugerencias en vivo | El buscador del sitio muestra hasta 3 productos reales del catálogo con precio de referencia, **solo si `rx === false`**. Probado en el navegador: un producto con receta simulado (tramadol) no aparece. |
| Lista de cotización | <ul><li>Se guarda 7 días en el dispositivo (antes se perdía al cerrar la pestaña).</li><li>Muestra también, en solo lectura, lo que el visitante añadió en el catálogo, con «≈» y «total de referencia».</li><li>Nada se cobra hasta aceptar la cotización.</li></ul> |
| Nombres legibles | Solo en pantalla: «Ibuprofeno 600 mg TAB10 Lgen» → «Ibuprofeno 600 mg 10 tablets (generic)». El catálogo central no se toca. |
| «Precios en el catálogo» | Cada artículo de la lista para viajeros enlaza a su búsqueda en el catálogo (evento `catalog_open`). |
| Indexación | `/tienda/`, `/api/` y `/partners/` siguen cerrados en robots.txt, también para el grupo de rastreadores de IA (V8 lo había abierto). |

Estados que se distinguen en pantalla:
- precio de referencia, en el catálogo;
- existencia, que confirma el equipo;
- cotización aceptada, cuando el cliente la aprueba.

## 5. Sueros

Precios verificados contra `api/_lib/catalog.mjs`, el servidor que cobra:
- $159 a domicilio y $129 en clínica para los 7 sueros;
- $119 por persona a domicilio desde 6 personas en un mismo domicilio;
- NAD+ $279, con valoración primero, sin tarifa grupal y sin cobro al reservar.

Los tests de `tests/payments.test.mjs` cubren grupos de 5, 6 y 7 y NAD+. El precio grupal depende de un umbral (≥ 6), así que 1, 2 y 5 caen en la misma rama que 5, y 10 en la misma que 6 y 7.

## 6. Reserva

Sin cambios de lógica:
- se conservan el calendario y Stripe;
- el flujo ya distingue «Solicitud recibida», «Pago confirmado» y «Horario: lo confirma el equipo»;
- el campo de hora dice «Hora preferida».

El Preview no tiene clave de prueba de Stripe (`pay-config` → `mode: null`), así que no se hizo ningún cobro. Los tests de pagos usan Stripe y Resend simulados.

## 7. Sofía

- **Precios**: una sola fuente. Un test exige que los de Sofía coincidan con `api/_lib/catalog.mjs` (doctor, clínica, video, suero, grupo 6+, NAD+).
- **Dónde está la clínica**: nombra Cabo Walk-In Clinic, da las calles, enlaza su ficha propia de Maps y su sitio (`utm_campaign=sofia`) y menciona el suero en clínica a $129.
- **Preguntas de producto o existencia** (ibuprofeno, dramamine, sales de rehidratación oral…): van a farmacia y ofrecen «Ver el catálogo completo» (`/tienda/`, **sin** las palabras del visitante en la URL). Sofía dice que las existencias las confirma el equipo y que lo que lleva receta se entrega solo con receta. Nunca dice «en existencia».
- **«¿Abren 24/7?»**: responde clínica de 9:00 a 23:00 y solicitudes a cualquier hora, sin prometer 24/7.
- Se mantienen emergencias → 911 y escalado a humano (teléfono y WhatsApp).

## 8. Confianza y autoridad

| Tema | Estado |
|---|---|
| 24/7 | Se habla de solicitudes 24/7 y clínica de 9:00 a 23:00. La ficha ajena de Maps dice «Abierto 24 horas»: conflicto (ver §11). |
| Tiempos de llegada | Ninguna promesa; la auditoría lo comprueba. |
| Acreditaciones | Cédulas profesionales; sin COFEPRIS ni «board-certified» (comprobado). |
| Reseñas | Se mantienen la valoración 4,9 y las reseñas existentes, que son reales; no se añadió ninguna. |
| Fotos | No se usó la foto del Dr. Kevin con el logo modificado ni la imagen ilustrativa de la clínica. Faltan fotos auténticas del local. |

## 9. Asistentes de IA

- robots.txt:
  - grupo propio para los rastreadores de búsqueda (OAI-SearchBot, PerplexityBot, Claude-SearchBot, Applebot, Bingbot, DuckAssistBot) y para los que leen a petición del usuario (ChatGPT-User, Perplexity-User, Claude-User);
  - Googlebot y los de entrenamiento siguen las reglas generales, sin cambio respecto a main.
- `llms.txt` describe la clínica, quién hace qué, lo que no se ofrece (ultrasonido, TC, RM) y el catálogo con precios de referencia.
- Los `@id` del esquema son persistentes:
  - `https://www.pharmacydoctors.com/#business`;
  - `https://www.cabowalkinclinic.com/#clinic`;
  - `<página>#clinic-service`.
- Preguntas de control: 22 en `AI_CONTROL_QUESTIONS.csv` (las 14 originales más catálogo, disponibilidad, NAD+, laboratorio, radiología, bodas, villas y seguros), todas **no medidas** por falta de acceso. El método de medición está en `PROPUESTAS.md` §3.
- Evento GA4 `ai_referral`: registra la fuente (chatgpt, perplexity, gemini, copilot, claude, you), nunca el texto.

## 10. Mapas, alianzas y diseño

- Mapas (Google, Apple, Bing) y módulos de marca: solo propuestas, con enlaces UTM, en `PROPUESTAS.md`. No se tocó ningún perfil.
- Diseño (mobile first):
  - el módulo de clínica y los enlaces relacionados se probaron a 375 px, sin desbordamiento horizontal (scrollWidth 375);
  - la lista de cotización y la bandeja del catálogo se probaron en EN y ES.

## 11. Conflictos de datos e inventario (para el dueño)

1. **Precios de sueros de CWC**: el sitio de Cabo Walk-In Clinic publica $159/$169 y no cobra por adelantado. PharmacyDoctors cobra $129 en clínica, 100 % al reservar. Hay que unificarlo.
2. **Ficha de Google Maps «Pharmacy Doctors»**:
   - la administra otra cuenta;
   - teléfono 624 405 0441 (la web usa +52 624 226 1023);
   - dice «Abierto 24 horas»;
   - no tiene sitio web.
3. **Envío gratis > $99**: 4 páginas lo prometen, pero el catálogo central cotiza por WhatsApp sin mostrar la regla.
4. **Operador de la farmacia**: no consta qué razón social despacha los medicamentos. Falta para «quién hace qué» y el esquema.
5. **Productos con receta y controlados en el catálogo central**: 323 controlados y artículos con receta se muestran con foto y precio. Es un riesgo legal en el repositorio `pharmacy-inventory-core`, compartido por 4 marcas, y fuera de esta rama. Esta rama nunca los sugiere (`rx === false`).
6. **Catálogo central**:
   - búsqueda solo en español y por subcadena, sin sinónimos de medicamentos;
   - nombres sin normalizar;
   - sin estado de existencia;
   - solo USD.

   Esta rama lo compensa sin tocar el núcleo (traducción y nombres legibles), pero la cobertura es de 26 de 67 artículos.
7. **Dra. Rosibel Núñez Rojo** (responsable sanitaria): su visibilidad pública sigue pendiente de autorización y no se publicó.

## 12. Acciones manuales propuestas

1. Revisión legal de los productos controlados y con receta visibles en `/tienda/` (núcleo).
2. Propuestas para el núcleo:
   - sinónimos EN/ES;
   - campo «nombre para mostrar»;
   - estado de existencia;
   - regla de envío gratis.
3. Volver a iniciar sesión en Search Console en el navegador integrado, para medir los días 7, 14 y 28.
4. Reclamar o aclarar la ficha de Google Maps (ver `PROPUESTAS.md` §1) y, después, decidir si vuelve a `sameAs`.
5. Unificar los precios de sueros en cabowalkinclinic.com.
6. Fotos auténticas del local de la clínica y del equipo, con permiso.
7. Decidir sobre la visibilidad de la Dra. Rosibel y sobre bloquear o no a los rastreadores de entrenamiento.
8. Dar acceso a GA4 G-2SVKB0616K desde la cuenta del dueño, para ver `ai_referral`, `clinic_referral`, `clinic_module_click` y `catalog_open`.

## 13. Pruebas y evidencia

| Prueba | Resultado |
|---|---|
| `node --test tests/` | **96 de 96 correctas** (tests nuevos en `tests/v9.test.mjs`; v7 y v8 ajustados a «una sola fuente») |
| `node scripts/v9-growth.mjs --check` | 106 páginas, 0 pendientes; módulo de clínica en 10 |
| `node scripts/v8-seo.mjs --check` | 105 páginas, 0 pendientes |
| `node scripts/growth-audit.mjs --strict` | forbidden 0 · unlistedPrice 0 · ldErrors 0 · sameAsNotOwned 0 · cwcLink 10 |
| Navegador local, 375 px y escritorio, EN y ES | <ul><li>Módulo de clínica sin desbordamiento.</li><li>Bandeja «Del catálogo completo» con nombres legibles y total de referencia.</li><li>26 enlaces «Precios en el catálogo».</li><li>«acetaminophen» se busca como «paracetamol».</li><li>El producto con receta simulado se filtra.</li><li>Sin errores de consola propios: el único 404 es `/tienda/suggest/` en local, porque el servidor local no tiene el rewrite de Vercel.</li></ul> |
| Preview (curl con la cabecera de bypass) | <ul><li>200 en 18 rutas: portada EN/ES, doctor, walk-in, sueros, farmacia EN/ES, grupos, San José, contacto, nosotros, robots, llms, sitemap, v9.js, store-q.json, pay-config, `/tienda/`.</li><li>404 en `/api/catalog/` (eliminado).</li><li>`POST /tienda/suggest/` devuelve productos reales con `rx`.</li><li>robots.txt, portada y Sofía contienen los cambios nuevos.</li><li>`pay-config.mode = null`.</li></ul> |

No se hizo ningún cobro real ni se envió ninguna solicitud real al equipo.

## 14. Archivos

- **Nuevos**:
  - `scripts/v9-growth.mjs`, `scripts/growth-audit.mjs`, `scripts/keyword-matrix.mjs`, `scripts/store-queries.mjs`;
  - `scripts/data/store-queries.mjs`;
  - `assets/v9.js`, `assets/store-q.json`;
  - `tests/v9.test.mjs`;
  - `docs/growth-2026-12-26/*`.
- **Modificados**:
  - `assets/v7.js`: catálogo, lista y sugerencias;
  - `assets/sofia-brain.js`;
  - `assets/booking.js`: textos de clínica;
  - `assets/v5.css`: estilos pd9;
  - `scripts/v8-sales.mjs`: sin `sameAs` ajeno, robots, llms.txt, sin API de catálogo;
  - `scripts/v8-seo.mjs`: fin de línea CRLF;
  - `tests/v7.test.mjs`, `tests/v8.test.mjs`;
  - `robots.txt`, `llms.txt`, `sitemap.xml`;
  - 106 páginas HTML con bloques `pd9`, generados e idempotentes.
- **Eliminados**: `api/catalog.mjs`, `api/_lib/inventory.mjs`, `api/_lib/catalog-data.mjs`.
- **Viene de V8**: todo lo descrito en `docs/v8/INFORME.md`, salvo la API de catálogo y los `sameAs` ajenos.

## 15. Vuelta atrás

- Antes de publicar: basta con no fusionar. `main` no cambia.
- Después de publicar:
  - `git revert -m 1 <merge>` en `main` y push; Vercel vuelve a desplegar la versión anterior;
  - o, en el panel de Vercel, «Promote» del despliegue anterior de producción, que es instantáneo.
- Parcial, por bloques:
  - los bloques `pd9` se pueden quitar borrando su entrada en `scripts/v9-growth.mjs` y volviendo a ejecutarlo;
  - el puente al catálogo vive en `assets/v7.js` y `assets/store-q.json`.

## 16. Seguimiento a 7, 14 y 28 días desde la publicación

| Día | Qué mirar | Dónde |
|---|---|---|
| 7 | <ul><li>Cobertura e indexación de las 10 páginas con el módulo de clínica</li><li>Que no aparezcan errores de datos estructurados</li><li>Que `/tienda/` siga fuera del índice</li><li>Eventos `clinic_module_click`, `catalog_open` y `ai_referral` en tiempo real</li></ul> | GSC (requiere iniciar sesión), GA4 (requiere acceso) |
| 14 | <ul><li>Impresiones y posición de walk-in, urgent care, NAD+, despedidas y las páginas en español, frente a `KEYWORD_MATRIX_before.csv`</li><li>Clics hacia cabowalkinclinic.com (`utm_campaign=clinic_module`)</li><li>Reservas en clínica</li></ul> | GSC, GA4, analítica de CWC |
| 28 (≈ 5-ene-2027 para la ventana actual) | <ul><li>Comparar clics, impresiones y CTR por página contra la línea base del 18-dic</li><li>Primera medición manual de las 22 preguntas de control</li><li>Decidir si se tocan títulos y H1 (hasta entonces, congelados)</li></ul> | GSC, ventanas privadas de cada asistente |

## 17. Fusión con el cambio de teléfonos de main (#22, 26-dic, 18:31)

Antes de publicar entró en `main` el commit 3de47db: el teléfono principal pasa a ser el **+52 624 318 6477** y el **+52 624 226 1023** queda para emergencias y quejas. Se fusionó en esta rama y los choques se resolvieron a favor de main:

- **Sofía:** usa el 318 6477.
- **`llms.txt`:** «Phone and WhatsApp: 318 6477. Emergencies and complaints: 226 1023».
- **Contacto:** recupera el `hasMap` propio de main, que es el enlace a la dirección. El generador V8 ahora solo elimina un `hasMap` cuando apunta a la ficha ajena.
- **Módulo de Cabo Walk-In Clinic:** sigue mostrando el **226 1023**, porque es el número que publica cabowalkinclinic.com como teléfono de la clínica. Si el dueño prefiere el 318 6477 también ahí, es un cambio de una línea en `scripts/v9-growth.mjs` (`CLINIC.phone` y `CLINIC.tel`).
