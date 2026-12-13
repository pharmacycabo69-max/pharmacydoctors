# Rendimiento y accesibilidad

## Core Web Vitals (medición local)

Medido en el navegador con `PerformanceObserver`, viewport 375 × 812, servidor local (sin limitación de red ni de CPU). Son valores de laboratorio y más optimistas que los de usuarios reales: la medición definitiva será PageSpeed Insights / CrUX después de publicar (el Preview está protegido y PSI no puede entrar).

| Página | LCP | Elemento LCP | CLS |
|---|---|---|---|
| `/` | 1136 ms | foto del hero (AVIF 946 px) | 0 |
| `/es/` | 1124 ms | foto del hero (AVIF) | 0 |
| `/home-doctor-cabo-san-lucas/` | 1240 ms | foto del doctor (AVIF 562 px) | 0 |
| `/iv-therapy-cabo/` | 1068 ms | hero (WebP 800 px) | 0 |
| `/rapid-hydration/` | 576 ms | foto del suero | 0 |
| `/pharmacy-delivery-cabo-san-lucas/` | 104 ms | foto (AVIF) | 0 |
| `/book/` | 1132 ms | texto introductorio | 0 |
| `/group-iv-therapy-cabo/` | 1108 ms | foto (JPEG) | 0 |
| `/aesthetic-medicine-cabo/` | 1260 ms | foto (JPEG) | 0 |

Objetivos del brief: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1.

Qué se hizo para el rendimiento:
- La imagen principal de cada página va con `<link rel="preload">` y `fetchpriority="high"`, en AVIF/WebP con `srcset`. Ninguna página con imagen arriba la carga en diferido.
- Ancho y alto en todas las imágenes; el formulario reserva su espacio (CLS 0).
- Los scripts (`site.js`, `booking.js`, `sofia-ui.js`) van con `defer`. Sofía no se carga hasta que se pulsa. El HTML de las páginas pesa entre 5 y 13 KB menos.
- INP: los cambios de precio y filtros son operaciones locales sobre pocos nodos, sin recargar ni llamar a la red.

## Accesibilidad (WCAG 2.2 AA)

| Comprobación | Resultado |
|---|---|
| Scroll horizontal a 375 px en las **88 páginas** | Ninguna (`scrollWidth = 375`). A 768 px, sin desborde en las páginas de servicio. Se corrigieron dos desbordes que ya existían: un botón largo en `/pharmacy-delivery-costa-palmas/` y la lista de pasos de `/x-ray-imaging-cabo-san-lucas/` |
| Un H1 por página | 88/88 |
| Errores de JavaScript en consola | Ninguno en las 88 páginas |
| Tamaño táctil de botones, selects y campos | ≥ 44 px en todas las páginas (solo queda fuera el campo trampa anti‑spam, oculto y fuera del orden de tabulación) |
| Teclado | Menú lateral con `aria-expanded`, cierre con Esc y foco devuelto; botón Edit del formulario con `aria-expanded`/`aria-controls`; opciones como radios nativos; errores con `aria-invalid`, `aria-describedby` y foco en el primero |
| Flotantes | La barra móvil (Call / WhatsApp / Sofía) se oculta cuando hay un formulario, una cuadrícula de sueros, un total o un campo con foco en pantalla. Sofía nunca se abre sola. Se quitó la barra fija de las fichas IV |
| Contraste | Marino #082940 y verde #006751 sobre blanco/menta superan 4,5:1 en texto normal |
| Idioma | `lang` en cada página; reseñas en inglés dentro de las páginas ES con `lang="en"` |
| Movimiento | Sin animaciones; respeta `prefers-reduced-motion` |

No se ha pasado una auditoría automática completa (Lighthouse / axe) sobre el Preview porque está protegido. Recomendado justo después de publicar.
