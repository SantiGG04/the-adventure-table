// Versión en inglés de basico.js: los mismos ids y la misma estructura, con otros textos. Si cambia uno, cambia el otro.
Narrador.paquete({
  "formato": 1,
  "id": "basico-en",
  "nombre": "The Adventure Table basics (oracle and words)",
  "nombre_corto": "Basic",
  "version": "1.0.0",
  "idioma": "en",
  "licencia": "free — original content of the project",
  "fuente": "Original to the project: a percentage-based yes/no oracle, simple scenes and four word tables to interpret. It uses no tables from any book.",
  "al_cerrar_escena": ["bas_al_cerrar_escena"],

  "ayuda": {
    "guia": {
      "titulo": "The Adventure Table basics: questions, scenes and words",
      "intro": "The bare minimum for solo play: you ask the oracle yes-or-no questions, set up scenes and, when something surprises you or you need an idea, roll **words to interpret**. **You do the interpreting**: The Adventure Table only rolls the dice and keeps the record.\n\nIt is a free and simple pack. If you use another tool with its own oracle you don't need to keep it active, but the “First steps” tour is still useful for learning your way around the screen.",
      "secciones": [
        {"id": "empezar", "titulo": "How to start a game", "texto": "This is a guide, not a rulebook: use the order and the tools that suit you (there is a note about that further down).\n\n**Frame:** decide the setting (where and when) and the tone (epic, dark, mysterious, funny…). It helps to create a note called “Starting context” in **Context** and write it there, so you have it at hand while you play.\n\n**Characters and threads:** create your character and write them down in **Characters (PC)**. Then add their **threads**: whatever they are after or have left unfinished (a goal, a debt, a secret), and write them down in **Progress markers** (subtype **Thread**, the one already selected). That gives events something to work with.\n\n**Optional:** if you like, add **relationships** (important people in the character's life, in **NPCs and factions**) and **places**.\n\n**Opening scene:** ask yourself where your character is, what they are doing and what they want. Make the scene up, roll it (**New scene** with no text, or **Random event**) or use another tool that builds plots. Have something already in motion, with few details: the rest shows up as you play.\n\n**All of this is flexible.** You can change the order: it may suit you better to invent the opening scene first and decide from it who your character is and what the frame is."},
        {
          "titulo": "Asking the oracle",
          "texto": "Type a question and press Enter: it rolls straight away. Above the box there is an editable chip with what was understood (type of question, probability). If you change it, it rolls again and the previous roll is crossed out.\n\nThe probability is how much you would expect a “yes”, and you decide it. Type it as a shortcut at the end of the sentence: `+` likely, `++` very likely, `+++` almost certain, `-` unlikely, `--` very unlikely, `---` almost impossible. With no shortcut, it is 50/50. It also understands words (\"probably\", \"maybe\"). The **?** button next to the text box shows them all.\n\nThere are six possible answers: **yes**, **no**, **exceptional yes** and **exceptional no** (stronger than you expected), and **yes, but** and **no, but** (a complication in a yes, or a consolation in a no). You interpret the “buts”: The Adventure Table shows you a card to help you think about them.\n\n**Improve result** (optional rule): next to “Hints” on every answer. If the result doesn't work for you, you can raise it one step (Exceptional no → No → No, but → Yes, but → Yes → Exceptional yes) by **paying a price**: choose it yourself, or roll on the **Price** table. It can be turned off in **Options**.",
          "ejemplos": [
            "Are there guards at the door? ++",
            "Is the door locked?",
            "Will the blacksmith help me? -"
          ]
        },
        {
          "titulo": "Scenes",
          "texto": "**New scene** begins a scene. You can type what you expect to happen (“scene I reach the harbor”) and The Adventure Table asks the oracle “does it begin as you expected?” (likely, unless you change it in **Options**). With **yes** it begins as you expected; with **yes, but**, with a complication; with **no, but**, differently but with a way out; with **no**, differently; and with an **exceptional no** it is interrupted by an event. If you type nothing, the scene grows out of a random event. **End scene** closes it.",
          "ejemplos": [
            "New scene: I arrive at the inn"
          ]
        },
        {
          "titulo": "Events and words to interpret",
          "texto": "**Random event** tells you what kind of thing happens (who or what it affects) and adds two words. It is rolled when you ask for it, when a question to the oracle comes up **double** (11, 22, 33…), when a scene is interrupted (exceptional no) or when you start a scene without saying what you expect. How many doubles count is set in **Options** (“Random events on doubles”): none, 11 to 55 (the default) or all of them, from 11 to 00. **Action + Theme** and **Description** are pairs of words for when you are short of an idea: what someone does, what something is about, what a place or a character is like. The final interpretation is yours: look for the reading that best fits what has been going on.",
          "ejemplos": [
            "What does @Brakk do?",
            "Describe #tavern"
          ]
        },
        {"id": "hilos_relojes", "titulo": "Progress markers: threads, clocks and conflicts", "texto": "Everything that advances until it is resolved goes in a single list, **Progress markers** (`!Name` names one of them), grouped by **subtype**. The subtype is changed on the sheet; whatever it had under the other subtype is kept, in case you go back.\n\n**Thread:** a goal or an open mystery. It has a progress bar (10 by default, or whatever its **Length** says on the sheet: short 5, long 15, very long 20). When you close a scene, “Did any thread advance?” appears with a button for each open thread: tap the ones that did (or none). When the bar fills up, The Adventure Table tells you the thread can be resolved and offers to cross it out. Random events choose **only among threads**.\n\n**Clock:** something that advances step by step: an approaching threat, a deadline running out, something nearing completion (6 boxes by default). Create it with **New clock**; each one sets how it advances: **by hand**, **by asking when the scene closes** or **with a roll** of the oracle when it closes.\n\n**Conflict:** a fight, a chase or an argument within a scene. Create it with **Start conflict**; it is two competing bars, **Win** and **Lose**, whose length is set by the difficulty. Each **Exchange** is a yes/no from the oracle: a yes fills Win and a no fills Lose (exceptional ones, two at a time), and a double on the d100 brings a **twist**. The first bar to fill up decides. If it is still open when the scene closes, The Adventure Table asks whether to close it.\n\nA thread or a clock can also be **contested**: two competing bars, one in favor and one against (e.g. “We escape”, 4, versus “They catch us”, 6). The first one to fill up wins: The Adventure Table tells you and offers to cross it out or start it over.", "ejemplos": ["new clock The soldiers catch up with us", "conflict escape from the harbor with the map", "exchange do I reach the boat? +"]},
        {
          "titulo": "Naming things: @ # ! %",
          "texto": "Type `@Brakk` to name an NPC, `#tavern` for a place, `!The heist` for a thread or `%Lia` for a character. If it isn't in the list yet, The Adventure Table suggests writing it down with one click. For names with spaces use an underscore: `@Red_Captain`.",
          "ejemplos": [
            "I talk to @Brakk",
            "I'm in #tavern"
          ]
        },
        {
          "titulo": "Notes",
          "texto": "A message that starts with `//` (or Ctrl+Enter) is saved as a note in the journal, without rolling anything. To write down what a roll means in your story, use the **Interpretation** button below the result: it stays in the same entry and can be edited or deleted."
        },
        {
          "titulo": "Dice rolls",
          "texto": "To roll loose dice, type a quotation mark `\"` followed by the dice and press Enter. Write how many, `d` and the sides (`2d6`; with no number it is just one: `d20`). You can add (or subtract) several rolls and fixed numbers: the journal shows every die and the total. There is nothing to choose from a list: you type it yourself.\n\nThe **Dice roll** button (in the Basic menu) does the same, asking you what to roll.",
          "ejemplos": [
            "\"1d10",
            "\"1d7+2d4",
            "\"1d100+10d12+30"
          ]
        },
        {
          "titulo": "First time here",
          "texto": "If this is your first time, there is a short tour of the screen.",
          "tutorial": "primeros_pasos"
        }
      ]
    },
    "tutoriales": {
      "primeros_pasos": {
        "titulo": "First steps",
        "descripcion": "A one-minute tour of the screen: where to type, scenes, the journal and the panel.",
        "ofrecer": true,
        "pasos": [{"titulo": "Type here", "texto": "This is the text box. Type a question (\"Is there anyone in the tavern?\"), what your character does, or a note. Enter rolls straight away.", "donde": "entrada", "abrir": "cerrar", "ejemplo": "Is there anyone in the tavern?"}, {"titulo": "How likely it is", "texto": "At the end of a question you can add `+` (more likely) or `-` (less likely): `++`, `---`… With nothing, it is 50/50. You decide the probability, based on what makes sense in the story.", "donde": "entrada", "ejemplo": "Are there guards at the door? ++"}, {"titulo": "The tools", "texto": "The menus on this bar hold the tools of each pack. The ones you see now (oracle, scenes, events and words) come with the **Basic pack**, but other packs can **change or replace them**. Tap a menu to see what each option does. With ☆ you pin the ones you use most as buttons of their own.", "donde": "atajos"}, {"titulo": "Starting a scene", "texto": "**New scene** opens a scene. You can type what you expect to happen (for example “scene I arrive at the inn”) and the oracle decides how it begins. **If you type nothing, a random event is rolled** and the scene grows out of it.", "donde": "atajo:New scene"}, {"titulo": "The journal", "texto": "Everything you roll stays here. Each roll shows a chip with what was understood: if it isn't what you wanted, change it and it rolls again (the previous one is crossed out).", "donde": "diario"}, {"titulo": "The lists", "texto": "NPCs, places, characters and progress markers (threads, clocks and conflicts) are written down in these lists. If you type `@Name` and it doesn't exist, The Adventure Table suggests adding it. The **?** on each list explains what it is for.", "donde": "seccion:lista:pnjs"}, {"titulo": "Whenever you get lost", "texto": "The **Guides** button opens this explanation again, along with the examples to type and the tutorials of each tool. You can also repeat this tour from there.", "donde": "accion:guias"}]
      }
    },
    "sugerencias": [
      {
        "id": "basico_partida_nueva",
        "titulo": "New game",
        "cuando": { "evento": "partida-nueva" },
        "texto": "Looking for ideas to get going? The guide has a few short steps: frame, characters and threads, and opening scene.",
        "guia": "empezar",
        "una_vez": false
      },
      {
        "id": "aviso_si_pero",
        "titulo": "Yes, but…",
        "cuando": { "evento": "si_pero" },
        "texto": "Think of the most logical “but” for this situation: a complication, a cost or a condition. If you need inspiration, roll on **Description** or **Action + Theme**.",
        "ejemplo": "What is going on?",
        "una_vez": false
      },
      {
        "id": "aviso_no_pero",
        "titulo": "No, but…",
        "cuando": { "evento": "no_pero" },
        "texto": "Think of the most logical “but” for this situation: a way out, an alternative or something in your favor. If you need inspiration, roll on **Description** or **Action + Theme**.",
        "ejemplo": "What is going on?",
        "una_vez": false
      },
      {
        "id": "aviso_escena_distinta",
        "titulo": "A different scene",
        "cuando": { "evento": "escena_distinta" },
        "texto": "Think of the most logical way for the scene to begin differently from what you expected. If nothing comes to mind, ask the oracle or roll on **Action + Theme** or **Description**.",
        "ejemplo": "What is going on?",
        "una_vez": false
      },
      {
        "id": "basico_primera_escena",
        "titulo": "What next",
        "cuando": { "intencion": "escena" },
        "texto": "You have a scene. Ask the oracle whatever you want to know, or use **Random event** if something surprises you. When it is over, **End scene**.",
        "ejemplo": "Is there anyone else here?"
      }
    ]
  },

  "opciones": {
    "escena_probabilidad": {
      "texto": "Probability that a scene begins as you expected", "tipo": "eleccion", "valor": "probable",
      "valores": ["casi_imposible", "muy_improbable", "improbable", "50_50", "probable", "muy_probable", "casi_seguro"],
      "nota": "When a scene starts with an expectation, the oracle is asked “does it begin as you expected?” with this probability."
    },
    "bas_dobles": {
      "texto": "Random events on doubles from the oracle", "tipo": "eleccion", "valor": "hasta_55",
      "valores": [
        { "id": "ninguno", "texto": "None (only when you ask for one or a scene is interrupted)" },
        { "id": "hasta_55", "texto": "A few: 11, 22, 33, 44 and 55 (5% of questions)" },
        { "id": "todos", "texto": "Many: 11, 22… 99 and 00 (10% of questions)" }
      ],
      "nota": "If the d100 of a question to the oracle comes up double, a random event is rolled on top of the answer. This option sets how many doubles count. Doubles are ignored when a scene starts (there, the “exceptional no” already interrupts it), and in an exchange of a conflict a double rolls the twist, not an event."
    },
    "bas_mejorar": {
      "texto": "Show “Improve result” on questions to the oracle", "tipo": "si_no", "valor": true,
      "nota": "Optional rule: next to “Hints”, every answer from the oracle shows “Improve result”, which reminds you that you can raise the result one step by paying a price (chosen by you or from the Price table)."
    }
  },

  "estado": {
    "listas": {
      "pjs":     { "texto": "Characters (PC)", "mencion": "%", "ejemplo": "PCName", "color": "#7fc4e4", "descripcion": "Your characters. Type %name to name one.",
        "ayuda": "Your characters. `%Name` in a message names one of them; if they aren't in the list yet, The Adventure Table suggests writing them down with one click.",
        "orden": ["lugar", "relaciones", "hilos"],
        "campos": {"relaciones": {"texto": "Relationships", "tipo": "relaciones", "listas": ["pjs", "pnjs"], "defecto": "neutral", "niveles": [{"id": "aliado", "texto": "Ally", "antes": ["amado"], "conexion": {"fuerza": 3, "tipo": "aliado"}}, {"id": "amistoso", "texto": "Friendly", "antes": ["pacifico"], "conexion": {"fuerza": 2, "tipo": "amigo"}}, {"id": "neutral", "texto": "Neutral"}, {"id": "desconfiado", "texto": "Wary", "conexion": {"fuerza": 2, "tipo": "desconfiado"}}, {"id": "enemigo", "texto": "Enemy", "antes": ["hostil", "odiado"], "conexion": {"fuerza": 3, "tipo": "enemigo"}}], "junta": [{"campo": "aliados", "valor": "aliado"}, {"campo": "enemigos", "valor": "enemigo"}], "nota": "One mark per row: how your character sees each one. Edited on the sheet. Anything other than Neutral counts as a connection."}, "hilos": {"texto": "Related threads", "tipo": "varios", "conexion": {"fuerza": 3, "tipo": "otro"}, "listas": ["hilos"], "nota": "Ticked on the sheet (Edit). It matches “Characters involved” on the thread's sheet."}} },
      "pnjs":    { "texto": "NPCs and factions", "mencion": "@", "ejemplo": "NPCName", "color": "#f0a060", "descripcion": "Non-player characters. Random events choose among those still in the list. Type @name to name one.",
        "ayuda": "Characters you come across, and factions. Random events choose among those still in the list: when someone stops mattering, cross them out with ✓ and they leave the draw. `@Name` names them in a message, and tapping their name opens their sheet.",
        "agrupar": "tipo",
        "orden": ["tipo", "lugar", "relaciones", "hilos"],
        "campos": {"tipo": {"texto": "Type", "defecto": "persona", "panel": false, "valores": [{"id": "persona", "texto": "NPC", "grupo": "NPCs"}, {"id": "faccion", "texto": "Faction", "grupo": "Factions"}, {"id": "criatura", "texto": "Creature", "grupo": "Creatures"}], "nota": "A faction has no place of its own where it can be found."}, "relaciones": {"texto": "Relationships", "tipo": "relaciones", "listas": ["pjs", "pnjs"], "defecto": "neutral", "panel_con": "pjs", "niveles": [{"id": "aliado", "texto": "Ally", "antes": ["amado"], "conexion": {"fuerza": 3, "tipo": "aliado"}}, {"id": "amistoso", "texto": "Friendly", "antes": ["pacifico"], "conexion": {"fuerza": 2, "tipo": "amigo"}}, {"id": "neutral", "texto": "Neutral"}, {"id": "desconfiado", "texto": "Wary", "conexion": {"fuerza": 2, "tipo": "desconfiado"}}, {"id": "enemigo", "texto": "Enemy", "antes": ["hostil", "odiado"], "conexion": {"fuerza": 3, "tipo": "enemigo"}}], "junta": [{"campo": "relacion", "con": "pjs"}, {"campo": "aliados", "valor": "aliado"}, {"campo": "enemigos", "valor": "enemigo"}], "nota": "One mark per row: how this NPC sees each one. The relationship with your character only changes if something important happens between the two, and Conversation uses it (with a single PC, it can also be changed in the panel). Anything other than Neutral counts as a connection."}, "hilos": {"texto": "Related threads", "tipo": "varios", "conexion": {"fuerza": 3, "tipo": "otro"}, "listas": ["hilos"], "nota": "Ticked on the sheet (Edit). It matches “Characters involved” on the thread's sheet."}} },
      "hilos": {"texto": "Progress markers", "mencion": "!", "al_agregar": {"procedimiento": "bas_conflicto_agregado", "si": "el.campos.subtipo == 'conflicto' && !el.cerrado", "como": "conflicto"}, "diario_en_escena": true, "ejemplo": "MarkerName", "color": "#9ed36a", "descripcion": "Threads, clocks and conflicts: things that advance until they are resolved. Random events choose among the Threads that aren't crossed out. Type !name to name one.", "ayuda": "Everything that advances until it is resolved: **threads**, **clocks** and **conflicts**, in a single list. `!Name` names one in a message; tapping its name opens its sheet, where you can change its **subtype** (whatever it had under another subtype is kept, in case you go back). In the panel they are grouped by subtype.\n\n**Thread:** a goal or an open mystery in your story. You move its bar (10 steps by default; short 5, long 15, very long 20) with − and + when the story gets closer to resolving it, and when each scene closes “Did any thread advance?” appears with a button per thread. It is the **only** one drawn by random events (and where plot twists land): when one is resolved, cross it out with ✓.\n\n**Clock:** something that advances step by step: an approaching threat (“The soldiers catch up with us”), a deadline running out (“The ship sails at dawn”), something nearing completion (“Repair the bridge”). It has 6 boxes by default and sets **how it advances**: by hand, by asking when the scene closes or with a roll of the oracle when it closes (with the probability you give it; an exceptional yes adds 2). Create it with **New clock**.\n\n**Conflict:** a fight, a chase or an argument **within** a scene (it doesn't open or close scenes). It is two competing bars, **Win** and **Lose**; the **difficulty** sets the length of each one. Each **exchange** is a yes/no from the Basic oracle: a yes (or a yes, but) fills one box of Win, a no (or a no, but) one of Lose, and exceptional ones fill 2. If the d100 comes up double, there is also a **twist**. The first bar to fill up decides. If it is still open when the scene closes, you are asked whether to close it. Create it with **Start conflict**.\n\n**Contested:** a thread or a clock can also have two competing bars, one **in favor** and one **against** (e.g. “We escape”, 4, versus “They catch us”, 6), each with its own name and length. The first one to fill up wins.\n\nEvery time you move a bar by hand, a note is also left (on the sheet and in the journal) saying where it stands: with the − and + in the panel it asks you what happened (or “No comment”), and with the buttons on the sheet it adds whatever you type in the box below them. When a bar fills up, The Adventure Table tells you and offers to cross it out.", "agrupar": "subtipo", "orden": ["subtipo", "forma", "lado_favor", "avance", "largo", "lado_contra", "contra", "largo_contra", "avanza", "probabilidad", "mod", "estado", "lugar", "involucrados"], "acciones": [{"texto": "Advance +1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1}, "con_nota": "What happened (optional): added to the note about the advance", "principal": true, "si": "el.campos.subtipo != 'conflicto' && el.campos.forma != 'enfrentado'", "descripcion": "Adds 1 to the progress and leaves a note on the sheet and in the journal, with whatever you type in the box below. For a thread, when what happened brings it closer to being resolved; for a clock, when the threat, the deadline or the project takes a step."}, {"texto": "Go back −1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": -1}, "con_nota": "What happened (optional): added to the note about the advance", "si": "el.campos.subtipo != 'conflicto' && el.campos.forma != 'enfrentado'", "descripcion": "Takes 1 off the progress (a setback, or to correct it) and leaves a note, with whatever you type in the box below."}, {"texto": "In favor +1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1, "campo": "avance"}, "con_nota": "What happened (optional): added to the note about the advance", "principal": true, "si": "el.campos.subtipo != 'conflicto' && el.campos.forma == 'enfrentado'", "descripcion": "Adds 1 box to the side in favor and leaves a note, with whatever you type in the box below."}, {"texto": "Against +1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1, "campo": "contra"}, "con_nota": "What happened (optional): added to the note about the advance", "si": "el.campos.subtipo != 'conflicto' && el.campos.forma == 'enfrentado'", "descripcion": "Adds 1 box to the side against and leaves a note, with whatever you type in the box below."}, {"texto": "In favor −1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": -1, "campo": "avance"}, "con_nota": "What happened (optional): added to the note about the advance", "si": "el.campos.subtipo != 'conflicto' && el.campos.forma == 'enfrentado'", "descripcion": "Takes 1 box off the side in favor (to correct it) and leaves a note, with whatever you type in the box below."}, {"texto": "Against −1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": -1, "campo": "contra"}, "con_nota": "What happened (optional): added to the note about the advance", "si": "el.campos.subtipo != 'conflicto' && el.campos.forma == 'enfrentado'", "descripcion": "Takes 1 box off the side against (to correct it) and leaves a note, with whatever you type in the box below."}, {"texto": "Win +1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1, "campo": "avance"}, "con_nota": "What happened (optional): added to the note about the advance", "si": "el.campos.subtipo == 'conflicto'", "descripcion": "Adds 1 box to Win without rolling (something that happened in the fiction, or to correct it) and leaves a note, with whatever you type in the box below. If it fills up, you win the conflict."}, {"texto": "Lose +1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1, "campo": "contra"}, "con_nota": "What happened (optional): added to the note about the advance", "si": "el.campos.subtipo == 'conflicto'", "descripcion": "Adds 1 box to Lose without rolling (something that happened in the fiction, or to correct it) and leaves a note, with whatever you type in the box below. If it fills up, you lose the conflict."}, {"texto": "Win −1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": -1, "campo": "avance"}, "con_nota": "What happened (optional): added to the note about the advance", "si": "el.campos.subtipo == 'conflicto'", "descripcion": "Takes 1 box off Win (a setback, or to correct it) and leaves a note, with whatever you type in the box below."}, {"texto": "Lose −1", "procedimiento": "bas_avanzar", "entrada": {"cuanto": -1, "campo": "contra"}, "con_nota": "What happened (optional): added to the note about the advance", "si": "el.campos.subtipo == 'conflicto'", "descripcion": "Takes 1 box off Lose (you recover, or to correct it) and leaves a note, with whatever you type in the box below."}, {"texto": "Does it advance? (roll)", "procedimiento": "bas_reloj_tirada", "si": "el.campos.subtipo == 'reloj' && el.campos.avanza == 'tirada'", "descripcion": "Asks the oracle whether the clock advances now, with its probability (exceptional yes: +2; in a contested one, a no advances the side against)."}, {"texto": "Continue conflict", "procedimiento": "bas_conflicto_continuar", "como": "conflicto", "principal": true, "si": "el.campos.subtipo == 'conflicto' && (el.cerrado || !ultimo)", "descripcion": "Makes it the current conflict: if it was closed it reopens, it becomes the last one (typed exchanges go to it) and the exchange buttons are shown."}, {"texto": "Close conflict", "procedimiento": "bas_conflicto_cerrar", "como": "conflicto", "si": "el.campos.subtipo == 'conflicto' && !el.cerrado", "descripcion": "Closes it without resolving it (neither won nor lost): it says where it stood and removes the exchange buttons."}], "mostrar": {"estado": {"campo": "subtipo", "valores": ["hilo"]}, "forma": {"campo": "subtipo", "valores": ["hilo", "reloj"]}, "lado_favor": {"alguna": [{"campo": "forma", "valores": ["enfrentado"]}, {"campo": "subtipo", "valores": ["conflicto"]}]}, "lado_contra": {"alguna": [{"campo": "forma", "valores": ["enfrentado"]}, {"campo": "subtipo", "valores": ["conflicto"]}]}, "contra": {"alguna": [{"campo": "forma", "valores": ["enfrentado"]}, {"campo": "subtipo", "valores": ["conflicto"]}]}, "largo_contra": {"alguna": [{"campo": "forma", "valores": ["enfrentado"]}, {"campo": "subtipo", "valores": ["conflicto"]}]}, "avanza": {"campo": "subtipo", "valores": ["reloj"]}, "probabilidad": [{"campo": "subtipo", "valores": ["reloj"]}, {"campo": "avanza", "valores": ["tirada"]}], "mod": {"campo": "subtipo", "valores": ["conflicto"]}}, "inferir": {"largo": [{"campo": "subtipo", "valores": ["reloj"], "valor": "6"}, {"campo": "subtipo", "valores": ["conflicto"], "valor": "3"}], "largo_contra": [{"campo": "subtipo", "valores": ["conflicto"], "valor": "3"}], "lado_favor": [{"campo": "subtipo", "valores": ["conflicto"], "valor": "Ganar"}], "lado_contra": [{"campo": "subtipo", "valores": ["conflicto"], "valor": "Perder"}]}, "absorbe": [{"lista": "relojes", "campos": {"subtipo": "'reloj'", "largo": "vacio(el.campos.segmentos) ? '6' : texto(el.campos.segmentos)", "largo_contra": "vacio(el.campos.segmentos_contra) ? '6' : texto(el.campos.segmentos_contra)"}}, {"lista": "conflictos", "campos": {"subtipo": "'conflicto'", "forma": "'enfrentado'", "lado_favor": "'Win'", "lado_contra": "'Lose'", "largo": "texto(max(1, numero(!vacio(el.campos.ganar) ? el.campos.ganar : !vacio(el.campos.fin) ? el.campos.fin : 2)))", "largo_contra": "texto(max(1, numero(!vacio(el.campos.perder) ? el.campos.perder : !vacio(el.campos.fin) ? el.campos.fin : 2)))", "avance": "texto(max(0, numero(vacio(el.campos.valor) ? 0 : el.campos.valor)))", "contra": "texto(max(0, 0 - numero(vacio(el.campos.valor) ? 0 : el.campos.valor)))", "mod": "vacio(el.campos.mod) ? '0' : texto(el.campos.mod)"}}], "campos": {"subtipo": {"texto": "Subtype", "defecto": "hilo", "panel": false, "valores": [{"id": "hilo", "texto": "Thread", "grupo": "Threads", "descripcion": "A goal or open mystery of the story. You move its bar when the story gets closer to resolving it, and when each scene closes you are asked whether it advanced. It is the only one drawn by random events (and where plot twists land)."}, {"id": "reloj", "texto": "Clock", "grupo": "Clocks", "descripcion": "Something that advances step by step: an approaching threat, a deadline running out, a project. You choose how it advances: by hand, by asking when the scene closes or with a roll of the oracle when it closes."}, {"id": "conflicto", "texto": "Conflict", "grupo": "Conflicts", "descripcion": "A fight, a chase or an argument within a scene: two competing bars, Win and Lose, whose length is set by the difficulty. It advances through exchanges (a yes/no from the oracle each; a double brings a twist). If it is still open when the scene closes, you are asked whether to close it."}], "nota": "Whatever it had under another subtype is kept (out of sight), in case you go back to it."}, "forma": {"texto": "Form", "defecto": "simple", "panel": false, "valores": [{"id": "simple", "texto": "Simple (one bar)"}, {"id": "enfrentado", "texto": "Contested (in favor and against)"}]}, "lado_favor": {"texto": "Side in favor", "tipo": "texto", "descripcion": "What happens if this side wins (e.g. “We escape”)."}, "avance": {"texto": "Progress", "tipo": "barra", "max_campo": "largo", "defecto": "0", "al_llenarse": "bas_marcador_lleno", "al_mover": {"procedimiento": "bas_avanzar", "entrada": {"pedir_nota": true}, "nota_como": "nota"}, "rotulo_campo": "lado_favor", "descripcion": "How far it has advanced (in a contested one or a conflict, the side in favor)."}, "largo": {"texto": "Length", "defecto": "10", "panel": false, "libre": "numero", "max": 100, "valores": [{"id": "2", "texto": "2"}, {"id": "3", "texto": "3"}, {"id": "4", "texto": "4"}, {"id": "5", "texto": "5"}, {"id": "6", "texto": "6"}, {"id": "8", "texto": "8"}, {"id": "10", "texto": "10"}, {"id": "12", "texto": "12"}, {"id": "15", "texto": "15"}, {"id": "20", "texto": "20"}], "nota": "How many steps it takes. If you don't change it: thread 10 (short 5, long 15, very long 20), clock 6, conflict according to its difficulty."}, "lado_contra": {"texto": "Side against", "tipo": "texto", "descripcion": "What happens if this side wins (e.g. “They catch us”)."}, "contra": {"texto": "Against", "tipo": "barra", "max_campo": "largo_contra", "defecto": "0", "al_llenarse": "bas_marcador_lleno", "al_mover": {"procedimiento": "bas_avanzar", "entrada": {"pedir_nota": true}, "nota_como": "nota"}, "rotulo_campo": "lado_contra", "rotulo": "Against", "color": "#e08a8a", "descripcion": "Boxes filled on the side against."}, "largo_contra": {"texto": "Length of the side against", "defecto": "6", "panel": false, "libre": "numero", "max": 100, "valores": [{"id": "2", "texto": "2"}, {"id": "3", "texto": "3"}, {"id": "4", "texto": "4"}, {"id": "5", "texto": "5"}, {"id": "6", "texto": "6"}, {"id": "8", "texto": "8"}, {"id": "10", "texto": "10"}, {"id": "12", "texto": "12"}, {"id": "15", "texto": "15"}, {"id": "20", "texto": "20"}]}, "avanza": {"texto": "How it advances", "defecto": "al_cerrar", "panel": false, "valores": [{"id": "a_mano", "texto": "By hand"}, {"id": "al_cerrar", "texto": "Ask when the scene closes"}, {"id": "tirada", "texto": "Roll when the scene closes"}]}, "probabilidad": {"texto": "Probability of advancing", "defecto": "50_50", "panel": false, "valores": [{"id": "casi_imposible", "texto": "Almost impossible"}, {"id": "muy_improbable", "texto": "Very unlikely"}, {"id": "improbable", "texto": "Unlikely"}, {"id": "50_50", "texto": "50/50"}, {"id": "probable", "texto": "Likely"}, {"id": "muy_probable", "texto": "Very likely"}, {"id": "casi_seguro", "texto": "Almost certain"}]}, "mod": {"texto": "Twist modifier", "defecto": "0", "panel": false, "valores": [{"id": "-3", "texto": "twist −3"}, {"id": "-2", "texto": "twist −2"}, {"id": "-1", "texto": "twist −1"}, {"id": "0", "texto": "twist 0"}, {"id": "1", "texto": "twist +1"}, {"id": "2", "texto": "twist +2"}, {"id": "3", "texto": "twist +3"}], "nota": "Added to how the conflict is going when a twist is rolled: positive, in your favor; negative, against you."}, "estado": {"texto": "Status", "defecto": "abierto", "valores": [{"id": "abierto", "texto": "Open"}, {"id": "en_marcha", "texto": "Under way"}, {"id": "en_pausa", "texto": "On hold"}], "nota": "A resolved thread is crossed out with ✓ and leaves the list."}, "involucrados": {"texto": "Characters involved", "tipo": "varios", "conexion": {"fuerza": 3, "tipo": "otro"}, "listas": ["pnjs", "pjs"], "nota": "Ticked on the sheet (Edit)."}}},
      "lugares": { "texto": "Places", "mencion": "#", "ejemplo": "PlaceName", "color": "#e68ac0", "descripcion": "Known places. Type #name to name one.",
        "ayuda": "Places you know. `#name` names one in a message, and the last one you named counts as “where you are”." }
    }
  },

  "tablas": {
    "oraculo": {
      "nombre": "Yes/no oracle", "tipo": "cruzada", "dado": "d100",
      "sinonimos": ["oracle", "fate"],
      "nota": "High numbers are “yes” and low ones “no”. Each row says which d100 numbers give each result for that probability. (In the pack, each cell holds the number where each band begins: [exceptional yes, yes, yes but, no but, no]; below the last one, it is an exceptional no.)",
      "detalle": "{101 - celda[2]}% yes",
      "ejes": [
        { "id": "probabilidad", "texto": "Probability", "de": "entrada.probabilidad", "defecto": "50_50", "valores": [
          { "id": "casi_imposible", "texto": "Almost impossible", "atajo": "---", "sinonimos": ["almost impossible", "nearly impossible", "impossible", "no way", "never"] },
          { "id": "muy_improbable", "texto": "Very unlikely", "atajo": "--", "sinonimos": ["very unlikely", "highly unlikely", "very improbable"] },
          { "id": "improbable",     "texto": "Unlikely",     "atajo": "-", "sinonimos": ["unlikely", "improbable", "doubtful", "i doubt"] },
          { "id": "50_50",          "texto": "50/50",          "sinonimos": ["50/50", "50 50", "50%", "maybe", "perhaps", "could be", "even odds"] },
          { "id": "probable",       "texto": "Likely",       "atajo": "+", "sinonimos": ["likely", "probable", "probably", "possibly"] },
          { "id": "muy_probable",   "texto": "Very likely",   "atajo": "++", "sinonimos": ["very likely", "highly likely", "most likely", "very probable", "very probably", "pretty sure"] },
          { "id": "casi_seguro",    "texto": "Almost certain",    "atajo": "+++", "sinonimos": ["almost certain", "almost certainly", "nearly certain", "certainly", "surely", "for sure", "no doubt", "without a doubt"] }
        ] }
      ],
      "resultados": [
        { "id": "si_exc",  "texto": "Exceptional yes", "si": "tirada >= celda[0]" },
        { "id": "si",      "texto": "Yes",             "si": "tirada >= celda[1]" },
        { "id": "si_pero", "texto": "Yes, but",       "si": "tirada >= celda[2]" },
        { "id": "no_pero", "texto": "No, but",       "si": "tirada >= celda[3]" },
        { "id": "no",      "texto": "No",             "si": "tirada >= celda[4]" },
        { "id": "no_exc",  "texto": "Exceptional no" }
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

    "bas_precio": {"nombre": "Price", "tipo": "simple", "dado": "d12", "sinonimos": ["price", "cost"], "nota": "Ideas for what it costs to raise an oracle result one step (“Improve result”). It is only a suggestion: if you think of a price that suits the story better, use that one.", "entradas": [{"rango": "1", "id": "herida", "texto": "You get hurt", "nota": "A blow, a cut, a twisted ankle: something that will show in what comes next."}, {"rango": "2", "id": "objeto", "texto": "Something you carry breaks or is lost", "nota": "A weapon, a tool, supplies, money…"}, {"rango": "3", "id": "tiempo", "texto": "You lose time", "nota": "It takes longer than you wanted. If there is a clock running against you, advance it by one."}, {"rango": "4", "id": "ruido", "texto": "You make noise", "nota": "Someone finds out what you did or where you are."}, {"rango": "5", "id": "rastro", "texto": "You leave a trail", "nota": "Something that can find you later: footprints, a witness, a forgotten object."}, {"rango": "6", "id": "perjudicado", "texto": "Someone else pays for it", "nota": "An ally, a bystander or someone close to you bears part of the cost."}, {"rango": "7", "id": "deuda", "texto": "You owe a debt", "nota": "Someone helped you, or is going to, and will want something in return."}, {"rango": "8", "id": "relacion", "texto": "A relationship suffers", "nota": "Someone distrusts you, gets angry or is let down by the way you did it."}, {"rango": "9", "id": "agotado", "texto": "You wear yourself out", "nota": "You run out of breath, strength or ideas: the next thing is harder."}, {"rango": "10", "id": "dejar", "texto": "You have to leave something behind", "nota": "An object, a safe place, an opportunity or a person."}, {"rango": "11", "id": "expuesto", "texto": "You are left exposed", "nota": "In a dangerous position, in plain sight or without cover."}, {"rango": "12", "id": "problema", "texto": "A new problem appears", "nota": "You pull it off, but it brings a complication that wasn't there before."}]},
    "bas_tipo_evento": {"nombre": "Type of event", "tipo": "simple", "dado": "d12", "nota": "Rolled when you ask for a random event, when a question to the oracle comes up double (depending on the option “Random events on doubles”), when a scene is interrupted (exceptional no) or when you start a scene without saying what you expect.", "entradas": [{"rango": "1", "id": "obstaculo", "texto": "An obstacle gets in the way", "nota": "Something blocks the path or complicates what you had in mind: a jammed door, a guard, bad weather, a tool that fails."}, {"rango": "2", "id": "noticia", "texto": "News or a clue arrives", "nota": "The characters learn something new: a rumor, a letter, a footprint, a half-heard conversation."}, {"rango": "3", "id": "pide_ayuda", "texto": "Someone asks for help or makes an offer", "nota": "An NPC comes up with a request, a proposal or a deal.", "luego": [{"elegir": "pnjs", "guardar": "pnj", "si_vacia": [{"decir": "bas.sin_pnjs", "tipo": "ayuda"}]}]}, {"rango": "4", "id": "nuevo_pnj", "texto": "Someone new appears", "nota": "A new person, group or organization comes into play. Add them to the NPC list.", "luego": [{"sugerir": "pnjs"}]}, {"rango": "5", "id": "recurso", "texto": "A resource is gained or lost", "nota": "Money, an object, an advantage, a favor or a permit. You decide whether it is gained or lost, based on what has been happening."}, {"rango": "6", "id": "secreto", "texto": "Something hidden comes to light", "nota": "A secret about an NPC, a place or a thread is revealed."}, {"rango": "7", "id": "cambio_postura", "texto": "Someone changes their stance", "nota": "An ally cools off, a rival softens or a neutral party picks a side.", "luego": [{"elegir": "pnjs", "guardar": "pnj", "si_vacia": [{"decir": "bas.sin_pnjs", "tipo": "ayuda"}]}]}, {"rango": "8", "id": "entorno", "texto": "The surroundings change", "nota": "The place or the weather changes: people arrive, night falls, it starts to rain, a noise, a door that opens."}, {"rango": "9", "id": "apremia", "texto": "Time is running short", "nota": "A thread speeds up: a deadline, a threat or a rival appears and forces a decision now.", "luego": [{"elegir": "hilos", "guardar": "hilo", "si_vacia": [{"decir": "bas.sin_hilos", "tipo": "ayuda"}], "filtro": "el.campos.subtipo == 'hilo'", "texto": "Threads"}]}, {"rango": "10", "id": "oportunidad", "texto": "An opportunity opens up", "nota": "A thread finds a shortcut, a door left ajar or unexpected help.", "luego": [{"elegir": "hilos", "guardar": "hilo", "si_vacia": [{"decir": "bas.sin_hilos", "tipo": "ayuda"}], "filtro": "el.campos.subtipo == 'hilo'", "texto": "Threads"}]}, {"rango": "11", "id": "prueba_pj", "texto": "A character is put to the test", "nota": "Something challenges a character: their courage, their patience, their word, their will to go on.", "luego": [{"elegir": "pjs", "guardar": "pj"}]}, {"rango": "12", "id": "calma", "texto": "Uneasy calm", "nota": "Nothing visible changes for now. It may be a detail that doesn't add up, an odd silence, or just a breather."}]},

    "palabras_accion": {
      "nombre": "Words: Action", "tipo": "simple", "dado": "d40", "grupo": "Words", "palabras": true,
      "sinonimos": ["action", "actions", "verb"],
      "lista": [
        "Seek", "Hide", "Protect", "Attack", "Flee", "Help", "Deceive", "Promise", "Betray", "Discover",
        "Build", "Destroy", "Claim", "Yield", "Wait", "Pursue", "Bargain", "Warn", "Steal", "Deliver",
        "Set free", "Trap", "Avenge", "Forgive", "Demand", "Refuse", "Invite", "Watch", "Lie", "Confess",
        "Mend", "Sabotage", "Gather", "Divide", "Arrive", "Depart", "Heal", "Wound", "Learn", "Forget"
      ]
    },
    "palabras_tema": {
      "nombre": "Words: Theme", "tipo": "simple", "dado": "d40", "grupo": "Words", "palabras": true,
      "sinonimos": ["theme", "themes", "noun"],
      "lista": [
        "Money", "Family", "Secret", "Debt", "Road", "Vow", "Rumor", "Power", "Health", "Home",
        "Honor", "Fear", "Alliance", "Enemy", "Treasure", "Law", "Faith", "Memory", "Hunger", "Weather",
        "Message", "Weapon", "Map", "Beast", "Magic", "Illness", "Feast", "Revenge", "Freedom", "Truth",
        "Deception", "Inheritance", "Border", "Trade", "Omen", "Prison", "Friendship", "Pride", "Luck", "The past"
      ]
    },
    "palabras_aspecto": {
      "nombre": "Words: Aspect", "tipo": "simple", "dado": "d40", "grupo": "Words", "palabras": true,
      "sinonimos": ["aspect", "adjective"],
      "lista": [
        "Ancient", "New", "Broken", "Clean", "Filthy", "Silent", "Noisy", "Dark", "Bright", "Cold",
        "Warm", "Damp", "Dry", "Huge", "Tiny", "Heavy", "Feather-light", "Lavish", "Humble", "Abandoned",
        "Crowded", "Empty", "Beautiful", "Ugly", "Strange", "Familiar", "Dangerous", "Peaceful", "Crooked", "Polished",
        "Rusty", "Flowery", "Burnt", "Frozen", "Dusty", "Elegant", "Rustic", "Mysterious", "Cluttered", "Sacred"
      ]
    },
    "palabras_animo": {
      "nombre": "Words: Mood", "tipo": "simple", "dado": "d40", "grupo": "Words", "palabras": true,
      "sinonimos": ["mood", "emotional climate", "attitude"],
      "lista": [
        "Threatening", "Welcoming", "Sad", "Cheerful", "Tense", "Serene", "Hostile", "Solemn", "Unsettling", "Festive",
        "Oppressive", "Hopeful", "Suspicious", "Wistful", "Hurried", "Weary", "Furtive", "Proud", "Fearful", "Curious",
        "Cruel", "Kind", "Careless", "Watchful", "Dreamy", "Cynical", "Generous", "Greedy", "Nervous", "Carefree",
        "Resigned", "Defiant", "Guilty", "Anxious", "Loyal", "Treacherous", "Ingenious", "Stubborn", "Brave", "Exhausted"
      ]
    },
    "bas_conflicto_giro": {"nombre": "Twist in a conflict (2d12)", "tipo": "cruzada", "dado": "2d12", "grupo": "Conflict", "sinonimos": ["conflict twist", "twist in the conflict"], "nota": "The Adventure Table's own table (it doesn't come from any book). Rolled when the d100 of an exchange comes up double, and it happens whatever the yes/no says. 2d12 (the middle values come up most) plus the modifier: how the conflict is going (from −3 to +3) + the conflict's manual modifier, from −6 to +6. Low numbers are bad for you and high ones, good. Used by “Exchange”.", "detalle": "adjusted {tirada + celda[0]}", "ejes": [{"id": "sesgo", "texto": "Modifier", "defecto": "0", "valores": [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]}], "resultados": [{"id": "desastre", "texto": "Disaster: you lose something important (an ally falls, a resource breaks, you lose your position)", "si": "tirada + celda[0] <= 5"}, {"id": "refuerzos", "texto": "The other side is reinforced: more arrive or a new threat appears", "si": "tirada + celda[0] <= 7"}, {"id": "entorno_contra", "texto": "The surroundings turn against you (fire, collapse, crowd, weather, terrain)", "si": "tirada + celda[0] <= 9"}, {"id": "sin_algo", "texto": "You run out of something: a weapon, ammunition, breath, a way out or time", "si": "tirada + celda[0] <= 11"}, {"id": "cambia", "texto": "The other side changes tactics or reveals something you didn't know", "si": "tirada + celda[0] <= 12"}, {"id": "tercero", "texto": "A third party steps in with interests of its own (neither for nor against you, for now)", "si": "tirada + celda[0] <= 13"}, {"id": "pausa", "texto": "A pause: everyone regroups and the situation takes a new shape", "si": "tirada + celda[0] <= 14"}, {"id": "algo_util", "texto": "You find something useful at hand: cover, an object, a shortcut", "si": "tirada + celda[0] <= 16"}, {"id": "entorno_favor", "texto": "The surroundings turn against the other side", "si": "tirada + celda[0] <= 18"}, {"id": "flaquea", "texto": "The other side falters: it hesitates, takes fright, loses someone or wants to negotiate", "si": "tirada + celda[0] <= 20"}, {"id": "ayuda", "texto": "Unexpected help arrives or a decisive way out opens"}], "celdas": {"-6": [-6], "-5": [-5], "-4": [-4], "-3": [-3], "-2": [-2], "-1": [-1], "0": [0], "1": [1], "2": [2], "3": [3], "4": [4], "5": [5], "6": [6]}},
    "bas_dificultad": {"nombre": "Difficulty of a conflict", "tipo": "simple", "dado": "d6", "respuesta": true, "grupo": "Conflict", "sinonimos": ["conflict difficulty", "difficulty of the conflict"], "nota": "Used by “Start conflict” when you pick a random difficulty. Each one sets the length of the Win and Lose bars: Easy 2 versus 3, Moderate 3 versus 3, Hard 3 versus 2, Very hard 4 versus 2. The middle ones come up more often.", "entradas": [{"rango": "1", "id": "facil", "texto": "Easy"}, {"rango": "2-3", "id": "moderado", "texto": "Moderate"}, {"rango": "4-5", "id": "dificil", "texto": "Hard"}, {"rango": "6", "id": "muy_dificil", "texto": "Very hard"}]},
    "mt_dificultad": {"nombre": "Difficulty of an encounter", "tipo": "simple", "dado": "d20", "respuesta": true, "grupo": "Encounter", "sinonimos": ["difficulty", "encounter difficulty", "difficulty of the encounter"], "nota": "A player's table. It works on its own (for example, to set up an encounter for another game) and also for conflicts: each difficulty sets the length of the Win and Lose bars (Easy 2 versus 3, Moderate 3 versus 3, Hard 3 versus 2, Very hard 4 versus 2; those numbers are in “Start a conflict”, from Basic). Used by “Difficulty”, “Encounter” and “Start conflict” (at random).", "entradas": [{"rango": "1-4", "id": "muy_dificil", "texto": "Very hard", "datos": {}}, {"rango": "5-10", "id": "dificil", "texto": "Hard", "datos": {}}, {"rango": "11-16", "id": "moderado", "texto": "Moderate", "datos": {}}, {"rango": "17-20", "id": "facil", "texto": "Easy", "datos": {}}]},
    "mt_dinamica": {"nombre": "Encounter dynamics", "tipo": "simple", "dado": "pesos", "grupo": "Encounter", "sinonimos": ["dynamics", "encounter dynamics", "dynamics of the encounter"], "nota": "A player's list: something extra that shapes the encounter, besides fighting (all equally likely). The texts in parentheses are clarifications. Used by “Encounter dynamics” and “Encounter” (if the oracle says there is something more).", "entradas": [{"peso": 1, "id": "proteger", "texto": "Protect or escort something or someone", "datos": {}}, {"peso": 1, "id": "destruir", "texto": "Destroy, disable or close something", "datos": {}}, {"peso": 1, "id": "posicion", "texto": "Survive in, hold or seize a position", "datos": {}}, {"peso": 1, "id": "proceso", "texto": "Interrupt or complete a process (something already under way)", "datos": {}}, {"peso": 1, "id": "escapar", "texto": "Escape or give chase", "datos": {}}, {"peso": 1, "id": "recuperar", "texto": "Recover, steal or carry something", "datos": {}}, {"peso": 1, "id": "objetivo", "texto": "Neutralize a priority target", "datos": {}}, {"peso": 1, "id": "colateral", "texto": "Avoid collateral damage", "datos": {}}, {"peso": 1, "id": "eleccion", "texto": "Choose between conflicting goals (a moral choice)", "datos": {}}, {"peso": 1, "id": "evitar", "texto": "Avoid combat or slip in unseen", "datos": {}}, {"peso": 1, "id": "beneficio", "texto": "Win an optional benefit (something extra to be gained, if you take the risk)", "datos": {}}, {"peso": 1, "id": "enemigos", "texto": "Enemy dynamics (something particular about how they act or what they want)", "datos": {}}, {"peso": 1, "id": "terreno", "texto": "Terrain dynamics (the place matters in the encounter)", "datos": {}}]}
  },

  "procedimientos": {
    "bas_al_cerrar_escena": {"nombre": "When the scene closes: threads, clocks and conflicts", "pasos": [{"para_cada": "hilos", "variable": "r", "filtro": "r.campos.subtipo == 'reloj' && r.campos.avanza == 'tirada' && numero(r.campos.avance) < numero(r.campos.largo) && (r.campos.forma != 'enfrentado' || numero(r.campos.contra) < numero(r.campos.largo_contra))", "pasos": [{"llamar": "bas_reloj_tirada", "con": {"reloj_id": "r.id"}}]}, {"botones": [{"para_cada": "hilos", "si": "el.campos.subtipo == 'hilo' && el.campos.forma != 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo)", "texto": "+1 {el.nombre}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1"}, "descripcion": "Adds 1 to the progress of “{el.nombre}” (at {numero(el.campos.avance)} of {el.campos.largo})."}, {"para_cada": "hilos", "si": "el.campos.subtipo == 'hilo' && el.campos.forma == 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo) && numero(el.campos.contra) < numero(el.campos.largo_contra)", "texto": "+1 {el.nombre}: {vacio(el.campos.lado_favor) ? 'in favor' : el.campos.lado_favor}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1", "campo": "'avance'"}, "descripcion": "Adds 1 box to the side in favor of “{el.nombre}” (at {numero(el.campos.avance)} of {el.campos.largo})."}, {"para_cada": "hilos", "si": "el.campos.subtipo == 'hilo' && el.campos.forma == 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo) && numero(el.campos.contra) < numero(el.campos.largo_contra)", "texto": "+1 {el.nombre}: {vacio(el.campos.lado_contra) ? 'against' : el.campos.lado_contra}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1", "campo": "'contra'"}, "descripcion": "Adds 1 box to the side against in “{el.nombre}” (at {numero(el.campos.contra)} of {el.campos.largo_contra})."}], "titulo": "Did any thread advance?", "clave": "'bas-avance-hilos'"}, {"botones": [{"para_cada": "hilos", "si": "el.campos.subtipo == 'reloj' && el.campos.avanza == 'al_cerrar' && el.campos.forma != 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo)", "texto": "+1 {el.nombre}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1"}, "descripcion": "Adds 1 box to “{el.nombre}” (at {numero(el.campos.avance)} of {el.campos.largo})."}, {"para_cada": "hilos", "si": "el.campos.subtipo == 'reloj' && el.campos.avanza == 'al_cerrar' && el.campos.forma == 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo) && numero(el.campos.contra) < numero(el.campos.largo_contra)", "texto": "+1 {el.nombre}: {vacio(el.campos.lado_favor) ? 'in favor' : el.campos.lado_favor}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1", "campo": "'avance'"}, "descripcion": "Adds 1 box to the side in favor of “{el.nombre}” (at {numero(el.campos.avance)} of {el.campos.largo})."}, {"para_cada": "hilos", "si": "el.campos.subtipo == 'reloj' && el.campos.avanza == 'al_cerrar' && el.campos.forma == 'enfrentado' && numero(el.campos.avance) < numero(el.campos.largo) && numero(el.campos.contra) < numero(el.campos.largo_contra)", "texto": "+1 {el.nombre}: {vacio(el.campos.lado_contra) ? 'against' : el.campos.lado_contra}", "procedimiento": "bas_avanzar", "parametros": {"lista": "'hilos'", "id": "el.id", "cuanto": "1", "campo": "'contra'"}, "descripcion": "Adds 1 box to the side against in “{el.nombre}” (at {numero(el.campos.contra)} of {el.campos.largo_contra})."}], "titulo": "Did any clock advance?", "clave": "'bas-avance-relojes'"}, {"botones": [{"para_cada": "hilos", "si": "el.campos.subtipo == 'conflicto'", "texto": "Close “{el.nombre}”", "procedimiento": "bas_conflicto_cerrar", "parametros": {"conflicto": "el.nombre", "conflicto_id": "el.id"}, "descripcion": "Closes “{el.nombre}” without resolving it (neither won nor lost; Win stands at {numero(el.campos.avance)} of {el.campos.largo}, Lose at {numero(el.campos.contra)} of {el.campos.largo_contra}). If you don't tap it, it stays open for the next scene."}], "titulo": "Open conflicts: do you want to close them?", "clave": "'bas-cierre-conflictos'"}]},
    "bas_avanzar": {"nombre": "Advance a progress marker", "pasos": [{"fijar": "l", "valor": "!vacio(entrada.lista) ? entrada.lista : entrada.ficha_lista"}, {"fijar": "eid", "valor": "!vacio(entrada.id) ? entrada.id : entrada.ficha_id"}, {"fijar": "ck", "valor": "vacio(entrada.campo) ? '' : entrada.campo"}, {"si": "vacio(l) || vacio(eid)", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"buscar": "{l}", "id": "eid", "guardar": "el"}, {"si": "!el", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"fijar": "lado", "valor": "el.campos.forma != 'enfrentado' && el.campos.subtipo != 'conflicto' ? '' : (ck == 'contra' ? (vacio(el.campos.lado_contra) ? 'against' : el.campos.lado_contra) : (vacio(el.campos.lado_favor) ? 'in favor' : el.campos.lado_favor))"}, {"fijar": "nota", "valor": "vacio(entrada.nota) ? '' : entrada.nota"}, {"si": "entrada.pedir_nota && vacio(nota)", "entonces": [{"preguntar": "bas.avance_pedir_nota", "libre": true, "omitir": "bas.avance_sin_comentario", "guardar": "nota"}]}, {"avanzar": "{l}", "elemento": "el", "campo": "{ck}", "cuanto": "vacio(entrada.cuanto) ? 1 : numero(entrada.cuanto)", "guardar": "a"}, {"si": "a && a.antes == a.ahora", "entonces": [{"decir": "bas.avance_sin_cambio", "tipo": "ayuda"}], "sino": [{"si": "a", "entonces": [{"actualizar": "{l}", "elemento": "el", "notas": "“{el.nombre}”{vacio(lado) ? '' : ' · ' + lado} {a.ahora > a.antes ? 'advances' : 'goes back'}: {a.ahora} of {a.max}.{vacio(nota) ? '' : ' ' + nota}", "en_diario": true, "silencioso": true}]}]}]}]}]},
    "bas_marcador_lleno": {"nombre": "Marker full", "pasos": [{"buscar": "hilos", "id": "entrada.id", "guardar": "r"}, {"si": "!r", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"si": "r.campos.subtipo == 'conflicto'", "entonces": [{"actualizar": "hilos", "elemento": "r", "cerrado": "true", "silencioso": true}, {"si": "entrada.campo == 'contra'", "entonces": [{"decir": "bas.conflicto_perdido"}], "sino": [{"decir": "bas.conflicto_ganado"}]}, {"botones": [], "clave": "'conflicto:' + r.id"}], "sino": [{"si": "r.campos.forma == 'enfrentado'", "entonces": [{"fijar": "lado", "valor": "entrada.campo == 'contra' ? (vacio(r.campos.lado_contra) ? 'against' : r.campos.lado_contra) : (vacio(r.campos.lado_favor) ? 'in favor' : r.campos.lado_favor)"}, {"decir": "bas.marcador_lleno_lado"}], "sino": [{"si": "r.campos.subtipo == 'reloj'", "entonces": [{"decir": "bas.reloj_lleno"}], "sino": [{"decir": "bas.hilo_completo"}, {"decir": "bas.hilo_completo_ayuda", "tipo": "ayuda"}]}]}, {"botones": [{"texto": "Cross out “{entrada.nombre}”", "procedimiento": "bas_tachar", "parametros": {"lista": "entrada.lista", "id": "entrada.id"}, "descripcion": "Crosses it off the list (it stays as history). A thread that is crossed out no longer comes up in random events."}, {"si": "r.campos.subtipo == 'reloj' || r.campos.forma == 'enfrentado'", "texto": "Start over", "procedimiento": "bas_reloj_reiniciar", "parametros": {"id": "entrada.id"}, "descripcion": "Sets it back to 0 (e.g. the threat withdraws but is still out there). In a contested one, both sides."}], "clave": "'bas-completo:' + entrada.id"}]}]}]},
    "bas_reloj_tirada": {"nombre": "Does the clock advance?", "pasos": [{"fijar": "rid", "valor": "!vacio(reloj_id) ? reloj_id : entrada.ficha_id"}, {"buscar": "hilos", "id": "rid", "guardar": "r"}, {"si": "!r", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"decir": "bas.reloj_pregunta", "tipo": "mecanico"}, {"tirar": "oraculo", "ejes": {"probabilidad": "r.campos.probabilidad"}, "guardar": "t"}, {"fijar": "sale_si", "valor": "t.id == 'si_exc' || t.id == 'si' || t.id == 'si_pero'"}, {"si": "r.campos.forma == 'enfrentado'", "entonces": [{"fijar": "ck", "valor": "sale_si ? 'avance' : 'contra'"}, {"fijar": "lado", "valor": "sale_si ? (vacio(r.campos.lado_favor) ? 'in favor' : r.campos.lado_favor) : (vacio(r.campos.lado_contra) ? 'against' : r.campos.lado_contra)"}, {"avanzar": "hilos", "elemento": "r", "campo": "{ck}", "cuanto": "t.id == 'si_exc' || t.id == 'no_exc' ? 2 : 1", "guardar": "a"}, {"si": "a && a.ahora < a.max", "entonces": [{"decir": "bas.reloj_avanza_lado"}]}], "sino": [{"si": "sale_si", "entonces": [{"avanzar": "hilos", "elemento": "r", "cuanto": "t.id == 'si_exc' ? 2 : 1", "guardar": "a"}, {"si": "a && a.ahora < a.max", "entonces": [{"decir": "bas.reloj_avanza"}]}], "sino": [{"decir": "bas.reloj_no_avanza"}]}]}]}]},
    "bas_tachar": {"nombre": "Cross out a progress marker", "pasos": [{"buscar": "{entrada.lista}", "id": "entrada.id", "guardar": "el"}, {"si": "!el", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"actualizar": "{entrada.lista}", "elemento": "el", "cerrado": "true", "silencioso": true}, {"decir": "bas.tachado", "tipo": "mecanico"}, {"botones": [], "clave": "'bas-completo:' + entrada.id"}]}]},
    "bas_reloj_reiniciar": {"nombre": "Start over (both sides)", "pasos": [{"buscar": "hilos", "id": "entrada.id", "guardar": "r"}, {"si": "!r", "entonces": [{"decir": "bas.avance_sin_elemento", "tipo": "ayuda"}], "sino": [{"avanzar": "hilos", "elemento": "r", "campo": "avance", "valor": "0"}, {"si": "r.campos.forma == 'enfrentado'", "entonces": [{"avanzar": "hilos", "elemento": "r", "campo": "contra", "valor": "0"}]}, {"botones": [], "clave": "'bas-completo:' + entrada.id"}]}]},
    "bas_reloj_nuevo": {"nombre": "New clock", "pasos": [{"fijar": "nom", "valor": "entrada.nombre"}, {"si": "vacio(nom)", "entonces": [{"preguntar": "bas.reloj_pedir_nombre", "libre": true, "guardar": "nom"}]}, {"si": "vacio(nom)", "entonces": [{"decir": "bas.reloj_sin_nombre", "tipo": "ayuda"}], "sino": [{"preguntar": "bas.reloj_pedir_forma", "guardar": "forma", "opciones": [{"id": "simple", "texto": "Simple (one bar)"}, {"id": "enfrentado", "texto": "Contested (one side in favor and one against)"}]}, {"fijar": "enf", "valor": "forma == 'enfrentado'"}, {"fijar": "lf", "valor": "''"}, {"fijar": "lc", "valor": "''"}, {"fijar": "segc", "valor": "'6'"}, {"si": "enf", "entonces": [{"preguntar": "bas.reloj_pedir_lado_favor", "libre": true, "guardar": "lf", "opciones": [{"id": "In favor", "texto": "In favor"}]}, {"fijar": "lf", "valor": "vacio(lf) ? 'In favor' : lf"}, {"fijar": "lado", "valor": "lf"}, {"preguntar": "bas.reloj_pedir_segmentos_lado", "guardar": "seg", "libre": true, "opciones": [{"id": "4", "texto": "4"}, {"id": "6", "texto": "6"}, {"id": "8", "texto": "8"}, {"id": "10", "texto": "10"}, {"id": "12", "texto": "12"}]}, {"preguntar": "bas.reloj_pedir_lado_contra", "libre": true, "guardar": "lc", "opciones": [{"id": "Against", "texto": "Against"}]}, {"fijar": "lc", "valor": "vacio(lc) ? 'Against' : lc"}, {"fijar": "lado", "valor": "lc"}, {"preguntar": "bas.reloj_pedir_segmentos_lado", "guardar": "segc", "libre": true, "opciones": [{"id": "4", "texto": "4"}, {"id": "6", "texto": "6"}, {"id": "8", "texto": "8"}, {"id": "10", "texto": "10"}, {"id": "12", "texto": "12"}]}], "sino": [{"preguntar": "bas.reloj_pedir_segmentos", "guardar": "seg", "libre": true, "opciones": [{"id": "4", "texto": "4"}, {"id": "6", "texto": "6"}, {"id": "8", "texto": "8"}, {"id": "10", "texto": "10"}, {"id": "12", "texto": "12"}]}]}, {"preguntar": "bas.reloj_pedir_avanza", "guardar": "av", "opciones": [{"id": "al_cerrar", "texto": "Ask me when each scene closes"}, {"id": "tirada", "texto": "Oracle roll when each scene closes"}, {"id": "a_mano", "texto": "Only by hand"}]}, {"fijar": "prob", "valor": "'50_50'"}, {"si": "av == 'tirada' && enf", "entonces": [{"preguntar": "bas.reloj_pedir_probabilidad_enf", "guardar": "prob", "opciones": [{"id": "casi_imposible", "texto": "Almost impossible"}, {"id": "muy_improbable", "texto": "Very unlikely"}, {"id": "improbable", "texto": "Unlikely"}, {"id": "50_50", "texto": "50/50"}, {"id": "probable", "texto": "Likely"}, {"id": "muy_probable", "texto": "Very likely"}, {"id": "casi_seguro", "texto": "Almost certain"}]}]}, {"si": "av == 'tirada' && !enf", "entonces": [{"preguntar": "bas.reloj_pedir_probabilidad", "guardar": "prob", "opciones": [{"id": "casi_imposible", "texto": "Almost impossible"}, {"id": "muy_improbable", "texto": "Very unlikely"}, {"id": "improbable", "texto": "Unlikely"}, {"id": "50_50", "texto": "50/50"}, {"id": "probable", "texto": "Likely"}, {"id": "muy_probable", "texto": "Very likely"}, {"id": "casi_seguro", "texto": "Almost certain"}]}]}, {"fijar": "seg", "valor": "numero(seg) >= 1 ? texto(min(100, numero(seg) - numero(seg) % 1)) : '6'"}, {"fijar": "segc", "valor": "numero(segc) >= 1 ? texto(min(100, numero(segc) - numero(segc) % 1)) : '6'"}, {"agregar": "hilos", "nombre": "{nom}", "mencionar": true, "silencioso": true, "campos": {"subtipo": "'reloj'", "forma": "enf ? 'enfrentado' : 'simple'", "lado_favor": "lf", "avance": "0", "largo": "seg", "lado_contra": "lc", "contra": "0", "largo_contra": "segc", "avanza": "vacio(av) ? 'al_cerrar' : av", "probabilidad": "vacio(prob) ? '50_50' : prob"}}, {"si": "enf", "entonces": [{"decir": "bas.reloj_creado_enf", "tipo": "mecanico"}], "sino": [{"decir": "bas.reloj_creado", "tipo": "mecanico"}]}]}]},
    "bas_precio_tirar": {"nombre": "Roll on Price", "pasos": [{"tirar": "bas_precio", "guardar": "pr", "narrar": "Price: {pr.texto}."}, {"si": "!vacio(pr.nota)", "entonces": [{"decir": "{pr.nota}", "tipo": "ayuda"}]}]},
    "bas_pregunta": {
      "nombre": "Question to the oracle",
      "tipo_interpretacion": "oraculo",
      "pasos": [
        { "tirar": "oraculo", "guardar": "r" },
        { "decir": "bas.resp.{r.id}" },
        { "si": "r.id == 'si_pero'", "entonces": [ { "ayuda_evento": "si_pero" } ] },
        { "si": "r.id == 'no_pero'", "entonces": [ { "ayuda_evento": "no_pero" } ] },
        { "llamar": "bas_chequear_evento", "con": { "tirada": "r.tirada" } },
        { "si": "opciones.bas_mejorar && r.id != 'si_exc'", "entonces": [
          { "fijar": "sig", "valor": "r.id == 'no_exc' ? 'No' : (r.id == 'no' ? 'No, but' : (r.id == 'no_pero' ? 'Yes, but' : (r.id == 'si_pero' ? 'Yes' : 'Exceptional yes')))" },
          { "botones": [ { "texto": "Roll on Price", "procedimiento": "bas_precio_tirar", "descripcion": "Rolls on the [[Price]] table for an idea of what it costs to raise the result." } ],
            "plegado": true, "titulo": "Improve result", "explicacion": "bas.mejorar_explica" }
        ] }
      ]
    },
    "bas_chequear_evento": {
      "nombre": "Is there a random event? (doubles)",
      "descripcion": "If the oracle roll is a double that counts for the option “Random events on doubles”, it rolls a random event.",
      "pasos": [
        { "si": "(tirada % 11 == 0 && tirada < 100 && (opciones.bas_dobles == 'todos' || (opciones.bas_dobles == 'hasta_55' && tirada <= 55))) || (tirada == 100 && opciones.bas_dobles == 'todos')", "entonces": [
          { "decir": "bas.evento_dobles", "tipo": "titulo" },
          { "llamar": "bas_evento" }
        ] }
      ]
    },
    "bas_sig_descripcion": {
      "nombre": "Words: Aspect + Mood (for other procedures)",
      "pasos": [
        { "tirar": "palabras_aspecto", "guardar": "a" },
        { "tirar": "palabras_animo", "guardar": "b" },
        { "devolver": { "texto": "a.texto + ' / ' + b.texto", "aspecto": "a.texto", "animo": "b.texto", "frase": "minuscula(a.texto) + ' and ' + minuscula(b.texto)" } }
      ]
    },
    "bas_significado": {
      "nombre": "Words: Action + Theme",
      "pasos": [
        { "tirar": "palabras_accion", "guardar": "a" },
        { "tirar": "palabras_tema", "guardar": "s" },
        { "devolver": { "texto": "a.texto + ' / ' + s.texto", "accion": "a.texto", "tema": "s.texto" } }
      ]
    },
    "bas_evento": {"nombre": "Random event", "tipo_interpretacion": "suceso", "pasos": [{"tirar": "bas_tipo_evento", "guardar": "foco"}, {"llamar": "bas_significado", "guardar": "sig"}, {"decir": "bas.evento"}, {"si": "pnj", "entonces": [{"sugerir_nota": "pnjs", "nombre": "{pnj.nombre}", "texto": "Event: {foco.texto}. Words: “{sig.texto}”."}]}, {"si": "hilo", "entonces": [{"sugerir_nota": "hilos", "nombre": "{hilo.nombre}", "texto": "Event: {foco.texto}. Words: “{sig.texto}”.", "acciones": [{"texto": "Write down and advance", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1}, "nota_como": "nota", "si": "el.campos.subtipo != 'conflicto' && el.campos.forma != 'enfrentado' && !el.cerrado"}]}]}, {"si": "pj", "entonces": [{"sugerir_nota": "pjs", "nombre": "{pj.nombre}", "texto": "Event: {foco.texto}. Words: “{sig.texto}”."}]}, {"si": "!vacio(foco.nota)", "entonces": [{"decir": "{foco.nota}", "tipo": "ayuda"}]}]},
    "bas_escena": {
      "nombre": "New scene",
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
      "nombre": "End scene",
      "pasos": [
        { "si": "!escena.abierta", "entonces": [ { "decir": "bas.escena_no_hay", "tipo": "ayuda" } ], "sino": [
          { "decir": "bas.escena_fin" },
          { "escena": "cerrar" }
        ] }
      ]
    },
    "bas_dados": {
      "nombre": "Dice roll",
      "descripcion": "Rolls a dice expression (`1d10`, `1d7+2d4`, `1d100+10d12+30`) and shows every die and the total.",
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
      "nombre": "Words: Action + Theme",
      "pasos": [
        { "llamar": "bas_significado", "guardar": "r" },
        { "si": "!vacio(entrada.pnj)", "entonces": [ { "decir": "bas.acciones_pnj" } ], "sino": [ { "decir": "bas.acciones" } ] }
      ]
    },
    "bas_descripcion": {
      "nombre": "Words: Aspect + Mood",
      "pasos": [
        { "tirar": "palabras_aspecto", "guardar": "a" },
        { "tirar": "palabras_animo", "guardar": "b" },
        { "si": "!vacio(entrada.pnj)", "entonces": [ { "decir": "bas.descripcion_pnj" } ], "sino": [
          { "si": "!vacio(entrada.lugar)", "entonces": [ { "decir": "bas.descripcion_lugar" } ], "sino": [ { "decir": "bas.descripcion" } ] }
        ] }
      ]
    },
    "bas_conflicto_nuevo": {"nombre": "Start a conflict", "descripcion": "Writes down a conflict in the Progress markers: what is at stake and how hard it is. It is two bars, Win and Lose; the difficulty sets the length of each one (Easy 2 versus 3 … Very hard 4 versus 2).", "sinonimos": ["start conflict", "new conflict"], "pasos": [{"fijar": "nom", "valor": "entrada.que"}, {"si": "vacio(nom)", "entonces": [{"preguntar": "What is at stake? (e.g. “escape from the harbor with the map”)", "libre": true, "guardar": "nom"}]}, {"si": "vacio(nom)", "entonces": [{"fijar": "nom", "valor": "'Conflict'"}]}, {"fijar": "dif", "valor": "entrada.dificultad"}, {"si": "vacio(dif)", "entonces": [{"preguntar": "How hard is it? The first number is how many boxes have to be filled to win; the second, to lose.", "opciones": [{"id": "facil", "texto": "Easy (2 versus 3)"}, {"id": "moderado", "texto": "Moderate (3 versus 3)"}, {"id": "dificil", "texto": "Hard (3 versus 2)"}, {"id": "muy_dificil", "texto": "Very hard (4 versus 2)"}, {"id": "azar", "texto": "🎲 At random"}], "guardar": "dif"}]}, {"si": "dif == 'azar'", "entonces": [{"tirar": "bas_dificultad", "guardar": "dt"}, {"fijar": "dif", "valor": "dt.id"}]}, {"fijar": "dif", "valor": "dif == 'trivial' ? 'facil' : dif == 'letal' ? 'muy_dificil' : dif"}, {"fijar": "gana", "valor": "dif == 'facil' ? 2 : dif == 'muy_dificil' ? 4 : 3"}, {"fijar": "pierde", "valor": "dif == 'dificil' ? 2 : dif == 'muy_dificil' ? 2 : 3"}, {"fijar": "difn", "valor": "dif == 'facil' ? 'Easy' : dif == 'dificil' ? 'Hard' : dif == 'muy_dificil' ? 'Very hard' : 'Moderate'"}, {"agregar": "hilos", "nombre": "{nom}", "campos": {"subtipo": "'conflicto'", "forma": "'enfrentado'", "lado_favor": "'Win'", "avance": "'0'", "largo": "texto(gana)", "lado_contra": "'Lose'", "contra": "'0'", "largo_contra": "texto(pierde)", "mod": "'0'"}, "mencionar": true, "guardar": "cn"}, {"decir": "bas.conflicto_nuevo"}, {"botones": [{"intencion": "intercambio", "parametros": {"conflicto": "cn.nombre", "conflicto_id": "cn.id"}, "por_eje": "oraculo.probabilidad", "parametro": "probabilidad"}], "titulo": "Exchange:", "con_texto": "What are you trying to do? (optional)", "clave": "'conflicto:' + cn.id"}, {"botones": [], "clave": "'intercambio-suelto'"}, {"botones": [], "clave": "'encuentro'"}]},
    "bas_intercambio": {"nombre": "Exchange in a conflict", "descripcion": "A yes/no question to the Basic oracle that fills boxes of the conflict: yes and yes, but, 1 of Win; no and no, but, 1 of Lose; exceptional ones, 2. If the d100 comes up double, it also rolls a twist (2d12) with the modifier for how the conflict is going plus the manual one. The first bar to fill up decides, and the conflict is crossed out. Without an open conflict it is a one-off exchange: it says what it is worth and rolls the twist (without a modifier), but it doesn't keep count.", "sinonimos": ["exchange"], "pasos": [{"fijar": "nombre", "valor": "entrada.conflicto"}, {"buscar": "hilos", "id": "entrada.conflicto_id", "guardar": "ci"}, {"si": "ci && minuscula(ci.nombre) == minuscula(nombre)", "entonces": [{"fijar": "c", "valor": "ci"}], "sino": [{"buscar": "hilos", "nombre": "{nombre}", "guardar": "c"}]}, {"si": "(!c || c.cerrado) && !vacio(entrada.conflicto_id)", "entonces": [{"buscar": "hilos", "id": "entrada.conflicto_id", "guardar": "c2"}, {"si": "c2", "entonces": [{"fijar": "c", "valor": "c2"}, {"fijar": "nombre", "valor": "c2.nombre"}]}]}, {"si": "c && c.campos.subtipo != 'conflicto'", "entonces": [{"fijar": "c", "valor": "null"}]}, {"tirar": "oraculo", "guardar": "r"}, {"decir": "bas.intercambio_resp.{r.id}"}, {"fijar": "sale_si", "valor": "r.id == 'si_exc' || r.id == 'si' || r.id == 'si_pero'"}, {"fijar": "cuanto", "valor": "r.id == 'si_exc' || r.id == 'no_exc' ? 2 : 1"}, {"fijar": "paso", "valor": "sale_si ? cuanto : 0 - cuanto"}, {"si": "r.id == 'si_pero'", "entonces": [{"ayuda_evento": "si_pero"}]}, {"si": "r.id == 'no_pero'", "entonces": [{"ayuda_evento": "no_pero"}]}, {"si": "!c || c.cerrado", "entonces": [{"decir": "bas.intercambio_suelto"}, {"decir": "bas.intercambio_suelto_aviso", "tipo": "ayuda"}, {"si": "r.tirada % 11 == 0 || r.tirada == 100", "entonces": [{"tirar": "bas_conflicto_giro", "ejes": {"sesgo": "0"}, "guardar": "g"}, {"decir": "bas.conflicto_giro_suelto"}]}, {"botones": [{"intencion": "intercambio", "parametros": {"conflicto": "''"}, "por_eje": "oraculo.probabilidad", "parametro": "probabilidad"}], "titulo": "One-off exchange:", "con_texto": "What are you trying to do? (optional)", "clave": "'intercambio-suelto'"}], "sino": [{"fijar": "gana", "valor": "max(1, numero(c.campos.largo))"}, {"fijar": "pierde", "valor": "max(1, numero(c.campos.largo_contra))"}, {"fijar": "fa", "valor": "min(gana, numero(c.campos.avance) + (sale_si ? cuanto : 0))"}, {"fijar": "co", "valor": "min(pierde, numero(c.campos.contra) + (sale_si ? 0 : cuanto))"}, {"fijar": "lado", "valor": "sale_si ? (vacio(c.campos.lado_favor) ? 'Win' : c.campos.lado_favor) : (vacio(c.campos.lado_contra) ? 'Lose' : c.campos.lado_contra)"}, {"decir": "bas.intercambio"}, {"si": "r.tirada % 11 == 0 || r.tirada == 100", "entonces": [{"fijar": "cv", "valor": "(7 * fa * pierde - 7 * co * gana) / (2 * gana * pierde)"}, {"fijar": "cm", "valor": "numero(c.campos.mod)"}, {"fijar": "sesgo", "valor": "max(-6, min(6, cv + cm))"}, {"tirar": "bas_conflicto_giro", "ejes": {"sesgo": "sesgo"}, "guardar": "g"}, {"decir": "bas.conflicto_giro"}]}, {"botones": [{"intencion": "intercambio", "parametros": {"conflicto": "c.nombre", "conflicto_id": "c.id"}, "por_eje": "oraculo.probabilidad", "parametro": "probabilidad", "si": "fa < gana && co < pierde"}], "titulo": "Exchange:", "con_texto": "What are you trying to do? (optional)", "clave": "'conflicto:' + c.id"}, {"avanzar": "hilos", "elemento": "c", "campo": "{sale_si ? 'avance' : 'contra'}", "cuanto": "cuanto", "silencioso": true}]}]},
    "bas_conflicto_cerrar": {"nombre": "Close a conflict", "descripcion": "Closes (crosses out) a conflict without resolving it: lets you choose among the open ones (or closes the one you name with !). It declares no winner; it says where it stood.", "sinonimos": ["close conflict"], "pasos": [{"fijar": "nombre", "valor": "entrada.conflicto"}, {"buscar": "hilos", "id": "entrada.conflicto_id", "guardar": "c"}, {"si": "!c", "entonces": [{"buscar": "hilos", "nombre": "{nombre}", "guardar": "c"}]}, {"si": "c && c.campos.subtipo != 'conflicto'", "entonces": [{"fijar": "c", "valor": "null"}]}, {"si": "!c || c.cerrado", "entonces": [{"si": "cantidad(donde(estado.hilos, 'subtipo', 'conflicto')) == 0", "entonces": [{"decir": "bas.cerrar_sin_conflictos", "tipo": "ayuda"}], "sino": [{"preguntar": "Which conflict do you want to close?", "opciones_de": "donde(estado.hilos, 'subtipo', 'conflicto')", "guardar": "elegido"}, {"buscar": "hilos", "id": "elegido", "guardar": "c"}]}]}, {"si": "c && !c.cerrado", "entonces": [{"actualizar": "hilos", "elemento": "c", "cerrado": "true", "silencioso": true}, {"decir": "bas.conflicto_cerrado"}, {"botones": [], "clave": "'conflicto:' + c.id"}]}]},
    "bas_conflicto_agregado": {"nombre": "Conflict added by hand", "descripcion": "Runs when a conflict is added to the Progress markers by hand: it says how it is won and how it is lost and leaves the exchange buttons, like “Start a conflict”.", "pasos": [{"buscar": "hilos", "id": "entrada.conflicto_id", "guardar": "c"}, {"si": "!c || c.campos.subtipo != 'conflicto'", "entonces": [{"decir": "bas.continuar_sin_conflicto", "tipo": "ayuda"}], "sino": [{"fijar": "gana", "valor": "max(1, numero(c.campos.largo))"}, {"fijar": "pierde", "valor": "max(1, numero(c.campos.largo_contra))"}, {"fijar": "fa", "valor": "numero(c.campos.avance)"}, {"fijar": "co", "valor": "numero(c.campos.contra)"}, {"decir": "bas.conflicto_agregado"}, {"botones": [{"intencion": "intercambio", "parametros": {"conflicto": "c.nombre", "conflicto_id": "c.id"}, "por_eje": "oraculo.probabilidad", "parametro": "probabilidad"}], "titulo": "Exchange:", "con_texto": "What are you trying to do? (optional)", "clave": "'conflicto:' + c.id"}, {"botones": [], "clave": "'intercambio-suelto'"}, {"botones": [], "clave": "'encuentro'"}]}]},
    "bas_conflicto_continuar": {"nombre": "Continue a conflict", "descripcion": "Makes a conflict the current one: if it was closed it reopens (with its bars as they were), it becomes the last one mentioned and leaves the exchange buttons.", "pasos": [{"fijar": "nombre", "valor": "entrada.conflicto"}, {"buscar": "hilos", "id": "entrada.conflicto_id", "guardar": "c"}, {"si": "!c", "entonces": [{"buscar": "hilos", "nombre": "{nombre}", "guardar": "c"}]}, {"si": "c && c.campos.subtipo != 'conflicto'", "entonces": [{"fijar": "c", "valor": "null"}]}, {"si": "!c", "entonces": [{"decir": "bas.continuar_sin_conflicto", "tipo": "ayuda"}], "sino": [{"fijar": "estaba", "valor": "c.cerrado"}, {"si": "estaba", "entonces": [{"actualizar": "hilos", "elemento": "c", "cerrado": "false", "silencioso": true}]}, {"fijar": "gana", "valor": "max(1, numero(c.campos.largo))"}, {"fijar": "pierde", "valor": "max(1, numero(c.campos.largo_contra))"}, {"fijar": "fa", "valor": "numero(c.campos.avance)"}, {"fijar": "co", "valor": "numero(c.campos.contra)"}, {"decir": "bas.conflicto_continua"}, {"si": "fa >= gana || co >= pierde", "entonces": [{"decir": "bas.conflicto_continua_en_fin", "tipo": "ayuda"}]}, {"botones": [{"intencion": "intercambio", "parametros": {"conflicto": "c.nombre", "conflicto_id": "c.id"}, "por_eje": "oraculo.probabilidad", "parametro": "probabilidad"}], "titulo": "Exchange:", "con_texto": "What are you trying to do? (optional)", "clave": "'conflicto:' + c.id"}, {"botones": [], "clave": "'intercambio-suelto'"}]}]},
    "mt_dificultad_tirar": {"nombre": "Difficulty of an encounter", "descripcion": "Rolls the difficulty of an encounter (d20): Very hard, Hard, Moderate or Easy.", "pasos": [{"tirar": "mt_dificultad", "guardar": "d"}, {"decir": "mt.dificultad"}]},
    "mt_dinamica_tirar": {"nombre": "Encounter dynamics", "descripcion": "Rolls something extra that shapes the encounter, besides fighting (protecting someone, escaping, avoiding collateral damage…).", "pasos": [{"tirar": "mt_dinamica", "guardar": "x"}, {"decir": "mt.dinamica"}]},
    "mt_encuentro": {"nombre": "Encounter (difficulty and dynamics)", "descripcion": "Rolls the difficulty of the encounter and asks the oracle whether there is something more (with the probability you choose). It shows the answer as it is: if it is a yes (including “yes, but” and exceptional), it rolls the encounter dynamics. It leaves a button to start a conflict with that difficulty.", "pasos": [{"tirar": "mt_dificultad", "guardar": "d"}, {"decir": "mt.encuentro_dificultad"}, {"decir": "mt.encuentro_pregunta", "tipo": "ayuda"}, {"tirar": "oraculo", "ejes": {"probabilidad": "entrada.probabilidad || '50_50'"}, "guardar": "r"}, {"decir": "bas.resp.{r.id}"}, {"si": "r.id == 'si_pero'", "entonces": [{"ayuda_evento": "si_pero"}]}, {"si": "r.id == 'no_pero'", "entonces": [{"ayuda_evento": "no_pero"}]}, {"si": "r.id == 'si' || r.id == 'si_exc' || r.id == 'si_pero'", "entonces": [{"tirar": "mt_dinamica", "guardar": "x"}, {"decir": "mt.encuentro_dinamica"}], "sino": [{"decir": "mt.encuentro_sin_dinamica"}]}, {"llamar": "bas_chequear_evento", "con": {"tirada": "r.tirada"}}, {"botones": [{"texto": "Start conflict ({d.texto})", "intencion": "conflicto_nuevo", "parametros": {"dificultad": "d.id", "que": "''"}, "descripcion": "Writes down a conflict with this difficulty (it asks you what is at stake)."}], "clave": "'encuentro'"}]}
  },

  "textos": {
    "bas.avance_sin_elemento": ["I couldn't find that marker (was it deleted?)."],
    "bas.avance_pedir_nota": ["“{el.nombre}”{vacio(lado) ? '' : ' · ' + lado} {numero(entrada.cuanto) > 0 ? 'advances' : 'goes back'}. What happened? (It is added to the note about the advance.)"],
    "bas.avance_sin_comentario": ["No comment"],
    "bas.avance_sin_cambio": ["It was already at the limit: nothing changed."],
    "bas.hilo_completo": ["“{entrada.nombre}” has reached the end of its progress: the thread can be resolved."],
    "bas.hilo_completo_ayuda": ["The next scene may be its outcome. When it is resolved, cross it out."],
    "bas.reloj_pregunta": ["Does the clock “{r.nombre}” advance?"],
    "bas.reloj_no_avanza": ["The clock “{r.nombre}” doesn't advance."],
    "bas.reloj_avanza": ["The clock “{r.nombre}” advances: {a.ahora} of {a.max}."],
    "bas.reloj_lleno": ["The clock “{entrada.nombre}” is full."],
    "bas.marcador_lleno_lado": ["In “{entrada.nombre}”, “{lado}” is full: that side wins."],
    "bas.conflicto_nuevo": ["Conflict “{nom}” ({difn}): you win by filling {gana} boxes of Win and lose by filling {pierde} of Lose."],
    "bas.intercambio": ["“{c.nombre}”: +{cuanto} to {lado}. Win {fa} of {gana}, Lose {co} of {pierde}."],
    "bas.conflicto_ganado": ["“{entrada.nombre}” was resolved in your favor (Win is full: {entrada.ahora} of {entrada.max})."],
    "bas.conflicto_perdido": ["“{entrada.nombre}” was resolved against you (Lose is full: {entrada.ahora} of {entrada.max}). What that means is up to you: it doesn't have to be death (captured, wounded, losing something, having to flee…)."],
    "bas.conflicto_cerrado": ["Conflict “{c.nombre}” closed without being resolved: Win stood at {numero(c.campos.avance)} of {c.campos.largo}, Lose at {numero(c.campos.contra)} of {c.campos.largo_contra}. No winner is declared."],
    "bas.conflicto_agregado": ["Conflict “{c.nombre}”: you win by filling {gana} boxes of Win and lose by filling {pierde} of Lose.{fa > 0 || co > 0 ? ' So far, Win ' + fa + ', Lose ' + co + '.' : ''}"],
    "bas.conflicto_continua": ["Conflict “{c.nombre}” {estaba ? 'reopened' : 'under way'}: Win {fa} of {gana}, Lose {co} of {pierde}."],
    "bas.conflicto_continua_en_fin": ["One of the bars is already full: the next exchange that pushes it will resolve it again. If you want to keep it going, change the lengths or the bars on its sheet."],
    "bas.conflicto_giro": ["Double on the d100 ({r.tirada}): a twist! It happens either way, whatever the yes/no says. Modifier {sesgo > 0 ? '+' + sesgo : sesgo} (how it is going {cv > 0 ? '+' + cv : cv}, by hand {cm > 0 ? '+' + cm : cm}). {g.texto}."],
    "bas.conflicto_giro_suelto": ["Double on the d100 ({r.tirada}): a twist! It happens either way, whatever the yes/no says. No modifier (there is no conflict to measure how it is going). {g.texto}."],
    "bas.intercambio_suelto": ["One-off exchange: worth {paso > 0 ? '+' + paso : paso}."],
    "bas.intercambio_suelto_aviso": ["There is no open conflict{vacio(nombre) ? '' : (c ? ' (“' + nombre + '” has already been resolved)' : ' called “' + nombre + '”')}: this exchange doesn't keep a running total or say whether you win or lose; only this one is resolved. To follow it, start one with “Start conflict”."],
    "bas.cerrar_sin_conflictos": ["There are no open conflicts to close."],
    "bas.continuar_sin_conflicto": ["I couldn't find that conflict."],
    "bas.tachado": ["“{el.nombre}” crossed out."],
    "bas.reloj_pedir_nombre": ["What is the clock called? (E.g.: “The soldiers catch up with us”, “The ship sails”.)"],
    "bas.reloj_sin_nombre": ["Without a name, the clock isn't created."],
    "bas.reloj_pedir_segmentos": ["How many boxes does it have? Choose one or type another number, up to 100. (The more boxes, the longer it takes to fill up.)"],
    "bas.reloj_pedir_avanza": ["How does it advance?"],
    "bas.reloj_pedir_probabilidad": ["How likely is it to advance in each scene?"],
    "bas.reloj_creado": ["New clock: “{nom}”, 0 of {seg}."],
    "bas.mejorar_explica": ["**Optional rule:** if this result doesn't work for you, you can **raise it one step** by paying a price. This “{r.texto}” would become **“{sig}”**.\n\nYou choose the price: something that makes sense in the story and that really costs (a wound, time, something lost, someone finding out…). If nothing comes to mind, roll on the **Price** table. Then write it down in the journal.\n\nThe steps, from bottom to top: Exceptional no → No → No, but → Yes, but → Yes → Exceptional yes."],
    "bas.reloj_pedir_forma": ["Is it a simple clock (one bar) or a contested one (two competing bars: one in favor and one against)?"],
    "bas.reloj_pedir_lado_favor": ["What happens if the side in favor wins? (E.g.: “We escape”.) Type it or leave “In favor”."],
    "bas.reloj_pedir_lado_contra": ["What happens if the side against wins? (E.g.: “They catch us”.) Type it or leave “Against”."],
    "bas.reloj_pedir_segmentos_lado": ["How many boxes does “{lado}” have? Choose one or type another number, up to 100."],
    "bas.reloj_pedir_probabilidad_enf": ["How likely is each scene to favor “{lf}”? (If the oracle says yes, “{lf}” advances; if it says no, “{lc}” advances.)"],
    "bas.reloj_creado_enf": ["New clock: “{nom}”, contested: “{lf}” 0 of {seg} versus “{lc}” 0 of {segc}."],
    "bas.reloj_avanza_lado": ["On the clock “{r.nombre}”, “{lado}” advances: {a.ahora} of {a.max}."],
    "bas.intercambio_resp.si_exc": ["Does this exchange go your way? Yes, and exceptionally so!"],
    "bas.intercambio_resp.si": ["Does this exchange go your way? Yes."],
    "bas.intercambio_resp.si_pero": ["Does this exchange go your way? Yes, but…"],
    "bas.intercambio_resp.no_pero": ["Does this exchange go your way? No, but…"],
    "bas.intercambio_resp.no": ["Does this exchange go your way? No."],
    "bas.intercambio_resp.no_exc": ["Does this exchange go your way? No, and exceptionally so!"],
    "bas.resp.si_exc": ["Yes, and exceptionally so!"],
    "bas.resp.si": ["Yes."],
    "bas.resp.si_pero": ["Yes, but…"],
    "bas.resp.no_pero": ["No, but…"],
    "bas.resp.no": ["No."],
    "bas.resp.no_exc": ["No, and exceptionally so!"],
    "bas.evento": [
      "{foco.texto}{pnj ? ' — ' + pnj.nombre : ''}{hilo ? ' — “' + hilo.nombre + '”' : ''}{pj ? ' — ' + pj.nombre : ''}. Words: “{sig.texto}”."
    ],
    "bas.evento_dobles": ["Random event! (doubles: {tirada == 100 ? '00' : tirada})"],
    "bas.sin_pnjs": ["There are no NPCs in the list: it may be someone new."],
    "bas.sin_hilos": ["There are no open threads: this may give rise to a new one."],
    "bas.pedir_expectativa": ["What do you expect to happen in the next scene? (Leave it empty for the scene to come from a random event.)"],
    "bas.escena_si_exc": ["The scene begins as you expected, and exceptionally so."],
    "bas.escena_si": ["The scene begins as you expected."],
    "bas.escena_si_pero": ["The scene begins as you expected, but…"],
    "bas.escena_no_pero": ["The scene begins differently from what you expected, but…"],
    "bas.escena_no": ["The scene begins differently from what you expected."],
    "bas.escena_no_exc": ["Scene interrupted: something else happens instead of what you expected. This event is the cause:"],
    "bas.escena_al_azar": ["The scene comes from a random event:"],
    "bas.escena_fin": ["Scene {escena.numero} is over. Go through the lists: add the new NPCs and threads and cross out the ones that are done."],
    "bas.escena_no_hay": ["There is no open scene."],
    "bas.pedir_dados": ["Which dice do you roll? Type how many and which kind, and add modifiers if you like: 1d10, 1d7+2d4, 1d100+10d12+30."],
    "bas.dados_invalidos": ["I didn't understand that roll. Type it with a quotation mark and dice, adding or subtracting: \"1d10, \"1d7+2d4, \"1d100+10d12+30."],
    "bas.descripcion": [
      "The first thing you notice: “{minuscula(a.texto)}” and “{minuscula(b.texto)}”.",
      "The overall impression: “{minuscula(a.texto)}”; in the air, “{minuscula(b.texto)}”."
    ],
    "bas.descripcion_lugar": [
      "{mayuscula(entrada.lugar)}: “{minuscula(a.texto)}”; the mood, “{minuscula(b.texto)}”.",
      "You look at {entrada.lugar}: “{minuscula(a.texto)}” and “{minuscula(b.texto)}”."
    ],
    "bas.descripcion_pnj": [
      "{entrada.pnj}: “{minuscula(a.texto)}” at first sight; their mood, “{minuscula(b.texto)}”.",
      "You look at {entrada.pnj}: “{minuscula(a.texto)}” and “{minuscula(b.texto)}”."
    ],
    "bas.acciones": [
      "What is going on revolves around “{minuscula(r.accion)}” and “{minuscula(r.tema)}”.",
      "The key: “{minuscula(r.accion)}”, applied to “{minuscula(r.tema)}”."
    ],
    "bas.acciones_pnj": [
      "What {entrada.pnj} is doing revolves around “{minuscula(r.accion)}” and “{minuscula(r.tema)}”.",
      "Think of {entrada.pnj}: “{minuscula(r.accion)}”, applied to “{minuscula(r.tema)}”."
    ],
    "mt.dificultad": ["Difficulty: {d.texto}."],
    "mt.dinamica": ["Encounter dynamics: {x.texto}."],
    "mt.encuentro_dificultad": ["{d.texto} encounter."],
    "mt.encuentro_pregunta": ["Is there something more to this encounter?"],
    "mt.encuentro_dinamica": ["There is something more: {x.texto}."],
    "mt.encuentro_sin_dinamica": ["Nothing more: it is a straightforward encounter."]
  },

  "interpretacion": {
    "inspiracion": ["Action + Theme", "Description"],
    "ganchos": [
      {
        "id": "principal",
        "cuando": { "relacion": "principal" },
        "plantillas": [
          "What does “{palabra}” mean for {nombre}? What would they do, or what would happen to them?",
          "How does “{palabra}” touch {nombre}: do they seek it, suffer it or cause it?"
        ]
      },
      {
        "id": "enemigo",
        "cuando": { "relacion": "conexion", "conexion_tipo": ["enemy", "enemies", "rival", "rivals", "foe", "foes"] },
        "plantillas": [
          "{otro} is an enemy of {nombre}: how does “{palabra}” come into that enmity?",
          "What if “{palabra}” is what {nombre} wants to use against {otro}, or the other way round?"
        ]
      },
      {
        "id": "aliado",
        "cuando": { "relacion": "conexion", "conexion_tipo": ["ally", "allies", "friend", "friends", "family"] },
        "plantillas": [
          "{otro} is connected to {nombre} ({tipo}): how could “{palabra}” bring them closer or put them to the test?",
          "What if “{palabra}” is what {otro} needs from {nombre}, or what {nombre} is hiding from them?"
        ]
      },
      {
        "id": "lugar",
        "cuando": { "relacion": ["conexion", "escena", "involucrado"], "lista": "lugares" },
        "plantillas": [
          "What if “{palabra}” happens in {otro}, or has to do with that place?"
        ]
      },
      {
        "id": "hilo",
        "cuando": { "relacion": ["conexion", "escena", "involucrado"], "lista": "hilos" },
        "plantillas": [
          "What if “{palabra}” complicates or drives forward the thread “{otro}”?"
        ]
      },
      {
        "id": "conexion",
        "cuando": { "relacion": "conexion" },
        "plantillas": [
          "{nombre} and {otro} are connected ({fuerza}/5): what part does “{palabra}” play in that bond?"
        ]
      },
      {
        "id": "escena",
        "cuando": { "relacion": "escena" },
        "plantillas": [
          "{otro} is still present in the scene: what if “{palabra}” involves them rather than {nombre}?"
        ]
      },
      {
        "id": "involucrado",
        "cuando": { "relacion": "involucrado" },
        "plantillas": [
          "{otro} is in play too: how does “{palabra}” cross paths with {otro} and with {nombre}?"
        ]
      }
    ],
    "guias": [
      {
        "id": "pide_ayuda_relacion_dura",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "pide_ayuda", "lista": "pnjs", "campos": { "relaciones": ["desconfiado", "enemigo"] } },
        "preguntas": [
          "Relationship of {nombre} with your character: {minuscula(campos.relaciones)}. Is it a trap, a forced truce or a real need?",
          "If the request or the offer were sincere, what would be driving them to it?"
        ]
      },
      {
        "id": "pide_ayuda_relacion_blanda",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "pide_ayuda", "lista": "pnjs", "campos": { "relaciones": ["aliado", "amistoso"] } },
        "preguntas": [
          "Relationship of {nombre} with your character: {minuscula(campos.relaciones)}. Do they ask it as a favor between friends, or are they taking advantage of your trust?"
        ]
      },
      {
        "id": "pide_ayuda",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "pide_ayuda" },
        "preguntas": [
          "What does {nombre} ask for or offer? Think of something concrete: a favor, a deal, information, protection.",
          "Why now? What do they need, or want to get, from your character?",
          "What would it cost you to accept? And to refuse?",
          "How does “{palabras}” relate to the request or the offer?"
        ]
      },
      {
        "id": "nuevo_pnj",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "nuevo_pnj" },
        "preguntas": [
          "Who are they, what do they want and what are they doing here now?",
          "Are they tied to a thread or to someone you have already written down?",
          "How does “{palabras}” relate to their appearance?"
        ]
      },
      {
        "id": "noticia",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "noticia" },
        "preguntas": [
          "What does your character find out, and how: a rumor, a letter, a footprint, a half-heard chat?",
          "Which thread, place or person is the news about?",
          "Is it true, half true or false? Who wants it to spread?",
          "How does “{palabras}” relate to the news?"
        ]
      },
      {
        "id": "obstaculo",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "obstaculo" },
        "preguntas": [
          "What gets in the way, and why now? Is it something natural, someone's doing or a flaw in your own plan?",
          "Is there a way around it? What would it cost?",
          "How does “{palabras}” relate to the obstacle?"
        ]
      },
      {
        "id": "recurso",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "recurso" },
        "preguntas": [
          "Is it gained or lost? What resource is it: money, an object, an advantage, a favor, a permit?",
          "Who has something to do with it?",
          "How does “{palabras}” relate to the resource?"
        ]
      },
      {
        "id": "secreto",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "secreto" },
        "preguntas": [
          "What comes to light, and about whom, which place or which thread?",
          "Who else knows? Who would rather it stayed hidden?",
          "How does “{palabras}” relate to the secret?"
        ]
      },
      {
        "id": "cambio_postura",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "cambio_postura" },
        "preguntas": [
          "How does {nombre} change: do they come closer, pull away or pick a side?",
          "What made them change: something you did or something that happened to them?",
          "Does it show at once, or only later?",
          "How does “{palabras}” relate to the change?"
        ]
      },
      {
        "id": "entorno",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "entorno" },
        "preguntas": [
          "What changes in the place or the weather? Does it affect everyone or only your character?",
          "Does it help or hinder what you were doing?",
          "How does “{palabras}” relate to the change?"
        ]
      },
      {
        "id": "apremia",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "apremia" },
        "preguntas": [
          "What deadline, threat or rival appears in “{nombre}”?",
          "How much time is left? What happens if it isn't enough?",
          "How does “{palabras}” relate to the urgency?"
        ]
      },
      {
        "id": "oportunidad",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "oportunidad" },
        "preguntas": [
          "What shortcut, half-open door or help appears for “{nombre}”?",
          "What is the price, or where is the catch?",
          "How does “{palabras}” relate to the opportunity?"
        ]
      },
      {
        "id": "prueba_pj",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "prueba_pj" },
        "preguntas": [
          "What challenges {nombre}: their courage, their patience, their word, their will to go on?",
          "Who or what causes it?",
          "How does “{palabras}” relate to the test?"
        ]
      },
      {
        "id": "calma",
        "cuando": { "tabla": "bas_tipo_evento", "resultado": "calma" },
        "preguntas": [
          "Which detail doesn't add up, or which silence feels odd? Or is it just a breather?",
          "What might be brewing offstage?",
          "How does “{palabras}” relate to this calm?"
        ]
      },
      {
        "id": "palabras_accion_tema",
        "cuando": { "intencion": "acciones" },
        "preguntas": [
          "Read “{palabras}” as an action and what it falls upon: what could it mean, given what has been happening?",
          "Try it as cause and consequence too, or as what someone wants and what they fear."
        ]
      },
      {
        "id": "palabras_aspecto_animo",
        "cuando": { "intencion": "descripcion" },
        "preguntas": [
          "What concrete detail would show “{palabras}”? Think of what your character sees, hears or smells.",
          "What does that say about who was here, who lives here or what happened around here?"
        ]
      },
      {
        "id": "oraculo_si_pero",
        "cuando": { "tabla": "oraculo", "resultado": "si_pero" },
        "preguntas": [
          "What is the most logical complication, cost or condition for this “yes”?",
          "Does anything that already happened in the scene suggest the “but”?"
        ]
      },
      {
        "id": "oraculo_no_pero",
        "cuando": { "tabla": "oraculo", "resultado": "no_pero" },
        "preguntas": [
          "What way out, alternative or help is left in spite of the “no”?",
          "Does anything that already happened in the scene suggest that consolation?"
        ]
      },
      {
        "id": "oraculo_exc",
        "cuando": { "tabla": "oraculo", "resultado": ["si_exc", "no_exc"] },
        "preguntas": [
          "It is a stronger answer than you expected: what is the most extreme thing it could mean here?",
          "What bigger consequence does it bring?"
        ]
      },
      {
        "id": "general",
        "cuando": { "con_palabras": true },
        "preguntas": [
          "What connects this with what was going on in the scene and with your open threads?",
          "Who does this suit, and whose life does it complicate? What happens if your character does nothing?",
          "If there are two possible readings, keep the one that makes the story more interesting."
        ]
      }
    ]
  },

  "interprete": {
    "por_defecto": "nota",
    "intenciones": [
      {
        "id": "pregunta", "texto": "Yes-or-no question", "procedimiento": "bas_pregunta", "recordar": true, "afirmable": true,
        "patrones": [
          "\\?",
          "^(?:am|is|are|was|were|do|does|did|can|could|will|would|should|shall|may|might|must|has|have|had|isn't|aren't|wasn't|weren't|don't|doesn't|didn't|can't|couldn't|won't|wouldn't|shouldn't|hasn't|haven't|hadn't|any|anyone|anybody|anything)\\b"
        ],
        "parametros": { "probabilidad": { "texto": "How likely is it?", "eje": "oraculo.probabilidad", "preguntar": true } }
      },
      {
        "id": "escena", "texto": "New scene", "procedimiento": "bas_escena", "peso": 3, "repetible": false,
        "patrones": ["^(?:(?:start|begin|open) (?:the |a )?(?:new |next )?scene|(?:a )?new scene|(?:the )?next scene|scene)\\b"],
        "parametros": { "expectativa": { "texto": "What you expect", "resto": true } }
      },
      {
        "id": "fin_escena", "texto": "End scene", "procedimiento": "bas_fin_escena", "peso": 4, "repetible": false,
        "patrones": ["^(?:(?:end|close|finish|wrap up)(?: of)? (?:the |this )?scene|scene (?:ends|over))\\b"]
      },
      {"id": "reloj_nuevo", "texto": "New clock", "procedimiento": "bas_reloj_nuevo", "peso": 4, "repetible": false, "entera": true, "patrones": ["^(?:(?:i |we )?(?:create|make|start|add|set up) (?:a )?(?:new )?clock|(?:a )?new clock)\\b[:\\s]*"], "parametros": {"nombre": {"texto": "Name", "resto": true}}},
      {
        "id": "evento", "texto": "Random event", "procedimiento": "bas_evento", "peso": 3,
        "patrones": ["^events?\\b", "\\brandom event\\b"]
      },
      {
        "id": "dados", "texto": "Dice roll", "procedimiento": "bas_dados", "literal": true,
        "convencion": { "escribir": "\"DicedSides", "descripcion": "<b>Dice roll</b>: a quotation mark, the number of dice, <code>d</code> and the sides (<code>\"2d6</code>). You can add or subtract several rolls and fixed numbers: <code>\"1d7+2d4</code>, <code>\"1d100+10d12+30</code>. It shows every die and the total. It doesn't use the oracle." },
        "patrones": ["^[\"“”]"],
        "parametros": { "expresion": { "texto": "Dice", "resto": true } }
      },
      {
        "id": "descripcion", "texto": "Describe something (two words)", "procedimiento": "bas_descripcion", "peso": 3, "ofrecer_en_abierta": true,
        "patrones": ["^(?:describe|description|tell me about|(?:what|how)(?:'?s| is|'re| are| was| were| does| do| did| would)\\b.*\\b(?:like|looks?|looking|smells?|sounds?|feels?|tastes?)|what(?:'?s| is|'re| are| was| were) (?:there|here|in|inside|on|at|under|behind|beyond|around|near|outside|over)|what lies|what (?:do|did|can|could) (?:i|we|you) (?:see|hear|smell|feel|notice|find|sense|make out))\\b"],
        "parametros": { "lugar": { "texto": "Place", "mencion": "#" }, "pnj": { "texto": "NPC", "mencion": "@" } }
      },
      {
        "id": "acciones", "texto": "Action + theme (two words)", "procedimiento": "bas_acciones", "peso": 3, "ofrecer_en_abierta": true,
        "patrones": ["^(?:meaning|actions?|what(?:'?s| is|'re| are| was| were)\\b.*\\b(?:doing|up to|planning|plotting|scheming|going on|happening|after)|what(?: else)? (?:happens|happened|goes on|went on)|what (?:do|does|did)\\b.*\\b(?:do|want|seek|plan|plot|intend)|what (?:is|was) the (?:reason|purpose|point)|what for|for what (?:reason|purpose)|why|how come)\\b"],
        "parametros": { "pnj": { "texto": "NPC", "mencion": "@" } }
      },
      {"id": "conflicto_nuevo", "texto": "Start a conflict", "procedimiento": "bas_conflicto_nuevo", "peso": 5, "repetible": false, "patrones": ["^(?:(?:i |we )?(?:start|begin|open) )?(?:an? |the )?(?:new )?conflict\\b"], "parametros": {"que": {"texto": "What is at stake", "resto": true}}},
      {"id": "conflicto_cerrar", "texto": "Close a conflict", "procedimiento": "bas_conflicto_cerrar", "peso": 6, "repetible": false, "patrones": ["^(?:i |we )?(?:close|end|finish|abandon|leave|drop|give up|give up on|stop|quit) (?:the |a |this )?conflict\\b", "^end of (?:the |this )?conflict\\b"], "parametros": {"conflicto": {"texto": "Conflict", "mencion": "!", "sin_marca": true, "editable": true, "vacio": "Choose when closing", "defecto": "", "filtro": {"campo": "subtipo", "valores": ["conflicto"]}}}},
      {"id": "intercambio", "texto": "Exchange in a conflict", "procedimiento": "bas_intercambio", "peso": 5, "entera": true, "acumula": true, "patrones": ["^exchange\\b"], "parametros": {"conflicto": {"texto": "Conflict", "mencion": "!", "sin_marca": true, "ultimo": true, "editable": true, "vacio": "No conflict", "defecto": "", "filtro": {"campo": "subtipo", "valores": ["conflicto"]}}, "probabilidad": {"texto": "How likely is it?", "eje": "oraculo.probabilidad", "preguntar": true}}},
      {"id": "encuentro", "texto": "Encounter (difficulty and dynamics)", "procedimiento": "mt_encuentro", "peso": 6, "patrones": ["^(?:i |we )?(?:generate|make|create|build|set up|prepare|roll|roll up|give me)(?: an?| the)?(?: new| random)? encounter\\b", "^(?:a )?(?:new|random) encounter\\b", "^encounter$"], "parametros": {"probabilidad": {"texto": "Probability that there is something more?", "eje": "oraculo.probabilidad", "preguntar": true}}},
      {"id": "dificultad", "texto": "Difficulty of an encounter", "procedimiento": "mt_dificultad_tirar", "peso": 6, "patrones": ["\\b(?:difficulty of (?:the |an? )?(?:encounter|combat|fight|battle)|(?:encounter|combat|fight|battle) difficulty)\\b", "^(?:roll )?(?:the )?difficulty$"]},
      {"id": "dinamica", "texto": "Encounter dynamics", "procedimiento": "mt_dinamica_tirar", "peso": 6, "patrones": ["\\b(?:dynamics? of (?:the |an? )?(?:encounter|combat|fight|battle)|(?:encounter|combat|fight|battle) dynamics?)\\b", "^(?:roll )?(?:the )?dynamics?$"]}
    ],
    "fichas": "oraculo.probabilidad",
    "sugerencias": [
      { "lista": "lugares", "patron": "\\b(?:i'm|i am|we're|we are|i'm still|we're still|i find myself|we find ourselves|i stay|we stay)\\s+(?:in|at|inside)\\s+(?:(?:the|a|an|some|my|our|this|that)\\s+)?(?!(?:trouble|danger|doubt|silence|pain|love|shock|hurry|way|middle|edge|cent(?:er|re)|front|charge|control|position|disguise|hiding|debt|bed|time|peace|war|risk|ease|loss|least|last|first|once|night|dawn|noon|dusk)\\b)((?!(?:the|a|an|some|our|this|about|at|in|on|to|toward|towards|into|onto|inside|outside|with|without|and|or|but|so|who|whom|whose|that|which|while|where|when|for|from|by|near|under|over|behind|beyond|beside|between|before|after|until|if|because|as|again|now|then|next|still|already|of|is|are|was|were|has|have|had|i|we|you|he|she|they|it|there|my|alone|together|today|tonight|tomorrow|yesterday|right)\\b)[a-z]+(?:['-][a-z]+)*(?:\\s+(?!(?:the|a|an|some|our|this|about|at|in|on|to|toward|towards|into|onto|inside|outside|with|without|and|or|but|so|who|whom|whose|that|which|while|where|when|for|from|by|near|under|over|behind|beyond|beside|between|before|after|until|if|because|as|again|now|then|next|still|already|of|is|are|was|were|has|have|had|i|we|you|he|she|they|it|there|my|alone|together|today|tonight|tomorrow|yesterday|right)\\b|[a-z]+(?:ing|ly)\\b)[a-z]+(?:['-][a-z]+)*){0,2}(?:\\s+of\\s+(?:(?:the|a|an)\\s+)?[a-z]+(?:['-][a-z]+)*)?)" },
      { "lista": "lugares", "patron": "\\b(?:i|we)(?:\\s+(?:finally|then|now|just|quickly|slowly|quietly))?\\s+(?:arrive\\s+(?:at|in)|reach|enter|climb|(?:go|get|come|head|walk|ride|run|return|step|move|travel|sail)(?:\\s+(?:back|up|down|over))?\\s+(?:to|into|inside|toward|towards))\\s+(?:(?:the|a|an|some|my|our|this|that)\\s+)?(?!(?:talk|speak|see|look|find|buy|sell|get|sleep|bed|check|ask|search|meet|help|work|try|take|fight|rest|eat|drink|listen|the|him|her|them|you)\\b)((?!(?:the|a|an|some|our|this|about|at|in|on|to|toward|towards|into|onto|inside|outside|with|without|and|or|but|so|who|whom|whose|that|which|while|where|when|for|from|by|near|under|over|behind|beyond|beside|between|before|after|until|if|because|as|again|now|then|next|still|already|of|is|are|was|were|has|have|had|i|we|you|he|she|they|it|there|my|alone|together|today|tonight|tomorrow|yesterday|right)\\b)[a-z]+(?:['-][a-z]+)*(?:\\s+(?!(?:the|a|an|some|our|this|about|at|in|on|to|toward|towards|into|onto|inside|outside|with|without|and|or|but|so|who|whom|whose|that|which|while|where|when|for|from|by|near|under|over|behind|beyond|beside|between|before|after|until|if|because|as|again|now|then|next|still|already|of|is|are|was|were|has|have|had|i|we|you|he|she|they|it|there|my|alone|together|today|tonight|tomorrow|yesterday|right)\\b|[a-z]+(?:ing|ly)\\b)[a-z]+(?:['-][a-z]+)*){0,2}(?:\\s+of\\s+(?:(?:the|a|an)\\s+)?[a-z]+(?:['-][a-z]+)*)?)" },
      { "lista": "pnjs", "patron": "\\b(?:talk|talking|speak|speaking|chat|chatting|word|conversation)\\s+(?:to|with)\\s+(?:(?:the|a|an|some|my|our|this|that)\\s+)?(?!(?:him|her|them|it|you|me|us|myself|ourselves|everyone|everybody|nobody|someone|somebody|anyone|anybody|each|all|no)\\b)((?!(?:the|a|an|some|our|this|about|at|in|on|to|toward|towards|into|onto|inside|outside|with|without|and|or|but|so|who|whom|whose|that|which|while|where|when|for|from|by|near|under|over|behind|beyond|beside|between|before|after|until|if|because|as|again|now|then|next|still|already|of|is|are|was|were|has|have|had|i|we|you|he|she|they|it|there|my|alone|together|today|tonight|tomorrow|yesterday|right)\\b)[a-z]+(?:['-][a-z]+)*(?:\\s+(?!(?:the|a|an|some|our|this|about|at|in|on|to|toward|towards|into|onto|inside|outside|with|without|and|or|but|so|who|whom|whose|that|which|while|where|when|for|from|by|near|under|over|behind|beyond|beside|between|before|after|until|if|because|as|again|now|then|next|still|already|of|is|are|was|were|has|have|had|i|we|you|he|she|they|it|there|my|alone|together|today|tonight|tomorrow|yesterday|right)\\b|[a-z]+(?:ing|ly)\\b)[a-z]+(?:['-][a-z]+)*){0,2})" }
    ],
    "atajos": [
      { "texto": "Yes-or-no question", "intencion": "pregunta", "descripcion": "A yes-or-no question to the oracle: choose the probability on the chip and it rolls. To ask in words, type the question in the text box." },
      { "texto": "New scene", "intencion": "escena", "destacado": true, "descripcion": "Begins a scene. If you type what you expect, the oracle decides whether it begins as you expected, with a complication, differently or interrupted (type: “scene I reach the harbor”)." },
      { "texto": "End scene", "intencion": "fin_escena", "destacado": true, "descripcion": "Closes the current scene." },
      { "texto": "Random event", "intencion": "evento", "destacado": true, "descripcion": "An event at random: what kind it is, who or what it affects, plus two words." },
      {"texto": "New clock", "intencion": "reloj_nuevo", "descripcion": "Creates a clock: a bar of boxes for something that advances step by step (a threat, a deadline, a project). It asks you for the name, how many boxes it has and how it advances. Faster: type “new clock The soldiers catch up with us”.", "grupo": "Progress markers"},
      { "texto": "Dice roll", "intencion": "dados", "descripcion": "Rolls loose dice: it asks you what to roll (`1d10`, `1d7+2d4`, `1d100+10d12+30`). Faster: type a quotation mark and the dice in the text box (`\"1d7+2d4+3`)." },
      { "texto": "Action + Theme", "intencion": "acciones", "descripcion": "Two words (an action and a theme) to interpret what is going on or what someone is doing." },
      { "texto": "Description", "intencion": "descripcion", "descripcion": "Two words (aspect and mood) to interpret what something, someone or a place is like." },
      {"texto": "Start conflict", "intencion": "conflicto_nuevo", "grupo": "Progress markers", "descripcion": "Writes down a conflict (a fight, a chase, an argument…) within the scene: what is at stake and how hard it is (or a random [[Difficulty]]). It is two bars, Win and Lose; the difficulty sets the length of each one (Easy 2 versus 3 … Very hard 4 versus 2). Also: type “conflict” and what is at stake."},
      {"texto": "Exchange", "intencion": "intercambio", "grupo": "Progress markers", "descripcion": "A yes/no from the Basic [[oracle]] that fills boxes of the last conflict (or of the one you name with !): a yes fills Win, a no fills Lose, exceptional ones two at a time. If the d100 comes up double there is a twist: it rolls on [[Twist in a conflict]] (2d12). Without an open conflict, it only resolves that exchange (it doesn't keep count or say whether you win or lose). Also: type “exchange do I reach the boat? +”."},
      {"texto": "Close conflict", "intencion": "conflicto_cerrar", "grupo": "Progress markers", "descripcion": "Closes a conflict without resolving it (neither won nor lost): lets you choose among the open ones. It says where it stood and removes the [[Exchange]] buttons. Also: type “close conflict” (or “close conflict !name”)."},
      {"texto": "Encounter", "intencion": "encuentro", "grupo": "Encounter", "descripcion": "Rolls the [[Difficulty]] of the encounter and asks the [[oracle]] whether there is something more (you choose the probability). If it says yes, it rolls the [[Encounter dynamics]]. It leaves a button to [[Start conflict]] with that difficulty. Also: type “encounter” or “set up an encounter”."},
      {"texto": "Difficulty", "intencion": "dificultad", "grupo": "Encounter", "descripcion": "Just the difficulty of an encounter (d20): Very hard, Hard, Moderate or Easy. It also works for setting up an encounter for another game. Used as well by [[Encounter]] and [[Start conflict]] (at random). Also: type “encounter difficulty”."},
      {"texto": "Encounter dynamics", "intencion": "dinamica", "grupo": "Encounter", "descripcion": "Just the dynamics: something extra that shapes the encounter, besides fighting (protecting someone, escaping, avoiding collateral damage…). Used as well by [[Encounter]], if the oracle says there is something more. Also: type “encounter dynamics”."}
    ]
  }
});
