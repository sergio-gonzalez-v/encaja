/* =========================================================
   Encaja · SPA con hash routing · Arquitectura v2 (Figma página 5)
   Etapas: MVP (por defecto) · PMV (?etapa=pmv) · Full (?etapa=full).
   PMV y Full se muestran como vista previa con datos de ejemplo.
   Analítica: dataLayer (GTM). Zero PII: correo, teléfono, comuna y licencia
   nunca entran al dataLayer.
   ========================================================= */
(function () {
  'use strict';

  var C = window.ENCAJA_CONTENT;

  /* =========================================================
     Configuración
     ========================================================= */
  var CONFIG = {
    // Endpoint que recibe los formularios (POST JSON). Mientras sea null,
    // nada sale del navegador y cada confirmación lo dice.
    formEndpoint: null
  };

  var STAGES = { mvp: 1, pmv: 2, full: 3 };
  var STAGE_LABEL = { pmv: 'Etapa 2 · PMV', full: 'Etapa 3 · Full' };
  var STAGE = (function () {
    var p = new URLSearchParams(location.search).get('etapa');
    var stored = null;
    try { stored = sessionStorage.getItem('encaja.etapa'); } catch (e) { /* sin storage */ }
    var v = (p || stored || 'mvp').toLowerCase();
    if (!STAGES[v]) v = 'mvp';
    try { sessionStorage.setItem('encaja.etapa', v); } catch (e) { /* sin storage */ }
    return v;
  })();
  function atLeast(stage) { return STAGES[STAGE] >= STAGES[stage]; }

  /* MVP publicado: sin servicio de técnicos ni técnico asesor (decisión 17-dic-2026).
     Se mantiene el consejo de seguridad genérico: consultar a un electricista autorizado SEC. */
  var MVP = !atLeast('pmv');
  var TEC_SEC = MVP ? 'un electricista autorizado SEC' : 'un técnico SEC';
  var RIC_PENDIENTE = '[CONTENIDO PENDIENTE] Resumen de la RIC N°10' + (MVP ? '.' : ' validado por el técnico SEC asesor.');
  if (MVP) {
    C.SOLUCIONES[0].alerta.texto = 'Los relés e interruptores se instalan en la caja. Si no te sientes seguro, pide ayuda a un electricista autorizado SEC.';
    C.GUIAS['cuando-llamar-a-un-tecnico'].titulo = 'Cuándo llamar a un electricista autorizado SEC';
    C.TEMAS.forEach(function (t) {
      if (t.slug === 'seguridad') {
        t.resumen = 'Cuándo llamar a un electricista autorizado SEC · Qué pasa con tu seguro si instalas sin SEC';
        t.bajada = 'Cuándo una instalación necesita a un electricista autorizado SEC.';
      }
    });
    C.FAQ.forEach(function (g) {
      g.items.forEach(function (it) {
        if (it.q === '¿Instalan ustedes?') it.a = 'No. Cualquier trabajo en la caja o el tablero debe hacerlo un electricista autorizado SEC. Nosotros te decimos qué equipo calza con tu instalación.';
        if (it.q === '¿Qué pasa si detectan un riesgo?') it.a = 'Te lo decimos primero y te recomendamos consultar a un electricista autorizado SEC antes de comprar.';
      });
    });
    C.TERMINOS[1][1] = 'Cualquier intervención en el tablero o la caja debe hacerla un instalador autorizado SEC. Encaja no realiza ni coordina instalaciones.';
    C.PRIVACIDAD = C.PRIVACIDAD.filter(function (r) { return r[0] !== 'Datos al técnico'; });
    C.PRIVACIDAD[0][1] = 'Tus respuestas del diagnóstico (no te identifican) y, solo si lo pides, tu correo.';
  }

  window.dataLayer = window.dataLayer || [];
  function track(event, params) {
    window.dataLayer.push(Object.assign({ event: event, site_stage: STAGE }, params || {}));
  }

  /* =========================================================
     Estado (memoria). El kit guardado (sin datos personales) va a localStorage.
     ========================================================= */
  var state = {
    objetivo: null, vivienda: null, neutro: null, caja: null, diferencial: null, wifi: null, ecosistema: null,
    origen: null,          // { tipo: 'solucion'|'kit', label, key, preset, texto }
    comuna: null, cobertura: null, ventana: 'manana',
    fotoConfirmada: false, instalacion: 'tecnico',
    filtros: { local: true, fisico: true },
    solicitud: null,       // Full: null | 'buscando' | 'aceptada'
    leadsRechazados: {}, lastForm: null
  };
  var KEYS = ['objetivo', 'vivienda', 'neutro', 'caja', 'diferencial', 'wifi', 'ecosistema'];

  function storeGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function storeSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  /* =========================================================
     Utilidades
     ========================================================= */
  var ICONS = {
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'zap': '<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>',
    'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    'triangle-alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'info': '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
    'circle-alert': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    'external-link': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    'camera': '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>',
    'clock': '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    'mail': '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
    'user': '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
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
  function clp(n) { return '$ ' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function slugify(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function normaliza(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
  function capitaliza(s) { return s.replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }); }
  function mlUrl(q) { return 'https://listado.mercadolibre.cl/' + slugify(q); }
  var SITE = 'https://sergio-gonzalez-v.github.io/encaja/';

  /* =========================================================
     Componentes del DS
     ========================================================= */
  function alertBox(tone, title, msg, extraAttrs) {
    var ic = { warning: 'triangle-alert', info: 'info', success: 'circle-check' }[tone];
    return '<div class="alert alert--' + tone + '"' + (extraAttrs || '') + '>' + icon(ic) +
      '<div class="alert__body"><p class="alert__title">' + title + '</p><p>' + msg + '</p></div></div>';
  }
  function chip(text) { return '<span class="chip t-label">' + icon('check', 16) + esc(text) + '</span>'; }
  function badge(text) { return '<span class="badge t-caption">' + esc(text) + '</span>'; }
  function eyebrow(text) { return '<p class="t-caption eyebrow">' + text + '</p>'; }
  function errorMsg(id, text, hidden) {
    return '<p class="error-msg" id="' + id + '"' + (hidden ? ' hidden' : '') + '>' + icon('circle-alert', 16) + '<span>' + text + '</span></p>';
  }

  function kitPiece(p, headingTag) {
    var h = headingTag || 'h3';
    return '<article class="kit-piece">' +
      '<div class="kit-piece__head"><span class="kit-piece__icon">' + icon('zap') + '</span>' +
      '<div class="kit-piece__title"><' + h + ' class="t-h3">' + p.titulo + '</' + h + '>' + chip(p.chip) + '</div></div>' +
      (p.recomendado ? badge('Recomendado') : '') +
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

  function field(id, label, placeholder, help, type, autocomplete, extra) {
    return '<div class="field" id="' + id + '-field">' +
      '<label class="field__label" for="' + id + '">' + label + '</label>' +
      '<input class="field__input" id="' + id + '" name="' + id + '" type="' + (type || 'text') + '" placeholder="' + placeholder + '"' +
      (autocomplete ? ' autocomplete="' + autocomplete + '"' : '') + (help ? ' aria-describedby="' + id + '-help"' : '') + (extra || '') + '>' +
      (help ? '<p class="field__help" id="' + id + '-help">' + help + '</p>' : '') +
      errorMsg(id + '-error', '', true) +
      '</div>';
  }
  function setFieldError(id, msg) {
    var wrap = document.getElementById(id + '-field');
    var input = document.getElementById(id);
    var err = document.getElementById(id + '-error');
    if (!wrap || !input || !err) return;
    var help = document.getElementById(id + '-help');
    if (msg) {
      wrap.classList.add('field--error');
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', id + '-error' + (help ? ' ' + id + '-help' : ''));
      err.querySelector('span').textContent = msg;
      err.hidden = false;
    } else {
      wrap.classList.remove('field--error');
      input.removeAttribute('aria-invalid');
      if (help) input.setAttribute('aria-describedby', id + '-help'); else input.removeAttribute('aria-describedby');
      err.hidden = true;
    }
  }
  function setGroupError(groupEl, errId, show) {
    var err = document.getElementById(errId);
    if (err) err.hidden = !show;
    if (groupEl) {
      groupEl.classList.toggle('options--error', !!show);
      if (show) groupEl.setAttribute('aria-describedby', errId); else groupEl.removeAttribute('aria-describedby');
    }
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  function card(o) {
    // Tarjeta de contenido: toda la tarjeta es un enlace
    return '<li class="card">' +
      '<p class="t-caption c-brand">' + o.etiqueta + '</p>' +
      '<h3 class="t-h3"><a class="card__link" href="' + o.href + '">' + o.titulo + '</a></h3>' +
      '<p class="t-body-sm c-secondary">' + o.texto + '</p>' +
      '<span class="card__cta t-label" aria-hidden="true">' + o.enlace + icon('arrow-right', 16) + '</span>' +
      '</li>';
  }

  function stepItem(n, t, d, done) {
    return '<li class="step"><span class="step__num t-data' + (done ? ' step__num--done' : '') + '" aria-hidden="true">' + (done ? '✓' : n) + '</span>' +
      '<div class="step__texts"><h3 class="t-h3"><span class="visually-hidden">' + (done ? 'Completado: ' : 'Paso ' + n + ': ') + '</span>' + t + '</h3>' +
      '<p class="t-body-sm c-secondary">' + d + '</p></div></li>';
  }
  function steps(list, col) { return '<ol class="steps' + (col ? ' steps--col' : '') + '">' + list.map(function (s, i) { return stepItem(i + 1, s[0], s[1], s[2]); }).join('') + '</ol>'; }

  function breadcrumb(items) {
    return '<nav class="breadcrumb" aria-label="Ruta"><ol>' + items.map(function (it, i) {
      var last = i === items.length - 1;
      return '<li>' + (last ? '<span aria-current="page">' + it[0] + '</span>' : '<a href="' + it[1] + '">' + it[0] + '</a>' + icon('chevron-right', 16)) + '</li>';
    }).join('') + '</ol></nav>';
  }
  function breadcrumbLd(items) {
    return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(function (it, i) {
      return { '@type': 'ListItem', position: i + 1, name: it[0], item: SITE + (it[1] || location.hash) };
    }) };
  }

  var accSeq = 0;
  function accordion(q, a, open) {
    var id = 'acc-' + (++accSeq);
    return '<div class="accordion">' +
      '<button class="accordion__btn" type="button" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="' + id + '" data-accordion>' +
        '<span>' + q + '</span>' + icon('chevron-down') + '</button>' +
      '<div class="accordion__panel" id="' + id + '" role="region" aria-label="' + esc(q) + '"' + (open ? '' : ' hidden') + '>' + a + '</div>' +
      '</div>';
  }

  function diagButton(loc, text) {
    return '<a class="btn btn--primary" href="#/diagnostico/paso-1" data-event="diagnostic_start" data-cta-location="' + loc + '">' + (text || 'Revisa qué funciona en tu casa') + '</a>';
  }
  function ctaPanel(title, text, loc) {
    return '<section class="cta-panel" aria-label="' + esc(title) + '">' +
      '<div class="stack-2"><h2 class="t-h3">' + title + '</h2><p class="t-body-sm c-secondary">' + text + '</p></div>' + diagButton(loc) + '</section>';
  }

  function rows(list) {
    return '<dl class="rows">' + list.map(function (r) {
      return '<div class="row' + (r[2] ? ' ' + r[2] : '') + '"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
    }).join('') + '</dl>';
  }

  function statusHead(iconName, title, text, tone) {
    return '<div class="status-head" aria-live="polite">' +
      '<span class="status-icon' + (tone === 'info' ? ' status-icon--info' : '') + '">' + icon(iconName) + '</span>' +
      '<div class="stack-2"><h1 class="t-h1">' + title + '</h1><p class="t-body c-secondary">' + text + '</p></div></div>';
  }

  /* Aviso honesto: sin endpoint configurado no se envía nada */
  function previewNotice() {
    return CONFIG.formEndpoint ? '' : alertBox('warning', 'Vista previa: este envío aún no está conectado',
      'No recibimos ni guardamos tus datos de contacto. Cuando activemos los envíos, esta confirmación será real.');
  }
  function submitForm(type, payload) {
    if (!CONFIG.formEndpoint) return Promise.resolve({ preview: true });
    return fetch(CONFIG.formEndpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: type, stage: STAGE, payload: payload })
    }).then(function (r) { return { preview: false, ok: r.ok }; }).catch(function () { return { preview: false, ok: false }; });
  }

  function bindEmailConsentForm(form, emailId, consentId, consentErrId, onValid) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = form.querySelector('#' + emailId);
      var consent = form.querySelector('#' + consentId);
      var ok = true;
      if (!email.value.trim()) { setFieldError(emailId, 'Escribe tu correo.'); ok = false; }
      else if (!validEmail(email.value.trim())) { setFieldError(emailId, 'Revisa el correo: falta algo, como la @.'); ok = false; }
      else setFieldError(emailId, null);
      var cErr = document.getElementById(consentErrId);
      if (cErr) cErr.hidden = consent.checked;
      if (!consent.checked) ok = false;
      if (!ok) { (form.querySelector('[aria-invalid="true"]') || consent).focus(); return; }
      onValid();
    });
  }

  /* =========================================================
     Motor de recomendación (reglas RIC N°10 · Figma R-01 a R-04)
     [SUPUESTO A VALIDAR] modelos y compatibilidad con cada app, con el técnico SEC asesor.
     ========================================================= */
  function isRisk(s) { return s.diferencial === 'no' || s.diferencial === 'no_seguro'; }
  function complete(s) { return KEYS.every(function (k) { return !!s[k]; }); }

  function hubPiece(s, weakWifi) {
    return {
      id: 'hub_zigbee', titulo: 'Hub Zigbee', chip: 'Necesario para Zigbee',
      razon: weakWifi
        ? 'Tu Wi-Fi es débil en esa zona: Zigbee arma su propia red entre los equipos y no depende del router. Además funciona aunque se corte internet.'
        : 'Los equipos Zigbee necesitan un hub para conectarse a tu app. Además funcionan aunque se corte internet.',
      modelos: s.ecosistema === 'apple' ? ['Aqara Hub M2'] : ['Sonoff ZBBridge-P', 'Aqara Hub M2']
    };
  }

  function buildKit(s) {
    var weak = s.wifi === 'debil';
    var zigbee = weak || (s.origen && s.origen.key === 'sin_nube') || s.ecosistema === 'apple';
    var chipCaja = s.caja === 'no_se' ? 'Cabe en una caja estándar' : 'Compatible con tu caja';
    var pieces = [], type;

    if (s.vivienda === 'arriendo') {
      type = 'arriendo_' + (zigbee ? 'zigbee' : 'wifi');
      var amp = zigbee
        ? { id: 'ampolleta', titulo: 'Ampolleta inteligente Zigbee', chip: 'Sin intervención eléctrica', razon: 'Reemplaza tu ampolleta actual (E27) y se conecta al hub, así no depende de tu Wi-Fi.', modelos: ['IKEA TRÅDFRI', 'Aqara LED T1'] }
        : { id: 'ampolleta', titulo: 'Ampolleta inteligente Wi-Fi', chip: 'Sin intervención eléctrica', razon: 'Reemplaza tu ampolleta actual (E27) y la controlas desde tu app por Wi-Fi, sin tocar la instalación.', modelos: ['TP-Link Tapo L530E', 'Philips WiZ E27'] };
      var enc = zigbee
        ? { id: 'enchufe', titulo: 'Enchufe inteligente Zigbee', chip: 'Sin intervención eléctrica', razon: 'Se conecta al enchufe que ya tienes y habla con el hub, no con tu Wi-Fi. Elige la versión con enchufe chileno (tipo L o C).', modelos: ['Aqara Smart Plug', 'Sonoff S60ZB'] }
        : { id: 'enchufe', titulo: 'Enchufe inteligente Wi-Fi', chip: 'Sin intervención eléctrica', razon: 'Se conecta al enchufe que ya tienes y lo controlas por tu Wi-Fi. Elige la versión con enchufe chileno (tipo L o C).', modelos: ['TP-Link Tapo P100', 'Sonoff S60TPF'] };
      if (s.objetivo === 'enchufes') pieces.push(enc, amp); else pieces.push(amp, enc);
      if (zigbee) pieces.push(hubPiece(s, weak));
    } else if (s.neutro === 'si') {
      type = 'con_neutro_' + (zigbee ? 'zigbee' : 'wifi');
      pieces.push(zigbee
        ? { id: 'rele_neutro', titulo: 'Relé Zigbee con neutro', chip: chipCaja, razon: 'Tienes neutro: puedes usar un relé estándar, más estable y sin capacitor. Usa Zigbee, así no depende de tu Wi-Fi.', modelos: ['Sonoff ZBMINI', 'Aqara T1 con neutro'] }
        : { id: 'rele_neutro', titulo: 'Relé con neutro Wi-Fi', chip: chipCaja, razon: 'Tienes neutro, así que puedes usar un relé estándar: más estable y sin capacitor. Tu Wi-Fi llega bien, por lo que no necesitas hub.', modelos: ['Sonoff MINIR4', 'Shelly 1 Mini'] });
      if (zigbee) pieces.push(hubPiece(s, weak));
    } else {
      // Propia sin neutro o "No estoy seguro" → kit sin neutro (Zigbee: el hub es siempre necesario)
      type = 'sin_neutro_zigbee';
      pieces.push({ id: 'rele_sin_neutro', titulo: 'Relé sin neutro Zigbee', chip: chipCaja,
        razon: 'Funciona con solo dos cables en la caja y es pequeño: cabe detrás del interruptor. Sigue funcionando con tu interruptor de pared.',
        modelos: ['Sonoff ZBMINI-L2', 'Aqara T1 sin neutro'] });
      pieces.push({ id: 'capacitor', titulo: 'Capacitor para LED', chip: chipCaja,
        razon: 'Con un relé sin neutro, algunas ampolletas LED de bajo consumo parpadean. El capacitor lo evita y se instala junto a la luminaria.',
        modelos: ['Capacitor de bypass Sonoff', 'Aqara'] });
      var hub = hubPiece(s, weak);
      if (!weak) hub.razon = 'El relé sin neutro usa Zigbee, así que necesita un hub para conectarse a tu app. Además funciona aunque se corte internet.';
      pieces.push(hub);
    }
    pieces[0].recomendado = true;
    return { type: type, pieces: pieces };
  }

  function houseChips(s) {
    var neutro = { si: 'Con neutro', no: 'Sin neutro', no_seguro: 'Neutro: no estoy seguro' }[s.neutro];
    var caja = { estandar: 'Caja estándar', profunda: 'Caja profunda', no_se: 'Caja: no sé' }[s.caja];
    var wifi = s.wifi === 'debil' ? 'Wi-Fi débil' : 'Wi-Fi bueno';
    return s.vivienda === 'arriendo' ? ['Arriendo', wifi, neutro] : [neutro, caja, 'Propietario'];
  }

  function ecosystemNote(s) {
    switch (s.ecosistema) {
      case 'google': return ['Con Google Home', 'Revisa en la ficha que diga “Funciona con Google Home”. Primero se configura en la app del fabricante y luego se vincula.'];
      case 'alexa': return ['Con Alexa', 'Revisa en la ficha que diga “Funciona con Alexa”. Primero se configura en la app del fabricante y luego se vincula.'];
      case 'apple': return ['Con Apple Home', 'Revisa en la ficha que diga “Funciona con Apple Home” o “Matter”. Si usas hub, elige uno compatible con Matter.'];
      default: return ['Con la app del fabricante', 'Usarás solo la app del fabricante. Tu interruptor de pared sigue funcionando como siempre.'];
    }
  }

  function riskAlert(s) {
    var msg = s.diferencial === 'no'
      ? 'Nos contaste que tu tablero no tiene diferencial de 30 mA.'
      : 'No estás seguro de que tu tablero tenga diferencial de 30 mA.';
    msg += s.vivienda === 'arriendo'
      ? ' Antes de conectar equipos, pide al dueño que ' + (MVP ? TEC_SEC : 'un técnico') + ' revise el tablero.'
      : ' Antes de instalar cualquier equipo, ' + (MVP ? TEC_SEC : 'un técnico') + ' debe revisar tu tablero.';
    return alertBox('warning', 'Primero, consulta a ' + TEC_SEC, msg, ' role="note"');
  }
  function okAlert() {
    return alertBox('success', 'Tu tablero tiene protección diferencial', 'Nos contaste que tienes un diferencial de 30 mA: es la protección clave contra descargas eléctricas. Igual, baja el automático antes de instalar.');
  }
  function scopeAlert(s) {
    if (s.objetivo === 'clima') return alertBox('info', 'Aún no tenemos un kit validado para climatización', 'Los equipos de climatización requieren revisar la carga y la instalación con ' + TEC_SEC + '. Mientras, te dejamos un kit para empezar por las luces.');
    if (s.objetivo === 'porton') return alertBox('info', 'Aún no tenemos un kit validado para portones y accesos', 'Los portones y accesos requieren revisar la instalación con ' + TEC_SEC + '. Mientras, te dejamos un kit para empezar por las luces.');
    return '';
  }

  function productsFor(piece) {
    var list = C.PRODUCTOS[piece.id] || [];
    return list.filter(function (p) { return (!state.filtros.local || p.local) && (!state.filtros.fisico || p.fisico); });
  }
  function kitCost(kit) {
    var total = 0, rowsOut = [];
    kit.pieces.forEach(function (p) {
      var prod = (C.PRODUCTOS[p.id] || [])[0];
      if (prod) total += prod.precio;
      rowsOut.push([p.id === 'hub_zigbee' ? p.titulo : p.titulo.replace(/ (Zigbee|Wi-Fi)$/, ''), prod ? '<span class="t-data">' + clp(prod.precio) + '</span>' : 'Sin precio']);
    });
    return { total: total, rows: rowsOut };
  }
  var INSTALACION = [15000, 35000];
  function rango(total) { return '<span class="t-data">' + clp(total + INSTALACION[0]) + ' – ' + clp(total + INSTALACION[1]) + '</span>'; }

  /* =========================================================
     Contenido de los pasos del diagnóstico (D-01 a D-06)
     ========================================================= */
  var CORTA_LUZ = ['warning', 'Antes de mirar, corta la luz', 'Baja el automático de ese circuito. Si no te sientes seguro abriendo la caja, elige “No estoy seguro” o “No sé”.'];
  var STEPS = [
    { n: 1, name: 'objetivo_vivienda', eyebrow: 'Tu objetivo', questions: [
      { key: 'objetivo', title: '¿Qué quieres automatizar primero?', options: [
        { v: 'luces', t: 'Luces', h: 'Interruptores y relés para tus ampolletas.' },
        { v: 'enchufes', t: 'Enchufes y electrodomésticos', h: 'Lámparas y aparatos que se enchufan.' },
        { v: 'porton', t: 'Portón o acceso', h: 'Portón eléctrico, citófono o chapa.' },
        { v: 'clima', t: 'Climatización', h: 'Estufas, aire acondicionado o ventiladores.' }] },
      { key: 'vivienda', title: '¿Tu vivienda es propia o arriendas?', options: [
        { v: 'propia', t: 'Propia', h: 'Puedes cambiar interruptores y revisar el tablero.' },
        { v: 'arriendo', t: 'Arriendo', h: 'Te mostramos opciones sin obra: no tocan muros ni tablero.' }] }] },
    { n: 2, name: 'neutro', eyebrow: 'Tu instalación', guide: true, alert: CORTA_LUZ, questions: [
      { key: 'neutro', title: '¿Ves un cable azul o blanco en la caja del interruptor?', options: [
        { v: 'si', t: 'Sí, veo uno', h: 'Probablemente tienes neutro.' },
        { v: 'no', t: 'No, solo veo cables de otro color', h: '' },
        { v: 'no_seguro', t: 'No estoy seguro', h: 'Te mostramos cómo reconocerlo. Si sigues con la duda, te recomendaremos equipos que funcionan sin neutro.' }] }] },
    { n: 3, name: 'caja', eyebrow: 'Tu instalación', alert: CORTA_LUZ, questions: [
      { key: 'caja', title: '¿Cuánto espacio hay en la caja del interruptor?', options: [
        { v: 'estandar', t: 'Estándar', h: 'Hay algo de espacio detrás del interruptor.' },
        { v: 'profunda', t: 'Profunda', h: 'Sobra espacio: caben equipos un poco más grandes.' },
        { v: 'no_se', t: 'No sé', h: 'Te recomendaremos equipos pequeños para no equivocarnos.' }] }] },
    { n: 4, name: 'diferencial', eyebrow: 'Seguridad de tu tablero', alert: ['info', 'Cómo reconocerlo', 'Es un interruptor del tablero con un botón de prueba marcado con “T”. No necesitas abrir el tablero para verlo.'], questions: [
      { key: 'diferencial', title: '¿Tu tablero tiene un protector diferencial de 30 mA?', options: [
        { v: 'si', t: 'Sí, tiene botón de prueba “T”', h: '' },
        { v: 'no', t: 'No tiene', h: 'Te recomendaremos revisarlo con ' + TEC_SEC + ' antes de instalar.' },
        { v: 'no_seguro', t: 'No estoy seguro', h: 'Lo tomamos como señal para que lo revise ' + TEC_SEC + '.' }] }] },
    { n: 5, name: 'wifi', eyebrow: 'Tu conexión', questions: [
      { key: 'wifi', title: '¿Cómo es la señal de Wi-Fi en esa zona de la casa?', options: [
        { v: 'buena', t: 'Buena señal', h: 'Videos y videollamadas funcionan sin cortes.' },
        { v: 'debil', t: 'Débil o inestable', h: 'Te sugeriremos equipos Zigbee con hub, que no dependen del Wi-Fi.' }] }] },
    { n: 6, name: 'ecosistema', eyebrow: 'Tu app', questions: [
      { key: 'ecosistema', title: '¿Qué app o asistente usas o prefieres?', options: [
        { v: 'google', t: 'Google Home', h: '' }, { v: 'alexa', t: 'Alexa', h: '' }, { v: 'apple', t: 'Apple Home', h: '' },
        { v: 'ninguno', t: 'Ninguno, quiero lo más simple', h: 'Usarás la app del fabricante y tu interruptor de siempre.' }] }] }
  ];
  var TOTAL = STEPS.length;

  function firstIncompleteStep() {
    for (var i = 0; i < STEPS.length; i++) {
      for (var j = 0; j < STEPS[i].questions.length; j++) if (!state[STEPS[i].questions[j].key]) return STEPS[i].n;
    }
    return null;
  }

  /* Kits por situación de la versión anterior → preselección (enlaces antiguos) */
  var ORIGEN_KITS = {
    'sin-neutro': { label: 'Sin cable neutro', key: 'sin_neutro', preset: { neutro: 'no' }, texto: 'Marcamos “No” en la pregunta del neutro. Puedes cambiarlo.' },
    'arriendo': { label: 'Arriendo, sin obra', key: 'arriendo', preset: { vivienda: 'arriendo' }, texto: 'Marcamos “Arriendo” en la primera pregunta. Puedes cambiarlo.' },
    'wifi-debil': { label: 'Wi-Fi débil', key: 'wifi_debil', preset: { wifi: 'debil' }, texto: 'Marcamos “Débil o inestable” en la pregunta del Wi-Fi. Puedes cambiarlo.' },
    'sin-nube': { label: 'Sin depender de la nube', key: 'sin_nube', preset: {}, texto: 'Priorizaremos equipos que funcionan sin internet.' }
  };

  /* =========================================================
     Vistas · Sitio (S-01 a S-21)
     ========================================================= */
  function faqLd(items) {
    return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(function (it) {
      return { '@type': 'Question', name: it.q, acceptedAnswer: { '@type': 'Answer', text: it.a } };
    }) };
  }

  function viewHome() {
    var faqHome = [];
    C.FAQ.forEach(function (g) { g.items.forEach(function (it) { if (it.home) faqHome.push(it); }); });
    return {
      title: 'Inicio', cta: true, ld: faqLd(faqHome),
      html: '<div class="container page">' +
        '<section class="hero" aria-labelledby="hero-title">' +
          '<div class="hero__text">' +
            eyebrow('Recomendador independiente · Chile') +
            '<h1 id="hero-title" class="t-display">Domótica que sí funciona en tu casa.</h1>' +
            '<p class="t-body c-secondary">Te decimos qué interruptor, enchufe o relé calza con tu instalación antes de que compres.</p>' +
            diagButton('hero') +
            '<p class="t-caption c-secondary">Gratis · 3 minutos · sin registrarte</p>' +
            (MVP ? '' : '<p class="t-body-sm">¿Prefieres que lo instale un técnico? <a class="c-brand" href="#/tecnicos">Ver técnicos SEC</a></p>') +
          '</div>' +
          '<div class="hero__media" role="img" aria-label="Caja eléctrica abierta con el punto ámbar del logo (foto pendiente)">' + icon('image') +
            '<p class="t-caption" aria-hidden="true">Foto pendiente: caja eléctrica abierta con el punto ámbar del logo</p></div>' +
        '</section>' +
        '<section class="section" aria-labelledby="problema">' +
          '<h2 id="problema" class="t-h2">Lo que nadie te dice antes de comprar</h2>' +
          '<ul class="cards cards--3">' +
            card({ etiqueta: 'GUÍA', titulo: 'Sin neutro', texto: 'Muchos interruptores inteligentes necesitan un cable que tu casa quizás no tiene.', enlace: 'Leer guía', href: '#/guias/tengo-neutro' }) +
            card({ etiqueta: 'GUÍA', titulo: 'Caja chica', texto: 'Si el equipo no cabe detrás del interruptor, no sirve aunque sea compatible.', enlace: 'Leer guía', href: '#/guias/tamano-de-tu-caja' }) +
            card({ etiqueta: 'GUÍA', titulo: 'Wi-Fi que se corta', texto: 'Si la señal no llega a esa pieza, el equipo se desconecta.', enlace: 'Leer guía', href: '#/guias/si-tu-wifi-no-llega' }) +
          '</ul>' +
        '</section>' +
        '<section class="panel panel--soft" aria-labelledby="que-hacemos">' +
          '<h2 id="que-hacemos" class="t-h3">Un recomendador independiente</h2>' +
          '<p class="t-body-sm c-secondary">Revisamos tu instalación, te armamos un kit compatible y te explicamos por qué cada pieza te sirve. No vendemos productos.</p>' +
        '</section>' +
        '<section class="section" aria-labelledby="como-funciona">' +
          '<h2 id="como-funciona" class="t-h2">Cómo funciona</h2>' +
          steps([['Respondes 6 preguntas', 'En lenguaje de casa. Si no sabes una, eliges “No estoy seguro”.'], ['Recibes tu kit', 'Con el porqué de cada pieza, según tu caja y tu instalación.'], (MVP ? ['Lo compras con información', 'Tú decides cuándo y dónde. Si vemos riesgo, primero te recomendamos que lo revise ' + TEC_SEC + '.'] : ['Lo compras o lo instala un técnico', 'Tú decides. Si vemos riesgo, primero te recomendamos un técnico SEC.'])]) +
          '<div>' + diagButton('how_it_works') + '</div>' +
        '</section>' +
        '<section class="section" aria-labelledby="automatizar">' +
          '<h2 id="automatizar" class="t-h2">¿Qué quieres automatizar?</h2>' +
          '<ul class="cards">' + C.SOLUCIONES.map(function (s) {
            return card({ etiqueta: 'SOLUCIÓN', titulo: s.nombre, texto: s.home, enlace: 'Ver solución', href: '#/soluciones/' + s.slug });
          }).join('') + '</ul>' +
        '</section>' +
        '<section class="safety" aria-labelledby="seguridad-primero">' +
          '<div class="safety__body">' + icon('info') + '<div class="stack-2"><h2 id="seguridad-primero" class="t-label c-brand">Seguridad primero</h2>' +
            '<p class="t-body-sm">Si vemos riesgo en tu instalación, te lo decimos primero y te recomendamos ' + (MVP ? 'consultar a ' + TEC_SEC + ' antes de comprar' : 'un técnico SEC antes que cualquier compra') + '.</p></div></div>' +
          (MVP ? '' : '<a class="link-inline" href="#/tecnicos">Conoce a los técnicos SEC</a>') +
        '</section>' +
        '<section class="section" aria-labelledby="confiar">' +
          '<h2 id="confiar" class="t-h2">Por qué confiar en Encaja</h2>' +
          '<ul class="promises">' +
            '<li>' + icon('circle-check') + '<span>Te explicamos cada recomendación</span></li>' +
            '<li>' + icon('circle-check') + '<span>Declaramos nuestros enlaces de afiliado</span></li>' +
            '<li>' + icon('circle-check') + '<span>Priorizamos equipos que funcionan con el interruptor de pared</span></li>' +
          '</ul>' +
          '<a class="link-inline" href="#/como-elegimos">Cómo elegimos</a>' +
        '</section>' +
        '<section class="section" aria-labelledby="guias-dest">' +
          '<h2 id="guias-dest" class="t-h2">Guías para decidir bien</h2>' +
          '<ul class="cards cards--3">' + ['tengo-neutro', 'tamano-de-tu-caja', 'wifi-zigbee-o-matter'].map(function (k) {
            var g = C.GUIAS[k];
            return card({ etiqueta: 'GUÍA · 3 MIN', titulo: k === 'wifi-zigbee-o-matter' ? 'Wi-Fi o Zigbee' : g.titulo, texto: g.bajada, enlace: 'Leer guía', href: '#/guias/' + k });
          }).join('') + '</ul>' +
          '<a class="link-inline" href="#/guias">Ver todas las guías</a>' +
        '</section>' +
        '<section class="section section--tight" aria-labelledby="faq-home">' +
          '<h2 id="faq-home" class="t-h2">Preguntas frecuentes</h2>' +
          '<div>' + faqHome.map(function (it, i) { return accordion(it.q, it.a, i === 0); }).join('') + '</div>' +
        '</section>' +
        '<section class="cta-panel cta-panel--center" aria-labelledby="cierre">' +
          '<h2 id="cierre" class="t-h2">¿Listo para saber qué te sirve?</h2>' + diagButton('closing') +
          '<p class="t-caption c-secondary">Gratis · 3 minutos · sin registrarte</p>' +
        '</section>' +
      '</div>'
    };
  }

  function viewSoluciones() {
    var bc = [['Inicio', '#/'], ['Soluciones']];
    return {
      title: 'Soluciones', cta: true, ld: breadcrumbLd(bc),
      html: '<div class="container page">' + breadcrumb(bc) +
        '<div class="page-title">' + eyebrow('Soluciones') + '<h1 class="t-h1">Qué puedes automatizar en tu casa</h1>' +
          '<p class="t-body c-secondary">Descubre qué puedes hacer con domótica y qué beneficio te da cada categoría. Tu kit personalizado sale del diagnóstico.</p></div>' +
        '<ul class="cards">' + C.SOLUCIONES.map(function (s) {
          return card({ etiqueta: 'SOLUCIÓN', titulo: s.nombre, texto: s.tarjeta, enlace: 'Ver solución', href: '#/soluciones/' + s.slug });
        }).join('') + '</ul>' +
        ctaPanel('¿Qué te sirve a ti?', 'Revisa tu casa en 3 minutos y te armamos un kit compatible.', 'solutions_index') +
      '</div>'
    };
  }

  function viewSolucion(slug) {
    var s = C.SOLUCIONES.filter(function (x) { return x.slug === slug; })[0];
    if (!s) return null;
    var bc = [['Inicio', '#/'], ['Soluciones', '#/soluciones'], [s.nombre]];
    var cta = s.cta.avisame
      ? '<section class="cta-panel" aria-labelledby="cta-sol">' +
          '<div class="stack-2"><h2 id="cta-sol" class="t-h3">' + s.cta.titulo + '</h2><p class="t-body-sm c-secondary">' + s.cta.texto + '</p></div>' +
          '<div class="cta-actions">' +
            '<button class="btn btn--secondary" type="button" data-action="avisame" aria-expanded="false" aria-controls="avisame-form">Avísame</button>' +
            diagButton('solution_' + s.slug, 'Revisa tus luces y enchufes') +
          '</div>' +
        '</section>' +
        '<form class="data-card stack-4" id="avisame-form" novalidate hidden aria-labelledby="avisame-title">' +
          '<h2 id="avisame-title" class="t-h3">Te avisamos cuando esté listo</h2>' +
          field('correo-avisame', 'Tu correo', 'Ej: nombre@correo.cl', 'Solo para avisarte cuando esté el diagnóstico de ' + s.nombre.toLowerCase() + '.', 'email', 'email') +
          '<div class="stack-2">' + option('checkbox', 'consent-avisame', 'si', 'Acepto que me avisen por correo', '', false) + errorMsg('consent-avisame-error', 'Marca la casilla para que podamos avisarte.', true) + '</div>' +
          '<div><button class="btn btn--primary" type="submit">Avísame</button></div>' +
          '<div id="avisame-status" aria-live="polite" class="stack-3"></div>' +
        '</form>'
      : '<section class="cta-panel" aria-labelledby="cta-sol"><div class="stack-2"><h2 id="cta-sol" class="t-h3">' + s.cta.titulo + '</h2><p class="t-body-sm c-secondary">' + s.cta.texto + '</p></div>' +
          '<a class="btn btn--primary" href="#/diagnostico/paso-1" data-action="start-from-solution" data-slug="' + s.slug + '" data-event="diagnostic_start" data-cta-location="solution_' + s.slug + '">' + s.cta.boton + '</a></section>';
    return {
      title: 'Solución · ' + s.nombre, cta: true, ld: breadcrumbLd(bc),
      html: '<div class="container page">' + breadcrumb(bc) +
        '<div class="page-title">' + eyebrow('Solución · ' + s.nombre) + '<h1 class="t-h1">' + s.titulo + '</h1><p class="t-body c-secondary">' + s.bajada + '</p></div>' +
        '<section class="section" aria-labelledby="hacer"><h2 id="hacer" class="t-h2">Qué puedes hacer</h2>' + steps(s.escenas) + '</section>' +
        '<section class="section" aria-labelledby="disp"><h2 id="disp" class="t-h2">Tipos de dispositivo</h2>' +
          '<ul class="cards' + (s.dispositivos.length === 3 ? ' cards--3' : '') + '">' + s.dispositivos.map(function (d) {
            return card({ etiqueta: 'DISPOSITIVO', titulo: d[0], texto: d[1], enlace: 'Ver guía', href: '#/guias/temas/' + d[2] });
          }).join('') + '</ul></section>' +
        '<section class="section section--tight" aria-labelledby="revisar"><h2 id="revisar" class="t-h2">Qué revisar en tu casa</h2><p class="t-body-sm c-secondary">Cada punto te lleva a su guía.</p>' +
          '<ul class="link-list">' + s.revisar.map(function (r) {
            return '<li><a href="' + r[2] + '"><span><strong class="t-label">' + r[0] + '</strong><span class="t-body-sm c-secondary">' + r[1] + '</span></span>' + icon('chevron-right', 20) + '</a></li>';
          }).join('') + '</ul></section>' +
        (s.alerta ? alertBox(s.alerta.tono, s.alerta.titulo, s.alerta.texto) : '') +
        cta +
      '</div>',
      mount: function (root) {
        var btn = root.querySelector('[data-action="avisame"]');
        var form = root.querySelector('#avisame-form');
        if (!btn || !form) return;
        btn.addEventListener('click', function () {
          form.hidden = false; btn.setAttribute('aria-expanded', 'true');
          root.querySelector('#correo-avisame').focus();
        });
        bindEmailConsentForm(form, 'correo-avisame', 'consent-avisame-si', 'consent-avisame-error', function () {
          track('notify_me', { topic: s.slug });
          submitForm('notify_me', { topic: s.slug, email: form.querySelector('#correo-avisame').value.trim() }).then(function () {
            form.querySelector('#avisame-status').innerHTML = alertBox('success', 'Listo, te avisaremos', 'Te escribiremos una sola vez cuando el diagnóstico de ' + s.nombre.toLowerCase() + ' esté listo.') + previewNotice();
            form.querySelector('button[type="submit"]').disabled = true;
          });
        });
      }
    };
  }

  function viewGuias() {
    var bc = [['Inicio', '#/'], ['Guías']];
    return {
      title: 'Guías', cta: true, ld: breadcrumbLd(bc),
      html: '<div class="container page">' + breadcrumb(bc) +
        '<div class="page-title">' + eyebrow('Guías') + '<h1 class="t-h1">Guías de domótica para tu casa</h1>' +
          '<p class="t-body c-secondary">Cómo funciona, cómo se conectan las piezas y casos prácticos según tu casa, tus ambientes y el sistema que ya usas.</p></div>' +
        alertBox('warning', 'Te enseñamos a reconocer y elegir, nunca a cablear', 'Si algo exige abrir el tablero o conectar cables, te lo decimos y ' + (MVP ? 'te recomendamos acudir a ' + TEC_SEC : 'te derivamos a un técnico SEC') + '.') +
        '<ul class="cards">' + C.TEMAS.map(function (t) {
          return card({ etiqueta: 'TEMA', titulo: t.nombre, texto: t.resumen, enlace: 'Ver guías', href: '#/guias/temas/' + t.slug });
        }).join('') + '</ul>' +
        ctaPanel('¿Prefieres ir directo a tu caso?', 'Revisa tu casa en 3 minutos y te decimos qué funciona.', 'guides_index') +
      '</div>'
    };
  }

  function viewTema(slug) {
    var t = C.TEMAS.filter(function (x) { return x.slug === slug; })[0];
    if (!t) return null;
    var bc = [['Inicio', '#/'], ['Guías', '#/guias'], [t.nombre]];
    var guias = Object.keys(C.GUIAS).filter(function (k) { return C.GUIAS[k].tema === slug; });
    var otros = C.TEMAS.filter(function (x) { return x.slug !== slug; }).slice(0, 3);
    return {
      title: 'Guías · ' + t.nombre, cta: true, ld: breadcrumbLd(bc),
      html: '<div class="container page">' + breadcrumb(bc) +
        '<div class="page-title">' + eyebrow('Tema') + '<h1 class="t-h1">' + t.nombre + '</h1><p class="t-body c-secondary">' + t.bajada + '</p></div>' +
        '<ul class="cards' + (guias.length === 3 ? ' cards--3' : '') + '">' + guias.map(function (k) {
          var g = C.GUIAS[k];
          return card({ etiqueta: 'GUÍA · 3 MIN', titulo: g.titulo, texto: g.bajada, enlace: 'Leer guía', href: '#/guias/' + k });
        }).join('') + '</ul>' +
        '<section class="section section--tight" aria-labelledby="otros"><h2 id="otros" class="t-h2">Otros temas</h2>' +
          '<ul class="link-list">' + otros.map(function (o) {
            return '<li><a href="#/guias/temas/' + o.slug + '"><span><strong class="t-label">' + o.nombre + '</strong><span class="t-body-sm c-secondary">' + o.bajada + '</span></span>' + icon('chevron-right', 20) + '</a></li>';
          }).join('') + '</ul></section>' +
        ctaPanel('¿Qué te sirve a ti?', 'Revisa tu casa en 3 minutos.', 'guide_topic') +
      '</div>'
    };
  }

  function guideReference() {
    return '<section class="guide" aria-labelledby="guia-title">' +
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
        '<p class="t-body-sm c-secondary">' + RIC_PENDIENTE + '</p>' +
      '</details></section>';
  }

  function viewGuia(slug) {
    var g = C.GUIAS[slug];
    if (!g) return null;
    var tema = C.TEMAS.filter(function (x) { return x.slug === g.tema; })[0];
    var bc = [['Guías', '#/guias'], [tema.nombre, '#/guias/temas/' + tema.slug], [g.titulo]];
    var rel = slug === 'tengo-neutro' ? ['tamano-de-tu-caja', 'por-que-parpadea-tu-led']
      : Object.keys(C.GUIAS).filter(function (k) { return k !== slug && C.GUIAS[k].tema === g.tema; }).slice(0, 2);
    var body, ld = [breadcrumbLd(bc)];
    if (g.articulo) {
      ld.push({ '@context': 'https://schema.org', '@type': 'Article', headline: '¿Tengo neutro? Cómo saberlo en 1 minuto', dateModified: '2026-12-16', inLanguage: 'es-CL', author: { '@type': 'Organization', name: 'Encaja' }, publisher: { '@type': 'Organization', name: 'Encaja' } });
      body = '<div class="page-title">' + eyebrow(tema.nombre) + '<h1 class="t-h1">¿Tengo neutro? Cómo saberlo en 1 minuto</h1><p class="t-caption c-secondary">Actualizada el 16-dic-2026 · 3 min de lectura</p></div>' +
        '<section class="panel panel--brand"><h2 class="t-label c-brand">Respuesta corta</h2><p class="t-body">Si en la caja del interruptor ves un cable azul o blanco aparte, probablemente tienes neutro. Si solo hay dos cables, es probable que no.</p></section>' +
        alertBox('warning', 'Antes de mirar, corta la luz', 'Baja el automático de ese circuito. Si no te sientes seguro abriendo la caja, no la abras: el diagnóstico te deja elegir “No estoy seguro”.') +
        '<section class="prose"><h2 class="t-h2">Cómo reconocerlo</h2><p class="t-body c-secondary">Saca la tapa del interruptor y mira los cables. El neutro suele ser azul o blanco y no llega al interruptor: va unido con otros cables al fondo de la caja.</p></section>' +
        guideReference() +
        '<section class="prose"><h2 class="t-h2">Caso práctico: departamento nuevo vs. casa antigua</h2><p class="t-body c-secondary">En construcciones recientes es común encontrar neutro en la caja. En casas antiguas muchas veces solo hay dos cables: ahí conviene un relé sin neutro.</p></section>' +
        '<section class="prose"><h2 class="t-h2">Qué significa para tu compra</h2><p class="t-body c-secondary">Con neutro puedes usar un relé estándar, más estable. Sin neutro o con dudas, te sirve un relé sin neutro con capacitor y un hub Zigbee.</p></section>' +
        '<div>' + accordion('Qué dice la norma (RIC N°10)', RIC_PENDIENTE, false) + '</div>';
    } else {
      body = '<div class="page-title">' + eyebrow(tema.nombre) + '<h1 class="t-h1">' + g.titulo + '</h1><p class="t-body c-secondary">' + g.bajada + '</p></div>' +
        alertBox('info', 'Guía en preparación', 'Estamos escribiendo esta guía' + (MVP ? '' : ' con el técnico SEC asesor') + '. Mientras, el diagnóstico te dice qué funciona en tu casa.');
    }
    return {
      title: g.titulo, cta: true, ld: ld,
      html: '<div class="container page page--narrow">' + breadcrumb(bc) + body +
        ctaPanel('Revisa tu casa en 3 minutos', 'Te decimos qué funciona con tu instalación.', 'guide_' + slug) +
        (rel.length ? '<section class="section" aria-labelledby="rel"><h2 id="rel" class="t-h2">Guías relacionadas</h2><ul class="cards kit-grid">' + rel.map(function (k) {
          return card({ etiqueta: 'GUÍA · 3 MIN', titulo: C.GUIAS[k].titulo, texto: C.GUIAS[k].bajada, enlace: 'Leer guía', href: '#/guias/' + k });
        }).join('') + '</ul></section>' : '') +
      '</div>'
    };
  }

  function viewComoElegimos() {
    var pmv = atLeast('pmv');
    var checklist = ['Que funcione con o sin neutro, según tu caja', 'Formato: que quepa en tu caja o tu enchufe (tipo L o C)', 'Protocolo: Wi-Fi, Zigbee o Matter', 'Sello SEC informado en la publicación', 'Garantía y devolución'];
    return {
      title: 'Cómo elegimos y dónde comprar', cta: true,
      html: '<div class="container page page--narrow">' +
        '<div class="page-title">' + eyebrow('Independencia') + '<h1 class="t-h1">Cómo elegimos y dónde comprar</h1>' +
          '<p class="t-body c-secondary">No vendemos equipos. Esto es lo que pesa, en este orden, cuando armamos tu kit, y cómo te recomendamos comprar.</p></div>' +
        '<section class="section" aria-labelledby="criterios"><h2 id="criterios" class="t-h2">Cómo elegimos</h2>' +
          steps([['Compatibilidad con tu instalación', 'Reglas basadas en la RIC N°10: neutro, tamaño de caja, protocolo y carga mínima.'], ['Luego, control físico', 'Preferimos equipos que siguen funcionando con el interruptor de pared y sin internet.'], ['Luego, precio', 'Entre opciones compatibles, la más conveniente.']], true) + '</section>' +
        '<section class="prose"><h2 class="t-h2">Qué nunca hacemos</h2><p class="t-body c-secondary">Cambiar una recomendación por una comisión.</p></section>' +
        '<section class="prose"><h2 class="t-h2">Dónde comprar</h2><p class="t-body c-secondary">' + (pmv
          ? 'Cada pieza del kit muestra de 1 a 3 productos de Mercado Libre: nuevos, de vendedores con reputación verde, con precio de referencia y fecha. Si el vendedor no informa el sello SEC, te lo avisamos.'
          : 'Hoy te mostramos la búsqueda del modelo de referencia en Mercado Libre. Elige vendedores con reputación verde y productos nuevos, y revisa la ficha antes de pagar.') + '</p></section>' +
        '<section class="section" aria-labelledby="antes-pagar"><h2 id="antes-pagar" class="t-h2">Qué revisar antes de pagar</h2>' +
          '<ul class="icon-list icon-list--ok">' + checklist.map(function (c) { return '<li>' + icon('circle-check') + '<span>' + c + '</span></li>'; }).join('') + '</ul>' +
          '<div><button class="btn btn--secondary" type="button" data-action="checklist">Descargar checklist</button></div></section>' +
        '<section class="prose"><h2 class="t-h2">Enlaces de afiliado</h2><p class="t-body c-secondary">' + (pmv
          ? 'Algunos enlaces son de afiliado: si compras, Mercado Libre nos paga una comisión. Cada producto lo indica con la etiqueta “Enlace de afiliado”. Tu precio no cambia y la comisión no ordena la lista.'
          : 'Todavía no usamos enlaces de afiliado. Cuando lo hagamos, lo verás marcado en cada producto y te contaremos cuánto ganamos en términos generales. Tu precio no cambia.') + '</p></section>' +
        ctaPanel('¿Qué te sirve a ti?', 'Revisa tu casa en 3 minutos.', 'how_we_choose') +
      '</div>',
      mount: function (root) {
        root.querySelector('[data-action="checklist"]').addEventListener('click', function () {
          var txt = 'Encaja · Qué revisar antes de pagar\n\n' + checklist.map(function (c) { return '[ ] ' + c; }).join('\n') +
            '\n\nEncaja orienta, no certifica. Cualquier intervención en tu tablero debe hacerla un instalador autorizado SEC.\n';
          var a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' }));
          a.download = 'encaja-checklist-antes-de-pagar.txt';
          document.body.appendChild(a); a.click(); a.remove();
          track('checklist_download');
        });
      }
    };
  }

  /* ---------- Técnicos SEC (S-12 a S-15) ---------- */
  function requestHref() { return atLeast('full') ? '#/instalar' : '#/tecnicos/solicitud'; }
  function coverageResult() {
    if (state.cobertura === null) return '';
    return state.cobertura
      ? '<div class="verifier__result verifier__result--ok">' + icon('circle-check', 20) + '<p>Hay técnicos SEC del piloto en tu comuna. Te contactan en 24 h hábiles.</p></div>'
      : '<div class="verifier__result verifier__result--no">' + icon('triangle-alert', 20) + '<p>Aún no hay técnicos en tu zona. Déjanos tu correo y te avisamos.</p></div>';
  }

  function viewTecnicos() {
    var sin = state.cobertura === false;
    return {
      title: 'Técnicos SEC',
      html: '<div class="container page">' +
        '<section class="split split--hero" aria-labelledby="tec-title">' +
          '<div class="page-title">' + eyebrow('Técnicos SEC') + '<h1 id="tec-title" class="t-h1">Que lo instale alguien autorizado</h1>' +
            '<p class="t-body c-secondary">Un técnico con licencia SEC verificada revisa tu instalación e instala tu kit. Encaja te conecta; no te cobra por el contacto.</p></div>' +
          '<div class="data-card data-card--shadow stack-3">' +
            '<form class="stack-3" id="form-cobertura" novalidate aria-labelledby="cob-title">' +
              '<h2 id="cob-title" class="t-h3">¿Hay técnicos en tu comuna?</h2>' +
              field('comuna', 'Tu comuna', 'Ej: Ñuñoa', 'Solo la usamos para buscar técnicos cerca de ti.', 'text', 'address-level2', state.comuna ? ' value="' + esc(state.comuna) + '"' : '') +
              '<button class="btn btn--secondary btn--block" type="submit">Verificar cobertura</button>' +
              '<div id="cobertura" aria-live="polite">' + coverageResult() + '</div>' +
            '</form>' +
            (state.cobertura === true ? '<a class="btn btn--primary btn--block" href="' + requestHref() + '" data-event="tech_request_start">Pedir un técnico</a>' : '') +
            (sin ? '<form class="stack-3" id="form-sin-cobertura" novalidate aria-label="Avísame cuando lleguen técnicos a mi comuna">' +
              field('correo-cobertura', 'Tu correo', 'Ej: nombre@correo.cl', 'Solo para avisarte cuando lleguemos a tu comuna.', 'email', 'email') +
              '<div class="stack-2">' + option('checkbox', 'consent-cobertura', 'si', 'Acepto que me avisen por correo', '', false) + errorMsg('consent-cobertura-error', 'Marca la casilla para que podamos avisarte.', true) + '</div>' +
              '<button class="btn btn--primary btn--block" type="submit">Avísame</button><div id="cob-status" aria-live="polite" class="stack-3"></div></form>' : '') +
          '</div>' +
        '</section>' +
        (sin ? alertBox('info', 'Aún no llegamos a tu comuna', 'Tu comuna nos ayuda a decidir dónde sumar técnicos primero.') : '') +
        '<section class="section" aria-labelledby="cuando"><h2 id="cuando" class="t-h2">Cuándo necesitas un técnico</h2>' +
          '<ul class="icon-list icon-list--warn">' + ['No tienes diferencial o no sabes si lo tienes', 'El tablero no está rotulado', 'Hay que abrir la caja y no sabes qué cable es cuál', 'Un cable, enchufe o interruptor se calienta'].map(function (t) {
            return '<li>' + icon('triangle-alert') + '<span>' + t + '</span></li>';
          }).join('') + '</ul></section>' +
        '<section class="panel panel--md"><h2 class="t-h3">Por qué un técnico SEC</h2><p class="t-body-sm c-secondary">Una instalación hecha sin un técnico autorizado puede traer multas de más de $2 millones y la pérdida de tu seguro. Un técnico SEC responde por su trabajo.</p></section>' +
        '<section class="section" aria-labelledby="tec-como"><h2 id="tec-como" class="t-h2">Cómo funciona</h2>' +
          steps([['Haces el diagnóstico', 'En 3 minutos, desde tu celular.'], ['Pides el técnico', 'Tu solicitud llega con tu kit y tus respuestas.'], ['Te contacta', 'Dentro del plazo indicado.'], ['Acuerdas la visita', 'Directamente con el técnico.']]) + '</section>' +
        '<div class="split">' +
          '<section class="data-card" aria-labelledby="costo"><h2 id="costo" class="t-h3">Cuánto cuesta</h2>' +
            rows([['Visita de diagnóstico', '<span class="t-data">$ 15.000 – $ 35.000</span>'], ['Declaración TE1 (si corresponde)', '<span class="t-data">$ 70.000 – $ 300.000</span>']]) +
            '<p class="t-caption c-secondary">Rangos de referencia con fuente y fecha por confirmar. Nunca un precio único: el valor final lo confirma el técnico.</p></section>' +
          '<section class="data-card" aria-labelledby="recibe"><h2 id="recibe" class="t-h3">Qué recibe el técnico</h2>' +
            '<ul class="icon-list icon-list--ok">' + ['Tus respuestas del diagnóstico', 'Tu kit recomendado', 'Tu contacto, solo si aceptas compartirlo'].map(function (t) { return '<li>' + icon('circle-check') + '<span>' + t + '</span></li>'; }).join('') + '</ul></section>' +
        '</div>' +
        alertBox('info', 'Encaja te conecta; el técnico responde por la instalación', 'Revisa los <a href="#/terminos">Términos</a> para saber qué cubre cada uno.') +
      '</div>',
      mount: function (root) {
        var form = root.querySelector('#form-cobertura');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var v = form.querySelector('#comuna').value.trim();
          if (!v) { setFieldError('comuna', 'Escribe tu comuna para verificar.'); form.querySelector('#comuna').focus(); return; }
          setFieldError('comuna', null);
          state.comuna = capitaliza(v);
          state.cobertura = C.COMUNAS_PILOTO.indexOf(normaliza(v)) !== -1;
          // Zero PII: la comuna no entra al dataLayer.
          track('coverage_check', { coverage: state.cobertura ? 'con_cobertura' : 'sin_cobertura' });
          rerender();
          var next = document.querySelector(state.cobertura ? '[data-event="tech_request_start"]' : '#correo-cobertura');
          if (next) next.focus();
        });
        var notify = root.querySelector('#form-sin-cobertura');
        if (notify) {
          bindEmailConsentForm(notify, 'correo-cobertura', 'consent-cobertura-si', 'consent-cobertura-error', function () {
            track('notify_me', { topic: 'cobertura_tecnicos' });
            submitForm('coverage_waitlist', { comuna: state.comuna, email: notify.querySelector('#correo-cobertura').value.trim() }).then(function () {
              notify.querySelector('#cob-status').innerHTML = alertBox('success', 'Listo, te avisaremos', 'Te escribiremos cuando sumemos técnicos en tu comuna.') + previewNotice();
              notify.querySelector('button[type="submit"]').disabled = true;
            });
          });
        }
      }
    };
  }

  function requestForm(help, consentText) {
    return '<form id="form-solicitud" class="stack-6" novalidate>' +
      '<fieldset class="stack-3"><legend class="t-h3">¿Cuándo te acomoda que te contacten?</legend>' +
        '<div class="options" role="radiogroup" aria-label="Horario de contacto">' +
          option('radio', 'ventana', 'manana', 'Mañana', 'De 9:00 a 13:00 h', state.ventana === 'manana') +
          option('radio', 'ventana', 'tarde', 'Tarde', 'De 14:00 a 19:00 h', state.ventana === 'tarde') +
        '</div></fieldset>' +
      field('contacto', 'Correo o teléfono', 'Ej: +56 9 ···· ····', help, 'text', 'email') +
      '<div class="stack-2">' + option('checkbox', 'consent-tecnico', 'si', consentText, 'Solo para esta solicitud. Puedes pedir que borremos tus datos.', false) +
        errorMsg('consent-tecnico-error', 'Necesitamos tu consentimiento para enviar la solicitud.', true) + '</div>' +
      '<button class="btn btn--primary btn--block" type="submit">Enviar solicitud</button>' +
      '<p class="note t-caption">' + icon('info', 16) + '<span>Te contactan dentro de 24 h hábiles. El técnico responde por la instalación.</span></p>' +
      '</form>';
  }
  function pickAnswers() { var o = {}; KEYS.forEach(function (k) { o[k] = state[k]; }); return o; }
  function bindRequestForm(root, done) {
    var form = root.querySelector('#form-solicitud');
    form.addEventListener('change', function (e) { if (e.target.name === 'ventana') state.ventana = e.target.value; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      var contacto = form.querySelector('#contacto').value.trim();
      var esFono = /^\+?[\d\s]{8,15}$/.test(contacto);
      if (!contacto) { setFieldError('contacto', 'Escribe un correo o teléfono para que el técnico te contacte.'); ok = false; }
      else if (!validEmail(contacto) && !esFono) { setFieldError('contacto', 'Revisa el dato: usa un correo (nombre@correo.cl) o un teléfono (+56 9 …).'); ok = false; }
      else setFieldError('contacto', null);
      var consent = form.querySelector('#consent-tecnico-si');
      form.querySelector('#consent-tecnico-error').hidden = consent.checked;
      if (!consent.checked) ok = false;
      if (!ok) { (form.querySelector('[aria-invalid="true"]') || consent).focus(); return; }
      var kit = complete(state) ? buildKit(state) : null;
      // Zero PII: comuna y contacto NO entran al dataLayer.
      track('generate_lead', { lead_source: atLeast('full') ? 'marketplace' : 'piloto', coverage: state.cobertura ? 'con_cobertura' : 'sin_cobertura', contact_window: state.ventana, kit_type: kit ? kit.type : 'sin_diagnostico', risk_shown: kit ? isRisk(state) : false });
      submitForm('tech_request', { comuna: state.comuna, contacto: contacto, ventana: state.ventana, respuestas: pickAnswers(), kit: kit ? kit.type : null }).then(done);
    });
  }
  function kitSummary() {
    if (!complete(state)) return 'Sin diagnóstico';
    return buildKit(state).pieces.map(function (p, i) { return i ? p.titulo.charAt(0).toLowerCase() + p.titulo.slice(1) : p.titulo; }).join(' + ');
  }
  var VENTANA = { manana: 'Mañana, 9:00 a 13:00 h', tarde: 'Tarde, 14:00 a 19:00 h' };

  function viewSolicitud() {
    var back = complete(state) ? ['#/resultado', 'Volver a tu kit'] : ['#/tecnicos', 'Volver a Técnicos SEC'];
    return {
      title: 'Solicitud de técnico',
      html: '<div class="container page page--form">' +
        '<a class="link-inline" href="' + back[0] + '">' + icon('chevron-left', 20) + back[1] + '</a>' +
        '<div class="page-title">' + eyebrow('Técnicos SEC') + '<h1 class="t-h1">Pide un técnico SEC</h1><p class="t-body c-secondary">Tu solicitud llega con tus respuestas del diagnóstico y tu kit.</p></div>' +
        '<section class="data-card" aria-labelledby="zona"><h2 id="zona" class="t-h3">Tu zona</h2>' +
          rows([['Comuna', esc(state.comuna)], ['Cobertura', 'Técnicos del piloto disponibles']]) +
          '<a class="link-inline" href="#/tecnicos">Cambiar comuna</a></section>' +
        requestForm('Lo usará solo el técnico para coordinar la visita.', 'Acepto compartir mi diagnóstico, mi kit y mi contacto con el técnico') +
      '</div>',
      mount: function (root) {
        bindRequestForm(root, function (r) {
          state.lastForm = { tipo: 'solicitud', preview: r.preview };
          location.hash = '#/tecnicos/enviada';
        });
      }
    };
  }

  function viewEnviada() {
    return {
      title: 'Solicitud enviada',
      html: '<div class="container page page--form">' +
        statusHead('circle-check', 'Recibimos tu solicitud', 'Un técnico SEC del piloto te contactará dentro de 24 h hábiles, en la ' + (state.ventana === 'manana' ? 'mañana' : 'tarde') + '.') +
        previewNotice() +
        '<section class="data-card" aria-labelledby="tu-sol"><h2 id="tu-sol" class="t-h3">Tu solicitud</h2>' +
          rows([['Comuna', esc(state.comuna || '—')], ['Horario', VENTANA[state.ventana]], ['Kit', kitSummary()]]) + '</section>' +
        alertBox('info', 'Antes de comprar', 'Espera la revisión del técnico: así compras solo lo que tu instalación necesita.') +
        '<div><a class="btn btn--secondary" href="' + (complete(state) ? '#/resultado' : '#/') + '">' + (complete(state) ? 'Volver a mi kit' : 'Volver al inicio') + '</a></div>' +
      '</div>'
    };
  }

  /* ---------- Ayuda, Sobre, Legal, Empresas ---------- */
  function viewFaq() {
    var all = [];
    C.FAQ.forEach(function (g) { all = all.concat(g.items); });
    var first = true;
    return {
      title: 'Preguntas frecuentes', cta: true, ld: faqLd(all),
      html: '<div class="container page page--narrow">' +
        '<div class="page-title">' + eyebrow('Ayuda') + '<h1 class="t-h1">Preguntas frecuentes</h1></div>' +
        C.FAQ.map(function (g, gi) {
          return '<section class="section section--tight" aria-labelledby="faq-g' + gi + '"><h2 id="faq-g' + gi + '" class="t-h3">' + g.grupo + '</h2><div>' +
            g.items.map(function (it) { var o = first; first = false; return accordion(it.q, it.a, o); }).join('') + '</div></section>';
        }).join('') +
        ctaPanel('¿Te quedó alguna duda?', 'Lo más rápido es probar: revisa tu casa en 3 minutos.', 'faq') +
      '</div>'
    };
  }

  function viewSobre() {
    return {
      title: 'Sobre Encaja', cta: true,
      html: '<div class="container page page--narrow">' +
        '<div class="page-title">' + eyebrow('Sobre Encaja') + '<h1 class="t-h1">Domótica que sí funciona en tu casa</h1></div>' +
        '<section class="prose"><h2 class="t-h2">Por qué existimos</h2><p class="t-body c-secondary">Mucha gente compra un interruptor o un relé inteligente que no calza con su instalación. Encaja te dice qué funciona antes de comprar.</p></section>' +
        '<section class="prose"><h2 class="t-h2">Qué somos</h2><p class="t-body c-secondary">Un recomendador independiente hecho en Chile. No vendemos productos.</p></section>' +
        '<section class="section"><h2 class="t-h2">Nuestros principios</h2>' +
          steps([['Seguridad primero', MVP ? 'Si vemos un riesgo, te recomendamos consultar a ' + TEC_SEC + ' antes de comprar.' : 'Si vemos un riesgo, te recomendamos un técnico antes que cualquier compra.'], ['Explicar cada recomendación', 'Cada equipo te dice por qué te sirve.'], ['Independencia visible', 'Declaramos nuestros enlaces de afiliado y cómo elegimos.']], true) + '</section>' +
        '<section class="prose"><h2 class="t-h2">Quiénes somos</h2><p class="t-body c-secondary">[CONTENIDO PENDIENTE] El equipo detrás del proyecto.</p></section>' +
        ctaPanel('Prueba Encaja', 'Revisa tu casa en 3 minutos.', 'about') +
      '</div>'
    };
  }

  function viewLegal(title, sections) {
    return {
      title: title,
      html: '<div class="container page page--narrow">' +
        '<div class="page-title">' + eyebrow('Legal') + '<h1 class="t-h1">' + title + '</h1><p class="t-caption c-secondary">Última actualización: pendiente.</p></div>' +
        alertBox('warning', 'Borrador pendiente de revisión legal', 'Estructura de trabajo. No publicar sin revisión de un abogado.') +
        sections.map(function (s) { return '<section class="prose"><h2 class="t-h3">' + s[0] + '</h2><p class="t-body c-secondary">' + s[1] + '</p></section>'; }).join('') +
      '</div>'
    };
  }

  function viewEmpresas() {
    return {
      title: 'Para empresas',
      html: '<div class="container page">' +
        '<div>' + badge('Sin publicar · camino C') + '</div>' +
        '<div class="page-title">' + eyebrow('Para empresas') + '<h1 class="t-h1">Pre-diagnóstico eléctrico para tus propiedades</h1>' +
          '<p class="t-body c-secondary">Para inmobiliarias, corredoras de arriendo y aseguradoras: detecta riesgos eléctricos antes de que se conviertan en siniestros.</p></div>' +
        '<ul class="cards cards--3">' +
          card({ etiqueta: 'PARA', titulo: 'Inmobiliarias', texto: 'Entrega viviendas con un diagnóstico de la instalación.', enlace: 'Conversemos', href: '#/empresas' }) +
          card({ etiqueta: 'PARA', titulo: 'Corredoras de arriendo', texto: 'Ofrece domótica sin obra a tus arrendatarios.', enlace: 'Conversemos', href: '#/empresas' }) +
          card({ etiqueta: 'PARA', titulo: 'Aseguradoras', texto: 'Identifica viviendas con riesgo eléctrico.', enlace: 'Conversemos', href: '#/empresas' }) +
        '</ul>' +
        '<form class="data-card stack-4 page--form" id="form-empresas" novalidate aria-labelledby="conv">' +
          '<h2 id="conv" class="t-h3">Conversemos</h2>' +
          field('empresa', 'Empresa', 'Ej: Inmobiliaria del Sur', '', 'text', 'organization') +
          field('correo-empresa', 'Correo de trabajo', 'Ej: nombre@empresa.cl', '', 'email', 'email') +
          '<fieldset class="stack-3"><legend class="t-label">Tipo de empresa</legend><div class="options" role="radiogroup" aria-label="Tipo de empresa">' +
            option('radio', 'tipo-empresa', 'inmobiliaria', 'Inmobiliaria', '', true) + option('radio', 'tipo-empresa', 'corredora', 'Corredora de arriendo', '', false) + option('radio', 'tipo-empresa', 'aseguradora', 'Aseguradora', '', false) +
          '</div></fieldset>' +
          '<div><button class="btn btn--primary" type="submit">Enviar</button></div>' +
          '<div id="empresas-status" aria-live="polite" class="stack-3"></div>' +
        '</form>' +
      '</div>',
      mount: function (root) {
        root.querySelectorAll('.card__link').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); root.querySelector('#empresa').focus(); }); });
        var form = root.querySelector('#form-empresas');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var ok = true;
          var emp = form.querySelector('#empresa').value.trim(), mail = form.querySelector('#correo-empresa').value.trim();
          if (!emp) { setFieldError('empresa', 'Escribe el nombre de tu empresa.'); ok = false; } else setFieldError('empresa', null);
          if (!validEmail(mail)) { setFieldError('correo-empresa', 'Escribe un correo de trabajo válido.'); ok = false; } else setFieldError('correo-empresa', null);
          if (!ok) { form.querySelector('[aria-invalid="true"]').focus(); return; }
          var tipo = form.querySelector('input[name="tipo-empresa"]:checked').value;
          track('b2b_lead', { company_type: tipo });
          submitForm('b2b_lead', { empresa: emp, correo: mail, tipo: tipo }).then(function () {
            form.querySelector('#empresas-status').innerHTML = alertBox('success', 'Gracias, te escribiremos', 'Te contactaremos para conversar sobre tus propiedades.') + previewNotice();
            form.querySelector('button[type="submit"]').disabled = true;
          });
        });
      }
    };
  }

  /* ---------- Mi kit guardado (S-21) ---------- */
  function viewMiKit() {
    var saved = storeGet('encaja.kit.v1');
    if (!saved || !saved.respuestas) {
      return { title: 'Mi kit guardado', html: '<div class="container page page--narrow">' +
        '<div class="page-title">' + eyebrow('Tu kit guardado') + '<h1 class="t-h1">Aún no guardas un kit</h1><p class="t-body c-secondary">Haz el diagnóstico y guarda tu kit para tenerlo a mano cuando compres.</p></div>' +
        ctaPanel('Revisa tu casa en 3 minutos', 'Te decimos qué funciona con tu instalación.', 'saved_kit_empty') + '</div>' };
    }
    var s = Object.assign({}, saved.respuestas, { origen: saved.origen || null });
    var kit = buildKit(s);
    return {
      title: 'Mi kit guardado',
      html: '<div class="container page page--narrow">' +
        '<div class="page-title">' + eyebrow('Tu kit guardado') + '<h1 class="t-h1">Tu kit compatible</h1><p class="t-caption c-secondary">Guardado el ' + esc(saved.fecha) + '</p></div>' +
        '<div class="chips">' + houseChips(s).map(chip).join('') + '</div>' +
        alertBox('info', 'Revisa los precios en la tienda', 'Los botones abren la búsqueda del modelo de referencia; los precios pueden haber cambiado desde que guardaste tu kit.') +
        '<div class="kit-list">' + kit.pieces.map(function (p) { return kitPiece(p); }).join('') + '</div>' +
        '<section class="section section--tight" aria-labelledby="mk-compra"><h2 id="mk-compra" class="t-h3">¿Dónde lo compro?</h2>' + buyList(kit) + '</section>' +
        '<div class="cta-actions">' +
          '<a class="btn btn--secondary" href="#/diagnostico/paso-1" data-action="redo">Rehacer el diagnóstico</a>' +
          (MVP ? '' : '<a class="btn btn--primary" href="#/tecnicos" data-event="sec_help_click" data-cta-location="saved_kit">Quiero ayuda de un técnico</a>') +
        '</div>' +
      '</div>',
      mount: function (root) {
        KEYS.forEach(function (k) { if (!state[k]) state[k] = s[k]; });
        bindAffiliate(root, kit, 'saved_kit');
      }
    };
  }

  /* =========================================================
     Vistas · Diagnóstico (D-01 a D-07)
     ========================================================= */
  function progress(step) {
    var segs = '';
    for (var i = 1; i <= TOTAL; i++) segs += '<span class="progress__seg' + (i <= step ? ' progress__seg--done' : '') + '"></span>';
    return '<div class="progress" role="progressbar" aria-label="Progreso del diagnóstico" aria-valuemin="0" aria-valuemax="' + TOTAL + '" aria-valuenow="' + step + '" aria-valuetext="Paso ' + step + ' de ' + TOTAL + '">' +
      '<p class="t-caption c-secondary" aria-hidden="true">Paso ' + step + ' de ' + TOTAL + '</p>' +
      '<div class="progress__track" aria-hidden="true">' + segs + '</div></div>';
  }

  function origenIndicator() {
    var o = state.origen;
    if (!o) return '';
    return '<div class="stack-2">' + alertBox('info', 'Vienes desde “' + o.label + '”', o.texto) +
      '<button class="link-inline" type="button" data-action="clear-origen">' + (o.tipo === 'solucion' ? 'Empezar sin categoría' : 'Empezar sin kit') + '</button></div>';
  }

  function viewStep(n) {
    var st = STEPS[n - 1];
    var back = n === 1 ? '#/' : '#/diagnostico/paso-' + (n - 1);
    var qs = st.questions.map(function (q, i) {
      var titleId = 'q-' + q.key;
      var heading = i === 0 ? '<h1 id="' + titleId + '" class="t-h2 t-h1-lg">' + q.title + '</h1>' : '<h2 id="' + titleId + '" class="t-h3">' + q.title + '</h2>';
      return '<fieldset class="stack-4" data-question="' + q.key + '">' +
        '<legend class="stack-2">' + (i === 0 ? '<span class="t-caption eyebrow legend__eyebrow">' + st.eyebrow + '</span>' : '') + heading + '</legend>' +
        (st.alert && i === 0 ? alertBox(st.alert[0], st.alert[1], st.alert[2]) : '') +
        '<div class="options" role="radiogroup" aria-labelledby="' + titleId + '" aria-required="true" data-group="' + q.key + '">' +
          q.options.map(function (o) { return option('radio', q.key, o.v, o.t, o.h, state[q.key] === o.v); }).join('') +
        '</div>' + errorMsg(q.key + '-error', 'Elige una opción para seguir.', true) +
      '</fieldset>';
    }).join('');
    var guide = st.guide ? '<div id="guia-neutro"' + (state.neutro === 'no_seguro' ? '' : ' hidden') + '>' + guideReference() + '</div>' : '';
    return {
      title: 'Diagnóstico · Paso ' + n + ' de ' + TOTAL, layout: 'diag', stepN: n,
      html: '<div class="container page page--form">' +
        '<a class="link-inline" href="' + back + '"' + (n === 1 ? '' : ' aria-label="Paso anterior: volver al paso ' + (n - 1) + '"') + '>' + icon('chevron-left', 20) + (n === 1 ? 'Volver al inicio' : 'Paso anterior') + '</a>' +
        progress(n) + (n === 1 ? origenIndicator() : '') +
        '<form id="form-paso" class="stack-6" novalidate>' + qs + guide +
          '<div class="actions"><a class="btn btn--secondary" href="' + back + '">Atrás</a>' +
          '<button class="btn btn--primary" type="submit">' + (n === TOTAL ? 'Ver mi kit' : 'Continuar') + '</button></div>' +
        '</form>' +
      '</div>',
      mount: function (root) {
        var form = root.querySelector('#form-paso');
        var guideEl = root.querySelector('#guia-neutro');
        form.addEventListener('change', function (e) {
          var key = e.target.name; if (!key) return;
          state[key] = e.target.value;
          setGroupError(root.querySelector('[data-group="' + key + '"]'), key + '-error', false);
          if (guideEl && key === 'neutro') guideEl.hidden = state.neutro !== 'no_seguro';
        });
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var missing = st.questions.filter(function (q) { return !state[q.key]; });
          st.questions.forEach(function (q) { setGroupError(root.querySelector('[data-group="' + q.key + '"]'), q.key + '-error', !state[q.key]); });
          if (missing.length) { var f = root.querySelector('input[name="' + missing[0].key + '"]'); if (f) f.focus(); track('diagnostic_step_error', { step_number: n }); return; }
          var answers = {};
          st.questions.forEach(function (q) { answers['answer_' + q.key] = state[q.key]; });
          track('diagnostic_step_complete', Object.assign({ step_number: n, step_name: st.name, entry_origin: state.origen ? state.origen.key : 'directo' }, answers));
          if (n === TOTAL) { track('diagnostic_complete', { entry_origin: state.origen ? state.origen.key : 'directo' }); location.hash = '#/resultado'; }
          else location.hash = '#/diagnostico/paso-' + (n + 1);
        });
      }
    };
  }

  function showDialog(html) {
    var host = document.getElementById('dialogs');
    host.innerHTML = html;
    var dlg = host.querySelector('dialog');
    var opener = document.activeElement;
    dlg.addEventListener('close', function () { host.innerHTML = ''; if (opener && document.contains(opener)) opener.focus(); });
    dlg.showModal();
    var first = dlg.querySelector('input'); if (first) first.focus();
    return dlg;
  }

  /* D-07 · Salir del diagnóstico (¿guardar avance?) */
  function openExitDialog() {
    var step = currentView && currentView.stepN ? currentView.stepN : 0;
    var dlg = showDialog('<dialog class="dialog dialog--sheet" id="dlg-salir" aria-labelledby="dlg-salir-title">' +
      '<form class="dialog__body" novalidate id="form-salir">' +
        '<div class="dialog__head"><h2 id="dlg-salir-title" class="t-h3">¿Quieres guardar tu avance?</h2>' +
          '<button class="icon-button" type="button" data-close aria-label="Seguir con el diagnóstico">' + icon('x') + '</button></div>' +
        '<p class="t-body-sm c-secondary">Te enviamos un enlace por correo para seguir donde quedaste.</p>' +
        field('correo-avance', 'Tu correo', 'Ej: nombre@correo.cl', '', 'email', 'email') +
        '<div class="stack-2">' + option('checkbox', 'consent-avance', 'si', 'Acepto recibir el enlace por correo', '', false) + errorMsg('consent-avance-error', 'Marca la casilla para enviarte el enlace.', true) + '</div>' +
        '<button class="btn btn--primary btn--block" type="submit">Guardar y salir</button>' +
        '<button class="btn btn--secondary btn--block" type="button" data-exit-nosave>Salir sin guardar</button>' +
      '</form></dialog>');
    var form = dlg.querySelector('#form-salir');
    dlg.querySelector('[data-close]').addEventListener('click', function () { dlg.close(); });
    dlg.querySelector('[data-exit-nosave]').addEventListener('click', function () {
      track('diagnostic_exit', { step_number: step, saved: false }); dlg.close(); location.hash = '#/';
    });
    bindEmailConsentForm(form, 'correo-avance', 'consent-avance-si', 'consent-avance-error', function () {
      track('diagnostic_exit', { step_number: step, saved: true });
      submitForm('save_progress', { email: form.querySelector('#correo-avance').value.trim(), respuestas: pickAnswers(), paso: step }).then(function (r) {
        dlg.close();
        location.hash = '#/';
        setTimeout(function () {
          announce(r.preview ? 'Tu avance queda guardado mientras no cierres esta pestaña. El envío por correo aún no está conectado.' : 'Te enviamos el enlace para seguir donde quedaste.');
        }, 300);
      });
    });
  }

  /* =========================================================
     Vistas · Resultado (MVP R-01 a R-04 · PMV P-01 · Full F-01)
     ========================================================= */
  function buyList(kit) {
    return '<div class="buy-list">' + kit.pieces.map(function (p, i) {
      return '<div class="buy-item"><div class="buy-item__product"><p class="t-label">' + p.titulo + '</p><p class="t-data">' + p.modelos.join(' · ') + '</p></div>' +
        '<a class="btn btn--secondary" href="' + mlUrl(p.modelos[0]) + '" target="_blank" rel="noopener nofollow" data-affiliate="1" data-product-id="' + p.id + '" data-position="' + (i + 1) + '" data-link-type="busqueda_referencia">' +
          'Ver referencia en Mercado Libre' + icon('external-link', 16) + '<span class="visually-hidden"> (se abre en otra pestaña)</span></a></div>';
    }).join('') + '</div>';
  }
  function bindAffiliate(root, kit, placement) {
    root.querySelectorAll('[data-affiliate]').forEach(function (a) {
      a.addEventListener('click', function () {
        track('affiliate_click', { kit_type: kit.type, product_id: a.getAttribute('data-product-id'), position: Number(a.getAttribute('data-position')), merchant: 'mercado_libre', link_type: a.getAttribute('data-link-type'), placement: placement, risk_shown: isRisk(state) });
      });
    });
  }

  function productCard(p, piece, i) {
    return '<div class="product-card">' +
      '<span class="product-card__thumb" aria-hidden="true">' + icon('image') + '</span>' +
      '<div class="product-card__detail">' +
        '<p class="t-label">' + p.nombre + '</p>' +
        '<p class="t-data">' + clp(p.precio) + '</p>' +
        '<p class="t-caption c-secondary">Precio de referencia · ' + C.FECHA_PRECIOS + '</p>' +
        '<p class="meta t-caption c-secondary">' + icon('info', 16) + 'Enlace de afiliado</p>' +
        (p.sec ? '<p class="meta meta--ok t-caption">' + icon('circle-check', 16) + 'Sello SEC informado</p>'
               : '<p class="meta meta--warn t-caption">' + icon('triangle-alert', 16) + 'Sello SEC no informado por el vendedor</p>') +
        '<a class="btn btn--secondary" href="' + mlUrl(p.q) + '" target="_blank" rel="sponsored noopener" data-affiliate="1" data-product-id="' + piece.id + '" data-position="' + (i + 1) + '" data-link-type="afiliado">Ver en Mercado Libre' +
          '<span class="visually-hidden">: ' + esc(p.nombre) + ' (se abre en otra pestaña)</span></a>' +
      '</div></div>';
  }
  function piecesWithProducts(kit) {
    return kit.pieces.map(function (piece) {
      var prods = productsFor(piece);
      var all = C.PRODUCTOS[piece.id] || [];
      var right = prods.length
        ? prods.map(function (p, i) { return productCard(p, piece, i); }).join('')
        : (all.length
          ? alertBox('info', 'Ningún producto cumple tus filtros', 'Quita un filtro para ver las publicaciones de esta pieza. Te dejamos el modelo de referencia.')
          : alertBox('info', 'Sin vendedores verificados por ahora', 'Te dejamos el modelo de referencia sin enlace mientras encontramos un vendedor nuevo con reputación verde.'));
      return '<div class="piece-row">' + kitPiece(piece) + '<div class="product-col"><p class="t-label">Dónde comprarlo</p>' + right + '</div></div>';
    }).join('');
  }
  function costCard(kit, full) {
    var c = kitCost(kit);
    if (!full) {
      return '<section class="data-card data-card--shadow" aria-labelledby="costo-kit"><h2 id="costo-kit" class="t-h3">Costo estimado del kit</h2>' +
        rows(c.rows.concat([['Total estimado', '<span class="t-data">' + clp(c.total) + '</span>', 'row--total']])) +
        '<p class="t-caption c-secondary">Precios de referencia al ' + C.FECHA_PRECIOS + '. Pueden cambiar en Mercado Libre.</p></section>';
    }
    return '<section class="data-card data-card--shadow" aria-labelledby="costo-total"><h2 id="costo-total" class="t-h3">Costo total estimado</h2>' +
      rows([['Kit recomendado', '<span class="t-data">' + clp(c.total) + '</span>'], ['Instalación en tu comuna', '<span class="t-data">' + clp(INSTALACION[0]) + ' – ' + clp(INSTALACION[1]) + '</span>'],
        ['Total estimado', rango(c.total), 'row--total']]) +
      '<p class="t-caption c-secondary">Rango con precios de referencia de Mercado Libre (' + C.FECHA_PRECIOS + ') y tarifas de técnicos de tu zona. El valor final lo confirma el técnico en la visita.</p></section>';
  }

  function filtersBlock() {
    return '<fieldset class="stack-3"><legend class="t-label">Prioriza equipos que…</legend><div class="kit-grid">' +
      option('checkbox', 'filtro', 'local', 'Funcionan sin internet', 'Control local', state.filtros.local) +
      option('checkbox', 'filtro', 'fisico', 'Siguen con el interruptor de pared', 'Botón físico', state.filtros.fisico) +
      '</div></fieldset>';
  }
  function bindFilters(root) {
    root.querySelectorAll('input[name="filtro"]').forEach(function (c) {
      c.addEventListener('change', function () {
        state.filtros[c.value] = c.checked;
        track('product_filter', { filter: c.value, enabled: c.checked });
        var host = root.querySelector('#piezas');
        if (host) { var k = buildKit(state); host.innerHTML = piecesWithProducts(k); bindAffiliate(host, k, 'result'); }
      });
    });
  }

  function fotoCard(s) {
    if (s.fotoConfirmada) return '<p class="note t-caption">' + icon('circle-check', 16) + '<span>Confirmaste la lectura de tu foto. Si algo cambia, <a href="#/diagnostico/paso-2">edita la respuesta del neutro</a>.</span></p>';
    var low = s.neutro === 'no_seguro';
    var msg = s.neutro === 'si' ? 'Vemos 3 cables y uno azul: probablemente tienes neutro. ¿Es correcto?'
      : s.neutro === 'no' ? 'Vemos 2 cables y ninguno azul o blanco: probablemente no tienes neutro. ¿Es correcto?'
      : 'No logramos ver con claridad si hay un cable azul o blanco en tu caja.';
    return '<section class="photo-confirm' + (low ? ' photo-confirm--low' : '') + '" aria-labelledby="foto-t">' +
      '<div class="photo-confirm__head"><span class="photo-confirm__icon">' + icon(low ? 'triangle-alert' : 'camera') + '</span>' +
        '<div class="stack-2"><h2 id="foto-t" class="t-label">Leímos tu foto de la caja</h2><p class="t-caption ' + (low ? 'c-warning' : 'c-secondary') + '">Lectura asistida · confianza ' + (low ? 'baja' : 'alta') + '</p></div></div>' +
      '<p class="t-body-sm">' + msg + '</p>' +
      '<div class="actions">' + (low
        ? '<a class="btn btn--primary" href="#/diagnostico/paso-2" data-action="foto-no">Responder la pregunta</a>'
        : '<a class="btn btn--secondary" href="#/diagnostico/paso-2" data-action="foto-no">No, corregir</a><button class="btn btn--primary" type="button" data-action="foto-ok">Sí, es correcto</button>') + '</div>' +
      '<p class="t-caption c-secondary">Si la foto y la regla no coinciden, gana la regla y te preguntamos a ti.</p></section>';
  }

  function saveKitLocal() {
    var d = new Date();
    var meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
    storeSet('encaja.kit.v1', { fecha: d.getDate() + '-' + meses[d.getMonth()] + '-' + d.getFullYear(), respuestas: pickAnswers(), origen: state.origen });
  }

  function viewResultado() {
    var s = state;
    var kit = buildKit(s);
    var risk = isRisk(s);
    var eco = ecosystemNote(s);
    var full = atLeast('full'), pmv = atLeast('pmv');

    var head = '<div class="stack-2">' + eyebrow('Tu resultado') + '<h1 class="t-h1">Tu kit compatible</h1></div>';
    var safety = risk
      ? '<div class="sec-derivation">' + riskAlert(s) + (MVP ? '' : '<a class="btn btn--primary" href="' + (full ? '#/instalar' : '#/tecnicos') + '" data-event="sec_help_click" data-cta-location="risk_alert">Quiero ayuda de un técnico</a>') + '</div>'
      : (full ? alertBox('success', 'Tu instalación es compatible', (s.neutro === 'si' ? 'Tienes neutro y diferencial de 30 mA.' : 'Tu kit funciona sin neutro y tienes diferencial de 30 mA.') + ' Puedes instalarlo tú o pedir un técnico SEC.') : okAlert());
    var chips = '<div class="stack-2"><div class="chips">' + houseChips(s).map(chip).join('') + '</div><a class="link-inline" href="#/diagnostico/paso-1">Ver y editar tus respuestas</a></div>';
    var kitTitle = '<h2 class="t-h2">' + (risk ? 'Tu kit, para después de la revisión' : 'Tu kit') + '</h2>';
    var asideCommon = '<section class="data-card data-card--subtle" aria-labelledby="eco"><h2 id="eco" class="t-label">' + eco[0] + '</h2><p class="t-body-sm c-secondary">' + eco[1] + '</p></section>' +
      '<section class="data-card data-card--brand" aria-labelledby="armamos"><h2 id="armamos" class="t-label c-brand">Cómo armamos tu kit</h2><p class="t-body-sm">Reglas de compatibilidad basadas en la RIC N°10' + (MVP ? '' : ', revisadas por un técnico SEC asesor') + '. Orientamos, no certificamos tu instalación.</p><a class="link-inline" href="#/como-elegimos">Cómo elegimos</a></section>';

    var mainHtml, aside;
    if (full) {
      var instalar = '<fieldset class="stack-3"><legend class="t-h3">¿Cómo quieres instalarlo?</legend><div class="options" role="radiogroup" aria-label="Cómo quieres instalarlo">' +
        option('radio', 'instalacion', 'tecnico', 'Instalar con técnico SEC', 'Visita, instalación y revisión de tu tablero. Técnicos verificados en tu comuna.', s.instalacion === 'tecnico') +
        option('radio', 'instalacion', 'yo', 'Lo instalo yo', 'Te dejamos la lista de compra con enlaces de Mercado Libre.', s.instalacion === 'yo') + '</div></fieldset>';
      mainHtml = head + fotoCard(s) + safety + scopeAlert(s) + chips + instalar +
        (s.instalacion === 'yo'
          ? '<h2 class="t-h2">Tu lista de compra</h2>' + filtersBlock() + '<div class="kit-list" id="piezas">' + piecesWithProducts(kit) + '</div>'
          : kitTitle + '<div class="kit-grid">' + kit.pieces.map(function (p) { return kitPiece(p); }).join('') + '</div>');
      aside = costCard(kit, true) +
        '<section class="data-card" aria-labelledby="zona-f"><h2 id="zona-f" class="t-h3">Técnicos en tu zona</h2>' +
          rows([['Comuna', esc(s.comuna || 'Ñuñoa')], ['Técnicos verificados activos', '4'], ['Respuesta habitual', 'Menos de 24 h']]) + '</section>' +
        '<a class="btn btn--primary btn--block" href="#/instalar" data-event="install_request_start">Instalar con técnico SEC</a>' +
        '<p class="note t-caption">' + icon('info', 16) + '<span>Encaja no te cobra por el contacto. El técnico te confirma el precio final antes de la visita.</span></p>';
    } else if (pmv) {
      mainHtml = head + safety + scopeAlert(s) +
        alertBox('info', 'Cómo ganamos dinero', 'Algunos enlaces son de afiliado: si compras, Mercado Libre nos paga una comisión. No cambia tu precio ni el orden de las recomendaciones.') +
        chips + kitTitle + filtersBlock() + '<div class="kit-list" id="piezas">' + piecesWithProducts(kit) + '</div>';
      aside = costCard(kit, false) +
        '<section class="data-card data-card--brand" aria-labelledby="no-compras"><h2 id="no-compras" class="t-h3">¿No compras hoy?</h2><p class="t-body-sm c-secondary">Te enviamos el kit con los enlaces vigentes para que compres cuando quieras.</p>' +
          '<button class="btn btn--secondary btn--block" type="button" data-action="save-kit-modal">Guardar por correo</button></section>' +
        '<section class="data-card" aria-labelledby="tec-pmv"><h2 id="tec-pmv" class="t-h3">¿Prefieres que lo instale un técnico?</h2><p class="t-body-sm c-secondary">Disponible en las comunas del piloto. Encaja no te cobra por el contacto.</p>' +
          '<a class="btn btn--secondary btn--block" href="#/tecnicos" data-event="sec_help_click" data-cta-location="aside">Quiero ayuda de un técnico</a></section>' + asideCommon;
    } else {
      mainHtml = head + safety + scopeAlert(s) + chips + kitTitle +
        '<div class="kit-list">' + kit.pieces.map(function (p) { return kitPiece(p); }).join('') + '</div>' +
        '<section class="panel panel--md" aria-labelledby="compra-title"><h2 id="compra-title" class="t-h3">¿Dónde lo compro?</h2>' +
          '<p class="t-body-sm c-secondary">' + (risk ? 'Te sugerimos comprar después de que ' + TEC_SEC + ' revise tu tablero. ' : '') + 'Cada botón abre en Mercado Libre la búsqueda del modelo de referencia, en una pestaña nueva.</p>' +
          buyList(kit) + '</section>' +
        '<form class="data-card stack-4" id="form-guardar" novalidate aria-labelledby="guardar-title">' +
          '<div class="stack-2"><h2 id="guardar-title" class="t-h3">Guarda tu kit</h2><p class="t-body-sm c-secondary">Te lo enviamos por correo para que lo tengas a mano cuando compres.</p></div>' +
          field('correo-kit', 'Tu correo', 'Ej: nombre@correo.cl', '', 'email', 'email') +
          '<div class="stack-2">' + option('checkbox', 'consent-kit', 'si', 'Acepto recibir mi kit por correo', '', false) + errorMsg('consent-kit-error', 'Marca la casilla para que podamos enviarte el kit.', true) + '</div>' +
          '<div><button class="btn btn--secondary" type="submit">Guardar mi kit</button></div>' +
          '<div id="guardar-status" aria-live="polite" class="stack-3"></div>' +
        '</form>';
      aside = asideCommon;
    }

    return {
      title: 'Tu kit compatible',
      html: '<div class="container page"><div class="result"><div class="result__main">' + mainHtml + '</div>' +
        '<aside class="result__aside" aria-label="' + (full || pmv ? 'Costo y próximos pasos' : 'Tu app y cómo armamos tu kit') + '">' + aside + '</aside></div></div>',
      mount: function (root) {
        track('kit_view', { kit_type: kit.type, kit_items: kit.pieces.length, entry_origin: s.origen ? s.origen.key : 'directo', housing: s.vivienda, ecosystem: s.ecosistema, goal: s.objetivo });
        track(risk ? 'sec_derivation_shown' : 'safety_ok_shown', { risk_reason: risk ? 'diferencial_' + s.diferencial : 'none' });
        bindAffiliate(root, kit, 'result');
        var guardar = root.querySelector('#form-guardar');
        if (guardar) {
          bindEmailConsentForm(guardar, 'correo-kit', 'consent-kit-si', 'consent-kit-error', function () {
            saveKitLocal();
            track('kit_saved', { kit_type: kit.type, method: 'email' });
            submitForm('save_kit', { email: guardar.querySelector('#correo-kit').value.trim(), respuestas: pickAnswers(), kit: kit.type }).then(function (r) {
              guardar.querySelector('#guardar-status').innerHTML = r.preview
                ? alertBox('success', 'Guardamos tu kit en este navegador', 'Puedes verlo cuando quieras en <a href="#/mi-kit">Mi kit guardado</a>.') + previewNotice()
                : alertBox('success', 'Te enviamos tu kit', 'Revisa tu correo. También lo tienes en <a href="#/mi-kit">Mi kit guardado</a>.');
              guardar.querySelector('button[type="submit"]').disabled = true;
            });
          });
        }
        bindFilters(root);
        var modalBtn = root.querySelector('[data-action="save-kit-modal"]');
        if (modalBtn) modalBtn.addEventListener('click', function () { openSaveKitDialog(kit); });
        root.querySelectorAll('input[name="instalacion"]').forEach(function (r) {
          r.addEventListener('change', function () {
            state.instalacion = r.value; track('install_choice', { choice: r.value }); rerender();
            var el = document.querySelector('input[name="instalacion"]:checked'); if (el) el.focus();
          });
        });
        var fotoOk = root.querySelector('[data-action="foto-ok"]');
        if (fotoOk) fotoOk.addEventListener('click', function () { state.fotoConfirmada = true; track('photo_read_confirm', { result: 'correct' }); rerender(); });
        var fotoNo = root.querySelector('[data-action="foto-no"]');
        if (fotoNo) fotoNo.addEventListener('click', function () { track('photo_read_confirm', { result: 'corrected' }); });
      }
    };
  }

  /* P-02 · Guardar resultado (hoja / modal) */
  function openSaveKitDialog(kit) {
    var dlg = showDialog('<dialog class="dialog dialog--sheet" id="dlg-kit" aria-labelledby="dlg-kit-title">' +
      '<form class="dialog__body" novalidate id="form-kit-modal">' +
        '<div class="dialog__head"><h2 id="dlg-kit-title" class="t-h3">Guarda tu kit</h2><button class="icon-button" type="button" data-close aria-label="Cerrar">' + icon('x') + '</button></div>' +
        '<p class="t-body-sm c-secondary">Te enviamos el kit con los enlaces vigentes para que compres cuando quieras.</p>' +
        field('correo-modal', 'Tu correo', 'Ej: nombre@correo.cl', '', 'email', 'email') +
        '<div class="stack-2">' + option('checkbox', 'consent-modal', 'si', 'Enviarme el kit con los enlaces', 'Necesario para enviarte el correo.', true) + errorMsg('consent-modal-error', 'Marca la casilla para enviarte el kit.', true) + '</div>' +
        option('checkbox', 'recordatorio', 'si', 'Recuérdame mañana si no he comprado', 'Opcional. Un solo correo, sin publicidad.', false) +
        '<button class="btn btn--primary btn--block" type="submit">Enviar mi kit</button>' +
        '<p class="t-caption c-secondary">No compartimos tu correo. Puedes darte de baja con un clic.</p>' +
      '</form></dialog>');
    dlg.querySelector('[data-close]').addEventListener('click', function () { dlg.close(); });
    var form = dlg.querySelector('#form-kit-modal');
    bindEmailConsentForm(form, 'correo-modal', 'consent-modal-si', 'consent-modal-error', function () {
      var rec = form.querySelector('#recordatorio-si').checked;
      saveKitLocal();
      track('kit_saved', { kit_type: kit.type, method: 'email', reminder: rec });
      submitForm('save_kit', { email: form.querySelector('#correo-modal').value.trim(), recordatorio: rec, respuestas: pickAnswers(), kit: kit.type }).then(function (r) {
        state.lastForm = { tipo: 'kit', preview: r.preview, recordatorio: rec };
        dlg.close();
        location.hash = '#/kit-enviado';
      });
    });
  }

  /* P-03 · Kit enviado */
  function viewKitEnviado() {
    var lf = state.lastForm || {};
    return {
      title: 'Kit enviado',
      html: '<div class="container page page--form">' +
        statusHead('mail', 'Te enviamos tu kit', 'Revisa tu correo. Trae los enlaces y la fecha de los precios de referencia.') +
        previewNotice() +
        (lf.recordatorio ? alertBox('info', 'Recordatorio activado', 'Te escribiremos una sola vez mañana si aún no has comprado. Puedes cancelarlo desde el mismo correo.') : '') +
        '<div class="cta-actions"><a class="btn btn--secondary" href="#/resultado">Volver a mi kit</a><a class="btn btn--secondary" href="#/mi-kit">Ver mi kit guardado</a></div>' +
      '</div>'
    };
  }

  /* =========================================================
     Vistas · PMV: Súmate como técnico (P-05, P-06)
     ========================================================= */
  function viewSumate() {
    return {
      title: 'Súmate como técnico SEC',
      html: '<div class="container page page--form">' +
        '<div class="page-title">' + eyebrow('Para técnicos SEC') + '<h1 class="t-h1">Recibe clientes con el diagnóstico listo</h1>' +
          '<p class="t-body c-secondary">Cada solicitud llega con la foto de la caja, las respuestas del diagnóstico y la lista de compra. Tú decides si la tomas.</p></div>' +
        steps([['Inscríbete con tu número SEC', 'Toma 3 minutos.'], ['Verificamos tu licencia', 'Revisamos tu licencia en el registro SEC en hasta 3 días hábiles.'], ['Recibe solicitudes de tus comunas', 'Las aceptas o rechazas desde el correo.']], true) +
        '<form class="data-card stack-4" id="form-sumate" novalidate aria-labelledby="datos-prof">' +
          '<h2 id="datos-prof" class="t-h3">Tus datos profesionales</h2>' +
          field('licencia', 'Número de licencia SEC', 'Ej: 0000000', 'Lo verificamos en el registro público de la SEC.', 'text', 'off', ' inputmode="numeric"') +
          field('comunas-tec', 'Comunas donde trabajas', 'Ej: Ñuñoa, Providencia', '', 'text', 'off') +
          field('correo-tec', 'Correo de contacto', 'Ej: contacto@correo.cl', '', 'email', 'email') +
          '<fieldset class="stack-3"><legend class="t-label">Especialidades</legend><div class="options" data-group="especialidad">' +
            option('checkbox', 'especialidad', 'domotica', 'Domótica e iluminación', '', true) +
            option('checkbox', 'especialidad', 'tableros', 'Tableros y diferenciales', '', true) +
            option('checkbox', 'especialidad', 'te1', 'Declaración TE1', '', false) +
          '</div>' + errorMsg('especialidad-error', 'Elige al menos una especialidad.', true) + '</fieldset>' +
          '<div class="stack-2">' + option('checkbox', 'terminos-tec', 'si', 'Acepto los términos para técnicos', 'Incluye el lead fee y la política de datos de clientes.', false) + errorMsg('terminos-tec-error', 'Debes aceptar los términos para inscribirte.', true) + '</div>' +
          '<div><button class="btn btn--primary" type="submit">Enviar inscripción</button></div>' +
        '</form>' +
        alertBox('info', 'Tu inscripción queda en revisión', 'No recibirás solicitudes hasta verificar tu licencia. Te avisamos por correo.') +
      '</div>',
      mount: function (root) {
        var form = root.querySelector('#form-sumate');
        form.addEventListener('change', function (e) { if (e.target.name === 'especialidad') setGroupError(form.querySelector('[data-group="especialidad"]'), 'especialidad-error', false); });
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var ok = true;
          var lic = form.querySelector('#licencia').value.trim(), com = form.querySelector('#comunas-tec').value.trim(), mail = form.querySelector('#correo-tec').value.trim();
          if (!/^\d{4,10}$/.test(lic)) { setFieldError('licencia', 'Escribe solo los números de tu licencia SEC.'); ok = false; } else setFieldError('licencia', null);
          if (!com) { setFieldError('comunas-tec', 'Escribe al menos una comuna.'); ok = false; } else setFieldError('comunas-tec', null);
          if (!validEmail(mail)) { setFieldError('correo-tec', 'Escribe un correo válido.'); ok = false; } else setFieldError('correo-tec', null);
          var esp = form.querySelectorAll('input[name="especialidad"]:checked').length;
          setGroupError(form.querySelector('[data-group="especialidad"]'), 'especialidad-error', !esp); if (!esp) ok = false;
          var ter = form.querySelector('#terminos-tec-si').checked;
          form.querySelector('#terminos-tec-error').hidden = ter; if (!ter) ok = false;
          if (!ok) { (form.querySelector('[aria-invalid="true"]') || form.querySelector(!esp ? 'input[name="especialidad"]' : '#terminos-tec-si')).focus(); return; }
          // Zero PII: licencia, comunas y correo NO entran al dataLayer.
          track('technician_signup', { specialties: esp });
          submitForm('technician_signup', { licencia: lic, comunas: com, correo: mail, especialidades: esp }).then(function (r) {
            state.lastForm = { tipo: 'sumate', preview: r.preview, comunas: com, especialidades: esp };
            location.hash = '#/tecnicos/sumate/enviada';
          });
        });
      }
    };
  }
  function viewSumateEnviada() {
    var lf = state.lastForm && state.lastForm.tipo === 'sumate' ? state.lastForm : null;
    if (!lf) return { redirect: '#/tecnicos/sumate' };
    return {
      title: 'Inscripción en revisión',
      html: '<div class="container page page--form">' +
        statusHead('clock', 'Tu inscripción está en revisión', 'Verificamos tu licencia en el registro SEC en hasta 3 días hábiles. Te avisamos por correo.', 'info') +
        previewNotice() +
        '<section class="data-card" aria-labelledby="enviaste"><h2 id="enviaste" class="t-h3">Lo que enviaste</h2>' +
          rows([['Licencia SEC', 'Recibida'], ['Comunas', esc(lf.comunas)], ['Especialidades', lf.especialidades + (lf.especialidades === 1 ? ' seleccionada' : ' seleccionadas')]]) + '</section>' +
        '<section class="section"><h2 class="t-h2">Qué sigue</h2>' + steps([['Verificamos tu licencia', 'Si falta algo, te escribimos.'], ['Activas tu perfil', 'Eliges horarios y comunas.'], ['Recibes solicitudes', 'Las aceptas o rechazas desde el correo.']], true) + '</section>' +
        '<div><a class="btn btn--secondary" href="#/">Volver al inicio</a></div>' +
      '</div>'
    };
  }

  /* =========================================================
     Vistas · Full (F-02 a F-08)
     ========================================================= */
  function viewInstalar() {
    var kit = buildKit(state);
    var c = kitCost(kit);
    return {
      title: 'Instalar con técnico SEC',
      html: '<div class="container page"><div class="result"><div class="result__main">' +
        '<a class="link-inline" href="#/resultado">' + icon('chevron-left', 20) + 'Volver a mi kit</a>' +
        '<div class="page-title"><h1 class="t-h1">Instalar con técnico SEC</h1><p class="t-body c-secondary">Enviamos tu diagnóstico, la foto de tu caja y tu kit a los técnicos verificados de tu comuna. El primero que acepte te contacta.</p></div>' +
        '<section class="data-card" aria-labelledby="zona-i"><h2 id="zona-i" class="t-h3">Tu zona</h2>' +
          rows([['Comuna', esc(state.comuna || 'Ñuñoa')], ['Técnicos verificados activos', '4']]) + '<a class="link-inline" href="#/tecnicos">Cambiar comuna</a></section>' +
        requestForm('Se comparte solo con el técnico que acepte.', 'Acepto compartir mi diagnóstico, la foto y mi contacto con el técnico que acepte') +
      '</div><aside class="result__aside" aria-label="Costo y kit">' + costCard(kit, true) +
        '<section class="data-card" aria-labelledby="tu-kit-i"><h2 id="tu-kit-i" class="t-h3">Tu kit</h2>' + rows(kit.pieces.map(function (p, i) { return [p.titulo, c.rows[i][1]]; })) + '</section>' +
      '</aside></div></div>',
      mount: function (root) {
        bindRequestForm(root, function (r) { state.solicitud = 'buscando'; state.lastForm = { tipo: 'instalacion', preview: r.preview }; location.hash = '#/instalar/buscando'; });
      }
    };
  }

  function bindCancel(root) {
    var b = root.querySelector('[data-action="cancel-request"]');
    if (b) b.addEventListener('click', function () { state.solicitud = null; track('install_request_cancel'); location.hash = '#/resultado'; });
  }

  function viewBuscando() {
    if (!state.solicitud) return { redirect: '#/resultado' };
    var comuna = state.comuna || 'Ñuñoa';
    return {
      title: 'Buscando técnico',
      html: '<div class="container page page--form">' +
        statusHead('clock', 'Buscando un técnico en tu comuna', 'Enviamos tu solicitud a 4 técnicos verificados de ' + esc(comuna) + '. Suelen responder en menos de 24 h.', 'info') +
        previewNotice() +
        '<section class="section"><h2 class="visually-hidden">Estado de la solicitud</h2>' +
          '<ol class="steps steps--col">' +
            stepItem(1, 'Solicitud enviada', 'Hoy, ' + new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }) + ' h', true) +
            stepItem(2, 'Un técnico acepta', 'En curso: te avisamos por correo.') +
            stepItem(3, 'Te contacta para coordinar', 'En el horario que elegiste.') + '</ol></section>' +
        alertBox('info', 'Si nadie acepta en 48 h', 'Te avisamos y puedes ampliar la búsqueda a comunas cercanas o instalarlo tú con la lista de compra.') +
        '<div class="cta-actions"><button class="btn btn--secondary" type="button" data-action="cancel-request">Cancelar solicitud</button>' +
          '<a class="link-inline" href="#/instalar/aceptada">Ver cómo se ve cuando un técnico acepta (vista previa)</a></div>' +
      '</div>',
      mount: bindCancel
    };
  }

  function viewAceptada() {
    if (!state.solicitud) return { redirect: '#/resultado' };
    var c = kitCost(buildKit(state));
    return {
      title: 'Técnico aceptó',
      html: '<div class="container page page--form">' +
        statusHead('circle-check', 'Un técnico aceptó tu solicitud', 'Te contactará hoy en el horario que elegiste para coordinar la visita.') +
        '<section class="data-card" aria-labelledby="tu-sol-f"><h2 id="tu-sol-f" class="t-h3">Tu solicitud</h2>' +
          rows([['Técnico', '<a class="c-brand" href="#/tecnicos/' + C.TECNICO_EJEMPLO.id + '">Verificado SEC · ' + C.TECNICO_EJEMPLO.calificacion + '</a>'], ['Comuna', esc(state.comuna || 'Ñuñoa')], ['Contacto', 'Hoy, ' + (state.ventana === 'manana' ? 'de 9:00 a 13:00 h' : 'de 14:00 a 19:00 h')], ['Costo estimado', rango(c.total)]]) + '</section>' +
        '<section class="section"><h2 class="t-h2">Qué sigue</h2>' + steps([['Te contacta el técnico', 'Coordina la visita por el medio que elegiste.'], ['Visita e instalación', 'Revisa tu tablero, instala el kit y te explica cómo usarlo.'], ['Cuéntanos cómo te fue', 'Te enviaremos una encuesta corta después de la visita.']], true) +
          '<a class="link-inline" href="#/encuesta">Ver la encuesta post-instalación (vista previa)</a></section>' +
        alertBox('info', 'Encaja orienta, no certifica', 'El técnico responde por la instalación y, si corresponde, por la declaración TE1.') +
        '<div class="cta-actions"><a class="btn btn--secondary" href="#/resultado">Ver mi kit</a><button class="btn btn--secondary" type="button" data-action="cancel-request">Cancelar solicitud</button></div>' +
      '</div>',
      mount: function (root) { if (state.solicitud !== 'aceptada') { state.solicitud = 'aceptada'; track('install_request_accepted'); } bindCancel(root); }
    };
  }

  function viewEncuesta() {
    return {
      title: 'Encuesta post-instalación',
      html: '<div class="container page page--form">' +
        '<div class="page-title">' + eyebrow('Después de la visita') + '<h1 class="t-h1">¿Cómo te fue con la instalación?</h1></div>' +
        '<form id="form-csat" class="stack-6" novalidate>' +
          '<fieldset class="stack-3"><legend class="t-label">Califica de 1 a 5</legend>' +
            '<div class="options scale" role="radiogroup" aria-label="Calificación de 1 (muy insatisfecho) a 5 (muy satisfecho)" data-group="csat">' +
              [1, 2, 3, 4, 5].map(function (n) { return option('radio', 'csat', String(n), String(n), '', false); }).join('') +
            '</div><div class="scale-ends t-caption c-secondary" aria-hidden="true"><span>Muy insatisfecho</span><span>Muy satisfecho</span></div>' + errorMsg('csat-error', 'Elige una calificación.', true) + '</fieldset>' +
          '<fieldset class="stack-3"><legend class="t-h3">¿Todo funciona como esperabas?</legend><div class="options" role="radiogroup" aria-label="¿Todo funciona como esperabas?">' +
            option('radio', 'funciona', 'si', 'Sí, todo funciona', '', true) + option('radio', 'funciona', 'no', 'Algo no funciona', 'Te contactamos para ayudarte con el técnico.', false) + '</div></fieldset>' +
          field('comentario', '¿Algo que quieras contarnos? (opcional)', 'Escribe aquí', 'No incluyas datos personales.', 'text', 'off') +
          option('checkbox', 'publicar', 'si', 'Publicar mi calificación del técnico', 'Se muestra sin tu nombre.', true) +
          '<div><button class="btn btn--primary" type="submit">Enviar</button></div>' +
          '<div id="csat-status" aria-live="polite" class="stack-3"></div>' +
        '</form></div>',
      mount: function (root) {
        var form = root.querySelector('#form-csat');
        form.addEventListener('change', function (e) { if (e.target.name === 'csat') setGroupError(form.querySelector('[data-group="csat"]'), 'csat-error', false); });
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var v = form.querySelector('input[name="csat"]:checked');
          setGroupError(form.querySelector('[data-group="csat"]'), 'csat-error', !v);
          if (!v) { form.querySelector('input[name="csat"]').focus(); return; }
          var works = form.querySelector('input[name="funciona"]:checked').value;
          track('csat_submit', { csat_score: Number(v.value), works: works, publish: form.querySelector('#publicar-si').checked });
          submitForm('csat', { score: Number(v.value), funciona: works, comentario: form.querySelector('#comentario').value.trim() }).then(function () {
            form.querySelector('#csat-status').innerHTML = alertBox('success', 'Gracias por contarnos', works === 'no' ? 'Te contactaremos para ayudarte con el técnico.' : 'Tu respuesta nos ayuda a elegir mejores técnicos.') + previewNotice();
            form.querySelector('button[type="submit"]').disabled = true;
          });
        });
      }
    };
  }

  /* Portal de técnicos (F-06, F-07) */
  function portalNav(current) {
    var nuevos = C.LEADS_EJEMPLO.filter(function (l) { return !state.leadsRechazados[l.id]; }).length;
    var items = [['leads', 'Leads nuevos (' + nuevos + ')', '#/tecnicos/portal'], ['aceptados', 'Leads aceptados'], ['comunas', 'Comunas y horarios'], ['cobros', 'Cobros'], ['resenas', 'Reseñas'], ['perfil', 'Mi perfil SEC', '#/tecnicos/' + C.TECNICO_EJEMPLO.id]];
    return '<nav class="side-nav" aria-label="Portal de técnicos"><ul>' + items.map(function (it) {
      return '<li>' + (it[2] ? '<a href="' + it[2] + '"' + (current === it[0] ? ' aria-current="page"' : '') + '>' + it[1] + '</a>'
        : '<a role="link" aria-disabled="true" class="c-secondary">' + it[1] + '<span class="visually-hidden"> (próximamente)</span></a>') + '</li>';
    }).join('') + '</ul></nav>';
  }
  function leadCard(l) {
    return '<article class="lead-card" aria-labelledby="lead-' + l.id + '">' +
      '<div class="lead-card__head">' + badge('Nuevo') + '<span class="meta t-caption c-secondary">' + icon('clock', 16) + l.hace + '</span></div>' +
      '<h2 id="lead-' + l.id + '" class="t-h3">' + l.titulo + '</h2>' +
      '<div class="chips">' + l.chips.map(chip).join('') + '</div>' +
      '<div class="photo-box" role="img" aria-label="Foto de la caja enviada por el usuario">' + icon('image') + '<p class="t-caption c-secondary" aria-hidden="true">Foto de la caja enviada por el usuario</p></div>' +
      '<p class="inline-note">' + icon('info', 20) + '<span>Los datos de contacto se liberan al aceptar. Lead fee: $ 10.000.</span></p>' +
      '<div class="actions"><button class="btn btn--secondary" type="button" data-reject="' + l.id + '">Rechazar</button><a class="btn btn--primary" href="#/tecnicos/portal/lead/' + l.id + '" data-accept="' + l.id + '">Aceptar lead</a></div>' +
      '</article>';
  }
  function viewPortal() {
    var leads = C.LEADS_EJEMPLO.filter(function (l) { return !state.leadsRechazados[l.id]; });
    return {
      title: 'Portal · Leads nuevos', layout: 'portal',
      html: '<div class="container page"><div class="portal">' + portalNav('leads') +
        '<div class="portal__main stack-6">' +
          '<div class="page-title"><h1 class="t-h1">Leads nuevos</h1><p class="t-body-sm c-secondary">Ñuñoa · Providencia · La Reina — Lead fee de $ 10.000 por contacto aceptado.</p></div>' +
          (leads.length ? '<div class="lead-grid">' + leads.map(leadCard).join('') + '</div>' : alertBox('info', 'No tienes leads nuevos', 'Te avisamos por correo cuando llegue una solicitud de tus comunas.')) +
          '<section class="data-card" aria-labelledby="mes"><h2 id="mes" class="t-h3">Este mes (datos de ejemplo)</h2>' +
            rows([['Leads recibidos', '<span class="t-data">12</span>'], ['Aceptados', '<span class="t-data">9 (75 %)</span>'], ['Lead fee acumulado', '<span class="t-data">$ 90.000</span>'], ['Calificación promedio', '<span class="t-data">4,8 de 5</span>']]) + '</section>' +
        '</div></div></div>',
      mount: function (root) {
        root.querySelectorAll('[data-reject]').forEach(function (b) {
          b.addEventListener('click', function () { state.leadsRechazados[b.getAttribute('data-reject')] = true; track('lead_reject'); rerender(); announce('Lead rechazado. Pasa al siguiente técnico de la comuna.'); });
        });
        root.querySelectorAll('[data-accept]').forEach(function (a) { a.addEventListener('click', function () { track('lead_accept', { lead_fee: 10000 }); }); });
      }
    };
  }
  function viewPortalLead(id) {
    var l = C.LEADS_EJEMPLO.filter(function (x) { return x.id === id; })[0];
    if (!l) return { redirect: '#/tecnicos/portal' };
    return {
      title: 'Portal · Lead aceptado', layout: 'portal',
      html: '<div class="container page"><div class="result"><div class="result__main">' +
        '<a class="link-inline" href="#/tecnicos/portal">' + icon('chevron-left', 20) + 'Volver a leads</a>' +
        '<h1 class="t-h1">' + l.titulo + '</h1>' +
        alertBox('success', 'Lead aceptado', 'Registramos el cobro de $ 10.000. Contacta al cliente dentro de 24 h.') +
        '<section class="data-card" aria-labelledby="contacto-l"><h2 id="contacto-l" class="t-h3">Datos de contacto</h2>' +
          rows([['Cliente', 'Cliente Encaja #' + l.id], ['Teléfono', '+56 9 ···· ····'], ['Correo', 'c····@····.cl'], ['Horario', 'Mañana, 9:00 a 13:00 h']]) +
          '<p class="t-caption c-secondary">Datos completos enviados a tu correo. Úsalos solo para esta instalación.</p></section>' +
        '<section class="data-card" aria-labelledby="diag-l"><h2 id="diag-l" class="t-h3">Diagnóstico</h2>' +
          rows([['Vivienda', 'Propietario'], ['Neutro', 'No estoy seguro'], ['Caja', 'Estándar (≤ 400 cm³)'], ['Diferencial 30 mA', 'Sí'], ['Wi-Fi 2,4 GHz', 'A veces se corta']]) +
          '<div class="photo-box" role="img" aria-label="Foto de la caja enviada por el cliente">' + icon('image') + '<p class="t-caption c-secondary" aria-hidden="true">Foto de la caja enviada por el cliente</p></div></section>' +
      '</div><aside class="result__aside" aria-label="Kit y acciones">' +
        '<section class="data-card" aria-labelledby="kit-l"><h2 id="kit-l" class="t-h3">Kit del cliente</h2>' + rows([['Relé Zigbee sin neutro', '1'], ['Hub Zigbee', '1'], ['Capacitor para LED', '1']]) + '</section>' +
        '<button class="btn btn--primary btn--block" type="button" data-action="agendada">Marcar visita agendada</button>' +
        '<button class="btn btn--secondary btn--block" type="button" data-action="reportar">Reportar un problema con el lead</button>' +
        '<p class="t-caption c-secondary">Si el lead no corresponde, puedes pedir revisión del cobro dentro de 72 h.</p>' +
        '<div id="lead-status" aria-live="polite"></div>' +
      '</aside></div></div>',
      mount: function (root) {
        var out = root.querySelector('#lead-status');
        root.querySelector('[data-action="agendada"]').addEventListener('click', function (e) { track('lead_visit_scheduled'); e.currentTarget.disabled = true; out.innerHTML = alertBox('success', 'Visita agendada', 'Le avisamos al cliente. Después de la visita le enviaremos la encuesta.'); });
        root.querySelector('[data-action="reportar"]').addEventListener('click', function () { track('lead_report'); out.innerHTML = alertBox('info', 'Revisaremos el cobro', 'Te escribiremos dentro de 72 h con la respuesta.'); });
      }
    };
  }

  function viewPerfil() {
    var t = C.TECNICO_EJEMPLO;
    var bc = [['Inicio', '#/'], ['Técnicos SEC', '#/tecnicos'], [t.nombre]];
    return {
      title: t.nombre, ld: breadcrumbLd(bc),
      html: '<div class="container page page--narrow">' + breadcrumb(bc) +
        '<div class="profile-id"><span class="avatar" aria-hidden="true">' + icon('user') + '</span><div class="stack-2"><h1 class="t-h1">' + t.nombre + '</h1><div>' + badge('Licencia SEC verificada') + '</div></div></div>' +
        '<section class="data-card" aria-label="Datos del técnico">' + rows([['Comunas', t.comunas], ['Especialidades', t.especialidades], ['Calificación', t.calificacion], ['Responde en', t.responde]]) + '</section>' +
        '<section aria-labelledby="resenas"><h2 id="resenas" class="t-h2">Reseñas</h2>' + t.resenas.map(function (r) {
          return '<figure class="review"><blockquote class="t-body">' + r[0] + '</blockquote><figcaption class="t-caption c-secondary">' + r[1] + '</figcaption></figure>';
        }).join('') + '</section>' +
        '<div><a class="btn btn--primary" href="' + (complete(state) ? '#/instalar' : '#/diagnostico/paso-1') + '" data-event="tech_profile_request">Pedir a este técnico</a></div>' +
      '</div>'
    };
  }

  /* =========================================================
     Router
     ========================================================= */
  function wrapView(path, v) { return v.redirect ? { redirect: v.redirect } : { key: path, view: v }; }

  function resolve(path) {
    var m;
    // Rutas antiguas de "Kits por situación" → diagnóstico con preselección
    if ((m = path.match(/^\/kits\/([a-z-]+)$/))) {
      var o = ORIGEN_KITS[m[1]];
      if (!o) return { redirect: '#/soluciones' };
      state.origen = { tipo: 'kit', label: o.label, key: o.key, preset: o.preset, texto: o.texto };
      Object.keys(o.preset).forEach(function (k) { state[k] = o.preset[k]; });
      track('entry_preset', { entry_origin: o.key });
      return { redirect: '#/diagnostico/paso-1' };
    }
    if (path === '/kits') return { redirect: '#/soluciones' };

    if ((m = path.match(/^\/diagnostico\/paso-(\d)$/))) {
      var n = Number(m[1]);
      if (n < 1 || n > TOTAL) return { redirect: '#/diagnostico/paso-1' };
      var f = firstIncompleteStep();
      if (f !== null && f < n) return { redirect: '#/diagnostico/paso-' + f };
      return { key: path, view: viewStep(n) };
    }
    if (path === '/diagnostico') return { redirect: '#/diagnostico/paso-1' };
    if (path === '/resultado') {
      var g = firstIncompleteStep();
      if (g) return { redirect: '#/diagnostico/paso-' + g };
      return { key: path, view: viewResultado() };
    }

    if (path === '/') return { key: path, view: viewHome() };
    if (path === '/soluciones') return { key: path, view: viewSoluciones() };
    if ((m = path.match(/^\/soluciones\/([a-z-]+)$/))) { var sv = viewSolucion(m[1]); return sv ? { key: path, view: sv } : { redirect: '#/soluciones' }; }
    if (path === '/guias') return { key: path, view: viewGuias() };
    if ((m = path.match(/^\/guias\/temas\/([a-z-]+)$/))) { var tv = viewTema(m[1]); return tv ? { key: path, view: tv } : { redirect: '#/guias' }; }
    if ((m = path.match(/^\/guias\/([a-z-]+)$/))) {
      if (C.TEMAS.some(function (t) { return t.slug === m[1]; })) return { redirect: '#/guias/temas/' + m[1] };
      var gv = viewGuia(m[1]); return gv ? { key: path, view: gv } : { redirect: '#/guias' };
    }
    if (path === '/como-elegimos') return { key: path, view: viewComoElegimos() };
    if (MVP && /^\/(tecnicos|instalar)(\/|$)/.test(path)) return { redirect: '#/' };
    if (path === '/tecnicos') return { key: path, view: viewTecnicos() };
    if (path === '/tecnicos/solicitud') {
      if (atLeast('full')) return { redirect: '#/instalar' };
      if (!state.cobertura) return { redirect: '#/tecnicos' };
      return { key: path, view: viewSolicitud() };
    }
    if (path === '/tecnicos/enviada') return state.lastForm && state.lastForm.tipo === 'solicitud' ? { key: path, view: viewEnviada() } : { redirect: '#/tecnicos' };
    if (path === '/tecnicos/sumate') return atLeast('pmv') ? { key: path, view: viewSumate() } : { redirect: '#/tecnicos' };
    if (path === '/tecnicos/sumate/enviada') return atLeast('pmv') ? wrapView(path, viewSumateEnviada()) : { redirect: '#/tecnicos' };
    if (path === '/tecnicos/portal') return atLeast('full') ? { key: path, view: viewPortal() } : { redirect: '#/tecnicos' };
    if ((m = path.match(/^\/tecnicos\/portal\/lead\/(\d+)$/))) return atLeast('full') ? wrapView(path, viewPortalLead(m[1])) : { redirect: '#/tecnicos' };
    if ((m = path.match(/^\/tecnicos\/(\d+)$/))) return atLeast('full') && m[1] === C.TECNICO_EJEMPLO.id ? { key: path, view: viewPerfil() } : { redirect: '#/tecnicos' };
    if (path === '/instalar') {
      if (!atLeast('full')) return { redirect: '#/tecnicos' };
      var h = firstIncompleteStep(); if (h) return { redirect: '#/diagnostico/paso-' + h };
      return { key: path, view: viewInstalar() };
    }
    if (path === '/instalar/buscando') return atLeast('full') ? wrapView(path, viewBuscando()) : { redirect: '#/tecnicos' };
    if (path === '/instalar/aceptada') return atLeast('full') ? wrapView(path, viewAceptada()) : { redirect: '#/tecnicos' };
    if (path === '/encuesta') return atLeast('full') ? { key: path, view: viewEncuesta() } : { redirect: '#/' };
    if (path === '/kit-enviado') return atLeast('pmv') && state.lastForm && state.lastForm.tipo === 'kit' ? { key: path, view: viewKitEnviado() } : { redirect: '#/resultado' };
    if (path === '/preguntas-frecuentes') return { key: path, view: viewFaq() };
    if (path === '/sobre-encaja') return { key: path, view: viewSobre() };
    if (path === '/terminos') return { key: path, view: viewLegal('Términos y condiciones', C.TERMINOS) };
    if (path === '/privacidad') return { key: path, view: viewLegal('Política de privacidad', C.PRIVACIDAD) };
    if (path === '/empresas') return { key: path, view: viewEmpresas() };
    if (path === '/mi-kit') return { key: path, view: viewMiKit() };
    return { redirect: '#/' };
  }

  var main = document.getElementById('contenido');
  var ctaBar = document.getElementById('cta-bar');
  var announcer = document.getElementById('route-announcer');
  var ldVista = document.getElementById('ld-vista');
  var currentView = null, currentPath = null, firstRender = true;

  function announce(t) { announcer.textContent = ''; setTimeout(function () { announcer.textContent = t; }, 20); }
  function hashPath() { var h = location.hash.replace(/^#/, ''); return h ? h.split('?')[0] : '/'; }

  function mountView(view) {
    main.innerHTML = view.html;
    if (view.mount) view.mount(main);
    main.querySelectorAll('[data-accordion]').forEach(function (b) {
      b.addEventListener('click', function () {
        var open = b.getAttribute('aria-expanded') !== 'true';
        b.setAttribute('aria-expanded', String(open));
        document.getElementById(b.getAttribute('aria-controls')).hidden = !open;
        if (open) track('faq_expand', { question: b.textContent.trim() });
      });
    });
  }

  function rerender() {
    if (!currentPath) return;
    var r = resolve(currentPath);
    if (r.redirect) { location.replace(r.redirect); return; }
    var y = window.scrollY;
    currentView = r.view;
    mountView(r.view);
    window.scrollTo(0, y);
  }

  function render() {
    var path = hashPath();
    var r = resolve(path);
    if (r.redirect) { location.replace(r.redirect); return; }
    var view = r.view;
    var title = view.title;
    currentPath = path; currentView = view;

    document.body.setAttribute('data-layout', view.layout || 'site');
    // La vista virtual se registra antes que los eventos que dispara la propia vista
    track('virtual_page_view', { page_path: path, page_title: title });
    mountView(view);

    document.title = title === 'Inicio' ? 'Encaja · Domótica que sí funciona en tu casa' : title + ' · Encaja';
    ldVista.textContent = view.ld ? JSON.stringify(view.ld) : '{}';
    ctaBar.hidden = !view.cta;
    document.body.classList.toggle('has-cta-bar', !!view.cta);
    closeMenu();

    window.scrollTo(0, 0);
    if (!firstRender) {
      var h1 = main.querySelector('h1');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); } else main.focus({ preventScroll: true });
    }
    firstRender = false;
    announce(title);
  }

  /* ---------- Menú móvil (trampa de foco + Esc) ---------- */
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
    if (!menu.hidden) { closeMenu(); return; }
    menu.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', 'Cerrar menú');
    menuBtn.innerHTML = icon('x');
    var first = menu.querySelector('a'); if (first) first.focus();
  });
  document.addEventListener('keydown', function (e) {
    if (menu.hidden) return;
    if (e.key === 'Escape') { closeMenu(); menuBtn.focus(); return; }
    if (e.key === 'Tab') {
      var f = [menuBtn].concat(Array.prototype.slice.call(menu.querySelectorAll('a')));
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- Eventos delegados ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    var exit = t.closest('[data-action="exit-diag"], [data-exit-diag]');
    if (exit && document.body.getAttribute('data-layout') === 'diag') { e.preventDefault(); openExitDialog(); return; }

    var sol = t.closest('[data-action="start-from-solution"]');
    if (sol) {
      var s = C.SOLUCIONES.filter(function (x) { return x.slug === sol.getAttribute('data-slug'); })[0];
      if (s && s.preset) {
        state.origen = { tipo: 'solucion', label: s.nombre, key: 'solucion_' + s.slug, preset: s.preset, texto: 'Marcamos “' + s.presetLabel + '” en la primera pregunta. Puedes cambiarlo.' };
        Object.keys(s.preset).forEach(function (k) { state[k] = s.preset[k]; });
      }
    }
    var clear = t.closest('[data-action="clear-origen"]');
    if (clear && state.origen) {
      Object.keys(state.origen.preset || {}).forEach(function (k) { if (state[k] === state.origen.preset[k]) state[k] = null; });
      track('entry_preset_cleared', { entry_origin: state.origen.key });
      state.origen = null;
      rerender();
      var h1 = main.querySelector('h1'); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus(); }
      return;
    }
    if (t.closest('[data-action="redo"]')) { KEYS.forEach(function (k) { state[k] = null; }); state.origen = null; }

    var el = t.closest('[data-event]');
    if (el) {
      var params = {};
      if (el.dataset.ctaLocation) params.cta_location = el.dataset.ctaLocation;
      track(el.dataset.event, params);
    }
  });

  /* ---------- Etapa: aviso de vista previa y enlaces que cambian ---------- */
  (function stageChrome() {
    // El HTML trae la versión MVP (sin técnicos). En PMV y Full se muestran los enlaces de técnicos.
    if (!MVP) {
      document.querySelectorAll('[data-stage-min]').forEach(function (el) { el.hidden = false; });
      document.getElementById('f-legal').textContent = 'Legal y técnicos';
    }
    document.getElementById('footer-afiliados').hidden = !atLeast('pmv');
    if (STAGE !== 'mvp') {
      document.getElementById('stage-banner').innerHTML = '<div class="stage-banner" role="region" aria-label="Vista previa de etapa"><div class="container stage-banner__inner">' + icon('info', 20) +
        '<p><strong>Vista previa · ' + STAGE_LABEL[STAGE] + '.</strong> Productos, precios, técnicos, reseñas y leads son datos de ejemplo. ' +
        (atLeast('full') ? '<a href="#/tecnicos/portal">Portal de técnicos</a> · ' : '') +
        '<a href="?etapa=mvp#/">Ver la versión publicada (MVP)</a></p></div></div>';
    }
  })();

  window.addEventListener('hashchange', render);
  render();
})();
