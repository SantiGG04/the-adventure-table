Narrador.paquete({
  "formato": 1,
  "id": "basico",
  "nombre": "The Adventure Table básico (oráculo y palabras)",
  "nombre_corto": "Básico",
  "version": "1.0.0",
  "idioma": "es",
  "licencia": "libre — contenido original del proyecto",
  "fuente": "Original del proyecto: un oráculo de sí/no por porcentajes, escenas simples y cuatro tablas de palabras para interpretar. No usa tablas de ningún libro.",
  "al_cerrar_escena": ["bas_al_cerrar_escena"],

  "ayuda": {
    "guia": {
      "titulo": "The Adventure Table básico: preguntas, escenas y palabras",
      "intro": "Lo mínimo para jugar en solitario: le hacés preguntas de sí o no al oráculo, armás escenas y, cuando algo te sorprende o necesitás una idea, tirás **palabras para interpretar**. **Vos interpretás**: The Adventure Table solo tira los dados y lleva el registro.\n\nEs un paquete libre y sencillo. Si usás otra herramienta con su propio oráculo, no hace falta tenerlo activo, pero el recorrido «Primeros pasos» sirve igual para aprender la pantalla.",
      "secciones": [
        {"id": "empezar", "titulo": "Cómo empezar una partida", "texto": "Esto es una guía, no un reglamento: usá el orden y las herramientas que te sirvan (más abajo hay una nota sobre eso).\n\n**Marco:** decidí el setting (dónde y cuándo) y el tono (épico, oscuro, de misterio, con humor…). Te conviene crear en **Contexto** una nota llamada «Contexto inicial» y anotarlo ahí, para tenerlo a mano mientras jugás.\n\n**Personajes e hilos:** creá tu personaje y anotalo en **Personajes (PJ)**. Después sumá sus **hilos**: lo que persigue o tiene pendiente (una meta, una deuda, un secreto), y anotalos en **Marcadores de progreso** (subtipo **Hilo**, el que viene elegido). Así los eventos tienen con qué trabajar.\n\n**Opcional:** si querés, sumá **relaciones** (personas importantes en la vida del personaje, en **PNJs y facciones**) y **lugares**.\n\n**Escena inicial:** preguntate dónde está tu personaje, qué está haciendo y qué quiere. Inventá la escena, tirala (**Nueva escena** sin texto o **Evento aleatorio**) o usá otra herramienta que arme tramas. Que algo esté en movimiento y con pocos detalles: el resto aparece jugando.\n\n**Todo esto es flexible.** Podés cambiar el orden: tal vez te sirva más inventar primero la escena inicial y, a partir de ella, decidir quién es tu personaje y cuál es el marco."},
        {
          "titulo": "Preguntar al oráculo",
          "texto": "Escribí una pregunta y apretá Enter: tira directo. Arriba del cuadro queda una etiqueta editable con lo que se entendió (tipo de pregunta, probabilidad). Si la cambiás, vuelve a tirar y la tirada anterior queda tachada.\n\nLa probabilidad es qué tan esperable te parece el «sí», y la decidís vos. Se escribe con atajos al final de la frase: `+` probable, `++` muy probable, `+++` casi seguro, `-` improbable, `--` muy improbable, `---` casi imposible. Sin atajo, se toma 50/50. También entiende palabras (\"probablemente\", \"quizás\"). El botón **?** junto al cuadro de texto muestra todos.\n\nLa respuesta tiene seis posibilidades: **sí**, **no**, **sí excepcional** y **no excepcional** (más fuertes de lo que esperabas), y **sí, pero** y **no, pero** (una complicación en un sí, o un consuelo en un no). Los «pero» los interpretás vos: The Adventure Table te muestra un cartel para ayudarte a pensarlos.\n\n**Mejorar resultado** (regla opcional): al lado de «Pistas» de cada respuesta. Si el resultado no te sirve, podés subirlo un escalón (No excepcional → No → No, pero → Sí, pero → Sí → Sí excepcional) **pagando un precio**: lo elegís vos, o tirás en la tabla **Precio**. Se apaga en **Opciones**.",
          "ejemplos": [
            "¿Hay guardias en la puerta? ++",
            "¿Está cerrada la puerta?",
            "¿Me va a ayudar el herrero? -"
          ]
        },
        {
          "titulo": "Escenas",
          "texto": "**Nueva escena** empieza una escena. Podés escribir qué esperás que pase («escena llego al puerto») y The Adventure Table le pregunta al oráculo «¿empieza como esperabas?» (probable, salvo que lo cambies en **Opciones**). Con **sí** arranca como esperabas, con **sí, pero** con una complicación, con **no, pero** distinta pero con una salida, con **no** distinta, y con un **no excepcional** sale interrumpida por un evento. Si no escribís nada, la escena nace de un evento aleatorio. **Fin de escena** la cierra.",
          "ejemplos": [
            "Nueva escena: llego a la posada"
          ]
        },
        {
          "titulo": "Eventos y palabras para interpretar",
          "texto": "**Evento aleatorio** te dice qué tipo de cosa pasa (a quién o a qué afecta) y suma dos palabras. Se tira cuando lo pedís, cuando una pregunta al oráculo sale **doble** (11, 22, 33…), cuando una escena sale interrumpida (no excepcional) o cuando empezás una escena sin decir qué esperás. Cuántos dobles cuentan se elige en **Opciones** («Eventos aleatorios por dobles»): ninguno, de 11 a 55 (como viene) o todos, del 11 al 00. **Acción + Tema** y **Descripción** son pares de palabras para cuando te falta una idea: qué hace alguien, de qué trata algo, cómo es un lugar o un personaje. La interpretación final es tuya: buscá la lectura que mejor encaje con lo que viene pasando.",
          "ejemplos": [
            "¿Qué hace @Brakk?",
            "Describí #taberna"
          ]
        },
        {"id": "hilos_relojes", "titulo": "Marcadores de progreso: hilos, relojes y conflictos", "texto": "Todo lo que avanza hasta resolverse va en una sola lista, **Marcadores de progreso** (con `!Nombre` nombrás uno), agrupado por **subtipo**. El subtipo se cambia en la ficha; lo que tenía del otro subtipo se guarda, por si volvés.\n\n**Hilo:** una meta o un misterio abierto. Tiene una barra de avance (10 por defecto, o lo que diga su **Largo** en la ficha: corto 5, largo 15, muy largo 20). Al cerrar una escena aparece «¿Avanzó algún hilo?» con un botón por hilo abierto: tocá los que avanzaron (o ninguno). Cuando la barra se llena, The Adventure Table avisa que el hilo se puede resolver y ofrece tacharlo. Los eventos aleatorios eligen **solo entre los hilos**.\n\n**Reloj:** algo que avanza de a pasos: una amenaza que se acerca, un plazo que se acaba, algo que se completa (6 casilleros por defecto). Se crea con **Nuevo reloj** y cada uno elige cómo avanza: **a mano**, **preguntando al cerrar la escena** o **con una tirada** del oráculo al cerrarla.\n\n**Conflicto:** una pelea, persecución o discusión dentro de una escena. Se crea con **Iniciar conflicto** y son dos barras que compiten, **Ganar** y **Perder**, con el largo que fija la dificultad. Cada **Intercambio** es un sí/no del oráculo: el sí llena Ganar y el no llena Perder (los excepcionales, de a 2), y un doble en el d100 trae un **giro**. La primera barra que se llena decide. Si sigue abierto al cerrar la escena, The Adventure Table pregunta si lo cerrás.\n\nUn hilo o un reloj también pueden ser **enfrentados**: dos barras que compiten, una a favor y otra en contra (ej. «Escapamos» de 4 contra «Nos atrapan» de 6). El primero que se llena gana: The Adventure Table lo avisa y ofrece tacharlo o empezarlo de nuevo.", "ejemplos": ["nuevo reloj Los soldados nos alcanzan", "conflicto escapar del puerto con el mapa", "intercambio ¿llego al bote? +"]},
        {
          "titulo": "Nombrar cosas: @ # ! %",
          "texto": "Escribí `@Brakk` para nombrar un PNJ, `#taberna` un lugar, `!El robo` un hilo o `%Lía` un personaje. Si todavía no está en la lista, The Adventure Table sugiere anotarlo con un clic. Para nombres con espacios usá guion bajo: `@Capitana_Roja`.",
          "ejemplos": [
            "Hablo con @Brakk",
            "Estoy en #taberna"
          ]
        },
        {
          "titulo": "Notas",
          "texto": "Un mensaje que empieza con `//` (o Ctrl+Enter) se guarda como nota en el diario, sin tirar nada. Para anotar qué significa una tirada en tu historia, usá el botón **Interpretación**, debajo del resultado: queda en la misma entrada, y se puede editar o borrar."
        },
        {
          "titulo": "Tiradas de dados",
          "texto": "Para tirar dados sueltos, escribí una comilla `\"` seguida de los dados y apretá Enter. Se escribe cantidad, `d` y caras (`2d6`; sin cantidad es uno solo: `d20`). Se pueden sumar (o restar) varias tiradas y números fijos: el diario muestra cada dado y el total. No hace falta elegir nada de una lista: lo escribís vos.\n\nEl botón **Tirada de dados** (en el menú Básico) hace lo mismo pidiéndote qué tirar.",
          "ejemplos": [
            "\"1d10",
            "\"1d7+2d4",
            "\"1d100+10d12+30"
          ]
        },
        {
          "titulo": "Primera vez",
          "texto": "Si es tu primera vez, hay un recorrido corto por la pantalla.",
          "tutorial": "primeros_pasos"
        }
      ]
    },
    "tutoriales": {
      "primeros_pasos": {
        "titulo": "Primeros pasos",
        "descripcion": "Un recorrido de un minuto por la pantalla: dónde escribir, las escenas, el diario y el panel.",
        "ofrecer": true,
        "pasos": [{"titulo": "Acá escribís", "texto": "Este es el cuadro de texto. Escribís una pregunta (\"¿Hay alguien en la taberna?\"), lo que hace tu personaje o una nota. Enter tira directo.", "donde": "entrada", "abrir": "cerrar", "ejemplo": "¿Hay alguien en la taberna?"}, {"titulo": "Qué tan probable es", "texto": "Al final de una pregunta podés sumar `+` (más probable) o `-` (menos probable): `++`, `---`… Sin nada, es 50/50. La probabilidad la decidís vos según lo que tenga sentido en la historia.", "donde": "entrada", "ejemplo": "¿Hay guardias en la puerta? ++"}, {"titulo": "Las herramientas", "texto": "Los menús de esta barra traen las herramientas de cada paquete. Las que ves ahora (oráculo, escenas, eventos y palabras) vienen con el **paquete Básico**, pero otros paquetes pueden **modificarlas o reemplazarlas**. Tocá un menú para ver qué hace cada opción. Con ☆ fijás las que más usás como botón suelto.", "donde": "atajos"}, {"titulo": "Empezar una escena", "texto": "**Nueva escena** abre una escena. Podés escribir qué esperás que pase (por ejemplo «escena llego a la posada») y el oráculo decide cómo empieza. **Si no escribís nada, se tira un evento aleatorio** y la escena nace de ahí.", "donde": "atajo:Nueva escena"}, {"titulo": "El diario", "texto": "Todo lo que tirás queda acá. Cada tirada muestra una etiqueta con lo que se interpretó: si no era lo que querías, la cambiás y vuelve a tirar (la anterior queda tachada).", "donde": "diario"}, {"titulo": "Las listas", "texto": "PNJs, lugares, personajes y marcadores de progreso (hilos, relojes y conflictos) se anotan en estas listas. Si escribís `@Nombre` y no existe, The Adventure Table te sugiere agregarlo. El **?** de cada lista explica para qué sirve.", "donde": "seccion:lista:pnjs"}, {"titulo": "Cuando te pierdas", "texto": "El botón **Guías** vuelve a abrir esta explicación, los ejemplos para escribir y los tutoriales de cada herramienta. Desde ahí también podés repetir este recorrido.", "donde": "accion:guias"}]
      }
    },
    "sugerencias": [
      {
        "id": "basico_partida_nueva",
        "titulo": "Partida nueva",
        "cuando": { "evento": "partida-nueva" },
        "texto": "¿Querés ideas para arrancar? La guía tiene unos pasos cortos: marco, personajes e hilos, y escena inicial.",
        "guia": "empezar",
        "una_vez": false
      },
      {
        "id": "aviso_si_pero",
        "titulo": "Sí, pero…",
        "cuando": { "evento": "si_pero" },
        "texto": "Pensá cuál es el «pero» más lógico para esta situación: una complicación, un costo o una condición. Si necesitás inspiración, tirá en **Descripción** o en **Acción + Tema**.",
        "ejemplo": "¿Qué pasa?",
        "una_vez": false
      },
      {
        "id": "aviso_no_pero",
        "titulo": "No, pero…",
        "cuando": { "evento": "no_pero" },
        "texto": "Pensá cuál es el «pero» más lógico para esta situación: una salida, una alternativa o algo a favor. Si necesitás inspiración, tirá en **Descripción** o en **Acción + Tema**.",
        "ejemplo": "¿Qué pasa?",
        "una_vez": false
      },
      {
        "id": "aviso_escena_distinta",
        "titulo": "Escena distinta",
        "cuando": { "evento": "escena_distinta" },
        "texto": "Pensá la idea más lógica para que la escena empiece distinta de lo esperado. Si no se te ocurre, preguntale al oráculo o tirá en **Acción + Tema** o en **Descripción**.",
        "ejemplo": "¿Qué pasa?",
        "una_vez": false
      },
      {
        "id": "basico_primera_escena",
        "titulo": "Para seguir",
        "cuando": { "intencion": "escena" },
        "texto": "Ya tenés escena. Preguntale al oráculo lo que quieras saber, o usá **Evento aleatorio** si algo te sorprende. Cuando termine, **Fin de escena**.",
        "ejemplo": "¿Hay alguien más acá?"
      }
    ]
  },

  "opciones": {
    "escena_probabilidad": {
      "texto": "Probabilidad de que una escena empiece como esperabas", "tipo": "eleccion", "valor": "probable",
      "valores": ["casi_imposible", "muy_improbable", "improbable", "50_50", "probable", "muy_probable", "casi_seguro"],
      "nota": "Al empezar una escena con una expectativa, se le pregunta al oráculo «¿empieza como esperabas?» con esta probabilidad."
    },
    "bas_dobles": {
      "texto": "Eventos aleatorios por dobles en el oráculo", "tipo": "eleccion", "valor": "hasta_55",
      "valores": [
        { "id": "ninguno", "texto": "Ninguno (solo cuando lo pedís o una escena sale interrumpida)" },
        { "id": "hasta_55", "texto": "Pocos: 11, 22, 33, 44 y 55 (5 % de las preguntas)" },
        { "id": "todos", "texto": "Muchos: 11, 22… 99 y 00 (10 % de las preguntas)" }
      ],
      "nota": "Si el d100 de una pregunta al oráculo sale doble, además de la respuesta se tira un evento aleatorio. Esta opción fija cuántos dobles cuentan. Al empezar una escena no se miran los dobles (ahí el «no excepcional» ya la interrumpe), y en un intercambio de conflicto el doble tira el giro, no un evento."
    },
    "bas_mejorar": {
      "texto": "Mostrar «Mejorar resultado» en las preguntas al oráculo", "tipo": "si_no", "valor": true,
      "nota": "Regla opcional: al lado de «Pistas» de cada respuesta del oráculo aparece «Mejorar resultado», que recuerda que podés subir el resultado un escalón pagando un precio (elegido por vos o de la tabla Precio)."
    }
  },

  "estado": {
    "listas": {
      "pjs":     { "texto": "Personajes (PJ)", "mencion": "%", "ejemplo": "NombrePJ", "color": "#7fc4e4", "descripcion": "Tus personajes. Escribí %nombre para nombrar uno.",
        "ayuda": "Tus personajes. Con `%Nombre` en un mensaje nombrás a uno; si todavía no está en la lista, The Adventure Table sugiere anotarlo con un clic.",
        "orden": ["lugar", "relaciones", "hilos"],
        "campos": {"relaciones": {"texto": "Relaciones", "tipo": "relaciones", "listas": ["pjs", "pnjs"], "defecto": "neutral", "niveles": [{"id": "aliado", "texto": "Aliado", "antes": ["amado"], "conexion": {"fuerza": 3, "tipo": "aliado"}}, {"id": "amistoso", "texto": "Amistoso", "antes": ["pacifico"], "conexion": {"fuerza": 2, "tipo": "amigo"}}, {"id": "neutral", "texto": "Neutral"}, {"id": "desconfiado", "texto": "Desconfiado", "conexion": {"fuerza": 2, "tipo": "desconfiado"}}, {"id": "enemigo", "texto": "Enemigo", "antes": ["hostil", "odiado"], "conexion": {"fuerza": 3, "tipo": "enemigo"}}], "junta": [{"campo": "aliados", "valor": "aliado"}, {"campo": "enemigos", "valor": "enemigo"}], "nota": "Una marca por fila: cómo ve tu personaje a cada uno. Se edita en la ficha. Lo que no es Neutral cuenta como conexión."}, "hilos": {"texto": "Hilos relacionados", "tipo": "varios", "conexion": {"fuerza": 3, "tipo": "otro"}, "listas": ["hilos"], "nota": "Se tilda en la ficha (Editar). Se corresponde con «Personajes involucrados» de la ficha del hilo."}} },
      "pnjs":    { "texto": "PNJs y facciones", "mencion": "@", "ejemplo": "NombrePNJ", "color": "#f0a060", "descripcion": "Personajes no jugadores. Los eventos aleatorios eligen entre los que siguen en la lista. Escribí @nombre para nombrar uno.",
        "ayuda": "Personajes con los que te cruzás y facciones. Los eventos aleatorios eligen entre los que siguen en la lista: cuando alguien deja de importar, tachalo con ✓ y sale del sorteo. Con `@Nombre` lo nombrás en un mensaje, y tocando su nombre abrís su ficha.",
        "agrupar": "tipo",
        "orden": ["tipo", "lugar", "relaciones", "hilos"],
        "campos": {"tipo": {"texto": "Tipo", "defecto": "persona", "panel": false, "valores": [{"id": "persona", "texto": "PNJ", "grupo": "PNJs"}, {"id": "faccion", "texto": "Facción", "grupo": "Facciones"}, {"id": "criatura", "texto": "Criatura", "grupo": "Criaturas"}], "nota": "Una facción no tiene un lugar propio donde está."}, "relaciones": {"texto": "Relaciones", "tipo": "relaciones", "listas": ["pjs", "pnjs"], "defecto": "neutral", "panel_con": "pjs", "niveles": [{"id": "aliado", "texto": "Aliado", "antes": ["amado"], "conexion": {"fuerza": 3, "tipo": "aliado"}}, {"id": "amistoso", "texto": "Amistoso", "antes": ["pacifico"], "conexion": {"fuerza": 2, "tipo": "amigo"}}, {"id": "neutral", "texto": "Neutral"}, {"id": "desconfiado", "texto": "Desconfiado", "conexion": {"fuerza": 2, "tipo": "desconfiado"}}, {"id": "enemigo", "texto": "Enemigo", "antes": ["hostil", "odiado"], "conexion": {"fuerza": 3, "tipo": "enemigo"}}], "junta": [{"campo": "relacion", "con": "pjs"}, {"campo": "aliados", "valor": "aliado"}, {"campo": "enemigos", "valor": "enemigo"}], "nota": "Una marca por fila: cómo ve este PNJ a cada uno. La relación con tu personaje cambia solo si pasa algo importante entre los dos, y la usa la Conversación (con un solo PJ, también se cambia en el panel). Lo que no es Neutral cuenta como conexión."}, "hilos": {"texto": "Hilos relacionados", "tipo": "varios", "conexion": {"fuerza": 3, "tipo": "otro"}, "listas": ["hilos"], "nota": "Se tilda en la ficha (Editar). Se corresponde con «Personajes involucrados» de la ficha del hilo."}} },
      "hilos": {"texto": "Marcadores de progreso", "mencion": "!", "al_agregar": {"procedimiento": "bas_conflicto_agregado", "si": "el.campos.subtipo == 'conflicto' && !el.cerrado", "como": "conflicto"}, "diario_en_escena": true, "ejemplo": "NombreMarcador", "color": "#9ed36a", "descripcion": "Hilos, relojes y conflictos: cosas que avanzan hasta resolverse. Los eventos aleatorios eligen entre los Hilos sin tachar. Escribí !nombre para nombrar uno.", "ayuda": "Todo lo que avanza hasta resolverse: **hilos**, **relojes** y **conflictos**, en una sola lista. Con `!Nombre` nombrás uno en un mensaje; tocando su nombre abrís su ficha, donde podés cambiarle el **subtipo** (lo que tenía de otro subtipo se guarda, por si volvés). En el panel van agrupados por subtipo.\n\n**Hilo:** un objetivo o misterio abierto de tu historia. Su barra (10 pasos por defecto; corto 5, largo 15, muy largo 20) la movés vos con − y + cuando la historia se acerca a resolverlo, y al cerrar cada escena aparece «¿Avanzó algún hilo?» con un botón por hilo. Es el **único** que sortean los eventos aleatorios (y donde caen los giros de la trama): cuando uno se resuelve, tachalo con ✓.\n\n**Reloj:** algo que avanza de a pasos: una amenaza que se acerca («Los soldados nos alcanzan»), un plazo que se acaba («El barco zarpa al amanecer»), algo que se completa («Reparar el puente»). Tiene 6 casilleros por defecto y elige **cómo avanza**: a mano, preguntando al cerrar la escena o con una tirada del oráculo al cerrarla (con la probabilidad que le pongas; un sí excepcional suma 2). Se crea con **Nuevo reloj**.\n\n**Conflicto:** una pelea, persecución o discusión **dentro** de una escena (no abre ni cierra escenas). Son dos barras que compiten, **Ganar** y **Perder**; la **dificultad** fija el largo de cada una. Cada **intercambio** es un sí/no del oráculo Básico: un sí (o sí, pero) llena un casillero de Ganar, un no (o no, pero) uno de Perder, y los excepcionales, 2. Si el d100 sale doble, además hay un **giro**. La primera barra que se llena decide. Si sigue abierto al cerrar la escena, se pregunta si lo cerrás. Se crea con **Iniciar conflicto**.\n\n**Enfrentado:** un hilo o un reloj también pueden tener dos barras que compiten, una **a favor** y otra **en contra** (ej. «Escapamos» de 4 contra «Nos atrapan» de 6), cada una con su nombre y su largo. El primero que se llena gana.\n\nCada vez que movés una barra a mano queda además una nota (en la ficha y en el diario) que dice cómo quedó: con el − y + del panel te pregunta qué pasó (o «Sin comentario»), y con los botones de la ficha se suma lo que escribas en el cuadro de debajo de los botones. Cuando una barra se llena, The Adventure Table lo avisa y ofrece tacharlo.", "agrupar": "subtipo", "orden": ["subtipo", "forma", "lado_favor", "avance", "largo", "lado_contra", "contra", "largo_contra", "avanza", "probabilidad", "mod", "estado", "lugar", "involucrados"], "acciones": [{"texto": "Avanzar +1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1}, "con_nota": "Qué pasó (opcional): se suma a la nota del avance", "principal": true, "si": "el.campos.subtipo != 'conflicto' && el.campos.forma != 'enfrentado'", "descripcion": "Suma 1 al avance y deja una nota en la ficha y en el diario, con lo que escribas en el cuadro de abajo. En un hilo, cuando lo que pasó acerca a resolverlo; en un reloj, cuando la amenaza, el plazo o el proyecto da un paso."}, {"texto": "Retroceder −1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": -1}, "con_nota": "Qué pasó (opcional): se suma a la nota del avance", "si": "el.campos.subtipo != 'conflicto' && el.campos.forma != 'enfrentado'", "descripcion": "Resta 1 al avance (un revés, o para corregir) y deja una nota, con lo que escribas en el cuadro de abajo."}, {"texto": "A favor +1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1, "campo": "avance"}, "con_nota": "Qué pasó (opcional): se suma a la nota del avance", "principal": true, "si": "el.campos.subtipo != 'conflicto' && el.campos.forma == 'enfrentado'", "descripcion": "Suma 1 casillero al lado a favor y deja una nota, con lo que escribas en el cuadro de abajo."}, {"texto": "En contra +1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1, "campo": "contra"}, "con_nota": "Qué pasó (opcional): se suma a la nota del avance", "si": "el.campos.subtipo != 'conflicto' && el.campos.forma == 'enfrentado'", "descripcion": "Suma 1 casillero al lado en contra y deja una nota, con lo que escribas en el cuadro de abajo."}, {"texto": "A favor −1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": -1, "campo": "avance"}, "con_nota": "Qué pasó (opcional): se suma a la nota del avance", "si": "el.campos.subtipo != 'conflicto' && el.campos.forma == 'enfrentado'", "descripcion": "Resta 1 casillero al lado a favor (para corregir) y deja una nota, con lo que escribas en el cuadro de abajo."}, {"texto": "En contra −1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": -1, "campo": "contra"}, "con_nota": "Qué pasó (opcional): se suma a la nota del avance", "si": "el.campos.subtipo != 'conflicto' && el.campos.forma == 'enfrentado'", "descripcion": "Resta 1 casillero al lado en contra (para corregir) y deja una nota, con lo que escribas en el cuadro de abajo."}, {"texto": "Ganar +1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1, "campo": "avance"}, "con_nota": "Qué pasó (opcional): se suma a la nota del avance", "si": "el.campos.subtipo == 'conflicto'", "descripcion": "Suma 1 casillero a Ganar sin tirar (algo que pasó en la ficción, o para corregir) y deja una nota, con lo que escribas en el cuadro de abajo. Si se llena, ganaste el conflicto."}, {"texto": "Perder +1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1, "campo": "contra"}, "con_nota": "Qué pasó (opcional): se suma a la nota del avance", "si": "el.campos.subtipo == 'conflicto'", "descripcion": "Suma 1 casillero a Perder sin tirar (algo que pasó en la ficción, o para corregir) y deja una nota, con lo que escribas en el cuadro de abajo. Si se llena, perdiste el conflicto."}, {"texto": "Ganar −1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": -1, "campo": "avance"}, "con_nota": "Qué pasó (opcional): se suma a la nota del avance", "si": "el.campos.subtipo == 'conflicto'", "descripcion": "Resta 1 casillero a Ganar (un revés, o para corregir) y deja una nota, con lo que escribas en el cuadro de abajo."}, {"texto": "Perder −1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": -1, "campo": "contra"}, "con_nota": "Qué pasó (opcional): se suma a la nota del avance", "si": "el.campos.subtipo == 'conflicto'", "descripcion": "Resta 1 casillero a Perder (te recuperás, o para corregir) y deja una nota, con lo que escribas en el cuadro de abajo."}, {"texto": "¿Avanza? (tirada)", "procedimiento": "bas_reloj_tirada", "si": "el.campos.subtipo == 'reloj' && el.campos.avanza == 'tirada'", "descripcion": "Le pregunta al oráculo si el reloj avanza ahora, con su probabilidad (sí excepcional: +2; en uno enfrentado, el no avanza el lado en contra)."}, {"texto": "Continuar conflicto", "procedimiento": "bas_conflicto_continuar", "como": "conflicto", "principal": true, "si": "el.campos.subtipo == 'conflicto' && (el.cerrado || !ultimo)", "descripcion": "Lo vuelve el conflicto en curso: si estaba cerrado lo reabre, queda como el último (los intercambios escritos van a él) y deja los botones de intercambio."}, {"texto": "Cerrar conflicto", "procedimiento": "bas_conflicto_cerrar", "como": "conflicto", "si": "el.campos.subtipo == 'conflicto' && !el.cerrado", "descripcion": "Lo cierra sin resolverlo (ni ganado ni perdido): dice cómo quedó y le saca los botones de intercambio."}], "mostrar": {"estado": {"campo": "subtipo", "valores": ["hilo"]}, "forma": {"campo": "subtipo", "valores": ["hilo", "reloj"]}, "lado_favor": {"alguna": [{"campo": "forma", "valores": ["enfrentado"]}, {"campo": "subtipo", "valores": ["conflicto"]}]}, "lado_contra": {"alguna": [{"campo": "forma", "valores": ["enfrentado"]}, {"campo": "subtipo", "valores": ["conflicto"]}]}, "contra": {"alguna": [{"campo": "forma", "valores": ["enfrentado"]}, {"campo": "subtipo", "valores": ["conflicto"]}]}, "largo_contra": {"alguna": [{"campo": "forma", "valores": ["enfrentado"]}, {"campo": "subtipo", "valores": ["conflicto"]}]}, "avanza": {"campo": "subtipo", "valores": ["reloj"]}, "probabilidad": [{"campo": "subtipo", "valores": ["reloj"]}, {"campo": "avanza", "valores": ["tirada"]}], "mod": {"campo": "subtipo", "valores": ["conflicto"]}}, "inferir": {"largo": [{"campo": "subtipo", "valores": ["reloj"], "valor": "6"}, {"campo": "subtipo", "valores": ["conflicto"], "valor": "3"}], "largo_contra": [{"campo": "subtipo", "valores": ["conflicto"], "valor": "3"}], "lado_favor": [{"campo": "subtipo", "valores": ["conflicto"], "valor": "Ganar"}], "lado_contra": [{"campo": "subtipo", "valores": ["conflicto"], "valor": "Perder"}]}, "absorbe": [{"lista": "relojes", "campos": {"subtipo": "'reloj'", "largo": "vacio(el.campos.segmentos) ? '6' : texto(el.campos.segmentos)", "largo_contra": "vacio(el.campos.segmentos_contra) ? '6' : texto(el.campos.segmentos_contra)"}}, {"lista": "conflictos", "campos": {"subtipo": "'conflicto'", "forma": "'enfrentado'", "lado_favor": "'Ganar'", "lado_contra": "'Perder'", "largo": "texto(max(1, numero(!vacio(el.campos.ganar) ? el.campos.ganar : !vacio(el.campos.fin) ? el.campos.fin : 2)))", "largo_contra": "texto(max(1, numero(!vacio(el.campos.perder) ? el.campos.perder : !vacio(el.campos.fin) ? el.campos.fin : 2)))", "avance": "texto(max(0, numero(vacio(el.campos.valor) ? 0 : el.campos.valor)))", "contra": "texto(max(0, 0 - numero(vacio(el.campos.valor) ? 0 : el.campos.valor)))", "mod": "vacio(el.campos.mod) ? '0' : texto(el.campos.mod)"}}], "campos": {"subtipo": {"texto": "Subtipo", "defecto": "hilo", "panel": false, "valores": [{"id": "hilo", "texto": "Hilo", "grupo": "Hilos", "descripcion": "Un objetivo o misterio abierto de la historia. Su barra la movés vos cuando la historia se acerca a resolverlo, y al cerrar cada escena se pregunta si avanzó. Es el único que sortean los eventos aleatorios (y donde caen los giros de la trama)."}, {"id": "reloj", "texto": "Reloj", "grupo": "Relojes", "descripcion": "Algo que avanza de a pasos: una amenaza que se acerca, un plazo que se acaba, un proyecto. Elegís cómo avanza: a mano, preguntando al cerrar la escena o con una tirada del oráculo al cerrarla."}, {"id": "conflicto", "texto": "Conflicto", "grupo": "Conflictos", "descripcion": "Una pelea, persecución o discusión dentro de una escena: dos barras que compiten, Ganar y Perder, con el largo que fija la dificultad. Avanza con intercambios (un sí/no del oráculo cada uno; un doble trae un giro). Si sigue abierto al cerrar la escena, se pregunta si lo cerrás."}], "nota": "Lo que tenía de otro subtipo se guarda (no se ve), por si volvés a ese."}, "forma": {"texto": "Forma", "defecto": "simple", "panel": false, "valores": [{"id": "simple", "texto": "Simple (una barra)"}, {"id": "enfrentado", "texto": "Enfrentado (a favor y en contra)"}]}, "lado_favor": {"texto": "Lado a favor", "tipo": "texto", "descripcion": "Qué pasa si gana este lado (ej. «Escapamos»)."}, "avance": {"texto": "Avance", "tipo": "barra", "max_campo": "largo", "defecto": "0", "al_llenarse": "bas_marcador_lleno", "al_mover": {"procedimiento": "bas_avanzar", "entrada": {"pedir_nota": true}, "nota_como": "nota"}, "rotulo_campo": "lado_favor", "descripcion": "Cuánto avanzó (en uno enfrentado o un conflicto, el lado a favor)."}, "largo": {"texto": "Largo", "defecto": "10", "panel": false, "libre": "numero", "max": 100, "valores": [{"id": "2", "texto": "2"}, {"id": "3", "texto": "3"}, {"id": "4", "texto": "4"}, {"id": "5", "texto": "5"}, {"id": "6", "texto": "6"}, {"id": "8", "texto": "8"}, {"id": "10", "texto": "10"}, {"id": "12", "texto": "12"}, {"id": "15", "texto": "15"}, {"id": "20", "texto": "20"}], "nota": "Cuántos pasos hacen falta. Si no lo cambiás: hilo 10 (corto 5, largo 15, muy largo 20), reloj 6, conflicto según la dificultad."}, "lado_contra": {"texto": "Lado en contra", "tipo": "texto", "descripcion": "Qué pasa si gana este lado (ej. «Nos atrapan»)."}, "contra": {"texto": "En contra", "tipo": "barra", "max_campo": "largo_contra", "defecto": "0", "al_llenarse": "bas_marcador_lleno", "al_mover": {"procedimiento": "bas_avanzar", "entrada": {"pedir_nota": true}, "nota_como": "nota"}, "rotulo_campo": "lado_contra", "rotulo": "En contra", "color": "#e08a8a", "descripcion": "Casilleros llenos del lado en contra."}, "largo_contra": {"texto": "Largo en contra", "defecto": "6", "panel": false, "libre": "numero", "max": 100, "valores": [{"id": "2", "texto": "2"}, {"id": "3", "texto": "3"}, {"id": "4", "texto": "4"}, {"id": "5", "texto": "5"}, {"id": "6", "texto": "6"}, {"id": "8", "texto": "8"}, {"id": "10", "texto": "10"}, {"id": "12", "texto": "12"}, {"id": "15", "texto": "15"}, {"id": "20", "texto": "20"}]}, "avanza": {"texto": "Cómo avanza", "defecto": "al_cerrar", "panel": false, "valores": [{"id": "a_mano", "texto": "A mano"}, {"id": "al_cerrar", "texto": "Preguntar al cerrar escena"}, {"id": "tirada", "texto": "Tirada al cerrar escena"}]}, "probabilidad": {"texto": "Probabilidad de avanzar", "defecto": "50_50", "panel": false, "valores": [{"id": "casi_imposible", "texto": "Casi imposible"}, {"id": "muy_improbable", "texto": "Muy improbable"}, {"id": "improbable", "texto": "Improbable"}, {"id": "50_50", "texto": "50/50"}, {"id": "probable", "texto": "Probable"}, {"id": "muy_probable", "texto": "Muy probable"}, {"id": "casi_seguro", "texto": "Casi seguro"}]}, "mod": {"texto": "Modificador del giro", "defecto": "0", "panel": false, "valores": [{"id": "-3", "texto": "giro −3"}, {"id": "-2", "texto": "giro −2"}, {"id": "-1", "texto": "giro −1"}, {"id": "0", "texto": "giro 0"}, {"id": "1", "texto": "giro +1"}, {"id": "2", "texto": "giro +2"}, {"id": "3", "texto": "giro +3"}], "nota": "Se suma a cómo va el conflicto al tirar un giro: positivo, a tu favor; negativo, en tu contra."}, "estado": {"texto": "Estado", "defecto": "abierto", "valores": [{"id": "abierto", "texto": "Abierto"}, {"id": "en_marcha", "texto": "En marcha"}, {"id": "en_pausa", "texto": "En pausa"}], "nota": "Un hilo resuelto se tacha con ✓ y sale de la lista."}, "involucrados": {"texto": "Personajes involucrados", "tipo": "varios", "conexion": {"fuerza": 3, "tipo": "otro"}, "listas": ["pnjs", "pjs"], "nota": "Se tilda en la ficha (Editar)."}}},
      "lugares": { "texto": "Lugares", "mencion": "#", "ejemplo": "NombreLugar", "color": "#e68ac0", "descripcion": "Lugares conocidos. Escribí #nombre para nombrar uno.",
        "ayuda": "Lugares que conocés. Con `#nombre` nombrás uno en un mensaje, y el último que nombraste cuenta como «dónde estás»." }
    }
  },

  "tablas": {
    "oraculo": {
      "nombre": "Oráculo de sí/no", "tipo": "cruzada", "dado": "d100",
      "sinonimos": ["oraculo", "destino"],
      "nota": "Los números altos son «sí» y los bajos «no». Cada fila dice qué números del d100 dan cada resultado según la probabilidad. (En el paquete, cada celda trae el número desde el que empieza cada franja: [sí excepcional, sí, sí pero, no pero, no]; debajo del último, es un no excepcional.)",
      "detalle": "{101 - celda[2]}% sí",
      "ejes": [
        { "id": "probabilidad", "texto": "Probabilidad", "de": "entrada.probabilidad", "defecto": "50_50", "valores": [
          { "id": "casi_imposible", "texto": "Casi imposible", "atajo": "---", "sinonimos": ["casi imposible", "imposible", "de ninguna manera", "jamas"] },
          { "id": "muy_improbable", "texto": "Muy improbable", "atajo": "--", "sinonimos": ["muy improbable", "muy poco probable", "casi imposible"] },
          { "id": "improbable",     "texto": "Improbable",     "atajo": "-", "sinonimos": ["improbable", "poco probable", "dudoso", "dudo que"] },
          { "id": "50_50",          "texto": "50/50",          "sinonimos": ["50/50", "50 50", "50%", "quizas", "tal vez", "capaz que", "puede ser"] },
          { "id": "probable",       "texto": "Probable",       "atajo": "+", "sinonimos": ["probable", "probablemente", "posiblemente"] },
          { "id": "muy_probable",   "texto": "Muy probable",   "atajo": "++", "sinonimos": ["muy probable", "muy probablemente", "bastante seguro"] },
          { "id": "casi_seguro",    "texto": "Casi seguro",    "atajo": "+++", "sinonimos": ["casi seguro", "seguro que", "seguramente", "sin duda"] }
        ] }
      ],
      "resultados": [
        { "id": "si_exc",  "texto": "Sí excepcional", "si": "tirada >= celda[0]" },
        { "id": "si",      "texto": "Sí",             "si": "tirada >= celda[1]" },
        { "id": "si_pero", "texto": "Sí, pero",       "si": "tirada >= celda[2]" },
        { "id": "no_pero", "texto": "No, pero",       "si": "tirada >= celda[3]" },
        { "id": "no",      "texto": "No",             "si": "tirada >= celda[4]" },
        { "id": "no_exc",  "texto": "No excepcional" }
      ],
      "celdas": {
        "casi_imposible": [100, 97, 96, 72, 20],
        "muy_improbable": [98, 90, 86, 65, 18],
        "improbable":     [95, 79, 71, 53, 15],
        "50_50":          [91, 64, 51, 38, 11],
        "probable":       [87, 49, 31, 23, 7],
        "muy_probable":   [84, 37, 16, 12, 4],
        "casi_seguro":    [82, 30, 6, 5, 2]
      }
    },

    "bas_precio": {"nombre": "Precio", "tipo": "simple", "dado": "d12", "sinonimos": ["precio", "costo", "coste"], "nota": "Ideas de qué cuesta subir un resultado del oráculo un escalón («Mejorar resultado»). Es una sugerencia: si se te ocurre un precio mejor para la historia, usá ese.", "entradas": [{"rango": "1", "id": "herida", "texto": "Te lastimás", "nota": "Un golpe, un corte, una torcedura: algo que se va a notar en lo que viene."}, {"rango": "2", "id": "objeto", "texto": "Se rompe o se pierde algo que llevás", "nota": "Un arma, una herramienta, provisiones, dinero…"}, {"rango": "3", "id": "tiempo", "texto": "Perdés tiempo", "nota": "Tardás más de lo que querías. Si hay un reloj en contra, avanzalo uno."}, {"rango": "4", "id": "ruido", "texto": "Hacés ruido", "nota": "Alguien se entera de lo que hiciste o de dónde estás."}, {"rango": "5", "id": "rastro", "texto": "Dejás un rastro", "nota": "Algo que te puede encontrar después: huellas, un testigo, un objeto olvidado."}, {"rango": "6", "id": "perjudicado", "texto": "Alguien sale perjudicado", "nota": "Un aliado, un inocente o alguien cercano paga parte del costo."}, {"rango": "7", "id": "deuda", "texto": "Quedás en deuda", "nota": "Alguien te ayudó, o lo va a hacer, y lo va a cobrar."}, {"rango": "8", "id": "relacion", "texto": "Una relación se resiente", "nota": "Alguien desconfía de vos, se enoja o se decepciona por cómo lo lograste."}, {"rango": "9", "id": "agotado", "texto": "Te agotás", "nota": "Te quedás sin aire, sin fuerzas o sin ideas: lo próximo cuesta más."}, {"rango": "10", "id": "dejar", "texto": "Tenés que dejar algo atrás", "nota": "Un objeto, un lugar seguro, una oportunidad o una persona."}, {"rango": "11", "id": "expuesto", "texto": "Quedás expuesto", "nota": "En una posición peligrosa, a la vista o sin cobertura."}, {"rango": "12", "id": "problema", "texto": "Aparece un problema nuevo", "nota": "Lo lográs, pero eso trae una complicación que antes no estaba."}]},
    "bas_tipo_evento": {"nombre": "Tipo de evento", "tipo": "simple", "dado": "d12", "nota": "Se tira cuando pedís un evento aleatorio, cuando una pregunta al oráculo sale doble (según la opción «Eventos aleatorios por dobles»), cuando una escena sale interrumpida (no excepcional) o cuando empezás una escena sin decir qué esperás.", "entradas": [{"rango": "1", "id": "obstaculo", "texto": "Un obstáculo se interpone", "nota": "Algo bloquea el paso o complica lo que tenías pensado hacer: una puerta trabada, un guardia, mal tiempo, una herramienta que falla."}, {"rango": "2", "id": "noticia", "texto": "Llega una noticia o una pista", "nota": "Los personajes se enteran de algo nuevo: un rumor, una carta, una huella, una conversación a medias."}, {"rango": "3", "id": "pide_ayuda", "texto": "Alguien pide ayuda o hace una oferta", "nota": "Un PNJ se acerca con un pedido, una propuesta o un trato.", "luego": [{"elegir": "pnjs", "guardar": "pnj", "si_vacia": [{"decir": "bas.sin_pnjs", "tipo": "ayuda"}]}]}, {"rango": "4", "id": "nuevo_pnj", "texto": "Aparece alguien nuevo", "nota": "Entra en juego una persona, grupo u organización nueva. Agregala a la lista de PNJs.", "luego": [{"sugerir": "pnjs"}]}, {"rango": "5", "id": "recurso", "texto": "Se gana o se pierde un recurso", "nota": "Dinero, un objeto, una ventaja, un favor o un permiso. Decidí vos si se gana o se pierde, según lo que venga pasando."}, {"rango": "6", "id": "secreto", "texto": "Sale a la luz algo oculto", "nota": "Se descubre un secreto sobre un PNJ, un lugar o un hilo."}, {"rango": "7", "id": "cambio_postura", "texto": "Alguien cambia de postura", "nota": "Un aliado se enfría, un rival se ablanda o un neutral toma partido.", "luego": [{"elegir": "pnjs", "guardar": "pnj", "si_vacia": [{"decir": "bas.sin_pnjs", "tipo": "ayuda"}]}]}, {"rango": "8", "id": "entorno", "texto": "Cambia el entorno", "nota": "El lugar o el clima cambia: llega gente, se hace de noche, empieza a llover, un ruido, una puerta que se abre."}, {"rango": "9", "id": "apremia", "texto": "El tiempo apremia", "nota": "Un hilo se acelera: aparece un plazo, una amenaza o una competencia que obliga a decidir ya.", "luego": [{"elegir": "hilos", "guardar": "hilo", "si_vacia": [{"decir": "bas.sin_hilos", "tipo": "ayuda"}], "filtro": "el.campos.subtipo == 'hilo'", "texto": "Hilos"}]}, {"rango": "10", "id": "oportunidad", "texto": "Se abre una oportunidad", "nota": "Un hilo encuentra un atajo, una puerta entreabierta o una ayuda inesperada.", "luego": [{"elegir": "hilos", "guardar": "hilo", "si_vacia": [{"decir": "bas.sin_hilos", "tipo": "ayuda"}], "filtro": "el.campos.subtipo == 'hilo'", "texto": "Hilos"}]}, {"rango": "11", "id": "prueba_pj", "texto": "Un personaje es puesto a prueba", "nota": "Algo desafía a un personaje: su valor, su paciencia, su palabra, sus ganas de seguir.", "luego": [{"elegir": "pjs", "guardar": "pj"}]}, {"rango": "12", "id": "calma", "texto": "Calma tensa", "nota": "Por ahora no cambia nada visible. Puede ser un detalle que no cuadra, un silencio raro, o solo un respiro."}]},

    "palabras_accion": {
      "nombre": "Palabras: Acción", "tipo": "simple", "dado": "d40", "grupo": "Palabras", "palabras": true,
      "sinonimos": ["accion", "acciones", "verbo"],
      "lista": [
        "Buscar", "Esconder", "Proteger", "Atacar", "Huir", "Ayudar", "Engañar", "Prometer", "Traicionar", "Descubrir",
        "Construir", "Destruir", "Reclamar", "Ceder", "Esperar", "Perseguir", "Negociar", "Advertir", "Robar", "Entregar",
        "Liberar", "Atrapar", "Vengar", "Perdonar", "Exigir", "Rechazar", "Invitar", "Vigilar", "Mentir", "Confesar",
        "Reparar", "Sabotear", "Reunir", "Separar", "Llegar", "Partir", "Curar", "Herir", "Aprender", "Olvidar"
      ]
    },
    "palabras_tema": {
      "nombre": "Palabras: Tema", "tipo": "simple", "dado": "d40", "grupo": "Palabras", "palabras": true,
      "sinonimos": ["tema", "temas", "sustantivo"],
      "lista": [
        "Dinero", "Familia", "Secreto", "Deuda", "Camino", "Promesa", "Rumor", "Poder", "Salud", "Hogar",
        "Honor", "Miedo", "Alianza", "Enemigo", "Tesoro", "Ley", "Fe", "Memoria", "Hambre", "Clima",
        "Mensaje", "Arma", "Mapa", "Animal", "Magia", "Enfermedad", "Fiesta", "Venganza", "Libertad", "Verdad",
        "Mentira", "Herencia", "Frontera", "Comercio", "Presagio", "Cárcel", "Amistad", "Orgullo", "Suerte", "Pasado"
      ]
    },
    "palabras_aspecto": {
      "nombre": "Palabras: Aspecto", "tipo": "simple", "dado": "d40", "grupo": "Palabras", "palabras": true,
      "sinonimos": ["aspecto", "adjetivo"],
      "lista": [
        "Antiguo", "Nuevo", "Roto", "Limpio", "Sucio", "Silencioso", "Ruidoso", "Oscuro", "Brillante", "Frío",
        "Cálido", "Húmedo", "Seco", "Enorme", "Diminuto", "Pesado", "Liviano", "Lujoso", "Humilde", "Abandonado",
        "Concurrido", "Vacío", "Hermoso", "Feo", "Raro", "Familiar", "Peligroso", "Tranquilo", "Torcido", "Pulido",
        "Oxidado", "Florido", "Quemado", "Helado", "Polvoriento", "Elegante", "Rústico", "Misterioso", "Desordenado", "Sagrado"
      ]
    },
    "palabras_animo": {
      "nombre": "Palabras: Ánimo", "tipo": "simple", "dado": "d40", "grupo": "Palabras", "palabras": true,
      "sinonimos": ["animo", "clima emocional", "actitud"],
      "lista": [
        "Amenazante", "Acogedor", "Triste", "Alegre", "Tenso", "Sereno", "Hostil", "Solemne", "Inquietante", "Festivo",
        "Opresivo", "Esperanzador", "Sospechoso", "Melancólico", "Apurado", "Cansado", "Furtivo", "Orgulloso", "Temeroso", "Curioso",
        "Cruel", "Amable", "Descuidado", "Vigilante", "Soñador", "Cínico", "Generoso", "Avaro", "Nervioso", "Despreocupado",
        "Resignado", "Desafiante", "Culpable", "Ansioso", "Fiel", "Traicionero", "Ingenioso", "Terco", "Valiente", "Agotado"
      ]
    },
    "bas_conflicto_giro": {"nombre": "Giro en un conflicto (2d12)", "tipo": "cruzada", "dado": "2d12", "grupo": "Conflicto", "sinonimos": ["giro del conflicto", "giro en el conflicto"], "nota": "Tabla propia de The Adventure Table (no sale de ningún libro). Se tira cuando el d100 de un intercambio sale doble, y pasa salga lo que salga en el sí/no. 2d12 (salen sobre todo los valores del medio) más el modificador: cómo va el conflicto (de −3 a +3) + el modificador a mano del conflicto, de −6 a +6. Los números bajos son malos para vos y los altos, buenos. La usa «Intercambio».", "detalle": "ajustada {tirada + celda[0]}", "ejes": [{"id": "sesgo", "texto": "Modificador", "defecto": "0", "valores": [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]}], "resultados": [{"id": "desastre", "texto": "Desastre: perdés algo importante (un aliado cae, un recurso se rompe, perdés tu posición)", "si": "tirada + celda[0] <= 5"}, {"id": "refuerzos", "texto": "El otro lado se refuerza: llegan más o aparece una amenaza nueva", "si": "tirada + celda[0] <= 7"}, {"id": "entorno_contra", "texto": "El entorno se vuelve en tu contra (fuego, derrumbe, gente, clima, terreno)", "si": "tirada + celda[0] <= 9"}, {"id": "sin_algo", "texto": "Te quedás sin algo: un arma, munición, aliento, una salida o tiempo", "si": "tirada + celda[0] <= 11"}, {"id": "cambia", "texto": "El otro lado cambia de táctica o muestra algo que no sabías", "si": "tirada + celda[0] <= 12"}, {"id": "tercero", "texto": "Entra un tercero con sus propios intereses (ni a favor ni en contra, por ahora)", "si": "tirada + celda[0] <= 13"}, {"id": "pausa", "texto": "Una pausa: todos se reacomodan y la situación cambia de forma", "si": "tirada + celda[0] <= 14"}, {"id": "algo_util", "texto": "Encontrás algo útil a mano: cobertura, un objeto, un atajo", "si": "tirada + celda[0] <= 16"}, {"id": "entorno_favor", "texto": "El entorno se vuelve en contra del otro lado", "si": "tirada + celda[0] <= 18"}, {"id": "flaquea", "texto": "El otro lado flaquea: duda, se asusta, pierde a alguien o quiere negociar", "si": "tirada + celda[0] <= 20"}, {"id": "ayuda", "texto": "Llega ayuda inesperada o se abre una salida decisiva"}], "celdas": {"-6": [-6], "-5": [-5], "-4": [-4], "-3": [-3], "-2": [-2], "-1": [-1], "0": [0], "1": [1], "2": [2], "3": [3], "4": [4], "5": [5], "6": [6]}},
    "bas_dificultad": {"nombre": "Dificultad de un conflicto", "tipo": "simple", "dado": "d6", "respuesta": true, "grupo": "Conflicto", "sinonimos": ["dificultad del conflicto"], "nota": "La usa «Iniciar conflicto» cuando elegís la dificultad al azar. Cada una fija el largo de las barras Ganar y Perder: Fácil 2 contra 3, Moderado 3 contra 3, Difícil 3 contra 2, Muy difícil 4 contra 2. Las del medio salen más seguido.", "entradas": [{"rango": "1", "id": "facil", "texto": "Fácil"}, {"rango": "2-3", "id": "moderado", "texto": "Moderado"}, {"rango": "4-5", "id": "dificil", "texto": "Difícil"}, {"rango": "6", "id": "muy_dificil", "texto": "Muy difícil"}]},
    "mt_dificultad": {"nombre": "Dificultad de un encuentro", "tipo": "simple", "dado": "d20", "respuesta": true, "grupo": "Encuentro", "sinonimos": ["dificultad", "dificultad del encuentro"], "nota": "Tabla del jugador. Sirve sola (por ejemplo, para armar un encuentro de otro juego) y también para los conflictos: cada dificultad fija el largo de las barras Ganar y Perder (Fácil 2 contra 3, Moderado 3 contra 3, Difícil 3 contra 2, Muy difícil 4 contra 2; esos números están en «Iniciar un conflicto», del Básico). La usan «Dificultad», «Encuentro» e «Iniciar conflicto» (al azar).", "entradas": [{"rango": "1-4", "id": "muy_dificil", "texto": "Muy difícil", "datos": {}}, {"rango": "5-10", "id": "dificil", "texto": "Difícil", "datos": {}}, {"rango": "11-16", "id": "moderado", "texto": "Moderado", "datos": {}}, {"rango": "17-20", "id": "facil", "texto": "Fácil", "datos": {}}]},
    "mt_dinamica": {"nombre": "Dinámica del encuentro", "tipo": "simple", "dado": "pesos", "grupo": "Encuentro", "sinonimos": ["dinamica", "dinamica del encuentro"], "nota": "Lista del jugador: algo extra que le da forma al encuentro, además de pelear (todas con la misma chance). Los textos entre paréntesis son aclaraciones de Claude, a revisar. La usan «Dinámica del encuentro» y «Encuentro» (si el oráculo dice que hay algo más).", "entradas": [{"peso": 1, "id": "proteger", "texto": "Proteger o escoltar algo o a alguien", "datos": {}}, {"peso": 1, "id": "destruir", "texto": "Destruir, desactivar o cerrar algo", "datos": {}}, {"peso": 1, "id": "posicion", "texto": "Sobrevivir, mantener o conquistar una posición", "datos": {}}, {"peso": 1, "id": "proceso", "texto": "Interrumpir o completar un proceso (algo que ya está en marcha)", "datos": {}}, {"peso": 1, "id": "escapar", "texto": "Escapar o perseguir", "datos": {}}, {"peso": 1, "id": "recuperar", "texto": "Recuperar, robar o transportar algo", "datos": {}}, {"peso": 1, "id": "objetivo", "texto": "Neutralizar un objetivo prioritario", "datos": {}}, {"peso": 1, "id": "colateral", "texto": "Evitar daño colateral", "datos": {}}, {"peso": 1, "id": "eleccion", "texto": "Elegir entre objetivos en conflicto (una elección moral)", "datos": {}}, {"peso": 1, "id": "evitar", "texto": "Evitar el combate o infiltrarse", "datos": {}}, {"peso": 1, "id": "beneficio", "texto": "Conseguir un beneficio opcional (algo que se puede ganar además, si te arriesgás)", "datos": {}}, {"peso": 1, "id": "enemigos", "texto": "Dinámica de los enemigos (algo particular en cómo actúan o qué quieren)", "datos": {}}, {"peso": 1, "id": "terreno", "texto": "Dinámica del terreno (el lugar pesa en el encuentro)", "datos": {}}]}
  },

  "procedimientos": {
    "bas_al_cerrar_escena": {"nombre": "Al cerrar la escena: hilos, relojes y conflictos", "pasos": [{"para_cada": "hilos", "variable": "r", "filtro": "r.campos.subtipo == 'reloj' && r.campos.avanza == 'tirada' && numero(r.campos.avance) < numero(r.campos.largo) && (r.campos.forma != 'enfrentado' || numero(r.campos.contra) < numero(r.campos.largo_contra))", "pasos": [{"llamar": "bas_reloj_tirada", "con": {"reloj_id": "r.id"}}]}, {"botones": [{"para_cada": "hilos", "si": "el.campos.subtipo == 'hilo' && el.campos.forma != 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo)", "texto": "+1 {el.nombre}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1"}, "descripcion": "Suma 1 al avance de «{el.nombre}» (va {numero(el.campos.avance)} de {el.campos.largo})."}, {"para_cada": "hilos", "si": "el.campos.subtipo == 'hilo' && el.campos.forma == 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo) && numero(el.campos.contra) < numero(el.campos.largo_contra)", "texto": "+1 {el.nombre}: {vacio(el.campos.lado_favor) ? 'a favor' : el.campos.lado_favor}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1", "campo": "'avance'"}, "descripcion": "Suma 1 casillero al lado a favor de «{el.nombre}» (va {numero(el.campos.avance)} de {el.campos.largo})."}, {"para_cada": "hilos", "si": "el.campos.subtipo == 'hilo' && el.campos.forma == 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo) && numero(el.campos.contra) < numero(el.campos.largo_contra)", "texto": "+1 {el.nombre}: {vacio(el.campos.lado_contra) ? 'en contra' : el.campos.lado_contra}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1", "campo": "'contra'"}, "descripcion": "Suma 1 casillero al lado en contra de «{el.nombre}» (va {numero(el.campos.contra)} de {el.campos.largo_contra})."}], "titulo": "¿Avanzó algún hilo?", "clave": "'bas-avance-hilos'"}, {"botones": [{"para_cada": "hilos", "si": "el.campos.subtipo == 'reloj' && el.campos.avanza == 'al_cerrar' && el.campos.forma != 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo)", "texto": "+1 {el.nombre}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1"}, "descripcion": "Suma 1 casillero a «{el.nombre}» (va {numero(el.campos.avance)} de {el.campos.largo})."}, {"para_cada": "hilos", "si": "el.campos.subtipo == 'reloj' && el.campos.avanza == 'al_cerrar' && el.campos.forma == 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo) && numero(el.campos.contra) < numero(el.campos.largo_contra)", "texto": "+1 {el.nombre}: {vacio(el.campos.lado_favor) ? 'a favor' : el.campos.lado_favor}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1", "campo": "'avance'"}, "descripcion": "Suma 1 casillero al lado a favor de «{el.nombre}» (va {numero(el.campos.avance)} de {el.campos.largo})."}, {"para_cada": "hilos", "si": "el.campos.subtipo == 'reloj' && el.campos.avanza == 'al_cerrar' && el.campos.forma == 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo) && numero(el.campos.contra) < numero(el.campos.largo_contra)", "texto": "+1 {el.nombre}: {vacio(el.campos.lado_contra) ? 'en contra' : el.campos.lado_contra}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1", "campo": "'contra'"}, "descripcion": "Suma 1 casillero al lado en contra de «{el.nombre}» (va {numero(el.campos.contra)} de {el.campos.largo_contra})."}], "titulo": "¿Avanzó algún reloj?", "clave": "'bas-avance-relojes'"}, {"botones": [{"para_cada": "hilos", "si": "el.campos.subtipo == 'conflicto'", "texto": "Cerrar «{el.nombre}»", "procedimiento": "bas_conflicto_cerrar", "parametros": {"conflicto": "el.nombre", "conflicto_id": "el.id"}, "descripcion": "Cierra «{el.nombre}» sin resolverlo (ni ganado ni perdido; va Ganar {numero(el.campos.avance)} de {el.campos.largo}, Perder {numero(el.campos.contra)} de {el.campos.largo_contra}). Si no lo tocás, sigue abierto para la próxima escena."}], "titulo": "Conflictos abiertos: ¿los cerrás?", "clave": "'bas-cierre-conflictos'"}]},
    "bas_avanzar": {"nombre": "Avanzar un marcador de progreso", "pasos": [{"fijar": "l", "valor": "!vacio(entrada.lista) ? entrada.lista : entrada.ficha_lista"}, {"fijar": "eid", "valor": "!vacio(entrada.id) ? entrada.id : entrada.ficha_id"}, {"fijar": "ck", "valor": "vacio(entrada.campo) ? '' : entrada.campo"}, {"si": "vacio(l) || vacio(eid)", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"buscar": "{l}", "id": "eid", "guardar": "el"}, {"si": "!el", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"fijar": "lado", "valor": "el.campos.forma != 'enfrentado' && el.campos.subtipo != 'conflicto' ? '' : (ck == 'contra' ? (vacio(el.campos.lado_contra) ? 'en contra' : el.campos.lado_contra) : (vacio(el.campos.lado_favor) ? 'a favor' : el.campos.lado_favor))"}, {"fijar": "nota", "valor": "vacio(entrada.nota) ? '' : entrada.nota"}, {"si": "entrada.pedir_nota && vacio(nota)", "entonces": [{"preguntar": "bas.avance_pedir_nota", "libre": true, "omitir": "bas.avance_sin_comentario", "guardar": "nota"}]}, {"avanzar": "{l}", "elemento": "el", "campo": "{ck}", "cuanto": "vacio(entrada.cuanto) ? 1 : numero(entrada.cuanto)", "guardar": "a"}, {"si": "a && a.antes == a.ahora", "entonces": [{"decir": "bas.avance_sin_cambio", "tipo": "ayuda"}], "sino": [{"si": "a", "entonces": [{"actualizar": "{l}", "elemento": "el", "notas": "«{el.nombre}»{vacio(lado) ? '' : ' · ' + lado} {a.ahora > a.antes ? 'avanza' : 'retrocede'}: {a.ahora} de {a.max}.{vacio(nota) ? '' : ' ' + nota}", "en_diario": true, "silencioso": true}]}]}]}]}]},
    "bas_marcador_lleno": {"nombre": "Marcador lleno", "pasos": [{"buscar": "hilos", "id": "entrada.id", "guardar": "r"}, {"si": "!r", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"si": "r.campos.subtipo == 'conflicto'", "entonces": [{"actualizar": "hilos", "elemento": "r", "cerrado": "true", "silencioso": true}, {"si": "entrada.campo == 'contra'", "entonces": [{"decir": "bas.conflicto_perdido"}], "sino": [{"decir": "bas.conflicto_ganado"}]}, {"botones": [], "clave": "'conflicto:' + r.id"}], "sino": [{"si": "r.campos.forma == 'enfrentado'", "entonces": [{"fijar": "lado", "valor": "entrada.campo == 'contra' ? (vacio(r.campos.lado_contra) ? 'en contra' : r.campos.lado_contra) : (vacio(r.campos.lado_favor) ? 'a favor' : r.campos.lado_favor)"}, {"decir": "bas.marcador_lleno_lado"}], "sino": [{"si": "r.campos.subtipo == 'reloj'", "entonces": [{"decir": "bas.reloj_lleno"}], "sino": [{"decir": "bas.hilo_completo"}, {"decir": "bas.hilo_completo_ayuda", "tipo": "ayuda"}]}]}, {"botones": [{"texto": "Tachar «{entrada.nombre}»", "procedimiento": "bas_tachar", "parametros": {"lista": "entrada.lista", "id": "entrada.id"}, "descripcion": "Lo tacha de la lista (queda como historia). Un hilo tachado ya no sale en los eventos aleatorios."}, {"si": "r.campos.subtipo == 'reloj' || r.campos.forma == 'enfrentado'", "texto": "Empezar de nuevo", "procedimiento": "bas_reloj_reiniciar", "parametros": {"id": "entrada.id"}, "descripcion": "Lo vuelve a 0 (ej. la amenaza se repliega pero sigue ahí). En uno enfrentado, los dos lados."}], "clave": "'bas-completo:' + entrada.id"}]}]}]},
    "bas_reloj_tirada": {"nombre": "¿Avanza el reloj?", "pasos": [{"fijar": "rid", "valor": "!vacio(reloj_id) ? reloj_id : entrada.ficha_id"}, {"buscar": "hilos", "id": "rid", "guardar": "r"}, {"si": "!r", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"decir": "bas.reloj_pregunta", "tipo": "mecanico"}, {"tirar": "oraculo", "ejes": {"probabilidad": "r.campos.probabilidad"}, "guardar": "t"}, {"fijar": "sale_si", "valor": "t.id == 'si_exc' || t.id == 'si' || t.id == 'si_pero'"}, {"si": "r.campos.forma == 'enfrentado'", "entonces": [{"fijar": "ck", "valor": "sale_si ? 'avance' : 'contra'"}, {"fijar": "lado", "valor": "sale_si ? (vacio(r.campos.lado_favor) ? 'a favor' : r.campos.lado_favor) : (vacio(r.campos.lado_contra) ? 'en contra' : r.campos.lado_contra)"}, {"avanzar": "hilos", "elemento": "r", "campo": "{ck}", "cuanto": "t.id == 'si_exc' || t.id == 'no_exc' ? 2 : 1", "guardar": "a"}, {"si": "a && a.ahora < a.max", "entonces": [{"decir": "bas.reloj_avanza_lado"}]}], "sino": [{"si": "sale_si", "entonces": [{"avanzar": "hilos", "elemento": "r", "cuanto": "t.id == 'si_exc' ? 2 : 1", "guardar": "a"}, {"si": "a && a.ahora < a.max", "entonces": [{"decir": "bas.reloj_avanza"}]}], "sino": [{"decir": "bas.reloj_no_avanza"}]}]}]}]},
    "bas_tachar": {"nombre": "Tachar un marcador de progreso", "pasos": [{"buscar": "{entrada.lista}", "id": "entrada.id", "guardar": "el"}, {"si": "!el", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"actualizar": "{entrada.lista}", "elemento": "el", "cerrado": "true", "silencioso": true}, {"decir": "bas.tachado", "tipo": "mecanico"}, {"botones": [], "clave": "'bas-completo:' + entrada.id"}]}]},
    "bas_reloj_reiniciar": {"nombre": "Empezar de nuevo (dos lados)", "pasos": [{"buscar": "hilos", "id": "entrada.id", "guardar": "r"}, {"si": "!r", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"avanzar": "hilos", "elemento": "r", "campo": "avance", "valor": "0"}, {"si": "r.campos.forma == 'enfrentado'", "entonces": [{"avanzar": "hilos", "elemento": "r", "campo": "contra", "valor": "0"}]}, {"botones": [], "clave": "'bas-completo:' + entrada.id"}]}]},
    "bas_reloj_nuevo": {"nombre": "Nuevo reloj", "pasos": [{"fijar": "nom", "valor": "entrada.nombre"}, {"si": "vacio(nom)", "entonces": [{"preguntar": "bas.reloj_pedir_nombre", "libre": true, "guardar": "nom"}]}, {"si": "vacio(nom)", "entonces": [{"decir": "bas.reloj_sin_nombre", "tipo": "ayuda"}], "sino": [{"preguntar": "bas.reloj_pedir_forma", "guardar": "forma", "opciones": [{"id": "simple", "texto": "Simple (una barra)"}, {"id": "enfrentado", "texto": "Enfrentado (un lado a favor y otro en contra)"}]}, {"fijar": "enf", "valor": "forma == 'enfrentado'"}, {"fijar": "lf", "valor": "''"}, {"fijar": "lc", "valor": "''"}, {"fijar": "segc", "valor": "'6'"}, {"si": "enf", "entonces": [{"preguntar": "bas.reloj_pedir_lado_favor", "libre": true, "guardar": "lf", "opciones": [{"id": "A favor", "texto": "A favor"}]}, {"fijar": "lf", "valor": "vacio(lf) ? 'A favor' : lf"}, {"fijar": "lado", "valor": "lf"}, {"preguntar": "bas.reloj_pedir_segmentos_lado", "guardar": "seg", "libre": true, "opciones": [{"id": "4", "texto": "4"}, {"id": "6", "texto": "6"}, {"id": "8", "texto": "8"}, {"id": "10", "texto": "10"}, {"id": "12", "texto": "12"}]}, {"preguntar": "bas.reloj_pedir_lado_contra", "libre": true, "guardar": "lc", "opciones": [{"id": "En contra", "texto": "En contra"}]}, {"fijar": "lc", "valor": "vacio(lc) ? 'En contra' : lc"}, {"fijar": "lado", "valor": "lc"}, {"preguntar": "bas.reloj_pedir_segmentos_lado", "guardar": "segc", "libre": true, "opciones": [{"id": "4", "texto": "4"}, {"id": "6", "texto": "6"}, {"id": "8", "texto": "8"}, {"id": "10", "texto": "10"}, {"id": "12", "texto": "12"}]}], "sino": [{"preguntar": "bas.reloj_pedir_segmentos", "guardar": "seg", "libre": true, "opciones": [{"id": "4", "texto": "4"}, {"id": "6", "texto": "6"}, {"id": "8", "texto": "8"}, {"id": "10", "texto": "10"}, {"id": "12", "texto": "12"}]}]}, {"preguntar": "bas.reloj_pedir_avanza", "guardar": "av", "opciones": [{"id": "al_cerrar", "texto": "Preguntarme al cerrar cada escena"}, {"id": "tirada", "texto": "Tirada del oráculo al cerrar cada escena"}, {"id": "a_mano", "texto": "Solo a mano"}]}, {"fijar": "prob", "valor": "'50_50'"}, {"si": "av == 'tirada' && enf", "entonces": [{"preguntar": "bas.reloj_pedir_probabilidad_enf", "guardar": "prob", "opciones": [{"id": "casi_imposible", "texto": "Casi imposible"}, {"id": "muy_improbable", "texto": "Muy improbable"}, {"id": "improbable", "texto": "Improbable"}, {"id": "50_50", "texto": "50/50"}, {"id": "probable", "texto": "Probable"}, {"id": "muy_probable", "texto": "Muy probable"}, {"id": "casi_seguro", "texto": "Casi seguro"}]}]}, {"si": "av == 'tirada' && !enf", "entonces": [{"preguntar": "bas.reloj_pedir_probabilidad", "guardar": "prob", "opciones": [{"id": "casi_imposible", "texto": "Casi imposible"}, {"id": "muy_improbable", "texto": "Muy improbable"}, {"id": "improbable", "texto": "Improbable"}, {"id": "50_50", "texto": "50/50"}, {"id": "probable", "texto": "Probable"}, {"id": "muy_probable", "texto": "Muy probable"}, {"id": "casi_seguro", "texto": "Casi seguro"}]}]}, {"fijar": "seg", "valor": "numero(seg) >= 1 ? texto(min(100, numero(seg) - numero(seg) % 1)) : '6'"}, {"fijar": "segc", "valor": "numero(segc) >= 1 ? texto(min(100, numero(segc) - numero(segc) % 1)) : '6'"}, {"agregar": "hilos", "nombre": "{nom}", "mencionar": true, "silencioso": true, "campos": {"subtipo": "'reloj'", "forma": "enf ? 'enfrentado' : 'simple'", "lado_favor": "lf", "avance": "0", "largo": "seg", "lado_contra": "lc", "contra": "0", "largo_contra": "segc", "avanza": "vacio(av) ? 'al_cerrar' : av", "probabilidad": "vacio(prob) ? '50_50' : prob"}}, {"si": "enf", "entonces": [{"decir": "bas.reloj_creado_enf", "tipo": "mecanico"}], "sino": [{"decir": "bas.reloj_creado", "tipo": "mecanico"}]}]}]},
    "bas_precio_tirar": {"nombre": "Tirar en Precio", "pasos": [{"tirar": "bas_precio", "guardar": "pr", "narrar": "Precio: {pr.texto}."}, {"si": "!vacio(pr.nota)", "entonces": [{"decir": "{pr.nota}", "tipo": "ayuda"}]}]},
    "bas_pregunta": {
      "nombre": "Pregunta al oráculo",
      "tipo_interpretacion": "oraculo",
      "pasos": [
        { "tirar": "oraculo", "guardar": "r" },
        { "decir": "bas.resp.{r.id}" },
        { "si": "r.id == 'si_pero'", "entonces": [ { "ayuda_evento": "si_pero" } ] },
        { "si": "r.id == 'no_pero'", "entonces": [ { "ayuda_evento": "no_pero" } ] },
        { "llamar": "bas_chequear_evento", "con": { "tirada": "r.tirada" } },
        { "si": "opciones.bas_mejorar && r.id != 'si_exc'", "entonces": [
          { "fijar": "sig", "valor": "r.id == 'no_exc' ? 'No' : (r.id == 'no' ? 'No, pero' : (r.id == 'no_pero' ? 'Sí, pero' : (r.id == 'si_pero' ? 'Sí' : 'Sí excepcional')))" },
          { "botones": [ { "texto": "Tirar en Precio", "procedimiento": "bas_precio_tirar", "descripcion": "Tira en la tabla [[Precio]] una idea de lo que cuesta subir el resultado." } ],
            "plegado": true, "titulo": "Mejorar resultado", "explicacion": "bas.mejorar_explica" }
        ] }
      ]
    },
    "bas_chequear_evento": {
      "nombre": "¿Hay evento aleatorio? (dobles)",
      "descripcion": "Si la tirada del oráculo es un doble que cuenta según la opción «Eventos aleatorios por dobles», tira un evento aleatorio.",
      "pasos": [
        { "si": "(tirada % 11 == 0 && tirada < 100 && (opciones.bas_dobles == 'todos' || (opciones.bas_dobles == 'hasta_55' && tirada <= 55))) || (tirada == 100 && opciones.bas_dobles == 'todos')", "entonces": [
          { "decir": "bas.evento_dobles", "tipo": "titulo" },
          { "llamar": "bas_evento" }
        ] }
      ]
    },
    "bas_sig_descripcion": {
      "nombre": "Palabras: Aspecto + Ánimo (para otros procedimientos)",
      "pasos": [
        { "tirar": "palabras_aspecto", "guardar": "a" },
        { "tirar": "palabras_animo", "guardar": "b" },
        { "devolver": { "texto": "a.texto + ' / ' + b.texto", "aspecto": "a.texto", "animo": "b.texto", "frase": "minuscula(a.texto) + ' y ' + minuscula(b.texto)" } }
      ]
    },
    "bas_significado": {
      "nombre": "Palabras: Acción + Tema",
      "pasos": [
        { "tirar": "palabras_accion", "guardar": "a" },
        { "tirar": "palabras_tema", "guardar": "s" },
        { "devolver": { "texto": "a.texto + ' / ' + s.texto", "accion": "a.texto", "tema": "s.texto" } }
      ]
    },
    "bas_evento": {"nombre": "Evento aleatorio", "tipo_interpretacion": "suceso", "pasos": [{"tirar": "bas_tipo_evento", "guardar": "foco"}, {"llamar": "bas_significado", "guardar": "sig"}, {"decir": "bas.evento"}, {"si": "pnj", "entonces": [{"sugerir_nota": "pnjs", "nombre": "{pnj.nombre}", "texto": "Evento: {foco.texto}. Palabras: «{sig.texto}»."}]}, {"si": "hilo", "entonces": [{"sugerir_nota": "hilos", "nombre": "{hilo.nombre}", "texto": "Evento: {foco.texto}. Palabras: «{sig.texto}».", "acciones": [{"texto": "Anotar y avanzar", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1}, "nota_como": "nota", "si": "el.campos.subtipo != 'conflicto' && el.campos.forma != 'enfrentado' && !el.cerrado"}]}]}, {"si": "pj", "entonces": [{"sugerir_nota": "pjs", "nombre": "{pj.nombre}", "texto": "Evento: {foco.texto}. Palabras: «{sig.texto}»."}]}, {"si": "!vacio(foco.nota)", "entonces": [{"decir": "{foco.nota}", "tipo": "ayuda"}]}]},
    "bas_escena": {
      "nombre": "Nueva escena",
      "pasos": [
        { "si": "escena.abierta", "entonces": [ { "llamar": "bas_fin_escena" } ] },
        { "fijar": "exp", "valor": "entrada.expectativa" },
        { "si": "vacio(exp)", "entonces": [
          { "preguntar": "bas.pedir_expectativa", "libre": true, "guardar": "exp" }
        ] },
        { "si": "vacio(exp)", "entonces": [
          { "escena": "abrir", "tipo": "al azar" },
          { "decir": "bas.escena_al_azar", "tipo": "titulo" },
          { "llamar": "bas_evento" }
        ], "sino": [
          { "tirar": "oraculo", "ejes": { "probabilidad": "opciones.escena_probabilidad" }, "guardar": "r" },
          { "si": "r.id == 'no_exc'", "entonces": [
            { "escena": "abrir", "tipo": "interrumpida", "expectativa": "{exp}" },
            { "decir": "bas.escena_no_exc" },
            { "llamar": "bas_evento" }
          ], "sino": [
            { "si": "r.id == 'no' || r.id == 'no_pero'", "entonces": [
              { "escena": "abrir", "tipo": "alterada", "expectativa": "{exp}" },
              { "decir": "bas.escena_{r.id}" },
              { "si": "r.id == 'no'", "entonces": [ { "ayuda_evento": "escena_distinta" } ] },
              { "si": "r.id == 'no_pero'", "entonces": [ { "ayuda_evento": "no_pero" } ] }
            ], "sino": [
              { "escena": "abrir", "tipo": "esperada", "expectativa": "{exp}" },
              { "decir": "bas.escena_{r.id}" },
              { "si": "r.id == 'si_pero'", "entonces": [ { "ayuda_evento": "si_pero" } ] }
            ] }
          ] }
        ] }
      ]
    },
    "bas_fin_escena": {
      "nombre": "Fin de escena",
      "pasos": [
        { "si": "!escena.abierta", "entonces": [ { "decir": "bas.escena_no_hay", "tipo": "ayuda" } ], "sino": [
          { "decir": "bas.escena_fin" },
          { "escena": "cerrar" }
        ] }
      ]
    },
    "bas_dados": {
      "nombre": "Tirada de dados",
      "descripcion": "Tira una expresión de dados (`1d10`, `1d7+2d4`, `1d100+10d12+30`) y muestra cada dado y el total.",
      "pasos": [
        { "fijar": "ex", "valor": "entrada.expresion" },
        { "si": "!dado_valido(ex)", "entonces": [ { "preguntar": "bas.pedir_dados", "libre": true, "guardar": "ex" } ] },
        { "si": "!vacio(ex)", "entonces": [
          { "si": "dado_valido(ex)", "entonces": [
            { "dado": "{ex}", "detalle": true, "guardar": "t" }
          ], "sino": [
            { "decir": "bas.dados_invalidos", "tipo": "ayuda" }
          ] }
        ] }
      ]
    },
    "bas_acciones": {
      "nombre": "Palabras: Acción + Tema",
      "pasos": [
        { "llamar": "bas_significado", "guardar": "r" },
        { "si": "!vacio(entrada.pnj)", "entonces": [ { "decir": "bas.acciones_pnj" } ], "sino": [ { "decir": "bas.acciones" } ] }
      ]
    },
    "bas_descripcion": {
      "nombre": "Palabras: Aspecto + Ánimo",
      "pasos": [
        { "tirar": "palabras_aspecto", "guardar": "a" },
        { "tirar": "palabras_animo", "guardar": "b" },
        { "si": "!vacio(entrada.pnj)", "entonces": [ { "decir": "bas.descripcion_pnj" } ], "sino": [
          { "si": "!vacio(entrada.lugar)", "entonces": [ { "decir": "bas.descripcion_lugar" } ], "sino": [ { "decir": "bas.descripcion" } ] }
        ] }
      ]
    },
    "bas_conflicto_nuevo": {"nombre": "Iniciar un conflicto", "descripcion": "Anota un conflicto en los Marcadores de progreso: qué está en juego y qué tan difícil es. Son dos barras, Ganar y Perder; la dificultad fija el largo de cada una (Fácil 2 contra 3 … Muy difícil 4 contra 2).", "sinonimos": ["iniciar conflicto", "nuevo conflicto"], "pasos": [{"fijar": "nom", "valor": "entrada.que"}, {"si": "vacio(nom)", "entonces": [{"preguntar": "¿Qué está en juego? (ej. «escapar del puerto con el mapa»)", "libre": true, "guardar": "nom"}]}, {"si": "vacio(nom)", "entonces": [{"fijar": "nom", "valor": "'Conflicto'"}]}, {"fijar": "dif", "valor": "entrada.dificultad"}, {"si": "vacio(dif)", "entonces": [{"preguntar": "¿Qué tan difícil es? El primer número es cuántos casilleros hay que llenar para ganar; el segundo, para perder.", "opciones": [{"id": "facil", "texto": "Fácil (2 contra 3)"}, {"id": "moderado", "texto": "Moderado (3 contra 3)"}, {"id": "dificil", "texto": "Difícil (3 contra 2)"}, {"id": "muy_dificil", "texto": "Muy difícil (4 contra 2)"}, {"id": "azar", "texto": "🎲 Al azar"}], "guardar": "dif"}]}, {"si": "dif == 'azar'", "entonces": [{"tirar": "bas_dificultad", "guardar": "dt"}, {"fijar": "dif", "valor": "dt.id"}]}, {"fijar": "dif", "valor": "dif == 'trivial' ? 'facil' : dif == 'letal' ? 'muy_dificil' : dif"}, {"fijar": "gana", "valor": "dif == 'facil' ? 2 : dif == 'muy_dificil' ? 4 : 3"}, {"fijar": "pierde", "valor": "dif == 'dificil' ? 2 : dif == 'muy_dificil' ? 2 : 3"}, {"fijar": "difn", "valor": "dif == 'facil' ? 'Fácil' : dif == 'dificil' ? 'Difícil' : dif == 'muy_dificil' ? 'Muy difícil' : 'Moderado'"}, {"agregar": "hilos", "nombre": "{nom}", "campos": {"subtipo": "'conflicto'", "forma": "'enfrentado'", "lado_favor": "'Ganar'", "avance": "'0'", "largo": "texto(gana)", "lado_contra": "'Perder'", "contra": "'0'", "largo_contra": "texto(pierde)", "mod": "'0'"}, "mencionar": true, "guardar": "cn"}, {"decir": "bas.conflicto_nuevo"}, {"botones": [{"intencion": "intercambio", "parametros": {"conflicto": "cn.nombre", "conflicto_id": "cn.id"}, "por_eje": "oraculo.probabilidad", "parametro": "probabilidad"}], "titulo": "Intercambio:", "con_texto": "¿Qué intentás? (opcional)", "clave": "'conflicto:' + cn.id"}, {"botones": [], "clave": "'intercambio-suelto'"}, {"botones": [], "clave": "'encuentro'"}]},
    "bas_intercambio": {"nombre": "Intercambio en un conflicto", "descripcion": "Pregunta de sí/no con el oráculo Básico que llena casilleros del conflicto: sí y sí, pero, 1 de Ganar; no y no, pero, 1 de Perder; los excepcionales, 2. Si el d100 sale doble, además tira un giro (2d12) con el modificador de cómo va el conflicto más el manual. La primera barra que se llena decide, y el conflicto se tacha. Sin un conflicto abierto, es un intercambio suelto: dice cuánto vale y tira el giro (sin modificador), pero no lleva la cuenta.", "sinonimos": ["intercambio"], "pasos": [{"fijar": "nombre", "valor": "entrada.conflicto"}, {"buscar": "hilos", "id": "entrada.conflicto_id", "guardar": "ci"}, {"si": "ci && minuscula(ci.nombre) == minuscula(nombre)", "entonces": [{"fijar": "c", "valor": "ci"}], "sino": [{"buscar": "hilos", "nombre": "{nombre}", "guardar": "c"}]}, {"si": "(!c || c.cerrado) && !vacio(entrada.conflicto_id)", "entonces": [{"buscar": "hilos", "id": "entrada.conflicto_id", "guardar": "c2"}, {"si": "c2", "entonces": [{"fijar": "c", "valor": "c2"}, {"fijar": "nombre", "valor": "c2.nombre"}]}]}, {"si": "c && c.campos.subtipo != 'conflicto'", "entonces": [{"fijar": "c", "valor": "null"}]}, {"tirar": "oraculo", "guardar": "r"}, {"decir": "bas.intercambio_resp.{r.id}"}, {"fijar": "sale_si", "valor": "r.id == 'si_exc' || r.id == 'si' || r.id == 'si_pero'"}, {"fijar": "cuanto", "valor": "r.id == 'si_exc' || r.id == 'no_exc' ? 2 : 1"}, {"fijar": "paso", "valor": "sale_si ? cuanto : 0 - cuanto"}, {"si": "r.id == 'si_pero'", "entonces": [{"ayuda_evento": "si_pero"}]}, {"si": "r.id == 'no_pero'", "entonces": [{"ayuda_evento": "no_pero"}]}, {"si": "!c || c.cerrado", "entonces": [{"decir": "bas.intercambio_suelto"}, {"decir": "bas.intercambio_suelto_aviso", "tipo": "ayuda"}, {"si": "r.tirada % 11 == 0 || r.tirada == 100", "entonces": [{"tirar": "bas_conflicto_giro", "ejes": {"sesgo": "0"}, "guardar": "g"}, {"decir": "bas.conflicto_giro_suelto"}]}, {"botones": [{"intencion": "intercambio", "parametros": {"conflicto": "''"}, "por_eje": "oraculo.probabilidad", "parametro": "probabilidad"}], "titulo": "Intercambio suelto:", "con_texto": "¿Qué intentás? (opcional)", "clave": "'intercambio-suelto'"}], "sino": [{"fijar": "gana", "valor": "max(1, numero(c.campos.largo))"}, {"fijar": "pierde", "valor": "max(1, numero(c.campos.largo_contra))"}, {"fijar": "fa", "valor": "min(gana, numero(c.campos.avance) + (sale_si ? cuanto : 0))"}, {"fijar": "co", "valor": "min(pierde, numero(c.campos.contra) + (sale_si ? 0 : cuanto))"}, {"fijar": "lado", "valor": "sale_si ? (vacio(c.campos.lado_favor) ? 'Ganar' : c.campos.lado_favor) : (vacio(c.campos.lado_contra) ? 'Perder' : c.campos.lado_contra)"}, {"decir": "bas.intercambio"}, {"si": "r.tirada % 11 == 0 || r.tirada == 100", "entonces": [{"fijar": "cv", "valor": "(7 * fa * pierde - 7 * co * gana) / (2 * gana * pierde)"}, {"fijar": "cm", "valor": "numero(c.campos.mod)"}, {"fijar": "sesgo", "valor": "max(-6, min(6, cv + cm))"}, {"tirar": "bas_conflicto_giro", "ejes": {"sesgo": "sesgo"}, "guardar": "g"}, {"decir": "bas.conflicto_giro"}]}, {"botones": [{"intencion": "intercambio", "parametros": {"conflicto": "c.nombre", "conflicto_id": "c.id"}, "por_eje": "oraculo.probabilidad", "parametro": "probabilidad", "si": "fa < gana && co < pierde"}], "titulo": "Intercambio:", "con_texto": "¿Qué intentás? (opcional)", "clave": "'conflicto:' + c.id"}, {"avanzar": "hilos", "elemento": "c", "campo": "{sale_si ? 'avance' : 'contra'}", "cuanto": "cuanto", "silencioso": true}]}]},
    "bas_conflicto_cerrar": {"nombre": "Cerrar un conflicto", "descripcion": "Cierra (tacha) un conflicto sin resolverlo: te da a elegir entre los que están abiertos (o cierra el que nombres con !). No declara ganador; dice cómo quedó.", "sinonimos": ["cerrar conflicto"], "pasos": [{"fijar": "nombre", "valor": "entrada.conflicto"}, {"buscar": "hilos", "id": "entrada.conflicto_id", "guardar": "c"}, {"si": "!c", "entonces": [{"buscar": "hilos", "nombre": "{nombre}", "guardar": "c"}]}, {"si": "c && c.campos.subtipo != 'conflicto'", "entonces": [{"fijar": "c", "valor": "null"}]}, {"si": "!c || c.cerrado", "entonces": [{"si": "cantidad(donde(estado.hilos, 'subtipo', 'conflicto')) == 0", "entonces": [{"decir": "bas.cerrar_sin_conflictos", "tipo": "ayuda"}], "sino": [{"preguntar": "¿Qué conflicto cerrás?", "opciones_de": "donde(estado.hilos, 'subtipo', 'conflicto')", "guardar": "elegido"}, {"buscar": "hilos", "id": "elegido", "guardar": "c"}]}]}, {"si": "c && !c.cerrado", "entonces": [{"actualizar": "hilos", "elemento": "c", "cerrado": "true", "silencioso": true}, {"decir": "bas.conflicto_cerrado"}, {"botones": [], "clave": "'conflicto:' + c.id"}]}]},
    "bas_conflicto_agregado": {"nombre": "Conflicto agregado a mano", "descripcion": "Corre al agregar un conflicto a mano a los Marcadores de progreso: dice cómo se gana y cómo se pierde y deja los botones de intercambio, como «Iniciar un conflicto».", "pasos": [{"buscar": "hilos", "id": "entrada.conflicto_id", "guardar": "c"}, {"si": "!c || c.campos.subtipo != 'conflicto'", "entonces": [{"decir": "bas.continuar_sin_conflicto", "tipo": "ayuda"}], "sino": [{"fijar": "gana", "valor": "max(1, numero(c.campos.largo))"}, {"fijar": "pierde", "valor": "max(1, numero(c.campos.largo_contra))"}, {"fijar": "fa", "valor": "numero(c.campos.avance)"}, {"fijar": "co", "valor": "numero(c.campos.contra)"}, {"decir": "bas.conflicto_agregado"}, {"botones": [{"intencion": "intercambio", "parametros": {"conflicto": "c.nombre", "conflicto_id": "c.id"}, "por_eje": "oraculo.probabilidad", "parametro": "probabilidad"}], "titulo": "Intercambio:", "con_texto": "¿Qué intentás? (opcional)", "clave": "'conflicto:' + c.id"}, {"botones": [], "clave": "'intercambio-suelto'"}, {"botones": [], "clave": "'encuentro'"}]}]},
    "bas_conflicto_continuar": {"nombre": "Continuar un conflicto", "descripcion": "Vuelve un conflicto el que está en curso: si estaba cerrado lo reabre (con las barras como estaban), queda como el último mencionado y deja los botones de intercambio.", "pasos": [{"fijar": "nombre", "valor": "entrada.conflicto"}, {"buscar": "hilos", "id": "entrada.conflicto_id", "guardar": "c"}, {"si": "!c", "entonces": [{"buscar": "hilos", "nombre": "{nombre}", "guardar": "c"}]}, {"si": "c && c.campos.subtipo != 'conflicto'", "entonces": [{"fijar": "c", "valor": "null"}]}, {"si": "!c", "entonces": [{"decir": "bas.continuar_sin_conflicto", "tipo": "ayuda"}], "sino": [{"fijar": "estaba", "valor": "c.cerrado"}, {"si": "estaba", "entonces": [{"actualizar": "hilos", "elemento": "c", "cerrado": "false", "silencioso": true}]}, {"fijar": "gana", "valor": "max(1, numero(c.campos.largo))"}, {"fijar": "pierde", "valor": "max(1, numero(c.campos.largo_contra))"}, {"fijar": "fa", "valor": "numero(c.campos.avance)"}, {"fijar": "co", "valor": "numero(c.campos.contra)"}, {"decir": "bas.conflicto_continua"}, {"si": "fa >= gana || co >= pierde", "entonces": [{"decir": "bas.conflicto_continua_en_fin", "tipo": "ayuda"}]}, {"botones": [{"intencion": "intercambio", "parametros": {"conflicto": "c.nombre", "conflicto_id": "c.id"}, "por_eje": "oraculo.probabilidad", "parametro": "probabilidad"}], "titulo": "Intercambio:", "con_texto": "¿Qué intentás? (opcional)", "clave": "'conflicto:' + c.id"}, {"botones": [], "clave": "'intercambio-suelto'"}]}]},
    "mt_dificultad_tirar": {"nombre": "Dificultad de un encuentro", "descripcion": "Tira la dificultad de un encuentro (d20): Muy difícil, Difícil, Moderado o Fácil.", "pasos": [{"tirar": "mt_dificultad", "guardar": "d"}, {"decir": "mt.dificultad"}]},
    "mt_dinamica_tirar": {"nombre": "Dinámica del encuentro", "descripcion": "Tira algo extra que le da forma al encuentro, además de pelear (proteger a alguien, escapar, evitar daño colateral…).", "pasos": [{"tirar": "mt_dinamica", "guardar": "x"}, {"decir": "mt.dinamica"}]},
    "mt_encuentro": {"nombre": "Encuentro (dificultad y dinámica)", "descripcion": "Tira la dificultad del encuentro y le pregunta al oráculo si hay algo más (con la probabilidad que elijas). Muestra la respuesta tal cual: si es un sí (también «sí, pero» y excepcional), tira la dinámica del encuentro. Deja un botón para iniciar un conflicto con esa dificultad.", "pasos": [{"tirar": "mt_dificultad", "guardar": "d"}, {"decir": "mt.encuentro_dificultad"}, {"decir": "mt.encuentro_pregunta", "tipo": "ayuda"}, {"tirar": "oraculo", "ejes": {"probabilidad": "entrada.probabilidad || '50_50'"}, "guardar": "r"}, {"decir": "bas.resp.{r.id}"}, {"si": "r.id == 'si_pero'", "entonces": [{"ayuda_evento": "si_pero"}]}, {"si": "r.id == 'no_pero'", "entonces": [{"ayuda_evento": "no_pero"}]}, {"si": "r.id == 'si' || r.id == 'si_exc' || r.id == 'si_pero'", "entonces": [{"tirar": "mt_dinamica", "guardar": "x"}, {"decir": "mt.encuentro_dinamica"}], "sino": [{"decir": "mt.encuentro_sin_dinamica"}]}, {"llamar": "bas_chequear_evento", "con": {"tirada": "r.tirada"}}, {"botones": [{"texto": "Iniciar conflicto ({d.texto})", "intencion": "conflicto_nuevo", "parametros": {"dificultad": "d.id", "que": "''"}, "descripcion": "Anota un conflicto con esta dificultad (te pregunta qué está en juego)."}], "clave": "'encuentro'"}]}
  },

  "textos": {
    "bas.avance_sin_elemento": ["No encontré ese marcador (¿se borró?)."],
    "bas.avance_pedir_nota": ["«{el.nombre}»{vacio(lado) ? '' : ' · ' + lado} {numero(entrada.cuanto) > 0 ? 'avanza' : 'retrocede'}. ¿Qué pasó? (Se suma a la nota del avance.)"],
    "bas.avance_sin_comentario": ["Sin comentario"],
    "bas.avance_sin_cambio": ["Ya estaba en el borde: no cambió."],
    "bas.hilo_completo": ["«{entrada.nombre}» llegó al final de su avance: el hilo se puede resolver."],
    "bas.hilo_completo_ayuda": ["La próxima escena puede ser su desenlace. Cuando se resuelva, tachalo."],
    "bas.reloj_pregunta": ["¿Avanza el reloj «{r.nombre}»?"],
    "bas.reloj_no_avanza": ["El reloj «{r.nombre}» no avanza."],
    "bas.reloj_avanza": ["El reloj «{r.nombre}» avanza: {a.ahora} de {a.max}."],
    "bas.reloj_lleno": ["El reloj «{entrada.nombre}» se llenó."],
    "bas.marcador_lleno_lado": ["En «{entrada.nombre}» se llenó «{lado}»: gana ese lado."],
    "bas.conflicto_nuevo": ["Conflicto «{nom}» ({difn}): se gana al llenar {gana} casilleros de Ganar y se pierde al llenar {pierde} de Perder."],
    "bas.intercambio": ["«{c.nombre}»: +{cuanto} a {lado}. Ganar {fa} de {gana}, Perder {co} de {pierde}."],
    "bas.conflicto_ganado": ["«{entrada.nombre}» se resolvió a tu favor (se llenó Ganar: {entrada.ahora} de {entrada.max})."],
    "bas.conflicto_perdido": ["«{entrada.nombre}» se resolvió en tu contra (se llenó Perder: {entrada.ahora} de {entrada.max}). Qué significa lo decidís vos: no tiene por qué ser morir (capturado, herido, perder algo, tener que huir…)."],
    "bas.conflicto_cerrado": ["Conflicto «{c.nombre}» cerrado sin resolverse: quedó Ganar {numero(c.campos.avance)} de {c.campos.largo}, Perder {numero(c.campos.contra)} de {c.campos.largo_contra}. No se declara ganador."],
    "bas.conflicto_agregado": ["Conflicto «{c.nombre}»: se gana al llenar {gana} casilleros de Ganar y se pierde al llenar {pierde} de Perder.{fa > 0 || co > 0 ? ' Ya va Ganar ' + fa + ', Perder ' + co + '.' : ''}"],
    "bas.conflicto_continua": ["Conflicto «{c.nombre}» {estaba ? 'reabierto' : 'en curso'}: Ganar {fa} de {gana}, Perder {co} de {pierde}."],
    "bas.conflicto_continua_en_fin": ["Una de las barras ya está llena: el próximo intercambio que la empuje lo vuelve a resolver. Si querés seguirlo, cambiá los largos o las barras en su ficha."],
    "bas.conflicto_giro": ["Doble en el d100 ({r.tirada}): ¡giro! Pasa igual, salga lo que salga en el sí/no. Modificador {sesgo > 0 ? '+' + sesgo : sesgo} (cómo va {cv > 0 ? '+' + cv : cv}, a mano {cm > 0 ? '+' + cm : cm}). {g.texto}."],
    "bas.conflicto_giro_suelto": ["Doble en el d100 ({r.tirada}): ¡giro! Pasa igual, salga lo que salga en el sí/no. Sin modificador (no hay conflicto con el que medir cómo va). {g.texto}."],
    "bas.intercambio_suelto": ["Intercambio suelto: vale {paso > 0 ? '+' + paso : paso}."],
    "bas.intercambio_suelto_aviso": ["No hay un conflicto abierto{vacio(nombre) ? '' : (c ? ' («' + nombre + '» ya se resolvió)' : ' llamado «' + nombre + '»')}: este intercambio no lleva la cuenta del total ni declara si se gana o se pierde; solo se resuelve este. Para seguirlo, empezá uno con «Iniciar conflicto»."],
    "bas.cerrar_sin_conflictos": ["No hay conflictos abiertos para cerrar."],
    "bas.continuar_sin_conflicto": ["No encontré ese conflicto."],
    "bas.tachado": ["«{el.nombre}» tachado."],
    "bas.reloj_pedir_nombre": ["¿Cómo se llama el reloj? (Ej.: «Los soldados nos alcanzan», «El barco zarpa».)"],
    "bas.reloj_sin_nombre": ["Sin nombre no se crea el reloj."],
    "bas.reloj_pedir_segmentos": ["¿Cuántos casilleros tiene? Elegí uno o escribí otro número, hasta 100. (Más casilleros, más tarda en llenarse.)"],
    "bas.reloj_pedir_avanza": ["¿Cómo avanza?"],
    "bas.reloj_pedir_probabilidad": ["¿Qué tan probable es que avance en cada escena?"],
    "bas.reloj_creado": ["Reloj nuevo: «{nom}», 0 de {seg}."],
    "bas.mejorar_explica": ["**Regla opcional:** si este resultado no te sirve, podés **subirlo un escalón** pagando un precio. Este «{r.texto}» pasaría a **«{sig}»**.\n\nEl precio lo elegís vos: algo que tenga sentido en la historia y que cueste de verdad (una herida, tiempo, algo que se pierde, alguien que se entera…). Si no se te ocurre, tirá en la tabla **Precio**. Después anotalo en el diario.\n\nLos escalones, de abajo hacia arriba: No excepcional → No → No, pero → Sí, pero → Sí → Sí excepcional."],
    "bas.reloj_pedir_forma": ["¿Es un reloj simple (una barra) o enfrentado (dos barras que compiten: una a favor y otra en contra)?"],
    "bas.reloj_pedir_lado_favor": ["¿Qué pasa si gana el lado a favor? (Ej.: «Escapamos».) Escribilo o dejá «A favor»."],
    "bas.reloj_pedir_lado_contra": ["¿Qué pasa si gana el lado en contra? (Ej.: «Nos atrapan».) Escribilo o dejá «En contra»."],
    "bas.reloj_pedir_segmentos_lado": ["¿Cuántos casilleros tiene «{lado}»? Elegí uno o escribí otro número, hasta 100."],
    "bas.reloj_pedir_probabilidad_enf": ["¿Qué tan probable es que cada escena favorezca a «{lf}»? (Si el oráculo dice que sí, avanza «{lf}»; si dice que no, avanza «{lc}».)"],
    "bas.reloj_creado_enf": ["Reloj nuevo: «{nom}», enfrentado: «{lf}» 0 de {seg} contra «{lc}» 0 de {segc}."],
    "bas.reloj_avanza_lado": ["En el reloj «{r.nombre}» avanza «{lado}»: {a.ahora} de {a.max}."],
    "bas.intercambio_resp.si_exc": ["¿Este intercambio te favorece en el conflicto? ¡Sí, y de forma excepcional!"],
    "bas.intercambio_resp.si": ["¿Este intercambio te favorece en el conflicto? Sí."],
    "bas.intercambio_resp.si_pero": ["¿Este intercambio te favorece en el conflicto? Sí, pero…"],
    "bas.intercambio_resp.no_pero": ["¿Este intercambio te favorece en el conflicto? No, pero…"],
    "bas.intercambio_resp.no": ["¿Este intercambio te favorece en el conflicto? No."],
    "bas.intercambio_resp.no_exc": ["¿Este intercambio te favorece en el conflicto? ¡No, y de forma excepcional!"],
    "bas.resp.si_exc": ["¡Sí, y de forma excepcional!"],
    "bas.resp.si": ["Sí."],
    "bas.resp.si_pero": ["Sí, pero…"],
    "bas.resp.no_pero": ["No, pero…"],
    "bas.resp.no": ["No."],
    "bas.resp.no_exc": ["¡No, y de forma excepcional!"],
    "bas.evento": [
      "{foco.texto}{pnj ? ' — ' + pnj.nombre : ''}{hilo ? ' — «' + hilo.nombre + '»' : ''}{pj ? ' — ' + pj.nombre : ''}. Palabras: «{sig.texto}»."
    ],
    "bas.evento_dobles": ["¡Evento aleatorio! (dobles: {tirada == 100 ? '00' : tirada})"],
    "bas.sin_pnjs": ["No hay PNJs en la lista: puede ser alguien nuevo."],
    "bas.sin_hilos": ["No hay hilos abiertos: puede dar origen a uno nuevo."],
    "bas.pedir_expectativa": ["¿Qué esperás que pase en la próxima escena? (Dejalo vacío para que la escena salga de un evento aleatorio.)"],
    "bas.escena_si_exc": ["La escena empieza como esperabas, y de forma excepcional."],
    "bas.escena_si": ["La escena empieza como esperabas."],
    "bas.escena_si_pero": ["La escena empieza como esperabas, pero…"],
    "bas.escena_no_pero": ["La escena empieza distinta de lo esperado, pero…"],
    "bas.escena_no": ["La escena empieza distinta de lo esperado."],
    "bas.escena_no_exc": ["Escena interrumpida: pasa otra cosa en lugar de lo esperado. Este evento es la causa:"],
    "bas.escena_al_azar": ["La escena surge de un evento aleatorio:"],
    "bas.escena_fin": ["Escena {escena.numero} terminada. Revisá las listas: agregá los PNJs e hilos nuevos y tachá los que ya no siguen."],
    "bas.escena_no_hay": ["No hay ninguna escena abierta."],
    "bas.pedir_dados": ["¿Qué dados tirás? Escribí la cantidad y el tipo de dado, y sumá modificadores si querés: 1d10, 1d7+2d4, 1d100+10d12+30."],
    "bas.dados_invalidos": ["No entendí esa tirada. Escribila con comilla y dados, sumando o restando: \"1d10, \"1d7+2d4, \"1d100+10d12+30."],
    "bas.descripcion": [
      "Lo primero que notás: «{minuscula(a.texto)}» y «{minuscula(b.texto)}».",
      "La impresión general: «{minuscula(a.texto)}», con un aire «{minuscula(b.texto)}»."
    ],
    "bas.descripcion_lugar": [
      "{mayuscula(entrada.lugar)}: «{minuscula(a.texto)}», con un ambiente «{minuscula(b.texto)}».",
      "Mirás {entrada.lugar}: «{minuscula(a.texto)}» y «{minuscula(b.texto)}»."
    ],
    "bas.descripcion_pnj": [
      "{entrada.pnj}: «{minuscula(a.texto)}» a la vista, y un ánimo «{minuscula(b.texto)}».",
      "Mirás a {entrada.pnj}: «{minuscula(a.texto)}» y «{minuscula(b.texto)}»."
    ],
    "bas.acciones": [
      "Lo que está pasando gira en torno a «{minuscula(r.accion)}» y «{minuscula(r.tema)}».",
      "La clave: «{minuscula(r.accion)}», aplicado a «{minuscula(r.tema)}»."
    ],
    "bas.acciones_pnj": [
      "Lo que hace {entrada.pnj} gira en torno a «{minuscula(r.accion)}» y «{minuscula(r.tema)}».",
      "Pensá en {entrada.pnj}: «{minuscula(r.accion)}», aplicado a «{minuscula(r.tema)}»."
    ],
    "mt.dificultad": ["Dificultad: {d.texto}."],
    "mt.dinamica": ["Dinámica del encuentro: {x.texto}."],
    "mt.encuentro_dificultad": ["Encuentro {minuscula(d.texto)}."],
    "mt.encuentro_pregunta": ["¿Hay algo más en este encuentro?"],
    "mt.encuentro_dinamica": ["Hay algo más: {x.texto}."],
    "mt.encuentro_sin_dinamica": ["Nada más: es un encuentro directo."]
  },

  "interpretacion": {
    "inspiracion": ["Acción + Tema", "Descripción"],
    "ganchos": [
      {
        "id": "principal",
        "cuando": { "relacion": "principal" },
        "plantillas": [
          "¿Qué significa «{palabra}» para {nombre}? ¿Qué haría, o qué le pasaría?",
          "¿Cómo toca «{palabra}» a {nombre}: lo busca, lo sufre o lo provoca?"
        ]
      },
      {
        "id": "enemigo",
        "cuando": { "relacion": "conexion", "conexion_tipo": ["enemigo", "enemigos", "rival", "rivales"] },
        "plantillas": [
          "{otro} es enemigo de {nombre}: ¿cómo entra «{palabra}» en esa enemistad?",
          "¿Y si «{palabra}» es lo que {nombre} quiere usar contra {otro}, o al revés?"
        ]
      },
      {
        "id": "aliado",
        "cuando": { "relacion": "conexion", "conexion_tipo": ["aliado", "aliados", "amigo", "amigos", "familia"] },
        "plantillas": [
          "{otro} es {tipo} de {nombre}: ¿cómo puede «{palabra}» acercarlos o ponerlos a prueba?",
          "¿Y si «{palabra}» es lo que {otro} necesita de {nombre}, o lo que {nombre} le oculta?"
        ]
      },
      {
        "id": "lugar",
        "cuando": { "relacion": ["conexion", "escena", "involucrado"], "lista": "lugares" },
        "plantillas": [
          "¿Y si «{palabra}» ocurre en {otro}, o tiene que ver con ese lugar?"
        ]
      },
      {
        "id": "hilo",
        "cuando": { "relacion": ["conexion", "escena", "involucrado"], "lista": "hilos" },
        "plantillas": [
          "¿Y si «{palabra}» complica o impulsa el hilo «{otro}»?"
        ]
      },
      {
        "id": "conexion",
        "cuando": { "relacion": "conexion" },
        "plantillas": [
          "{nombre} y {otro} están conectados ({fuerza}/5): ¿qué papel juega «{palabra}» en ese vínculo?"
        ]
      },
      {
        "id": "escena",
        "cuando": { "relacion": "escena" },
        "plantillas": [
          "{otro} sigue presente en la escena: ¿y si «{palabra}» lo involucra a él antes que a {nombre}?"
        ]
      },
      {
        "id": "involucrado",
        "cuando": { "relacion": "involucrado" },
        "plantillas": [
          "{otro} también está en juego: ¿cómo se cruza «{palabra}» con {otro} y con {nombre}?"
        ]
      }
    ],
    "guias": [
      {
        "id": "pide_ayuda_relacion_dura",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "pide_ayuda", "lista": "pnjs", "campos": { "relaciones": ["desconfiado", "enemigo"] } },
        "preguntas": [
          "Relación de {nombre} con tu personaje: {minuscula(campos.relaciones)}. ¿Es una trampa, una tregua forzada o una necesidad real?",
          "Si el pedido o la oferta fuera sincero, ¿qué lo obligaría a hacerlo?"
        ]
      },
      {
        "id": "pide_ayuda_relacion_blanda",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "pide_ayuda", "lista": "pnjs", "campos": { "relaciones": ["aliado", "amistoso"] } },
        "preguntas": [
          "Relación de {nombre} con tu personaje: {minuscula(campos.relaciones)}. ¿Te lo pide como un favor entre cercanos o aprovecha la confianza?"
        ]
      },
      {
        "id": "pide_ayuda",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "pide_ayuda" },
        "preguntas": [
          "¿Qué pide o qué ofrece {nombre}? Pensá algo concreto: un favor, un trato, información, protección.",
          "¿Por qué ahora? ¿Qué necesita o qué quiere conseguir de tu personaje?",
          "¿Qué te costaría aceptar? ¿Y rechazar?",
          "¿Cómo se relaciona «{palabras}» con el pedido o la oferta?"
        ]
      },
      {
        "id": "nuevo_pnj",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "nuevo_pnj" },
        "preguntas": [
          "¿Quién es, qué quiere y qué hace acá ahora?",
          "¿Está ligado a un hilo o a alguien que ya tenés anotado?",
          "¿Cómo se relaciona «{palabras}» con su aparición?"
        ]
      },
      {
        "id": "noticia",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "noticia" },
        "preguntas": [
          "¿Qué se entera tu personaje y por qué medio: un rumor, una carta, una huella, una charla a medias?",
          "¿De qué hilo, lugar o persona es la novedad?",
          "¿Es verdad, es verdad a medias o es falsa? ¿Quién la quiere hacer circular?",
          "¿Cómo se relaciona «{palabras}» con la noticia?"
        ]
      },
      {
        "id": "obstaculo",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "obstaculo" },
        "preguntas": [
          "¿Qué se interpone y por qué ahora? ¿Es algo natural, de alguien o de tu propio plan?",
          "¿Se puede rodear? ¿Qué costaría?",
          "¿Cómo se relaciona «{palabras}» con el obstáculo?"
        ]
      },
      {
        "id": "recurso",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "recurso" },
        "preguntas": [
          "¿Se gana o se pierde? ¿Qué recurso es: dinero, un objeto, una ventaja, un favor, un permiso?",
          "¿Quién tiene que ver con eso?",
          "¿Cómo se relaciona «{palabras}» con el recurso?"
        ]
      },
      {
        "id": "secreto",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "secreto" },
        "preguntas": [
          "¿Qué sale a la luz y sobre quién, qué lugar o qué hilo?",
          "¿Quién más lo sabe? ¿A quién le conviene que siga oculto?",
          "¿Cómo se relaciona «{palabras}» con el secreto?"
        ]
      },
      {
        "id": "cambio_postura",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "cambio_postura" },
        "preguntas": [
          "¿Cómo cambia {nombre}: se acerca, se aleja o toma partido?",
          "¿Qué lo hizo cambiar: algo que hiciste o algo que le pasó?",
          "¿Se nota enseguida o recién después?",
          "¿Cómo se relaciona «{palabras}» con el cambio?"
        ]
      },
      {
        "id": "entorno",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "entorno" },
        "preguntas": [
          "¿Qué cambia en el lugar o en el clima? ¿Afecta a todos o solo a tu personaje?",
          "¿Ayuda o estorba lo que estabas haciendo?",
          "¿Cómo se relaciona «{palabras}» con el cambio?"
        ]
      },
      {
        "id": "apremia",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "apremia" },
        "preguntas": [
          "¿Qué plazo, amenaza o competencia aparece en «{nombre}»?",
          "¿Cuánto tiempo queda? ¿Qué pasa si no se llega?",
          "¿Cómo se relaciona «{palabras}» con la urgencia?"
        ]
      },
      {
        "id": "oportunidad",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "oportunidad" },
        "preguntas": [
          "¿Qué atajo, puerta entreabierta o ayuda aparece para «{nombre}»?",
          "¿Cuál es el precio o dónde está la trampa?",
          "¿Cómo se relaciona «{palabras}» con la oportunidad?"
        ]
      },
      {
        "id": "prueba_pj",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "prueba_pj" },
        "preguntas": [
          "¿Qué desafía a {nombre}: su valor, su paciencia, su palabra, sus ganas de seguir?",
          "¿Quién o qué lo provoca?",
          "¿Cómo se relaciona «{palabras}» con la prueba?"
        ]
      },
      {
        "id": "calma",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "calma" },
        "preguntas": [
          "¿Qué detalle no cuadra o qué silencio resulta raro? ¿O es solo un respiro?",
          "¿Qué podría estar preparándose fuera de escena?",
          "¿Cómo se relaciona «{palabras}» con esta calma?"
        ]
      },
      {
        "id": "palabras_accion_tema",
        "cuando": { "intencion": "acciones" },
        "preguntas": [
          "Leé «{palabras}» como una acción y sobre qué recae: ¿qué podría significar con lo que viene pasando?",
          "Probá también como causa y consecuencia, o como lo que alguien quiere y lo que teme."
        ]
      },
      {
        "id": "palabras_aspecto_animo",
        "cuando": { "intencion": "descripcion" },
        "preguntas": [
          "¿Qué detalle concreto mostraría «{palabras}»? Pensá en lo que ve, oye o huele tu personaje.",
          "¿Qué dice eso sobre quién estuvo, quién vive o qué pasó por acá?"
        ]
      },
      {
        "id": "oraculo_si_pero",
        "cuando": { "tabla": "oraculo", "resultado": "si_pero" },
        "preguntas": [
          "¿Cuál es la complicación, el costo o la condición más lógica para este «sí»?",
          "¿Hay algo de lo que ya pasó en la escena que sugiera el «pero»?"
        ]
      },
      {
        "id": "oraculo_no_pero",
        "cuando": { "tabla": "oraculo", "resultado": "no_pero" },
        "preguntas": [
          "¿Qué salida, alternativa o ayuda queda a pesar del «no»?",
          "¿Hay algo de lo que ya pasó en la escena que sugiera ese consuelo?"
        ]
      },
      {
        "id": "oraculo_exc",
        "cuando": { "tabla": "oraculo", "resultado": ["si_exc", "no_exc"] },
        "preguntas": [
          "Es una respuesta más fuerte de lo que esperabas: ¿qué es lo más extremo que podría significar acá?",
          "¿Qué consecuencia más grande trae?"
        ]
      },
      {
        "id": "general",
        "cuando": { "con_palabras": true },
        "preguntas": [
          "¿Qué conecta esto con lo que venía pasando en la escena y con tus hilos abiertos?",
          "¿A quién le conviene esto y a quién le complica? ¿Qué pasa si tu personaje no hace nada?",
          "Si hay dos lecturas posibles, quedate con la que haga la historia más interesante."
        ]
      }
    ]
  },

  "interprete": {
    "por_defecto": "nota",
    "intenciones": [
      {
        "id": "pregunta", "texto": "Pregunta de sí o no", "procedimiento": "bas_pregunta", "recordar": true, "afirmable": true,
        "patrones": [
          "\\?",
          "^(alguien|algun|alguna|algo|hay|habra|habia|es|era|sera|esta|estan|estaba|son|tiene|tienen|puede|puedo|podemos|logro|consigo|conseguimos|me|nos|le|les|lo|la|los|las|existe|queda|quedan|funciona|sabe|sabes|conoce|aparece|aparecen|llega|llegan|viene|vienen|encuentro|encontramos|veo|vemos|oigo|escucho|escuchamos)\\b"
        ],
        "parametros": { "probabilidad": { "texto": "¿Qué tan probable es?", "eje": "oraculo.probabilidad", "preguntar": true } }
      },
      {
        "id": "escena", "texto": "Nueva escena", "procedimiento": "bas_escena", "peso": 3, "repetible": false,
        "patrones": ["^(nueva escena|escena nueva|siguiente escena|proxima escena|empieza (la )?escena|escena)\\b"],
        "parametros": { "expectativa": { "texto": "Qué esperás", "resto": true } }
      },
      {
        "id": "fin_escena", "texto": "Fin de escena", "procedimiento": "bas_fin_escena", "peso": 4, "repetible": false,
        "patrones": ["^(fin de (la )?escena|termina (la )?escena|terminar (la )?escena|cerrar (la )?escena|cierro (la )?escena)"]
      },
      {"id": "reloj_nuevo", "texto": "Nuevo reloj", "procedimiento": "bas_reloj_nuevo", "peso": 4, "repetible": false, "entera": true, "patrones": ["^(nuevo reloj|reloj nuevo|crear (un )?reloj|creo un reloj|armo un reloj)\\b[:\\s]*"], "parametros": {"nombre": {"texto": "Nombre", "resto": true}}},
      {
        "id": "evento", "texto": "Evento aleatorio", "procedimiento": "bas_evento", "peso": 3,
        "patrones": ["^evento\\b", "\\bevento aleatorio\\b"]
      },
      {
        "id": "dados", "texto": "Tirada de dados", "procedimiento": "bas_dados", "literal": true,
        "convencion": { "escribir": "\"DadosdCaras", "descripcion": "<b>Tirada de dados</b>: una comilla, la cantidad de dados, <code>d</code> y las caras (<code>\"2d6</code>). Se pueden sumar o restar varias tiradas y números fijos: <code>\"1d7+2d4</code>, <code>\"1d100+10d12+30</code>. Muestra cada dado y el total. No usa el oráculo." },
        "patrones": ["^[\"“”]"],
        "parametros": { "expresion": { "texto": "Dados", "resto": true } }
      },
      {
        "id": "descripcion", "texto": "Describir algo (dos palabras)", "procedimiento": "bas_descripcion", "peso": 3, "ofrecer_en_abierta": true,
        "patrones": ["^(describi|describime|describir|descripcion|como es|como son|como era|como eran|como luce|como lucen|como se ve|como se ven|que hay|que habia|que veo|que ves|que vemos|que se ve|que se ven|que se oye|que oigo|que escucho|que escuchamos|que huele|que siento|que encuentro|que encontramos)\\b"],
        "parametros": { "lugar": { "texto": "Lugar", "mencion": "#" }, "pnj": { "texto": "PNJ", "mencion": "@" } }
      },
      {
        "id": "acciones", "texto": "Acción + tema (dos palabras)", "procedimiento": "bas_acciones", "peso": 3, "ofrecer_en_abierta": true,
        "patrones": ["^(significado|accion|acciones|que hace|que hacen|que quiere|que quieren|que busca|que buscan|que esta haciendo|que estan haciendo|que pasa|que paso|que esta pasando|que sucede|que sucedio|que ocurre|que ocurrio|que trama|que planea|por que|porque|para que|por cual motivo|por cual razon|con que proposito)\\b"],
        "parametros": { "pnj": { "texto": "PNJ", "mencion": "@" } }
      },
      {"id": "conflicto_nuevo", "texto": "Iniciar un conflicto", "procedimiento": "bas_conflicto_nuevo", "peso": 5, "repetible": false, "patrones": ["^(iniciar|inicio|iniciamos|empieza|empiezo|empezamos|nuevo)? ?(un )?conflicto\\b"], "parametros": {"que": {"texto": "Qué está en juego", "resto": true}}},
      {"id": "conflicto_cerrar", "texto": "Cerrar un conflicto", "procedimiento": "bas_conflicto_cerrar", "peso": 6, "repetible": false, "patrones": ["^(cerrar|cierro|cerramos|terminar|termino|terminamos|terminar con|abandono|abandonar|dejo|dejar) (el |un )?conflicto\\b", "^fin del conflicto\\b"], "parametros": {"conflicto": {"texto": "Conflicto", "mencion": "!", "sin_marca": true, "editable": true, "vacio": "Elegir al cerrar", "defecto": "", "filtro": {"campo": "subtipo", "valores": ["conflicto"]}}}},
      {"id": "intercambio", "texto": "Intercambio en un conflicto", "procedimiento": "bas_intercambio", "peso": 5, "entera": true, "acumula": true, "patrones": ["^intercambio\\b"], "parametros": {"conflicto": {"texto": "Conflicto", "mencion": "!", "sin_marca": true, "ultimo": true, "editable": true, "vacio": "Sin conflicto", "defecto": "", "filtro": {"campo": "subtipo", "valores": ["conflicto"]}}, "probabilidad": {"texto": "¿Qué tan probable es?", "eje": "oraculo.probabilidad", "preguntar": true}}},
      {"id": "encuentro", "texto": "Encuentro (dificultad y dinámica)", "procedimiento": "mt_encuentro", "peso": 6, "patrones": ["^(nuevo|generar|genero|generame|armar|armo|armame|tirar|tiro|preparar|preparo)( un)? encuentro\\b", "^encuentro (nuevo|al azar)\\b", "^encuentro$"], "parametros": {"probabilidad": {"texto": "¿Probabilidad de que haya algo más?", "eje": "oraculo.probabilidad", "preguntar": true}}},
      {"id": "dificultad", "texto": "Dificultad de un encuentro", "procedimiento": "mt_dificultad_tirar", "peso": 6, "patrones": ["\\bdificultad del (encuentro|combate|enfrentamiento)\\b", "^(tirar |tiro )?(la )?dificultad$"]},
      {"id": "dinamica", "texto": "Dinámica del encuentro", "procedimiento": "mt_dinamica_tirar", "peso": 6, "patrones": ["\\bdinamica del (encuentro|combate|enfrentamiento)\\b", "^(tirar |tiro )?(la )?dinamica$"]}
    ],
    "fichas": "oraculo.probabilidad",
    "sugerencias": [
      { "lista": "lugares", "patron": "\\b(?:estoy|estamos|me encuentro|nos encontramos|sigo|seguimos)\\s+en\\s+(?:(?:un|una|el|la|los|las|unos|unas)\\s+)?(?!(?:problemas|peligro|duda|guardia|silencio|camino|condiciones|contra)\\b)([a-z]+(?:\\s+(?:de|del)\\s+(?:(?:la|los|las)\\s+)?[a-z]+)?)" },
      { "lista": "lugares", "patron": "\\b(?:llego|llegamos|entro|entramos|voy|vamos|vuelvo|volvemos|subo|subimos|bajo|bajamos)\\s+(?:al\\s+|a\\s+(?:la|las|los|un|una|unos|unas)\\s+|en\\s+(?:(?:el|la|los|las|un|una)\\s+)?|hasta\\s+(?:(?:el|la|los|las|un|una)\\s+)?)([a-z]+(?:\\s+(?:de|del)\\s+(?:(?:la|los|las)\\s+)?[a-z]+)?)" },
      { "lista": "pnjs", "patron": "\\b(?:hablo|hablamos|charlo|charlamos|converso|conversamos)\\s+con\\s+(?:(?:el|la|los|las|un|una)\\s+)?(?!(?:el|ella|ellos|ellas|todos|todas|nadie|alguien|alguno|alguna|vos|usted|ustedes)\\b)([a-z]+)" }
    ],
    "atajos": [
      { "texto": "Pregunta de sí o no", "intencion": "pregunta", "descripcion": "Una pregunta de sí o no al oráculo: elegís la probabilidad en la etiqueta y se tira. Para preguntar con palabras, escribila en el cuadro de texto." },
      { "texto": "Nueva escena", "intencion": "escena", "destacado": true, "descripcion": "Empieza una escena. Si escribís qué esperás, el oráculo decide si arranca como esperabas, con una complicación, distinta o interrumpida (escribí: «escena llego al puerto»)." },
      { "texto": "Fin de escena", "intencion": "fin_escena", "destacado": true, "descripcion": "Cierra la escena actual." },
      { "texto": "Evento aleatorio", "intencion": "evento", "destacado": true, "descripcion": "Un evento al azar: de qué tipo es, a quién o qué afecta, más dos palabras." },
      {"texto": "Nuevo reloj", "intencion": "reloj_nuevo", "descripcion": "Crea un reloj: una barra de casilleros para algo que avanza de a pasos (una amenaza, un plazo, un progreso). Te pregunta el nombre, cuántos casilleros tiene y cómo avanza. Más rápido: escribí «nuevo reloj Los soldados nos alcanzan».", "grupo": "Marcadores de progreso"},
      { "texto": "Tirada de dados", "intencion": "dados", "descripcion": "Tira dados sueltos: te pide qué tirar (`1d10`, `1d7+2d4`, `1d100+10d12+30`). Más rápido: escribí una comilla y los dados en el cuadro de texto (`\"1d7+2d4+3`)." },
      { "texto": "Acción + Tema", "intencion": "acciones", "descripcion": "Dos palabras (una acción y un tema) para interpretar qué pasa o qué hace alguien." },
      { "texto": "Descripción", "intencion": "descripcion", "descripcion": "Dos palabras (aspecto y ánimo) para interpretar cómo es algo, alguien o un lugar." },
      {"texto": "Iniciar conflicto", "intencion": "conflicto_nuevo", "grupo": "Marcadores de progreso", "descripcion": "Anota un conflicto (pelea, persecución, discusión…) dentro de la escena: qué está en juego y qué tan difícil es (o la [[Dificultad]] al azar). Son dos barras, Ganar y Perder; la dificultad fija el largo de cada una (Fácil 2 contra 3 … Muy difícil 4 contra 2). También: escribí «conflicto» y qué está en juego."},
      {"texto": "Intercambio", "intencion": "intercambio", "grupo": "Marcadores de progreso", "descripcion": "Sí/no del [[oráculo]] Básico que llena casilleros del último conflicto (o del que nombres con !): un sí llena Ganar, un no llena Perder, los excepcionales de a 2. Si el d100 sale doble, hay un giro: tira en [[Giro en un conflicto]] (2d12). Sin un conflicto abierto, resuelve solo ese intercambio (no lleva la cuenta ni dice si se gana o se pierde). También: escribí «intercambio ¿llego al bote? +»."},
      {"texto": "Cerrar conflicto", "intencion": "conflicto_cerrar", "grupo": "Marcadores de progreso", "descripcion": "Cierra un conflicto sin resolverlo (ni ganado ni perdido): te da a elegir entre los que están abiertos. Dice en cuánto quedó y le saca los botones de [[Intercambio]]. También: escribí «cerrar conflicto» (o «cerrar conflicto !nombre»)."},
      {"texto": "Encuentro", "intencion": "encuentro", "grupo": "Encuentro", "descripcion": "Tira la [[Dificultad]] del encuentro y le pregunta al [[oráculo]] si hay algo más (elegís la probabilidad). Si sale que sí, tira la [[Dinámica del encuentro]]. Deja un botón para [[Iniciar conflicto]] con esa dificultad. También: escribí «encuentro» o «armo un encuentro»."},
      {"texto": "Dificultad", "intencion": "dificultad", "grupo": "Encuentro", "descripcion": "Solo la dificultad de un encuentro (d20): Muy difícil, Difícil, Moderado o Fácil. Sirve también para armar un encuentro de otro juego. La usan también [[Encuentro]] e [[Iniciar conflicto]] (al azar). También: escribí «dificultad del encuentro»."},
      {"texto": "Dinámica del encuentro", "intencion": "dinamica", "grupo": "Encuentro", "descripcion": "Solo la dinámica: algo extra que le da forma al encuentro, además de pelear (proteger a alguien, escapar, evitar daño colateral…). La usa también [[Encuentro]], si el oráculo dice que hay algo más. También: escribí «dinámica del encuentro»."}
    ]
  }
});
