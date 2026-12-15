# Encaja · MVP web

> Domótica que sí funciona en tu casa.

Implementación web de la página **"1 · MVP"** del archivo Figma [proyecto-domotica](https://www.figma.com/design/nHFzBFj7T6sm9WXpGPbNaH/proyecto-domotica?node-id=15-10): recomendador independiente que te dice qué equipos inteligentes calzan con tu instalación y cuándo conviene un técnico SEC.

Sitio estático (HTML + CSS + JS, sin dependencias ni build). SPA con hash routing.

## Vistas

| Ruta | Pantalla | Historia |
|---|---|---|
| `#/` | Portada | — |
| `#/kits/<escenario>` | Preselecciona un kit por situación (`sin-neutro`, `arriendo`, `wifi-debil`, `sin-nube`) y lleva al paso 1 | — |
| `#/diagnostico/paso-1` … `paso-6` | Diagnóstico: objetivo + vivienda · neutro (con guía) · caja · diferencial 30 mA · Wi-Fi · app | HU-01 |
| `#/resultado` | Resultado dinámico según las respuestas | HU-02, HU-03, HU-05 |
| `#/tecnico` | Pedir ayuda a un técnico SEC (piloto manual) | HU-06 |

`#/kits`, `#/guias` y `#/como-elegimos` llevan a la sección correspondiente de la portada. No se puede saltar pasos: si falta una respuesta, el router vuelve al primer paso sin responder. Las respuestas viven en memoria (`state`) y se pierden al recargar.

## Reglas del resultado

- **Seguridad:** alerta de derivación a técnico SEC solo si el diferencial de 30 mA es "No tiene" o "No estoy seguro". Si lo tiene, se muestra un Alert de éxito.
- **Kit:**
  - Arriendo → enchufe + ampolleta inteligentes (cero obra eléctrica).
  - Propia con neutro → relé con neutro.
  - Propia sin neutro o "No estoy seguro" → relé sin neutro Zigbee + hub Zigbee + capacitor LED.
  - Tecnología: Zigbee (+ hub) si el Wi-Fi es débil, si se eligió "Sin depender de la nube" o si la app es Apple Home; si no, Wi-Fi.
  - El relé sin neutro (Sonoff ZBMINI-L2 / Aqara T1) es Zigbee, por lo que siempre incluye hub.
- **¿Dónde lo compro?:** un botón por producto que abre la búsqueda del modelo de referencia en Mercado Libre (`rel="sponsored"`, nueva pestaña) y envía `affiliate_click`.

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
css/styles.css    Componentes (mobile-first: 375 → 768 → 1024+, contenedor 1200)
js/app.js         Router, vistas, validación de formularios y dataLayer
assets/           favicon (isotipo "Cable")
robots.txt, sitemap.xml
```

## Estándares aplicados

- **Tokens:** cero hex o medidas sueltas en componentes; todo mapea a variables semánticas. Modo oscuro por `prefers-color-scheme` con los valores de la colección *Color · Oscuro*. Motion con modo *Reducido* (`prefers-reduced-motion`).
- **WCAG 2.2 AA:** áreas táctiles de 44 px, foco visible (2 px; 3 px en opciones), `role="radiogroup"`, `role="progressbar"` con `aria-valuenow`, `aria-live` en resultados, errores con icono + texto, enlace "Saltar al contenido", tarjetas de kit como enlace completo.
- **Analítica (GTM `GTM-XXXXXXX`):** `virtual_page_view` (page_path, page_title) en cada cambio de vista, `diagnostic_start`, `kit_scenario_selected` / `kit_scenario_cleared`, `diagnostic_step_complete` (step_number, step_name, answer_*), `diagnostic_complete`, `kit_view` (kit_type, kit_items, housing, ecosystem), `sec_derivation_shown` / `safety_ok_shown`, `affiliate_click` (kit_type, product_id, position, merchant, risk_shown), `sec_help_click`, `coverage_check`, `generate_lead`. **Zero PII:** correo, teléfono y comuna nunca entran al dataLayer.
- **SEO:** title, description, canonical, Open Graph, JSON-LD (`Organization`, `WebApplication`, `FAQPage`), `robots.txt`, `sitemap.xml`.

## Antes de producción

- [ ] Reemplazar `GTM-XXXXXXX` por el contenedor real.
- [x] Dominio de producción: `https://sergio-gonzalez-v.github.io/encaja/` en canonical, OG, JSON-LD, robots y sitemap. Si se registra encaja.cl: agregar `CNAME` y reemplazar la URL.
- [ ] Enviar el sitemap en Google Search Console (en un sitio de proyecto de GitHub Pages los buscadores no leen `/encaja/robots.txt`).
- [x] `assets/og-encaja.png` (1200×630). Regenerar con Manrope instalada para que use la tipografía de marca.
- [ ] Conectar el formulario de técnico a un backend (hoy valida y confirma solo en el navegador).
- [ ] Validar modelos de referencia y su compatibilidad con cada app con el técnico SEC asesor **[SUPUESTO A VALIDAR]**.
- [ ] Reemplazar las búsquedas de Mercado Libre por enlaces de afiliado reales (y declararlo en la sección).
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
6. **Diagnóstico pasos 1 y 3–6:** construidos con los componentes del paso 2 (Opción seleccionable, Progreso, Alert); falta contrastarlos con la página "4 · Experiencia completa".
8. **Indicador de kit elegido:** Alert Info + enlace "Quitar el kit elegido" en cada paso.
9. **Estado positivo de seguridad:** Alert Éxito en el resultado.
10. **Lista de compra:** filas con nombre, modelo y Button Secundario con icono `external-link` (Lucide, nuevo en el set).
7. **Páginas sin diseño:** Guías, Preguntas frecuentes, Sobre Encaja, Términos y Privacidad vuelven a la portada.

Los iconos son los mismos SVG de Lucide del DS (trazo 1,5), insertados inline para que tomen el color del token.
