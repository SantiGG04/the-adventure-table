// Versión en inglés de pnj.js: los mismos ids y la misma estructura, con otros textos. Si cambia uno, cambia el otro.
Narrador.paquete({
  "formato": 1,
  "id": "pnj-en",
  "nombre": "NPC (create an NPC, conversation, names and character words)",
  "nombre_corto": "NPC",
  "version": "1.2.0",
  "idioma": "en",
  "licencia": "free — original content of the project",
  "fuente": "Original to the project: names, appearance, identity, motivations and personality in words, Create an NPC and Conversation.",
  "requiere": [
    "basico-en"
  ],
  "tablas": {
    "pn_silabas": {
      "nombre": "Name syllables",
      "tipo": "simple",
      "dado": "d100",
      "respuesta": true,
      "grupo": "NPC",
      "sinonimos": [
        "syllables",
        "name syllables"
      ],
      "nota": "The project's own table (it doesn't come from any book). Two or three are joined to make up a name (NPCs, villages, places). Those without a vowel (Br, Th…) are given one when the name is put together.",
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
      "nombre": "A person's appearance",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "NPC",
      "palabras": true,
      "tipo_interpretacion": "persona",
      "procedimiento": "pn_dos_palabras",
      "sinonimos": [
        "person's appearance",
        "npc appearance",
        "appearance of a person"
      ],
      "nota": "The project's own table (it doesn't come from any book). Roll two and interpret them together. Gender-neutral: they work for anyone.",
      "lista": [
        "Scar",
        "Freckles",
        "Grey hair",
        "Bald head",
        "Beard",
        "Mustache",
        "Braids",
        "Curls",
        "Wild mane",
        "Shaved head",
        "Pale eyes",
        "Unblinking stare",
        "Eyepatch",
        "Bushy eyebrows",
        "Broken nose",
        "Smile",
        "Metal tooth",
        "Cracked lips",
        "Wrinkles",
        "Weathered skin",
        "Pallor",
        "Tattoos",
        "Painted face",
        "Marks on the skin",
        "Mole",
        "Burn",
        "Calloused hands",
        "Stained fingers",
        "Long nails",
        "Missing finger",
        "Towering height",
        "Short stature",
        "Heavyset",
        "Skin and bones",
        "Potbelly",
        "Broad shoulders",
        "Hunched back",
        "Limp",
        "Walking stick",
        "Nimble step",
        "Elegance",
        "Rags",
        "Uniform",
        "Patched clothes",
        "Hood",
        "Hat",
        "Cloak",
        "Headscarf",
        "Worn boots",
        "Bare feet",
        "Jewels",
        "Rings",
        "Amulet",
        "Earrings",
        "Badge",
        "Bright colors",
        "All in black",
        "All in white",
        "Furs",
        "Leather",
        "Perfume",
        "Smells of smoke",
        "Strong smell",
        "Spotless",
        "Grime",
        "Mud",
        "Ink stains",
        "Soot",
        "Dried blood",
        "Dust of the road",
        "Deep voice",
        "Soft voice",
        "Accent",
        "Stammer",
        "Easy laugh",
        "Few words",
        "Cough",
        "Nervous tic",
        "Sweeping gestures",
        "Stillness",
        "Youth",
        "Old age",
        "Beauty",
        "Hard features",
        "Fine features",
        "Rough features",
        "Foreign air",
        "Looks like someone you know",
        "Sad eyes",
        "Tired eyes",
        "An animal",
        "A tool",
        "A book",
        "Heavy bag",
        "An instrument",
        "A flower",
        "Pipe",
        "Bandage",
        "A letter",
        "A key"
      ]
    },
    "pn_identidad": {
      "nombre": "Identity: what they do",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "NPC · Characters",
      "palabras": true,
      "tipo_interpretacion": "persona",
      "procedimiento": "pn_dos_palabras",
      "sinonimos": [
        "identity",
        "occupation",
        "trade",
        "what they do for a living"
      ],
      "temas": [
        "^((?:what|which|how(?! (?:far|long|many|much|often|old|soon)\\b)|describe|tell me about|tell me)\\b.*?\\b(?:occupations?|trades?(?! (?:goods|routes?))|professions?|jobs?|identity|line of work))\\b",
        "^(what (?:do|does|did)\\b.*?\\bfor a living)\\b",
        "^(what (?:kind of )?work (?:do|does|did))\\b"
      ],
      "nota": "The project's own table (it doesn't come from any book). Roll two words and interpret them together. Gender-neutral: they work for anyone.",
      "lista": [
        "Blacksmith",
        "Carpenter",
        "Mason",
        "Potter",
        "Weaver",
        "Tailor",
        "Cobbler",
        "Tanner",
        "Baker",
        "Butcher",
        "Fisher",
        "Hunter",
        "Shepherd",
        "Farmhand",
        "Woodcutter",
        "Miner",
        "Stonecutter",
        "Miller",
        "Beekeeper",
        "Winemaker",
        "Merchant",
        "Peddler",
        "Smuggler",
        "Moneylender",
        "Money changer",
        "Porter",
        "Carter",
        "Sailor",
        "Ferry pilot",
        "Guide",
        "Physician",
        "Herbalist",
        "Midwife",
        "Barber",
        "Apothecary",
        "Embalmer",
        "Gravedigger",
        "Caretaker",
        "Beggar",
        "Almshouse",
        "Priest",
        "Cloister",
        "Prophet",
        "Witch",
        "Alchemist",
        "Astrologer",
        "Fortune-teller",
        "Exorcist",
        "Pilgrim",
        "Preacher",
        "Militia recruit",
        "Guard",
        "Sellsword",
        "Horse soldier",
        "Archer",
        "Spy",
        "Assassin",
        "Bodyguard",
        "Jailer",
        "Executioner",
        "Noble",
        "Courtier",
        "Diplomat",
        "Tax collector",
        "Scribe",
        "Lawyer",
        "Judge",
        "Messenger",
        "Herald",
        "Servant",
        "Musician",
        "Actor",
        "Poet",
        "Painter",
        "Sculptor",
        "Juggler",
        "Storyteller",
        "Dancer",
        "Gambler",
        "Acrobat",
        "Scholar",
        "Teacher",
        "Librarian",
        "Copyist",
        "Mapmaker",
        "Stargazer",
        "Inventor",
        "Clockmaker",
        "Jeweler",
        "Glassblower",
        "Thief",
        "Swindler",
        "Forger",
        "Looter",
        "Pirate",
        "Bandit",
        "Bounty hunter",
        "Exile",
        "Retired",
        "Nothing known"
      ]
    },
    "pn_motivaciones": {
      "nombre": "Motivation: what they want",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "NPC · Characters",
      "palabras": true,
      "tipo_interpretacion": "persona",
      "procedimiento": "pn_dos_palabras",
      "sinonimos": [
        "motivations",
        "motivation",
        "what they want"
      ],
      "temas": [
        "^((?:what|which|how(?! (?:far|long|many|much|often|old|soon)\\b)|describe|tell me about|tell me)\\b.*?\\b(?:motivations?|motives?|goals?|aims?|purpose))\\b",
        "^((?:and )?what (?:(?:do|does|did|would|could)\\b.*?\\b(?:want|seek|desire|wish for|hope for|look for)|(?:is|are|was|were)\\b.*?\\b(?:looking for|after|hoping for)|(?:drives?|moves?|motivates?)))\\b"
      ],
      "nota": "The project's own table (it doesn't come from any book). Roll two words and interpret them together. Gender-neutral: they work for anyone.",
      "lista": [
        "Revenge",
        "Wealth",
        "Power",
        "Fame",
        "Love",
        "Freedom",
        "Justice",
        "Knowledge",
        "Safety",
        "Survival",
        "Protect someone",
        "Find someone",
        "Escape something",
        "Pay off a debt",
        "Keep a promise",
        "Get something back",
        "Hide something",
        "Prove something",
        "Redemption",
        "Be forgiven",
        "Faith",
        "Duty",
        "Honor",
        "Loyalty",
        "Ambition",
        "Greed",
        "Envy",
        "Jealousy",
        "Fear",
        "Guilt",
        "Curiosity",
        "Adventure",
        "Boredom",
        "Pleasure",
        "Rest",
        "Home",
        "Family",
        "Inheritance",
        "Bloodline",
        "Tradition",
        "Change",
        "Order",
        "Chaos",
        "Destruction",
        "Creation",
        "Beauty",
        "Truth",
        "Deceit",
        "Secret",
        "Silence",
        "Recognition",
        "Respect",
        "Obedience",
        "Rebellion",
        "Independence",
        "Belonging",
        "Friendship",
        "Company",
        "Solitude",
        "Peace",
        "War",
        "Victory",
        "A rival's downfall",
        "Rising in rank",
        "Land of their own",
        "Title",
        "Marriage",
        "Children",
        "Health",
        "A cure",
        "Immortality",
        "Eternal youth",
        "Oblivion",
        "Remembrance",
        "Atonement",
        "Punishment",
        "Purification",
        "Prophecy",
        "Destiny",
        "Mission",
        "Quick money",
        "Food",
        "Shelter",
        "An object",
        "A place",
        "A person",
        "A name",
        "An answer",
        "Proof",
        "A map",
        "Outrun the past",
        "Go back home",
        "Outdo someone",
        "Please someone",
        "Betray someone",
        "Save the village",
        "Break a curse",
        "Win a bet",
        "Be remembered",
        "No choice in the matter"
      ]
    },
    "pn_personalidad": {
      "nombre": "Personality",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "NPC · Characters",
      "palabras": true,
      "tipo_interpretacion": "persona",
      "procedimiento": "pn_dos_palabras",
      "sinonimos": [
        "personality",
        "temperament"
      ],
      "temas": [
        "^((?:what|which|how(?! (?:far|long|many|much|often|old|soon)\\b)|describe|tell me about|tell me)\\b.*?\\b(?:personalit(?:y|ies)|temperament|demeanou?r))\\b",
        "^(how (?:do|does|did)\\b.*?\\b(?:behave|act)|what (?:kind|sort|type) of (?:person|people|man|woman))\\b"
      ],
      "nota": "The project's own table (it doesn't come from any book). Roll two words and interpret them together. Gender-neutral: they work for anyone.",
      "lista": [
        "Pride",
        "Humility",
        "Patience",
        "Impatience",
        "Bravery",
        "Cowardice",
        "Generosity",
        "Stinginess",
        "Honesty",
        "Cunning",
        "Loyalty",
        "Distrust",
        "Joy",
        "Sadness",
        "Calm",
        "Nerves",
        "Curiosity",
        "Indifference",
        "Tenderness",
        "Toughness",
        "Ambition",
        "Laziness",
        "Discipline",
        "Messiness",
        "Caution",
        "Recklessness",
        "Stubbornness",
        "Meekness",
        "Grudges",
        "Forgiveness",
        "Irony",
        "Seriousness",
        "Humor",
        "Melancholy",
        "Enthusiasm",
        "Cynicism",
        "Naivety",
        "Wisdom",
        "Vanity",
        "Modesty",
        "Courtesy",
        "Rudeness",
        "Shyness",
        "Cheek",
        "Long silences",
        "Chatter",
        "Secrets",
        "Bluntness",
        "Lies",
        "Exaggeration",
        "Faith",
        "Superstition",
        "Skepticism",
        "Zealotry",
        "Tolerance",
        "Prejudice",
        "Compassion",
        "Cruelty",
        "Sense of justice",
        "Vengefulness",
        "Jealousy",
        "Envy",
        "Admiration",
        "Gratitude",
        "Ingratitude",
        "Fearfulness",
        "Anxiety",
        "Confidence",
        "Arrogance",
        "Insecurity",
        "Gluttony",
        "Austerity",
        "Luxury",
        "Cleanliness",
        "Carelessness",
        "Punctuality",
        "Absent-mindedness",
        "Long memory",
        "Forgetfulness",
        "Obsession",
        "Thirst for adventure",
        "Routine",
        "Soft spot for animals",
        "Fondness for children",
        "Contempt",
        "Nobility",
        "Mischief",
        "Flirting",
        "Coldness",
        "Warmth",
        "Quirks",
        "Pet peeves",
        "Rituals",
        "Lucky charms",
        "Collecting",
        "Wagers",
        "Drink",
        "Singing",
        "Prayers",
        "Contradiction"
      ]
    },
    "pn_personajes": {
      "nombre": "Characters (empty)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "NPC · Characters",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "The project's own table, still without words: it is here to be seen and filled in when needed.",
      "lista": [
        "It has no words yet: if you need it, it can be written."
      ]
    },
    "pn_acciones_combate": {
      "nombre": "Actions in combat (empty)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "NPC · Characters",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "The project's own table, still without words: it is here to be seen and filled in when needed.",
      "lista": [
        "It has no words yet: if you need it, it can be written."
      ]
    },
    "pn_acciones": {
      "nombre": "Actions (empty)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "NPC · Characters",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "The project's own table, still without words: it is here to be seen and filled in when needed.",
      "lista": [
        "It has no words yet: if you need it, it can be written."
      ]
    },
    "pn_trasfondo": {
      "nombre": "Background (empty)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "NPC · Characters",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "The project's own table, still without words: it is here to be seen and filled in when needed.",
      "lista": [
        "It has no words yet: if you need it, it can be written."
      ]
    },
    "pn_conversaciones": {
      "nombre": "Conversations (empty)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "NPC · Characters",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "The project's own table, still without words: it is here to be seen and filled in when needed.",
      "lista": [
        "It has no words yet: if you need it, it can be written."
      ]
    },
    "pn_descriptores": {
      "nombre": "Descriptors (empty)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "NPC · Characters",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "The project's own table, still without words: it is here to be seen and filled in when needed.",
      "lista": [
        "It has no words yet: if you need it, it can be written."
      ]
    },
    "pn_habilidades": {
      "nombre": "Skills (empty)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "NPC · Characters",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "The project's own table, still without words: it is here to be seen and filled in when needed.",
      "lista": [
        "It has no words yet: if you need it, it can be written."
      ]
    },
    "pn_rasgos": {
      "nombre": "Traits and flaws (empty)",
      "tipo": "simple",
      "dado": "d1",
      "grupo": "NPC · Characters",
      "vacia": true,
      "procedimiento": "pn_vacia",
      "nota": "The project's own table, still without words: it is here to be seen and filled in when needed.",
      "lista": [
        "It has no words yet: if you need it, it can be written."
      ]
    },
    "pn_animo": {
      "nombre": "Mood in the conversation",
      "tipo": "cruzada",
      "dado": "d100",
      "grupo": "NPC · Conversation",
      "sinonimos": [
        "npc mood",
        "npc humor",
        "mood in the conversation"
      ],
      "nota": "The project's own table (it doesn't come from any book). How the NPC is in this talk, from most closed (Curt) to most open (Enthusiastic), depending on their relationship with your character. Used by Conversation (also for the bias of the NPC's action).",
      "ejes": [
        {
          "id": "relacion",
          "texto": "Relationship",
          "de": "entrada.relacion",
          "defecto": "neutral",
          "nota": "No synonyms on purpose: the relationship comes from the NPC's sheet or is chosen on the chip, not from the text.",
          "valores": [
            {
              "id": "aliado",
              "texto": "Ally",
              "sinonimos": []
            },
            {
              "id": "amistoso",
              "texto": "Friendly",
              "sinonimos": []
            },
            {
              "id": "neutral",
              "texto": "Neutral",
              "sinonimos": []
            },
            {
              "id": "desconfiado",
              "texto": "Wary",
              "sinonimos": []
            },
            {
              "id": "enemigo",
              "texto": "Enemy",
              "sinonimos": []
            }
          ]
        }
      ],
      "resultados": [
        {
          "id": "cortante",
          "texto": "Curt",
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
          "texto": "Impatient",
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
          "texto": "Reluctant",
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
          "texto": "Distant",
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
          "texto": "Indifferent",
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
          "texto": "Kind",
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
          "texto": "Talkative",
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
          "texto": "Enthusiastic",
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
      "nombre": "What they bring to the talk",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "NPC · Conversation",
      "tipo_interpretacion": "conversacion",
      "sinonimos": [
        "what they bring to the talk"
      ],
      "nota": "The project's own table (it doesn't come from any book). One word for what the NPC puts on the table. In groups of ten: 1-10 hostile; 11-20 defiant; 21-30 calculating; 31-40 fearful; 41-50 evasive; 51-60 curious; 61-70 friendly; 71-80 urgent; 81-90 solemn; 91-100 melancholic.",
      "lista": [
        "Threat",
        "Ultimatum",
        "Accusation",
        "Demand",
        "Revenge",
        "Old grudge",
        "Provocation",
        "Humiliation",
        "Insult",
        "Betrayal",
        "Pride",
        "Duel",
        "Dare",
        "Feat",
        "Strength",
        "Courage",
        "Bravado",
        "Prize",
        "Rematch",
        "Rivalry",
        "Profit",
        "Price",
        "Advantage",
        "Condition",
        "Partner",
        "Risk",
        "Contract",
        "Trade",
        "Bribe",
        "Offer",
        "Danger",
        "Flight",
        "Hiding place",
        "Protection",
        "Pursuer",
        "Nightmare",
        "Warning",
        "Omen",
        "Captivity",
        "Witness",
        "Excuse",
        "Silence",
        "Lie",
        "Alibi",
        "Pretext",
        "Half-truth",
        "Cover-up",
        "Contradiction",
        "False lead",
        "Misunderstanding",
        "Question",
        "Rumor",
        "News",
        "Origins",
        "Custom",
        "Mystery",
        "Foreigner",
        "Suspicion",
        "Discovery",
        "Destiny",
        "Advice",
        "Favor",
        "Invitation",
        "Gift",
        "Praise",
        "Shared secret",
        "Help",
        "Reunion",
        "Hospitality",
        "Recommendation",
        "Urgency",
        "Deadline",
        "Message",
        "Errand",
        "Emergency",
        "Request",
        "Departure",
        "Chase",
        "Remedy",
        "Search",
        "Oath",
        "Duty",
        "Mandate",
        "Tradition",
        "Bloodline",
        "Rite",
        "Sacrifice",
        "Ceremony",
        "Ancestors",
        "Pact",
        "Lost youth",
        "Loss",
        "Home",
        "Memory",
        "Decline",
        "Empty chair",
        "Regret",
        "Nostalgia",
        "Exile",
        "Homecoming"
      ]
    },
    "pn_tema": {
      "nombre": "What they want to talk about",
      "tipo": "simple",
      "dado": "d100",
      "grupo": "NPC · Conversation",
      "tipo_interpretacion": "conversacion",
      "sinonimos": [
        "topic of the conversation",
        "what they want to talk about",
        "npc focus"
      ],
      "nota": "The project's own table (it doesn't come from any book). The topic of the talk. In Conversation, if the d100 comes up double (11, 22… 99, 100) the NPC also does something (NPC action during the conversation).",
      "lista": [
        "Your character",
        "Your companions",
        "Family matters",
        "A friend",
        "A rival",
        "A love",
        "The neighbors",
        "Someone missing",
        "The outsiders",
        "Someone dead",
        "A traitor",
        "The authorities",
        "The soldiers",
        "The merchants",
        "Religion",
        "The powerful",
        "The poor",
        "A mentor",
        "An heir",
        "A prisoner",
        "The road",
        "The city",
        "The border",
        "The countryside",
        "The wilds",
        "Distant lands",
        "A forbidden place",
        "A sacred place",
        "A refuge",
        "Their home",
        "A forgotten place",
        "A journey",
        "Money",
        "Weapons",
        "A document",
        "Something valuable",
        "Something lost",
        "Something stolen",
        "Something magical",
        "Supplies",
        "An animal",
        "Ancient lore",
        "Their health",
        "Goods",
        "A debt",
        "A crime",
        "A feast",
        "A wedding",
        "A funeral",
        "An illness",
        "The war",
        "Taxes",
        "A law",
        "A trial",
        "A business deal",
        "A bet",
        "An inheritance",
        "A fight",
        "A robbery",
        "A promise",
        "A punishment",
        "A choice",
        "A birth",
        "A job",
        "An accident",
        "An alliance",
        "A dispute",
        "A catastrophe",
        "A plan",
        "A visit",
        "The weather",
        "The harvest",
        "The gods",
        "Magic",
        "A prophecy",
        "A legend",
        "A dream",
        "The past",
        "The future",
        "Death",
        "What they fear",
        "What is fair",
        "Being free",
        "A matter of honor",
        "Reputation",
        "A secret",
        "Gossip",
        "A sign",
        "Monsters",
        "Great ambitions",
        "Matters of faith",
        "Riches",
        "Going hungry",
        "Law and order",
        "Where loyalties lie",
        "Asking forgiveness",
        "Making peace",
        "Good or bad luck",
        "The truth",
        "The unknown"
      ]
    },
    "pn_conv_accion": {
      "nombre": "NPC action during the conversation (2d12)",
      "tipo": "cruzada",
      "dado": "2d12",
      "grupo": "NPC · Conversation",
      "sinonimos": [
        "npc action",
        "npc action in the conversation"
      ],
      "nota": "The project's own table (it doesn't come from any book). Roll 2d12 (the middle values come up most) and the result is shifted by the bias: mood of the talk (−4 to +4) + relationship with the PC (−2 to +2), from −6 (all negative) to +6 (all positive). The bias is added to the roll: high numbers are actions in the PC's favor and low ones, against them. Used by Conversation when the topic comes up double.",
      "detalle": "adjusted {tirada + celda[0]}",
      "ejes": [
        {
          "id": "sesgo",
          "texto": "Bias",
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
          "texto": "They turn against you: they threaten, attack, or call the guards or their own people",
          "si": "tirada + celda[0] <= 5"
        },
        {
          "id": "2",
          "texto": "They deceive you or set a trap: they send you to a place or a person that will do you harm",
          "si": "tirada + celda[0] <= 7"
        },
        {
          "id": "3",
          "texto": "They name a condition or a price to go on talking",
          "si": "tirada + celda[0] <= 9"
        },
        {
          "id": "4",
          "texto": "They offer you a deal that suits them better than you",
          "si": "tirada + celda[0] <= 11"
        },
        {
          "id": "5",
          "texto": "They show they know something about you or your group that you didn't expect",
          "si": "tirada + celda[0] <= 12"
        },
        {
          "id": "6",
          "texto": "They let slip something they didn't mean to say: a contradiction, a name, a fear",
          "si": "tirada + celda[0] <= 13"
        },
        {
          "id": "7",
          "texto": "Someone or something interrupts the talk: a person arrives, or a message, or news",
          "si": "tirada + celda[0] <= 14"
        },
        {
          "id": "8",
          "texto": "They ask for help with a problem of their own, and offer something in return",
          "si": "tirada + celda[0] <= 16"
        },
        {
          "id": "9",
          "texto": "They give you something useful: an object, a key, a letter of introduction, a contact",
          "si": "tirada + celda[0] <= 18"
        },
        {
          "id": "10",
          "texto": "They reveal something valuable you didn't ask about: a secret, a name, a path",
          "si": "tirada + celda[0] <= 20"
        },
        {
          "id": "11",
          "texto": "They stick their neck out for you: they offer to go with you, hide you or speak up for you"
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
      "nombre": "Gender of an NPC",
      "tipo": "simple",
      "dado": "d100",
      "respuesta": true,
      "grupo": "NPC",
      "sinonimos": [
        "npc gender",
        "gender"
      ],
      "nota": "The project's own table. Used by “Create an NPC”.",
      "entradas": [
        {
          "rango": "1-50",
          "id": "hombre",
          "texto": "Man",
          "datos": {}
        },
        {
          "rango": "51-100",
          "id": "mujer",
          "texto": "Woman",
          "datos": {}
        }
      ]
    },
    "mt_pnj_edad": {
      "nombre": "Age of an NPC",
      "tipo": "simple",
      "dado": "d100",
      "respuesta": true,
      "grupo": "NPC",
      "sinonimos": [
        "npc age",
        "age"
      ],
      "nota": "The project's own table: more young people and adults than children and elders. Used by “Create an NPC”.",
      "entradas": [
        {
          "rango": "1-8",
          "id": "nino",
          "texto": "Child",
          "datos": {}
        },
        {
          "rango": "9-35",
          "id": "joven",
          "texto": "Young",
          "datos": {}
        },
        {
          "rango": "36-70",
          "id": "adulto",
          "texto": "Adult",
          "datos": {}
        },
        {
          "rango": "71-90",
          "id": "maduro",
          "texto": "Middle-aged",
          "datos": {}
        },
        {
          "rango": "91-100",
          "id": "anciano",
          "texto": "Elderly",
          "datos": {}
        }
      ]
    }
  },
  "procedimientos": {
    "pn_dos_palabras": {
      "nombre": "Two words from a table",
      "descripcion": "Rolls twice on the table you ask for (e.g. A person's appearance; the second doesn't repeat the first) and shows them together, to be interpreted.",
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
      "nombre": "Empty table",
      "descripcion": "What a table that still has no words does: it says so, without rolling anything.",
      "pasos": [
        {
          "decir": "pn.vacia"
        }
      ]
    },
    "pn_conversacion": {
      "nombre": "Conversation with an NPC",
      "descripcion": "How an NPC approaches the talk: their mood (depending on the relationship with your character), a word for what they bring to the talk and what they want to talk about. 1 time in 10 (d10), the topic has to do with something in your game (an NPC, a place or a thread). If the d100 of the topic comes up double, the NPC also does something (NPC action during the conversation, with the bias of the mood and the relationship).",
      "sinonimos": [
        "conversation",
        "conversation with an npc",
        "conversation with action"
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
          "texto": "Does the topic have to do with something in your game? (on a 1)"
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
              "texto": "1 an NPC, 2 a place, 3 a thread"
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
                  "texto": "Threads"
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
      "nombre": "Create an NPC (without gender or age)",
      "descripcion": "A random NPC with tables from the NPC pack: appearance (two from A person's appearance), what they do (two from Identity), personality (two) and what they want (two from Motivation), and a suggested name from two Name syllables. Suggests writing them down in the NPC list. Called from another procedure (with `dentro`), it doesn't suggest: it returns desc and nombre, and puts `previo` first (e.g. gender and age, from My tables).",
      "sinonimos": [
        "create npc",
        "generate npc",
        "random npc"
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
          "valor": "(previo ? previo + ' ' : '') + 'Appearance: ' + minuscula(ap1.texto) + ' / ' + minuscula(ap2.texto) + '. What they do: ' + minuscula(id1.texto) + ' / ' + minuscula(id2.texto) + '. Personality: ' + minuscula(pe1.texto) + ' / ' + minuscula(pe2.texto) + '. What they want: ' + minuscula(mo1.texto) + ' / ' + minuscula(mo2.texto) + '.'"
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
      "nombre": "Create an NPC (with gender and age)",
      "descripcion": "What “Create an NPC” does: gender and age, and then the rest with “Create an NPC (without gender or age)” (appearance, what they do, personality, what they want and a suggested name). From the sheet of a place (Exploration pack), the NPC stays in that place.",
      "sinonimos": [
        "create full npc",
        "full npc"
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
      "nombre": "Syllable of a name, with a vowel if it needs one",
      "descripcion": "Used by the random names built from Name syllables. A syllable without a vowel (Pr, Kr, Th, Z…) followed by a consonant is given a random vowel: after the first letter (Pr → Par, Per…), or at the end if it is a single letter or ends in h (Z → Za, Th → Tha). At the end of the name they change if they come after a consonant (Ahg + z → Ahgza) or if they are two letters without an h (Ee + kr → Eekar); after a vowel they stay (Leeth, Ash). Receives s (the syllable, in lower case), antes and despues (the neighboring letter, or '').",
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
      "This table has no words yet: if you need it, it can be written."
    ],
    "pn.conversacion": [
      "{mayuscula(nombre || 'The NPC')} is {minuscula(a.texto)}. They bring “{minuscula(p.texto)}” to the talk and want to talk about “{minuscula(t.texto)}”."
    ],
    "pn.tema_partida": [
      "The topic has to do with {quien.nombre}."
    ],
    "pn.lista_vacia": [
      "The topic was meant to have to do with something in your game, but that list is empty."
    ],
    "pn.conv_accion": [
      "Double on the topic ({t.tirada}): besides talking, they do something. Bias {sesgo > 0 ? '+' + sesgo : sesgo} (mood {minuscula(a.texto)}, relationship {minuscula(a.ejes.relacion)}). {acc.texto}."
    ],
    "pn.sin_pnj": [
      "I didn't recognize which NPC you are talking to (the neutral relationship is used). Type their name with @ (e.g. @Brakk) or choose them on the chip above."
    ],
    "pn.con_que_pj": [
      "Which PC is {nombre} talking to? (to know their relationship)"
    ],
    "pn.con_pj": [
      "Relationship of {nombre} with {pj.nombre}: {rel}."
    ],
    "pn.pnj_sin_anotar": [
      "{nombre} isn't in the NPC list: the neutral relationship is used."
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
            "texto": "What they do",
            "procedimiento": "pn_identidad",
            "como": "pnj",
            "si": "el.campos.tipo != 'faccion' && el.campos.tipo != 'criatura'",
            "descripcion": "Two words from “Identity: what they do” for this character, to interpret together."
          },
          {
            "texto": "What they want",
            "procedimiento": "pn_motivaciones",
            "como": "pnj",
            "si": "el.campos.tipo != 'faccion' && el.campos.tipo != 'criatura'",
            "descripcion": "Two words from “Motivation: what they want” for this character, to interpret together."
          },
          {
            "texto": "Personality",
            "procedimiento": "pn_personalidad",
            "como": "pnj",
            "si": "el.campos.tipo != 'faccion' && el.campos.tipo != 'criatura'",
            "descripcion": "Two words from “Personality” for this character, to interpret together."
          }
        ]
      }
    }
  },
  "interprete": {
    "atajos": [
      {
        "texto": "Conversation",
        "intencion": "conversacion",
        "grupo": "NPC",
        "descripcion": "How an NPC approaches the talk: their mood (depending on the relationship with your character), what they bring to the talk and what they want to talk about. On a double for the topic, they also do something."
      },
      {
        "texto": "Create an NPC",
        "intencion": "generar_pnj",
        "grupo": "NPC",
        "descripcion": "A random NPC: [[Gender of an NPC]], [[Age of an NPC]] and two words from each of these: appearance ([[A person's appearance]]), what they do ([[Identity: what they do]]), [[Personality]] and what they want ([[Motivation: what they want]]), with a suggested name. Suggests writing them down in the NPC list."
      },
      {
        "texto": "Character words",
        "intencion": "elemento",
        "solo_grupo": "NPC · Characters",
        "descripcion": "What they do, what they want, personality (and the empty ones: actions, background, conversations, descriptors, skills, traits and flaws). Choose the table on the chip. Needs the “Words by topic” pack."
      }
    ],
    "intenciones": [
      {
        "id": "conversacion",
        "texto": "Conversation with an NPC",
        "procedimiento": "pn_conversacion",
        "peso": 4,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:talk|talking|speak|speaking|chat|chatting|greet|greeting)\\b",
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:have|having|strike up|start|starting) an? (?:word|chat|talk|conversation) with\\b",
          "^(?:and )?what (?:do|does|did)\\b.*\\b(?:tell (?:me|us|you)|(?:say|answer|reply|respond) to (?:me|us|you))\\b|^(?:and )?what (?:do|does|did) (?!(?:it|(?:the|this|that|a) (?:sign|letter|note|book|map|scroll|message|text|poster|plaque|page|inscription|engraving|runes?|journal|diary))\\b).*\\b(?:say|answer|reply|respond)\\W*$",
          "^conversation\\b"
        ],
        "parametros": {
          "pnj": {
            "texto": "NPC",
            "mencion": "@",
            "sin_marca": true,
            "ultimo": true,
            "editable": true,
            "vacio": "No NPC"
          },
          "pj": {
            "texto": "PC",
            "mencion": "%",
            "editable": true,
            "vacio": "The only one (or you are asked)"
          },
          "relacion": {
            "texto": "Relationship",
            "eje": "pn_animo.relacion",
            "vacio": "Saved relationship"
          }
        }
      },
      {
        "id": "generar_pnj",
        "texto": "Create an NPC",
        "procedimiento": "mt_generar_pnj",
        "peso": 6,
        "patrones": [
          "^(?:(?:i|we|i'm|we're|i am|we are|let's|then i|then we) )?(?:(?:try|trying|want|decide|start|begin|stop|go|going|now|then|just) (?:to )?)?(?:generate|create|creating|make|make up|invent|add)(?: an?| the| me an?)?(?: new| random)? (?:npc|character)\\b|^(?:an? )?new npc\\b",
          "\\brandom npc\\b",
          "^(?:an?(?:other)? )?new character\\b"
        ],
        "parametros": {
          "pnj": {
            "texto": "Name",
            "mencion": "@"
          }
        }
      }
    ]
  },
  "ayuda": {
    "guia": {
      "titulo": "NPC: create and talk",
      "intro": "Good for making up an NPC and for knowing **how they approach a talk**: what mood they are in, what they bring and what they want to talk about. What comes up is words for you to interpret.",
      "secciones": [
        {
          "titulo": "Conversation",
          "texto": "Name the NPC with `@` and say you are talking to them. The Adventure Table rolls their **mood** (it depends on the **relationship** with your character, set on their sheet), a word for **what they bring to the talk**, and **what they want to talk about**. Sometimes the topic has to do with something in your game, and if the topic die comes up double the NPC also **does something**.",
          "ejemplos": [
            "I talk to @Brakk",
            "What does the innkeeper tell me?"
          ]
        },
        {
          "titulo": "Create an NPC",
          "texto": "**Create an NPC** puts one together at random (gender, age, appearance, what they do, personality, what they want and a suggested name) and suggests writing them down in the NPC list with one click. The same tables are available as buttons on each NPC's sheet.",
          "ejemplos": [
            "Create an NPC"
          ]
        }
      ]
    }
  }
});
