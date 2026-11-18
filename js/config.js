/* Business data: catalog, contact config and payment details.
   Catalog entries and payment data are copied verbatim from v2 (prices must never be edited here
   without updating the business source). Exposed on the PT namespace; classic script, no modules. */
(function (PT) {
  "use strict";


  PT.CONFIG = Object.freeze({
    whatsappNumber: "5493872215174",
    googleBookingUrl: "https://calendar.app.google/eL74gUeY69L24Z8V6"
  });

  // prettier-ignore
  // price table: one line per service so it is easy to edit and compare
  PT.CATALOG = Object.freeze([


    // combos and intensive rituals
    { id: "autoendulce-magnetismo",                     category: "Combos", kind: "ritual", name: "Autoendulce + Magnetismo",                             ars: 37000, usd: 37, paypal: 40, description: "Combina amor propio y confianza personal con un trabajo de magnetismo destinado a potenciar presencia, seguridad y energía de atracción." },
    { id: "sanacion-vincular-endulzamiento",             category: "Combos", kind: "ritual", name: "Sanación Vincular + Endulzamiento",                     ars: 45000, usd: 45, paypal: 48, description: "Trabaja primero cargas y heridas emocionales del vínculo y posteriormente potencia una dinámica más cariñosa, dulce y receptiva." },
    { id: "humillacion-retorno",                         category: "Combos", kind: "ritual", name: "Humillación + Retorno",                                ars: 50000, usd: 50, paypal: 53, description: "Combina un trabajo sobre orgullo y resistencia con una intención de acercamiento y retorno." },
    { id: "union-vincular-forzada-formalizacion",         category: "Combos", kind: "ritual", name: "Unión Vincular (Forzada) + Formalización",             ars: 50000, usd: 50, paypal: 53, description: "Trabajo combinado dirigido a fortalecer intensamente un vínculo y movilizarlo hacia una relación más definida, estable o formal." },
    { id: "humillacion-corte-de-terceros",               category: "Combos", kind: "ritual", name: "Humillación + Corte de Terceros",                      ars: 55000, usd: 55, paypal: 57, description: "Busca reducir la resistencia de la persona de interés mientras se trabaja simultáneamente en disminuir la influencia de una tercera persona." },
    { id: "rompe-ego-retorno",                          category: "Combos", kind: "ritual", name: "Rompe Ego + Retorno",                                  ars: 55000, usd: 55, paypal: 58, description: "Orientado a disminuir barreras relacionadas con orgullo, terquedad o resistencia para favorecer un posible regreso y acercamiento." },
    { id: "dominio-desespero",                          category: "Combos", kind: "ritual", name: "Dominio + Desespero",                                  ars: 56000, usd: 56, paypal: 59, description: "Une un trabajo de influencia dentro del vínculo con otro dirigido a intensificar la necesidad de contacto y acercamiento." },
    { id: "humillacion-sumision",                        category: "Combos", kind: "ritual", name: "Humillación + Sumisión",                               ars: 58000, usd: 58, paypal: 60, description: "Combina el trabajo sobre orgullo y resistencia con una energía orientada a favorecer mayor receptividad y disposición dentro del vínculo." },
    { id: "sanacion-vincular-union-vincular",             category: "Combos", kind: "ritual", name: "Sanación Vincular + Unión Vincular",                    ars: 60000, usd: 60, paypal: 63, description: "Combina la sanación de conflictos y heridas del vínculo con un trabajo enfocado en fortalecer nuevamente la conexión entre ambas personas." },
    { id: "humillacion-sumision-corte-de-terceros",       category: "Combos", kind: "ritual", name: "Humillación + Sumisión + Corte de Terceros",            ars: 70000, usd: 70, paypal: 72, description: "Trabajo combinado para disminuir orgullo y oposición, favorecer mayor receptividad y trabajar sobre interferencias externas dentro del vínculo." },
    { id: "humillacion-retorno-alejamiento",             category: "Combos", kind: "ritual", name: "Humillación + Retorno + Alejamiento",                  ars: 86000, usd: 86, paypal: 89, description: "Trabajo combinado para disminuir orgullo y resistencia, favorecer un regreso y trabajar simultáneamente sobre personas o energías que interfieran en el vínculo." },
    { id: "dominio-desespero-alejamiento-de-terceros",  category: "Combos", kind: "ritual", name: "Dominio + Desespero + Alejamiento de Terceros",        ars: 90000, usd: 90, paypal: 93, description: "Combinación de tres trabajos que busca reforzar tu influencia dentro del vínculo, aumentar la necesidad de acercamiento y disminuir interferencias de terceras personas." },
    { id: "limpieza-sanacion-apertura",                 category: "Combos", kind: "ritual", name: "Limpieza + Sanación + Apertura",                        ars: 86000, usd: 86, paypal: 89, description: "Combo enfocado en limpiar cargas del vínculo, sanar heridas emocionales y favorecer una comunicación más abierta, sincera y receptiva." },
    { id: "apertura-destrabe-endulzamiento",            category: "Combos", kind: "ritual", name: "Apertura + Destrabe + Endulzamiento",                  ars: 73000, usd: 73, paypal: 76,  description: "Trabaja bloqueos y dificultades en la comunicación, buscando destrabar el vínculo y potenciar el acercamiento, la dulzura y el afecto existente."},
    { id: "limpieza-sanacion-rompe-ego-retorno-reconciliación", category: "Combos", kind: "ritual", name: "Limpieza + Sanación + Rompe Ego + Retorno + Reconciliación", ars: 147000, usd: 147, paypal: 150, description: "Trabajo integral para vínculos distanciados: limpia y sana la conexión, trabaja barreras de orgullo y resistencia, y favorece el retorno, el acercamiento y una posible reconciliación."},
    
      // binding rituals 
      { id: "amarre-mental-vincular", category: "Amarres", kind: "ritual", name: "Amarre Mental Vincular", ars: 45000, usd: 45, paypal: 48, description: "Un trabajo mental para despejar la confusión, ordenar las ideas y devolver el foco, la calma, y la concentración de la otra persona a vos. De manera positiva y tranquila." },
      { id: "amarre-simple", category: "Amarres", kind: "ritual", name: "Amarre Simple", ars: 50000, usd: 43, paypal: 46, description: "Crea una dependencia leve a la persona hacia ti. Duración: 7 meses." },
      { id: "amarre-con-vudu", category: "Amarres", kind: "ritual", name: "Amarre con Vudú", ars: 100000, usd: 100, paypal: 105, description: "Un amarre que controla a la persona, la amansa y es trabajado para generar dependencia física y emocional fuerte en la persona." },
    // single questions
    { id: "pregunta-si-no",              category: "Preguntas",                           kind: "question", name: "Pregunta Sí / No",                      ars: 500, usd: 2, paypal: 2, description: "Respuesta directa a una pregunta puntual cuya consulta pueda resolverse principalmente con un sí o un no." },
    { id: "pregunta-corta",             category: "Preguntas",                           kind: "question", name: "Pregunta Corta",                         ars: 2500, usd: 3, paypal: 4, description: "Una pregunta concreta acompañada de una explicación breve sobre la energía o situación consultada." },
    { id: "pregunta-extensa",           category: "Preguntas",                           kind: "question", name: "Pregunta Extensa",                       ars:  4200, usd:  4, paypal:  6, description: "Análisis más profundo de una pregunta específica, incluyendo contexto, energía de la situación y consejo del tarot." },
    { id: "lectura-personalizada-6-preguntas", category: "Preguntas",                   kind: "reading",  name: "Lectura Personalizada — 6 preguntas",    ars: 15000, usd: 15, paypal: 16, description: "Puedes seleccionar seis preguntas diferentes para trabajar durante una misma lectura y recibir una respuesta individual para cada una." },

    // basic readings
    { id: "lectura-de-mascota",         category: "Lecturas especiales",                 kind: "reading", name: "Lectura de Mascota",                      ars:  8000, usd:  8, paypal: 11, description: "Lectura intuitiva enfocada en explorar el vínculo con tu mascota y aquello que podría querer transmitirte. Incluye: ¿Tiene algún mensaje para mí? ¿Cómo se siente conmigo? Canalización." },
    { id: "estado-de-la-manifestacion",  category: "Lecturas espirituales",               kind: "reading", name: "Estado de la Manifestación",              ars:  9000, usd:  9, paypal: 12, description: "Revisa cómo se encuentra energéticamente aquello que estás intentando manifestar, qué puede estar favoreciéndolo, qué lo bloquea y qué puedes trabajar para avanzar." },
    { id: "lectura-de-autoconocimiento", category: "Lecturas especiales",                kind: "reading", name: "Lectura de Autoconocimiento",            ars: 10000, usd: 10, paypal: 13, description: "Lectura para comprender qué aspectos necesitas trabajar personalmente, dónde estás colocando tu energía y qué bloqueos pueden estar impidiendo tu crecimiento. Incluye: ¿En qué debo enfocar mi energía? ¿Qué me tiene trabado/a? ¿Cómo estoy en el plano espiritual y terrenal? Consejo final." },
    { id: "mensaje-del-mas-alla",         category: "Lecturas espirituales",               kind: "reading", name: "Mensaje del Más Allá",                   ars: 11000, usd: 11, paypal: 15, description: "Lectura espiritual destinada a recibir mensajes, sensaciones o información simbólica relacionada con un ser querido fallecido." },
    { id: "lectura-diagnostica",         category: "Lecturas básicas",                    kind: "reading", name: "Lectura Diagnóstica",                    ars: 5000, usd: 5, paypal: 8, description: "Lectura previa para evaluar una situación, conocer las energías presentes y determinar qué tipo de trabajo o enfoque espiritual puede ajustarse mejor al caso." },
    { id: "hacia-donde-estoy-yendo",     category: "Lecturas espirituales",               kind: "reading", name: "¿Hacia dónde estoy yendo?",               ars: 12000, usd: 12, paypal: 15, description: "Explora el camino que estás construyendo actualmente, las posibilidades que pueden presentarse y los aspectos de tu vida que podrían tomar mayor protagonismo próximamente." },
    { id: "lectura-de-estudio",         category: "Lecturas variadas",                   kind: "reading", name: "Lectura de Estudio",                      ars: 8000, usd: 8, paypal: 9, description: "Analiza cómo puede desarrollarse tu semestre, año académico o examen, qué aspectos necesitan mayor atención y dónde conviene concentrar tus esfuerzos." },
    { id: "lectura-vincular",           category: "Lecturas básicas",                    kind: "reading", name: "Lectura Vincular",                       ars: 12000, usd: 12, paypal: 13, description: "Explora el vínculo entre dos personas, observando la perspectiva de ambos, sentimientos, dinámica actual, fortalezas, dificultades y aspectos que necesitan trabajar." },
    { id: "taroscopo-personalizado",     category: "Lecturas variadas",                   kind: "reading", name: "Taróscopo Personalizado",                 ars: 13000, usd: 13, paypal: 15, description: "Lectura personalizada que combina orientación del tarot con tu energía individual para revisar diferentes aspectos de tu presente y lo que puede aproximarse." },
    { id: "que-siente-por-mi",           category: "Lecturas básicas",                    kind: "reading", name: "¿Qué siente por mí?",                    ars: 14000, usd: 14, paypal: 15, description: "Lectura enfocada en conocer los pensamientos, emociones, intenciones y percepción que una persona específica mantiene hacia ti." },
    { id: "lectura-ex-vinculo",          category: "Lecturas básicas",                    kind: "reading", name: "Lectura Ex-vínculo",                     ars: 12000, usd: 12, paypal: 13, description: "Analiza los sentimientos que aún existen entre ambos, qué piensa tu ex sobre la situación, si existe nostalgia o intención de regresar y cómo se encuentra actualmente el vínculo." },
    { id: "lectura-general",            category: "Lecturas básicas",                    kind: "reading", name: "Lectura General",                       ars: 10000, usd: 10, paypal: 11, description: "Una mirada completa a las principales áreas de tu vida para conocer las energías actuales, situaciones importantes y aquello que necesita mayor atención." },
    { id: "lectura-proximo-amor",        category: "Lecturas básicas",                    kind: "reading", name: "Lectura Próximo Amor",                   ars: 15000, usd: 15, paypal: 18, description: "Permite explorar la energía de tu próxima conexión amorosa, qué tipo de persona puede acercarse, cómo podría desarrollarse el vínculo y qué debes tener en cuenta." },
    { id: "lectura-de-trabajo",         category: "Lecturas variadas",                   kind: "reading", name: "Lectura de Trabajo",                      ars: 10000, usd: 10, paypal: 11, description: "Responde inquietudes relacionadas con empleo, oportunidades laborales, cambios profesionales, aumentos, entrevistas y decisiones importantes dentro del ámbito laboral." },
    { id: "lectura-de-cumpleanos",       category: "Lecturas variadas",                   kind: "reading", name: "Lectura de Cumpleaños",                   ars: 16000, usd: 16, paypal: 17, description: "Lectura especial para tu nuevo ciclo personal, enfocada en las energías que se abren a partir de tu cumpleaños y aquello que puede acompañarte durante los próximos meses." },
    { id: "lectura-de-brujeria",         category: "Lecturas especiales",                 kind: "reading", name: "Lectura de Brujería",                     ars: 18000, usd: 18, paypal: 21, description: "Lectura enfocada en explorar si existen energías que puedan estar afectándote y comprender el origen de la sensación de bloqueo. Incluye: ¿Tengo algún trabajo? ¿Qué tipo de trabajo es? ¿Por qué fue realizado? Posibles características de quien lo realizó. Si no aparece brujería: ¿Por qué me siento así? ¿Qué está generando el bloqueo? ¿Cómo puedo trabajar ese trabe? Consejo final." },
    { id: "lectura-de-vidas-pasadas",   category: "Lecturas espirituales",               kind: "reading", name: "Lectura de Vidas Pasadas",                ars: 18000, usd: 18, paypal: 19, description: "Explora quién pudiste haber sido en otras vidas y si determinados vínculos, comportamientos o situaciones actuales podrían estar relacionados con experiencias anteriores." },
    { id: "lectura-de-guias-espirituales", category: "Lecturas espirituales",             kind: "reading", name: "Lectura de Guías Espirituales",           ars: 24000, usd: 24, paypal: 27, description: "Orientada a conectar con tus guías, conocer los mensajes que tienen para ti y recibir consejos relacionados con tu camino personal y espiritual." },
    { id: "lectura-anual",              category: "Lecturas variadas",                   kind: "reading", name: "Lectura Anual",                          ars: 35000, usd: 35, paypal: 38, description: "Lectura amplia de las principales áreas de tu vida para observar tendencias, momentos importantes, oportunidades, advertencias y energías predominantes del año." },

    // free tarot over a call
    { id: "tarot-libre-30-minutos",     category: "Tarot libre",                         kind: "reading", name: "Tarot Libre — 30 minutos",               ars: 30000, usd: 30, paypal: 33, description: "Se realiza mediante llamada. Durante 30 minutos puedes formular todas las preguntas que alcancen dentro del tiempo disponible." },
    { id: "tarot-libre-1-hora",         category: "Tarot libre",                         kind: "reading", name: "Tarot Libre — 1 hora",                   ars: 40000, usd: 40, paypal: 41, description: "Se realiza mediante llamada. Durante una hora puedes formular todas las preguntas que alcancen dentro del tiempo disponible." },

    // healings and openings
    { id: "apertura-comunicacional",                    category: "Aperturas", kind: "ritual", name: "Apertura comunicacional",                            ars: 26000, usd: 26, paypal: 29, description: "Hechizo diseñado para destrabar silencios y bloqueos, abrir canales de diálogo y propiciar que esa persona tome la iniciativa de buscarte y comunicarse." },
    { id: "apertura-emocional",                         category: "Aperturas", kind: "ritual", name: "Apertura emocional",                                 ars: 26000, usd: 26, paypal: 29, description: "Trabajo espiritual y ritual de endulzamiento para disolver la frialdad y las corazas afectivas, facilitando que reconozca y exprese lo que siente por ti." },
    { id: "sanacion-vincular",           category: "Sanaciones",                          kind: "healing", name: "Sanación Vincular",                     ars: 25000, usd: 25, paypal: 28, description: "Busca trabajar heridas, tensiones y cargas emocionales presentes dentro de un vínculo para favorecer una interacción más tranquila y armoniosa." },
    { id: "destrabe-emocional-vincular", category: "Sanaciones",                         kind: "healing", name: "Destrabe Emocional / Vincular",         ars: 30000, usd: 30, paypal: 33, description: "Ayuda a movilizar bloqueos emocionales que dificultan el acercamiento, la comunicación o una posible reconciliación." },
    { id: "limpieza-vincular",           category: "Sanaciones",                         kind: "healing", name: "Limpieza Vincular",                     ars: 31000, usd: 31, paypal: 34, description: "Trabajo destinado a limpiar cargas, tensiones y energías acumuladas dentro de un vínculo para favorecer una dinámica más equilibrada." },

    // protection and wellbeing
    { id: "ocultamientos",              category: "Protección y limpieza",               kind: "ritual",  name: "Ocultamientos",                         ars: 10000, usd: 10, paypal: 13, description: "Trabajo destinado a mantener determinada situación, intención o proceso espiritualmente reservado frente a interferencias o energías externas." },
    { id: "velas-de-ansiedad",          category: "Manifestación y bienestar",           kind: "ritual",  name: "Velas de Ansiedad",                     ars: 15000, usd: 15, paypal: 16, description: "Velas trabajadas con intención de calma y equilibrio para acompañarte espiritualmente durante períodos de ansiedad, inquietud o pensamientos repetitivos. No sustituyen tratamiento psicológico ni médico." },
    { id: "estudios",                   category: "Trabajo, estudios y prosperidad",     kind: "ritual",  name: "Estudios",                              ars: 16000, usd: 16, paypal: 19, description: "Trabajo destinado a favorecer concentración, rendimiento y confianza frente a materias, estudios o exámenes." },
    { id: "magnetismo",                 category: "Belleza, amor propio y magnetismo",   kind: "ritual",  name: "Magnetismo",                            ars: 18000, usd: 18, paypal: 21, description: "Trabajo personal orientado a potenciar presencia, seguridad y energía de atracción para ayudarte a proyectarte con mayor confianza." },
    { id: "vela-de-manifestacion",       category: "Manifestación y bienestar",           kind: "ritual",  name: "Vela de Manifestación",                 ars: 10000, usd: 10, paypal: 11, description: "Vela preparada e intencionada para acompañar energéticamente un deseo u objetivo específico que quieras manifestar." },
    { id: "autoendulce",                category: "Belleza, amor propio y magnetismo",   kind: "ritual",  name: "Autoendulce",                           ars: 25000, usd: 25, paypal: 28, description: "Trabajo personal enfocado en mejorar la percepción que tienes de ti, fortalecer confianza, autoestima y seguridad, y favorecer una energía más atractiva ante los demás." },
    { id: "atrae-clientes",             category: "Trabajo, estudios y prosperidad",     kind: "ritual",  name: "Atrae Clientes",                        ars: 26000, usd: 26, paypal: 29, description: "Trabajo enfocado en potenciar la energía comercial de un negocio y favorecer mayor movimiento, visibilidad y llegada de potenciales clientes." },
    { id: "proteccion",                  category: "Protección y limpieza",               kind: "ritual",  name: "Protección",                            ars: 22000, usd: 22, paypal: 23, description: "Trabajo destinado a reforzar tu protección energética frente a influencias negativas, conflictos o situaciones que puedan afectarte." },
    { id: "trabajo",                    category: "Trabajo, estudios y prosperidad",     kind: "ritual",  name: "Trabajo",                               ars: 27000, usd: 27, paypal: 30, description: "Ritual dirigido a abrir oportunidades laborales, favorecer entrevistas, contratos, ascensos o mejoras profesionales." },
    { id: "limpieza",                   category: "Protección y limpieza",               kind: "ritual",  name: "Limpieza",                              ars: 25000, usd: 25, paypal: 26, description: "Ritual enfocado en eliminar cargas energéticas acumuladas y favorecer una sensación de renovación y mayor equilibrio." },
    { id: "limpieza-de-brujeria-trabajos", category: "Protección y limpieza",            kind: "ritual",  name: "Limpieza de Brujería / Trabajos",       ars: 37000, usd: 37, paypal: 40, description: "Ritual destinado a trabajar energéticamente sobre cargas que se perciban como provenientes de trabajos espirituales, acompañado de limpieza y protección." },
    { id: "calla-bocas",                category: "Protección y limpieza",               kind: "ritual",  name: "Calla Bocas",                           ars: 38000, usd: 38, paypal: 41, description: "Trabajo de protección destinado a disminuir chismes, comentarios dañinos, conflictos verbales o interferencias provenientes de otras personas." },
    { id: "volteo",                     category: "Protección y limpieza",               kind: "ritual",  name: "Volteo",                                ars: 40000, usd: 40, paypal: 43, description: "Trabajo enfocado en revertir energías negativas dirigidas hacia ti y devolver simbólicamente aquello que no te pertenece." },
    { id: "autoendulce-con-deidad-afrodita", category: "Belleza, amor propio y magnetismo", kind: "ritual", name: "Autoendulce con Deidad — Afrodita",  ars: 45000, usd: 45, paypal: 48, description: "Versión intensificada del autoendulzamiento trabajada simbólicamente con la energía de Afrodita, enfocada en autoestima, belleza, amor propio y magnetismo personal." },
    { id: "cambio-fisico",               category: "Belleza, amor propio y magnetismo",   kind: "ritual",  name: "Cambio Físico",                         ars: 39000, usd: 41, paypal: 43, description: "Ritual simbólico de acompañamiento dirigido a reforzar la intención de transformación física y ayudarte a enfocar tu energía en los cambios que deseas alcanzar." },

    // love and bonds
    { id: "atraer-amor",                category: "Amor y vínculos",                     kind: "ritual",  name: "Atraer Amor",                           ars: 20000, usd: 20, paypal: 23, description: "Trabajo dirigido a abrir caminos en el área amorosa y favorecer oportunidades para nuevas conexiones sentimentales." },
    { id: "reconciliacion",              category: "Amor y vínculos",                     kind: "ritual",  name: "Reconciliación",                        ars: 28000, usd: 28, paypal: 31, description: "Trabajo destinado a facilitar el reencuentro y la recuperación del vínculo entre dos personas después de conflictos, discusiones o distanciamiento." },
    { id: "formalizacion",               category: "Amor y vínculos",                     kind: "ritual",  name: "Formalización",                         ars: 30000, usd: 30, paypal: 33, description: "Trabajo orientado a impulsar un vínculo hacia una etapa más clara, estable y formal." },
    { id: "retorno",                    category: "Amor y vínculos",                     kind: "ritual",  name: "Retorno",                               ars: 35000, usd: 35, paypal: 38, description: "Ritual orientado a favorecer el regreso de una persona y abrir nuevamente el camino hacia la comunicación y el acercamiento." },
    { id: "tormento",                   category: "Amor y vínculos",                     kind: "ritual",  name: "Tormento",                              ars: 45000, usd: 40, paypal: 43, description: "Trabajo enfocado en generar inquietud, pensamientos recurrentes y una fuerte necesidad de acercamiento hacia quien solicita el ritual." },
    { id: "desespero",                  category: "Amor y vínculos",                     kind: "ritual",  name: "Desespero",                             ars: 42000, usd: 42, paypal: 45, description: "Busca intensificar la necesidad de contacto y acercamiento de una persona hacia ti, generando mayor urgencia por recuperar o fortalecer el vínculo." },
    { id: "dominio",                    category: "Amor y vínculos",                     kind: "ritual",  name: "Dominio",                               ars: 45000, usd: 45, paypal: 48, description: "Trabajo orientado a intensificar tu influencia dentro de una situación o vínculo y reforzar energéticamente tu posición frente a la persona involucrada." },
    { id: "humillacion",                 category: "Amor y vínculos",                     kind: "ritual",  name: "Humillación",                           ars: 45000, usd: 45, paypal: 48, description: "Trabajo destinado a disminuir orgullo y resistencia dentro de un vínculo para favorecer que la persona reconozca sus acciones y adopte una actitud más receptiva." },
    { id: "rompe-ego",                   category: "Amor y vínculos",                     kind: "ritual",  name: "Rompe Ego",                             ars: 29000, usd: 31, paypal: 34, description: "Ritual para quebrar el orgullo, la terquedad y la frialdad que frenan el acercamiento. Baja las defensas y la necesidad de tener el control, haciendo que las ganas reales de buscarte y hablarte pesen más que su postura." },
    { id: "union-de-pareja",             category: "Amor y vínculos",                     kind: "ritual",  name: "Unión de Pareja",                       ars: 55000, usd: 55, paypal: 58, description: "Ritual enfocado en fortalecer la unión, cercanía, compromiso y estabilidad emocional dentro de una pareja." },
    { id: "endulce",                     category: "Amor y vínculos",                     kind: "ritual",   name: "Endulce",                              ars: 25000, usd: 25, paypal: 27, description: "Ritual destinado a suavizar y armonizar el vínculo entre dos personas, potenciando el afecto, el acercamiento y la comunicación a partir de sentimientos ya existentes." },
    { id: "armonización",                 category: "Amor y vínculos",                     kind: "ritual",   name: "Armonización",                         ars: 45000, usd: 45, paypal: 48, description: "Trabajo destinado a equilibrar la energía de un vínculo, suavizar tensiones y favorecer una dinámica más tranquila y receptiva." },   
    // detachments 
    { id: "separación",                 category: "Desvinculaciones",                       kind: "ritual", name: "Separación",                            ars: 40000, usd: 40, paypal: 43, description: "Ritual destinado a generar distanciamiento y desgaste entre dos personas, debilitando progresivamente su vínculo, conexión y comunicación."},
    { id: "alejamiento-de-terceros",    category: "Desvinculaciones",                     kind: "ritual",  name: "Alejamiento de Terceros",               ars: 33000, usd: 33, paypal: 36, description: "Trabajo pensado para debilitar y cortar la influencia o vínculo existente entre la persona de interés y alguien que está interfiriendo en la situación." },
    { id: "corte-de-lazos",             category: "Desvinculaciones",                     kind: "ritual",  name: "Corte de Lazos",                        ars: 30000, usd: 30, paypal: 33, description: "Ritual destinado a cortar el apego y la carga emocional vinculada con una persona o situación que deseas dejar atrás." },

    ].map(Object.freeze));

  PT.PAYMENT = Object.freeze({
    arg: Object.freeze({
      title: "Cuenta Argentina",
      rows: Object.freeze([
        Object.freeze({ label: "CBU", value: "4530000800013191590698" }),
        Object.freeze({ label: "Alias", value: "pilita.v" })
      ]),
      holder: "Pilar Agostina Vega"
    }),
    paypal: Object.freeze({
      title: "PayPal",
      desc: "Abona el total PayPal mostrado en el carrito.",
      link: Object.freeze({ href: "https://www.paypal.me/pilarcitav", text: "Abrir PayPal" })
    }),
    prex: Object.freeze({
      title: "PREX",
      desc: "Disponible para Uruguay, Paraguay, Canadá, México, Brasil y Chile.",
      rows: Object.freeze([
        Object.freeze({ label: "Cuenta Prex", value: "31419492" }),
        Object.freeze({ label: "CVU Pesos", value: "0000013000032314194926" }),
        Object.freeze({ label: "Alias", value: "PILITA.PREX" })
      ])
    }),
    binance: Object.freeze({
      title: "Binance",
      rows: Object.freeze([Object.freeze({ label: "Binance ID", value: "1188562405" })]),
      desc: "Usa el total USD / USDT mostrado en el carrito."
    })
  });


  // lookup by id
  PT.byId = Object.create(null);
  PT.CATALOG.forEach(function (item) {
    PT.byId[item.id] = item;
  });
})((window.PT = window.PT || {}));
