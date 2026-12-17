# Encaja · MVP web

> Domótica que sí funciona en tu casa.

Implementación web de la página **"1 · MVP"** del archivo Figma [proyecto-domotica](https://www.figma.com/design/nHFzBFj7T6sm9WXpGPbNaH/proyecto-domotica?node-id=15-10): recomendador independiente que te dice qué equipos inteligentes calzan con tu instalación y cuándo conviene un técnico SEC.

Sitio estático (HTML + CSS + JS, sin dependencias ni build). SPA con hash routing.

## Etapas

El mismo sitio contiene las tres etapas de Figma (página "5 · Experiencia completa · Arquitectura v2"):

| Etapa | Cómo verla | Qué cambia |
|---|---|---|
| **1 · MVP** (publicada) | URL normal | Sitio completo, diagnóstico de 6 pasos, resultado con búsqueda del modelo de referencia en Mercado Libre, guardar kit. **Sin servicio de técnicos ni técnico asesor** (17-dic-2026): ante riesgo, solo el consejo de consultar a un electricista autorizado SEC. Las rutas `#/tecnicos*` e `#/instalar*` vuelven al inicio. |
| **2 · PMV** (vista previa) | `?etapa=pmv` | Resultado con productos de Mercado Libre (afiliado declarado, sello SEC, filtros, costo del kit), guardar por correo con recordatorio, Cómo elegimos con afiliados, línea de afiliados en el footer, `/tecnicos/sumate`. |
| **3 · Full** (vista previa) | `?etapa=full` | Confirmación de foto (IA), costo total, instalar con técnico (solicitud → buscando → aceptado), encuesta CSAT, portal de técnicos y perfil verificado. |

PMV y Full muestran un aviso fijo: productos, precios, técnicos, reseñas y leads son **datos de ejemplo**. `?etapa=mvp` vuelve a la versión publicada. La etapa se recuerda durante la sesión del navegador.

## Rutas

| Ruta | Pantalla Figma |
|---|---|
| `#/` | S-01 Inicio (10 bloques) |
| `#/soluciones`, `#/soluciones/{iluminacion, seguridad, control-por-voz, ahorro-de-energia}` | S-03 a S-07 (Iluminación y Ahorro abren el diagnóstico precargado; Seguridad y Control por voz, "Avísame") |
| `#/guias`, `#/guias/temas/{tema}`, `#/guias/{guia}` | S-08 a S-10 (solo "¿Tengo neutro?" tiene artículo; el resto, "Guía en preparación") |
| `#/como-elegimos` | S-11 / P-04 |
| `#/tecnicos`, `#/tecnicos/solicitud`, `#/tecnicos/enviada` | S-12 a S-15 |
| `#/preguntas-frecuentes`, `#/sobre-encaja`, `#/terminos`, `#/privacidad` | S-16 a S-19 |
| `#/empresas` | S-20 (sin publicar: no está enlazada) |
| `#/mi-kit` | S-21 (kit guardado en este navegador, sin datos personales) |
| `#/diagnostico/paso-1` … `paso-6` | D-01 a D-06 (header propio con "Salir" → D-07) |
| `#/resultado` | R-01 a R-04 · P-01 · F-01 |
| `#/kit-enviado` | P-03 |
| `#/tecnicos/sumate`, `#/tecnicos/sumate/enviada` | P-05, P-06 |
| `#/instalar`, `#/instalar/buscando`, `#/instalar/aceptada`, `#/encuesta` | F-02 a F-05 |
| `#/tecnicos/portal`, `#/tecnicos/portal/lead/{id}`, `#/tecnicos/0412` | F-06 a F-08 |

Las rutas antiguas `#/kits/{escenario}` siguen funcionando: preseleccionan la respuesta y llevan al paso 1.

## Reglas del resultado

- **Orden fijo:** (a) riesgo o seguridad OK, (b) resumen en 3 chips, (c) kit, (d) dónde comprar y técnico, (e) guardar por correo.
- **Seguridad:** alerta de técnico SEC solo si el diferencial es "No tiene" o "No estoy seguro" (en arriendo, "pide al dueño…"). Si lo tiene, Alert Éxito.
- **Kit:** arriendo → ampolleta + enchufe (sin obra) · propia con neutro → relé con neutro · propia sin neutro o "No estoy seguro" → relé sin neutro Zigbee + capacitor + hub (el hub siempre, porque el relé es Zigbee).
- **Protocolo:** Zigbee + hub si el Wi-Fi es débil, si se eligió "Sin depender de la nube" o si la app es Apple Home; si no, Wi-Fi.
- **Portón o climatización:** Alert Info "Aún no tenemos un kit validado…" y un kit para empezar por las luces.

## Correr en local

```bash
python3 -m http.server 8080
# abre http://localhost:8080
```

**Producción:** https://sergio-gonzalez-v.github.io/encaja/ (GitHub Pages, rama `main`, carpeta raíz). Cada push a `main` se publica solo.

## Estructura

```
index.html        Shell: GTM, SEO, JSON-LD, header, footer, barra CTA móvil
css/tokens.css    Tokens del DS (Primitivos → Semánticos Claro/Oscuro → Componente), dimensiones, motion
css/styles.css    Componentes base (mobile-first: 375 → 768 → 1024+, contenedor 1200)
css/components-v2.css  Extensión del DS v1.2 y v1.3 + pantallas de Arquitectura v2
js/content.js     Contenido (soluciones, guías, FAQ, legal) y datos de ejemplo de PMV/Full
js/app.js         Router, etapas, vistas, reglas del kit, formularios y dataLayer
assets/           favicon (isotipo "Cable")
robots.txt, sitemap.xml
```

## Estándares aplicados

- **Tokens:** cero hex o medidas sueltas en componentes; todo mapea a variables semánticas. Modo oscuro por `prefers-color-scheme` con los valores de la colección *Color · Oscuro*. Motion con modo *Reducido* (`prefers-reduced-motion`).
- **WCAG 2.2 AA:** áreas táctiles de 44 px, foco visible (2 px; 3 px en opciones), `role="radiogroup"`, `role="progressbar"` con `aria-valuenow`, `aria-live` en resultados, errores con icono + texto, enlace "Saltar al contenido", tarjetas de kit como enlace completo.
- **Analítica (GTM `GTM-XXXXXXX`):** `virtual_page_view` en cada cambio de vista y `site_stage` en todos los eventos. Eventos: `diagnostic_start`, `entry_preset`, `diagnostic_step_complete`, `diagnostic_step_error`, `diagnostic_complete`, `diagnostic_exit`, `kit_view`, `sec_derivation_shown`, `safety_ok_shown`, `affiliate_click`, `product_filter`, `kit_saved`, `notify_me`, `coverage_check`, `generate_lead`, `technician_signup`, `install_choice`, `photo_read_confirm`, `install_request_cancel`, `install_request_accepted`, `csat_submit`, `lead_accept`, `lead_reject`, `faq_expand`, `checklist_download`, `b2b_lead`. **Zero PII:** correo, teléfono, comuna y licencia nunca entran al dataLayer.
- **SEO:** title, description, canonical, Open Graph, JSON-LD (`Organization`, `WebApplication`, `FAQPage`), `robots.txt`, `sitemap.xml`.

## Antes de producción

- [ ] Reemplazar `GTM-XXXXXXX` por el contenedor real.
- [x] Dominio de producción: `https://sergio-gonzalez-v.github.io/encaja/` en canonical, OG, JSON-LD, robots y sitemap. Si se registra encaja.cl: agregar `CNAME` y reemplazar la URL.
- [ ] Enviar el sitemap en Google Search Console (en un sitio de proyecto de GitHub Pages los buscadores no leen `/encaja/robots.txt`).
- [x] `assets/og-encaja.png` (1200×630). Regenerar con Manrope instalada para que use la tipografía de marca.
- [ ] **Conectar los formularios** (`CONFIG.formEndpoint` en `js/app.js`). Mientras sea `null`, nada sale del navegador y cada confirmación lo dice con un aviso de vista previa.
- [ ] Validar modelos de referencia y su compatibilidad con cada app con el técnico SEC asesor **[SUPUESTO A VALIDAR]**.
- [ ] Reemplazar las búsquedas de Mercado Libre por enlaces de afiliado reales (y declararlo en la sección).
- [ ] Validar la lista de comunas del piloto (`COMUNAS_PILOTO` en `js/app.js`, **[SUPUESTO A VALIDAR]**).
- [ ] Foto de referencia real de la caja con cables, aprobada por el técnico SEC asesor.
- [ ] Texto de la RIC N°10 para el plegable "Ver qué dice la norma".

## Gaps de sistema (pendientes)

Resueltos con tokens existentes; requieren decisión en Figma:

1. **Aviso de etapa** (vista previa con datos de ejemplo): banda superior con estilo de Alert Info.
2. **Aviso "envío no conectado"**: Alert Advertencia en cada confirmación mientras no haya backend.
3. **Tokens nuevos de tamaño** (`--size-thumb`, `--size-hero-media`, `--size-dialog`, `--size-side-nav`, etc.) y `--surface-scrim` para el velo de diálogos.
4. **Escala CSAT 1–5**: compuesta con Opción seleccionable (gap ya listado en Figma).
5. **Ítems del menú lateral del portal sin pantalla** (aceptados, comunas, cobros, reseñas): deshabilitados.
6. **"Avísame" en Seguridad y Control por voz**: despliega un formulario de correo + consentimiento (Figma solo muestra el botón).
7. **Vistas previas de Full**: enlaces "Ver cómo se ve cuando un técnico acepta" y "Ver la encuesta" para recorrer el flujo sin backend.
8. **Respuestas de FAQ** que no estaban en Figma: redactadas desde otras pantallas **[SUPUESTO A VALIDAR]**.
