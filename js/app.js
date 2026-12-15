/* =========================================================
   Encaja · MVP · SPA con hash routing
   Vistas (Figma página "1 · MVP"):
     #/                     01 Portada
     #/diagnostico/paso-2   02 Diagnóstico · ¿Tienes neutro?
     #/resultado            03 Resultado con aviso SEC + "¿Dónde lo compro?"
     #/tecnico              04 Pedir ayuda a un técnico SEC (piloto manual)
   Analítica: dataLayer (GTM). Zero PII: correos/teléfonos/comunas nunca entran al dataLayer.
   ========================================================= */
(function () {
  'use strict';

  window.dataLayer = window.dataLayer || [];
  function track(event, params) {
    window.dataLayer.push(Object.assign({ event: event }, params || {}));
  }

  /* ---------- Estado (solo en memoria) ---------- */
  var state = {
    neutro: 'no_seguro', // valor del diseño: "No estoy seguro" seleccionado
    ventana: 'manana'
  };
  var NEUTRO_LABEL = { si: 'Sí, veo uno', no: 'No, solo otro color', no_seguro: 'No estoy seguro' };

  /* ---------- Iconos Lucide (trazo 1,5) ---------- */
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
    'menu': '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
  };
  function icon(name, size) {
    var cls = 'icon' + (size ? ' icon--' + size : '');
    return '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONS[name] + '</svg>';
  }

  /* ---------- Componentes ---------- */
  function alertBox(tone, title, msg, iconName, extraAttrs) {
    return '<div class="alert alert--' + tone + '"' + (extraAttrs || '') + '>' + icon(iconName) +
      '<div class="alert__body"><p class="alert__title">' + title + '</p><p>' + msg + '</p></div></div>';
  }

  function kitPiece(p, headingTag) {
    var h = headingTag || 'h3';
    return '<article class="kit-piece">' +
      '<div class="kit-piece__head"><span class="kit-piece__icon">' + icon('zap') + '</span>' +
      '<div class="kit-piece__title"><' + h + ' class="t-h3">' + p.titulo + '</' + h + '>' +
      '<span class="chip t-label">' + icon('check', 16) + 'Compatible con tu caja</span></div></div>' +
      (p.recomendado ? '<span class="badge t-caption">Recomendado</span>' : '') +
      '<hr class="divider">' +
      '<p class="t-label c-brand">Te sirve porque…</p>' +
      '<p class="t-body-sm c-secondary">' + p.razon + '</p>' +
      '<p class="t-caption c-secondary">Modelos de referencia</p>' +
      '<p class="t-data">' + p.modelos + '</p>' +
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

  var KIT = [
    { titulo: 'Relé sin neutro Zigbee', recomendado: true,
      razon: 'Cabe en una caja estándar (hasta 400 cm³) y no necesita cable neutro. Sigue funcionando con tu interruptor de pared.',
      modelos: 'Sonoff ZBMINI-L2 · Aqara T1 sin neutro' },
    { titulo: 'Hub Zigbee',
      razon: 'Conecta tus equipos Zigbee sin depender del Wi-Fi 2,4 GHz de tu router. Funciona en tu casa aunque se corte internet.',
      modelos: 'Sonoff ZBBridge-P · Aqara Hub M2' },
    { titulo: 'Capacitor para LED',
      razon: 'Evita que tus ampolletas LED parpadeen al usar un relé sin neutro. Se instala junto a la luminaria.',
      modelos: 'Capacitor de bypass Sonoff · Aqara' }
  ];

  var SITUACIONES = [
    { titulo: 'Sin cable neutro', texto: 'Relés y llaves que funcionan con dos cables en la caja.', kit: 'sin_neutro' },
    { titulo: 'Arriendo, sin obra', texto: 'Enchufes, ampolletas y relés reversibles: sin tocar muros ni tablero.', kit: 'arriendo' },
    { titulo: 'Wi-Fi débil', texto: 'Equipos Zigbee con hub que no dependen de tu router de 2,4 GHz.', kit: 'wifi_debil' },
    { titulo: 'Sin depender de la nube', texto: 'Control local y botón físico: siguen funcionando sin internet.', kit: 'sin_nube' }
  ];

  /* ---------- Vistas ---------- */
  var views = {};

  views.home = {
    path: '/', title: 'Inicio', cta: true,
    render: function () {
      return '<div class="container page">' +
        '<section class="hero" aria-labelledby="hero-title">' +
          '<div class="hero__text">' +
            '<p class="t-caption eyebrow">Recomendador independiente · Chile</p>' +
            '<h1 id="hero-title" class="t-display">Domótica que sí funciona en tu casa.</h1>' +
            '<p class="t-body c-secondary">Te decimos qué interruptores, relés y enchufes inteligentes calzan con tu instalación —sin neutro, caja chica o Wi-Fi débil— y cuándo conviene llamar a un técnico SEC.</p>' +
            '<a class="btn btn--primary" href="#/diagnostico/paso-2" data-event="diagnostic_start" data-cta-location="hero">Revisa qué funciona en tu casa</a>' +
            '<p class="t-caption c-secondary">Gratis · 3 minutos · sin registrarte</p>' +
          '</div>' +
          '<div class="hero__preview" aria-label="Ejemplo de resultado" role="group">' +
            '<p class="t-label c-brand">Así se ve tu resultado</p>' + kitPiece(KIT[0], 'p') +
          '</div>' +
        '</section>' +
        '<section class="stack-6" aria-labelledby="como-funciona">' +
          '<h2 id="como-funciona" class="t-h2 t-h1-lg">Cómo funciona</h2>' +
          '<ol class="steps">' +
            step('1', 'Cuéntanos qué tienes', '6 preguntas en lenguaje de casa. Si no sabes una, puedes saltarla.') +
            step('2', 'Recibe tu kit compatible', 'Cada equipo explica por qué te sirve, según tu caja y tu instalación.') +
            step('3', 'Instálalo o pide ayuda', 'Si vemos un riesgo eléctrico, primero te recomendamos un técnico SEC.') +
          '</ol>' +
        '</section>' +
        '<section class="stack-6" id="kits" aria-labelledby="kits-title" tabindex="-1">' +
          '<h2 id="kits-title" class="t-h2 t-h1-lg">Kits por situación</h2>' +
          '<ul class="cards">' + SITUACIONES.map(function (s) {
            return '<li class="card">' +
              '<p class="t-caption c-brand">KIT POR SITUACIÓN</p>' +
              '<h3 class="t-h3"><a class="card__link" href="#/diagnostico/paso-2" data-event="diagnostic_start" data-cta-location="kit_card" data-kit-type="' + s.kit + '">' + s.titulo + '</a></h3>' +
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
      '</div>';
    }
  };
  function step(n, t, d) {
    return '<li class="step"><span class="step__num t-data" aria-hidden="true">' + n + '</span>' +
      '<div class="step__texts"><h3 class="t-h3"><span class="visually-hidden">Paso ' + n + ': </span>' + t + '</h3>' +
      '<p class="t-body-sm c-secondary">' + d + '</p></div></li>';
  }

  views.diagnostico = {
    path: '/diagnostico/paso-2', title: 'Diagnóstico · Paso 2 de 6',
    render: function () {
      var done = 2, total = 6, segs = '';
      for (var i = 1; i <= total; i++) segs += '<span class="progress__seg' + (i <= done ? ' progress__seg--done' : '') + '"></span>';
      return '<div class="container page page--form">' +
        '<a class="link-inline" href="#/" aria-label="Paso anterior (volver al paso 1)">' + icon('chevron-left', 20) + 'Paso anterior</a>' +
        '<div class="progress" role="progressbar" aria-label="Progreso del diagnóstico" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '" aria-valuetext="Paso ' + done + ' de ' + total + '">' +
          '<p class="t-caption c-secondary" aria-hidden="true">Paso ' + done + ' de ' + total + '</p>' +
          '<div class="progress__track" aria-hidden="true">' + segs + '</div>' +
        '</div>' +
        '<form id="form-neutro" class="stack-6" novalidate>' +
          '<fieldset class="stack-6">' +
            '<legend class="stack-2">' +
              '<span class="t-caption eyebrow legend__eyebrow">Tu instalación</span>' +
              '<h1 class="t-h2 t-h1-lg">¿Ves un cable azul o blanco en la caja del interruptor?</h1>' +
            '</legend>' +
            alertBox('warning', 'Antes de mirar, corta la luz', 'Baja el automático de ese circuito. Si no te sientes seguro abriendo la caja, elige “No estoy seguro”.', 'triangle-alert') +
            '<div class="options" role="radiogroup" aria-label="¿Ves un cable azul o blanco?">' +
              option('radio', 'neutro', 'si', 'Sí, veo uno', 'Probablemente tienes neutro.', state.neutro === 'si') +
              option('radio', 'neutro', 'no', 'No, solo veo cables de otro color', '', state.neutro === 'no') +
              option('radio', 'neutro', 'no_seguro', 'No estoy seguro', 'Te mostramos cómo reconocerlo. Puedes seguir sin responder.', state.neutro === 'no_seguro') +
            '</div>' +
          '</fieldset>' +
          '<section class="guide" id="guia-neutro" aria-labelledby="guia-title"' + (state.neutro === 'no_seguro' ? '' : ' hidden') + '>' +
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
          '</section>' +
          '<div class="actions">' +
            '<a class="btn btn--secondary" href="#/">Atrás</a>' +
            '<button class="btn btn--primary" type="submit">Continuar</button>' +
          '</div>' +
        '</form>' +
      '</div>';
    },
    mount: function (root) {
      var form = root.querySelector('#form-neutro');
      var guide = root.querySelector('#guia-neutro');
      form.addEventListener('change', function (e) {
        if (e.target.name !== 'neutro') return;
        state.neutro = e.target.value;
        guide.hidden = state.neutro !== 'no_seguro';
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        track('diagnostic_step_complete', { step_name: 'neutro', step_number: 2, answer_type: state.neutro });
        location.hash = '#/resultado';
      });
    }
  };

  views.resultado = {
    path: '/resultado', title: 'Tu kit compatible',
    render: function () {
      var rows = [
        ['Vivienda', 'Propietario'],
        ['Neutro', NEUTRO_LABEL[state.neutro]],
        ['Caja', 'Estándar (≤ 400 cm³)'],
        ['Diferencial 30 mA', '<span class="c-warning">No tengo</span>'],
        ['Wi-Fi 2,4 GHz', 'Inestable'],
        ['Quieres automatizar', 'Luces del living']
      ];
      return '<div class="container page">' +
        '<div class="result">' +
          '<div class="result__main">' +
            '<div class="stack-2"><p class="t-caption eyebrow">Tu resultado</p><h1 class="t-h1">Tu kit compatible</h1></div>' +
            '<div class="sec-derivation">' +
              alertBox('warning', 'Primero, consulta a un técnico SEC', 'Nos contaste que tu tablero no tiene diferencial de 30 mA. Antes de instalar cualquier equipo, un técnico debe revisarlo.', 'triangle-alert', ' role="note"') +
              '<a class="btn btn--primary" href="#/tecnico" data-event="sec_help_click">Quiero ayuda de un técnico</a>' +
            '</div>' +
            '<h2 class="t-h2">Tu kit, para después de la revisión</h2>' +
            '<div class="kit-list">' + KIT.map(function (p) { return kitPiece(p, 'h3'); }).join('') + '</div>' +
            '<section class="panel panel--md" aria-labelledby="compra-title">' +
              '<h2 id="compra-title" class="t-h3">¿Dónde lo compro?</h2>' +
              alertBox('info', 'La compra estará disponible pronto', 'Estamos sumando tiendas. Si quieres, te enviamos este kit con enlaces cuando existan.', 'info') +
              '<form id="form-aviso" class="stack-4" novalidate>' +
                field('correo-kit', 'Tu correo', 'Ej: nombre@correo.cl', 'Solo para enviarte este kit. Nada de publicidad.', 'email', 'email') +
                option('checkbox', 'consentimiento-kit', 'si', 'Acepto recibir mi kit por correo', '', false) +
                '<p class="field__error" id="consentimiento-kit-error" hidden>' + icon('circle-alert', 16) + '<span>Marca la casilla para que podamos enviarte el kit.</span></p>' +
                '<button class="btn btn--secondary" type="submit">Avísame</button>' +
                '<div id="aviso-status" aria-live="polite"></div>' +
              '</form>' +
            '</section>' +
          '</div>' +
          '<aside class="result__aside" aria-label="Resumen de tu diagnóstico">' +
            '<section class="summary" aria-labelledby="resumen-title">' +
              '<h2 id="resumen-title" class="t-h3">Lo que nos contaste</h2>' +
              '<dl>' + rows.map(function (r) { return '<div class="summary__row"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>' +
              '<a class="link-inline" href="#/diagnostico/paso-2">Editar respuestas</a>' +
            '</section>' +
            '<section class="panel panel--brand t-body-sm" aria-labelledby="confianza-title">' +
              '<h2 id="confianza-title" class="t-label c-brand">Cómo armamos tu kit</h2>' +
              '<p>Usamos reglas de compatibilidad basadas en la RIC N°10, revisadas por un técnico SEC asesor. Orientamos, no certificamos tu instalación.</p>' +
            '</section>' +
          '</aside>' +
        '</div>' +
      '</div>';
    },
    mount: function (root) {
      track('kit_view', { kit_type: 'sin_neutro_zigbee', kit_items: KIT.length });
      track('sec_derivation_shown', { risk_reason: 'sin_diferencial_30ma' });
      var form = root.querySelector('#form-aviso');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var email = form.querySelector('#correo-kit');
        var consent = form.querySelector('#consentimiento-kit-si');
        var consentErr = form.querySelector('#consentimiento-kit-error');
        var ok = true;
        if (!email.value.trim()) { setFieldError('correo-kit', 'Escribe tu correo para enviarte el kit.'); ok = false; }
        else if (!email.checkValidity()) { setFieldError('correo-kit', 'Revisa el correo: falta algo, como la @.'); ok = false; }
        else setFieldError('correo-kit', null);
        consentErr.hidden = consent.checked;
        if (!consent.checked) ok = false;
        if (!ok) { (form.querySelector('[aria-invalid="true"]') || consent).focus(); return; }
        // Zero PII: el correo NO se envía al dataLayer.
        track('purchase_intent', { kit_type: 'sin_neutro_zigbee', method: 'email_waitlist' });
        form.querySelector('#aviso-status').innerHTML = alertBox('success', 'Listo, te avisaremos', 'Te enviaremos este kit con enlaces cuando existan tiendas disponibles.', 'circle-check');
        form.querySelector('button[type="submit"]').disabled = true;
      });
    }
  };

  /* Piloto: comunas con técnicos SEC disponibles. [SUPUESTO A VALIDAR] lista provisoria. */
  var COMUNAS_PILOTO = ['nunoa', 'providencia', 'las condes', 'santiago', 'la reina', 'macul', 'vitacura', 'san miguel'];
  function normaliza(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }

  views.tecnico = {
    path: '/tecnico', title: 'Pide ayuda a un técnico SEC',
    render: function () {
      return '<div class="container page page--form">' +
        '<a class="link-inline" href="#/resultado">' + icon('chevron-left', 20) + 'Volver a mi kit</a>' +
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
      '</div>';
    },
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
        track('generate_lead', { lead_source: 'piloto', coverage: cobertura ? 'con_cobertura' : 'sin_cobertura', contact_window: state.ventana });
        root.querySelector('#tecnico-status').innerHTML = alertBox('success', 'Solicitud enviada', cobertura
          ? 'Un técnico SEC del piloto te contactará dentro de 24 h hábiles.'
          : 'Te avisaremos cuando tengamos técnicos en tu comuna.', 'circle-check');
        form.querySelector('button[type="submit"]').disabled = true;
      });
    }
  };

  /* ---------- Router ---------- */
  var ROUTES = {
    '/': { view: 'home' },
    '/kits': { view: 'home', anchor: 'kits', title: 'Kits por situación' },
    '/guias': { view: 'home', anchor: 'kits', title: 'Guías' },
    '/como-elegimos': { view: 'home', anchor: 'como-elegimos', title: 'Cómo elegimos' },
    '/diagnostico/paso-2': { view: 'diagnostico' },
    '/resultado': { view: 'resultado' },
    '/tecnico': { view: 'tecnico' }
  };

  var main = document.getElementById('contenido');
  var ctaBar = document.getElementById('cta-bar');
  var announcer = document.getElementById('route-announcer');
  var lastPath = null;

  function currentPath() {
    var h = location.hash.replace(/^#/, '');
    return h ? h : '/';
  }

  function render() {
    var path = currentPath();
    var route = ROUTES[path] || ROUTES['/'];
    var view = views[route.view];
    var sameView = lastPath && (ROUTES[lastPath] || ROUTES['/']).view === route.view;
    var title = route.title || view.title;
    // La vista virtual se registra antes que los eventos que dispara la propia vista (kit_view, etc.)
    track('virtual_page_view', { page_path: ROUTES[path] ? path : '/', page_title: title });
    if (!sameView) {
      main.innerHTML = view.render();
      if (view.mount) view.mount(main);
    }
    lastPath = path;

    document.title = title === 'Inicio' ? 'Encaja · Domótica que sí funciona en tu casa' : title + ' · Encaja';
    ctaBar.hidden = !view.cta;
    document.body.classList.toggle('has-cta-bar', !!view.cta);
    closeMenu();

    if (route.anchor) {
      var target = document.getElementById(route.anchor);
      if (target) { target.scrollIntoView({ block: 'start' }); target.focus({ preventScroll: true }); }
    } else {
      window.scrollTo(0, 0);
      if (!sameView && lastRendered) main.focus({ preventScroll: true });
    }
    lastRendered = true;
    announcer.textContent = title;
  }
  var lastRendered = false;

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

  /* ---------- Eventos delegados (CTA) ---------- */
  document.addEventListener('click', function (e) {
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
