// Versión en inglés de exploracion.js: los mismos ids y la misma estructura, con otros textos. Si cambia uno, cambia el otro.
Narrador.paquete({
  "formato": 1,
  "id": "exploracion-en",
  "nombre": "Exploration (map, travel, dungeons and settlements)",
  "nombre_corto": "Exploration",
  "version": "2.0.0",
  "idioma": "en",
  "licencia": "free — original content of the project",
  "fuente": "Original to the project: terrain, weather, travel, dungeons, settlements and taverns, with the map, the Places list and its buttons.",
  "requiere": [
    "basico-en",
    "palabras-en",
    "pnj-en"
  ],
  "opciones": {
    "xp_interes": {
      "texto": "Places of interest when exploring (in two words from Places)",
      "tipo": "si_no",
      "valor": false,
      "nota": "Off: Explore and the map generator don't give them (it is rolled again). The ones already written down aren't touched."
    },
    "xp_guaridas": {
      "texto": "Lairs when exploring",
      "tipo": "si_no",
      "valor": false,
      "nota": "Off: Explore and the map generator don't give them (it is rolled again). The ones already written down aren't touched."
    },
    "vj_prob_evento": {
      "texto": "Suggested probability that something happens when entering a hex",
      "tipo": "eleccion",
      "valor": "muy_improbable",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Almost impossible"
        },
        {
          "id": "muy_improbable",
          "texto": "Very unlikely"
        },
        {
          "id": "improbable",
          "texto": "Unlikely"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Likely"
        },
        {
          "id": "muy_probable",
          "texto": "Very likely"
        },
        {
          "id": "casi_seguro",
          "texto": "Almost certain"
        }
      ],
      "nota": "When you enter a hex, before seeing the result you choose the probability of “Does anything happen?” (this one comes already chosen; you can also skip that roll) and press “Roll”: everything appears together. If the answer is yes, it rolls whatever “What is rolled when something happens…” says (by default, a two-word description). Sea and mountain hexes use the options below."
    },
    "vj_prob_evento_mar": {
      "texto": "Suggested probability that something happens when entering a sea hex",
      "tipo": "eleccion",
      "valor": "casi_imposible",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Almost impossible"
        },
        {
          "id": "muy_improbable",
          "texto": "Very unlikely"
        },
        {
          "id": "improbable",
          "texto": "Unlikely"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Likely"
        },
        {
          "id": "muy_probable",
          "texto": "Very likely"
        },
        {
          "id": "casi_seguro",
          "texto": "Almost certain"
        }
      ],
      "nota": "Like the general one, but for sea hexes (terrain or main feature Sea), when entering and on their “Does anything happen?” button: fewer things happen out at sea."
    },
    "vj_prob_evento_montanas": {
      "texto": "Suggested probability that something happens when entering a mountain hex",
      "tipo": "eleccion",
      "valor": "casi_imposible",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Almost impossible"
        },
        {
          "id": "muy_improbable",
          "texto": "Very unlikely"
        },
        {
          "id": "improbable",
          "texto": "Unlikely"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Likely"
        },
        {
          "id": "muy_probable",
          "texto": "Very likely"
        },
        {
          "id": "casi_seguro",
          "texto": "Almost certain"
        }
      ],
      "nota": "Like the general one, but for mountain hexes (terrain or main feature Mountains), when entering and on their “Does anything happen?” button."
    },
    "as_prob_evento": {
      "texto": "Probability of an event in a settlement",
      "tipo": "eleccion",
      "valor": "casi_imposible",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Almost impossible"
        },
        {
          "id": "muy_improbable",
          "texto": "Very unlikely"
        },
        {
          "id": "improbable",
          "texto": "Unlikely"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Likely"
        },
        {
          "id": "muy_probable",
          "texto": "Very likely"
        },
        {
          "id": "casi_seguro",
          "texto": "Almost certain"
        }
      ],
      "nota": "“Does anything happen?” asks the oracle whether something happens with this probability (Almost impossible by default; raise it in a big city). If the answer is yes, it rolls whatever “What is rolled when something happens…” says."
    },
    "ex_estacion": {
      "texto": "Season of the year (for the weather)",
      "tipo": "eleccion",
      "valor": "verano",
      "valores": [
        {
          "id": "verano",
          "texto": "Summer"
        },
        {
          "id": "otono",
          "texto": "Autumn"
        },
        {
          "id": "invierno",
          "texto": "Winter"
        },
        {
          "id": "primavera",
          "texto": "Spring"
        }
      ]
    },
    "ex_densidad": {
      "texto": "Population density of the area (for travel encounters)",
      "tipo": "eleccion",
      "valor": "media",
      "valores": [
        {
          "id": "baja",
          "texto": "Low (2 rolls per day)"
        },
        {
          "id": "media",
          "texto": "Medium (4 rolls)"
        },
        {
          "id": "alta",
          "texto": "High (6 rolls)"
        }
      ],
      "nota": "How many times encounters are rolled in a day of travel (1d100 each time; on 25 or less something happens) and the chance of coming across an unmarked settlement: 5% (low), 10% (medium) or 20% (high)."
    },
    "ex_encuentro": {
      "texto": "What is rolled when something happens on the road, in the dungeon or in a settlement",
      "tipo": "procedimiento",
      "valor": "ex_pasa_algo",
      "nota": "There are no encounter tables (they would belong to one particular game). By default, only a description (Aspect + Mood from the Basic pack); for something stronger, choose “bas_evento” (a full random event: Type, Action and Theme)."
    },
    "mz_prob_evento": {
      "texto": "Probability that something happens in the dungeon",
      "tipo": "eleccion",
      "valor": "probable",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Almost impossible"
        },
        {
          "id": "muy_improbable",
          "texto": "Very unlikely"
        },
        {
          "id": "improbable",
          "texto": "Unlikely"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Likely"
        },
        {
          "id": "muy_probable",
          "texto": "Very likely"
        },
        {
          "id": "casi_seguro",
          "texto": "Almost certain"
        }
      ],
      "nota": "The one already chosen on the dungeon's “Does anything happen?” button, for when you spend a while inside (entering a room or a corridor uses the ones below). If the answer is yes, it rolls whatever “What is rolled when something happens…” says. Raise it or lower it depending on how active the dungeon is."
    },
    "mz_prob_sala": {
      "texto": "Suggested probability that something happens when entering a room",
      "tipo": "eleccion",
      "valor": "improbable",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Almost impossible"
        },
        {
          "id": "muy_improbable",
          "texto": "Very unlikely"
        },
        {
          "id": "improbable",
          "texto": "Unlikely"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Likely"
        },
        {
          "id": "muy_probable",
          "texto": "Very likely"
        },
        {
          "id": "casi_seguro",
          "texto": "Almost certain"
        }
      ],
      "nota": "When you enter a room (Room, Behind a door, Stairs or an exit on the plan), before seeing the result you choose the probability of “Does anything happen?” (this one comes already chosen; change it if needed: an inhabited dungeon, if you made noise…; you can also skip that roll) and press “Roll”: everything appears together. If the answer is yes, it rolls whatever “What is rolled when something happens…” says."
    },
    "mz_prob_pasillo": {
      "texto": "Suggested probability that something happens when going along a corridor",
      "tipo": "eleccion",
      "valor": "muy_improbable",
      "valores": [
        {
          "id": "casi_imposible",
          "texto": "Almost impossible"
        },
        {
          "id": "muy_improbable",
          "texto": "Very unlikely"
        },
        {
          "id": "improbable",
          "texto": "Unlikely"
        },
        {
          "id": "50_50",
          "texto": "50/50"
        },
        {
          "id": "probable",
          "texto": "Likely"
        },
        {
          "id": "muy_probable",
          "texto": "Very likely"
        },
        {
          "id": "casi_seguro",
          "texto": "Almost certain"
        }
      ],
      "nota": "Like the one for rooms, but when going along a corridor (lower: you pass through many). If the corridor leads to a room, the room's one is used."
    }
  },
  "tablas": {
    "xp_terreno": {
      "nombre": "Terrain of the hex",
      "tipo": "cruzada",
      "dado": "d100",
      "respuesta": true,
      "grupo": "Exploration · Wilderness",
      "procedimiento": "exp_terreno",
      "sinonimos": [
        "terrain",
        "terrain of the hex",
        "main terrain",
        "explore terrain"
      ],
      "nota": "The project's own table (it doesn't come from any book). What there is when you cross a hex (~8 km), depending on its terrain: between 46 and 74% of the time nothing stands out; otherwise, a feature, and what it is like in two words. Used by Explore, Enter the hex and the map generator. The “tipo” value says what kind of feature it is (river, lake, grove…) and doesn't depend on the name.",
      "ejes": [
        {
          "id": "terreno",
          "texto": "Terrain",
          "valores": [
            {
              "id": "artico",
              "texto": "Arctic",
              "sinonimos": [
                "arctic",
                "ice",
                "snow",
                "tundra",
                "glacier",
                "frozen steppe"
              ]
            },
            {
              "id": "costa",
              "texto": "Coast",
              "sinonimos": [
                "coast",
                "coastal",
                "beach",
                "cliff",
                "cliffs",
                "shore",
                "seaside"
              ]
            },
            {
              "id": "desierto",
              "texto": "Desert",
              "sinonimos": [
                "desert",
                "sand",
                "sands",
                "dunes"
              ]
            },
            {
              "id": "bosque",
              "texto": "Forest / jungle",
              "sinonimos": [
                "forest",
                "jungle",
                "woods",
                "woodland",
                "rainforest"
              ]
            },
            {
              "id": "pradera",
              "texto": "Grassland / plain",
              "sinonimos": [
                "grassland",
                "plain",
                "plains",
                "meadow",
                "prairie",
                "field",
                "fields",
                "steppe",
                "savanna",
                "savannah"
              ]
            },
            {
              "id": "colinas",
              "texto": "Hills",
              "sinonimos": [
                "hill",
                "hills",
                "foothills",
                "downs"
              ]
            },
            {
              "id": "montanas",
              "texto": "Mountains",
              "sinonimos": [
                "mountain",
                "mountains",
                "mountain range",
                "peak",
                "peaks"
              ]
            },
            {
              "id": "pantano",
              "texto": "Swamp",
              "sinonimos": [
                "swamp",
                "swamps",
                "marsh",
                "bog",
                "wetland",
                "wetlands",
                "mangrove"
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
              "texto": "Unbroken white: hard snow, wind and not a single track",
              "datos": {}
            },
            {
              "rango": "67-77",
              "texto": "A frozen lake, its ice laid bare",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Frozen lake",
                "tipo": "lago"
              }
            },
            {
              "rango": "78-85",
              "texto": "The ice splits open into a blue ravine",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Ice ravine",
                "tipo": "barranco"
              }
            },
            {
              "rango": "86-90",
              "texto": "A white ridge cuts off the wind",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Ridge",
                "tipo": "montanas"
              }
            },
            {
              "rango": "91-93",
              "texto": "Drifted snow piles up into hills",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hills",
                "tipo": "colinas"
              }
            },
            {
              "rango": "94-95",
              "texto": "Smoke in the distance: a hamlet of people of the cold",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hamlet",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "96-98",
              "texto": "Something that is neither snow nor ice: a place of interest",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Place of interest",
                "tipo": "interes"
              }
            },
            {
              "rango": "99-100",
              "texto": "Tracks coming and going from a lair",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Lair",
                "tipo": "guarida"
              }
            }
          ]
        },
        "costa": {
          "entradas": [
            {
              "rango": "1-48",
              "texto": "Shoreline, salt wind and the sound of the waves",
              "datos": {}
            },
            {
              "rango": "49-61",
              "texto": "Crags where the waves break",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Crags",
                "tipo": "afloramiento"
              }
            },
            {
              "rango": "62-71",
              "texto": "Boats on the shore: a hamlet that lives off the sea",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hamlet",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "72-79",
              "texto": "A brackish lagoon, parted from the sea by a strip of sand",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Lake",
                "tipo": "lago"
              }
            },
            {
              "rango": "80-86",
              "texto": "The tide creeps inland and turns the ground to swamp",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Swamp",
                "tipo": "pantano"
              }
            },
            {
              "rango": "87-91",
              "texto": "The mouth of a river, broad and shallow",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "River or stream",
                "tipo": "rio"
              }
            },
            {
              "rango": "92-97",
              "texto": "Something the sea left in plain view: a place of interest",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Place of interest",
                "tipo": "interes"
              }
            },
            {
              "rango": "98-100",
              "texto": "Remains of prey beside the rocks: a lair",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Lair",
                "tipo": "guarida"
              }
            }
          ]
        },
        "desierto": {
          "entradas": [
            {
              "rango": "1-74",
              "texto": "Heat, horizon and parched ground",
              "datos": {}
            },
            {
              "rango": "75-83",
              "texto": "The dry bed of an old river, deep as a ravine",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Ravine",
                "tipo": "barranco"
              }
            },
            {
              "rango": "84-89",
              "texto": "Wind-worn crags, with a little shade",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Crags",
                "tipo": "afloramiento"
              }
            },
            {
              "rango": "90-92",
              "texto": "Green in the middle of nowhere: an oasis",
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
              "texto": "Hills of bare stone",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hills",
                "tipo": "colinas"
              }
            },
            {
              "rango": "95",
              "texto": "Mud walls the color of the ground: a hamlet",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hamlet",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "96-98",
              "texto": "Something the sand half covered: a place of interest",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Place of interest",
                "tipo": "interes"
              }
            },
            {
              "rango": "99-100",
              "texto": "A hole with fresh signs around it: a lair",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Lair",
                "tipo": "guarida"
              }
            }
          ]
        },
        "bosque": {
          "entradas": [
            {
              "rango": "1-57",
              "texto": "Trees, shade and undergrowth in every direction",
              "datos": {}
            },
            {
              "rango": "58-69",
              "texto": "The trees draw back and leave a glade",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Glade",
                "tipo": "claro"
              }
            },
            {
              "rango": "70-78",
              "texto": "You hear water before you see it: a stream among the roots",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "River or stream",
                "tipo": "rio"
              }
            },
            {
              "rango": "79-83",
              "texto": "Stumps and cut branches: cleared land",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Cleared land",
                "tipo": "tala"
              }
            },
            {
              "rango": "84-87",
              "texto": "The forest climbs over some hills",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hills",
                "tipo": "colinas"
              }
            },
            {
              "rango": "88-90",
              "texto": "The ground softens until it turns to swamp",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Swamp",
                "tipo": "pantano"
              }
            },
            {
              "rango": "91-92",
              "texto": "Roofs among the treetops: a hamlet of the forest",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hamlet",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "93-95",
              "texto": "Something the greenery hasn't quite covered: a place of interest",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Place of interest",
                "tipo": "interes"
              }
            },
            {
              "rango": "96-100",
              "texto": "Snapped branches and a strong smell: a lair",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Lair",
                "tipo": "guarida"
              }
            }
          ]
        },
        "pradera": {
          "entradas": [
            {
              "rango": "1-63",
              "texto": "Tall grass and open sky",
              "datos": {}
            },
            {
              "rango": "64-73",
              "texto": "Worked fields and, beyond them, a hamlet",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hamlet",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "74-82",
              "texto": "A low-banked stream winding across the plain",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "River or stream",
                "tipo": "rio"
              }
            },
            {
              "rango": "83-89",
              "texto": "A grove, the only shade in sight",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Grove",
                "tipo": "bosquecillo"
              }
            },
            {
              "rango": "90-93",
              "texto": "A shallow lagoon, full of birds",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Lake",
                "tipo": "lago"
              }
            },
            {
              "rango": "94-95",
              "texto": "The plain rolls into gentle hills",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hills",
                "tipo": "colinas"
              }
            },
            {
              "rango": "96-98",
              "texto": "Something you can see from very far away: a place of interest",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Place of interest",
                "tipo": "interes"
              }
            },
            {
              "rango": "99-100",
              "texto": "The flattened grass leads to a lair",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Lair",
                "tipo": "guarida"
              }
            }
          ]
        },
        "colinas": {
          "entradas": [
            {
              "rango": "1-50",
              "texto": "Up and down, one rise after another",
              "datos": {}
            },
            {
              "rango": "51-62",
              "texto": "A grove sheltered from the wind, between two rises",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Grove",
                "tipo": "bosquecillo"
              }
            },
            {
              "rango": "63-72",
              "texto": "A stream that springs from the stones and leaps downhill",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "River or stream",
                "tipo": "rio"
              }
            },
            {
              "rango": "73-80",
              "texto": "Pens and houses on a slope: a hamlet",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hamlet",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "81-86",
              "texto": "The slope drops away suddenly into a ravine",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Ravine",
                "tipo": "barranco"
              }
            },
            {
              "rango": "87-90",
              "texto": "A rise crowned with crags",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Crags",
                "tipo": "afloramiento"
              }
            },
            {
              "rango": "91-96",
              "texto": "Something on the highest rise: a place of interest",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Place of interest",
                "tipo": "interes"
              }
            },
            {
              "rango": "97-100",
              "texto": "A dark mouth in the hillside: a lair",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Lair",
                "tipo": "guarida"
              }
            }
          ]
        },
        "montanas": {
          "entradas": [
            {
              "rango": "1-46",
              "texto": "Slopes of loose stone and cold air",
              "datos": {}
            },
            {
              "rango": "47-62",
              "texto": "The path skirts a deep ravine",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Ravine",
                "tipo": "barranco"
              }
            },
            {
              "rango": "63-74",
              "texto": "Crags fallen from the heights cover the slope",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Crags",
                "tipo": "afloramiento"
              }
            },
            {
              "rango": "75-82",
              "texto": "A meltwater stream, fast and icy",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "River or stream",
                "tipo": "rio"
              }
            },
            {
              "rango": "83-86",
              "texto": "A still lake, shut in between walls of rock",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Lake",
                "tipo": "lago"
              }
            },
            {
              "rango": "87-88",
              "texto": "Terraces and stone walls: a hamlet in the heights",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hamlet",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "89-93",
              "texto": "Something carved or raised in the rock: a place of interest",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Place of interest",
                "tipo": "interes"
              }
            },
            {
              "rango": "94-100",
              "texto": "Bones at the foot of a cave: a lair",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Lair",
                "tipo": "guarida"
              }
            }
          ]
        },
        "pantano": {
          "entradas": [
            {
              "rango": "1-54",
              "texto": "Ankle-deep water, low mist and insects",
              "datos": {}
            },
            {
              "rango": "55-68",
              "texto": "The water gathers in a dark pool",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Lake",
                "tipo": "lago"
              }
            },
            {
              "rango": "69-79",
              "texto": "A grove of twisted trunks on raised roots",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Grove",
                "tipo": "bosquecillo"
              }
            },
            {
              "rango": "80-85",
              "texto": "A slow current opens a river through the reeds",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "River or stream",
                "tipo": "rio"
              }
            },
            {
              "rango": "86-88",
              "texto": "A clear patch of firm, dry ground",
              "luego": [
                {
                  "llamar": "bas_sig_descripcion",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Glade",
                "tipo": "claro"
              }
            },
            {
              "rango": "89-90",
              "texto": "Houses on stilts: a hamlet",
              "luego": [
                {
                  "llamar": "xp_pal_poblado",
                  "guardar": "x"
                }
              ],
              "datos": {
                "rasgo": true,
                "corto": "Hamlet",
                "tipo": "asentamiento"
              }
            },
            {
              "rango": "91-94",
              "texto": "Something half sunk in the mud: a place of interest",
              "luego": [
                {
                  "llamar": "xp_pal_interes",
                  "guardar": "x"
                }
              ],
              "relanzar_si": "!opciones.xp_interes",
              "datos": {
                "rasgo": true,
                "corto": "Place of interest",
                "tipo": "interes"
              }
            },
            {
              "rango": "95-100",
              "texto": "Bubbles and floating remains: a lair",
              "relanzar_si": "!opciones.xp_guaridas",
              "datos": {
                "rasgo": true,
                "corto": "Lair",
                "tipo": "guarida"
              }
            }
          ]
        }
      }
    },
    "xp_mz_tipo": {
      "nombre": "Dungeon type",
      "tipo": "simple",
      "dado": "d6",
      "respuesta": true,
      "grupo": "Exploration · Dungeon",
      "sinonimos": [
        "type of dungeon", "dungeon type"
      ],
      "nota": "The project's own table (it doesn't come from any book). The type changes how the dungeon is built (size, corridors, rooms, what comes next and contents). It is kept on the dungeon's sheet (“Dungeon type”).",
      "entradas": [
        {
          "rango": "1",
          "texto": "Cave",
          "datos": {
            "id": "cueva"
          }
        },
        {
          "rango": "2",
          "texto": "Mine",
          "datos": {
            "id": "mina"
          }
        },
        {
          "rango": "3",
          "texto": "Crypt",
          "datos": {
            "id": "cripta"
          }
        },
        {
          "rango": "4",
          "texto": "Ruined fortress",
          "datos": {
            "id": "fortaleza"
          }
        },
        {
          "rango": "5",
          "texto": "Sewers",
          "datos": {
            "id": "cloacas"
          }
        },
        {
          "rango": "6",
          "texto": "Sunken tower",
          "datos": {
            "id": "torre"
          }
        }
      ]
    },
    "xp_mz_tamano": {
      "nombre": "Dungeon size",
      "tipo": "cruzada",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploration · Dungeon",
      "sinonimos": [
        "size of the dungeon",
        "dungeon size"
      ],
      "nota": "The project's own table (it doesn't come from any book). It says how many rooms the dungeon has in all. Once you have seen them all, treat any exits still unexplored as closed.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Dungeon type",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cave",
              "sinonimos": [
                "cave",
                "caves",
                "cavern",
                "caverns",
                "grotto"
              ]
            },
            {
              "id": "mina",
              "texto": "Mine",
              "sinonimos": [
                "mine",
                "mines",
                "gallery",
                "galleries"
              ]
            },
            {
              "id": "cripta",
              "texto": "Crypt",
              "sinonimos": [
                "crypt",
                "tomb",
                "mausoleum",
                "catacomb",
                "catacombs"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Ruined fortress",
              "sinonimos": [
                "fortress",
                "ruined fortress",
                "castle",
                "fort",
                "ruins"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Sewers",
              "sinonimos": [
                "sewer",
                "sewers",
                "drain",
                "drains"
              ]
            },
            {
              "id": "torre",
              "texto": "Sunken tower",
              "sinonimos": [
                "tower",
                "sunken tower"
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
              "texto": "A couple of grottoes (3 to 5 rooms)",
              "datos": {
                "salas_dado": "1d3",
                "salas_mas": 2
              }
            },
            {
              "rango": "7-13",
              "texto": "Network of caverns (6 to 12 rooms)",
              "datos": {
                "salas_dado": "2d4",
                "salas_mas": 4
              }
            },
            {
              "rango": "14-17",
              "texto": "Cavern system (11 to 26 rooms)",
              "datos": {
                "salas_dado": "3d6",
                "salas_mas": 8
              }
            },
            {
              "rango": "18-19",
              "texto": "Natural maze (19 to 55 rooms)",
              "datos": {
                "salas_dado": "4d10",
                "salas_mas": 15
              }
            },
            {
              "rango": "20",
              "texto": "Underground world (46 to 76 rooms)",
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
              "texto": "Abandoned dig (4 to 7 rooms)",
              "datos": {
                "salas_dado": "1d4",
                "salas_mas": 3
              }
            },
            {
              "rango": "6-12",
              "texto": "Modest mine (7 to 17 rooms)",
              "datos": {
                "salas_dado": "2d6",
                "salas_mas": 5
              }
            },
            {
              "rango": "13-17",
              "texto": "Mine with several workings (17 to 38 rooms)",
              "datos": {
                "salas_dado": "3d8",
                "salas_mas": 14
              }
            },
            {
              "rango": "18-20",
              "texto": "Immense mine (32 to 74 rooms)",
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
              "texto": "Family tomb (2 to 4 rooms)",
              "datos": {
                "salas_dado": "1d3",
                "salas_mas": 1
              }
            },
            {
              "rango": "9-15",
              "texto": "Crypt of a noble line (4 to 11 rooms)",
              "datos": {
                "salas_dado": "1d8",
                "salas_mas": 3
              }
            },
            {
              "rango": "16-19",
              "texto": "Catacombs (12 to 21 rooms)",
              "datos": {
                "salas_dado": "3d4",
                "salas_mas": 9
              }
            },
            {
              "rango": "20",
              "texto": "Necropolis (22 to 50 rooms)",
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
              "texto": "Fortified outpost (3 to 8 rooms)",
              "datos": {
                "salas_dado": "1d6",
                "salas_mas": 2
              }
            },
            {
              "rango": "5-11",
              "texto": "Fort (8 to 22 rooms)",
              "datos": {
                "salas_dado": "2d8",
                "salas_mas": 6
              }
            },
            {
              "rango": "12-17",
              "texto": "Castle (20 to 40 rooms)",
              "datos": {
                "salas_dado": "4d6",
                "salas_mas": 16
              }
            },
            {
              "rango": "18-20",
              "texto": "Citadel (38 to 78 rooms)",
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
              "texto": "A single stretch (5 to 12 rooms)",
              "datos": {
                "salas_dado": "1d8",
                "salas_mas": 4
              }
            },
            {
              "rango": "6-12",
              "texto": "Drains of one quarter (12 to 27 rooms)",
              "datos": {
                "salas_dado": "3d6",
                "salas_mas": 9
              }
            },
            {
              "rango": "13-17",
              "texto": "Network of a whole city (23 to 58 rooms)",
              "datos": {
                "salas_dado": "5d8",
                "salas_mas": 18
              }
            },
            {
              "rango": "18-20",
              "texto": "Maze beneath the city (45 to 80 rooms)",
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
              "texto": "Turret (2 to 5 rooms)",
              "datos": {
                "salas_dado": "1d4",
                "salas_mas": 1
              }
            },
            {
              "rango": "8-15",
              "texto": "Tower (5 to 11 rooms)",
              "datos": {
                "salas_dado": "2d4",
                "salas_mas": 3
              }
            },
            {
              "rango": "16-19",
              "texto": "Tower with cellars (10 to 24 rooms)",
              "datos": {
                "salas_dado": "2d8",
                "salas_mas": 8
              }
            },
            {
              "rango": "20",
              "texto": "Colossal tower (24 to 44 rooms)",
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
      "nombre": "Dungeon entrance",
      "tipo": "cruzada",
      "dado": "d10",
      "respuesta": true,
      "grupo": "Exploration · Dungeon",
      "sinonimos": [
        "dungeon entrance",
        "starting area"
      ],
      "nota": "The project's own table (it doesn't come from any book). Rolled by “New dungeon” (and the map) for the first area.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Dungeon type",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cave",
              "sinonimos": [
                "cave",
                "caves",
                "cavern",
                "caverns",
                "grotto"
              ]
            },
            {
              "id": "mina",
              "texto": "Mine",
              "sinonimos": [
                "mine",
                "mines",
                "gallery",
                "galleries"
              ]
            },
            {
              "id": "cripta",
              "texto": "Crypt",
              "sinonimos": [
                "crypt",
                "tomb",
                "mausoleum",
                "catacomb",
                "catacombs"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Ruined fortress",
              "sinonimos": [
                "fortress",
                "ruined fortress",
                "castle",
                "fort",
                "ruins"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Sewers",
              "sinonimos": [
                "sewer",
                "sewers",
                "drain",
                "drains"
              ]
            },
            {
              "id": "torre",
              "texto": "Sunken tower",
              "sinonimos": [
                "tower",
                "sunken tower"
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
              "texto": "The cave mouth leads into a tunnel.",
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
              "texto": "The mouth opens straight into a cavern.",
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
              "texto": "A crack slopes downwards.",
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
              "texto": "The mine entrance leads to a shored-up gallery.",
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
              "texto": "A shaft with a ladder goes down from the surface.",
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
              "texto": "A plank door closes the mine entrance.",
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
              "texto": "The mine entrance leads straight to a work chamber.",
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
              "texto": "A flight of steps goes down from the mausoleum.",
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
              "texto": "A stone door seals the entrance.",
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
              "texto": "A narrow passage burrows into the hill.",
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
              "texto": "The entrance leads straight to the first chamber.",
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
              "texto": "A half-fallen gate closes the entrance.",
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
              "texto": "A passage between crumbled walls.",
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
              "texto": "The entrance leads to a roofless courtyard.",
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
              "texto": "Stairs go down to the cellars.",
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
              "texto": "An iron ladder goes down through a storm drain.",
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
              "texto": "A drain leads to a canal.",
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
              "texto": "A sluice gate closes the drain.",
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
              "texto": "You enter through what used to be a high window; inside, a spiral staircase goes down.",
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
              "texto": "The window opens into a room on the top floor.",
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
              "texto": "A rooftop door has ended up level with the ground.",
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
      "nombre": "What is behind a door",
      "tipo": "cruzada",
      "dado": "d12",
      "respuesta": true,
      "grupo": "Exploration · Dungeon",
      "procedimiento": "mz_tras_puerta",
      "sinonimos": [
        "behind a door",
        "behind the door",
        "the other side",
        "door",
        "doors",
        "secret door"
      ],
      "nota": "The project's own table (it doesn't come from any book). A corridor, a room or stairs (which say whether they go up or down), with probabilities that depend on the dungeon type. Also rolled after stairs or a drop, and for a secret door. If the door is jammed, locked or trapped, ask the oracle.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Dungeon type",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cave",
              "sinonimos": [
                "cave",
                "caves",
                "cavern",
                "caverns",
                "grotto"
              ]
            },
            {
              "id": "mina",
              "texto": "Mine",
              "sinonimos": [
                "mine",
                "mines",
                "gallery",
                "galleries"
              ]
            },
            {
              "id": "cripta",
              "texto": "Crypt",
              "sinonimos": [
                "crypt",
                "tomb",
                "mausoleum",
                "catacomb",
                "catacombs"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Ruined fortress",
              "sinonimos": [
                "fortress",
                "ruined fortress",
                "castle",
                "fort",
                "ruins"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Sewers",
              "sinonimos": [
                "sewer",
                "sewers",
                "drain",
                "drains"
              ]
            },
            {
              "id": "torre",
              "texto": "Sunken tower",
              "sinonimos": [
                "tower",
                "sunken tower"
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
              "texto": "A tunnel.",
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
              "texto": "A cavern.",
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
              "texto": "A gallery.",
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
              "texto": "A shaft with a ladder going down.",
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
              "texto": "A chamber.",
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
              "texto": "A corridor of niches.",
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
              "texto": "A staircase going down.",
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
              "texto": "A chamber.",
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
              "texto": "A corridor.",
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
              "texto": "Stairs going down.",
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
              "texto": "Stairs going up.",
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
              "texto": "A room.",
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
              "texto": "A canal.",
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
              "texto": "An iron ladder going down.",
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
              "texto": "A chamber.",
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
              "texto": "A curved corridor.",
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
              "texto": "A spiral staircase going down.",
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
              "texto": "A spiral staircase going up.",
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
              "texto": "A room.",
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
      "nombre": "Corridor",
      "tipo": "cruzada",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploration · Dungeon",
      "procedimiento": "mz_pasillo",
      "sinonimos": [
        "corridor",
        "passage",
        "passageway",
        "hallway"
      ],
      "nota": "The project's own table (it doesn't come from any book). Each square on the plan is 3 m.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Dungeon type",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cave",
              "sinonimos": [
                "cave",
                "caves",
                "cavern",
                "caverns",
                "grotto"
              ]
            },
            {
              "id": "mina",
              "texto": "Mine",
              "sinonimos": [
                "mine",
                "mines",
                "gallery",
                "galleries"
              ]
            },
            {
              "id": "cripta",
              "texto": "Crypt",
              "sinonimos": [
                "crypt",
                "tomb",
                "mausoleum",
                "catacomb",
                "catacombs"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Ruined fortress",
              "sinonimos": [
                "fortress",
                "ruined fortress",
                "castle",
                "fort",
                "ruins"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Sewers",
              "sinonimos": [
                "sewer",
                "sewers",
                "drain",
                "drains"
              ]
            },
            {
              "id": "torre",
              "texto": "Sunken tower",
              "sinonimos": [
                "tower",
                "sunken tower"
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
              "texto": "The tunnel winds along for 2d4 × 3 m.",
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
              "texto": "The tunnel bends to the left.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "4",
              "texto": "The tunnel bends to the right.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "5",
              "texto": "The tunnel goes on for 1d6 × 3 m and bends to the left.",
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
              "texto": "The tunnel goes on for 1d6 × 3 m and bends to the right.",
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
              "texto": "A cave-in blocks the tunnel: dead end.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "8",
              "texto": "The tunnel goes on for 1d4 × 3 m; a crack opens on the left.",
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
              "texto": "The tunnel goes on for 1d4 × 3 m; a crack opens on the right.",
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
              "texto": "The tunnel goes on for 1d4 × 3 m and splits in two.",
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
              "texto": "The tunnel opens into a cavern.",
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
              "texto": "The tunnel narrows to (1d3 + 2) × 0.5 m wide: you have to squeeze through sideways.",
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
              "texto": "The tunnel widens to (1d3 + 1) × 3 m.",
              "datos": {
                "da": "1d3",
                "ma": 1,
                "min": 2,
                "frase": "xp_mz.pasillo.cueva.14"
              }
            },
            {
              "rango": "15",
              "texto": "A natural shaft: a drop of 1d10 × 3 m.",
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
              "texto": "The tunnel goes down a steep slope.",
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
              "texto": "Something catches your eye.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_detalle"
                }
              ]
            },
            {
              "rango": "18",
              "texto": "On the left, an opening in the rock, blocked with piled stones.",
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
              "texto": "The tunnel goes on for 1d4 × 3 m and opens into three ways.",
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
              "texto": "The tunnel winds along for 2d4 × 3 m and bends to the left.",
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
              "texto": "The gallery runs straight for 1d6 × 3 m.",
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
              "texto": "The gallery runs for 1d4 × 3 m to a crossing of four galleries.",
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
              "texto": "The gallery runs for 1d4 × 3 m and ends in a T.",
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
              "texto": "The gallery runs for 1d6 × 3 m; a branch leads off to the left.",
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
              "texto": "The gallery runs for 1d6 × 3 m; a branch leads off to the right.",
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
              "texto": "A shaft with a ladder goes down on the left.",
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
              "texto": "A shaft with a ladder goes down on the right.",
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
              "texto": "9 m ahead, a vertical shaft with a ladder going down.",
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
              "texto": "An abandoned shaft with no ladder: a drop of 1d10 × 3 m.",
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
              "texto": "The gallery was never finished: dead end.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "13",
              "texto": "A cave-in fills the gallery: dead end.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "14",
              "texto": "The gallery turns left.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "15",
              "texto": "The gallery turns right.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "16",
              "texto": "The gallery leads to a chamber.",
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
              "texto": "6 m ahead, a door of reinforced planks.",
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
              "texto": "The gallery narrows to (1d3 + 2) × 0.5 m wide.",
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
              "texto": "Something catches your eye.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_detalle"
                }
              ]
            },
            {
              "rango": "20",
              "texto": "The gallery runs straight for 2d4 × 3 m.",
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
              "texto": "6 m ahead, a stone door.",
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
              "texto": "There is a door in the left wall.",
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
              "texto": "There is a door in the right wall.",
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
              "texto": "The corridor goes on for 1d2 × 3 m.",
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
              "texto": "The corridor turns left.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "9",
              "texto": "The corridor turns right.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "10",
              "texto": "The corridor ends at a sealed niche: dead end.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "11-12",
              "texto": "The corridor leads to a chamber.",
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
              "texto": "The corridor goes on for 1d2 × 3 m and ends in a T.",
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
              "texto": "The corridor goes on for 1d2 × 3 m; another leads off to the left.",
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
              "texto": "The corridor goes on for 1d2 × 3 m; another leads off to the right.",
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
              "texto": "9 m ahead, a staircase goes down to an ossuary.",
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
              "texto": "The corridor narrows to (1d3 + 2) × 0.5 m wide.",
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
              "texto": "Something catches your eye.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_detalle"
                }
              ]
            },
            {
              "rango": "20",
              "texto": "A staircase goes down on the left.",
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
              "texto": "The corridor runs straight for 1d4 × 3 m.",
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
              "texto": "6 m ahead, a door.",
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
              "texto": "There is a door in the left wall.",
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
              "texto": "There is a door in the right wall.",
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
              "texto": "The corridor turns left.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "8",
              "texto": "The corridor turns right.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "9",
              "texto": "A cave-in cuts off the corridor: dead end.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "10",
              "texto": "A fallen wall blocks the way: dead end.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "11",
              "texto": "The corridor goes on for 1d4 × 3 m and ends in a T.",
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
              "texto": "The corridor goes on for 1d4 × 3 m to a crossing of four ways.",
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
              "texto": "9 m ahead, stairs go up to another floor.",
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
              "texto": "Stairs go down on the left.",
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
              "texto": "Stairs go up on the right.",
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
              "texto": "The corridor leads to a room.",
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
              "texto": "The corridor widens to (1d3 + 1) × 3 m.",
              "datos": {
                "da": "1d3",
                "ma": 1,
                "min": 2,
                "frase": "xp_mz.pasillo.fortaleza.18"
              }
            },
            {
              "rango": "19",
              "texto": "Something catches your eye.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_detalle"
                }
              ]
            },
            {
              "rango": "20",
              "texto": "The floor has given way: a drop of 1d6 × 3 m.",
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
              "texto": "The canal goes on for 2d6 × 3 m.",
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
              "texto": "The canal goes on for 1d6 × 3 m to a crossing of four canals.",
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
              "texto": "The canal goes on for 1d6 × 3 m and ends in a T.",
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
              "texto": "The canal goes on for 1d6 × 3 m; another flows in from the left.",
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
              "texto": "The canal goes on for 1d6 × 3 m; another flows in from the right.",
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
              "texto": "The canal turns left.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "11",
              "texto": "The canal turns right.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "12",
              "texto": "A grating closes the canal: no way through.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "13",
              "texto": "The canal flows into a chamber.",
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
              "texto": "9 m ahead, an iron ladder going down.",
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
              "texto": "The canal narrows to a pipe (1d3 + 2) × 0.5 m wide.",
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
              "texto": "The canal widens to (1d3 + 1) × 3 m.",
              "datos": {
                "da": "1d3",
                "ma": 1,
                "min": 2,
                "frase": "xp_mz.pasillo.cloacas.16"
              }
            },
            {
              "rango": "17",
              "texto": "A vertical drain: a drop of 1d4 × 3 m.",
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
              "texto": "There is a sluice gate in the left wall.",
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
              "texto": "6 m ahead, a sluice gate.",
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
              "texto": "Something catches your eye.",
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
              "texto": "9 m ahead, a spiral staircase going down.",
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
              "texto": "A staircase goes down on the left.",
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
              "texto": "A staircase goes up on the right.",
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
              "texto": "The curved corridor goes on for 1d2 × 3 m.",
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
              "texto": "The corridor curves to the left.",
              "datos": {
                "giro": "izq"
              }
            },
            {
              "rango": "9",
              "texto": "The corridor curves to the right.",
              "datos": {
                "giro": "der"
              }
            },
            {
              "rango": "10-12",
              "texto": "The corridor leads to a room.",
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
              "texto": "6 m ahead, a door.",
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
              "texto": "There is a door in the left wall.",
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
              "texto": "There is a door in the right wall.",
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
              "texto": "Earth has poured in through a window and blocks the way: dead end.",
              "datos": {
                "ciego": true
              }
            },
            {
              "rango": "17",
              "texto": "A sunken floor: a drop of 1d6 × 3 m.",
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
              "texto": "Something catches your eye.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_detalle"
                }
              ]
            },
            {
              "rango": "19",
              "texto": "The corridor narrows to (1d3 + 2) × 0.5 m wide.",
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
              "texto": "The corridor goes on for 1d2 × 3 m; another leads off to the right.",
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
      "nombre": "Room",
      "tipo": "cruzada",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploration · Dungeon",
      "procedimiento": "mz_sala",
      "sinonimos": [
        "room",
        "shape of the room",
        "chamber",
        "hall"
      ],
      "nota": "The project's own table (it doesn't come from any book). Measured in squares of 3 m; the exits include the one you came in by.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Dungeon type",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cave",
              "sinonimos": [
                "cave",
                "caves",
                "cavern",
                "caverns",
                "grotto"
              ]
            },
            {
              "id": "mina",
              "texto": "Mine",
              "sinonimos": [
                "mine",
                "mines",
                "gallery",
                "galleries"
              ]
            },
            {
              "id": "cripta",
              "texto": "Crypt",
              "sinonimos": [
                "crypt",
                "tomb",
                "mausoleum",
                "catacomb",
                "catacombs"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Ruined fortress",
              "sinonimos": [
                "fortress",
                "ruined fortress",
                "castle",
                "fort",
                "ruins"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Sewers",
              "sinonimos": [
                "sewer",
                "sewers",
                "drain",
                "drains"
              ]
            },
            {
              "id": "torre",
              "texto": "Sunken tower",
              "sinonimos": [
                "tower",
                "sunken tower"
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
              "texto": "Irregular grotto: (1d4 + 1) squares of 3 m wide, more or less; exits: 1d4",
              "datos": {
                "nombre": "Grotto",
                "forma": "irregular",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "wide, more or less",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "5-8",
              "texto": "Irregular cavern: (1d6 + 1) squares of 3 m wide, more or less; exits: 1d4",
              "datos": {
                "nombre": "Cavern",
                "forma": "irregular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "wide, more or less",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "9-11",
              "texto": "Irregular cavern: (1d8 + 2) squares of 3 m wide, more or less; exits: 1d6",
              "datos": {
                "nombre": "Cavern",
                "forma": "irregular",
                "da": "1d8",
                "ma": 2,
                "lados": 1,
                "unidad": "wide, more or less",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "12",
              "texto": "Irregular great cavern: (2d6 + 2) squares of 3 m wide, more or less; exits: 1d6",
              "datos": {
                "nombre": "Great cavern",
                "forma": "irregular",
                "da": "2d6",
                "ma": 2,
                "lados": 1,
                "unidad": "wide, more or less",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "13-15",
              "texto": "Circular grotto: 1d4 squares of 3 m in diameter; exits: 1d3",
              "datos": {
                "nombre": "Grotto",
                "forma": "circular",
                "da": "1d4",
                "ma": 0,
                "lados": 1,
                "unidad": "in diameter",
                "salidas": "1d3",
                "resta": 0
              }
            },
            {
              "rango": "16-17",
              "texto": "Circular cavern: (1d6 + 1) squares of 3 m in diameter; exits: 1d4",
              "datos": {
                "nombre": "Cavern",
                "forma": "circular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "in diameter",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "18",
              "texto": "Irregular hollow: 1d4 squares of 3 m wide, more or less; exits: 1d2",
              "datos": {
                "nombre": "Hollow",
                "forma": "irregular",
                "da": "1d4",
                "ma": 0,
                "lados": 1,
                "unidad": "wide, more or less",
                "salidas": "1d2",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Irregular long cavern: (1d4 + 1) × (1d8 + 2) squares of 3 m; exits: 1d4",
              "datos": {
                "nombre": "Long cavern",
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
              "texto": "Irregular enormous cavern: 3d6 squares of 3 m wide, more or less; exits: 1d6",
              "datos": {
                "nombre": "Enormous cavern",
                "forma": "irregular",
                "da": "3d6",
                "ma": 0,
                "lados": 1,
                "unidad": "wide, more or less",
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
              "texto": "Rectangular chamber: (1d2 + 1) × (1d4 + 1) squares of 3 m; exits: 1d4",
              "datos": {
                "nombre": "Chamber",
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
              "texto": "Square chamber: (1d4 + 1) squares of 3 m per side; exits: 1d4",
              "datos": {
                "nombre": "Chamber",
                "forma": "cuadrada",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "per side",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "11-13",
              "texto": "Rectangular wide gallery: 1d4 × (1d8 + 1) squares of 3 m; exits: 1d6",
              "datos": {
                "nombre": "Wide gallery",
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
              "texto": "Irregular dug-out vein: (1d6 + 1) squares of 3 m wide, more or less; exits: 1d4",
              "datos": {
                "nombre": "Dug-out vein",
                "forma": "irregular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "wide, more or less",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "17-18",
              "texto": "Circular air shaft: 1d4 squares of 3 m in diameter; exits: 1d4",
              "datos": {
                "nombre": "Air shaft",
                "forma": "circular",
                "da": "1d4",
                "ma": 0,
                "lados": 1,
                "unidad": "in diameter",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Square storeroom: (1d6 + 2) squares of 3 m per side; exits: 1d6",
              "datos": {
                "nombre": "Storeroom",
                "forma": "cuadrado",
                "da": "1d6",
                "ma": 2,
                "lados": 1,
                "unidad": "per side",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "20",
              "texto": "Irregular natural grotto: (1d10 + 2) squares of 3 m wide, more or less; exits: 1d6",
              "datos": {
                "nombre": "Natural grotto",
                "forma": "irregular",
                "da": "1d10",
                "ma": 2,
                "lados": 1,
                "unidad": "wide, more or less",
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
              "texto": "Rectangular burial chamber: (1d2 + 1) × (1d4 + 1) squares of 3 m; exits: 1d3",
              "datos": {
                "nombre": "Burial chamber",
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
              "texto": "Square burial chamber: (1d4 + 1) squares of 3 m per side; exits: 1d3",
              "datos": {
                "nombre": "Burial chamber",
                "forma": "cuadrada",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "per side",
                "salidas": "1d3",
                "resta": 0
              }
            },
            {
              "rango": "10-12",
              "texto": "Rectangular gallery of niches: (1d4 + 1) × (1d6 + 2) squares of 3 m; exits: 1d4",
              "datos": {
                "nombre": "Gallery of niches",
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
              "texto": "Circular chapel: (1d4 + 1) squares of 3 m in diameter; exits: 1d3",
              "datos": {
                "nombre": "Chapel",
                "forma": "circular",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "in diameter",
                "salidas": "1d3",
                "resta": 0
              }
            },
            {
              "rango": "15-16",
              "texto": "Octagonal chapel: 1d6 squares of 3 m across; exits: 1d4-1",
              "datos": {
                "nombre": "Chapel",
                "forma": "octogonal",
                "da": "1d6",
                "ma": 0,
                "lados": 1,
                "unidad": "across",
                "salidas": "1d4",
                "resta": 1
              }
            },
            {
              "rango": "17",
              "texto": "Hexagonal ossuary: 1d6 squares of 3 m across; exits: 1d4-1",
              "datos": {
                "nombre": "Ossuary",
                "forma": "hexagonal",
                "da": "1d6",
                "ma": 0,
                "lados": 1,
                "unidad": "across",
                "salidas": "1d4",
                "resta": 1
              }
            },
            {
              "rango": "18",
              "texto": "Square cell: (1d2 + 1) squares of 3 m per side; exits: 1d2",
              "datos": {
                "nombre": "Cell",
                "forma": "cuadrada",
                "da": "1d2",
                "ma": 1,
                "lados": 1,
                "unidad": "per side",
                "salidas": "1d2",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Rectangular main chamber: (1d6 + 2) × (1d6 + 2) squares of 3 m; exits: 1d4",
              "datos": {
                "nombre": "Main chamber",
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
              "texto": "Pentagonal mausoleum: (1d4 + 1) squares of 3 m across; exits: 1d4-1",
              "datos": {
                "nombre": "Mausoleum",
                "forma": "pentagonal",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "across",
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
              "texto": "Rectangular hall: (1d6 + 2) × (1d8 + 2) squares of 3 m; exits: 1d6",
              "datos": {
                "nombre": "Hall",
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
              "texto": "Square room: (1d6 + 2) squares of 3 m per side; exits: 1d6",
              "datos": {
                "nombre": "Room",
                "forma": "cuadrada",
                "da": "1d6",
                "ma": 2,
                "lados": 1,
                "unidad": "per side",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "7-9",
              "texto": "Rectangular room: (1d4 + 1) × (1d8 + 1) squares of 3 m; exits: 1d6",
              "datos": {
                "nombre": "Room",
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
              "texto": "Square courtyard: (1d8 + 2) squares of 3 m per side; exits: 1d8",
              "datos": {
                "nombre": "Courtyard",
                "forma": "cuadrado",
                "da": "1d8",
                "ma": 2,
                "lados": 1,
                "unidad": "per side",
                "salidas": "1d8",
                "resta": 0
              }
            },
            {
              "rango": "12-13",
              "texto": "Square small room: (1d4 + 1) squares of 3 m per side; exits: 1d4",
              "datos": {
                "nombre": "Small room",
                "forma": "cuadrado",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "per side",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "14-15",
              "texto": "Circular tower base: (1d6 + 1) squares of 3 m in diameter; exits: 1d4",
              "datos": {
                "nombre": "Tower base",
                "forma": "circular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "in diameter",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "16",
              "texto": "Octagonal guard room: (1d6 + 1) squares of 3 m across; exits: 1d4-1",
              "datos": {
                "nombre": "Guard room",
                "forma": "octogonal",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "across",
                "salidas": "1d4",
                "resta": 1
              }
            },
            {
              "rango": "17",
              "texto": "Trapezoidal room: 1d6 squares of 3 m wide; exits: 1d4",
              "datos": {
                "nombre": "Room",
                "forma": "trapezoidal",
                "da": "1d6",
                "ma": 0,
                "lados": 1,
                "unidad": "wide",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "18",
              "texto": "Irregular collapsed room: 1d8 squares of 3 m wide, more or less; exits: 1d4",
              "datos": {
                "nombre": "Collapsed room",
                "forma": "irregular",
                "da": "1d8",
                "ma": 0,
                "lados": 1,
                "unidad": "wide, more or less",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Rectangular great hall: (2d4 + 2) × (2d6 + 2) squares of 3 m; exits: 1d8",
              "datos": {
                "nombre": "Great hall",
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
              "texto": "Square pantry: 1d4 squares of 3 m per side; exits: 1d2",
              "datos": {
                "nombre": "Pantry",
                "forma": "cuadrada",
                "da": "1d4",
                "ma": 0,
                "lados": 1,
                "unidad": "per side",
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
              "texto": "Circular chamber: (1d4 + 1) squares of 3 m in diameter; exits: 1d4",
              "datos": {
                "nombre": "Chamber",
                "forma": "circular",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "in diameter",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "7-9",
              "texto": "Circular cistern: (1d6 + 2) squares of 3 m in diameter; exits: 1d6",
              "datos": {
                "nombre": "Cistern",
                "forma": "circular",
                "da": "1d6",
                "ma": 2,
                "lados": 1,
                "unidad": "in diameter",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "10-12",
              "texto": "Rectangular wide canal: (1d2 + 1) × (1d6 + 2) squares of 3 m; exits: 1d4",
              "datos": {
                "nombre": "Wide canal",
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
              "texto": "Square inspection chamber: (1d4 + 1) squares of 3 m per side; exits: 1d4",
              "datos": {
                "nombre": "Inspection chamber",
                "forma": "cuadrada",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "per side",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "16-17",
              "texto": "Octagonal vaulted crossing: (1d6 + 1) squares of 3 m across; exits: 1d6",
              "datos": {
                "nombre": "Vaulted crossing",
                "forma": "octogonal",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "across",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "18",
              "texto": "Irregular cave-in: (1d6 + 1) squares of 3 m wide, more or less; exits: 1d4",
              "datos": {
                "nombre": "Cave-in",
                "forma": "irregular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "wide, more or less",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Rectangular storeroom: 1d4 × 1d4 squares of 3 m; exits: 1d4",
              "datos": {
                "nombre": "Storeroom",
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
              "texto": "Circular great cistern: (2d4 + 2) squares of 3 m in diameter; exits: 1d8",
              "datos": {
                "nombre": "Great cistern",
                "forma": "circular",
                "da": "2d4",
                "ma": 2,
                "lados": 1,
                "unidad": "in diameter",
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
              "texto": "Circular room: (1d4 + 1) squares of 3 m in diameter; exits: 1d4",
              "datos": {
                "nombre": "Room",
                "forma": "circular",
                "da": "1d4",
                "ma": 1,
                "lados": 1,
                "unidad": "in diameter",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "5-8",
              "texto": "Circular room: (1d6 + 1) squares of 3 m in diameter; exits: 1d4",
              "datos": {
                "nombre": "Room",
                "forma": "circular",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "in diameter",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "9-10",
              "texto": "Circular main room: (1d8 + 1) squares of 3 m in diameter; exits: 1d6",
              "datos": {
                "nombre": "Main room",
                "forma": "circular",
                "da": "1d8",
                "ma": 1,
                "lados": 1,
                "unidad": "in diameter",
                "salidas": "1d6",
                "resta": 0
              }
            },
            {
              "rango": "11-13",
              "texto": "Octagonal room: (1d6 + 1) squares of 3 m across; exits: 1d4-1",
              "datos": {
                "nombre": "Room",
                "forma": "octogonal",
                "da": "1d6",
                "ma": 1,
                "lados": 1,
                "unidad": "across",
                "salidas": "1d4",
                "resta": 1
              }
            },
            {
              "rango": "14-15",
              "texto": "Square small room: 1d4 squares of 3 m per side; exits: 1d3",
              "datos": {
                "nombre": "Small room",
                "forma": "cuadrado",
                "da": "1d4",
                "ma": 0,
                "lados": 1,
                "unidad": "per side",
                "salidas": "1d3",
                "resta": 0
              }
            },
            {
              "rango": "16-17",
              "texto": "Rectangular room: (1d2 + 1) × (1d4 + 1) squares of 3 m; exits: 1d3",
              "datos": {
                "nombre": "Room",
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
              "texto": "Hexagonal room: 1d6 squares of 3 m across; exits: 1d4",
              "datos": {
                "nombre": "Room",
                "forma": "hexagonal",
                "da": "1d6",
                "ma": 0,
                "lados": 1,
                "unidad": "across",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "19",
              "texto": "Irregular sunken floor: 1d6 squares of 3 m wide, more or less; exits: 1d4",
              "datos": {
                "nombre": "Sunken floor",
                "forma": "irregular",
                "da": "1d6",
                "ma": 0,
                "lados": 1,
                "unidad": "wide, more or less",
                "salidas": "1d4",
                "resta": 0
              }
            },
            {
              "rango": "20",
              "texto": "Circular great room: (2d4 + 2) squares of 3 m in diameter; exits: 1d6",
              "datos": {
                "nombre": "Great room",
                "forma": "circular",
                "da": "2d4",
                "ma": 2,
                "lados": 1,
                "unidad": "in diameter",
                "salidas": "1d6",
                "resta": 0
              }
            }
          ]
        }
      }
    },
    "xp_mz_sala_contenido": {
      "nombre": "Room contents",
      "tipo": "cruzada",
      "dado": "d100",
      "respuesta": true,
      "grupo": "Exploration · Dungeon",
      "sinonimos": [
        "contents of the room",
        "room contents",
        "contents of the corridor",
        "corridor contents"
      ],
      "nota": "The project's own table (it doesn't come from any book). Like “Terrain of the hex”: half the time nothing stands out; otherwise, a feature typical of the dungeon type (with two words for what it is like), a lair, a danger, a trap, an object or a hidden passage. What happens (an event) comes from “Does anything happen?”. It also gives the contents of a corridor: there it is rolled twice and the lower one counts (more empty corridors). The hidden passage adds a secret exit to the plan (in another color) on a free wall of the room or the corridor.",
      "ejes": [
        {
          "id": "tipo",
          "texto": "Dungeon type",
          "valores": [
            {
              "id": "cueva",
              "texto": "Cave",
              "sinonimos": [
                "cave",
                "caves",
                "cavern",
                "caverns",
                "grotto"
              ]
            },
            {
              "id": "mina",
              "texto": "Mine",
              "sinonimos": [
                "mine",
                "mines",
                "gallery",
                "galleries"
              ]
            },
            {
              "id": "cripta",
              "texto": "Crypt",
              "sinonimos": [
                "crypt",
                "tomb",
                "mausoleum",
                "catacomb",
                "catacombs"
              ]
            },
            {
              "id": "fortaleza",
              "texto": "Ruined fortress",
              "sinonimos": [
                "fortress",
                "ruined fortress",
                "castle",
                "fort",
                "ruins"
              ]
            },
            {
              "id": "cloacas",
              "texto": "Sewers",
              "sinonimos": [
                "sewer",
                "sewers",
                "drain",
                "drains"
              ]
            },
            {
              "id": "torre",
              "texto": "Sunken tower",
              "sinonimos": [
                "tower",
                "sunken tower"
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
              "texto": "Bare rock and dripping water, nothing that stands out.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "Stalactites and columns of stone.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "An underground lagoon or stream.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "A crack that plunges into the depths.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "Glowing mushrooms or moss.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "Ancient paintings on the rock.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "A draft of air coming from somewhere.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-86",
              "texto": "A lair: something lives here.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "87-92",
              "texto": "There is a danger.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "93-96",
              "texto": "There is an object.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "One wall sounds hollow: there is a hidden passage.",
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
              "texto": "Hacked walls and old beams, nothing that stands out.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "A vein, worked out or not.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "Abandoned tools and wheelbarrows.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "A vertical shaft with the remains of a winch.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "A propped-up ceiling that creaks.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "A miners' shelter.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "A caved-in gallery.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-83",
              "texto": "A lair: something lives here.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "84-89",
              "texto": "There is a danger.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "90-91",
              "texto": "There is a trap.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_trampa"
                }
              ]
            },
            {
              "rango": "92-96",
              "texto": "There is an object.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "One wall sounds hollow: there is a hidden passage.",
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
              "texto": "Cold stone and dust, nothing that stands out.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "Niches in the walls.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "A sarcophagus or a main tomb.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "An ossuary.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "An altar or a chapel.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "Funerary statues or carvings.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "A desecrated tomb.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-83",
              "texto": "A lair: something lives here.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "84-85",
              "texto": "There is a danger.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "86-90",
              "texto": "There is a trap.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_trampa"
                }
              ]
            },
            {
              "rango": "91-96",
              "texto": "There is an object.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "One wall sounds hollow: there is a hidden passage.",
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
              "texto": "Stone walls and remains of their former use, nothing that stands out.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "A guard post.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "A looted storeroom or armory.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "A hall with remains of furniture.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "Banners or shields on the walls.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "A row of cells.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "A breach in the wall.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-84",
              "texto": "A lair: something lives here.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "85-88",
              "texto": "There is a danger.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "89-91",
              "texto": "There is a trap.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_trampa"
                }
              ]
            },
            {
              "rango": "92-96",
              "texto": "There is an object.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "One wall sounds hollow: there is a hidden passage.",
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
              "texto": "Damp brick and a smell of rot, nothing that stands out.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "A running canal of filthy water.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "A grating or a sluice gate.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "A nest of vermin.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "Drains pouring down from above.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "Somebody's hideout.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "An old section, from another age.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-87",
              "texto": "A lair: something lives here.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "88-92",
              "texto": "There is a danger.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "93-94",
              "texto": "There is a trap.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_trampa"
                }
              ]
            },
            {
              "rango": "95-96",
              "texto": "There is an object.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "One wall sounds hollow: there is a hidden passage.",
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
              "texto": "Dressed stone, tilted and covered in earth, nothing that stands out.",
              "datos": {}
            },
            {
              "rango": "51-55",
              "texto": "A broken spiral staircase.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "56-60",
              "texto": "A library or a study.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "61-65",
              "texto": "A strange circle or instrument.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "66-70",
              "texto": "Windows choked with earth.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "71-75",
              "texto": "A flooded floor.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "76-80",
              "texto": "A room that someone once lived in.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_como"
                }
              ]
            },
            {
              "rango": "81-83",
              "texto": "A lair: something lives here.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_guarida"
                }
              ]
            },
            {
              "rango": "84-86",
              "texto": "There is a danger.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_peligro"
                }
              ]
            },
            {
              "rango": "87-91",
              "texto": "There is a trap.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_trampa"
                }
              ]
            },
            {
              "rango": "92-96",
              "texto": "There is an object.",
              "datos": {},
              "luego": [
                {
                  "llamar": "xp_pal_objeto"
                }
              ]
            },
            {
              "rango": "97-100",
              "texto": "One wall sounds hollow: there is a hidden passage.",
              "datos": {
                "secreta": true
              }
            }
          ]
        }
      }
    },
    "xp_clima": {
      "nombre": "Weather of the day",
      "tipo": "cruzada",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploration · Travel",
      "sinonimos": [
        "weather",
        "climate",
        "weather of the day"
      ],
      "nota": "The project's own table (it doesn't come from any book). According to the season (option “Season of the year”) and the zone, which comes from the terrain where you are: Temperate (grassland, forest, hills or no terrain), Dry (desert), Cold (arctic, mountains) and Humid (swamp, coast, sea).",
      "ejes": [
        {
          "id": "estacion",
          "texto": "Season",
          "de": "opciones.ex_estacion",
          "defecto": "verano",
          "valores": [
            {
              "id": "verano",
              "texto": "Summer",
              "sinonimos": [
                "summer"
              ]
            },
            {
              "id": "otono",
              "texto": "Autumn",
              "sinonimos": [
                "autumn",
                "fall"
              ]
            },
            {
              "id": "invierno",
              "texto": "Winter",
              "sinonimos": [
                "winter",
                "wintry"
              ]
            },
            {
              "id": "primavera",
              "texto": "Spring",
              "sinonimos": [
                "spring"
              ]
            }
          ]
        },
        {
          "id": "zona",
          "texto": "Zone",
          "de": "terreno == 'desierto' ? 'seca' : (terreno == 'artico' || terreno == 'montanas' ? 'fria' : (terreno == 'pantano' || terreno == 'costa' || terreno == 'mar' ? 'humeda' : 'templada'))",
          "defecto": "templada",
          "valores": [
            {
              "id": "templada",
              "texto": "Temperate",
              "sinonimos": [
                "temperate",
                "grassland",
                "plain",
                "forest",
                "hills"
              ]
            },
            {
              "id": "seca",
              "texto": "Dry",
              "sinonimos": [
                "dry",
                "arid",
                "desert"
              ]
            },
            {
              "id": "fria",
              "texto": "Cold",
              "sinonimos": [
                "cold",
                "arctic",
                "mountain",
                "mountains",
                "snow"
              ]
            },
            {
              "id": "humeda",
              "texto": "Humid",
              "sinonimos": [
                "humid",
                "wet",
                "swamp",
                "coast",
                "sea"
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
                "texto": "Afternoon storm, with thunder and heavy rain"
              },
              {
                "rango": "3-5",
                "texto": "Low clouds and heavy air"
              },
              {
                "rango": "6-9",
                "texto": "Sun with scattered clouds, pleasant"
              },
              {
                "rango": "10-15",
                "texto": "Clear sky and heat"
              },
              {
                "rango": "16-18",
                "texto": "Stifling heat, without a breath of wind"
              },
              {
                "rango": "19-20",
                "texto": "Summer storm, short and violent"
              }
            ]
          },
          "seca": {
            "entradas": [
              {
                "rango": "1",
                "texto": "Sand-laden wind that blots out the sun"
              },
              {
                "rango": "2-4",
                "texto": "Cool morning, scorching noon"
              },
              {
                "rango": "5-12",
                "texto": "Merciless sun, not a cloud in sight"
              },
              {
                "rango": "13-17",
                "texto": "Heat that makes the horizon tremble"
              },
              {
                "rango": "18-19",
                "texto": "Extreme heat: even the shade burns"
              },
              {
                "rango": "20",
                "texto": "A few clouds let fall drops that dry before they touch the ground"
              }
            ]
          },
          "fria": {
            "entradas": [
              {
                "rango": "1-2",
                "texto": "Hail and icy wind"
              },
              {
                "rango": "3-6",
                "texto": "Mist on the heights all morning"
              },
              {
                "rango": "7-12",
                "texto": "Clear and cool, with a strong sun"
              },
              {
                "rango": "13-16",
                "texto": "Clouds climbing the slopes, and drizzle"
              },
              {
                "rango": "17-19",
                "texto": "Steady wind, cold in the shade"
              },
              {
                "rango": "20",
                "texto": "Snowfall out of season"
              }
            ]
          },
          "humeda": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Warm downpour that lasts for hours"
              },
              {
                "rango": "4-8",
                "texto": "Muggy: still air and clouds of mosquitoes"
              },
              {
                "rango": "9-13",
                "texto": "Overcast and humid"
              },
              {
                "rango": "14-17",
                "texto": "Sun between clouds and a breeze off the water"
              },
              {
                "rango": "18-19",
                "texto": "Thick mist at dawn, lifting by mid-morning"
              },
              {
                "rango": "20",
                "texto": "Lightning storm over the water"
              }
            ]
          }
        },
        "otono": {
          "templada": {
            "entradas": [
              {
                "rango": "1-2",
                "texto": "First frost at dawn"
              },
              {
                "rango": "3-6",
                "texto": "Fine drizzle all day long"
              },
              {
                "rango": "7-10",
                "texto": "Grey and windy, with leaves flying"
              },
              {
                "rango": "11-16",
                "texto": "Cool and clear"
              },
              {
                "rango": "17-19",
                "texto": "Misty morning, mild afternoon"
              },
              {
                "rango": "20",
                "texto": "Gale of rain and wind"
              }
            ]
          },
          "seca": {
            "entradas": [
              {
                "rango": "1-2",
                "texto": "Cold wind that raises the dust"
              },
              {
                "rango": "3-8",
                "texto": "Mild days and cold nights"
              },
              {
                "rango": "9-15",
                "texto": "Clear and dry"
              },
              {
                "rango": "16-18",
                "texto": "Late heat at midday"
              },
              {
                "rango": "19",
                "texto": "High clouds that bring no rain"
              },
              {
                "rango": "20",
                "texto": "Brief rain that fills the dry riverbeds"
              }
            ]
          },
          "fria": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Snowfall that covers the passes"
              },
              {
                "rango": "4-7",
                "texto": "Sleet and wind"
              },
              {
                "rango": "8-12",
                "texto": "Low clouds and damp cold"
              },
              {
                "rango": "13-17",
                "texto": "Clear, with a dry cold"
              },
              {
                "rango": "18-19",
                "texto": "Hard frost during the night"
              },
              {
                "rango": "20",
                "texto": "Mild, bright day, out of the ordinary"
              }
            ]
          },
          "humeda": {
            "entradas": [
              {
                "rango": "1-4",
                "texto": "Rain that won't stop"
              },
              {
                "rango": "5-9",
                "texto": "Mist that doesn't lift all day"
              },
              {
                "rango": "10-14",
                "texto": "Leaden sky and wind off the water"
              },
              {
                "rango": "15-18",
                "texto": "Bright spells between showers"
              },
              {
                "rango": "19",
                "texto": "High wind that whips up the water"
              },
              {
                "rango": "20",
                "texto": "Still, golden afternoon"
              }
            ]
          }
        },
        "invierno": {
          "templada": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Heavy snowfall"
              },
              {
                "rango": "4-7",
                "texto": "Frost and clear sky"
              },
              {
                "rango": "8-12",
                "texto": "Grey and cold, no wind"
              },
              {
                "rango": "13-16",
                "texto": "Freezing rain"
              },
              {
                "rango": "17-19",
                "texto": "Cutting wind"
              },
              {
                "rango": "20",
                "texto": "Mild day that melts the frost"
              }
            ]
          },
          "seca": {
            "entradas": [
              {
                "rango": "1-2",
                "texto": "Night frost that coats the stones"
              },
              {
                "rango": "3-8",
                "texto": "Cool days and clear sky"
              },
              {
                "rango": "9-14",
                "texto": "Dry, cold wind"
              },
              {
                "rango": "15-18",
                "texto": "Mild sun at midday, freezing night"
              },
              {
                "rango": "19",
                "texto": "A fine rain, rare in these parts"
              },
              {
                "rango": "20",
                "texto": "Storm of icy dust"
              }
            ]
          },
          "fria": {
            "entradas": [
              {
                "rango": "1-4",
                "texto": "Blizzard: you can't see ten steps ahead"
              },
              {
                "rango": "5-9",
                "texto": "Unending snowfall"
              },
              {
                "rango": "10-14",
                "texto": "Bitter cold and a clear sky"
              },
              {
                "rango": "15-18",
                "texto": "Low clouds and fine snow"
              },
              {
                "rango": "19",
                "texto": "Wind that sweeps the snow off the peaks"
              },
              {
                "rango": "20",
                "texto": "Utter calm and sun on the snow"
              }
            ]
          },
          "humeda": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Freezing rain and wind"
              },
              {
                "rango": "4-8",
                "texto": "Cold, thick fog"
              },
              {
                "rango": "9-13",
                "texto": "Grey and damp: the cold gets into your bones"
              },
              {
                "rango": "14-17",
                "texto": "Sleet"
              },
              {
                "rango": "18-19",
                "texto": "Gale blowing in off the water"
              },
              {
                "rango": "20",
                "texto": "Clear morning, with frost on the ground"
              }
            ]
          }
        },
        "primavera": {
          "templada": {
            "entradas": [
              {
                "rango": "1-2",
                "texto": "Late frost"
              },
              {
                "rango": "3-6",
                "texto": "Showers that come and go"
              },
              {
                "rango": "7-11",
                "texto": "Mild, with clouds"
              },
              {
                "rango": "12-17",
                "texto": "Sun and fresh air"
              },
              {
                "rango": "18-19",
                "texto": "Strong, shifting wind"
              },
              {
                "rango": "20",
                "texto": "Storm with hail"
              }
            ]
          },
          "seca": {
            "entradas": [
              {
                "rango": "1",
                "texto": "A rain that makes the sand bloom"
              },
              {
                "rango": "2-5",
                "texto": "Wind and dust"
              },
              {
                "rango": "6-13",
                "texto": "Mild and clear"
              },
              {
                "rango": "14-18",
                "texto": "Heat beginning to bite"
              },
              {
                "rango": "19",
                "texto": "Cold night and hot day"
              },
              {
                "rango": "20",
                "texto": "Dust devils on the horizon"
              }
            ]
          },
          "fria": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Late snowfall"
              },
              {
                "rango": "4-8",
                "texto": "Thaw: mud and swollen streams"
              },
              {
                "rango": "9-13",
                "texto": "Cold in the morning, sun in the afternoon"
              },
              {
                "rango": "14-17",
                "texto": "Clouds and drizzle"
              },
              {
                "rango": "18-19",
                "texto": "Wind that scours the peaks"
              },
              {
                "rango": "20",
                "texto": "Sudden heat that loosens the snow"
              }
            ]
          },
          "humeda": {
            "entradas": [
              {
                "rango": "1-3",
                "texto": "Heavy rains: the water is rising"
              },
              {
                "rango": "4-8",
                "texto": "Drizzle and clouds"
              },
              {
                "rango": "9-13",
                "texto": "Mild and humid"
              },
              {
                "rango": "14-17",
                "texto": "Sun with a breeze"
              },
              {
                "rango": "18-19",
                "texto": "Misty morning"
              },
              {
                "rango": "20",
                "texto": "Storm with sudden gusts"
              }
            ]
          }
        }
      }
    },
    "xp_asentamiento": {
      "nombre": "Unmarked settlement",
      "tipo": "simple",
      "dado": "d10",
      "grupo": "Exploration · Travel",
      "procedimiento": "exp_asentamiento",
      "sinonimos": [
        "settlement",
        "unmarked settlement",
        "uncharted settlement"
      ],
      "nota": "The project's own table (it doesn't come from any book): which settlement you find that isn't on the map. The “tamano” value goes to the sheet (so “Introduce the settlement” doesn't ask for it).",
      "entradas": [
        {
          "rango": "1",
          "texto": "A hermitage with a shelter for travelers",
          "datos": {
            "tamano": "asentamiento"
          }
        },
        {
          "rango": "2",
          "texto": "A staging post on the road, with fresh horses and an inn",
          "datos": {
            "tamano": "asentamiento"
          }
        },
        {
          "rango": "3",
          "texto": "A camp of shepherds or nomads, passing through the area",
          "datos": {
            "tamano": "asentamiento"
          }
        },
        {
          "rango": "4",
          "texto": "A traveling fair, with merchants gathered for a few days",
          "datos": {
            "tamano": "asentamiento"
          }
        },
        {
          "rango": "5",
          "texto": "A handful of farms around a mill",
          "datos": {
            "tamano": "aldea"
          }
        },
        {
          "rango": "6",
          "texto": "A mining colony or a quarry, with its huts",
          "datos": {
            "tamano": "aldea"
          }
        },
        {
          "rango": "7",
          "texto": "A hidden village, of people who don't want to be found",
          "datos": {
            "tamano": "aldea"
          }
        },
        {
          "rango": "8",
          "texto": "A walled monastery, with its lands and its serfs",
          "datos": {
            "tamano": "aldea"
          }
        },
        {
          "rango": "9",
          "texto": "A half-empty town: most people left not long ago",
          "datos": {
            "tamano": "pueblo"
          }
        },
        {
          "rango": "10",
          "texto": "A fortified border town",
          "datos": {
            "tamano": "pueblo"
          }
        }
      ]
    },
    "xp_taberna_primera": {
      "nombre": "Tavern name · first part",
      "tipo": "simple",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploration · Settlement",
      "procedimiento": "exp_taberna_nombre",
      "sinonimos": [
        "tavern name",
        "name of the tavern",
        "inn name",
        "name of the inn"
      ],
      "nota": "The project's own table (it doesn't come from any book). It is combined with the second part according to its kind: adjective (“The One-Eyed Hare”), “and” (“The Drum and Hare”), possessive (“The Hare's Den”) or ending (“The Hare with No Master”). Asked for by name, it gives the full name.",
      "entradas": [
        {
          "rango": "1",
          "texto": "One-Eyed",
          "datos": {
            "modo": "adj",
            "m": "One-Eyed",
            "f": "One-Eyed"
          }
        },
        {
          "rango": "2",
          "texto": "The Quill and",
          "datos": {
            "modo": "y",
            "pref": "The Quill and"
          }
        },
        {
          "rango": "3",
          "texto": "Drunken",
          "datos": {
            "modo": "adj",
            "m": "Drunken",
            "f": "Drunken"
          }
        },
        {
          "rango": "4",
          "texto": "'s Corner",
          "datos": {
            "modo": "de",
            "pref": "'s Corner"
          }
        },
        {
          "rango": "5",
          "texto": "Sleeping",
          "datos": {
            "modo": "adj",
            "m": "Sleeping",
            "f": "Sleeping"
          }
        },
        {
          "rango": "6",
          "texto": "Smiling",
          "datos": {
            "modo": "adj",
            "m": "Smiling",
            "f": "Smiling"
          }
        },
        {
          "rango": "7",
          "texto": "The Ferryman and",
          "datos": {
            "modo": "y",
            "pref": "The Ferryman and"
          }
        },
        {
          "rango": "8",
          "texto": "Crooked",
          "datos": {
            "modo": "adj",
            "m": "Crooked",
            "f": "Crooked"
          }
        },
        {
          "rango": "9",
          "texto": "with No Master",
          "datos": {
            "modo": "final",
            "pref": "with No Master"
          }
        },
        {
          "rango": "10",
          "texto": "Red",
          "datos": {
            "modo": "adj",
            "m": "Red",
            "f": "Red"
          }
        },
        {
          "rango": "11",
          "texto": "'s Paw",
          "datos": {
            "modo": "de",
            "pref": "'s Paw"
          }
        },
        {
          "rango": "12",
          "texto": "Limping",
          "datos": {
            "modo": "adj",
            "m": "Limping",
            "f": "Limping"
          }
        },
        {
          "rango": "13",
          "texto": "The Coin and",
          "datos": {
            "modo": "y",
            "pref": "The Coin and"
          }
        },
        {
          "rango": "14",
          "texto": "Hungry",
          "datos": {
            "modo": "adj",
            "m": "Hungry",
            "f": "Hungry"
          }
        },
        {
          "rango": "15",
          "texto": "Old",
          "datos": {
            "modo": "adj",
            "m": "Old",
            "f": "Old"
          }
        },
        {
          "rango": "16",
          "texto": "'s Den",
          "datos": {
            "modo": "de",
            "pref": "'s Den"
          }
        },
        {
          "rango": "17",
          "texto": "Silver",
          "datos": {
            "modo": "adj",
            "m": "Silver",
            "f": "Silver"
          }
        },
        {
          "rango": "18",
          "texto": "The Drum and",
          "datos": {
            "modo": "y",
            "pref": "The Drum and"
          }
        },
        {
          "rango": "19",
          "texto": "Lost",
          "datos": {
            "modo": "adj",
            "m": "Lost",
            "f": "Lost"
          }
        },
        {
          "rango": "20",
          "texto": "at Midnight",
          "datos": {
            "modo": "final",
            "pref": "at Midnight"
          }
        }
      ]
    },
    "xp_taberna_segunda": {
      "nombre": "Tavern name · second part",
      "tipo": "simple",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploration · Settlement",
      "sinonimos": [],
      "nota": "The project's own table (it doesn't come from any book). The gender (m / f) isn't used in English: it stays so that both languages share the same structure.",
      "entradas": [
        {
          "rango": "1",
          "texto": "Tankard",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "2",
          "texto": "Rooster",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "3",
          "texto": "Cauldron",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "4",
          "texto": "Raven",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "5",
          "texto": "Horseshoe",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "6",
          "texto": "Barrel",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "7",
          "texto": "Hare",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "8",
          "texto": "Lamp",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "9",
          "texto": "Goat",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "10",
          "texto": "Lantern",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "11",
          "texto": "Boar",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "12",
          "texto": "Bell",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "13",
          "texto": "Badger",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "14",
          "texto": "Owl",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "15",
          "texto": "Beggar",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "16",
          "texto": "Crown",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "17",
          "texto": "Goose",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "18",
          "texto": "Pipe",
          "datos": {
            "g": "f"
          }
        },
        {
          "rango": "19",
          "texto": "Wolf",
          "datos": {
            "g": "m"
          }
        },
        {
          "rango": "20",
          "texto": "Wheel",
          "datos": {
            "g": "f"
          }
        }
      ]
    },
    "ex_mar": {
      "nombre": "Exploring the sea",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "Exploration · Wilderness",
      "sinonimos": [
        "explore the sea",
        "sea table"
      ],
      "nota": "The project's own table: what is found when crossing a sea hex (~8 km). Used by “Explore” (and “Enter the hex”) when the terrain is Sea. 90% of the time there is nothing (more than on land, where it is ~60%); high numbers give something to write down or an incident.",
      "entradas": [
        {
          "rango": "1-90",
          "texto": "Open sea, nothing in sight",
          "datos": {}
        },
        {
          "rango": "91-92",
          "texto": "An islet or a large rock breaking the surface (good for landing or taking shelter)",
          "datos": {
            "rasgo": true,
            "corto": "Islet"
          }
        },
        {
          "rango": "93-94",
          "texto": "A reef or a shoal (a danger to the hull: go around it or pass with care)",
          "datos": {
            "rasgo": true,
            "corto": "Reef"
          }
        },
        {
          "rango": "95",
          "texto": "Remains of a shipwreck (floating or run aground)",
          "datos": {
            "rasgo": true,
            "corto": "Shipwreck"
          }
        },
        {
          "rango": "96-97",
          "texto": "Another ship in sight (fishing boat, merchant, warship or pirate: ask the oracle)",
          "datos": {}
        },
        {
          "rango": "98",
          "texto": "Something changes at sea: a fog bank, a strong current, a whirlpool or strange waters",
          "datos": {}
        },
        {
          "rango": "99",
          "texto": "A structure or something curious: a lighthouse, sunken ruins, an old buoy or marker",
          "relanzar_si": "!opciones.xp_interes",
          "datos": {
            "rasgo": true,
            "corto": "Structure at sea"
          }
        },
        {
          "rango": "100",
          "texto": "Lair or territory of a sea creature",
          "relanzar_si": "!opciones.xp_guaridas",
          "datos": {
            "rasgo": true,
            "corto": "Lair"
          }
        }
      ]
    },
    "as_tam_azar": {
      "nombre": "Size of a random settlement",
      "tipo": "simple",
      "dado": "d100",
      "respuesta": true,
      "grupo": "Exploration · City",
      "sinonimos": [
        "settlement size",
        "random size"
      ],
      "nota": "The project's own table: shares chosen by the player (camp 10%, village 15%, town 30%, city 40%, metropolis 5%). It is a draft: replace it with your own if you want other shares.",
      "entradas": [
        {
          "rango": "1-10",
          "id": "asentamiento",
          "texto": "Camp",
          "datos": {}
        },
        {
          "rango": "11-25",
          "id": "aldea",
          "texto": "Village",
          "datos": {}
        },
        {
          "rango": "26-55",
          "id": "pueblo",
          "texto": "Town",
          "datos": {}
        },
        {
          "rango": "56-95",
          "id": "ciudad",
          "texto": "City",
          "datos": {}
        },
        {
          "rango": "96-100",
          "id": "metropolis",
          "texto": "Metropolis",
          "datos": {}
        }
      ]
    },
    "loc_buscar": {
      "nombre": "Looking for a place in a settlement",
      "tipo": "cruzada",
      "dado": "d20",
      "respuesta": true,
      "grupo": "Exploration · City",
      "sinonimos": [
        "find a place",
        "search for a place"
      ],
      "nota": "Our own variant. Roll 1d20: if it equals or beats the difficulty of the row (which depends on the size of the settlement), the place exists and you find it.",
      "detalle": "difficulty {celda[0]}",
      "ejes": [
        {
          "id": "lugar",
          "texto": "Place",
          "valores": [
            {
              "id": "posada",
              "texto": "Inn / Tavern",
              "sinonimos": [
                "inn",
                "tavern",
                "hostel",
                "pub",
                "alehouse"
              ]
            },
            {
              "id": "monturas",
              "texto": "Animals and Mounts",
              "sinonimos": [
                "mounts",
                "mount",
                "horses",
                "horse",
                "stable",
                "stables",
                "mules",
                "mule",
                "pack animals"
              ]
            },
            {
              "id": "biblioteca",
              "texto": "Library (Books and Maps)",
              "sinonimos": [
                "library",
                "bookshop",
                "books",
                "maps"
              ]
            },
            {
              "id": "comerciante",
              "texto": "Trader",
              "sinonimos": [
                "merchant",
                "trader",
                "shop",
                "store",
                "vendor",
                "market"
              ]
            },
            {
              "id": "banco",
              "texto": "Bank",
              "sinonimos": [
                "bank",
                "moneylender",
                "banker"
              ]
            },
            {
              "id": "templo",
              "texto": "Temple (rituals, baptisms, weddings, etc.)",
              "sinonimos": [
                "temple",
                "church",
                "priest",
                "cleric",
                "shrine"
              ]
            },
            {
              "id": "necromancia",
              "texto": "Necromancy / Resurrection",
              "sinonimos": [
                "necromancer",
                "necromancy",
                "resurrection"
              ]
            },
            {
              "id": "mensajeria",
              "texto": "Courier office",
              "sinonimos": [
                "courier",
                "couriers",
                "messenger",
                "messengers",
                "post office"
              ]
            },
            {
              "id": "burdel",
              "texto": "Brothel / Gambling House",
              "sinonimos": [
                "brothel",
                "gambling den",
                "gambling house",
                "casino",
                "gambling"
              ]
            },
            {
              "id": "curandero",
              "texto": "Healer",
              "sinonimos": [
                "healer",
                "doctor",
                "physician",
                "apothecary"
              ]
            },
            {
              "id": "universidad",
              "texto": "University",
              "sinonimos": [
                "university",
                "academy",
                "school of magic"
              ]
            },
            {
              "id": "mercenarios",
              "texto": "Mercenaries",
              "sinonimos": [
                "mercenaries",
                "mercenary",
                "soldiers of fortune",
                "mercenary company",
                "sellswords"
              ]
            }
          ]
        },
        {
          "id": "tamano",
          "texto": "Size",
          "de": "tamano",
          "valores": [
            {
              "id": "asentamiento",
              "texto": "Camp",
              "sinonimos": [
                "camp"
              ]
            },
            {
              "id": "aldea",
              "texto": "Village",
              "sinonimos": [
                "village",
                "hamlet"
              ]
            },
            {
              "id": "pueblo",
              "texto": "Town",
              "sinonimos": [
                "town"
              ]
            },
            {
              "id": "ciudad",
              "texto": "City",
              "sinonimos": [
                "city"
              ]
            },
            {
              "id": "metropolis",
              "texto": "Metropolis",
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
          "texto": "You find it",
          "si": "tirada >= celda[0]"
        },
        {
          "id": "no",
          "texto": "You don't find it"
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
      "nombre": "Random point of interest in a settlement",
      "tipo": "cruzada",
      "dado": "d100",
      "respuesta": true,
      "grupo": "Exploration · City",
      "sinonimos": [
        "random point of interest",
        "random location",
        "random place",
        "place at random"
      ],
      "nota": "Our own variant. According to the size of the settlement, a d100 says which place you come across.",
      "ejes": [
        {
          "id": "tamano",
          "texto": "Size",
          "de": "tamano",
          "valores": [
            {
              "id": "asentamiento",
              "texto": "Camp",
              "sinonimos": [
                "camp"
              ]
            },
            {
              "id": "aldea",
              "texto": "Village",
              "sinonimos": [
                "village",
                "hamlet"
              ]
            },
            {
              "id": "pueblo",
              "texto": "Town",
              "sinonimos": [
                "town"
              ]
            },
            {
              "id": "ciudad",
              "texto": "City",
              "sinonimos": [
                "city"
              ]
            },
            {
              "id": "metropolis",
              "texto": "Metropolis",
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
          "texto": "Inn / Tavern",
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
          "texto": "Animals and Mounts",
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
          "texto": "Library (Books and Maps)",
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
          "texto": "Trader",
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
          "texto": "Bank",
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
          "texto": "Temple (rituals, baptisms, weddings, etc.)",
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
          "texto": "Necromancy / Resurrection",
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
          "texto": "Courier office",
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
          "texto": "Brothel / Gambling House",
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
          "texto": "Healer",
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
          "texto": "University",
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
          "texto": "Mercenaries",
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
      "nombre": "Who is in the room",
      "tipo": "cruzada",
      "dado": "d6",
      "respuesta": true,
      "grupo": "Exploration · City",
      "sinonimos": [
        "who is there"
      ],
      "nota": "The project's own table. Used by the interior plan of a point of interest when each room is revealed. The entrance room is the busiest (as if adding 2 to the die).",
      "ejes": [
        {
          "id": "sala",
          "texto": "Room",
          "valores": [
            {
              "id": "entrada",
              "texto": "The entrance room"
            },
            {
              "id": "otra",
              "texto": "Another one"
            }
          ]
        }
      ],
      "resultados": [
        {
          "id": "nadie",
          "texto": "Nobody is here",
          "rangos": {
            "otra": "1-2"
          }
        },
        {
          "id": "alguien",
          "texto": "Someone is here",
          "rangos": {
            "entrada": "1-3",
            "otra": "3-5"
          }
        },
        {
          "id": "varias",
          "texto": "Several people are here",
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
      "nombre": "What a hamlet is like (words)",
      "descripcion": "What they do (NPC) + Aspect (Basic). Chained by the Hamlet in “Terrain of the hex”.",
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
      "nombre": "What a place of interest is like (words)",
      "descripcion": "Two words from Places (Words by topic): what it is and what it is like is up to you. Chained by the Place of interest in “Terrain of the hex”; also by “🔎 What it is like” and the map.",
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
      "nombre": "Dungeon trap (words)",
      "descripcion": "Two words from Traps (Words by topic). Describes what happens, without damage or rolls: your game deals with that.",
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
      "nombre": "Dungeon danger (words)",
      "descripcion": "Two words from Dungeons (Words by topic). No damage or rolls: your game deals with that.",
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
      "nombre": "Something that catches your eye in the dungeon (words)",
      "descripcion": "Two words from Dungeons (Words by topic).",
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
      "nombre": "An object in the dungeon (words)",
      "descripcion": "One word from Objects (Words by topic) + Aspect (Basic).",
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
      "nombre": "Someone or something in the dungeon (words)",
      "descripcion": "Action + Theme (Basic): what it does or what it is after.",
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
      "nombre": "What a dungeon feature is like (words)",
      "descripcion": "Aspect + Mood (Basic). Chained by the features typical of each type in “Room contents”.",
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
      "nombre": "A lair in the dungeon (words)",
      "descripcion": "Action + Theme (Basic): what the thing living here does or is after.",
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
      "nombre": "What the hex feature is like",
      "tipo_interpretacion": "lugar",
      "descripcion": "What the feature of the hex is like (river, lake, ravine, place of interest, grove, glade, cleared land or crags), in words, and saves it in its “What it is like” field: Aspect + Mood from Basic; for a place of interest, two words from Places (Words by topic). With auto = true (used by “Enter the hex”) it only does so if it has none yet, and says nothing if the feature has no description; otherwise it rolls again, and if there already was a description it asks before replacing it.",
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
                          "texto": "Yes, roll and replace it"
                        },
                        {
                          "id": "no",
                          "texto": "No, leave the one it has"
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
      "nombre": "Entrance of a dungeon on the map",
      "descripcion": "Used by the map generator to draw the first area (corridor, room, door…) of each dungeon, just like “Add dungeon”. The number of rooms isn't rolled here but with the first roll inside or on “Generate” (see mz_limite).",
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
      "nombre": "Change dungeon",
      "descripcion": "Replaces the dungeon of the hex (entrada.mazmorra) with a new one: asks for confirmation, crosses out the old one and builds another with “New dungeon”.",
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
                  "texto": "No, leave it"
                },
                {
                  "id": "si",
                  "texto": "Yes, replace it"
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
      "nombre": "Dungeon of a map hex",
      "descripcion": "Used by the map generator: type (name and “Dungeon type” field) and size of a dungeon. The entrance, the rooms and the plan are built when you go in, with the dungeon rolls.",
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
            "notas": "'Dungeon: ' + minuscula(ti.texto) + '. ' + t.texto",
            "mz_tipo": "ti.datos.id"
          }
        }
      ]
    },
    "mt_interiores": {
      "nombre": "What it is like inside",
      "descripcion": "Two words for what a home or a shop is like inside (Places table, from Words by topic), to interpret together.",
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
      "nombre": "Syllable of a name, with a vowel if it needs one",
      "descripcion": "Used by random names (NPC, settlement) built from the syllables of the Name syllables table (NPC pack). A syllable without a vowel (Pr, Kr, Th, Z…) followed by a consonant is given a random vowel: after the first letter (Pr → Par, Per…), or at the end if it is a single letter or ends in h (Z → Za, Th → Tha). At the end of the name they change if they come after a consonant (Ahg + z → Ahgza) or if they are two letters without an h (Ee + kr → Eekar); after a vowel they stay (Leeth, Ash). Receives s (the syllable, in lower case), antes and despues (the neighboring letter, or '').",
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
      "nombre": "Main feature of a map hex",
      "descripcion": "Used by the map generator: rolls on “Terrain of the hex” (Exploration) for the terrain of the hex and returns whether there is something notable.",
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
      "nombre": "Detail of a feature of a map hex",
      "descripcion": "Used by “Fill in this hex” when the hex already has a feature (settlement, river, lake…): what it is like, in words. Settlement: What they do (NPC) + Aspect; place of interest: what kind it is (Exploration) and its words; the rest: Aspect + Mood (Basic). Receives entrada.tipo.",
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
      "nombre": "Detail of a river on the map",
      "descripcion": "Used by the map generator (full level): what each river is like, in words (Aspect + Mood from Basic).",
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
      "nombre": "Size of the settlement",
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
                  "texto": "Camp"
                },
                {
                  "id": "aldea",
                  "texto": "Village"
                },
                {
                  "id": "pueblo",
                  "texto": "Town"
                },
                {
                  "id": "ciudad",
                  "texto": "City"
                },
                {
                  "id": "metropolis",
                  "texto": "Metropolis"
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
      "nombre": "Random settlement name",
      "descripcion": "Puts a name together from 2 or 3 syllables of the Name syllables table (NPC pack); it skips syllables of more than 4 letters and those that would leave 4 consonants in a row; syllables without a vowel are given one when needed (see “Syllable of a name, with a vowel if it needs one”); with a single syllable, or if it ends up without a vowel, it ends in “ia”. It is a draft: the name can be changed on the sheet.",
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
      "nombre": "Introduce the settlement",
      "descripcion": "Gives a name and a size to a newly discovered settlement (the hex where you are) and rolls two words for what it is like (Aspect + Mood from Basic), which are kept as a note on its sheet. Its points of interest come from its size. With auto = true (used by “Enter the hex”) it does nothing if it has already been introduced.",
      "sinonimos": [
        "introduce settlement",
        "name settlement"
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
              "valor": "vacio(pl.nombre) || contiene(pl.nombre, 'settlement') || minuscula(pl.nombre) == 'camp' || minuscula(pl.nombre) == 'hamlet' || minuscula(pl.nombre) == 'village' || minuscula(pl.nombre) == 'town' || minuscula(pl.nombre) == 'city' || minuscula(pl.nombre) == 'metropolis'"
            },
            {
              "fijar": "tam",
              "valor": "pl.campos.tamano"
            },
            {
              "fijar": "tamtxt",
              "valor": "tam == 'asentamiento' ? 'Camp' : tam == 'aldea' ? 'Village' : tam == 'pueblo' ? 'Town' : tam == 'ciudad' ? 'City' : tam == 'metropolis' ? 'Metropolis' : mayuscula(tam)"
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
                      "texto": "No, leave it"
                    },
                    {
                      "id": "si",
                      "texto": "Yes, a new one"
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
                          "texto": "Yes, replace it"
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
                          "notas": "There used to be another settlement here: {pl.nombre} ({minuscula(tamtxt)}){n == 1 ? '; its point of interest was crossed out' : n > 1 ? '; its ' + n + ' points of interest were crossed out' : ''}.",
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
                          "texto": "🎲 At random"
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
                          "texto": "Camp"
                        },
                        {
                          "id": "aldea",
                          "texto": "Village"
                        },
                        {
                          "id": "pueblo",
                          "texto": "Town"
                        },
                        {
                          "id": "ciudad",
                          "texto": "City"
                        },
                        {
                          "id": "metropolis",
                          "texto": "Metropolis"
                        },
                        {
                          "id": "__azar",
                          "texto": "🎲 At random"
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
                  "valor": "tam == 'asentamiento' ? 'Camp' : tam == 'aldea' ? 'Village' : tam == 'pueblo' ? 'Town' : tam == 'ciudad' ? 'City' : tam == 'metropolis' ? 'Metropolis' : mayuscula(tam)"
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
                  "notas": "What it is like: {d.texto}.",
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
      "nombre": "Make room in the Area Table",
      "descripcion": "Before looking for a point of interest: if the settlement already has as many as its size allows, lets you choose which one to free up (it is crossed out, not deleted). Returns true if you can go on. Receives asent (the name of the settlement).",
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
                  "texto": "Don't free up any"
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
      "nombre": "Look for a place in the settlement",
      "sinonimos": [
        "find a place"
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
                  "texto": "Inn / Tavern"
                },
                {
                  "id": "monturas",
                  "texto": "Animals and Mounts"
                },
                {
                  "id": "biblioteca",
                  "texto": "Library (Books and Maps)"
                },
                {
                  "id": "comerciante",
                  "texto": "Trader"
                },
                {
                  "id": "banco",
                  "texto": "Bank"
                },
                {
                  "id": "templo",
                  "texto": "Temple (rituals, baptisms, weddings, etc.)"
                },
                {
                  "id": "necromancia",
                  "texto": "Necromancy / Resurrection"
                },
                {
                  "id": "mensajeria",
                  "texto": "Courier office"
                },
                {
                  "id": "burdel",
                  "texto": "Brothel / Gambling House"
                },
                {
                  "id": "curandero",
                  "texto": "Healer"
                },
                {
                  "id": "universidad",
                  "texto": "University"
                },
                {
                  "id": "mercenarios",
                  "texto": "Mercenaries"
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
                  "boton_repetir": "Roll other details for the place",
                  "ayuda_repetir": "You have already found it: that stays. The name and the details of the place are rolled again.",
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
                      "notas": "{r.ejes.lugar}. Found in a {minuscula(r.ejes.tamano)}. What it is like: {d.texto}.",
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
      "nombre": "Random point of interest",
      "sinonimos": [
        "random point of interest",
        "random location",
        "random place"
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
                  "notas": "{r.texto}. Found in a {minuscula(r.ejes.tamano)}. What it is like: {d.texto}.",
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
      "nombre": "Name of a place in the settlement",
      "descripcion": "Suggests a name according to the type of place (variables tipo: posada, templo, banco…, and texto: what the type is called). The inn uses “Tavern name”; the rest just carry the type, without what is in parentheses (“Temple”, “Library”), for the player to give it a name of its own. It can be changed before writing it down or on the sheet.",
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
      "nombre": "Does anything happen? (settlement)",
      "tipo_interpretacion": "oraculo",
      "descripcion": "Asks the oracle whether something happens in the settlement (probability from Options or the one you choose) and shows its answer as it is (yes, no, “but” or exceptional). If it is a yes (including “yes, but” and exceptional), it rolls whatever “What is rolled when something happens…” says (by default, a random event with its meaning tables).",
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
      "nombre": "Camp and rest",
      "sinonimos": [
        "camp",
        "make camp"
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
      "nombre": "Explore the wilderness",
      "sinonimos": [
        "explore",
        "exploration",
        "explore terrain"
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
                  "texto": "Arctic"
                },
                {
                  "id": "costa",
                  "texto": "Coast"
                },
                {
                  "id": "desierto",
                  "texto": "Desert"
                },
                {
                  "id": "bosque",
                  "texto": "Forest / jungle"
                },
                {
                  "id": "pradera",
                  "texto": "Grassland / plain"
                },
                {
                  "id": "colinas",
                  "texto": "Hills"
                },
                {
                  "id": "montanas",
                  "texto": "Mountains"
                },
                {
                  "id": "pantano",
                  "texto": "Swamp"
                },
                {
                  "id": "mar",
                  "texto": "Sea"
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
                  "texto": "Continue"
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
                      "pregunta": "Do you find anything on the way? Yes: the village of {nom_aldea}. Do you want to write it down in hex {pl.campos.codigo}?",
                      "aviso": "If you don't write it down, this village doesn't exist in the world: it isn't a note of yours, it is what the hex holds.",
                      "notas": "A small village, unmarked on the map.",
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
                      "notas": "A small village, unmarked on the map.",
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
                      "pregunta": "Do you find anything on the way? Yes: {minuscula(r.datos.corto)}. Do you want to write it down in hex {pl.campos.codigo}?",
                      "aviso": "If you don't write it down, this feature doesn't exist in the world: it isn't a note of yours, it is what the hex holds. Without it, the hex stays unexplored and is rolled again when you come back.",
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
      "nombre": "Enter the hex",
      "descripcion": "When entering a hex: how long it takes to cross and, at the end, Explore (unless entrada.explorar = 'no'), because what it finds may offer to be written down and that offer appears below everything else. Under the result it leaves “Does anything happen?” with the suggested probability (the one for sea or mountains in those hexes), to change if needed and roll.",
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
      "nombre": "Does anything happen? (wilderness)",
      "tipo_interpretacion": "oraculo",
      "descripcion": "Asks the oracle whether something happens (with the probability you chose, or the one “Enter the hex” passes in prob_terreno —the one for sea or mountains in those hexes—, or the one in Options) and shows its answer as it is. If it is a yes (including “yes, but” and exceptional), it rolls whatever “What is rolled when something happens…” says.",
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
      "nombre": "Something happens (just a description)",
      "tipo_interpretacion": "suceso",
      "descripcion": "What happens when “something happens”, in its mild version: a two-word description (Aspect / Mood) to interpret. For a full event (Type, Action and Theme) use “Random event”.",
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
      "nombre": "Weather of the day",
      "sinonimos": [
        "weather of the day"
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
      "nombre": "Travel (a day's journey)",
      "sinonimos": [
        "journey",
        "travel"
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
              "texto": "Encounters on the way ({vuelta} of {n}; on 25 or less something happens)",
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
          "texto": "Rolls for unmarked settlements (result − 1)",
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
              "texto": "Unmarked settlement? (on {pct} or less)",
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
      "nombre": "Unmarked settlement",
      "sinonimos": [
        "settlement"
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
      "nombre": "Tavern name",
      "descripcion": "Builds the name from the two “Tavern name” tables, according to the kind of the first part: “The One-Eyed Hare”, “The Drum and Hare”, “The Hare's Den”, “The Hare with No Master”.",
      "sinonimos": [
        "tavern name"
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
          "valor": "'The '"
        },
        {
          "fijar": "nom",
          "valor": "a.datos.modo == 'adj' ? art + a.datos.m + ' ' + b.texto : (a.datos.modo == 'y' ? a.datos.pref + ' ' + b.texto : (a.datos.modo == 'de' ? art + b.texto + a.datos.pref : art + b.texto + ' ' + a.datos.pref))"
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
      "nombre": "Tavern",
      "descripcion": "Name, who runs it (Create an NPC) and a button to listen for a rumor. If the place is an inn already written down, it fills in its sheet; if not, it offers it to be written down.",
      "sinonimos": [
        "tavern",
        "inn"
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
              "notas": "Tavern. Suggested name: {nom}.",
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
              "notas": "Tavern.",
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
              "texto": "Listen for a rumor",
              "intencion": "ex_rumor",
              "descripcion": "One of the rumors going around here: two words to interpret and, sometimes, something from your game it has to do with."
            }
          ],
          "clave": "'taberna'"
        }
      ]
    },
    "exp_rumor": {
      "nombre": "Rumor",
      "tipo_interpretacion": "rumor",
      "descripcion": "A rumor: a word from “Plot twists” (Words by topic) and one from “Words: Theme”, to interpret. 1 in 10 (d10) has to do with something in your game: an NPC, a place or a thread from your lists (d3 for which, and one at random).",
      "sinonimos": [
        "rumor",
        "rumors",
        "rumour",
        "rumours"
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
          "texto": "Does it have to do with something in your game? (on a 1)"
        },
        {
          "si": "k == 1",
          "entonces": [
            {
              "dado": "d3",
              "guardar": "cual",
              "texto": "1 an NPC, 2 a place, 3 a thread"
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
                  "texto": "Threads"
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
      "nombre": "New dungeon",
      "sinonimos": [
        "dungeon",
        "new dungeon"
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
          "decir": "Number of rooms · {t.datos.salas_dado}+{t.datos.salas_mas}: {n} + {t.datos.salas_mas} → {sal} rooms",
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
          "resumen": "Type: {ti.texto} · Size: {t.texto}",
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
              "notas": "Dungeon: {minuscula(ti.texto)}. {t.texto}",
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
              "notas": "Dungeon: {minuscula(ti.texto)}. {t.texto}",
              "campos": {
                "tipo": "'mazmorra'",
                "mz_tipo": "tmz",
                "dentro": "plugar ? plugar.id : ''"
              },
              "aviso": "If you don't write it down, it doesn't appear on the map (💀) and has no sheet from which to open its plan."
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
      "descripcion": "Type, size (depending on the type) and entrance of a dungeon (Exploration tables); the type is kept on its sheet; it is offered to be written down inside the current place (with entrada.anotar = 'si', it is written down straight away). If there already is a place with that name, the code of the hex is added to it."
    },
    "mz_tipo_actual": {
      "nombre": "Type of the current dungeon",
      "descripcion": "Returns the type of the dungeon where the rolls are placed (the column of the Exploration cross tables: cave, mine…): entrada.mz_tipo if given; otherwise, the “Dungeon type” field on the sheet of the current plan (or, if there is no plan yet, of the last place named). Without a type (dungeons from before, which could say 'neutro', or one not written down): 'fortaleza'. Called by Corridor, Room, Stairs and Behind a door when they aren't given the type (tmz).",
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
      "nombre": "Corridor",
      "sinonimos": [
        "corridor"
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
          "motivo": "{p.datos.escalera ? escalera_no_entra(p.datos.escalera, p.datos.largo || 1, p.datos.por_lado ? p.datos.lado : '') : (estado.mz_salas == 0 ? 'it is not known yet how many rooms it has' : (estado.mz_salas - estado.mz_vistas) + ' rooms left to see') + ' and there is no other unexplored exit'}"
        },
        {
          "si": "p.datos.da",
          "entonces": [
            {
              "dado": "{p.datos.da}",
              "texto": "Measure of the corridor (× {p.datos.medios ? '0.5' : '3'} m)",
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
      "nombre": "Stairs",
      "descripcion": "Stairs that the player found (the ones that come from a roll already say whether they go up or down and are followed on their own): they go up or down according to the sentence (“I go up”, “I go down”); if it doesn't say, it asks. Changes one level on the plan and goes on with “What is behind a door”.",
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
          "valor": "contiene(entrada.texto || '', 'down|descend|below') ? 'baja' : (contiene(entrada.texto || '', 'up|climb|ascend|above') ? 'sube' : '')",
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
                  "texto": "Down"
                },
                {
                  "id": "sube",
                  "texto": "Up"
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
      "nombre": "Door",
      "descripcion": "A door leads straight to what is behind it (there is no table for doors). Kept for older dungeon tables that still name it.",
      "pasos": [
        {
          "llamar": "mz_tras_puerta"
        }
      ]
    },
    "mz_secreta": {
      "nombre": "Secret door",
      "descripcion": "A secret door leads straight to what is behind it (there is no table for secret doors). Kept for older dungeon tables that still name it.",
      "pasos": [
        {
          "llamar": "mz_tras_puerta"
        }
      ]
    },
    "mz_generar": {
      "nombre": "Generate the dungeon",
      "descripcion": "Used by “Generate” on the plan of a dungeon: its size according to its type (how many rooms it has in all; see mz_limite). If the size already came up when it was created (on the plan, from “New dungeon”, or in the notes of its sheet, “Dungeon: type. Size”, like those from the map generator), it uses that one and doesn't roll it again, even if it is no longer in the table for its type; the same goes for the number of rooms, if it came up too (New dungeon). Then the engine builds everything that is missing, hidden, rolling “Behind a door” from each room door and “Corridor” from each corridor (see mapa.mazmorra.generar); it is revealed as you explore.",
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
      "nombre": "Behind a door",
      "descripcion": "Draws the door on the plan and rolls what is on the other side (also for a secret door). If the last thing was stairs, it takes them (they go up or down according to the roll) and rolls what there is when you arrive.",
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
      "nombre": "Room",
      "sinonimos": [
        "room"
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
          "texto": "Measure of the room (× 3 m)",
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
              "texto": "Other measure of the room (× 3 m)",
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
              "texto": "Exits of the room",
              "guardar": "t",
              "repetir_si": "max(1, t - r.datos.resta) <= 1 && (!(estado.mz_salas > 0) || estado.mz_vistas < estado.mz_salas) && plano && plano.otras_salidas == 0",
              "motivo": "{estado.mz_salas == 0 ? 'it is not known yet how many rooms it has' : (estado.mz_salas - estado.mz_vistas) + ' rooms left to see'} and there is no other unexplored exit"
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
      "nombre": "Does anything happen? (dungeon)",
      "tipo_interpretacion": "oraculo",
      "descripcion": "Asks the oracle whether something happens in the dungeon (with the probability from Options, Likely by default) and shows its answer as it is. If it is a yes (including “yes, but” and exceptional), it rolls whatever “What is rolled when something happens…” says.",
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
      "nombre": "Room of an interior plan",
      "descripcion": "Used by the interior plan of a point of interest: when it is generated this runs once per room, and what comes up goes to the journal when you reveal it. Receives habitacion (the name), medidas, entrada (whether it is the entrance room) and the place (ficha_id).",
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
      "nombre": "Room limit of the dungeon",
      "descripcion": "Gives the current dungeon its number of rooms, if it doesn't have one yet (it is never left without a limit). The size comes from the plan, from its sheet (“Dungeon: type. Size”) or from what the sheet said before it was changed; the number is rolled within what that size says. If there is none, or it says “No limit” (older ones): with up to 5 rooms drawn, a size is rolled for its type; with more, the largest; and never fewer than those drawn plus 1d6. Receives `tmz` (the type) and `avisar` (if it already had a limit, it says so). Called by Generate, Room, Corridor, Behind a door and Stairs.",
      "pasos": [
        {
          "si": "plano && (avisar || !(numero(plano.datos.salas) > 0))",
          "entonces": [
            {
              "fijar": "tz",
              "valor": "despues(plano.resumen, 'Size: ')",
              "silencioso": true
            },
            {
              "si": "!coincide(tz, '^.* [(][0-9]+ to [0-9]+ rooms[)]$')",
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
                  "valor": "coincide(tf, '^.* [(][0-9]+ to [0-9]+ rooms[)]$') ? tf : (coincide(ta, '^.* [(][0-9]+ to [0-9]+ rooms[)]$') ? ta : (vacio(tz) ? tf : tz))",
                  "silencioso": true
                }
              ]
            },
            {
              "fijar": "sabe",
              "valor": "coincide(tz, '^.* [(][0-9]+ to [0-9]+ rooms[)]$') ? 1 : 0",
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
                      "decir": "Size of the dungeon → {tz} (already set: not rolled)",
                      "tipo": "mecanico"
                    }
                  ]
                },
                {
                  "decir": "Number of rooms → {estado.mz_salas} rooms (already set: not rolled)",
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
                          "decir": "Size of the dungeon → {tz} (already set: not rolled)",
                          "tipo": "mecanico"
                        }
                      ]
                    },
                    {
                      "fijar": "smin",
                      "valor": "numero(antes(despues(tz, '('), ' to '))",
                      "silencioso": true
                    },
                    {
                      "fijar": "smax",
                      "valor": "numero(antes(despues(despues(tz, '('), ' to '), ' rooms'))",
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
                      "valor": "antes_n > 0 && !coincide(tz, '^no limit$') ? 1 : 0",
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
                          "resumen": "Type: {t.ejes.tipo} · Size: {t.texto}"
                        },
                        {
                          "si": "lt && coincide(tz, '^no limit$')",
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
                      "decir": "Number of rooms → {sal} rooms (already set: not rolled)",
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
                          "decir": "Number of rooms · {t.datos.salas_dado}+{t.datos.salas_mas}: {n} + {t.datos.salas_mas} → {sal} rooms",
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
                          "decir": "Number of rooms · from {smin} to {smax} → {sal} rooms",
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
                          "decir": "{dib} {dib == 1 ? 'room' : 'rooms'} already drawn · 1d6: {m} → the limit is set at {sal} rooms",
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
      "The tunnel winds along for {x1 * 3} m."
    ],
    "xp_mz.pasillo.cueva.5": [
      "The tunnel goes on for {x1 * 3} m and bends to the left."
    ],
    "xp_mz.pasillo.cueva.6": [
      "The tunnel goes on for {x1 * 3} m and bends to the right."
    ],
    "xp_mz.pasillo.cueva.8": [
      "The tunnel goes on for {x1 * 3} m; a crack opens on the left."
    ],
    "xp_mz.pasillo.cueva.9": [
      "The tunnel goes on for {x1 * 3} m; a crack opens on the right."
    ],
    "xp_mz.pasillo.cueva.10": [
      "The tunnel goes on for {x1 * 3} m and splits in two."
    ],
    "xp_mz.pasillo.cueva.13": [
      "The tunnel narrows to {antes(x1 * 0.5, '.')}{par(x1) ? '' : '.5'} m wide: you have to squeeze through sideways."
    ],
    "xp_mz.pasillo.cueva.14": [
      "The tunnel widens to {x1 * 3} m."
    ],
    "xp_mz.pasillo.cueva.15": [
      "A natural shaft: a drop of {x1 * 3} m."
    ],
    "xp_mz.pasillo.cueva.19": [
      "The tunnel goes on for {x1 * 3} m and opens into three ways."
    ],
    "xp_mz.pasillo.cueva.20": [
      "The tunnel winds along for {x1 * 3} m and bends to the left."
    ],
    "xp_mz.pasillo.mina.1-3": [
      "The gallery runs straight for {x1 * 3} m."
    ],
    "xp_mz.pasillo.mina.4": [
      "The gallery runs for {x1 * 3} m to a crossing of four galleries."
    ],
    "xp_mz.pasillo.mina.5": [
      "The gallery runs for {x1 * 3} m and ends in a T."
    ],
    "xp_mz.pasillo.mina.6": [
      "The gallery runs for {x1 * 3} m; a branch leads off to the left."
    ],
    "xp_mz.pasillo.mina.7": [
      "The gallery runs for {x1 * 3} m; a branch leads off to the right."
    ],
    "xp_mz.pasillo.mina.11": [
      "An abandoned shaft with no ladder: a drop of {x1 * 3} m."
    ],
    "xp_mz.pasillo.mina.18": [
      "The gallery narrows to {antes(x1 * 0.5, '.')}{par(x1) ? '' : '.5'} m wide."
    ],
    "xp_mz.pasillo.mina.20": [
      "The gallery runs straight for {x1 * 3} m."
    ],
    "xp_mz.pasillo.cripta.7": [
      "The corridor goes on for {x1 * 3} m."
    ],
    "xp_mz.pasillo.cripta.13": [
      "The corridor goes on for {x1 * 3} m and ends in a T."
    ],
    "xp_mz.pasillo.cripta.14": [
      "The corridor goes on for {x1 * 3} m; another leads off to the left."
    ],
    "xp_mz.pasillo.cripta.15": [
      "The corridor goes on for {x1 * 3} m; another leads off to the right."
    ],
    "xp_mz.pasillo.cripta.17": [
      "The corridor narrows to {antes(x1 * 0.5, '.')}{par(x1) ? '' : '.5'} m wide."
    ],
    "xp_mz.pasillo.fortaleza.1-2": [
      "The corridor runs straight for {x1 * 3} m."
    ],
    "xp_mz.pasillo.fortaleza.11": [
      "The corridor goes on for {x1 * 3} m and ends in a T."
    ],
    "xp_mz.pasillo.fortaleza.12": [
      "The corridor goes on for {x1 * 3} m to a crossing of four ways."
    ],
    "xp_mz.pasillo.fortaleza.18": [
      "The corridor widens to {x1 * 3} m."
    ],
    "xp_mz.pasillo.fortaleza.20": [
      "The floor has given way: a drop of {x1 * 3} m."
    ],
    "xp_mz.pasillo.cloacas.1-3": [
      "The canal goes on for {x1 * 3} m."
    ],
    "xp_mz.pasillo.cloacas.4-5": [
      "The canal goes on for {x1 * 3} m to a crossing of four canals."
    ],
    "xp_mz.pasillo.cloacas.6-7": [
      "The canal goes on for {x1 * 3} m and ends in a T."
    ],
    "xp_mz.pasillo.cloacas.8": [
      "The canal goes on for {x1 * 3} m; another flows in from the left."
    ],
    "xp_mz.pasillo.cloacas.9": [
      "The canal goes on for {x1 * 3} m; another flows in from the right."
    ],
    "xp_mz.pasillo.cloacas.15": [
      "The canal narrows to a pipe {antes(x1 * 0.5, '.')}{par(x1) ? '' : '.5'} m wide."
    ],
    "xp_mz.pasillo.cloacas.16": [
      "The canal widens to {x1 * 3} m."
    ],
    "xp_mz.pasillo.cloacas.17": [
      "A vertical drain: a drop of {x1 * 3} m."
    ],
    "xp_mz.pasillo.torre.7": [
      "The curved corridor goes on for {x1 * 3} m."
    ],
    "xp_mz.pasillo.torre.17": [
      "A sunken floor: a drop of {x1 * 3} m."
    ],
    "xp_mz.pasillo.torre.19": [
      "The corridor narrows to {antes(x1 * 0.5, '.')}{par(x1) ? '' : '.5'} m wide."
    ],
    "xp_mz.pasillo.torre.20": [
      "The corridor goes on for {x1 * 3} m; another leads off to the right."
    ],
    "xp_pal.trampa": [
      "Trap: {a.texto} / {b.texto}."
    ],
    "xp_pal.peligro": [
      "Danger: {a.texto} / {b.texto}."
    ],
    "xp_pal.detalle": [
      "Detail: {a.texto} / {b.texto}."
    ],
    "xp_pal.objeto": [
      "Object: {a.texto} / {b.texto}."
    ],
    "xp_pal.alguien": [
      "Someone or something: {a.texto} / {b.texto}."
    ],
    "xp_pal.como": [
      "What it is like: {a.texto} / {b.texto}."
    ],
    "xp_pal.guarida": [
      "Who lives here: {a.texto} / {b.texto}."
    ],
    "vj.rasgo": [
      "What {pl.nombre} is like: {det}"
    ],
    "vj.rasgo_sin_tabla": [
      "This hex has no feature that is described this way (only river, lake, ravine, place of interest, grove, glade, cleared land and crags)."
    ],
    "vj.rasgo_pisar": [
      "{pl.nombre} already has a description: “{pl.campos.detalle}”. If you roll again, the new one replaces it. Roll anyway?"
    ],
    "vj.rasgo_sin_cambios": [
      "The description of {pl.nombre} stays as it was."
    ],
    "mt.interiores": [
      "{a.texto} / {b.texto}"
    ],
    "loc.tamano_pregunta": [
      "What size is the settlement?"
    ],
    "loc.tipo_pregunta": [
      "What place are you looking for?"
    ],
    "loc.guardar_tamano": [
      "I saved the size in #{nombre} so as not to ask again (it can be changed on its sheet)."
    ],
    "loc.sin_datos": [
      "The size of the settlement or the type of place is missing. Choose them on the chip above or type them (e.g. “I look for an inn in the city”)."
    ],
    "loc.busca_si": [
      "You find what you were looking for: {minuscula(r.ejes.lugar)}."
    ],
    "loc.posada_nombre": [
      "The name is already in the suggestion above (change it if you like). Once written down, it takes up a slot in the Area Table. To build it in full (who runs it, and rumors), press “Tavern” on its sheet afterwards."
    ],
    "loc.busca_no": [
      "You don't find it: {minuscula(r.ejes.lugar)}. That doesn't mean there isn't one: only that you didn't find it."
    ],
    "loc.azar": [
      "You come to a place: {minuscula(r.texto)}."
    ],
    "loc.como_es": [
      "What it is like: {d.texto}."
    ],
    "camp.pregunta": [
      "Is your rest disturbed? (Choose the probability according to how well you picked the spot.)"
    ],
    "camp.molestan": [
      "{r.texto}: something interrupts your rest. Words: “{p.texto}”."
    ],
    "ex.pasa_algo_desc": [
      "Description: {d.texto}."
    ],
    "camp.tranquilo": [
      "{r.texto}."
    ],
    "vj.tiempo": [
      "{pl ? 'You enter ' + pl.nombre + ': c' : 'C'}rossing this hex takes about {terreno == 'mar' ? '3 hours (by boat)' : terreno == 'pradera' || terreno == 'costa' ? '3 hours (easy terrain)' :(terreno == 'montanas' || terreno == 'pantano' ? '12 hours (very difficult terrain)' : '6 hours (difficult terrain)')}."
    ],
    "vj.evento_si": [
      "Does anything happen? {r.texto}."
    ],
    "vj.evento_no": [
      "Does anything happen? {r.texto}."
    ],
    "exp.terreno_pregunta": [
      "What terrain are you crossing?"
    ],
    "exp.sin_terreno": [
      "I don't know what terrain you are in. Choose it on the chip above, type it (“I explore the forest”) or save it on the place (Places → Edit)."
    ],
    "exp.reemplazar_pregunta": [
      "This hex already has a feature: {pl.nombre}. If Explore finds another one, writing it down replaces the current one (its name and its feature). Do you want to roll anyway?"
    ],
    "vj.ya_explorada": [
      "“{pl.nombre}” already has its feature, so it isn't explored again. If you want to look for something else, use “Explore”: it warns you before replacing what is there."
    ],
    "exp.aldea": [
      "You press on (terrain: {minuscula(r.ejes.terreno)}) and come across a small village."
    ],
    "exp.terreno": [
      "You press on (terrain: {minuscula(r.ejes.terreno)}). {r.texto}."
    ],
    "exp.mar": [
      "You sail the sea: {minuscula(r.texto)}."
    ],
    "exp.clima": [
      "Today's weather: {minuscula(r.texto)}."
    ],
    "viaje.inicio": [
      "You travel{entrada.lugar ? ' towards ' + entrada.lugar : ''}: a day on the road ({n} encounter rolls)."
    ],
    "viaje.encuentro": [
      "Something happens on the way:"
    ],
    "viaje.asentamiento": [
      "You find a settlement that isn't on the map: {minuscula(a.texto)}."
    ],
    "viaje.fin": [
      "Weather of the day: {minuscula(clima.texto)}."
    ],
    "asent.resumen": [
      "{a.texto}."
    ],
    "taberna.nombre": [
      "The tavern is called “{nom}”."
    ],
    "taberna.completada": [
      "I wrote it down on the sheet of {plugar.nombre} (if you like the suggested name, change it there)."
    ],
    "taberna.tabernero": [
      "It is run by:"
    ],
    "rumor.lista_vacia": [
      "It was meant to have to do with something in your game, but that list is empty."
    ],
    "rumor.conocido": [
      "It has to do with {quien.nombre}."
    ],
    "rumor.palabras": [
      "Rumor: “{g.texto}” + “{t.texto}”."
    ],
    "mz.confirmar_cambio": [
      "Careful: {pv.nombre} gets crossed out (✓) in your list, as history, and a new dungeon is built in its place (with its own plan). Replace it?"
    ],
    "mz.no_cambiada": [
      "No changes: the dungeon stays as it was."
    ],
    "mz.nueva": [
      "{ti.texto}, {minuscula(t.texto)}."
    ],
    "mz.limite": [
      "With this room you go past the dungeon's total: treat any exits still unexplored as closed."
    ],
    "mz.pasillo": [
      "{p.texto}"
    ],
    "mz.sala": [
      "{mayuscula(r.datos.forma == 'cuadrada' || r.datos.forma == 'cuadrado' ? 'square' : r.datos.forma == 'octogonal' ? 'octagonal' : r.datos.forma)} {minuscula(r.datos.nombre || 'Room')}, {r.datos.lados == 2 ? x1 * 3 + ' m by ' + x2 * 3 + ' m' : x1 * 3 + ' m ' + r.datos.unidad}{n > 0 ? '; it has ' + n + ' exit' + (n == 1 ? '' : 's') : ''}."
    ],
    "mz.sala_contenido": [
      "Room contents: {c.texto}"
    ],
    "mz.pasillo_contenido": [
      "Corridor contents: {c.texto}"
    ],
    "mz.escaleras_sentido": [
      "Do you go up or down?"
    ],
    "mz.escaleras": [
      "You go {sentido == 'sube' ? 'up' : 'down'} one level."
    ],
    "as.sin_lugar": [
      "I don't know which hex you are in. Move to the settlement's hex on the map (📍 Move here) or name it with # and try again."
    ],
    "as.pregunta_nombre": [
      "What is the settlement called? Type the name; if you leave it empty or choose “At random”, one is put together from random syllables."
    ],
    "as.pregunta_tamano": [
      "What size is it? Choose it yourself or leave it to chance."
    ],
    "as.nombre_repetido": [
      "There is already a place with that name: I'm adding the code of the hex to tell them apart."
    ],
    "as.presentado": [
      "{pl.nombre}: {tamtxt}, with room for {cap ? cap.max : '?'} points of interest ({cap ? cap.usados : 0} written down). What it is like: {d.texto}."
    ],
    "as.ya": [
      "{pl.nombre} has already been introduced: {tamtxt}, {cap ? cap.usados + ' of ' + cap.max + ' points of interest written down' : 'no limit on points of interest'}."
    ],
    "as.pregunta_reemplazar": [
      "Do you want to replace it with a new settlement (another name and size)?"
    ],
    "as.confirmar_reemplazo": [
      "Careful: {pl.nombre} would be deleted and a new one takes its place.{!cap || cantidad(cap.ocupados) == 0 ? '' : cantidad(cap.ocupados) == 1 ? ' Its point of interest gets crossed out (✓) in your list, as history.' : ' Its ' + cantidad(cap.ocupados) + ' points of interest get crossed out (✓) in your list, as history.'} Replace it?"
    ],
    "as.reemplazado": [
      "{pl.nombre} is gone: now define the new settlement."
    ],
    "as.no_reemplazado": [
      "Nothing was changed."
    ],
    "as.siguiente": [
      "Now you can look for its places: “Find a place” (something specific) or “Random place”."
    ],
    "as.llena": [
      "The Area Table of {pl.nombre} is full ({cap.usados} of {cap.max} points of interest). To add another one you have to free up a slot."
    ],
    "as.pregunta_liberar": [
      "Which point of interest do you free up to make room? (It stays crossed out in your list as history; it isn't deleted.)"
    ],
    "as.liberado": [
      "{el.nombre} is freed up: it no longer takes up a slot in the Area Table."
    ],
    "as.no_libera": [
      "Nothing was freed up: no search is made. You can cross out (✓) a place by hand in the panel and try again."
    ],
    "as.anotar": [
      "The type of place stands in for the name: give it one of its own in the suggestion above (or later, on its sheet). Once written down, it takes up a slot in the Area Table."
    ],
    "as.evento_si": [
      "Does anything happen? {r.texto}."
    ],
    "as.evento_no": [
      "Does anything happen? {r.texto}."
    ],
    "int.habitacion": [
      "{entrada.habitacion} ({entrada.medidas})."
    ],
    "int.quien_nadie": [
      "Nobody is here."
    ],
    "int.quien_alguien": [
      "Someone is here:"
    ],
    "int.quien_varias": [
      "Several people are here. The one who comes up to you (or who is in charge):"
    ],
    "vj.aviso_probabilidad": [
      "The probability already chosen is the suggested one, but some things may change it: the context, whether the area is dangerous or inhabited, whether you travel stealthily or noisily, the time of day, etc."
    ],
    "mz.aviso_probabilidad": [
      "The probability already chosen is the suggested one, but some things may change it: the context, whether you know the dungeon to be inhabited or abandoned, whether you made noise, whether the alarm was raised, how long you stay, etc."
    ]
  },
  "estado": {
    "valores": {
      "mz_salas": {
        "texto": "Dungeon rooms",
        "descripcion": "How many rooms the dungeon you are in has. Each dungeon has its limit: it comes up when it is created or, if not, with the first roll inside (“—” = not rolled yet).",
        "inicial": 0,
        "min": 1,
        "max": 999,
        "plegado": true,
        "mazmorra": "salas"
      },
      "mz_vistas": {
        "texto": "Rooms seen",
        "descripcion": "How many rooms you have been through in the dungeon you are in (each “Room” adds one). When you go past the total, it tells you there are no more.",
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
        "ayuda": "Everything you know about the world: map hexes, points of interest (a tavern inside a town, a dungeon room you want to remember) and dungeons. Tap a name to open its sheet and fill in details. The **🗺 Hex map** button above opens the map of hexagons. The last place you name with `#` counts as “where you are” for Explore and Travel.",
        "capacidad": {
          "texto": "Points of interest",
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
            "texto": "🎲 Enter the hex",
            "procedimiento": "vj_entrar",
            "si": "el.campos.tipo == 'casilla' && !aqui",
            "descripcion": "Moves you to this hex (📍) and rolls everything that goes with entering: how long it takes to cross, what its feature is like (the first time), what you find (Explore) and whether something happens. Use it to travel: once for each hex you enter."
          },
          {
            "texto": "Add dungeon",
            "procedimiento": "mz_nueva",
            "entrada": {
              "anotar": "si"
            },
            "si": "el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento' && el.campos.principal != 'mar' && vacio(el.campos.tamano) && vacio(mazmorra)",
            "descripcion": "Builds a dungeon in this hex (size, type and entrance) and writes it down inside it. Use it when you decide there is a dungeon here (if Explore finds one, it already offers it)."
          },
          {
            "texto": "Change dungeon",
            "procedimiento": "mz_cambiar",
            "entrada": {
              "anotar": "si"
            },
            "si": "el.campos.tipo == 'casilla' && !vacio(mazmorra)",
            "descripcion": "Replaces the dungeon of this hex with a new one (size, type and entrance); it asks you to confirm, and the old one stays crossed out, as history."
          },
          {
            "texto": "🔎 What it is like",
            "procedimiento": "vj_rasgo",
            "si": "el.campos.tipo == 'casilla' && (el.campos.principal == 'rio' || el.campos.principal == 'lago' || el.campos.principal == 'interes' || el.campos.principal == 'barranco' || el.campos.principal == 'bosquecillo' || el.campos.principal == 'claro' || el.campos.principal == 'tala' || el.campos.principal == 'afloramiento')",
            "descripcion": "What its feature is like (river, lake, ravine, place of interest, grove, glade, cleared land or crags), in two words, written down in “What it is like”; if it already had them, it asks before replacing them. “Enter the hex” already rolls it the first time: use this to roll it again or to know it before you arrive."
          },
          {
            "texto": "Explore",
            "intencion": "ex_terreno",
            "si": "el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento'",
            "descripcion": "Only what you find as you go through this hex, according to its terrain: it doesn't move you, count hours or ask whether something happens. “Enter the hex” already rolls it: use this if you spend more time in the same hex (searching for something, another day of wandering)."
          },
          {
            "texto": "🏘 Introduce the settlement",
            "procedimiento": "as_presentar",
            "si": "el.campos.tipo == 'casilla' && el.campos.principal == 'asentamiento' && vacio(el.campos.tamano)",
            "descripcion": "Name, size (which gives its points of interest) and two words for what it is like. “Enter the hex” already asks for it if missing: use this to introduce it without entering."
          },
          {
            "texto": "Find a place",
            "intencion": "loc_buscar",
            "si": "!vacio(el.campos.tamano)",
            "descripcion": "Look for a specific place (tavern, temple, market…) in this settlement; the difficulty depends on its size. If you find it, it comes with a name and two words for what it is like. Use it when the character sets out to find something they need."
          },
          {
            "texto": "Random place",
            "intencion": "loc_azar",
            "si": "!vacio(el.campos.tamano)",
            "descripcion": "A random point of interest of this settlement, according to its size, with a name and two words for what it is like. Use it when the character wanders about or you want to see what lies along the way."
          },
          {
            "texto": "Does anything happen?",
            "intencion": "as_evento",
            "elegir_antes": true,
            "si": "!vacio(el.campos.tamano)",
            "descripcion": "Asks the [[oracle]] (Almost impossible by default) whether something happens in the settlement and, if so, rolls a description to interpret (this can be changed in Options). Use it when the character arrives, spends the night or stays a good while and you want to see whether something occurs; once per arrival or per stretch of time."
          },
          {
            "texto": "Does anything happen?",
            "intencion": "vj_pasa_algo",
            "elegir_antes": true,
            "si": "el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && el.campos.terreno != 'mar' && el.campos.principal != 'mar' && el.campos.terreno != 'montanas' && el.campos.principal != 'montanas'",
            "descripcion": "Asks the [[oracle]] whether something happens in this hex and, if so, rolls a description to interpret (this can be changed in Options). “Enter the hex” already asks when you enter: use this if you spend more time in the same hex (another day of wandering, waiting, searching for something)."
          },
          {
            "texto": "Does anything happen?",
            "intencion": "vj_pasa_algo",
            "elegir_antes": true,
            "defecto_opcion": {
              "probabilidad": "vj_prob_evento_mar"
            },
            "si": "el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && (el.campos.terreno == 'mar' || el.campos.principal == 'mar')",
            "descripcion": "Asks the [[oracle]] whether something happens in this sea hex (with the sea probability from Options, Almost impossible by default) and, if so, rolls a description to interpret (this can be changed in Options). “Enter the hex” already asks when you enter: use this if you spend more time in the same hex (another day of wandering, waiting, searching for something)."
          },
          {
            "texto": "Does anything happen?",
            "intencion": "vj_pasa_algo",
            "elegir_antes": true,
            "defecto_opcion": {
              "probabilidad": "vj_prob_evento_montanas"
            },
            "si": "el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && (el.campos.terreno == 'montanas' || el.campos.principal == 'montanas')",
            "descripcion": "Asks the [[oracle]] whether something happens in this mountain hex (with the mountain probability from Options, Almost impossible by default) and, if so, rolls a description to interpret (this can be changed in Options). “Enter the hex” already asks when you enter: use this if you spend more time in the same hex (another day of wandering, waiting, searching for something)."
          },
          {
            "texto": "Create an NPC",
            "intencion": "generar_pnj",
            "si": "el.campos.tipo == 'locacion'",
            "descripcion": "Someone who is in this place: appearance, what they do, personality, what they want, gender and age. Use it when the character is looking for someone or people turn up to talk to."
          },
          {
            "texto": "Descriptors",
            "intencion": "descripcion",
            "si": "el.campos.tipo == 'locacion'",
            "descripcion": "Two words to interpret what this place is like. “Find a place” and “Random place” already roll them when it is found: use this to roll others."
          },
          {
            "texto": "Tavern",
            "procedimiento": "exp_taberna",
            "como": "lugar",
            "si": "el.campos.tipo == 'locacion' && coincide(el.nombre + ' ' + el.notas, '(^|[^a-z])(inn|tavern|hostel|alehouse|taproom|pub)s?([^a-z]|$)')",
            "descripcion": "Name and who runs it (a new NPC), and a button to listen for a rumor. Use it the first time you go in."
          },
          {
            "texto": "What it is like inside",
            "procedimiento": "mt_interiores",
            "si": "el.campos.tipo == 'locacion'",
            "descripcion": "Two words for what the home or the shop is like inside ([[Places]], from Words by topic). Use it when you go in, to picture it."
          },
          {
            "texto": "Behind a door",
            "intencion": "mz_tras_puerta",
            "principal": true,
            "si": "el.campos.tipo == 'mazmorra'",
            "descripcion": "What is on the other side of a door (or a secret one): a corridor, stairs going up or down, or a room. Use it when you open it and go through. If it is jammed, locked or trapped, ask the oracle."
          },
          {
            "texto": "Corridor",
            "intencion": "mz_pasillo",
            "si": "el.campos.tipo == 'mazmorra'",
            "descripcion": "How a corridor goes on and what is in it; before seeing it you choose the probability of “Does anything happen?” (or skip the roll) and everything appears together. Use it each time you move along a corridor."
          },
          {
            "texto": "Room",
            "intencion": "mz_sala",
            "si": "el.campos.tipo == 'mazmorra'",
            "descripcion": "A new room: what it is like, its exits and its contents; before seeing it you choose the probability of “Does anything happen?” (or skip the roll) and everything appears together. Use it when you enter a room you don't know."
          },
          {
            "texto": "Stairs",
            "intencion": "mz_escaleras",
            "si": "el.campos.tipo == 'mazmorra'",
            "descripcion": "You take some stairs you found yourself: they go up or down one level (if your sentence doesn't say, it asks) and then what there is when you arrive. Stairs that come from a roll already say whether they go up or down and are followed on their own."
          },
          {
            "texto": "Does anything happen?",
            "intencion": "mz_pasa_algo",
            "elegir_antes": true,
            "principal": true,
            "si": "el.campos.tipo == 'mazmorra'",
            "descripcion": "Asks the [[oracle]] whether something happens in the dungeon (Likely to begin with; it can be changed in Options) and, if so, rolls a description to interpret. Use it each time you spend a while inside."
          },
          {
            "texto": "Encounter",
            "intencion": "encuentro",
            "principal": true,
            "si": "el.campos.tipo == 'mazmorra' || (el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento') || !vacio(el.campos.tamano)",
            "descripcion": "Rolls the [[Difficulty]] of the encounter and asks the [[oracle]] whether there is something more (you choose the probability). If it says yes, it rolls the [[Encounter dynamics]]. It leaves a button to [[Start conflict]] with that difficulty."
          },
          {
            "texto": "Start conflict",
            "intencion": "conflicto_nuevo",
            "si": "el.campos.tipo == 'mazmorra' || (el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento') || !vacio(el.campos.tamano)",
            "descripcion": "Writes down a conflict (a fight, a chase, an argument…): what is at stake and how hard it is (or a random [[Difficulty]])."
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
            "texto": "Terrain",
            "defecto": "",
            "valores": [
              {
                "id": "",
                "texto": "(no data)"
              },
              {
                "id": "artico",
                "texto": "Arctic"
              },
              {
                "id": "costa",
                "texto": "Coast"
              },
              {
                "id": "desierto",
                "texto": "Desert"
              },
              {
                "id": "bosque",
                "texto": "Forest / jungle"
              },
              {
                "id": "pradera",
                "texto": "Grassland / plain"
              },
              {
                "id": "colinas",
                "texto": "Hills"
              },
              {
                "id": "montanas",
                "texto": "Mountains"
              },
              {
                "id": "pantano",
                "texto": "Swamp"
              },
              {
                "id": "mar",
                "texto": "Sea"
              }
            ],
            "nota": "If a place has a terrain, “I explore” uses it without asking. At sea, “Explore” uses a table of its own (Exploring the sea)."
          },
          "tipo": {
            "texto": "Type of place",
            "defecto": "",
            "valores": [
              {
                "id": "",
                "texto": "(no data)"
              },
              {
                "id": "casilla",
                "texto": "Map hex"
              },
              {
                "id": "locacion",
                "texto": "Point of interest (tavern, shop, temple, room…)"
              },
              {
                "id": "mazmorra",
                "texto": "Dungeon"
              }
            ],
            "nota": "Different details are asked for depending on the type: a map hex has terrain, code and main feature (and size if it is a settlement); a point of interest or a dungeon is inside another place (the dungeon, in the hex where its entrance is). A point of interest inside a dungeon is also linked to one of its rooms."
          },
          "mz_tipo": {
            "texto": "Dungeon type",
            "defecto": "",
            "valores": [
              {
                "id": "",
                "texto": "(no type: like a Ruined fortress)"
              },
              {
                "id": "cueva",
                "texto": "Cave"
              },
              {
                "id": "mina",
                "texto": "Mine"
              },
              {
                "id": "cripta",
                "texto": "Crypt"
              },
              {
                "id": "fortaleza",
                "texto": "Ruined fortress"
              },
              {
                "id": "cloacas",
                "texto": "Sewers"
              },
              {
                "id": "torre",
                "texto": "Sunken tower"
              }
            ],
            "nota": "Changes how its corridors, rooms and contents are built. Written down by “New dungeon” (and the map); older dungeons have no type and are built like a Ruined fortress."
          },
          "loc_tipo": {
            "texto": "Type of point of interest",
            "defecto": "",
            "desde_notas": true,
            "valores": [
              {
                "id": "",
                "texto": "(no data)"
              },
              {
                "id": "posada",
                "texto": "Inn / Tavern"
              },
              {
                "id": "monturas",
                "texto": "Animals and Mounts"
              },
              {
                "id": "biblioteca",
                "texto": "Library (Books and Maps)"
              },
              {
                "id": "comerciante",
                "texto": "Trader"
              },
              {
                "id": "banco",
                "texto": "Bank"
              },
              {
                "id": "templo",
                "texto": "Temple (rituals, baptisms, weddings, etc.)"
              },
              {
                "id": "necromancia",
                "texto": "Necromancy / Resurrection"
              },
              {
                "id": "mensajeria",
                "texto": "Courier office"
              },
              {
                "id": "burdel",
                "texto": "Brothel / Gambling House"
              },
              {
                "id": "curandero",
                "texto": "Healer"
              },
              {
                "id": "universidad",
                "texto": "University"
              },
              {
                "id": "mercenarios",
                "texto": "Mercenaries"
              }
            ],
            "nota": "Filled in by “Random place”, “Find a place” and “Tavern” (for points of interest written down before, it is taken from the beginning of the notes). It says which rooms its interior plan has."
          },
          "tamano": {
            "texto": "Size (if it is a settlement)",
            "defecto": "",
            "valores": [
              {
                "id": "",
                "texto": "(no data)"
              },
              {
                "id": "asentamiento",
                "texto": "Camp"
              },
              {
                "id": "aldea",
                "texto": "Village"
              },
              {
                "id": "pueblo",
                "texto": "Town"
              },
              {
                "id": "ciudad",
                "texto": "City"
              },
              {
                "id": "metropolis",
                "texto": "Metropolis"
              }
            ],
            "nota": "The search for places uses this size without asking."
          },
          "codigo": {
            "texto": "Hex code",
            "tipo": "texto",
            "antes_del_nombre": true,
            "nota": "E.g. 1307 on a hexagon map; with “-” in front of one half, negative (e.g. -01-05). Shown before the name."
          },
          "dentro": {
            "texto": "Inside",
            "tipo": "lista",
            "lista": "lugares",
            "nota": "Which place this one is in (an inn inside a city, a city inside a hex). The panel shows them nested."
          },
          "detalle": {
            "texto": "What it is like (detail of the feature)",
            "tipo": "texto",
            "nota": "Rolled by “Enter the hex” the first time, or by the “🔎 What it is like” button on the sheet (with the table for the feature: river, lake, ravine, place of interest, grove, glade, cleared land or crags)."
          },
          "principal": {
            "texto": "Main feature",
            "defecto": "",
            "nota": "What defines the hex on the map (it gives its color). The generator fills it in; by hand, you choose it.",
            "valores": [
              {
                "id": "",
                "texto": "(no data)"
              },
              {
                "id": "artico",
                "texto": "Arctic"
              },
              {
                "id": "costa",
                "texto": "Coast"
              },
              {
                "id": "desierto",
                "texto": "Desert"
              },
              {
                "id": "bosque",
                "texto": "Forest / jungle"
              },
              {
                "id": "pradera",
                "texto": "Grassland / plain"
              },
              {
                "id": "colinas",
                "texto": "Hills"
              },
              {
                "id": "montanas",
                "texto": "Mountains"
              },
              {
                "id": "pantano",
                "texto": "Swamp"
              },
              {
                "id": "mar",
                "texto": "Sea"
              },
              {
                "id": "rio",
                "texto": "River or stream"
              },
              {
                "id": "lago",
                "texto": "Lake / oasis"
              },
              {
                "id": "barranco",
                "texto": "Ravine"
              },
              {
                "id": "bosquecillo",
                "texto": "Grove"
              },
              {
                "id": "claro",
                "texto": "Glade"
              },
              {
                "id": "tala",
                "texto": "Cleared land"
              },
              {
                "id": "afloramiento",
                "texto": "Crags"
              },
              {
                "id": "asentamiento",
                "texto": "Settlement"
              },
              {
                "id": "interes",
                "texto": "Place of interest"
              },
              {
                "id": "guarida",
                "texto": "Lair"
              }
            ]
          }
        },
        "mapa": {
          "ayuda": "The map shows the hexes with a code (column + row, for example `0304`) as hexagons colored by their main feature. Tap a hexagon to see its sheet, write down what is there or move your 📍. **Generate a map…** creates many hexes at once. In **Guides** there is a step-by-step tutorial.",
          "texto": "Hex map",
          "campo": "codigo",
          "descubrir": {
            "al_llegar": "todo",
            "vecinas": "terreno"
          },
          "al_llegar_acciones": [
            {
              "texto": "🎲 Enter the hex",
              "procedimiento": "vj_entrar",
              "donde": "todas",
              "sin_anotar": true,
              "si": "!aqui",
              "principal": true,
              "descripcion": "Moves you to this hex (📍) and writes down in the journal how long it takes to cross, what its feature is like (the first time), what you find (Explore) and whether something happens. Use it to travel: once for each hex you enter."
            },
            {
              "texto": "Explore",
              "procedimiento": "exp_terreno",
              "si": "el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento'",
              "principal": "el.campos.principal == el.campos.terreno && vacio(el.notas)",
              "descripcion": "Only what you find as you go through this hex, according to its terrain: it doesn't move you, count hours or ask whether something happens. “Enter the hex” already rolls it: use this if you spend more time in the same hex (searching for something, another day of wandering)."
            },
            {
              "texto": "Add dungeon",
              "procedimiento": "mz_nueva",
              "entrada": {
                "anotar": "si"
              },
              "donde": "todas",
              "si": "conocida && el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento' && el.campos.principal != 'mar' && vacio(el.campos.tamano) && vacio(mazmorra)",
              "descripcion": "Builds a dungeon in this hex (size, type and entrance) and writes it down inside it, without moving you. Use it when you decide there is a dungeon here (if Explore finds one, it already offers it)."
            },
            {
              "texto": "Change dungeon",
              "procedimiento": "mz_cambiar",
              "entrada": {
                "anotar": "si"
              },
              "donde": "todas",
              "secundaria": true,
              "si": "conocida && el.campos.tipo == 'casilla' && !vacio(mazmorra)",
              "descripcion": "Replaces the dungeon of this hex with a new one (size, type and entrance), without moving you; it asks you to confirm, and the old one stays crossed out, as history."
            },
            {
              "texto": "🔎 What it is like",
              "procedimiento": "vj_rasgo",
              "donde": "todas",
              "principal": "vacio(el.campos.detalle)",
              "si": "conocida && (el.campos.principal == 'rio' || el.campos.principal == 'lago' || el.campos.principal == 'interes' || el.campos.principal == 'barranco' || el.campos.principal == 'bosquecillo' || el.campos.principal == 'claro' || el.campos.principal == 'tala' || el.campos.principal == 'afloramiento')",
              "descripcion": "What its feature is like (river, lake, ravine, place of interest, grove, glade, cleared land or crags), in two words, written down in “What it is like”; if it already had them, it asks before replacing them. You don't need to be there. “Enter the hex” already rolls it the first time: use this to roll it again or to know it before you arrive."
            },
            {
              "texto": "🏘 Introduce the settlement",
              "procedimiento": "as_presentar",
              "donde": "todas",
              "si": "conocida && el.campos.principal == 'asentamiento' && vacio(el.campos.tamano)",
              "principal": true,
              "descripcion": "Name, size (which gives its points of interest) and two words for what it is like. You don't need to be there. “Enter the hex” already asks for it if missing: use this to introduce it before you arrive."
            },
            {
              "texto": "Find a place",
              "intencion": "loc_buscar",
              "si": "conocida && !vacio(el.campos.tamano)",
              "principal": true,
              "descripcion": "Look for a specific place (tavern, temple, market…) in this settlement; the difficulty depends on its size. If you find it, it comes with a name and two words for what it is like. Use it when the character sets out to find something they need."
            },
            {
              "texto": "Random place",
              "intencion": "loc_azar",
              "si": "conocida && !vacio(el.campos.tamano)",
              "descripcion": "A random point of interest of this settlement, according to its size, with a name and two words for what it is like. Use it when the character wanders about or you want to see what lies along the way."
            },
            {
              "texto": "Does anything happen?",
              "intencion": "as_evento",
              "elegir_antes": true,
              "si": "conocida && !vacio(el.campos.tamano)",
              "descripcion": "Asks the [[oracle]] (Almost impossible by default) whether something happens in the settlement and, if so, rolls a description to interpret (this can be changed in Options). Use it when the character arrives, spends the night or stays a good while and you want to see whether something occurs; once per arrival or per stretch of time."
            },
            {
              "texto": "Does anything happen?",
              "intencion": "vj_pasa_algo",
              "elegir_antes": true,
              "si": "conocida && el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && el.campos.terreno != 'mar' && el.campos.principal != 'mar' && el.campos.terreno != 'montanas' && el.campos.principal != 'montanas'",
              "descripcion": "Asks the [[oracle]] whether something happens in this hex and, if so, rolls a description to interpret (this can be changed in Options). “Enter the hex” already asks when you enter: use this if you spend more time in the same hex (another day of wandering, waiting, searching for something)."
            },
            {
              "texto": "Does anything happen?",
              "intencion": "vj_pasa_algo",
              "elegir_antes": true,
              "defecto_opcion": {
                "probabilidad": "vj_prob_evento_mar"
              },
              "si": "conocida && el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && (el.campos.terreno == 'mar' || el.campos.principal == 'mar')",
              "descripcion": "Asks the [[oracle]] whether something happens in this sea hex (with the sea probability from Options, Almost impossible by default) and, if so, rolls a description to interpret (this can be changed in Options). “Enter the hex” already asks when you enter: use this if you spend more time in the same hex (another day of wandering, waiting, searching for something)."
            },
            {
              "texto": "Does anything happen?",
              "intencion": "vj_pasa_algo",
              "elegir_antes": true,
              "defecto_opcion": {
                "probabilidad": "vj_prob_evento_montanas"
              },
              "si": "conocida && el.campos.tipo == 'casilla' && vacio(el.campos.tamano) && el.campos.principal != 'asentamiento' && (el.campos.terreno == 'montanas' || el.campos.principal == 'montanas')",
              "descripcion": "Asks the [[oracle]] whether something happens in this mountain hex (with the mountain probability from Options, Almost impossible by default) and, if so, rolls a description to interpret (this can be changed in Options). “Enter the hex” already asks when you enter: use this if you spend more time in the same hex (another day of wandering, waiting, searching for something)."
            },
            {
              "texto": "Encounter",
              "intencion": "encuentro",
              "si": "conocida && ((el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento') || !vacio(el.campos.tamano))",
              "descripcion": "Rolls the [[Difficulty]] of the encounter and asks the [[oracle]] whether there is something more (you choose the probability). If it says yes, it rolls the [[Encounter dynamics]]."
            },
            {
              "texto": "Start conflict",
              "intencion": "conflicto_nuevo",
              "si": "conocida && ((el.campos.tipo == 'casilla' && el.campos.principal != 'asentamiento') || !vacio(el.campos.tamano))",
              "descripcion": "Writes down a conflict (a fight, a chase, an argument…): what is at stake and how hard it is."
            },
            {
              "texto": "🌦 Weather of the day",
              "procedimiento": "exp_clima",
              "descripcion": "Rolls the weather of the day and writes it down in the journal. At the start of each day (also in “Exploration”, Wilderness group)."
            },
            {
              "texto": "🛏 Rest",
              "intencion": "ex_campamento",
              "entrada": {
                "probabilidad": "casi_imposible"
              },
              "elegir_antes": true,
              "aviso": "The probability already chosen is the suggested one, but some things may change it: the context, the quality of the tavern or of the place where you rest, how safe the settlement is, whether your character has enemies nearby, etc.",
              "si": "!vacio(el.campos.tamano)",
              "descripcion": "Is your rest in the settlement disturbed? First you choose the probability (Almost impossible to begin with) and press “Roll”: it asks the oracle and, if so, what interrupts your rest."
            },
            {
              "texto": "⛺ Camp",
              "intencion": "ex_campamento",
              "entrada": {
                "probabilidad": "improbable"
              },
              "elegir_antes": true,
              "aviso": "The probability already chosen is the suggested one, but some things may change it: the context, the kind of terrain where you decided to camp, whether there are dangers nearby, whether someone keeps watch, whether your character has good survival skills, etc.",
              "si": "vacio(el.campos.tamano) && !(el.campos.terreno == 'mar' || el.campos.principal == 'mar' || el.campos.terreno == 'montanas' || el.campos.principal == 'montanas')",
              "descripcion": "Is your rest disturbed? First you choose the probability (Unlikely to begin with) and press “Roll”: it asks the oracle and, if so, what disturbs the camp."
            },
            {
              "texto": "⛺ Camp",
              "intencion": "ex_campamento",
              "entrada": {
                "probabilidad": "muy_improbable"
              },
              "elegir_antes": true,
              "aviso": "The probability already chosen is the suggested one, but some things may change it: the context, the kind of terrain where you decided to camp, whether there are dangers nearby, whether someone keeps watch, whether your character has good survival skills, etc.",
              "si": "vacio(el.campos.tamano) && (el.campos.terreno == 'mar' || el.campos.principal == 'mar' || el.campos.terreno == 'montanas' || el.campos.principal == 'montanas')",
              "descripcion": "Is your rest disturbed? First you choose the probability (at sea and in mountains, Very unlikely to begin with) and press “Roll”: it asks the oracle and, if so, what disturbs the camp."
            },
            {
              "texto": "🔁 Change settlement",
              "procedimiento": "as_presentar",
              "donde": "todas",
              "secundaria": true,
              "si": "conocida && !vacio(el.campos.tamano)",
              "descripcion": "Replaces this settlement with a new one (name and size); it asks you to confirm, and the places written down stay crossed out, as history. You don't need to be there."
            }
          ],
          "marcas": [
            {
              "icono": "⛺",
              "texto": "Camp",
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
              "texto": "Village",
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
              "texto": "Town",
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
              "texto": "City",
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
              "texto": "Metropolis",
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
              "texto": "Dungeon",
              "campo": "tipo",
              "valores": [
                "mazmorra"
              ]
            }
          ],
          "guia_rapida": {
            "boton": "🧭 How to explore",
            "titulo": "How to explore with the map",
            "texto": "**1. At the start of the day**\n**👤 You:** [[tirar:exp_clima|Weather of the day]] (also in “Exploration”, Wilderness group).\n**⚙ The Adventure Table:** rolls the weather and writes it down in the journal.\n\n**2. Travel**\n**👤 You:** choose the neighboring hex you are heading to and tap 🎲 Enter the hex (📍 Move here moves your mark without rolling anything).\n**⚙ The Adventure Table:** puts your 📍 there, writes down how many hours it takes to cross, its feature, what you find (Explore) and whether something happens.\n\n**3. If you find something**\n**⚙ The Adventure Table:** offers to write the place down.\n**👤 You:** accept or discard.\n\n**4. If there is a settlement**\n**⚙ The Adventure Table:** asks you for a name and a size (also 🏘 Introduce the settlement).\n**👤 You:** afterwards, Find a place or Random place (“Exploration” menu, Settlement group).\n\n**5. Camp**\n**👤 You:** press Camp at night, recommended after about 12 hours of travel. There is also Wait a few hours.\n**⚙ The Adventure Table:** asks the oracle whether something happens.\n\n**You keep track of the hours:** easy (grassland, coast) 3 h; difficult (forest, hills, desert, arctic) 6 h; very difficult (mountains, swamp) 12 h.\n\nMore detail in Guides → Exploration."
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
            "texto": "Settlement plan",
            "ayuda": "A drawing of the settlement, optional: streets, square, houses, crops and woods, with water and docks if the hex is on the coast. The bluish buildings are free spaces for points of interest (as many as its size allows, numbered from the square outwards); the golden ones with a number already have one: hover to see which, and a click opens its sheet. Each point of interest you write down takes a free space at random; to move it, change its space from its sheet. “Another plan” generates it again and places them all anew. Drag to move around and use the mouse wheel or the buttons to zoom in or out.",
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
                      "nombre": "Common room",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Kitchen"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Pantry",
                      "tamano": "chica"
                    },
                    {
                      "nombre": "Private room"
                    },
                    {
                      "nombre": "Innkeeper's room"
                    },
                    {
                      "nombre": "Latrines",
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
                          "nombre": "Guest room"
                        }
                      ],
                      "pueden": [
                        {
                          "nombre": "Guest room",
                          "varias": true
                        },
                        {
                          "nombre": "Shared dormitory",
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
                          "nombre": "Wine cellar",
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
                      "nombre": "Stable",
                      "tamano": "grande"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Tack room"
                    },
                    {
                      "nombre": "Farrier's forge"
                    },
                    {
                      "nombre": "Keeper's room"
                    },
                    {
                      "nombre": "Covered pen",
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
                          "nombre": "Hayloft",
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
                      "nombre": "Reading room",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Book storage"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Map room"
                    },
                    {
                      "nombre": "Copyists' room"
                    },
                    {
                      "nombre": "Office"
                    },
                    {
                      "nombre": "Locked archive",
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
                          "nombre": "Shelved gallery",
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
                          "nombre": "Ancient archive",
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
                      "nombre": "Shop"
                    },
                    {
                      "nombre": "Storeroom"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Workshop"
                    },
                    {
                      "nombre": "Office"
                    },
                    {
                      "nombre": "Kitchen"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.6,
                      "cantidad": "2",
                      "siempre": [
                        {
                          "nombre": "Bedroom"
                        },
                        {
                          "nombre": "Kitchen"
                        }
                      ]
                    },
                    {
                      "nivel": -1,
                      "prob": 0.3,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Warehouse",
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
                      "nombre": "Service hall",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Vault"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Office"
                    },
                    {
                      "nombre": "Counting room"
                    },
                    {
                      "nombre": "Guard's room"
                    },
                    {
                      "nombre": "Archive",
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
                          "nombre": "Deep vault",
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
                      "nombre": "Altar sanctuary"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Sacristy"
                    },
                    {
                      "nombre": "Side chapel"
                    },
                    {
                      "nombre": "Cell",
                      "tamano": "chica",
                      "varias": true
                    },
                    {
                      "nombre": "Meeting room"
                    },
                    {
                      "nombre": "Baptistery"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": -1,
                      "prob": 0.5,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Crypt",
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
                          "nombre": "Bell tower"
                        }
                      ]
                    }
                  ]
                },
                "necromancia": {
                  "cantidad": "3-4",
                  "siempre": [
                    {
                      "nombre": "Antechamber"
                    },
                    {
                      "nombre": "Ritual chamber",
                      "tamano": "grande"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Mortuary"
                    },
                    {
                      "nombre": "Laboratory"
                    },
                    {
                      "nombre": "Forbidden library"
                    },
                    {
                      "nombre": "Cell",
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
                          "nombre": "Ossuary",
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
                      "nombre": "Dispatch room"
                    },
                    {
                      "nombre": "Sorting room"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Messengers' room"
                    },
                    {
                      "nombre": "Archive",
                      "tamano": "chica"
                    },
                    {
                      "nombre": "Post-horse stable",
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
                          "nombre": "Dovecote"
                        }
                      ]
                    }
                  ]
                },
                "burdel": {
                  "cantidad": "3-5",
                  "siempre": [
                    {
                      "nombre": "Hall",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Gaming room",
                      "tamano": "grande"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Private chamber",
                      "varias": true
                    },
                    {
                      "nombre": "Bar"
                    },
                    {
                      "nombre": "Owner's office"
                    },
                    {
                      "nombre": "Guard's room"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.6,
                      "cantidad": "2-4",
                      "siempre": [
                        {
                          "nombre": "Private chamber"
                        }
                      ],
                      "pueden": [
                        {
                          "nombre": "Private chamber",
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
                          "nombre": "Hidden betting room"
                        }
                      ]
                    }
                  ]
                },
                "curandero": {
                  "cantidad": "2-3",
                  "siempre": [
                    {
                      "nombre": "Service hall"
                    },
                    {
                      "nombre": "Apothecary's shop",
                      "tamano": "chica"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Infirmary"
                    },
                    {
                      "nombre": "Herb-drying room"
                    },
                    {
                      "nombre": "Healer's room"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.4,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Bedroom"
                        }
                      ]
                    }
                  ]
                },
                "universidad": {
                  "cantidad": "5-8",
                  "siempre": [
                    {
                      "nombre": "Entrance hall",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Lecture room",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Library",
                      "tamano": "grande"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Lecture room",
                      "varias": true
                    },
                    {
                      "nombre": "Laboratory"
                    },
                    {
                      "nombre": "Rector's office"
                    },
                    {
                      "nombre": "Dining hall"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.7,
                      "cantidad": "3-5",
                      "siempre": [
                        {
                          "nombre": "Students' dormitory"
                        }
                      ],
                      "pueden": [
                        {
                          "nombre": "Students' dormitory",
                          "varias": true
                        },
                        {
                          "nombre": "Lecture room",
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
                          "nombre": "Laboratory"
                        }
                      ]
                    }
                  ]
                },
                "mercenarios": {
                  "cantidad": "3-5",
                  "siempre": [
                    {
                      "nombre": "Lounge",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Armory"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Barracks",
                      "varias": true
                    },
                    {
                      "nombre": "Training room",
                      "tamano": "grande"
                    },
                    {
                      "nombre": "Captain's office"
                    },
                    {
                      "nombre": "Kitchen"
                    },
                    {
                      "nombre": "Dungeon cell"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.5,
                      "cantidad": "1-2",
                      "siempre": [
                        {
                          "nombre": "Barracks"
                        }
                      ],
                      "pueden": [
                        {
                          "nombre": "Barracks",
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
                      "nombre": "Main chamber"
                    }
                  ],
                  "pueden": [
                    {
                      "nombre": "Kitchen"
                    },
                    {
                      "nombre": "Bedroom"
                    },
                    {
                      "nombre": "Storeroom"
                    },
                    {
                      "nombre": "Workshop"
                    }
                  ],
                  "pisos": [
                    {
                      "nivel": 1,
                      "prob": 0.3,
                      "cantidad": "1",
                      "siempre": [
                        {
                          "nombre": "Bedroom"
                        }
                      ]
                    }
                  ]
                }
              },
              "ayuda": "Each square is 1.5 m. The interior was generated in full, hidden: you go in through the street door and each room is revealed when you tap its door (the circle with an arrow); its name, what it is like and who is there go to the journal. The stairs lead to the upper floor or the basement. “Reveal” shows everything (unexplored parts look dimmer) and “Hide” conceals it again."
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
              "texto": "Dungeons",
              "procedimiento": "mapa_mazmorra",
              "entrada": "mapa_mazmorra_entrada",
              "rehacer": "2026-12-10",
              "si": "el.campos.principal != 'asentamiento' && el.campos.principal != 'mar' && vacio(el.campos.tamano)",
              "campos": {
                "tipo": "mazmorra"
              },
              "opciones": [
                {
                  "texto": "None",
                  "prob": 0
                },
                {
                  "texto": "Some (~1 in 15 hexes)",
                  "prob": 0.067,
                  "defecto": true
                },
                {
                  "texto": "All possible",
                  "prob": 1
                }
              ]
            },
            "ayuda": "Creates new hexes with random terrain and features; the ones you already wrote down aren't touched. **Columns and rows** set the size; the **center** (hex 0000 by default, where you start) sets the codes: to the left and upwards come the negative ones (e.g. -01-02), so the map can grow in every direction. “How much of each hex is filled in” goes from leaving the map empty to writing down terrain and notable features. Regions group similar terrain together; with “All mixed” each hex is random. **Settlements** decides how many there are: every land hex has that probability (the ones the terrain table would give don't count). **Dungeons** puts a dungeon (type and size) in some terrain hexes; the entrance, the rooms and the plan are built when you go in. You can also add one to any terrain hex with **Add dungeon**. If you don't like it, **Undo** (on the map) deletes what was generated. When you move to the edge, the map grows with these same settings: regions, features, settlements, dungeons and rivers (the ones that reached the edge go on, and new ones may rise).",
            "procedimiento": "mapa_casilla",
            "campo_terreno": "terreno",
            "campo_principal": "principal",
            "detalle": "mapa_detalle",
            "asentamiento": {
              "tipo": "asentamiento",
              "campo_tamano": "tamano",
              "defecto": "",
              "texto": "Settlement",
              "texto_opciones": "Settlements",
              "opciones": [
                {
                  "texto": "None at all",
                  "prob": 0
                },
                {
                  "texto": "A few (~1 in 30 hexes)",
                  "prob": 0.033
                },
                {
                  "texto": "Some of them (~1 in 15 hexes)",
                  "prob": 0.067,
                  "defecto": true
                },
                {
                  "texto": "Many (~1 in 8 hexes)",
                  "prob": 0.125
                }
              ],
              "tamanos": [
                {
                  "patron": "city|metropolis",
                  "tamano": "ciudad"
                },
                {
                  "patron": "village|\\bfort\\b|garrison",
                  "tamano": "aldea"
                },
                {
                  "patron": "town",
                  "tamano": "pueblo"
                }
              ]
            },
            "rasgos": [
              {
                "patron": "settlement|hamlet",
                "tipo": "asentamiento"
              },
              {
                "patron": "river|stream|brook",
                "tipo": "rio"
              },
              {
                "patron": "\\blake|oasis",
                "tipo": "lago"
              },
              {
                "patron": "interest",
                "tipo": "interes"
              },
              {
                "patron": "\\blair",
                "tipo": "guarida"
              },
              {
                "patron": "grove",
                "tipo": "bosquecillo"
              },
              {
                "patron": "glade|clearing",
                "tipo": "claro"
              },
              {
                "patron": "cleared land|felled|logged",
                "tipo": "tala"
              },
              {
                "patron": "ravine|gorge",
                "tipo": "barranco"
              },
              {
                "patron": "hills",
                "tipo": "colinas"
              },
              {
                "patron": "crags|outcrop",
                "tipo": "afloramiento"
              },
              {
                "patron": "ridge|mountain range",
                "tipo": "montanas"
              },
              {
                "patron": "swamp",
                "tipo": "pantano"
              }
            ],
            "mar": {
              "texto": "Sea",
              "costa": "costa",
              "tipo": "mar",
              "sigue": 0.9
            },
            "rio": {
              "texto": "River",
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
                "texto": "Nothing: I discover it all as I play",
                "descripcion": "Only the grid of the chosen size is drawn, without writing down any hex."
              },
              {
                "id": "terreno",
                "texto": "Only the terrain of each hex",
                "descripcion": "Each hex is written down with its terrain (forest, hills…) and nothing else."
              },
              {
                "id": "notable",
                "texto": "Only what is notable",
                "descripcion": "Only hexes with something special are written down (settlement, lake, hills, place of interest…); the rest stays blank, to be discovered as you play."
              },
              {
                "id": "principal",
                "texto": "The essentials: terrain and notable features",
                "defecto": true,
                "descripcion": "Each hex is titled with its main feature: the settlement, the lake or the mountain range if there is one, and the terrain if not."
              },
              {
                "id": "completo",
                "texto": "Full: the detail of each feature too",
                "descripcion": "Like “the essentials”, and the notes of each feature record what its tables give (what kind of settlement it is, what is in the glade, etc.)."
              }
            ]
          }
        },
        "registro": {
          "texto": "Log of the place",
          "renombrar": [
            {
              "patron": "\\b(?:called|named|known as|goes by the name of)\\s+(.+?)\\s*[.,;!]*$"
            }
          ],
          "deducir": [
            {
              "patron": "\\b(?:metropolis|capital)\\b",
              "texto": "Metropolis",
              "campos": {
                "tamano": "metropolis",
                "principal": "asentamiento"
              }
            },
            {
              "patron": "\\bcity\\b",
              "texto": "City",
              "campos": {
                "tamano": "ciudad",
                "principal": "asentamiento"
              }
            },
            {
              "patron": "\\btown\\b",
              "texto": "Town",
              "campos": {
                "tamano": "pueblo",
                "principal": "asentamiento"
              }
            },
            {
              "patron": "\\b(?:village|hamlet)\\b",
              "texto": "Village",
              "campos": {
                "tamano": "aldea",
                "principal": "asentamiento"
              }
            },
            {
              "patron": "\\b(?:camp|encampment)\\b",
              "texto": "Camp",
              "campos": {
                "tamano": "asentamiento",
                "principal": "asentamiento"
              }
            },
            {
              "patron": "\\bsettlement",
              "texto": "Settlement",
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
            "texto": "Place",
            "tipo": "lista",
            "conexion": {
              "fuerza": 2,
              "tipo": "otro"
            },
            "lista": "lugares",
            "panel": false,
            "nota": "Where they are or live. On the sheet of the place they appear with the other NPCs who are there."
          }
        }
      },
      "pjs": {
        "campos": {
          "lugar": {
            "texto": "Place",
            "tipo": "lista",
            "conexion": {
              "fuerza": 2,
              "tipo": "otro"
            },
            "lista": "lugares",
            "nota": "Where the character is now."
          }
        }
      },
      "hilos": {
        "campos": {
          "lugar": {
            "texto": "Place",
            "tipo": "lista",
            "conexion": {
              "fuerza": 2,
              "tipo": "otro"
            },
            "lista": "lugares",
            "nota": "Where it happens."
          }
        }
      }
    }
  },
  "interprete": {
    "intenciones": [
      {
        "id": "loc_buscar",
        "texto": "Look for a place in the settlement",
        "procedimiento": "loc_buscar",
        "peso": 5,
        "patrones": [
          "^(?:(?:(?:i|we|i'm|we're|i am|we are|let's) )?(?:look(?:ing)? for|search(?:ing)? for|ask(?:ing)?(?: around)? for|seek(?:ing)?|(?:want|need|try|trying|hope|hoping) to find|(?:want|need) an?)|(?:let's )?find(?: me)?)\\b.*\\b(?:soldiers of fortune|mercenary company|school of magic|gambling house|gambling den|pack animals|resurrection|mercenaries|moneylender|necromancer|post office|apothecary|messengers|necromancy|sellswords|university|mercenary|messenger|physician|alehouse|bookshop|couriers|gambling|merchant|academy|brothel|courier|library|stables|banker|casino|church|cleric|doctor|healer|horses|hostel|market|mounts|priest|shrine|stable|tavern|temple|trader|vendor|books|horse|mount|mules|store|bank|maps|mule|shop|inn|pub)\\b"
        ],
        "parametros": {
          "tipo": {
            "texto": "Place",
            "eje": "loc_buscar.lugar",
            "vacio": "Choose the place…",
            "obligatorio": true
          },
          "tamano": {
            "texto": "Size of the settlement",
            "eje": "loc_buscar.tamano",
            "vacio": "Size of the saved place"
          },
          "lugar": {
            "texto": "Settlement",
            "mencion": "#",
            "ultimo": true,
            "aqui": true,
            "subir": "dentro",
            "hasta": "tamano",
            "editable": true,
            "vacio": "No settlement"
          }
        }
      },
      {
        "id": "loc_azar",
        "texto": "Which place do I find in the settlement",
        "procedimiento": "loc_azar",
        "peso": 7,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:(?:wander|stroll|roam|walk|explore|exploring|tour|look around|wandering|strolling|roaming|walking)\\b|take an? (?:walk|stroll)\\b).*\\b(?:settlements?|camps?|villages?|hamlets?|towns?|cit(?:y|ies)|metropolis|capital|neighbou?rhoods?|districts?|streets)\\b",
          "\\b(?:go|head|set|going|heading|setting) (?:out|off) (?:to|and) (?:wander|stroll|roam|walk|explore)\\b.*\\b(?:settlements?|camps?|villages?|hamlets?|towns?|cit(?:y|ies)|metropolis|capital|neighbou?rhoods?|districts?|streets)\\b",
          "\\b(?:what|which) (?:places?|locations?|points? of interest|sites?) (?:(?:do|did|can|could) (?:i|we) (?:find|see|come across|discover)|(?:is|are) (?:there|here|around|nearby))\\b",
          "\\brandom (?:place|location|point of interest)\\b",
          "^location\\b"
        ],
        "parametros": {
          "tamano": {
            "texto": "Size of the settlement",
            "eje": "loc_azar.tamano",
            "vacio": "Size of the saved place"
          },
          "lugar": {
            "texto": "Settlement",
            "mencion": "#",
            "ultimo": true,
            "aqui": true,
            "subir": "dentro",
            "hasta": "tamano",
            "editable": true,
            "vacio": "No settlement"
          }
        }
      },
      {
        "id": "ex_campamento",
        "texto": "Camp and rest",
        "procedimiento": "exp_campamento",
        "acumula": true,
        "peso": 5,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:camp|camping|(?:make|making|set up|setting up|pitch) (?:a |the |our )?camp|rest(?! of)|resting|sleep|sleeping|(?:take|taking) a (?:short |long )?(?:rest|nap)|spend(?:ing)? the night)\\b"
        ],
        "parametros": {
          "probabilidad": {
            "texto": "Probability of being disturbed?",
            "eje": "oraculo.probabilidad",
            "defecto": "improbable"
          }
        }
      },
      {
        "id": "ex_terreno",
        "texto": "Explore the wilderness",
        "procedimiento": "exp_terreno",
        "acumula": true,
        "peso": 4,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:explore|exploring|advance|advancing|press on|push on|keep going|carry on|move on|walk (?:through|across|along|on)|walking (?:through|across|along)|march|marching|cross|crossing|venture|hike|hiking|trek)\\b"
        ],
        "parametros": {
          "terreno": {
            "texto": "Terrain",
            "eje": "xp_terreno.terreno",
            "vacio": "Terrain of the current place"
          }
        }
      },
      {
        "id": "ex_viaje",
        "texto": "Travel for a day",
        "procedimiento": "exp_viaje",
        "acumula": true,
        "peso": 5,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:travel|travell?ing|journey|set (?:out|off)|setting (?:out|off)|depart|departing|embark|leave for|make for|ride (?:to|for|toward|towards|north|south|east|west)|head (?:for|to|toward|towards|out|north|south|east|west)|heading (?:for|to|toward|towards|out|north|south|east|west))\\b(?!.*\\b(?:doors?|stairs|staircase|rooms?|corridor|hallway|passage|table|bar|counter|window|exit)\\b)"
        ],
        "parametros": {
          "lugar": {
            "texto": "Destination",
            "mencion": "#",
            "editable": true,
            "vacio": "No destination"
          }
        }
      },
      {
        "id": "ex_clima",
        "texto": "Weather of the day",
        "procedimiento": "exp_clima",
        "peso": 6,
        "patrones": [
          "^(?:(?:the|today's) )?weather\\b|^(?:what|how)\\b.*\\bweather\\b",
          "\\btoday's weather\\b|\\bweather today\\b"
        ]
      },
      {
        "id": "ex_taberna",
        "texto": "Tavern (name and who runs it)",
        "procedimiento": "exp_taberna",
        "peso": 6,
        "patrones": [
          "^(?:i |we )?(?:generate|create|make|make up|invent)(?: an?| the| me an?)?(?: new| random)? (?:tavern|inn)\\b",
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:enter|entering|arrive at|get to|reach|visit|stop (?:at|by)|(?:go|walk|step|head|come|going|heading) (?:back )?(?:in|into|inside|to))(?: an?| the| some| another)?(?: [a-z]+)? (?:tavern|inn|pub|alehouse)\\b"
        ]
      },
      {
        "id": "ex_rumor",
        "texto": "Rumor",
        "procedimiento": "exp_rumor",
        "peso": 6,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:listen|listening|hear|overhear|find out|ask|asking|look|looking|search|searching|gather|gathering|pick up|generate|roll)\\b.*\\b(?:rumou?rs?|gossip)\\b",
          "^(?:(?:an?|any|some|random|new|what|which) )?(?:rumou?rs?|gossip)\\b"
        ]
      },
      {
        "id": "ex_asentamiento",
        "texto": "Unmarked settlement",
        "procedimiento": "exp_asentamiento",
        "peso": 6,
        "patrones": [
          "\\b(?:unmarked|random|uncharted) settlement\\b",
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:spot|sight|make out|find|discover|come across|come upon|stumble (?:upon|on|across|into))\\b.*\\b(?:settlement|village|hamlet)\\b"
        ]
      },
      {
        "id": "mz_nueva",
        "texto": "New dungeon",
        "procedimiento": "mz_nueva",
        "peso": 7,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:enter|entering|go|going|walk|step|descend|climb down|venture|delve|explore|exploring|arrive|reach|get to|come to)\\b.*\\b(?:dungeon|catacombs?|crypt|tomb|labyrinth|maze)\\b",
          "^(?:i |we )?(?:(?:generate|create|make|add)(?: an?| the| me an?)?(?: new| random)?|(?:an? )?new|another) dungeon\\b"
        ]
      },
      {
        "id": "mz_pasillo",
        "texto": "Dungeon corridor",
        "procedimiento": "mz_pasillo",
        "acumula": true,
        "peso": 7,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:go|going|walk|walking|advance|advancing|continue|continuing|follow|following|keep|move|moving|head|heading|enter|entering|proceed|run|sneak|creep|take|explore|exploring)\\b.*\\b(?:corridors?|passages?|passageways?|hallways?|tunnels?|galler(?:y|ies))\\b",
          "^(?:corridors?|passages?|passageways?|hallways?)\\b"
        ]
      },
      {
        "id": "mz_puerta",
        "texto": "Dungeon door (what is behind it)",
        "procedimiento": "mz_tras_puerta",
        "acumula": true,
        "peso": 6,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:open|opening|examine|examining|inspect|check|push|knock|bang|kick|force|unlock|break down|try|reach|get to|come to|arrive at|see|find)\\b.*\\bdoors?\\b",
          "^doors?\\b"
        ]
      },
      {
        "id": "mz_tras_puerta",
        "texto": "What is behind a door",
        "procedimiento": "mz_tras_puerta",
        "acumula": true,
        "peso": 7,
        "patrones": [
          "^(?!(?:is|are|was|were|do|does|did|can|could|will|would|has|have|had)\\b).*\\b(?:behind|beyond|on the other side of|past) (?:the|a|that|this|another|the other) door\\b",
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:go|going|walk|walking|step|stepping|pass|passing|cross|crossing|move) (?:through )?(?:the|a|that|this) door\\b"
        ]
      },
      {
        "id": "mz_secreta",
        "texto": "Dungeon secret door (what is behind it)",
        "procedimiento": "mz_tras_puerta",
        "acumula": true,
        "peso": 9,
        "patrones": [
          "^(?!(?:is|are|was|were|do|does|did|can|could|will|would|has|have|had)\\b).*\\b(?:secret|hidden|concealed) doors?\\b",
          "^(?!(?:is|are|was|were|do|does|did|can|could|will|would|has|have|had)\\b).*\\b(?:secret|hidden) (?:passages?|passageways?)\\b",
          "^(?!(?:is|are|was|were|do|does|did|can|could|will|would|has|have|had)\\b).*\\b(?:secret|hidden) (?:tunnels?|corridors?)\\b"
        ]
      },
      {
        "id": "mz_escaleras",
        "texto": "Dungeon stairs",
        "procedimiento": "mz_escaleras",
        "acumula": true,
        "peso": 7,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:go|going|climb|climbing|take|taking|walk|walking|run|follow|descend|descending|ascend|ascending|see|find|reach|get to|come to|head)\\b.*\\b(?:stairs?|staircases?|stairways?)\\b",
          "^(?:stairs?|staircases?|stairways?)\\b"
        ]
      },
      {
        "id": "mz_sala",
        "texto": "Dungeon room",
        "procedimiento": "mz_sala",
        "acumula": true,
        "peso": 7,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:enter|entering|go|going|walk|walking|step|stepping|move|reach|arrive|get to|come to|open|look into|peek|peer)\\b.*\\b(?:rooms?|chambers?|halls?|quarters)\\b",
          "^(?:rooms?|chambers?)\\b"
        ]
      },
      {
        "id": "vj_entrar",
        "texto": "Enter a hex",
        "procedimiento": "vj_entrar",
        "acumula": true,
        "peso": 7,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:enter|entering|go|going|walk|arrive|reach|move|moving|advance|step|cross|crossing)\\b.*\\b(?:hex|hexes|hexagons?)\\b"
        ]
      },
      {
        "id": "vj_esperar",
        "texto": "Wait a few hours",
        "procedimiento": "vj_evento",
        "acumula": true,
        "peso": 6,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:wait|waiting|let|pass|spend|spending|rest)(?: for)? (?:an?|a few|some|several|a couple of|two|three|four|six|\\d+)(?: more)? hours?\\b",
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:kill|killing|pass) (?:some |the )?time\\b"
        ],
        "parametros": {
          "probabilidad": {
            "texto": "Probability that something happens?",
            "eje": "oraculo.probabilidad",
            "defecto": "muy_improbable"
          }
        }
      },
      {
        "id": "as_presentar",
        "texto": "Introduce a settlement (name and size)",
        "procedimiento": "as_presentar",
        "peso": 4,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:introduce|introducing|present|define|name|detail)\\b.*\\b(?:settlement|village|town|city|metropolis)\\b",
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:reach|reaching|enter|entering|(?:arrive|arriving|get|getting|come|coming|walk|walking|ride|riding|go|going) (?:at|in|into|to))\\b.*\\b(?:settlement|village|town|city|metropolis)\\b"
        ],
        "parametros": {
          "lugar": {
            "texto": "Place",
            "mencion": "#",
            "ultimo": true,
            "aqui": true,
            "editable": true,
            "vacio": "No place"
          }
        }
      },
      {
        "id": "as_evento",
        "texto": "Does anything happen? (settlement)",
        "procedimiento": "as_evento",
        "peso": 6,
        "patrones": [
          "^(?:(?:does|did|will|is|was) )?(?:anything|something)(?: else)? (?:happens?|happened|happening|going on|goes on)\\b.*\\b(?:city|town|village|settlement|metropolis|streets|neighbou?rhood)\\b",
          "\\bevents? (?:in|of) (?:the|a) (?:city|town|village|settlement|metropolis)\\b"
        ],
        "parametros": {
          "probabilidad": {
            "texto": "Probability that something happens?",
            "eje": "oraculo.probabilidad",
            "defecto": "casi_imposible",
            "defecto_opcion": "as_prob_evento"
          }
        }
      },
      {
        "id": "vj_pasa_algo",
        "texto": "Does anything happen? (wilderness)",
        "procedimiento": "vj_evento",
        "peso": 6,
        "patrones": [
          "^(?:(?:does|did|will|is|was) )?(?:anything|something)(?: else)? (?:happens?|happened|happening|going on|goes on)\\b.*\\b(?:road|trail|path|hex|wild|wilderness|forest|woods|mountains?|terrain|journey)\\b"
        ],
        "parametros": {
          "probabilidad": {
            "texto": "Probability that something happens?",
            "eje": "oraculo.probabilidad",
            "defecto": "muy_improbable",
            "defecto_opcion": "vj_prob_evento"
          }
        }
      },
      {
        "id": "mz_pasa_algo",
        "texto": "Does anything happen? (dungeon)",
        "procedimiento": "mz_evento",
        "peso": 6,
        "patrones": [
          "^(?:(?:does|did|will|is|was) )?(?:anything|something)(?: else)? (?:happens?|happened|happening|going on|goes on)\\b.*\\b(?:dungeon|room|corridor|underground)\\b"
        ],
        "parametros": {
          "probabilidad": {
            "texto": "Probability that something happens?",
            "eje": "oraculo.probabilidad",
            "defecto": "probable",
            "defecto_opcion": "mz_prob_evento"
          }
        }
      }
    ],
    "atajos": [
      {
        "texto": "Enter the hex",
        "procedimiento": "vj_entrar",
        "grupo": "Wilderness",
        "descripcion": "When entering a hex: how long it takes to cross, [[Explore]] and [[Does anything happen? (wilderness)]] It is also on the map, on the hex where you are."
      },
      {
        "texto": "Does anything happen? (wilderness)",
        "intencion": "vj_pasa_algo",
        "elegir_antes": true,
        "grupo": "Wilderness",
        "descripcion": "Asks the [[oracle]] whether something happens in this hex and, if so, rolls a description to interpret (this can be changed in Options). “Enter the hex” already asks when you enter: use this if you spend more time in the same hex (another day of wandering, waiting, searching for something)."
      },
      {
        "texto": "Wait a few hours",
        "intencion": "vj_esperar",
        "grupo": "Wilderness",
        "descripcion": "Does anything happen while you wait? Asks the [[oracle]] (normally Very unlikely) and, if so, rolls an event."
      },
      {
        "texto": "Camp",
        "intencion": "ex_campamento",
        "parametros": {
          "probabilidad": "improbable"
        },
        "elegir_antes": true,
        "aviso": "The probability already chosen is the suggested one, but some things may change it: the context, the kind of terrain where you decided to camp, whether there are dangers nearby, whether someone keeps watch, whether your character has good survival skills, etc.",
        "grupo": "Wilderness",
        "descripcion": "Is your rest disturbed? You choose the probability according to the place (Unlikely to begin with) and press “Roll”: it asks the [[oracle]] and, if so, what disturbs the camp."
      },
      {
        "texto": "Travel (a day's journey)",
        "procedimiento": "exp_viaje",
        "grupo": "Wilderness",
        "descripcion": "A whole day in one go, without going hex by hex: [[Weather of the day]], encounters on the way and [[Unmarked settlement]] (according to the population density in Options)."
      },
      {
        "texto": "Explore",
        "intencion": "ex_terreno",
        "grupo": "Wilderness",
        "descripcion": "What you find as you press on, according to the terrain of the current place."
      },
      {
        "texto": "Weather of the day",
        "procedimiento": "exp_clima",
        "grupo": "Wilderness",
        "descripcion": "Rolls the weather of the day."
      },
      {
        "texto": "New dungeon",
        "procedimiento": "mz_nueva",
        "grupo": "Dungeon",
        "descripcion": "Size, type and entrance of a dungeon. Each dungeon keeps its own count of rooms."
      },
      {
        "texto": "Corridor",
        "intencion": "mz_pasillo",
        "grupo": "Dungeon",
        "descripcion": "How a corridor goes on and what is in it."
      },
      {
        "texto": "Behind a door",
        "intencion": "mz_tras_puerta",
        "grupo": "Dungeon",
        "descripcion": "What is on the other side of a door (or a secret one): a corridor, stairs or a room."
      },
      {
        "texto": "Stairs",
        "intencion": "mz_escaleras",
        "grupo": "Dungeon",
        "descripcion": "Go up or down one level by some stairs you found, and what there is when you arrive."
      },
      {
        "texto": "Room",
        "intencion": "mz_sala",
        "grupo": "Dungeon",
        "descripcion": "A new room: what it is like, its exits and its contents. Adds one to the rooms seen."
      },
      {
        "texto": "Does anything happen? (dungeon)",
        "intencion": "mz_pasa_algo",
        "elegir_antes": true,
        "grupo": "Dungeon",
        "descripcion": "Asks the [[oracle]] whether something happens in the dungeon (Likely to begin with, but you choose the probability before rolling) and, if so, rolls a description to interpret."
      },
      {
        "texto": "Find a place",
        "intencion": "loc_buscar",
        "grupo": "Settlement",
        "descripcion": "Look for a specific place (tavern, temple, market…) in the settlement: the difficulty depends on its size."
      },
      {
        "texto": "Random place",
        "intencion": "loc_azar",
        "grupo": "Settlement",
        "descripcion": "A random point of interest of the settlement, according to its size."
      },
      {
        "texto": "Unmarked settlement",
        "intencion": "ex_asentamiento",
        "grupo": "Settlement",
        "descripcion": "A settlement that turns up without being marked on the map."
      },
      {
        "texto": "Tavern",
        "procedimiento": "exp_taberna",
        "grupo": "Settlement",
        "descripcion": "Name of a tavern and who runs it (a new NPC)."
      },
      {
        "texto": "Rumor",
        "procedimiento": "exp_rumor",
        "grupo": "Settlement",
        "descripcion": "A rumor: a word from Plot twists and one from Theme, to interpret; 1 in 10 has to do with an NPC, place or thread in your game."
      },
      {
        "texto": "Introduce the settlement",
        "procedimiento": "as_presentar",
        "grupo": "Settlement",
        "descripcion": "Name, size and two words for what the settlement you are in is like (its size gives its points of interest). Type the name or leave it to chance; the size is chosen by you or at random."
      },
      {
        "texto": "Does anything happen? (settlement)",
        "intencion": "as_evento",
        "elegir_antes": true,
        "grupo": "Settlement",
        "descripcion": "Asks the [[oracle]] (Almost impossible by default) whether something happens in the settlement and, if so, rolls a description to interpret (this can be changed in Options). Use it when the character arrives, spends the night or stays a good while and you want to see whether something occurs; once per arrival or per stretch of time."
      },
      {
        "texto": "Rest",
        "intencion": "ex_campamento",
        "parametros": {
          "probabilidad": "casi_imposible"
        },
        "elegir_antes": true,
        "aviso": "The probability already chosen is the suggested one, but some things may change it: the context, the quality of the tavern or of the place where you rest, how safe the settlement is, whether your character has enemies nearby, etc.",
        "grupo": "Settlement",
        "descripcion": "Is your rest in the settlement disturbed (an inn, a night in the city)? You choose the probability according to how safe the place is (Almost impossible to begin with) and press “Roll”: it asks the [[oracle]] and, if so, what interrupts your rest. It is the same roll as [[Camp]]."
      }
    ]
  },
  "ayuda": {
    "guia": {
      "titulo": "Exploration: map, travel, dungeons and settlements",
      "intro": "Everything about exploring is here: the **hex map**, travel hex by hex, dungeons and settlements. It uses its own tables, those of the NPC and Words by topic packs, and the Basic oracle. What you discover is written down in the **Places** list in the panel; the map is another way of seeing it. In the steps, **👤 You** is what you do and **⚙ The Adventure Table** is what happens by itself.",
      "secciones": [
        {
          "titulo": "How it is organized",
          "texto": "There are three levels, one inside the other:\n\n**Map hex**: a hexagon with a four-digit code (column + row, for example `0304`; to the left of the center or above it they carry a “-”, like `-01-02`), with its terrain and its main feature (forest, river, settlement…). If the feature is a terrain (a swamp, some hills), that is the terrain of the hex.\n\n**Point of interest**: a place inside another, like a tavern inside a town or a dungeon room you want to remember. Its “Inside” is chosen on its sheet. If you write it down while you are in a dungeon, it goes inside the dungeon and in the room where you are (golden on the plan); the room can be changed from its sheet.\n\n**Dungeon**: it also goes inside a hex.\n\nEverything is edited on the sheet of the place (tap its name in the panel). Different details are asked for depending on the “Type” you choose."
        },
        {
          "titulo": "Building the world",
          "texto": "**👤 You:** open the **🗺 Hex map** (above the Places list) and press **Generate a map…**. To discover the world as you play, choose **“Only the terrain of each hex”** and tick **Fog** on the map.\n**⚙ The Adventure Table:** writes down the hexes with their terrain (and their features, if you chose more). With the fog, everything stays grey until you go through it, and what each hex holds comes up when you enter.\n\nWhat you had already written down isn't touched, and **Undo** deletes what was generated (except hexes with a log). You can also write down hexes by hand: tap an empty hexagon, type what is there and press **Write down**.",
          "tutorial": "mapa"
        },
        {
          "titulo": "A day of travel, step by step",
          "texto": "**1. At the start of the day**\n**👤 You:** press **Weather of the day** (“Exploration” menu, Wilderness group).\n**⚙ The Adventure Table:** rolls the weather and writes it down in the journal.\n\n**2. Choose where to go**\n**👤 You:** on the map, tap the neighboring hex you are heading to.\n**⚙ The Adventure Table:** below the map it shows you what you know about it. Nothing is rolled yet.\n\n**3. Enter**\n**👤 You:** press **🎲 Enter the hex** (it doesn't appear on the hex where you already are). If you only want to move your mark without rolling anything, use **📍 Move here**.\n**⚙ The Adventure Table:** puts your 📍 in that hex (with the fog, it brings it into view and shows the terrain of its 6 neighbors; if you reached the edge, the map grows), closes the map and writes down in the journal how long it takes to cross, the first time what its feature is like (a river, a lake, a ravine, a place of interest, a grove, a glade, cleared land or crags: it stays in its **What it is like** field, and the **🔎 What it is like** button rolls it again, warning you before replacing what was there), what you find (it rolls **Explore**) and whether something happens: it asks the oracle (**Very unlikely** by default; it can be changed in **Options**) and, if the answer is yes, it rolls the event.\n\n**4. If you find something**\n**⚙ The Adventure Table:** if it could be a dungeon (a lair, some ruins, a cave, a tomb…), it asks you whether it is one; if it is some other place, it offers to write it down in Places.\n**👤 You:** answer yes or no, and accept or discard what it offers. If it is a dungeon, The Adventure Table runs **New dungeon** and writes it down inside that hex.\n\n**5. Stop**\n**👤 You:** press **Camp** at night or **Wait a few hours**, and choose how likely it is that something happens (Very unlikely by default).\n**⚙ The Adventure Table:** asks the oracle and, if the answer is yes, rolls what happens.\n\n**Travel (a day's journey)** is still available to resolve a whole day in one go, without going hex by hex.",
          "ejemplos": [
            "What is the weather like today?",
            "I enter the hex",
            "I wait a few hours",
            "I camp"
          ]
        },
        {
          "titulo": "How long it takes to cross a hex",
          "texto": "Meant for hexes of ~8 km (**Explore** is made for one roll every ~8 km). **Enter the hex** tells you, according to the terrain:\n\n**Easy terrain** (grassland, coast, road): **3 hours** per hex, about 4 a day.\n\n**Difficult terrain** (forest, hills, desert, arctic): **6 hours**, about 2 a day.\n\n**Very difficult terrain** (mountains, swamp, dense jungle): **12 hours**, 1 a day.\n\n**Sea** (by boat): **3 hours**, like easy terrain.\n\nIf the feature of the hex is a terrain (a swamp, some hills), that one counts.\n\n**👤 You** keep track of the hours: The Adventure Table says how long each hex takes, but it doesn't add up the hours of the day or tell you when night falls. If your game has travel rules of its own, those take precedence."
        },
        {
          "titulo": "Scenes during a journey",
          "texto": "**👤 You** open and close scenes (**New scene** and **End scene**): The Adventure Table doesn't do it by itself. What follows is a suggestion, not a rule.\n\nA scene is **a stretch with a purpose**, not a day. It closes when that purpose has been resolved or when you jump a good way in time or place.\n\n**A quiet journey is a single scene**, even if it lasts several days (e.g. “Journey from Grey Harbor to the Tower”). Closing a scene per day would fill the game with scenes where nothing happened.\n\n**If an event matters:** close the journey scene, open one for the encounter and, when it ends, another to travel on. If it is minor, tell it in a note within the same scene.\n\n**Open a new scene** when you set out on a journey, when you arrive at a place where you are going to interact or when you enter a dungeon."
        },
        {
          "titulo": "Filling in a hex with rolls",
          "texto": "**👤 You:** on an empty hex (not written down), choose the terrain and press **🎲 Roll this hex**.\n**⚙ The Adventure Table:** rolls what there is according to the terrain and writes it down. In hexes that already have something, you discover what is inside by entering (Explore)."
        },
        {
          "titulo": "Dungeon",
          "texto": "**👤 You:** start with **New dungeon**. Then, as you advance, press whatever applies: **Corridor**, **Door**, **Behind a door**, **Room** or **Stairs**, and **Does anything happen?** each time you spend a while inside.\n**⚙ The Adventure Table:** rolls the size, the type and the entrance; then, what each corridor, door or room holds. It draws every room, corridor and staircase on a plan (tap the picture that appears in the journal to open it). In the panel it counts the rooms seen against the total: while some are missing, it doesn't let the dungeon close (it rolls again the room or corridor that would close the last exit), and when you go past it, it tells you there are no more doors. With **Does anything happen?** it asks the oracle whether something turns up.",
          "ejemplos": [
            "I enter the dungeon",
            "I go down the corridor",
            "I open the door",
            "I enter the room"
          ],
          "tutorial": "mazmorra"
        },
        {
          "titulo": "Settlements",
          "texto": "Each settlement is a map hex with a **name** and a **size**. The size decides how many **points of interest** (inns, temples, shops…) it can have: Camp 4, Village 8, Town 10, City 12, Metropolis 20. Those points are the **Area Table**: the places written down “inside” the settlement (in the panel you see “Points of interest: 3/12”).\n\n**1. On arrival**\n**👤 You:** enter the hex (**Enter the hex** offers it by itself if it is missing) or press **🏘 Introduce the settlement** on the sheet of the hex. Type the name (or choose 🎲 At random) and choose the size (or 🎲 At random).\n**⚙ The Adventure Table:** gives the hex its name and size and says how many points of interest it holds. If it had already been introduced, it asks whether you want to replace it with a new one and, if you say yes, it asks you to confirm: the previous one disappears (a note stays on the hex) and its points of interest are crossed out.\n\n**2. Look for a point of interest**\n**👤 You:** **Find a place** if you are after something specific (an inn, a bank…), or **Random place** to see what you come across.\n**⚙ The Adventure Table:** first it checks whether there is room in the Area Table. If it is full, it shows you the ones taken and you choose which to **free up** (it stays crossed out, as history, and no longer takes up a slot). Then it rolls: **Find a place** is 1d20 against a difficulty that depends on the size and the type of place (failing doesn't mean it doesn't exist, only that you didn't find it); **Random place** is 1d100 according to the size. If something turns up, it offers to write it down inside the settlement.\n**👤 You:** accept the suggestion and give it a name: from then on it takes up a slot in the Area Table.\n\n**3. See the place**\n**👤 You:** the sheet of the place has the suggested rolls: **What it is like inside** gives two words for what a home or a shop is like; **Tavern** puts together a whole tavern.\n**⚙ The Adventure Table:** rolls the tables and leaves the result in the journal.\n\n**4. Buy or hire**\n**👤 You:** if you want to know whether a trader has something, or how good it is, ask the **Oracle** (“Do they have a sword?”).\n\n**5. Events**\n**👤 You:** **Does anything happen?**, or use the Oracle and the meaning tables by hand.\n**⚙ The Adventure Table:** asks the oracle (Almost impossible by default; the probability is chosen before rolling or changed in **Options**) and, if the answer is yes, rolls an event.\n\n**Others:** **Rumor** says what a rumor is about; **Unmarked settlement** is one that turns up without being on your map (use Introduce afterwards to name it).",
          "ejemplos": [
            "I introduce the city",
            "I look for an inn in the city",
            "I wander around the city",
            "I go into the tavern",
            "I listen for rumors"
          ]
        },
        {
          "titulo": "If your paper map is numbered differently",
          "texto": "Above the map you can change the orientation of the hexagons and which columns (or rows) sit half a hex lower, to match your map. It is remembered for this game. The mouse wheel zooms, and dragging the background moves you around."
        },
        {
          "titulo": "What it doesn't resolve",
          "texto": "Enemy difficulty, loot and encounters stay as text to interpret with the rules of your game. The Adventure Table doesn't resolve combat. The season of the year, the population density, the activity of the dungeons and the probability of events can be changed in **Options**."
        }
      ]
    },
    "tutoriales": {
      "mapa": {
        "titulo": "Making and using the map",
        "descripcion": "Generate a map, find your place on it and explore. The windows open by themselves; try each thing as you follow the steps.",
        "pasos": [
          {
            "titulo": "Places live here",
            "texto": "Everything you know about the world is written down in the **Places** list. The hex map is a way of seeing the places that have a code. If the list is folded, open it with a click on its title.",
            "donde": "seccion:lista:lugares",
            "abrir": "cerrar"
          },
          {
            "titulo": "The map button",
            "texto": "This button (**🗺 Hex map**) opens the map.",
            "donde": "css:.mapa-btn",
            "abrir": "cerrar"
          },
          {
            "titulo": "An empty map",
            "texto": "This is what the map looks like while there are no hexes. The **?** next to the title explains the basics. There are two ways to fill it: generate a whole map or write down hexes by hand.",
            "donde": "css:.mapa-config",
            "abrir": "mapa:lugares"
          },
          {
            "titulo": "Generate a map",
            "texto": "**Generate a map…** creates hexes with random terrain and features. What you had already written down isn't touched.",
            "donde": "css:[data-generar-mapa]",
            "abrir": "mapa:lugares"
          },
          {
            "titulo": "Choosing how it is generated",
            "texto": "Here you choose the size (columns and rows), how much of each hex is filled in (only the terrain, the essentials or more), the size of the regions and how many notable features there are, and whether there is sea or rivers. The values it comes with already give a reasonable map: press **Generate** when you want to try it.",
            "donde": "css:#form-mapa-generar",
            "abrir": "generar-mapa:lugares"
          },
          {
            "titulo": "Moving around the map",
            "texto": "Tap a hexagon to see its sheet. Dragging the background moves you around and the mouse wheel zooms. The colors show the main feature of each hex (the key is below). If you haven't generated or written down anything yet, the map looks empty: go back one step and generate it.",
            "donde": "css:.mapa-lienzo",
            "abrir": "mapa:lugares"
          },
          {
            "titulo": "Saying where you are",
            "texto": "Tap a hexagon and press **🎲 Enter the hex**: it moves you there and rolls how long it takes and Explore; before seeing it you choose the probability of “Does anything happen?” (the suggested one comes chosen; you can also skip it) and everything appears together (**📍 Move here** only moves your mark, without rolling). **📍 My location** centers the map where you are.\n\nWith **Fog** ticked, whatever you haven't been through looks grey: when you move, the hex comes into view and its neighbors show their terrain.",
            "donde": "css:[data-ir-aqui]",
            "abrir": "mapa:lugares"
          },
          {
            "titulo": "Matching your own map",
            "texto": "If your paper map is numbered differently, change the orientation of the hexagons here and which ones sit half a hex lower. It is remembered for this game.",
            "donde": "css:[data-mapa-cfg=\"orientacion\"]",
            "abrir": "mapa:lugares"
          },
          {
            "titulo": "Entering from the menu",
            "texto": "**Enter the hex** is also in the menu, under *Wilderness*, next to **Weather of the day**, **Wait a few hours** and **Camp**. It uses the hex where you are.",
            "donde": "atajo:Enter the hex",
            "abrir": "cerrar",
            "ejemplo": "I enter the hex"
          },
          {
            "titulo": "Searching inside a settlement",
            "texto": "When you reach a town or a city, **Find a place** and **Random place** help you find inns, temples, markets… according to the size of the settlement.",
            "donde": "atajo:Find a place"
          }
        ]
      },
      "mazmorra": {
        "titulo": "Exploring a dungeon",
        "descripcion": "How to start a dungeon, roll what turns up as you go and see the plan.",
        "pasos": [
          {
            "titulo": "Start here",
            "texto": "**New dungeon** rolls the size, the type and the entrance. Each dungeon keeps its own count of rooms. Roll it once, when you go in.",
            "donde": "atajo:New dungeon",
            "abrir": "cerrar"
          },
          {
            "titulo": "Advance by rolling",
            "texto": "From the entrance on, you roll what turns up: **Corridor**, **Door**, **Behind a door**, **Room**, **Stairs**. They are all in the same menu, under the heading *Dungeon*.",
            "donde": "atajo:Room",
            "ejemplo": "I go down the corridor"
          },
          {
            "titulo": "The plan",
            "texto": "Every roll of a room, corridor or staircase is drawn by itself. A picture of the plan appears in the journal with the new part highlighted: tap it to open it full size. If you haven't rolled anything yet, there is no picture to show: try the previous steps first.",
            "donde": "css:.mz-foto",
            "abrir": "cerrar"
          },
          {
            "titulo": "Looking and arranging",
            "texto": "On the large plan you can move rooms and doors (by unlocking the padlock), place tokens, zoom and undo the last thing. Each square is 3 meters. If there is no dungeon yet, it looks empty here.",
            "donde": "css:.mz-barra",
            "abrir": "mazmorra"
          },
          {
            "titulo": "Counting rooms",
            "texto": "The panel keeps count of *Rooms seen* against *Dungeon rooms*. When you go past the total, The Adventure Table tells you there are no more doors. And the other way round: while there are rooms left to see, if a room with no new exits or a dead-end corridor would close the last unexplored exit on the plan, it is rolled again (the line of the roll says why).",
            "donde": "seccion:valores:exploracion",
            "abrir": "cerrar"
          },
          {
            "titulo": "Time goes by",
            "texto": "**Does anything happen?** asks the oracle whether something happens in the dungeon (Likely to begin with; it can be changed in **Options**). If the answer is yes, it rolls whatever “What is rolled when something happens…” says. Use it each time you spend a while inside. When you enter a room or go along a corridor it already asks you before showing the result, with a suggested probability of its own (Unlikely for rooms, Very unlikely for corridors): change it if needed (or choose to skip the roll), press “Roll” and everything appears together. And **Encounter** and **Start conflict** are on the sheet for when something to fight turns up.",
            "donde": "atajo:Does anything happen? (dungeon)"
          }
        ]
      }
    },
    "sugerencias": [
      {
        "id": "mapa_vacio",
        "titulo": "The map is empty",
        "cuando": {
          "evento": "mapa-abierto"
        },
        "lista_vacia": "lugares",
        "texto": "You can **Generate a map…** (above) or tap a hexagon and write down what is there. Would you like to be shown step by step?",
        "tutorial": "mapa"
      },
      {
        "id": "mapa_generado",
        "titulo": "Map ready",
        "cuando": {
          "evento": "mapa-generado"
        },
        "texto": "Now tap a hexagon and press **📍 Move here** to say where your character is. If you want to discover the world little by little, tick **Fog** above."
      },
      {
        "id": "ubicacion_puesta",
        "titulo": "Now I know where you are",
        "cuando": {
          "evento": "ubicacion-cambiada"
        },
        "texto": "Your 📍 mark is here now (without rolling anything). To travel, tap a neighboring hex and press **🎲 Enter the hex**: it moves you, says how long it takes to cross and rolls Explore; before seeing it you choose the probability of “Does anything happen?” (or skip it) and everything appears together. If it is the start of the day, roll **Weather of the day** first.",
        "ejemplo": "What is the weather like today?"
      },
      {
        "id": "tras_busqueda",
        "titulo": "What next",
        "cuando": {
          "intencion": "loc_buscar"
        },
        "texto": "If the place that came up suits you, accept the suggestion to write it down that appears below the roll: it stays inside the settlement."
      },
      {
        "id": "mazmorra_lista",
        "titulo": "What next",
        "cuando": {
          "procedimiento": "mz_nueva"
        },
        "texto": "Dungeon ready. Now roll **Corridor**, **Door** or **Room** (*Exploration* menu) to start drawing the plan.",
        "ejemplo": "I go down the corridor",
        "tutorial": "mazmorra"
      }
    ]
  }
});
