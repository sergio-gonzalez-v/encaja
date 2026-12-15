# Encaja · MVP web

> Domótica que sí funciona en tu casa.

Implementación web de la página **"1 · MVP"** del archivo Figma [proyecto-domotica](https://www.figma.com/design/nHFzBFj7T6sm9WXpGPbNaH/proyecto-domotica?node-id=15-10): recomendador independiente que te dice qué equipos inteligentes calzan con tu instalación y cuándo conviene un técnico SEC.

Sitio estático (HTML + CSS + JS, sin dependencias ni build). SPA con hash routing.

## Vistas

| Ruta | Pantalla Figma | Historia |
|---|---|---|
| `#/` | 01 · Portada | — |
| `#/diagnostico/paso-2` | 02 · Diagnóstico paso 2 de 6 (¿tienes neutro?) | HU-01 |
| `#/resultado` | 03 · Resultado con aviso SEC + "¿Dónde lo compro?" | HU-02, HU-03, HU-05 |
| `#/tecnico` | 04 · Pedir ayuda a un técnico SEC (piloto manual) | HU-06 |

`#/kits`, `#/guias` y `#/como-elegimos` llevan a la sección correspondiente de la portada. Cualquier otra ruta vuelve a la portada.

## Correr en local

```bash
python3 -m http.server 8080
# abre http://localhost:8080
```

Se puede publicar tal cual en GitHub Pages (Settings → Pages → rama `main`, carpeta raíz).

## Estructura

```
index.html        Shell: GTM, SEO, JSON-LD, header, footer, barra CTA móvil
css/tokens.css    Tokens del DS (Primitivos → Semánticos Claro/Oscuro → Componente), dimensiones, motion
css/styles.css    Componentes (mobile-first: 375 → 768 → 1024+, contenedor 1200)
js/app.js         Router, vistas, validación de formularios y dataLayer
assets/           favicon (isotipo "Cable")
robots.txt, sitemap.xml
```

## Estándares aplicados

- **Tokens:** cero hex o medidas sueltas en componentes; todo mapea a variables semánticas. Modo oscuro por `prefers-color-scheme` con los valores de la colección *Color · Oscuro*. Motion con modo *Reducido* (`prefers-reduced-motion`).
- **WCAG 2.2 AA:** áreas táctiles de 44 px, foco visible (2 px; 3 px en opciones), `role="radiogroup"`, `role="progressbar"` con `aria-valuenow`, `aria-live` en resultados, errores con icono + texto, enlace "Saltar al contenido", tarjetas de kit como enlace completo.
- **Analítica (GTM `GTM-XXXXXXX`):** `virtual_page_view` (page_path, page_title) en cada cambio de vista, `diagnostic_start`, `diagnostic_step_complete`, `kit_view`, `sec_derivation_shown`, `purchase_intent`, `sec_help_click`, `coverage_check`, `generate_lead`. **Zero PII:** correo, teléfono y comuna nunca entran al dataLayer.
- **SEO:** title, description, canonical, Open Graph, JSON-LD (`Organization`, `WebApplication`, `FAQPage`), `robots.txt`, `sitemap.xml`.

## Antes de producción

- [ ] Reemplazar `GTM-XXXXXXX` por el contenedor real.
- [ ] Confirmar dominio: se usa `https://www.encaja.cl` como **[SUPUESTO A VALIDAR]** (NIC Chile pendiente) en canonical, OG, JSON-LD, robots y sitemap.
- [ ] Crear `assets/og-encaja.png` (1200×630).
- [ ] Conectar los formularios a un backend (hoy validan y confirman solo en el navegador; no se envía ni guarda nada).
- [ ] Validar la lista de comunas del piloto (`COMUNAS_PILOTO` en `js/app.js`, **[SUPUESTO A VALIDAR]**).
- [ ] Foto de referencia real de la caja con cables, aprobada por el técnico SEC asesor.
- [ ] Texto de la RIC N°10 para el plegable "Ver qué dice la norma".

## Gaps de sistema (pendientes de aprobación)

Resueltos con tokens existentes, a la espera de una decisión en Figma:

1. **Menú móvil desplegable:** el Header define el botón de 44×44 pero no el panel abierto. Se implementó una lista vertical con los mismos enlaces y CTA.
2. **Estados de error de "Opción seleccionable":** se usa el patrón de error del Input (texto `feedback-danger` + icono) debajo de la casilla de consentimiento.
3. **Confirmaciones de envío:** "Listo, te avisaremos" y "Solicitud enviada" usan Alert con tono Éxito (`feedback-success`). En la página "4 · Experiencia completa" la confirmación de técnico es una pantalla propia (MVP "enviada").
4. **Verificador "Sin cobertura":** variante tomada de la nota de diseño de la pantalla 04, con estilo de Alert Info.
5. **Tokens de muestras de cable** `--cable-swatch-blue` / `--cable-swatch-white` (Guía de referencia): alias de primitivos, aún no existen como variables en Figma.
6. **Diagnóstico:** la página MVP solo diseña el paso 2. El CTA entra directo al paso 2 y el resultado usa respuestas de ejemplo del diseño. Los pasos 1 y 3–6 están en la página "4 · Experiencia completa".
7. **Páginas sin diseño:** Guías, Preguntas frecuentes, Sobre Encaja, Términos y Privacidad vuelven a la portada.

Los iconos son los mismos SVG de Lucide del DS (trazo 1,5), insertados inline para que tomen el color del token.
