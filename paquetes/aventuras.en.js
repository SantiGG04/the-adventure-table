// Versión en inglés de aventuras.js: los mismos ids y la misma estructura, con otros textos. Si cambia uno, cambia el otro.
Narrador.paquete({
  "formato": 1,
  "id": "aventuras-en",
  "nombre": "Adventures (plot twists)",
  "nombre_corto": "Adventures",
  "version": "1.0.0",
  "idioma": "en",
  "licencia": "free — original content of the project",
  "fuente": "Original to the project. Each twist is a word from “Plot twists” and one from “Tone of the adventure” (Words by topic); 1 in 20 is a Meta, which moves the story.",
  "requiere": ["basico-en", "palabras-en", "pnj-en"],
  "ayuda": {
    "guia": {
      "titulo": "Adventures: plot twists",
      "intro": "Builds the skeleton of an adventure with a **Plot twist**: several **twists** in a row. It doesn't tell the story: it gives you starting points that you then develop as you play.",
      "secciones": [
        {"titulo": "Plot twist", "texto": "Rolls **5 twists** (the number can be changed in **Options**). Each one is a word from **Plot twists** and one from **Tone of the adventure**, to interpret together, and it is offered as a **Thread** to write down (with whatever name you like).\n\nOne in 20 is a **Meta**: instead of adding a matter, it moves the story (someone leaves, comes back or shows another side, two matters turn out to be the same, one becomes urgent, the story changes setting…). It works just as well for starting an adventure: if your lists hold a person, a thread or a place that fits, below it says “It has to do with:” and picks one at random; if not, it is offered as a Thread.", "ejemplos": ["New adventure", "Plot twist"]},
        {"titulo": "Twist", "texto": "Rolls just one.", "ejemplos": ["One twist", "Another twist"]},
        {"titulo": "How to use it", "texto": "You don't have to resolve them all at once. Take them as ideas for the next scenes and cross out the threads as they close. For someone new, use **Create an NPC**."}
      ]
    }
  },
  "opciones": {
    "av_cantidad": {"texto": "Adventures: how many twists “Plot twist” rolls", "tipo": "numero", "valor": 5, "nota": "From 1 to 20."}
  },
  "tablas": {
    "av_tipo": {
      "nombre": "Twist: words or Meta?",
      "tipo": "simple",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Adventures",
      "nota": "The project's own table. On a 1, the twist is a Meta (it moves the story); otherwise, a word from Plot twists and one from Tone of the adventure.",
      "entradas": [
        {"rango": "1", "id": "meta", "texto": "Meta"},
        {"rango": "2-20", "id": "palabras", "texto": "Twist and tone"}
      ]
    },
    "av_meta": {
      "nombre": "Meta",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "Adventures",
      "nota": "The project's own table. Instead of adding a matter, it moves the story: who is in it, what carries weight, how matters are related. Every result works just as well at the start of an adventure as in a game under way. If it speaks of someone, a matter or a place and your lists hold something that fits, below it says “It has to do with:” and picks one at random (in a run of twists without threads, among the earlier twists of that run). If not, it is offered as a Thread.",
      "entradas": [
        {"rango": "1-5", "id": "sale", "texto": "Someone who mattered leaves the story: they go away, fall or vanish.", "datos": {"elige": "pnj"}},
        {"rango": "6-10", "id": "vuelve", "texto": "Someone who had been left behind returns.", "datos": {"elige": "pnj_tachado"}},
        {"rango": "11-15", "id": "pierde_peso", "texto": "Someone loses their hold: what comes next no longer passes through their hands.", "datos": {"elige": "pnj"}},
        {"rango": "16-20", "id": "gana_peso", "texto": "Someone gains weight: what comes next revolves around them.", "datos": {"elige": "pnj"}},
        {"rango": "21-25", "id": "nuevo", "texto": "Someone new enters the story.", "datos": {"elige": "nuevo"}},
        {"rango": "26-30", "id": "otra_cara", "texto": "Someone shows another face: their part in the story changes.", "datos": {"elige": "pnj"}},
        {"rango": "31-35", "id": "relacion", "texto": "Someone's relationship with your character is turned upside down.", "datos": {"elige": "pnj"}},
        {"rango": "36-40", "id": "unidos", "texto": "Two people who had nothing in common are bound together by what happens.", "datos": {"elige": "dos_pnjs"}},
        {"rango": "41-45", "id": "necesita", "texto": "Someone needs your character.", "datos": {"elige": "pnj"}},
        {"rango": "46-50", "id": "juntan", "texto": "Two matters that seemed separate turn out to be one.", "datos": {"elige": "dos_hilos"}},
        {"rango": "51-55", "id": "parte", "texto": "A matter splits into two fronts.", "datos": {"elige": "hilo"}},
        {"rango": "56-60", "id": "urgente", "texto": "A matter becomes urgent: a deadline appears.", "datos": {"elige": "hilo"}},
        {"rango": "61-65", "id": "enfria", "texto": "A matter cools down: for now it can wait.", "datos": {"elige": "hilo"}},
        {"rango": "66-70", "id": "fondo", "texto": "A matter changes at heart: what was sought is no longer what counts.", "datos": {"elige": "hilo"}},
        {"rango": "71-75", "id": "persigue", "texto": "Someone else is after the same thing.", "datos": {"elige": "hilo"}},
        {"rango": "76-80", "id": "sin_ti", "texto": "A matter is settled without your character and leaves consequences.", "datos": {"elige": "hilo"}},
        {"rango": "81-85", "id": "reabre", "texto": "A matter that seemed closed opens up again.", "datos": {"elige": "hilo_tachado"}},
        {"rango": "86-90", "id": "atado", "texto": "A matter becomes tied to one person: it is their business now.", "datos": {"elige": "hilo_pnj"}},
        {"rango": "91-95", "id": "crece", "texto": "The stakes grow: the matter now touches many more people.", "datos": {"elige": "hilo"}},
        {"rango": "96-100", "id": "escenario", "texto": "The story changes setting: what follows happens somewhere else.", "datos": {"elige": "lugar"}}
      ]
    }
  },
  "procedimientos": {
    "av_giro": {
      "nombre": "Plot twist",
      "descripcion": "Several twists in a row (option av_cantidad, 5 by default). In `previos` it keeps the numbers of the word twists that already came up (two digits each, e.g. “0103”) and in `npal` how many there are, so that a Meta can name them.",
      "sinonimos": ["plot twist", "new adventure"],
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
      "nombre": "Single twist",
      "sinonimos": ["one twist", "another twist"],
      "pasos": [
        {"llamar": "av_un_giro", "con": {"n": "0", "previos": "''", "npal": "0"}}
      ]
    },
    "av_un_giro": {
      "nombre": "One twist (words or Meta)",
      "descripcion": "A d20: on a 1, Meta (Meta table, with what it picks from your lists or from the run of twists); otherwise, a word from Plot twists and one from Tone of the adventure, offered as a Thread. Receives `n` (its number in the run; 0 if it is a single one), `previos` and `npal` (the earlier word twists of the same roll). Returns whether it was a word twist.",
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
          {"sugerir": "hilos", "nombre": "{nombre}", "notas": "Twist: {nombre}."}
        ]},
        {"devolver": "tp.id != 'meta'"}
      ]
    },
    "av_meta_aplicar": {
      "nombre": "Meta twist",
      "descripcion": "Rolls on Meta. According to `datos.elige` of the result, it picks from your lists at random which person, matter or place it touches and says so in “It has to do with:” (in a run without threads, the matters come from the earlier word twists: `previos`, `npal`). If it picked nothing, the Meta is offered as a Thread. “nuevo” rolls Create an NPC; “parte” also offers the new thread. Receives `num` (the prefix “2. ” in a run).",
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
          {"elegir": "pnjs", "tachados": true, "filtro": "el.cerrado", "texto": "NPCs crossed out", "guardar": "p1", "si_vacia": [
            {"elegir": "pnjs", "guardar": "p1"}
          ]}
        ]},
        {"si": "elige == 'dos_pnjs' && p1", "entonces": [
          {"elegir": "pnjs", "filtro": "el.id != p1.id", "guardar": "p2"},
          {"fijar": "persona", "valor": "p2 ? p1.nombre + ' and ' + p2.nombre : p1.nombre"}
        ]},
        {"si": "(elige == 'pnj' || elige == 'pnj_tachado' || elige == 'hilo_pnj') && p1", "entonces": [
          {"fijar": "persona", "valor": "p1.nombre"}
        ]},
        {"si": "elige == 'hilo' || elige == 'dos_hilos' || elige == 'hilo_pnj'", "entonces": [
          {"elegir": "hilos", "filtro": "el.campos.subtipo == 'hilo'", "texto": "Threads", "guardar": "h1"}
        ]},
        {"si": "elige == 'hilo_tachado'", "entonces": [
          {"elegir": "hilos", "tachados": true, "filtro": "el.cerrado && el.campos.subtipo == 'hilo'", "texto": "Threads crossed out", "guardar": "h1", "si_vacia": [
            {"elegir": "hilos", "filtro": "el.campos.subtipo == 'hilo'", "texto": "Threads", "guardar": "h1"}
          ]}
        ]},
        {"si": "elige == 'dos_hilos' && h1", "entonces": [
          {"elegir": "hilos", "filtro": "el.campos.subtipo == 'hilo' && el.id != h1.id", "texto": "Threads", "guardar": "h2"},
          {"si": "h2", "entonces": [{"fijar": "asunto", "valor": "h1.nombre + ' and ' + h2.nombre"}]}
        ]},
        {"si": "elige == 'dos_hilos' && !asunto && npal >= 2", "entonces": [
          {"dado": "1d{npal}", "texto": "Earlier twists of this roll", "guardar": "a"},
          {"dado": "1d{npal}", "texto": "Earlier twists of this roll", "guardar": "b", "repetir_si": "b == a"},
          {"fijar": "x", "valor": "numero(parte(previos, (min(a, b) - 1) * 2, min(a, b) * 2))"},
          {"fijar": "y", "valor": "numero(parte(previos, (max(a, b) - 1) * 2, max(a, b) * 2))"},
          {"fijar": "asunto", "valor": "'twists ' + x + ' and ' + y + ' of this roll'"}
        ]},
        {"si": "(elige == 'hilo' || elige == 'hilo_tachado' || elige == 'hilo_pnj' || elige == 'dos_hilos') && !asunto && h1", "entonces": [
          {"fijar": "asunto", "valor": "h1.nombre"}
        ]},
        {"si": "(elige == 'hilo' || elige == 'hilo_tachado' || elige == 'hilo_pnj') && !asunto && npal >= 1", "entonces": [
          {"dado": "1d{npal}", "texto": "Earlier twists of this roll", "guardar": "a"},
          {"fijar": "x", "valor": "numero(parte(previos, (a - 1) * 2, a * 2))"},
          {"fijar": "asunto", "valor": "'twist ' + x + ' of this roll'"}
        ]},
        {"si": "elige == 'lugar'", "entonces": [
          {"elegir": "lugares", "filtro": "el.campos.tipo != 'casilla' || !vacio(el.campos.principal)", "guardar": "l1"},
          {"si": "l1", "entonces": [{"fijar": "lugar", "valor": "l1.nombre"}]}
        ]},
        {"fijar": "tvc", "valor": "asunto && persona ? asunto + ' and ' + persona : asunto || persona || lugar"},
        {"decir": "av.meta"},
        {"si": "tvc", "entonces": [{"decir": "av.tiene_que_ver"}]},
        {"si": "!tvc && elige != 'nuevo'", "entonces": [
          {"sugerir": "hilos", "nombre": "{antes(antes(meta.texto, ':'), '.')}", "notas": "Twist (Meta): {meta.texto}"}
        ]},
        {"si": "meta.id == 'parte' && h1", "entonces": [
          {"sugerir": "hilos", "notas": "Splits off from “{h1.nombre}” (Meta twist)."}
        ]},
        {"si": "meta.id == 'parte' && !h1 && x", "entonces": [
          {"sugerir": "hilos", "notas": "Another front of twist {x} of this roll (Meta twist)."}
        ]},
        {"si": "elige == 'nuevo'", "entonces": [
          {"llamar": "pn_crear_pnj"}
        ]}
      ]
    }
  },
  "textos": {
    "av.giro": ["Plot twist: {cantidad} twist{cantidad == 1 ? '' : 's'}"],
    "av.un_giro": ["{num}{nombre}"],
    "av.meta": ["{num}Meta: {meta.texto}"],
    "av.tiene_que_ver": ["It has to do with: {tvc}."],
    "av.sugerencia": ["Below you can write down each twist as a Thread (with whatever name you like) or discard it."]
  },
  "interprete": {
    "intenciones": [
      {"id": "av_giro", "texto": "Plot twist (5 twists)", "procedimiento": "av_giro", "peso": 6,
        "patrones": ["^(?:(?:start|begin) )?(?:a |the )?(?:new adventure|adventure structure|structure of the adventure)\\b", "^(?:(?:an?|another|new) )?plot twist\\b", "^(?:i )?roll (?:an?|another|the) plot twist\\b"]},
      {"id": "av_plot_point", "texto": "One twist", "procedimiento": "av_plot_point", "peso": 6,
        "patrones": ["^(?:(?:an?|one|another) )?twist$", "^(?:i )?roll (?:an?|one|another) twist$"]}
    ],
    "atajos": [
      {"texto": "Plot twist (5 twists)", "intencion": "av_giro", "descripcion": "Several twists in a row: each one a word from [[Plot twists]] and one from [[Tone of the adventure]], to write down as a Thread; 1 in 20 is a [[Meta]], which moves the story. There are 5 by default; the number can be changed in Options."},
      {"texto": "Twist", "intencion": "av_plot_point", "descripcion": "A single twist: a word from [[Plot twists]] and one from [[Tone of the adventure]] (or, 1 time in 20, a [[Meta]])."}
    ]
  }
});
