/* =========================================================
   Encaja · Contenido del sitio (Figma página 5 · Arquitectura v2)
   Textos tal como en Figma. Datos marcados "ejemplo" solo se muestran
   en las vistas previas de etapa (?etapa=pmv | ?etapa=full).
   ========================================================= */
window.ENCAJA_CONTENT = (function () {
  'use strict';

  /* ---------- Soluciones (S-03 a S-07) ---------- */
  var SOLUCIONES = [
    {
      slug: 'iluminacion', nombre: 'Iluminación', diagnostico: true, preset: { objetivo: 'luces' }, presetLabel: 'Luces',
      tarjeta: 'Enciende y apaga desde una app, crea ambientes y actívalas por voz u horario.',
      home: 'Prende las luces sin levantarte y crea ambientes.',
      titulo: 'Prende las luces sin levantarte y crea ambientes',
      bajada: 'Enciende y apaga desde una app, crea ambientes y actívalas por voz, por horario o al llegar.',
      escenas: [['Al llegar a casa', 'La luz de la entrada se enciende cuando llegas.'], ['Antes de dormir', 'Apagas todas las luces con un toque o con tu voz.'], ['De vacaciones', 'Se encienden por horario para que parezca que hay alguien.']],
      dispositivos: [['Ampolleta inteligente', 'Te sirve si quieres partir sin tocar la instalación o si arriendas.', 'tu-caso'], ['Interruptor inteligente', 'Te sirve si quieres reemplazar el de la pared y que se vea igual.', 'elige-bien'], ['Relé', 'Te sirve si quieres seguir usando tu interruptor de pared.', 'elige-bien']],
      revisar: [['¿Tienes neutro?', 'Define qué relé o interruptor puedes usar.', '#/guias/tengo-neutro'], ['¿Cabe en tu caja?', 'Los relés van detrás del interruptor.', '#/guias/tamano-de-tu-caja'], ['¿Las LED parpadean sin neutro?', 'Puede necesitar un capacitor.', '#/guias/por-que-parpadea-tu-led'], ['¿Llega tu Wi-Fi a esa pieza?', 'Si no, conviene Zigbee con hub.', '#/guias/wifi-zigbee-o-matter'], ['¿Arriendas?', 'Parte por ampolletas, sin obra.', '#/guias/si-arriendas']],
      alerta: { tono: 'warning', titulo: 'Si hay que abrir la caja, corta la luz', texto: 'Los relés e interruptores se instalan en la caja. Si no te sientes seguro, pide un técnico SEC.' },
      cta: { titulo: 'Arma tu kit de iluminación', texto: '6 preguntas para saber qué funciona en tu casa. Entras con “Luces” ya marcado.', boton: 'Arma tu kit de iluminación' }
    },
    {
      slug: 'seguridad', nombre: 'Seguridad', diagnostico: false,
      tarjeta: 'Monitorea tu casa a distancia y recibe alertas de movimiento o apertura.',
      home: 'Mira tu casa a distancia y recibe alertas.',
      titulo: 'Mira tu casa a distancia y recibe alertas',
      bajada: 'Cámaras y sensores para saber qué pasa en tu casa aunque no estés.',
      escenas: [['Al salir', 'Te llega una alerta si se abre la puerta.'], ['De noche', 'Un sensor avisa si hay movimiento en el patio.'], ['De vacaciones', 'Miras la cámara desde tu celular.']],
      dispositivos: [['Cámara', 'Te sirve si quieres ver qué pasa en tu casa.', 'seguridad'], ['Sensor de movimiento', 'Te sirve si quieres alertas sin grabar video.', 'seguridad'], ['Sensor de apertura', 'Te sirve si quieres saber cuándo se abre una puerta o ventana.', 'seguridad'], ['Chapa inteligente', 'Te sirve si eres propietario: requiere intervenir la puerta.', 'seguridad']],
      revisar: [['¿Wi-Fi o hub?', 'Los sensores suelen necesitar hub.', '#/guias/wifi-zigbee-o-matter'], ['¿Nube o local?', 'Dónde se guardan tus videos.', '#/guias/sin-internet'], ['¿Qué puerta tienes?', 'No todas admiten chapa inteligente.', '#/guias/temas/seguridad'], ['¿Arriendas?', 'Las chapas no son “sin obra”.', '#/guias/si-arriendas']],
      alerta: { tono: 'info', titulo: 'Privacidad primero', texto: 'Antes de comprar una cámara, revisa dónde guarda los videos y quién puede verlos.' },
      cta: { titulo: 'Aún no armamos kits de seguridad', texto: 'Estamos preparando el diagnóstico. ¿Te avisamos cuando esté listo? Mientras, puedes revisar tus luces y enchufes.', avisame: true }
    },
    {
      slug: 'control-por-voz', nombre: 'Control por voz', diagnostico: false,
      tarjeta: 'Controla tu casa hablando, con Alexa, Google o Siri.',
      home: 'Maneja tu casa hablando, con el asistente que ya usas.',
      titulo: 'Maneja tu casa hablando',
      bajada: 'Controla luces y enchufes con el asistente que ya usas: Alexa, Google (Gemini) o Siri.',
      escenas: [['Con las manos ocupadas', '“Apaga la luz de la cocina”.'], ['Rutina de la mañana', 'Un comando enciende las luces y la radio.'], ['Para toda la familia', 'Nadie necesita abrir una app.']],
      dispositivos: [['Parlante con Alexa', 'Te sirve si ya usas Alexa.', 'por-sistema'], ['Parlante con Google', 'Te sirve si usas Google Home o Gemini.', 'por-sistema'], ['HomePod con Siri', 'Te sirve si tu casa usa Apple Home.', 'por-sistema']],
      revisar: [['¿Qué asistente usas?', 'Define qué equipos son compatibles.', '#/guias/temas/por-sistema'], ['¿Tus equipos dicen “Matter”?', 'Funcionan con más de un asistente.', '#/guias/wifi-zigbee-o-matter'], ['¿Prefieres no usar asistente?', 'Todo funciona igual desde la app.', '#/guias/sin-asistente-ni-nube']],
      alerta: null,
      cta: { titulo: 'Aún no armamos kits de control por voz', texto: 'Estamos preparando el diagnóstico. ¿Te avisamos cuando esté listo? Mientras, puedes revisar tus luces y enchufes.', avisame: true }
    },
    {
      slug: 'ahorro-de-energia', nombre: 'Ahorro de energía', diagnostico: true, preset: { objetivo: 'enchufes' }, presetLabel: 'Enchufes y electrodomésticos',
      tarjeta: 'Corta equipos que consumen en reposo y mide cuánto gasta cada artefacto.',
      home: 'Corta lo que consume en reposo y mide cuánto gasta.',
      titulo: 'Corta lo que consume en reposo y mide cuánto gasta',
      bajada: 'Enchufes inteligentes para apagar aparatos que quedan encendidos y ver su consumo.',
      escenas: [['Al salir de casa', 'Apagas el televisor y el decodificador que quedan en reposo.'], ['Medir consumo', 'Ves cuánto gasta un artefacto en el día.'], ['Por horario', 'Cortas los cargadores en la noche.']],
      dispositivos: [['Enchufe con medición de consumo', 'Te sirve si quieres saber cuánto gasta un artefacto.', 'elige-bien'], ['Enchufe inteligente simple', 'Te sirve si solo quieres encender y apagar.', 'elige-bien']],
      revisar: [['¿Cuánta potencia tiene el artefacto?', 'Debe estar dentro del máximo del enchufe.', '#/guias/rele-interruptor-o-enchufe'], ['¿Tu enchufe es tipo L o C?', 'Elige la versión chilena.', '#/guias/rele-interruptor-o-enchufe'], ['¿Llega tu Wi-Fi?', 'Si no, conviene Zigbee con hub.', '#/guias/wifi-zigbee-o-matter']],
      alerta: { tono: 'warning', titulo: 'Cuidado con estufas y hervidores', texto: 'Revisa que la potencia del artefacto esté dentro del máximo del enchufe inteligente.' },
      cta: { titulo: 'Arma tu kit de ahorro', texto: '6 preguntas para saber qué funciona en tu casa. Entras con “Enchufes y electrodomésticos” ya marcado.', boton: 'Arma tu kit de ahorro' }
    }
  ];

  /* ---------- Guías (S-08 a S-10) ---------- */
  var GUIAS = {
    'que-es-la-domotica': { titulo: 'Qué es y qué puedes hacer', bajada: 'Qué es la domótica y qué puedes automatizar en tu casa.', tema: 'como-funciona' },
    'como-se-conecta-todo': { titulo: 'Cómo se conecta todo', bajada: 'App, Wi-Fi, Zigbee, hub y Matter, explicados simple.', tema: 'como-funciona' },
    'casa-automatizada': { titulo: 'Una casa automatizada de principio a fin', bajada: 'Un ejemplo completo, pieza por pieza.', tema: 'como-funciona' },
    'tengo-neutro': { titulo: '¿Tengo neutro?', bajada: 'Cómo saberlo en 1 minuto, sin tocar cables.', tema: 'conoce-tu-instalacion', articulo: true },
    'tamano-de-tu-caja': { titulo: 'Cómo saber el tamaño de tu caja', bajada: 'Qué medir y qué equipos caben.', tema: 'conoce-tu-instalacion' },
    'que-es-el-diferencial': { titulo: 'Qué es el diferencial y por qué importa', bajada: 'Cómo reconocerlo en tu tablero.', tema: 'conoce-tu-instalacion' },
    'wifi-zigbee-o-matter': { titulo: 'Wi-Fi, Zigbee o Matter', bajada: 'Cuándo conviene un hub y cuándo basta tu router.', tema: 'elige-bien' },
    'rele-interruptor-o-enchufe': { titulo: 'Relé, interruptor o enchufe', bajada: 'Qué equipo te sirve según lo que quieres controlar.', tema: 'elige-bien' },
    'por-que-parpadea-tu-led': { titulo: 'Por qué parpadea tu ampolleta LED', bajada: 'Y cómo lo evita un capacitor.', tema: 'elige-bien' },
    'si-arriendas': { titulo: 'Si arriendas', bajada: 'Domótica sin obra: no tocas muros ni tablero.', tema: 'tu-caso' },
    'sin-internet': { titulo: 'Sin internet', bajada: 'Equipos que siguen funcionando si se corta la conexión.', tema: 'tu-caso' },
    'si-tu-wifi-no-llega': { titulo: 'Si tu Wi-Fi no llega', bajada: 'Qué hacer cuando la señal no alcanza esa pieza.', tema: 'tu-caso' },
    'departamento': { titulo: 'Departamento', bajada: 'Qué suele encontrarse en un departamento.', tema: 'por-tipo-de-casa' },
    'casa': { titulo: 'Casa', bajada: 'Qué revisar en una casa.', tema: 'por-tipo-de-casa' },
    'casa-antigua-sin-neutro': { titulo: 'Casa antigua sin neutro', bajada: 'Opciones cuando solo hay dos cables en la caja.', tema: 'por-tipo-de-casa' },
    'departamento-en-arriendo': { titulo: 'Departamento en arriendo', bajada: 'Opciones sin obra para tu arriendo.', tema: 'por-tipo-de-casa' },
    'living': { titulo: 'Living', bajada: 'Ambientes y escenas para el living.', tema: 'por-ambiente' },
    'dormitorio': { titulo: 'Dormitorio', bajada: 'Luces y rutinas para dormir mejor.', tema: 'por-ambiente' },
    'cocina': { titulo: 'Cocina', bajada: 'Qué automatizar y qué cuidar en la cocina.', tema: 'por-ambiente' },
    'entrada-y-exterior': { titulo: 'Entrada y exterior', bajada: 'Luces de llegada y exteriores.', tema: 'por-ambiente' },
    'alexa': { titulo: 'Alexa', bajada: 'Cómo armar tu casa con Alexa.', tema: 'por-sistema' },
    'google-home': { titulo: 'Google Home', bajada: 'Cómo armar tu casa con Google Home.', tema: 'por-sistema' },
    'apple-home': { titulo: 'Apple Home', bajada: 'Cómo armar tu casa con Apple Home.', tema: 'por-sistema' },
    'sin-asistente-ni-nube': { titulo: 'Sin asistente ni nube', bajada: 'Todo funciona igual desde la app y el interruptor.', tema: 'por-sistema' },
    'cuando-llamar-a-un-tecnico': { titulo: 'Cuándo llamar a un técnico SEC', bajada: 'Señales de que tu instalación necesita revisión.', tema: 'seguridad' },
    'seguro-sin-sec': { titulo: 'Qué pasa con tu seguro si instalas sin SEC', bajada: 'Multas, seguro y responsabilidad.', tema: 'seguridad' }
  };

  var TEMAS = [
    { slug: 'como-funciona', nombre: 'Cómo funciona la domótica', resumen: 'Qué es y qué puedes hacer · Cómo se conecta todo: app, Wi-Fi, Zigbee, hub y Matter · Una casa automatizada de principio a fin', bajada: 'Lo básico para entender cómo se conectan las piezas de una casa automatizada.' },
    { slug: 'conoce-tu-instalacion', nombre: 'Conoce tu instalación', resumen: '¿Tengo neutro? · El tamaño de tu caja · Qué es el diferencial', bajada: 'Tres cosas que conviene saber de tu casa antes de comprar cualquier equipo inteligente.' },
    { slug: 'elige-bien', nombre: 'Elige bien', resumen: 'Wi-Fi, Zigbee o Matter · Relé, interruptor o enchufe · Por qué parpadea tu LED', bajada: 'Wi-Fi, Zigbee o Matter, y qué equipo te sirve.' },
    { slug: 'tu-caso', nombre: 'Tu caso', resumen: 'Si arriendas · Sin internet · Si tu Wi-Fi no llega', bajada: 'Si arriendas, sin internet o con Wi-Fi débil.' },
    { slug: 'por-tipo-de-casa', nombre: 'Por tipo de casa', resumen: 'Departamento · Casa · Casa antigua sin neutro · Departamento en arriendo', bajada: 'Departamento, casa o casa antigua.' },
    { slug: 'por-ambiente', nombre: 'Por ambiente', resumen: 'Living · Dormitorio · Cocina · Entrada y exterior', bajada: 'Ideas para cada espacio de tu casa.' },
    { slug: 'por-sistema', nombre: 'Por sistema', resumen: 'Alexa · Google Home · Apple Home · Sin asistente ni nube', bajada: 'Cómo armar tu casa con el asistente que ya usas, o sin ninguno.' },
    { slug: 'seguridad', nombre: 'Seguridad', resumen: 'Cuándo llamar a un técnico SEC · Qué pasa con tu seguro si instalas sin SEC', bajada: 'Cuándo una instalación necesita a un técnico autorizado.' }
  ];

  /* ---------- Preguntas frecuentes (S-16 y bloque 9 del inicio) ----------
     [SUPUESTO A VALIDAR] Las respuestas sin texto en Figma se redactaron desde
     otras pantallas del mismo archivo; revisar antes de cerrar el contenido. */
  var FAQ = [
    { grupo: 'Sobre el servicio', items: [
      { q: '¿Es gratis?', a: 'Sí. El diagnóstico es gratis, toma 3 minutos y no necesitas registrarte.', home: true },
      { q: '¿Cuánto demora?', a: 'Unos 3 minutos: son 6 preguntas en lenguaje de casa. Si no sabes una, eliges “No estoy seguro”.' }
    ] },
    { grupo: 'Compra', items: [
      { q: '¿Venden productos?', a: 'No. Somos un recomendador independiente: te decimos qué funciona en tu casa y dónde buscar el modelo de referencia.', home: true },
      { q: '¿Qué es un enlace de afiliado?', a: 'Es un enlace por el que la tienda nos paga una comisión si compras. Si usamos uno, lo verás marcado en el producto. Tu precio no cambia y la comisión no ordena las recomendaciones.' }
    ] },
    { grupo: 'Tu casa', items: [
      { q: '¿Sirve si arriendo?', a: 'Sí. Te mostramos opciones sin obra, como ampolletas y enchufes inteligentes, que no tocan muros ni tablero.', home: true },
      { q: '¿Qué pasa si no tengo neutro?', a: 'Te recomendamos equipos que funcionan sin neutro: un relé sin neutro, un capacitor para que las LED no parpadeen y un hub Zigbee.' }
    ] },
    { grupo: 'Seguridad e instalación', items: [
      { q: '¿Instalan ustedes?', a: 'No. Si prefieres que lo instale alguien, te conectamos con técnicos con licencia SEC en las comunas del piloto. El técnico responde por la instalación.', home: true },
      { q: '¿Qué pasa si detectan un riesgo?', a: 'Te lo decimos primero y te recomendamos un técnico SEC antes que cualquier compra.' }
    ] },
    { grupo: 'Privacidad', items: [
      { q: '¿Qué hacen con mis datos?', a: 'Tus respuestas del diagnóstico no te identifican. Solo si lo pides usamos tu correo o teléfono, y nunca los enviamos a nuestras herramientas de medición.' }
    ] }
  ];

  /* ---------- Legal (borradores S-18 y S-19) ---------- */
  var TERMINOS = [
    ['1. Qué es Encaja', 'Una herramienta que orienta la compra de domótica. No certifica ni evalúa técnicamente tu instalación.'],
    ['2. Instalación', 'Cualquier intervención en el tablero o la caja debe hacerla un instalador autorizado SEC. El técnico responde por su trabajo; Encaja solo te conecta.'],
    ['3. Recomendaciones y precios', 'Los precios son de referencia, con fuente y fecha. La compra se hace en tiendas externas.'],
    ['4. Enlaces de afiliado', 'Cuando un enlace sea de afiliado, lo indicaremos.'],
    ['5. Datos personales', 'Ver la <a href="#/privacidad">Política de privacidad</a>.']
  ];
  var PRIVACIDAD = [
    ['Qué datos pedimos', 'Tus respuestas del diagnóstico (no te identifican) y, solo si lo pides, un correo o teléfono y tu comuna.'],
    ['Correo y recordatorio', 'Si guardas tu kit, te lo enviamos por correo. El recordatorio de 18 h solo se envía si lo aceptas.'],
    ['Datos al técnico', 'Compartimos tu diagnóstico, tu kit y tu contacto con el técnico solo si das tu consentimiento.'],
    ['Analítica', 'Medimos el uso del sitio sin enviar tu nombre, correo, teléfono ni comuna.'],
    ['Tus derechos', '[CONTENIDO PENDIENTE] Cómo pedir acceso, corrección o eliminación, según revisión legal.']
  ];

  /* ---------- Catálogo de ejemplo (solo vistas previas PMV / Full) ----------
     [DATOS DE EJEMPLO] Precios y publicaciones ilustrativos del diseño (15-dic-2026).
     No son ofertas reales. local = funciona sin internet · fisico = sigue con el interruptor. */
  var FECHA_PRECIOS = '15-dic-2026';
  var PRODUCTOS = {
    rele_sin_neutro: [
      { nombre: 'Relé Zigbee sin neutro 1 canal', precio: 19990, sec: true, local: true, fisico: true, q: 'sonoff zbmini-l2' },
      { nombre: 'Relé Zigbee sin neutro 2 canales', precio: 24990, sec: false, local: true, fisico: true, q: 'rele zigbee sin neutro 2 canales' }
    ],
    rele_neutro: [
      { nombre: 'Relé con neutro 1 canal', precio: 14990, sec: true, local: true, fisico: true, q: 'sonoff minir4' }
    ],
    hub_zigbee: [
      { nombre: 'Hub Zigbee 3.0 con puerto Ethernet', precio: 29990, sec: true, local: true, fisico: true, q: 'sonoff zbbridge-p' }
    ],
    capacitor: [],
    ampolleta: [
      { nombre: 'Ampolleta inteligente E27', precio: 9990, sec: true, local: false, fisico: true, q: 'ampolleta inteligente e27' }
    ],
    enchufe: [
      { nombre: 'Enchufe inteligente tipo L', precio: 12990, sec: false, local: false, fisico: true, q: 'enchufe inteligente' }
    ]
  };

  var TECNICO_EJEMPLO = {
    id: '0412', nombre: 'Técnico SEC #0412', comunas: 'Ñuñoa · Providencia · La Reina',
    especialidades: 'Domótica e iluminación · Tableros y diferenciales', calificacion: '4,8 de 5 (32 reseñas)', responde: 'Menos de 24 h',
    resenas: [
      ['Llegó a la hora, revisó el tablero y explicó cada paso.', 'Cliente de Ñuñoa · nov 2026'],
      ['Instaló el relé sin neutro y el hub en una mañana.', 'Cliente de Providencia · oct 2026'],
      ['Me recomendó cambiar el diferencial antes de instalar. Muy claro.', 'Cliente de La Reina · oct 2026']
    ]
  };

  var LEADS_EJEMPLO = [
    { id: '2381', comuna: 'Ñuñoa', titulo: 'Ñuñoa · Relé sin neutro + hub', hace: 'Hace 2 h', chips: ['Sin neutro', 'Caja estándar', 'Propietario', 'Wi-Fi 2,4 GHz'] },
    { id: '2384', comuna: 'Providencia', titulo: 'Providencia · Relé sin neutro Wi-Fi', hace: 'Hace 5 h', chips: ['Sin neutro', 'Caja estándar', 'Propietario', 'Wi-Fi 2,4 GHz'] }
  ];

  /* Piloto: comunas con técnicos SEC. [SUPUESTO A VALIDAR] lista provisoria. */
  var COMUNAS_PILOTO = ['nunoa', 'providencia', 'las condes', 'santiago', 'la reina', 'macul', 'vitacura', 'san miguel'];

  return {
    SOLUCIONES: SOLUCIONES, GUIAS: GUIAS, TEMAS: TEMAS, FAQ: FAQ, TERMINOS: TERMINOS, PRIVACIDAD: PRIVACIDAD,
    PRODUCTOS: PRODUCTOS, FECHA_PRECIOS: FECHA_PRECIOS, TECNICO_EJEMPLO: TECNICO_EJEMPLO, LEADS_EJEMPLO: LEADS_EJEMPLO,
    COMUNAS_PILOTO: COMUNAS_PILOTO
  };
})();
