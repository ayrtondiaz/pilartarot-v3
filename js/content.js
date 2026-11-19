/* Static copy and information architecture data.
   Spanish copy is reused verbatim from v2 wherever it existed; new strings are neutral Spanish. */
(function (PT) {
  "use strict";

  var content = (PT.content = {});

  // Intent tiles of the home screen. Every catalog category appears in at least one tile.
  content.INTENTS = [
    {
      id: "respuesta",
      title: "Una respuesta rápida",
      hint: "Preguntas puntuales, de un sí o no a un análisis profundo.",
      icon: "chat",
      tint: 268,
      cats: ["Preguntas"]
    },
    {
      id: "vinculo",
      title: "Entender mi vínculo",
      hint: "Qué siente, qué piensa y hacia dónde va la relación.",
      icon: "rings",
      tint: 330,
      cats: ["Lecturas básicas"]
    },
    {
      id: "recuperar",
      title: "Recuperar a alguien",
      hint: "Retorno, reconciliación y trabajos combinados.",
      icon: "heart",
      tint: 350,
      cats: ["Amor y vínculos", "Combos"]
    },
    {
      id: "sanar",
      title: "Sanar y abrir el diálogo",
      hint: "Sanaciones vinculares y aperturas para destrabar.",
      icon: "key",
      tint: 190,
      cats: ["Sanaciones", "Aperturas"]
    },
    {
      id: "soltar",
      title: "Soltar o alejar",
      hint: "Desvinculaciones y corte de lazos.",
      icon: "scissors",
      tint: 24,
      cats: ["Desvinculaciones"]
    },
    {
      id: "atar",
      title: "Fortalecer un vínculo",
      hint: "Amarres para generar apego y dependencia.",
      icon: "link",
      tint: 300,
      cats: ["Amarres"]
    },
    {
      id: "proteger",
      title: "Protegerme",
      hint: "Protección, limpieza y trabajos contra interferencias.",
      icon: "shield",
      tint: 215,
      cats: ["Protección y limpieza"]
    },
    {
      id: "camino",
      title: "Mi camino espiritual",
      hint: "Guías, vidas pasadas, mensajes y lecturas especiales.",
      icon: "stars",
      tint: 255,
      cats: ["Lecturas espirituales", "Lecturas especiales"]
    },
    {
      id: "trabajo",
      title: "Trabajo y dinero",
      hint: "Oportunidades laborales, estudios y prosperidad.",
      icon: "coins",
      tint: 45,
      cats: ["Trabajo, estudios y prosperidad"]
    },
    {
      id: "brillar",
      title: "Quererme y brillar",
      hint: "Amor propio, belleza y magnetismo personal.",
      icon: "sparkle",
      tint: 320,
      cats: ["Belleza, amor propio y magnetismo"]
    },
    {
      id: "calma",
      title: "Calma y manifestación",
      hint: "Bienestar, velas de intención y manifestación.",
      icon: "leaf",
      tint: 160,
      cats: ["Manifestación y bienestar"]
    },
    {
      id: "completa",
      title: "Una mirada completa",
      hint: "Lecturas generales, anuales y tarot libre en llamada.",
      icon: "eye",
      tint: 280,
      cats: ["Lecturas variadas", "Tarot libre"]
    }
  ];

  // Popular combos, shown first in the home carousel (other combos follow automatically)
  content.FEATURED_IDS = [
    "humillacion-retorno",
    "sanacion-vincular-endulzamiento",
    "autoendulce-magnetismo",
    "rompe-ego-retorno",
    "dominio-desespero",
    "union-vincular-forzada-formalizacion",
    "limpieza-sanacion-apertura",
    "limpieza-sanacion-rompe-ego-retorno-reconciliación"
  ];

  // The two top-level doors. Membership is decided by the service kind, never by the category name,
  // so categories created from the content panel land in the right door automatically.
  content.DOORS = [
    { id: "lecturas", label: "Lecturas", hint: "Tarot, preguntas y tarot libre", icon: "eye", tint: 268 },
    { id: "hechizos", label: "Hechizos", hint: "Rituales, sanaciones, aperturas, amarres y combos", icon: "stars", tint: 330 }
  ];

  content.doorOf = function (item) {
    return item.kind === "reading" || item.kind === "question" ? "lecturas" : "hechizos";
  };

  content.doorById = function (id) {
    for (var i = 0; i < content.DOORS.length; i++) if (content.DOORS[i].id === id) return content.DOORS[i];
    return null;
  };

  // subcategories ("subramas") of a door, in catalog order: [{ name, count }]
  content.categoriesOf = function (doorId, items) {
    var order = [];
    var counts = {};
    (items || PT.CATALOG).forEach(function (x) {
      if (doorId && content.doorOf(x) !== doorId) return;
      if (!counts[x.category]) {
        counts[x.category] = 0;
        order.push(x.category);
      }
      counts[x.category]++;
    });
    return order.map(function (name) {
      return { name: name, count: counts[name] };
    });
  };

  content.KIND_LABEL = { reading: "Lectura", question: "Pregunta", ritual: "Ritual", healing: "Sanación" };

  content.HERO = {
    kicker: "Bruja · Tarotista · Guía espiritual",
    name: "Pilar Tarot",
    copy: "Lecturas de tarot personalizadas, preguntas puntuales, rituales y acompañamiento espiritual con una atención íntima y cercana."
  };

  content.HOW = {
    title: "Elige, revisa y coordina de forma directa.",
    copy: "Un proceso íntimo y transparente para recibir la orientación que necesitas sin complicaciones.",
    steps: [
      { title: "Elige", text: "Selecciona las preguntas o lecturas que resuenen con tu momento actual." },
      {
        title: "Revisa y coordina",
        text: "Comprueba tus servicios seleccionados y el importe total de referencia. Escribe directamente a Pilar por WhatsApp con tu lista lista para agendar."
      },
      { title: "Recibe", text: "Abona mediante transferencia o tu método preferido y recibe tu lectura." }
    ]
  };

  content.POLICIES = [
    {
      title: "Aviso legal y responsabilidad",
      text: "Los servicios ofrecidos son de carácter espiritual, simbólico y de orientación personal. El tarot muestra tendencias energéticas y escenarios probables, no verdades absolutas. No sustituyen asesoramiento ni tratamiento profesional médico, psicológico, psiquiátrico, legal ni financiero."
    },
    {
      title: "Política de privacidad y datos",
      text: "Los datos personales y testimonios compartidos (nombre, WhatsApp, correo, fechas y observaciones del caso) son tratados con absoluta confidencialidad y reserva. Se utilizan únicamente para coordinar y realizar el servicio solicitado y jamás se comparten con terceros."
    },
    {
      title: "Precios y medios de pago",
      text: "Los precios pueden actualizarse sin previo aviso. El valor válido y respetado para cada reserva es el publicado en la web al momento de realizar la transferencia. Cada medio de pago debe completarse según los datos y monedas indicados en el checkout."
    },
    {
      title: "Plazos de entrega y demoras",
      text: "Los plazos generales de lecturas y rituales son de 1 a 2 semanas según la cantidad de trabajos agendados y la naturaleza del caso. Pilar se reserva el derecho de modificar o extender plazos en temporadas de alta demanda o por circunstancias de fuerza mayor, informando siempre al consultante."
    },
    {
      title: "Política de no reembolso",
      text: "No se realizan reembolsos ni devoluciones de dinero una vez efectuado el pago. Te recomendamos verificar detalladamente el servicio elegido, los términos y los datos de transferencia antes de confirmar la operación."
    },
    {
      title: "Seguimiento de rituales",
      text: "Los rituales incluyen 1 refuerzo sin costo cuando corresponda y 2 lecturas de seguimiento: aproximadamente a las 5 semanas y a los 4 meses y medio posteriores al inicio del trabajo."
    },
    {
      title: "Evaluación de refuerzo",
      text: "El refuerzo no se aplica de manera automática. Primero se evalúa la evolución energética del proceso; puede no proceder en caso de interferencias reiteradas del consultante o incumplimiento de las recomendaciones brindadas."
    },
    {
      title: "Ética, respeto y seguridad",
      text: "Se mantiene una política de tolerancia cero frente a faltas de respeto, insultos, acoso, spam o llamadas no coordinadas. No se realizan trabajos espirituales destructivos ni dirigidos contra niños o menores de edad."
    }
  ];

  // Short terms shown in the acceptance dialog (checkout step 4)
  content.TERMS = [
    {
      title: "Aviso legal y responsabilidad",
      text: "Los servicios ofrecidos son de carácter espiritual, intuitivo y de orientación personal. El tarot refleja tendencias energéticas y escenarios probables, no sentencias absolutas. No sustituyen asesoramiento profesional médico, psicológico, psiquiátrico, financiero ni legal."
    },
    {
      title: "Política de no reembolso",
      text: "No se realizan devoluciones ni cancelaciones una vez efectuado el pago y reservado el turno de trabajo espiritual. Te sugerimos revisar con atención tus servicios elegidos antes de confirmar."
    },
    {
      title: "Privacidad de tus datos",
      text: "Tu nombre, WhatsApp, fotos o datos personales se tratan con absoluta reserva y confidencialidad. Jamás serán cedidos a terceros."
    },
    {
      title: "Plazos y seguimiento",
      text: "Los plazos generales de entrega de lecturas e informes de rituales son de 1 a 2 semanas. Los rituales que corresponden incluyen fotos, videos o audios de evidencia y su lectura de seguimiento."
    }
  ];

  content.DELIVERY = {
    reading: {
      title: "Lecturas",
      text: "1 a 2 semanas, según cantidad de servicios agendados y circunstancias del caso."
    },
    ritual: {
      title: "Rituales y trabajos espirituales",
      text: "1 a 2 semanas. Cuando corresponda se envían fotos, videos, evidencias y audios; el informe puede tardar hasta 3 días hábiles."
    }
  };

  content.LOYALTY = {
    eyebrow: "Programa de fidelidad",
    title: "Círculo Pilar",
    headline: "Compra + participa + acumula + canjea.",
    copy: "El programa recompensa tanto compras como participación real dentro de la comunidad. Los puntos también determinan tu nivel dentro del club.",
    rule1: "1 USD gastado = 1 punto",
    rule2: "1K ARS gastado = 1 punto",
    levelsNote: "Los niveles se calculan por puntos históricos: canjear recompensas no hace que bajes de nivel.",
    levels: ["Luna Nueva · 0–99", "Luna Creciente · 100–249", "Luna Llena · 250–499", "Eclipse · 500+"],
    account: "Para consultar tus puntos, nivel y recompensas disponibles, escríbenos por WhatsApp.",
    rewards: [
      { pts: "50 pts", text: "Pregunta corta gratis" },
      { pts: "100 pts", text: "5 USD de crédito" },
      { pts: "150 pts", text: "Pregunta extensa gratis" },
      { pts: "200 pts", text: "10 USD de crédito" },
      { pts: "300 pts", text: "15 USD de crédito + prioridad de agenda" },
      { pts: "500 pts", text: "20 USD de crédito o lectura de hasta 20 USD" }
    ]
  };

  content.AGENDA = {
    title: "Elige tu fecha y queda agendada.",
    copy: "Consulta los horarios disponibles y reserva directamente en el calendario compartido. Horario de atención: 10:00 a. m. a 10:00 p. m. (Argentina). La agenda se cierra los viernes y vuelve a abrir los lunes por la mañana.",
    questionTitle: "¿Cuándo necesitas agenda?",
    question: "Las lecturas pueden realizarse por texto, audio, llamada o videollamada. Llamadas y videollamadas tienen un recargo adicional de 2 USD y se realizan dentro del horario establecido al agendar.",
    button: "Reservar fecha y hora",
    notice: "Elige una fecha y hora disponible. La reserva se registrará en el calendario compartido de Pilar.",
    deadlinesTitle: "Plazos generales"
  };

  content.CONTACT = {
    eyebrow: "Medios oficiales",
    title: "¿Necesitas ayuda?",
    copy: "Si no sabes qué lectura o ritual elegir, escribe brevemente tu situación y Pilar podrá orientarte. Utiliza únicamente los medios oficiales de esta página.",
    button: "WhatsApp · ¿Necesitas ayuda?",
    phoneNote: "WhatsApp oficial: +54 9 3872 21-5174",
    socials: [
      { label: "Instagram @pilaromm", href: "https://www.instagram.com/pilaromm/" },
      { label: "X @pilarommm", href: "https://x.com/pilarommm" },
      { label: "TikTok @pilitaommm", href: "https://www.tiktok.com/@pilitaommm" }
    ]
  };

  content.FOOTER = ["© 2026 Pilar Tarot", "Bruja · Tarotista · Guía espiritual", "Tu intuición ya sabe."];

  content.WA_TEXT = {
    help: "Hola Pilar ✨ Necesito ayuda para elegir un servicio.",
    browse: "Hola Pilar ✨ Quisiera consultar por tus lecturas y servicios.",
    points: "Hola Pilar ✨ Quiero consultar mi nivel en el Círculo Pilar."
  };

  content.STEPS = ["Resumen", "Tus datos", "Pago", "Confirmar"];
})((window.PT = window.PT || {}));
