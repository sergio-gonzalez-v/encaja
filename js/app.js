/* =========================================================
   Encaja · MVP · SPA con hash routing
   Vistas:
     #/                       Portada
     #/kits/<escenario>       Preselecciona un kit por situación → paso 1
     #/diagnostico/paso-1..6  Diagnóstico completo (estado en memoria)
     #/resultado              Resultado dinámico según las respuestas
     #/tecnico                Pedir ayuda a un técnico SEC (piloto manual)
   Analítica: dataLayer (GTM). Zero PII: correos/teléfonos/comunas nunca entran al dataLayer.
   Sistema de diseño: solo clases de css/styles.css y tokens de css/tokens.css.
   ========================================================= */
(function () {
  'use strict';

  window.dataLayer = window.dataLayer || [];
  function track(event, params) {
    window.dataLayer.push(Object.assign({ event: event }, params || {}));
  }

  /* =========================================================
     Estado (solo en memoria; se pierde al recargar)
     ========================================================= */
  var state = {
    objetivo: null,   // luces | enchufes | porton | clima
    vivienda: null,   // propia | arriendo
    neutro: null,     // si | no | no_seguro
    caja: null,       // estandar | profunda | no_se
    diferencial: null,// si | no | no_seguro
    wifi: null,       // buena | debil
    ecosistema: null, // google | alexa | apple | ninguno
    escenario: null,  // kit por situación elegido en la portada (opcional)
    ventana: 'manana' // horario de contacto (pantalla técnico)
  };

  /* =========================================================
     Contenido del diagnóstico
     Cada paso: una o más preguntas (fieldset + radiogroup).
     ========================================================= */
  var STEPS = [
    {
      n: 1, name: 'objetivo_vivienda', eyebrow: 'Tu proyecto',
      questions: [
        { key: 'objetivo', title: '¿Qué quieres automatizar primero?', options: [
          { v: 'luces', t: 'Luces', h: 'Interruptores de pared y ampolletas.' },
          { v: 'enchufes', t: 'Enchufes y electrodomésticos', h: 'Hervidor, estufa, lámparas de pie.' },
          { v: 'porton', t: 'Portón o acceso', h: 'Portón eléctrico o chapa.' },
          { v: 'clima', t: 'Climatización', h: 'Aire acondicionado o calefactor.' }
        ] },
        { key: 'vivienda', title: '¿La vivienda es propia o arrendada?', options: [
          { v: 'propia', t: 'Propia', h: 'Puedes hacer cambios en la instalación.' },
          { v: 'arriendo', t: 'Arriendo', h: 'Te recomendaremos equipos que no requieren obra.' }
        ] }
      ]
    },
    {
      n: 2, name: 'neutro', eyebrow: 'Tu instalación', guide: true,
      warning: { title: 'Antes de mirar, corta la luz', msg: 'Baja el automático de ese circuito. Si no te sientes seguro abriendo la caja, elige “No estoy seguro”.' },
      questions: [
        { key: 'neutro', title: '¿Ves un cable azul o blanco en la caja del interruptor?', options: [
          { v: 'si', t: 'Sí, veo uno', h: 'Probablemente tienes neutro.' },
          { v: 'no', t: 'No, solo veo cables de otro color', h: '' },
          { v: 'no_seguro', t: 'No estoy seguro', h: 'Te mostramos cómo reconocerlo. Puedes seguir sin responder.' }
        ] }
      ]
    },
    {
      n: 3, name: 'caja', eyebrow: 'Tu instalación',
      questions: [
        { key: 'caja', title: '¿Cuánto espacio hay en la caja del interruptor?', options: [
          { v: 'estandar', t: 'Estándar', h: 'Los cables llenan casi toda la caja.' },
          { v: 'profunda', t: 'Profunda', h: 'Queda espacio libre detrás del interruptor.' },
          { v: 'no_se', t: 'No sé', h: 'Elegiremos equipos que caben en una caja estándar.' }
        ] }
      ]
    },
    {
      n: 4, name: 'diferencial', eyebrow: 'Seguridad del tablero',
      questions: [
        { key: 'diferencial', title: '¿Tu tablero tiene protector diferencial de 30 mA?', help: 'Es el interruptor del tablero con un botón de prueba “T” o “Test”.', options: [
          { v: 'si', t: 'Sí, tiene', h: 'Veo el botón de prueba en el tablero.' },
          { v: 'no', t: 'No tiene', h: '' },
          { v: 'no_seguro', t: 'No estoy seguro', h: 'Te diremos cómo revisarlo con un técnico.' }
        ] }
      ]
    },
    {
      n: 5, name: 'wifi', eyebrow: 'Tu conexión',
      questions: [
        { key: 'wifi', title: '¿Cómo es tu Wi-Fi en esa zona de la casa?', options: [
          { v: 'buena', t: 'Buena señal', h: 'Videos y videollamadas andan bien ahí.' },
          { v: 'debil', t: 'Débil o inestable', h: 'Se corta o carga lento.' }
        ] }
      ]
    },
    {
      n: 6, name: 'ecosistema', eyebrow: 'Tu app',
      questions: [
        { key: 'ecosistema', title: '¿Qué app usas o prefieres para controlar tu casa?', options: [
          { v: 'google', t: 'Google Home', h: '' },
          { v: 'alexa', t: 'Alexa', h: '' },
          { v: 'apple', t: 'Apple Home', h: '' },
          { v: 'ninguno', t: 'Ninguna, quiero lo más simple', h: 'Usarás la app del fabricante.' }
        ] }
      ]
    }
  ];
  var TOTAL = STEPS.length;

  var LABELS = {
    objetivo: { luces: 'Luces', enchufes: 'Enchufes y electrodomésticos', porton: 'Portón o acceso', clima: 'Climatización' },
    vivienda: { propia: 'Propia', arriendo: 'Arriendo' },
    neutro: { si: 'Sí tengo', no: 'No tengo', no_seguro: 'No estoy seguro' },
    caja: { estandar: 'Estándar', profunda: 'Profunda', no_se: 'No sé' },
    diferencial: { si: 'Sí tengo', no: 'No tengo', no_seguro: 'No estoy seguro' },
    wifi: { buena: 'Buena señal', debil: 'Débil o inestable' },
    ecosistema: { google: 'Google Home', alexa: 'Alexa', apple: 'Apple Home', ninguno: 'App del fabricante' }
  };

  /* Kits por situación (portada) → respuesta que se preselecciona */
  var SITUACIONES = [
    { slug: 'sin-neutro', titulo: 'Sin cable neutro', texto: 'Relés y llaves que funcionan con dos cables en la caja.', kit: 'sin_neutro', preset: { neutro: 'no' } },
    { slug: 'arriendo', titulo: 'Arriendo, sin obra', texto: 'Enchufes, ampolletas y relés reversibles: sin tocar muros ni tablero.', kit: 'arriendo', preset: { vivienda: 'arriendo' } },
    { slug: 'wifi-debil', titulo: 'Wi-Fi débil', texto: 'Equipos Zigbee con hub que no dependen de tu router de 2,4 GHz.', kit: 'wifi_debil', preset: { wifi: 'debil' } },
    { slug: 'sin-nube', titulo: 'Sin depender de la nube', texto: 'Control local y botón físico: siguen funcionando sin internet.', kit: 'sin_nube', preset: {} }
  ];
  function situacionPorSlug(slug) {
    for (var i = 0; i < SITUACIONES.length; i++) if (SITUACIONES[i].slug === slug) return SITUACIONES[i];
    return null;
  }
  function situacionPorKit(kit) {
    for (var i = 0; i < SITUACIONES.length; i++) if (SITUACIONES[i].kit === kit) return SITUACIONES[i];
    return null;
  }

  /* =========================================================
     Iconos Lucide (trazo 1,5)
     ========================================================= */
  var ICONS = {
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'zap': '<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>',
    'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    'triangle-alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'info': '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
    'circle-alert': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    'external-link': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    'menu': '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
  };
  function icon(name, size) {
    var cls = 'icon' + (size ? ' icon--' + size : '');
    return '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONS[name] + '</svg>';
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /* =========================================================
     Componentes (solo clases existentes del DS)
     ========================================================= */
  function alertBox(tone, title, msg, iconName, extraAttrs) {
    return '<div class="alert alert--' + tone + '"' + (extraAttrs || '') + '>' + icon(iconName) +
      '<div class="alert__body"><p class="alert__title">' + title + '</p><p>' + msg + '</p></div></div>';
  }

  function kitPiece(p, headingTag) {
    var h = headingTag || 'h3';
    return '<article class="kit-piece">' +
      '<div class="kit-piece__head"><span class="kit-piece__icon">' + icon('zap') + '</span>' +
      '<div class="kit-piece__title"><' + h + ' class="t-h3">' + p.titulo + '</' + h + '>' +
      '<span class="chip t-label">' + icon('check', 16) + p.chip + '</span></div></div>' +
      (p.recomendado ? '<span class="badge t-caption">Recomendado</span>' : '') +
      '<hr class="divider">' +
      '<p class="t-label c-brand">Te sirve porque…</p>' +
      '<p class="t-body-sm c-secondary">' + p.razon + '</p>' +
      '<p class="t-caption c-secondary">Modelos de referencia</p>' +
      '<p class="t-data">' + p.modelos.join(' · ') + '</p>' +
      '</article>';
  }

  function option(type, name, value, title, help, checked) {
    var id = name + '-' + value;
    return '<label class="option option--' + (type === 'radio' ? 'radio' : 'check') + '" for="' + id + '">' +
      '<input type="' + type + '" id="' + id + '" name="' + name + '" value="' + value + '"' + (checked ? ' checked' : '') +
      (help ? ' aria-describedby="' + id + '-help"' : '') + '>' +
      '<span class="option__control" aria-hidden="true">' + (type === 'checkbox' ? icon('check', 16) : '') + '</span>' +
      '<span class="option__texts"><span class="option__title">' + title + '</span>' +
      (help ? '<span class="option__help" id="' + id + '-help">' + help + '</span>' : '') + '</span></label>';
  }

  function field(id, label, placeholder, help, type, autocomplete) {
    return '<div class="field" id="' + id + '-field">' +
      '<label class="field__label" for="' + id + '">' + label + '</label>' +
      '<input class="field__input" id="' + id + '" name="' + id + '" type="' + (type || 'text') + '" placeholder="' + placeholder + '"' +
      (autocomplete ? ' autocomplete="' + autocomplete + '"' : '') + ' aria-describedby="' + id + '-help">' +
      '<p class="field__help" id="' + id + '-help">' + help + '</p>' +
      '<p class="field__error" id="' + id + '-error" hidden>' + icon('circle-alert', 16) + '<span></span></p>' +
      '</div>';
  }
  function setFieldError(id, msg) {
    var wrap = document.getElementById(id + '-field');
    var input = document.getElementById(id);
    var err = document.getElementById(id + '-error');
    if (!wrap) return;
    if (msg) {
      wrap.classList.add('field--error');
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', id + '-error ' + id + '-help');
      err.querySelector('span').textContent = msg;
      err.hidden = false;
    } else {
      wrap.classList.remove('field--error');
      input.removeAttribute('aria-invalid');
      input.setAttribute('aria-describedby', id + '-help');
      err.hidden = true;
    }
  }

  function progress(step) {
    var segs = '';
    for (var i = 1; i <= TOTAL; i++) segs += '<span class="progress__seg' + (i <= step ? ' progress__seg--done' : '') + '"></span>';
    return '<div class="progress" role="progressbar" aria-label="Progreso del diagnóstico" aria-valuemin="0" aria-valuemax="' + TOTAL + '" aria-valuenow="' + step + '" aria-valuetext="Paso ' + step + ' de ' + TOTAL + '">' +
      '<p class="t-caption c-secondary" aria-hidden="true">Paso ' + step + ' de ' + TOTAL + '</p>' +
      '<div class="progress__track" aria-hidden="true">' + segs + '</div></div>';
  }

  /* Indicador del kit elegido desde la portada (Alert · Info) */
  function escenarioIndicator() {
    var s = situacionPorKit(state.escenario);
    if (!s) return '';
    return '<div class="stack-2">' +
      alertBox('info', 'Partiste desde el kit “' + s.titulo + '”',
        (Object.keys(s.preset).length ? 'Ya marcamos esa respuesta por ti. Puedes cambiarla cuando quieras.' : 'Lo tendremos en cuenta al armar tu kit.'), 'info') +
      '<button class="link-inline" type="button" data-action="clear-escenario">Quitar el kit elegido</button>' +
      '</div>';
  }

  /* =========================================================
     Motor de recomendación
     ========================================================= */
  /* [SUPUESTO A VALIDAR] Modelos de referencia: confirmar disponibilidad en Chile y compatibilidad
     con cada app con el técnico SEC asesor antes de producción. */
  function hubPiece(s, razonWifi) {
    var apple = s.ecosistema === 'apple';
    return {
      id: 'hub_zigbee', titulo: 'Hub Zigbee',
      chip: s.ecosistema === 'ninguno' ? 'Funciona con su propia app' : 'Funciona con ' + LABELS.ecosistema[s.ecosistema],
      razon: razonWifi
        ? 'Conecta tus equipos Zigbee sin depender del Wi-Fi 2,4 GHz de tu router. Funciona en tu casa aunque se corte internet.'
        : 'Los equipos Zigbee necesitan un hub para conectarse a tu app. Además siguen funcionando en tu casa aunque se corte internet.',
      modelos: apple ? ['Aqara Hub M2'] : ['Sonoff ZBBridge-P', 'Aqara Hub M2']
    };
  }

  function buildKit(s) {
    var zigbee = s.wifi === 'debil' || s.escenario === 'sin_nube' || s.ecosistema === 'apple';
    var chipCaja = s.caja === 'no_se' ? 'Cabe en una caja estándar' : 'Compatible con tu caja';
    var pieces = [], type;

    if (s.vivienda === 'arriendo') {
      type = 'arriendo_' + (zigbee ? 'zigbee' : 'wifi');
      pieces.push({
        id: 'enchufe', titulo: zigbee ? 'Enchufe inteligente Zigbee' : 'Enchufe inteligente Wi-Fi', chip: 'Sin obra eléctrica',
        razon: 'Se conecta a un enchufe que ya tienes: no tocas muros ni tablero y te lo llevas si te cambias.',
        modelos: zigbee ? ['Aqara Smart Plug', 'IKEA TRETAKT'] : ['TP-Link Tapo P100', 'Sonoff S60TPF']
      });
      pieces.push({
        id: 'ampolleta', titulo: zigbee ? 'Ampolleta inteligente Zigbee' : 'Ampolleta inteligente Wi-Fi', chip: 'Sin obra eléctrica',
        razon: 'Reemplaza la ampolleta actual (E27) y controlas la luz desde tu app, sin cambiar el interruptor.',
        modelos: zigbee ? ['Philips Hue White E27', 'IKEA TRÅDFRI E27'] : ['TP-Link Tapo L530E', 'Philips WiZ E27']
      });
      if (zigbee) pieces.push(hubPiece(s, s.wifi === 'debil'));
    } else if (s.neutro === 'si') {
      type = 'con_neutro_' + (zigbee ? 'zigbee' : 'wifi');
      pieces.push({
        id: 'rele_neutro', titulo: zigbee ? 'Relé con neutro Zigbee' : 'Relé con neutro Wi-Fi', chip: chipCaja,
        razon: 'Usa el neutro de tu caja para alimentarse de forma estable y sigue funcionando con tu interruptor de pared.' +
          (s.caja === 'no_se' ? ' Es compacto: cabe en una caja estándar.' : ''),
        modelos: zigbee ? ['Aqara T1 con neutro', 'Sonoff ZBMINIR2'] : ['Sonoff MINIR4', 'Shelly 1 Gen3']
      });
      if (zigbee) pieces.push(hubPiece(s, s.wifi === 'debil'));
    } else {
      // Propia sin neutro o "No estoy seguro": kit sin neutro (Zigbee, requiere hub siempre)
      type = 'sin_neutro_zigbee';
      pieces.push({
        id: 'rele_sin_neutro', titulo: 'Relé sin neutro Zigbee', chip: chipCaja,
        razon: (s.neutro === 'no_seguro' ? 'Como no estás seguro de tener neutro, elegimos uno que no lo necesita. ' : 'No necesita cable neutro. ') +
          'Cabe en una caja estándar (hasta 400 cm³) y sigue funcionando con tu interruptor de pared.',
        modelos: ['Sonoff ZBMINI-L2', 'Aqara T1 sin neutro']
      });
      pieces.push(hubPiece(s, s.wifi === 'debil'));
      pieces.push({
        id: 'capacitor', titulo: 'Capacitor para LED', chip: 'Va junto a la luminaria',
        razon: 'Evita que tus ampolletas LED parpadeen al usar un relé sin neutro. Se instala junto a la luminaria.',
        modelos: ['Capacitor de bypass Sonoff', 'Aqara']
      });
    }
    pieces[0].recomendado = true;
    return { type: type, pieces: pieces };
  }

  function isRisk(s) { return s.diferencial === 'no' || s.diferencial === 'no_seguro'; }

  function mlUrl(model) {
    var slug = model.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return 'https://listado.mercadolibre.cl/' + slug;
  }

  /* Paso que falta responder (para no saltar pasos) */
  function firstIncompleteStep() {
    for (var i = 0; i < STEPS.length; i++) {
      for (var j = 0; j < STEPS[i].questions.length; j++) {
        if (!state[STEPS[i].questions[j].key]) return STEPS[i].n;
      }
    }
    return null;
  }
  function firstIncompleteBefore(n) {
    var f = firstIncompleteStep();
    return f !== null && f < n ? f : null;
  }

  /* =========================================================
     Vistas
     ========================================================= */
  function step(n, t, d) {
    return '<li class="step"><span class="step__num t-data" aria-hidden="true">' + n + '</span>' +
      '<div class="step__texts"><h3 class="t-h3"><span class="visually-hidden">Paso ' + n + ': </span>' + t + '</h3>' +
      '<p class="t-body-sm c-secondary">' + d + '</p></div></li>';
  }

  var PREVIEW = { titulo: 'Relé sin neutro Zigbee', chip: 'Compatible con tu caja', recomendado: true,
    razon: 'Cabe en una caja estándar (hasta 400 cm³) y no necesita cable neutro. Sigue funcionando con tu interruptor de pared.',
    modelos: ['Sonoff ZBMINI-L2', 'Aqara T1 sin neutro'] };

  function viewHome() {
    return {
      title: 'Inicio', cta: true,
      html: '<div class="container page">' +
        '<section class="hero" aria-labelledby="hero-title">' +
          '<div class="hero__text">' +
            '<p class="t-caption eyebrow">Recomendador independiente · Chile</p>' +
            '<h1 id="hero-title" class="t-display">Domótica que sí funciona en tu casa.</h1>' +
            '<p class="t-body c-secondary">Te decimos qué interruptores, relés y enchufes inteligentes calzan con tu instalación —sin neutro, caja chica o Wi-Fi débil— y cuándo conviene llamar a un técnico SEC.</p>' +
            '<a class="btn btn--primary" href="#/diagnostico/paso-1" data-event="diagnostic_start" data-cta-location="hero">Revisa qué funciona en tu casa</a>' +
            '<p class="t-caption c-secondary">Gratis · 3 minutos · sin registrarte</p>' +
          '</div>' +
          '<div class="hero__preview" aria-label="Ejemplo de resultado" role="group">' +
            '<p class="t-label c-brand">Así se ve tu resultado</p>' + kitPiece(PREVIEW, 'p') +
          '</div>' +
        '</section>' +
        '<section class="stack-6" aria-labelledby="como-funciona">' +
          '<h2 id="como-funciona" class="t-h2 t-h1-lg">Cómo funciona</h2>' +
          '<ol class="steps">' +
            step('1', 'Cuéntanos qué tienes', '6 preguntas en lenguaje de casa. Si no sabes algo técnico, puedes elegir “No estoy seguro”.') +
            step('2', 'Recibe tu kit compatible', 'Cada equipo explica por qué te sirve, según tu caja y tu instalación.') +
            step('3', 'Instálalo o pide ayuda', 'Si vemos un riesgo eléctrico, primero te recomendamos un técnico SEC.') +
          '</ol>' +
        '</section>' +
        '<section class="stack-6" id="kits" aria-labelledby="kits-title" tabindex="-1">' +
          '<h2 id="kits-title" class="t-h2 t-h1-lg">Kits por situación</h2>' +
          '<ul class="cards">' + SITUACIONES.map(function (s) {
            return '<li class="card">' +
              '<p class="t-caption c-brand">KIT POR SITUACIÓN</p>' +
              '<h3 class="t-h3"><a class="card__link" href="#/kits/' + s.slug + '" data-event="diagnostic_start" data-cta-location="kit_card" data-kit-type="' + s.kit + '">' + s.titulo + '</a></h3>' +
              '<p class="t-body-sm c-secondary">' + s.texto + '</p>' +
              '<span class="card__cta t-label" aria-hidden="true">Ver kit' + icon('arrow-right', 16) + '</span>' +
            '</li>';
          }).join('') + '</ul>' +
        '</section>' +
        '<section class="panel panel--row" id="como-elegimos" aria-labelledby="indep-title" tabindex="-1">' +
          '<div class="stack-2">' +
            '<h2 id="indep-title" class="t-h3">Independientes y transparentes</h2>' +
            '<p class="t-body-sm c-secondary">No vendemos equipos. Recomendamos por compatibilidad con tu casa y te avisamos cuando un enlace sea de afiliado.</p>' +
          '</div>' +
          '<a class="btn btn--secondary" href="#/como-elegimos">Cómo elegimos</a>' +
        '</section>' +
      '</div>'
    };
  }

  function viewStep(n) {
    var st = STEPS[n - 1];
    var back = n === 1 ? '#/' : '#/diagnostico/paso-' + (n - 1);
    var backLabel = n === 1 ? 'Volver al inicio' : 'Paso anterior';
    var multi = st.questions.length > 1;

    var qs = st.questions.map(function (q, i) {
      var titleId = 'q-' + q.key;
      var heading = (i === 0 && !multi)
        ? '<h1 id="' + titleId + '" class="t-h2 t-h1-lg">' + q.title + '</h1>'
        : '<h2 id="' + titleId + '" class="t-h3">' + q.title + '</h2>';
      return '<fieldset class="stack-4" data-question="' + q.key + '">' +
        '<legend class="stack-2">' +
          (i === 0 && !multi ? '<span class="t-caption eyebrow legend__eyebrow">' + st.eyebrow + '</span>' : '') +
          heading +
          (q.help ? '<span class="t-body-sm c-secondary legend__eyebrow">' + q.help + '</span>' : '') +
        '</legend>' +
        (st.warning && i === 0 ? alertBox('warning', st.warning.title, st.warning.msg, 'triangle-alert') : '') +
        '<div class="options" role="radiogroup" aria-labelledby="' + titleId + '" aria-describedby="' + q.key + '-error" aria-required="true">' +
          q.options.map(function (o) { return option('radio', q.key, o.v, o.t, o.h, state[q.key] === o.v); }).join('') +
        '</div>' +
        '<p class="field__error" id="' + q.key + '-error" hidden>' + icon('circle-alert', 16) + '<span>Elige una opción para seguir.</span></p>' +
      '</fieldset>';
    }).join('');

    var guide = st.guide
      ? '<section class="guide" id="guia-neutro" aria-labelledby="guia-title"' + (state.neutro === 'no_seguro' ? '' : ' hidden') + '>' +
          '<h2 id="guia-title" class="t-label">Cómo reconocer el neutro</h2>' +
          '<div class="guide__photo" role="img" aria-label="Foto de referencia pendiente: caja abierta con cables">' + icon('image') +
            '<p class="t-caption c-secondary" aria-hidden="true">Foto de referencia: caja abierta con cables</p></div>' +
          '<div class="guide__swatches">' +
            '<span class="swatch t-label"><span class="swatch__dot swatch__dot--azul" aria-hidden="true"></span>Azul</span>' +
            '<span class="swatch t-label"><span class="swatch__dot swatch__dot--blanco" aria-hidden="true"></span>Blanco</span>' +
            '<span class="t-caption c-secondary">suele ser el neutro</span>' +
          '</div>' +
          '<p class="t-body-sm c-secondary">Si no lo ves claro, sigue igual: solo te recomendaremos equipos que funcionan sin neutro.</p>' +
          '<details><summary>Ver qué dice la norma (RIC N°10)</summary>' +
            '<p class="t-body-sm c-secondary">[CONTENIDO PENDIENTE] Resumen de la RIC N°10 validado por el técnico SEC asesor.</p>' +
          '</details>' +
        '</section>'
      : '';

    return {
      title: 'Diagnóstico · Paso ' + n + ' de ' + TOTAL,
      html: '<div class="container page page--form">' +
        '<a class="link-inline" href="' + back + '">' + icon('chevron-left', 20) + backLabel + '</a>' +
        progress(n) +
        escenarioIndicator() +
        '<form id="form-paso" class="stack-6" novalidate>' +
          (multi ? '<div class="stack-2"><p class="t-caption eyebrow">' + st.eyebrow + '</p><h1 class="t-h2 t-h1-lg">Cuéntanos qué quieres lograr</h1></div>' : '') +
          qs + guide +
          '<div class="actions">' +
            '<a class="btn btn--secondary" href="' + back + '">Atrás</a>' +
            '<button class="btn btn--primary" type="submit">' + (n === TOTAL ? 'Ver mi kit' : 'Continuar') + '</button>' +
          '</div>' +
        '</form>' +
      '</div>',
      mount: function (root) {
        var form = root.querySelector('#form-paso');
        var guideEl = root.querySelector('#guia-neutro');
        form.addEventListener('change', function (e) {
          var key = e.target.name;
          if (!key) return;
          state[key] = e.target.value;
          var err = root.querySelector('#' + key + '-error');
          if (err) err.hidden = true;
          if (guideEl && key === 'neutro') guideEl.hidden = state.neutro !== 'no_seguro';
        });
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var missing = st.questions.filter(function (q) { return !state[q.key]; });
          st.questions.forEach(function (q) { root.querySelector('#' + q.key + '-error').hidden = !!state[q.key]; });
          if (missing.length) {
            var first = root.querySelector('input[name="' + missing[0].key + '"]');
            if (first) first.focus();
            return;
          }
          var answers = {};
          st.questions.forEach(function (q) { answers['answer_' + q.key] = state[q.key]; });
          track('diagnostic_step_complete', Object.assign({ step_number: n, step_name: st.name, kit_scenario: state.escenario || 'ninguno' }, answers));
          if (n === TOTAL) {
            track('diagnostic_complete', { kit_scenario: state.escenario || 'ninguno' });
            location.hash = '#/resultado';
          } else {
            location.hash = '#/diagnostico/paso-' + (n + 1);
          }
        });
      }
    };
  }

  function viewResultado() {
    var s = state;
    var kit = buildKit(s);
    var risk = isRisk(s);
    var rows = [
      ['Quieres automatizar', LABELS.objetivo[s.objetivo]],
      ['Vivienda', LABELS.vivienda[s.vivienda]],
      ['Neutro', LABELS.neutro[s.neutro]],
      ['Caja', LABELS.caja[s.caja]],
      ['Diferencial 30 mA', risk ? '<span class="c-warning">' + LABELS.diferencial[s.diferencial] + '</span>' : LABELS.diferencial[s.diferencial]],
      ['Wi-Fi', LABELS.wifi[s.wifi]],
      ['App', LABELS.ecosistema[s.ecosistema]]
    ];
    var escenario = situacionPorKit(s.escenario);
    if (escenario) rows.push(['Kit elegido', escenario.titulo]);

    var seguridad = risk
      ? '<div class="sec-derivation">' +
          alertBox('warning', 'Primero, consulta a un técnico SEC',
            (s.diferencial === 'no'
              ? 'Nos contaste que tu tablero no tiene diferencial de 30 mA.'
              : 'No estás seguro de que tu tablero tenga diferencial de 30 mA.') +
            ' Antes de instalar cualquier equipo, un técnico debe revisarlo.', 'triangle-alert', ' role="note"') +
          '<a class="btn btn--primary" href="#/tecnico" data-event="sec_help_click" data-cta-location="risk_alert">Quiero ayuda de un técnico</a>' +
        '</div>'
      : '<div class="sec-derivation">' +
          alertBox('success', 'Tu tablero tiene protección diferencial', 'Nos contaste que tienes diferencial de 30 mA: es la base de seguridad para instalar equipos inteligentes.', 'circle-check') +
        '</div>';

    var alcance = (s.objetivo === 'porton' || s.objetivo === 'clima')
      ? alertBox('info', 'Por ahora el kit cubre luces y enchufes',
          'Pronto sumaremos ' + (s.objetivo === 'porton' ? 'portones y accesos' : 'climatización') + '. Mientras, este kit es tu mejor punto de partida y un técnico SEC puede orientarte.', 'info')
      : '';

    var compra = kit.pieces.map(function (p, i) {
      var model = p.modelos[0];
      return '<div class="stack-2">' +
        '<p class="t-label">' + p.titulo + '</p>' +
        '<p class="t-data c-secondary">' + esc(model) + '</p>' +
        '<a class="btn btn--secondary btn--block" href="' + mlUrl(model) + '" target="_blank" rel="sponsored noopener"' +
          ' data-affiliate="1" data-product-id="' + p.id + '" data-position="' + (i + 1) + '">' +
          'Ver referencia en Mercado Libre' + icon('external-link', 16) +
          '<span class="visually-hidden"> (se abre en otra pestaña)</span></a>' +
        '</div>';
    }).join('<hr class="divider">');

    return {
      title: 'Tu kit compatible',
      kitType: kit.type, risk: risk, items: kit.pieces.length,
      html: '<div class="container page">' +
        '<div class="result">' +
          '<div class="result__main">' +
            '<div class="stack-2"><p class="t-caption eyebrow">Tu resultado</p><h1 class="t-h1">Tu kit compatible</h1></div>' +
            seguridad + alcance +
            '<h2 class="t-h2">' + (risk ? 'Tu kit, para después de la revisión' : 'Tu kit') + '</h2>' +
            '<div class="kit-list">' + kit.pieces.map(function (p) { return kitPiece(p, 'h3'); }).join('') + '</div>' +
            '<section class="panel panel--md" aria-labelledby="compra-title">' +
              '<h2 id="compra-title" class="t-h3">¿Dónde lo compro?</h2>' +
              '<p class="t-body-sm c-secondary">Te llevamos a buscar el modelo de referencia en Mercado Libre. No vendemos equipos y el precio no cambia por venir desde Encaja.</p>' +
              compra +
              (risk ? '<p class="note t-caption">' + icon('info', 16) + '<span>Compra después de que un técnico SEC revise tu tablero.</span></p>' : '') +
            '</section>' +
            (risk ? '' :
              '<section class="panel panel--md" aria-labelledby="instalar-title">' +
                '<h2 id="instalar-title" class="t-h3">¿Prefieres que lo instale un técnico?</h2>' +
                '<p class="t-body-sm c-secondary">Un técnico SEC del piloto puede instalar tu kit. Encaja no te cobra por el contacto.</p>' +
                '<a class="btn btn--secondary" href="#/tecnico" data-event="sec_help_click" data-cta-location="install_help">Pedir un técnico SEC</a>' +
              '</section>') +
          '</div>' +
          '<aside class="result__aside" aria-label="Resumen de tu diagnóstico">' +
            '<section class="summary" aria-labelledby="resumen-title">' +
              '<h2 id="resumen-title" class="t-h3">Lo que nos contaste</h2>' +
              '<dl>' + rows.map(function (r) { return '<div class="summary__row"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>' +
              '<a class="link-inline" href="#/diagnostico/paso-1">Editar respuestas</a>' +
            '</section>' +
            '<section class="panel panel--brand t-body-sm" aria-labelledby="confianza-title">' +
              '<h2 id="confianza-title" class="t-label c-brand">Cómo armamos tu kit</h2>' +
              '<p>Usamos reglas de compatibilidad basadas en la RIC N°10, revisadas por un técnico SEC asesor. Orientamos, no certificamos tu instalación.</p>' +
            '</section>' +
          '</aside>' +
        '</div>' +
      '</div>',
      mount: function (root) {
        track('kit_view', { kit_type: kit.type, kit_items: kit.pieces.length, kit_scenario: s.escenario || 'ninguno', housing: s.vivienda, ecosystem: s.ecosistema });
        track(risk ? 'sec_derivation_shown' : 'safety_ok_shown', { risk_reason: risk ? 'diferencial_' + s.diferencial : 'none' });
        root.querySelectorAll('[data-affiliate]').forEach(function (a) {
          a.addEventListener('click', function () {
            track('affiliate_click', {
              kit_type: kit.type,
              product_id: a.getAttribute('data-product-id'),
              position: Number(a.getAttribute('data-position')),
              merchant: 'mercado_libre',
              link_type: 'busqueda_referencia',
              risk_shown: risk
            });
          });
        });
      }
    };
  }

  /* Piloto: comunas con técnicos SEC disponibles. [SUPUESTO A VALIDAR] lista provisoria. */
  var COMUNAS_PILOTO = ['nunoa', 'providencia', 'las condes', 'santiago', 'la reina', 'macul', 'vitacura', 'san miguel'];
  function normaliza(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }

  function viewTecnico() {
    return {
      title: 'Pide ayuda a un técnico SEC',
      html: '<div class="container page page--form">' +
        '<a class="link-inline" href="' + (firstIncompleteStep() === null ? '#/resultado' : '#/') + '">' + icon('chevron-left', 20) +
          (firstIncompleteStep() === null ? 'Volver a mi kit' : 'Volver al inicio') + '</a>' +
        '<div class="stack-2">' +
          '<p class="t-caption eyebrow">Piloto · Técnicos SEC</p>' +
          '<h1 class="t-h1">Pide ayuda a un técnico SEC</h1>' +
          '<p class="t-body c-secondary">Un técnico certificado revisa tu instalación y te ayuda a instalar el kit. Encaja no te cobra por este contacto.</p>' +
        '</div>' +
        '<form id="form-tecnico" class="stack-6" novalidate>' +
          '<div class="verifier">' +
            field('comuna', 'Tu comuna', 'Ej: Ñuñoa', 'Solo la usamos para buscar técnicos cerca de ti.', 'text', 'address-level2') +
            '<button class="btn btn--secondary btn--block" type="button" id="verificar">Verificar cobertura</button>' +
            '<div id="cobertura" aria-live="polite"></div>' +
          '</div>' +
          '<fieldset class="options">' +
            '<legend class="t-h3">¿Cuándo te acomoda que te contacten?</legend>' +
            '<div class="options" role="radiogroup" aria-label="Horario de contacto">' +
              option('radio', 'ventana', 'manana', 'Mañana', 'De 9:00 a 13:00 h', state.ventana === 'manana') +
              option('radio', 'ventana', 'tarde', 'Tarde', 'De 14:00 a 19:00 h', state.ventana === 'tarde') +
            '</div>' +
          '</fieldset>' +
          field('contacto', 'Correo o teléfono', 'Ej: +56 9 ···· ····', 'Lo usará solo el técnico para coordinar la visita.', 'text', 'email') +
          '<div class="stack-2">' +
            option('checkbox', 'consentimiento-tecnico', 'si', 'Acepto compartir mi diagnóstico, mi kit y mi contacto con el técnico', 'Solo para esta solicitud. Puedes pedir que borremos tus datos.', false) +
            '<p class="field__error" id="consentimiento-tecnico-error" hidden>' + icon('circle-alert', 16) + '<span>Necesitamos tu consentimiento para enviar la solicitud.</span></p>' +
          '</div>' +
          '<button class="btn btn--primary btn--block" type="submit">Enviar solicitud</button>' +
          '<div id="tecnico-status" aria-live="polite"></div>' +
          '<p class="note t-caption">' + icon('info', 16) + '<span>Te contactan dentro de 24 h hábiles. El técnico responde por la instalación.</span></p>' +
        '</form>' +
      '</div>',
      mount: function (root) {
        var form = root.querySelector('#form-tecnico');
        var out = root.querySelector('#cobertura');
        var cobertura = null;
        function verificar() {
          var v = form.querySelector('#comuna').value;
          if (!v.trim()) { setFieldError('comuna', 'Escribe tu comuna para verificar.'); cobertura = null; out.innerHTML = ''; return false; }
          setFieldError('comuna', null);
          cobertura = COMUNAS_PILOTO.indexOf(normaliza(v)) !== -1;
          out.innerHTML = cobertura
            ? '<div class="verifier__result verifier__result--ok">' + icon('circle-check', 20) + '<p>Hay técnicos SEC del piloto en tu comuna. Te contactan en 24 h hábiles.</p></div>'
            : '<div class="verifier__result verifier__result--no">' + icon('info', 20) + '<p>Aún no tenemos técnicos del piloto en tu comuna. Déjanos tu contacto y te avisamos cuando lleguemos.</p></div>';
          track('coverage_check', { coverage: cobertura ? 'con_cobertura' : 'sin_cobertura' });
          return true;
        }
        root.querySelector('#verificar').addEventListener('click', verificar);
        form.addEventListener('change', function (e) { if (e.target.name === 'ventana') state.ventana = e.target.value; });
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var ok = verificar();
          var contacto = form.querySelector('#contacto').value.trim();
          var esCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacto);
          var esFono = /^\+?[\d\s]{8,15}$/.test(contacto);
          if (!contacto) { setFieldError('contacto', 'Escribe un correo o teléfono para que el técnico te contacte.'); ok = false; }
          else if (!esCorreo && !esFono) { setFieldError('contacto', 'Revisa el dato: usa un correo (nombre@correo.cl) o un teléfono (+56 9 …).'); ok = false; }
          else setFieldError('contacto', null);
          var consent = form.querySelector('#consentimiento-tecnico-si');
          form.querySelector('#consentimiento-tecnico-error').hidden = consent.checked;
          if (!consent.checked) ok = false;
          if (!ok) { (form.querySelector('[aria-invalid="true"]') || consent).focus(); return; }
          // Zero PII: comuna, correo y teléfono NO entran al dataLayer.
          var completo = firstIncompleteStep() === null;
          track('generate_lead', {
            lead_source: 'piloto',
            coverage: cobertura ? 'con_cobertura' : 'sin_cobertura',
            contact_window: state.ventana,
            kit_type: completo ? buildKit(state).type : 'sin_diagnostico',
            risk_shown: completo ? isRisk(state) : false
          });
          root.querySelector('#tecnico-status').innerHTML = alertBox('success', 'Solicitud enviada', cobertura
            ? 'Un técnico SEC del piloto te contactará dentro de 24 h hábiles.'
            : 'Te avisaremos cuando tengamos técnicos en tu comuna.', 'circle-check');
          form.querySelector('button[type="submit"]').disabled = true;
        });
      }
    };
  }

  /* =========================================================
     Router
     ========================================================= */
  var HOME_ANCHORS = {
    '/kits': { anchor: 'kits', title: 'Kits por situación' },
    '/guias': { anchor: 'kits', title: 'Guías' },
    '/como-elegimos': { anchor: 'como-elegimos', title: 'Cómo elegimos' }
  };

  /* Devuelve { key, path, view?, anchor?, redirect? } */
  function resolve(path) {
    var m;
    if ((m = path.match(/^\/kits\/([a-z-]+)$/))) {
      var s = situacionPorSlug(m[1]);
      if (!s) return { redirect: '#/kits' };
      state.escenario = s.kit;
      Object.keys(s.preset).forEach(function (k) { state[k] = s.preset[k]; });
      track('kit_scenario_selected', { kit_scenario: s.kit });
      return { redirect: '#/diagnostico/paso-1' };
    }
    if ((m = path.match(/^\/diagnostico\/paso-(\d)$/))) {
      var n = Number(m[1]);
      if (n < 1 || n > TOTAL) return { redirect: '#/diagnostico/paso-1' };
      var prev = firstIncompleteBefore(n);
      if (prev) return { redirect: '#/diagnostico/paso-' + prev };
      return { key: path, path: path, view: viewStep(n) };
    }
    if (path === '/diagnostico') return { redirect: '#/diagnostico/paso-1' };
    if (path === '/resultado') {
      var f = firstIncompleteStep();
      if (f) return { redirect: '#/diagnostico/paso-' + f };
      return { key: path, path: path, view: viewResultado() };
    }
    if (path === '/tecnico') return { key: path, path: path, view: viewTecnico() };
    if (HOME_ANCHORS[path]) return { key: 'home', path: path, view: viewHome(), anchor: HOME_ANCHORS[path].anchor, title: HOME_ANCHORS[path].title };
    return { key: 'home', path: '/', view: viewHome() };
  }

  var main = document.getElementById('contenido');
  var ctaBar = document.getElementById('cta-bar');
  var announcer = document.getElementById('route-announcer');
  var lastKey = null;
  var firstRender = true;

  function currentPath() {
    var h = location.hash.replace(/^#/, '');
    return h ? h : '/';
  }

  function render() {
    var r = resolve(currentPath());
    if (r.redirect) { location.replace(r.redirect); return; }

    var view = r.view;
    var title = r.title || view.title;
    var sameView = lastKey === r.key && r.key === 'home';

    // La vista virtual se registra antes que los eventos que dispara la propia vista (kit_view, etc.)
    track('virtual_page_view', { page_path: r.path, page_title: title });
    if (!sameView) {
      main.innerHTML = view.html;
      if (view.mount) view.mount(main);
    }
    lastKey = r.key;

    document.title = title === 'Inicio' ? 'Encaja · Domótica que sí funciona en tu casa' : title + ' · Encaja';
    ctaBar.hidden = !view.cta;
    document.body.classList.toggle('has-cta-bar', !!view.cta);
    closeMenu();

    if (r.anchor) {
      var target = document.getElementById(r.anchor);
      if (target) { target.scrollIntoView({ block: 'start' }); target.focus({ preventScroll: true }); }
    } else {
      window.scrollTo(0, 0);
      if (!sameView && !firstRender) main.focus({ preventScroll: true });
    }
    firstRender = false;
    announcer.textContent = title;
  }

  /* ---------- Menú móvil ---------- */
  var menuBtn = document.querySelector('.header__menu-btn');
  var menu = document.getElementById('menu-movil');
  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Abrir menú');
    menuBtn.innerHTML = icon('menu');
  }
  menuBtn.addEventListener('click', function () {
    var open = menu.hidden;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menuBtn.innerHTML = icon(open ? 'x' : 'menu');
    if (open) { var first = menu.querySelector('a'); if (first) first.focus(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) { closeMenu(); menuBtn.focus(); }
  });

  /* ---------- Eventos delegados ---------- */
  document.addEventListener('click', function (e) {
    var clear = e.target.closest('[data-action="clear-escenario"]');
    if (clear) {
      var s = situacionPorKit(state.escenario);
      if (s) Object.keys(s.preset).forEach(function (k) { if (state[k] === s.preset[k]) state[k] = null; });
      track('kit_scenario_cleared', { kit_scenario: state.escenario });
      state.escenario = null;
      lastKey = null;
      var r = resolve(currentPath());
      if (r.redirect) { location.replace(r.redirect); return; }
      main.innerHTML = r.view.html;
      if (r.view.mount) r.view.mount(main);
      var h1 = main.querySelector('h1');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus(); }
      return;
    }
    var el = e.target.closest('[data-event]');
    if (!el) return;
    var params = {};
    if (el.dataset.ctaLocation) params.cta_location = el.dataset.ctaLocation;
    if (el.dataset.kitType) params.kit_type = el.dataset.kitType;
    track(el.dataset.event, params);
  });

  window.addEventListener('hashchange', render);
  render();
})();
