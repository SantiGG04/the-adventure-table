// Paquete libre «Aventuras»: giros de la trama en palabras y Meta.
Narrador.paquete({
  "formato": 1,
  "id": "aventuras",
  "nombre": "Aventuras (giros de la trama)",
  "nombre_corto": "Aventuras",
  "version": "1.0.0",
  "idioma": "es",
  "licencia": "libre — contenido original del proyecto",
  "fuente": "Original del proyecto. Los giros son una palabra de «Giros de la trama» y una de «Tono de la aventura» (Palabras por tema); 1 de cada 20 es un Meta, que mueve la historia.",
  "requiere": ["basico", "palabras", "pnj"],
  "activar_en_partidas_existentes": true,
  "ayuda": {
    "guia": {
      "titulo": "Aventuras: giros de la trama",
      "intro": "Arma el esqueleto de una aventura con un **Giro de la trama**: varios **giros** seguidos. No cuenta la historia: te da puntos de partida que después desarrollás jugando.",
      "secciones": [
        {"titulo": "Giro de la trama", "texto": "Tira **5 giros** (la cantidad se cambia en **Opciones**). Cada uno es una palabra de **Giros de la trama** y una de **Tono de la aventura**, para interpretarlas juntas, y se propone anotarlo como **Hilo** (con el nombre que quieras).\n\nUno de cada 20 es un **Meta**: en vez de sumar un asunto, mueve la historia (alguien sale, vuelve o muestra otra cara, dos asuntos resultan ser el mismo, uno se vuelve urgente, la historia cambia de escenario…). Sirve igual para empezar una aventura: si en tus listas hay alguien, un hilo o un lugar que sirva, abajo dice «Tiene que ver con:» y lo elige al azar; si no, se propone como Hilo.", "ejemplos": ["Nueva aventura", "Giro de la trama"]},
        {"titulo": "Giro", "texto": "Tira uno solo.", "ejemplos": ["Un giro", "Otro giro"]},
        {"titulo": "Cómo usarlo", "texto": "No hace falta resolverlos todos de golpe. Tomalos como ideas para las próximas escenas y tachá los hilos a medida que se cierran. Para alguien nuevo, usá **Crear un PNJ**."}
      ]
    }
  },
  "opciones": {
    "av_cantidad": {"texto": "Aventuras: cuántos giros tira «Giro de la trama»", "tipo": "numero", "valor": 5, "nota": "De 1 a 20."}
  },
  "tablas": {
    "av_tipo": {
      "nombre": "Giro: ¿palabras o Meta?",
      "tipo": "simple",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Aventuras",
      "nota": "Tabla propia. Con 1, el giro es un Meta (mueve la historia); si no, una palabra de Giros de la trama y una de Tono de la aventura.",
      "entradas": [
        {"rango": "1", "id": "meta", "texto": "Meta"},
        {"rango": "2-20", "id": "palabras", "texto": "Giro y tono"}
      ]
    },
    "av_meta": {
      "nombre": "Meta",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "Aventuras",
      "nota": "Tabla propia. En vez de sumar un asunto, mueve la historia: quién está, qué pesa, cómo se relacionan los asuntos. Cada resultado sirve igual al empezar una aventura que en una partida en marcha. Si habla de alguien, de un asunto o de un lugar y en tus listas hay algo que sirva, debajo dice «Tiene que ver con:» y lo elige al azar (en un giro sin hilos, entre los giros anteriores de ese giro). Si no, se propone como Hilo.",
      "entradas": [
        {"rango": "1-5", "id": "sale", "texto": "Alguien que importaba sale de la historia: se va, cae o desaparece.", "datos": {"elige": "pnj"}},
        {"rango": "6-10", "id": "vuelve", "texto": "Alguien que había quedado atrás vuelve.", "datos": {"elige": "pnj_tachado"}},
        {"rango": "11-15", "id": "pierde_peso", "texto": "Alguien pierde peso: lo que viene ya no pasa por sus manos.", "datos": {"elige": "pnj"}},
        {"rango": "16-20", "id": "gana_peso", "texto": "Alguien gana peso: lo que viene gira a su alrededor.", "datos": {"elige": "pnj"}},
        {"rango": "21-25", "id": "nuevo", "texto": "Alguien nuevo entra en la historia.", "datos": {"elige": "nuevo"}},
        {"rango": "26-30", "id": "otra_cara", "texto": "Alguien muestra otra cara: su papel en la historia cambia.", "datos": {"elige": "pnj"}},
        {"rango": "31-35", "id": "relacion", "texto": "La relación de alguien con tu personaje da un vuelco.", "datos": {"elige": "pnj"}},
        {"rango": "36-40", "id": "unidos", "texto": "Dos personas que no tenían nada que ver quedan unidas por lo que pasa.", "datos": {"elige": "dos_pnjs"}},
        {"rango": "41-45", "id": "necesita", "texto": "Alguien necesita a tu personaje.", "datos": {"elige": "pnj"}},
        {"rango": "46-50", "id": "juntan", "texto": "Dos asuntos que parecían distintos resultan ser el mismo.", "datos": {"elige": "dos_hilos"}},
        {"rango": "51-55", "id": "parte", "texto": "Un asunto se parte en dos frentes.", "datos": {"elige": "hilo"}},
        {"rango": "56-60", "id": "urgente", "texto": "Un asunto se vuelve urgente: aparece un plazo.", "datos": {"elige": "hilo"}},
        {"rango": "61-65", "id": "enfria", "texto": "Un asunto se enfría: por ahora puede esperar.", "datos": {"elige": "hilo"}},
        {"rango": "66-70", "id": "fondo", "texto": "Un asunto cambia de fondo: lo que se buscaba ya no es lo que importa.", "datos": {"elige": "hilo"}},
        {"rango": "71-75", "id": "persigue", "texto": "Alguien más persigue el mismo asunto.", "datos": {"elige": "hilo"}},
        {"rango": "76-80", "id": "sin_ti", "texto": "Un asunto se resuelve sin tu personaje y deja consecuencias.", "datos": {"elige": "hilo"}},
        {"rango": "81-85", "id": "reabre", "texto": "Un asunto que parecía cerrado se reabre.", "datos": {"elige": "hilo_tachado"}},
        {"rango": "86-90", "id": "atado", "texto": "Un asunto queda atado a una persona: es cosa suya.", "datos": {"elige": "hilo_pnj"}},
        {"rango": "91-95", "id": "crece", "texto": "Lo que está en juego crece: el asunto ahora importa a mucha más gente.", "datos": {"elige": "hilo"}},
        {"rango": "96-100", "id": "escenario", "texto": "La historia cambia de escenario: lo que sigue pasa en otro lugar.", "datos": {"elige": "lugar"}}
      ]
    }
  },
  "procedimientos": {
    "av_giro": {
      "nombre": "Giro de la trama",
      "descripcion": "Varios giros seguidos (opción av_cantidad, 5 por defecto). Lleva en `previos` los números de los giros de palabras que ya salieron (dos cifras cada uno, ej. «0103») y en `npal` cuántos son, para que un Meta pueda nombrarlos.",
      "sinonimos": ["giro de la trama", "nueva aventura"],
      "pasos": [
        {"fijar": "cantidad", "valor": "max(1, min(20, numero(opciones.av_cantidad) || 5))"},
        {"fijar": "previos", "valor": "''"},
        {"fijar": "npal", "valor": "0"},
        {"decir": "av.giro", "tipo": "titulo"},
        {"repetir": "cantidad", "pasos": [
          {"llamar": "av_un_giro", "con": {"n": "vuelta", "previos": "previos", "npal": "npal"}, "guardar": "fue_palabras"},
          {"si": "fue_palabras", "entonces": [
            {"fijar": "previos", "valor": "previos + (vuelta < 10 ? '0' : '') + vuelta"},
            {"fijar": "npal", "valor": "npal + 1"}
          ]}
        ]},
        {"decir": "av.sugerencia", "tipo": "ayuda"}
      ]
    },
    "av_plot_point": {
      "nombre": "Giro suelto",
      "sinonimos": ["un giro", "otro giro"],
      "pasos": [
        {"llamar": "av_un_giro", "con": {"n": "0", "previos": "''", "npal": "0"}}
      ]
    },
    "av_un_giro": {
      "nombre": "Un giro (palabras o Meta)",
      "descripcion": "Un d20: con 1, Meta (tabla Meta, con lo que elige de tus listas o del giro); si no, una palabra de Giros de la trama y una de Tono de la aventura, que se proponen como Hilo. Recibe `n` (el número en el giro; 0 si es suelto), `previos` y `npal` (los giros de palabras anteriores de la misma tirada). Devuelve si fue de palabras.",
      "pasos": [
        {"fijar": "num", "valor": "n > 0 ? n + '. ' : ''"},
        {"tirar": "av_tipo", "guardar": "tp"},
        {"si": "tp.id == 'meta'", "entonces": [
          {"llamar": "av_meta_aplicar", "con": {"num": "num", "previos": "previos", "npal": "npal"}}
        ], "sino": [
          {"tirar": "pt_giros", "guardar": "g"},
          {"tirar": "pt_tono", "guardar": "t", "tipo_interpretacion": "gancho", "repetir_si": "t.texto == g.texto"},
          {"fijar": "nombre", "valor": "g.texto + ' · ' + t.texto"},
          {"decir": "av.un_giro"},
          {"sugerir": "hilos", "nombre": "{nombre}", "notas": "Giro: {nombre}."}
        ]},
        {"devolver": "tp.id != 'meta'"}
      ]
    },
    "av_meta_aplicar": {
      "nombre": "Giro Meta",
      "descripcion": "Tira en Meta. Según `datos.elige` del resultado, elige al azar de tus listas a quién, qué asunto o qué lugar toca y lo dice en «Tiene que ver con:» (en un giro sin hilos, los asuntos salen de los giros de palabras anteriores: `previos`, `npal`). Si no eligió nada, el Meta se propone como Hilo. «nuevo» tira Crear un PNJ; «parte» propone además el hilo nuevo. Recibe `num` (el prefijo «2. » en un giro).",
      "pasos": [
        {"tirar": "av_meta", "guardar": "meta"},
        {"fijar": "elige", "valor": "meta.datos.elige"},
        {"fijar": "persona", "valor": "''"},
        {"fijar": "asunto", "valor": "''"},
        {"fijar": "lugar", "valor": "''"},
        {"fijar": "x", "valor": "0"},
        {"si": "elige == 'pnj' || elige == 'dos_pnjs' || elige == 'hilo_pnj'", "entonces": [
          {"elegir": "pnjs", "guardar": "p1"}
        ]},
        {"si": "elige == 'pnj_tachado'", "entonces": [
          {"elegir": "pnjs", "tachados": true, "filtro": "el.cerrado", "texto": "PNJs tachados", "guardar": "p1", "si_vacia": [
            {"elegir": "pnjs", "guardar": "p1"}
          ]}
        ]},
        {"si": "elige == 'dos_pnjs' && p1", "entonces": [
          {"elegir": "pnjs", "filtro": "el.id != p1.id", "guardar": "p2"},
          {"fijar": "persona", "valor": "p2 ? p1.nombre + ' y ' + p2.nombre : p1.nombre"}
        ]},
        {"si": "(elige == 'pnj' || elige == 'pnj_tachado' || elige == 'hilo_pnj') && p1", "entonces": [
          {"fijar": "persona", "valor": "p1.nombre"}
        ]},
        {"si": "elige == 'hilo' || elige == 'dos_hilos' || elige == 'hilo_pnj'", "entonces": [
          {"elegir": "hilos", "filtro": "el.campos.subtipo == 'hilo'", "texto": "Hilos", "guardar": "h1"}
        ]},
        {"si": "elige == 'hilo_tachado'", "entonces": [
          {"elegir": "hilos", "tachados": true, "filtro": "el.cerrado && el.campos.subtipo == 'hilo'", "texto": "Hilos tachados", "guardar": "h1", "si_vacia": [
            {"elegir": "hilos", "filtro": "el.campos.subtipo == 'hilo'", "texto": "Hilos", "guardar": "h1"}
          ]}
        ]},
        {"si": "elige == 'dos_hilos' && h1", "entonces": [
          {"elegir": "hilos", "filtro": "el.campos.subtipo == 'hilo' && el.id != h1.id", "texto": "Hilos", "guardar": "h2"},
          {"si": "h2", "entonces": [{"fijar": "asunto", "valor": "h1.nombre + ' y ' + h2.nombre"}]}
        ]},
        {"si": "elige == 'dos_hilos' && !asunto && npal >= 2", "entonces": [
          {"dado": "1d{npal}", "texto": "Giros anteriores de esta tirada", "guardar": "a"},
          {"dado": "1d{npal}", "texto": "Giros anteriores de esta tirada", "guardar": "b", "repetir_si": "b == a"},
          {"fijar": "x", "valor": "numero(parte(previos, (min(a, b) - 1) * 2, min(a, b) * 2))"},
          {"fijar": "y", "valor": "numero(parte(previos, (max(a, b) - 1) * 2, max(a, b) * 2))"},
          {"fijar": "asunto", "valor": "'el ' + x + ' y el ' + y + ' de este giro'"}
        ]},
        {"si": "(elige == 'hilo' || elige == 'hilo_tachado' || elige == 'hilo_pnj' || elige == 'dos_hilos') && !asunto && h1", "entonces": [
          {"fijar": "asunto", "valor": "h1.nombre"}
        ]},
        {"si": "(elige == 'hilo' || elige == 'hilo_tachado' || elige == 'hilo_pnj') && !asunto && npal >= 1", "entonces": [
          {"dado": "1d{npal}", "texto": "Giros anteriores de esta tirada", "guardar": "a"},
          {"fijar": "x", "valor": "numero(parte(previos, (a - 1) * 2, a * 2))"},
          {"fijar": "asunto", "valor": "'el ' + x + ' de este giro'"}
        ]},
        {"si": "elige == 'lugar'", "entonces": [
          {"elegir": "lugares", "filtro": "el.campos.tipo != 'casilla' || !vacio(el.campos.principal)", "guardar": "l1"},
          {"si": "l1", "entonces": [{"fijar": "lugar", "valor": "l1.nombre"}]}
        ]},
        {"fijar": "tvc", "valor": "asunto && persona ? asunto + ' y ' + persona : asunto || persona || lugar"},
        {"decir": "av.meta"},
        {"si": "tvc", "entonces": [{"decir": "av.tiene_que_ver"}]},
        {"si": "!tvc && elige != 'nuevo'", "entonces": [
          {"sugerir": "hilos", "nombre": "{antes(antes(meta.texto, ':'), '.')}", "notas": "Giro (Meta): {meta.texto}"}
        ]},
        {"si": "meta.id == 'parte' && h1", "entonces": [
          {"sugerir": "hilos", "notas": "Se desprende de «{h1.nombre}» (giro Meta)."}
        ]},
        {"si": "meta.id == 'parte' && !h1 && x", "entonces": [
          {"sugerir": "hilos", "notas": "Otro frente del giro {x} de esta tirada (giro Meta)."}
        ]},
        {"si": "elige == 'nuevo'", "entonces": [
          {"llamar": "pn_crear_pnj"}
        ]}
      ]
    }
  },
  "textos": {
    "av.giro": ["Giro de la trama: {cantidad} giro{cantidad == 1 ? '' : 's'}"],
    "av.un_giro": ["{num}{nombre}"],
    "av.meta": ["{num}Meta: {meta.texto}"],
    "av.tiene_que_ver": ["Tiene que ver con: {tvc}."],
    "av.sugerencia": ["Abajo podés anotar cada giro como Hilo (con el nombre que quieras) o descartarlo."]
  },
  "interprete": {
    "intenciones": [
      {"id": "av_giro", "texto": "Giro de la trama (5 giros)", "procedimiento": "av_giro", "peso": 6,
        "patrones": ["^(nueva aventura|aventura nueva|empezar (una )?aventura|estructura de (la )?aventura)\\b", "^((un|otro|nuevo) )?giro de la trama\\b", "^(tira|tirar|tiro|tirame) (un |otro )?giro de la trama\\b"]},
      {"id": "av_plot_point", "texto": "Un giro", "procedimiento": "av_plot_point", "peso": 6,
        "patrones": ["^((un|otro) )?giro$", "^(tira|tirar|tiro|tirame) (un |otro )?giro$"]}
    ],
    "atajos": [
      {"texto": "Giro de la trama (5 giros)", "intencion": "av_giro", "descripcion": "Varios giros seguidos: cada uno, una palabra de [[Giros de la trama]] y una de [[Tono de la aventura]], para anotarlo como Hilo; 1 de cada 20 es un [[Meta]], que mueve la historia. Son 5 por defecto; la cantidad se cambia en Opciones."},
      {"texto": "Giro", "intencion": "av_plot_point", "descripcion": "Un solo giro: una palabra de [[Giros de la trama]] y una de [[Tono de la aventura]] (o, 1 de cada 20, un [[Meta]])."}
    ]
  }
});
