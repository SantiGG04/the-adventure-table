// Paquete libre «PNJ»: crear un PNJ, conversación, nombres y palabras de personajes.
Narrador.paquete({
  "formato": 1,
  "id": "pnj",
  "nombre": "PNJ (crear un PNJ, conversación, nombres y palabras de personajes)",
  "nombre_corto": "PNJ",
  "version": "1.2.0",
  "idioma": "es",
  "licencia": "libre — contenido original del proyecto",
  "fuente": "Original del proyecto: nombres, apariencia, identidad, motivaciones y personalidad en palabras, Crear un PNJ y Conversación.",
  "requiere": [
    "basico"
  ],
  "activar_en_partidas_existentes": true,
  "tablas": {
    "pn_silabas": {
      "nombre": "Sílabas de nombres",
      "tipo": "simple",
      "dado": "d100",
      "respuesta": true,
      "grupo": "PNJ",
      "sinonimos": [
        "silabas",
        "silabas de nombres"
      ],
      "nota": "Tabla propia (no es de ningún libro). Se juntan dos o tres para inventar un nombre (PNJ, aldeas, lugares). Las que no tienen vocal (Br, Th…) reciben una al armar el nombre.",
      "lista": [
        "A",
        "E",
        "I",
        "O",
        "U",
        "Al",
        "El",
        "Il",
        "Or",
        "Ur",
        "An",
        "En",
        "In",
        "On",
        "Un",
        "Ba",
        "Be",
        "Bo",
        "Bri",
        "Ca",
        "Cor",
        "Da",
        "Del",
        "Dor",
        "Dru",
        "Fa",
        "Fel",
        "Fin",
        "Ga",
        "Gil",
        "Gor",
        "Ha",
        "Hel",
        "Ka",
        "Kel",
        "Kor",
        "La",
        "Le",
        "Li",
        "Lor",
        "Ma",
        "Mel",
        "Mir",
        "Mo",
        "Na",
        "Nel",
        "Ni",
        "Nor",
        "Pa",
        "Per",
        "Qui",
        "Ra",
        "Ren",
        "Ri",
        "Ro",
        "Sa",
        "Sel",
        "Si",
        "Sor",
        "Ta",
        "Tel",
        "Ti",
        "Tor",
        "Va",
        "Vel",
        "Vi",
        "Yo",
        "Za",
        "Zel",
        "Zu",
        "Ash",
        "Bran",
        "Cael",
        "Dain",
        "Eth",
        "Fen",
        "Grim",
        "Hal",
        "Ith",
        "Jor",
        "Lin",
        "Mar",
        "Nim",
        "Ost",
        "Quel",
        "Rag",
        "Sten",
        "Thal",
        "Us",
        "Wen",
        "Ys",
        "Br",
        "Dr",
        "Gr",
        "Kr",
        "Th",
        "Vr",
        "Sk",
        "Ion",
        "Wyn"
      ]
    },
    "pn_apariencia": {
      "nombre": "Apariencia de una persona",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "PNJ",
      "palabras": true,
      "tipo_interpretacion": "persona",
      "procedimiento": "pn_dos_palabras",
      "sinonimos": [
        "apariencia de una persona",
        "apariencia de un pnj",
        "aspecto de una persona"
      ],
      "nota": "Tabla propia (no es de ningún libro). Se tiran dos y se interpretan juntas. Sin género: sirven para cualquiera.",
      "lista": [
        "Cicatriz",
        "Pecas",
        "Canas",
        "Calvicie",
        "Barba",
        "Bigote",
        "Trenzas",
        "Rizos",
        "Melena",
        "Cabeza rapada",
        "Ojos claros",
        "Mirada fija",
        "Un ojo tapado",
        "Cejas pobladas",
        "Nariz rota",
        "Sonrisa",
        "Diente de metal",
        "Labios partidos",
        "Arrugas",
        "Piel curtida",
        "Palidez",
        "Tatuajes",
        "Pintura en la cara",
        "Marcas en la piel",
        "Lunar",
        "Quemadura",
        "Manos callosas",
        "Dedos manchados",
        "Uñas largas",
        "Falta un dedo",
        "Altura",
        "Baja estatura",
        "Corpulencia",
        "Delgadez",
        "Panza",
        "Hombros anchos",
        "Espalda encorvada",
        "Cojera",
        "Bastón",
        "Agilidad",
        "Elegancia",
        "Harapos",
        "Uniforme",
        "Remiendos",
        "Capucha",
        "Sombrero",
        "Capa",
        "Pañuelo",
        "Botas gastadas",
        "Pies descalzos",
        "Joyas",
        "Anillos",
        "Amuleto",
        "Aros",
        "Insignia",
        "Colores vivos",
        "De negro",
        "De blanco",
        "Pieles",
        "Cuero",
        "Perfume",
        "Olor a humo",
        "Olor fuerte",
        "Pulcritud",
        "Mugre",
        "Barro",
        "Manchas de tinta",
        "Hollín",
        "Sangre seca",
        "Polvo del camino",
        "Voz grave",
        "Voz suave",
        "Acento",
        "Tartamudeo",
        "Risa fácil",
        "Pocas palabras",
        "Tos",
        "Tic nervioso",
        "Gestos amplios",
        "Quietud",
        "Juventud",
        "Vejez",
        "Belleza",
        "Rasgos duros",
        "Rasgos finos",
        "Rasgos toscos",
        "Aire extranjero",
        "Se parece a alguien",
        "Mirada triste",
        "Ojos cansados",
        "Un animal",
        "Una herramienta",
        "Un libro",
        "Bolsa pesada",
        "Un instrumento",
        "Una flor",
        "Pipa",
        "Venda",
        "Una carta",
        "Una llave"
      ]
    },
    "pn_identidad": {
      "nombre": "Identidad: a qué se dedica",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "PNJ · Personajes",
      "palabras": true,
      "tipo_interpretacion": "persona",
      "procedimiento": "pn_dos_palabras",
      "sinonimos": [
        "identidad",
        "ocupacion",
        "oficio",
        "a que se dedica"
      ],
      "temas": [
        "^((?:que|cual|cuales|como|de que|sobre que|describi|describime|describir|contame)\\b.*?\\b(?:ocupacion(?:es)?|oficios?|profesion(?:es)?|identidad))\\b",
        "^((?:a|en) que se (?:dedica|dedican|ocupa|ocupan))\\b",
        "^((?:de|en) que (?:trabaja|trabajan))\\b"
      ],
      "nota": "Tabla propia (no es de ningún libro). Se tiran dos palabras y se interpretan juntas. Sin género: sirven para cualquiera.",
      "lista": [
        "Herrería",
        "Carpintería",
        "Albañilería",
        "Alfarería",
        "Tejido",
        "Sastrería",
        "Zapatería",
        "Curtiembre",
        "Panadería",
        "Carnicería",
        "Pesca",
        "Caza",
        "Pastoreo",
        "Labranza",
        "Tala",
        "Minería",
        "Cantería",
        "Molino",
        "Apicultura",
        "Viñedo",
        "Comercio",
        "Buhonería",
        "Contrabando",
        "Usura",
        "Cambio de monedas",
        "Transporte",
        "Carretería",
        "Navegación",
        "Barcas",
        "Guía",
        "Medicina",
        "Hierbas",
        "Partería",
        "Barbería",
        "Botica",
        "Embalsamar",
        "Sepultura",
        "Cuidados",
        "Mendicidad",
        "Hospicio",
        "Sacerdocio",
        "Monasterio",
        "Profecía",
        "Brujería",
        "Alquimia",
        "Astrología",
        "Adivinación",
        "Exorcismo",
        "Peregrinaje",
        "Predicación",
        "Milicia",
        "Guardia",
        "Armas a sueldo",
        "Caballería",
        "Arquería",
        "Espionaje",
        "Muerte por encargo",
        "Escolta",
        "Cárcel",
        "Ejecuciones",
        "Nobleza",
        "Corte",
        "Diplomacia",
        "Recaudación",
        "Escribanía",
        "Leyes",
        "Juzgado",
        "Mensajería",
        "Heraldía",
        "Servidumbre",
        "Música",
        "Teatro",
        "Poesía",
        "Pintura",
        "Escultura",
        "Malabares",
        "Narración",
        "Danza",
        "Juegos de azar",
        "Acrobacia",
        "Estudio",
        "Enseñanza",
        "Biblioteca",
        "Copia de libros",
        "Cartografía",
        "Astronomía",
        "Inventos",
        "Relojería",
        "Joyería",
        "Vidriería",
        "Robo",
        "Estafa",
        "Falsificación",
        "Saqueo",
        "Piratería",
        "Bandolerismo",
        "Recompensas",
        "Exilio",
        "Retiro",
        "Nada conocido"
      ]
    },
    "pn_motivaciones": {
      "nombre": "Motivaciones: qué quiere",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "PNJ · Personajes",
      "palabras": true,
      "tipo_interpretacion": "persona",
      "procedimiento": "pn_dos_palabras",
      "sinonimos": [
        "motivaciones",
        "motivacion",
        "que quiere"
      ],
      "temas": [
        "^((?:que|cual|cuales|como|de que|sobre que|describi|describime|describir|contame)\\b.*?\\b(?:motivacion(?:es)?|objetivos?|metas?|proposito))\\b",
        "^((?:que|y que) (?:quiere|quieren|busca|buscan|desea|desean|pretende|pretenden|persigue|persiguen|lo mueve|la mueve|los mueve|las mueve|lo motiva|la motiva|los motiva|las motiva))\\b"
      ],
      "nota": "Tabla propia (no es de ningún libro). Se tiran dos palabras y se interpretan juntas. Sin género: sirven para cualquiera.",
      "lista": [
        "Venganza",
        "Riqueza",
        "Poder",
        "Fama",
        "Amor",
        "Libertad",
        "Justicia",
        "Conocimiento",
        "Seguridad",
        "Supervivencia",
        "Proteger a alguien",
        "Encontrar a alguien",
        "Escapar de algo",
        "Pagar una deuda",
        "Cumplir una promesa",
        "Recuperar algo",
        "Esconder algo",
        "Probar algo",
        "Redimirse",
        "Ser perdonado",
        "Fe",
        "Deber",
        "Honor",
        "Lealtad",
        "Ambición",
        "Codicia",
        "Envidia",
        "Celos",
        "Miedo",
        "Culpa",
        "Curiosidad",
        "Aventura",
        "Aburrimiento",
        "Placer",
        "Descanso",
        "Hogar",
        "Familia",
        "Herencia",
        "Linaje",
        "Tradición",
        "Cambio",
        "Orden",
        "Caos",
        "Destrucción",
        "Creación",
        "Belleza",
        "Verdad",
        "Mentira",
        "Secreto",
        "Silencio",
        "Reconocimiento",
        "Respeto",
        "Obediencia",
        "Rebeldía",
        "Independencia",
        "Pertenencia",
        "Amistad",
        "Compañía",
        "Soledad",
        "Paz",
        "Guerra",
        "Victoria",
        "Derrota del rival",
        "Ascenso",
        "Tierra propia",
        "Título",
        "Matrimonio",
        "Hijos",
        "Salud",
        "Cura",
        "Inmortalidad",
        "Juventud",
        "Olvido",
        "Recuerdo",
        "Expiación",
        "Castigo",
        "Purificación",
        "Profecía",
        "Destino",
        "Misión",
        "Dinero rápido",
        "Comida",
        "Refugio",
        "Un objeto",
        "Un lugar",
        "Una persona",
        "Un nombre",
        "Una respuesta",
        "Una prueba",
        "Un mapa",
        "Huir del pasado",
        "Volver a casa",
        "Superar a alguien",
        "Complacer a alguien",
        "Traicionar a alguien",
        "Salvar el pueblo",
        "Romper una maldición",
        "Ganar una apuesta",
        "Ser recordado",
        "Por obligación"
      ]
    },
    "pn_personalidad": {
      "nombre": "Personalidad",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "PNJ · Personajes",
      "palabras": true,
      "tipo_interpretacion": "persona",
      "procedimiento": "pn_dos_palabras",
      "sinonimos": [
        "personalidad",
        "caracter",
        "temperamento"
      ],
      "temas": [
        "^((?:que|cual|cuales|como|de que|sobre que|describi|describime|describir|contame)\\b.*?\\b(?:personalidad(?:es)?|caracter|temperamento))\\b",
        "^(como se (?:comporta|comportan)|que tipo de personas? (?:es|son))\\b"
      ],
      "nota": "Tabla propia (no es de ningún libro). Se tiran dos palabras y se interpretan juntas. Sin género: sirven para cualquiera.",
      "lista": [
        "Orgullo",
        "Humildad",
        "Paciencia",
        "Impaciencia",
        "Valentía",
        "Cobardía",
        "Generosidad",
        "Avaricia",
        "Honestidad",
        "Astucia",
        "Lealtad",
        "Desconfianza",
        "Alegría",
        "Tristeza",
        "Calma",
        "Nervios",
        "Curiosidad",
        "Indiferencia",
        "Ternura",
        "Dureza",
        "Ambición",
        "Pereza",
        "Disciplina",
        "Desorden",
        "Prudencia",
        "Imprudencia",
        "Terquedad",
        "Docilidad",
        "Rencor",
        "Perdón",
        "Ironía",
        "Seriedad",
        "Humor",
        "Melancolía",
        "Entusiasmo",
        "Cinismo",
        "Ingenuidad",
        "Sabiduría",
        "Vanidad",
        "Modestia",
        "Cortesía",
        "Grosería",
        "Timidez",
        "Descaro",
        "Silencio",
        "Charla",
        "Secretos",
        "Franqueza",
        "Mentiras",
        "Exageración",
        "Fe",
        "Superstición",
        "Escepticismo",
        "Fanatismo",
        "Tolerancia",
        "Prejuicio",
        "Compasión",
        "Crueldad",
        "Justicia",
        "Venganza",
        "Celos",
        "Envidia",
        "Admiración",
        "Gratitud",
        "Ingratitud",
        "Miedo",
        "Ansiedad",
        "Confianza",
        "Arrogancia",
        "Inseguridad",
        "Glotonería",
        "Austeridad",
        "Lujo",
        "Limpieza",
        "Descuido",
        "Puntualidad",
        "Despiste",
        "Memoria",
        "Olvido",
        "Obsesión",
        "Aventura",
        "Rutina",
        "Ternura con animales",
        "Amor por los niños",
        "Desprecio",
        "Nobleza",
        "Picardía",
        "Coqueteo",
        "Frialdad",
        "Calidez",
        "Rarezas",
        "Manías",
        "Rituales",
        "Cábalas",
        "Coleccionismo",
        "Apuestas",
        "Bebida",
        "Canto",
        "Rezos",
        "Contradicción"
      ]
    },
    "pn_personajes": {
      "nombre": "Personajes (vacía)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "PNJ · Personajes",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "Tabla propia, todavía sin palabras: está para verla y escribirla cuando haga falta.",
      "lista": [
        "Todavía no tiene palabras: si te hace falta, se escribe."
      ]
    },
    "pn_acciones_combate": {
      "nombre": "Acciones en combate (vacía)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "PNJ · Personajes",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "Tabla propia, todavía sin palabras: está para verla y escribirla cuando haga falta.",
      "lista": [
        "Todavía no tiene palabras: si te hace falta, se escribe."
      ]
    },
    "pn_acciones": {
      "nombre": "Acciones (vacía)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "PNJ · Personajes",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "Tabla propia, todavía sin palabras: está para verla y escribirla cuando haga falta.",
      "lista": [
        "Todavía no tiene palabras: si te hace falta, se escribe."
      ]
    },
    "pn_trasfondo": {
      "nombre": "Trasfondo (vacía)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "PNJ · Personajes",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "Tabla propia, todavía sin palabras: está para verla y escribirla cuando haga falta.",
      "lista": [
        "Todavía no tiene palabras: si te hace falta, se escribe."
      ]
    },
    "pn_conversaciones": {
      "nombre": "Conversaciones (vacía)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "PNJ · Personajes",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "Tabla propia, todavía sin palabras: está para verla y escribirla cuando haga falta.",
      "lista": [
        "Todavía no tiene palabras: si te hace falta, se escribe."
      ]
    },
    "pn_descriptores": {
      "nombre": "Descriptores (vacía)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "PNJ · Personajes",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "Tabla propia, todavía sin palabras: está para verla y escribirla cuando haga falta.",
      "lista": [
        "Todavía no tiene palabras: si te hace falta, se escribe."
      ]
    },
    "pn_habilidades": {
      "nombre": "Habilidades (vacía)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "PNJ · Personajes",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "Tabla propia, todavía sin palabras: está para verla y escribirla cuando haga falta.",
      "lista": [
        "Todavía no tiene palabras: si te hace falta, se escribe."
      ]
    },
    "pn_rasgos": {
      "nombre": "Rasgos y defectos (vacía)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "PNJ · Personajes",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "Tabla propia, todavía sin palabras: está para verla y escribirla cuando haga falta.",
      "lista": [
        "Todavía no tiene palabras: si te hace falta, se escribe."
      ]
    },
    "pn_animo": {
      "nombre": "Ánimo en la conversación",
      "tipo": "cruzada",
      "dado": "d100",
      "grupo": "PNJ · Conversación",
      "sinonimos": [
        "animo del pnj",
        "humor del pnj",
        "animo en la conversacion"
      ],
      "nota": "Tabla propia (no es de ningún libro). Cómo está el PNJ en esta charla, de más cerrado (Cortante) a más abierto (Entusiasta), según su relación con tu personaje. La usa la Conversación (también para el sesgo de la acción del PNJ).",
      "ejes": [
        {
          "id": "relacion",
          "texto": "Relación",
          "de": "entrada.relacion",
          "defecto": "neutral",
          "nota": "Sin sinónimos a propósito: la relación sale de la ficha del PNJ o se elige en la etiqueta, no del texto.",
          "valores": [
            {
              "id": "aliado",
              "texto": "Aliado",
              "sinonimos": []
            },
            {
              "id": "amistoso",
              "texto": "Amistoso",
              "sinonimos": []
            },
            {
              "id": "neutral",
              "texto": "Neutral",
              "sinonimos": []
            },
            {
              "id": "desconfiado",
              "texto": "Desconfiado",
              "sinonimos": []
            },
            {
              "id": "enemigo",
              "texto": "Enemigo",
              "sinonimos": []
            }
          ]
        }
      ],
      "resultados": [
        {
          "id": "cortante",
          "texto": "Cortante",
          "rangos": {
            "aliado": "1",
            "amistoso": "1",
            "neutral": "1-3",
            "desconfiado": "1-10",
            "enemigo": "1-19"
          }
        },
        {
          "id": "impaciente",
          "texto": "Impaciente",
          "rangos": {
            "aliado": "2",
            "amistoso": "2-3",
            "neutral": "4-9",
            "desconfiado": "11-25",
            "enemigo": "20-42"
          }
        },
        {
          "id": "reticente",
          "texto": "Reticente",
          "rangos": {
            "aliado": "3",
            "amistoso": "4-6",
            "neutral": "10-19",
            "desconfiado": "26-48",
            "enemigo": "43-68"
          }
        },
        {
          "id": "distante",
          "texto": "Distante",
          "rangos": {
            "aliado": "4-5",
            "amistoso": "7-12",
            "neutral": "20-34",
            "desconfiado": "49-73",
            "enemigo": "69-88"
          }
        },
        {
          "id": "indiferente",
          "texto": "Indiferente",
          "rangos": {
            "aliado": "6-12",
            "amistoso": "13-27",
            "neutral": "35-66",
            "desconfiado": "74-88",
            "enemigo": "89-95"
          }
        },
        {
          "id": "amable",
          "texto": "Amable",
          "rangos": {
            "aliado": "13-32",
            "amistoso": "28-52",
            "neutral": "67-81",
            "desconfiado": "89-94",
            "enemigo": "96-97"
          }
        },
        {
          "id": "cordial",
          "texto": "Cordial",
          "rangos": {
            "aliado": "33-58",
            "amistoso": "53-75",
            "neutral": "82-91",
            "desconfiado": "95-97",
            "enemigo": "98"
          }
        },
        {
          "id": "locuaz",
          "texto": "Locuaz",
          "rangos": {
            "aliado": "59-81",
            "amistoso": "76-90",
            "neutral": "92-97",
            "desconfiado": "98-99",
            "enemigo": "99"
          }
        },
        {
          "id": "entusiasta",
          "texto": "Entusiasta",
          "rangos": {
            "aliado": "82-100",
            "amistoso": "91-100",
            "neutral": "98-100",
            "desconfiado": "100",
            "enemigo": "100"
          }
        }
      ]
    },
    "pn_planteo": {
      "nombre": "Qué trae a la charla",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "PNJ · Conversación",
      "tipo_interpretacion": "conversacion",
      "sinonimos": [
        "que trae a la charla"
      ],
      "nota": "Tabla propia (no es de ningún libro). Una palabra de lo que el PNJ pone sobre la mesa. Agrupadas de a diez: 1-10 hostil; 11-20 desafiante; 21-30 calculadora; 31-40 temerosa; 41-50 evasiva; 51-60 curiosa; 61-70 amistosa; 71-80 urgente; 81-90 solemne; 91-100 melancólica.",
      "lista": [
        "Amenaza",
        "Ultimátum",
        "Acusación",
        "Exigencia",
        "Venganza",
        "Rencor",
        "Provocación",
        "Humillación",
        "Ofensa",
        "Traición",
        "Orgullo",
        "Duelo",
        "Reto",
        "Hazaña",
        "Fuerza",
        "Valor",
        "Bravata",
        "Premio",
        "Revancha",
        "Competencia",
        "Ganancia",
        "Precio",
        "Ventaja",
        "Condición",
        "Socio",
        "Riesgo",
        "Contrato",
        "Intercambio",
        "Soborno",
        "Oferta",
        "Peligro",
        "Huida",
        "Escondite",
        "Protección",
        "Perseguidor",
        "Pesadilla",
        "Aviso",
        "Presagio",
        "Encierro",
        "Testigo",
        "Excusa",
        "Silencio",
        "Mentira",
        "Coartada",
        "Pretexto",
        "Media verdad",
        "Encubrimiento",
        "Contradicción",
        "Pista falsa",
        "Malentendido",
        "Pregunta",
        "Rumor",
        "Novedad",
        "Origen",
        "Costumbre",
        "Misterio",
        "Extranjero",
        "Sospecha",
        "Hallazgo",
        "Destino",
        "Consejo",
        "Favor",
        "Invitación",
        "Regalo",
        "Elogio",
        "Confidencia",
        "Ayuda",
        "Reencuentro",
        "Hospitalidad",
        "Recomendación",
        "Urgencia",
        "Plazo",
        "Mensaje",
        "Encargo",
        "Emergencia",
        "Pedido",
        "Partida",
        "Persecución",
        "Remedio",
        "Búsqueda",
        "Juramento",
        "Deber",
        "Mandato",
        "Tradición",
        "Linaje",
        "Rito",
        "Sacrificio",
        "Ceremonia",
        "Ancestros",
        "Pacto",
        "Juventud",
        "Pérdida",
        "Hogar",
        "Recuerdo",
        "Decadencia",
        "Ausente",
        "Arrepentimiento",
        "Nostalgia",
        "Exilio",
        "Regreso"
      ]
    },
    "pn_tema": {
      "nombre": "De qué quiere hablar",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "PNJ · Conversación",
      "tipo_interpretacion": "conversacion",
      "sinonimos": [
        "tema de la conversacion",
        "de que quiere hablar",
        "foco del pnj"
      ],
      "nota": "Tabla propia (no es de ningún libro). El tema de la charla. En la Conversación, si el d100 sale doble (11, 22… 99, 100) el PNJ además hace algo (Acción del PNJ durante la conversación).",
      "lista": [
        "Tu personaje",
        "Tus compañeros",
        "La familia",
        "Un amigo",
        "Un rival",
        "Un amor",
        "Los vecinos",
        "Un desaparecido",
        "Los forasteros",
        "Un muerto",
        "Un traidor",
        "La autoridad",
        "Los soldados",
        "Los comerciantes",
        "La religión",
        "Los poderosos",
        "Los pobres",
        "Un maestro",
        "Un heredero",
        "Un prisionero",
        "El camino",
        "La ciudad",
        "La frontera",
        "El campo",
        "Lo salvaje",
        "Tierras lejanas",
        "Un lugar prohibido",
        "Un lugar sagrado",
        "Un refugio",
        "Su casa",
        "Un lugar olvidado",
        "Un viaje",
        "Dinero",
        "Armas",
        "Un documento",
        "Un objeto valioso",
        "Algo perdido",
        "Algo robado",
        "Algo mágico",
        "Provisiones",
        "Un animal",
        "Un saber antiguo",
        "La salud",
        "Mercancías",
        "Una deuda",
        "Un crimen",
        "Una fiesta",
        "Una boda",
        "Un funeral",
        "Una enfermedad",
        "La guerra",
        "Los impuestos",
        "Una ley",
        "Un juicio",
        "Un negocio",
        "Una apuesta",
        "Una herencia",
        "Una pelea",
        "Un robo",
        "Una promesa",
        "Un castigo",
        "Una elección",
        "Un nacimiento",
        "Un trabajo",
        "Un accidente",
        "Una alianza",
        "Una disputa",
        "Una catástrofe",
        "Un plan",
        "Una visita",
        "El clima",
        "La cosecha",
        "Los dioses",
        "La magia",
        "Una profecía",
        "Una leyenda",
        "Un sueño",
        "El pasado",
        "El futuro",
        "La muerte",
        "El miedo",
        "La justicia",
        "La libertad",
        "El honor",
        "La fama",
        "Un secreto",
        "Un chisme",
        "Una señal",
        "Los monstruos",
        "La ambición",
        "La fe",
        "La riqueza",
        "El hambre",
        "El orden",
        "La lealtad",
        "El perdón",
        "La paz",
        "La suerte",
        "La verdad",
        "Lo desconocido"
      ]
    },
    "pn_conv_accion": {
      "nombre": "Acción del PNJ durante la conversación (2d12)",
      "tipo": "cruzada",
      "dado": "2d12",
      "grupo": "PNJ · Conversación",
      "sinonimos": [
        "accion del pnj",
        "accion del pnj en la conversacion"
      ],
      "nota": "Tabla propia (no sale de ningún libro). Se tira 2d12 (salen sobre todo los valores del medio) y el resultado se corre con el sesgo: ánimo de la charla (−4 a +4) + relación con el PJ (−2 a +2), de −6 (todo negativo) a +6 (todo positivo). El sesgo se suma a la tirada: los números altos son acciones a favor del PJ y los bajos, en su contra. La usa la Conversación cuando el tema sale doble.",
      "detalle": "ajustada {tirada + celda[0]}",
      "ejes": [
        {
          "id": "sesgo",
          "texto": "Sesgo",
          "defecto": "0",
          "valores": [
            -6,
            -5,
            -4,
            -3,
            -2,
            -1,
            0,
            1,
            2,
            3,
            4,
            5,
            6
          ]
        }
      ],
      "resultados": [
        {
          "id": "1",
          "texto": "Se pone en tu contra: amenaza, ataca, llama a la guardia o a los suyos",
          "si": "tirada + celda[0] <= 5"
        },
        {
          "id": "2",
          "texto": "Te engaña o te tiende una trampa: te manda a un lugar o a alguien que te perjudica",
          "si": "tirada + celda[0] <= 7"
        },
        {
          "id": "3",
          "texto": "Pone una condición o un precio para seguir hablando",
          "si": "tirada + celda[0] <= 9"
        },
        {
          "id": "4",
          "texto": "Te propone un trato que le conviene más que a vos",
          "si": "tirada + celda[0] <= 11"
        },
        {
          "id": "5",
          "texto": "Muestra que sabe algo de vos o de tu grupo que no esperabas",
          "si": "tirada + celda[0] <= 12"
        },
        {
          "id": "6",
          "texto": "Se le escapa algo que no quería decir: una contradicción, un nombre, un miedo",
          "si": "tirada + celda[0] <= 13"
        },
        {
          "id": "7",
          "texto": "Alguien o algo interrumpe la charla: llega una persona, un mensaje o una noticia",
          "si": "tirada + celda[0] <= 14"
        },
        {
          "id": "8",
          "texto": "Te pide ayuda con un problema suyo, y ofrece algo a cambio",
          "si": "tirada + celda[0] <= 16"
        },
        {
          "id": "9",
          "texto": "Te da algo útil: un objeto, una llave, una carta de presentación, un contacto",
          "si": "tirada + celda[0] <= 18"
        },
        {
          "id": "10",
          "texto": "Te revela algo valioso que no le preguntaste: un secreto, un nombre, un camino",
          "si": "tirada + celda[0] <= 20"
        },
        {
          "id": "11",
          "texto": "Se juega por vos: se ofrece a acompañarte, esconderte o hablar en tu favor ante alguien"
        }
      ],
      "celdas": {
        "-6": [
          -6
        ],
        "-5": [
          -5
        ],
        "-4": [
          -4
        ],
        "-3": [
          -3
        ],
        "-2": [
          -2
        ],
        "-1": [
          -1
        ],
        "0": [
          0
        ],
        "1": [
          1
        ],
        "2": [
          2
        ],
        "3": [
          3
        ],
        "4": [
          4
        ],
        "5": [
          5
        ],
        "6": [
          6
        ]
      }
    },
    "mt_pnj_genero": {
      "nombre": "Género de un PNJ",
      "tipo": "simple",
      "dado": "d100",
      "respuesta": true,
      "grupo": "PNJ",
      "sinonimos": [
        "genero del pnj",
        "genero"
      ],
      "nota": "Tabla propia. La usa «Crear un PNJ».",
      "entradas": [
        {
          "rango": "1-50",
          "id": "hombre",
          "texto": "Hombre",
          "datos": {}
        },
        {
          "rango": "51-100",
          "id": "mujer",
          "texto": "Mujer",
          "datos": {}
        }
      ]
    },
    "mt_pnj_edad": {
      "nombre": "Edad de un PNJ",
      "tipo": "simple",
      "dado": "d100",
      "respuesta": true,
      "grupo": "PNJ",
      "sinonimos": [
        "edad del pnj",
        "edad"
      ],
      "nota": "Tabla propia: más jóvenes y adultos que niños y ancianos. La usa «Crear un PNJ».",
      "entradas": [
        {
          "rango": "1-8",
          "id": "nino",
          "texto": "Niño",
          "datos": {}
        },
        {
          "rango": "9-35",
          "id": "joven",
          "texto": "Joven",
          "datos": {}
        },
        {
          "rango": "36-70",
          "id": "adulto",
          "texto": "Adulto",
          "datos": {}
        },
        {
          "rango": "71-90",
          "id": "maduro",
          "texto": "Maduro",
          "datos": {}
        },
        {
          "rango": "91-100",
          "id": "anciano",
          "texto": "Anciano",
          "datos": {}
        }
      ]
    }
  },
  "procedimientos": {
    "pn_dos_palabras": {
      "nombre": "Dos palabras de una tabla",
      "descripcion": "Tira dos veces en la tabla pedida (ej. Apariencia de una persona; la segunda no repite la primera) y las muestra juntas, para interpretarlas.",
      "pasos": [
        {
          "tirar": "{tabla}",
          "guardar": "a"
        },
        {
          "tirar": "{tabla}",
          "guardar": "b",
          "repetir_si": "b.texto == a.texto"
        },
        {
          "decir": "pn.dos"
        },
        {
          "devolver": {
            "texto": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "pn_vacia": {
      "nombre": "Tabla vacía",
      "descripcion": "Lo que hace una tabla que todavía no tiene palabras: avisa, sin tirar nada.",
      "pasos": [
        {
          "decir": "pn.vacia"
        }
      ]
    },
    "pn_conversacion": {
      "nombre": "Conversación con un PNJ",
      "descripcion": "Cómo encara un PNJ la charla: su ánimo (según la relación con tu personaje), una palabra de lo que trae a la charla y de qué quiere hablar. 1 de cada 10 (d10), el tema tiene que ver con algo de tu partida (un PNJ, un lugar o un hilo). Si el d100 del tema sale doble, el PNJ además hace algo (Acción del PNJ durante la conversación, con el sesgo del ánimo y la relación).",
      "sinonimos": [
        "conversacion",
        "conversacion con un pnj",
        "conversacion con accion"
      ],
      "pasos": [
        {
          "fijar": "nombre",
          "valor": "entrada.pnj || ultimo.pnjs"
        },
        {
          "buscar": "pnjs",
          "nombre": "{nombre}",
          "guardar": "pnj"
        },
        {
          "fijar": "pj",
          "valor": "null"
        },
        {
          "si": "!vacio(entrada.pj)",
          "entonces": [
            {
              "buscar": "pjs",
              "nombre": "{entrada.pj}",
              "guardar": "pj"
            }
          ]
        },
        {
          "si": "!pj && cantidad(estado.pjs) == 1",
          "entonces": [
            {
              "fijar": "pj",
              "valor": "estado.pjs[0]"
            }
          ]
        },
        {
          "si": "!pj && pnj && vacio(entrada.relacion) && cantidad(estado.pjs) > 1",
          "entonces": [
            {
              "preguntar": "pn.con_que_pj",
              "opciones_de": "estado.pjs",
              "guardar": "pj_id"
            },
            {
              "buscar": "pjs",
              "id": "pj_id",
              "guardar": "pj"
            }
          ]
        },
        {
          "fijar": "rel",
          "valor": "entrada.relacion || (pnj && pj ? pnj.campos.relaciones[pj.id] : '') || 'neutral'"
        },
        {
          "fijar": "rel",
          "valor": "rel == 'amado' ? 'aliado' : rel == 'pacifico' ? 'amistoso' : (rel == 'hostil' || rel == 'odiado') ? 'enemigo' : rel"
        },
        {
          "si": "vacio(nombre)",
          "entonces": [
            {
              "decir": "pn.sin_pnj",
              "tipo": "ayuda"
            }
          ],
          "sino": [
            {
              "si": "!pnj",
              "entonces": [
                {
                  "si": "vacio(entrada.relacion)",
                  "entonces": [
                    {
                      "decir": "pn.pnj_sin_anotar",
                      "tipo": "ayuda"
                    }
                  ]
                },
                {
                  "sugerir": "pnjs",
                  "nombre": "{nombre}"
                }
              ]
            }
          ]
        },
        {
          "si": "pj && cantidad(estado.pjs) > 1",
          "entonces": [
            {
              "decir": "pn.con_pj",
              "tipo": "mecanico"
            }
          ]
        },
        {
          "tirar": "pn_animo",
          "ejes": {
            "relacion": "rel"
          },
          "guardar": "a"
        },
        {
          "tirar": "pn_planteo",
          "guardar": "p"
        },
        {
          "tirar": "pn_tema",
          "guardar": "t"
        },
        {
          "decir": "pn.conversacion"
        },
        {
          "dado": "d10",
          "guardar": "k",
          "texto": "¿El tema tiene que ver con algo de tu partida? (con 1)"
        },
        {
          "si": "k == 1",
          "entonces": [
            {
              "fijar": "quien",
              "valor": "''"
            },
            {
              "dado": "d3",
              "guardar": "cual",
              "texto": "1 un PNJ, 2 un lugar, 3 un hilo"
            },
            {
              "si": "cual == 1",
              "entonces": [
                {
                  "elegir": "pnjs",
                  "guardar": "quien",
                  "filtro": "!pnj || el.id != pnj.id"
                }
              ]
            },
            {
              "si": "cual == 2",
              "entonces": [
                {
                  "elegir": "lugares",
                  "guardar": "quien",
                  "filtro": "el.campos.tipo != 'casilla' || !vacio(el.campos.principal)"
                }
              ]
            },
            {
              "si": "cual == 3",
              "entonces": [
                {
                  "elegir": "hilos",
                  "guardar": "quien",
                  "filtro": "el.campos.subtipo == 'hilo'",
                  "texto": "Hilos"
                }
              ]
            },
            {
              "si": "quien",
              "entonces": [
                {
                  "decir": "pn.tema_partida"
                }
              ],
              "sino": [
                {
                  "decir": "pn.lista_vacia",
                  "tipo": "ayuda"
                }
              ]
            }
          ]
        },
        {
          "si": "t.tirada % 11 == 0 || t.tirada == 100",
          "entonces": [
            {
              "fijar": "sa",
              "valor": "a.id == 'cortante' ? -4 : a.id == 'impaciente' ? -3 : a.id == 'reticente' ? -2 : a.id == 'distante' ? -1 : a.id == 'amable' ? 1 : a.id == 'cordial' ? 2 : a.id == 'locuaz' ? 3 : a.id == 'entusiasta' ? 4 : 0"
            },
            {
              "fijar": "sr",
              "valor": "rel == 'aliado' ? 2 : rel == 'amistoso' ? 1 : rel == 'desconfiado' ? -1 : rel == 'enemigo' ? -2 : 0"
            },
            {
              "fijar": "sesgo",
              "valor": "max(-6, min(6, sa + sr))"
            },
            {
              "tirar": "pn_conv_accion",
              "ejes": {
                "sesgo": "sesgo"
              },
              "guardar": "acc"
            },
            {
              "decir": "pn.conv_accion"
            }
          ]
        }
      ]
    },
    "pn_crear_pnj": {
      "nombre": "Crear un PNJ (sin género ni edad)",
      "descripcion": "Un PNJ al azar con tablas del paquete PNJ: aspecto (dos de Apariencia de una persona), a qué se dedica (dos de Identidad), personalidad (dos) y qué quiere (dos de Motivaciones), y un nombre sugerido con dos Sílabas de nombres. Sugiere anotarlo en la lista de PNJs. Llamado desde otro procedimiento (con `dentro`), no sugiere: devuelve desc y nombre, y antepone `previo` (ej. género y edad, de Mis tablas).",
      "sinonimos": [
        "crear pnj",
        "generar pnj",
        "pnj al azar"
      ],
      "pasos": [
        {
          "tirar": "pn_apariencia",
          "guardar": "ap1"
        },
        {
          "tirar": "pn_apariencia",
          "guardar": "ap2",
          "repetir_si": "ap2.texto == ap1.texto"
        },
        {
          "tirar": "pn_identidad",
          "guardar": "id1"
        },
        {
          "tirar": "pn_identidad",
          "guardar": "id2",
          "repetir_si": "id2.texto == id1.texto"
        },
        {
          "tirar": "pn_personalidad",
          "guardar": "pe1"
        },
        {
          "tirar": "pn_personalidad",
          "guardar": "pe2",
          "repetir_si": "pe2.texto == pe1.texto"
        },
        {
          "tirar": "pn_motivaciones",
          "guardar": "mo1"
        },
        {
          "tirar": "pn_motivaciones",
          "guardar": "mo2",
          "repetir_si": "mo2.texto == mo1.texto"
        },
        {
          "fijar": "desc",
          "valor": "(previo ? previo + ' ' : '') + 'Aspecto: ' + minuscula(ap1.texto) + ' / ' + minuscula(ap2.texto) + '. A qué se dedica: ' + minuscula(id1.texto) + ' / ' + minuscula(id2.texto) + '. Personalidad: ' + minuscula(pe1.texto) + ' / ' + minuscula(pe2.texto) + '. Qué quiere: ' + minuscula(mo1.texto) + ' / ' + minuscula(mo2.texto) + '.'"
        },
        {
          "decir": "pn.pnj_generado"
        },
        {
          "tirar": "pn_silabas",
          "guardar": "nb1",
          "silencioso": true
        },
        {
          "tirar": "pn_silabas",
          "guardar": "nb2",
          "silencioso": true,
          "repetir_si": "!coincide(nb1.texto + nb2.texto, '[aeiouy]') || coincide(nb1.texto + nb2.texto, '[^aeiouy]{4}')"
        },
        {
          "llamar": "pn_silaba_con_vocal",
          "con": {
            "s": "minuscula(nb1.texto)",
            "antes": "''",
            "despues": "parte(minuscula(nb2.texto), 0, 1)"
          },
          "guardar": "sl1"
        },
        {
          "llamar": "pn_silaba_con_vocal",
          "con": {
            "s": "minuscula(nb2.texto)",
            "antes": "parte(sl1, -1)",
            "despues": "''"
          },
          "guardar": "sl2"
        },
        {
          "fijar": "nombre_sug",
          "valor": "mayuscula(sl1 + sl2)"
        },
        {
          "si": "!dentro",
          "entonces": [
            {
              "sugerir": "pnjs",
              "nombre": "{entrada.pnj || nombre_sug}",
              "notas": "{desc}"
            }
          ]
        },
        {
          "devolver": {
            "desc": "desc",
            "nombre": "nombre_sug"
          }
        }
      ]
    },
    "mt_generar_pnj": {
      "nombre": "Crear un PNJ (con género y edad)",
      "descripcion": "Lo que hace «Crear un PNJ»: género y edad, y después el resto con «Crear un PNJ (sin género ni edad)» (aspecto, a qué se dedica, personalidad, qué quiere y nombre sugerido). Desde la ficha de un lugar (paquete Exploración), el PNJ queda en ese lugar.",
      "sinonimos": [
        "crear pnj completo",
        "pnj completo"
      ],
      "pasos": [
        {
          "tirar": "mt_pnj_genero",
          "guardar": "gen"
        },
        {
          "tirar": "mt_pnj_edad",
          "guardar": "ed"
        },
        {
          "llamar": "pn_crear_pnj",
          "con": {
            "dentro": "true",
            "previo": "gen.texto + ', ' + minuscula(ed.texto) + '.'"
          },
          "guardar": "r"
        },
        {
          "fijar": "donde",
          "valor": "entrada.ficha_lista == 'lugares' ? entrada.ficha_id : ''"
        },
        {
          "sugerir": "pnjs",
          "nombre": "{entrada.pnj || r.nombre}",
          "notas": "{r.desc}",
          "campos": {
            "lugar": "donde"
          }
        }
      ]
    },
    "pn_silaba_con_vocal": {
      "nombre": "Sílaba de un nombre, con vocal si le falta",
      "descripcion": "Lo usan los nombres al azar armados con Sílabas de nombres. Una sílaba sin vocal (Pr, Kr, Th, Z…) seguida de consonante recibe una vocal al azar: después de la primera letra (Pr → Par, Per…), o al final si es una sola letra o termina en h (Z → Za, Th → Tha). Al final del nombre cambian si van después de consonante (Ahg + z → Ahgza) o si son de dos letras sin h (Ee + kr → Eekar); después de vocal quedan (Leeth, Ash). Recibe s (la sílaba, en minúsculas), antes y despues (la letra vecina, o '').",
      "pasos": [
        {
          "si": "!coincide(s, '[aeiouy]') && (coincide(despues, '^[^aeiouy]$') || (despues == '' && antes != '' && (coincide(antes, '^[^aeiouy]$') || (s.length == 2 && parte(s, 1) != 'h'))))",
          "entonces": [
            {
              "dado": "1d5",
              "guardar": "v",
              "silencioso": true
            },
            {
              "fijar": "vc",
              "valor": "parte('aeiou', v - 1, v)"
            },
            {
              "fijar": "s",
              "valor": "s.length == 1 || parte(s, 1) == 'h' ? s + vc : parte(s, 0, 1) + vc + parte(s, 1)"
            }
          ]
        },
        {
          "devolver": "s"
        }
      ]
    }
  },
  "textos": {
    "pn.dos": [
      "{a.texto} / {b.texto}"
    ],
    "pn.vacia": [
      "Esta tabla todavía no tiene palabras: si te hace falta, se escribe."
    ],
    "pn.conversacion": [
      "{mayuscula(nombre || 'El PNJ')} está {minuscula(a.texto)}. Trae a la charla «{minuscula(p.texto)}» y quiere hablar de «{minuscula(t.texto)}»."
    ],
    "pn.tema_partida": [
      "El tema tiene que ver con {quien.nombre}."
    ],
    "pn.lista_vacia": [
      "Tocaba que el tema tuviera que ver con algo de tu partida, pero esa lista está vacía."
    ],
    "pn.conv_accion": [
      "Doble en el tema ({t.tirada}): además de hablar, hace algo. Sesgo {sesgo > 0 ? '+' + sesgo : sesgo} (ánimo {minuscula(a.texto)}, relación {minuscula(a.ejes.relacion)}). {acc.texto}."
    ],
    "pn.sin_pnj": [
      "No reconocí a qué PNJ le hablás (se usa la relación neutral). Escribí su nombre con @ (ej. @Brakk) o elegilo en la etiqueta de arriba."
    ],
    "pn.con_que_pj": [
      "¿Con qué PJ habla {nombre}? (para saber su relación)"
    ],
    "pn.con_pj": [
      "Relación de {nombre} con {pj.nombre}: {rel}."
    ],
    "pn.pnj_sin_anotar": [
      "{nombre} no está en la lista de PNJs: se usa la relación neutral."
    ],
    "pn.pnj_generado": [
      "{desc}"
    ]
  },
  "estado": {
    "listas": {
      "pnjs": {
        "acciones": [
          {
            "texto": "A qué se dedica",
            "procedimiento": "pn_identidad",
            "como": "pnj",
            "si": "el.campos.tipo != 'faccion' && el.campos.tipo != 'criatura'",
            "descripcion": "Dos palabras de «Identidad: a qué se dedica» para este personaje, para interpretarlas juntas."
          },
          {
            "texto": "Qué quiere",
            "procedimiento": "pn_motivaciones",
            "como": "pnj",
            "si": "el.campos.tipo != 'faccion' && el.campos.tipo != 'criatura'",
            "descripcion": "Dos palabras de «Motivaciones: qué quiere» para este personaje, para interpretarlas juntas."
          },
          {
            "texto": "Personalidad",
            "procedimiento": "pn_personalidad",
            "como": "pnj",
            "si": "el.campos.tipo != 'faccion' && el.campos.tipo != 'criatura'",
            "descripcion": "Dos palabras de «Personalidad» para este personaje, para interpretarlas juntas."
          }
        ]
      }
    }
  },
  "interprete": {
    "atajos": [
      {
        "texto": "Conversación",
        "intencion": "conversacion",
        "grupo": "PNJ",
        "descripcion": "Cómo encara un PNJ la charla: su ánimo (según la relación con tu personaje), lo que trae a la charla y de qué quiere hablar. Con dobles en el tema, además hace algo."
      },
      {
        "texto": "Crear un PNJ",
        "intencion": "generar_pnj",
        "grupo": "PNJ",
        "descripcion": "Un PNJ al azar: [[Género de un PNJ]], [[Edad de un PNJ]] y dos palabras de cada una: aspecto ([[Apariencia de una persona]]), a qué se dedica ([[Identidad: a qué se dedica]]), [[Personalidad]] y qué quiere ([[Motivaciones: qué quiere]]), con un nombre sugerido. Sugiere anotarlo en la lista de PNJs."
      },
      {
        "texto": "Palabras de personajes",
        "intencion": "elemento",
        "solo_grupo": "PNJ · Personajes",
        "descripcion": "A qué se dedica, qué quiere, personalidad (y las vacías: acciones, trasfondo, conversaciones, descriptores, habilidades, rasgos y defectos). Elegís la tabla en la etiqueta. Necesita el paquete «Palabras por tema»."
      }
    ],
    "intenciones": [
      {
        "id": "conversacion",
        "texto": "Conversación con un PNJ",
        "procedimiento": "pn_conversacion",
        "peso": 4,
        "patrones": [
          "^(hablo|hablamos|charlo|charlamos|converso|conversamos|saludo|saludamos)\\b",
          "^(le|les) (hablo|hablamos)\\b",
          "^(que|y que) (me|nos|te) (dice|dicen|cuenta|cuentan|responde|responden|contesta|contestan)\\b",
          "^conversacion\\b"
        ],
        "parametros": {
          "pnj": {
            "texto": "PNJ",
            "mencion": "@",
            "sin_marca": true,
            "ultimo": true,
            "editable": true,
            "vacio": "Sin PNJ"
          },
          "pj": {
            "texto": "PJ",
            "mencion": "%",
            "editable": true,
            "vacio": "El único (o se pregunta)"
          },
          "relacion": {
            "texto": "Relación",
            "eje": "pn_animo.relacion",
            "vacio": "Relación guardada"
          }
        }
      },
      {
        "id": "generar_pnj",
        "texto": "Crear un PNJ",
        "procedimiento": "mt_generar_pnj",
        "peso": 6,
        "patrones": [
          "^(genera|generar|genero|generame|crea|crear|creo|creame|inventa|inventar|invento|inventame|nuevo|nueva)( un| una)? pnj\\b",
          "\\bpnj al azar\\b",
          "^((un|otro) )?(personaje nuevo|nuevo personaje)\\b"
        ],
        "parametros": {
          "pnj": {
            "texto": "Nombre",
            "mencion": "@"
          }
        }
      }
    ]
  },
  "ayuda": {
    "guia": {
      "titulo": "PNJ: crear y conversar",
      "intro": "Sirve para inventar un PNJ y para saber **cómo encara una charla**: de qué ánimo está, qué trae y de qué quiere hablar. Lo que sale son palabras para que las interpretes.",
      "secciones": [
        {
          "titulo": "Conversación",
          "texto": "Nombrá al PNJ con `@` y decí que hablás con él. The Adventure Table tira su **ánimo** (depende de la **relación** con tu personaje, que se elige en su ficha), una palabra de **lo que trae a la charla**, y **de qué quiere hablar**. A veces el tema tiene que ver con algo de tu partida, y si el dado del tema sale doble el PNJ además **hace algo**.",
          "ejemplos": [
            "Hablo con @Brakk",
            "¿Qué me dice el tabernero?"
          ]
        },
        {
          "titulo": "Crear un PNJ",
          "texto": "**Crear un PNJ** arma uno al azar (género, edad, aspecto, a qué se dedica, personalidad, qué quiere y un nombre sugerido) y sugiere anotarlo en la lista de PNJs con un clic. Las mismas tablas están como botones en la ficha de cada PNJ.",
          "ejemplos": [
            "Crear un PNJ"
          ]
        }
      ]
    }
  }
});
