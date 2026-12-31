// Paquete libre «Exploración»: mapa, viaje, mazmorras y asentamientos.
Narrador.paquete({
  "formato": 1,
  "id": "exploracion",
  "nombre": "Exploración (mapa, viaje, mazmorras y asentamientos)",
  "nombre_corto": "Exploración",
  "version": "2.0.0",
  "idioma": "es",
  "licencia": "libre — contenido original del proyecto",
  "fuente": "Original del proyecto: terreno, clima, viaje, mazmorras, asentamientos y tabernas, con el mapa, la lista Lugares y sus botones.",
  "requiere": [
    "basico",
    "palabras",
    "pnj"
  ],
  "activar_en_partidas_existentes": true,
  "opciones": {
    "xp_interes": {
      "texto": "Lugares de interés al explorar (en dos palabras de Lugares)",
      "tipo": "si_no",
      "valor": false,
      "nota": "Apagado: Explorar y el generador de mapas no los dan (se vuelve a tirar). No toca los que ya están anotados."
    },
    "xp_guaridas": {
      "texto": "Guaridas al explorar",
      "tipo": "si_no",
      "valor": false,
      "nota": "Apagado: Explorar y el generador de mapas no las dan (se vuelve a tirar). No toca las que ya están anotadas."
    },
    "vj_prob_evento": {
      "texto": "Probabilidad sugerida de que pase algo al entrar en una casilla",
      "tipo": "eleccion",
      "valor": "muy_improbable",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Casi imposible"
        },
        {
          "id": "muy_improbable",
          "texto": "Muy improbable"
        },
        {
          "id": "improbable",
          "texto": "Improbable"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Probable"
        },
        {
          "id": "muy_probable",
          "texto": "Muy probable"
        },
        {
          "id": "casi_seguro",
          "texto": "Casi seguro"
        }
      ],
      "nota": "Al entrar en una casilla, antes de ver el resultado elegís la probabilidad de «¿Pasa algo?» (viene esta, ya elegida; también podés no hacer esa tirada) y apretás «Tirar»: ahí aparece todo junto. Si sale que sí, se tira lo que diga «Qué se tira cuando pasa algo…» (por defecto, una descripción de dos palabras). En las casillas de mar y de montañas se usan las opciones de abajo."
    },
    "vj_prob_evento_mar": {
      "texto": "Probabilidad sugerida de que pase algo al entrar en una casilla de mar",
      "tipo": "eleccion",
      "valor": "casi_imposible",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Casi imposible"
        },
        {
          "id": "muy_improbable",
          "texto": "Muy improbable"
        },
        {
          "id": "improbable",
          "texto": "Improbable"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Probable"
        },
        {
          "id": "muy_probable",
          "texto": "Muy probable"
        },
        {
          "id": "casi_seguro",
          "texto": "Casi seguro"
        }
      ],
      "nota": "Como la general, pero para las casillas de mar (terreno o rasgo principal Mar), al entrar y en su botón «¿Pasa algo?»: en alta mar pasan menos cosas."
    },
    "vj_prob_evento_montanas": {
      "texto": "Probabilidad sugerida de que pase algo al entrar en una casilla de montañas",
      "tipo": "eleccion",
      "valor": "casi_imposible",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Casi imposible"
        },
        {
          "id": "muy_improbable",
          "texto": "Muy improbable"
        },
        {
          "id": "improbable",
          "texto": "Improbable"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Probable"
        },
        {
          "id": "muy_probable",
          "texto": "Muy probable"
        },
        {
          "id": "casi_seguro",
          "texto": "Casi seguro"
        }
      ],
      "nota": "Como la general, pero para las casillas de montañas (terreno o rasgo principal Montañas), al entrar y en su botón «¿Pasa algo?»."
    },
    "as_prob_evento": {
      "texto": "Probabilidad de un evento en un asentamiento",
      "tipo": "eleccion",
      "valor": "casi_imposible",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Casi imposible"
        },
        {
          "id": "muy_improbable",
          "texto": "Muy improbable"
        },
        {
          "id": "improbable",
          "texto": "Improbable"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Probable"
        },
        {
          "id": "muy_probable",
          "texto": "Muy probable"
        },
        {
          "id": "casi_seguro",
          "texto": "Casi seguro"
        }
      ],
      "nota": "«¿Pasa algo?» le pregunta al oráculo si pasa algo con esta probabilidad (por defecto Casi imposible; subila en una ciudad grande). Si sale que sí, se tira lo que diga «Qué se tira cuando pasa algo…»."
    },
    "ex_estacion": {
      "texto": "Estación del año (para el clima)",
      "tipo": "eleccion",
      "valor": "verano",
      "valores": [
        {
          "id": "verano",
          "texto": "Verano"
        },
        {
          "id": "otono",
          "texto": "Otoño"
        },
        {
          "id": "invierno",
          "texto": "Invierno"
        },
        {
          "id": "primavera",
          "texto": "Primavera"
        }
      ]
    },
    "ex_densidad": {
      "texto": "Densidad de población de la zona (para los encuentros de viaje)",
      "tipo": "eleccion",
      "valor": "media",
      "valores": [
        {
          "id": "baja",
          "texto": "Baja (2 tiradas por jornada)"
        },
        {
          "id": "media",
          "texto": "Media (4 tiradas)"
        },
        {
          "id": "alta",
          "texto": "Alta (6 tiradas)"
        }
      ],
      "nota": "Cuántas veces se tira por encuentros en un día de viaje (1d100 cada vez; con 25 o menos pasa algo) y la chance de cruzar un asentamiento sin marcar: 5 % (baja), 10 % (media) o 20 % (alta)."
    },
    "ex_encuentro": {
      "texto": "Qué se tira cuando pasa algo en el camino, en la mazmorra o en un asentamiento",
      "tipo": "procedimiento",
      "valor": "ex_pasa_algo",
      "nota": "No hay tablas de encuentros (serían de un juego en particular). Por defecto, solo una descripción (Aspecto + Ánimo del paquete Básico); para algo más fuerte, elegí «bas_evento» (evento aleatorio completo: Tipo, Acción y Tema)."
    },
    "mz_prob_evento": {
      "texto": "Probabilidad de que pase algo en la mazmorra",
      "tipo": "eleccion",
      "valor": "probable",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Casi imposible"
        },
        {
          "id": "muy_improbable",
          "texto": "Muy improbable"
        },
        {
          "id": "improbable",
          "texto": "Improbable"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Probable"
        },
        {
          "id": "muy_probable",
          "texto": "Muy probable"
        },
        {
          "id": "casi_seguro",
          "texto": "Casi seguro"
        }
      ],
      "nota": "La que viene elegida en el botón «¿Pasa algo?» de la mazmorra, para cuando pasás un rato adentro (al entrar en una sala o un pasillo se usan las de abajo). Si sale que sí, se tira lo que diga «Qué se tira cuando pasa algo…». Subila o bajala según qué tan activa esté la mazmorra."
    },
    "mz_prob_sala": {
      "texto": "Probabilidad sugerida de que pase algo al entrar en una sala",
      "tipo": "eleccion",
      "valor": "improbable",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Casi imposible"
        },
        {
          "id": "muy_improbable",
          "texto": "Muy improbable"
        },
        {
          "id": "improbable",
          "texto": "Improbable"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Probable"
        },
        {
          "id": "muy_probable",
          "texto": "Muy probable"
        },
        {
          "id": "casi_seguro",
          "texto": "Casi seguro"
        }
      ],
      "nota": "Al entrar en una sala (Sala, Tras una puerta, Escaleras o una salida del plano), antes de ver el resultado elegís la probabilidad de «¿Pasa algo?» (viene esta, ya elegida; cambiala si hace falta: una mazmorra habitada, si hiciste ruido…; también podés no hacer esa tirada) y apretás «Tirar»: ahí aparece todo junto. Si sale que sí, se tira lo que diga «Qué se tira cuando pasa algo…»."
    },
    "mz_prob_pasillo": {
      "texto": "Probabilidad sugerida de que pase algo al recorrer un pasillo",
      "tipo": "eleccion",
      "valor": "muy_improbable",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Casi imposible"
        },
        {
          "id": "muy_improbable",
          "texto": "Muy improbable"
        },
        {
          "id": "improbable",
          "texto": "Improbable"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Probable"
        },
        {
          "id": "muy_probable",
          "texto": "Muy probable"
        },
        {
          "id": "casi_seguro",
          "texto": "Casi seguro"
        }
      ],
      "nota": "Como la de la sala, pero al recorrer un pasillo (más baja: se pasa por muchos). Si el pasillo lleva a una sala, queda la de la sala."
    }
  },
  "tablas": {
    "xp_terreno": {
      "nombre": "Terreno de la casilla",
      "tipo": "cruzada",
      "dado": "d100",
      "respuesta": true,
      "grupo": "Exploración · Terreno salvaje",
      "procedimiento": "exp_terreno",
      "sinonimos": [
        "terreno",
        "terreno de la casilla",
        "terreno predominante",
        "explorar terreno"
      ],
      "nota": "Tabla propia (no es de ningún libro). Qué hay al cruzar una casilla (~8 km), según su terreno: entre el 46 y el 74 % de las veces nada que destaque; si no, un rasgo, y cómo es en dos palabras (ver «Cómo es cada rasgo» en el borrador). La usan Explorar, Entrar en la casilla y el generador de mapas. El dato «tipo» dice qué clase de rasgo es (río, lago, arboleda…) y no depende del nombre.",
      "ejes": [
        {
          "id": "terreno",
          "texto": "Terreno",
          "valores": [
            {
              "id": "artico",
              "texto": "Ártico",
              "sinonimos": [
                "artico",
                "artica",
                "hielo",
                "nieve",
                "tundra",
                "glaciar",
                "estepa helada"
              ]
            },
            {
              "id": "costa",
              "texto": "Costa",
              "sinonimos": [
                "costa",
                "costero",
                "costera",
                "playa",
                "acantilado",
                "litoral"
              ]
            },
            {
              "id": "desierto",
              "texto": "Desierto",
              "sinonimos": [
                "desierto",
                "arena",
                "dunas",
                "arenal"
              ]
            },
            {
              "id": "bosque",
              "texto": "Bosque / jungla",
              "sinonimos": [
                "bosque",
                "selva",
                "jungla",
                "arboleda",
                "monte",
                "floresta"
              ]
            },
            {
              "id": "pradera",
              "texto": "Pradera / llanura",
              "sinonimos": [
                "pradera",
                "llanura",
                "pastizal",
                "pampa",
                "campo",
                "estepa",
                "sabana",
                "praderas"
              ]
            },
            {
              "id": "colinas",
              "texto": "Colinas",
              "sinonimos": [
                "colina",
                "colinas",
                "loma",
                "lomas",
                "sierra",
                "sierras"
              ]
            },
            {
              "id": "montanas",
              "texto": "Montañas",
              "sinonimos": [
                "montana",
                "montanas",
                "cordillera",
                "pico",
                "picos",
                "sierra alta"
              ]
            },
            {
              "id": "pantano",
              "texto": "Pantano",
              "sinonimos": [
                "pantano",
                "pantanos",
                "cienaga",
                "humedal",
                "estero",
                "ciénaga",
                "manglar"
              ]
            }
          ]
        }
      ],
      "celdas": {
        "artico": {
          "entradas": [
            {
              "rango": "1-66",
              "texto": "Blanco parejo: nieve dura, viento y ninguna huella",
              "datos": {}
            },
            {
              "rango": "67-77",
              "texto": "Un lago congelado, con el hielo a la vista",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Lago helado",
                "tipo": "lago"
              }
            },
            {
              "rango": "78-85",
              "texto": "El hielo se abre en una quebrada azul",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Quebrada de hielo",
                "tipo": "barranco"
              }
            },
            {
              "rango": "86-90",
              "texto": "Una sierra blanca corta el paso del viento",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Sierra",
                "tipo": "montanas"
              }
            },
            {
              "rango": "91-93",
              "texto": "La nieve acumulada forma colinas",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Colinas",
                "tipo": "colinas"
              }
            },
            {
              "rango": "94-95",
              "texto": "Humo a lo lejos: un poblado de gente del frío",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Poblado",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "96-98",
              "texto": "Algo que no es nieve ni hielo: un lugar de interés",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Lugar de interés",
                "tipo": "interes"
              }
            },
            {
              "rango": "99-100",
              "texto": "Huellas que van y vienen de una guarida",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Guarida",
                "tipo": "guarida"
              }
            }
          ]
        },
        "costa": {
          "entradas": [
            {
              "rango": "1-48",
              "texto": "Orilla, viento salado y el ruido de las olas",
              "datos": {}
            },
            {
              "rango": "49-61",
              "texto": "Un peñascal donde rompen las olas",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Peñascal",
                "tipo": "afloramiento"
              }
            },
            {
              "rango": "62-71",
              "texto": "Botes en la orilla: un poblado que vive del mar",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Poblado",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "72-79",
              "texto": "Una laguna salobre, separada del mar por una franja de arena",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Lago",
                "tipo": "lago"
              }
            },
            {
              "rango": "80-86",
              "texto": "La marea entra en la tierra y la vuelve pantano",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Pantano",
                "tipo": "pantano"
              }
            },
            {
              "rango": "87-91",
              "texto": "La boca de un río, ancha y poco honda",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Río o arroyo",
                "tipo": "rio"
              }
            },
            {
              "rango": "92-97",
              "texto": "Algo que el mar dejó a la vista: un lugar de interés",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Lugar de interés",
                "tipo": "interes"
              }
            },
            {
              "rango": "98-100",
              "texto": "Restos de presas junto a las rocas: una guarida",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Guarida",
                "tipo": "guarida"
              }
            }
          ]
        },
        "desierto": {
          "entradas": [
            {
              "rango": "1-74",
              "texto": "Calor, horizonte y suelo seco",
              "datos": {}
            },
            {
              "rango": "75-83",
              "texto": "El cauce seco de un río viejo, hondo como una quebrada",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Quebrada",
                "tipo": "barranco"
              }
            },
            {
              "rango": "84-89",
              "texto": "Un peñascal gastado por el viento, con algo de sombra",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Peñascal",
                "tipo": "afloramiento"
              }
            },
            {
              "rango": "90-92",
              "texto": "Verde en medio de la nada: un oasis",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Oasis",
                "tipo": "lago"
              }
            },
            {
              "rango": "93-94",
              "texto": "Colinas de piedra desnuda",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Colinas",
                "tipo": "colinas"
              }
            },
            {
              "rango": "95",
              "texto": "Paredes de barro del color del suelo: un poblado",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Poblado",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "96-98",
              "texto": "Algo que la arena tapaba a medias: un lugar de interés",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Lugar de interés",
                "tipo": "interes"
              }
            },
            {
              "rango": "99-100",
              "texto": "Un agujero con rastros frescos: una guarida",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Guarida",
                "tipo": "guarida"
              }
            }
          ]
        },
        "bosque": {
          "entradas": [
            {
              "rango": "1-57",
              "texto": "Árboles, sombra y maleza en todas las direcciones",
              "datos": {}
            },
            {
              "rango": "58-69",
              "texto": "Los árboles se apartan y dejan un claro",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Claro",
                "tipo": "claro"
              }
            },
            {
              "rango": "70-78",
              "texto": "Se oye agua antes de verla: un arroyo entre raíces",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Río o arroyo",
                "tipo": "rio"
              }
            },
            {
              "rango": "79-83",
              "texto": "Tocones y ramas cortadas: un desmonte",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Desmonte",
                "tipo": "tala"
              }
            },
            {
              "rango": "84-87",
              "texto": "El bosque trepa por unas colinas",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Colinas",
                "tipo": "colinas"
              }
            },
            {
              "rango": "88-90",
              "texto": "El suelo se ablanda hasta volverse pantano",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Pantano",
                "tipo": "pantano"
              }
            },
            {
              "rango": "91-92",
              "texto": "Techos entre las copas: un poblado del bosque",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Poblado",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "93-95",
              "texto": "Algo que la vegetación no terminó de cubrir: un lugar de interés",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Lugar de interés",
                "tipo": "interes"
              }
            },
            {
              "rango": "96-100",
              "texto": "Ramas quebradas y olor fuerte: una guarida",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Guarida",
                "tipo": "guarida"
              }
            }
          ]
        },
        "pradera": {
          "entradas": [
            {
              "rango": "1-63",
              "texto": "Pasto alto y cielo abierto",
              "datos": {}
            },
            {
              "rango": "64-73",
              "texto": "Campos trabajados y, detrás, un poblado",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Poblado",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "74-82",
              "texto": "Un arroyo de orillas bajas que serpentea por el llano",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Río o arroyo",
                "tipo": "rio"
              }
            },
            {
              "rango": "83-89",
              "texto": "Una arboleda, la única sombra a la vista",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Arboleda",
                "tipo": "bosquecillo"
              }
            },
            {
              "rango": "90-93",
              "texto": "Una laguna poco honda, llena de aves",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Lago",
                "tipo": "lago"
              }
            },
            {
              "rango": "94-95",
              "texto": "El llano se ondula en unas colinas suaves",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Colinas",
                "tipo": "colinas"
              }
            },
            {
              "rango": "96-98",
              "texto": "Algo que se ve desde muy lejos: un lugar de interés",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Lugar de interés",
                "tipo": "interes"
              }
            },
            {
              "rango": "99-100",
              "texto": "El pasto aplastado lleva a una guarida",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Guarida",
                "tipo": "guarida"
              }
            }
          ]
        },
        "colinas": {
          "entradas": [
            {
              "rango": "1-50",
              "texto": "Subidas y bajadas, una loma detrás de otra",
              "datos": {}
            },
            {
              "rango": "51-62",
              "texto": "Una arboleda al reparo del viento, entre dos lomas",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Arboleda",
                "tipo": "bosquecillo"
              }
            },
            {
              "rango": "63-72",
              "texto": "Un arroyo que nace entre las piedras y baja saltando",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Río o arroyo",
                "tipo": "rio"
              }
            },
            {
              "rango": "73-80",
              "texto": "Corrales y casas en una ladera: un poblado",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Poblado",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "81-86",
              "texto": "La ladera se corta de golpe en una quebrada",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Quebrada",
                "tipo": "barranco"
              }
            },
            {
              "rango": "87-90",
              "texto": "Una loma coronada por un peñascal",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Peñascal",
                "tipo": "afloramiento"
              }
            },
            {
              "rango": "91-96",
              "texto": "Algo en la loma más alta: un lugar de interés",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Lugar de interés",
                "tipo": "interes"
              }
            },
            {
              "rango": "97-100",
              "texto": "Una boca oscura en la ladera: una guarida",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Guarida",
                "tipo": "guarida"
              }
            }
          ]
        },
        "montanas": {
          "entradas": [
            {
              "rango": "1-46",
              "texto": "Cuestas de piedra suelta y aire frío",
              "datos": {}
            },
            {
              "rango": "47-62",
              "texto": "El camino bordea una quebrada profunda",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Quebrada",
                "tipo": "barranco"
              }
            },
            {
              "rango": "63-74",
              "texto": "Un peñascal caído desde lo alto cubre la ladera",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Peñascal",
                "tipo": "afloramiento"
              }
            },
            {
              "rango": "75-82",
              "texto": "Un arroyo de deshielo, rápido y helado",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Río o arroyo",
                "tipo": "rio"
              }
            },
            {
              "rango": "83-86",
              "texto": "Un lago quieto, encerrado entre paredes de roca",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Lago",
                "tipo": "lago"
              }
            },
            {
              "rango": "87-88",
              "texto": "Terrazas y muros de piedra: un poblado de altura",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Poblado",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "89-93",
              "texto": "Algo tallado o levantado en la roca: un lugar de interés",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Lugar de interés",
                "tipo": "interes"
              }
            },
            {
              "rango": "94-100",
              "texto": "Huesos al pie de una cueva: una guarida",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Guarida",
                "tipo": "guarida"
              }
            }
          ]
        },
        "pantano": {
          "entradas": [
            {
              "rango": "1-54",
              "texto": "Agua hasta los tobillos, niebla baja e insectos",
              "datos": {}
            },
            {
              "rango": "55-68",
              "texto": "El agua se junta en una laguna oscura",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Lago",
                "tipo": "lago"
              }
            },
            {
              "rango": "69-79",
              "texto": "Una arboleda de troncos torcidos sobre raíces altas",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Arboleda",
                "tipo": "bosquecillo"
              }
            },
            {
              "rango": "80-85",
              "texto": "Una corriente lenta abre un río entre los juncos",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Río o arroyo",
                "tipo": "rio"
              }
            },
            {
              "rango": "86-88",
              "texto": "Un claro de suelo firme y seco",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Claro",
                "tipo": "claro"
              }
            },
            {
              "rango": "89-90",
              "texto": "Casas sobre pilotes: un poblado",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Poblado",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "91-94",
              "texto": "Algo medio hundido en el barro: un lugar de interés",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Lugar de interés",
                "tipo": "interes"
              }
            },
            {
              "rango": "95-100",
              "texto": "Burbujas y restos flotando: una guarida",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Guarida",
                "tipo": "guarida"
              }
            }
          ]
        }
      }
    },
    "xp_mz_tipo": {
      "nombre": "Tipo de mazmorra",
      "tipo": "simple",
      "dado": "d6",
      "respuesta": true,
      "grupo": "Exploración · Mazmorra",
      "sinonimos": [
        "tipo de mazmorra"
      ],
      "nota": "Tabla propia (no es de ningún libro). El tipo cambia cómo se arma la mazmorra (tamaño, pasillos, salas, qué sigue y contenido). Queda en la ficha de la mazmorra («Tipo de mazmorra»).",
      "entradas": [
        {
          "rango": "1",
          "texto": "Cueva",
          "datos": {
            "id": "cueva"
          }
        },
        {
          "rango": "2",
          "texto": "Mina",
          "datos": {
            "id": "mina"
          }
        },
        {
          "rango": "3",
          "texto": "Cripta",
          "datos": {
            "id": "cripta"
          }
        },
        {
          "rango": "4",
          "texto": "Fortaleza en ruinas",
          "datos": {
            "id": "fortaleza"
          }
        },
        {
          "rango": "5",
          "texto": "Cloacas",
          "datos": {
            "id": "cloacas"
          }
        },
        {
          "rango": "6",
          "texto": "Torre hundida",
          "datos": {
            "id": "torre"
          }
        }
      ]
    },
    "xp_mz_tamano": {
      "nombre": "Tamaño de la mazmorra",
      "tipo": "cruzada",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploración · Mazmorra",
      "sinonimos": [
        "tamano de la mazmorra",
        "tamano de mazmorra"
      ],
      "nota": "Tabla propia (no es de ningún libro). Dice cuántas salas tiene la mazmorra en total. Cuando ya las viste todas, tomá como cerradas las salidas que falten explorar.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Tipo de mazmorra",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cueva",
              "sinonimos": [
                "cueva",
                "cuevas",
                "caverna",
                "gruta"
              ]
            },
            {
              "id": "mina",
              "texto": "Mina",
              "sinonimos": [
                "mina",
                "minas",
                "galeria",
                "galerias"
              ]
            },
            {
              "id": "cripta",
              "texto": "Cripta",
              "sinonimos": [
                "cripta",
                "tumba",
                "mausoleo",
                "catacumba",
                "catacumbas"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Fortaleza en ruinas",
              "sinonimos": [
                "fortaleza",
                "fortaleza en ruinas",
                "castillo",
                "fuerte",
                "ruinas"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Cloacas",
              "sinonimos": [
                "cloaca",
                "cloacas",
                "alcantarilla",
                "alcantarillas",
                "desague"
              ]
            },
            {
              "id": "torre",
              "texto": "Torre hundida",
              "sinonimos": [
                "torre",
                "torre hundida"
              ]
            }
          ]
        }
      ],
      "celdas": {
        "cueva": {
          "entradas": [
            {
              "rango": "1-6",
              "texto": "Un par de grutas (de 3 a 5 salas)",
              "datos": {
                "salas_dado": "1d3",
                "salas_mas": 2
              }
            },
            {
              "rango": "7-13",
              "texto": "Red de cavernas (de 6 a 12 salas)",
              "datos": {
                "salas_dado": "2d4",
                "salas_mas": 4
              }
            },
            {
              "rango": "14-17",
              "texto": "Sistema de cavernas (de 11 a 26 salas)",
              "datos": {
                "salas_dado": "3d6",
                "salas_mas": 8
              }
            },
            {
              "rango": "18-19",
              "texto": "Laberinto natural (de 19 a 55 salas)",
              "datos": {
                "salas_dado": "4d10",
                "salas_mas": 15
              }
            },
            {
              "rango": "20",
              "texto": "Mundo subterráneo (de 46 a 76 salas)",
              "datos": {
                "salas_dado": "6d6",
                "salas_mas": 40
              }
            }
          ]
        },
        "mina": {
          "entradas": [
            {
              "rango": "1-5",
              "texto": "Excavación abandonada (de 4 a 7 salas)",
              "datos": {
                "salas_dado": "1d4",
                "salas_mas": 3
              }
            },
            {
              "rango": "6-12",
              "texto": "Mina modesta (de 7 a 17 salas)",
              "datos": {
                "salas_dado": "2d6",
                "salas_mas": 5
              }
            },
            {
              "rango": "13-17",
              "texto": "Mina de varios frentes (de 17 a 38 salas)",
              "datos": {
                "salas_dado": "3d8",
                "salas_mas": 14
              }
            },
            {
              "rango": "18-20",
              "texto": "Mina inmensa (de 32 a 74 salas)",
              "datos": {
                "salas_dado": "6d8",
                "salas_mas": 26
              }
            }
          ]
        },
        "cripta": {
          "entradas": [
            {
              "rango": "1-8",
              "texto": "Tumba familiar (de 2 a 4 salas)",
              "datos": {
                "salas_dado": "1d3",
                "salas_mas": 1
              }
            },
            {
              "rango": "9-15",
              "texto": "Cripta de un linaje (de 4 a 11 salas)",
              "datos": {
                "salas_dado": "1d8",
                "salas_mas": 3
              }
            },
            {
              "rango": "16-19",
              "texto": "Catacumbas (de 12 a 21 salas)",
              "datos": {
                "salas_dado": "3d4",
                "salas_mas": 9
              }
            },
            {
              "rango": "20",
              "texto": "Necrópolis (de 22 a 50 salas)",
              "datos": {
                "salas_dado": "4d8",
                "salas_mas": 18
              }
            }
          ]
        },
        "fortaleza": {
          "entradas": [
            {
              "rango": "1-4",
              "texto": "Puesto fortificado (de 3 a 8 salas)",
              "datos": {
                "salas_dado": "1d6",
                "salas_mas": 2
              }
            },
            {
              "rango": "5-11",
              "texto": "Fuerte (de 8 a 22 salas)",
              "datos": {
                "salas_dado": "2d8",
                "salas_mas": 6
              }
            },
            {
              "rango": "12-17",
              "texto": "Castillo (de 20 a 40 salas)",
              "datos": {
                "salas_dado": "4d6",
                "salas_mas": 16
              }
            },
            {
              "rango": "18-20",
              "texto": "Ciudadela (de 38 a 78 salas)",
              "datos": {
                "salas_dado": "8d6",
                "salas_mas": 30
              }
            }
          ]
        },
        "cloacas": {
          "entradas": [
            {
              "rango": "1-5",
              "texto": "Un solo tramo (de 5 a 12 salas)",
              "datos": {
                "salas_dado": "1d8",
                "salas_mas": 4
              }
            },
            {
              "rango": "6-12",
              "texto": "Desagües de un barrio (de 12 a 27 salas)",
              "datos": {
                "salas_dado": "3d6",
                "salas_mas": 9
              }
            },
            {
              "rango": "13-17",
              "texto": "Red de toda una ciudad (de 23 a 58 salas)",
              "datos": {
                "salas_dado": "5d8",
                "salas_mas": 18
              }
            },
            {
              "rango": "18-20",
              "texto": "Laberinto bajo la ciudad (de 45 a 80 salas)",
              "datos": {
                "salas_dado": "7d6",
                "salas_mas": 38
              }
            }
          ]
        },
        "torre": {
          "entradas": [
            {
              "rango": "1-7",
              "texto": "Torreón (de 2 a 5 salas)",
              "datos": {
                "salas_dado": "1d4",
                "salas_mas": 1
              }
            },
            {
              "rango": "8-15",
              "texto": "Torre (de 5 a 11 salas)",
              "datos": {
                "salas_dado": "2d4",
                "salas_mas": 3
              }
            },
            {
              "rango": "16-19",
              "texto": "Torre con sótanos (de 10 a 24 salas)",
              "datos": {
                "salas_dado": "2d8",
                "salas_mas": 8
              }
            },
            {
              "rango": "20",
              "texto": "Torre colosal (de 24 a 44 salas)",
              "datos": {
                "salas_dado": "4d6",
                "salas_mas": 20
              }
            }
          ]
        }
      }
    },
    "xp_mz_entrada": {
      "nombre": "Entrada de la mazmorra",
      "tipo": "cruzada",
      "dado": "d10",
      "respuesta": true,
      "grupo": "Exploración · Mazmorra",
      "sinonimos": [
        "entrada de la mazmorra",
        "zona inicial"
      ],
      "nota": "Tabla propia (no es de ningún libro). La tira «Mazmorra nueva» (y el mapa) para la primera zona.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Tipo de mazmorra",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cueva",
              "sinonimos": [
                "cueva",
                "cuevas",
                "caverna",
                "gruta"
              ]
            },
            {
              "id": "mina",
              "texto": "Mina",
              "sinonimos": [
                "mina",
                "minas",
                "galeria",
                "galerias"
              ]
            },
            {
              "id": "cripta",
              "texto": "Cripta",
              "sinonimos": [
                "cripta",
                "tumba",
                "mausoleo",
                "catacumba",
                "catacumbas"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Fortaleza en ruinas",
              "sinonimos": [
                "fortaleza",
                "fortaleza en ruinas",
                "castillo",
                "fuerte",
                "ruinas"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Cloacas",
              "sinonimos": [
                "cloaca",
                "cloacas",
                "alcantarilla",
                "alcantarillas",
                "desague"
              ]
            },
            {
              "id": "torre",
              "texto": "Torre hundida",
              "sinonimos": [
                "torre",
                "torre hundida"
              ]
            }
          ]
        }
      ],
      "celdas": {
        "cueva": {
          "entradas": [
            {
              "rango": "1-6",
              "texto": "La boca de la cueva da a un túnel.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_pasillo",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "7-9",
              "texto": "La boca se abre directo a una caverna.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "10",
              "texto": "Una grieta baja en pendiente.",
              "datos": {
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            }
          ]
        },
        "mina": {
          "entradas": [
            {
              "rango": "1-5",
              "texto": "La bocamina da a una galería apuntalada.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_pasillo",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "6-7",
              "texto": "Un pozo con escalera de mano baja desde la superficie.",
              "datos": {
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "8-9",
              "texto": "Una puerta de tablas cierra la bocamina.",
              "datos": {},
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "10",
              "texto": "La bocamina da directo a una cámara de trabajo.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            }
          ]
        },
        "cripta": {
          "entradas": [
            {
              "rango": "1-3",
              "texto": "Una escalinata baja desde el mausoleo.",
              "datos": {
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "4-7",
              "texto": "Una puerta de piedra sella la entrada.",
              "datos": {},
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "8-9",
              "texto": "Un pasillo angosto se mete en la colina.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_pasillo",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "10",
              "texto": "La entrada da directo a la primera cámara.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            }
          ]
        },
        "fortaleza": {
          "entradas": [
            {
              "rango": "1-3",
              "texto": "Un portón medio caído cierra la entrada.",
              "datos": {},
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "4-6",
              "texto": "Un pasillo entre muros derrumbados.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_pasillo",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "7-8",
              "texto": "La entrada da a un patio sin techo.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "9-10",
              "texto": "Unas escaleras bajan a los sótanos.",
              "datos": {
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            }
          ]
        },
        "cloacas": {
          "entradas": [
            {
              "rango": "1-4",
              "texto": "Una escalera de hierro baja por una boca de tormenta.",
              "datos": {
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "5-8",
              "texto": "Un desagüe da a un canal.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_pasillo",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "9-10",
              "texto": "Una compuerta cierra el desagüe.",
              "datos": {},
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            }
          ]
        },
        "torre": {
          "entradas": [
            {
              "rango": "1-6",
              "texto": "Se entra por lo que era una ventana alta; adentro, una escalera de caracol baja.",
              "datos": {
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "7-8",
              "texto": "La ventana da a una sala del último piso.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "9-10",
              "texto": "Una puerta de la azotea quedó a ras del suelo.",
              "datos": {},
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            }
          ]
        }
      }
    },
    "xp_mz_tras_puerta": {
      "nombre": "Qué hay tras una puerta",
      "tipo": "cruzada",
      "dado": "d12",
      "respuesta": true,
      "grupo": "Exploración · Mazmorra",
      "procedimiento": "mz_tras_puerta",
      "sinonimos": [
        "tras una puerta",
        "tras la puerta",
        "del otro lado",
        "puerta",
        "puertas",
        "puerta secreta"
      ],
      "nota": "Tabla propia (no es de ningún libro). Pasillo, sala o escaleras (que dicen si suben o bajan), con probabilidades según el tipo de mazmorra. También se tira después de unas escaleras o de una caída, y para una puerta secreta. Si la puerta está trabada, cerrada o con trampa, preguntale al oráculo.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Tipo de mazmorra",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cueva",
              "sinonimos": [
                "cueva",
                "cuevas",
                "caverna",
                "gruta"
              ]
            },
            {
              "id": "mina",
              "texto": "Mina",
              "sinonimos": [
                "mina",
                "minas",
                "galeria",
                "galerias"
              ]
            },
            {
              "id": "cripta",
              "texto": "Cripta",
              "sinonimos": [
                "cripta",
                "tumba",
                "mausoleo",
                "catacumba",
                "catacumbas"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Fortaleza en ruinas",
              "sinonimos": [
                "fortaleza",
                "fortaleza en ruinas",
                "castillo",
                "fuerte",
                "ruinas"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Cloacas",
              "sinonimos": [
                "cloaca",
                "cloacas",
                "alcantarilla",
                "alcantarillas",
                "desague"
              ]
            },
            {
              "id": "torre",
              "texto": "Torre hundida",
              "sinonimos": [
                "torre",
                "torre hundida"
              ]
            }
          ]
        }
      ],
      "celdas": {
        "cueva": {
          "entradas": [
            {
              "rango": "1-7",
              "texto": "Un túnel.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_pasillo",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "8-12",
              "texto": "Una caverna.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            }
          ]
        },
        "mina": {
          "entradas": [
            {
              "rango": "1-6",
              "texto": "Una galería.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_pasillo",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "7-8",
              "texto": "Un pozo con escalera que baja.",
              "datos": {
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "9-12",
              "texto": "Una cámara.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            }
          ]
        },
        "cripta": {
          "entradas": [
            {
              "rango": "1-2",
              "texto": "Un pasillo de nichos.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_pasillo",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "3",
              "texto": "Una escalera que baja.",
              "datos": {
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "4-12",
              "texto": "Una cámara.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            }
          ]
        },
        "fortaleza": {
          "entradas": [
            {
              "rango": "1-4",
              "texto": "Un pasillo.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_pasillo",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "5",
              "texto": "Unas escaleras que bajan.",
              "datos": {
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "6",
              "texto": "Unas escaleras que suben.",
              "datos": {
                "escalera": "sube"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'sube'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "7-12",
              "texto": "Una sala.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            }
          ]
        },
        "cloacas": {
          "entradas": [
            {
              "rango": "1-7",
              "texto": "Un canal.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_pasillo",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "8",
              "texto": "Una escalera de hierro que baja.",
              "datos": {
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "9-12",
              "texto": "Una cámara.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            }
          ]
        },
        "torre": {
          "entradas": [
            {
              "rango": "1-2",
              "texto": "Un pasillo curvo.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_pasillo",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "3-6",
              "texto": "Una escalera de caracol que baja.",
              "datos": {
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "7",
              "texto": "Una escalera de caracol que sube.",
              "datos": {
                "escalera": "sube"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'sube'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "8-12",
              "texto": "Una sala.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            }
          ]
        }
      }
    },
    "xp_mz_pasillo": {
      "nombre": "Pasillo",
      "tipo": "cruzada",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploración · Mazmorra",
      "procedimiento": "mz_pasillo",
      "sinonimos": [
        "pasillo",
        "pasaje",
        "pasadizo",
        "corredor"
      ],
      "nota": "Tabla propia (no es de ningún libro). Cada cuadrado del plano son 3 m.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Tipo de mazmorra",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cueva",
              "sinonimos": [
                "cueva",
                "cuevas",
                "caverna",
                "gruta"
              ]
            },
            {
              "id": "mina",
              "texto": "Mina",
              "sinonimos": [
                "mina",
                "minas",
                "galeria",
                "galerias"
              ]
            },
            {
              "id": "cripta",
              "texto": "Cripta",
              "sinonimos": [
                "cripta",
                "tumba",
                "mausoleo",
                "catacumba",
                "catacumbas"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Fortaleza en ruinas",
              "sinonimos": [
                "fortaleza",
                "fortaleza en ruinas",
                "castillo",
                "fuerte",
                "ruinas"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Cloacas",
              "sinonimos": [
                "cloaca",
                "cloacas",
                "alcantarilla",
                "alcantarillas",
                "desague"
              ]
            },
            {
              "id": "torre",
              "texto": "Torre hundida",
              "sinonimos": [
                "torre",
                "torre hundida"
              ]
            }
          ]
        }
      ],
      "celdas": {
        "cueva": {
          "entradas": [
            {
              "rango": "1-2",
              "texto": "El túnel serpentea 2d4 × 3 m.",
              "datos": {
                "da": "2d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "frase": "xp_mz.pasillo.cueva.1-2"
              }
            },
            {
              "rango": "3",
              "texto": "El túnel tuerce a la izquierda.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "4",
              "texto": "El túnel tuerce a la derecha.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "5",
              "texto": "El túnel sigue 1d6 × 3 m y tuerce a la izquierda.",
              "datos": {
                "da": "1d6",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "giro": "izq",
                "frase": "xp_mz.pasillo.cueva.5"
              }
            },
            {
              "rango": "6",
              "texto": "El túnel sigue 1d6 × 3 m y tuerce a la derecha.",
              "datos": {
                "da": "1d6",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "giro": "der",
                "frase": "xp_mz.pasillo.cueva.6"
              }
            },
            {
              "rango": "7",
              "texto": "Un derrumbe cierra el túnel: no hay salida.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "8",
              "texto": "El túnel sigue 1d4 × 3 m; una grieta se abre a la izquierda.",
              "datos": {
                "da": "1d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "lado": "izq",
                "frase": "xp_mz.pasillo.cueva.8"
              }
            },
            {
              "rango": "9",
              "texto": "El túnel sigue 1d4 × 3 m; una grieta se abre a la derecha.",
              "datos": {
                "da": "1d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "lado": "der",
                "frase": "xp_mz.pasillo.cueva.9"
              }
            },
            {
              "rango": "10",
              "texto": "El túnel sigue 1d4 × 3 m y se parte en dos.",
              "datos": {
                "da": "1d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "cruce": "T",
                "frase": "xp_mz.pasillo.cueva.10"
              }
            },
            {
              "rango": "11-12",
              "texto": "El túnel desemboca en una caverna.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "13",
              "texto": "El túnel se estrecha a (1d3 + 2) × 0,5 m de ancho: hay que pasar de costado.",
              "datos": {
                "da": "1d3",
                "ma": 2,
                "min": 3,
                "medios": true,
                "frase": "xp_mz.pasillo.cueva.13"
              }
            },
            {
              "rango": "14",
              "texto": "El túnel se abre a (1d3 + 1) × 3 m de ancho.",
              "datos": {
                "da": "1d3",
                "ma": 1,
                "min": 2,
                "frase": "xp_mz.pasillo.cueva.14"
              }
            },
            {
              "rango": "15",
              "texto": "Un pozo natural: caída de 1d10 × 3 m.",
              "datos": {
                "da": "1d10",
                "ma": 0,
                "min": 0,
                "frase": "xp_mz.pasillo.cueva.15"
              },
              "luego": [
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "16",
              "texto": "El túnel baja en una rampa empinada.",
              "datos": {
                "largo": 2,
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "17",
              "texto": "Algo llama la atención.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_detalle"
                }
              ]
            },
            {
              "rango": "18",
              "texto": "A la izquierda, una abertura en la roca tapada con piedras apiladas.",
              "datos": {
                "lado": "izq",
                "por_lado": true
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "19",
              "texto": "El túnel sigue 1d4 × 3 m y se abre en tres caminos.",
              "datos": {
                "da": "1d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "cruce": "4",
                "frase": "xp_mz.pasillo.cueva.19"
              }
            },
            {
              "rango": "20",
              "texto": "El túnel serpentea 2d4 × 3 m y tuerce a la izquierda.",
              "datos": {
                "da": "2d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "giro": "izq",
                "frase": "xp_mz.pasillo.cueva.20"
              }
            }
          ]
        },
        "mina": {
          "entradas": [
            {
              "rango": "1-3",
              "texto": "La galería sigue recta 1d6 × 3 m.",
              "datos": {
                "da": "1d6",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "frase": "xp_mz.pasillo.mina.1-3"
              }
            },
            {
              "rango": "4",
              "texto": "La galería sigue 1d4 × 3 m hasta un cruce de cuatro galerías.",
              "datos": {
                "da": "1d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "cruce": "4",
                "frase": "xp_mz.pasillo.mina.4"
              }
            },
            {
              "rango": "5",
              "texto": "La galería sigue 1d4 × 3 m y se abre en T.",
              "datos": {
                "da": "1d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "cruce": "T",
                "frase": "xp_mz.pasillo.mina.5"
              }
            },
            {
              "rango": "6",
              "texto": "La galería sigue 1d6 × 3 m; un ramal sale a la izquierda.",
              "datos": {
                "da": "1d6",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "lado": "izq",
                "frase": "xp_mz.pasillo.mina.6"
              }
            },
            {
              "rango": "7",
              "texto": "La galería sigue 1d6 × 3 m; un ramal sale a la derecha.",
              "datos": {
                "da": "1d6",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "lado": "der",
                "frase": "xp_mz.pasillo.mina.7"
              }
            },
            {
              "rango": "8",
              "texto": "Un pozo con escalera de mano baja por la izquierda.",
              "datos": {
                "lado": "izq",
                "por_lado": true,
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "9",
              "texto": "Un pozo con escalera de mano baja por la derecha.",
              "datos": {
                "lado": "der",
                "por_lado": true,
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "10",
              "texto": "A 9 m, un pozo vertical con escalera que baja.",
              "datos": {
                "largo": 3,
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "11",
              "texto": "Un pozo abandonado, sin escalera: caída de 1d10 × 3 m.",
              "datos": {
                "da": "1d10",
                "ma": 0,
                "min": 0,
                "frase": "xp_mz.pasillo.mina.11"
              },
              "luego": [
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "12",
              "texto": "La galería quedó sin terminar: no tiene salida.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "13",
              "texto": "Un derrumbe tapa la galería: no hay salida.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "14",
              "texto": "La galería dobla a la izquierda.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "15",
              "texto": "La galería dobla a la derecha.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "16",
              "texto": "La galería da a una cámara.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "17",
              "texto": "A 6 m, una puerta de tablas reforzadas.",
              "datos": {
                "largo": 2
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "18",
              "texto": "La galería se angosta a (1d3 + 2) × 0,5 m de ancho.",
              "datos": {
                "da": "1d3",
                "ma": 2,
                "min": 3,
                "medios": true,
                "frase": "xp_mz.pasillo.mina.18"
              }
            },
            {
              "rango": "19",
              "texto": "Algo llama la atención.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_detalle"
                }
              ]
            },
            {
              "rango": "20",
              "texto": "La galería sigue recta 2d4 × 3 m.",
              "datos": {
                "da": "2d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "frase": "xp_mz.pasillo.mina.20"
              }
            }
          ]
        },
        "cripta": {
          "entradas": [
            {
              "rango": "1-2",
              "texto": "A 6 m, una puerta de piedra.",
              "datos": {
                "largo": 2
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "3-4",
              "texto": "Hay una puerta en la pared izquierda.",
              "datos": {
                "lado": "izq",
                "por_lado": true
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "5-6",
              "texto": "Hay una puerta en la pared derecha.",
              "datos": {
                "lado": "der",
                "por_lado": true
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "7",
              "texto": "El pasillo sigue 1d2 × 3 m.",
              "datos": {
                "da": "1d2",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "frase": "xp_mz.pasillo.cripta.7"
              }
            },
            {
              "rango": "8",
              "texto": "El pasillo dobla a la izquierda.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "9",
              "texto": "El pasillo dobla a la derecha.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "10",
              "texto": "El pasillo termina en un nicho sellado: no tiene salida.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "11-12",
              "texto": "El pasillo da a una cámara.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "13",
              "texto": "El pasillo sigue 1d2 × 3 m y se abre en T.",
              "datos": {
                "da": "1d2",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "cruce": "T",
                "frase": "xp_mz.pasillo.cripta.13"
              }
            },
            {
              "rango": "14",
              "texto": "El pasillo sigue 1d2 × 3 m; otro sale a la izquierda.",
              "datos": {
                "da": "1d2",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "lado": "izq",
                "frase": "xp_mz.pasillo.cripta.14"
              }
            },
            {
              "rango": "15",
              "texto": "El pasillo sigue 1d2 × 3 m; otro sale a la derecha.",
              "datos": {
                "da": "1d2",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "lado": "der",
                "frase": "xp_mz.pasillo.cripta.15"
              }
            },
            {
              "rango": "16",
              "texto": "A 9 m, una escalera baja hacia un osario.",
              "datos": {
                "largo": 3,
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "17",
              "texto": "El pasillo se angosta a (1d3 + 2) × 0,5 m de ancho.",
              "datos": {
                "da": "1d3",
                "ma": 2,
                "min": 3,
                "medios": true,
                "frase": "xp_mz.pasillo.cripta.17"
              }
            },
            {
              "rango": "18-19",
              "texto": "Algo llama la atención.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_detalle"
                }
              ]
            },
            {
              "rango": "20",
              "texto": "Una escalera baja por la izquierda.",
              "datos": {
                "lado": "izq",
                "por_lado": true,
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            }
          ]
        },
        "fortaleza": {
          "entradas": [
            {
              "rango": "1-2",
              "texto": "El pasillo sigue recto 1d4 × 3 m.",
              "datos": {
                "da": "1d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "frase": "xp_mz.pasillo.fortaleza.1-2"
              }
            },
            {
              "rango": "3-4",
              "texto": "A 6 m, una puerta.",
              "datos": {
                "largo": 2
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "5",
              "texto": "Hay una puerta en la pared izquierda.",
              "datos": {
                "lado": "izq",
                "por_lado": true
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "6",
              "texto": "Hay una puerta en la pared derecha.",
              "datos": {
                "lado": "der",
                "por_lado": true
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "7",
              "texto": "El pasillo dobla a la izquierda.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "8",
              "texto": "El pasillo dobla a la derecha.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "9",
              "texto": "Un derrumbe corta el pasillo: no hay salida.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "10",
              "texto": "Una pared caída tapa el paso: no hay salida.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "11",
              "texto": "El pasillo sigue 1d4 × 3 m y se abre en T.",
              "datos": {
                "da": "1d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "cruce": "T",
                "frase": "xp_mz.pasillo.fortaleza.11"
              }
            },
            {
              "rango": "12",
              "texto": "El pasillo sigue 1d4 × 3 m hasta un cruce de cuatro caminos.",
              "datos": {
                "da": "1d4",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "cruce": "4",
                "frase": "xp_mz.pasillo.fortaleza.12"
              }
            },
            {
              "rango": "13",
              "texto": "A 9 m, unas escaleras suben a otro piso.",
              "datos": {
                "largo": 3,
                "escalera": "sube"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'sube'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "14",
              "texto": "Unas escaleras bajan por la izquierda.",
              "datos": {
                "lado": "izq",
                "por_lado": true,
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "15",
              "texto": "Unas escaleras suben por la derecha.",
              "datos": {
                "lado": "der",
                "por_lado": true,
                "escalera": "sube"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'sube'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "16-17",
              "texto": "El pasillo da a una sala.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "18",
              "texto": "El pasillo se ensancha a (1d3 + 1) × 3 m de ancho.",
              "datos": {
                "da": "1d3",
                "ma": 1,
                "min": 2,
                "frase": "xp_mz.pasillo.fortaleza.18"
              }
            },
            {
              "rango": "19",
              "texto": "Algo llama la atención.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_detalle"
                }
              ]
            },
            {
              "rango": "20",
              "texto": "El piso cedió: caída de 1d6 × 3 m.",
              "datos": {
                "da": "1d6",
                "ma": 0,
                "min": 0,
                "frase": "xp_mz.pasillo.fortaleza.20"
              },
              "luego": [
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            }
          ]
        },
        "cloacas": {
          "entradas": [
            {
              "rango": "1-3",
              "texto": "El canal sigue 2d6 × 3 m.",
              "datos": {
                "da": "2d6",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "frase": "xp_mz.pasillo.cloacas.1-3"
              }
            },
            {
              "rango": "4-5",
              "texto": "El canal sigue 1d6 × 3 m hasta un cruce de cuatro canales.",
              "datos": {
                "da": "1d6",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "cruce": "4",
                "frase": "xp_mz.pasillo.cloacas.4-5"
              }
            },
            {
              "rango": "6-7",
              "texto": "El canal sigue 1d6 × 3 m y se abre en T.",
              "datos": {
                "da": "1d6",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "cruce": "T",
                "frase": "xp_mz.pasillo.cloacas.6-7"
              }
            },
            {
              "rango": "8",
              "texto": "El canal sigue 1d6 × 3 m; otro desemboca por la izquierda.",
              "datos": {
                "da": "1d6",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "lado": "izq",
                "frase": "xp_mz.pasillo.cloacas.8"
              }
            },
            {
              "rango": "9",
              "texto": "El canal sigue 1d6 × 3 m; otro desemboca por la derecha.",
              "datos": {
                "da": "1d6",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "lado": "der",
                "frase": "xp_mz.pasillo.cloacas.9"
              }
            },
            {
              "rango": "10",
              "texto": "El canal dobla a la izquierda.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "11",
              "texto": "El canal dobla a la derecha.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "12",
              "texto": "Una reja cierra el canal: no hay paso.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "13",
              "texto": "El canal desemboca en una cámara.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "14",
              "texto": "A 9 m, una escalera de hierro que baja.",
              "datos": {
                "largo": 3,
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "15",
              "texto": "El canal se angosta a un caño de (1d3 + 2) × 0,5 m de ancho.",
              "datos": {
                "da": "1d3",
                "ma": 2,
                "min": 3,
                "medios": true,
                "frase": "xp_mz.pasillo.cloacas.15"
              }
            },
            {
              "rango": "16",
              "texto": "El canal se ensancha a (1d3 + 1) × 3 m de ancho.",
              "datos": {
                "da": "1d3",
                "ma": 1,
                "min": 2,
                "frase": "xp_mz.pasillo.cloacas.16"
              }
            },
            {
              "rango": "17",
              "texto": "Un desagüe vertical: caída de 1d4 × 3 m.",
              "datos": {
                "da": "1d4",
                "ma": 0,
                "min": 0,
                "frase": "xp_mz.pasillo.cloacas.17"
              },
              "luego": [
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "18",
              "texto": "Hay una compuerta en la pared izquierda.",
              "datos": {
                "lado": "izq",
                "por_lado": true
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "19",
              "texto": "A 6 m, una compuerta.",
              "datos": {
                "largo": 2
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "20",
              "texto": "Algo llama la atención.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_detalle"
                }
              ]
            }
          ]
        },
        "torre": {
          "entradas": [
            {
              "rango": "1-4",
              "texto": "A 9 m, una escalera de caracol que baja.",
              "datos": {
                "largo": 3,
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "5",
              "texto": "Una escalera baja por la izquierda.",
              "datos": {
                "lado": "izq",
                "por_lado": true,
                "escalera": "baja"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'baja'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "6",
              "texto": "Una escalera sube por la derecha.",
              "datos": {
                "lado": "der",
                "por_lado": true,
                "escalera": "sube"
              },
              "luego": [
                {
                  "colocar": "escalera",
                  "sentido": "'sube'"
                },
                {
                  "si": "generando",
                  "entonces": [
                    {
                      "colocar": "nivel",
                      "pendiente": true
                    },
                    {
                      "tirar": "xp_mz_tras_puerta",
                      "ejes": {
                        "tipo": "tmz || 'fortaleza'"
                      },
                      "guardar": "x",
                      "narrar": true,
                      "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                      "motivo": "{escalera_no_entra(x.datos.escalera)}"
                    }
                  ]
                }
              ]
            },
            {
              "rango": "7",
              "texto": "El pasillo curvo sigue 1d2 × 3 m.",
              "datos": {
                "da": "1d2",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "frase": "xp_mz.pasillo.torre.7"
              }
            },
            {
              "rango": "8",
              "texto": "El pasillo se curva a la izquierda.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "9",
              "texto": "El pasillo se curva a la derecha.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "10-12",
              "texto": "El pasillo da a una sala.",
              "datos": {},
              "luego": [
                {
                  "llamar": "mz_sala",
                  "con": {
                    "tmz": "tmz"
                  }
                }
              ]
            },
            {
              "rango": "13",
              "texto": "A 6 m, una puerta.",
              "datos": {
                "largo": 2
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "14",
              "texto": "Hay una puerta en la pared izquierda.",
              "datos": {
                "lado": "izq",
                "por_lado": true
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "15",
              "texto": "Hay una puerta en la pared derecha.",
              "datos": {
                "lado": "der",
                "por_lado": true
              },
              "luego": [
                {
                  "colocar": "puerta"
                },
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "16",
              "texto": "La tierra entró por una ventana y tapa el paso: no hay salida.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "17",
              "texto": "Un piso hundido: caída de 1d6 × 3 m.",
              "datos": {
                "da": "1d6",
                "ma": 0,
                "min": 0,
                "frase": "xp_mz.pasillo.torre.17"
              },
              "luego": [
                {
                  "tirar": "xp_mz_tras_puerta",
                  "ejes": {
                    "tipo": "tmz || 'fortaleza'"
                  },
                  "guardar": "x",
                  "narrar": true,
                  "repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)",
                  "motivo": "{escalera_no_entra(x.datos.escalera)}"
                }
              ]
            },
            {
              "rango": "18",
              "texto": "Algo llama la atención.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_detalle"
                }
              ]
            },
            {
              "rango": "19",
              "texto": "El pasillo se angosta a (1d3 + 2) × 0,5 m de ancho.",
              "datos": {
                "da": "1d3",
                "ma": 2,
                "min": 3,
                "medios": true,
                "frase": "xp_mz.pasillo.torre.19"
              }
            },
            {
              "rango": "20",
              "texto": "El pasillo sigue 1d2 × 3 m; otro sale a la derecha.",
              "datos": {
                "da": "1d2",
                "ma": 0,
                "min": 0,
                "largo_x": true,
                "lado": "der",
                "frase": "xp_mz.pasillo.torre.20"
              }
            }
          ]
        }
      }
    },
    "xp_mz_sala": {
      "nombre": "Sala",
      "tipo": "cruzada",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploración · Mazmorra",
      "procedimiento": "mz_sala",
      "sinonimos": [
        "sala",
        "forma de la sala",
        "habitacion",
        "camara"
      ],
      "nota": "Tabla propia (no es de ningún libro). Medida en cuadrados de 3 m; las salidas cuentan la de entrada.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Tipo de mazmorra",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cueva",
              "sinonimos": [
                "cueva",
                "cuevas",
                "caverna",
                "gruta"
              ]
            },
            {
              "id": "mina",
              "texto": "Mina",
              "sinonimos": [
                "mina",
                "minas",
                "galeria",
                "galerias"
              ]
            },
            {
              "id": "cripta",
              "texto": "Cripta",
              "sinonimos": [
                "cripta",
                "tumba",
                "mausoleo",
                "catacumba",
                "catacumbas"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Fortaleza en ruinas",
              "sinonimos": [
                "fortaleza",
                "fortaleza en ruinas",
                "castillo",
                "fuerte",
                "ruinas"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Cloacas",
              "sinonimos": [
                "cloaca",
                "cloacas",
                "alcantarilla",
                "alcantarillas",
                "desague"
              ]
            },
            {
              "id": "torre",
              "texto": "Torre hundida",
              "sinonimos": [
                "torre",
                "torre hundida"
              ]
            }
          ]
        }
      ],
      "celdas": {
        "cueva": {
          "entradas": [
            {
              "rango": "1-4",
              "texto": "Gruta irregular: (1d4 + 1) cuadrados de 3 m de ancho, más o menos; salidas: 1d4",
              "datos": {
                "nombre": "Gruta",
                "forma": "irregular",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "de ancho, más o menos",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "5-8",
              "texto": "Caverna irregular: (1d6 + 1) cuadrados de 3 m de ancho, más o menos; salidas: 1d4",
              "datos": {
                "nombre": "Caverna",
                "forma": "irregular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "de ancho, más o menos",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "9-11",
              "texto": "Caverna irregular: (1d8 + 2) cuadrados de 3 m de ancho, más o menos; salidas: 1d6",
              "datos": {
                "nombre": "Caverna",
                "forma": "irregular",
                "da": "1d8",
                "ma": 2,
                "lados": 1,
                "unidad": "de ancho, más o menos",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "12",
              "texto": "Gran caverna irregular: (2d6 + 2) cuadrados de 3 m de ancho, más o menos; salidas: 1d6",
              "datos": {
                "nombre": "Gran caverna",
                "forma": "irregular",
                "da": "2d6",
                "ma": 2,
                "lados": 1,
                "unidad": "de ancho, más o menos",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "13-15",
              "texto": "Gruta circular: 1d4 cuadrados de 3 m de diámetro; salidas: 1d3",
              "datos": {
                "nombre": "Gruta",
                "forma": "circular",
                "da": "1d4",
                "ma": 0,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d3",
                "resta": 0
              }
            },
            {
              "rango": "16-17",
              "texto": "Caverna circular: (1d6 + 1) cuadrados de 3 m de diámetro; salidas: 1d4",
              "datos": {
                "nombre": "Caverna",
                "forma": "circular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "18",
              "texto": "Hueco irregular: 1d4 cuadrados de 3 m de ancho, más o menos; salidas: 1d2",
              "datos": {
                "nombre": "Hueco",
                "forma": "irregular",
                "da": "1d4",
                "ma": 0,
                "lados": 1,
                "unidad": "de ancho, más o menos",
                "salidas": "1d2",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Caverna alargada irregular: (1d4 + 1) × (1d8 + 2) cuadrados de 3 m; salidas: 1d4",
              "datos": {
                "nombre": "Caverna alargada",
                "forma": "irregular",
                "da": "1d4",
                "ma": 1,
                "lados": 2,
                "db": "1d8",
                "mb": 2,
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "20",
              "texto": "Caverna enorme irregular: 3d6 cuadrados de 3 m de ancho, más o menos; salidas: 1d6",
              "datos": {
                "nombre": "Caverna enorme",
                "forma": "irregular",
                "da": "3d6",
                "ma": 0,
                "lados": 1,
                "unidad": "de ancho, más o menos",
                "salidas": "1d6",
                "resta": 0
              }
            }
          ]
        },
        "mina": {
          "entradas": [
            {
              "rango": "1-6",
              "texto": "Cámara rectangular: (1d2 + 1) × (1d4 + 1) cuadrados de 3 m; salidas: 1d4",
              "datos": {
                "nombre": "Cámara",
                "forma": "rectangular",
                "da": "1d2",
                "ma": 1,
                "lados": 2,
                "db": "1d4",
                "mb": 1,
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "7-10",
              "texto": "Cámara cuadrada: (1d4 + 1) cuadrados de 3 m de lado; salidas: 1d4",
              "datos": {
                "nombre": "Cámara",
                "forma": "cuadrada",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "de lado",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "11-13",
              "texto": "Galería ancha rectangular: 1d4 × (1d8 + 1) cuadrados de 3 m; salidas: 1d6",
              "datos": {
                "nombre": "Galería ancha",
                "forma": "rectangular",
                "da": "1d4",
                "ma": 0,
                "lados": 2,
                "db": "1d8",
                "mb": 1,
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "14-16",
              "texto": "Veta excavada irregular: (1d6 + 1) cuadrados de 3 m de ancho, más o menos; salidas: 1d4",
              "datos": {
                "nombre": "Veta excavada",
                "forma": "irregular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "de ancho, más o menos",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "17-18",
              "texto": "Pozo de ventilación circular: 1d4 cuadrados de 3 m de diámetro; salidas: 1d4",
              "datos": {
                "nombre": "Pozo de ventilación",
                "forma": "circular",
                "da": "1d4",
                "ma": 0,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Depósito cuadrado: (1d6 + 2) cuadrados de 3 m de lado; salidas: 1d6",
              "datos": {
                "nombre": "Depósito",
                "forma": "cuadrado",
                "da": "1d6",
                "ma": 2,
                "lados": 1,
                "unidad": "de lado",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "20",
              "texto": "Gruta natural irregular: (1d10 + 2) cuadrados de 3 m de ancho, más o menos; salidas: 1d6",
              "datos": {
                "nombre": "Gruta natural",
                "forma": "irregular",
                "da": "1d10",
                "ma": 2,
                "lados": 1,
                "unidad": "de ancho, más o menos",
                "salidas": "1d6",
                "resta": 0
              }
            }
          ]
        },
        "cripta": {
          "entradas": [
            {
              "rango": "1-5",
              "texto": "Cámara funeraria rectangular: (1d2 + 1) × (1d4 + 1) cuadrados de 3 m; salidas: 1d3",
              "datos": {
                "nombre": "Cámara funeraria",
                "forma": "rectangular",
                "da": "1d2",
                "ma": 1,
                "lados": 2,
                "db": "1d4",
                "mb": 1,
                "salidas": "1d3",
                "resta": 0
              }
            },
            {
              "rango": "6-9",
              "texto": "Cámara funeraria cuadrada: (1d4 + 1) cuadrados de 3 m de lado; salidas: 1d3",
              "datos": {
                "nombre": "Cámara funeraria",
                "forma": "cuadrada",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "de lado",
                "salidas": "1d3",
                "resta": 0
              }
            },
            {
              "rango": "10-12",
              "texto": "Galería de nichos rectangular: (1d4 + 1) × (1d6 + 2) cuadrados de 3 m; salidas: 1d4",
              "datos": {
                "nombre": "Galería de nichos",
                "forma": "rectangular",
                "da": "1d4",
                "ma": 1,
                "lados": 2,
                "db": "1d6",
                "mb": 2,
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "13-14",
              "texto": "Capilla circular: (1d4 + 1) cuadrados de 3 m de diámetro; salidas: 1d3",
              "datos": {
                "nombre": "Capilla",
                "forma": "circular",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d3",
                "resta": 0
              }
            },
            {
              "rango": "15-16",
              "texto": "Capilla octogonal: 1d6 cuadrados de 3 m de lado a lado; salidas: 1d4-1",
              "datos": {
                "nombre": "Capilla",
                "forma": "octogonal",
                "da": "1d6",
                "ma": 0,
                "lados": 1,
                "unidad": "de lado a lado",
                "salidas": "1d4",
                "resta": 1
              }
            },
            {
              "rango": "17",
              "texto": "Osario hexagonal: 1d6 cuadrados de 3 m de lado a lado; salidas: 1d4-1",
              "datos": {
                "nombre": "Osario",
                "forma": "hexagonal",
                "da": "1d6",
                "ma": 0,
                "lados": 1,
                "unidad": "de lado a lado",
                "salidas": "1d4",
                "resta": 1
              }
            },
            {
              "rango": "18",
              "texto": "Celda cuadrada: (1d2 + 1) cuadrados de 3 m de lado; salidas: 1d2",
              "datos": {
                "nombre": "Celda",
                "forma": "cuadrada",
                "da": "1d2",
                "ma": 1,
                "lados": 1,
                "unidad": "de lado",
                "salidas": "1d2",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Sala principal rectangular: (1d6 + 2) × (1d6 + 2) cuadrados de 3 m; salidas: 1d4",
              "datos": {
                "nombre": "Sala principal",
                "forma": "rectangular",
                "da": "1d6",
                "ma": 2,
                "lados": 2,
                "db": "1d6",
                "mb": 2,
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "20",
              "texto": "Panteón pentagonal: (1d4 + 1) cuadrados de 3 m de lado a lado; salidas: 1d4-1",
              "datos": {
                "nombre": "Panteón",
                "forma": "pentagonal",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "de lado a lado",
                "salidas": "1d4",
                "resta": 1
              }
            }
          ]
        },
        "fortaleza": {
          "entradas": [
            {
              "rango": "1-3",
              "texto": "Salón rectangular: (1d6 + 2) × (1d8 + 2) cuadrados de 3 m; salidas: 1d6",
              "datos": {
                "nombre": "Salón",
                "forma": "rectangular",
                "da": "1d6",
                "ma": 2,
                "lados": 2,
                "db": "1d8",
                "mb": 2,
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "4-6",
              "texto": "Sala cuadrada: (1d6 + 2) cuadrados de 3 m de lado; salidas: 1d6",
              "datos": {
                "nombre": "Sala",
                "forma": "cuadrada",
                "da": "1d6",
                "ma": 2,
                "lados": 1,
                "unidad": "de lado",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "7-9",
              "texto": "Sala rectangular: (1d4 + 1) × (1d8 + 1) cuadrados de 3 m; salidas: 1d6",
              "datos": {
                "nombre": "Sala",
                "forma": "rectangular",
                "da": "1d4",
                "ma": 1,
                "lados": 2,
                "db": "1d8",
                "mb": 1,
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "10-11",
              "texto": "Patio cuadrado: (1d8 + 2) cuadrados de 3 m de lado; salidas: 1d8",
              "datos": {
                "nombre": "Patio",
                "forma": "cuadrado",
                "da": "1d8",
                "ma": 2,
                "lados": 1,
                "unidad": "de lado",
                "salidas": "1d8",
                "resta": 0
              }
            },
            {
              "rango": "12-13",
              "texto": "Cuarto cuadrado: (1d4 + 1) cuadrados de 3 m de lado; salidas: 1d4",
              "datos": {
                "nombre": "Cuarto",
                "forma": "cuadrado",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "de lado",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "14-15",
              "texto": "Base de torre circular: (1d6 + 1) cuadrados de 3 m de diámetro; salidas: 1d4",
              "datos": {
                "nombre": "Base de torre",
                "forma": "circular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "16",
              "texto": "Sala de guardia octogonal: (1d6 + 1) cuadrados de 3 m de lado a lado; salidas: 1d4-1",
              "datos": {
                "nombre": "Sala de guardia",
                "forma": "octogonal",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "de lado a lado",
                "salidas": "1d4",
                "resta": 1
              }
            },
            {
              "rango": "17",
              "texto": "Sala trapezoidal: 1d6 cuadrados de 3 m de ancho; salidas: 1d4",
              "datos": {
                "nombre": "Sala",
                "forma": "trapezoidal",
                "da": "1d6",
                "ma": 0,
                "lados": 1,
                "unidad": "de ancho",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "18",
              "texto": "Sala derrumbada irregular: 1d8 cuadrados de 3 m de ancho, más o menos; salidas: 1d4",
              "datos": {
                "nombre": "Sala derrumbada",
                "forma": "irregular",
                "da": "1d8",
                "ma": 0,
                "lados": 1,
                "unidad": "de ancho, más o menos",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Gran salón rectangular: (2d4 + 2) × (2d6 + 2) cuadrados de 3 m; salidas: 1d8",
              "datos": {
                "nombre": "Gran salón",
                "forma": "rectangular",
                "da": "2d4",
                "ma": 2,
                "lados": 2,
                "db": "2d6",
                "mb": 2,
                "salidas": "1d8",
                "resta": 0
              }
            },
            {
              "rango": "20",
              "texto": "Despensa cuadrada: 1d4 cuadrados de 3 m de lado; salidas: 1d2",
              "datos": {
                "nombre": "Despensa",
                "forma": "cuadrada",
                "da": "1d4",
                "ma": 0,
                "lados": 1,
                "unidad": "de lado",
                "salidas": "1d2",
                "resta": 0
              }
            }
          ]
        },
        "cloacas": {
          "entradas": [
            {
              "rango": "1-6",
              "texto": "Cámara circular: (1d4 + 1) cuadrados de 3 m de diámetro; salidas: 1d4",
              "datos": {
                "nombre": "Cámara",
                "forma": "circular",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "7-9",
              "texto": "Cisterna circular: (1d6 + 2) cuadrados de 3 m de diámetro; salidas: 1d6",
              "datos": {
                "nombre": "Cisterna",
                "forma": "circular",
                "da": "1d6",
                "ma": 2,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "10-12",
              "texto": "Canal ancho rectangular: (1d2 + 1) × (1d6 + 2) cuadrados de 3 m; salidas: 1d4",
              "datos": {
                "nombre": "Canal ancho",
                "forma": "rectangular",
                "da": "1d2",
                "ma": 1,
                "lados": 2,
                "db": "1d6",
                "mb": 2,
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "13-15",
              "texto": "Cámara de registro cuadrada: (1d4 + 1) cuadrados de 3 m de lado; salidas: 1d4",
              "datos": {
                "nombre": "Cámara de registro",
                "forma": "cuadrada",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "de lado",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "16-17",
              "texto": "Cruce abovedado octogonal: (1d6 + 1) cuadrados de 3 m de lado a lado; salidas: 1d6",
              "datos": {
                "nombre": "Cruce abovedado",
                "forma": "octogonal",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "de lado a lado",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "18",
              "texto": "Derrumbe irregular: (1d6 + 1) cuadrados de 3 m de ancho, más o menos; salidas: 1d4",
              "datos": {
                "nombre": "Derrumbe",
                "forma": "irregular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "de ancho, más o menos",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Depósito rectangular: 1d4 × 1d4 cuadrados de 3 m; salidas: 1d4",
              "datos": {
                "nombre": "Depósito",
                "forma": "rectangular",
                "da": "1d4",
                "ma": 0,
                "lados": 2,
                "db": "1d4",
                "mb": 0,
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "20",
              "texto": "Gran cisterna circular: (2d4 + 2) cuadrados de 3 m de diámetro; salidas: 1d8",
              "datos": {
                "nombre": "Gran cisterna",
                "forma": "circular",
                "da": "2d4",
                "ma": 2,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d8",
                "resta": 0
              }
            }
          ]
        },
        "torre": {
          "entradas": [
            {
              "rango": "1-4",
              "texto": "Sala circular: (1d4 + 1) cuadrados de 3 m de diámetro; salidas: 1d4",
              "datos": {
                "nombre": "Sala",
                "forma": "circular",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "5-8",
              "texto": "Sala circular: (1d6 + 1) cuadrados de 3 m de diámetro; salidas: 1d4",
              "datos": {
                "nombre": "Sala",
                "forma": "circular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "9-10",
              "texto": "Sala mayor circular: (1d8 + 1) cuadrados de 3 m de diámetro; salidas: 1d6",
              "datos": {
                "nombre": "Sala mayor",
                "forma": "circular",
                "da": "1d8",
                "ma": 1,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "11-13",
              "texto": "Sala octogonal: (1d6 + 1) cuadrados de 3 m de lado a lado; salidas: 1d4-1",
              "datos": {
                "nombre": "Sala",
                "forma": "octogonal",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "de lado a lado",
                "salidas": "1d4",
                "resta": 1
              }
            },
            {
              "rango": "14-15",
              "texto": "Cuarto cuadrado: 1d4 cuadrados de 3 m de lado; salidas: 1d3",
              "datos": {
                "nombre": "Cuarto",
                "forma": "cuadrado",
                "da": "1d4",
                "ma": 0,
                "lados": 1,
                "unidad": "de lado",
                "salidas": "1d3",
                "resta": 0
              }
            },
            {
              "rango": "16-17",
              "texto": "Sala rectangular: (1d2 + 1) × (1d4 + 1) cuadrados de 3 m; salidas: 1d3",
              "datos": {
                "nombre": "Sala",
                "forma": "rectangular",
                "da": "1d2",
                "ma": 1,
                "lados": 2,
                "db": "1d4",
                "mb": 1,
                "salidas": "1d3",
                "resta": 0
              }
            },
            {
              "rango": "18",
              "texto": "Sala hexagonal: 1d6 cuadrados de 3 m de lado a lado; salidas: 1d4",
              "datos": {
                "nombre": "Sala",
                "forma": "hexagonal",
                "da": "1d6",
                "ma": 0,
                "lados": 1,
                "unidad": "de lado a lado",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Piso hundido irregular: 1d6 cuadrados de 3 m de ancho, más o menos; salidas: 1d4",
              "datos": {
                "nombre": "Piso hundido",
                "forma": "irregular",
                "da": "1d6",
                "ma": 0,
                "lados": 1,
                "unidad": "de ancho, más o menos",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "20",
              "texto": "Gran sala circular: (2d4 + 2) cuadrados de 3 m de diámetro; salidas: 1d6",
              "datos": {
                "nombre": "Gran sala",
                "forma": "circular",
                "da": "2d4",
                "ma": 2,
                "lados": 1,
                "unidad": "de diámetro",
                "salidas": "1d6",
                "resta": 0
              }
            }
          ]
        }
      }
    },
    "xp_mz_sala_contenido": {
      "nombre": "Contenido de la sala",
      "tipo": "cruzada",
      "dado": "d100",
      "respuesta": true,
      "grupo": "Exploración · Mazmorra",
      "sinonimos": [
        "contenido de la sala",
        "contenido de sala",
        "contenido del pasillo",
        "contenido del pasaje"
      ],
      "nota": "Tabla propia (no es de ningún libro). Como «Terreno de la casilla»: la mitad de las veces nada que destaque; si no, un rasgo propio del tipo de mazmorra (con dos palabras de cómo es), una guarida, un peligro, una trampa, un objeto o un pasaje escondido. Lo que pasa (un evento) lo da «¿Pasa algo?». También es el contenido del pasillo: ahí se tira dos veces y vale el menor (más pasillos vacíos). El pasaje escondido suma en el plano una salida secreta (de otro color) en una pared libre de la sala o el pasillo.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Tipo de mazmorra",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cueva",
              "sinonimos": [
                "cueva",
                "cuevas",
                "caverna",
                "gruta"
              ]
            },
            {
              "id": "mina",
              "texto": "Mina",
              "sinonimos": [
                "mina",
                "minas",
                "galeria",
                "galerias"
              ]
            },
            {
              "id": "cripta",
              "texto": "Cripta",
              "sinonimos": [
                "cripta",
                "tumba",
                "mausoleo",
                "catacumba",
                "catacumbas"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Fortaleza en ruinas",
              "sinonimos": [
                "fortaleza",
                "fortaleza en ruinas",
                "castillo",
                "fuerte",
                "ruinas"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Cloacas",
              "sinonimos": [
                "cloaca",
                "cloacas",
                "alcantarilla",
                "alcantarillas",
                "desague"
              ]
            },
            {
              "id": "torre",
              "texto": "Torre hundida",
              "sinonimos": [
                "torre",
                "torre hundida"
              ]
            }
          ]
        }
      ],
      "celdas": {
        "cueva": {
          "entradas": [
            {
              "rango": "1-50",
              "texto": "Roca desnuda y goteo, sin nada que destaque.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "Estalactitas y columnas de piedra.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "Una laguna o un arroyo subterráneo.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "Una grieta que baja a lo hondo.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "Hongos o musgo que brillan.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "Pinturas antiguas en la roca.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "Una corriente de aire que viene de algún lado.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-86",
              "texto": "Una guarida: algo vive acá.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "87-92",
              "texto": "Hay un peligro.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "93-96",
              "texto": "Hay un objeto.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "Una pared suena hueca: hay un pasaje escondido.",
              "datos": {
                "secreta": true
              }
            }
          ]
        },
        "mina": {
          "entradas": [
            {
              "rango": "1-50",
              "texto": "Paredes picadas y vigas viejas, sin nada que destaque.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "Una veta, agotada o no.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "Herramientas y carretillas abandonadas.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "Un pozo vertical con restos de un torno.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "Un techo apuntalado que cruje.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "Un refugio de mineros.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "Una galería derrumbada.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-83",
              "texto": "Una guarida: algo vive acá.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "84-89",
              "texto": "Hay un peligro.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "90-91",
              "texto": "Hay una trampa.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_trampa"
                }
              ]
            },
            {
              "rango": "92-96",
              "texto": "Hay un objeto.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "Una pared suena hueca: hay un pasaje escondido.",
              "datos": {
                "secreta": true
              }
            }
          ]
        },
        "cripta": {
          "entradas": [
            {
              "rango": "1-50",
              "texto": "Piedra fría y polvo, sin nada que destaque.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "Nichos en las paredes.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "Un sarcófago o una tumba principal.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "Un osario.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "Un altar o una capilla.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "Estatuas o relieves funerarios.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "Una tumba profanada.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-83",
              "texto": "Una guarida: algo vive acá.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "84-85",
              "texto": "Hay un peligro.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "86-90",
              "texto": "Hay una trampa.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_trampa"
                }
              ]
            },
            {
              "rango": "91-96",
              "texto": "Hay un objeto.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "Una pared suena hueca: hay un pasaje escondido.",
              "datos": {
                "secreta": true
              }
            }
          ]
        },
        "fortaleza": {
          "entradas": [
            {
              "rango": "1-50",
              "texto": "Muros de piedra y restos de su antiguo uso, sin nada que destaque.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "Un puesto de guardia.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "Un depósito o una armería saqueada.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "Un salón con restos de muebles.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "Estandartes o escudos en las paredes.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "Unas celdas.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "Una brecha en el muro.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-84",
              "texto": "Una guarida: algo vive acá.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "85-88",
              "texto": "Hay un peligro.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "89-91",
              "texto": "Hay una trampa.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_trampa"
                }
              ]
            },
            {
              "rango": "92-96",
              "texto": "Hay un objeto.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "Una pared suena hueca: hay un pasaje escondido.",
              "datos": {
                "secreta": true
              }
            }
          ]
        },
        "cloacas": {
          "entradas": [
            {
              "rango": "1-50",
              "texto": "Ladrillo húmedo y olor a podrido, sin nada que destaque.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "Un canal de agua sucia que corre.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "Una reja o una compuerta.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "Un nido de alimañas.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "Desagües que caen desde arriba.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "El escondite de alguien.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "Una sección vieja, de otra época.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-87",
              "texto": "Una guarida: algo vive acá.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "88-92",
              "texto": "Hay un peligro.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "93-94",
              "texto": "Hay una trampa.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_trampa"
                }
              ]
            },
            {
              "rango": "95-96",
              "texto": "Hay un objeto.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "Una pared suena hueca: hay un pasaje escondido.",
              "datos": {
                "secreta": true
              }
            }
          ]
        },
        "torre": {
          "entradas": [
            {
              "rango": "1-50",
              "texto": "Piedra labrada, inclinada y cubierta de tierra, sin nada que destaque.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "Una escalera de caracol rota.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "Una biblioteca o un estudio.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "Un círculo o un instrumento extraño.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "Ventanas tapadas por la tierra.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "Un piso inundado.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "Una habitación que alguien habitó.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-83",
              "texto": "Una guarida: algo vive acá.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "84-86",
              "texto": "Hay un peligro.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "87-91",
              "texto": "Hay una trampa.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_trampa"
                }
              ]
            },
            {
              "rango": "92-96",
              "texto": "Hay un objeto.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "Una pared suena hueca: hay un pasaje escondido.",
              "datos": {
                "secreta": true
              }
            }
          ]
        }
      }
    },
    "xp_clima": {
      "nombre": "Clima del día",
      "tipo": "cruzada",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploración · Viaje",
      "sinonimos": [
        "clima",
        "tiempo",
        "clima del dia"
      ],
      "nota": "Tabla propia (no es de ningún libro). Según la estación (opción «Estación del año») y la zona, que sale del terreno de donde estás: Templada (pradera, bosque, colinas o sin terreno), Seca (desierto), Fría (ártico, montañas) y Húmeda (pantano, costa, mar).",
      "ejes": [
        {
          "id": "estacion",
          "texto": "Estación",
          "de": "opciones.ex_estacion",
          "defecto": "verano",
          "valores": [
            {
              "id": "verano",
              "texto": "Verano",
              "sinonimos": [
                "verano",
                "estival"
              ]
            },
            {
              "id": "otono",
              "texto": "Otoño",
              "sinonimos": [
                "otono",
                "otoño",
                "otonal"
              ]
            },
            {
              "id": "invierno",
              "texto": "Invierno",
              "sinonimos": [
                "invierno",
                "invernal"
              ]
            },
            {
              "id": "primavera",
              "texto": "Primavera",
              "sinonimos": [
                "primavera",
                "primaveral"
              ]
            }
          ]
        },
        {
          "id": "zona",
          "texto": "Zona",
          "de": "terreno == 'desierto' ? 'seca' : (terreno == 'artico' || terreno == 'montanas' ? 'fria' : (terreno == 'pantano' || terreno == 'costa' || terreno == 'mar' ? 'humeda' : 'templada'))",
          "defecto": "templada",
          "valores": [
            {
              "id": "templada",
              "texto": "Templada",
              "sinonimos": [
                "templada",
                "templado",
                "pradera",
                "llanura",
                "bosque",
                "colinas"
              ]
            },
            {
              "id": "seca",
              "texto": "Seca",
              "sinonimos": [
                "seca",
                "seco",
                "arida",
                "desierto"
              ]
            },
            {
              "id": "fria",
              "texto": "Fría",
              "sinonimos": [
                "fria",
                "frio",
                "artico",
                "montana",
                "montanas",
                "nieve"
              ]
            },
            {
              "id": "humeda",
              "texto": "Húmeda",
              "sinonimos": [
                "humeda",
                "humedo",
                "pantano",
                "costa",
                "mar"
              ]
            }
          ]
        }
      ],
      "celdas": {
        "verano": {
          "templada": {
            "entradas": [
              {
                "rango": "1-2",
                "texto": "Tormenta por la tarde, con truenos y lluvia fuerte"
              },
              {
                "rango": "3-5",
                "texto": "Nubes bajas y aire pesado"
              },
              {
                "rango": "6-9",
                "texto": "Sol con nubes sueltas, agradable"
              },
              {
                "rango": "10-15",
                "texto": "Cielo limpio y calor"
              },
              {
                "rango": "16-18",
                "texto": "Calor sofocante, sin una brisa"
              },
              {
                "rango": "19-20",
                "texto": "Tormenta de verano, corta y violenta"
              }
            ]
          },
          "seca": {
            "entradas": [
              {
                "rango": "1",
                "texto": "Viento con arena que tapa el sol"
              },
              {
                "rango": "2-4",
                "texto": "Mañana fresca, mediodía ardiente"
              },
              {
                "rango": "5-12",
                "texto": "Sol implacable, sin una nube"
              },
              {
                "rango": "13-17",
                "texto": "Calor que hace temblar el horizonte"
              },
              {
                "rango": "18-19",
                "texto": "Calor extremo: hasta la sombra quema"
              },
              {
                "rango": "20",
                "texto": "Unas nubes sueltan gotas que se secan antes de tocar el suelo"
              }
            ]
          },
          "fria": {
            "entradas": [
              {
                "rango": "1-2",
                "texto": "Granizo y viento helado"
              },
              {
                "rango": "3-6",
                "texto": "Niebla en las alturas toda la mañana"
              },
              {
                "rango": "7-12",
                "texto": "Despejado y fresco, con un sol fuerte"
              },
              {
                "rango": "13-16",
                "texto": "Nubes que suben por las laderas y llovizna"
              },
              {
                "rango": "17-19",
                "texto": "Viento constante, frío a la sombra"
              },
              {
                "rango": "20",
                "texto": "Nevada fuera de época"
              }
            ]
          },
          "humeda": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Aguacero tibio que dura horas"
              },
              {
                "rango": "4-8",
                "texto": "Bochorno: aire quieto y nubes de mosquitos"
              },
              {
                "rango": "9-13",
                "texto": "Nublado y húmedo"
              },
              {
                "rango": "14-17",
                "texto": "Sol entre nubes y brisa que viene del agua"
              },
              {
                "rango": "18-19",
                "texto": "Neblina espesa al amanecer, que se levanta a media mañana"
              },
              {
                "rango": "20",
                "texto": "Tormenta eléctrica sobre el agua"
              }
            ]
          }
        },
        "otono": {
          "templada": {
            "entradas": [
              {
                "rango": "1-2",
                "texto": "Primera helada al amanecer"
              },
              {
                "rango": "3-6",
                "texto": "Llovizna fina todo el día"
              },
              {
                "rango": "7-10",
                "texto": "Gris y ventoso, con hojas volando"
              },
              {
                "rango": "11-16",
                "texto": "Fresco y despejado"
              },
              {
                "rango": "17-19",
                "texto": "Niebla por la mañana, tarde tibia"
              },
              {
                "rango": "20",
                "texto": "Temporal de lluvia y viento"
              }
            ]
          },
          "seca": {
            "entradas": [
              {
                "rango": "1-2",
                "texto": "Viento frío que levanta polvo"
              },
              {
                "rango": "3-8",
                "texto": "Días templados y noches frías"
              },
              {
                "rango": "9-15",
                "texto": "Despejado y seco"
              },
              {
                "rango": "16-18",
                "texto": "Calor tardío al mediodía"
              },
              {
                "rango": "19",
                "texto": "Nubes altas que no dan lluvia"
              },
              {
                "rango": "20",
                "texto": "Lluvia breve que llena los cauces secos"
              }
            ]
          },
          "fria": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Nevada que cubre los pasos"
              },
              {
                "rango": "4-7",
                "texto": "Aguanieve y viento"
              },
              {
                "rango": "8-12",
                "texto": "Nubes bajas y frío húmedo"
              },
              {
                "rango": "13-17",
                "texto": "Despejado, con un frío seco"
              },
              {
                "rango": "18-19",
                "texto": "Helada fuerte durante la noche"
              },
              {
                "rango": "20",
                "texto": "Día tibio y luminoso, fuera de lo común"
              }
            ]
          },
          "humeda": {
            "entradas": [
              {
                "rango": "1-4",
                "texto": "Lluvia que no para"
              },
              {
                "rango": "5-9",
                "texto": "Niebla que no se levanta en todo el día"
              },
              {
                "rango": "10-14",
                "texto": "Cielo encapotado y viento del agua"
              },
              {
                "rango": "15-18",
                "texto": "Claros entre chaparrones"
              },
              {
                "rango": "19",
                "texto": "Ventarrón que agita el agua"
              },
              {
                "rango": "20",
                "texto": "Tarde quieta y dorada"
              }
            ]
          }
        },
        "invierno": {
          "templada": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Nevada espesa"
              },
              {
                "rango": "4-7",
                "texto": "Helada y cielo limpio"
              },
              {
                "rango": "8-12",
                "texto": "Gris y frío, sin viento"
              },
              {
                "rango": "13-16",
                "texto": "Lluvia helada"
              },
              {
                "rango": "17-19",
                "texto": "Viento cortante"
              },
              {
                "rango": "20",
                "texto": "Día templado que derrite la escarcha"
              }
            ]
          },
          "seca": {
            "entradas": [
              {
                "rango": "1-2",
                "texto": "Helada nocturna que cubre las piedras"
              },
              {
                "rango": "3-8",
                "texto": "Días frescos y cielo limpio"
              },
              {
                "rango": "9-14",
                "texto": "Viento seco y frío"
              },
              {
                "rango": "15-18",
                "texto": "Sol tibio al mediodía, noche helada"
              },
              {
                "rango": "19",
                "texto": "Una lluvia fina, rara en esta zona"
              },
              {
                "rango": "20",
                "texto": "Tormenta de polvo helado"
              }
            ]
          },
          "fria": {
            "entradas": [
              {
                "rango": "1-4",
                "texto": "Ventisca: no se ve a diez pasos"
              },
              {
                "rango": "5-9",
                "texto": "Nevada continua"
              },
              {
                "rango": "10-14",
                "texto": "Frío extremo y cielo despejado"
              },
              {
                "rango": "15-18",
                "texto": "Nubes bajas y nieve fina"
              },
              {
                "rango": "19",
                "texto": "Viento que arrastra la nieve de las cumbres"
              },
              {
                "rango": "20",
                "texto": "Calma total y sol sobre la nieve"
              }
            ]
          },
          "humeda": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Lluvia helada y viento"
              },
              {
                "rango": "4-8",
                "texto": "Niebla fría y espesa"
              },
              {
                "rango": "9-13",
                "texto": "Gris y húmedo: el frío cala los huesos"
              },
              {
                "rango": "14-17",
                "texto": "Aguanieve"
              },
              {
                "rango": "18-19",
                "texto": "Temporal que llega desde el agua"
              },
              {
                "rango": "20",
                "texto": "Mañana despejada, con escarcha"
              }
            ]
          }
        },
        "primavera": {
          "templada": {
            "entradas": [
              {
                "rango": "1-2",
                "texto": "Helada tardía"
              },
              {
                "rango": "3-6",
                "texto": "Chaparrones que van y vienen"
              },
              {
                "rango": "7-11",
                "texto": "Templado, con nubes"
              },
              {
                "rango": "12-17",
                "texto": "Sol y aire fresco"
              },
              {
                "rango": "18-19",
                "texto": "Viento fuerte y cambiante"
              },
              {
                "rango": "20",
                "texto": "Tormenta con granizo"
              }
            ]
          },
          "seca": {
            "entradas": [
              {
                "rango": "1",
                "texto": "Una lluvia que hace florecer la arena"
              },
              {
                "rango": "2-5",
                "texto": "Viento y polvo"
              },
              {
                "rango": "6-13",
                "texto": "Templado y despejado"
              },
              {
                "rango": "14-18",
                "texto": "Calor que empieza a apretar"
              },
              {
                "rango": "19",
                "texto": "Noche fría y día caluroso"
              },
              {
                "rango": "20",
                "texto": "Remolinos de polvo en el horizonte"
              }
            ]
          },
          "fria": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Nevada tardía"
              },
              {
                "rango": "4-8",
                "texto": "Deshielo: barro y arroyos crecidos"
              },
              {
                "rango": "9-13",
                "texto": "Frío a la mañana, sol a la tarde"
              },
              {
                "rango": "14-17",
                "texto": "Nubes y lloviznas"
              },
              {
                "rango": "18-19",
                "texto": "Viento que barre las cumbres"
              },
              {
                "rango": "20",
                "texto": "Calor repentino que afloja la nieve"
              }
            ]
          },
          "humeda": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Lluvias fuertes: el agua sube"
              },
              {
                "rango": "4-8",
                "texto": "Lloviznas y nubes"
              },
              {
                "rango": "9-13",
                "texto": "Tibio y húmedo"
              },
              {
                "rango": "14-17",
                "texto": "Sol con brisa"
              },
              {
                "rango": "18-19",
                "texto": "Niebla por la mañana"
              },
              {
                "rango": "20",
                "texto": "Tormenta con ráfagas"
              }
            ]
          }
        }
      }
    },
    "xp_asentamiento": {
      "nombre": "Asentamiento sin marcar",
      "tipo": "simple",
      "dado": "d10",
      "grupo": "Exploración · Viaje",
      "procedimiento": "exp_asentamiento",
      "sinonimos": [
        "asentamiento",
        "asentamiento sin marcar",
        "asentamiento no marcado"
      ],
      "nota": "Tabla propia (no es de ningún libro): qué asentamiento encontrás que no figura en el mapa. El dato «tamano» va a la ficha (así «Presentar el asentamiento» no lo pregunta).",
      "entradas": [
        {
          "rango": "1",
          "texto": "Una ermita con un refugio para viajeros",
          "datos": {
            "tamano": "asentamiento"
          }
        },
        {
          "rango": "2",
          "texto": "Una posta en el camino, con caballos de recambio y una posada",
          "datos": {
            "tamano": "asentamiento"
          }
        },
        {
          "rango": "3",
          "texto": "Un campamento de pastores o nómadas, de paso por la zona",
          "datos": {
            "tamano": "asentamiento"
          }
        },
        {
          "rango": "4",
          "texto": "Una feria de paso, con mercaderes reunidos por unos días",
          "datos": {
            "tamano": "asentamiento"
          }
        },
        {
          "rango": "5",
          "texto": "Un puñado de granjas alrededor de un molino",
          "datos": {
            "tamano": "aldea"
          }
        },
        {
          "rango": "6",
          "texto": "Una colonia minera o una cantera, con sus barracas",
          "datos": {
            "tamano": "aldea"
          }
        },
        {
          "rango": "7",
          "texto": "Una aldea escondida, de gente que no quiere ser encontrada",
          "datos": {
            "tamano": "aldea"
          }
        },
        {
          "rango": "8",
          "texto": "Un monasterio amurallado, con sus tierras y sus siervos",
          "datos": {
            "tamano": "aldea"
          }
        },
        {
          "rango": "9",
          "texto": "Un pueblo medio vacío, porque la mayoría se fue hace poco",
          "datos": {
            "tamano": "pueblo"
          }
        },
        {
          "rango": "10",
          "texto": "Un pueblo fortificado de frontera",
          "datos": {
            "tamano": "pueblo"
          }
        }
      ]
    },
    "xp_taberna_primera": {
      "nombre": "Nombre de taberna · primera parte",
      "tipo": "simple",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploración · Asentamiento",
      "procedimiento": "exp_taberna_nombre",
      "sinonimos": [
        "nombre de taberna",
        "nombre de la taberna",
        "nombre de posada",
        "nombre de la posada"
      ],
      "nota": "Tabla propia (no es de ningún libro). Se combina con la segunda parte según su género: adjetivo («La Liebre Tuerta»), «y» («El Tambor y la Liebre»), «de» («La Guarida de la Liebre») o final («La Liebre sin Dueño»). Pedida por su nombre, da el nombre completo.",
      "entradas": [
        {
          "rango": "1",
          "texto": "Tuerto / Tuerta",
          "datos": {
            "modo": "adj",
            "m": "Tuerto",
            "f": "Tuerta"
          }
        },
        {
          "rango": "2",
          "texto": "La Pluma y",
          "datos": {
            "modo": "y",
            "pref": "La Pluma y"
          }
        },
        {
          "rango": "3",
          "texto": "Borracho / Borracha",
          "datos": {
            "modo": "adj",
            "m": "Borracho",
            "f": "Borracha"
          }
        },
        {
          "rango": "4",
          "texto": "El Rincón",
          "datos": {
            "modo": "de",
            "pref": "El Rincón"
          }
        },
        {
          "rango": "5",
          "texto": "Dormido / Dormida",
          "datos": {
            "modo": "adj",
            "m": "Dormido",
            "f": "Dormida"
          }
        },
        {
          "rango": "6",
          "texto": "Risueño / Risueña",
          "datos": {
            "modo": "adj",
            "m": "Risueño",
            "f": "Risueña"
          }
        },
        {
          "rango": "7",
          "texto": "El Barquero y",
          "datos": {
            "modo": "y",
            "pref": "El Barquero y"
          }
        },
        {
          "rango": "8",
          "texto": "Torcido / Torcida",
          "datos": {
            "modo": "adj",
            "m": "Torcido",
            "f": "Torcida"
          }
        },
        {
          "rango": "9",
          "texto": "sin Dueño",
          "datos": {
            "modo": "final",
            "pref": "sin Dueño"
          }
        },
        {
          "rango": "10",
          "texto": "Rojo / Roja",
          "datos": {
            "modo": "adj",
            "m": "Rojo",
            "f": "Roja"
          }
        },
        {
          "rango": "11",
          "texto": "La Pata",
          "datos": {
            "modo": "de",
            "pref": "La Pata"
          }
        },
        {
          "rango": "12",
          "texto": "Cojo / Coja",
          "datos": {
            "modo": "adj",
            "m": "Cojo",
            "f": "Coja"
          }
        },
        {
          "rango": "13",
          "texto": "La Moneda y",
          "datos": {
            "modo": "y",
            "pref": "La Moneda y"
          }
        },
        {
          "rango": "14",
          "texto": "Hambriento / Hambrienta",
          "datos": {
            "modo": "adj",
            "m": "Hambriento",
            "f": "Hambrienta"
          }
        },
        {
          "rango": "15",
          "texto": "Viejo / Vieja",
          "datos": {
            "modo": "adj",
            "m": "Viejo",
            "f": "Vieja"
          }
        },
        {
          "rango": "16",
          "texto": "La Guarida",
          "datos": {
            "modo": "de",
            "pref": "La Guarida"
          }
        },
        {
          "rango": "17",
          "texto": "Plateado / Plateada",
          "datos": {
            "modo": "adj",
            "m": "Plateado",
            "f": "Plateada"
          }
        },
        {
          "rango": "18",
          "texto": "El Tambor y",
          "datos": {
            "modo": "y",
            "pref": "El Tambor y"
          }
        },
        {
          "rango": "19",
          "texto": "Perdido / Perdida",
          "datos": {
            "modo": "adj",
            "m": "Perdido",
            "f": "Perdida"
          }
        },
        {
          "rango": "20",
          "texto": "de Medianoche",
          "datos": {
            "modo": "final",
            "pref": "de Medianoche"
          }
        }
      ]
    },
    "xp_taberna_segunda": {
      "nombre": "Nombre de taberna · segunda parte",
      "tipo": "simple",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploración · Asentamiento",
      "sinonimos": [],
      "nota": "Tabla propia (no es de ningún libro). El género (m / f) sirve para concordar con la primera parte.",
      "entradas": [
        {
          "rango": "1",
          "texto": "Jarra",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "2",
          "texto": "Gallo",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "3",
          "texto": "Caldero",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "4",
          "texto": "Cuervo",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "5",
          "texto": "Herradura",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "6",
          "texto": "Barril",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "7",
          "texto": "Liebre",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "8",
          "texto": "Farol",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "9",
          "texto": "Cabra",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "10",
          "texto": "Linterna",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "11",
          "texto": "Jabalí",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "12",
          "texto": "Campana",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "13",
          "texto": "Tejón",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "14",
          "texto": "Lechuza",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "15",
          "texto": "Mendigo",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "16",
          "texto": "Corona",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "17",
          "texto": "Ganso",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "18",
          "texto": "Pipa",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "19",
          "texto": "Lobo",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "20",
          "texto": "Rueda",
          "datos": {
            "g": "f"
          }
        }
      ]
    },
    "ex_mar": {
      "nombre": "Explorar el mar",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "Exploración · Terreno salvaje",
      "sinonimos": [
        "explorar el mar",
        "tabla del mar"
      ],
      "nota": "Tabla propia, a revisar: lo que se encuentra al cruzar una casilla de mar (~8 km). La usa «Explorar» (y «Entrar en la casilla») cuando el terreno es Mar. El 90 % de las veces no hay nada (más que en tierra, donde es ~60 %); los números altos dan algo para anotar o un suceso.",
      "entradas": [
        {
          "rango": "1-90",
          "texto": "Mar abierto, nada a la vista",
          "datos": {}
        },
        {
          "rango": "91-92",
          "texto": "Un islote o una roca grande que asoma (sirve para desembarcar o refugiarse)",
          "datos": {
            "rasgo": true,
            "corto": "Islote"
          }
        },
        {
          "rango": "93-94",
          "texto": "Un arrecife o un bajío (peligro para el casco: hay que rodearlo o pasar con cuidado)",
          "datos": {
            "rasgo": true,
            "corto": "Arrecife"
          }
        },
        {
          "rango": "95",
          "texto": "Restos de un naufragio (flotando o encallados)",
          "datos": {
            "rasgo": true,
            "corto": "Naufragio"
          }
        },
        {
          "rango": "96-97",
          "texto": "Otro barco a la vista (pesquero, mercante, de guerra o pirata: preguntale al oráculo)",
          "datos": {}
        },
        {
          "rango": "98",
          "texto": "Algo cambia en el mar: banco de niebla, corriente fuerte, remolino o aguas extrañas",
          "datos": {}
        },
        {
          "rango": "99",
          "texto": "Una estructura o algo curioso: un faro, ruinas sumergidas, una boya o marca antigua",
          "relanzar_si": "!opciones.xp_interes",
          "datos": {
            "rasgo": true,
            "corto": "Estructura en el mar"
          }
        },
        {
          "rango": "100",
          "texto": "Guarida o territorio de una criatura marina",
          "relanzar_si": "!opciones.xp_guaridas",
          "datos": {
            "rasgo": true,
            "corto": "Guarida"
          }
        }
      ]
    },
    "as_tam_azar": {
      "nombre": "Tamaño de un asentamiento al azar",
      "tipo": "simple",
      "dado": "d100",
      "respuesta": true,
      "grupo": "Exploración · Ciudad",
      "sinonimos": [
        "tamano del asentamiento",
        "tamano al azar"
      ],
      "nota": "Tabla propia: reparto elegido por el jugador (campamento 10 %, aldea 15 %, pueblo 30 %, ciudad 40 %, metrópolis 5 %); no incluye Villa. Es un borrador: reemplazala por la tuya si querés otro reparto.",
      "entradas": [
        {
          "rango": "1-10",
          "id": "asentamiento",
          "texto": "Campamento",
          "datos": {}
        },
        {
          "rango": "11-25",
          "id": "aldea",
          "texto": "Aldea",
          "datos": {}
        },
        {
          "rango": "26-55",
          "id": "pueblo",
          "texto": "Pueblo",
          "datos": {}
        },
        {
          "rango": "56-95",
          "id": "ciudad",
          "texto": "Ciudad",
          "datos": {}
        },
        {
          "rango": "96-100",
          "id": "metropolis",
          "texto": "Metrópolis",
          "datos": {}
        }
      ]
    },
    "loc_buscar": {
      "nombre": "Buscar un lugar en un asentamiento",
      "tipo": "cruzada",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploración · Ciudad",
      "sinonimos": [
        "buscar lugar",
        "busqueda de lugar"
      ],
      "nota": "Variante propia. Se tira 1d20: si sale la dificultad de la fila (según el tamaño del asentamiento) o más, el lugar existe y lo encontrás.",
      "detalle": "dificultad {celda[0]}",
      "ejes": [
        {
          "id": "lugar",
          "texto": "Lugar",
          "valores": [
            {
              "id": "posada",
              "texto": "Posada / Taberna",
              "sinonimos": [
                "posada",
                "taberna",
                "hostal",
                "hosteria",
                "cantina"
              ]
            },
            {
              "id": "monturas",
              "texto": "Animales y Monturas",
              "sinonimos": [
                "monturas",
                "montura",
                "caballos",
                "caballo",
                "establo",
                "mulas",
                "animales de carga"
              ]
            },
            {
              "id": "biblioteca",
              "texto": "Biblioteca (Libros y Mapas)",
              "sinonimos": [
                "biblioteca",
                "libreria",
                "libros",
                "mapas"
              ]
            },
            {
              "id": "comerciante",
              "texto": "Comerciante",
              "sinonimos": [
                "comerciante",
                "mercader",
                "tienda",
                "comercio",
                "vendedor",
                "mercado"
              ]
            },
            {
              "id": "banco",
              "texto": "Banco",
              "sinonimos": [
                "banco",
                "prestamista",
                "banquero"
              ]
            },
            {
              "id": "templo",
              "texto": "Templo (rituales, bautizos, casamientos, etc.)",
              "sinonimos": [
                "templo",
                "iglesia",
                "sacerdote",
                "clerigo",
                "santuario"
              ]
            },
            {
              "id": "necromancia",
              "texto": "Necromancia / Resurrección",
              "sinonimos": [
                "necromante",
                "necromancia",
                "nigromante",
                "resurreccion"
              ]
            },
            {
              "id": "mensajeria",
              "texto": "Mensajería",
              "sinonimos": [
                "mensajeria",
                "mensajero",
                "mensajeros",
                "correo"
              ]
            },
            {
              "id": "burdel",
              "texto": "Burdel / Casa de Apuestas",
              "sinonimos": [
                "burdel",
                "casa de apuestas",
                "casino",
                "prostibulo",
                "apuestas"
              ]
            },
            {
              "id": "curandero",
              "texto": "Curandero",
              "sinonimos": [
                "curandero",
                "curandera",
                "sanador",
                "medico",
                "botica"
              ]
            },
            {
              "id": "universidad",
              "texto": "Universidad",
              "sinonimos": [
                "universidad",
                "academia",
                "colegio de magia"
              ]
            },
            {
              "id": "mercenarios",
              "texto": "Mercenarios",
              "sinonimos": [
                "mercenarios",
                "mercenario",
                "soldados de fortuna",
                "compania de mercenarios"
              ]
            }
          ]
        },
        {
          "id": "tamano",
          "texto": "Tamaño",
          "de": "tamano",
          "valores": [
            {
              "id": "asentamiento",
              "texto": "Campamento",
              "sinonimos": [
                "campamento"
              ]
            },
            {
              "id": "aldea",
              "texto": "Aldea",
              "sinonimos": [
                "aldea",
                "caserio"
              ]
            },
            {
              "id": "pueblo",
              "texto": "Pueblo",
              "sinonimos": [
                "pueblo"
              ]
            },
            {
              "id": "ciudad",
              "texto": "Ciudad",
              "sinonimos": [
                "ciudad"
              ]
            },
            {
              "id": "metropolis",
              "texto": "Metrópolis",
              "sinonimos": [
                "metropolis",
                "capital",
                "megalopolis"
              ]
            }
          ]
        }
      ],
      "resultados": [
        {
          "id": "si",
          "texto": "Lo encontrás",
          "si": "tirada >= celda[0]"
        },
        {
          "id": "no",
          "texto": "No lo encontrás"
        }
      ],
      "celdas": {
        "posada": {
          "asentamiento": [
            5
          ],
          "aldea": [
            5
          ],
          "pueblo": [
            3
          ],
          "ciudad": [
            2
          ],
          "metropolis": [
            1
          ]
        },
        "monturas": {
          "asentamiento": [
            11
          ],
          "aldea": [
            11
          ],
          "pueblo": [
            7
          ],
          "ciudad": [
            5
          ],
          "metropolis": [
            5
          ]
        },
        "biblioteca": {
          "asentamiento": [
            18
          ],
          "aldea": [
            17
          ],
          "pueblo": [
            13
          ],
          "ciudad": [
            9
          ],
          "metropolis": [
            6
          ]
        },
        "comerciante": {
          "asentamiento": [
            8
          ],
          "aldea": [
            7
          ],
          "pueblo": [
            4
          ],
          "ciudad": [
            2
          ],
          "metropolis": [
            1
          ]
        },
        "banco": {
          "asentamiento": [
            17
          ],
          "aldea": [
            14
          ],
          "pueblo": [
            10
          ],
          "ciudad": [
            8
          ],
          "metropolis": [
            6
          ]
        },
        "templo": {
          "asentamiento": [
            10
          ],
          "aldea": [
            10
          ],
          "pueblo": [
            8
          ],
          "ciudad": [
            6
          ],
          "metropolis": [
            6
          ]
        },
        "necromancia": {
          "asentamiento": [
            20
          ],
          "aldea": [
            19
          ],
          "pueblo": [
            17
          ],
          "ciudad": [
            16
          ],
          "metropolis": [
            16
          ]
        },
        "mensajeria": {
          "asentamiento": [
            19
          ],
          "aldea": [
            18
          ],
          "pueblo": [
            15
          ],
          "ciudad": [
            13
          ],
          "metropolis": [
            11
          ]
        },
        "burdel": {
          "asentamiento": [
            17
          ],
          "aldea": [
            16
          ],
          "pueblo": [
            11
          ],
          "ciudad": [
            9
          ],
          "metropolis": [
            7
          ]
        },
        "curandero": {
          "asentamiento": [
            18
          ],
          "aldea": [
            16
          ],
          "pueblo": [
            10
          ],
          "ciudad": [
            7
          ],
          "metropolis": [
            5
          ]
        },
        "universidad": {
          "asentamiento": [
            20
          ],
          "aldea": [
            20
          ],
          "pueblo": [
            15
          ],
          "ciudad": [
            14
          ],
          "metropolis": [
            13
          ]
        },
        "mercenarios": {
          "asentamiento": [
            19
          ],
          "aldea": [
            18
          ],
          "pueblo": [
            15
          ],
          "ciudad": [
            14
          ],
          "metropolis": [
            12
          ]
        }
      }
    },
    "loc_azar": {
      "nombre": "Punto de interés al azar en un asentamiento",
      "tipo": "cruzada",
      "dado": "d100",
      "respuesta": true,
      "grupo": "Exploración · Ciudad",
      "sinonimos": [
        "punto de interes al azar",
        "locacion al azar",
        "lugar al azar",
        "locacion aleatoria"
      ],
      "nota": "Variante propia. Según el tamaño del asentamiento, un d100 dice qué lugar encontrás.",
      "ejes": [
        {
          "id": "tamano",
          "texto": "Tamaño",
          "de": "tamano",
          "valores": [
            {
              "id": "asentamiento",
              "texto": "Campamento",
              "sinonimos": [
                "campamento"
              ]
            },
            {
              "id": "aldea",
              "texto": "Aldea",
              "sinonimos": [
                "aldea",
                "caserio"
              ]
            },
            {
              "id": "pueblo",
              "texto": "Pueblo",
              "sinonimos": [
                "pueblo"
              ]
            },
            {
              "id": "ciudad",
              "texto": "Ciudad",
              "sinonimos": [
                "ciudad"
              ]
            },
            {
              "id": "metropolis",
              "texto": "Metrópolis",
              "sinonimos": [
                "metropolis",
                "capital",
                "megalopolis"
              ]
            }
          ]
        }
      ],
      "resultados": [
        {
          "id": "posada",
          "texto": "Posada / Taberna",
          "rangos": {
            "asentamiento": "1-23",
            "aldea": "1-20",
            "pueblo": "1-15",
            "ciudad": "1-13",
            "metropolis": "1-12"
          }
        },
        {
          "id": "monturas",
          "texto": "Animales y Monturas",
          "rangos": {
            "asentamiento": "24-37",
            "aldea": "21-32",
            "pueblo": "16-26",
            "ciudad": "14-24",
            "metropolis": "13-22"
          }
        },
        {
          "id": "biblioteca",
          "texto": "Biblioteca (Libros y Mapas)",
          "rangos": {
            "asentamiento": "38-41",
            "aldea": "33-37",
            "pueblo": "27-32",
            "ciudad": "25-32",
            "metropolis": "23-31"
          }
        },
        {
          "id": "comerciante",
          "texto": "Comerciante",
          "rangos": {
            "asentamiento": "42-60",
            "aldea": "38-54",
            "pueblo": "33-46",
            "ciudad": "33-45",
            "metropolis": "32-43"
          }
        },
        {
          "id": "banco",
          "texto": "Banco",
          "rangos": {
            "asentamiento": "61-66",
            "aldea": "55-63",
            "pueblo": "47-55",
            "ciudad": "46-54",
            "metropolis": "44-52"
          }
        },
        {
          "id": "templo",
          "texto": "Templo (rituales, bautizos, casamientos, etc.)",
          "rangos": {
            "asentamiento": "67-82",
            "aldea": "64-77",
            "pueblo": "56-65",
            "ciudad": "55-64",
            "metropolis": "53-61"
          }
        },
        {
          "id": "necromancia",
          "texto": "Necromancia / Resurrección",
          "rangos": {
            "asentamiento": "83",
            "aldea": "78-79",
            "pueblo": "66-68",
            "ciudad": "65-67",
            "metropolis": "62-64"
          }
        },
        {
          "id": "mensajeria",
          "texto": "Mensajería",
          "rangos": {
            "asentamiento": "84-86",
            "aldea": "80-83",
            "pueblo": "69-73",
            "ciudad": "68-72",
            "metropolis": "65-70"
          }
        },
        {
          "id": "burdel",
          "texto": "Burdel / Casa de Apuestas",
          "rangos": {
            "asentamiento": "87-92",
            "aldea": "84-89",
            "pueblo": "74-81",
            "ciudad": "73-80",
            "metropolis": "71-79"
          }
        },
        {
          "id": "curandero",
          "texto": "Curandero",
          "rangos": {
            "asentamiento": "93-96",
            "aldea": "90-95",
            "pueblo": "82-90",
            "ciudad": "81-90",
            "metropolis": "80-89"
          }
        },
        {
          "id": "universidad",
          "texto": "Universidad",
          "rangos": {
            "asentamiento": "97",
            "aldea": "96",
            "pueblo": "91-95",
            "ciudad": "91-95",
            "metropolis": "90-94"
          }
        },
        {
          "id": "mercenarios",
          "texto": "Mercenarios",
          "rangos": {
            "asentamiento": "98-100",
            "aldea": "97-100",
            "pueblo": "96-100",
            "ciudad": "96-100",
            "metropolis": "95-100"
          }
        }
      ]
    },
    "int_quien": {
      "nombre": "Quién hay en la habitación",
      "tipo": "cruzada",
      "dado": "d6",
      "respuesta": true,
      "grupo": "Exploración · Ciudad",
      "sinonimos": [
        "quien hay"
      ],
      "nota": "Tabla propia. La usa el plano interior de un punto de interés al revelar cada habitación. La de entrada es la más concurrida (como sumar 2 al dado).",
      "ejes": [
        {
          "id": "sala",
          "texto": "Habitación",
          "valores": [
            {
              "id": "entrada",
              "texto": "La de entrada"
            },
            {
              "id": "otra",
              "texto": "Otra"
            }
          ]
        }
      ],
      "resultados": [
        {
          "id": "nadie",
          "texto": "No hay nadie",
          "rangos": {
            "otra": "1-2"
          }
        },
        {
          "id": "alguien",
          "texto": "Hay alguien",
          "rangos": {
            "entrada": "1-3",
            "otra": "3-5"
          }
        },
        {
          "id": "varias",
          "texto": "Hay varias personas",
          "rangos": {
            "entrada": "4-6",
            "otra": "6"
          }
        }
      ]
    }
  },
  "procedimientos": {
    "xp_pal_poblado": {
      "nombre": "Cómo es un poblado (palabras)",
      "descripcion": "A qué se dedica (PNJ) + Aspecto (Básico). Lo encadena el Poblado de «Terreno de la casilla».",
      "pasos": [
        {
          "tirar": "pn_identidad",
          "guardar": "a"
        },
        {
          "tirar": "palabras_aspecto",
          "guardar": "b"
        },
        {
          "devolver": {
            "texto": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "xp_pal_interes": {
      "nombre": "Cómo es un lugar de interés (palabras)",
      "descripcion": "Dos palabras de Lugares (Palabras por tema): qué es y cómo es lo decidís vos. Lo encadena el Lugar de interés de «Terreno de la casilla»; también «🔎 Cómo es» y el mapa.",
      "pasos": [
        {
          "tirar": "pt_lugares",
          "guardar": "a"
        },
        {
          "tirar": "pt_lugares",
          "guardar": "b",
          "repetir_si": "b.texto == a.texto"
        },
        {
          "devolver": {
            "texto": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "xp_pal_trampa": {
      "nombre": "Trampa de la mazmorra (palabras)",
      "descripcion": "Dos palabras de Trampas (Palabras por tema). Describe qué pasa, sin daño ni tiradas: eso lo resuelve tu juego.",
      "pasos": [
        {
          "tirar": "pt_trampas",
          "guardar": "a"
        },
        {
          "tirar": "pt_trampas",
          "guardar": "b",
          "repetir_si": "b.texto == a.texto"
        },
        {
          "decir": "xp_pal.trampa"
        },
        {
          "devolver": {
            "texto": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "xp_pal_peligro": {
      "nombre": "Peligro de la mazmorra (palabras)",
      "descripcion": "Dos palabras de Mazmorras (Palabras por tema). Sin daño ni tiradas: eso lo resuelve tu juego.",
      "pasos": [
        {
          "tirar": "pt_mazmorras",
          "guardar": "a"
        },
        {
          "tirar": "pt_mazmorras",
          "guardar": "b",
          "repetir_si": "b.texto == a.texto"
        },
        {
          "decir": "xp_pal.peligro"
        },
        {
          "devolver": {
            "texto": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "xp_pal_detalle": {
      "nombre": "Algo que llama la atención en la mazmorra (palabras)",
      "descripcion": "Dos palabras de Mazmorras (Palabras por tema).",
      "pasos": [
        {
          "tirar": "pt_mazmorras",
          "guardar": "a"
        },
        {
          "tirar": "pt_mazmorras",
          "guardar": "b",
          "repetir_si": "b.texto == a.texto"
        },
        {
          "decir": "xp_pal.detalle"
        },
        {
          "devolver": {
            "texto": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "xp_pal_objeto": {
      "nombre": "Un objeto en la mazmorra (palabras)",
      "descripcion": "Una palabra de Objetos (Palabras por tema) + Aspecto (Básico).",
      "pasos": [
        {
          "tirar": "pt_objetos",
          "guardar": "a"
        },
        {
          "tirar": "palabras_aspecto",
          "guardar": "b"
        },
        {
          "decir": "xp_pal.objeto"
        },
        {
          "devolver": {
            "texto": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "xp_pal_alguien": {
      "nombre": "Alguien o algo en la mazmorra (palabras)",
      "descripcion": "Acción + Tema (Básico): qué hace o qué busca.",
      "pasos": [
        {
          "tirar": "palabras_accion",
          "guardar": "a"
        },
        {
          "tirar": "palabras_tema",
          "guardar": "b"
        },
        {
          "decir": "xp_pal.alguien"
        },
        {
          "devolver": {
            "texto": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "xp_pal_como": {
      "nombre": "Cómo es un rasgo de la mazmorra (palabras)",
      "descripcion": "Aspecto + Ánimo (Básico). Lo encadenan los rasgos propios de cada tipo en «Contenido de la sala».",
      "pasos": [
        {
          "tirar": "palabras_aspecto",
          "guardar": "a"
        },
        {
          "tirar": "palabras_animo",
          "guardar": "b"
        },
        {
          "decir": "xp_pal.como"
        },
        {
          "devolver": {
            "texto": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "xp_pal_guarida": {
      "nombre": "Una guarida en la mazmorra (palabras)",
      "descripcion": "Acción + Tema (Básico): qué hace o qué busca lo que vive acá.",
      "pasos": [
        {
          "tirar": "palabras_accion",
          "guardar": "a"
        },
        {
          "tirar": "palabras_tema",
          "guardar": "b"
        },
        {
          "decir": "xp_pal.guarida"
        },
        {
          "devolver": {
            "texto": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "vj_rasgo": {
      "nombre": "Cómo es el rasgo de la casilla",
      "tipo_interpretacion": "lugar",
      "descripcion": "Cómo es el rasgo de la casilla (río, lago, quebrada, lugar de interés, arboleda, claro, desmonte o peñascal), en palabras, y lo guarda en su campo «Cómo es»: Aspecto + Ánimo del Básico; un lugar de interés, dos palabras de Lugares (Palabras por tema). Con auto = true (lo usa «Entrar en la casilla») solo lo hace si todavía no tiene y no avisa si el rasgo no tiene descripción; si no, vuelve a tirar, y si ya había una descripción pregunta antes de reemplazarla.",
      "pasos": [
        {
          "fijar": "nombre",
          "valor": "entrada.lugar || ultimo.lugares"
        },
        {
          "buscar": "lugares",
          "nombre": "{nombre}",
          "guardar": "pl"
        },
        {
          "fijar": "pr",
          "valor": "pl ? pl.campos.principal : ''"
        },
        {
          "fijar": "tabla",
          "valor": "pr == 'interes' ? 'interes' : (pr == 'rio' || pr == 'lago' || pr == 'barranco' || pr == 'bosquecillo' || pr == 'claro' || pr == 'tala' || pr == 'afloramiento' ? 'palabras' : '')"
        },
        {
          "si": "!pl || vacio(tabla)",
          "entonces": [
            {
              "si": "!auto",
              "entonces": [
                {
                  "decir": "vj.rasgo_sin_tabla",
                  "tipo": "ayuda"
                }
              ]
            }
          ],
          "sino": [
            {
              "si": "!auto || vacio(pl.campos.detalle)",
              "entonces": [
                {
                  "fijar": "pisar",
                  "valor": "'si'"
                },
                {
                  "si": "!vacio(pl.campos.detalle)",
                  "entonces": [
                    {
                      "preguntar": "vj.rasgo_pisar",
                      "guardar": "pisar",
                      "opciones": [
                        {
                          "id": "si",
                          "texto": "Sí, tirar y reemplazarla"
                        },
                        {
                          "id": "no",
                          "texto": "No, dejar la que está"
                        }
                      ]
                    }
                  ]
                },
                {
                  "si": "pisar == 'si'",
                  "entonces": [
                    {
                      "fijar": "x",
                      "valor": "''"
                    },
                    {
                      "si": "tabla == 'palabras'",
                      "entonces": [
                        {
                          "llamar": "bas_sig_descripcion",
                          "guardar": "r"
                        }
                      ],
                      "sino": [
                        {
                          "llamar": "xp_pal_interes",
                          "guardar": "r"
                        }
                      ]
                    },
                    {
                      "fijar": "det",
                      "valor": "x ? r.texto + ': ' + x.texto : r.texto"
                    },
                    {
                      "actualizar": "lugares",
                      "elemento": "pl",
                      "campos": {
                        "detalle": "det"
                      },
                      "silencioso": true
                    },
                    {
                      "decir": "vj.rasgo"
                    }
                  ],
                  "sino": [
                    {
                      "decir": "vj.rasgo_sin_cambios",
                      "tipo": "ayuda"
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    },
    "mapa_mazmorra_entrada": {
      "nombre": "Entrada de una mazmorra del mapa",
      "descripcion": "Lo usa el generador de mapas para dibujar la primera zona (pasillo, sala, puerta…) de cada mazmorra, igual que «Agregar mazmorra». La cantidad de salas no se tira acá, sino con la primera tirada adentro o al «Generar» (ver mz_limite).",
      "pasos": [
        {
          "fijar": "tmz",
          "valor": "vacio(entrada.mz_tipo) || entrada.mz_tipo == 'neutro' ? 'fortaleza' : entrada.mz_tipo",
          "silencioso": true
        },
        {
          "tirar": "xp_mz_entrada",
          "ejes": {
            "tipo": "tmz"
          },
          "guardar": "ini",
          "repetir_si": "ini.datos.escalera && escalera_no_entra(ini.datos.escalera)",
          "motivo": "{escalera_no_entra(ini.datos.escalera)}",
          "silencioso": true
        }
      ]
    },
    "mz_cambiar": {
      "nombre": "Cambiar mazmorra",
      "descripcion": "Reemplaza la mazmorra de la casilla (entrada.mazmorra) por una nueva: pide confirmar, tacha la vieja y arma otra con «Mazmorra nueva».",
      "pasos": [
        {
          "buscar": "lugares",
          "nombre": "{entrada.mazmorra}",
          "guardar": "pv"
        },
        {
          "si": "!pv",
          "entonces": [
            {
              "llamar": "mz_nueva"
            }
          ],
          "sino": [
            {
              "preguntar": "mz.confirmar_cambio",
              "opciones": [
                {
                  "id": "no",
                  "texto": "No, dejarla"
                },
                {
                  "id": "si",
                  "texto": "Sí, reemplazarla"
                }
              ],
              "guardar": "conf"
            },
            {
              "si": "conf == 'si'",
              "entonces": [
                {
                  "actualizar": "lugares",
                  "elemento": "pv",
                  "cerrado": "true",
                  "silencioso": true
                },
                {
                  "llamar": "mz_nueva"
                }
              ],
              "sino": [
                {
                  "decir": "mz.no_cambiada",
                  "tipo": "ayuda"
                }
              ]
            }
          ]
        }
      ]
    },
    "mapa_mazmorra": {
      "nombre": "Mazmorra de una casilla del mapa",
      "descripcion": "Lo usa el generador de mapas: tipo (nombre y campo «Tipo de mazmorra») y tamaño de una mazmorra. La entrada, las salas y el plano se arman al entrar, con las tiradas de mazmorra.",
      "pasos": [
        {
          "tirar": "xp_mz_tipo",
          "guardar": "ti",
          "silencioso": true
        },
        {
          "tirar": "xp_mz_tamano",
          "ejes": {
            "tipo": "ti.datos.id"
          },
          "guardar": "t",
          "silencioso": true
        },
        {
          "devolver": {
            "nombre": "ti.texto",
            "notas": "'Mazmorra: ' + minuscula(ti.texto) + '. ' + t.texto",
            "mz_tipo": "ti.datos.id"
          }
        }
      ]
    },
    "mt_interiores": {
      "nombre": "Cómo es por dentro",
      "descripcion": "Dos palabras de cómo es por dentro una vivienda o un local (tabla Lugares, de Palabras por tema), para interpretarlas juntas.",
      "pasos": [
        {
          "tirar": "pt_lugares",
          "guardar": "a"
        },
        {
          "tirar": "pt_lugares",
          "guardar": "b",
          "repetir_si": "b.texto == a.texto"
        },
        {
          "decir": "mt.interiores"
        },
        {
          "devolver": {
            "texto": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "mt_silaba_con_vocal": {
      "nombre": "Sílaba de un nombre, con vocal si le falta",
      "descripcion": "Lo usan los nombres al azar (PNJ, asentamiento) armados con sílabas de la tabla Sílabas de nombres (paquete PNJ). Una sílaba sin vocal (Pr, Kr, Th, Z…) seguida de consonante recibe una vocal al azar: después de la primera letra (Pr → Par, Per…), o al final si es una sola letra o termina en h (Z → Za, Th → Tha). Al final del nombre cambian si van después de consonante (Ahg + z → Ahgza) o si son de dos letras sin h (Ee + kr → Eekar); después de vocal quedan (Leeth, Ash). Recibe s (la sílaba, en minúsculas), antes y despues (la letra vecina, o '').",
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
    },
    "mapa_casilla": {
      "nombre": "Rasgo principal de una casilla del mapa",
      "descripcion": "Lo usa el generador de mapas: tira en «Terreno de la casilla» (Exploración) para el terreno de la casilla y devuelve si hay algo notable.",
      "pasos": [
        {
          "tirar": "xp_terreno",
          "ejes": {
            "terreno": "entrada.terreno"
          },
          "guardar": "r",
          "silencioso": true
        },
        {
          "devolver": {
            "notable": "r.datos.rasgo ? 1 : 0",
            "titulo": "r.datos.rasgo ? r.datos.corto : ''",
            "detalle": "r.datos.rasgo ? r.texto : ''"
          }
        }
      ]
    },
    "mapa_detalle": {
      "nombre": "Detalle de un rasgo de una casilla del mapa",
      "descripcion": "Lo usa «Completar esta casilla» cuando la casilla ya tiene un rasgo (asentamiento, río, lago…): cómo es, en palabras. Asentamiento: A qué se dedica (PNJ) + Aspecto; lugar de interés: qué clase es (Exploración) y sus palabras; los demás: Aspecto + Ánimo (Básico). Recibe entrada.tipo.",
      "pasos": [
        {
          "fijar": "det",
          "valor": "''"
        },
        {
          "fijar": "x",
          "valor": "''"
        },
        {
          "si": "entrada.tipo == 'asentamiento'",
          "entonces": [
            {
              "tirar": "pn_identidad",
              "guardar": "a",
              "silencioso": true
            },
            {
              "tirar": "palabras_aspecto",
              "guardar": "b",
              "silencioso": true
            },
            {
              "fijar": "det",
              "valor": "a.texto + ' / ' + b.texto"
            }
          ]
        },
        {
          "si": "entrada.tipo == 'interes'",
          "entonces": [
            {
              "tirar": "pt_lugares",
              "guardar": "a",
              "silencioso": true
            },
            {
              "tirar": "pt_lugares",
              "guardar": "b",
              "silencioso": true,
              "repetir_si": "b.texto == a.texto"
            },
            {
              "fijar": "det",
              "valor": "a.texto + ' / ' + b.texto"
            }
          ]
        },
        {
          "si": "entrada.tipo == 'rio' || entrada.tipo == 'lago' || entrada.tipo == 'barranco' || entrada.tipo == 'colinas' || entrada.tipo == 'pantano' || entrada.tipo == 'bosquecillo' || entrada.tipo == 'claro' || entrada.tipo == 'tala' || entrada.tipo == 'afloramiento'",
          "entonces": [
            {
              "tirar": "palabras_aspecto",
              "guardar": "a",
              "silencioso": true
            },
            {
              "tirar": "palabras_animo",
              "guardar": "b",
              "silencioso": true
            },
            {
              "fijar": "det",
              "valor": "a.texto + ' / ' + b.texto"
            }
          ]
        },
        {
          "devolver": {
            "detalle": "det"
          }
        }
      ]
    },
    "mapa_rio": {
      "nombre": "Detalle de un río del mapa",
      "descripcion": "Lo usa el generador de mapas (nivel completo): cómo es cada río, en palabras (Aspecto + Ánimo del Básico).",
      "pasos": [
        {
          "tirar": "palabras_aspecto",
          "guardar": "a",
          "silencioso": true
        },
        {
          "tirar": "palabras_animo",
          "guardar": "b",
          "silencioso": true
        },
        {
          "devolver": {
            "detalle": "a.texto + ' / ' + b.texto"
          }
        }
      ]
    },
    "loc_tamano": {
      "nombre": "Tamaño del asentamiento",
      "pasos": [
        {
          "fijar": "nombre",
          "valor": "entrada.lugar || ultimo.lugares"
        },
        {
          "buscar": "lugares",
          "nombre": "{nombre}",
          "subir": "dentro",
          "hasta": "tamano",
          "guardar": "pl"
        },
        {
          "fijar": "tam",
          "valor": "entrada.tamano || (pl ? pl.campos.tamano : '')"
        },
        {
          "si": "vacio(tam)",
          "entonces": [
            {
              "preguntar": "loc.tamano_pregunta",
              "guardar": "tam",
              "opciones": [
                {
                  "id": "asentamiento",
                  "texto": "Campamento"
                },
                {
                  "id": "aldea",
                  "texto": "Aldea"
                },
                {
                  "id": "pueblo",
                  "texto": "Pueblo"
                },
                {
                  "id": "ciudad",
                  "texto": "Ciudad"
                },
                {
                  "id": "metropolis",
                  "texto": "Metrópolis"
                }
              ]
            },
            {
              "si": "pl && !vacio(tam)",
              "entonces": [
                {
                  "actualizar": "lugares",
                  "elemento": "pl",
                  "campos": {
                    "tamano": "tam"
                  },
                  "silencioso": true
                },
                {
                  "decir": "loc.guardar_tamano",
                  "tipo": "ayuda"
                }
              ]
            }
          ]
        },
        {
          "devolver": "tam"
        }
      ]
    },
    "as_nombre_azar": {
      "nombre": "Nombre de asentamiento al azar",
      "descripcion": "Arma un nombre juntando 2 o 3 sílabas de la tabla Sílabas de nombres (paquete PNJ); ignora las sílabas de más de 4 letras y las que dejarían 4 consonantes seguidas; a las sílabas sin vocal les agrega una cuando hace falta (ver «Sílaba de un nombre, con vocal si le falta»); con una sola sílaba, o si queda sin vocal, termina en «ia». Es un borrador: el nombre se cambia en la ficha.",
      "pasos": [
        {
          "fijar": "nom",
          "valor": "''"
        },
        {
          "fijar": "s1",
          "valor": "''"
        },
        {
          "fijar": "s2",
          "valor": "''"
        },
        {
          "fijar": "s3",
          "valor": "''"
        },
        {
          "fijar": "k",
          "valor": "0"
        },
        {
          "repetir": 8,
          "pasos": [
            {
              "tirar": "pn_silabas",
              "guardar": "s",
              "silencioso": true
            },
            {
              "si": "k < 3 && s.texto.length <= 4 && !coincide(nom + s.texto, '[^aeiouy]{4}')",
              "entonces": [
                {
                  "fijar": "nom",
                  "valor": "nom + minuscula(s.texto)"
                },
                {
                  "si": "k == 0",
                  "entonces": [
                    {
                      "fijar": "s1",
                      "valor": "minuscula(s.texto)"
                    }
                  ]
                },
                {
                  "si": "k == 1",
                  "entonces": [
                    {
                      "fijar": "s2",
                      "valor": "minuscula(s.texto)"
                    }
                  ]
                },
                {
                  "si": "k == 2",
                  "entonces": [
                    {
                      "fijar": "s3",
                      "valor": "minuscula(s.texto)"
                    }
                  ]
                },
                {
                  "fijar": "k",
                  "valor": "k + 1"
                }
              ]
            }
          ]
        },
        {
          "si": "k < 2",
          "entonces": [
            {
              "fijar": "s2",
              "valor": "'ia'"
            }
          ]
        },
        {
          "llamar": "mt_silaba_con_vocal",
          "con": {
            "s": "s1",
            "antes": "''",
            "despues": "parte(s2, 0, 1)"
          },
          "guardar": "a1"
        },
        {
          "llamar": "mt_silaba_con_vocal",
          "con": {
            "s": "s2",
            "antes": "parte(a1, -1)",
            "despues": "parte(s3, 0, 1)"
          },
          "guardar": "a2"
        },
        {
          "llamar": "mt_silaba_con_vocal",
          "con": {
            "s": "s3",
            "antes": "parte(a2, -1)",
            "despues": "''"
          },
          "guardar": "a3"
        },
        {
          "fijar": "nom",
          "valor": "a1 + a2 + a3"
        },
        {
          "si": "!coincide(nom, '[aeiouy]')",
          "entonces": [
            {
              "fijar": "nom",
              "valor": "nom + 'ia'"
            }
          ]
        },
        {
          "devolver": "mayuscula(nom)"
        }
      ]
    },
    "as_presentar": {
      "nombre": "Presentar el asentamiento",
      "descripcion": "Le pone nombre y tamaño a un asentamiento recién descubierto (la casilla donde estás) y tira dos palabras de cómo es (Aspecto + Ánimo del Básico), que quedan como nota en su ficha. Del tamaño salen sus puntos de interés. Con auto = true (lo usa «Entrar en la casilla») no hace nada si ya está presentado.",
      "sinonimos": [
        "presentar asentamiento",
        "nombrar asentamiento"
      ],
      "pasos": [
        {
          "fijar": "nombre",
          "valor": "entrada.lugar || ultimo.lugares"
        },
        {
          "buscar": "lugares",
          "nombre": "{nombre}",
          "guardar": "pl"
        },
        {
          "si": "!pl",
          "entonces": [
            {
              "decir": "as.sin_lugar",
              "tipo": "ayuda"
            }
          ],
          "sino": [
            {
              "fijar": "gen",
              "valor": "vacio(pl.nombre) || contiene(pl.nombre, 'asentamiento') || minuscula(pl.nombre) == 'campamento' || minuscula(pl.nombre) == 'aldea' || minuscula(pl.nombre) == 'pueblo' || minuscula(pl.nombre) == 'ciudad' || minuscula(pl.nombre) == 'metropolis' || minuscula(pl.nombre) == 'metrópolis'"
            },
            {
              "fijar": "tam",
              "valor": "pl.campos.tamano"
            },
            {
              "fijar": "tamtxt",
              "valor": "tam == 'asentamiento' ? 'Campamento' : tam == 'metropolis' ? 'Metrópolis' : mayuscula(tam)"
            },
            {
              "si": "!gen && !vacio(tam) && !auto",
              "entonces": [
                {
                  "capacidad": "lugares",
                  "de": "pl",
                  "guardar": "cap"
                },
                {
                  "decir": "as.ya",
                  "tipo": "ayuda"
                },
                {
                  "preguntar": "as.pregunta_reemplazar",
                  "opciones": [
                    {
                      "id": "no",
                      "texto": "No, dejarlo"
                    },
                    {
                      "id": "si",
                      "texto": "Sí, uno nuevo"
                    }
                  ],
                  "guardar": "reemp"
                },
                {
                  "si": "reemp == 'si'",
                  "entonces": [
                    {
                      "preguntar": "as.confirmar_reemplazo",
                      "opciones": [
                        {
                          "id": "si",
                          "texto": "Sí, reemplazarlo"
                        }
                      ],
                      "guardar": "conf"
                    },
                    {
                      "si": "conf == 'si'",
                      "entonces": [
                        {
                          "fijar": "n",
                          "valor": "cap ? cantidad(cap.ocupados) : 0"
                        },
                        {
                          "repetir": "min(n, 50)",
                          "pasos": [
                            {
                              "actualizar": "lugares",
                              "elemento": "cap.ocupados[vuelta - 1]",
                              "cerrado": "true",
                              "silencioso": true
                            }
                          ]
                        },
                        {
                          "repetir": "max(n - 50, 0)",
                          "pasos": [
                            {
                              "actualizar": "lugares",
                              "elemento": "cap.ocupados[vuelta + 49]",
                              "cerrado": "true",
                              "silencioso": true
                            }
                          ]
                        },
                        {
                          "actualizar": "lugares",
                          "elemento": "pl",
                          "notas": "Antes había otro asentamiento acá: {pl.nombre} ({minuscula(tamtxt)}){n == 1 ? '; su punto de interés quedó tachado' : n > 1 ? '; sus ' + n + ' puntos de interés quedaron tachados' : ''}.",
                          "silencioso": true
                        },
                        {
                          "decir": "as.reemplazado",
                          "tipo": "ayuda"
                        },
                        {
                          "fijar": "gen",
                          "valor": "true"
                        },
                        {
                          "fijar": "tam",
                          "valor": "''"
                        }
                      ],
                      "sino": [
                        {
                          "decir": "as.no_reemplazado",
                          "tipo": "ayuda"
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            {
              "si": "!gen && !vacio(tam)",
              "entonces": [],
              "sino": [
                {
                  "fijar": "nom",
                  "valor": "pl.nombre"
                },
                {
                  "si": "gen",
                  "entonces": [
                    {
                      "preguntar": "as.pregunta_nombre",
                      "libre": true,
                      "opciones": [
                        {
                          "id": "__azar",
                          "texto": "🎲 Al azar"
                        }
                      ],
                      "guardar": "resp"
                    },
                    {
                      "si": "vacio(resp) || resp == '__azar'",
                      "entonces": [
                        {
                          "llamar": "as_nombre_azar",
                          "guardar": "nom"
                        }
                      ],
                      "sino": [
                        {
                          "fijar": "nom",
                          "valor": "resp"
                        }
                      ]
                    },
                    {
                      "buscar": "lugares",
                      "nombre": "{nom}",
                      "guardar": "otro"
                    },
                    {
                      "si": "otro && otro.id != pl.id",
                      "entonces": [
                        {
                          "decir": "as.nombre_repetido",
                          "tipo": "ayuda"
                        },
                        {
                          "fijar": "nom",
                          "valor": "nom + ' (' + (pl.campos.codigo || 'otro') + ')'"
                        }
                      ]
                    }
                  ]
                },
                {
                  "si": "vacio(tam)",
                  "entonces": [
                    {
                      "preguntar": "as.pregunta_tamano",
                      "opciones": [
                        {
                          "id": "asentamiento",
                          "texto": "Campamento"
                        },
                        {
                          "id": "aldea",
                          "texto": "Aldea"
                        },
                        {
                          "id": "pueblo",
                          "texto": "Pueblo"
                        },
                        {
                          "id": "ciudad",
                          "texto": "Ciudad"
                        },
                        {
                          "id": "metropolis",
                          "texto": "Metrópolis"
                        },
                        {
                          "id": "__azar",
                          "texto": "🎲 Al azar"
                        }
                      ],
                      "guardar": "tam"
                    },
                    {
                      "si": "tam == '__azar'",
                      "entonces": [
                        {
                          "tirar": "as_tam_azar",
                          "guardar": "t"
                        },
                        {
                          "fijar": "tam",
                          "valor": "t.id"
                        }
                      ]
                    }
                  ]
                },
                {
                  "fijar": "tamtxt",
                  "valor": "tam == 'asentamiento' ? 'Campamento' : tam == 'metropolis' ? 'Metrópolis' : mayuscula(tam)"
                },
                {
                  "llamar": "bas_sig_descripcion",
                  "tipo_interpretacion": "lugar",
                  "guardar": "d"
                },
                {
                  "actualizar": "lugares",
                  "elemento": "pl",
                  "nombre": "{nom}",
                  "notas": "Cómo es: {d.texto}.",
                  "campos": {
                    "tamano": "tam",
                    "principal": "'asentamiento'"
                  }
                },
                {
                  "buscar": "lugares",
                  "id": "pl.id",
                  "guardar": "pl"
                },
                {
                  "capacidad": "lugares",
                  "de": "pl",
                  "guardar": "cap"
                },
                {
                  "decir": "as.presentado"
                },
                {
                  "decir": "as.siguiente",
                  "tipo": "ayuda"
                }
              ]
            }
          ]
        }
      ]
    },
    "as_cupo": {
      "nombre": "Hacer lugar en la Tabla de la Zona",
      "descripcion": "Antes de buscar un punto de interés: si el asentamiento ya tiene todos los que admite su tamaño, deja elegir cuál liberar (se tacha, no se borra). Devuelve true si se puede seguir. Recibe asent (el nombre del asentamiento).",
      "pasos": [
        {
          "buscar": "lugares",
          "nombre": "{asent}",
          "guardar": "pl"
        },
        {
          "capacidad": "lugares",
          "de": "pl",
          "guardar": "cap"
        },
        {
          "fijar": "ok",
          "valor": "true"
        },
        {
          "si": "cap && cap.llena",
          "entonces": [
            {
              "decir": "as.llena",
              "tipo": "ayuda"
            },
            {
              "preguntar": "as.pregunta_liberar",
              "opciones_de": "cap.ocupados",
              "opciones": [
                {
                  "id": "__no",
                  "texto": "No liberar ninguno"
                }
              ],
              "guardar": "x"
            },
            {
              "si": "vacio(x) || x == '__no'",
              "entonces": [
                {
                  "fijar": "ok",
                  "valor": "false"
                },
                {
                  "decir": "as.no_libera",
                  "tipo": "ayuda"
                }
              ],
              "sino": [
                {
                  "buscar": "lugares",
                  "id": "x",
                  "guardar": "el"
                },
                {
                  "actualizar": "lugares",
                  "elemento": "el",
                  "cerrado": "true"
                },
                {
                  "decir": "as.liberado",
                  "tipo": "ayuda"
                }
              ]
            }
          ]
        },
        {
          "devolver": "ok"
        }
      ]
    },
    "loc_buscar": {
      "nombre": "Buscar un lugar en el asentamiento",
      "sinonimos": [
        "buscar lugar"
      ],
      "pasos": [
        {
          "fijar": "tipo",
          "valor": "entrada.tipo"
        },
        {
          "fijar": "asent",
          "valor": "entrada.lugar || ultimo.lugares"
        },
        {
          "buscar": "lugares",
          "nombre": "{asent}",
          "subir": "dentro",
          "hasta": "tamano",
          "guardar": "plugar"
        },
        {
          "si": "plugar",
          "entonces": [
            {
              "fijar": "asent",
              "valor": "plugar.campos.codigo || plugar.nombre"
            }
          ]
        },
        {
          "si": "vacio(tipo)",
          "entonces": [
            {
              "preguntar": "loc.tipo_pregunta",
              "guardar": "tipo",
              "opciones": [
                {
                  "id": "posada",
                  "texto": "Posada / Taberna"
                },
                {
                  "id": "monturas",
                  "texto": "Animales y Monturas"
                },
                {
                  "id": "biblioteca",
                  "texto": "Biblioteca (Libros y Mapas)"
                },
                {
                  "id": "comerciante",
                  "texto": "Comerciante"
                },
                {
                  "id": "banco",
                  "texto": "Banco"
                },
                {
                  "id": "templo",
                  "texto": "Templo (rituales, bautizos, casamientos, etc.)"
                },
                {
                  "id": "necromancia",
                  "texto": "Necromancia / Resurrección"
                },
                {
                  "id": "mensajeria",
                  "texto": "Mensajería"
                },
                {
                  "id": "burdel",
                  "texto": "Burdel / Casa de Apuestas"
                },
                {
                  "id": "curandero",
                  "texto": "Curandero"
                },
                {
                  "id": "universidad",
                  "texto": "Universidad"
                },
                {
                  "id": "mercenarios",
                  "texto": "Mercenarios"
                }
              ]
            }
          ]
        },
        {
          "llamar": "loc_tamano",
          "guardar": "tam"
        },
        {
          "si": "vacio(tam) || vacio(tipo)",
          "entonces": [
            {
              "decir": "loc.sin_datos",
              "tipo": "ayuda"
            }
          ],
          "sino": [
            {
              "llamar": "as_cupo",
              "con": {
                "asent": "asent"
              },
              "guardar": "hay"
            },
            {
              "si": "hay",
              "entonces": [
                {
                  "tirar": "loc_buscar",
                  "conservar_al_repetir": "r.id == 'si'",
                  "boton_repetir": "Tirar otros datos del lugar",
                  "ayuda_repetir": "Ya lo encontraste: eso se mantiene. Se vuelven a tirar el nombre y los datos del lugar.",
                  "ejes": {
                    "lugar": "tipo",
                    "tamano": "tam"
                  },
                  "guardar": "r"
                },
                {
                  "decir": "loc.busca_{r.id}"
                },
                {
                  "si": "r.id == 'si'",
                  "entonces": [
                    {
                      "llamar": "loc_nombre",
                      "con": {
                        "tipo": "tipo",
                        "texto": "r.ejes.lugar"
                      },
                      "guardar": "nom"
                    },
                    {
                      "llamar": "bas_sig_descripcion",
                      "guardar": "d"
                    },
                    {
                      "decir": "loc.como_es"
                    },
                    {
                      "sugerir": "lugares",
                      "nombre": "{nom}",
                      "notas": "{r.ejes.lugar}. Encontrado en {minuscula(r.ejes.tamano)}. Cómo es: {d.texto}.",
                      "campos": {
                        "dentro": "plugar ? plugar.id : ''",
                        "loc_tipo": "tipo"
                      }
                    },
                    {
                      "si": "tipo == 'posada'",
                      "entonces": [
                        {
                          "decir": "loc.posada_nombre",
                          "tipo": "ayuda"
                        }
                      ],
                      "sino": [
                        {
                          "decir": "as.anotar",
                          "tipo": "ayuda"
                        }
                      ]
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    },
    "loc_azar": {
      "nombre": "Punto de interés al azar",
      "sinonimos": [
        "punto de interes al azar",
        "locacion al azar",
        "lugar al azar"
      ],
      "pasos": [
        {
          "fijar": "asent",
          "valor": "entrada.lugar || ultimo.lugares"
        },
        {
          "buscar": "lugares",
          "nombre": "{asent}",
          "subir": "dentro",
          "hasta": "tamano",
          "guardar": "plugar"
        },
        {
          "si": "plugar",
          "entonces": [
            {
              "fijar": "asent",
              "valor": "plugar.campos.codigo || plugar.nombre"
            }
          ]
        },
        {
          "llamar": "loc_tamano",
          "guardar": "tam"
        },
        {
          "si": "vacio(tam)",
          "entonces": [
            {
              "decir": "loc.sin_datos",
              "tipo": "ayuda"
            }
          ],
          "sino": [
            {
              "llamar": "as_cupo",
              "con": {
                "asent": "asent"
              },
              "guardar": "hay"
            },
            {
              "si": "hay",
              "entonces": [
                {
                  "tirar": "loc_azar",
                  "ejes": {
                    "tamano": "tam"
                  },
                  "guardar": "r"
                },
                {
                  "decir": "loc.azar"
                },
                {
                  "llamar": "loc_nombre",
                  "con": {
                    "tipo": "r.id",
                    "texto": "r.texto"
                  },
                  "guardar": "nom"
                },
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "d"
                },
                {
                  "decir": "loc.como_es"
                },
                {
                  "sugerir": "lugares",
                  "nombre": "{nom}",
                  "notas": "{r.texto}. Encontrado en {minuscula(r.ejes.tamano)}. Cómo es: {d.texto}.",
                  "campos": {
                    "dentro": "plugar ? plugar.id : ''",
                    "loc_tipo": "r.id"
                  }
                },
                {
                  "si": "r.id == 'posada'",
                  "entonces": [
                    {
                      "decir": "loc.posada_nombre",
                      "tipo": "ayuda"
                    }
                  ],
                  "sino": [
                    {
                      "decir": "as.anotar",
                      "tipo": "ayuda"
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    },
    "loc_nombre": {
      "nombre": "Nombre de un lugar del asentamiento",
      "descripcion": "Sugiere un nombre según el tipo de lugar (variables tipo: posada, templo, banco…, y texto: cómo se llama el tipo). La posada usa «Nombre de taberna»; los demás llevan solo el tipo, sin lo que va entre paréntesis («Templo», «Biblioteca»), para que el jugador le ponga el suyo: desde el 2026-12-10 no hay listas de nombres por tipo (el jugador no las quiere). Se cambia antes de anotar o en la ficha.",
      "pasos": [
        {
          "si": "tipo == 'posada'",
          "entonces": [
            {
              "llamar": "exp_taberna_nombre",
              "guardar": "nom"
            }
          ],
          "sino": [
            {
              "fijar": "nom",
              "valor": "antes(texto, '(')"
            }
          ]
        },
        {
          "devolver": "nom"
        }
      ]
    },
    "as_evento": {
      "nombre": "¿Pasa algo? (asentamiento)",
      "tipo_interpretacion": "oraculo",
      "descripcion": "Pregunta al oráculo si pasa algo en el asentamiento (probabilidad de Opciones o la que elijas) y muestra su respuesta tal cual (sí, no, «pero» o excepcional). Si es un sí (también «sí, pero» y excepcional), tira lo que diga «Qué se tira cuando pasa algo…» (por defecto, un evento aleatorio con sus tablas de significado).",
      "pasos": [
        {
          "fijar": "prob",
          "valor": "entrada.probabilidad || opciones.as_prob_evento"
        },
        {
          "tirar": "oraculo",
          "ejes": {
            "probabilidad": "prob"
          },
          "guardar": "r"
        },
        {
          "si": "r.id == 'si_pero'",
          "entonces": [
            {
              "ayuda_evento": "si_pero"
            }
          ]
        },
        {
          "si": "r.id == 'no_pero'",
          "entonces": [
            {
              "ayuda_evento": "no_pero"
            }
          ]
        },
        {
          "si": "r.id == 'si' || r.id == 'si_exc' || r.id == 'si_pero'",
          "entonces": [
            {
              "decir": "as.evento_si"
            },
            {
              "llamar": "{opciones.ex_encuentro}",
              "tipo_interpretacion": "suceso"
            }
          ],
          "sino": [
            {
              "decir": "as.evento_no"
            }
          ]
        },
        {
          "llamar": "bas_chequear_evento",
          "con": {
            "tirada": "r.tirada"
          }
        }
      ]
    },
    "exp_campamento": {
      "nombre": "Acampar y descansar",
      "sinonimos": [
        "campamento",
        "acampar"
      ],
      "pasos": [
        {
          "decir": "camp.pregunta",
          "tipo": "ayuda"
        },
        {
          "tirar": "oraculo",
          "guardar": "r"
        },
        {
          "si": "r.id == 'si_pero'",
          "entonces": [
            {
              "ayuda_evento": "si_pero"
            }
          ]
        },
        {
          "si": "r.id == 'no_pero'",
          "entonces": [
            {
              "ayuda_evento": "no_pero"
            }
          ]
        },
        {
          "si": "r.id == 'si' || r.id == 'si_exc' || r.id == 'si_pero'",
          "entonces": [
            {
              "llamar": "bas_significado",
              "guardar": "p"
            },
            {
              "decir": "camp.molestan"
            }
          ],
          "sino": [
            {
              "decir": "camp.tranquilo"
            }
          ]
        },
        {
          "llamar": "bas_chequear_evento",
          "con": {
            "tirada": "r.tirada"
          }
        }
      ]
    },
    "exp_terreno": {
      "nombre": "Explorar terreno salvaje",
      "sinonimos": [
        "explorar",
        "exploracion",
        "explorar terreno"
      ],
      "pasos": [
        {
          "fijar": "nombre",
          "valor": "entrada.lugar || ultimo.lugares"
        },
        {
          "buscar": "lugares",
          "nombre": "{nombre}",
          "guardar": "pl"
        },
        {
          "fijar": "terreno",
          "valor": "entrada.terreno || (pl ? pl.campos.terreno : '')"
        },
        {
          "si": "vacio(terreno)",
          "entonces": [
            {
              "preguntar": "exp.terreno_pregunta",
              "guardar": "terreno",
              "opciones": [
                {
                  "id": "artico",
                  "texto": "Ártico"
                },
                {
                  "id": "costa",
                  "texto": "Costa"
                },
                {
                  "id": "desierto",
                  "texto": "Desierto"
                },
                {
                  "id": "bosque",
                  "texto": "Bosque / jungla"
                },
                {
                  "id": "pradera",
                  "texto": "Pradera / llanura"
                },
                {
                  "id": "colinas",
                  "texto": "Colinas"
                },
                {
                  "id": "montanas",
                  "texto": "Montañas"
                },
                {
                  "id": "pantano",
                  "texto": "Pantano"
                },
                {
                  "id": "mar",
                  "texto": "Mar"
                }
              ]
            }
          ]
        },
        {
          "fijar": "tiene",
          "valor": "pl && !vacio(pl.campos.codigo) && !vacio(pl.campos.principal) && (pl.campos.principal != pl.campos.terreno || !vacio(pl.notas))"
        },
        {
          "si": "!vacio(terreno) && tiene",
          "entonces": [
            {
              "preguntar": "exp.reemplazar_pregunta",
              "guardar": "seguir",
              "opciones": [
                {
                  "id": "si",
                  "texto": "Continuar"
                }
              ]
            }
          ]
        },
        {
          "si": "vacio(terreno)",
          "entonces": [
            {
              "decir": "exp.sin_terreno",
              "tipo": "ayuda"
            }
          ],
          "sino": [
            {
              "si": "terreno == 'mar'",
              "entonces": [
                {
                  "tirar": "ex_mar",
                  "guardar": "r"
                }
              ],
              "sino": [
                {
                  "tirar": "xp_terreno",
                  "tipo_interpretacion": "lugar",
                  "ejes": {
                    "terreno": "terreno"
                  },
                  "guardar": "r"
                }
              ]
            },
            {
              "fijar": "corto",
              "valor": "r.datos.rasgo ? r.datos.corto : ''"
            },
            {
              "fijar": "pr",
              "valor": "r.datos.rasgo && r.datos.tipo ? r.datos.tipo : ''"
            },
            {
              "si": "pr == 'asentamiento'",
              "entonces": [
                {
                  "decir": "exp.aldea"
                },
                {
                  "llamar": "as_nombre_azar",
                  "guardar": "nom_aldea"
                },
                {
                  "si": "pl && !vacio(pl.campos.codigo)",
                  "entonces": [
                    {
                      "sugerir": "lugares",
                      "sobre": "pl",
                      "vaciar": "detalle",
                      "nombre": "{nom_aldea}",
                      "pregunta": "¿Encontrás algo en el camino? Sí: la aldea de {nom_aldea}. ¿Querés anotarla en la casilla {pl.campos.codigo}?",
                      "aviso": "Si no la anotás, esta aldea no existe en el mundo: no es una nota tuya, es lo que hay en la casilla.",
                      "notas": "Una pequeña aldea, sin marcar en el mapa.",
                      "campos": {
                        "principal": "'asentamiento'",
                        "tamano": "'aldea'",
                        "terreno": "terreno"
                      }
                    }
                  ],
                  "sino": [
                    {
                      "sugerir": "lugares",
                      "nombre": "{nom_aldea}",
                      "notas": "Una pequeña aldea, sin marcar en el mapa.",
                      "campos": {
                        "tamano": "'aldea'",
                        "terreno": "terreno",
                        "dentro": "pl ? pl.id : ''"
                      }
                    }
                  ]
                }
              ],
              "sino": [
                {
                  "decir": "{terreno == 'mar' ? 'exp.mar' : 'exp.terreno'}"
                },
                {
                  "si": "r.datos.rasgo && !vacio(pr) && pl && !vacio(pl.campos.codigo)",
                  "entonces": [
                    {
                      "sugerir": "lugares",
                      "sobre": "pl",
                      "vaciar": "detalle",
                      "nombre": "{r.datos.corto}",
                      "pregunta": "¿Encontrás algo en el camino? Sí: {minuscula(r.datos.corto)}. ¿Querés anotarlo en la casilla {pl.campos.codigo}?",
                      "aviso": "Si no lo anotás, este rasgo no existe en el mundo: no es una nota tuya, es lo que hay en la casilla. Sin él, la casilla queda sin explorar y al volver a entrar se tira de nuevo.",
                      "notas": "{r.texto}",
                      "campos": {
                        "principal": "pr",
                        "terreno": "terreno"
                      }
                    }
                  ]
                },
                {
                  "si": "r.datos.rasgo && !(!vacio(pr) && pl && !vacio(pl.campos.codigo))",
                  "entonces": [
                    {
                      "sugerir": "lugares",
                      "nombre": "{r.datos.corto}",
                      "notas": "{r.texto}",
                      "campos": {
                        "terreno": "terreno",
                        "dentro": "pl ? pl.id : ''"
                      }
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    },
    "vj_entrar": {
      "nombre": "Entrar en la casilla",
      "descripcion": "Al entrar en una casilla: cuánto se tarda en cruzarla y, al final, Explorar (salvo entrada.explorar = 'no'), porque lo que encuentra puede proponer anotarse y la propuesta sale abajo de todo. Debajo del resultado deja «¿Pasa algo?» con la probabilidad sugerida (la del mar o la de montañas en esas casillas), para cambiarla si hace falta y tirar.",
      "pasos": [
        {
          "fijar": "nombre",
          "valor": "entrada.lugar || ultimo.lugares"
        },
        {
          "buscar": "lugares",
          "nombre": "{nombre}",
          "guardar": "pl"
        },
        {
          "si": "pl",
          "entonces": [
            {
              "ubicar": "lugares",
              "de": "pl"
            }
          ]
        },
        {
          "fijar": "terreno",
          "valor": "entrada.terreno || (pl ? pl.campos.terreno : '')"
        },
        {
          "si": "!vacio(terreno)",
          "entonces": [
            {
              "decir": "vj.tiempo"
            }
          ]
        },
        {
          "si": "pl",
          "entonces": [
            {
              "llamar": "vj_rasgo",
              "con": {
                "auto": "true"
              }
            }
          ]
        },
        {
          "ofrecer": "vj_pasa_algo",
          "parametros": {
            "probabilidad": "terreno == 'mar' || (pl && pl.campos.principal == 'mar') ? opciones.vj_prob_evento_mar : (terreno == 'montanas' || (pl && pl.campos.principal == 'montanas') ? opciones.vj_prob_evento_montanas : opciones.vj_prob_evento)"
          },
          "aviso": "vj.aviso_probabilidad"
        },
        {
          "fijar": "tiene",
          "valor": "pl && !vacio(pl.campos.codigo) && !vacio(pl.campos.principal) && (pl.campos.principal != pl.campos.terreno || !vacio(pl.notas))"
        },
        {
          "si": "entrada.explorar != 'no' && tiene",
          "entonces": [
            {
              "decir": "vj.ya_explorada",
              "tipo": "ayuda"
            }
          ]
        },
        {
          "si": "entrada.explorar != 'no' && !tiene",
          "entonces": [
            {
              "llamar": "exp_terreno"
            }
          ]
        },
        {
          "si": "pl && pl.campos.principal == 'asentamiento'",
          "entonces": [
            {
              "llamar": "as_presentar",
              "con": {
                "auto": "true"
              }
            }
          ]
        }
      ]
    },
    "vj_evento": {
      "nombre": "¿Pasa algo? (naturaleza)",
      "tipo_interpretacion": "oraculo",
      "descripcion": "Pregunta al oráculo si pasa algo (con la probabilidad elegida, o la que le pase «Entrar en la casilla» en prob_terreno —la del mar o la de montañas en esas casillas—, o la de Opciones) y muestra su respuesta tal cual. Si es un sí (también «sí, pero» y excepcional), tira lo que diga «Qué se tira cuando pasa algo…».",
      "pasos": [
        {
          "fijar": "prob",
          "valor": "entrada.probabilidad || prob_terreno || opciones.vj_prob_evento"
        },
        {
          "tirar": "oraculo",
          "ejes": {
            "probabilidad": "prob"
          },
          "guardar": "r"
        },
        {
          "si": "r.id == 'si_pero'",
          "entonces": [
            {
              "ayuda_evento": "si_pero"
            }
          ]
        },
        {
          "si": "r.id == 'no_pero'",
          "entonces": [
            {
              "ayuda_evento": "no_pero"
            }
          ]
        },
        {
          "si": "r.id == 'si' || r.id == 'si_exc' || r.id == 'si_pero'",
          "entonces": [
            {
              "decir": "vj.evento_si"
            },
            {
              "llamar": "{opciones.ex_encuentro}",
              "tipo_interpretacion": "suceso"
            }
          ],
          "sino": [
            {
              "decir": "vj.evento_no"
            }
          ]
        },
        {
          "llamar": "bas_chequear_evento",
          "con": {
            "tirada": "r.tirada"
          }
        }
      ]
    },
    "ex_pasa_algo": {
      "nombre": "Pasa algo (solo una descripción)",
      "tipo_interpretacion": "suceso",
      "descripcion": "Lo que pasa cuando «pasa algo», en versión leve: una descripción de dos palabras (Aspecto / Ánimo) para interpretar. Para un evento completo (Tipo, Acción y Tema) usá «Evento aleatorio».",
      "pasos": [
        {
          "llamar": "bas_sig_descripcion",
          "guardar": "d"
        },
        {
          "decir": "ex.pasa_algo_desc"
        }
      ]
    },
    "exp_clima": {
      "nombre": "Clima del día",
      "sinonimos": [
        "clima del dia"
      ],
      "pasos": [
        {
          "fijar": "nombre",
          "valor": "entrada.lugar || aqui.lugares || ultimo.lugares"
        },
        {
          "buscar": "lugares",
          "nombre": "{nombre}",
          "subir": "dentro",
          "hasta": "terreno",
          "guardar": "pl"
        },
        {
          "fijar": "terreno",
          "valor": "entrada.terreno || (pl ? pl.campos.terreno : '')"
        },
        {
          "tirar": "xp_clima",
          "guardar": "r"
        },
        {
          "decir": "exp.clima"
        }
      ]
    },
    "exp_viaje": {
      "nombre": "Viajar (una jornada)",
      "sinonimos": [
        "viaje",
        "viajar"
      ],
      "pasos": [
        {
          "fijar": "dens",
          "valor": "opciones.ex_densidad"
        },
        {
          "fijar": "n",
          "valor": "dens == 'baja' ? 2 : (dens == 'alta' ? 6 : 4)"
        },
        {
          "fijar": "pct",
          "valor": "dens == 'baja' ? 5 : (dens == 'alta' ? 20 : 10)"
        },
        {
          "decir": "viaje.inicio"
        },
        {
          "fijar": "nombre",
          "valor": "aqui.lugares || entrada.lugar || aqui.lugares || ultimo.lugares"
        },
        {
          "buscar": "lugares",
          "nombre": "{nombre}",
          "subir": "dentro",
          "hasta": "terreno",
          "guardar": "pl"
        },
        {
          "fijar": "terreno",
          "valor": "entrada.terreno || (pl ? pl.campos.terreno : '')"
        },
        {
          "tirar": "xp_clima",
          "guardar": "clima"
        },
        {
          "repetir": "n",
          "pasos": [
            {
              "dado": "1d100",
              "texto": "Encuentros en el camino ({vuelta} de {n}; con 25 o menos pasa algo)",
              "guardar": "t"
            },
            {
              "si": "t <= 25",
              "entonces": [
                {
                  "decir": "viaje.encuentro"
                },
                {
                  "llamar": "{opciones.ex_encuentro}"
                }
              ]
            }
          ]
        },
        {
          "dado": "1d4",
          "texto": "Tiradas de asentamientos sin marcar (resultado − 1)",
          "guardar": "k"
        },
        {
          "fijar": "k",
          "valor": "k - 1"
        },
        {
          "repetir": "k",
          "pasos": [
            {
              "dado": "1d100",
              "texto": "¿Asentamiento sin marcar? (con {pct} o menos)",
              "guardar": "t"
            },
            {
              "si": "t <= pct",
              "entonces": [
                {
                  "tirar": "xp_asentamiento",
                  "guardar": "a"
                },
                {
                  "decir": "viaje.asentamiento"
                },
                {
                  "sugerir": "lugares",
                  "nombre": "",
                  "notas": "{a.texto}.",
                  "campos": {
                    "tamano": "a.datos.tamano"
                  }
                }
              ]
            }
          ]
        },
        {
          "decir": "viaje.fin"
        }
      ]
    },
    "exp_asentamiento": {
      "nombre": "Asentamiento sin marcar",
      "sinonimos": [
        "asentamiento"
      ],
      "pasos": [
        {
          "tirar": "xp_asentamiento",
          "guardar": "a"
        },
        {
          "decir": "asent.resumen"
        },
        {
          "buscar": "lugares",
          "nombre": "{ultimo.lugares}",
          "guardar": "plugar"
        },
        {
          "sugerir": "lugares",
          "nombre": "",
          "notas": "{a.texto}.",
          "campos": {
            "tamano": "a.datos.tamano",
            "dentro": "plugar ? plugar.id : ''"
          }
        }
      ]
    },
    "exp_taberna_nombre": {
      "nombre": "Nombre de taberna",
      "descripcion": "Arma el nombre con las dos tablas de «Nombre de taberna», según el modo de la primera parte y el género de la segunda: «La Liebre Tuerta», «El Tambor y la Liebre», «La Guarida de la Liebre», «La Liebre sin Dueño».",
      "sinonimos": [
        "nombre de taberna"
      ],
      "pasos": [
        {
          "tirar": "xp_taberna_primera",
          "guardar": "a"
        },
        {
          "tirar": "xp_taberna_segunda",
          "guardar": "b"
        },
        {
          "fijar": "g",
          "valor": "b.datos.g"
        },
        {
          "fijar": "art",
          "valor": "g == 'f' ? 'La ' : 'El '"
        },
        {
          "fijar": "nom",
          "valor": "a.datos.modo == 'adj' ? art + b.texto + ' ' + (g == 'f' ? a.datos.f : a.datos.m) : (a.datos.modo == 'y' ? a.datos.pref + ' ' + (g == 'f' ? 'la ' : 'el ') + b.texto : (a.datos.modo == 'de' ? a.datos.pref + (g == 'f' ? ' de la ' : ' del ') + b.texto : art + b.texto + ' ' + a.datos.pref))"
        },
        {
          "decir": "taberna.nombre"
        },
        {
          "devolver": "nom"
        }
      ]
    },
    "exp_taberna": {
      "nombre": "Taberna",
      "descripcion": "Nombre, quien la atiende (Crear un PNJ) y un botón para escuchar un rumor. Si el lugar es una posada ya anotada, lo completa en su ficha; si no, la propone para anotar.",
      "sinonimos": [
        "taberna",
        "posada"
      ],
      "pasos": [
        {
          "llamar": "exp_taberna_nombre",
          "guardar": "nom"
        },
        {
          "buscar": "lugares",
          "nombre": "{entrada.lugar || ultimo.lugares}",
          "guardar": "plugar"
        },
        {
          "buscar": "lugares",
          "nombre": "{entrada.lugar || ultimo.lugares}",
          "subir": "dentro",
          "hasta": "tamano",
          "guardar": "asent"
        },
        {
          "si": "plugar && plugar.campos.tipo == 'locacion' && vacio(plugar.campos.tamano)",
          "entonces": [
            {
              "actualizar": "lugares",
              "elemento": "plugar",
              "notas": "Taberna. Nombre sugerido: {nom}.",
              "campos": {
                "loc_tipo": "vacio(plugar.campos.loc_tipo) ? 'posada' : null"
              }
            },
            {
              "decir": "taberna.completada",
              "tipo": "ayuda"
            }
          ],
          "sino": [
            {
              "sugerir": "lugares",
              "nombre": "{nom}",
              "notas": "Taberna.",
              "campos": {
                "dentro": "asent && !vacio(asent.campos.tamano) ? asent.id : (plugar ? plugar.id : '')",
                "loc_tipo": "'posada'"
              }
            }
          ]
        },
        {
          "decir": "taberna.tabernero"
        },
        {
          "llamar": "mt_generar_pnj"
        },
        {
          "botones": [
            {
              "texto": "Escuchar un rumor",
              "intencion": "ex_rumor",
              "descripcion": "Un rumor de los que se oyen acá: dos palabras para interpretarlo y, a veces, algo de tu partida con lo que tiene que ver."
            }
          ],
          "clave": "'taberna'"
        }
      ]
    },
    "exp_rumor": {
      "nombre": "Rumor",
      "tipo_interpretacion": "rumor",
      "descripcion": "Un rumor: una palabra de «Giros de la trama» (Palabras por tema) y una de «Palabras: Tema», para interpretarlo. 1 de cada 10 (d10) tiene que ver con algo de tu partida: un PNJ, un lugar o un hilo de tus listas (d3 para cuál, y uno al azar).",
      "sinonimos": [
        "rumor",
        "rumores"
      ],
      "pasos": [
        {
          "tirar": "pt_giros",
          "guardar": "g"
        },
        {
          "tirar": "palabras_tema",
          "guardar": "t"
        },
        {
          "decir": "rumor.palabras"
        },
        {
          "fijar": "quien",
          "valor": "''"
        },
        {
          "dado": "d10",
          "guardar": "k",
          "texto": "¿Tiene que ver con algo de tu partida? (con 1)"
        },
        {
          "si": "k == 1",
          "entonces": [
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
                  "guardar": "quien"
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
                  "decir": "rumor.conocido"
                }
              ],
              "sino": [
                {
                  "decir": "rumor.lista_vacia",
                  "tipo": "ayuda"
                }
              ]
            }
          ]
        }
      ]
    },
    "mz_nueva": {
      "nombre": "Mazmorra nueva",
      "sinonimos": [
        "mazmorra",
        "nueva mazmorra"
      ],
      "pasos": [
        {
          "tirar": "xp_mz_tipo",
          "guardar": "ti"
        },
        {
          "fijar": "tmz",
          "valor": "ti.datos.id",
          "silencioso": true
        },
        {
          "tirar": "xp_mz_tamano",
          "ejes": {
            "tipo": "tmz"
          },
          "guardar": "t"
        },
        {
          "dado": "{t.datos.salas_dado}",
          "guardar": "n",
          "silencioso": true
        },
        {
          "fijar": "sal",
          "valor": "n + t.datos.salas_mas",
          "silencioso": true
        },
        {
          "decir": "Cantidad de salas · {t.datos.salas_dado}+{t.datos.salas_mas}: {n} + {t.datos.salas_mas} → {sal} salas",
          "tipo": "mecanico"
        },
        {
          "decir": "mz.nueva"
        },
        {
          "buscar": "lugares",
          "nombre": "{ultimo.lugares}",
          "guardar": "plugar"
        },
        {
          "fijar": "nmz",
          "valor": "ti.texto"
        },
        {
          "buscar": "lugares",
          "nombre": "{nmz}",
          "guardar": "ya"
        },
        {
          "si": "ya",
          "entonces": [
            {
              "fijar": "nmz",
              "valor": "ti.texto + ' (' + (plugar ? (plugar.campos.codigo || plugar.nombre) : 'otra') + ')'"
            }
          ]
        },
        {
          "colocar": "nuevo",
          "nombre": "{nmz}",
          "resumen": "Tipo: {ti.texto} · Tamaño: {t.texto}",
          "datos": {
            "salas": "sal"
          }
        },
        {
          "si": "entrada.anotar == 'si'",
          "entonces": [
            {
              "agregar": "lugares",
              "nombre": "{nmz}",
              "notas": "Mazmorra: {minuscula(ti.texto)}. {t.texto}",
              "campos": {
                "tipo": "'mazmorra'",
                "mz_tipo": "tmz",
                "dentro": "plugar ? plugar.id : ''"
              },
              "mencionar": true
            }
          ],
          "sino": [
            {
              "sugerir": "lugares",
              "nombre": "{nmz}",
              "notas": "Mazmorra: {minuscula(ti.texto)}. {t.texto}",
              "campos": {
                "tipo": "'mazmorra'",
                "mz_tipo": "tmz",
                "dentro": "plugar ? plugar.id : ''"
              },
              "aviso": "Si no la anotás, no aparece en el mapa (💀) ni tiene ficha para abrir su plano."
            }
          ]
        },
        {
          "tirar": "xp_mz_entrada",
          "ejes": {
            "tipo": "tmz"
          },
          "guardar": "ini",
          "repetir_si": "ini.datos.escalera && escalera_no_entra(ini.datos.escalera)",
          "motivo": "{escalera_no_entra(ini.datos.escalera)}",
          "narrar": true
        }
      ],
      "descripcion": "Tipo, tamaño (según el tipo) y entrada de una mazmorra (tablas de Exploración); el tipo queda en su ficha; la propone para anotar dentro del lugar actual (con entrada.anotar = 'si', la anota directo). Si ya hay un lugar con ese nombre, le suma el código de la casilla."
    },
    "mz_tipo_actual": {
      "nombre": "Tipo de la mazmorra actual",
      "descripcion": "Devuelve el tipo de la mazmorra donde se colocan las tiradas (la columna de las tablas cruzadas de Exploración: cueva, mina…): entrada.mz_tipo si viene; si no, el campo «Tipo de mazmorra» de la ficha del plano actual (o, si todavía no hay plano, del último lugar nombrado). Sin tipo (las mazmorras de antes, que podían decir 'neutro', o una sin anotar): 'fortaleza'. Lo llaman Pasillo, Sala, Escaleras y Tras una puerta cuando no reciben el tipo (tmz).",
      "pasos": [
        {
          "fijar": "tt",
          "valor": "entrada.mz_tipo || ''",
          "silencioso": true
        },
        {
          "si": "vacio(tt) && plano && !vacio(plano.lugar)",
          "entonces": [
            {
              "buscar": "lugares",
              "id": "plano.lugar",
              "guardar": "lt"
            }
          ]
        },
        {
          "si": "vacio(tt) && plano && !lt",
          "entonces": [
            {
              "buscar": "lugares",
              "nombre": "{plano.raiz}",
              "guardar": "lt"
            }
          ]
        },
        {
          "si": "vacio(tt) && !plano && !vacio(ultimo.lugares)",
          "entonces": [
            {
              "buscar": "lugares",
              "nombre": "{ultimo.lugares}",
              "guardar": "lt"
            }
          ]
        },
        {
          "si": "vacio(tt) && lt",
          "entonces": [
            {
              "fijar": "tt",
              "valor": "lt.campos.mz_tipo || ''",
              "silencioso": true
            }
          ]
        },
        {
          "devolver": "vacio(tt) || tt == 'neutro' ? 'fortaleza' : tt"
        }
      ]
    },
    "mz_pasillo": {
      "nombre": "Pasillo",
      "sinonimos": [
        "pasillo"
      ],
      "pasos": [
        {
          "si": "vacio(tmz)",
          "entonces": [
            {
              "llamar": "mz_tipo_actual",
              "guardar": "tmz"
            }
          ]
        },
        {
          "colocar": "nivel",
          "pendiente": true
        },
        {
          "si": "!plano || !plano.del_mapa",
          "entonces": [
            {
              "llamar": "mz_limite",
              "con": {
                "tmz": "tmz"
              }
            }
          ]
        },
        {
          "fijar": "x1",
          "valor": "1"
        },
        {
          "tirar": "xp_mz_pasillo",
          "ejes": {
            "tipo": "tmz"
          },
          "guardar": "p",
          "sin_luego": true,
          "repetir_si": "p.datos.ciego && (!(estado.mz_salas > 0) || estado.mz_vistas < estado.mz_salas) && plano && plano.otras_salidas == 0 || p.datos.escalera && escalera_no_entra(p.datos.escalera, p.datos.largo || 1, p.datos.por_lado ? p.datos.lado : '')",
          "motivo": "{p.datos.escalera ? escalera_no_entra(p.datos.escalera, p.datos.largo || 1, p.datos.por_lado ? p.datos.lado : '') : (estado.mz_salas == 0 ? 'todavía no se sabe cuántas salas tiene' : 'quedan ' + (estado.mz_salas - estado.mz_vistas) + ' salas por ver') + ' y no hay otra salida sin explorar'}"
        },
        {
          "si": "p.datos.da",
          "entonces": [
            {
              "dado": "{p.datos.da}",
              "texto": "Medida del pasillo (× {p.datos.medios ? '0,5' : '3'} m)",
              "guardar": "t1"
            },
            {
              "fijar": "x1",
              "valor": "max(t1 + p.datos.ma, p.datos.min)"
            }
          ]
        },
        {
          "decir": "{p.datos.frase ? p.datos.frase : 'mz.pasillo'}"
        },
        {
          "colocar": "pasillo",
          "largo": "p.datos.largo_x ? x1 : (p.datos.largo ? p.datos.largo : 1)",
          "giro": "p.datos.giro",
          "lado": "p.datos.lado",
          "por_lado": "p.datos.por_lado",
          "cruce": "p.datos.cruce",
          "ciego": "p.datos.ciego"
        },
        {
          "tirar": "xp_mz_sala_contenido",
          "ejes": {
            "tipo": "tmz"
          },
          "quedarse": "menor",
          "guardar": "c",
          "narrar": "mz.pasillo_contenido"
        },
        {
          "si": "c.datos.secreta",
          "entonces": [
            {
              "colocar": "secreta"
            }
          ]
        },
        {
          "ofrecer": "mz_pasa_algo",
          "parametros": {
            "probabilidad": "opciones.mz_prob_pasillo"
          },
          "aviso": "mz.aviso_probabilidad"
        },
        {
          "seguir": "p"
        }
      ]
    },
    "mz_escaleras": {
      "nombre": "Escaleras",
      "descripcion": "Unas escaleras que encontró el jugador (las que da una tirada ya dicen si suben o bajan y se siguen solas): suben o bajan según la frase («subo», «bajo»); si no lo dice, pregunta. Cambia un nivel en el plano y sigue «Qué hay tras una puerta».",
      "pasos": [
        {
          "si": "vacio(tmz)",
          "entonces": [
            {
              "llamar": "mz_tipo_actual",
              "guardar": "tmz"
            }
          ]
        },
        {
          "fijar": "sentido",
          "valor": "contiene(entrada.texto || '', 'subo|subimos|subir|sube|suben|ascend|arriba') ? 'sube' : (contiene(entrada.texto || '', 'bajo|bajamos|bajar|baja|bajan|desciend|abajo') ? 'baja' : '')",
          "silencioso": true
        },
        {
          "si": "vacio(sentido)",
          "entonces": [
            {
              "preguntar": "mz.escaleras_sentido",
              "opciones": [
                {
                  "id": "baja",
                  "texto": "Bajo"
                },
                {
                  "id": "sube",
                  "texto": "Subo"
                }
              ],
              "guardar": "sentido"
            }
          ]
        },
        {
          "colocar": "escalera"
        },
        {
          "colocar": "nivel",
          "cambio": "sentido == 'sube' ? 1 : -1"
        },
        {
          "si": "!plano || !plano.del_mapa",
          "entonces": [
            {
              "llamar": "mz_limite",
              "con": {
                "tmz": "tmz"
              }
            }
          ]
        },
        {
          "decir": "mz.escaleras"
        },
        {
          "tirar": "xp_mz_tras_puerta",
          "ejes": {
            "tipo": "tmz"
          },
          "guardar": "r",
          "repetir_si": "r.datos.escalera && escalera_no_entra(r.datos.escalera)",
          "motivo": "{escalera_no_entra(r.datos.escalera)}",
          "narrar": true
        }
      ]
    },
    "mz_puerta": {
      "nombre": "Puerta",
      "descripcion": "Desde el 2026-12-09 una puerta lleva directo a qué hay tras ella (no hay tabla de puerta). Queda para las tablas de mazmorra de antes que todavía lo nombran.",
      "pasos": [
        {
          "llamar": "mz_tras_puerta"
        }
      ]
    },
    "mz_secreta": {
      "nombre": "Puerta secreta",
      "descripcion": "Desde el 2026-12-09 una puerta secreta lleva directo a qué hay tras ella (no hay tabla de puerta secreta). Queda para las tablas de mazmorra de antes que todavía lo nombran.",
      "pasos": [
        {
          "llamar": "mz_tras_puerta"
        }
      ]
    },
    "mz_generar": {
      "nombre": "Generar la mazmorra",
      "descripcion": "Lo usa «Generar» del plano de una mazmorra: su tamaño según su tipo (cuántas salas tiene en total; ver mz_limite). Si el tamaño ya salió al crearla (en el plano, de «Mazmorra nueva», o en las notas de su ficha, «Mazmorra: tipo. Tamaño», como las del generador de mapas), usa ese y no lo vuelve a tirar, aunque ya no esté en la tabla de su tipo; la cantidad de salas, si también salió (Mazmorra nueva), igual. Después el motor arma todo lo que falta, oculto, tirando «Tras una puerta» desde cada puerta de sala y «Pasillo» desde cada pasillo (ver mapa.mazmorra.generar); se revela a medida que explorás.",
      "pasos": [
        {
          "llamar": "mz_tipo_actual",
          "guardar": "tmz"
        },
        {
          "llamar": "mz_limite",
          "con": {
            "tmz": "tmz",
            "avisar": "1"
          }
        },
        {
          "devolver": {
            "salas": "estado.mz_salas",
            "mz_tipo": "tmz"
          }
        }
      ]
    },
    "mz_tras_puerta": {
      "nombre": "Tras una puerta",
      "descripcion": "Dibuja la puerta en el plano y tira qué hay del otro lado (también para una puerta secreta). Si lo último fueron unas escaleras, las cruza (suben o bajan según lo que dijo la tirada) y tira qué hay al llegar.",
      "pasos": [
        {
          "si": "vacio(tmz)",
          "entonces": [
            {
              "llamar": "mz_tipo_actual",
              "guardar": "tmz"
            }
          ]
        },
        {
          "si": "plano && plano.escalera_pendiente",
          "entonces": [
            {
              "colocar": "nivel",
              "pendiente": true
            }
          ],
          "sino": [
            {
              "colocar": "puerta"
            }
          ]
        },
        {
          "si": "!plano || !plano.del_mapa",
          "entonces": [
            {
              "llamar": "mz_limite",
              "con": {
                "tmz": "tmz"
              }
            }
          ]
        },
        {
          "tirar": "xp_mz_tras_puerta",
          "ejes": {
            "tipo": "tmz"
          },
          "guardar": "r",
          "repetir_si": "r.datos.escalera && escalera_no_entra(r.datos.escalera)",
          "motivo": "{escalera_no_entra(r.datos.escalera)}",
          "narrar": true
        }
      ]
    },
    "mz_sala": {
      "nombre": "Sala",
      "sinonimos": [
        "sala"
      ],
      "pasos": [
        {
          "si": "vacio(tmz)",
          "entonces": [
            {
              "llamar": "mz_tipo_actual",
              "guardar": "tmz"
            }
          ]
        },
        {
          "colocar": "nivel",
          "pendiente": true
        },
        {
          "si": "!plano || !plano.del_mapa",
          "entonces": [
            {
              "llamar": "mz_limite",
              "con": {
                "tmz": "tmz"
              }
            }
          ]
        },
        {
          "fijar": "estado.mz_vistas",
          "valor": "estado.mz_vistas + 1",
          "silencioso": true
        },
        {
          "si": "estado.mz_salas > 0 && estado.mz_vistas > estado.mz_salas",
          "entonces": [
            {
              "decir": "mz.limite",
              "tipo": "ayuda"
            }
          ]
        },
        {
          "tirar": "xp_mz_sala",
          "ejes": {
            "tipo": "tmz"
          },
          "guardar": "r"
        },
        {
          "dado": "{r.datos.da}",
          "texto": "Medida de la sala (× 3 m)",
          "guardar": "t1"
        },
        {
          "fijar": "x1",
          "valor": "t1 + r.datos.ma"
        },
        {
          "fijar": "x2",
          "valor": "0"
        },
        {
          "si": "r.datos.db",
          "entonces": [
            {
              "dado": "{r.datos.db}",
              "texto": "Otra medida de la sala (× 3 m)",
              "guardar": "t2"
            },
            {
              "fijar": "x2",
              "valor": "t2 + r.datos.mb"
            }
          ]
        },
        {
          "fijar": "n",
          "valor": "0"
        },
        {
          "si": "r.datos.salidas",
          "entonces": [
            {
              "dado": "{r.datos.salidas}",
              "texto": "Salidas de la sala",
              "guardar": "t",
              "repetir_si": "max(1, t - r.datos.resta) <= 1 && (!(estado.mz_salas > 0) || estado.mz_vistas < estado.mz_salas) && plano && plano.otras_salidas == 0",
              "motivo": "{estado.mz_salas == 0 ? 'todavía no se sabe cuántas salas tiene' : 'quedan ' + (estado.mz_salas - estado.mz_vistas) + ' salas por ver'} y no hay otra salida sin explorar"
            },
            {
              "fijar": "n",
              "valor": "max(1, t - r.datos.resta)"
            }
          ]
        },
        {
          "decir": "mz.sala"
        },
        {
          "colocar": "sala",
          "forma": "r.datos.forma",
          "ancho": "x1",
          "alto": "x2",
          "salidas": "n"
        },
        {
          "tirar": "xp_mz_sala_contenido",
          "ejes": {
            "tipo": "tmz"
          },
          "guardar": "c",
          "narrar": "mz.sala_contenido"
        },
        {
          "si": "c.datos.secreta",
          "entonces": [
            {
              "colocar": "secreta"
            }
          ]
        },
        {
          "ofrecer": "mz_pasa_algo",
          "parametros": {
            "probabilidad": "opciones.mz_prob_sala"
          },
          "aviso": "mz.aviso_probabilidad"
        }
      ]
    },
    "mz_evento": {
      "nombre": "¿Pasa algo? (mazmorra)",
      "tipo_interpretacion": "oraculo",
      "descripcion": "Pregunta al oráculo si pasa algo en la mazmorra (con la probabilidad de Opciones, por defecto Probable) y muestra su respuesta tal cual. Si es un sí (también «sí, pero» y excepcional), tira lo que diga «Qué se tira cuando pasa algo…».",
      "pasos": [
        {
          "fijar": "prob",
          "valor": "entrada.probabilidad || opciones.mz_prob_evento"
        },
        {
          "tirar": "oraculo",
          "ejes": {
            "probabilidad": "prob"
          },
          "guardar": "r"
        },
        {
          "si": "r.id == 'si_pero'",
          "entonces": [
            {
              "ayuda_evento": "si_pero"
            }
          ]
        },
        {
          "si": "r.id == 'no_pero'",
          "entonces": [
            {
              "ayuda_evento": "no_pero"
            }
          ]
        },
        {
          "si": "r.id == 'si' || r.id == 'si_exc' || r.id == 'si_pero'",
          "entonces": [
            {
              "decir": "vj.evento_si"
            },
            {
              "llamar": "{opciones.ex_encuentro}",
              "tipo_interpretacion": "suceso"
            }
          ],
          "sino": [
            {
              "decir": "vj.evento_no"
            }
          ]
        },
        {
          "llamar": "bas_chequear_evento",
          "con": {
            "tirada": "r.tirada"
          }
        }
      ]
    },
    "int_habitacion": {
      "nombre": "Habitación de un plano interior",
      "descripcion": "Lo usa el plano interior de un punto de interés: al generarlo se corre una vez por habitación y lo que sale va al diario cuando la revelás. Recibe habitacion (el nombre), medidas, entrada (si es la de entrada) y el lugar (ficha_id).",
      "pasos": [
        {
          "decir": "int.habitacion"
        },
        {
          "llamar": "bas_sig_descripcion",
          "guardar": "d"
        },
        {
          "decir": "loc.como_es"
        },
        {
          "tirar": "int_quien",
          "ejes": {
            "sala": "entrada.entrada ? 'entrada' : 'otra'"
          },
          "guardar": "q"
        },
        {
          "decir": "int.quien_{q.id}"
        },
        {
          "si": "q.id != 'nadie'",
          "entonces": [
            {
              "llamar": "mt_generar_pnj"
            }
          ]
        }
      ]
    },
    "mz_limite": {
      "nombre": "Límite de salas de la mazmorra",
      "descripcion": "Le da a la mazmorra actual su cantidad de salas, si todavía no la tiene (nunca queda sin límite). El tamaño sale del plano, de su ficha («Mazmorra: tipo. Tamaño») o de cómo era la ficha antes de cambiarla; se tira la cantidad entre lo que dice ese tamaño. Si no dice ninguno, o dice «Sin límite» (las de antes): con hasta 5 salas dibujadas se tira un tamaño de su tipo; con más, el más grande; y nunca menos que las dibujadas más 1d6. Recibe `tmz` (el tipo) y `avisar` (si ya tenía límite, lo dice). Lo llaman Generar, Sala, Pasillo, Tras una puerta y Escaleras.",
      "pasos": [
        {
          "si": "plano && (avisar || !(numero(plano.datos.salas) > 0))",
          "entonces": [
            {
              "fijar": "tz",
              "valor": "despues(plano.resumen, 'Tamaño: ')",
              "silencioso": true
            },
            {
              "si": "!coincide(tz, '^.* [(]de [0-9]+ a [0-9]+ salas[)]$')",
              "entonces": [
                {
                  "si": "!vacio(plano.lugar)",
                  "entonces": [
                    {
                      "buscar": "lugares",
                      "id": "plano.lugar",
                      "guardar": "lt"
                    }
                  ]
                },
                {
                  "si": "!lt",
                  "entonces": [
                    {
                      "buscar": "lugares",
                      "nombre": "{plano.raiz}",
                      "guardar": "lt"
                    }
                  ]
                },
                {
                  "fijar": "tf",
                  "valor": "lt ? antes(despues(lt.notas, '. '), '\n') : ''",
                  "silencioso": true
                },
                {
                  "fijar": "ta",
                  "valor": "antes(despues(plano.datos.notas_antes || '', '. '), '\n')",
                  "silencioso": true
                },
                {
                  "fijar": "tz",
                  "valor": "coincide(tf, '^.* [(]de [0-9]+ a [0-9]+ salas[)]$') ? tf : (coincide(ta, '^.* [(]de [0-9]+ a [0-9]+ salas[)]$') ? ta : (vacio(tz) ? tf : tz))",
                  "silencioso": true
                }
              ]
            },
            {
              "fijar": "sabe",
              "valor": "coincide(tz, '^.* [(]de [0-9]+ a [0-9]+ salas[)]$') ? 1 : 0",
              "silencioso": true
            },
            {
              "fijar": "dib",
              "valor": "plano.salas_total",
              "silencioso": true
            },
            {
              "si": "numero(plano.datos.salas) > 0",
              "entonces": [
                {
                  "si": "sabe",
                  "entonces": [
                    {
                      "decir": "Tamaño de la mazmorra → {tz} (ya estaba: no se tira)",
                      "tipo": "mecanico"
                    }
                  ]
                },
                {
                  "decir": "Cantidad de salas → {estado.mz_salas} salas (ya estaba: no se tira)",
                  "tipo": "mecanico"
                }
              ],
              "sino": [
                {
                  "fijar": "antes_n",
                  "valor": "numero(plano.datos.salas_antes || 0)",
                  "silencioso": true
                },
                {
                  "si": "sabe",
                  "entonces": [
                    {
                      "tirar": "xp_mz_tamano",
                      "ejes": {
                        "tipo": "tmz"
                      },
                      "usar": "tz",
                      "solo_usar": true,
                      "guardar": "t"
                    },
                    {
                      "si": "!t",
                      "entonces": [
                        {
                          "decir": "Tamaño de la mazmorra → {tz} (ya estaba: no se tira)",
                          "tipo": "mecanico"
                        }
                      ]
                    },
                    {
                      "fijar": "smin",
                      "valor": "numero(antes(despues(tz, '(de '), ' a '))",
                      "silencioso": true
                    },
                    {
                      "fijar": "smax",
                      "valor": "numero(antes(despues(despues(tz, '(de '), ' a '), ' salas'))",
                      "silencioso": true
                    },
                    {
                      "fijar": "queda",
                      "valor": "antes_n >= smin && antes_n <= smax ? 1 : 0",
                      "silencioso": true
                    }
                  ],
                  "sino": [
                    {
                      "fijar": "queda",
                      "valor": "antes_n > 0 && !coincide(tz, '^sin limite$') ? 1 : 0",
                      "silencioso": true
                    },
                    {
                      "si": "!queda",
                      "entonces": [
                        {
                          "tirar": "xp_mz_tamano",
                          "ejes": {
                            "tipo": "tmz"
                          },
                          "usar_ultima": "dib > 5",
                          "guardar": "t"
                        },
                        {
                          "colocar": "datos",
                          "datos": {},
                          "resumen": "Tipo: {t.ejes.tipo} · Tamaño: {t.texto}"
                        },
                        {
                          "si": "lt && coincide(tz, '^sin limite$')",
                          "entonces": [
                            {
                              "actualizar": "lugares",
                              "elemento": "lt",
                              "reemplazar_notas": {
                                "de": "{tz}",
                                "por": "{t.texto}"
                              },
                              "silencioso": true
                            }
                          ]
                        }
                      ]
                    }
                  ]
                },
                {
                  "si": "queda",
                  "entonces": [
                    {
                      "fijar": "sal",
                      "valor": "antes_n",
                      "silencioso": true
                    },
                    {
                      "decir": "Cantidad de salas → {sal} salas (ya estaba: no se tira)",
                      "tipo": "mecanico"
                    }
                  ],
                  "sino": [
                    {
                      "si": "t",
                      "entonces": [
                        {
                          "dado": "{t.datos.salas_dado}",
                          "guardar": "n",
                          "silencioso": true
                        },
                        {
                          "fijar": "sal",
                          "valor": "n + t.datos.salas_mas",
                          "silencioso": true
                        },
                        {
                          "decir": "Cantidad de salas · {t.datos.salas_dado}+{t.datos.salas_mas}: {n} + {t.datos.salas_mas} → {sal} salas",
                          "tipo": "mecanico"
                        }
                      ],
                      "sino": [
                        {
                          "dado": "1d{smax - smin + 1}",
                          "guardar": "n",
                          "silencioso": true
                        },
                        {
                          "fijar": "sal",
                          "valor": "n + smin - 1",
                          "silencioso": true
                        },
                        {
                          "decir": "Cantidad de salas · de {smin} a {smax} → {sal} salas",
                          "tipo": "mecanico"
                        }
                      ]
                    }
                  ]
                },
                {
                  "si": "dib > 0 && (dib >= sal || !sabe && !queda)",
                  "entonces": [
                    {
                      "dado": "1d6",
                      "guardar": "m",
                      "silencioso": true
                    },
                    {
                      "si": "dib + m > sal",
                      "entonces": [
                        {
                          "fijar": "sal",
                          "valor": "dib + m",
                          "silencioso": true
                        },
                        {
                          "decir": "Ya hay {dib} {dib == 1 ? 'sala dibujada' : 'salas dibujadas'} · 1d6: {m} → el límite queda en {sal} salas",
                          "tipo": "mecanico"
                        }
                      ]
                    }
                  ]
                },
                {
                  "fijar": "estado.mz_salas",
                  "valor": "sal",
                  "silencioso": true
                }
              ]
            }
          ]
        }
      ]
    }
  },
  "textos": {
    "xp_mz.pasillo.cueva.1-2": [
      "El túnel serpentea {x1 * 3} m."
    ],
    "xp_mz.pasillo.cueva.5": [
      "El túnel sigue {x1 * 3} m y tuerce a la izquierda."
    ],
    "xp_mz.pasillo.cueva.6": [
      "El túnel sigue {x1 * 3} m y tuerce a la derecha."
    ],
    "xp_mz.pasillo.cueva.8": [
      "El túnel sigue {x1 * 3} m; una grieta se abre a la izquierda."
    ],
    "xp_mz.pasillo.cueva.9": [
      "El túnel sigue {x1 * 3} m; una grieta se abre a la derecha."
    ],
    "xp_mz.pasillo.cueva.10": [
      "El túnel sigue {x1 * 3} m y se parte en dos."
    ],
    "xp_mz.pasillo.cueva.13": [
      "El túnel se estrecha a {antes(x1 * 0.5, '.')}{par(x1) ? '' : ',5'} m de ancho: hay que pasar de costado."
    ],
    "xp_mz.pasillo.cueva.14": [
      "El túnel se abre a {x1 * 3} m de ancho."
    ],
    "xp_mz.pasillo.cueva.15": [
      "Un pozo natural: caída de {x1 * 3} m."
    ],
    "xp_mz.pasillo.cueva.19": [
      "El túnel sigue {x1 * 3} m y se abre en tres caminos."
    ],
    "xp_mz.pasillo.cueva.20": [
      "El túnel serpentea {x1 * 3} m y tuerce a la izquierda."
    ],
    "xp_mz.pasillo.mina.1-3": [
      "La galería sigue recta {x1 * 3} m."
    ],
    "xp_mz.pasillo.mina.4": [
      "La galería sigue {x1 * 3} m hasta un cruce de cuatro galerías."
    ],
    "xp_mz.pasillo.mina.5": [
      "La galería sigue {x1 * 3} m y se abre en T."
    ],
    "xp_mz.pasillo.mina.6": [
      "La galería sigue {x1 * 3} m; un ramal sale a la izquierda."
    ],
    "xp_mz.pasillo.mina.7": [
      "La galería sigue {x1 * 3} m; un ramal sale a la derecha."
    ],
    "xp_mz.pasillo.mina.11": [
      "Un pozo abandonado, sin escalera: caída de {x1 * 3} m."
    ],
    "xp_mz.pasillo.mina.18": [
      "La galería se angosta a {antes(x1 * 0.5, '.')}{par(x1) ? '' : ',5'} m de ancho."
    ],
    "xp_mz.pasillo.mina.20": [
      "La galería sigue recta {x1 * 3} m."
    ],
    "xp_mz.pasillo.cripta.7": [
      "El pasillo sigue {x1 * 3} m."
    ],
    "xp_mz.pasillo.cripta.13": [
      "El pasillo sigue {x1 * 3} m y se abre en T."
    ],
    "xp_mz.pasillo.cripta.14": [
      "El pasillo sigue {x1 * 3} m; otro sale a la izquierda."
    ],
    "xp_mz.pasillo.cripta.15": [
      "El pasillo sigue {x1 * 3} m; otro sale a la derecha."
    ],
    "xp_mz.pasillo.cripta.17": [
      "El pasillo se angosta a {antes(x1 * 0.5, '.')}{par(x1) ? '' : ',5'} m de ancho."
    ],
    "xp_mz.pasillo.fortaleza.1-2": [
      "El pasillo sigue recto {x1 * 3} m."
    ],
    "xp_mz.pasillo.fortaleza.11": [
      "El pasillo sigue {x1 * 3} m y se abre en T."
    ],
    "xp_mz.pasillo.fortaleza.12": [
      "El pasillo sigue {x1 * 3} m hasta un cruce de cuatro caminos."
    ],
    "xp_mz.pasillo.fortaleza.18": [
      "El pasillo se ensancha a {x1 * 3} m de ancho."
    ],
    "xp_mz.pasillo.fortaleza.20": [
      "El piso cedió: caída de {x1 * 3} m."
    ],
    "xp_mz.pasillo.cloacas.1-3": [
      "El canal sigue {x1 * 3} m."
    ],
    "xp_mz.pasillo.cloacas.4-5": [
      "El canal sigue {x1 * 3} m hasta un cruce de cuatro canales."
    ],
    "xp_mz.pasillo.cloacas.6-7": [
      "El canal sigue {x1 * 3} m y se abre en T."
    ],
    "xp_mz.pasillo.cloacas.8": [
      "El canal sigue {x1 * 3} m; otro desemboca por la izquierda."
    ],
    "xp_mz.pasillo.cloacas.9": [
      "El canal sigue {x1 * 3} m; otro desemboca por la derecha."
    ],
    "xp_mz.pasillo.cloacas.15": [
      "El canal se angosta a un caño de {antes(x1 * 0.5, '.')}{par(x1) ? '' : ',5'} m de ancho."
    ],
    "xp_mz.pasillo.cloacas.16": [
      "El canal se ensancha a {x1 * 3} m de ancho."
    ],
    "xp_mz.pasillo.cloacas.17": [
      "Un desagüe vertical: caída de {x1 * 3} m."
    ],
    "xp_mz.pasillo.torre.7": [
      "El pasillo curvo sigue {x1 * 3} m."
    ],
    "xp_mz.pasillo.torre.17": [
      "Un piso hundido: caída de {x1 * 3} m."
    ],
    "xp_mz.pasillo.torre.19": [
      "El pasillo se angosta a {antes(x1 * 0.5, '.')}{par(x1) ? '' : ',5'} m de ancho."
    ],
    "xp_mz.pasillo.torre.20": [
      "El pasillo sigue {x1 * 3} m; otro sale a la derecha."
    ],
    "xp_pal.trampa": [
      "Trampa: {a.texto} / {b.texto}."
    ],
    "xp_pal.peligro": [
      "Peligro: {a.texto} / {b.texto}."
    ],
    "xp_pal.detalle": [
      "Detalle: {a.texto} / {b.texto}."
    ],
    "xp_pal.objeto": [
      "Objeto: {a.texto} / {b.texto}."
    ],
    "xp_pal.alguien": [
      "Alguien o algo: {a.texto} / {b.texto}."
    ],
    "xp_pal.como": [
      "Cómo es: {a.texto} / {b.texto}."
    ],
    "xp_pal.guarida": [
      "Quién vive acá: {a.texto} / {b.texto}."
    ],
    "vj.rasgo": [
      "Cómo es {pl.nombre}: {det}"
    ],
    "vj.rasgo_sin_tabla": [
      "Esta casilla no tiene un rasgo que se describa así (solo río, lago, quebrada, lugar de interés, arboleda, claro, desmonte y peñascal)."
    ],
    "vj.rasgo_pisar": [
      "{pl.nombre} ya tiene una descripción: «{pl.campos.detalle}». Si tirás de nuevo, se reemplaza por la nueva. ¿Tirar igual?"
    ],
    "vj.rasgo_sin_cambios": [
      "La descripción de {pl.nombre} queda como estaba."
    ],
    "mt.interiores": [
      "{a.texto} / {b.texto}"
    ],
    "loc.tamano_pregunta": [
      "¿De qué tamaño es el asentamiento?"
    ],
    "loc.tipo_pregunta": [
      "¿Qué lugar buscás?"
    ],
    "loc.guardar_tamano": [
      "Guardé el tamaño en #{nombre} para no volver a preguntarlo (se cambia en su ficha)."
    ],
    "loc.sin_datos": [
      "Falta el tamaño del asentamiento o el tipo de lugar. Elegilos en la etiqueta de arriba o escribilos (ej. «busco una posada en la ciudad»)."
    ],
    "loc.busca_si": [
      "Encontrás {minuscula(r.ejes.lugar)}."
    ],
    "loc.posada_nombre": [
      "El nombre ya viene en la sugerencia de arriba (cambialo si querés). Al anotarla ocupa un lugar en la Tabla de la Zona. Para armarla entera (quien la atiende y rumores), después apretá «Taberna» en su ficha."
    ],
    "loc.busca_no": [
      "No encontrás {minuscula(r.ejes.lugar)}. Eso no quiere decir que no haya: solo que no lo encontraste."
    ],
    "loc.azar": [
      "Llegás a un lugar: {minuscula(r.texto)}."
    ],
    "loc.como_es": [
      "Cómo es: {d.texto}."
    ],
    "camp.pregunta": [
      "¿Te molestan mientras descansás? (Elegí la probabilidad según qué tan bien elegiste el lugar.)"
    ],
    "camp.molestan": [
      "{r.texto}: algo interrumpe el descanso. Palabras: «{p.texto}»."
    ],
    "ex.pasa_algo_desc": [
      "Descripción: {d.texto}."
    ],
    "camp.tranquilo": [
      "{r.texto}."
    ],
    "vj.tiempo": [
      "{pl ? 'Entrás en ' + pl.nombre + ': c' : 'C'}ruzar esta casilla lleva unas {terreno == 'mar' ? '3 horas (en barco)' : terreno == 'pradera' || terreno == 'costa' ? '3 horas (terreno fácil)' :(terreno == 'montanas' || terreno == 'pantano' ? '12 horas (terreno muy difícil)' : '6 horas (terreno difícil)')}."
    ],
    "vj.evento_si": [
      "¿Pasa algo? {r.texto}."
    ],
    "vj.evento_no": [
      "¿Pasa algo? {r.texto}."
    ],
    "exp.terreno_pregunta": [
      "¿Por qué terreno avanzás?"
    ],
    "exp.sin_terreno": [
      "No sé en qué terreno estás. Elegilo en la etiqueta de arriba, escribilo («exploro el bosque») o guardalo en el lugar (Lugares → Editar)."
    ],
    "exp.reemplazar_pregunta": [
      "Esta casilla ya tiene un rasgo: {pl.nombre}. Si Explorar encuentra otro, al anotarlo reemplaza al actual (su nombre y su rasgo). ¿Querés tirar igual?"
    ],
    "vj.ya_explorada": [
      "«{pl.nombre}» ya tiene su rasgo, así que no se vuelve a explorar. Si querés buscar otra cosa, usá «Explorar»: te avisa antes de reemplazar lo que hay."
    ],
    "exp.aldea": [
      "Avanzás por terreno de {minuscula(r.ejes.terreno)} y te encontrás con una pequeña aldea."
    ],
    "exp.terreno": [
      "Avanzás por terreno de {minuscula(r.ejes.terreno)}. {r.texto}."
    ],
    "exp.mar": [
      "Navegás por el mar: {minuscula(r.texto)}."
    ],
    "exp.clima": [
      "Hoy el clima: {minuscula(r.texto)}."
    ],
    "viaje.inicio": [
      "Viajás{entrada.lugar ? ' hacia ' + entrada.lugar : ''}: una jornada de camino ({n} tiradas de encuentros)."
    ],
    "viaje.encuentro": [
      "Pasa algo en el camino:"
    ],
    "viaje.asentamiento": [
      "Encontrás un asentamiento que no figura en el mapa: {minuscula(a.texto)}."
    ],
    "viaje.fin": [
      "Clima del día: {minuscula(clima.texto)}."
    ],
    "asent.resumen": [
      "{a.texto}."
    ],
    "taberna.nombre": [
      "La taberna se llama «{nom}»."
    ],
    "taberna.completada": [
      "Lo anoté en la ficha de {plugar.nombre} (si te gusta el nombre sugerido, cambialo ahí)."
    ],
    "taberna.tabernero": [
      "La atiende:"
    ],
    "rumor.lista_vacia": [
      "Tocaba que tuviera que ver con algo de tu partida, pero esa lista está vacía."
    ],
    "rumor.conocido": [
      "Tiene que ver con {quien.nombre}."
    ],
    "rumor.palabras": [
      "Rumor: «{g.texto}» + «{t.texto}»."
    ],
    "mz.confirmar_cambio": [
      "Ojo: {pv.nombre} queda tachada (✓) en tu lista, como historia, y se arma una mazmorra nueva en su lugar (con su propio plano). ¿La reemplazo?"
    ],
    "mz.no_cambiada": [
      "Sin cambios: la mazmorra sigue como estaba."
    ],
    "mz.nueva": [
      "{ti.texto}, {minuscula(t.texto)}."
    ],
    "mz.limite": [
      "Con esta sala pasás el total de la mazmorra: tomá como cerradas las salidas que falten explorar."
    ],
    "mz.pasillo": [
      "{p.texto}"
    ],
    "mz.sala": [
      "{r.datos.nombre || 'Sala'} {r.datos.forma}, de {r.datos.lados == 2 ? x1 * 3 + ' m por ' + x2 * 3 + ' m' : x1 * 3 + ' m ' + r.datos.unidad}{n > 0 ? '; tiene ' + n + ' salida' + (n == 1 ? '' : 's') : ''}."
    ],
    "mz.sala_contenido": [
      "Contenido de la sala: {c.texto}"
    ],
    "mz.pasillo_contenido": [
      "Contenido del pasillo: {c.texto}"
    ],
    "mz.escaleras_sentido": [
      "¿Subís o bajás?"
    ],
    "mz.escaleras": [
      "{sentido == 'sube' ? 'Subís' : 'Bajás'} un nivel."
    ],
    "as.sin_lugar": [
      "No sé en qué casilla estás. Movete a la casilla del asentamiento en el mapa (📍 Moverme acá) o nombrala con # y volvé a probar."
    ],
    "as.pregunta_nombre": [
      "¿Cómo se llama el asentamiento? Escribí el nombre; si lo dejás vacío o elegís «Al azar», se arma con sílabas al azar."
    ],
    "as.pregunta_tamano": [
      "¿De qué tamaño es? Elegilo vos o dejalo al azar."
    ],
    "as.nombre_repetido": [
      "Ya hay un lugar con ese nombre: le sumo el código de la casilla para distinguirlos."
    ],
    "as.presentado": [
      "{pl.nombre}: {tamtxt}, con lugar para {cap ? cap.max : '?'} puntos de interés ({cap ? cap.usados : 0} anotados). Cómo es: {d.texto}."
    ],
    "as.ya": [
      "{pl.nombre} ya está presentado: {tamtxt}, {cap ? cap.usados + ' de ' + cap.max + ' puntos de interés anotados' : 'sin límite de puntos de interés'}."
    ],
    "as.pregunta_reemplazar": [
      "¿Querés reemplazarlo por un asentamiento nuevo (otro nombre y tamaño)?"
    ],
    "as.confirmar_reemplazo": [
      "Ojo: {pl.nombre} se borraría y en su lugar va uno nuevo.{!cap || cantidad(cap.ocupados) == 0 ? '' : cantidad(cap.ocupados) == 1 ? ' Su punto de interés queda tachado (✓) en tu lista, como historia.' : ' Sus ' + cantidad(cap.ocupados) + ' puntos de interés quedan tachados (✓) en tu lista, como historia.'} ¿Lo reemplazo?"
    ],
    "as.reemplazado": [
      "{pl.nombre} ya no está: ahora definí el asentamiento nuevo."
    ],
    "as.no_reemplazado": [
      "No se cambió nada."
    ],
    "as.siguiente": [
      "Ahora podés buscar sus lugares: «Buscar lugar» (algo concreto) o «Lugar al azar»."
    ],
    "as.llena": [
      "La Tabla de la Zona de {pl.nombre} está llena ({cap.usados} de {cap.max} puntos de interés). Para sumar otro hay que liberar uno."
    ],
    "as.pregunta_liberar": [
      "¿Cuál punto de interés liberás para hacer lugar? (Queda tachado en tu lista como historia; no se borra.)"
    ],
    "as.liberado": [
      "{el.nombre} queda liberado: ya no ocupa lugar en la Tabla de la Zona."
    ],
    "as.no_libera": [
      "No se liberó nada: no se busca. Podés tachar (✓) un lugar a mano en el panel y volver a intentar."
    ],
    "as.anotar": [
      "Como nombre va el tipo de lugar: ponele el suyo en la sugerencia de arriba (o después, en su ficha). Al anotarlo ocupa un lugar en la Tabla de la Zona."
    ],
    "as.evento_si": [
      "¿Pasa algo? {r.texto}."
    ],
    "as.evento_no": [
      "¿Pasa algo? {r.texto}."
    ],
    "int.habitacion": [
      "{entrada.habitacion} ({entrada.medidas})."
    ],
    "int.quien_nadie": [
      "No hay nadie."
    ],
    "int.quien_alguien": [
      "Hay alguien:"
    ],
    "int.quien_varias": [
      "Hay varias personas. La que se te acerca (o la que manda):"
    ],
    "vj.aviso_probabilidad": [
      "La probabilidad que viene elegida es la sugerida, pero algunas cosas pueden cambiarla: el contexto, si la zona es peligrosa o está habitada, si viajás con sigilo o haciendo ruido, la hora del día, etc."
    ],
    "mz.aviso_probabilidad": [
      "La probabilidad que viene elegida es la sugerida, pero algunas cosas pueden cambiarla: el contexto, si sabés que la mazmorra está habitada o abandonada, si hiciste ruido, si dieron la alarma, cuánto tiempo te quedás, etc."
    ]
  },
  "estado": {
    "valores": {
      "mz_salas": {
        "texto": "Salas de la mazmorra",
        "descripcion": "Cuántas salas tiene la mazmorra donde estás. Cada mazmorra tiene su límite: sale al crearla o, si no, con la primera tirada adentro («—» = todavía no se tiró).",
        "inicial": 0,
        "min": 1,
        "max": 999,
        "plegado": true,
        "mazmorra": "salas"
      },
      "mz_vistas": {
        "texto": "Salas vistas",
        "descripcion": "Cuántas salas recorriste de la mazmorra donde estás (cada «Sala» suma una). Al pasar el total, avisa que no hay más.",
        "inicial": 0,
        "min": 0,
        "max": 999,
        "plegado": true,
        "mazmorra": "vistas",
        "cuenta_salas": true
      }
    },
    "listas": {
      "lugares": {
        "ayuda": "Todo lo que sabés del mundo: casillas del mapa, puntos de interés (una taberna dentro de un pueblo, una sala de una mazmorra que querés recordar) y mazmorras. Tocá un nombre para abrir su ficha y completar datos. El botón **🗺 Mapa de casillas** de arriba abre el mapa de hexágonos. El último lugar que nombrás con `#` cuenta como «dónde estás» para Explorar y Viajar.",
        "capacidad": {
          "texto": "Puntos de interés",
          "campo": "tamano",
          "valores": {
            "asentamiento": 4,
            "aldea": 8,
            "pueblo": 10,
            "ciudad": 12,
            "metropolis": 20
          },
          "dentro": "dentro"
        },
        "acciones": [
          {
            "texto": "🎲 Entrar en la casilla",
            "procedimiento": "vj_entrar",
            "si": "el.campos.tipo == 'casilla' && !aqui",
            "descripcion": "Te mueve a esta casilla (📍) y tira todo lo de entrar: cuánto se tarda en cruzarla, cómo es su rasgo (la primera vez), qué encontrás (Explorar) y si pasa algo. Usalo para viajar: una vez por cada casilla a la que entrás."
          },
          {
            "texto": "Agregar mazmorra",
            "procedimiento": "mz_nueva",
            "entrada": {
              "anotar": "si"
            },
            "si": "el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento' && el.campos.principal != 'mar' && vacio(el.campos.tamano) && vacio(mazmorra)",
            "descripcion": "Arma una mazmorra en esta casilla (tamaño, tipo y entrada) y la anota dentro de ella. Usalo cuando decidís que acá hay una mazmorra (si Explorar encuentra una, ya te lo ofrece solo)."
          },
          {
            "texto": "Cambiar mazmorra",
            "procedimiento": "mz_cambiar",
            "entrada": {
              "anotar": "si"
            },
            "si": "el.campos.tipo == 'casilla' && !vacio(mazmorra)",
            "descripcion": "Reemplaza la mazmorra de esta casilla por una nueva (tamaño, tipo y entrada); te pide confirmar y la vieja queda tachada, como historia."
          },
          {
            "texto": "🔎 Cómo es",
            "procedimiento": "vj_rasgo",
            "si": "el.campos.tipo == 'casilla' && (el.campos.principal == 'rio' || el.campos.principal == 'lago' || el.campos.principal == 'interes' || el.campos.principal == 'barranco' || el.campos.principal == 'bosquecillo' || el.campos.principal == 'claro' || el.campos.principal == 'tala' || el.campos.principal == 'afloramiento')",
            "descripcion": "Cómo es su rasgo (río, lago, quebrada, lugar de interés, arboleda, claro, desmonte o peñascal), en dos palabras, y lo anota en «Cómo es»; si ya tenía, te pregunta antes de reemplazarlo. «Entrar en la casilla» ya lo tira la primera vez: usalo para volver a tirarlo o para saberlo antes de llegar."
          },
          {
            "texto": "Explorar",
            "intencion": "ex_terreno",
            "si": "el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento'",
            "descripcion": "Solo qué encontrás al recorrer esta casilla, según su terreno: no te mueve, no cuenta horas ni pregunta si pasa algo. «Entrar en la casilla» ya lo tira: usalo si te quedás más tiempo en la misma casilla (buscar algo, otro día de recorrida)."
          },
          {
            "texto": "🏘 Presentar el asentamiento",
            "procedimiento": "as_presentar",
            "si": "el.campos.tipo == 'casilla' && el.campos.principal == 'asentamiento' && vacio(el.campos.tamano)",
            "descripcion": "Nombre, tamaño (de ahí salen sus puntos de interés) y dos palabras de cómo es. «Entrar en la casilla» ya lo pide si falta: usalo para presentarlo sin entrar."
          },
          {
            "texto": "Buscar lugar",
            "intencion": "loc_buscar",
            "si": "!vacio(el.campos.tamano)",
            "descripcion": "Buscar un lugar concreto (taberna, templo, mercado…) en este asentamiento; la dificultad depende de su tamaño. Si lo encontrás, sale con nombre y dos palabras de cómo es. Usalo cuando el personaje sale a buscar algo que necesita."
          },
          {
            "texto": "Lugar al azar",
            "intencion": "loc_azar",
            "si": "!vacio(el.campos.tamano)",
            "descripcion": "Un punto de interés al azar de este asentamiento, según su tamaño, con nombre y dos palabras de cómo es. Usalo cuando el personaje pasea sin rumbo o querés ver qué hay en el camino."
          },
          {
            "texto": "¿Pasa algo?",
            "intencion": "as_evento",
            "elegir_antes": true,
            "si": "!vacio(el.campos.tamano)",
            "descripcion": "Pregunta al [[oráculo]] (Casi imposible por defecto) si pasa algo en el asentamiento y, si sí, tira una descripción para interpretar (se cambia en Opciones). Usalo cuando el personaje llega, pasa la noche o se queda un buen rato y querés ver si ocurre algo; una vez por llegada o por cada tramo de tiempo."
          },
          {
            "texto": "¿Pasa algo?",
            "intencion": "vj_pasa_algo",
            "elegir_antes": true,
            "si": "el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && el.campos.terreno != 'mar' && el.campos.principal != 'mar' && el.campos.terreno != 'montanas' && el.campos.principal != 'montanas'",
            "descripcion": "Pregunta al [[oráculo]] si pasa algo en esta casilla y, si sí, tira una descripción para interpretar (se cambia en Opciones). «Entrar en la casilla» ya lo pregunta al entrar: usalo si te quedás más tiempo en la misma casilla (otro día de recorrida, esperar, buscar algo)."
          },
          {
            "texto": "¿Pasa algo?",
            "intencion": "vj_pasa_algo",
            "elegir_antes": true,
            "defecto_opcion": {
              "probabilidad": "vj_prob_evento_mar"
            },
            "si": "el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && (el.campos.terreno == 'mar' || el.campos.principal == 'mar')",
            "descripcion": "Pregunta al [[oráculo]] si pasa algo en esta casilla de mar (con la probabilidad del mar de Opciones, Casi imposible por defecto) y, si sí, tira una descripción para interpretar (se cambia en Opciones). «Entrar en la casilla» ya lo pregunta al entrar: usalo si te quedás más tiempo en la misma casilla (otro día de recorrida, esperar, buscar algo)."
          },
          {
            "texto": "¿Pasa algo?",
            "intencion": "vj_pasa_algo",
            "elegir_antes": true,
            "defecto_opcion": {
              "probabilidad": "vj_prob_evento_montanas"
            },
            "si": "el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && (el.campos.terreno == 'montanas' || el.campos.principal == 'montanas')",
            "descripcion": "Pregunta al [[oráculo]] si pasa algo en esta casilla de montañas (con la probabilidad de montañas de Opciones, Casi imposible por defecto) y, si sí, tira una descripción para interpretar (se cambia en Opciones). «Entrar en la casilla» ya lo pregunta al entrar: usalo si te quedás más tiempo en la misma casilla (otro día de recorrida, esperar, buscar algo)."
          },
          {
            "texto": "Crear un PNJ",
            "intencion": "generar_pnj",
            "si": "el.campos.tipo == 'locacion'",
            "descripcion": "Alguien que está en este lugar: aspecto, a qué se dedica, personalidad, qué quiere, género y edad. Usalo cuando el personaje busca a alguien o aparece gente con quien hablar."
          },
          {
            "texto": "Descriptores",
            "intencion": "descripcion",
            "si": "el.campos.tipo == 'locacion'",
            "descripcion": "Dos palabras para interpretar cómo es este lugar. «Buscar lugar» y «Lugar al azar» ya las tiran al encontrarlo: usalo para tirar otras."
          },
          {
            "texto": "Taberna",
            "procedimiento": "exp_taberna",
            "como": "lugar",
            "si": "el.campos.tipo == 'locacion' && contiene(el.nombre + ' ' + el.notas, 'posada|taberna|hosteria|hostal|cantina|meson')",
            "descripcion": "Nombre y quien la atiende (un PNJ nuevo), y un botón para escuchar un rumor. Usalo la primera vez que entrás."
          },
          {
            "texto": "Cómo es por dentro",
            "procedimiento": "mt_interiores",
            "si": "el.campos.tipo == 'locacion'",
            "descripcion": "Dos palabras de cómo es por dentro la vivienda o el local ([[Lugares]], de Palabras por tema). Usalo al entrar, para imaginarlo."
          },
          {
            "texto": "Tras una puerta",
            "intencion": "mz_tras_puerta",
            "principal": true,
            "si": "el.campos.tipo == 'mazmorra'",
            "descripcion": "Qué hay del otro lado de una puerta (también de una secreta): un pasillo, unas escaleras que suben o bajan, o una sala. Usalo cuando la abrís y pasás. Si está trabada, cerrada o con trampa, preguntale al oráculo."
          },
          {
            "texto": "Pasillo",
            "intencion": "mz_pasillo",
            "si": "el.campos.tipo == 'mazmorra'",
            "descripcion": "Cómo sigue un pasillo y qué hay en él; antes de verlo elegís la probabilidad de «¿Pasa algo?» (o no tirarlo) y aparece todo junto. Usalo cada vez que avanzás por un pasillo."
          },
          {
            "texto": "Sala",
            "intencion": "mz_sala",
            "si": "el.campos.tipo == 'mazmorra'",
            "descripcion": "Una sala nueva: cómo es, sus salidas y su contenido; antes de verla elegís la probabilidad de «¿Pasa algo?» (o no tirarlo) y aparece todo junto. Usalo al entrar en una sala que no conocés."
          },
          {
            "texto": "Escaleras",
            "intencion": "mz_escaleras",
            "si": "el.campos.tipo == 'mazmorra'",
            "descripcion": "Tomás unas escaleras que encontraste vos: suben o bajan un nivel (si tu frase no lo dice, te pregunta) y sigue qué hay al llegar. Las escaleras que da una tirada ya dicen si suben o bajan y se siguen solas."
          },
          {
            "texto": "¿Pasa algo?",
            "intencion": "mz_pasa_algo",
            "elegir_antes": true,
            "principal": true,
            "si": "el.campos.tipo == 'mazmorra'",
            "descripcion": "Pregunta al [[oráculo]] si pasa algo en la mazmorra (viene en Probable; se cambia en Opciones) y, si sí, tira una descripción para interpretar. Usalo cada vez que pasa un rato adentro."
          },
          {
            "texto": "Encuentro",
            "intencion": "encuentro",
            "principal": true,
            "si": "el.campos.tipo == 'mazmorra' || (el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento') || !vacio(el.campos.tamano)",
            "descripcion": "Tira la [[Dificultad]] del encuentro y le pregunta al [[oráculo]] si hay algo más (elegís la probabilidad). Si sale que sí, tira la [[Dinámica del encuentro]]. Deja un botón para [[Iniciar conflicto]] con esa dificultad."
          },
          {
            "texto": "Iniciar conflicto",
            "intencion": "conflicto_nuevo",
            "si": "el.campos.tipo == 'mazmorra' || (el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento') || !vacio(el.campos.tamano)",
            "descripcion": "Anota un conflicto (pelea, persecución, discusión…): qué está en juego y qué tan difícil es (o la [[Dificultad]] al azar)."
          }
        ],
        "orden": [
          "tipo",
          "mz_tipo",
          "loc_tipo",
          "terreno",
          "codigo",
          "principal",
          "detalle",
          "tamano",
          "dentro"
        ],
        "mostrar": {
          "detalle": [
            {
              "campo": "tipo",
              "valores": [
                "casilla"
              ]
            },
            {
              "campo": "principal",
              "valores": [
                "rio",
                "lago",
                "interes",
                "barranco",
                "bosquecillo",
                "claro",
                "tala",
                "afloramiento"
              ]
            }
          ],
          "terreno": {
            "campo": "tipo",
            "valores": [
              "casilla"
            ]
          },
          "codigo": {
            "campo": "tipo",
            "valores": [
              "casilla"
            ]
          },
          "principal": {
            "campo": "tipo",
            "valores": [
              "casilla"
            ]
          },
          "tamano": [
            {
              "campo": "tipo",
              "valores": [
                "casilla"
              ]
            },
            {
              "campo": "principal",
              "valores": [
                "asentamiento"
              ]
            }
          ],
          "dentro": {
            "campo": "tipo",
            "valores": [
              "locacion",
              "mazmorra"
            ]
          },
          "mz_tipo": {
            "campo": "tipo",
            "valores": [
              "mazmorra"
            ]
          },
          "loc_tipo": {
            "campo": "tipo",
            "valores": [
              "locacion"
            ]
          }
        },
        "inferir": {
          "tipo": [
            {
              "campo": "dentro",
              "valor": "locacion"
            },
            {
              "campo": "codigo",
              "valor": "casilla"
            },
            {
              "campo": "principal",
              "valor": "casilla"
            },
            {
              "campo": "tamano",
              "valor": "casilla"
            },
            {
              "campo": "terreno",
              "valor": "casilla"
            }
          ],
          "principal": [
            {
              "campo": "tamano",
              "valor": "asentamiento"
            }
          ]
        },
        "campos": {
          "terreno": {
            "texto": "Terreno",
            "defecto": "",
            "valores": [
              {
                "id": "",
                "texto": "(sin dato)"
              },
              {
                "id": "artico",
                "texto": "Ártico"
              },
              {
                "id": "costa",
                "texto": "Costa"
              },
              {
                "id": "desierto",
                "texto": "Desierto"
              },
              {
                "id": "bosque",
                "texto": "Bosque / jungla"
              },
              {
                "id": "pradera",
                "texto": "Pradera / llanura"
              },
              {
                "id": "colinas",
                "texto": "Colinas"
              },
              {
                "id": "montanas",
                "texto": "Montañas"
              },
              {
                "id": "pantano",
                "texto": "Pantano"
              },
              {
                "id": "mar",
                "texto": "Mar"
              }
            ],
            "nota": "Si un lugar tiene terreno, «exploro» lo usa sin preguntar. En el mar, «Explorar» usa una tabla propia (Explorar el mar)."
          },
          "tipo": {
            "texto": "Tipo de lugar",
            "defecto": "",
            "valores": [
              {
                "id": "",
                "texto": "(sin dato)"
              },
              {
                "id": "casilla",
                "texto": "Casilla de mapa"
              },
              {
                "id": "locacion",
                "texto": "Punto de interés (taberna, tienda, templo, sala…)"
              },
              {
                "id": "mazmorra",
                "texto": "Mazmorra"
              }
            ],
            "nota": "Según el tipo se piden otros datos: una casilla de mapa tiene terreno, código y rasgo principal (y tamaño si es un asentamiento); un punto de interés o una mazmorra están dentro de otro lugar (la mazmorra, en la casilla donde está su entrada). Un punto de interés dentro de una mazmorra se liga además a una de sus salas."
          },
          "mz_tipo": {
            "texto": "Tipo de mazmorra",
            "defecto": "",
            "valores": [
              {
                "id": "",
                "texto": "(sin tipo: como Fortaleza en ruinas)"
              },
              {
                "id": "cueva",
                "texto": "Cueva"
              },
              {
                "id": "mina",
                "texto": "Mina"
              },
              {
                "id": "cripta",
                "texto": "Cripta"
              },
              {
                "id": "fortaleza",
                "texto": "Fortaleza en ruinas"
              },
              {
                "id": "cloacas",
                "texto": "Cloacas"
              },
              {
                "id": "torre",
                "texto": "Torre hundida"
              }
            ],
            "nota": "Cambia cómo se arman sus pasillos, salas y contenido. Lo anota «Mazmorra nueva» (y el mapa); las mazmorras de antes no tienen tipo y se arman como una Fortaleza en ruinas."
          },
          "loc_tipo": {
            "texto": "Tipo de punto de interés",
            "defecto": "",
            "desde_notas": true,
            "valores": [
              {
                "id": "",
                "texto": "(sin dato)"
              },
              {
                "id": "posada",
                "texto": "Posada / Taberna"
              },
              {
                "id": "monturas",
                "texto": "Animales y Monturas"
              },
              {
                "id": "biblioteca",
                "texto": "Biblioteca (Libros y Mapas)"
              },
              {
                "id": "comerciante",
                "texto": "Comerciante"
              },
              {
                "id": "banco",
                "texto": "Banco"
              },
              {
                "id": "templo",
                "texto": "Templo (rituales, bautizos, casamientos, etc.)"
              },
              {
                "id": "necromancia",
                "texto": "Necromancia / Resurrección"
              },
              {
                "id": "mensajeria",
                "texto": "Mensajería"
              },
              {
                "id": "burdel",
                "texto": "Burdel / Casa de Apuestas"
              },
              {
                "id": "curandero",
                "texto": "Curandero"
              },
              {
                "id": "universidad",
                "texto": "Universidad"
              },
              {
                "id": "mercenarios",
                "texto": "Mercenarios"
              }
            ],
            "nota": "Lo completan «Lugar al azar», «Buscar lugar» y «Taberna» (en los puntos de interés anotados antes, se saca del principio de las notas). Dice qué habitaciones tiene su plano interior."
          },
          "tamano": {
            "texto": "Tamaño (si es un asentamiento)",
            "defecto": "",
            "valores": [
              {
                "id": "",
                "texto": "(sin dato)"
              },
              {
                "id": "asentamiento",
                "texto": "Campamento"
              },
              {
                "id": "aldea",
                "texto": "Aldea"
              },
              {
                "id": "pueblo",
                "texto": "Pueblo"
              },
              {
                "id": "ciudad",
                "texto": "Ciudad"
              },
              {
                "id": "metropolis",
                "texto": "Metrópolis"
              }
            ],
            "nota": "La búsqueda de lugares usa este tamaño sin preguntar."
          },
          "codigo": {
            "texto": "Código de casilla",
            "tipo": "texto",
            "antes_del_nombre": true,
            "nota": "Ej. 1307 en un mapa de hexágonos; con «-» adelante de una mitad, negativa (ej. -01-05). Se ve antes del nombre."
          },
          "dentro": {
            "texto": "Dentro de",
            "tipo": "lista",
            "lista": "lugares",
            "nota": "En qué lugar está este (una posada dentro de una ciudad, una ciudad dentro de una casilla). El panel los muestra anidados."
          },
          "detalle": {
            "texto": "Cómo es (detalle del rasgo)",
            "tipo": "texto",
            "nota": "Lo tira «Entrar en la casilla» la primera vez, o el botón «🔎 Cómo es» de la ficha (con la tabla del rasgo: río, lago, quebrada, lugar de interés, arboleda, claro, desmonte o peñascal)."
          },
          "principal": {
            "texto": "Rasgo principal",
            "defecto": "",
            "nota": "Lo que define a la casilla en el mapa (da su color). El generador lo completa; a mano se elige.",
            "valores": [
              {
                "id": "",
                "texto": "(sin dato)"
              },
              {
                "id": "artico",
                "texto": "Ártico"
              },
              {
                "id": "costa",
                "texto": "Costa"
              },
              {
                "id": "desierto",
                "texto": "Desierto"
              },
              {
                "id": "bosque",
                "texto": "Bosque / jungla"
              },
              {
                "id": "pradera",
                "texto": "Pradera / llanura"
              },
              {
                "id": "colinas",
                "texto": "Colinas"
              },
              {
                "id": "montanas",
                "texto": "Montañas"
              },
              {
                "id": "pantano",
                "texto": "Pantano"
              },
              {
                "id": "mar",
                "texto": "Mar"
              },
              {
                "id": "rio",
                "texto": "Río o arroyo"
              },
              {
                "id": "lago",
                "texto": "Lago / oasis"
              },
              {
                "id": "barranco",
                "texto": "Quebrada"
              },
              {
                "id": "bosquecillo",
                "texto": "Arboleda"
              },
              {
                "id": "claro",
                "texto": "Claro"
              },
              {
                "id": "tala",
                "texto": "Desmonte"
              },
              {
                "id": "afloramiento",
                "texto": "Peñascal"
              },
              {
                "id": "asentamiento",
                "texto": "Asentamiento"
              },
              {
                "id": "interes",
                "texto": "Lugar de interés"
              },
              {
                "id": "guarida",
                "texto": "Guarida"
              }
            ]
          }
        },
        "mapa": {
          "ayuda": "El mapa muestra las casillas con código (columna + fila, por ejemplo `0304`) como hexágonos coloreados según su rasgo principal. Tocá un hexágono para ver su ficha, anotar qué hay o mover tu 📍. **Generar un mapa…** crea muchas casillas de una vez. En **Guías** hay un tutorial paso a paso.",
          "texto": "Mapa de casillas",
          "campo": "codigo",
          "descubrir": {
            "al_llegar": "todo",
            "vecinas": "terreno"
          },
          "al_llegar_acciones": [
            {
              "texto": "🎲 Entrar en la casilla",
              "procedimiento": "vj_entrar",
              "donde": "todas",
              "sin_anotar": true,
              "si": "!aqui",
              "principal": true,
              "descripcion": "Te mueve a esta casilla (📍) y anota en el diario cuánto se tarda en cruzarla, cómo es su rasgo (la primera vez), qué encontrás (Explorar) y si pasa algo. Usalo para viajar: una vez por cada casilla a la que entrás."
            },
            {
              "texto": "Explorar",
              "procedimiento": "exp_terreno",
              "si": "el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento'",
              "principal": "el.campos.principal == el.campos.terreno && vacio(el.notas)",
              "descripcion": "Solo qué encontrás al recorrer esta casilla, según su terreno: no te mueve, no cuenta horas ni pregunta si pasa algo. «Entrar en la casilla» ya lo tira: usalo si te quedás más tiempo en la misma casilla (buscar algo, otro día de recorrida)."
            },
            {
              "texto": "Agregar mazmorra",
              "procedimiento": "mz_nueva",
              "entrada": {
                "anotar": "si"
              },
              "donde": "todas",
              "si": "conocida && el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento' && el.campos.principal != 'mar' && vacio(el.campos.tamano) && vacio(mazmorra)",
              "descripcion": "Arma una mazmorra en esta casilla (tamaño, tipo y entrada) y la anota dentro de ella, sin moverte. Usalo cuando decidís que acá hay una mazmorra (si Explorar encuentra una, ya te lo ofrece solo)."
            },
            {
              "texto": "Cambiar mazmorra",
              "procedimiento": "mz_cambiar",
              "entrada": {
                "anotar": "si"
              },
              "donde": "todas",
              "secundaria": true,
              "si": "conocida && el.campos.tipo == 'casilla' && !vacio(mazmorra)",
              "descripcion": "Reemplaza la mazmorra de esta casilla por una nueva (tamaño, tipo y entrada), sin moverte; te pide confirmar y la vieja queda tachada, como historia."
            },
            {
              "texto": "🔎 Cómo es",
              "procedimiento": "vj_rasgo",
              "donde": "todas",
              "principal": "vacio(el.campos.detalle)",
              "si": "conocida && (el.campos.principal == 'rio' || el.campos.principal == 'lago' || el.campos.principal == 'interes' || el.campos.principal == 'barranco' || el.campos.principal == 'bosquecillo' || el.campos.principal == 'claro' || el.campos.principal == 'tala' || el.campos.principal == 'afloramiento')",
              "descripcion": "Cómo es su rasgo (río, lago, quebrada, lugar de interés, arboleda, claro, desmonte o peñascal), en dos palabras, y lo anota en «Cómo es»; si ya tenía, te pregunta antes de reemplazarlo. No hace falta estar ahí. «Entrar en la casilla» ya lo tira la primera vez: usalo para volver a tirarlo o para saberlo antes de llegar."
            },
            {
              "texto": "🏘 Presentar el asentamiento",
              "procedimiento": "as_presentar",
              "donde": "todas",
              "si": "conocida && el.campos.principal == 'asentamiento' && vacio(el.campos.tamano)",
              "principal": true,
              "descripcion": "Nombre, tamaño (de ahí salen sus puntos de interés) y dos palabras de cómo es. No hace falta estar ahí. «Entrar en la casilla» ya lo pide si falta: usalo para presentarlo antes de llegar."
            },
            {
              "texto": "Buscar lugar",
              "intencion": "loc_buscar",
              "si": "conocida && !vacio(el.campos.tamano)",
              "principal": true,
              "descripcion": "Buscar un lugar concreto (taberna, templo, mercado…) en este asentamiento; la dificultad depende de su tamaño. Si lo encontrás, sale con nombre y dos palabras de cómo es. Usalo cuando el personaje sale a buscar algo que necesita."
            },
            {
              "texto": "Lugar al azar",
              "intencion": "loc_azar",
              "si": "conocida && !vacio(el.campos.tamano)",
              "descripcion": "Un punto de interés al azar de este asentamiento, según su tamaño, con nombre y dos palabras de cómo es. Usalo cuando el personaje pasea sin rumbo o querés ver qué hay en el camino."
            },
            {
              "texto": "¿Pasa algo?",
              "intencion": "as_evento",
              "elegir_antes": true,
              "si": "conocida && !vacio(el.campos.tamano)",
              "descripcion": "Pregunta al [[oráculo]] (Casi imposible por defecto) si pasa algo en el asentamiento y, si sí, tira una descripción para interpretar (se cambia en Opciones). Usalo cuando el personaje llega, pasa la noche o se queda un buen rato y querés ver si ocurre algo; una vez por llegada o por cada tramo de tiempo."
            },
            {
              "texto": "¿Pasa algo?",
              "intencion": "vj_pasa_algo",
              "elegir_antes": true,
              "si": "conocida && el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && el.campos.terreno != 'mar' && el.campos.principal != 'mar' && el.campos.terreno != 'montanas' && el.campos.principal != 'montanas'",
              "descripcion": "Pregunta al [[oráculo]] si pasa algo en esta casilla y, si sí, tira una descripción para interpretar (se cambia en Opciones). «Entrar en la casilla» ya lo pregunta al entrar: usalo si te quedás más tiempo en la misma casilla (otro día de recorrida, esperar, buscar algo)."
            },
            {
              "texto": "¿Pasa algo?",
              "intencion": "vj_pasa_algo",
              "elegir_antes": true,
              "defecto_opcion": {
                "probabilidad": "vj_prob_evento_mar"
              },
              "si": "conocida && el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && (el.campos.terreno == 'mar' || el.campos.principal == 'mar')",
              "descripcion": "Pregunta al [[oráculo]] si pasa algo en esta casilla de mar (con la probabilidad del mar de Opciones, Casi imposible por defecto) y, si sí, tira una descripción para interpretar (se cambia en Opciones). «Entrar en la casilla» ya lo pregunta al entrar: usalo si te quedás más tiempo en la misma casilla (otro día de recorrida, esperar, buscar algo)."
            },
            {
              "texto": "¿Pasa algo?",
              "intencion": "vj_pasa_algo",
              "elegir_antes": true,
              "defecto_opcion": {
                "probabilidad": "vj_prob_evento_montanas"
              },
              "si": "conocida && el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && (el.campos.terreno == 'montanas' || el.campos.principal == 'montanas')",
              "descripcion": "Pregunta al [[oráculo]] si pasa algo en esta casilla de montañas (con la probabilidad de montañas de Opciones, Casi imposible por defecto) y, si sí, tira una descripción para interpretar (se cambia en Opciones). «Entrar en la casilla» ya lo pregunta al entrar: usalo si te quedás más tiempo en la misma casilla (otro día de recorrida, esperar, buscar algo)."
            },
            {
              "texto": "Encuentro",
              "intencion": "encuentro",
              "si": "conocida && ((el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento') || !vacio(el.campos.tamano))",
              "descripcion": "Tira la [[Dificultad]] del encuentro y le pregunta al [[oráculo]] si hay algo más (elegís la probabilidad). Si sale que sí, tira la [[Dinámica del encuentro]]."
            },
            {
              "texto": "Iniciar conflicto",
              "intencion": "conflicto_nuevo",
              "si": "conocida && ((el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento') || !vacio(el.campos.tamano))",
              "descripcion": "Anota un conflicto (pelea, persecución, discusión…): qué está en juego y qué tan difícil es."
            },
            {
              "texto": "🌦 Clima del día",
              "procedimiento": "exp_clima",
              "descripcion": "Tira el clima del día y lo anota en el diario. Al empezar cada día (también está en «Exploración», grupo Terreno salvaje)."
            },
            {
              "texto": "🛏 Descansar",
              "intencion": "ex_campamento",
              "entrada": {
                "probabilidad": "casi_imposible"
              },
              "elegir_antes": true,
              "aviso": "La probabilidad que viene elegida es la sugerida, pero algunas cosas pueden cambiarla: el contexto, la calidad de la taberna o del lugar donde descansás, qué tan seguro es el asentamiento, si tu personaje tiene enemigos cerca, etc.",
              "si": "!vacio(el.campos.tamano)",
              "descripcion": "¿Te molestan mientras descansás en el asentamiento? Primero elegís la probabilidad (viene en Casi imposible) y apretás «Tirar»: pregunta al oráculo y, si sí, qué interrumpe el descanso."
            },
            {
              "texto": "⛺ Acampar",
              "intencion": "ex_campamento",
              "entrada": {
                "probabilidad": "improbable"
              },
              "elegir_antes": true,
              "aviso": "La probabilidad que viene elegida es la sugerida, pero algunas cosas pueden cambiarla: el contexto, el tipo de terreno donde decidiste acampar, si hay peligros cerca, si alguien hace guardia, si tu personaje tiene buenas habilidades de supervivencia, etc.",
              "si": "vacio(el.campos.tamano) && !(el.campos.terreno == 'mar' || el.campos.principal == 'mar' || el.campos.terreno == 'montanas' || el.campos.principal == 'montanas')",
              "descripcion": "¿Te molestan durante el descanso? Primero elegís la probabilidad (viene en Improbable) y apretás «Tirar»: pregunta al oráculo y, si sí, qué perturba el campamento."
            },
            {
              "texto": "⛺ Acampar",
              "intencion": "ex_campamento",
              "entrada": {
                "probabilidad": "muy_improbable"
              },
              "elegir_antes": true,
              "aviso": "La probabilidad que viene elegida es la sugerida, pero algunas cosas pueden cambiarla: el contexto, el tipo de terreno donde decidiste acampar, si hay peligros cerca, si alguien hace guardia, si tu personaje tiene buenas habilidades de supervivencia, etc.",
              "si": "vacio(el.campos.tamano) && (el.campos.terreno == 'mar' || el.campos.principal == 'mar' || el.campos.terreno == 'montanas' || el.campos.principal == 'montanas')",
              "descripcion": "¿Te molestan durante el descanso? Primero elegís la probabilidad (en mar y montañas viene en Muy improbable) y apretás «Tirar»: pregunta al oráculo y, si sí, qué perturba el campamento."
            },
            {
              "texto": "🔁 Cambiar asentamiento",
              "procedimiento": "as_presentar",
              "donde": "todas",
              "secundaria": true,
              "si": "conocida && !vacio(el.campos.tamano)",
              "descripcion": "Reemplaza este asentamiento por uno nuevo (nombre y tamaño); te pide confirmar y los lugares anotados quedan tachados, como historia. No hace falta estar ahí."
            }
          ],
          "marcas": [
            {
              "icono": "⛺",
              "texto": "Campamento",
              "campo": "tamano",
              "valores": [
                "asentamiento"
              ],
              "color": "#8d5a2b",
              "svg": [
                {
                  "d": "M12 3 L22 21 H2 Z",
                  "c": "#d9b26f"
                },
                {
                  "d": "M12 10 L16.5 21 H7.5 Z",
                  "c": "#5b3a1e"
                },
                {
                  "d": "M12 3 L12 10",
                  "c": "none"
                }
              ]
            },
            {
              "icono": "🛖",
              "texto": "Aldea",
              "campo": "tamano",
              "valores": [
                "aldea"
              ],
              "color": "#2e7d32",
              "svg": [
                {
                  "d": "M5 11 H19 V21 H5 Z",
                  "c": "#ecd9ae"
                },
                {
                  "d": "M2.5 12.5 L12 3.5 L21.5 12.5 Z",
                  "c": "#c0482f"
                },
                {
                  "d": "M10 14.5 H14 V21 H10 Z",
                  "c": "#5b3a1e"
                }
              ]
            },
            {
              "icono": "🏘",
              "texto": "Pueblo",
              "campo": "tamano",
              "valores": [
                "pueblo"
              ],
              "color": "#1565c0",
              "svg": [
                {
                  "d": "M1.5 13 H11 V21 H1.5 Z",
                  "c": "#ecd9ae"
                },
                {
                  "d": "M0.5 14 L6.25 7.5 L12 14 Z",
                  "c": "#3f7fd1"
                },
                {
                  "d": "M11 11 H22.5 V21 H11 Z",
                  "c": "#f4e6c4"
                },
                {
                  "d": "M10 12 L16.75 3.5 L23.5 12 Z",
                  "c": "#d1432f"
                },
                {
                  "d": "M14.5 15 H18.5 V21 H14.5 Z",
                  "c": "#5b3a1e"
                }
              ]
            },
            {
              "icono": "🏙",
              "texto": "Ciudad",
              "campo": "tamano",
              "valores": [
                "ciudad"
              ],
              "color": "#7b1fa2",
              "svg": [
                {
                  "d": "M2.5 12 H21.5 V21 H2.5 Z",
                  "c": "#b9bccb"
                },
                {
                  "d": "M2 8 H8 V21 H2 Z",
                  "c": "#9da1b5"
                },
                {
                  "d": "M16 8 H22 V21 H16 Z",
                  "c": "#9da1b5"
                },
                {
                  "d": "M9 5 H15 V21 H9 Z",
                  "c": "#d2d5e2"
                },
                {
                  "d": "M1 8 L5 2.5 L9 8 Z",
                  "c": "#c0392b"
                },
                {
                  "d": "M15 8 L19 2.5 L23 8 Z",
                  "c": "#c0392b"
                },
                {
                  "d": "M8 5 L12 0.5 L16 5 Z",
                  "c": "#e0a526"
                },
                {
                  "d": "M10.3 21 V15.5 A1.7 1.7 0 0 1 13.7 15.5 V21 Z",
                  "c": "#3b2a1a"
                }
              ]
            },
            {
              "icono": "🌆",
              "texto": "Metrópolis",
              "campo": "tamano",
              "valores": [
                "metropolis"
              ],
              "color": "#c62828",
              "svg": [
                {
                  "d": "M1 21 V12 H7.5 V21 Z",
                  "c": "#6c8cf5"
                },
                {
                  "d": "M16.5 21 V9 H23 V21 Z",
                  "c": "#8aa2f7"
                },
                {
                  "d": "M7.5 21 V5 H16.5 V21 Z",
                  "c": "#3d5be0"
                },
                {
                  "d": "M11.2 5 L12 0.8 L12.8 5 Z",
                  "c": "#ffd43b"
                },
                {
                  "d": "M9.5 8 H11 V10 H9.5 Z M13 8 H14.5 V10 H13 Z M9.5 12.5 H11 V14.5 H9.5 Z M13 12.5 H14.5 V14.5 H13 Z M9.5 17 H11 V19 H9.5 Z M13 17 H14.5 V19 H13 Z",
                  "c": "#ffe066"
                }
              ]
            },
            {
              "icono": "💀",
              "texto": "Mazmorra",
              "campo": "tipo",
              "valores": [
                "mazmorra"
              ]
            }
          ],
          "guia_rapida": {
            "boton": "🧭 Cómo explorar",
            "titulo": "Cómo explorar con el mapa",
            "texto": "**1. Al empezar el día**\n**👤 Vos:** [[tirar:exp_clima|Clima del día]] (también en «Exploración», grupo Terreno salvaje).\n**⚙ The Adventure Table:** tira el clima y lo anota en el diario.\n\n**2. Viajar**\n**👤 Vos:** elegí la casilla vecina a la que vas y tocá 🎲 Entrar en la casilla (📍 Moverme acá mueve tu marca sin tirar nada).\n**⚙ The Adventure Table:** te pone el 📍 ahí, anota cuántas horas lleva cruzarla, su rasgo, qué encontrás (Explorar) y si pasa algo.\n\n**3. Si encontrás algo**\n**⚙ The Adventure Table:** te propone anotar el lugar.\n**👤 Vos:** aceptá o descartá.\n\n**4. Si hay un asentamiento**\n**⚙ The Adventure Table:** te pide nombre y tamaño (también 🏘 Presentar el asentamiento).\n**👤 Vos:** después, Buscar lugar o Lugar al azar (menú «Exploración», grupo Asentamiento).\n\n**5. Acampar**\n**👤 Vos:** apretá Acampar a la noche, recomendado cuando lleves unas 12 horas de viaje. También está Esperar unas horas.\n**⚙ The Adventure Table:** pregunta al oráculo si pasa algo.\n\n**Las horas las llevás vos:** fácil (pradera, costa) 3 h; difícil (bosque, colinas, desierto, ártico) 6 h; muy difícil (montañas, pantano) 12 h.\n\nMás detalle en Guías → Exploración."
          },
          "mazmorra": {
            "campo": "tipo",
            "valores": [
              "mazmorra"
            ],
            "puntos": {
              "campos": {
                "tipo": "locacion"
              },
              "dentro": "dentro"
            },
            "generar": {
              "procedimiento": "mz_generar",
              "desde": {
                "sala": "mz_tras_puerta",
                "pasillo": "mz_pasillo",
                "escalera": "mz_tras_puerta"
              },
              "tope": 60
            },
            "estilos": {
              "campo": "mz_tipo",
              "defecto": "piedra",
              "valores": {
                "cueva": "cueva",
                "mina": "cueva"
              }
            }
          },
          "asentamiento": {
            "texto": "Plano del asentamiento",
            "ayuda": "Un dibujo del asentamiento, opcional: calles, plaza, casas, cultivos y bosque, con agua y muelles si la casilla es de costa. Los edificios azulados son espacios libres para puntos de interés (tantos como le entran según su tamaño, numerados desde la plaza hacia afuera); los dorados con número ya tienen uno: pasá el mouse para ver cuál, y un clic abre su ficha. Cada punto de interés que anotás toma un espacio libre al azar; para moverlo, cambiá su espacio desde su ficha. «Otro plano» lo vuelve a generar y vuelve a ubicar todos. Arrastrá para moverte y usá la rueda del mouse o los botones para acercar o alejar.",
            "campo": "tamano",
            "terreno": "terreno",
            "tamanos": {
              "asentamiento": {
                "lado": 16,
                "casas": 9,
                "calles": 1,
                "ramales": 0,
                "plaza": 1.6,
                "cultivos": 1,
                "muelles": 1,
                "carpas": true
              },
              "aldea": {
                "lado": 24,
                "casas": 26,
                "calles": 2,
                "ramales": 1,
                "plaza": 1.8,
                "cultivos": 4,
                "muelles": 2
              },
              "pueblo": {
                "lado": 30,
                "casas": 70,
                "calles": 3,
                "ramales": 4,
                "manzanas": 0.3,
                "plaza": 2.4,
                "cultivos": 5,
                "muelles": 3
              },
              "ciudad": {
                "lado": 40,
                "casas": 170,
                "calles": 4,
                "ramales": 9,
                "manzanas": 0.7,
                "plaza": 3,
                "cultivos": 6,
                "muelles": 4,
                "muralla": true
              },
              "metropolis": {
                "lado": 54,
                "casas": 360,
                "calles": 4,
                "ramales": 18,
                "manzanas": 1,
                "plaza": 3.6,
                "cultivos": 7,
                "muelles": 6,
                "muralla": true
              }
            },
            "terreno_defecto": {
              "arboles": 0.2
            },
            "terrenos": {
              "costa": {
                "agua": true,
                "arboles": 0.12
              },
              "mar": {
                "agua": true,
                "arboles": 0.08
              },
              "bosque": {
                "arboles": 0.5,
                "cultivos": 0.6
              },
              "pradera": {
                "arboles": 0.12
              },
              "colinas": {
                "arboles": 0.18,
                "rocas": 0.03
              },
              "montanas": {
                "arboles": 0.12,
                "rocas": 0.08,
                "cultivos": 0.5,
                "colores": {
                  "fondo": "#a7b48f"
                }
              },
              "pantano": {
                "arboles": 0.22,
                "charcos": 0.12,
                "cultivos": 0.5,
                "colores": {
                  "fondo": "#97ad84"
                }
              },
              "desierto": {
                "arboles": 0.03,
                "rocas": 0.03,
                "cultivos": 0.4,
                "colores": {
                  "fondo": "#e2d3a4",
                  "arbol": "#7d9358",
                  "arbol_luz": "#98ab6c",
                  "calle": "#efe5c8",
                  "calle_borde": "#c4b07f"
                }
              },
              "artico": {
                "arboles": 0.1,
                "rocas": 0.03,
                "cultivos": 0,
                "colores": {
                  "fondo": "#e9eef0",
                  "arbol": "#4b6e5c",
                  "arbol_luz": "#628a74",
                  "calle": "#d3d7d6",
                  "calle_borde": "#a3a9aa"
                }
              }
            },
            "colores": {
              "fondo": "#a9c48d",
              "agua": "#6fa9b6",
              "agua_media": "#5d97a6",
              "agua_honda": "#4d8596",
              "orilla": "#d9cfa6",
              "calle": "#e3d7b9",
              "calle_borde": "#b8a786",
              "cultivo": "#a3896b",
              "cultivo_raya": "#87705a",
              "arbol": "#527d57",
              "arbol_borde": "#2f4b36",
              "arbol_luz": "#6f9a6f",
              "techo": "#a9714e",
              "techo_borde": "#5b3b29",
              "destacado": "#7b8ea4",
              "destacado_borde": "#3c4a5b",
              "ocupado": "#d1a947",
              "ocupado_borde": "#5f4510",
              "ocupado_texto": "#2b1d05",
              "resalte": "#c2362b",
              "carpa": "#ddcda6",
              "carpa_borde": "#7a6648",
              "roca": "#a29d93",
              "roca_borde": "#6d685f",
              "charco": "#7eaaa3",
              "muralla": "#9a9184",
              "muralla_borde": "#5d564d",
              "muelle": "#9c7652",
              "muelle_borde": "#5c4330",
              "texto": "#2b2a28"
            },
            "interiores": {
              "campo": "loc_tipo",
              "escala": 1.5,
              "medidas": {
                "grande": 20,
                "mediana": 12,
                "chica": 6
              },
              "ajuste": {
                "asentamiento": -2,
                "aldea": -1,
                "pueblo": 0,
                "ciudad": 1,
                "metropolis": 2
              },
              "procedimiento": "int_habitacion",
              "defecto": "otro",
              "tipos": {
                "posada": {
                  "cantidad": "3-5",
                  "siempre": [
                    {
                      "nombre": "Salón común",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Cocina"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Despensa",
                      "tamano": "chica"
                    },
                    {
                      "nombre": "Reservado"
                    },
                    {
                      "nombre": "Cuarto del posadero"
                    },
                    {
                      "nombre": "Letrinas",
                      "tamano": "chica"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.7,
                      "cantidad": "2-4",
                      "siempre": [
                        {
                          "nombre": "Cuarto de huéspedes"
                        }
                      ],
                      "pueden": [
                        {
                          "nombre": "Cuarto de huéspedes",
                          "varias": true
                        },
                        {
                          "nombre": "Dormitorio común",
                          "tamano": "grande"
                        }
                      ]
                    },
                    {
                      "nivel": -1,
                      "prob": 0.4,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Bodega",
                          "tamano": "grande"
                        }
                      ]
                    }
                  ]
                },
                "monturas": {
                  "cantidad": "2-4",
                  "siempre": [
                    {
                      "nombre": "Establo",
                      "tamano": "grande"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Cuarto de arreos"
                    },
                    {
                      "nombre": "Fragua de herraduras"
                    },
                    {
                      "nombre": "Cuarto del cuidador"
                    },
                    {
                      "nombre": "Corral cubierto",
                      "tamano": "grande"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.5,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Pajar",
                          "tamano": "grande"
                        }
                      ]
                    }
                  ]
                },
                "biblioteca": {
                  "cantidad": "3-5",
                  "siempre": [
                    {
                      "nombre": "Sala de lectura",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Depósito de libros"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Sala de mapas"
                    },
                    {
                      "nombre": "Sala de copistas"
                    },
                    {
                      "nombre": "Despacho"
                    },
                    {
                      "nombre": "Archivo cerrado",
                      "tamano": "chica"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.4,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Galería de estantes",
                          "tamano": "grande"
                        }
                      ]
                    },
                    {
                      "nivel": -1,
                      "prob": 0.3,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Archivo antiguo",
                          "tamano": "grande"
                        }
                      ]
                    }
                  ]
                },
                "comerciante": {
                  "cantidad": "2-3",
                  "siempre": [
                    {
                      "nombre": "Tienda"
                    },
                    {
                      "nombre": "Depósito"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Taller"
                    },
                    {
                      "nombre": "Despacho"
                    },
                    {
                      "nombre": "Cocina"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.6,
                      "cantidad": "2",
                      "siempre": [
                        {
                          "nombre": "Dormitorio"
                        },
                        {
                          "nombre": "Cocina"
                        }
                      ]
                    },
                    {
                      "nivel": -1,
                      "prob": 0.3,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Almacén",
                          "tamano": "grande"
                        }
                      ]
                    }
                  ]
                },
                "banco": {
                  "cantidad": "3-5",
                  "siempre": [
                    {
                      "nombre": "Sala de atención",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Bóveda"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Despacho"
                    },
                    {
                      "nombre": "Sala de cuentas"
                    },
                    {
                      "nombre": "Cuarto de guardia"
                    },
                    {
                      "nombre": "Archivo",
                      "tamano": "chica"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": -1,
                      "prob": 0.4,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Bóveda profunda",
                          "tamano": "grande"
                        }
                      ]
                    }
                  ]
                },
                "templo": {
                  "cantidad": "3-5",
                  "siempre": [
                    {
                      "nombre": "Nave",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Santuario del altar"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Sacristía"
                    },
                    {
                      "nombre": "Capilla lateral"
                    },
                    {
                      "nombre": "Celda",
                      "tamano": "chica",
                      "varias": true
                    },
                    {
                      "nombre": "Sala de reuniones"
                    },
                    {
                      "nombre": "Baptisterio"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": -1,
                      "prob": 0.5,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Cripta",
                          "tamano": "grande"
                        }
                      ]
                    },
                    {
                      "nivel": 1,
                      "prob": 0.3,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Campanario"
                        }
                      ]
                    }
                  ]
                },
                "necromancia": {
                  "cantidad": "3-4",
                  "siempre": [
                    {
                      "nombre": "Antesala"
                    },
                    {
                      "nombre": "Sala de rituales",
                      "tamano": "grande"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Depósito de cuerpos"
                    },
                    {
                      "nombre": "Laboratorio"
                    },
                    {
                      "nombre": "Biblioteca prohibida"
                    },
                    {
                      "nombre": "Celda",
                      "tamano": "chica"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": -1,
                      "prob": 0.6,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Osario",
                          "tamano": "grande"
                        }
                      ]
                    }
                  ]
                },
                "mensajeria": {
                  "cantidad": "2-4",
                  "siempre": [
                    {
                      "nombre": "Sala de despacho"
                    },
                    {
                      "nombre": "Sala de clasificación"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Cuarto de los mensajeros"
                    },
                    {
                      "nombre": "Archivo",
                      "tamano": "chica"
                    },
                    {
                      "nombre": "Establo de postas",
                      "tamano": "grande"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.5,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Palomar"
                        }
                      ]
                    }
                  ]
                },
                "burdel": {
                  "cantidad": "3-5",
                  "siempre": [
                    {
                      "nombre": "Salón",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Sala de juego",
                      "tamano": "grande"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Cuarto privado",
                      "varias": true
                    },
                    {
                      "nombre": "Barra"
                    },
                    {
                      "nombre": "Despacho del dueño"
                    },
                    {
                      "nombre": "Cuarto de guardia"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.6,
                      "cantidad": "2-4",
                      "siempre": [
                        {
                          "nombre": "Cuarto privado"
                        }
                      ],
                      "pueden": [
                        {
                          "nombre": "Cuarto privado",
                          "varias": true
                        }
                      ]
                    },
                    {
                      "nivel": -1,
                      "prob": 0.3,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Sala de apuestas escondida"
                        }
                      ]
                    }
                  ]
                },
                "curandero": {
                  "cantidad": "2-3",
                  "siempre": [
                    {
                      "nombre": "Sala de atención"
                    },
                    {
                      "nombre": "Botica",
                      "tamano": "chica"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Enfermería"
                    },
                    {
                      "nombre": "Secadero de hierbas"
                    },
                    {
                      "nombre": "Cuarto del curandero"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.4,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Dormitorio"
                        }
                      ]
                    }
                  ]
                },
                "universidad": {
                  "cantidad": "5-8",
                  "siempre": [
                    {
                      "nombre": "Vestíbulo",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Aula",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Biblioteca",
                      "tamano": "grande"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Aula",
                      "varias": true
                    },
                    {
                      "nombre": "Laboratorio"
                    },
                    {
                      "nombre": "Despacho del rector"
                    },
                    {
                      "nombre": "Comedor"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.7,
                      "cantidad": "3-5",
                      "siempre": [
                        {
                          "nombre": "Dormitorio de estudiantes"
                        }
                      ],
                      "pueden": [
                        {
                          "nombre": "Dormitorio de estudiantes",
                          "varias": true
                        },
                        {
                          "nombre": "Aula",
                          "varias": true
                        }
                      ]
                    },
                    {
                      "nivel": -1,
                      "prob": 0.3,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Laboratorio"
                        }
                      ]
                    }
                  ]
                },
                "mercenarios": {
                  "cantidad": "3-5",
                  "siempre": [
                    {
                      "nombre": "Sala común",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Armería"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Barracas",
                      "varias": true
                    },
                    {
                      "nombre": "Sala de entrenamiento",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Despacho del capitán"
                    },
                    {
                      "nombre": "Cocina"
                    },
                    {
                      "nombre": "Calabozo"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.5,
                      "cantidad": "1-2",
                      "siempre": [
                        {
                          "nombre": "Barracas"
                        }
                      ],
                      "pueden": [
                        {
                          "nombre": "Barracas",
                          "varias": true
                        }
                      ]
                    }
                  ]
                },
                "otro": {
                  "cantidad": "2-3",
                  "siempre": [
                    {
                      "nombre": "Sala principal"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Cocina"
                    },
                    {
                      "nombre": "Dormitorio"
                    },
                    {
                      "nombre": "Depósito"
                    },
                    {
                      "nombre": "Taller"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.3,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Dormitorio"
                        }
                      ]
                    }
                  ]
                }
              },
              "ayuda": "Cada cuadrado son 1,5 m. El interior se generó entero, oculto: entrás por la puerta de la calle y cada habitación se revela al tocar su puerta (el círculo con flecha); al diario va su nombre, cómo es y quién hay. Las escaleras llevan a la planta alta o al sótano. «Revelar» muestra todo (lo no explorado, más apagado) y «Ocultar» vuelve a esconderlo."
            }
          },
          "colores": {
            "campo": "principal",
            "defecto": "#c9a227",
            "paleta": {
              "artico": "#cfe3ea",
              "costa": "#e3cf8f",
              "desierto": "#d6b26a",
              "bosque": "#3f7d4a",
              "pradera": "#9bbf5a",
              "colinas": "#a8895a",
              "montanas": "#d3d5e0",
              "pantano": "#5b7a5a",
              "mar": "#2f6fb5",
              "rio": "#4aa3df",
              "lago": "#3b8fd0",
              "barranco": "#7a5a40",
              "bosquecillo": "#6fae5c",
              "claro": "#c3d98a",
              "tala": "#9a7b4f",
              "afloramiento": "#8d8f96",
              "asentamiento": "#e8a33a",
              "interes": "#c06adf",
              "guarida": "#d4504a"
            }
          },
          "generador": {
            "mazmorras": {
              "texto": "Mazmorras",
              "procedimiento": "mapa_mazmorra",
              "entrada": "mapa_mazmorra_entrada",
              "rehacer": "2026-12-10",
              "si": "el.campos.principal != 'asentamiento' && el.campos.principal != 'mar' && vacio(el.campos.tamano)",
              "campos": {
                "tipo": "mazmorra"
              },
              "opciones": [
                {
                  "texto": "Ninguna",
                  "prob": 0
                },
                {
                  "texto": "Algunas (~1 de cada 15 casillas)",
                  "prob": 0.067,
                  "defecto": true
                },
                {
                  "texto": "Todas las posibles",
                  "prob": 1
                }
              ]
            },
            "ayuda": "Crea casillas nuevas con terreno y rasgos al azar; las que ya anotaste no se tocan. **Columnas y filas** definen el tamaño; el **centro** (por defecto la casilla 0000, donde empezás) define los códigos: a la izquierda y arriba siguen las negativas (ej. -01-02), así el mapa puede crecer para todos lados. «Cuánto se completa» va desde dejar el mapa vacío hasta anotar terreno y rasgos notables. Las regiones agrupan el terreno parecido; con «Todo mezclado» cada casilla sale al azar. **Asentamientos** decide cuántos hay: cada casilla de tierra tiene esa probabilidad (los que daría la tabla del terreno no cuentan). **Mazmorras** pone una mazmorra (tipo y tamaño) dentro de algunas casillas de terreno; la entrada, las salas y el plano se arman al entrar. En cualquier casilla de terreno también podés sumar una con **Agregar mazmorra**. Si no te gusta, **Deshacer** (en el mapa) borra lo generado. Cuando te movés al borde, el mapa crece con esta misma configuración: regiones, rasgos, asentamientos, mazmorras y ríos (los que llegaban al borde siguen, y pueden nacer nuevos).",
            "procedimiento": "mapa_casilla",
            "campo_terreno": "terreno",
            "campo_principal": "principal",
            "detalle": "mapa_detalle",
            "asentamiento": {
              "tipo": "asentamiento",
              "campo_tamano": "tamano",
              "defecto": "",
              "texto": "Asentamiento",
              "texto_opciones": "Asentamientos",
              "opciones": [
                {
                  "texto": "Ninguno",
                  "prob": 0
                },
                {
                  "texto": "Pocos (~1 de cada 30 casillas)",
                  "prob": 0.033
                },
                {
                  "texto": "Algunos (~1 de cada 15 casillas)",
                  "prob": 0.067,
                  "defecto": true
                },
                {
                  "texto": "Muchos (~1 de cada 8 casillas)",
                  "prob": 0.125
                }
              ],
              "tamanos": [
                {
                  "patron": "ciudad|metropolis",
                  "tamano": "ciudad"
                },
                {
                  "patron": "aldea|fuerte|guarnicion",
                  "tamano": "aldea"
                },
                {
                  "patron": "pueblo",
                  "tamano": "pueblo"
                }
              ]
            },
            "rasgos": [
              {
                "patron": "asentamiento|poblado",
                "tipo": "asentamiento"
              },
              {
                "patron": "curso de agua|arroyo",
                "tipo": "rio"
              },
              {
                "patron": "lago|oasis",
                "tipo": "lago"
              },
              {
                "patron": "interes|paraje",
                "tipo": "interes"
              },
              {
                "patron": "guarida",
                "tipo": "guarida"
              },
              {
                "patron": "bosquecillo|arboleda",
                "tipo": "bosquecillo"
              },
              {
                "patron": "claro",
                "tipo": "claro"
              },
              {
                "patron": "zona talada|desmonte",
                "tipo": "tala"
              },
              {
                "patron": "barranco|quebrada",
                "tipo": "barranco"
              },
              {
                "patron": "colinas",
                "tipo": "colinas"
              },
              {
                "patron": "afloramiento|penascal",
                "tipo": "afloramiento"
              },
              {
                "patron": "cadena|sierra",
                "tipo": "montanas"
              },
              {
                "patron": "pantano",
                "tipo": "pantano"
              }
            ],
            "mar": {
              "texto": "Mar",
              "costa": "costa",
              "tipo": "mar",
              "sigue": 0.9
            },
            "rio": {
              "texto": "Río",
              "tipo": "rio",
              "nacimiento": [
                "montanas",
                "colinas"
              ],
              "procedimiento": "mapa_rio"
            },
            "niveles": [
              {
                "id": "nada",
                "texto": "Nada: todo lo descubro jugando",
                "descripcion": "Solo se dibuja la grilla del tamaño elegido, sin anotar ninguna casilla."
              },
              {
                "id": "terreno",
                "texto": "Solo el terreno de cada casilla",
                "descripcion": "Cada casilla se anota con su terreno (bosque, colinas…) y nada más."
              },
              {
                "id": "notable",
                "texto": "Solo lo notable",
                "descripcion": "Se anotan únicamente las casillas con algo especial (asentamiento, lago, colinas, lugar de interés…); el resto queda en blanco para descubrirlo jugando."
              },
              {
                "id": "principal",
                "texto": "Lo principal: terreno y rasgos notables",
                "defecto": true,
                "descripcion": "Cada casilla lleva como título su rasgo principal: el asentamiento, el lago o la cadena montañosa si hay, y si no, el terreno."
              },
              {
                "id": "completo",
                "texto": "Completo: además el detalle de cada rasgo",
                "descripcion": "Como «lo principal», y en las notas de cada rasgo se anota lo que sale de sus tablas (qué clase de asentamiento, qué hay en el claro, etc.)."
              }
            ]
          }
        },
        "registro": {
          "texto": "Registro del lugar",
          "renombrar": [
            {
              "patron": "\\b(?:se llama|se llamaba|se llaman|se denomina|se conoce como|es llamad[oa])\\s+(.+?)\\s*[.,;!]*$"
            }
          ],
          "deducir": [
            {
              "patron": "\\b(?:metropolis|capital)\\b",
              "texto": "Metrópolis",
              "campos": {
                "tamano": "metropolis",
                "principal": "asentamiento"
              }
            },
            {
              "patron": "\\bciudad",
              "texto": "Ciudad",
              "campos": {
                "tamano": "ciudad",
                "principal": "asentamiento"
              }
            },
            {
              "patron": "\\bpueblo",
              "texto": "Pueblo",
              "campos": {
                "tamano": "pueblo",
                "principal": "asentamiento"
              }
            },
            {
              "patron": "\\b(?:aldea|caserio)",
              "texto": "Aldea",
              "campos": {
                "tamano": "aldea",
                "principal": "asentamiento"
              }
            },
            {
              "patron": "\\bcampamento",
              "texto": "Campamento",
              "campos": {
                "tamano": "asentamiento",
                "principal": "asentamiento"
              }
            },
            {
              "patron": "\\basentamiento",
              "texto": "Asentamiento",
              "campos": {
                "principal": "asentamiento"
              }
            }
          ]
        }
      },
      "pnjs": {
        "mostrar": {
          "lugar": {
            "campo": "tipo",
            "valores": [
              "persona",
              "criatura"
            ]
          }
        },
        "campos": {
          "lugar": {
            "texto": "Lugar",
            "tipo": "lista",
            "conexion": {
              "fuerza": 2,
              "tipo": "otro"
            },
            "lista": "lugares",
            "panel": false,
            "nota": "Dónde está o vive. En la ficha del lugar aparece con los demás PNJs que están ahí."
          }
        }
      },
      "pjs": {
        "campos": {
          "lugar": {
            "texto": "Lugar",
            "tipo": "lista",
            "conexion": {
              "fuerza": 2,
              "tipo": "otro"
            },
            "lista": "lugares",
            "nota": "Dónde está el personaje ahora."
          }
        }
      },
      "hilos": {
        "campos": {
          "lugar": {
            "texto": "Lugar",
            "tipo": "lista",
            "conexion": {
              "fuerza": 2,
              "tipo": "otro"
            },
            "lista": "lugares",
            "nota": "Dónde pasa."
          }
        }
      }
    }
  },
  "interprete": {
    "intenciones": [
      {
        "id": "loc_buscar",
        "texto": "Buscar un lugar en el asentamiento",
        "procedimiento": "loc_buscar",
        "peso": 5,
        "patrones": [
          "^(busco|buscamos|buscar|quiero encontrar|queremos encontrar|necesito encontrar|necesitamos encontrar|trato de encontrar|intento encontrar|intentamos encontrar)\\b.*\\b(compania de mercenarios|soldados de fortuna|animales de carga|colegio de magia|casa de apuestas|resurreccion|comerciante|necromancia|universidad|prestamista|mercenarios|mercenario|mensajeros|prostibulo|biblioteca|mensajeria|necromante|nigromante|santuario|curandero|sacerdote|curandera|mensajero|libreria|comercio|caballos|monturas|vendedor|academia|banquero|hosteria|apuestas|mercader|montura|caballo|mercado|establo|cantina|iglesia|clerigo|sanador|taberna|botica|templo|correo|medico|hostal|burdel|libros|casino|posada|tienda|banco|mulas|mapas)\\b"
        ],
        "parametros": {
          "tipo": {
            "texto": "Lugar",
            "eje": "loc_buscar.lugar",
            "vacio": "Elegí el lugar…",
            "obligatorio": true
          },
          "tamano": {
            "texto": "Tamaño del asentamiento",
            "eje": "loc_buscar.tamano",
            "vacio": "Tamaño del lugar guardado"
          },
          "lugar": {
            "texto": "Asentamiento",
            "mencion": "#",
            "ultimo": true,
            "aqui": true,
            "subir": "dentro",
            "hasta": "tamano",
            "editable": true,
            "vacio": "Sin asentamiento"
          }
        }
      },
      {
        "id": "loc_azar",
        "texto": "Qué lugar encuentro en el asentamiento",
        "procedimiento": "loc_azar",
        "peso": 7,
        "patrones": [
          "^(recorro|recorremos|paseo|paseamos|deambulo|deambulamos|doy una vuelta|damos una vuelta|camino por|caminamos por|exploro|exploramos|me muevo por|callejeo)\\b.*\\b(asentamiento|campamento|aldea|caserio|pueblito|pueblo|ciudad|metropolis|capital|megalopolis|barrio|calles)\\b",
          "\\b(salgo|salimos|voy|vamos|me pongo|nos ponemos|decido|decidimos|me largo|nos largamos) a (recorrer|pasear|deambular|callejear|dar una vuelta|explorar)\\b.*\\b(asentamiento|campamento|aldea|caserio|pueblito|pueblo|ciudad|metropolis|capital|megalopolis|barrio|calles)\\b",
          "\\b(que|cual|algun) (lugar|locacion|punto de interes|sitio)( me)? (encuentro|encontramos|hay|veo|vemos|descubro|descubrimos)\\b",
          "\\b(locacion|lugar|punto de interes) al azar\\b",
          "^locacion\\b"
        ],
        "parametros": {
          "tamano": {
            "texto": "Tamaño del asentamiento",
            "eje": "loc_azar.tamano",
            "vacio": "Tamaño del lugar guardado"
          },
          "lugar": {
            "texto": "Asentamiento",
            "mencion": "#",
            "ultimo": true,
            "aqui": true,
            "subir": "dentro",
            "hasta": "tamano",
            "editable": true,
            "vacio": "Sin asentamiento"
          }
        }
      },
      {
        "id": "ex_campamento",
        "texto": "Acampar y descansar",
        "procedimiento": "exp_campamento",
        "acumula": true,
        "peso": 5,
        "patrones": [
          "^(acampo|acampamos|armo (el )?campamento|armamos (el )?campamento|hago campamento|hacemos campamento|descanso|descansamos|duermo|dormimos|paso la noche|pasamos la noche)\\b"
        ],
        "parametros": {
          "probabilidad": {
            "texto": "¿Probabilidad de que te molesten?",
            "eje": "oraculo.probabilidad",
            "defecto": "improbable"
          }
        }
      },
      {
        "id": "ex_terreno",
        "texto": "Explorar terreno salvaje",
        "procedimiento": "exp_terreno",
        "acumula": true,
        "peso": 4,
        "patrones": [
          "^(exploro|exploramos|explorar|avanzo|avanzamos|camino por|caminamos por|atravieso|atravesamos|me interno|nos internamos|seguimos adelante|sigo adelante|marcho|marchamos|cruzo|cruzamos)\\b"
        ],
        "parametros": {
          "terreno": {
            "texto": "Terreno",
            "eje": "xp_terreno.terreno",
            "vacio": "Terreno del lugar actual"
          }
        }
      },
      {
        "id": "ex_viaje",
        "texto": "Viajar un día",
        "procedimiento": "exp_viaje",
        "acumula": true,
        "peso": 5,
        "patrones": [
          "^(viajo|viajamos|viaje|emprendo|emprendemos|partimos|me dirijo|nos dirigimos|salgo hacia|salimos hacia)\\b"
        ],
        "parametros": {
          "lugar": {
            "texto": "Destino",
            "mencion": "#",
            "editable": true,
            "vacio": "Sin destino"
          }
        }
      },
      {
        "id": "ex_clima",
        "texto": "Clima del día",
        "procedimiento": "exp_clima",
        "peso": 6,
        "patrones": [
          "^(clima|que clima|como esta el clima|que tiempo hace|como esta el tiempo)\\b",
          "\\bclima de hoy\\b"
        ]
      },
      {
        "id": "ex_taberna",
        "texto": "Taberna (nombre y quien la atiende)",
        "procedimiento": "exp_taberna",
        "peso": 6,
        "patrones": [
          "^(genera|generar|crea|crear|creo|invento|inventa|inventar)( una| la)? (taberna|posada)\\b",
          "^(entro|entramos|paso|pasamos|voy|vamos|llego|llegamos)( a| en| por)?( una| la)? (taberna|posada|hosteria)\\b"
        ]
      },
      {
        "id": "ex_rumor",
        "texto": "Rumor",
        "procedimiento": "exp_rumor",
        "peso": 6,
        "patrones": [
          "^(escucho|escuchamos|oigo|oimos|averiguo|averiguamos|pregunto por|preguntamos por|busco|buscamos|genera|generar|tiro)\\b.*\\brumor(es)?\\b",
          "^rumor(es)?\\b"
        ]
      },
      {
        "id": "ex_asentamiento",
        "texto": "Asentamiento sin marcar",
        "procedimiento": "exp_asentamiento",
        "peso": 6,
        "patrones": [
          "\\basentamiento (sin marcar|al azar|no marcado)\\b",
          "^(diviso|divisamos|encuentro|encontramos|descubro|descubrimos)\\b.*\\b(asentamiento|aldea|caserio)\\b"
        ]
      },
      {
        "id": "mz_nueva",
        "texto": "Mazmorra nueva",
        "procedimiento": "mz_nueva",
        "peso": 7,
        "patrones": [
          "^(entro|entramos|bajo|bajamos|me interno|nos internamos|exploro|exploramos|llego|llegamos)\\b.*\\b(mazmorra|dungeon|catacumbas|cripta|tumba|laberinto|calabozo)\\b",
          "^(nueva|genera|generar|crea|crear|creo)( una)? (mazmorra|dungeon|calabozo)\\b"
        ]
      },
      {
        "id": "mz_pasillo",
        "texto": "Pasillo de mazmorra",
        "procedimiento": "mz_pasillo",
        "acumula": true,
        "peso": 7,
        "patrones": [
          "^(avanzo|avanzamos|sigo|seguimos|camino|caminamos|recorro|recorremos|entro|entramos|me meto|nos metemos|continuo|continuamos)\\b.*\\b(pasillos?|pasajes?|pasadizos?|corredor(es)?|tuneles?|galerias?)\\b",
          "^(pasillos?|pasajes?|pasadizos?|corredor(es)?)\\b"
        ]
      },
      {
        "id": "mz_puerta",
        "texto": "Puerta de mazmorra (qué hay tras ella)",
        "procedimiento": "mz_tras_puerta",
        "acumula": true,
        "peso": 6,
        "patrones": [
          "^(abro|abrimos|examino|examinamos|empujo|empujamos|llego a|llegamos a|veo|vemos|encuentro|encontramos|golpeo|golpeamos)\\b.*\\bpuertas?\\b",
          "^puertas?\\b"
        ]
      },
      {
        "id": "mz_tras_puerta",
        "texto": "Qué hay tras una puerta",
        "procedimiento": "mz_tras_puerta",
        "acumula": true,
        "peso": 7,
        "patrones": [
          "^(?!(?:hay|habra|habria|habia|hubo|existen?|es|son|era|eran|sera|estan?|estaban?|tienen?|puede|pueden|puedo|podemos|quedan?|se (?:oye|escucha|ve)|alguien|algo)\\b.*\\?).*\\b(tras|detras de|del otro lado de|al otro lado de) (la|una|esa|esta|esa otra) puerta\\b",
          "^(cruzo|cruzamos|atravieso|atravesamos|paso por|pasamos por) (la|una|esa|esta) puerta\\b"
        ]
      },
      {
        "id": "mz_secreta",
        "texto": "Puerta secreta de mazmorra (qué hay tras ella)",
        "procedimiento": "mz_tras_puerta",
        "acumula": true,
        "peso": 9,
        "patrones": [
          "^(?!(?:hay|habra|habria|habia|hubo|existen?|es|son|era|eran|sera|estan?|estaban?|tienen?|puede|pueden|puedo|podemos|quedan?|se (?:oye|escucha|ve)|alguien|algo)\\b.*\\?).*\\bpuertas? secretas?\\b",
          "^(?!(?:hay|habra|habria|habia|hubo|existen?|es|son|era|eran|sera|estan?|estaban?|tienen?|puede|pueden|puedo|podemos|quedan?|se (?:oye|escucha|ve)|alguien|algo)\\b.*\\?).*\\bpasadizo secreto\\b",
          "^(?!(?:hay|habra|habria|habia|hubo|existen?|es|son|era|eran|sera|estan?|estaban?|tienen?|puede|pueden|puedo|podemos|quedan?|se (?:oye|escucha|ve)|alguien|algo)\\b.*\\?).*\\bpasaje secreto\\b"
        ]
      },
      {
        "id": "mz_escaleras",
        "texto": "Escaleras de mazmorra",
        "procedimiento": "mz_escaleras",
        "acumula": true,
        "peso": 7,
        "patrones": [
          "^(bajo|subo|bajamos|subimos|tomo|tomamos|veo|vemos|llego a|llegamos a|desciendo|descendemos|ascendo|ascendemos|encuentro|encontramos)\\b.*\\b(escaleras?|escalinatas?)\\b",
          "^escaleras?\\b"
        ]
      },
      {
        "id": "mz_sala",
        "texto": "Sala de mazmorra",
        "procedimiento": "mz_sala",
        "acumula": true,
        "peso": 7,
        "patrones": [
          "^(entro|entramos|paso|pasamos|ingreso|ingresamos|llego|llegamos|abro|miro|me asomo|nos asomamos)\\b.*\\b(salas?|habitacion(es)?|camaras?|recintos?|aposentos?)\\b",
          "^(sala|habitacion|camara)\\b"
        ]
      },
      {
        "id": "vj_entrar",
        "texto": "Entrar en una casilla",
        "procedimiento": "vj_entrar",
        "acumula": true,
        "peso": 7,
        "patrones": [
          "^(entro|entramos|llego|llegamos|paso|pasamos|avanzo|avanzamos|me muevo|nos movemos|cruzo|cruzamos)\\b.*\\b(casillas?|hexagonos?|hex)\\b"
        ]
      },
      {
        "id": "vj_esperar",
        "texto": "Esperar unas horas",
        "procedimiento": "vj_evento",
        "acumula": true,
        "peso": 6,
        "patrones": [
          "^(espero|esperamos|aguardo|aguardamos|paso|pasamos|dejo pasar|dejamos pasar) (unas|algunas|varias|un par de|\\d+) horas\\b",
          "^(hago|hacemos) tiempo\\b"
        ],
        "parametros": {
          "probabilidad": {
            "texto": "¿Probabilidad de que pase algo?",
            "eje": "oraculo.probabilidad",
            "defecto": "muy_improbable"
          }
        }
      },
      {
        "id": "as_presentar",
        "texto": "Presentar un asentamiento (nombre y tamaño)",
        "procedimiento": "as_presentar",
        "peso": 4,
        "patrones": [
          "^(presento|presentamos|defino|definimos|nombro|bautizo|detallo)\\b.*\\b(asentamiento|aldea|pueblo|ciudad|metropolis)\\b",
          "^(llego|llegamos|entro|entramos|arribo|arribamos)\\b.*\\b(a|al|en|hasta)\\b.*\\b(asentamiento|aldea|pueblo|ciudad|metropolis)\\b"
        ],
        "parametros": {
          "lugar": {
            "texto": "Lugar",
            "mencion": "#",
            "ultimo": true,
            "aqui": true,
            "editable": true,
            "vacio": "Sin lugar"
          }
        }
      },
      {
        "id": "as_evento",
        "texto": "¿Pasa algo? (asentamiento)",
        "procedimiento": "as_evento",
        "peso": 6,
        "patrones": [
          "^(pasa|ocurre|sucede) algo\\b.*\\b(ciudad|pueblo|aldea|asentamiento|metropolis|calles|barrio)\\b",
          "\\bevento (en|de) (la|el) (ciudad|pueblo|aldea|asentamiento|metropolis)\\b"
        ],
        "parametros": {
          "probabilidad": {
            "texto": "¿Probabilidad de que pase algo?",
            "eje": "oraculo.probabilidad",
            "defecto": "casi_imposible",
            "defecto_opcion": "as_prob_evento"
          }
        }
      },
      {
        "id": "vj_pasa_algo",
        "texto": "¿Pasa algo? (naturaleza)",
        "procedimiento": "vj_evento",
        "peso": 6,
        "patrones": [
          "^(pasa|ocurre|sucede) algo\\b.*\\b(camino|casilla|naturaleza|bosque|monte|terreno)\\b"
        ],
        "parametros": {
          "probabilidad": {
            "texto": "¿Probabilidad de que pase algo?",
            "eje": "oraculo.probabilidad",
            "defecto": "muy_improbable",
            "defecto_opcion": "vj_prob_evento"
          }
        }
      },
      {
        "id": "mz_pasa_algo",
        "texto": "¿Pasa algo? (mazmorra)",
        "procedimiento": "mz_evento",
        "peso": 6,
        "patrones": [
          "^(pasa|ocurre|sucede) algo\\b.*\\b(mazmorra|sala|pasillo|subterraneo)\\b"
        ],
        "parametros": {
          "probabilidad": {
            "texto": "¿Probabilidad de que pase algo?",
            "eje": "oraculo.probabilidad",
            "defecto": "probable",
            "defecto_opcion": "mz_prob_evento"
          }
        }
      }
    ],
    "atajos": [
      {
        "texto": "Entrar en la casilla",
        "procedimiento": "vj_entrar",
        "grupo": "Terreno salvaje",
        "descripcion": "Al entrar en una casilla: cuánto se tarda en cruzarla, [[Explorar]] y [[¿Pasa algo? (naturaleza)]] También está en el mapa, en la casilla donde estás."
      },
      {
        "texto": "¿Pasa algo? (naturaleza)",
        "intencion": "vj_pasa_algo",
        "elegir_antes": true,
        "grupo": "Terreno salvaje",
        "descripcion": "Pregunta al [[oráculo]] si pasa algo en esta casilla y, si sí, tira una descripción para interpretar (se cambia en Opciones). «Entrar en la casilla» ya lo pregunta al entrar: usalo si te quedás más tiempo en la misma casilla (otro día de recorrida, esperar, buscar algo)."
      },
      {
        "texto": "Esperar unas horas",
        "intencion": "vj_esperar",
        "grupo": "Terreno salvaje",
        "descripcion": "¿Pasa algo mientras esperás? Pregunta al [[oráculo]] (normalmente Muy improbable) y, si sí, tira un evento."
      },
      {
        "texto": "Acampar",
        "intencion": "ex_campamento",
        "parametros": {
          "probabilidad": "improbable"
        },
        "elegir_antes": true,
        "aviso": "La probabilidad que viene elegida es la sugerida, pero algunas cosas pueden cambiarla: el contexto, el tipo de terreno donde decidiste acampar, si hay peligros cerca, si alguien hace guardia, si tu personaje tiene buenas habilidades de supervivencia, etc.",
        "grupo": "Terreno salvaje",
        "descripcion": "¿Te molestan durante el descanso? Elegís la probabilidad según el lugar (viene en Improbable) y apretás «Tirar»: pregunta al [[oráculo]] y, si sí, qué perturba el campamento."
      },
      {
        "texto": "Viajar (una jornada)",
        "procedimiento": "exp_viaje",
        "grupo": "Terreno salvaje",
        "descripcion": "Un día entero de golpe, sin ir casilla por casilla: [[Clima del día]], encuentros del camino y [[Asentamiento sin marcar]] (según la densidad de población de Opciones)."
      },
      {
        "texto": "Explorar",
        "intencion": "ex_terreno",
        "grupo": "Terreno salvaje",
        "descripcion": "Qué encontrás al avanzar, según el terreno del lugar actual."
      },
      {
        "texto": "Clima del día",
        "procedimiento": "exp_clima",
        "grupo": "Terreno salvaje",
        "descripcion": "Tira el clima del día."
      },
      {
        "texto": "Mazmorra nueva",
        "procedimiento": "mz_nueva",
        "grupo": "Mazmorra",
        "descripcion": "Tamaño, tipo y entrada de una mazmorra. Cada mazmorra lleva su propia cuenta de salas."
      },
      {
        "texto": "Pasillo",
        "intencion": "mz_pasillo",
        "grupo": "Mazmorra",
        "descripcion": "Cómo sigue un pasillo y qué hay en él."
      },
      {
        "texto": "Tras una puerta",
        "intencion": "mz_tras_puerta",
        "grupo": "Mazmorra",
        "descripcion": "Qué hay del otro lado de una puerta (también de una secreta): un pasillo, unas escaleras o una sala."
      },
      {
        "texto": "Escaleras",
        "intencion": "mz_escaleras",
        "grupo": "Mazmorra",
        "descripcion": "Subir o bajar un nivel por unas escaleras que encontraste, y qué hay al llegar."
      },
      {
        "texto": "Sala",
        "intencion": "mz_sala",
        "grupo": "Mazmorra",
        "descripcion": "Una sala nueva: cómo es, sus salidas y su contenido. Suma una a las salas vistas."
      },
      {
        "texto": "¿Pasa algo? (mazmorra)",
        "intencion": "mz_pasa_algo",
        "elegir_antes": true,
        "grupo": "Mazmorra",
        "descripcion": "Pregunta al [[oráculo]] si pasa algo en la mazmorra (viene en Probable, pero elegís la probabilidad antes de tirar) y, si sí, tira una descripción para interpretar."
      },
      {
        "texto": "Buscar lugar",
        "intencion": "loc_buscar",
        "grupo": "Asentamiento",
        "descripcion": "Buscar un lugar concreto (taberna, templo, mercado…) en el asentamiento: dificultad según su tamaño."
      },
      {
        "texto": "Lugar al azar",
        "intencion": "loc_azar",
        "grupo": "Asentamiento",
        "descripcion": "Un punto de interés al azar del asentamiento, según su tamaño."
      },
      {
        "texto": "Asentamiento sin marcar",
        "intencion": "ex_asentamiento",
        "grupo": "Asentamiento",
        "descripcion": "Un asentamiento que aparece sin estar marcado en el mapa."
      },
      {
        "texto": "Taberna",
        "procedimiento": "exp_taberna",
        "grupo": "Asentamiento",
        "descripcion": "Nombre y quien la atiende (un PNJ nuevo) de una taberna."
      },
      {
        "texto": "Rumor",
        "procedimiento": "exp_rumor",
        "grupo": "Asentamiento",
        "descripcion": "Un rumor: una palabra de Giros de la trama y una de Tema para interpretarlo; 1 de cada 10 tiene que ver con un PNJ, lugar o hilo de tu partida."
      },
      {
        "texto": "Presentar el asentamiento",
        "procedimiento": "as_presentar",
        "grupo": "Asentamiento",
        "descripcion": "Nombre, tamaño y dos palabras de cómo es del asentamiento donde estás (del tamaño salen sus puntos de interés). Escribís el nombre o lo dejás al azar; el tamaño lo elegís o sale al azar."
      },
      {
        "texto": "¿Pasa algo? (asentamiento)",
        "intencion": "as_evento",
        "elegir_antes": true,
        "grupo": "Asentamiento",
        "descripcion": "Pregunta al [[oráculo]] (Casi imposible por defecto) si pasa algo en el asentamiento y, si sí, tira una descripción para interpretar (se cambia en Opciones). Usalo cuando el personaje llega, pasa la noche o se queda un buen rato y querés ver si ocurre algo; una vez por llegada o por cada tramo de tiempo."
      },
      {
        "texto": "Descansar",
        "intencion": "ex_campamento",
        "parametros": {
          "probabilidad": "casi_imposible"
        },
        "elegir_antes": true,
        "aviso": "La probabilidad que viene elegida es la sugerida, pero algunas cosas pueden cambiarla: el contexto, la calidad de la taberna o del lugar donde descansás, qué tan seguro es el asentamiento, si tu personaje tiene enemigos cerca, etc.",
        "grupo": "Asentamiento",
        "descripcion": "¿Te molestan mientras descansás en el asentamiento (una posada, una noche en la ciudad)? Elegís la probabilidad según qué tan seguro es el lugar (viene en Casi imposible) y apretás «Tirar»: pregunta al [[oráculo]] y, si sí, qué interrumpe el descanso. Es la misma tirada que [[Acampar]]."
      }
    ]
  },
  "ayuda": {
    "guia": {
      "titulo": "Exploración: mapa, viaje, mazmorras y asentamientos",
      "intro": "Todo lo de explorar está acá: el **mapa de hexágonos**, el viaje casilla por casilla, las mazmorras y los asentamientos. Usa sus propias tablas, las de los paquetes PNJ y Palabras por tema, y el oráculo Básico. Lo que descubrís se anota en la lista **Lugares** del panel; el mapa es otra forma de verla. En los pasos, **👤 Vos** es lo que hacés y **⚙ The Adventure Table** es lo que pasa solo.",
      "secciones": [
        {
          "titulo": "Cómo se organiza",
          "texto": "Hay tres niveles, uno adentro del otro:\n\n**Casilla del mapa**: un hexágono con código de cuatro cifras (columna + fila, por ejemplo `0304`; a la izquierda o arriba del centro llevan «-», como `-01-02`), con su terreno y su rasgo principal (bosque, río, asentamiento…). Si el rasgo es un terreno (un pantano, unas colinas), ese es el terreno de la casilla.\n\n**Punto de interés**: un lugar dentro de otro, como una taberna dentro de un pueblo o una sala de una mazmorra que querés recordar. Se elige «Dentro de» en su ficha. Si lo anotás mientras estás en una mazmorra, queda dentro de ella y en la sala donde estás (en dorado en el plano); la sala se cambia desde su ficha.\n\n**Mazmorra**: también va dentro de una casilla.\n\nTodo se edita en la ficha del lugar (tocá su nombre en el panel). Según el «Tipo» que elijas se piden otros datos."
        },
        {
          "titulo": "Armar el mundo",
          "texto": "**👤 Vos:** abrí **🗺 Mapa de casillas** (arriba de la lista Lugares) y apretá **Generar un mapa…**. Para descubrir el mundo jugando, elegí **«Solo el terreno de cada casilla»** y tildá **Niebla** en el mapa.\n**⚙ The Adventure Table:** anota las casillas con su terreno (y sus rasgos, si elegiste más). Con la niebla, todo queda gris hasta que lo recorrés, y lo que hay en cada casilla sale al entrar.\n\nLo que ya tenías anotado no se toca, y **Deshacer** borra lo generado (menos las casillas con registro). También podés anotar casillas a mano: tocá un hexágono vacío, escribí qué hay y apretá **Anotar**.",
          "tutorial": "mapa"
        },
        {
          "titulo": "Un día de viaje, paso a paso",
          "texto": "**1. Al empezar el día**\n**👤 Vos:** apretá **Clima del día** (menú «Exploración», grupo Terreno salvaje).\n**⚙ The Adventure Table:** tira el clima y lo anota en el diario.\n\n**2. Elegir a dónde vas**\n**👤 Vos:** en el mapa, tocá la casilla vecina a la que vas.\n**⚙ The Adventure Table:** abajo del mapa te muestra lo que sabés de ella. Todavía no tira nada.\n\n**3. Entrar**\n**👤 Vos:** apretá **🎲 Entrar en la casilla** (no aparece en la casilla donde ya estás). Si solo querés mover tu marca sin tirar nada, usá **📍 Moverme acá**.\n**⚙ The Adventure Table:** te pone el 📍 en esa casilla (con la niebla, la deja a la vista y muestra el terreno de sus 6 vecinas; si llegaste al borde, el mapa crece), cierra el mapa y anota en el diario cuánto se tarda en cruzarla, la primera vez cómo es su rasgo (un río, un lago, una quebrada, un lugar de interés, una arboleda, un claro, un desmonte o un peñascal: queda en su campo **Cómo es**, y el botón **🔎 Cómo es** lo vuelve a tirar, avisándote antes de reemplazar lo que había), qué encontrás (tira **Explorar**) y si pasa algo: le pregunta al oráculo (por defecto **Muy improbable**; se cambia en **Opciones**) y, si sale que sí, tira el evento.\n\n**4. Si encontrás algo**\n**⚙ The Adventure Table:** si puede ser una mazmorra (una guarida, unas ruinas, una cueva, una tumba…), te pregunta si lo es; si es otro lugar, te propone anotarlo en Lugares.\n**👤 Vos:** respondé sí o no, y aceptá o descartá lo que te propone. Si es una mazmorra, The Adventure Table corre **Mazmorra nueva** y la anota dentro de esa casilla.\n\n**5. Parar**\n**👤 Vos:** apretá **Acampar** a la noche o **Esperar unas horas**, y elegí qué tan probable es que pase algo (por defecto, Muy improbable).\n**⚙ The Adventure Table:** le pregunta al oráculo y, si sale que sí, tira qué pasa.\n\n**Viajar (una jornada)** sigue disponible para resolver un día entero de golpe, sin ir casilla por casilla.",
          "ejemplos": [
            "¿Qué clima hace hoy?",
            "Entro en la casilla",
            "Espero unas horas",
            "Acampo"
          ]
        },
        {
          "titulo": "Cuánto se tarda en cruzar una casilla",
          "texto": "Pensado para casillas de ~8 km (**Explorar** está hecho para una tirada cada ~8 km). **Entrar en la casilla** lo dice según el terreno:\n\n**Terreno fácil** (pradera, costa, camino): **3 horas** por casilla, unas 4 por día.\n\n**Terreno difícil** (bosque, colinas, desierto, ártico): **6 horas**, unas 2 por día.\n\n**Terreno muy difícil** (montañas, pantano, selva cerrada): **12 horas**, 1 por día.\n\n**Mar** (en barco): **3 horas**, como el terreno fácil.\n\nSi el rasgo de la casilla es un terreno (un pantano, unas colinas), cuenta ese.\n\n**👤 Vos** llevás la cuenta de las horas: The Adventure Table dice cuánto tarda cada casilla, pero no suma las horas del día ni avisa cuándo anochece. Si tu juego tiene reglas de viaje propias, mandan esas."
        },
        {
          "titulo": "Escenas durante un viaje",
          "texto": "**👤 Vos** abrís y cerrás las escenas (**Nueva escena** y **Fin de escena**): The Adventure Table no lo hace solo. Lo que sigue es una sugerencia, no una regla.\n\nUna escena es **un tramo con un propósito**, no un día. Se cierra cuando ese propósito se resolvió o cuando saltás bastante en el tiempo o el lugar.\n\n**Un viaje tranquilo es una sola escena**, aunque dure varios días (ej. «Viaje de Puerto Gris a la Torre»). Cerrar una escena por día llenaría la partida de escenas en las que no pasó nada.\n\n**Si un evento importa:** cerrá la escena del viaje, abrí una para el encuentro y, al terminarla, otra para seguir viaje. Si es menor, contalo en una nota dentro de la misma escena.\n\n**Abrí una escena nueva** al empezar un viaje, al llegar a un lugar donde vas a interactuar o al entrar a una mazmorra."
        },
        {
          "titulo": "Completar una casilla con tiradas",
          "texto": "**👤 Vos:** en una casilla vacía (sin anotar), elegí el terreno y apretá **🎲 Tirar esta casilla**.\n**⚙ The Adventure Table:** tira qué hay según el terreno y lo anota. En las casillas que ya tienen algo, lo que hay adentro lo descubrís entrando (Explorar)."
        },
        {
          "titulo": "Mazmorra",
          "texto": "**👤 Vos:** empezá con **Mazmorra nueva**. Después, a medida que avanzás, apretá lo que corresponda: **Pasillo**, **Puerta**, **Tras una puerta**, **Sala** o **Escaleras**, y **¿Pasa algo?** cada vez que pasás un rato adentro.\n**⚙ The Adventure Table:** tira el tamaño, el tipo y la entrada; después, lo que hay en cada pasillo, puerta o sala. Dibuja cada sala, pasillo y escalera en un plano (tocá la imagen que aparece en el diario para abrirlo). En el panel cuenta las salas vistas contra el total: mientras falten, no deja que la mazmorra se cierre (vuelve a tirar la sala o el pasillo que cerraría la última salida), y al pasarlo avisa que no hay más puertas. Con **¿Pasa algo?** le pregunta al oráculo si aparece algo.",
          "ejemplos": [
            "Entro a la mazmorra",
            "Avanzo por el pasillo",
            "Abro la puerta",
            "Entro en la sala"
          ],
          "tutorial": "mazmorra"
        },
        {
          "titulo": "Asentamientos",
          "texto": "Cada asentamiento es una casilla del mapa con **nombre** y **tamaño**. El tamaño decide cuántos **puntos de interés** (posadas, templos, tiendas…) puede tener: Asentamiento 4, Aldea 8, Pueblo 10, Ciudad 12, Metrópolis 20. Esos puntos son la **Tabla de la Zona**: los lugares anotados «dentro» del asentamiento (en el panel ves «Puntos de interés: 3/12»).\n\n**1. Al llegar**\n**👤 Vos:** entrá en la casilla (**Entrar en la casilla** lo ofrece solo si falta) o apretá **🏘 Presentar el asentamiento** en la ficha de la casilla. Escribí el nombre (o elegí 🎲 Al azar) y elegí el tamaño (o 🎲 Al azar).\n**⚙ The Adventure Table:** le pone nombre y tamaño a la casilla y dice cuántos puntos de interés admite. Si ya estaba presentado, te pregunta si querés reemplazarlo por uno nuevo y, si decís que sí, te pide confirmar: el anterior desaparece (queda una nota en la casilla) y sus puntos de interés quedan tachados.\n\n**2. Buscar un punto de interés**\n**👤 Vos:** **Buscar lugar** si buscás algo concreto (una posada, un banco…), o **Lugar al azar** para ver qué te encontrás.\n**⚙ The Adventure Table:** primero mira si hay lugar en la Tabla de la Zona. Si está llena, te muestra los ocupados y elegís cuál **liberar** (queda tachado, como historia, y ya no ocupa lugar). Después tira: **Buscar lugar** es 1d20 contra una dificultad según el tamaño y el tipo de lugar (si fallás no significa que no exista, solo que no lo encontraste); **Lugar al azar** es 1d100 según el tamaño. Si aparece algo, te propone anotarlo dentro del asentamiento.\n**👤 Vos:** aceptá la sugerencia y ponele nombre: desde ahí ocupa un lugar en la Tabla de la Zona.\n\n**3. Ver el lugar**\n**👤 Vos:** en la ficha del lugar están las tiradas sugeridas: **Cómo es por dentro** da dos palabras de cómo es una vivienda o un local; **Taberna** arma una taberna entera.\n**⚙ The Adventure Table:** tira las tablas y deja el resultado en el diario.\n\n**4. Comprar o contratar**\n**👤 Vos:** si querés saber si un comerciante tiene algo, o qué tan bueno es, preguntale al **Oráculo** («¿Tiene una espada?»).\n\n**5. Eventos**\n**👤 Vos:** **¿Pasa algo?**, o usá el Oráculo y las tablas de significado a mano.\n**⚙ The Adventure Table:** pregunta al oráculo (Casi imposible por defecto; la probabilidad se elige antes de tirar o se cambia en **Opciones**) y, si sale que sí, tira un evento.\n\n**Otros:** **Rumor** dice de qué trata un rumor; **Asentamiento sin marcar** es el que aparece sin estar en tu mapa (después usá Presentar para nombrarlo).",
          "ejemplos": [
            "Presento la ciudad",
            "Busco una posada en la ciudad",
            "Recorro la ciudad",
            "Entro a la taberna",
            "Escucho rumores"
          ]
        },
        {
          "titulo": "Si tu mapa de papel numera distinto",
          "texto": "Arriba del mapa podés cambiar la orientación de los hexágonos y qué columnas (o filas) bajan medio hexágono, para que coincida con tu mapa. Se recuerda en esta partida. La rueda del mouse hace zoom y arrastrando el fondo te movés."
        },
        {
          "titulo": "Lo que no resuelve",
          "texto": "Las dificultades de los enemigos, el botín y los encuentros quedan como texto para interpretar con las reglas de tu juego. The Adventure Table no resuelve combates. La estación del año, la densidad de población, la actividad de las mazmorras y la probabilidad de eventos se cambian en **Opciones**."
        }
      ]
    },
    "tutoriales": {
      "mapa": {
        "titulo": "Armar y usar el mapa",
        "descripcion": "Generar un mapa, ubicarte en él y explorar. Se abren las ventanas solas; probá cada cosa mientras seguís los pasos.",
        "pasos": [
          {
            "titulo": "Los lugares viven acá",
            "texto": "Todo lo que sabés del mundo se anota en la lista **Lugares**. El mapa de hexágonos es una forma de ver los lugares que tienen un código. Si la lista está plegada, abrila con un clic en el título.",
            "donde": "seccion:lista:lugares",
            "abrir": "cerrar"
          },
          {
            "titulo": "El botón del mapa",
            "texto": "Este botón (**🗺 Mapa de casillas**) abre el mapa.",
            "donde": "css:.mapa-btn",
            "abrir": "cerrar"
          },
          {
            "titulo": "Un mapa vacío",
            "texto": "Así se ve el mapa mientras no hay casillas. El **?** junto al título explica lo básico. Para llenarlo hay dos caminos: generar un mapa entero o ir anotando casillas a mano.",
            "donde": "css:.mapa-config",
            "abrir": "mapa:lugares"
          },
          {
            "titulo": "Generar un mapa",
            "texto": "**Generar un mapa…** crea casillas con terreno y rasgos al azar. Lo que ya tenías anotado no se toca.",
            "donde": "css:[data-generar-mapa]",
            "abrir": "mapa:lugares"
          },
          {
            "titulo": "Elegir cómo se genera",
            "texto": "Acá elegís el tamaño (columnas y filas), cuánto se completa de cada casilla (solo el terreno, lo principal o más), el tamaño de las regiones y cuántos rasgos notables hay, y si hay mar o ríos. Con los valores que vienen ya sale un mapa razonable: apretá **Generar** cuando quieras probar.",
            "donde": "css:#form-mapa-generar",
            "abrir": "generar-mapa:lugares"
          },
          {
            "titulo": "Recorrer el mapa",
            "texto": "Tocá un hexágono para ver su ficha. Arrastrando el fondo te movés y con la rueda del mouse hacés zoom. Los colores indican el rasgo principal de cada casilla (la leyenda está abajo). Si todavía no generaste ni anotaste nada, el mapa se ve vacío: volvé un paso y generalo.",
            "donde": "css:.mapa-lienzo",
            "abrir": "mapa:lugares"
          },
          {
            "titulo": "Decir dónde estás",
            "texto": "Tocá un hexágono y apretá **🎲 Entrar en la casilla**: te mueve ahí y tira cuánto se tarda y Explorar; antes de verlo elegís la probabilidad de «¿Pasa algo?» (viene la sugerida; también podés no tirarlo) y aparece todo junto (**📍 Moverme acá** solo mueve tu marca, sin tirar). **📍 Mi ubicación** centra el mapa donde estás.\n\nCon **Niebla** tildada, lo que no recorriste se ve gris: al moverte, la casilla queda a la vista y sus vecinas muestran su terreno.",
            "donde": "css:[data-ir-aqui]",
            "abrir": "mapa:lugares"
          },
          {
            "titulo": "Que coincida con tu mapa",
            "texto": "Si tu mapa de papel numera distinto, cambiá acá la orientación de los hexágonos y cuáles bajan medio hexágono. Se recuerda en esta partida.",
            "donde": "css:[data-mapa-cfg=\"orientacion\"]",
            "abrir": "mapa:lugares"
          },
          {
            "titulo": "Entrar desde el menú",
            "texto": "**Entrar en la casilla** también está en el menú, bajo *Terreno salvaje*, junto a **Clima del día**, **Esperar unas horas** y **Acampar**. Usa la casilla donde estás.",
            "donde": "atajo:Entrar en la casilla",
            "abrir": "cerrar",
            "ejemplo": "Entro en la casilla"
          },
          {
            "titulo": "Buscar dentro de un asentamiento",
            "texto": "Al llegar a un pueblo o ciudad, **Buscar lugar** y **Lugar al azar** te ayudan a encontrar posadas, templos, mercados… según el tamaño del asentamiento.",
            "donde": "atajo:Buscar lugar"
          }
        ]
      },
      "mazmorra": {
        "titulo": "Explorar una mazmorra",
        "descripcion": "Cómo empezar una mazmorra, ir tirando lo que aparece y ver el plano.",
        "pasos": [
          {
            "titulo": "Empezá acá",
            "texto": "**Mazmorra nueva** tira el tamaño, el tipo y la entrada. Cada mazmorra lleva su propia cuenta de salas. Tiralo una vez, al entrar.",
            "donde": "atajo:Mazmorra nueva",
            "abrir": "cerrar"
          },
          {
            "titulo": "Avanzá tirando",
            "texto": "Desde la entrada vas tirando lo que aparece: **Pasillo**, **Puerta**, **Tras una puerta**, **Sala**, **Escaleras**. Todas están en el mismo menú, bajo el subtítulo *Mazmorra*.",
            "donde": "atajo:Sala",
            "ejemplo": "Avanzo por el pasillo"
          },
          {
            "titulo": "El plano",
            "texto": "Cada tirada de sala, pasillo y escalera se dibuja sola. En el diario aparece una imagen del plano con lo nuevo resaltado: tocala para abrirlo en grande. Si todavía no tiraste nada, no hay imagen para mostrar: probá primero los pasos anteriores.",
            "donde": "css:.mz-foto",
            "abrir": "cerrar"
          },
          {
            "titulo": "Mirar y acomodar",
            "texto": "En el plano grande podés mover salas y puertas (desbloqueando el candado), poner fichas, hacer zoom y deshacer lo último. Cada cuadrado son 3 metros. Si aún no hay mazmorra, acá se ve vacío.",
            "donde": "css:.mz-barra",
            "abrir": "mazmorra"
          },
          {
            "titulo": "Contar salas",
            "texto": "El panel lleva la cuenta de *Salas vistas* contra *Salas de la mazmorra*. Al pasarse del total, The Adventure Table avisa que no hay más puertas. Y al revés: mientras queden salas por ver, si una sala sin salidas nuevas o un pasillo sin salida cerrarían la última salida sin explorar del plano, se vuelve a tirar (la línea de la tirada dice por qué).",
            "donde": "seccion:valores:exploracion",
            "abrir": "cerrar"
          },
          {
            "titulo": "Pasa el tiempo",
            "texto": "**¿Pasa algo?** le pregunta al oráculo si pasa algo en la mazmorra (viene en Probable; se cambia en **Opciones**). Si sale que sí, tira lo que diga «Qué se tira cuando pasa algo…». Usalo cada vez que pasa un rato adentro. Al entrar en una sala o recorrer un pasillo ya te lo pregunta antes de mostrar el resultado, con su propia probabilidad sugerida (Improbable en las salas, Muy improbable en los pasillos): la cambiás si hace falta (o elegís no hacer esa tirada), apretás «Tirar» y aparece todo junto. Y **Encuentro** e **Iniciar conflicto** están en la ficha para cuando aparece algo con quien pelear.",
            "donde": "atajo:¿Pasa algo? (mazmorra)"
          }
        ]
      }
    },
    "sugerencias": [
      {
        "id": "mapa_vacio",
        "titulo": "El mapa está vacío",
        "cuando": {
          "evento": "mapa-abierto"
        },
        "lista_vacia": "lugares",
        "texto": "Podés **Generar un mapa…** (arriba) o tocar un hexágono y anotar qué hay. ¿Querés que te lo muestre paso a paso?",
        "tutorial": "mapa"
      },
      {
        "id": "mapa_generado",
        "titulo": "Mapa listo",
        "cuando": {
          "evento": "mapa-generado"
        },
        "texto": "Ahora tocá un hexágono y apretá **📍 Moverme acá** para decir dónde está tu personaje. Si querés descubrir el mundo de a poco, tildá **Niebla** arriba."
      },
      {
        "id": "ubicacion_puesta",
        "titulo": "Ya sé dónde estás",
        "cuando": {
          "evento": "ubicacion-cambiada"
        },
        "texto": "Tu marca 📍 ya está acá (sin tirar nada). Para viajar, tocá una casilla vecina y apretá **🎲 Entrar en la casilla**: te mueve, dice cuánto se tarda en cruzarla y tira Explorar; antes de verlo elegís la probabilidad de «¿Pasa algo?» (o no tirarlo) y aparece todo junto. Si es el comienzo del día, antes tirá **Clima del día**.",
        "ejemplo": "¿Qué clima hace hoy?"
      },
      {
        "id": "tras_busqueda",
        "titulo": "Para seguir",
        "cuando": {
          "intencion": "loc_buscar"
        },
        "texto": "Si el lugar que salió te sirve, aceptá la sugerencia de anotarlo que aparece debajo de la tirada: queda dentro del asentamiento."
      },
      {
        "id": "mazmorra_lista",
        "titulo": "Para seguir",
        "cuando": {
          "procedimiento": "mz_nueva"
        },
        "texto": "Mazmorra lista. Ahora tirá **Pasillo**, **Puerta** o **Sala** (menú *Exploración*) para ir dibujando el plano.",
        "ejemplo": "Avanzo por el pasillo",
        "tutorial": "mazmorra"
      }
    ]
  }
});
