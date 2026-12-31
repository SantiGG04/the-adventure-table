// Tests of the engine. They are opened with tests.html.
(function (N) {
  "use strict";

  const U = N.utils, E = N.expressions;
  let ok = 0, fail = 0, skipped = 0;
  const output = document.getElementById("output");

  function write(className, text) {
    const d = document.createElement("div");
    d.className = className;
    d.textContent = text;
    output.appendChild(d);
  }
  function section(t) { const h = document.createElement("h2"); h.textContent = t; output.appendChild(h); }
  function equal(actual, expected, name) {
    const a = JSON.stringify(actual), b = JSON.stringify(expected);
    if (a === b) { ok++; write("ok", "✓ " + name); }
    else { fail++; write("bad", "✗ " + name + " — got " + a + ", expected " + b); }
  }
  function skip(name) { skipped++; write("skipped", "– " + name + " (skipped)"); }

  // Controlled randomness: returns the values of the list, in order.
  function sequence(values) {
    let i = 0;
    U.randomSource = (n) => {
      if (i >= values.length) throw new Error("The test sequence ran out of values");
      const v = values[i++];
      return Math.min(v, n);
    };
  }

  // Fixed dice: with the same `seed` the same series always comes up, spread as with real dice.
  function fixedDice(seed) {
    let s = seed | 0;
    U.randomSource = (n) => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return 1 + (((t ^ (t >>> 14)) >>> 0) % n);
    };
  }

  // Game that is not saved in the browser.
  function testGame(packs) {
    const p = N.Game.createNew("prueba", packs);
    p.save = () => {};
    return p;
  }

  // Fake interface: it answers the procedures' questions with a fixed list.
  function fakeUi(answers) {
    let i = 0;
    return { question: async () => answers[i++] };
  }

  // A generic pack of our own to test all the forms of the format.
  const TEN = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
  N.paquete({
    formato: 1, id: "prueba-generica", nombre: "Prueba", version: "0",
    opciones: { relanzar_nada: { tipo: "si_no", valor: true }, pesos_temas: { tipo: "texto", valor: null } },
    estado: { valores: { tension: { inicial: 2, min: 0, max: 3 } }, listas: { gente: { texto: "Gente", mencion: "@", campos: { trato: { defecto: "bueno", valores: ["bueno", "malo"] } } } } },
    tablas: {
      d10: { tipo: "simple", dado: "d10", lista: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"] },
      temas:{ tipo: "simple", dado: "pesos", pesos_opcion: "pesos_temas", entradas: [{ id: "a", texto: "A", peso: 1 }, { id: "b", texto: "B", peso: 3 }] },
      animo: {
        tipo: "cruzada", dado: "d10",
        ejes: [{ id: "relacion", valores: [{ id: "amigo", texto: "Amigo", atajo: "+" }, { id: "enemigo", texto: "Enemigo", atajo: "-" }] }],
        celdas: { amigo: { entradas: [{ rango: "1-3", texto: "Neutral" }, { rango: "4-10", texto: "Amable" }] }, enemigo: { lista: ["H1", "H2", "H3", "H4", "H5", "H6", "H7", "H8", "H9", "H10"] } },
      },
      puntos: {
        tipo: "cruzada", dado: "d10",
        ejes: [{ id: "tema", valores: ["accion", "misterio"] }],
        resultados: [
          { id: "nada", texto: "Nada", rangos: { accion: "1-5", misterio: "1-2" }, relanzar_si: "opciones.relanzar_nada" },
          { id: "pelea", texto: "Pelea", rangos: { accion: "6-10", misterio: "-" } },
          { id: "pista", texto: "Pista", rangos: { misterio: "3-10" } },
        ],
      },
      // Tables with topics (chosen according to the question) and with a procedure of their own.
      t_animal: { tipo: "simple", dado: "d10", lista: TEN, grupo: "Seres", temas: ["^(?:que|como)\\b.*?\\b(animal)\\b"] },
      t_bosque: { tipo: "simple", dado: "d10", lista: TEN, grupo: "Lugares", temas: ["^(?:que|como)\\b.*?\\b(bosque)\\b"] },
      t_casa: { tipo: "simple", dado: "d10", lista: TEN, temas: ["^(?:que|como)\\b.*?\\b(casa)\\b"] },
      t_casa_noble: { tipo: "simple", dado: "d10", lista: TEN, procedimiento: "doble", temas: ["^(?:que|como)\\b.*?\\b(casa noble)\\b"] },
    },
    procedimientos: {
      contar: { pasos: [{ fijar: "n", valor: "cantidad(estado.gente)" }, { decir: "Hay {n} personas." }] },
      subir: { pasos: [{ fijar: "estado.tension", valor: "estado.tension + 5" }] },
      proponer: { pasos: [{ sugerir: "gente", nombre: "Carla" }, { sugerir: "gente", nombre: "Ana" }, { sugerir: "gente", notas: "sin nombre" }] },
      proponer_nota: { pasos: [{ sugerir_nota: "gente", nombre: "ana", texto: "Se complicó." }, { sugerir_nota: "gente", nombre: "Nadie", texto: "x" }] },
      proponer_nota_botones: { pasos: [{ sugerir_nota: "gente", nombre: "ana", texto: "Algo.", acciones: [{ texto: "Anotar y proponer {el.nombre}", procedimiento: "proponer", entrada: { cuanto: 1 }, nota_como: "nota", si: "el.nombre == 'Ana'" }, { texto: "No sale", procedimiento: "proponer", si: "el.nombre == 'Otra'" }, { texto: "Sin paquete", procedimiento: "no_existe" }] }] },
      trato: { pasos: [{ buscar: "gente", nombre: "{entrada.quien}", guardar: "g" }, { decir: "{g ? g.nombre + ': ' + g.campos.trato : 'nadie'}" }, { sugerir: "gente", nombre: "{entrada.quien}", campos: { trato: "'malo'" } }] },
      distintos: { pasos: [{ tirar: "d10", guardar: "a" }, { tirar: "d10", guardar: "b", repetir_si: "b.tirada == a.tirada" }, { decir: "{a.texto}-{b.texto}" }] },
      con_eje: { pasos: [{ tirar: "animo", ejes: { relacion: "'amigo'" }, guardar: "r" }, { decir: "{r.ejes.relacion}: {r.texto}" }] },
      varias: { pasos: [{ repetir: "entrada.n", pasos: [{ tirar: "d10", guardar: "x", silencioso: true }, { decir: "{vuelta}:{x.texto}" }] }] },
      doble: { pasos: [{ tirar: "{tabla}", guardar: "a", silencioso: true }, { tirar: "{tabla}", guardar: "b", silencioso: true }, { decir: "{a.texto}+{b.texto}" }] },
      dados: { pasos: [{ si: "dado_valido(entrada.expresion)", entonces: [{ dado: "{entrada.expresion}", detalle: true, guardar: "t" }, { decir: "Total {t}." }], sino: [{ decir: "No se entiende." }] }] },
      dado_simple: { pasos: [{ dado: "2d6", texto: "Daño", guardar: "t" }] },
    },
    interprete: {
      intenciones: [{ id: "charla", texto: "Charla", procedimiento: "contar", patrones: ["^charlo\\b"],
        parametros: { relacion: { eje: "animo.relacion", defecto: "amigo" }, quien: { mencion: "@", sin_marca: true } } },
        { id: "dados", texto: "Tirada de dados", procedimiento: "dados", literal: true, patrones: ["^\""], parametros: { expresion: { resto: true } } },
        { id: "elegir", texto: "Tabla por tema", procedimiento: "{tabla}", peso: 2, temas: true, parametros: { tabla: { catalogo: true, temas: true } } }],
      fichas: "animo.relacion",
      sugerencias: [{ lista: "gente", patron: "\\bcon (?:el|la) ([a-z]+)" }],
      atajos: [{ texto: "Contar", procedimiento: "contar", descripcion: "Cuenta la gente." }],
    },
  });

  // Generic pack for the capacity of a list (how much fits in an item), updating items and questions with built options.
  N.paquete({
    formato: 1, id: "prueba-capacidad", nombre: "Prueba de capacidad", version: "0",
    estado: { listas: { sitios: { texto: "Sitios", mencion: "#",
      capacidad: { texto: "Plazas", campo: "tam", valores: { chico: 2, grande: 3 }, dentro: "en" },
      campos: {
        tam: { texto: "Tamaño", valores: [{ id: "", texto: "(sin dato)" }, { id: "chico", texto: "Chico" }, { id: "grande", texto: "Grande" }] },
        en: { texto: "En", tipo: "lista", lista: "sitios" },
      } } } },
    procedimientos: {
      cupo: { pasos: [{ buscar: "sitios", nombre: "{entrada.donde}", guardar: "s" }, { capacidad: "sitios", de: "s", guardar: "c" },
        { decir: "{c ? c.usados + '/' + c.max + (c.llena ? ' llena' : '') + ' libres ' + c.libres + ' ocupados ' + cantidad(c.ocupados) : 'sin dato'}" }] },
      liberar: { pasos: [{ buscar: "sitios", nombre: "{entrada.donde}", guardar: "s" }, { capacidad: "sitios", de: "s", guardar: "c" },
        { preguntar: "¿Cuál liberás?", opciones_de: "c.ocupados", guardar: "x" }, { buscar: "sitios", id: "x", guardar: "el" },
        { actualizar: "sitios", elemento: "el", cerrado: "true" }, { decir: "{el ? el.nombre : 'nadie'}" }] },
      bautizar: { pasos: [{ buscar: "sitios", nombre: "{entrada.donde}", guardar: "s" },
        { actualizar: "sitios", elemento: "s", nombre: "{entrada.nuevo}", campos: { tam: "'grande'", otro: "null" }, notas: "Fundado." }] },
    },
  });

  N.paquete({
    formato: 1, id: "prueba-capacidad-mala", nombre: "Prueba de capacidad mal declarada", version: "0",
    estado: { listas: { sitios: { texto: "Sitios", capacidad: { campo: "nada", valores: { chico: "x", enorme: 3 }, dentro: "tam" },
      campos: { tam: { texto: "Tamaño", valores: [{ id: "chico", texto: "Chico" }] } } } } },
  });

  async function runSteps() {
    section("Utilidades");
    equal(U.readRange("1-7"), [1, 7], "rango 1-7");
    equal(U.readRange("33"), [33, 33], "rango simple");
    equal(U.readRange("-"), null, "rango vacío");
    equal(U.diceBounds("2d6"), [2, 12], "extremos 2d6");
    equal(U.normalizeText("  ¿Está   Ñandú? "), "esta nandu?", "normalizar");
    equal(["1307", "0000", "-0105", "01-05", "-01-05", "-001-012", "130", "01-5", "-", "x0101"].map(U.readCode),
      [{ col: 13, row: 7, ancho: 2 }, { col: 0, row: 0, ancho: 2 }, { col: -1, row: 5, ancho: 2 }, { col: 1, row: -5, ancho: 2 }, { col: -1, row: -5, ancho: 2 }, { col: -1, row: -12, ancho: 3 }, null, null, null, null],
      "códigos de casilla: con o sin negativos (cada mitad con su «-»)");
    equal([U.hexCode(13, 7, 2), U.hexCode(-1, 5, 2), U.hexCode(1, -5, 2), U.hexCode(-7, -12, 2), U.hexCode(0, 0, 2), U.digits(-7, 120, 3)],
      ["1307", "-0105", "01-05", "-07-12", "0000", 3], "códigos de casilla: armar el código (el contrario de leerlo)");
    equal([[-3, 4], [0, -9], [-12, -1]].every(([c, f]) => { const r = U.readCode(U.hexCode(c, f, 2)); return r.col === c && r.row === f; }), true, "códigos de casilla: ida y vuelta con negativos");
    equal(U.questionKey("¿Hay gente? (probable)"), U.questionKey("hay gente"), "clave de pregunta ignora paréntesis");
    equal([U.questionKey("¿%Lyra confía en @Brakk?"), U.questionKey("Hay 50% de chances")], ["%lyra confia en @brakk", "hay 50 de chances"], "la clave conserva la marca % de un PJ pero no el % de un número");

    section("Guardar sin lugar en el navegador");
    // 2026-12-07 (the player could neither move nor introduce a settlement: «exceeded the quota»): saving no longer cuts what
    // was being done; it marks `withoutPlace`, warns with onSave(false) and, once it can again, with onSave(true).
    {
      const orig = Storage.prototype.setItem, notices = [];
      let full = true, saved = null;
      Storage.prototype.setItem = function (k, v) {
        if (String(k).indexOf("zz-prueba-lleno") >= 0) {
          if (full) { const e = new Error("lleno"); e.name = "QuotaExceededError"; throw e; }
          saved = k; return undefined;
        }
        if (k === "narrador.ultima") return undefined;   // do not touch the last game really opened
        return orig.call(this, k, v);
      };
      try {
        const p = N.Game.createNew("prueba", []);
        p.datos.id = "zz-prueba-lleno"; p.onSave = (ok) => notices.push(ok);
        const r1 = p.save(), r2 = p.save(), s1 = p.withoutPlace;
        full = false;
        const r3 = p.save(), r4 = p.save();
        equal([r1, r2, s1, r3, r4, p.withoutPlace, notices, saved], [false, false, true, true, true, false, [false, false, true], "narrador.partida.zz-prueba-lleno"],
          "sin lugar: guardar devuelve false y avisa (sin cortar); al volver a poder, guarda y avisa una sola vez");
      } finally { Storage.prototype.setItem = orig; }
      const other = new Error("otro"); other.name = "TypeError";
      equal([N.Game.isOutOfSpace(Object.assign(new Error("x"), { name: "QuotaExceededError" })), N.Game.isOutOfSpace(other)], [true, false], "solo la falta de lugar se toma como falta de lugar");
      equal(N.Game.space().every((x) => typeof x.clave === "string" && x.tam >= x.clave.length), true, "espacio(): cada cosa guardada con su tamaño");
    }

    section("Dónde se guarda (navegador y carpeta)");
    // 2026-12-07: the browser's small box (5 MB) filled up. Now everything goes to the browser's database, and
    // each game can go, instead, to a folder (as a file). Here, with a fake box and a fake folder.
    {
      const notThere = () => Object.assign(new Error("no está"), { name: "NotFoundError" });
      const fakeFolder = (name) => {
        const files = new Map(), subs = new Map();
        const file = (n) => ({ kind: "file", getFile: async () => ({ text: async () => files.get(n) }),
          createWritable: async () => { let t = ""; return { write: async (x) => { t += x; }, close: async () => { files.set(n, t); } }; } });
        const d = {
          name: name, kind: "directory", archivos: files, subs, permission: "granted", roto: false,
          async queryPermission() { return d.permission; }, async requestPermission() { return d.permission; },
          async *entries() { for (const n of Array.from(files.keys())) yield [n, file(n)]; for (const [n, x] of subs) yield [n, x]; },
          async getFileHandle(n, o) { if (d.roto) throw Object.assign(new Error("rota"), { name: "NotReadableError" }); if (!files.has(n) && !(o && o.create)) throw notThere(); return file(n); },
          async getDirectoryHandle(n, o) { if (!subs.has(n)) { if (!(o && o.create)) throw notThere(); subs.set(n, fakeFolder(n)); } return subs.get(n); },
          async removeEntry(n) { if (files.has(n)) files.delete(n); else if (subs.has(n)) subs.delete(n); else throw notThere(); },
        };
        return d;
      };
      const fakeBox = (o) => {
        const m = new Map(Object.entries(o || {}));
        return { m, get length() { return m.size; }, key: (i) => Array.from(m.keys())[i] || null, getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } };
      };
      const text = (id, name, act, extra) => JSON.stringify(Object.assign({ formato: 1, id, nombre: name, actualizada: act, escenas: [], diario: [] }, extra || {}));
      const base = "narrador-pruebas-" + Date.now();
      const openItems = [];
      const fresh = async (op) => { const S = N.createStorage(Object.assign({ base, ls: fakeBox() }, op)); openItems.push(S); await S.start(); return S; };
      try {
        const ls = fakeBox({ "narrador.partida.a": text("a", "Aventura", "2026-01-01"), "narrador.respaldo.a": text("a", "Aventura", "2025-12-01", { respaldo: "2025-12-02" }),
          "narrador.preferencias": "{}", "otra.pagina": "x" });
        const S1 = await fresh({ ls });
        equal([S1.modo, S1.migrated, Array.from(ls.m.keys()), S1.read("narrador.preferencias")], ["chrome", 3, ["otra.pagina"], "{}"],
          "al iniciar, lo de The Adventure Table se muda de la cajita chica a la base de datos del navegador (lo de otras páginas no se toca)");
        S1.write("narrador.aprendizaje", "[1]"); await S1.ready(); S1.close();
        const S2 = await fresh();
        equal([S2.read("narrador.aprendizaje"), S2.read("narrador.partida.a") !== null, S2.space().length], ["[1]", true, 4], "lo escrito queda guardado al volver a abrir");

        const dir = fakeFolder("Partidas");
        dir.archivos.set("exportada.json", JSON.stringify(JSON.parse(text("b", "Bosque", "2026-02-01")), null, 2));
        dir.archivos.set("vieja copia.json", text("a", "Aventura", "2025-06-01"));
        dir.archivos.set("notas.json", "{ no es una partida }");
        await S2.chooseFolder(dir); await S2.ready();
        equal([S2.placeOf("a"), S2.placeOf("b"), JSON.parse(S2.read("narrador.partida.b")).nombre, S2.read("narrador.partida.b").indexOf("\n"), dir.archivos.has("_datos del Narrador.json")],
          ["chrome", "carpeta", "Bosque", -1, true], "al elegir carpeta: sus partidas se suman (si una está en los dos lugares, queda la más nueva) y se copian ahí los datos compartidos");
        await S2.move("a", "carpeta");
        const copies = () => dir.subs.get("_copias de antes del cambio");
        equal([S2.placeOf("a"), dir.archivos.get("Aventura.json") === S2.read("narrador.partida.a"), copies().archivos.has("Aventura.json"), dir.archivos.has("vieja copia.json"), S2.space().some((x) => x.clave.endsWith(".a"))],
          ["carpeta", true, true, true, false], "mover a la carpeta: la partida y su copia de antes del cambio quedan como archivos (y dejan de ocupar lugar en el navegador)");
        const b = JSON.parse(S2.read("narrador.partida.b")); b.nombre = "Bosque: Norte"; S2.write("narrador.partida.b", JSON.stringify(b)); await S2.ready();
        const a = JSON.parse(S2.read("narrador.partida.a")); a.nombre = "Aventura II"; S2.write("narrador.partida.a", JSON.stringify(a)); await S2.ready();
        equal([dir.archivos.has("Bosque Norte.json"), dir.archivos.has("exportada.json"), dir.archivos.has("Aventura II.json"), dir.archivos.has("Aventura.json")], [true, true, true, false],
          "renombrar: el archivo toma el nombre nuevo; el viejo se borra solo si lo había nombrado The Adventure Table");
        const c = text("c", "Bosque: Norte", "2026-02-02"); S2.write("narrador.partida.c", c); await S2.setPlace("c", "carpeta"); S2.write("narrador.partida.c", c.replace("02-02", "02-03")); await S2.ready();
        equal(dir.archivos.has("Bosque Norte (c).json"), true, "dos partidas con el mismo nombre: la segunda lleva su código en el archivo");

        dir.roto = true;
        S2.write("narrador.partida.a", JSON.stringify(Object.assign(a, { actualizada: "2026-03-01" }))); await S2.ready();
        const err = S2.error(); dir.roto = false; S2.retry(); await S2.ready();
        equal([err && err.lugar, S2.error(), JSON.parse(dir.archivos.get("Aventura II.json")).actualizada], ["carpeta", null, "2026-03-01"], "si la carpeta falla, avisa; al reintentar, guarda lo que faltaba");
        S2.close();

        const S3 = await fresh({ dir });
        equal([S3.folder().lista, S3.placeOf("a"), JSON.parse(S3.read("narrador.partida.a")).nombre, S3.read("narrador.respaldo.a") !== null], [true, "carpeta", "Aventura II", true],
          "al volver a abrir, las partidas de la carpeta se leen de ahí");
        await S3.move("a", "chrome");
        equal([S3.placeOf("a"), dir.archivos.has("Aventura II.json"), copies().archivos.size, S3.read("narrador.partida.a") !== null], ["chrome", false, 0, true], "mover al navegador saca sus archivos de la carpeta");
        S3.drop("narrador.partida.b"); await S3.ready();
        equal([dir.archivos.has("Bosque Norte.json"), dir.archivos.has("exportada.json"), S3.placeOf("b")], [false, false, "chrome"], "borrar una partida de la carpeta borra su archivo y sus copias viejas (si no, volvería)");
        let blocks = null;
        try { await S3.forgetFolder(); } catch (e) { blocks = e.message; }
        S3.drop("narrador.partida.c"); await S3.ready(); await S3.forgetFolder();
        equal([!!blocks, S3.folder()], [true, null], "dejar de usar la carpeta: solo cuando ya no tiene partidas");
        S3.close();

        dir.archivos.set("_datos del Narrador.json", JSON.stringify({ formato: "narrador-datos", actualizado: "2999-01-01", datos: { "narrador.preferencias": "{\"x\":1}" } }));
        const S4 = await fresh({ dir });
        equal([S4.read("narrador.preferencias"), S4.read("narrador.aprendizaje")], ["{\"x\":1}", null], "si los datos compartidos de la carpeta son más nuevos (de otra compu), se usan esos");
        S4.close();
        dir.permission = "prompt";
        const S5 = await fresh({ dir });
        equal(S5.folder().lista, false, "sin permiso, la carpeta queda esperando que el jugador lo dé");

        // Trash and automatic copies (2026-12-18, requested by the player: in case a game is deleted or broken by accident).
        const fresh2 = async (op) => { const S = N.createStorage(Object.assign({ base: base + "-2", ls: fakeBox() }, op)); openItems.push(S); await S.start(); return S; };
        const dir2 = fakeFolder("Otra");
        dir2.archivos.set("Dragón.json", text("d", "Dragón", "2026-04-01"));
        const P1 = await fresh2({ dir: dir2 });
        P1.write("narrador.papelera.d", text("d", "Dragón", "2026-04-01", { enPapelera: "2026-04-02" })); P1.drop("narrador.partida.d"); await P1.ready();
        const trashed = dir2.subs.get("_papelera");
        equal([dir2.archivos.has("Dragón.json"), !!trashed && trashed.archivos.has("Dragón.json"), P1.placeOf("d"), "narrador.papelera.d" in JSON.parse(dir2.archivos.get("_datos del Narrador.json")).datos],
          [false, true, "carpeta", false], "a la papelera desde la carpeta: el archivo pasa a «_papelera» (y no se mezcla con los datos compartidos)");
        P1.close();
        const P2 = await fresh2({ dir: dir2 });
        equal([P2.read("narrador.papelera.d") !== null, P2.read("narrador.partida.d"), P2.placeOf("d")], [true, null, "carpeta"], "al volver a abrir, la papelera de la carpeta se lee de ahí");
        const n1 = await P2.autoCopy("d", "abrir", text("d", "Dragón", "2026-04-03T10:00:00"));
        const n2 = await P2.autoCopy("d", "abrir", text("d", "Dragón", "2026-04-03T11:00:00"));
        equal([n1, n2], ["Dragón (al abrir, 2026-04-03 10.00) [d].json", null], "copia automática: con el tipo y la fecha del último cambio; si solo cambió esa fecha, no hace otra");
        for (let i = 1; i <= 4; i++) await P2.autoCopy("d", "sesion", text("d", "Dragón", "2026-04-03T1" + i + ":30:00", { escenas: [i] }));
        const cs = await P2.autoCopies("d");
        equal([cs.length, cs.filter((c) => c.tipo === "sesion").map((c) => c.fecha), cs.filter((c) => c.tipo === "abrir").length], [4, ["2026-04-03 14.30", "2026-04-03 13.30", "2026-04-03 12.30"], 1],
          "de cada partida quedan las últimas 3 de cada tipo (al abrir y durante la sesión), de la más nueva a la más vieja");
        equal(JSON.parse(await P2.readAutoCopy(cs[0].file)).escenas, [4], "una copia automática se lee entera");
        await P2.autoCopy("e", "abrir", text("e", "Elfo", "2026-04-03T10:00:00"));
        await P2.deleteAutoCopies("d");
        equal(Array.from(dir2.subs.get("_copias automáticas").archivos.keys()), ["Elfo (al abrir, 2026-04-03 10.00) [e].json"], "borrar las copias de una partida no toca las de otra");
        P2.write("narrador.partida.d", P2.read("narrador.papelera.d")); P2.drop("narrador.papelera.d"); await P2.ready();
        equal([dir2.archivos.has("Dragón.json"), trashed.archivos.size, P2.placeOf("d")], [true, 0, "carpeta"], "restaurar desde la papelera: vuelve a la carpeta");
        P2.close();
        const P3 = await fresh2();
        equal([await P3.autoCopy("d", "abrir", text("d", "Dragón", "2026-04-05")), (await P3.autoCopies("d")).length], [null, 0], "sin carpeta, no hay copias automáticas");
      } finally {
        for (const S of openItems) S.close();
        indexedDB.deleteDatabase(base);
        indexedDB.deleteDatabase(base + "-2");
      }
      // The trash from the game (with a fake storage in the small box: it does not touch what is really saved).
      {
        const real = N.storage;
        N.storage = N.createStorage({ ls: fakeBox() });
        try {
          const p = N.Game.createNew("Gnomo", []); p.save();
          const id = p.datos.id;
          N.Game.remove(id);
          const pa = N.Game.listTrash();
          equal([N.Game.listSaved().length, pa.length, pa[0].nombre, !!pa[0].enPapelera, N.Game.lastId()], [0, 1, "Gnomo", true, null], "borrar una partida la manda a la papelera");
          equal([N.Game.restore(id), N.Game.listSaved().length, N.Game.listTrash().length, "enPapelera" in JSON.parse(N.storage.read("narrador.partida." + id))], [true, 1, 0, false],
            "restaurar la devuelve a la lista, como estaba");
          N.Game.remove(id); N.Game.deleteForever(id);
          equal([N.Game.listSaved().length, N.Game.listTrash().length], [0, 0], "borrar para siempre la saca de la papelera");
          const p2 = N.Game.createNew("Hada", []); p2.save();
          N.Game.setAutoCopies(p2.datos.id, false);
          const saved = () => JSON.parse(N.storage.read("narrador.partida." + p2.datos.id));
          const another = N.Game.saveAsNew(N.storage.read("narrador.partida." + p2.datos.id), "Hada (copia)");
          equal([N.Game.listSaved().find((x) => x.id === p2.datos.id).copiasAutomaticas, saved().actualizada === p2.datos.actualizada, N.Game.listSaved().length, another !== p2.datos.id, JSON.parse(N.storage.read("narrador.partida." + another)).nombre],
            [false, true, 2, true, "Hada (copia)"], "copias automáticas: se apagan por partida (sin tocar la fecha de su último cambio); una copia se restaura como otra partida");
          N.Game.setAutoCopies(p2.datos.id, true);
          equal("copiasAutomaticas" in saved(), false, "al prenderlas de nuevo, la partida queda como al principio");
        } finally { N.storage = real; }
      }
      equal(N.storage.cleanName('a<b>:"c"/d\\e|f?g*. '), "abcdefg", "nombre de archivo: sin lo que Windows no acepta");
      equal(N.storage.modo, "local", "en las pruebas, el almacén de la app sigue en la cajita (no toca lo guardado de verdad)");
    }

    section("Expresiones");
    equal(E.evaluate("1 + 2 * 3", {}), 7, "precedencia");
    equal(E.evaluate("55 % 11 == 0 && 55 / 11 <= c", { c: 5 }), true, "dobles con caos 5");
    equal(E.evaluate("55 / 11 <= c", { c: 4 }), false, "dobles con caos 4");
    equal(E.evaluate("x ? 'si' : 'no'", { x: null }), "no", "ternario con null");
    equal(E.evaluate("a.b[1]", { a: { b: [10, 20] } }), 20, "propiedades e índices");
    equal(E.evaluate("a.constructor", { a: {} }), null, "no se accede a propiedades internas");
    equal([E.evaluate("contiene(t, 'cueva|ruina')", { t: "Lomas secas llenas de Cuevas" }), E.evaluate("contiene(t, 'tunel')", { t: "Túnel cavado a pico" }),
      E.evaluate("contiene(t, 'mina')", { t: "Camina sin rumbo" }), E.evaluate("contiene(t, 'pozo viejo')", { t: "Pozo viejo. 50 %" }), E.evaluate("contiene(t, 'ruina')", { t: null })],
      [true, true, false, true, false], "contiene: palabras que empiezan así, sin mayúsculas ni tildes; frases con espacios; nunca a mitad de palabra");
    equal([E.evaluate("coincide(t, '[aeiouy]')", { t: "Prph" }), E.evaluate("coincide(a + b, '[^aeiouy]{4}')", { a: "Ick", b: "Kr" }),
      E.evaluate("coincide(t, '^ANG')", { t: "Ángrah" }), E.evaluate("coincide(t, '[a-')", { t: "algo" })],
      [false, true, true, false], "coincide: expresión regular sin mayúsculas ni tildes; un patrón mal escrito da falso");
    equal([E.evaluate("antes(t, '(')", { t: "Templo (rituales, bautizos)" }), E.evaluate("antes(t, '(')", { t: "Banco" }), E.evaluate("antes(t, '')", { t: "Banco (x)" })],
      ["Templo", "Banco", "Banco (x)"], "antes: el texto hasta el separador, sin los espacios del final; sin separador, entero");
    equal([E.evaluate("despues(t, '. ')", { t: "Mazmorra: cripta. Muy chica" }), E.evaluate("despues(t, 'Tamaño:')", { t: "Tipo: X · Tamaño: Chica" }), E.evaluate("despues(t, '. ')", { t: "Banco" }), E.evaluate("despues(t, '')", { t: "Banco" })],
      ["Muy chica", "Chica", "", ""], "despues: el texto después del separador, sin los espacios del principio; sin separador, vacío");
    equal([E.evaluate("parte(t, 0, 1)", { t: "Pr" }), E.evaluate("parte(t, 1)", { t: "Pr" }), E.evaluate("parte(t, -1)", { t: "col" }), E.evaluate("parte(t, 0, 1)", { t: null })],
      ["P", "r", "l", ""], "parte: pedazo de un texto (sin final, hasta el final; negativo cuenta desde el final)");
    equal(E.evaluate("vacio(x) && !vacio('a')", {}), true, "funciones");
    equal(E.interpolate("Hola {n + 1} {>k}", { n: 1 }, (k) => "[" + k + "]"), "Hola 2 [k]", "interpolar");
    equal(E.validate("1 +"), "Expresión incompleta: 1 +", "error de sintaxis");

    section("Formato genérico (tabla por pesos, cruzadas ii y iii, relanzar)");
    const cg = N.packs.combine(["prueba-generica"]);
    equal(cg.avisos, [], "el paquete de prueba no tiene avisos");
    equal(cg.interprete.atajos.map((a) => a.paquete), ["prueba-generica"], "cada atajo sabe de qué paquete viene (para su menú)");
    equal(cg.estado.valores.tension.paquete, "prueba-generica", "cada valor sabe de qué paquete viene (para su sección del panel)");
    const pg = testGame(["prueba-generica"]);
    const mg = new N.Engine(cg, pg, fakeUi([]));
    sequence([2]); equal(mg.rollTable("temas").entrada.id, "b", "pesos: 2 de 4 → B");
    pg.datos.opciones.pesos_temas = { a: 3, b: 1 };
    sequence([2]); equal(mg.rollTable("temas").entrada.id, "a", "pesos reemplazados por una opción");
    pg.datos.opciones.pesos_temas = { a: 0, b: 0 };
    sequence([1]); equal(mg.rollTable("temas").entrada.id, "a", "opción con todos los pesos en 0 → valen los del paquete");
    pg.datos.opciones.pesos_temas = { a: 0, b: 2 };
    sequence([1]); equal(mg.rollTable("temas").entrada.id, "b", "peso 0 → esa entrada no sale");
    pg.datos.opciones.pesos_temas = { a: 3, b: 1 };
    sequence([5]); equal(mg.rollTable("animo", { relacion: "amigo" }).entrada.texto, "Amable", "cruzada (ii) con rangos");
    sequence([7]); equal(mg.rollTable("animo", { relacion: "enemigo" }).entrada.texto, "H7", "cruzada (ii) con lista");
    sequence([3, 8]); const rp = mg.rollTable("puntos", { tema: "accion" });
    equal([rp.entrada.id, rp.tiradas.length], ["pelea", 2], "cruzada (iii): 'Nada' se vuelve a tirar");
    pg.datos.opciones.relanzar_nada = false;
    sequence([3]); equal(mg.rollTable("puntos", { tema: "accion" }).entrada.id, "nada", "opción apagada: 'Nada' se queda");
    pg.add("gente", { nombre: "Ana" }); pg.add("gente", { nombre: "Beto" });
    equal((await mg.execute("contar")).lineas[0].texto, "Hay 2 personas.", "estado y listas en expresiones");
    await mg.execute("subir");
    equal(pg.value("tension"), 3, "fijar respeta el máximo");

    section("Capacidad, actualizar y preguntas con opciones armadas (genérico)");
    const cc = N.packs.combine(["prueba-capacidad"]);
    equal(cc.avisos, [], "el paquete de capacidad no tiene avisos");
    const pc = testGame(["prueba-capacidad"]);
    const defS = cc.estado.listas.sitios;
    const town = pc.add("sitios", { nombre: "Pueblo", campos: { tam: "chico" } });
    const withoutSize = pc.add("sitios", { nombre: "Sin tamaño" });
    equal([pc.capacity("sitios", town, defS).max, pc.capacity("sitios", withoutSize, defS)], [2, null], "capacidad: el máximo sale del tamaño; sin tamaño no hay límite");
    const a1 = pc.add("sitios", { nombre: "A", campos: { en: town.id } });
    pc.add("sitios", { nombre: "B", campos: { en: town.id } });
    const mc = new N.Engine(cc, pc, fakeUi([a1.id]));
    equal((await mc.execute("cupo", { donde: "Pueblo" })).lineas[0].texto, "2/2 llena libres 0 ocupados 2", "paso capacidad: cuenta lo que está adentro y avisa si está llena");
    equal((await mc.execute("cupo", { donde: "Sin tamaño" })).lineas[0].texto, "sin dato", "paso capacidad: null si falta el tamaño");
    const rl = await mc.execute("liberar", { donde: "Pueblo" });
    equal([rl.lineas.map((l) => l.texto), pc.find("sitios", "A").cerrado], [["Sitios: A (liberado)", "A"], true], "preguntar con opciones_de + buscar por id + actualizar cerrado");
    equal((await mc.execute("cupo", { donde: "Pueblo" })).lineas[0].texto, "1/2 libres 1 ocupados 1", "un elemento tachado deja de ocupar lugar");
    pc.edit("sitios", a1.id, { cerrado: false });
    equal(pc.capacity("sitios", town, defS).usados, 2, "reabrir lo vuelve a contar");
    pc.mention("sitios", "Sin tamaño");
    await mc.execute("bautizar", { donde: "Sin tamaño", nuevo: "Villa Nueva" });
    const vn = pc.find("sitios", "Villa Nueva");
    equal([vn && vn.id === withoutSize.id, vn.campos.tam, N.Game.notesText(vn), pc.datos.ultimos.sitios, pc.find("sitios", "Sin tamaño")], [true, "grande", "Fundado.", "Villa Nueva", null], "actualizar: renombra, completa campos (null no toca), suma notas y mantiene «dónde estás»");
    // Going up through «inside of», where you are (📍) and «the last one» set by the tag (2026-11-15).
    equal([pc.raise("sitios", a1, "en", "tam") === town, pc.raise("sitios", withoutSize, "en", "tam") === withoutSize], [true, true], "subir: de lo que está adentro al que tiene el campo; si nadie lo tiene, el mismo");
    pc.datos.mapas = { sitios: { aquiId: town.id } };
    const cx0 = mc.newContext({ __latest: { sitios: null } });
    equal([pc.location("sitios") === town, cx0.aqui.sitios, cx0.ultimo.sitios], [true, "Pueblo", null], "ubicación guardada (aqui.*) y «Sin …» en la etiqueta deja ultimo.* vacío");
    pc.mention("sitios", "A");
    equal(cx0.ultimo.sitios, "A", "si la tirada nombra otro, ese manda");
    delete pc.datos.mapas;
    const bad1 = N.packs.combine(["prueba-capacidad-mala"]);
    equal(bad1.avisos.length, 3, "capacidad mal declarada: avisa el campo inexistente, el «dentro» equivocado y el máximo que no es número");

    section("Tiradas de dados (expresiones)");
    equal(["1d10", "d20", "1d7+2d4", "1d100 + 10d12 + 30", "2d6-1", "30", "2D6"].map((x) => !!U.readDiceExpression(x)), [true, true, true, true, true, true, true], "expresiones válidas");
    equal(["", "abc", "1d", "0d6", "1d0", "2d6+", "+", "1d6 2d4", "1d6++2", "2d6x3", "1001d6"].map((x) => !!U.readDiceExpression(x)), [false, false, false, false, false, false, false, false, false, false, false], "expresiones inválidas");
    sequence([5, 2, 3]);
    equal(U.rollExpression("1d7+2d4+3"), { total: 13, texto: "1d7 + 2d4 + 3", detalle: "[5] + [2, 3] + 3", simple: false }, "1d7+2d4+3: suma cada tirada y el modificador");
    sequence([4, 6]);
    equal(U.rollExpression(" 2d6 - 3 "), { total: 7, texto: "2d6 - 3", detalle: "[4, 6] - 3", simple: false }, "se pueden restar modificadores (y se ignoran los espacios)");
    sequence([9]);
    equal(U.rollExpression("d20").simple, true, "un solo dado es simple");
    equal(E.evaluate("dado_valido('1d7+2d4')", {}) === true && E.evaluate("dado_valido('hola')", {}) === false, true, "dado_valido en las expresiones del formato");
    sequence([3, 4]);
    let rdice = await new N.Engine(cg, pg, fakeUi([])).execute("dado_simple", {});
    equal(rdice.lineas.map((l) => l.texto), ["Daño · 2d6: 7"], "un solo dado sin «detalle» muestra solo el total (como siempre)");
    sequence([5, 2, 3]);
    rdice = await new N.Engine(cg, pg, fakeUi([])).execute("dados", { expresion: "1d7+2d4+3" });
    equal(rdice.lineas.map((l) => l.texto), ["1d7 + 2d4 + 3: [5] + [2, 3] + 3 = 13", "Total 13."], "procedimiento con una expresión: muestra cada dado y el total");
    rdice = await new N.Engine(cg, pg, fakeUi([])).execute("dados", { expresion: "quiero tirar" });
    equal(rdice.lineas.map((l) => l.texto), ["No se entiende."], "una tirada que no se entiende no tira");
    U.randomSource = null;
    const itd = N.interpreter.interpret("\"1d7 + 2d4 + 3", cg, pg);
    equal([itd.intencion, itd.parametros.expresion], ["dados", "1d7 + 2d4 + 3"], "«\"» arma una tirada de dados y se queda con todo lo escrito");
    equal(N.interpreter.interpret("\"2d6 - 1", cg, pg).parametros.expresion, "2d6 - 1", "una intención literal no pierde los atajos «+» y «-»");
    equal(N.interpreter.interpret("Charlo con Ana +", cg, pg).intencion, "charla", "sin la comilla, los atajos siguen funcionando");

    section("Intérprete (genérico)");
    const ig =N.interpreter.interpret("Hablo con @Ana y @Carlos_Pérez", cg, pg);
    equal(ig.menciones.map((m) => [m.nombre, !!m.exists]), [["Ana", true], ["Carlos Pérez", false]], "menciones existentes y nuevas");
    equal(ig.intencion, "nota", "sin patrones → nota");

    section("Agilidad: notas, atajos, sugerencias y correcciones (genérico)");
    const I = N.interpreter;
    equal(I.noteMark("# El guardia miente", "#"), "El guardia miente", "«# texto» es una nota");
    equal(I.noteMark("#taberna llena", "#"), null, "«#lugar» pegado no es una nota");
    equal(I.noteMark("¿Hay guardias?", "#"), null, "una pregunta no es una nota");
    equal(I.noteMark("// El guardia miente", "//"), "El guardia miente", "«// texto» es una nota");
    equal(I.noteMark("//El guardia miente", "//"), "El guardia miente", "«//texto» pegado también es una nota");
    equal(I.noteMark("//", "//"), null, "«//» solo no es una nota");
    equal(I.noteMark("#taberna llena", "//"), null, "con «//», «#lugar» no es una nota");
    equal(I.separate("Ok, estoy en un coliseo, ¿yo soy un peleador?"), { contexto: "Ok, estoy en un coliseo", pregunta: "¿yo soy un peleador?" }, "afirmación + pregunta se separan");
    equal(I.separate("Estoy en el puerto. Hay barcos?"), { contexto: "Estoy en el puerto", pregunta: "Hay barcos?" }, "separa también sin ¿");
    equal(I.separate("¿Hay guardias?").contexto, "", "una pregunta sola no se separa");
    equal(I.extractShortcuts("¿Charlo con él? -", cg), { texto: "¿Charlo con él?", ejes: { "animo.relacion": "enemigo" } }, "atajo como palabra suelta");
    equal(I.extractShortcuts("Charlo con él?-", cg).ejes, { "animo.relacion": "enemigo" }, "atajo pegado al signo de pregunta");
    equal(I.extractShortcuts("a+b x-y", cg).ejes, {}, "signos dentro de palabras no son atajos");
    equal(I.interpret("Charlo con Ana", cg, pg).parametros.relacion, "amigo", "sin atajo → valor por defecto");
    equal(I.interpret("Charlo con Ana +", cg, pg).parametros.relacion, "amigo", "con el atajo + → amigo");
    equal(I.suggestions("Charlo con la herrera y @Dani", cg, pg), [{ lista: "gente", nombre: "Dani" }, { lista: "gente", nombre: "herrera", deFrase: true }], "sugiere menciones nuevas y lo que reconocen los patrones");
    equal(I.suggestions("Charlo con la Ana y @Beto", cg, pg), [], "no sugiere lo que ya está en la lista");
    equal((await mg.execute("proponer")).sugerencias, [{ lista: "gente", nombre: "Carla", notas: "" }, { lista: "gente", nombre: "", notas: "sin nombre" }], "paso sugerir (salta lo que ya existe)");
    equal((await mg.execute("proponer_nota")).sugerencias.map((x) => [x.tipo, x.lista, x.nombre, x.texto]), [["nota-en", "gente", "Ana", "Se complicó."]], "paso sugerir_nota (solo si el elemento existe; usa su nombre real)");
    equal((await mg.execute("proponer_nota_botones")).sugerencias.map((x) => x.botones), [[{ texto: "Anotar y proponer Ana", procedimiento: "proponer", entrada: { cuanto: 1 }, nota_como: "nota" }]], "sugerir_nota con acciones: solo los que cumplen `si` y cuyo procedimiento existe (texto con `el`; `nota_como` pasa)");
    equal((await mg.execute("proponer_nota")).sugerencias[0].botones, undefined, "sugerir_nota sin botones: no lleva la lista");

    section("Campos de lista, buscar y repetir (genérico)");
    equal(cg.estado.listas.gente.campos.trato.valores.map((v) => v.id), ["bueno", "malo"], "valores de un campo como textos → { id, texto }");
    pg.add("gente", { nombre: "Carmen", campos: { trato: "malo" } });
    equal((await mg.execute("trato", { quien: "carmen" })).lineas[0].texto, "Carmen: malo", "buscar lee el campo guardado (sin distinguir mayúsculas)");
    equal((await mg.execute("trato", { quien: "Ana" })).lineas[0].texto, "Ana: bueno", "un campo sin valor toma el defecto del paquete");
    const rt = await mg.execute("trato", { quien: "Dora" });
    equal([rt.lineas[0].texto, rt.sugerencias], ["nadie", [{ lista: "gente", nombre: "Dora", notas: "", campos: { trato: "malo" } }]], "buscar → null si no está; sugerir con campos");
    sequence([4, 4, 4, 9]);
    const rd = await mg.execute("distintos");
    equal([rd.lineas[1].texto, rd.lineas[2].texto], ["d10 · d10: 4 [4, se vuelve a tirar] → 4 [4, se vuelve a tirar] → 9 → 9", "4-9"], "repetir_si vuelve a tirar mientras se cumpla");
    sequence([5]);
    equal((await mg.execute("con_eje")).lineas[1].texto, "Amigo: Amable", "lo guardado por tirar trae el texto de cada eje");
    sequence([5]);
    { const l0 = (await mg.execute("con_eje")).lineas[0]; equal([l0.tipo, l0.tabla], ["mecanico", "animo"], "la línea de una tirada guarda la tabla (para abrirla desde el diario)"); }
    sequence([7, 2, 9]);
    equal((await mg.execute("varias", { n: 3 })).lineas.map((l) => l.texto), ["1:7", "2:2", "3:9"], "repetir corre los pasos n veces con «vuelta»");
    equal((await mg.execute("varias", { n: 0 })).lineas, [], "repetir 0 veces no hace nada");
    const withGame = (t) => I.params(I.intents(cg).find((x) => x.id === "charla"), t, undefined, undefined, I.mentions(t, cg, pg), cg, { partida: pg }).quien;
    equal([withGame("Charlo con Beto"), withGame("charlo con la herrera"), withGame("Charlo con @Ana"), withGame("Charlo un rato")],
      ["Beto", "herrera", "Ana", null], "mención sin marca: nombre de la lista, o lo que captura un patrón de sugerencia");
    equal(I.interpret("Charlo con Beto", cg, pg).parametros.quien, "Beto", "interpretar pasa la partida");
    const sm = I.suggestMarks("Charlo con Beto y con @Ana, luego con carmen", cg, pg);
    equal([sm && sm.texto, sm && sm.marcas.map((m) => m.nombre)], ["Charlo con @Beto y con @Ana, luego con @carmen", ["Beto", "Carmen"]], "auto tag: pone la marca a lo que existe sin ella y deja lo ya marcado");
    equal([I.suggestMarks("Charlo con @Beto", cg, pg), I.suggestMarks("Betonera nueva", cg, pg), I.suggestMarks("Nadie conocido", cg, pg)], [null, null, null], "auto tag: nada si ya está marcado, si es parte de otra palabra o si no existe");

    section("Tablas por tema y con procedimiento propio (genérico)");
    equal([I.tableByTopics("como es el animal del bosque?", cg), I.tableByTopics("como es el bosque del animal?", cg)], ["t_animal", "t_bosque"], "temas: gana el que aparece primero en la frase");
    equal(I.tableByTopics("como es la casa noble?", cg), "t_casa_noble", "temas: si empiezan igual, gana el más largo");
    const ie = I.interpret("¿Cómo es el bosque?", cg, pg);
    equal([ie.intencion, ie.parametros.tabla], ["elegir", "t_bosque"], "intención con temas: suma los patrones de las tablas y elige la tabla");
    equal(I.interpret("¿Hay un bosque?", cg, pg).intencion, "nota", "sin forma de pregunta abierta, no se elige tabla");
    sequence([3, 7]);
    equal((await mg.execute("t_casa_noble")).lineas.map((l) => l.texto), ["3+7"], "tabla con procedimiento: tirarla corre el procedimiento con la variable tabla");
    sequence([4]);
    equal((await mg.execute("t_casa")).lineas.length, 1, "tabla sin procedimiento: una tirada");

    const pd = testGame([]);
    const j1 = pd.annotate({ tipo: "jugada", texto: "uno" });
    pd.annotate({ tipo: "nota", texto: "nota de uno", sobre: j1.id });
    pd.annotate({ tipo: "jugada", texto: "dos" });
    pd.rememberQuestion("uno", "Sí", j1.id);
    pd.discard(j1.id);
    pd.annotate({ tipo: "jugada", texto: "uno bis" }, j1.id);
    equal(pd.datos.diario.map((e) => e.texto + (e.descartada ? " (tachada)" : "")), ["uno (tachada)", "nota de uno", "uno bis", "dos"], "la corrección queda al lado de la tirada tachada");
    equal([pd.previousQuestion("uno"), pd.lastAnnotatable().texto], [null, "dos"], "la tachada no cuenta como respuesta");

    const A = N.learning, realStorage = A.storage;
    let memory = null;
    A.storage = { read: () => memory, write: (t) => { memory = t; } };
    try {
      equal([A.similarity("que hay en el cofre", "que hay en la caja") > 0, A.similarity("hay gente", "hay comida en la mesa") > 0], [true, false], "frases parecidas: importa cómo empiezan");
      equal([A.similarity("como es el lugar", "como es el mercader") > 0, A.similarity("como es @", "como es @") > 0, A.similarity("como es el guardian", "como es el guardian viejo") > 0], [false, true, true], "frases parecidas: no se mezclan temas distintos");
      const prop = I.interpret("¿Qué hay en el cofre?", cg, pg);
      A.register({ texto: prop.texto, clave: prop.clave, propuesta: prop.propuesta, corregida: { intencion: "charla", parametros: {} } });
      const ap = I.interpret("¿Qué hay en la caja? -", cg, pg, { aprendizaje: A });
      equal([ap.intencion, ap.aprendido, ap.parametros.relacion], ["charla", true, "enemigo"], "corrección aprendida se aplica a una frase parecida (la probabilidad no se aprende)");
      equal(I.interpret("Hay gente afuera", cg, pg, { aprendizaje: A }).aprendido, false, "no se aplica a frases distintas");
      const pp = A.searchByWords("describime el cofre viejo", cg, "charla");
      equal([!!pp, !!A.searchByWords("describime el cofre viejo", cg, "nota"), !!A.searchByWords("describime la espada", cg, "charla")], [true, false, false], "aprende por palabra: misma intención y una palabra con contenido en común");
      A.register({ texto: "¿Qué hay en el cofre?", clave: prop.clave, corregida: { intencion: "nota", parametros: {} } });
      equal(A.data().ejemplos.length, 1, "la misma frase corregida dos veces se guarda una vez");
      // «Do not learn»: it undoes the record and returns the correction there was before for the same phrase.
      const r1 = A.register({ texto: "¿Qué hay en el cofre?", clave: prop.clave, corregida: { intencion: "descripcion", parametros: {} } });
      A.forget(r1);
      equal([A.data().ejemplos.length, A.data().ejemplos[0].corregida.intencion], [1, "nota"], "no aprender: deshace el registro y vuelve la corrección anterior");
      const r2 = A.register({ texto: "¿Cómo es la cueva?", clave: "como es la cueva", corregida: { intencion: "nota", parametros: {} } });
      A.forget(r2);
      equal(A.data().ejemplos.length, 1, "no aprender: una frase nueva queda sin guardar");
      // To suggest options: corrections of similar phrases or that share a meaningful word.
      A.register({ texto: "¿Quién puedo ser?", clave: "quien puedo ser", corregida: { intencion: "charla", parametros: {} } });
      equal([A.similarOnes("quien sera el visitante", cg).map((e) => e.clave), A.similarOnes("hay gente", cg).length, A.similarOnes("que hay en la caja", cg).map((e) => e.clave)],
        [["quien puedo ser"], 0, [prop.clave]], "correcciones parecidas: por palabra con contenido, ninguna si no hay relación");
    } finally {
      A.storage = realStorage;
    }

    // Game with Basic: Context notes, notes on the sheets, connections, interpreter, exporting and importing.
    const c = N.packs.combine(["basico"]);
    const p = testGame(["basico"]);
    p.add("pnjs", { nombre: "Brakk" }); p.add("pnjs", { nombre: "Capitana Roja" });
    p.add("hilos", { nombre: "Encontrar el mapa" });
    p.openScene({ expectativa: "Llego al puerto", tipo: "esperada" });

    section("Contexto (notas de la partida)");
    {
      p.datos.contexto = []; // without the scene notes created by the earlier tests
      const n1 = p.addContext({ titulo: " Situación inicial ", texto: "Llegué a @Brakk en #puerto." });
      const n2 = p.addContext({ titulo: "Trama", texto: "" });
      equal([p.contextNotes().map((x) => x.titulo), n1.escena], [["Situación inicial", "Trama"], undefined], "agregar notas (título sin espacios sobrantes)");
      p.editContext(n2.id, { texto: "El mercader miente." });
      equal(p.contextNotes()[1].texto, "El mercader miente.", "editar una nota");
      p.moveContext(n2.id, -1);
      equal(p.contextNotes().map((x) => x.titulo), ["Trama", "Situación inicial"], "subir una nota");
      p.moveContext(n2.id, -1);
      equal(p.contextNotes().map((x) => x.titulo), ["Trama", "Situación inicial"], "subir la primera no hace nada");
      p.deleteContext(n2.id);
      equal(p.contextNotes().map((x) => x.titulo), ["Situación inicial"], "borrar una nota");
      equal(N.Game.fromJson(p.exportGame()).contextNotes().filter((x) => !x.escena).length, 1, "las notas viajan con la partida exportada");
      equal(N.Game.fromJson({ formato: 1, id: "x", nombre: "vieja" }).contextNotes(), [], "una partida sin notas de contexto abre bien");
      // The @/# tags are read with the lists of the active packs.
      const ms = N.interpreter.mentions(n1.texto, c, p).map((x) => [x.marca, x.nombre]);
      equal(ms, [["@", "Brakk"], ["#", "puerto"]], "las etiquetas de una nota se leen como menciones");
      p.deleteContext(n1.id);
      let r2 = p.annotateContext(" Trama: El mercader miente");
      const entR2 = p.annotate({ tipo: "contexto", titulo: "Trama", texto: r2.agregado, notaId: r2.nota.id });
      equal([r2.wasAdded, r2.nota.titulo, r2.nota.texto, r2.nota.anotaciones.map((a) => [a.texto, a.diario])], [false, "Trama", "", [["El mercader miente", entR2.id]]],
        "«>> Título: texto» crea la nota: el texto va en un cuadro enlazado al mensaje del diario (el Texto queda vacío, para escribir a mano)");
      r2 = p.annotateContext("trama: Y su hijo lo sabe");
      equal([r2.wasAdded, p.contextNotes().length, p.contextNotes()[0].texto, p.contextNotes()[0].anotaciones.map((a) => a.texto)], [true, 1, "", ["El mercader miente", "Y su hijo lo sabe"]],
        "mismo título (sin distinguir mayúsculas) → otro cuadro (no se pega al Texto)");
      equal(p.noteText(p.contextNotes()[0]), "El mercader miente\nY su hijo lo sabe", "textoNota: el Texto y los cuadros juntos (para etiquetas, búsqueda y Pistas)");
      r2 = p.annotateContext("Hoy llegamos tarde al puerto de la ciudad vieja");
      equal([r2.nota.titulo, r2.agregado], ["Hoy llegamos tarde al puerto de", "Hoy llegamos tarde al puerto de la ciudad vieja"], "sin «Título:», el título es el comienzo del texto");
      // Correcting and deleting a box.
      const ntr = p.contextNotes()[0], cu = ntr.anotaciones[0];
      equal([p.editContextAnnotation(ntr.id, cu.id, "El mercader mintió"), p.editContextAnnotation(ntr.id, cu.id, "  "), ntr.anotaciones[0].texto], [true, false, "El mercader mintió"], "editarAnotacionContexto: cambia el texto; vacío no lo borra");
      p.removeContextAnnotation(ntr.id, cu.id);
      equal(ntr.anotaciones.map((a) => a.texto), ["Y su hijo lo sabe"], "quitarAnotacionContexto");
      equal(p.annotateContext("  "), null, "«>>» vacío no hace nada");
      p.datos.contexto = [];

      // Scene note: there is no longer a summary on closing it (it was removed on 2026-12-02).
      const num = p.currentScene().numero;
      p.annotate({ tipo: "nota", texto: "Llegamos al puerto", deEscena: true });
      p.datos.contexto = [];
      p.addContext({ titulo: "Trama", texto: "El mercader miente" });
      const su = p.addToContext("trama: Y su hijo lo sabe");
      equal([su && su.agregado, p.contextNotes()[0].texto, p.contextNotes()[0].anotaciones.map((a) => a.texto)], ["Y su hijo lo sabe", "El mercader miente", ["Y su hijo lo sabe"]], "«> Título: texto» suma un cuadro a la nota de Contexto existente (el Texto no cambia)");
      // Games from before: the bullets that had been appended to the Text become boxes, if the message they came from is recognized.
      const vc = testGame([]);
      const nv = vc.addContext({ titulo: "Trama", texto: "Escrito a mano.\n• El mercader miente\nEditada sin viñeta\n• Y su hijo lo sabe" });
      const c1 = vc.annotate({ tipo: "contexto", titulo: "Trama", texto: "El mercader miente", notaId: nv.id });
      vc.annotate({ tipo: "contexto", titulo: "Trama", texto: "Editada a mano antes", notaId: nv.id });
      const c3 = vc.annotate({ tipo: "contexto", titulo: "Trama", texto: "Y su hijo lo sabe", notaId: nv.id });
      vc.annotate({ tipo: "contexto", titulo: "Trama", texto: "Escrito a mano.\n• El mercader miente", notaId: nv.id }); // a «Save» (whole text): it is not separated
      const wc = N.Game.fromJson(vc.exportGame()), nw = wc.contextNotes()[0];
      equal([nw.texto, nw.anotaciones.map((a) => [a.texto, a.diario])], ["Escrito a mano.\nEditada sin viñeta", [["El mercader miente", c1.id], ["Y su hijo lo sabe", c3.id]]],
        "partida vieja: las viñetas sumadas desde el diario pasan a cuadros; lo editado y lo escrito a mano quedan en el Texto");
      equal([wc.separateContextAnnotations(), N.Game.fromJson(wc.exportGame()).contextNotes()[0].anotaciones.length], [0, 2], "la separación de Contexto se hace una sola vez");
      equal(p.addToContext("Sin título que exista: algo"), null, "«> Título: texto» con título inexistente → es nota de escena");
      equal(p.addToContext("solo una nota"), null, "«> texto» sin título → es nota de escena");
      p.datos.contexto = [];

      let request = null;
      const uiCtx = (resp) => ({ question: async () => "igual", context: async (q) => { request = q; return resp(q); } });
      p.editContext(p.sceneNote(num, true).id, { texto: "Escrito a mano." });
      await new N.Engine(c, p, uiCtx(() => ({ titulo: "x", texto: "y" }))).execute("bas_fin_escena", {});
      equal([request, p.sceneNote(num).titulo, p.sceneNote(num).texto, p.contextNotes().length], [null, "Escena " + num, "Escrito a mano.", 1],
        "al cerrar la escena ya no se ofrece un resumen: la nota de la escena queda como estaba");
      equal(p.noteText(p.sceneNote(num)), "", "la nota de una escena no usa su Texto viejo (queda guardado, pero no se muestra ni entra en búsqueda ni Pistas)");
      const another = p.openScene({ expectativa: "otra", tipo: "esperada" }).numero;
      equal([p.sceneNote(another).titulo, p.sceneNote(another).texto], ["Escena " + another, ""], "al empezar una escena se crea su nota de Contexto («Escena N», vacía)");
      await new N.Engine(c, p, uiCtx(() => null)).execute("bas_fin_escena", {});
      equal(p.currentScene().abierta, false, "fin de escena sin resumen: la escena se cierra igual");

      // Deleting a scene from the journal takes its note with it (otherwise, the next scene with that number would inherit the old one).
      const last = p.currentScene().numero;
      const probe = p.add("pnjs", { nombre: "Testigo" });
      p.annotateIn("pnjs", probe.id, { texto: "Vio todo." });
      equal(p.sceneAnnotations(last).length, 1, "(una nota sumada a una ficha durante la escena)");
      p.deleteFromJournal(p.datos.diario.find((e) => e.tipo === "escena" && e.escena === last).id);
      equal(p.contextNotes().some((x) => x.escena === last), false, "borrar una escena borra su nota de Contexto");
      equal([(probe.anotaciones || []).length, p.sceneAnnotations(last).length], [0, 0], "y las notas que se sumaron a las fichas durante la escena");

      // Games from before: each scene gets its note; a summary that already existed becomes its note, without repeating the «>» notes.
      const ve = testGame([]);
      ve.openScene({ expectativa: "Llegar", tipo: "esperada" });
      ve.annotate({ tipo: "nota", texto: "Llegamos al puerto", deEscena: true });
      ve.openScene({ expectativa: "", tipo: "al azar" });
      ve.datos.contexto = [{ id: "r1", titulo: "Resumen de la escena 1", texto: "Empezó (esperada): Llegar\n• Llegamos al puerto\n• ¿Hay guardias? → Sí.", escena: 1 }];
      const we = N.Game.fromJson(ve.exportGame());
      equal(we.contextNotes().map((x) => [x.titulo, x.escena, x.texto]), [["Escena 1", 1, "Empezó (esperada): Llegar\n• ¿Hay guardias? → Sí."], ["Escena 2", 2, ""]],
        "partida vieja: el resumen existente es la nota de su escena (título por defecto → «Escena N», sin las notas «>» repetidas) y se crean las que faltan");
      we.sceneNote(1).texto += "\n• Llegamos al puerto";
      equal(N.Game.fromJson(we.exportGame()).sceneNote(1).texto.endsWith("• Llegamos al puerto"), true, "la limpieza del resumen viejo se hace una sola vez");
    }

    section("Notas del diario en las fichas (un cuadro por nota)");
    {
      const q = testGame([]);
      q.openScene({ expectativa: "", tipo: "esperada" });
      const pc = q.add("pjs", { nombre: "Dorvan", notas: "Valiente." });
      const ev = q.annotate({ tipo: "jugada", texto: "Evento" });
      const a = q.annotateIn("pjs", pc.id, { texto: "  Lo ponen a prueba.  ", diario: ev.id });
      equal([a.texto, a.diario, a.escena, pc.notas, pc.anotaciones.length], ["Lo ponen a prueba.", ev.id, 1, "Valiente.", 1], "anotarEn: cuadro aparte, enlazado al mensaje y a la escena; las notas a mano no cambian");
      equal(q.annotateIn("pjs", pc.id, { texto: "   " }), null, "anotarEn: una nota vacía no se anota");
      const noDatum = q.annotateIn("pjs", pc.id, { texto: "Otra" });
      equal(noDatum.diario, ev.id, "anotarEn sin mensaje: se enlaza al último del diario");
      equal(N.Game.notesText(pc), "Valiente.\n\nLo ponen a prueba.\n\nOtra", "textoNotas: las notas a mano y los cuadros juntos (para Pistas y el buscador)");
      equal(q.sceneAnnotations(1).map((x) => [x.lista, x.el.nombre, x.a.texto]), [["pjs", "Dorvan", "Lo ponen a prueba."], ["pjs", "Dorvan", "Otra"]],
        "anotacionesDeEscena: lo sumado a fichas en esa escena (va también en la nota de la escena)");
      equal(q.sceneAnnotations(2), [], "anotacionesDeEscena: otra escena, nada");
      const changes = [q.editAnnotation("pjs", pc.id, a.id, "Lo pusieron a prueba."), q.editAnnotation("pjs", pc.id, a.id, "  "), q.editAnnotation("pjs", pc.id, a.id, "Lo pusieron a prueba.")];
      equal(pc.anotaciones[0].texto, "Lo pusieron a prueba.", "editarAnotacion: cambia el texto; vacío no lo borra");
      equal(changes, [true, false, false], "editarAnotacion: dice si cambió (vacío o igual, no)");
      equal(q.sceneAnnotations(1)[0].a.texto, "Lo pusieron a prueba.", "corregida en la ficha, se ve corregida en la escena (es la misma nota)");
      q.removeAnnotation("pjs", pc.id, noDatum.id);
      equal(pc.anotaciones.map((x) => x.texto), ["Lo pusieron a prueba."], "quitarAnotacion");
      const nextUp = q.annotateIn("pjs", pc.id, { texto: "De un procedimiento", diario: "proximo" });
      const nextId = q.annotate({ tipo: "jugada", texto: "La tirada" });
      equal(nextUp.diario, nextId.id, "anotarEn con «proximo»: se enlaza al mensaje que se escribe después");
      const copy = q.annotateIn("pjs", pc.id, { texto: "La tirada, con lo mío", diario: ev.id, escena: 3, de: "tirada" });
      equal([copy.diario, copy.escena, copy.de], [ev.id, 3, "tirada"], "anotarEn: copia corregida de una tirada, con la escena de su mensaje y qué era");
      equal(q.annotateIn("pjs", pc.id, { texto: "Sin escena", escena: null }).escena, null, "anotarEn: escena dada vacía (mensaje fuera de escena) no toma la actual");

      // Games from before: what had been appended to the end of the notes is separated into boxes, if it is recognized.
      const v = testGame([]);
      const npc = v.add("pnjs", { nombre: "Ilvar", notas: "Leal.\n\nJura protegerme.\nEditada a mano" });
      const pj2 = v.add("pjs", { nombre: "Dorvan", notas: "Rasgo: astuto.\nEvento: puesto a prueba.\nEncontramos un sabueso." });
      const e1 = v.annotate({ tipo: "nota", texto: "Ya existe en PNJs: @Ilvar (nota sumada).", aviso: true, notaDe: { lista: "pnjs", id: npc.id }, agregado: "Jura protegerme." });
      const e2 = v.annotate({ tipo: "nota", texto: "Ya existe: @Ilvar (nota sumada).", aviso: true, notaDe: { lista: "pnjs", id: npc.id }, agregado: "Algo que después se borró" });
      const e3 = v.annotate({ tipo: "jugada", texto: "", sugerencias: [{ tipo: "nota-en", lista: "pjs", id: pj2.id, nombre: "Dorvan", texto: "Evento: puesto a prueba.\nEncontramos un sabueso.", estado: "anotada" }] });
      const w = N.Game.fromJson(v.exportGame());
      const npcW = w.list("pnjs")[0], pcW = w.list("pjs")[0];
      equal([npcW.notas, npcW.anotaciones.map((x) => [x.texto, x.diario])], ["Leal.\n\nEditada a mano", [["Jura protegerme.", e1.id]]], "partida vieja: la nota «@PNJ: texto» pasa a un cuadro; lo que no se encuentra queda");
      equal([pcW.notas, pcW.anotaciones.map((x) => [x.texto, x.diario])], ["Rasgo: astuto.", [["Evento: puesto a prueba.\nEncontramos un sabueso.", e3.id]]], "partida vieja: la nota aceptada desde un evento pasa a un cuadro");
      equal([w.separateAnnotations(), N.Game.fromJson(w.exportGame()).list("pnjs")[0].anotaciones.length], [0, 1], "la separación se hace una sola vez");
      void e2;
    }

    section("Conexiones (mapa mental)");
    {
      const CX = N.connections;
      const q = testGame([]);
      // Fake content: only what the connections read (fields marked with `conexion`).
      const cont = { estado: { listas: {
        pnjs: { texto: "PNJs", campos: {
          lugar: { texto: "Lugar", tipo: "lista", lista: "lugares", conexion: { fuerza: 2, tipo: "otro" } },
          aliados: { texto: "Aliados", tipo: "varios", listas: ["pnjs"], conexion: { fuerza: 4, tipo: "aliado" } },
          enemigos: { texto: "Enemigos", tipo: "varios", listas: ["pnjs"], conexion: { fuerza: 5, tipo: "enemigo" } },
        } },
        lugares: { texto: "Lugares", campos: {} },
      } } };
      const tavern = q.add("lugares", { nombre: "Taberna" });
      const ana = q.add("pnjs", { nombre: "Ana" });
      const beto = q.add("pnjs", { nombre: "Beto", campos: { lugar: tavern.id, aliados: [ana.id] } });
      const cleo = q.add("pnjs", { nombre: "Cleo", campos: { enemigos: [beto.id, "borrado"] } });
      const A = { lista: "pnjs", id: ana.id }, B = { lista: "pnjs", id: beto.id }, Cl = { lista: "pnjs", id: cleo.id }, T = { lista: "lugares", id: tavern.id };

      let all = CX.all(q, cont);
      equal(all.length, 3, "salen solas las conexiones de los campos marcados (lugar, aliados, enemigos; el id borrado se ignora)");
      equal(all.every((c) => c.derived), true, "las que salen de campos son derivadas");
      equal(CX.neighbors(all, B).map((v) => [v.con.id, v.conexion.fuerza]), [[cleo.id, 5], [ana.id, 4], [tavern.id, 2]], "vecinos de Beto ordenados de la más fuerte a la más débil");

      // A connection by hand replaces the derived one between the same two (the order does not matter).
      const m = CX.save(q, { a: A, b: B, fuerza: 9, tipo: " familia " });
      equal([m.fuerza, m.tipo], [5, "familia"], "la intensidad se limita a 1–5 y el tipo se recorta");
      all = CX.all(q, cont);
      equal([all.length, all.filter((c) => c.derived).length], [3, 2], "la manual reemplaza a la derivada del mismo par (no se duplica)");
      equal(CX.save(q, { a: B, b: A, fuerza: 2 }).id, m.id, "volver a conectar el mismo par (al revés) actualiza la misma conexión");
      equal(CX.save(q, { a: A, b: A }), null, "no se conecta un elemento consigo mismo");
      equal(CX.save(q, { a: A, b: { lista: "pnjs", id: "nada" } }), null, "no se conecta con algo que no existe");
      equal(CX.save(q, { a: A, b: Cl, fuerza: 1 }).fuerza, 1, "conexión nueva a mano");

      // Deleting the manual one brings back the derived one.
      CX.remove(q, m.id);
      equal(CX.all(q, cont).find((c) => CX.pairKey(c.a, c.b) === CX.pairKey(A, B)).derived, true, "borrar la manual → vuelve la derivada");

      // An item that is deleted takes its connections by hand with it.
      q.drop("pnjs", cleo.id);
      equal([q.datos.conexiones.length, CX.all(q, cont).some((c) => c.a.id === cleo.id || c.b.id === cleo.id)], [0, false], "al borrar un elemento se van sus conexiones");

      // Choosing with a weighted die: Ana weighs 4 and the tavern 2 (total 6): 1-4 → Ana, 5-6 → Taberna.
      const neighb = CX.neighbors(CX.all(q, cont), B);
      equal(neighb.map((v) => v.conexion.fuerza), [4, 2], "vecinos de Beto sin Cleo");
      const cases = [[1, ana.id], [4, ana.id], [5, tavern.id], [6, tavern.id]];
      for (const [roll, expected] of cases) {
        sequence([roll]);
        const r = CX.choose(neighb);
        equal([r.elegido.con.id, r.tirada, r.total], [expected, roll, 6], "tirada " + roll + " de 6 → " + (expected === ana.id ? "Ana" : "Taberna"));
      }
      equal(CX.choose([]), null, "sin vecinos no se elige nada");
      sequence([1]);
      equal(CX.choose(neighb).candidates.map((c) => [c.desde, c.hasta, Math.round(c.probabilidad * 100)]), [[1, 4, 67], [5, 6, 33]], "los candidatos informan rango y probabilidad");
      U.randomSource = null;

      // It is saved and recovered with the game.
      CX.save(q, { a: A, b: T, fuerza: 3, tipo: "otro", nota: "va seguido" });
      const q2 = N.Game.fromJson(q.exportGame());
      equal(q2.datos.conexiones.map((c) => [c.fuerza, c.tipo, c.nota]), [[3, "otro", "va seguido"]], "las conexiones viajan en la partida exportada");
      equal(CX.colorOfType("Enemigo"), "#c0392b", "el color del tipo no distingue mayúsculas");
    }

    section("Intérprete con el Básico");
    const cases = [
      ["¿Hay guardias en la entrada?", "pregunta", null],   // the text says nothing: the app asks for the likelihood before rolling
      ["¿Hay guardias? (muy probable)", "pregunta", "muy_probable"],
      ["¿Alguien me reconoce? poco probable", "pregunta", "improbable"],
      ["¿Llueve? casi seguro", "pregunta", "casi_seguro"],
      ["Está @Brakk en la barra", "pregunta", null],
      ["Entro a la taberna", "nota", null],
      ["Nueva escena: llegamos al puerto", "escena", null],
      ["fin de escena", "fin_escena", null],
      ["evento aleatorio", "evento", null],
      ["¿Cómo es la taberna?", "descripcion", null],
      ["¿Qué hace @Capitana Roja?", "acciones", null],
    ];
    for (const [text, intent, prob] of cases) {
      const it = N.interpreter.interpret(text, c, p);
      equal([it.intencion, it.parametros.probabilidad !== undefined ? it.parametros.probabilidad : null], [intent, prob], "«" + text + "»");
    }
    equal(N.interpreter.interpret("Nueva escena: llegamos al puerto", c, p).parametros.expectativa, "llegamos al puerto", "la expectativa es el resto del texto");
    equal(N.interpreter.interpret("¿Qué hace @Capitana Roja?", c, p).menciones[0].exists.nombre, "Capitana Roja", "mención de nombre con espacio");
    const hm = N.interpreter.interpret("¿Avanzo con !Encontrar el mapa? Sigo !Pista_nueva", c, p).menciones;
    equal(hm.map((m) => [m.marca, m.lista, m.nombre, !!m.exists]), [["!", "hilos", "Encontrar el mapa", true], ["!", "hilos", "Pista nueva", false]], "!hilo se reconoce como mención de Hilos (existente y nuevo)");
    equal(N.interpreter.interpret("¡Cuidado! Un guardia", c, p).menciones, [], "un «!» de exclamación no es una mención");
    for (const [a, prob] of [["---", "casi_imposible"], ["--", "muy_improbable"], ["-", "improbable"], ["+", "probable"], ["++", "muy_probable"], ["+++", "casi_seguro"]]) {
      const it = N.interpreter.interpret("¿El guardia está despierto? " + a, c, p);
      equal([it.intencion, it.parametros.probabilidad], ["pregunta", prob], "«¿El guardia está despierto? " + a + "»");
    }
    equal(N.interpreter.interpret("++ ¿Hay guardias?", c, p).base, "Hay guardias?", "el atajo no queda en el texto");
    const iq = N.interpreter.interpret("¿Quién me sigue?", c, p);
    equal([iq.intencion, N.interpreter.intents(c).filter((i) => ["abierta", "tabla"].includes(i.id)).map((i) => i.paquete || "programa")], ["abierta", ["programa", "programa"]],
      "«Pregunta abierta» y «Tirar en una tabla» son del programa, no de un paquete");
    equal(N.interpreter.interpret(N.interpreter.separate("Ok, estoy en un coliseo, ¿yo soy un peleador?").pregunta, c, p).intencion, "pregunta", "de la mezcla se tira solo la pregunta");
    const sugg = (t) => N.interpreter.suggestions(t, c, p).map((s) => s.lista + ": " + s.nombre);
    equal(sugg("Hablo con @Brakk"), [], "una mención existente no se sugiere");
    equal(sugg("Hablo con @Zoe en #el_faro"), ["pnjs: Zoe", "lugares: el faro"], "menciones nuevas → se sugieren");

    section("Partida");
    p.ensureSceneNotes(); // the Context tests emptied the scene notes on purpose; a real game always has them
    const copy = N.Game.fromJson(p.exportGame());
    equal(JSON.stringify(copy.datos), JSON.stringify(p.datos), "exportar e importar dan lo mismo");

    await testEditor();
    testHelp();
    await testWelcome();
    await testHints();
    await testInterpretation();
    await testQuery();
    testPreferences();
    await testLanguages();
    await testStoredFormat();
    await testPacks();
  }

  // Tests of each pack.
  async function testPacks() {
    if (!N.packs.available.has("basico")) skip("Pruebas del Básico: falta el paquete");
    else await testBasic();
    if (!N.packs.available.has("exploracion")) skip("Pruebas del paquete libre Exploración: falta el paquete");
    else await testFreeExploration();
    if (!N.packs.available.has("pnj") || !N.packs.available.has("exploracion")) skip("Pruebas del paquete libre PNJ: faltan PNJ o Exploración");
    else await testFreeNpc();
    if (!["basico", "pnj", "palabras"].every((id) => N.packs.available.has(id))) skip("Pruebas del paquete libre Palabras por tema: faltan el Básico, PNJ o Palabras por tema");
    else await testFreeWords();
    if (!["basico", "pnj", "palabras"].every((id) => N.packs.available.has(id))) skip("Pruebas de Crear un PNJ y Conversación (paquete PNJ): faltan el Básico, PNJ o Palabras por tema");
    else await testFreeConversation();
    if (!["basico", "pnj", "palabras", "aventuras"].every((id) => N.packs.available.has(id))) skip("Pruebas del paquete libre Aventuras: faltan el Básico, PNJ, Palabras por tema o Aventuras");
    else await testFreeAdventures();
    if (!["basico", "exploracion", "pnj", "palabras"].every((id) => N.packs.available.has(id))) skip("Pruebas de exploración (mapa, viaje, mazmorras, asentamientos): faltan paquetes");
    else await testExploration();
  }

  // Free pack «Exploration» (terrain and features of the hex, content of our own).
  async function testFreeExploration() {
    section("Paquete Exploración (libre): terreno y rasgos de la casilla");
    const data = N.packs.available.get("exploracion").datos;
    const trial = { formato: 1, id: "zz-xp", procedimientos: { t: { pasos: [{ tirar: "xp_terreno", ejes: { terreno: "entrada.terreno" }, guardar: "r" }] } } };
    // What each feature is like comes from words of Basic, Words by topic and NPC (since 2026-12-09).
    const base = ["basico", "palabras", "pnj"].map((id) => N.packs.available.get(id).datos);
    const c = N.packs.combineData([...base, data, trial]);
    // Since 2026-12-10 Exploration also brings the map, Places and the procedures that belonged to My tables: no notices about anything.
    equal(c.avisos, [], "sin avisos (rangos completos, tablas, procedimientos y opciones que existen)");
    const simples = Object.entries(c.tablas).filter(([id, t]) => id.startsWith("xp_") && !id.startsWith("xp_mz_") && !/^xp_taberna_/.test(id) && id !== "xp_asentamiento" && t.tipo === "simple");
    equal([Object.keys(c.tablas.xp_terreno.cellsN).length, simples.map(([id]) => id).sort()], [8, []], "8 terrenos; ninguna tabla de detalle (cómo es cada rasgo, y el lugar de interés, salen en palabras)");
    const TYPES = ["asentamiento", "rio", "lago", "interes", "guarida", "bosquecillo", "claro", "tala", "barranco", "colinas", "afloramiento", "montanas", "pantano"];
    const badOnes = [], texts = [];
    for (const [k, cel] of Object.entries(c.tablas.xp_terreno.cellsN)) for (const e of cel.entradas) {
      texts.push(e.texto);
      if (e.datos && e.datos.rasgo && (!e.datos.corto || !TYPES.includes(e.datos.tipo))) badOnes.push(k + " " + e.texto);
      for (const l of e.luego || []) if (l.tirar ? !c.tablas[l.tirar] : !c.procedimientos[l.llamar]) badOnes.push(k + ": falta " + (l.tirar || l.llamar));
      if (e.relanzar_si && !/^!opciones\.xp_(interes|guaridas)$/.test(e.relanzar_si)) badOnes.push(k + ": relanzar " + e.relanzar_si);
    }
    for (const [id, t] of simples) for (const e of t.entradas) { texts.push(e.texto); for (const l of e.luego || []) if (l.tirar ? !c.tablas[l.tirar] : !c.procedimientos[l.llamar]) badOnes.push(id + ": falta " + (l.tirar || l.llamar)); }
    equal(badOnes, [], "cada rasgo tiene nombre corto y un tipo que entiende el mapa, y remite a tablas que existen");
    equal([texts.filter((x) => /\?\s*$/.test(x)), texts.filter((x) => /(\d+ ?%|1d\d)/.test(x))], [[], []], "los resultados afirman: ninguno termina en «?» ni trae porcentajes o dados");
    equal([c.opciones.xp_interes.valor, c.opciones.xp_guaridas.valor], [false, false], "lugares de interés y guaridas vienen apagados, como antes");
    const p = testGame(["exploracion"]);
    const rollDice = async (terrain, rolls) => { sequence(rolls); return (await new N.Engine(c, p, fakeUi([])).execute("t", { terreno: terrain })).lineas.map((l) => l.texto); };
    equal(await rollDice("bosque", [58, 3, 5]), ["Terreno de la casilla (Bosque / jungla) · d100: 58 → Los árboles se apartan y dejan un claro", "Palabras: Aspecto · d40: 3 → Roto", "Palabras: Ánimo · d40: 5 → Tenso"], "bosque 58: un claro, y cómo es en dos palabras (Aspecto + Ánimo del Básico)");
    equal(await rollDice("pantano", [1]), ["Terreno de la casilla (Pantano) · d100: 1 → Agua hasta los tobillos, niebla baja e insectos"], "pantano 1: nada que destaque");
    equal(await rollDice("artico", [97, 10]), ["Terreno de la casilla (Ártico) · d100: 97 [Algo que no es nieve ni hielo: un lugar de interés, se vuelve a tirar] → 10 → Blanco parejo: nieve dura, viento y ninguna huella"], "lugar de interés apagado: se vuelve a tirar");
    p.datos.opciones.xp_interes = true;
    equal(await rollDice("artico", [97, 3, 12]), ["Terreno de la casilla (Ártico) · d100: 97 → Algo que no es nieve ni hielo: un lugar de interés", "Lugares · d100: 3 → Escalera", "Lugares · d100: 12 → Ventana"], "con lugares de interés: terreno → dos palabras de Lugares (qué es lo decide el jugador)");
    delete p.datos.opciones.xp_interes;
    // It is activated on its own in existing games (once): it was added like that when it replaced third-party tables. «NPC» too (section 6).
    // Since 2026-12-10 also «Adventures» (section 9). Since 2026-12-09 Exploration requires NPC and Words by topic (it rolls their words): they are added right before it.
    const l1 = ["basico"], s1 = [];
    equal([N.packs.addNew(l1, s1), l1, s1], [["exploracion", "pnj", "palabras", "aventuras"], ["basico", "pnj", "palabras", "exploracion", "aventuras"], ["exploracion", "pnj", "palabras", "aventuras"]], "partida existente sin Exploración, PNJ, Palabras por tema ni Aventuras: se suman solos y quedan anotados (Aventuras arriba: nadie la requiere)");
    const l2 = ["basico"];
    equal([N.packs.addNew(l2, s1), l2], [[], ["basico"]], "si el jugador la destilda, no vuelve a sumarse");
    const l3 = ["basico", "exploracion"], s3 = [];
    equal([N.packs.addNew(l3, s3), l3, s3], [["pnj", "palabras", "aventuras"], ["basico", "pnj", "palabras", "exploracion", "aventuras"], ["exploracion", "pnj", "palabras", "aventuras"]], "partida que ya tiene Exploración: solo se anota como vista (y se suman PNJ, Palabras por tema y Aventuras)");
    {
      const l4 = ["basico", "zz-otro", "zz-mas"];
      N.packs.addNew(l4, []);
      equal(l4, ["basico", "zz-otro", "zz-mas", "pnj", "palabras", "exploracion", "aventuras"], "se suman justo antes de quien los requiere (PNJ y Palabras por tema antes de Exploración) o arriba de todo");
    }
    equal(N.packs.available.has("exploracion-variantes"), false, "Mis tablas ya no existe: se repartió entre Exploración, Básico y PNJ (2026-12-10)");
    await testFreeDungeons(data);
  }

  // Dungeons of the free pack «Exploration»: only its tables, without other packs.
  async function testFreeDungeons(data) {
    section("Paquete Exploración (libre): mazmorras");
    const trial = { formato: 1, id: "zz-mz", procedimientos: {
      sala: { pasos: [{ tirar: "xp_mz_sala", ejes: { tipo: "entrada.tipo" }, guardar: "r" }] },
      tam: { pasos: [{ tirar: "xp_mz_tamano", ejes: { tipo: "entrada.tipo" }, guardar: "r" }] } } };
    const c = N.packs.combineData([data, trial]);
    const PROCS = /el procedimiento 'mz_(pasillo|sala|tras_puerta)' no existe/;
    equal(c.avisos.filter((a) => /xp_mz_/.test(a) && !PROCS.test(a)), [], "sin avisos en las tablas de mazmorra (rangos completos; solo nombran procedimientos)");
    const tables = Object.entries(c.tablas).filter(([id]) => id.startsWith("xp_mz_"));
    const TYPES = ["cloacas", "cripta", "cueva", "fortaleza", "mina", "torre"];
    const crossTables = tables.filter(([, t]) => t.tipo === "cruzada");
    equal([tables.length, crossTables.map(([id]) => id).sort(), crossTables.filter(([, t]) => JSON.stringify(Object.keys(t.cellsN).sort()) !== JSON.stringify(TYPES)).map(([id]) => id)],
      [7, ["xp_mz_entrada", "xp_mz_pasillo", "xp_mz_sala", "xp_mz_sala_contenido", "xp_mz_tamano", "xp_mz_tras_puerta"], []], "7 tablas (peligro, trampa y detalle son palabras; puertas y escaleras no tienen tabla; el pasillo usa el contenido de la sala); las que cambian según el tipo tienen una columna por tipo (sin «sin tipo»: las mazmorras de antes usan Fortaleza en ruinas)");
    equal(c.tablas.xp_mz_tipo.entradas.map((e) => e.datos.id).sort(), TYPES, "cada tipo de mazmorra es una columna de las tablas cruzadas");
    // Everything chained exists and passes the type; the measurements have their phrase; the rooms have a shape the plan can draw.
    const badOnes = [], texts = [];
    const entries = (t) => t.tipo === "cruzada" ? Object.values(t.cellsN).flatMap((cel) => cel.entradas) : t.entradas;
    for (const [id, t] of tables) for (const e of entries(t)) {
      texts.push(e.texto);
      for (const l of e.luego || []) {
        if (l.tirar && !c.tablas[l.tirar]) badOnes.push(id + " " + e.rango + ": falta " + l.tirar);
        if (l.tirar && c.tablas[l.tirar] && c.tablas[l.tirar].tipo === "cruzada" && !(l.ejes && l.ejes.tipo)) badOnes.push(id + " " + e.rango + ": " + l.tirar + " sin tipo");
        if (l.llamar && !/^mz_(pasillo|sala)$/.test(l.llamar) && !(/^xp_pal_/.test(l.llamar) && c.procedimientos[l.llamar])) badOnes.push(id + " " + e.rango + ": llama a " + l.llamar);
        if (l.llamar && /^mz_/.test(l.llamar) && !(l.con && l.con.tmz)) badOnes.push(id + " " + e.rango + ": no le pasa el tipo a " + l.llamar);
      }
      if (e.datos && e.datos.frase && !c.textos[e.datos.frase]) badOnes.push(id + ": falta la frase " + e.datos.frase);
    }
    const outline = (f) => JSON.stringify(N.dungeon.silhouette(f, 1));
    for (const e of entries(c.tablas.xp_mz_sala)) {
      if (outline(e.datos.forma) === outline("rectangular") && !/rectangular|cuadrad/.test(e.datos.forma)) badOnes.push("sala " + e.datos.forma + ": el plano no la dibuja");
      if (!e.datos.nombre || !e.datos.salidas || !e.datos.da) badOnes.push("sala " + e.texto + ": faltan datos");
    }
    equal(badOnes, [], "todo lo encadenado existe y pasa el tipo; cada medida tiene su frase; cada forma de sala se dibuja");
    equal([texts.filter((x) => /\?\s*$/.test(x)), texts.filter((x) => /\bda[ñn]o\b|salvaci[oó]n|puntos de golpe|\bPG\b/i.test(x))], [[], []], "los resultados afirman y no resuelven mecánicas (ni daño ni tiradas de salvación)");
    equal(N.dungeon.silhouette("irregular", 3).puntos.length, 14, "el plano dibuja la forma «irregular» como una cueva");
    const p = testGame(["exploracion"]);
    const rollDice = async (id, type, rolls) => { sequence(rolls); return (await new N.Engine(c, p, fakeUi([])).execute(id, { tipo: type })).lineas.map((l) => l.texto); };
    equal(await rollDice("tam", "cripta", [20]), ["Tamaño de la mazmorra (Cripta) · d20: 20 → Necrópolis (de 22 a 50 salas)"], "lo más grande de una cripta es una necrópolis");
    equal(await rollDice("tam", "cloacas", [20]), ["Tamaño de la mazmorra (Cloacas) · d20: 20 → Laberinto bajo la ciudad (de 45 a 80 salas)"], "lo más grande de las cloacas también tiene límite");
    equal(await rollDice("sala", "cloacas", [7]), ["Sala (Cloacas) · d20: 7 → Cisterna circular: (1d6 + 2) cuadrados de 3 m de diámetro; salidas: 1d6"], "cada tipo tiene sus salas (en las cloacas, cisternas)");
    // The plan says which dungeon it belongs to: the name of its entrance map and the place it is tied to (to read the type from the sheet).
    N.dungeon.createNew(p.datos, "Mina Vieja", "lugar-1");
    const vp = new N.Engine(c, p, fakeUi([])).planView();
    equal([vp.raiz, vp.lugar], ["Mina Vieja", "lugar-1"], "el plano dice el nombre y el lugar de su mazmorra");
    await testRedoDungeons();
    await testExplorationTravel(data);
    await testExplorationTavern(data);
  }

  // Redoing the dungeons of a game in progress (requested by the player, 2026-12-10): with the procedure and the entrance of the
  // Places generator, as the app does when the game is opened.
  async function testRedoDungeons() {
    const c = N.packs.combine(["basico", "palabras", "pnj", "exploracion"]);   // the entrance uses words from the other free packs
    const DG = N.dungeon, defL = c.estado.listas.lugares, gmz = defL.mapa.generador.mazmorras;
    U.randomSource = null;   // real dice
    equal(!!gmz.rehacer, true, "el generador de Lugares pide rehacer las mazmorras de las partidas en curso");
    const redo = async (p) => {
      const m = new N.Engine(c, p, fakeUi([]));
      return DG.redo(p, "lugares", defL, {
        execute: async (proc, ent) => (await m.execute(proc, ent)).resultado,
        draw: async (name, id, batch, terrain, fields) => {
          const plan = DG.createNew(p.datos, name, id);
          plan.generado = batch;
          m.fixedMap = plan;
          try { await m.execute(gmz.entrada, Object.assign({}, fields, { terreno: terrain })); } finally { m.fixedMap = null; }
        },
        newId: N.utils.newId,
      });
    };
    const freeOnes = ["basico", "palabras", "pnj", "exploracion"];
    const p = testGame(freeOnes), L = p.list("lugares");
    L.push({ id: "c1", nombre: "Bosque", notas: "", campos: { tipo: "casilla", terreno: "bosque" }, cerrado: false },
      { id: "v1", nombre: "Mina de Tarn", notas: "mía", campos: { tipo: "mazmorra", dentro: "c1", mz_tipo: "" }, cerrado: true, generado: "lote9" },
      { id: "s1", nombre: "Sala del trono", notas: "", campos: { tipo: "locacion", dentro: "v1" }, cerrado: false },
      { id: "o1", nombre: "Posada", notas: "", campos: { tipo: "locacion", dentro: "c1" }, cerrado: false });
    p.datos.conexiones = [{ id: "k1", a: { lista: "lugares", id: "s1" }, b: { lista: "lugares", id: "o1" }, fuerza: 1 },
      { id: "k2", a: { lista: "lugares", id: "c1" }, b: { lista: "lugares", id: "o1" }, fuerza: 1 }];
    const pv = DG.createNew(p.datos, "Mina de Tarn", "v1");
    DG.placeRoom(pv, { forma: "cuadrada", ancho: 2, salidas: 1 });
    DG.changeLevel(p.datos, pv, -1);
    DG.createNew(p.datos, "Mazmorra 1");   // a loose plan, without a sheet
    p.datos.diario.push({ id: "d1", tipo: "mecanico", texto: "Sala", mazmorra: { creados: [], pasos: { [pv.id]: 1 }, despues: { [pv.id]: 1 }, desde: {} } });
    const n = await redo(p);
    const LL = p.list("lugares"), newOne = LL[1], loose = LL[3];
    const TYPES = ["cloacas", "cripta", "cueva", "fortaleza", "mina", "torre"];
    equal([n, LL.length, LL[0].id, LL[2].id], [2, 4, "c1", "o1"], "se rehacen la mazmorra de la casilla y la del plano suelto; lo de adentro de la vieja se va y lo demás queda donde estaba");
    equal([newOne.campos.tipo, newOne.campos.dentro, newOne.cerrado, newOne.generado, TYPES.includes(newOne.campos.mz_tipo), newOne.nombre !== "Mina de Tarn", newOne.notas.startsWith("Mazmorra: ")],
      ["mazmorra", "c1", true, "lote9", true, true, true], "la nueva va en el mismo lugar de la lista, en la misma casilla, tachada como la vieja y del mismo lote, con tipo, nombre y notas nuevos");
    equal([loose.campos.tipo, loose.campos.dentro || "", TYPES.includes(loose.campos.mz_tipo)], ["mazmorra", "", true], "el plano suelto pasa a ser una mazmorra con ficha, al final de la lista");
    const plans = p.datos.mazmorras.mapas.filter((x) => !x.base);   // (the new entrance can be stairs that already go down a level)
    equal([plans.length, plans.map((x) => x.lugar), plans.every((x) => x.elementos.length + x.puertas.length + x.salidas.length > 0)],
      [2, [newOne.id, loose.id], true], "los planos viejos (con sus niveles) se borran y cada mazmorra nueva tiene el suyo, con la entrada dibujada");
    equal(p.datos.mazmorras.mapas.filter((x) => x.base).every((x) => plans.some((r) => r.id === x.base)), true, "no queda ningún nivel de los planos viejos");
    equal([p.datos.conexiones.map((x) => x.id), "mazmorra" in p.datos.diario.find((x) => x.id === "d1")], [["k2"], false], "se van las conexiones de lo borrado y el diario deja de nombrar los planos viejos");
    {   // The interior plan of a point of interest (part 3 of the settlement plans) is not a dungeon: it is kept.
      const p4 = testGame(freeOnes), L4 = p4.list("lugares"), ci = defL.mapa.asentamiento.interiores;
      L4.push({ id: "c1", nombre: "Bosque", notas: "", campos: { tipo: "casilla", terreno: "bosque" }, cerrado: false },
        { id: "v1", nombre: "Mina", notas: "", campos: { tipo: "mazmorra", dentro: "c1", mz_tipo: "" }, cerrado: false },
        { id: "o1", nombre: "Posada", notas: "", campos: { tipo: "locacion", dentro: "c1", loc_tipo: "posada" }, cerrado: false });
      DG.createNew(p4.datos, "Mina", "v1");
      let ri = null;
      for (let i = 0; i < 30 && !(ri && DG.levels(p4.datos, ri).length > 1); i++) { N.interior.remove(p4.datos, "o1"); ri = N.interior.generate(p4.datos, { nombre: "Posada", lugar: "o1", cfg: ci, tipo: "posada", tamano: "ciudad", w: 2, h: 2, front: 2 }).raiz; }
      const nFloors = DG.levels(p4.datos, ri).length;
      p4.datos.diario.push({ id: "d4", tipo: "jugada", mazmorra: { creados: [], pasos: {}, despues: { [ri.id]: 1 }, desde: {} } });
      await redo(p4);
      const r2 = N.interior.ofPlace(p4.datos, "o1");
      equal([r2 === ri, DG.levels(p4.datos, r2).length === nFloors, nFloors > 1, "mazmorra" in p4.datos.diario.find((x) => x.id === "d4"), p4.datos.mazmorras.mapas.filter((m) => !m.base && !m.interior).length],
        [true, true, true, true, 1], "rehacer las mazmorras no toca los planos interiores (ni sus pisos, ni sus entradas del diario)");
    }
    const p2 = testGame(freeOnes);
    p2.list("lugares").push({ id: "c1", nombre: "Bosque", notas: "", campos: { tipo: "casilla" }, cerrado: false });
    equal([await redo(p2), "mazmorras" in p2.datos, p2.list("lugares").length], [0, false, 1], "sin mazmorras no toca nada");
    // The copy from before the change: when the dungeons are redone it replaces that of an earlier change (requested by the player).
    const p3 = testGame(freeOnes), key = "narrador.respaldo." + p3.datos.id, nameFor = () => JSON.parse(N.storage.read(key)).nombre;
    p3.datos.nombre = "antes"; p3.saveBackup();
    p3.datos.nombre = "despues"; p3.saveBackup();
    const withoutOverwriting = nameFor();
    p3.saveBackup(true);
    equal([withoutOverwriting, nameFor()], ["antes", "despues"], "la copia de antes del cambio no se pisa, salvo al pedir reemplazarla");
    N.storage.drop(key);
  }

  // Weather of the day (season × zone according to the terrain) and unmarked settlement.
  async function testExplorationTravel(data) {
    section("Paquete Exploración (libre): clima y asentamiento sin marcar");
    const trial = { formato: 1, id: "zz-vj", procedimientos: {
      clima: { pasos: [{ fijar: "terreno", valor: "entrada.terreno" }, { tirar: "xp_clima", guardar: "r" }] },
      asent: { pasos: [{ tirar: "xp_asentamiento", guardar: "a" }, { sugerir: "lugares", nombre: "", notas: "{a.texto}.", campos: { tamano: "a.datos.tamano" } }] } } };
    const c = N.packs.combineData([data, trial]);
    equal(c.avisos.filter((a) => /xp_clima|xp_asentamiento/.test(a) && !/exp_asentamiento/.test(a)), [], "sin avisos en clima y asentamiento (cada celda cubre su dado)");
    const cl = c.tablas.xp_clima;
    equal([cl.dado, cl.ejes.map((e) => e.id), Object.keys(cl.cellsN).length], ["d20", ["estacion", "zona"], 16], "clima: d20, cuatro estaciones por cuatro zonas");
    const p = testGame(["exploracion"]);
    const zone = async (terrain) => { sequence([10]); const r = await new N.Engine(c, p, fakeUi([])).execute("clima", { terreno: terrain }); return r.lineas[0].texto.match(/\(([^)]*)\)/)[1]; };
    const terrains = ["pradera", "bosque", "colinas", "desierto", "artico", "montanas", "pantano", "costa", "mar", ""];
    const zones = [];
    for (const t of terrains) zones.push(await zone(t));
    equal(zones, ["Verano · Templada", "Verano · Templada", "Verano · Templada", "Verano · Seca", "Verano · Fría", "Verano · Fría", "Verano · Húmeda", "Verano · Húmeda", "Verano · Húmeda", "Verano · Templada"],
      "la zona sale del terreno (sin terreno, Templada) y, sin la opción, la estación es Verano");
    const as = c.tablas.xp_asentamiento;
    equal([as.dado, as.entradas.length, as.entradas.filter((e) => !["asentamiento", "aldea", "pueblo", "ciudad", "metropolis"].includes(e.datos.tamano) || e.nota).length], ["d10", 10, 0],
      "asentamiento sin marcar: d10, cada clase con su tamaño y sin nota (cómo es lo dan las palabras al presentarlo)");
    sequence([10]);
    const r = await new N.Engine(c, p, fakeUi([])).execute("asent", {});
    equal([r.sugerencias.length, r.sugerencias[0].campos.tamano, r.sugerencias[0].notas], [1, "pueblo", as.entradas[9].texto + "."], "el asentamiento se propone con su tamaño (así no se pregunta al presentarlo)");
  }

  // The tavern and rumor tables, alone (here the name is tested with a test
  // procedure that does the same as that of Exploration).
  async function testExplorationTavern(data) {
    section("Paquete Exploración (libre): nombre de taberna");
    const trial = { formato: 1, id: "zz-tb", procedimientos: { nombre: { pasos: [
      { tirar: "xp_taberna_primera", guardar: "a" }, { tirar: "xp_taberna_segunda", guardar: "b" }, { fijar: "g", valor: "b.datos.g" }, { fijar: "art", valor: "g == 'f' ? 'La ' : 'El '" },
      { devolver: "a.datos.modo == 'adj' ? art + b.texto + ' ' + (g == 'f' ? a.datos.f : a.datos.m) : (a.datos.modo == 'y' ? a.datos.pref + ' ' + (g == 'f' ? 'la ' : 'el ') + b.texto : (a.datos.modo == 'de' ? a.datos.pref + (g == 'f' ? ' de la ' : ' del ') + b.texto : art + b.texto + ' ' + a.datos.pref))" }] } } };
    const c = N.packs.combineData([data, trial]);
    equal(c.avisos.filter((a) => /\bxp_taberna/.test(a)), [], "sin avisos en el nombre de taberna (cada tabla cubre su dado)");
    const IDS = ["xp_taberna_primera", "xp_taberna_segunda"];
    equal(IDS.map((id) => c.tablas[id].dado), ["d20", "d20"], "el mismo dado que las tablas viejas");
    equal(Object.keys(c.tablas).filter((id) => /^xp_(taberna_(cuartos|rumores)|rumor_|interiores)/.test(id)), [], "sin tablas de habitaciones, rumores ni interiores: se usan dados o tablas que ya existían");
    equal([c.tablas.xp_taberna_primera.entradas.filter((e) => !["adj", "y", "de", "final"].includes(e.datos.modo) || (e.datos.modo == "adj" && !(e.datos.m && e.datos.f))).length,
      c.tablas.xp_taberna_segunda.entradas.filter((e) => !["m", "f"].includes(e.datos.g)).length], [0, 0], "cada primera parte con su modo y cada segunda con su género");
    equal(IDS.flatMap((id) => c.tablas[id].entradas.map((e) => e.texto)).filter((x) => /[?¿]/.test(x)), [], "sin preguntas: los resultados afirman");
    const p = testGame(["exploracion"]);
    const name = async (a, b) => { sequence([a, b]); return (await new N.Engine(c, p, fakeUi([])).execute("nombre", {})).resultado; };
    equal([await name(1, 7), await name(7, 7), await name(16, 7), await name(9, 7), await name(4, 2), await name(18, 19), await name(6, 13)],
      ["La Liebre Tuerta", "El Barquero y la Liebre", "La Guarida de la Liebre", "La Liebre sin Dueño", "El Rincón del Gallo", "El Tambor y el Lobo", "El Tejón Risueño"],
      "nombres de taberna en los cuatro modos: concuerdan el artículo, el adjetivo y «del» / «de la»");
  }

  // Creating, duplicating, editing and exporting packs from the app. It leaves the browser's storage as it was
  // (the app and these tests share the same origin).
  function testHelp() {
    section("Ayuda: guías, tutoriales y avisos que traen los paquetes");
    const P = N.packs;
    const base = {
      formato: 1, id: "zz-ay", estado: { listas: { cosas: { texto: "Cosas", ayuda: "Sobre las cosas" } } },
      procedimientos: { p: { pasos: [] } },
      interprete: { intenciones: [{ id: "i", procedimiento: "p", patrones: [] }], atajos: [{ texto: "Hacer", procedimiento: "p" }] },
      ayuda: {
        guia: { titulo: "G", secciones: [{ id: "s1", titulo: "S", texto: "t", tutorial: "t1" }] },
        tutoriales: { t1: { titulo: "T", pasos: [{ texto: "uno", donde: "atajo:Hacer", abrir: "cerrar" }, { texto: "dos", donde: "seccion:lista:cosas" }] } },
        sugerencias: [{ id: "s", cuando: { procedimiento: "p" }, texto: "x", tutorial: "t1" }, { id: "n", cuando: { evento: "partida-nueva" }, texto: "y", guia: "s1" }],
      },
    };
    const c = P.combineData([base]);
    equal([Object.keys(c.ayuda.guias), Object.keys(c.ayuda.tutoriales), c.ayuda.sugerencias.length, c.ayuda.tutoriales.t1.paquete, c.ayuda.sugerencias[0].paquete], [["zz-ay"], ["t1"], 2, "zz-ay", "zz-ay"], "combinar: la guía, los tutoriales y los avisos de cada paquete");
    equal(c.avisos.filter((a) => /Ayuda/.test(a)), [], "una ayuda bien armada no da avisos");
    equal(c.estado.listas.cosas.ayuda, "Sobre las cosas", "la ayuda («?») de una lista llega al contenido combinado");
    equal(Object.keys(P.combineData([Object.assign(U.clone(base), { ayuda: { guia: {} } })]).ayuda.guias), [], "una guía vacía no cuenta como guía");
    equal(P.combineData([{ formato: 1, id: "zz-sin" }]).ayuda, { guias: {}, tutoriales: {}, sugerencias: [] }, "un paquete sin ayuda no trae nada");

    const bad = U.clone(base);
    bad.ayuda.tutoriales.t1.pasos = [{ texto: "x", donde: "cielo" }, { texto: "y", donde: "atajo:Nada" }, { texto: "z", donde: "seccion:lista:fantasma", abrir: "mapa:fantasma" }, { donde: "css:" }, { texto: "w", abrir: "volar" }];
    bad.ayuda.tutoriales.vacio = { titulo: "sin pasos" };
    bad.ayuda.sugerencias = [{ texto: "a", cuando: {} }, { texto: "b", cuando: { procedimiento: "q" } }, { texto: "c", cuando: { evento: "nunca" } }, { texto: "d", cuando: { evento: "inicio" }, tutorial: "no" }, { cuando: { intencion: "i" } }, { texto: "e", cuando: { intencion: "zz" }, lista_vacia: "nada" }, { texto: "f", cuando: { evento: "partida-nueva" }, guia: "fantasma" }];
    bad.ayuda.guia.secciones[0].tutorial = "nope";
    const av = P.combineData([bad]).avisos.filter((a) => /Ayuda/.test(a));
    const hasAny = (re) => av.some((a) => re.test(a));
    equal([hasAny(/'cielo' no se entiende/), hasAny(/no hay un atajo llamado 'Nada'/), hasAny(/la lista 'fantasma' no existe/), hasAny(/paso 4: no tiene texto/), hasAny(/«donde» 'css:' no se entiende/), hasAny(/«abrir» 'volar' no se entiende/), hasAny(/'vacio': no tiene pasos/)],
      [true, true, true, true, true, true, true], "avisa de pasos de tutorial mal armados (donde, abrir, lista o atajo inexistente, sin texto, sin pasos)");
    equal([hasAny(/aviso 1: «cuando» tiene que decir/), hasAny(/el procedimiento 'q' no existe/), hasAny(/el evento 'nunca' no existe/), hasAny(/el tutorial 'no' no existe/), hasAny(/aviso 5: no tiene texto/), hasAny(/la intención 'zz' no existe/), hasAny(/la lista 'nada' no existe/), hasAny(/sección 1: el tutorial 'nope' no existe/), hasAny(/sección con id 'fantasma'/), hasAny(/'partida-nueva' no existe/)],
      [true, true, true, true, true, true, true, true, true, false], "avisa de avisos mal armados (cuando, procedimiento, intención, evento, lista, tutorial o sección de la guía inexistente, sin texto) y de una guía que ofrece un tutorial inexistente");

    // Events of one's own: a procedure with the `ayuda_evento` step creates an event that a tip can wait for.
    const own = U.clone(base);
    own.procedimientos.p.pasos = [{ si: "1 == 1", entonces: [{ ayuda_evento: "algo_raro" }] }];
    own.ayuda.sugerencias = [{ texto: "a", cuando: { evento: "algo_raro" } }, { texto: "b", cuando: { evento: "nunca" } }];
    const avp = P.combineData([own]).avisos.filter((a) => /Ayuda/.test(a));
    equal([avp.some((a) => /'algo_raro' no existe/.test(a)), avp.some((a) => /'nunca' no existe/.test(a))], [false, true], "un evento que pide un procedimiento (ayuda_evento) es válido para un aviso; uno que nadie pide, no");

    if (N.help) {
      const F = N.help.format;
      equal(F("**a** y `b`\n\nc <i>"), "<p><b>a</b> y <code>b</code></p><p>c &lt;i&gt;</p>", "texto de ayuda: negrita, código y párrafos; el HTML se escapa");
      equal([F(""), F(undefined), F("a\nb")], ["", "", "<p>a<br>b</p>"], "texto de ayuda: vacío y salto de línea");
    } else skip("formato del texto de ayuda (js/ayuda.js no está cargado)");
  }

  // The welcome of the empty journal: the texts, and that each question is rolled on a click, without the app asking for anything else.
  async function testWelcome() {
    section("Bienvenida del diario vacío");
    equal(N.Game.createNew("Prueba", ["basico"]).datos.diario, [], "una partida nueva arranca con el diario vacío");
    const b = N.help.welcome, h = N.help.welcomeHtml(true), without = N.help.welcomeHtml(false);
    equal([h.includes(b.texto), h.includes(b.invites), (h.match(/data-welcome="\d"/g) || []).length], [true, true, 3], "muestra la presentación y las tres preguntas");
    equal([without.includes(b.texto), without.includes("data-welcome")], [true, false], "sin paquetes activos, la presentación sola (no habría con qué responder)");
    const ids = N.packs.defaultOrder(), c = N.packs.combine(ids), p = testGame(ids);
    const exits = [];
    for (const t of b.preguntas) {
      const it = N.interpreter.interpret(t, c, p), def = N.interpreter.intents(c).find((i) => i.id === it.intencion) || {};
      const missing = Object.entries(def.parametros || {}).filter(([k, d]) => d.eje && d.preguntar && !it.parametros[k]).map(([k]) => k);
      let asked = false;
      const ui = { question: async () => { asked = true; return null; } };
      sequence([20, 60, 20, 60, 20, 60]);
      const r = await new N.Engine(c, p, ui).execute(N.interpreter.procedure(def, it.parametros), it.parametros);
      exits.push([it.intencion, missing, asked, r.lineas.length > 0]);
    }
    equal(exits.map((s) => s.slice(1)), b.preguntas.map(() => [[], false, true]), "cada pregunta se tira directo: " + exits.map((s) => s[0]).join(", "));

    // The tips do not cover the questions: with a fake question that takes up the whole page (the styles are not loaded here), and then without it.
    const before = N.app, prefs = {}, covers = document.createElement("div");
    const notices = () => Array.from(document.querySelectorAll("#help-layer .help-notice .help-title")).map((x) => x.textContent);
    const clean = () => { const layer = document.getElementById("help-layer"); if (layer) layer.remove(); };
    covers.innerHTML = '<button type="button" data-welcome="0" style="position:fixed;top:-100000px;left:0;width:100vw;height:200000px;opacity:0"></button>';
    N.app = { prefs, content: c, partida: p, savePreferences() {} };
    const measure = window.matchMedia;
    let phone = false;
    window.matchMedia = () => ({ matches: phone });   // so it makes no difference on which screen the tests are run
    try {
      clean();
      document.body.appendChild(covers);
      N.help.onStart();
      N.help.event("partida-nueva");
      equal([notices(), Object.keys(prefs.ayuda.vistos)], [[], []], "si taparían las preguntas, «Tutorial disponible» y «Partida nueva» no salen (ni cuentan como vistos)");
      covers.remove();
      N.help.event("jugada", {});
      equal(notices(), ["Tutorial disponible"], "después de la primera tirada sale «Tutorial disponible»");
      N.help.event("jugada", {});
      N.help.event("jugada", {});
      equal(notices(), ["Tutorial disponible", "Partida nueva"], "el otro sale en la tirada siguiente, y ninguno se repite");
      clean();
      N.app = { prefs: {}, content: c, partida: p, savePreferences() {} };
      N.help.onStart();
      equal(notices(), ["Tutorial disponible"], "si no tapa las preguntas, sale al abrir, como siempre");
      phone = true;
      N.help.event("partida-nueva");
      equal(notices(), ["Partida nueva"], "en celular hay un aviso a la vez: el nuevo reemplaza al anterior");
      document.querySelector("#help-layer .help-notice").remove();
      N.help.event("jugada", {});
      equal(notices(), ["Tutorial disponible"], "y el que recién había salido vuelve en la tirada siguiente");
    } finally { window.matchMedia = measure; covers.remove(); clean(); if (before === undefined) delete N.app; else N.app = before; }
  }

  async function testEditor() {
    section("Editor de paquetes: guardado, duplicado, restauración y exportación");
    const P = N.packs;
    const KEYS = ["narrador.paquetes.importados", "narrador.paquetes.editados"];
    const rawText = KEYS.map((k) => localStorage.getItem(k));
    const original = P.available.get("prueba-generica");
    const ids = ["zz-prueba-nuevo", "zz-prueba-copia"];
    try {
      equal(["mis-tablas", "a1", "Mis Tablas", "x y", "", "-a"].map(P.validId), [true, true, false, false, false, false], "ids de paquete válidos");

      const fresh = P.createNew("zz-prueba-nuevo", "Prueba nuevo");
      equal([fresh.id, fresh.nombre, P.available.get("zz-prueba-nuevo").origen], ["zz-prueba-nuevo", "Prueba nuevo", "importado"], "paquete nuevo: queda registrado como propio");
      let failure = null;
      try { P.createNew("zz-prueba-nuevo", "otra vez"); } catch (e) { failure = e.message; }
      equal(Boolean(failure), true, "no se puede crear otro con el mismo id");
      failure = null;
      try { P.createNew("Con Espacios", "x"); } catch (e) { failure = e.message; }
      equal(Boolean(failure), true, "no se acepta un id con mayúsculas ni espacios");

      const edited = U.clone(fresh);
      edited.tablas = { t: { nombre: "T", tipo: "simple", dado: "d6", entradas: [{ rango: "1-6", texto: "x" }] } };
      P.saveEdit(edited);
      equal(Object.keys(P.available.get("zz-prueba-nuevo").datos.tablas), ["t"], "guardar un paquete propio actualiza el registro");
      equal(Object.keys(JSON.parse(localStorage.getItem(KEYS[0]))).includes("zz-prueba-nuevo"), true, "…y lo escribe en el navegador");
      const text = P.exportGame("zz-prueba-nuevo");
      equal([text.startsWith("Narrador.paquete("), JSON.stringify(P.unwrap(text)) === JSON.stringify(P.available.get("zz-prueba-nuevo").datos)], [true, true], "exportar da un .js que se vuelve a leer igual");

      const copy = P.duplicate("prueba-generica", "zz-prueba-copia", "Mi copia");
      equal([copy.id, copy.nombre, JSON.stringify(copy.tablas) === JSON.stringify(original.datos.tablas), P.available.get("prueba-generica").datos === original.datos], ["zz-prueba-copia", "Mi copia", true, true], "duplicar: copia las tablas y no toca al original");
      const avRequires = (list) => P.combineData(list).avisos.filter((a) => /requiere/.test(a)).length;
      equal([copy.reemplaza, avRequires([{ formato: 1, id: "zz-x", requiere: ["prueba-generica"] }]), avRequires([{ formato: 1, id: "zz-x", requiere: ["prueba-generica"] }, copy])], ["prueba-generica", 1, 0], "una copia cumple el «requiere» del paquete que reemplaza");
      failure = null;
      try { P.duplicate("prueba-generica", "zz-prueba-copia"); } catch (e) { failure = e.message; }
      equal(Boolean(failure), true, "no se puede duplicar sobre un id que ya existe");

      // Editing a pack that comes with the app: it is left as your own version and can be restored.
      const change = U.clone(original.datos);
      change.nombre = "Prueba editada";
      P.saveEdit(change);
      let reg = P.available.get("prueba-generica");
      equal([reg.edited, reg.origen, reg.datos.nombre, reg.original.nombre], [true, "app", "Prueba editada", "Prueba"], "editar un paquete de la app: versión propia, el original queda guardado aparte");
      equal(Boolean(JSON.parse(localStorage.getItem(KEYS[1]))["prueba-generica"]), true, "…y se escribe en las ediciones del navegador");
      P.available.set("prueba-generica", { datos: original.datos, origen: "app" }); // as when the page is reloaded
      P.readEdited();
      reg = P.available.get("prueba-generica");
      equal([reg.edited, reg.datos.nombre], [true, "Prueba editada"], "al recargar, la versión propia vuelve a tapar al original");
      P.restore("prueba-generica");
      reg = P.available.get("prueba-generica");
      equal([reg.edited, reg.datos.nombre, Boolean((JSON.parse(localStorage.getItem(KEYS[1])) || {})["prueba-generica"])], [undefined, "Prueba", false], "restaurar: vuelve el original y se borra la versión propia");

      // Checking a pack without registering it.
      const bad = { formato: 1, id: "zz-malo", tablas: { t: { tipo: "simple", dado: "d6", lista: ["a", "b", "c", "d", "e"] } }, procedimientos: { p: { pasos: [{ tirar: "no_existe" }, { si: "1 +", entonces: [] }] } } };
      const av = P.combineData([bad]).avisos;
      equal([av.some((a) => /no hay resultado para 6/.test(a)), av.some((a) => /no_existe/.test(a)), av.some((a) => /1 \+/.test(a) || /Procedimiento 'p'/.test(a))], [true, true, true], "combinarDatos avisa de huecos, tablas inexistentes y expresiones mal escritas");

      // Pasting rows into a table.
      const f = N.editor.rowsFromText;
      equal(f("1-3 | Nada\n4: Algo\n\nOtra", 1, false), [{ rango: "1-3", texto: "Nada" }, { rango: "4", texto: "Algo" }, { rango: "5", texto: "Otra" }], "pegar filas: rangos escritos y numeración a continuación");
      equal(f("Uno\nDos", 7, false), [{ rango: "7", texto: "Uno" }, { rango: "8", texto: "Dos" }], "pegar filas: sin número se sigue desde donde se pide");
      const pa = N.editor.assistedPattern;
      equal([pa("empieza", "Hablo, Charlo"), pa("contiene", "Ñandú, a.b"), pa("empieza", " , ")], ["^(hablo|charlo)\\b", "\\b(nandu|a\\.b)\\b", null], "asistente de patrones: empieza con / contiene, sin tildes y con signos escapados");
      equal(f("Uno\nDos", 1, true), [{ texto: "Uno", peso: 1 }, { texto: "Dos", peso: 1 }], "pegar filas en una tabla por pesos");
    } catch (e) {
      equal("error: " + e.message, "sin errores", "el editor de paquetes no falló");
    } finally {
      KEYS.forEach((k, i) => { if (rawText[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, rawText[i]); });
      for (const id of ids) P.available.delete(id);
      P.available.set("prueba-generica", original);
    }
  }

  // Free pack «NPC».
  async function testFreeNpc() {
    section("Paquete PNJ (libre): palabras propias");
    const c = N.packs.combineData(["basico", "pnj", "exploracion"].map((id) => N.packs.available.get(id).datos));
    equal(c.avisos.filter((a) => /pn_/.test(a)), [], "sin avisos en las tablas del paquete PNJ");
    const IDS = ["pn_silabas", "pn_apariencia"];
    equal(IDS.map((id) => [c.tablas[id].dado, c.tablas[id].entradas.length]), IDS.map(() => ["d100", 100]), "d100 con cien palabras cada una ");
    equal(c.tablas.pn_silabas.entradas.filter((e) => e.texto.length > 4 || /\s/.test(e.texto)).map((e) => e.texto), [], "sílabas de 1 a 4 letras, sin espacios");
    const all = IDS.flatMap((id) => c.tablas[id].entradas.map((e) => e.texto));
    equal(all.filter((x) => /[?¿.:;]/.test(x) || x.split(" ").length > 4), [], "palabras que inspiran: sin preguntas ni frases");
    equal(c.tablas.pn_apariencia.palabras, true, "apariencia son palabras para interpretar");
    const ap = c.tablas.pn_apariencia.entradas;
    sequence([1, 100]);
    const r = await new N.Engine(c, testGame(["pnj", "exploracion"]), fakeUi([])).execute("pn_apariencia", {});
    equal(r.lineas.map((l) => l.texto).pop(), ap[0].texto + " / " + ap[99].texto, "pedir Apariencia de una persona por su nombre tira dos palabras y las junta");
    sequence([5, 5, 7]);
    const r2 = await new N.Engine(c, testGame(["pnj", "exploracion"]), fakeUi([])).execute("pn_apariencia", {});
    equal(r2.lineas.map((l) => l.texto).pop(), ap[4].texto + " / " + ap[6].texto, "la segunda palabra no repite la primera (se vuelve a tirar)");
  }

  // Free pack «Words by topic» and the words for characters of the NPC pack (section 10).
  async function testFreeWords() {
    section("Paquete Palabras por tema (libre) y palabras de personajes");
    const ids = ["basico", "pnj", "palabras"];
    const c = N.packs.combine(ids);
    equal(c.avisos, [], "sin avisos (tablas completas, referencias válidas)");
    const ownOnes = Object.values(c.tablas).filter((t) => /^(pt|pn)_/.test(t.id) && t.id !== "pn_silabas" && t.id !== "pn_apariencia" && t.grupo !== "PNJ · Conversación");
    const fullOnes = ownOnes.filter((t) => !t.vacia), emptyOnes = ownOnes.filter((t) => t.vacia);
    equal([fullOnes.map((t) => t.id).sort(), emptyOnes.length],
      [["pn_identidad", "pn_motivaciones", "pn_personalidad", "pt_ciudades", "pt_giros", "pt_lugares", "pt_mazmorras", "pt_objetos", "pt_poderes", "pt_tono", "pt_trampas"], 31],
      "11 tablas tienen palabras; las otras 31 están vacías");
    equal(fullOnes.filter((t) => t.dado !== "d100" || t.entradas.length !== 100 || new Set(t.entradas.map((e) => e.texto)).size !== 100 || !t.procedimiento || !(t.temas || []).length).map((t) => t.id), [],
      "d100 con cien palabras distintas, dos por tirada, y temas que las eligen en una pregunta abierta");
    equal(fullOnes.flatMap((t) => t.entradas.map((e) => e.texto)).filter((x) => /[?¿.:;]/.test(x) || x.split(" ").length > 4), [], "palabras que inspiran: sin preguntas ni frases");
    equal(emptyOnes.filter((t) => !/ \(vacía\)$/.test(t.nombre) || t.temas || t.entradas.length !== 1).map((t) => t.id), [], "las vacías dicen «(vacía)», avisan que no tienen palabras y ninguna pregunta las elige sola");
    const menus = c.interprete.atajos.filter((a) => a.intencion === "elemento").map((a) => a.solo_grupo);
    equal(ownOnes.filter((t) => !menus.includes(t.grupo)).map((t) => t.id), [], "cada tabla está en un menú (los de Palabras por tema y «Palabras de personajes» del PNJ)");

    const p = testGame(ids), m = new N.Engine(c, p, fakeUi([]));
    const ci = c.tablas.pt_ciudades.entradas;
    sequence([3, 3, 8]);
    equal((await m.execute("pt_pedido", { tabla: "pt_ciudades" })).lineas.map((l) => l.texto).pop(), ci[2].texto + " / " + ci[7].texto, "la tabla elegida en la etiqueta: dos palabras, la segunda sin repetir");
    equal((await m.execute("pt_pedido", { tabla: "pt_olores" })).lineas.map((l) => l.texto), ["Esta tabla todavía no tiene palabras: si te hace falta, se escribe."], "una vacía avisa que todavía no tiene palabras, sin tirar nada");
    equal((await m.execute("pn_rasgos", {})).lineas.map((l) => l.texto), ["Esta tabla todavía no tiene palabras: si te hace falta, se escribe."], "también las vacías de personajes");
    equal((await m.execute("pt_pedido", {})).lineas.map((l) => l.tipo), ["ayuda"], "sin tabla elegida: avisa que se elige en la etiqueta");

    const cases = [
      ["¿Cómo es la ciudad?", "pt_ciudades"], ["¿Qué tono tiene la aventura?", "pt_tono"], ["¿Cómo es la trampa?", "pt_trampas"],
      ["¿Qué quiere el guardia?", "pn_motivaciones"], ["¿A qué se dedica el viejo?", "pn_identidad"], ["¿Cómo es su personalidad?", "pn_personalidad"],
      ["¿Cómo es la cripta?", "pt_mazmorras"], ["¿Qué poderes tiene?", "pt_poderes"],
    ];
    for (const [text, table] of cases) {
      const it = N.interpreter.interpret(text, c, p);
      equal([it.intencion, it.parametros.tabla], ["elemento", table], "«" + text + "»");
    }
    // If two tables tie on the topic, that of the pack with the higher priority wins (the one that loads later).
    const zz = (id) => ({ formato: 1, id, tablas: { [id + "_t"]: { nombre: "T", tipo: "simple", dado: "d2", lista: ["x", "y"], temas: ["^(?:que|como)\\b.*?\\b(zorgos?)\\b"] } } });
    const ce = N.packs.combineData([zz("zz1"), zz("zz2")]);
    equal(N.interpreter.tablesByTopics("¿Cómo es el zorgo?", ce), ["zz2_t", "zz1_t"], "empate de temas: primero la del paquete que carga después");

    // Buttons on the sheet of each NPC (NPC adds `acciones` to Basic's list, which keeps its own).
    const acc = c.estado.listas.pnjs.acciones;
    const look = (type) => acc.filter((a) => N.expressions.evaluate(a.si, { el: { campos: type ? { tipo: type } : {} } })).map((a) => a.texto);
    equal([look(), look("persona"), look("faccion"), look("criatura"), c.estado.listas.pnjs.texto], [["A qué se dedica", "Qué quiere", "Personalidad"], ["A qué se dedica", "Qué quiere", "Personalidad"], [], [], "PNJs y facciones"],
      "la ficha de un PNJ (no la de una facción ni la de una criatura) tiene un botón por tabla de personajes");
    const addedOnes = N.packs.combineData([{ formato: 1, id: "zz1", estado: { listas: { cosas: { texto: "Cosas", acciones: [{ texto: "A", procedimiento: "p" }] } } }, procedimientos: { p: { pasos: [] } } },
      { formato: 1, id: "zz2", estado: { listas: { cosas: { acciones: [{ texto: "B", procedimiento: "p" }] } } } }]);
    equal([addedOnes.estado.listas.cosas.acciones.map((a) => a.texto + "@" + a.paquete), addedOnes.estado.listas.cosas.texto], [["A@zz1", "B@zz2"], "Cosas"], "dos paquetes suman botones a la ficha de la misma lista");
    const npc = { id: "x1", nombre: "Brenna", campos: {} };
    p.datos.listas = p.datos.listas || {};
    sequence([1, 100]);
    const rm = await m.execute("pn_motivaciones", { pnj: "Brenna", pnj_id: npc.id });
    const mo = c.tablas.pn_motivaciones.entradas;
    equal(rm.lineas.map((l) => l.texto).pop(), mo[0].texto + " / " + mo[99].texto, "el botón «Qué quiere» tira dos palabras de Motivaciones");
  }

  // Create an NPC and Conversation of the NPC pack.
  async function testFreeConversation() {
    section("Paquete PNJ: crear un PNJ y conversación");
    const ids = ["basico", "pnj", "palabras"];
    const c = N.packs.combine(ids);
    equal(c.avisos, [], "sin avisos");
    const T = c.tablas;
    equal([T.pn_animo.ejes[0].valores.map((v) => v.id), T.pn_animo.resultados.length, !!T.pn_actitud, T.pn_planteo.dado, new Set(T.pn_planteo.entradas.map((e) => e.texto)).size, T.pn_tema.entradas.length, new Set(T.pn_tema.entradas.map((e) => e.texto)).size],
      [["aliado", "amistoso", "neutral", "desconfiado", "enemigo"], 9, false, "d100", 100, 100, 100], "5 relaciones, 9 ánimos, sin tabla de actitud, 100 palabras de qué trae a la charla y 100 temas distintos");
    const p0 = testGame(ids), m0 = new N.Engine(c, p0, fakeUi([]));
    const rollsIt = (t, axes, n) => { sequence([n]); return m0.rollTable(t, axes).entrada.id; };
    equal([rollsIt("pn_animo", { relacion: "enemigo" }, 1), rollsIt("pn_animo", { relacion: "enemigo" }, 95), rollsIt("pn_animo", { relacion: "enemigo" }, 96), rollsIt("pn_animo", { relacion: "neutral" }, 50), rollsIt("pn_animo", { relacion: "aliado" }, 100), rollsIt("pn_animo", { relacion: "aliado" }, 6), rollsIt("pn_animo", { relacion: "aliado" }, 13)],
      ["cortante", "indiferente", "amable", "indiferente", "entusiasta", "indiferente", "amable"], "ánimo según la relación: los bordes de las columnas");
    {
      // How many times each side comes up according to the relationship (revised 2026-12-10: fewer «odd» results).
      const side = (rel) => { const c = { neg: 0, ind: 0, pos: 0 }; for (let n = 1; n <= 100; n++) { const i = T.pn_animo.resultados.findIndex((r) => r.id === rollsIt("pn_animo", { relacion: rel }, n)); c[i < 4 ? "neg" : i === 4 ? "ind" : "pos"]++; } return [c.neg, c.ind, c.pos]; };
      equal(["aliado", "amistoso", "neutral", "desconfiado", "enemigo"].map(side), [[5, 7, 88], [12, 15, 73], [34, 32, 34], [73, 15, 12], [88, 7, 5]], "negativo / indiferente / positivo por relación: un aliado sale negativo o indiferente el 12 %, un enemigo positivo el 5 %");
    }
    const dice = (t) => { const a = Math.min(12, t - 1); return [a, t - a]; };
    const acc = (total, bias) => { sequence(dice(total)); return m0.rollTable("pn_conv_accion", { sesgo: String(bias) }).entrada.id; };
    // 1 against you, 2 a trick, 3 a condition, 4 a deal, 5 knows something about you, 6 lets something slip, 7 interruption, 8 asks you for help, 9 gives you something, 10 reveals, 11 takes a risk for you.
    const ESP = [[2, "1"], [5, "1"], [6, "2"], [7, "2"], [8, "3"], [9, "3"], [10, "4"], [11, "4"], [12, "5"], [13, "6"], [14, "7"], [15, "8"], [16, "8"], [17, "9"], [18, "9"], [19, "10"], [20, "10"], [21, "11"], [24, "11"]];
    equal(ESP.map(([t]) => acc(t, 0)), ESP.map(([, id]) => id), "acción del PNJ sin sesgo: los bordes de cada resultado (2d12)");
    equal([acc(13, 3), acc(13, -3), acc(24, 6), acc(2, -6), acc(13, 6), acc(13, -6)], ["8", "4", "11", "1", "10", "2"], "el sesgo se suma: positivo hacia lo bueno (los altos), negativo hacia lo malo");

    const p = testGame(ids), m = new N.Engine(c, p, fakeUi([]));
    p.saveBackup = () => true;
    const ana = p.add("pjs", { nombre: "Ana" });
    p.add("pnjs", { nombre: "Brakk", campos: { relaciones: { [ana.id]: "enemigo" } } });
    p.add("pnjs", { nombre: "Lucía", campos: { relaciones: { [ana.id]: "aliado" } } });
    // Orsa still has the old relationship («hostil», field from before): it is converted when the game is opened.
    p.add("pnjs", { nombre: "Orsa", campos: { relacion: "hostil" } });
    equal(p.convertRelations(c).changedOnes, 1, "la relación vieja de Orsa pasa a Relaciones al abrir la partida");
    const tx = (r) => r.lineas.map((l) => l.texto);
    const topic = (n) => T.pn_tema.entradas[n - 1].texto.toLowerCase();
    // Brakk (enemy, −2): mood 89 → Indifferent (0), what they bring 5, topic 44 (doubles), d10 5, 2d12 = 13 → adjusted 11.
    sequence([89, 5, 44, 5, ...dice(13)]);
    let r = await m.execute("pn_conversacion", { texto: "Hablo con Brakk", pnj: "Brakk" });
    let l = tx(r);
    equal([l.some((x) => x === "Brakk está indiferente. Trae a la charla «" + T.pn_planteo.entradas[4].texto.toLowerCase() + "» y quiere hablar de «" + topic(44) + "»." && x.endsWith("» y quiere hablar de «" + topic(44) + "».")),
      l.some((x) => /^Doble en el tema \(44\): además de hablar, hace algo\. Sesgo -2 \(ánimo indiferente, relación enemigo\)\. Te propone un trato/.test(x))],
      [true, true], "conversación: ánimo, qué trae y tema; con doble en el tema, la acción con el sesgo de ánimo + relación");
    sequence([89, 5, 45, 5]);
    equal(tx(await m.execute("pn_conversacion", { pnj: "Brakk" })).some((x) => /Doble/.test(x)), false, "sin doble en el tema no hay acción");
    // Lucía (ally, +2), mood 100 → Enthusiastic (+4): bias +6; topic 100 counts as doubles; 2d12 = 2 → adjusted 8.
    sequence([100, 5, 100, 5, ...dice(2)]);
    l = tx(await m.execute("pn_conversacion", { pnj: "Lucía" }));
    equal(l.some((x) => /^Doble en el tema \(100\).*Sesgo \+6.*Pone una condición/.test(x)), true, "el 100 cuenta como doble; el sesgo se suma y se limita a ±6");
    // Doubles on the mood do not count.
    sequence([55, 5, 46, 5]);
    equal(tx(await m.execute("pn_conversacion", { pnj: "Lucía" })).some((x) => /Doble/.test(x)), false, "un doble en el ánimo no cuenta: solo el del tema");
    // 1 out of 10, the topic has to do with something in the game (d10 = 1, d3 = 1: an NPC, who is not the one talking).
    sequence([50, 1, 46, 1, 1, 1]);
    l = tx(await m.execute("pn_conversacion", { pnj: "Lucía" }));
    equal(l.some((x) => /^El tema tiene que ver con (Brakk|Orsa)\.$/.test(x)), true, "1 de cada 10, el tema tiene que ver con otro PNJ, un lugar o un hilo de la partida");
    // An old relationship (Orsa: hostil), already converted, counts as Enemy.
    sequence([1, 1, 46, 5]);
    l = tx(await m.execute("pn_conversacion", { pnj: "Orsa" }));
    equal(l.some((x) => x.startsWith("Orsa está cortante.")), true, "una relación vieja (hostil) se toma como Enemigo");
    equal(l.some((x) => /^Relación de Orsa con/.test(x)), false, "con un solo PJ no aclara con quién");
    sequence([50, 1, 46, 5]);
    r = await m.execute("pn_conversacion", { pnj: "Fulgencio" });
    equal([r.sugerencias.map((x) => x.lista + ":" + x.nombre), r.lineas.some((x) => /no está en la lista de PNJs/.test(x.texto))], [["pnjs:Fulgencio"], true], "un PNJ sin anotar: relación neutral y se propone anotarlo");
    // With two PCs: the one named with %; otherwise, it asks which one it is talking to.
    const beto = p.add("pjs", { nombre: "Beto" });
    p.edit("pnjs", p.find("pnjs", "Lucía").id, { campos: { relaciones: { [ana.id]: "aliado", [beto.id]: "enemigo" } } });
    sequence([1, 1, 46, 5]);
    l = tx(await m.execute("pn_conversacion", { pnj: "Lucía", pj: "Beto" }));
    equal([l.some((x) => x.startsWith("Lucía está cortante.")), l.includes("Relación de Lucía con Beto: enemigo.")], [true, true], "con dos PJs, el nombrado con % decide la relación");
    const m2 = new N.Engine(c, p, fakeUi([ana.id]));
    sequence([100, 1, 46, 5]);
    l = tx(await m2.execute("pn_conversacion", { pnj: "Lucía" }));
    equal([l.some((x) => x.startsWith("Lucía está entusiasta.")), l.includes("Relación de Lucía con Ana: aliado.")], [true, true], "con dos PJs y ninguno nombrado, pregunta con cuál habla");
    equal(N.interpreter.interpret("Hablo con @Lucía y %Beto", c, p).parametros.pj, "Beto", "la Conversación toma el PJ nombrado con %");

    // «Relationship with the PC», «Friends / allies» and «Enemies» go to Relationships when the game is opened, with a copy.
    const pv = testGame(ids);
    let copies = 0;
    pv.saveBackup = () => { copies++; return true; };
    const x1 = pv.add("pjs", { nombre: "X" }), x2 = pv.add("pjs", { nombre: "Y" });
    const g = pv.add("pnjs", { nombre: "G", campos: {} });
    for (const [n, rel] of [["A", "amado"], ["B", "pacifico"], ["C", "neutral"], ["D", "hostil"], ["E", "odiado"], ["F", "desconfiado"]]) pv.add("pnjs", { nombre: n, campos: { relacion: rel } });
    pv.edit("pnjs", pv.find("pnjs", "B").id, { campos: { relacion: "pacifico", aliados: [x1.id, g.id], enemigos: [] } });
    pv.edit("pjs", x2.id, { campos: { enemigos: [g.id], lugar: "" } });
    const conv = pv.convertRelations(c);
    const rels = (l, n) => JSON.stringify(pv.find(l, n).campos.relaciones || {});
    equal([conv.changedOnes, copies, ["A", "B", "C", "D", "E", "F", "G"].map((n) => rels("pnjs", n)), rels("pjs", "Y")],
      [7, 1, [{ [x1.id]: "aliado", [x2.id]: "aliado" }, { [x1.id]: "aliado", [x2.id]: "amistoso", [g.id]: "aliado" }, {}, { [x1.id]: "enemigo", [x2.id]: "enemigo" }, { [x1.id]: "enemigo", [x2.id]: "enemigo" },
        { [x1.id]: "desconfiado", [x2.id]: "desconfiado" }, {}].map((o) => JSON.stringify(o)), JSON.stringify({ [g.id]: "enemigo" })],
      "la relación con el PJ vale para cada PJ (Amado → Aliado, Pacífico → Amistoso, Hostil y Odiado → Enemigo); un tilde en Aliados la pisa; Neutral no se guarda; una sola copia");
    equal([["relacion", "aliados", "enemigos"].some((k) => pv.list("pnjs").concat(pv.list("pjs")).some((e) => k in e.campos)), pv.find("pjs", "Y").campos.lugar], [false, ""], "los campos viejos se borran y lo demás queda");
    equal(pv.convertRelations(c).changedOnes, 0, "la segunda vez no hay nada que convertir");
    {
      const L = c.estado.listas;
      equal([["relacion", "aliados", "enemigos"].filter((k) => L.pnjs.campos[k] || L.pjs.campos[k]), L.pnjs.campos.relaciones.niveles.map((x) => x.id), L.pnjs.campos.relaciones.panel_con, L.pjs.campos.relaciones.listas],
        [[], ["aliado", "amistoso", "neutral", "desconfiado", "enemigo"], "pjs", ["pjs", "pnjs"]], "PJs y PNJs tienen un solo campo Relaciones, con 5 niveles; los campos viejos no están");
      const cx = N.connections.derivedOnes(pv, c).map((x) => pv.list(x.a.lista).find((e) => e.id === x.a.id).nombre + ">" + pv.list(x.b.lista).find((e) => e.id === x.b.id).nombre + ":" + x.tipo + ":" + x.fuerza);
      equal([cx.includes("B>G:aliado:3"), cx.includes("B>Y:amigo:2"), cx.includes("F>X:desconfiado:2"), cx.includes("Y>G:enemigo:3"), cx.some((x) => x.startsWith("C>"))], [true, true, true, true, false], "las relaciones son conexiones según su nivel; Neutral no conecta");
    }

    // Create an NPC: appearance, identity, personality, motivations (two of each) and suggested name (A + Ur).
    sequence([1, 2, 1, 2, 1, 2, 1, 2, 1, 10]);
    r = await m.execute("pn_crear_pnj", {});
    const w = (t, i) => T[t].entradas[i].texto.toLowerCase();
    equal([r.sugerencias[0].nombre, r.sugerencias[0].notas], ["Aur", "Aspecto: " + w("pn_apariencia", 0) + " / " + w("pn_apariencia", 1) + ". A qué se dedica: " + w("pn_identidad", 0) + " / " + w("pn_identidad", 1) +
      ". Personalidad: " + w("pn_personalidad", 0) + " / " + w("pn_personalidad", 1) + ". Qué quiere: " + w("pn_motivaciones", 0) + " / " + w("pn_motivaciones", 1) + "."], "Crear un PNJ: dos palabras de cada tabla y un nombre sugerido");
    equal(r.lineas.some((x) => /poder/i.test(x.texto)), false, "sin nivel de poder");
    const it = (t) => { const x = N.interpreter.interpret(t, c, p); return x.intencion + ":" + (x.parametros.pnj || ""); };
    equal([it("Hablo con @Brakk"), it("¿Qué me dice @Lucía?"), it("Genera un PNJ")], ["conversacion:Brakk", "conversacion:Lucía", "generar_pnj:"], "frases de conversación y de crear un PNJ");
    equal([c.interprete.intenciones.find((x) => x.id === "conversacion").procedimiento, c.interprete.intenciones.some((x) => x.id === "conversacion_accion")], ["pn_conversacion", false], "una sola Conversación (la que tenía acción)");
  }

  async function testExploration() {
    section("Paquetes de Exploración");
    // Since 2026-12-10 what belonged to My tables is in Exploration (and the encounter in Basic, Create an NPC in NPC).
    const ids = ["basico", "pnj", "palabras", "exploracion"];
    const c = N.packs.combine(ids);
    equal(c.avisos, [], "sin avisos (rangos completos, referencias válidas)");

    // Each number from 1 to the maximum of the die falls in exactly one entry, in each table and in each column.
    const coverage = (entries, max, name, problems) => {
      const tally = new Array(max + 1).fill(0);
      for (const e of entries) for (let n = e.rango[0]; n <= e.rango[1]; n++) tally[n]++;
      for (let n = 1; n <= max; n++) if (tally[n] !== 1) problems.push(name + " " + n + ": " + tally[n]);
    };
    const problems = [];
    const WERE_FROM_MY_TABLES = ["ex_mar", "mt_dificultad", "mt_dinamica", "mt_pnj_genero", "mt_pnj_edad", "as_tam_azar", "loc_buscar", "loc_azar"];
    equal(WERE_FROM_MY_TABLES.map((k) => (c.tablas[k] || {}).paquete), ["exploracion", "basico", "basico", "pnj", "pnj", "exploracion", "exploracion", "exploracion"], "las tablas que eran de Mis tablas están en Exploración, Básico y PNJ");
    const ownOnes = WERE_FROM_MY_TABLES.map((k) => c.tablas[k]).filter((t) => t && t.tipo === "simple" && U.diceBounds(t.dado)); // without those by weights
    for (const t of ownOnes) {
      coverage(t.entradas, U.diceBounds(t.dado)[1], t.nombre, problems);
      if (t.entradas.some((e) => !e.texto)) problems.push(t.nombre + ": hay una entrada vacía");
    }
    for (const [k, cel] of Object.entries(c.tablas.loc_azar.cellsN)) coverage(cel.entradas, 100, "loc_azar " + k, problems);
    equal(problems, [], "las tablas que eran de Mis tablas cubren su dado sin huecos ni solapamientos");
    // What belonged to My tables brings neither Quality nor Find an object (they were removed).
    equal([c.tablas.as_calidad, c.tablas.as_objeto, c.procedimientos.as_calidad, c.procedimientos.as_objeto].filter(Boolean).length, 0, "sin Calidad del lugar ni Buscar objeto (se sacaron)");
    {
      const xp = N.packs.available.get("exploracion").datos;
      const text = JSON.stringify([xp.estado, xp.procedimientos, xp.interprete, xp.ayuda, xp.opciones]);
      equal([Object.keys(xp.tablas).filter((k) => /^ln_/.test(k)), xp.textos["loc.nombre"]], [[], undefined], "sin las 22 tablas de Nombres de lugares (2026-12-10, D8: nada de listas de nombres por tipo)");
      const place = xp.estado.listas.lugares;
      equal([place.campos.calidad, place.orden.includes("calidad"), place.mostrar.calidad], [undefined, false, undefined], "la ficha de los lugares ya no tiene campo Calidad (2026-12-10, a pedido del jugador)");
      equal([xp.requiere, /\blibro\b|Mis tablas/i.test(text.replace(/\\b/g, ""))], [["basico", "palabras", "pnj"], false], "Exploración solo requiere paquetes libres y no nombra libros ni a Mis tablas");
      const free = N.packs.combine(["basico", "pnj", "palabras", "exploracion"]);
      equal(free.avisos, [], "con solo los paquetes libres, Exploración no tiene referencias rotas");
    }

    section("Variantes propias: locaciones de un asentamiento");
    const SIZE = ["asentamiento", "aldea", "pueblo", "ciudad", "metropolis"];
    const PLACE = ["posada", "monturas", "biblioteca", "comerciante", "banco", "templo", "necromancia", "mensajeria", "burdel", "curandero", "universidad", "mercenarios"];
    const DC = [[5, 5, 3, 2, 1], [11, 11, 7, 5, 5], [18, 17, 13, 9, 6], [8, 7, 4, 2, 1], [17, 14, 10, 8, 6], [10, 10, 8, 6, 6],
      [20, 19, 17, 16, 16], [19, 18, 15, 13, 11], [17, 16, 11, 9, 7], [18, 16, 10, 7, 5], [20, 20, 15, 14, 13], [19, 18, 15, 14, 12]];
    const dcs = PLACE.map((l) => SIZE.map((t) => c.tablas.loc_buscar.cellsN[l + "|" + t].valores[0]));
    equal(dcs, DC, "dificultades de búsqueda: 12 lugares × 5 tamaños, cada una con su número");
    // Last number of each range (inn … mercenaries) in each size.
    const END = [[23, 37, 41, 60, 66, 82, 83, 86, 92, 96, 97, 100], [20, 32, 37, 54, 63, 77, 79, 83, 89, 95, 96, 100], [15, 26, 32, 46, 55, 65, 68, 73, 81, 90, 95, 100], [13, 24, 32, 45, 54, 64, 67, 72, 80, 90, 95, 100], [12, 22, 31, 43, 52, 61, 64, 70, 79, 89, 94, 100]];
    const p = testGame(ids);
    const m = new N.Engine(c, p, fakeUi([]));
    const badOnes = [];
    SIZE.forEach((t, i) => {
      END[i].forEach((end, k) => {
        sequence([end]); const a = m.rollTable("loc_azar", { tamano: t }).entrada.id;
        if (a !== PLACE[k]) badOnes.push(t + " " + end + " → " + a + " (esperado " + PLACE[k] + ")");
        if (k < PLACE.length - 1) { sequence([end + 1]); const b = m.rollTable("loc_azar", { tamano: t }).entrada.id; if (b !== PLACE[k + 1]) badOnes.push(t + " " + (end + 1) + " → " + b + " (esperado " + PLACE[k + 1] + ")"); }
      });
    });
    equal(badOnes, [], "locación aleatoria: el último número de cada rango y el siguiente, en los 5 tamaños");
    const searches = async (entry, roll, ui) => { sequence(roll); return new N.Engine(c, p, ui || fakeUi([])).execute("loc_buscar", entry); };
    let r = await searches({ tipo: "posada", tamano: "ciudad" }, [1]);
    equal([r.lineas[0].texto, r.lineas[1].texto, r.sugerencias.length], ["Buscar un lugar en un asentamiento (Posada / Taberna · Ciudad) · d20: 1 (dificultad 2) → No lo encontrás", "No encontrás posada / taberna. Eso no quiere decir que no haya: solo que no lo encontraste.", 0], "dificultad 2: con 1 no se encuentra (y el aviso aclara que puede existir)");
    r = await searches({ tipo: "posada", tamano: "ciudad" }, [2, 6, 16, 1, 2]);
    equal([r.lineas[1].texto, r.sugerencias.map((s) => s.lista + ": «" + s.nombre + "» " + s.notas)], ["Encontrás posada / taberna.", ["lugares: «La Corona Risueña» Posada / Taberna. Encontrado en ciudad. Cómo es: Antiguo / Acogedor."]], "con 2 (igual a la dificultad) se encuentra y se sugiere anotarlo, con nombre sugerido y, en las notas, el tipo y dos palabras de cómo es");
    equal(r.lineas.some((l) => l.texto === "Cómo es: Antiguo / Acogedor."), true, "el lugar encontrado dice en el diario sus dos palabras (Aspecto + Ánimo del Básico)");
    // «Roll again» (`conservar_al_repetir`): what was found is kept and only the details of the place are rolled again.
    // With the 1 first: if the search were rolled again, it would not be found.
    const r2 = await searches({ tipo: "posada", tamano: "ciudad", __kept: r.conservados }, [1, 1, 1, 3]);
    equal([r2.lineas[0].texto, r2.lineas[1].texto, r2.sugerencias.length, r2.sugerencias[0].nombre !== "La Corona Risueña", !!r2.conservados, r2.sugerencias[0].notas.split("Cómo es: ")[1]],
      [r.lineas[0].texto + " (se mantiene)", "Encontrás posada / taberna.", 1, true, true, "Antiguo / Triste."], "«Tirar de nuevo» con el lugar encontrado: la búsqueda se mantiene y salen otro nombre y otras palabras");
    equal(Object.values(r2.conservados).map((x) => x.boton), ["Tirar otros datos del lugar"], "lo que se mantiene trae el texto del botón (`boton_repetir`)");
    equal((await searches({ tipo: "posada", tamano: "ciudad" }, [1])).conservados, null, "si no se encontró, no se mantiene nada (Tirar de nuevo vuelve a buscar)");
    p.add("lugares", { nombre: "Valdehondo", campos: { tamano: "pueblo" } });
    r = await searches({ tipo: "banco", lugar: "Valdehondo" }, [10, 1, 1]);
    equal(r.lineas[0].texto.startsWith("Buscar un lugar en un asentamiento (Banco · Pueblo) · d20: 10 (dificultad 10) → Lo encontrás"), true, "usa el tamaño guardado en el lugar: Banco en un pueblo, dificultad 10");
    equal([r.sugerencias[0].nombre, r.lineas.some((l) => /^Se llama/.test(l.texto))], ["Banco", false], "el banco hallado lleva como nombre solo su tipo (sin listas de nombres por tipo, D8)");
    r = await searches({ tipo: "curandero" }, [6], fakeUi(["aldea"]));
    equal(r.lineas[0].texto.startsWith("Buscar un lugar en un asentamiento (Curandero · Aldea) · d20: 6 (dificultad 16) → No lo encontrás"), true, "sin tamaño: lo pregunta (aldea, dificultad 16)");
    // Places with hierarchy and log: what is found in a settlement is suggested «inside of» that settlement.
    const gh = p.add("lugares", { nombre: "Greenhaven", campos: { tamano: "ciudad", codigo: "1307" } });
    r = await searches({ tipo: "posada", lugar: "Greenhaven" }, [5, 6, 16, 1, 1]);
    equal(r.sugerencias.map((s) => s.notas.split(".")[0] + " → " + (s.campos || {}).dentro), ["Posada / Taberna → " + gh.id], "la posada hallada se sugiere dentro de la ciudad donde se buscó");
    // Part 3 of the settlement plans (2026-12-12): the type of location is left in its field (for its interior plan).
    equal(r.sugerencias.map((s) => (s.campos || {}).loc_tipo), ["posada"], "la posada hallada lleva su tipo de locación");
    {
      const dl = c.estado.listas.lugares, vdn = (t) => N.packs.valueFromNotes(dl, "loc_tipo", t);
      equal([vdn("Posada / Taberna. Encontrado en ciudad."), vdn("Taberna. Nombre sugerido: X."), vdn("Templo (rituales, bautizos, casamientos, etc.). Cómo es: …"),
        vdn("Casa de apuestas."), vdn("Bancos de arena."), vdn("Una posada vieja."), vdn("")], ["posada", "posada", "templo", "burdel", "", "", ""],
        "el tipo de locación se saca del principio de las notas (texto, pedazos y palabra entera)");
    }
    // Searching from an inn (2026-11-15): it goes up to the city where it is and uses its size.
    const innGhost = p.add("lugares", { nombre: "La Jarra", campos: { dentro: gh.id } });
    r = await searches({ tipo: "banco", lugar: "La Jarra" }, [10, 3, 1, 1, 1]);
    equal([r.lineas[0].texto.startsWith("Buscar un lugar en un asentamiento (Banco · Ciudad)"), r.sugerencias.map((s) => (s.campos || {}).dentro)], [true, [gh.id]], "buscar desde una posada: sube a la ciudad donde está");
    p.drop("lugares", innGhost.id);
    r = await searches({ tipo: "posada", tamano: "ciudad" }, [5, 6, 16, 1, 1]);
    equal(r.sugerencias.map((s) => Object.keys(s.campos || {}).includes("dentro")), [false], "sin lugar conocido no se sugiere «dentro de»");
    equal(c.estado.listas.lugares.registro.texto && ["tipo", "codigo", "dentro", "principal", "tamano"].every((k) => c.estado.listas.lugares.campos[k]) && c.estado.listas.pnjs.campos.lugar.lista, "lugares", "Lugares tiene tipo, código, dentro de, rasgo principal y registro; los PNJs tienen «Lugar»");
    equal([c.estado.listas.lugares.campos.conocimiento, c.estado.listas.lugares.registro.origenes], [undefined, undefined], "Lugares ya no tiene «Lo que sé» ni «de dónde salió» en el registro");
    equal(c.avisos.filter((a) => /campo '|mostrar|inferir|orden/.test(a)), [], "los campos nuevos y sus condiciones no dan avisos");
    const reg1 = p.addLog("lugares", gh.id, { texto: "Hay una universidad", origen: "escuche" });
    p.addLog("lugares", gh.id, { texto: "   ", origen: "escuche" });
    equal([(p.find("lugares", "Greenhaven").registro || []).map((x) => x.texto + "/" + x.origen)], [["Hay una universidad/escuche"]], "el registro guarda cada dato con su origen; un texto vacío no se anota");
    const inScene = p.sceneAnnotations(reg1.escena).filter((x) => x.registro && x.el.id === gh.id);
    equal(inScene.map((x) => x.a.texto), ["Hay una universidad"], "anotacionesDeEscena: también las líneas del Registro de esa escena (marcadas `registro`)");
    equal([p.editLog("lugares", gh.id, reg1.id, "Hay dos universidades"), p.editLog("lugares", gh.id, reg1.id, "  "), p.editLog("lugares", gh.id, reg1.id, "Hay dos universidades")], [true, false, false],
      "editarRegistro: cambia el texto y dice si cambió (vacío o igual, no)");
    equal(inScene[0].a.texto, "Hay dos universidades", "la línea corregida es la misma que se ve en la escena (no hay copia)");
    p.removeLog("lugares", gh.id, reg1.id);
    equal((p.find("lugares", "Greenhaven").registro || []).length, 0, "se puede borrar una línea del registro");
    equal([p.find("lugares", "1307").nombre, p.find("lugares", "9999")], ["Greenhaven", null], "un lugar se encuentra también por su código");
    // A crossed-out hex and the one the map generated later in the same place (2026-12-07, «no me deja entrar en -1108»):
    // the code finds the one that is not crossed out, even if the crossed-out one is earlier in the list.
    const crossed = p.add("lugares", { nombre: "Bosque viejo", campos: { codigo: "-1108" } });
    p.edit("lugares", crossed.id, { cerrado: true });
    const newOne = p.add("lugares", { nombre: "Asentamiento", campos: { codigo: "-1108" } });
    equal([p.find("lugares", "-1108").id === newOne.id, p.find("lugares", "Bosque viejo").id === crossed.id], [true, true],
      "por el código se encuentra la casilla sin tachar; la tachada se sigue encontrando por su nombre");
    p.drop("lugares", crossed.id); p.drop("lugares", newOne.id);
    const mc = N.interpreter.mentions("Hay una universidad en #1307, cerca de #Greenhaven", c, p);
    equal(mc.map((m) => m.nombre + "/" + !!m.exists), ["Greenhaven/true", "Greenhaven/true"], "#1307 se reconoce como el lugar con ese código");
    equal(N.interpreter.suggestions("Voy a #1307", c, p), [], "#1307 (un código conocido) no se sugiere como lugar nuevo");
    // Exploration's proposals are born «inside of» the current location (the last place mentioned).
    p.mention("lugares", "Greenhaven");
    sequence([4]);
    r = await new N.Engine(c, p, fakeUi([])).execute("exp_asentamiento", {});
    equal(r.sugerencias.map((s) => s.campos && s.campos.dentro), [gh.id], "un asentamiento sin marcar se propone dentro de la ubicación actual");
    delete p.datos.ultimos;
    // Statements that name a place: the pack says which size to deduce from the phrase.
    const inferFrom = (phrase) => { const n = N.utils.normalizeText(phrase); const d = c.estado.listas.lugares.registro.deducir.find((x) => new RegExp(x.patron).test(n)); return d ? d.campos.tamano : null; };
    equal(["Hay una aldea en", "Hay un campamento en", "Hay una ciudad enorme en", "Un pueblo chico en", "Es una metrópolis", "Hay un lugar raro en", "Hay un asentamiento en"].map(inferFrom),
      ["aldea", "asentamiento", "ciudad", "pueblo", "metropolis", null, null], "deducir el tamaño: aldea, campamento (el más chico), ciudad, pueblo, metrópolis; «asentamiento» a secas o sin palabra de tamaño no deduce nada (se pregunta)");
    const renameFrom = (f0) => { const phrase = f0.replace(/[¿¡]/g, "").replace(/\s+/g, " ").trim(); for (const r of c.estado.listas.lugares.registro.renombrar) { const mm = new RegExp(r.patron, "d").exec(N.utils.normalizeText(phrase)); if (mm) return phrase.slice(mm.indices[1][0], mm.indices[1][1]).trim(); } return null; };
    equal(["La ciudad en   se llama Ohn", "Se llama Puerto Rojo.", "La aldea se llamaba Brisas, según dicen", "Hay una ciudad", "¿Cómo se llama?"].map(renameFrom),
      ["Ohn", "Puerto Rojo", "Brisas, según dicen", null, null], "renombrar: «se llama X» captura el nombre con sus mayúsculas (sin el punto final); sin esa frase no hay nombre");
    equal(c.interprete.intenciones.find((i) => i.id === "pregunta").afirmable, true, "la pregunta de sí/no se puede tomar como afirmación si nombra un lugar y no lleva «?»");
    p.drop("lugares", gh.id);
    sequence([77, 3, 4]);
    r = await new N.Engine(c, p, fakeUi([])).execute("loc_azar", { tamano: "pueblo" });
    equal(r.sugerencias[0].nombre, "Burdel / Casa de Apuestas", "lugar al azar: el nombre sugerido es el tipo de lugar");
    {
      sequence([35, 3, 4]);
      const rb = await new N.Engine(c, p, fakeUi([])).execute("loc_azar", { tamano: "aldea" });
      equal([rb.lineas[0].texto.endsWith("→ Biblioteca (Libros y Mapas)"), rb.sugerencias[0].nombre], [true, "Biblioteca"], "el nombre sugerido es el tipo sin lo que va entre paréntesis");
      sequence([77, 3, 4]);
      r = await new N.Engine(c, p, fakeUi([])).execute("loc_azar", { tamano: "pueblo" });
    }
    equal([r.lineas[0].texto, r.lineas[1].texto, r.sugerencias[0].notas], ["Punto de interés al azar en un asentamiento (Pueblo) · d100: 77 → Burdel / Casa de Apuestas", "Llegás a un lugar: burdel / casa de apuestas.", "Burdel / Casa de Apuestas. Encontrado en pueblo. Cómo es: Roto / Alegre."], "punto de interés al azar en un pueblo: 77 es el burdel, con dos palabras de cómo es en la nota");
    equal(r.lineas.some((l) => l.texto === "Cómo es: Roto / Alegre."), true, "lugar al azar: dice en el diario sus dos palabras");

    section("Asentamientos: presentar y Tabla de la Zona");
    const asx = (id, entry, rolls, resp) => { sequence(rolls || [1]); return new N.Engine(c, p, fakeUi(resp || [])).execute(id, entry); };
    const txt = (rr) => rr.lineas.map((l) => l.texto);
    // Introducing a settlement: name and size; only the hex where you are changes even if another one has the same name.
    const A1 = p.add("lugares", { nombre: "Asentamiento sin marcar", campos: { codigo: "1307", principal: "asentamiento", terreno: "pradera" } });
    const A2 = p.add("lugares", { nombre: "Asentamiento sin marcar", campos: { codigo: "1308", principal: "asentamiento" } });
    p.mention("lugares", "1307");
    r = await asx("as_presentar", {}, [1, 2], ["Ohn", "pueblo"]);
    equal([txt(r).find((x) => x.startsWith("Ohn:")), A1.nombre, A1.campos.tamano, A2.nombre, p.datos.ultimos.lugares], ["Ohn: Pueblo, con lugar para 10 puntos de interés (0 anotados). Cómo es: Antiguo / Acogedor.", "Ohn", "pueblo", "Asentamiento sin marcar", "Ohn"], "presentar: pide nombre y tamaño, tira dos palabras de cómo es y se los pone a la casilla donde estás (no a otra con el mismo nombre)");
    equal([N.Game.notesText(A1), txt(r).filter((x) => x.startsWith("Palabras: ")).length], ["Cómo es: Antiguo / Acogedor.", 2], "presentar: las dos palabras (Aspecto + Ánimo del Básico) quedan como nota en la ficha del asentamiento");
    r = await asx("as_presentar", {}, [1], []);
    equal(txt(r), ["Ohn ya está presentado: Pueblo, 0 de 10 puntos de interés anotados."], "presentar: si ya está presentado, no vuelve a preguntar");
    p.mention("lugares", "1308");
    r = await asx("as_presentar", {}, [5, 3, 10, 40, 20, 33, 60, 70, 30, 90, 12, 13, 14, 15, 1, 1], ["", "__azar"]);
    equal([A2.nombre !== "Asentamiento sin marcar" && /^[A-Z][a-z]+$/.test(A2.nombre), A2.campos.tamano, txt(r)[0].startsWith("Tamaño de un asentamiento al azar · d100:")], [true, "pueblo", true], "presentar al azar: nombre armado con sílabas de Sílabas de nombres (paquete PNJ) y tamaño de la tabla de tamaños");
    const A3 = p.add("lugares", { nombre: "Asentamiento", campos: { codigo: "1309", principal: "asentamiento", tamano: "aldea" } });
    p.mention("lugares", "1309");
    r = await asx("as_presentar", {}, [1, 1], ["Ohn"]);
    equal([A3.nombre, txt(r).some((x) => x.startsWith("Ya hay un lugar con ese nombre"))], ["Ohn (1309)", true], "presentar: si el nombre ya existe, suma el código de la casilla");
    // Replacing a settlement already introduced (2026-11-15): it asks, confirms, crosses out its points of interest and asks for a new name and size.
    const AV = p.add("lugares", { nombre: "Vieja", campos: { codigo: "1310", principal: "asentamiento", tamano: "aldea" } });
    const dAV = [p.add("lugares", { nombre: "Posada vieja", campos: { dentro: AV.id } }), p.add("lugares", { nombre: "Herrero viejo", campos: { dentro: AV.id } })];
    p.mention("lugares", "Vieja");
    r = await asx("as_presentar", {}, [1], ["no"]);
    equal([AV.nombre, AV.campos.tamano, dAV.some((x) => x.cerrado), txt(r)], ["Vieja", "aldea", false, ["Vieja ya está presentado: Aldea, 2 de 8 puntos de interés anotados."]], "presentar uno ya presentado: si no querés reemplazarlo, no cambia nada");
    r = await asx("as_presentar", {}, [1], ["si", null]);
    equal([AV.nombre, dAV.some((x) => x.cerrado), txt(r).pop()], ["Vieja", false, "No se cambió nada."], "reemplazar: si cancelás la confirmación, no cambia nada");
    r = await asx("as_presentar", {}, [1, 1], ["si", "si", "Nueva", "ciudad"]);
    equal([AV.nombre, AV.campos.tamano, dAV.every((x) => x.cerrado), N.Game.notesText(AV)], ["Nueva", "ciudad", true, "Antes había otro asentamiento acá: Vieja (aldea); sus 2 puntos de interés quedaron tachados.\n\nCómo es: Antiguo / Amenazante."], "reemplazar: tacha sus puntos de interés, deja la historia en las notas y pide nombre, tamaño y palabras nuevos");
    for (const x of dAV.concat([AV])) p.drop("lugares", x.id);
    // Area table: the maximum comes from the size, what is crossed out takes up no space and, with the area full, one has to be freed.
    p.mention("lugares", "Ohn");
    const zone = A1;
    const places = [];
    for (let i = 1; i <= 10; i++) places.push(p.add("lugares", { nombre: "Local " + i, campos: { dentro: zone.id } }));
    equal([p.capacity("lugares", zone, c.estado.listas.lugares).usados, p.capacity("lugares", zone, c.estado.listas.lugares).llena, p.capacity("lugares", A2, c.estado.listas.lugares).max], [10, true, 10], "Tabla de la Zona: un pueblo admite 10 puntos de interés");
    r = await asx("loc_azar", {}, [50], ["__no"]);
    equal([txt(r).length, txt(r)[0].startsWith("La Tabla de la Zona de Ohn está llena (10 de 10"), r.sugerencias.length], [2, true, 0], "zona llena y sin liberar: no se tira ni se sugiere nada");
    r = await asx("loc_buscar", { tipo: "posada" }, [5, 6, 16, 1, 1], [places[4].id]);
    equal([places[4].cerrado, txt(r).some((x) => x.startsWith("Buscar un lugar") && x.includes("→ Lo encontrás")), r.sugerencias.map((s) => s.campos.dentro)], [true, true, [zone.id]], "zona llena: se elige cuál liberar (se tacha) y recién ahí se busca; lo hallado se sugiere dentro del asentamiento");
    equal(p.capacity("lugares", zone, c.estado.listas.lugares).usados, 9, "lo tachado ya no ocupa lugar");
    // «Enter the hex» offers to introduce the settlement only if that is missing.
    const A4 = p.add("lugares", { nombre: "Asentamiento sin marcar", campos: { codigo: "1401", principal: "asentamiento", terreno: "pradera" } });
    p.mention("lugares", "1401");
    r = await asx("vj_entrar", { explorar: "no" }, [50, 50, 1, 1], ["Brisas del Sur", "ciudad"]);
    equal([A4.nombre, A4.campos.tamano, txt(r).some((x) => x.startsWith("Brisas del Sur: Ciudad, con lugar para 12 puntos de interés"))], ["Brisas del Sur", "ciudad", true], "entrar en una casilla con un asentamiento sin datos: pide nombre y tamaño");
    r = await asx("vj_entrar", { explorar: "no" }, [50, 50], []);
    equal(txt(r).some((x) => /presentado|puntos de interés/.test(x)), false, "entrar de nuevo en un asentamiento ya presentado no pregunta ni repite");
    delete p.datos.ultimos;

    section("Plano de un asentamiento (opcional)");
    {
      U.randomSource = null;   // real dice: it is checked that it always holds
      const AS = N.settlement, defL = c.estado.listas.lugares, cfgA = defL.mapa.asentamiento;
      const ids = (field) => defL.campos[field].valores.map((v) => v.id).filter(Boolean);
      equal([ids("tamano").filter((t) => !cfgA.tamanos[t]), ids("terreno").filter((t) => !cfgA.terrenos[t]), cfgA.campo, cfgA.terreno], [[], [], "tamano", "terreno"], "el paquete dice cuánto lleva cada tamaño y cada terreno de Lugares");
      const problems = [];
      let withWater = 0, withoutWater = 0, docks = 0, walls = 0;
      for (const size of ids("tamano")) for (const ter of ["pradera", "costa", "bosque", "desierto", "pantano"]) for (let k = 0; k < 4; k++) {
        const par = AS.params(cfgA, size, ter), cap = defL.capacidad.valores[size];
        const pl = AS.generate(par, cap), L = pl.lado, at = (x, y) => (x >= 0 && y >= 0 && x < L && y < L ? pl.celdas[y][x] : null);
        const fail = (m) => problems.push(size + "/" + ter + ": " + m);
        if (pl.celdas.length !== L || pl.celdas.some((f) => f.length !== L)) fail("medidas");
        const dest = pl.edificios.filter((e) => e.destacado);
        if (dest.length !== cap) fail(dest.length + " espacios en vez de " + cap);
        if (dest.map((e) => e.espacio).sort((a, b) => a - b).join() !== Array.from({ length: cap }, (_, i) => i + 1).join()) fail("espacios mal numerados");
        const busy = new Set();
        for (const e of pl.edificios) {
          let isDue = false, touching = false;
          const itsOwn = (x, y) => x >= e.x && y >= e.y && x < e.x + e.w && y < e.y + e.h;
          for (let y = e.y; y < e.y + e.h; y++) for (let x = e.x; x < e.x + e.w; x++) {
            if (busy.has(x + "," + y)) fail("edificios encimados");
            busy.add(x + "," + y);
            if (at(x, y) !== "h") fail("edificio sobre «" + at(x, y) + "»");
            if (AS.DIR.some(([dx, dy]) => "=o".includes(at(x + dx, y + dy) || "."))) isDue = true;
            if (AS.DIR.some(([dx, dy]) => at(x + dx, y + dy) === "h" && !itsOwn(x + dx, y + dy))) touching = true;
          }
          if (!isDue && (e.destacado || !par.manzanas || !touching)) fail(e.destacado ? "espacio que no da a ninguna calle" : "edificio suelto, sin calle ni vecino");
          if (par.carpas !== (e.forma === "carpa")) fail("forma " + e.forma);
        }
        if (pl.celdas.join("").split("h").length - 1 !== busy.size) fail("cuadrados «h» sin edificio");
        if (!pl.celdas.join("").includes("o")) fail("sin plaza");
        const water = pl.celdas.join("").includes("~");
        if (water !== par.agua || (pl.agua >= 0) !== par.agua) fail("agua: " + water);
        if (water) withWater++; else withoutWater++;
        for (const m of pl.muelles) { docks++; for (let i = 1; i <= m.largo; i++) if (at(m.x + AS.DIR[m.d][0] * i, m.y + AS.DIR[m.d][1] * i) !== "m") fail("muelle fuera del agua"); }
        for (const cu of pl.cultivos) for (let y = cu.y; y < cu.y + cu.h; y++) for (let x = cu.x; x < cu.x + cu.w; x++) if (at(x, y) !== "#") fail("cultivo pisado");
        if (!!pl.muralla !== par.muralla) fail("muralla");
        if (pl.muralla) walls++;
        const svg = AS.svg(pl, { colores: cfgA.colores, titulo: "Prueba" });
        if ((svg.match(/data-st-space="/g) || []).length !== cap) fail("el dibujo no tiene los " + cap + " espacios");
        if (svg.replace(/as\d+c/g, "") !== AS.svg(pl, { colores: cfgA.colores, titulo: "Prueba" }).replace(/as\d+c/g, "")) fail("el dibujo cambia al redibujarlo");
      }
      equal(problems.slice(0, 5), [], "100 planos (5 tamaños × 5 terrenos × 4): tantos espacios como puntos de interés, edificios sin encimarse y dando a una calle (o, en las manzanas, pegados a otro; los espacios siempre a una calle), agua y muelles solo en la costa, cultivos enteros, muralla en ciudades, y el dibujo siempre igual");
      equal([withWater, withoutWater, docks > 0, walls], [20, 80, true, 40], "la costa trae agua (y muelles); las ciudades y metrópolis, muralla");
      // Autotile: a single square is left round (4 curved corners); a 2×2 square, too (4); an L also has its nook filled in.
      const arcs = (cells) => (AS.outline(4, (x, y) => cells.includes(x + "," + y)).match(/A/g) || []).length;
      equal([arcs(["1,1"]), arcs(["1,1", "2,1", "1,2", "2,2"]), arcs(["1,1", "2,1", "1,2"]), arcs([])], [4, 4, 6, 0], "contorno unido: esquinas sueltas redondeadas y rincones rellenos");
      // Saving, finding and deleting the plan of a place.
      const d0 = {};
      AS.save(d0, "L1", { lado: 10 }); AS.save(d0, "L1", { lado: 12 }); AS.save(d0, "L2", { lado: 14 });
      equal([d0.asentamientos.planos.length, AS.ofPlace(d0, "L1").lado, AS.remove(d0, "L1"), AS.ofPlace(d0, "L1"), AS.ofPlace({}, "L2")], [2, 12, true, null, null], "cada lugar tiene un solo plano; se reemplaza y se borra");

      // Points of interest in the spaces of the plan (part 2).
      const pe = AS.generate(AS.params(cfgA, "asentamiento", "pradera"), 4);   // 4 spaces
      const occupants = () => Object.values(pe.espacios || {}).sort();
      let sy = AS.sync(pe, ["a", "b", "c"], []);
      equal([sy.cambio, sy.withoutPlace, occupants(), new Set(Object.keys(pe.espacios)).size, Object.keys(pe.espacios).every((k) => AS.spaceNumbers(pe).includes(Number(k)))], [true, [], ["a", "b", "c"], 3, true], "tres puntos de interés toman tres espacios distintos del plano");
      const before = JSON.stringify(pe.espacios);
      sy = AS.sync(pe, ["a", "b", "c"], []);
      equal([sy.cambio, JSON.stringify(pe.espacios) === before], [false, true], "sincronizar de nuevo no mueve a nadie");
      sy = AS.sync(pe, ["a", "b", "c", "d", "e", "f"], []);
      equal([occupants().length, sy.withoutPlace.length, pe.espacios[AS.spaceOf(pe, "a")]], [4, 2, "a"], "con más puntos que espacios, los que no entran quedan sin espacio y los que ya estaban no se mueven");
      sy = AS.sync(pe, ["b", "c", "d", "e", "f"], []);
      equal([AS.spaceOf(pe, "a"), occupants().includes("a"), sy.withoutPlace.length, occupants().length], [0, false, 1, 4], "un lugar borrado libera su espacio y lo toma uno que estaba sin lugar");
      // Crossing out: its space is free for others, but if nobody took it, it comes back when the cross is removed.
      const pt2 = AS.generate(AS.params(cfgA, "asentamiento", "pradera"), 4);
      AS.sync(pt2, ["a", "b"], []);
      const ea = AS.spaceOf(pt2, "a");
      AS.sync(pt2, ["b"], ["a"]);
      equal(AS.spaceOf(pt2, "a"), ea, "un lugar tachado conserva su espacio mientras nadie lo necesite");
      AS.sync(pt2, ["b", "c", "d"], ["a"]);
      equal([AS.spaceOf(pt2, "a") === ea, AS.spaceOf(pt2, "c") !== ea, AS.spaceOf(pt2, "d") !== ea], [true, true, true], "los que llegan toman primero los espacios realmente libres");
      AS.sync(pt2, ["b", "c", "d", "e"], ["a"]);
      equal([AS.spaceOf(pt2, "e"), AS.spaceOf(pt2, "a")], [ea, 0], "sin espacios libres, uno nuevo toma el de un tachado");
      AS.sync(pt2, ["b", "c", "d", "e", "a"], []);
      equal([AS.spaceOf(pt2, "a"), Object.keys(pt2.espacios).length], [0, 4], "al destachar, si su espacio fue tomado y no hay otro libre, queda sin espacio");
      {
        // Pieces by hand (requested by the player, 2026-12-13): painting the terrain and placing, moving, enlarging and removing buildings.
        const pp = { lado: 6, celdas: ["......", "......", "......", "~~~~~~", "~~~~~~", "~~~~~~"], edificios: [], cultivos: [], muelles: [], espacios: {} };
        const snapshot = AS.snapshot(pp);
        equal([AS.render(pp, 1, 1, "T"), pp.celdas[1], AS.render(pp, 1, 1, "T"), AS.render(pp, 9, 1, "T"), AS.render(pp, 0, 0, "x")], [true, ".T....", false, false, false], "pintar un cuadrado de bosque (no fuera del plano ni con una letra que no es terreno)");
        const rc = AS.place(pp, { tipo: "casa" }, 5, 0);
        equal([rc.ref, pp.edificios[0]], [{ tipo: "edificios", i: 0 }, { x: 4, y: 0, w: 2, h: 2 }], "una casa de 2 × 2, sin salirse del plano");
        const re2 = AS.place(pp, { tipo: "espacio" }, 0, 0);
        equal([pp.edificios[1].destacado, pp.edificios[1].espacio, AS.spaceNumbers(pp)], [true, 1, [1]], "un punto de interés suma un espacio con el número siguiente");
        equal([AS.resizeObject(pp, rc.ref, "x", 1), AS.resizeObject(pp, rc.ref, "y", 1), pp.edificios[0].h, AS.resizeObject(pp, rc.ref, "x", -1), pp.edificios[0].w], [false, true, 3, true, 1], "+x no se sale del plano; +y y −x cambian el tamaño");
        equal([AS.moveObject(pp, rc.ref, -1, 0), pp.edificios[0].x, AS.moveObject(pp, rc.ref, 0, -1)], [true, 3, false], "mover una casa (sin salirse del plano)");
        const rm = AS.place(pp, { tipo: "muelle" }, 2, 2), m = pp.muelles[0];
        equal([rm.ref && rm.ref.tipo, m && [m.x, m.y, m.d, m.largo], AS.place(pp, { tipo: "muelle" }, 0, 0).error ? "no" : ""], ["muelles", [2, 2, 2, 3], "no"], "un muelle sale de la orilla hacia el agua (y no lejos de ella)");
        equal([AS.objectAt(pp, 2, 4), AS.objectAt(pp, 0, 1), AS.objectAt(pp, 1, 2)], [{ tipo: "muelles", i: 0 }, re2.ref, null], "qué construcción hay en un cuadrado");
        equal([AS.resizeObject(pp, rm.ref, "x", 1), AS.resizeObject(pp, rm.ref, "y", -1), m.largo], [false, true, 2], "un muelle se acorta o alarga solo hacia el agua");
        pp.espacios = { 1: "a" };
        equal([AS.removeObject(pp, re2.ref), pp.edificios.length, pp.espacios], [true, 1, {}], "quitar un espacio deja sin espacio a lo que lo ocupaba");
        AS.returnTo(pp, snapshot);
        equal([pp.celdas[1], pp.edificios.length, pp.muelles.length], ["......", 0, 0], "volver a la foto deshace todo");
      }
      // Moving.
      const pm = AS.generate(AS.params(cfgA, "asentamiento", "pradera"), 4);
      pm.espacios = { 1: "a", 2: "b" };
      equal([AS.move(pm, "a", 3, ["a", "b"]), pm.espacios], [true, { 2: "b", 3: "a" }], "mover a un espacio libre");
      equal([AS.move(pm, "a", 2, ["a", "b"]), pm.espacios], [true, { 2: "a", 3: "b" }], "mover a uno ocupado: se intercambian");
      equal([AS.move(pm, "a", 2, ["a", "b"]), AS.move(pm, "a", 9, ["a", "b"]), AS.move(pm, "a", 0, ["a", "b"])], [false, false, false], "mover al mismo espacio o a uno que no existe no hace nada");
      pm.espacios = { 2: "b" };
      AS.move(pm, "z", 2, ["b", "z"]);
      equal(pm.espacios, { 2: "z" }, "uno sin espacio que elige uno ocupado: el otro lo pierde (después se le da otro libre)");
      // Drawing: the taken ones look different, with their number, and one can be highlighted.
      const sv0 = AS.svg(pe, { colores: cfgA.colores, titulo: "P" }), sv1 = AS.svg(pe, { colores: cfgA.colores, titulo: "P", espacios: { 1: "Posada del Cuervo", 3: "Banco" }, highlight: 3 });
      equal([(sv0.match(/st-taken/g) || []).length, (sv1.match(/st-taken/g) || []).length, sv1.includes("Espacio 1: Posada del Cuervo"), sv1.includes("Espacio 2: libre"), (sv1.match(/data-st-space="/g) || []).length, sv1.includes(AS.COLORS.resalte), sv0.includes(AS.COLORS.resalte)], [0, 2, true, true, 4, true, false], "el plano muestra ocupados (con su nombre) y libres, y el aro del resaltado");
      // 2026-12-12: the player's tokens also on the settlement's plan (they land in the square; the plan has no «cursor»).
      const pf = { lado: 10, plaza: [4, 6] }, DG = N.dungeon;
      const f1 = DG.addSheet(pf, "azul", 3, { x: pf.plaza[0], y: pf.plaza[1] }), f2 = DG.addSheet(pf, "azul", 1, { x: 4, y: 6 });
      equal([f1.x, f1.y, f1.tam, f1.n, f2.n, f2.x === f1.x && f2.y === f1.y, pf.fichas.length], [4.5, 6.5, 3, 1, 2, false, 2], "una ficha nueva cae en el cuadrado de origen que se le da (la segunda, al lado)");
      equal([DG.addSheet({ lado: 3 }, "rojo", 2).x, DG.removeSheet(pf, f1.id), pf.fichas.length], [0.5, true, 1], "sin origen ni cursor, en el cuadrado 0,0; y se borran igual que en la mazmorra");
    }

    // Part 3 (2026-12-12): the interior plan of a point of interest (js/interior.js), saved like a dungeon plan.
    section("Plano interior de un punto de interés");
    {
      U.randomSource = null;
      const I = N.interior, DG = N.dungeon, defL = c.estado.listas.lugares, ci = defL.mapa.asentamiento.interiores;
      const placeTypes = defL.campos.loc_tipo.valores.map((v) => v.id).filter(Boolean), sizes = Object.keys(ci.ajuste);
      const sizeOk = (h) => ["grande", "mediana", "chica", undefined].includes(h.tamano);
      const recipes = Object.values(ci.tipos);
      equal([placeTypes.filter((t) => !ci.tipos[t]), !!ci.tipos[ci.defecto], !!c.procedimientos[ci.procedimiento], ci.campo,
        recipes.flatMap((r) => [...(r.siempre || []), ...(r.pueden || []), ...(r.pisos || []).flatMap((p) => [...(p.siempre || []), ...(p.pueden || [])])]).filter((h) => !h.nombre || !sizeOk(h)).length,
        c.avisos.filter((a) => /int_/.test(a))], [[], true, true, "loc_tipo", 0, []], "cada tipo de locación tiene su receta (y hay una para los que no tienen tipo), con habitaciones bien escritas");
      const problems = [];
      let withFloors = 0, total = 0;
      const k = (x, y) => x + "," + y;
      for (const type of [...placeTypes, ""]) for (const size of sizes) for (let n = 0; n < 3; n++) {
        const data = {}, w = 1 + U.random(3), h = 1 + U.random(3), front = U.random(4) - 1;
        const res = I.generate(data, { nombre: "Lugar", lugar: "L1", cfg: ci, tipo: type, tamano: size, w, h, front: front });
        const fail = (m) => problems.push((type || "sin tipo") + "/" + size + ": " + m);
        if (!res) { fail("no se generó"); continue; }
        total++;
        const root = res.raiz, lvl = DG.levels(data, root), rooms = (m) => m.elementos.filter((e) => e.tipo === "sala");
        if (lvl.length > 1) withFloors++;
        const bx = Math.max(...rooms(root).flatMap((e) => e.celdas.map((q) => q[0]))) + 1, by = Math.max(...rooms(root).flatMap((e) => e.celdas.map((q) => q[1]))) + 1;
        if ((bx >= by) !== (w >= h) && w !== h && Math.abs(bx - by) > 1) fail("no respeta las proporciones del edificio (" + w + "×" + h + " → " + bx + "×" + by + ")");
        // Each floor: the rooms fill the building without overlapping.
        const inCell = {};
        for (const m of lvl) {
          const who = {};
          for (const e of rooms(m)) for (const [x, y] of e.celdas) { if (who[k(x, y)]) fail("habitaciones encimadas en " + m.nombre); who[k(x, y)] = e; }
          for (let y = 0; y < by; y++) for (let x = 0; x < bx; x++) if (!who[k(x, y)]) fail("un hueco en " + m.nombre);
          if (Object.keys(who).length !== bx * by) fail("se sale del edificio en " + m.nombre);
          if (rooms(m).some((e) => Math.min(e.ancho, e.alto) < 2)) fail("una habitación de menos de 2 cuadrados de lado");
          inCell[m.id] = who;
          // The doors join two different rooms that touch (except the street one).
          for (const q of m.puertas) {
            const b = who[k(q.x, q.y)], a = who[k(q.x + DG.DIR[q.d][0], q.y + DG.DIR[q.d][1])];   // the door leads from the square (x, y) toward `d`
            if (q.calle) { if (m !== root || a || !b) fail("la puerta de la calle no da afuera"); continue; }
            if (!a || !b || a === b) fail("una puerta que no une dos habitaciones");
          }
        }
        const street = root.puertas.filter((q) => q.calle);
        if (street.length !== 1 || street[0].d !== front) fail("la puerta de la calle no está en el lado que da a la calle");
        if (street.length && inCell[root.id][k(street[0].x, street[0].y)] !== rooms(root)[0]) fail("la puerta de la calle no es de la habitación de entrada");
        // Stairs: each extra floor has an arrival in the same square as that of the ground floor.
        for (const m of lvl.slice(1)) {
          const ll = m.elementos.filter((e) => e.tipo === "escalera" && e.llegada);
          const ab = ll[0] && root.elementos.find((e) => e.id === ll[0].conecta.el);
          if (ll.length !== 1 || !ab || ab.celdas[0][0] !== ll[0].celdas[0][0] || ab.celdas[0][1] !== ll[0].celdas[0][1] || ab.conecta.mapa !== m.id) fail("escaleras mal unidas con " + m.nombre);
        }
        // Groups: one per room (except the entrance one); at first only the entrance one is seen; by revealing, all of them are reached.
        const nRooms = lvl.reduce((s, m) => s + rooms(m).length, 0);
        if (res.rooms.length !== nRooms || root.gen.grupos.length !== nRooms - 1) fail("grupos: " + root.gen.grupos.length + " para " + nRooms + " habitaciones");
        if (DG.view(data, root).elementos.filter((e) => e.tipo === "sala").length !== 1) fail("al entrar se ve más que la habitación de entrada");
        let laps = 0;
        for (let g; (g = DG.pendingOnes(data, root)[0]) && laps < 200; laps++) DG.reveal(data, DG.find(data, g.mapa), g.id);
        if (laps !== root.gen.grupos.length || root.gen.grupos.some((g) => !g.visto)) fail("no se llega a todas las habitaciones (" + laps + " de " + root.gen.grupos.length + ")");
        // Number of rooms on the ground floor, according to the type and the size of the settlement.
        const rc = I.recipe(ci, type), [a0, b0] = I.range(rc.cantidad), aj = ci.ajuste[size], n0 = rooms(root).length;
        if (n0 < Math.max(1, a0 + aj) || n0 > Math.max(1, b0 + aj)) fail("planta baja con " + n0 + " habitaciones (" + rc.cantidad + " " + (aj >= 0 ? "+" : "") + aj + ")");
        if (rooms(root)[0].etiqueta !== (rc.siempre || [])[0].nombre) fail("la de entrada no es la primera de la receta");
        if (I.ofPlace(data, "L1") !== root || DG.ofPlace(data, { id: "L1", nombre: "Lugar" }, false)) fail("el plano interior se confunde con el plano de una mazmorra");
      }
      equal([problems.slice(0, 5), total, withFloors > 20], [[], (placeTypes.length + 1) * sizes.length * 3, true], "interiores de todos los tipos y tamaños: llenan el edificio, puertas entre habitaciones, la de la calle en su lado, escaleras unidas, se revelan hasta la última");
      // Which way the street is, according to the settlement's plan.
      const pl = { celdas: ["......", ".=hh..", ".=hh..", "......"] };
      equal([I.front(pl, { x: 2, y: 1, w: 2, h: 2 }), I.front({ celdas: ["....", ".hh.", ".hh.", "=ooo"] }, { x: 1, y: 1, w: 2, h: 2 }), I.front(null, null)], [3, 2, 2], "el frente es el lado con más calle o plaza");
      equal([I.floorName(0), I.floorName(1), I.floorName(-1), I.range("3-5"), I.range("2")], ["planta baja", "planta alta", "sótano", [3, 5], [2, 2]], "nombres de los pisos y rangos");
      // Deleting.
      const dB = {};
      I.generate(dB, { nombre: "B", lugar: "LB", cfg: ci, tipo: "templo", tamano: "ciudad", w: 2, h: 2, front: 2 });
      I.generate(dB, { nombre: "C", lugar: "LC", cfg: ci, tipo: "posada", tamano: "aldea", w: 2, h: 2, front: 2 });
      const before = dB.mazmorras.mapas.length, nC = dB.mazmorras.mapas.filter((m) => m.lugar === "LC" || (m.base && DG.find(dB, m.base).lugar === "LC")).length;
      equal([I.remove(dB, "LB") > 0, dB.mazmorras.mapas.length, !!I.ofPlace(dB, "LC")], [true, nC, true], "borrar el interior de un lugar se lleva sus pisos y deja los otros (" + before + " planos antes)");
      // The room in the journal: name and measurements, what it is like and who is there; in the entrance one there is always somebody.
      const seenSoFar = new Set();
      for (let i = 0; i < 30; i++) {
        const r = await new N.Engine(c, p, fakeUi([])).execute(ci.procedimiento, { habitacion: "Cocina", medidas: "6 × 4,5 m", entrada: i % 2 === 0 });
        const t = r.lineas.map((l) => l.texto);
        seenSoFar.add((i % 2 === 0 ? "E:" : "O:") + (t.some((x) => x === "No hay nadie.") ? "nadie" : "alguien"));
        if (t[0] !== "Cocina (6 × 4,5 m)." || !t.some((x) => /^Cómo es: /.test(x))) seenSoFar.add("mal: " + t.slice(0, 3).join(" | "));
      }
      equal([...seenSoFar].filter((x) => /^mal|^E:nadie/.test(x)), [], "cada habitación dice su nombre y medidas y cómo es; en la de entrada siempre hay alguien");
    }

    section("Terreno salvaje");
    const ev = (id, entry, rolls, ui) => { sequence(rolls); return new N.Engine(c, p, ui || fakeUi([])).execute(id, entry); };
    // Places of interest and lairs come turned off by default (options): the tests below use them, so they are turned on.
    p.datos.opciones.xp_interes = true; p.datos.opciones.xp_guaridas = true;
    r = await ev("exp_terreno", { terreno: "bosque" }, [58, 3, 5]);
    equal(r.lineas.map((l) => l.texto), ["Terreno de la casilla (Bosque / jungla) · d100: 58 → Los árboles se apartan y dejan un claro", "Palabras: Aspecto · d40: 3 → Roto", "Palabras: Ánimo · d40: 5 → Tenso", "Avanzás por terreno de bosque / jungla. Los árboles se apartan y dejan un claro."], "bosque 58: un claro → cómo es, en dos palabras (Aspecto + Ánimo)");
    equal(r.sugerencias.map((s) => s.lista + ": " + s.nombre + " (" + s.campos.terreno + ")"), ["lugares: Claro (bosque)"], "un rasgo del terreno se sugiere como lugar, con su terreno");
    r = await ev("mapa_casilla", { terreno: "bosque", nivel: "principal" }, [58, 3, 5]);
    equal([r.resultado.notable, r.resultado.titulo, r.resultado.detalle, r.lineas.length], [1, "Claro", "Los árboles se apartan y dejan un claro", 2], "generador de mapas: bosque 58 → casilla notable «Claro» (las dos palabras quedan en dos líneas)");
    r = await ev("mapa_casilla", { terreno: "bosque", nivel: "principal" }, [52]);
    equal([r.resultado.notable, r.resultado.titulo, r.resultado.detalle, r.lineas.length], [0, "", "", 0], "generador de mapas: bosque 52 → casilla sin nada notable");
    r = await ev("mapa_detalle", { tipo: "asentamiento", terreno: "bosque" }, [1, 1]);
    equal([r.resultado.detalle, r.lineas.length], [c.tablas.pn_identidad.entradas[0].texto + " / " + c.tablas.palabras_aspecto.entradas[0].texto, 0], "«Completar casilla»: un asentamiento ya anotado recibe dos palabras (A qué se dedica + Aspecto), sin líneas");
    r = await ev("mapa_detalle", { tipo: "lago", terreno: "bosque" }, [1, 1]);
    equal(r.resultado.detalle, c.tablas.palabras_aspecto.entradas[0].texto + " / " + c.tablas.palabras_animo.entradas[0].texto, "«Completar casilla»: un lago recibe Aspecto + Ánimo");
    r = await ev("mapa_detalle", { tipo: "guarida", terreno: "bosque" }, [1]);
    equal(r.resultado.detalle, "", "«Completar casilla»: un rasgo sin tabla de detalle (guarida) no inventa nada");
    r = await ev("mapa_rio", { nivel: "completo" }, [1, 1, 1, 1, 1]);
    equal(typeof r.resultado.detalle === "string" && r.resultado.detalle.length > 0, true, "generador de mapas: el detalle de un río son dos palabras (Aspecto + Ánimo)");
    equal(c.avisos.filter((a) => /generador de mapas/.test(a)), [], "el generador de mapas no da avisos");
    const mapL = c.estado.listas.lugares.mapa, mainIds = c.estado.listas.lugares.campos.principal.valores.map((v) => v.id).filter(Boolean);
    equal(mainIds.filter((id) => !mapL.colores.paleta[id]), [], "mapa: todos los rasgos principales tienen color en la paleta");
    equal(mapL.generador.rasgos.map((x) => x.tipo).concat([mapL.generador.mar.tipo, mapL.generador.rio.tipo]).filter((t) => !mainIds.includes(t)), [], "mapa: cada clase de rasgo del generador es un rasgo principal válido");
    equal(c.estado.listas.lugares.campos.terreno.valores.map((v) => v.id).filter((id) => id && !mainIds.includes(id)), [], "mapa: cada terreno también es un rasgo principal (para colorear la casilla)");
    equal(mapL.generador.mar.sigue, 0.9, "mapa: cuando el mapa crece, el mar abierto sigue siendo mar el 90 % de las veces (pedido del jugador)");
    const defaultOf = (ops) => (ops.find((x) => x.defecto) || {}).prob;
    equal([defaultOf(mapL.generador.asentamiento.opciones), defaultOf(mapL.generador.mazmorras.opciones)], [0.067, 0.067], "mapa: por defecto, asentamientos y mazmorras salen igual de seguido, ~1 de cada 15 casillas (pedido del jugador)");
    equal(c.estado.listas.lugares.campos.terreno.valores.some((v) => v.id === mapL.generador.mar.tipo), true, "mapa: el mar del generador es también un terreno (las casillas de mar llevan terreno Mar)");
    // Orange buttons of a hex (`principal` of each action): only those recommended at that moment.
    {
      const E = N.expressions;
      const orangeOnes = (fields, here, noteList) => {
        const ctx = { el: { nombre: "X", notas: noteList || "", campos: Object.assign({ tipo: "casilla", codigo: "0001" }, fields) }, aqui: here, conocida: true, mazmorra: "" };
        return mapL.al_llegar_acciones.filter((a) => (here || a.donde === "todas") && (!a.si || E.evaluate(a.si, ctx)))
          .filter((a) => !a.secundaria && (typeof a.principal === "string" ? !!E.evaluate(a.principal, ctx) : a.principal === true)).map((a) => a.texto);
      };
      equal(c.avisos.filter((a) => /'principal'/.test(a)), [], "las condiciones «principal» del paquete se entienden");
      equal(orangeOnes({ terreno: "montanas", principal: "rio", detalle: "Arroyo" }, true), [], "casilla con rasgo (y su «Cómo es») donde estás: Explorar no va en naranja (avisaría que ya tiene rasgo)");
      equal(orangeOnes({ terreno: "montanas", principal: "rio" }, true), ["🔎 Cómo es"], "rasgo sin «Cómo es»: va en naranja «Cómo es»");
      equal(orangeOnes({ terreno: "colinas", principal: "colinas" }, true, "Colinas (con un mirador)"), [], "colinas halladas (con nota) cuentan como rasgo: Explorar no va en naranja");
      equal(orangeOnes({ terreno: "bosque", principal: "bosque" }, true), ["Explorar"], "casilla sin rasgo donde estás: Explorar en naranja");
      equal(orangeOnes({ terreno: "bosque", principal: "bosque" }, false), ["🎲 Entrar en la casilla"], "otra casilla: «Entrar en la casilla» en naranja");
      equal(orangeOnes({ terreno: "pradera", principal: "asentamiento" }, false), ["🎲 Entrar en la casilla", "🏘 Presentar el asentamiento"], "asentamiento sin presentar: pueden ir varios en naranja");
      equal(orangeOnes({ terreno: "pradera", principal: "asentamiento", tamano: "aldea" }, true), ["Buscar lugar"], "asentamiento presentado, donde estás: «Buscar lugar» en naranja (y nunca «Cambiar asentamiento»)");
      const bad = { formato: 1, id: "zz-pr", estado: { listas: { cosas: { texto: "Cosas", acciones: [{ texto: "A", procedimiento: "p", principal: "((" }, { texto: "B", procedimiento: "p", principal: 5 }, { texto: "C", procedimiento: "p", principal: "vacio(el.notas)" }] } } }, procedimientos: { p: { pasos: [] } } };
      const avP = N.packs.combineData([bad]).avisos.filter((a) => /principal/.test(a));
      equal([avP.length, avP.some((a) => /«A».*no se entiende/.test(a)), avP.some((a) => /«B».*true, false o una condición/.test(a))], [2, true, true], "avisa si «principal» no es true/false ni una condición que se entienda");
      const badDungeon = { formato: 1, id: "zz-prm", estado: { listas: { cosas: { texto: "Cosas", campos: { tipo: { tipo: "texto" } }, mapa: { campo: "tipo", mazmorra: { campo: "tipo", valores: ["mazmorra"], principal: "aqui &&" } } } } } };
      equal(N.packs.combineData([badDungeon]).avisos.some((a) => /mapa\.mazmorra.*'principal' no se entiende/.test(a)), true, "avisa si el «principal» de «Entrar en la mazmorra» no se entiende");
      equal(mapL.mazmorra.principal, undefined, "«Entrar en la mazmorra»: el paquete no lo cambia (va en naranja donde estás)");
    }
    // Minor features (2026-11-15): grove, clearing, felled area, wooded ravine and outcrop are features of their own (they do not
    // change the terrain of the hex); swamp, hills and mountain range do become the terrain.
    const classOf = (t) => { const n = U.normalizeText(t); const x = mapL.generador.rasgos.find((r) => new RegExp(r.patron).test(n)); return x ? x.tipo : null; };
    equal(["Bosquecillo", "Claro", "Zona talada", "Barranco", "Afloramiento", "Cadena montañosa", "Colinas", "Pantano", "Rasgo interesante"].map(classOf),
      ["bosquecillo", "claro", "tala", "barranco", "afloramiento", "montanas", "colinas", "pantano", "interes"], "generador de mapas: los nombres viejos (casillas ya generadas) siguen dando su clase");
    {
      const badOnes = [];
      for (const [k, cel] of Object.entries(c.tablas.xp_terreno.cellsN)) for (const e of cel.entradas) if (e.datos && e.datos.rasgo && classOf(e.datos.corto) !== e.datos.tipo) badOnes.push(k + " " + e.datos.corto + " → " + classOf(e.datos.corto) + " (tipo " + e.datos.tipo + ")");
      equal(badOnes, [], "generador de mapas: cada nombre de «Terreno de la casilla» da la misma clase que su tipo (arboleda, peñascal, desmonte, quebrada, sierra, poblado…)");
    }
    // «What it is like»: with the minor features too, and it warns before replacing a description that was already there.
    const BQ = p.add("lugares", { nombre: "Bosquecillo", campos: { codigo: "0909", tipo: "casilla", principal: "bosquecillo", terreno: "pradera" } });
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [1, 1]);
    equal([BQ.campos.detalle, r.lineas.pop().texto], ["Antiguo / Amenazante", "Cómo es Bosquecillo: Antiguo / Amenazante"], "«Cómo es» de un bosquecillo: dos palabras (Aspecto + Ánimo) que se guardan, sin preguntar si estaba vacío");
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [58], fakeUi(["no"]));
    equal([BQ.campos.detalle, r.lineas.map((l) => l.texto)], ["Antiguo / Amenazante", ["La descripción de Bosquecillo queda como estaba."]], "«Cómo es» con descripción: si decís que no, queda la que estaba");
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [58], fakeUi([null]));
    equal(BQ.campos.detalle, "Antiguo / Amenazante", "«Cómo es» con descripción: si cancelás, queda la que estaba");
    let askedOne = "";
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [3, 5], { question: async (q) => { askedOne = q.texto; return "si"; } });
    equal([askedOne, BQ.campos.detalle], ["Bosquecillo ya tiene una descripción: «Antiguo / Amenazante». Si tirás de nuevo, se reemplaza por la nueva. ¿Tirar igual?",
      "Roto / Tenso"], "«Cómo es» con descripción: avisa que se pisa y, si decís que sí, la reemplaza");
    p.drop("lugares", BQ.id);
    // Place of interest (since 2026-12-09): two words from Places, in any terrain (the forest no longer has a d6 of its own).
    const LI = p.add("lugares", { nombre: "Lugar de interés", campos: { codigo: "0910", tipo: "casilla", principal: "interes", terreno: "bosque" } });
    r = await ev("vj_rasgo", { lugar: "Lugar de interés" }, [6, 1]);
    equal([r.lineas.slice(0, 2).map((l) => l.texto), LI.campos.detalle], [["Lugares · d100: 6 → Ruina", "Lugares · d100: 1 → Altar"], "Ruina / Altar"], "«Cómo es» de un lugar de interés: dos palabras de Lugares, que quedan en «Cómo es»");
    p.drop("lugares", LI.id);
    r = await ev("mapa_detalle", { tipo: "interes", terreno: "bosque" }, [5, 5, 6]);
    equal(r.resultado.detalle, "Torre / Ruina", "«Completo» de un lugar de interés: dos palabras de Lugares (distintas)");
    r = await ev("exp_terreno", { terreno: "bosque" }, [52]);
    equal([r.lineas.length, r.sugerencias.length], [2, 0], "bosque 52: nada que destaque, sin sugerencia");
    r = await ev("exp_terreno", { terreno: "artico" }, [97, 3, 12]);
    equal(r.lineas.slice(0, 3).map((l) => l.texto), ["Terreno de la casilla (Ártico) · d100: 97 → Algo que no es nieve ni hielo: un lugar de interés",
      "Lugares · d100: 3 → Escalera", "Lugares · d100: 12 → Ventana"], "terreno → lugar de interés, en dos palabras de Lugares");
    equal(r.sugerencias[0].nombre, "Lugar de interés", "un rasgo sin nombre propio se sugiere como «Lugar de interés»");
    p.add("lugares", { nombre: "Bosque Negro", campos: { terreno: "pantano" } });
    r = await ev("exp_terreno", { lugar: "Bosque Negro" }, [1]);
    equal(r.lineas[0].texto, "Terreno de la casilla (Pantano) · d100: 1 → Agua hasta los tobillos, niebla baja e insectos", "sin terreno en el texto: usa el del lugar actual");
    r = await ev("exp_terreno", {}, [100], fakeUi(["desierto"]));
    equal(r.lineas[0].texto, "Terreno de la casilla (Desierto) · d100: 100 → Un agujero con rastros frescos: una guarida", "sin terreno ni lugar: lo pregunta");
    r = await ev("exp_clima", {}, [5]);
    equal(r.lineas.map((l) => l.texto), ["Clima del día (Verano · Templada) · d20: 5 → Nubes bajas y aire pesado", "Hoy el clima: nubes bajas y aire pesado."], "clima de verano, tabla propia (sin terreno: zona Templada)");
    p.datos.opciones.ex_estacion = "invierno";
    r = await ev("exp_clima", {}, [1]);
    equal(r.lineas[0].texto, "Clima del día (Invierno · Templada) · d20: 1 → Nevada espesa", "la estación sale de la opción");
    delete p.datos.opciones.ex_estacion;
    r = await ev("exp_clima", { lugar: "Bosque Negro" }, [5]);
    equal(r.lineas[0].texto, "Clima del día (Verano · Húmeda) · d20: 5 → Bochorno: aire quieto y nubes de mosquitos", "la zona sale del terreno del lugar (Bosque Negro es un pantano: Húmeda)");

    section("Viaje, campamento, taberna y rumores");
    r = await ev("exp_viaje", {}, [12, 90, 80, 70, 60, 3, 5, 4, 50]);
    equal(r.lineas.map((l) => l.texto), [
      "Viajás: una jornada de camino (4 tiradas de encuentros).", "Clima del día (Verano · Templada) · d20: 12 → Cielo limpio y calor",
      "Encuentros en el camino (1 de 4; con 25 o menos pasa algo) · 1d100: 90", "Encuentros en el camino (2 de 4; con 25 o menos pasa algo) · 1d100: 80",
      "Encuentros en el camino (3 de 4; con 25 o menos pasa algo) · 1d100: 70", "Encuentros en el camino (4 de 4; con 25 o menos pasa algo) · 1d100: 60",
      "Tiradas de asentamientos sin marcar (resultado − 1) · 1d4: 3", "¿Asentamiento sin marcar? (con 10 o menos) · 1d100: 5",
      "Asentamiento sin marcar · d10: 4 → Una feria de paso, con mercaderes reunidos por unos días", "Encontrás un asentamiento que no figura en el mapa: una feria de paso, con mercaderes reunidos por unos días.",
      "¿Asentamiento sin marcar? (con 10 o menos) · 1d100: 50", "Clima del día: cielo limpio y calor."], "viaje de una jornada, densidad media: 4 tiradas de encuentros y 2 de asentamientos");
    equal(r.sugerencias.map((s) => [s.lista, s.campos.tamano]), [["lugares", "asentamiento"]], "el asentamiento hallado se sugiere como lugar, con su tamaño");
    p.datos.opciones.ex_densidad = "baja";
    r = await ev("exp_viaje", { lugar: "Valdehondo" }, [12, 90, 80, 1]);
    equal([r.lineas[0].texto, r.lineas.length], ["Viajás hacia Valdehondo: una jornada de camino (2 tiradas de encuentros).", 6], "densidad baja: 2 tiradas, y nombra el destino");
    delete p.datos.opciones.ex_densidad;
    r = await ev("exp_viaje", {}, [12, 10, 1, 1, 90, 80, 70, 1]);
    equal(r.lineas.some((l) => l.texto === "Pasa algo en el camino:") && r.lineas.some((l) => l.texto.startsWith("Palabras: Aspecto")), true, "un 25 o menos en el camino dispara «pasa algo» (una descripción)");
    r = await ev("exp_campamento", { probabilidad: "50_50" }, [70, 15, 3]);
    equal(r.lineas.map((l) => l.texto).slice(1), ["Oráculo de sí/no (50/50) · d100: 70 (50% sí) → Sí", "Palabras: Acción · d40: 15 → Esperar", "Palabras: Tema · d40: 3 → Secreto", "Sí: algo interrumpe el descanso. Palabras: «Esperar / Secreto»."],
      "campamento: la pregunta se responde con el oráculo Básico y, si sí, se tiran dos palabras del Básico (Acción + Tema), que se ven también en la frase");
    r = await ev("exp_campamento", { probabilidad: "50_50" }, [30]);
    equal(r.lineas[r.lineas.length - 1].texto, "No.", "campamento: sin perturbación (se ve la respuesta del oráculo)");
    r = await ev("as_evento", { probabilidad: "50_50" }, [52, 1, 1]);
    equal([r.lineas.some((l) => l.tipo === "mecanico" && /Sí, pero/.test(l.texto)), r.lineas.some((l) => l.texto === "¿Pasa algo? Sí, pero."), r.lineas.some((l) => /^Palabras: Aspecto/.test(l.texto))], [true, true, true],
      "¿pasa algo? la respuesta del oráculo («sí, pero») se ve en su propia línea y se tira el evento");
    r = await ev("as_evento", { probabilidad: "50_50" }, [40]);
    equal([r.lineas.some((l) => l.tipo === "mecanico" && /No, pero/.test(l.texto)), r.lineas[r.lineas.length - 1].texto], [true, "¿Pasa algo? No, pero."], "«no, pero»: se ve la respuesta y no se tira evento");
    // With doubles that trigger a random event, the answer to the question is still seen (it does not stay only in the folded roll).
    const withDouble = async (id, pre) => {
      const rr = await ev(id, { probabilidad: "50_50" }, [22, 1, 1, 1, 1, 1, 1]);
      const i = rr.lineas.findIndex((l) => l.tipo !== "mecanico" && l.texto.startsWith(pre + "No"));
      const j = rr.lineas.findIndex((l) => l.texto === "¡Evento aleatorio! (dobles: 22)");
      return i >= 0 && j > i;
    };
    equal([await withDouble("exp_campamento", ""), await withDouble("as_evento", "¿Pasa algo? "), await withDouble("vj_evento", "¿Pasa algo? "), await withDouble("mz_evento", "¿Pasa algo? ")], [true, true, true, true],
      "con doble: se ve la respuesta («No…» / «¿Pasa algo? No…») antes del evento aleatorio en Acampar y en los tres «¿Pasa algo?»");
    // Tavern name with tables of our own (Exploration); the tavern keeper is an NPC like any other;
    // the rumor comes from Plot twists + Theme (without tables of its own), and 1 out of 10 has to do with something in the game.
    const name = async (a, b) => (await ev("exp_taberna_nombre", {}, [a, b])).resultado;
    equal([await name(1, 7), await name(16, 2)], ["La Liebre Tuerta", "La Guarida del Gallo"], "nombre de taberna con las tablas propias");
    // Varied values for what Create an NPC rolls (so that neither the groups of motivations nor the words are repeated).
    const rest = Array.from({ length: 80 }, (_, i) => 1 + (i * 37) % 97);
    const lin = (rr) => rr.lineas.map((l) => l.texto);
    r = await ev("exp_taberna", {}, [1, 7, ...rest], fakeUi([]));
    equal([lin(r).includes("La taberna se llama «La Liebre Tuerta»."), lin(r).includes("La atiende:"), r.sugerencias.map((s) => s.lista), "calidad" in r.sugerencias[0].campos],
      [true, true, ["lugares", "pnjs"], false], "taberna: nombre (sin calidad desde la sección 8) y se propone anotar la taberna y quien la atiende (un PNJ), sin preguntar nada");
    equal(r.lineas.some((l) => /Trato|Gnom|Tiefling|abitaciones|umores:|\bcalidad\b/i.test(l.texto)), false, "ya no hay calidad, trato al cliente, especies de otro juego, habitaciones ni cuántos rumores");
    equal((r.botones || []).flatMap((g) => g.botones.map((b) => b.texto + "|" + b.intencion)), ["Escuchar un rumor|ex_rumor"], "deja el botón para escuchar un rumor");
    {
      const pt = testGame(ids);
      const town = pt.add("lugares", { nombre: "Villaduna", campos: { tamano: "ciudad" } });
      const inn = pt.add("lugares", { nombre: "La posada del puerto", campos: { tipo: "locacion", dentro: town.id } });
      sequence([1, 7, ...rest]);
      let rt = await new N.Engine(c, pt, fakeUi([])).execute("exp_taberna", { lugar: "La posada del puerto" });
      const pos = pt.list("lugares").find((x) => x.id === inn.id);
      equal([lin(rt).includes("La taberna se llama «La Liebre Tuerta»."), N.Game.notesText(pos).includes("Nombre sugerido: La Liebre Tuerta."), "calidad" in pos.campos, rt.sugerencias.map((s) => s.lista)],
        [true, true, false, ["pnjs"]], "en una posada anotada: la completa en su ficha (nombre sugerido, sin calidad) y solo propone anotar al PNJ");

      const rumor = async (rolls) => { sequence(rolls); return lin(await new N.Engine(c, pt, fakeUi([])).execute("exp_rumor", {})); };
      const g0 = c.tablas.pt_giros.entradas[0].texto, t0 = c.tablas.palabras_tema.entradas[0].texto;
      let l = await rumor([1, 1, 2]);
      equal([l.includes("Rumor: «" + g0 + "» + «" + t0 + "»."), l.some((x) => /^Tiene que ver|lista está vacía/.test(x))], [true, false], "rumor: una palabra de Giros de la trama y una de Tema; con 2 a 10 en el d10, nada de tu partida");
      l = await rumor([1, 1, 1, 1]);
      equal(l.includes("Tocaba que tuviera que ver con algo de tu partida, pero esa lista está vacía."), true, "con 1 en el d10 y la lista que toca vacía (PNJs), lo avisa");
      pt.add("pnjs", { nombre: "Brakk" });
      pt.add("hilos", { nombre: "El traidor del puerto", campos: { subtipo: "hilo" } });
      pt.add("hilos", { nombre: "Reloj de la tormenta", campos: { subtipo: "reloj" } });
      l = await rumor([1, 1, 1, 1, 1]);
      equal(l.includes("Tiene que ver con Brakk."), true, "1 en el d10 y 1 en el d3: un PNJ de tu lista, al azar");
      l = await rumor([1, 1, 1, 2, 2]);
      equal(l.includes("Tiene que ver con La posada del puerto."), true, "2 en el d3: uno de tus lugares");
      l = await rumor([1, 1, 1, 3, 1]);
      equal(l.includes("Tiene que ver con El traidor del puerto."), true, "3 en el d3: un hilo (no un reloj)");
    }
    {
      // «What it is like inside» (button on the sheet of a location) uses Places, from Words by topic.
      const pl = c.tablas.pt_lugares.entradas;
      const ri = await ev("mt_interiores", {}, [1, 100]);
      equal(ri.resultado.texto, pl[0].texto + " / " + pl[99].texto, "Cómo es por dentro: dos palabras de Lugares");
    }

    section("Mapa de mazmorra (cuadrados)");
    {
      const DG = N.dungeon, dd = {};
      const M2box = (dg, e) => { const b = dg.box(e); return [b.w, b.h]; };
      const mp = DG.createNew(dd, "Prueba");
      equal([mp.nombre, mp.cursor], ["Prueba", { x: 0, y: 0, d: 2 }], "mapa nuevo: la entrada está en (0, 0) mirando hacia abajo");
      const s1 = DG.placeRoom(mp, { forma: "rectangular", ancho: 3, alto: 2, salidas: 3 });
      equal([s1.celdas.length, s1.etiqueta, mp.salidas.length, mp.puertas.length, mp.cursor], [6, "S1", 2, 1, { x: 0, y: 2, d: 2 }], "sala de 3 × 2 con 3 salidas: 6 cuadrados, la entrada y 2 salidas sin usar (la del fondo es el origen)");
      const p1 = DG.placeCorridor(mp, { largo: 2, giro: "der" });
      equal([p1.celdas, p1.d1, mp.cursor, mp.salidas.length], [[[0, 2], [0, 3]], 3, { x: -1, y: 3, d: 3 }, 2], "pasillo de 2 que gira a la derecha: gasta la salida del fondo y sigue hacia la izquierda de la pantalla");
      equal(DG.undo(mp) && [mp.elementos.length, mp.cursor, mp.salidas.length], [1, { x: 0, y: 2, d: 2 }, 2], "deshacer vuelve al estado anterior (origen y salidas)");
      mp.cursor = { x: 0, y: 0, d: 2 };
      mp.salidas = [];
      equal(DG.placeRoom(mp, { forma: "cuadrada", ancho: 2 }).superpone, true, "una sala que cae sobre otra queda marcada como superpuesta");
      const t = DG.createNew(dd, "T");
      DG.placeCorridor(t, { largo: 1, cruce: "T" });
      equal([t.salidas.length, t.salidas.map((s) => s.d).sort()], [2, [1, 3]], "pasillo con bifurcación en T: solo salen los dos costados");
      DG.chooseOrigin(t, t.salidas[1].id);
      equal(t.cursor, { x: t.salidas[1].x, y: t.salidas[1].y, d: t.salidas[1].d }, "elegir una salida la deja como origen de lo próximo");
      DG.placeStairs(t, {});
      equal([t.elementos[t.elementos.length - 1].tipo, t.salidas.length], ["escalera", 1], "la escalera gasta su salida y no sigue");
      // Levels: stairs that go down lead to another plan, which starts with the arrival stairs.
      {
        const dn = {}, n0 = DG.createNew(dn, "Cripta");
        DG.placeRoom(n0, { forma: "cuadrada", ancho: 2, salidas: 3 });
        const before = DG.mark(dn);
        DG.placeStairs(n0, {});
        const e0 = n0.elementos[n0.elementos.length - 1], remaining = n0.salidas.length;
        const r1 = DG.changeLevel(dn, n0, -1), n1 = r1.mapa, l1 = n1.elementos[0];
        const [ex, ey] = e0.celdas[0], ev = DG.DIR[e0.d];
        equal([r1.nuevo, n1.nombre, n1.base, n1.nivel, DG.state(dn).actual, n1.elementos.length, l1.tipo, n1.cursor, n1.salidas.length], [true, "Cripta · nivel −1", n0.id, -1, n1.id, 1, "escalera", { x: ex + ev[0], y: ey + ev[1], d: e0.d }, 1], "escaleras que bajan: plano nuevo del nivel −1 con la escalera de llegada y su salida hacia donde se iba (lo próximo va ahí)");
        equal([l1.celdas[0], l1.d, l1.etiqueta], [[ex, ey], e0.d, e0.etiqueta], "la llegada cae justo debajo de la escalera que se bajó y lleva su mismo nombre");
        equal([e0.conecta, l1.conecta, n0.salidas.length], [{ mapa: n1.id, el: l1.id }, { mapa: n0.id, el: e0.id }, remaining], "las dos escaleras quedan unidas y el nivel de arriba conserva sus salidas");
        DG.placeRoom(n1, { forma: "cuadrada", ancho: 2, salidas: 2 });
        DG.placeStairs(n1, {}, dn);
        const e1 = n1.elementos[n1.elementos.length - 1], r2 = DG.changeLevel(dn, n1, 1), l0 = n0.elementos[n0.elementos.length - 1];
        equal([r2.mapa === n0, r2.nuevo, l0.tipo, l0.llegada, e1.etiqueta, l0.etiqueta, l0.superpone, DG.state(dn).actual], [true, false, "escalera", true, "E2", "E2", false, n0.id], "subir al nivel de entrada: la escalera nueva sigue la numeración de toda la mazmorra (E2, no otra E1) y la llegada lleva su nombre, sin pisar nada");
        equal([DG.levels(dn, n1).map((m) => m.id), DG.root(dn, n1) === n0], [[n0.id, n1.id], true], "los niveles de una mazmorra: el de entrada y los otros");
        const change = DG.difference(before, dn);
        equal(DG.undoChange(dn, change) && [DG.state(dn).mapas.length, n0.elementos.length], [1, 1], "deshacer la tirada saca la escalera, el plano del otro nivel y la llegada");
      }
      // «Roll again» on a roll that drew on the plan: it is redone in place only if nothing else was placed there later.
      {
        const dr = {}, mr = DG.createNew(dr, "Cripta");
        DG.placeRoom(mr, { forma: "cuadrada", ancho: 2, salidas: 2 });
        const m1 = DG.mark(dr);
        DG.placeRoom(mr, { forma: "cuadrada", ancho: 2, salidas: 2 });
        const c1 = DG.difference(m1, dr);
        equal([DG.undoable(dr, c1), DG.undoable(dr, null)], [true, false], "la última sala colocada se puede sacar para volver a tirarla");
        const m2 = DG.mark(dr), cursor1 = JSON.stringify(mr.cursor);
        DG.placeCorridor(mr, { largo: 2 });
        const c2 = DG.difference(m2, dr);
        equal([DG.undoable(dr, c1), DG.undoChange(dr, c1), mr.elementos.length], [false, false, 3], "con algo colocado después, la sala anterior ya no se saca (no se rompe lo de después)");
        equal([DG.undoChange(dr, c2), mr.elementos.length, JSON.stringify(mr.cursor)], [true, 2, cursor1], "sacar el último pasillo vuelve el plano a la salida desde donde se tiró");
        const m3 = DG.mark(dr);
        DG.placeCorridor(mr, { largo: 3 });
        const c3 = DG.difference(m3, dr);
        equal([DG.undoable(dr, c3), DG.undoChange(dr, c3), mr.elementos.length, JSON.stringify(mr.cursor)], [true, true, 2, cursor1], "lo que se tiró de nuevo también se puede volver a tirar (otra vez desde el mismo lugar)");
      }
      // If there is already something drawn below (or above) the stairs on the other level, the arrival goes to the nearest free square.
      {
        const dc = {}, a0 = DG.createNew(dc, "Pozo");
        DG.placeRoom(a0, { forma: "cuadrada", ancho: 3, salidas: 2 });   // it takes up x −1..1, y 0..2; it goes out at (0, 3)
        DG.placeStairs(a0, {}, dc);
        const b1 = DG.changeLevel(dc, a0, -1).mapa;
        b1.cursor = { x: 0, y: 1, d: 2 };
        DG.placeStairs(b1, {}, dc);
        DG.changeLevel(dc, b1, 1);
        const ll = a0.elementos[a0.elementos.length - 1];
        equal([b1.elementos[0].celdas[0], ll.celdas[0], ll.etiqueta, ll.superpone], [[0, 3], [-2, 1], "E2", false], "la escalera de arriba cae dentro de una sala: la llegada va al lado, en lo libre más cercano");
      }
      // Requested by the player (2026-12-11): stairs that do not fit are rolled again. DG.stairsDoNotFit says why.
      {
        const dq = {}, q0 = DG.createNew(dq, "Torre");
        DG.placeRoom(q0, { forma: "cuadrada", ancho: 5, salidas: 2 });   // it takes up x −2..2, y 0..4; it goes out at (0, 5) downward
        equal(DG.stairsDoNotFit(dq, q0, "baja"), "", "unas escaleras que bajan a un nivel que todavía no existe entran");
        DG.placeStairs(q0, { sentido: "baja" }, dq);
        const q1 = DG.crossStairs(dq, q0).mapa;
        equal([DG.beyondStairs(q1), DG.stairsDoNotFit(dq, q1, "sube"), DG.stairsDoNotFit(dq, q1, "baja")], [true, "se acaban de cruzar otras escaleras", "se acaban de cruzar otras escaleras"], "justo después de cruzar unas escaleras no entran otras (se vuelve a tirar)");
        equal([DG.stairsDoNotFit(dq, q1, "sube", 2), DG.stairsDoNotFit(dq, q1, "sube", 5)], ["hay otras escaleras muy cerca", ""], "al final de un pasillo largo sí entran; a pocos pasos de otras escaleras (bajar, subir y volver a bajar), no");
        // On level −1, below the room above: stairs that go up would land inside it (the arrival is at (0, 5)).
        q1.cursor = { x: 0, y: 1, d: 2 };
        q1.salidas = [];
        equal([DG.stairsDoNotFit(dq, q1, "sube"), DG.stairsDoNotFit(dq, q1, "baja")], ["en el nivel de arriba ya hay algo justo ahí", ""], "si arriba ese cuadrado está ocupado, las que suben no entran (las que bajan, sí)");
        equal([DG.stairsDoNotFit(dq, q1, "baja", 4), DG.stairsDoNotFit(dq, q1, "baja", 5), DG.stairsDoNotFit(dq, q1, "baja", 2, "izq")], ["ahí ya hay algo dibujado", "el pasillo choca con algo ya dibujado", ""],
          "al final de un pasillo: el pasillo entero y el cuadrado de las escaleras (adelante o al costado) tienen que estar libres");
        // If there is something ahead of the arrival, it stays in the same square (aligned) and goes out to one side.
        const dr = {}, r0 = DG.createNew(dr, "Sótano");
        r0.cursor = { x: 0, y: 0, d: 2 };
        DG.placeStairs(r0, { sentido: "baja" }, dr);
        const r1 = DG.crossStairs(dr, r0).mapa;
        r0.cursor = { x: 5, y: -1, d: 0 };
        DG.placeCorridor(r0, { largo: 1 });   // above it takes up (5, −1)
        r1.cursor = { x: 5, y: 0, d: 0 };
        equal(DG.stairsDoNotFit(dr, r1, "sube"), "", "unas escaleras que suben a (5, 0) entran aunque arriba, adelante, haya algo");
        DG.placeStairs(r1, { sentido: "sube" }, dr);
        DG.crossStairs(dr, r1);
        const lq = r0.elementos[r0.elementos.length - 1];
        equal([lq.llegada, lq.celdas[0], lq.d, r0.cursor], [true, [5, 0], 1, { x: 6, y: 0, d: 1 }], "si adelante de la llegada hay algo, cae igual en su cuadrado (alineada) y sale hacia un costado");
      }
      // The map grows in the middle of a roll («Enter the hex») and generates a dungeon with its plan (and another level):
      // that does not belong to the roll (it does not appear in its message nor is it deleted on rolling it again); what the roll draws, does.
      {
        const dg = {}, myTurn = DG.createNew(dg, "Mía");
        const mark = DG.mark(dg);
        DG.placeRoom(myTurn, { forma: "cuadrada", ancho: 2, salidas: 1 });
        const beforeGen = DG.mark(dg), gen = DG.createNew(dg, "Tumba");
        gen.generado = "lote1";
        DG.placeStairs(gen, {});
        DG.changeLevel(dg, gen, 1);
        DG.absorb(mark, beforeGen, dg);
        const c = DG.difference(mark, dg);
        equal([c.creados, Object.keys(c.despues)], [[], [myTurn.id]], "lo que generó el mapa al crecer no es de la tirada");
        equal(DG.undoChange(dg, c) && [DG.state(dg).mapas.length, myTurn.elementos.length], [3, 0], "volver a tirar saca solo lo de la tirada");
        // Games from before the fix: those plans are taken off the roll when the game is opened.
        const mark2 = DG.mark(dg);
        DG.placeRoom(myTurn, { forma: "cuadrada", ancho: 2, salidas: 1 });
        const gen2 = DG.createNew(dg, "Cueva");
        gen2.generado = "lote2";
        DG.placeStairs(gen2, {});
        DG.changeLevel(dg, gen2, -1);
        const oldOne = { id: "e1", mazmorra: DG.difference(mark2, dg) }, another = { id: "e2", mazmorra: { actualAntes: null, creados: [gen2.id], pasos: {}, despues: { [gen2.id]: 2 }, desde: { [gen2.id]: 1 } } };
        dg.diario = [oldOne, another];
        equal([DG.dropGeneratedFromRolls(dg), Object.keys(oldOne.mazmorra.despues), oldOne.mazmorra.creados, "mazmorra" in another], [2, [myTurn.id], [], false], "al abrir la partida, a la tirada se le sacan los planos que generó el mapa (y si no queda nada, el cambio entero)");
        equal(DG.dropGeneratedFromRolls({ diario: [{ mazmorra: { creados: ["mz1"], despues: { mz1: 1 } } }] }), 0, "sin mapas de mazmorra no toca nada");
        // If the last thing mentioned is the dungeon and you are already on another one of its levels, you stay there.
        const dl = {}, place = { id: "L1", nombre: "Torre" }, m0 = DG.ofPlace(dl, place, true);
        DG.sync(dl, [place], () => true);
        DG.placeStairs(m0, {});
        const m1 = DG.changeLevel(dl, m0, 2).mapa;
        DG.state(dl).visto = null;
        DG.sync(dl, [place], () => true);
        equal([m1.nivel, m1.nombre, DG.state(dl).actual], [2, "Torre · nivel +2", m1.id], "volver a mencionar la mazmorra no saca del nivel en el que se está");
      }
      // Corridor with a door on the wall: what comes next goes out from that door, not from ahead.
      {
        const dp = {}, pl = DG.createNew(dp, "Lateral");
        DG.placeCorridor(pl, { largo: 2, lado: "der", por_lado: true });
        equal([pl.cursor, pl.salidas.length], [{ x: -1, y: 1, d: 3 }, 2], "pasillo con puerta a la derecha y por_lado: lo próximo sale de la derecha y lo de adelante queda pendiente");
        DG.undo(pl);
        DG.placeCorridor(pl, { largo: 2, lado: "der" });
        equal(pl.cursor, { x: 0, y: 2, d: 2 }, "sin por_lado, sigue de frente");
      }
      // Regular polygons have a flat side against the entrance wall and fill the whole box.
      const plans = ["pentagonal", "hexagonal", "octogonal"].map((fm) => { const p = DG.silhouette(fm).puntos; return [p.filter((q) => Math.abs(q[1]) < 1e-9).length, Math.min(...p.map((q) => q[0])).toFixed(2), Math.max(...p.map((q) => q[0])).toFixed(2), Math.max(...p.map((q) => q[1])).toFixed(2)].join("/"); });
      equal(plans, ["2/0.00/1.00/1.00", "2/0.00/1.00/1.00", "2/0.00/1.00/1.00"], "pentágono, hexágono y octógono: un lado plano en la entrada y tocan los bordes de la caja");
      equal([DG.silhouette("Circular").ellipse, DG.silhouette("Pentagonal").puntos.length, DG.silhouette("de cueva irregular", 3).puntos.length], [true, 5, 14], "siluetas por forma");
      equal(DG.remove(t, t.elementos[0].id) && t.elementos.length, 1, "quitar un elemento");
      const g = DG.createNew(dd, "G");
      const sg = DG.placeRoom(g, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      const before = JSON.stringify(sg.celdas.map((c) => c.join(",")).sort());
      DG.move(g, sg.id, 2, 1);
      equal([sg.celdas[0], g.salidas[0].y, g.puertas[0].x, g.cursor.y], [[3, 1], 3, 2, 3], "mover una sala arrastra sus salidas, su puerta y el origen");
      DG.move(g, sg.id, -2, -1);
      for (let k = 0; k < 4; k++) DG.rotate(g, sg.id);
      equal([JSON.stringify(sg.celdas.map((c) => c.join(",")).sort()), sg.d, g.cursor], [before, 2, { x: 0, y: 2, d: 2 }], "cuatro giros de 90° dejan todo como estaba (celdas, dirección y origen)");
      DG.rotate(g, sg.id);
      equal([M2box(DG, sg), sg.d, g.salidas[0].d], [[2, 3], 3, 3], "un giro de 90°: la caja de 3 × 2 pasa a 2 × 3 y las salidas giran con la sala");
      // Replacing a roll removes what it drew (only once), unless the map changed in some other way later.
      const q2 = testGame([]);
      const a0 = DG.mark(q2.datos);
      DG.placeRoom(DG.current(q2.datos, true), { forma: "cuadrada", ancho: 2 });
      const ch = DG.difference(a0, q2.datos);
      equal([ch.creados.length, Object.values(ch.pasos)], [1, [1]], "una tirada que abre un mapa y coloca una sala: el cambio recuerda el mapa creado");
      const e1 = q2.annotate({ tipo: "jugada", texto: "sala", mazmorra: ch });
      q2.discard(e1.id);
      equal([q2.datos.mazmorras.mapas.length, q2.datos.mazmorras.actual], [0, null], "reemplazar esa tirada borra el mapa que había abierto");
      const m5 = DG.createNew(q2.datos, "M");
      const a1 = DG.mark(q2.datos);
      DG.placeRoom(m5, { forma: "cuadrada", ancho: 2 });
      DG.placeCorridor(m5, { largo: 2 });
      const ch2 = DG.difference(a1, q2.datos);
      const e2 = q2.annotate({ tipo: "jugada", texto: "sala y pasillo", mazmorra: ch2 });
      q2.discard(e2.id);
      equal([m5.elementos.length, q2.datos.mazmorras.mapas.length, e2.mazmorra], [0, 1, undefined], "reemplazar una tirada que colocó dos cosas las saca a las dos y deja el mapa");
      const a2 = DG.mark(q2.datos);
      DG.placeRoom(m5, { forma: "cuadrada", ancho: 2 });
      const e3 = q2.annotate({ tipo: "jugada", texto: "sala", mazmorra: DG.difference(a2, q2.datos) });
      DG.placeCorridor(m5, { largo: 1 });
      q2.discard(e3.id);
      equal(m5.elementos.length, 2, "si después se colocó otra cosa, reemplazar la primera tirada no toca el mapa");
      // Placing without collisions: the room shifts along the wall, moves away with a corridor or, if there is no room, is left marked.
      const block = (map, cells) => map.elementos.push({ id: 900 + map.elementos.length, tipo: "sala", forma: "x", ancho: 1, alto: 1, d: 2, celdas: cells, etiqueta: "X", superpone: false });
      const ds = DG.createNew(dd, "Desliza");
      block(ds, [[1, 0], [2, 0], [1, 1], [2, 1]]);
      const sd = DG.placeRoom(ds, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      equal([sd.superpone, sd.celdas.map((c) => c[0]).sort((a, b) => a - b).filter((x, i, v) => v.indexOf(x) === i), ds.elementos.length], [false, [-2, -1, 0], 2], "una sala que chocaría se corre a lo largo de la pared (la puerta sigue pegada a ella) y no queda superpuesta");
      equal(sd.aviso.includes("corrió"), true, "y avisa que se corrió");
      const dp = DG.createNew(dd, "Aleja");
      block(dp, [-3, -2, -1, 1, 2, 3].map((x) => [x, 1]));
      const sp = DG.placeRoom(dp, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      const connectors = dp.elementos.filter((e) => e.auto);
      equal([sp.superpone, connectors.length, connectors[0] && connectors[0].celdas.length], [false, 1, 2], "si no entra pegada a la puerta, se aleja con un pasillo corto hasta un lugar libre");
      const dq = DG.createNew(dd, "Cerrada");
      block(dq, Array.from({ length: 15 }, (_, i) => [i - 7, 0]).concat(Array.from({ length: 15 }, (_, i) => [i - 7, 1])));
      dq.cursor = { x: 0, y: -1, d: 2 };
      equal(DG.placeRoom(dq, { forma: "cuadrada", ancho: 2 }).superpone, true, "sin ningún lugar posible, la deja donde correspondía marcada como superpuesta");
      const dc = DG.createNew(dd, "Pasillo");
      block(dc, [[0, 3]]);
      const pc = DG.placeCorridor(dc, { largo: 5, giro: "der" });
      equal([pc.celdas.length, pc.aviso.includes("acortó"), dc.salidas.length], [3, true, 0], "un pasillo que choca se acorta hasta ahí, sin giro ni salida adelante");
      dc.cursor = { x: 0, y: 3, d: 2 };
      const hist = dc.historial.length;
      equal([DG.placeCorridor(dc, { largo: 2 }), DG.placeStairs(dc, {}), dc.historial.length], [null, null, hist], "un pasillo o escalera que empieza contra algo ya dibujado no se dibuja (y no deja un paso falso para deshacer)");
      equal(pc.choca, true, "el pasillo que se acortó queda marcado (`choca`): en el plano se une a lo que lo cortó");
      // What goes straight on from a corridor is the same corridor (requested by the player, 2026-12-11): one more segment, with its name.
      {
        const dt = DG.createNew(dd, "Tramos");
        const a = DG.placeCorridor(dt, { largo: 1, lado: "der" });   // it goes straight on (down) and another one goes out to one side
        const b = DG.placeCorridor(dt, { largo: 2, giro: "izq" });
        const c = DG.placeCorridor(dt, { largo: 1 });
        DG.chooseOrigin(dt, dt.salidas.find((q) => q.de === a.id).id);
        const d = DG.placeCorridor(dt, { largo: 1 });
        equal([a.etiqueta, b.etiqueta, b.sigue, c.etiqueta, c.sigue, d.etiqueta, d.sigue], ["P1", "P1", a.id, "P1", a.id, "P2", undefined], "un pasillo que sigue de frente a otro (aunque doble) es un tramo del mismo (P1); el que sale por un costado es otro (P2)");
        equal([DG.firstSegment(dt, c) === a, DG.firstSegment(dt, d) === d], [true, true], "primerTramo: el primer tramo de cada pasillo");
        DG.remove(dt, a.id);
        equal(DG.firstSegment(dt, c) === b, true, "si se borra el primer tramo, el primero pasa a ser el más viejo que queda");
        const ds = DG.createNew(dd, "Tramo y sala");
        DG.placeCorridor(ds, { largo: 1 });
        block(ds, [[-1, 1], [1, 1]]);   // the 2 × 2 room does not fit right against the exit (0, 1): it moves one square away
        const sa = DG.placeRoom(ds, { forma: "cuadrada", ancho: 2 }), auto = ds.elementos.find((e) => e.auto);
        equal([sa.superpone, !!auto, auto && auto.etiqueta, auto && auto.sigue], [false, true, "P1", ds.elementos[0].id], "el pasillo corto que acerca una sala a su lugar también es un tramo del pasillo del que sale");
        // Plans from before: when the game is opened, the corridors that go straight on from another one become its segments (the numbers do not shift).
        const dv = { mazmorras: { actual: "mz1", mapas: [{ id: "mz1", nombre: "Vieja", cursor: { x: 9, y: 9, d: 2 }, salidas: [], puertas: [], sig: 9, historial: [], elementos: [
          { id: 1, tipo: "pasillo", celdas: [[0, 0]], d0: 2, d1: 2, etiqueta: "P1" },
          { id: 2, tipo: "pasillo", celdas: [[0, 1]], d0: 2, d1: 1, etiqueta: "P2" },
          { id: 3, tipo: "pasillo", celdas: [[1, 1], [2, 1]], d0: 1, d1: 1, etiqueta: "P3" },
          { id: 4, tipo: "pasillo", celdas: [[0, 2]], d0: 2, d1: 2, etiqueta: "P4" },
        ] }] } };
        const mv = dv.mazmorras.mapas[0];
        equal([DG.joinOldSegments(dv), mv.elementos.map((e) => e.etiqueta), mv.elementos.map((e) => e.sigue)], [2, ["P1", "P1", "P1", "P4"], [undefined, 1, 1, undefined]], "plano viejo: los pasillos que siguen de frente a otro pasan a ser sus tramos (P4 sale de un costado: queda)");
        mv.cursor = { x: 0, y: 3, d: 2 };
        equal([DG.joinOldSegments(dv), DG.placeCorridor(mv, { largo: 1, etiqueta: undefined }).etiqueta], [0, "P5"], "se hace una sola vez, y un pasillo nuevo toma el número que sigue al mayor (no repite P4)");
      }
      // A corridor that turns (or opens a side) right against something already drawn reaches it: it is joined to that (before, the exit was lost).
      {
        const dj = DG.createNew(dd, "Dobla contra un pasillo");
        dj.elementos.push({ id: dj.sig++, tipo: "pasillo", celdas: [[1, 1], [1, 2]], d0: 2, d1: 2, etiqueta: "X", superpone: false });
        const pc = DG.placeCorridor(dj, { largo: 2, giro: "izq" });
        const qj = dj.puertas.find((q) => q.x === 1 && q.y === 1);
        equal([dj.salidas.length, !!qj, qj && qj.d, qj && qj.abertura, qj && qj.de], [0, true, 3, true, pc.id], "dobla contra otro pasillo: se unen con una abertura (sin puerta), que se va si se borra el pasillo");
        const dk = DG.createNew(dd, "Dobla contra una sala");
        dk.elementos.push({ id: dk.sig++, tipo: "sala", forma: "cuadrada", ancho: 2, alto: 2, d: 2, celdas: [[1, 1], [2, 1], [1, 2], [2, 2]], etiqueta: "S9", superpone: false });
        DG.placeCorridor(dk, { largo: 2, giro: "izq" });
        const qk = dk.puertas.find((q) => q.x === 1 && q.y === 1);
        equal([!!qk, qk && !!qk.abertura], [true, false], "dobla contra una sala: se unen con una puerta");
        const dl = DG.createNew(dd, "Dobla contra escaleras");
        dl.elementos.push({ id: dl.sig++, tipo: "escalera", celdas: [[1, 1]], d: 2, etiqueta: "E9", superpone: false });
        DG.placeCorridor(dl, { largo: 2, giro: "izq" });
        equal([dl.salidas.length, dl.puertas.length], [0, 0], "dobla contra unas escaleras: no se une (entraría por su costado): queda la pared");
        DG.remove(dj, pc.id);
        equal(dj.puertas.some((q) => q.abertura), false, "al borrar el pasillo se va su abertura");
      }
      // The chosen door is respected: even if there are other exits with room, the room does not change its door.
      const da = DG.createNew(dd, "Misma puerta");
      DG.placeRoom(da, { forma: "rectangular", ancho: 3, alto: 2, salidas: 3 });
      da.elementos.push({ id: 950, tipo: "sala", forma: "x", ancho: 1, alto: 1, d: 2, celdas: Array.from({ length: 17 }, (_, i) => i - 8).flatMap((x) => [2, 3, 4, 5, 6, 7, 8].map((y) => [x, y])), etiqueta: "X", superpone: false });
      const originGives = JSON.stringify(da.cursor);
      const so = DG.placeRoom(da, { forma: "cuadrada", ancho: 2 });
      equal([so.superpone, JSON.stringify(so.celdas.map((q) => q[1]).sort()[0]) >= "2", originGives === JSON.stringify({ x: 0, y: 2, d: 2 })], [true, true, true], "si desde la puerta elegida no hay lugar, la sala queda ahí marcada como superpuesta (no se cambia de puerta)");
      // Well-spread exits: one per wall and none where there is no room.
      const dr = DG.createNew(dd, "Reparto");
      DG.placeRoom(dr, { forma: "cuadrada", ancho: 4, salidas: 4 });
      equal(dr.salidas.map((q) => q.d).sort(), [1, 2, 3], "una sala con 4 salidas (la de entrada y 3): una por pared");
      const dw = DG.createNew(dd, "Pared tapada");
      dw.elementos.push({ id: 960, tipo: "sala", forma: "x", ancho: 1, alto: 1, d: 2, celdas: [-3, -4].flatMap((x) => [0, 1, 2, 3].map((y) => [x, y])), etiqueta: "X", superpone: false });
      DG.placeRoom(dw, { forma: "cuadrada", ancho: 4, salidas: 4 });
      equal([dw.salidas.length, dw.salidas.some((q) => q.d === 3)], [3, false], "las salidas no se dejan en una pared que da contra otra sala: se reparten en las otras");
      // Moving an exit along its wall.
      const dm = DG.createNew(dd, "Puerta");
      const sm = DG.placeRoom(dm, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      const exitId = dm.salidas[0].id;
      equal([DG.moveExit(dm, exitId, 1, 2), dm.salidas[0].x, dm.cursor.x], [true, 1, 1], "una salida se corre a otro cuadrado de la misma pared (y el origen la acompaña)");
      equal([DG.moveExit(dm, exitId, 5, 2), DG.moveExit(dm, exitId, 1, 3), sm.id > 0], [false, false, true], "no se puede correr una salida lejos de su pared");
      // Several dungeons: each place has its map and the rolls go to that of the last place mentioned.
      const q3 = testGame([]).datos, stm = DG.state(q3);
      const mA = DG.createNew(q3, "Mina"), mB = DG.createNew(q3, "Cripta");
      const lA = { id: "a", nombre: "mina" }, lB = { id: "b", nombre: "Cripta" };
      equal([DG.sync(q3, [lA]).id === mA.id, mA.lugar, stm.actual === mA.id], [true, "a", true], "al nombrar una mazmorra con mapa (por nombre) las tiradas pasan a su mapa y queda atado al lugar");
      stm.actual = mB.id;
      DG.sync(q3, [lA]);
      equal(stm.actual === mB.id, true, "si lo último mencionado no cambió, no vuelve a cambiar el mapa elegido");
      DG.sync(q3, [lB]);
      equal([stm.actual === mB.id, mB.lugar], [true, "b"], "cambiar a otra mazmorra cambia de mapa");
      equal([DG.sync(q3, [{ id: "z", nombre: "Taberna" }]), stm.actual === mB.id], [null, true], "un lugar sin mapa no cambia nada");
      const lC = { id: "c", nombre: "Torre" }, mC = DG.ofPlace(q3, lC, true);
      equal([mC.lugar, mC.nombre, DG.ofPlace(q3, lC, true) === mC, stm.mapas.length], ["c", "Torre", true, 3], "desde la ficha se abre (o se reusa) el mapa del lugar");
    }

    section("Mazmorra generada entera (Generar, Revelar)");
    {
      const DG = N.dungeon, dg = {};
      const r = DG.createNew(dg, "Gen");
      DG.placeRoom(r, { forma: "cuadrada", ancho: 2, salidas: 3 });   // the entrance: a room with 2 unused exits
      let runsDone = 0;
      const res = await DG.generate(dg, r, { salas: 5, run: async (m) => { runsDone++; DG.placeRoom(m, { forma: "cuadrada", ancho: 2, salidas: 2 }); return { lineas: [{ tipo: "narrado", texto: "Una sala." }, { tipo: "ayuda", texto: "En el plano…" }], ofertas: runsDone === 1 ? [{ intencion: "mz_pasa_algo", parametros: { probabilidad: "improbable" } }] : [] }; } });
      const r1 = DG.find(dg, r.id), everyone = r1.elementos;
      equal([res.salas, everyone.filter((e) => e.tipo === "sala").length, everyone.some((e) => e.superpone), r1.salidas.length, r1.historial.length], [4, 5, false, 0, 0], "generar arma las salas que faltan (5 en total, contando la de entrada), sin superponer nada; lo que sobra queda cerrado y no se deshace de a pedazos");
      equal(await DG.generate(dg, r1, { run: async () => null }), null, "una mazmorra ya generada no se vuelve a generar");
      const v = DG.view(dg, r1);
      equal([v.elementos.length, v.salidas.filter((s) => s.grupo).length, DG.pendingOnes(dg, r1).length], [1, 2, 2], "lo generado queda oculto: se ve la entrada, con sus 2 salidas sin explorar");
      equal(r1.gen.grupos[0].lineas, [{ tipo: "narrado", texto: "Una sala." }], "cada parte guarda lo que dijo su tirada (sin los avisos del plano)");
      equal([r1.gen.grupos[0].ofertas, r1.gen.grupos[1].ofertas], [[{ intencion: "mz_pasa_algo", parametros: { probabilidad: "improbable" } }], undefined], "cada parte guarda lo que su tirada dejó para elegir (ej. «¿Pasa algo?»), para ofrecerlo al revelarla, no al generar");
      const g1 = DG.groupToAdvance(dg, r1);
      equal([g1.x, g1.y], [r1.cursor.x, r1.cursor.y], "lo próximo sale de la salida elegida");
      const deG1 = everyone.filter((e) => e.g === g1.id).length, rv = DG.reveal(dg, r1, g1.id);
      equal([DG.view(dg, r1).elementos.length, rv.grupo.visto, DG.reveal(dg, r1, g1.id)], [1 + deG1, true, null], "revelar muestra lo de esa salida (una sola vez)");
      // Where you are (requested by the player, 2026-12-10): it stays on its own on the last thing revealed; it is changed by tapping something already seen, not something hidden.
      const deG1ult = everyone.filter((e) => e.g === g1.id && !e.auto).pop(), hidden1 = everyone.find((e) => e.g && e.g !== g1.id);
      equal([DG.here(dg, r1), DG.setHere(dg, r1, hidden1.id), DG.here(dg, r1)], [deG1ult.id, false, deG1ult.id], "«estás acá» queda en lo último que se reveló; no se puede poner en algo sin explorar");
      r1.gen.ver = true;
      equal([DG.setHere(dg, r1, hidden1.id), DG.setHere(dg, r1, everyone[0].id), DG.here(dg, r1), r1.aqui], [false, true, everyone[0].id, { mapa: r1.id, el: everyone[0].id }], "ni con «Revelar» se pone en lo no explorado; en algo ya visto, sí (se guarda en el nivel de entrada)");
      r1.gen.ver = false;
      {
        const da = {}, ma = DG.createNew(da, "Aquí"), sa = DG.placeRoom(ma, { forma: "cuadrada", ancho: 2, salidas: 1 });
        equal(DG.here(da, ma), null, "un plano sin «estás acá» no muestra nada");
        DG.setHere(da, ma, sa.id);
        const markA = DG.mark(da), pa = DG.placeCorridor(ma, { largo: 2 });
        DG.setHere(da, ma, pa.id);
        const changedTo = DG.difference(markA, da);
        equal([DG.here(da, ma), DG.undoChange(da, changedTo), DG.here(da, ma)], [pa.id, true, sa.id], "al deshacer una tirada, «estás acá» vuelve a donde estaba");
        DG.setHere(da, ma, sa.id); DG.placeCorridor(ma, { largo: 1 }); const pb = ma.elementos[ma.elementos.length - 1]; DG.setHere(da, ma, pb.id); DG.undo(ma);
        equal(DG.here(da, ma), null, "si lo que marcaba se quitó del plano, no se muestra");
      }
      {
        // Points of interest linked to a room (requested by the player, 2026-12-16).
        const dp = {}, mp = DG.createNew(dp, "Cueva", "L1"), s1 = DG.placeRoom(mp, { forma: "cuadrada", ancho: 2, salidas: 1 });
        const p1 = DG.placeCorridor(mp, { largo: 2 }), s2 = DG.placeRoom(mp, { forma: "cuadrada", ancho: 2, salidas: 1 });
        equal([DG.planOfPlace(dp, "L1") === mp, DG.planOfPlace(dp, "otro"), DG.pointOf(dp, "P1")], [true, null, null], "el plano de un lugar; un lugar sin ligar no está en ninguna sala");
        DG.linkPoint(dp, "P1", mp.id, s1.id); DG.linkPoint(dp, "P2", mp.id, s1.id);
        equal([s1.puntos, DG.pointOf(dp, "P2").el.id], [["P1", "P2"], s1.id], "una sala puede tener varios puntos de interés");
        DG.linkPoint(dp, "P1", mp.id, s2.id);
        equal([s1.puntos, s2.puntos, DG.pointOf(dp, "P1").el.id], [["P2"], ["P1"], s2.id], "al ligarlo a otra sala deja la anterior");
        equal([DG.linkPoint(dp, "P1", mp.id, "no-existe"), DG.pointOf(dp, "P1").el.id], [false, s2.id], "a un elemento que no existe no se liga (y queda donde estaba)");
        DG.linkPoint(dp, "P1", null);
        equal([s2.puntos, DG.pointOf(dp, "P1")], [undefined, null], "sin sala, se desliga");
        DG.linkPoint(dp, "P3", mp.id, p1.id);
        equal(DG.pointOf(dp, "P3").el.id, DG.firstSegment(mp, p1).id, "en un pasillo, va en su primer tramo");
        equal([DG.forgetPoints(dp, (id) => id !== "P2"), s1.puntos], [1, undefined], "un lugar borrado deja su sala");
        DG.linkPoint(dp, "P4", mp.id, s2.id); DG.undo(mp);
        equal([DG.pointOf(dp, "P4"), DG.pointOf(dp, "P3").el.id], [null, DG.firstSegment(mp, p1).id], "si la sala se quita del plano (Deshacer), se lleva sus puntos de interés; lo que queda conserva los suyos");
        const s3 = mp.elementos.find((e) => e.id === s1.id);
        DG.linkPoint(dp, "P5", mp.id, s3.id); DG.remove(mp, s3.id);
        equal(DG.pointOf(dp, "P5"), null, "«Quitar del mapa» se lleva sus puntos de interés");
        DG.undo(mp);
        equal(DG.pointOf(dp, "P5") && DG.pointOf(dp, "P5").el.id, s1.id, "y «Deshacer» los trae de vuelta");
      }
      r1.gen.ver = true;
      const vt = DG.view(dg, r1);
      equal([vt.elementos.length, vt.elementos.filter((e) => e.off).length, everyone.some((e) => e.off)], [everyone.length, everyone.length - 1 - deG1, false], "con «Revelar» se ve todo y lo no explorado va apagado (sin tocar el plano guardado)");
      r1.gen.ver = false;
      equal(DG.view(dg, r1).elementos.length, 1 + deG1, "«Ocultar» vuelve a esconder lo no explorado");

      // If what comes up does not fit, it is rolled again from that exit.
      const dc = {}, rc = DG.createNew(dc, "Choque");
      DG.placeCorridor(rc, { largo: 1 });
      const wallSide = []; for (let x = -20; x <= 20; x++) wallSide.push([x, 3]);
      rc.elementos.push({ id: rc.sig++, tipo: "pasillo", celdas: wallSide, d0: 1, d1: 1, etiqueta: "Pared", superpone: false });
      let attempts = 0;
      await DG.generate(dc, rc, { salas: 0, run: async (m) => { attempts++; if (attempts < 3) DG.placeRoom(m, { forma: "cuadrada", ancho: 10 }); else DG.placeCorridor(m, { largo: 1, ciego: true }); return { lineas: [] }; } });
      const rc1 = DG.find(dc, rc.id);
      equal([attempts, rc1.elementos.some((e) => e.superpone), rc1.elementos.filter((e) => e.g).map((e) => e.tipo)], [3, false, ["pasillo"]], "una sala que no entra se vuelve a tirar hasta que salga algo que entre");

      // If an exit never works, the roll that opened it is also redone.
      const dp = {}, rp = DG.createNew(dp, "Padre");
      let parentItem = 0, child = 0;
      await DG.generate(dp, rp, { salas: 0, run: async (m, s) => {
        if (s.x === 0 && s.y === 0) { parentItem++; DG.placeCorridor(m, { largo: 1, ciego: parentItem > 1 }); return { lineas: [] }; }
        child++; return null;
      } });
      const rp1 = DG.find(dp, rp.id);
      equal([parentItem, child, rp1.gen.grupos.length, rp1.elementos.length, rp1.salidas.length], [2, 4, 1, 1, 0], "un plano vacío empieza por la entrada; si lo que sigue no sale en 4 intentos, se rehace la tirada anterior");

      // An exit that leads right against something already drawn is joined with a door, without rolling.
      const du = {}, ru = DG.createNew(du, "Unir");
      DG.placeCorridor(ru, { largo: 1 });
      ru.elementos.push({ id: ru.sig++, tipo: "sala", forma: "cuadrada", ancho: 2, alto: 1, d: 2, celdas: [[0, 1], [1, 1]], etiqueta: "S9", superpone: false });
      let rolls = 0;
      await DG.generate(du, ru, { salas: 0, run: async () => { rolls++; return null; } });
      const ru1 = DG.find(du, ru.id);
      equal([rolls, ru1.puertas.some((q) => q.x === 0 && q.y === 1 && q.d === 0), ru1.salidas.length], [0, true, 0], "un pasillo que termina justo antes de otra cosa se une a ella con una puerta");
      // …and if it is another corridor, with an opening (without a door).
      const dv = {}, rw = DG.createNew(dv, "Unir pasillos");
      DG.placeCorridor(rw, { largo: 1 });
      rw.elementos.push({ id: rw.sig++, tipo: "pasillo", celdas: [[-1, 1], [0, 1], [1, 1]], d0: 1, d1: 1, etiqueta: "P9", superpone: false });
      await DG.generate(dv, rw, { salas: 0, run: async () => null });
      equal(DG.find(dv, rw.id).puertas.some((q) => q.x === 0 && q.y === 1 && q.d === 0 && q.abertura), true, "un pasillo que termina justo antes de otro pasillo se une a él con una abertura");
      // A corridor that would be shortened (it collides) does not fit: it is rolled again (otherwise, the text would say «it goes on for 15 m and opens in a T» and it would not).
      const dz = {}, rz = DG.createNew(dz, "Sin acortar");
      DG.placeCorridor(rz, { largo: 1 });
      rz.elementos.push({ id: rz.sig++, tipo: "sala", forma: "cuadrada", ancho: 1, alto: 1, d: 2, celdas: [[0, 4]], etiqueta: "S9", superpone: false });
      let rollsZ = 0;
      await DG.generate(dz, rz, { salas: 0, run: async (m) => { rollsZ++; DG.placeCorridor(m, rollsZ === 1 ? { largo: 5, cruce: "T" } : { largo: 1, ciego: true }); return { lineas: [] }; } });
      const rz1 = DG.find(dz, rz.id);
      equal([rollsZ, rz1.elementos.some((e) => e.choca), rz1.elementos.filter((e) => e.g).map((e) => e.celdas.length)], [2, false, [1]], "al generar, un pasillo que choca y se acortaría se vuelve a tirar");
      // A dungeon that starts with stairs not crossed yet (the entrance «Unas escaleras bajan…»): the first thing generated is crossing them.
      {
        const de = {}, re = DG.createNew(de, "Sótanos");
        DG.placeStairs(re, { sentido: "baja" }, de);
        let crossed = 0;
        const res = await DG.generate(de, re, { salas: 1, run: async (m) => { if (DG.crossStairs(de, m)) crossed++; DG.placeRoom(DG.current(de), { forma: "cuadrada", ancho: 2, salidas: 1 }); return { lineas: [] }; } });
        const r1 = DG.find(de, re.id), lvl = DG.levels(de, r1), sv = DG.view(de, r1).salidas;
        equal([crossed, res.salas, lvl.length, r1.salidas.length, r1.puertas.length, sv.length, sv[0] && sv[0].grupo], [1, 1, 2, 0, 0, 1, 1], "unas escaleras de entrada sin cruzar: «Generar» las cruza y sigue en el otro nivel (antes no generaba nada); en el plano queda su salida sin explorar");
      }
      // Corridors stuck to the side of another one (requested by the player, 2026-12-11): when generating they do not fit.
      {
        const pas = (m, cells, d0, d1) => { const e = { id: m.sig++, tipo: "pasillo", celdas: cells, d0, d1, etiqueta: "X", superpone: false }; m.elementos.push(e); return e; };
        const dq = {}, mq = DG.createNew(dq, "Pegados");
        pas(mq, [[1, 0], [1, 1], [1, 2]], 2, 2);
        const pq = DG.placeCorridor(mq, { largo: 3 });
        const dr = {}, mr = DG.createNew(dr, "Punta");
        pas(mr, [[-1, 3], [0, 3], [1, 3]], 1, 1);
        const pr = DG.placeCorridor(mr, { largo: 3, ciego: true });
        const ds2 = {}, ms2 = DG.createNew(ds2, "Dobla y se une");
        pas(ms2, [[1, 1], [1, 2]], 2, 2);
        const ps2 = DG.placeCorridor(ms2, { largo: 2, giro: "izq" });
        equal([DG.sideBySide(mq, [pq]), DG.sideBySide(mr, [pr]), DG.sideBySide(ms2, [ps2])], [true, false, false], "pegado de costado: dos pasillos que corren lado a lado sí; una punta contra el costado de otro o uno que dobla y se une a otro, no");
        const dg2 = {}, rg2 = DG.createNew(dg2, "No pegar");
        DG.placeCorridor(rg2, { largo: 1 });
        pas(rg2, [[1, 2], [1, 3], [1, 4]], 2, 2);
        let rollsP = 0;
        await DG.generate(dg2, rg2, { salas: 0, run: async (m) => { rollsP++; DG.placeCorridor(m, rollsP === 1 ? { largo: 3, ciego: true } : { largo: 1, ciego: true }); return { lineas: [] }; } });
        equal([rollsP, DG.find(dg2, rg2.id).elementos.filter((e) => e.g).map((e) => e.celdas.length)], [2, [1]], "al generar, un pasillo que correría pegado de costado a otro se vuelve a tirar");
      }
      // Stairs and levels when generating (requested by the player, 2026-12-11): stairs have to lead to a room on the level
      // they reach (what is on their side is generated first); no more than one level for every 10 rooms; the only exit is not closed because of that.
      {
        const lower = (d, m, extra) => { DG.placeStairs(m, { sentido: "baja" }, d); DG.crossStairs(d, m); extra(DG.current(d)); };
        const roomsOf = (d, r) => DG.levels(d, DG.find(d, r.id)).reduce((n, m) => n + m.elementos.filter((e) => e.tipo === "sala").length, 0);
        // On the other side, only a dead-end corridor: it does not fit, and that exit is rolled again.
        const da = {}, ra = DG.createNew(da, "Escaleras a nada");
        let na = 0;
        await DG.generate(da, ra, { salas: 0, run: async (m) => { na++; if (na === 1) lower(da, m, (o) => DG.placeCorridor(o, { largo: 1, ciego: true })); else DG.placeRoom(m, { forma: "cuadrada", ancho: 2, salidas: 1 }); return { lineas: [] }; } });
        equal([na, DG.levels(da, DG.find(da, ra.id)).length, roomsOf(da, ra)], [2, 1, 1], "al generar, unas escaleras que del otro lado no llevan a ninguna sala se vuelven a tirar");
        // What is on the other side goes first (before another, older exit above), until a room appears there.
        const db = {}, rb = DG.createNew(db, "Primero lo de abajo");
        DG.placeRoom(rb, { forma: "cuadrada", ancho: 2, salidas: 3 });
        const whereB = [];
        let nb = 0;
        await DG.generate(db, rb, { salas: 0, run: async (m) => { nb++; whereB.push(m.id === rb.id ? "arriba" : "abajo"); if (nb === 1) lower(db, m, (o) => DG.placeCorridor(o, { largo: 1 })); else DG.placeRoom(m, { forma: "cuadrada", ancho: 2, salidas: 1 }); return { lineas: [] }; } });
        equal([whereB, DG.levels(db, DG.find(db, rb.id)).length, roomsOf(db, rb)], [["arriba", "abajo", "arriba"], 2, 3], "al generar, lo que hay del otro lado de unas escaleras se genera antes que las otras salidas, y con una sala allá, entran");
        // A dungeon of 2 rooms has a single level: stairs that would open another one are rolled again.
        const dc = {}, rc = DG.createNew(dc, "Un nivel");
        let nc = 0;
        await DG.generate(dc, rc, { salas: 2, run: async (m) => { nc++; if (nc === 1) lower(dc, m, (o) => DG.placeRoom(o, { forma: "cuadrada", ancho: 2, salidas: 1 })); else DG.placeRoom(m, { forma: "cuadrada", ancho: 2, salidas: nc === 2 ? 2 : 1 }); return { lineas: [] }; } });
        equal([nc, DG.levels(dc, DG.find(dc, rc.id)).length, roomsOf(dc, rc)], [3, 1, 2], "al generar, no más de un nivel cada 10 salas: lo que abriría uno de más se vuelve a tirar");
        // (In placeRoom, «salidas» counts the door it is entered through.) If the only exit always gives stairs, after 4 rolls they fit anyway (otherwise, the dungeon would be left without rooms).
        const dd = {}, rd = DG.createNew(dd, "Única salida");
        let nd = 0;
        await DG.generate(dd, rd, { salas: 2, run: async (m) => { nd++; if (m.id === rd.id) lower(dd, m, (o) => DG.placeRoom(o, { forma: "cuadrada", ancho: 2, salidas: 2 })); else DG.placeRoom(m, { forma: "cuadrada", ancho: 2, salidas: 1 }); return { lineas: [] }; } });
        equal([nd, DG.levels(dd, DG.find(dd, rd.id)).length, roomsOf(dd, rd)], [6, 2, 2], "al generar, si la única salida no entra por el límite de niveles, después de 4 tiradas entra igual");
      }

      // With the real tables and fixed dice (always the same dungeons): 12 dungeons (2 of each type), with nothing overlapping on any level.
      fixedDice(20261230);
      const cx = N.packs.combine(["basico", "exploracion", "palabras", "pnj"]);
      let collisions = 0, withRooms = 0, hereHidden = 0, misaligned = 0, behind = 0, shortenedOnes = 0, otherName = 0, touchingOnes = 0;
      for (let i = 0; i < 14; i++) {
        const tt = ["cueva", "mina", "cripta", "fortaleza", "cloacas", "torre"][i % 6];
        const px = testGame(["basico", "exploracion", "palabras", "pnj"]), mx = new N.Engine(cx, px, fakeUi([]));
        mx.currentPlan = true;
        await mx.execute("mz_nueva", {});
        const rid = DG.state(px.datos).mapas[0].id, r0 = (await mx.execute("mz_generar", { mz_tipo: tt })).resultado || {};
        await DG.generate(px.datos, DG.find(px.datos, rid), { salas: Number(r0.salas) || 0, snapshot: () => JSON.stringify(px.datos.valores), restore: (f) => { px.datos.valores = JSON.parse(f); },
          run: async (mp, s) => { const de = mp.elementos.find((e) => e.id === s.de); return { lineas: (await mx.execute(de && de.tipo === "pasillo" ? "mz_pasillo" : "mz_tras_puerta", { mz_tipo: tt })).lineas }; } });
        const lvl = DG.levels(px.datos, DG.find(px.datos, rid));
        for (const mp of lvl) { const seenOnes = new Set(); for (const e of mp.elementos) { if (e.superpone) collisions++; for (const [x, y] of e.celdas) { if (seenOnes.has(x + "," + y)) collisions++; seenOnes.add(x + "," + y); } } }
        for (const mp of lvl) for (const e of mp.elementos) {
          if (e.choca) shortenedOnes++;
          if (e === mp.elementos[0] && DG.sideBySide(mp, mp.elementos)) touchingOnes++;
          if (e.tipo !== "pasillo") continue;
          const u = e.celdas[e.celdas.length - 1], v = DG.DIR[e.d1];
          if (mp.elementos.some((o) => o.tipo === "pasillo" && o.celdas[0][0] === u[0] + v[0] && o.celdas[0][1] === u[1] + v[1] && o.d0 === e.d1 && o.etiqueta !== e.etiqueta)) otherName++;
        }
        for (const mp of lvl) for (const e of mp.elementos) {
          if (e.tipo !== "escalera" || !e.llegada) continue;
          const o = DG.find(px.datos, e.conecta.mapa), oe = o && o.elementos.find((x) => x.id === e.conecta.el);
          if (!oe || oe.celdas[0][0] !== e.celdas[0][0] || oe.celdas[0][1] !== e.celdas[0][1]) misaligned++;
          const v = DG.DIR[e.d], f = [e.celdas[0][0] + v[0], e.celdas[0][1] + v[1]];
          if (mp.elementos.some((x) => x.tipo === "escalera" && !x.llegada && x.celdas[0][0] === f[0] && x.celdas[0][1] === f[1])) behind++;
        }
        if (lvl.some((mp) => mp.elementos.some((e) => e.tipo === "sala" && e.g))) withRooms++;
        const rz = DG.find(px.datos, rid), mapHere = rz.aqui && lvl.find((mp) => mp.id === rz.aqui.mapa), itemHere = mapHere && mapHere.elementos.find((e) => e.id === rz.aqui.el);
        if (rz.aqui && (!itemHere || itemHere.g)) hereHidden++;
      }
      equal([collisions, withRooms > 6], [0, true], "12 mazmorras generadas con dados fijos (2 de cada tipo): nada superpuesto en ningún nivel");
      equal(hereHidden, 0, "al generar, «estás acá» no se mueve a nada de lo generado (sigue oculto)");
      equal([shortenedOnes, otherName, touchingOnes], [0, 0, 0], "en esas 12 mazmorras ningún pasillo quedó acortado contra algo ni pegado de costado a otro, y lo que sigue de frente a un pasillo lleva su nombre");
      equal([misaligned, behind], [0, 0], "en esas 12 mazmorras, cada llegada cae justo debajo (o encima) de su escalera y nunca hay otras escaleras pegadas adelante");
      U.randomSource = null;   // real dice again
      {
        // «Generate» uses the size that came up when the dungeon was created (requested by the player, 2026-12-11: a «Very small» one came out with 13 rooms
        // because Generate rolled the size again). With «New dungeon»: the size and the number of rooms are left on the plan.
        let distinct = 0, withoutRolling = 0, total = 0, badOnes = 0;
        for (let i = 0; i < 14; i++) {
          const px = testGame(["basico", "exploracion", "palabras", "pnj"]), mx = new N.Engine(cx, px, fakeUi([]));
          mx.currentPlan = true;
          await mx.execute("mz_nueva", { anotar: "si" });
          const rz = DG.state(px.datos).mapas[0], g = await mx.execute("mz_generar", {});
          if (Number(g.resultado.salas) !== Number(rz.datos.salas)) distinct++;
          if (g.lineas.filter((l) => /ya estaba: no se tira/.test(l.texto)).length === (Number(rz.datos.salas) > 0 ? 2 : 1)) withoutRolling++;
          // And the generated dungeon has that number of rooms (or fewer, if they did not fit).
          const rid = rz.id, tt = g.resultado.mz_tipo;
          await DG.generate(px.datos, rz, { salas: Number(g.resultado.salas) || 0, snapshot: () => JSON.stringify(px.datos.valores), restore: (f) => { px.datos.valores = JSON.parse(f); },
            run: async (mp, s) => { const de = mp.elementos.find((e) => e.id === s.de); return { lineas: (await mx.execute(de && de.tipo === "pasillo" ? "mz_pasillo" : "mz_tras_puerta", { mz_tipo: tt })).lineas }; } });
          const n = DG.levels(px.datos, DG.find(px.datos, rid)).reduce((k, mp) => k + mp.elementos.filter((e) => e.tipo === "sala").length, 0);
          if (Number(g.resultado.salas) > 0 && n > Number(g.resultado.salas)) badOnes++;
          total++;
        }
        equal([distinct, withoutRolling, badOnes, total], [0, 14, 0, 14], "«Generar» no vuelve a tirar el tamaño ni la cantidad de salas de «Mazmorra nueva» (14 al azar), y la mazmorra no tiene más salas que esas");
        {
          // No new dungeon is left without a limit (requested by the player, 2026-12-30): the six types with each number of the d20, through
          // «New dungeon» and through the map + «Generate». The number is within what the size says.
          const badL = []; let tried = 0;
          const withType = (t, d) => { const firstOnes = [t, d]; U.randomSource = (n) => (firstOnes.length ? firstOnes.shift() : 1 + Math.floor(Math.random() * n)); };
          const between = (txt, n) => { const m = /\(de (\d+) a (\d+) salas\)/.exec(txt); return !!m && Number(m[1]) > 0 && n >= Number(m[1]) && n <= Number(m[2]); };
          for (let t = 1; t <= 6; t++) for (let d = 1; d <= 20; d++) {
            const pa = testGame(["basico", "exploracion", "palabras", "pnj"]), ma = new N.Engine(cx, pa, fakeUi([]));
            withType(t, d);
            await ma.execute("mz_nueva", { anotar: "si" });
            const ra = DG.state(pa.datos).mapas[0];
            if (!(pa.value("mz_salas") > 0) || pa.value("mz_salas") !== Number(ra.datos.salas) || !between(ra.resumen, Number(ra.datos.salas))) badL.push("nueva " + t + "/" + d);
            const pb = testGame(["basico", "exploracion", "palabras", "pnj"]), mb = new N.Engine(cx, pb, fakeUi([]));
            withType(t, d);
            const g0 = (await mb.execute("mapa_mazmorra", {})).resultado;
            const eb = pb.add("lugares", { nombre: g0.nombre, notas: g0.notas, campos: { tipo: "mazmorra", mz_tipo: g0.mz_tipo } });
            DG.createNew(pb.datos, g0.nombre, eb.id);
            mb.currentPlan = true;
            const gb = await mb.execute("mz_generar", {});
            if (!between(g0.notas, Number(gb.resultado.salas))) badL.push("mapa " + t + "/" + d);
            tried++;
          }
          U.randomSource = null;
          equal([badL, tried], [[], 120], "ningún tipo ni resultado de tamaño queda sin límite (6 tipos × 20 números, por «Mazmorra nueva» y por el mapa)");
        }
        // Those of the map generator: the size is in the sheet's notes («Mazmorra: type. Size»); that one is used and the number is rolled.
        let outOnes = 0, used = 0;
        for (let i = 0; i < 10; i++) {
          const px = testGame(["basico", "exploracion", "palabras", "pnj"]), mx = new N.Engine(cx, px, fakeUi([]));
          const el = px.add("lugares", { nombre: "Cripta", notas: "Mazmorra: cripta. Tumba familiar (de 2 a 4 salas)\nCon algo anotado abajo.", campos: { tipo: "mazmorra", mz_tipo: "cripta" } });
          DG.createNew(px.datos, "Cripta", el.id);
          mx.currentPlan = true;
          const g = await mx.execute("mz_generar", {}), n = Number(g.resultado.salas);
          if (!(n >= 2 && n <= 4)) outOnes++;
          if (g.lineas.some((l) => /Tumba familiar \(de 2 a 4 salas\) \(ya estaba: no se tira\)/.test(l.texto))) used++;
        }
        equal([outOnes, used], [0, 10], "«Generar» en una mazmorra del mapa usa el tamaño de su ficha (Tumba familiar: de 2 a 4 salas)");
        {
          // Old games: a dungeon without a type is built as a Ruined fortress and keeps its size and its limit, even if the table no longer has them.
          const oldWith = async (noteList, rooms) => {
            const pv = testGame(["basico", "exploracion", "palabras", "pnj"]), mv = new N.Engine(cx, pv, fakeUi([]));
            const ev = pv.add("lugares", { nombre: "Vieja", notas: noteList, campos: { tipo: "mazmorra", mz_tipo: "" } });
            const mapV = DG.createNew(pv.datos, "Vieja", ev.id);
            if (rooms) mapV.datos = { salas: rooms };
            mv.currentPlan = true;
            const g = await mv.execute("mz_generar", {});
            return { g, mv, tiro: g.lineas.some((l) => /d20: /.test(l.texto)), salas: Number(g.resultado.salas) };
          };
          const v1 = await oldWith("Mazmorra. Enorme (de 40 a 90 salas)", 51);
          equal([v1.g.resultado.mz_tipo, v1.salas, v1.tiro], ["fortaleza", 51, false], "partida vieja: una mazmorra sin tipo usa Fortaleza en ruinas y conserva sus 51 salas");
          let fail = 0;
          for (let i = 0; i < 20; i++) { const v = await oldWith("Mazmorra. Rara (de 7 a 9 salas)", 0); if (v.tiro || !(v.salas >= 7 && v.salas <= 9)) fail++; }
          equal(fail, 0, "partida vieja: un tamaño que ya no está en la tabla vale igual, y la cantidad sale entre lo que decía");
          const rv = [];
          for (const id of ["mz_pasillo", "mz_sala", "mz_tras_puerta"]) rv.push((await v1.mv.execute(id, { mz_tipo: "neutro" })).lineas.some((l) => /\(Fortaleza en ruinas\)/.test(l.texto)));
          equal(rv, [true, true, true], "partida vieja: Pasillo, Sala y Tras una puerta tiran en la columna de la fortaleza");
        }
        {
          // The five paths by which a dungeon could be left without a limit (requested by the player, 2026-12-30). The limit is
          // saved in each dungeon (`datos.salas` of its entrance plan).
          const newOne = () => { const pc = testGame(["basico", "exploracion", "palabras", "pnj"]); return [pc, new N.Engine(cx, pc, fakeUi([]))]; };
          const con = (pc, noteList, type, drawnOnes, extra) => {
            const el = pc.add("lugares", { nombre: "Honda", notas: noteList, campos: { tipo: "mazmorra", mz_tipo: type } });
            const m = DG.createNew(pc.datos, "Honda", el.id);
            for (let i = 0; i < drawnOnes; i++) m.elementos.push({ id: m.sig++, tipo: "sala", etiqueta: "S" + (i + 1), celdas: [[i * 2, 50]] });
            Object.assign(m, extra || {});
            pc.mention("lugares", "Honda", el.id);
            return [m, el];
          };
          const lim = (m) => Number((m.datos || {}).salas) || 0;
          const range = (m, a, b) => lim(m) >= a && lim(m) <= b;
          {
            const fail = [];
            for (const id of ["mz_sala", "mz_pasillo", "mz_tras_puerta"]) for (let i = 0; i < 6; i++) {
              const [pc, mc] = newOne(), [m] = con(pc, "Mazmorra: cripta. Catacumbas (de 12 a 21 salas)", "cripta", 1);
              const g = await mc.execute(id, {}), l1 = lim(m);
              await mc.execute("mz_sala", {});
              if (!range(m, 12, 21) || l1 !== lim(m) || pc.value("mz_salas") !== l1 || !g.lineas.some((l) => /^Cantidad de salas/.test(l.texto))) fail.push(id + " " + l1 + " " + lim(m));
            }
            equal(fail, [], "camino 1: una mazmorra del mapa, a mano, tira su límite con la primera tirada (entre lo que dice la ficha) y lo conserva");
            const [pc, mc] = newOne(), mp = DG.createNew(pc.datos, "Del mapa");
            mc.fixedMap = mp;
            await mc.execute("mapa_mazmorra_entrada", { mz_tipo: "cripta" });
            mc.fixedMap = null;
            equal([lim(mp), pc.withoutValue("mz_salas")], [0, true], "al dibujar la entrada desde el mapa todavía no se tira el límite: el panel dice «—»");
          }
          {
            const fail = [];
            for (const id of ["mz_sala", "mz_pasillo", "mz_tras_puerta", "mz_escaleras"]) for (const isEmpty of [true, false]) {
              const [pc, mc] = newOne();
              if (isEmpty) DG.createNew(pc.datos, "");
              await mc.execute(id, { texto: "bajo" });
              if (!(lim(DG.state(pc.datos).mapas[0]) > 0)) fail.push(id + " " + isEmpty);
            }
            equal(fail, [], "camino 2: «Mapa nuevo», o tirar Sala, Pasillo, Tras una puerta o Escaleras sin mazmorra, también le da un límite");
          }
          {
            // The largest one of each type, and a normal size with few rooms drawn. Always, at least what is drawn plus 1d6.
            const large = { cueva: [46, 76], mina: [32, 74], cripta: [22, 50], fortaleza: [38, 78], cloacas: [45, 80], torre: [24, 44] };
            const fail = [], sheets = []; let smallOnes = 0;
            for (const [type, [a, b]] of Object.entries(large)) for (const drawing of [0, 1, 5, 6, 30, 90]) for (const id of ["mz_generar", "mz_sala"]) {
              const [pc, mc] = newOne(), [m, el] = con(pc, "Mazmorra: x. Sin límite\nMi nota", type === "fortaleza" ? "" : type, drawing);
              const before = JSON.stringify(m.elementos), g = await mc.execute(id, {});
              const rolled = g.lineas.some((l) => /^Tamaño de la mazmorra .* · d20: /.test(l.texto)), n = lim(m);
              if (rolled !== (drawing <= 5) || (drawing && n < drawing + 1) || (drawing > 5 && !(n >= Math.max(a, drawing + 1) && n <= Math.max(b, drawing + 6)))) fail.push([type, drawing, id, n]);
              if (JSON.stringify(m.elementos.slice(0, drawing)) !== before) fail.push([type, drawing, id, "cambió lo dibujado"]);
              if (/sin límite/i.test(el.notas) || !/salas\)\nMi nota$/.test(el.notas)) sheets.push(el.notas);
              if (drawing <= 5 && n < a) smallOnes++;
            }
            equal(fail, [], "camino 3: una ficha «Sin límite» recibe uno: hasta 5 salas dibujadas, un tamaño de su tipo; con más, el más grande; nunca menos que lo dibujado más 1d6, y lo dibujado no cambia");
            equal([sheets, smallOnes > 10], [[], true], "en la ficha, el tamaño nuevo reemplaza a «Sin límite» y lo demás queda igual");
            const [pc, mc] = newOne(), [m] = con(pc, "Mazmorra: cueva. Sin límite", "cueva", 5);
            U.randomSource = ((q) => () => (q.length ? q.shift() : 1))([1, 1, 6]);   // A pair of grottoes, 1d3 + 2 = 3; 1d6: 6
            await mc.execute("mz_generar", {});
            U.randomSource = null;
            equal(lim(m), 11, "con 5 salas dibujadas y un tamaño de 3, el límite es 5 + 1d6");
          }
          {
            const fail = [];
            for (const [drawing, a, b] of [[2, 3, 76], [8, 46, 76]]) for (const id of ["mz_generar", "mz_pasillo"]) {
              const [pc, mc] = newOne(), [m] = con(pc, "", "cueva", drawing, { datos: { salas: 0 }, resumen: "Tipo: Cueva · Tamaño: Sin límite" });
              await mc.execute(id, {});
              if (!range(m, a, b) || /Sin límite/.test(m.resumen)) fail.push([drawing, id, lim(m), m.resumen]);
            }
            equal(fail, [], "camino 4: un plano que guardó «Sin límite» recibe uno, y la línea bajo su nombre dice el tamaño nuevo");
          }
          {
            const [pc, mc] = newOne(), def = cx.estado.valores.mz_salas;
            await mc.execute("mz_nueva", {});
            for (let i = 0; i < 100; i++) pc.setValue("mz_salas", pc.value("mz_salas", def) - 1, def);
            equal([pc.value("mz_salas"), lim(DG.state(pc.datos).mapas[0])], [1, 1], "camino 5: en el panel, las salas de la mazmorra no bajan de 1");
          }
          {
            // Two dungeons in the same game: each one with its limit and its count (before, the second one changed the limit of the first one).
            const [pc, mc] = newOne();
            await mc.execute("mz_nueva", { anotar: "si" });
            const a = DG.state(pc.datos).mapas[0], elA = pc.list("lugares").find((x) => x.id === a.lugar) || pc.list("lugares")[0];
            pc.setValue("mz_salas", 40, cx.estado.valores.mz_salas); pc.setValue("mz_vistas", 3, cx.estado.valores.mz_vistas);
            const [b, elB] = con(pc, "Mazmorra: cripta. Tumba familiar (de 2 a 4 salas)", "cripta", 1);
            const enB = pc.withoutValue("mz_salas");
            await mc.execute("mz_sala", {});
            const lb = lim(b), vb = pc.value("mz_vistas");
            pc.mention("lugares", elA.nombre, elA.id);
            const lap = [pc.value("mz_salas"), pc.value("mz_vistas")];
            await mc.execute("mz_sala", {});
            const after = [pc.value("mz_salas"), pc.value("mz_vistas") > 3, lim(a), lim(b) === lb];
            pc.mention("lugares", elB.nombre, elB.id);
            equal([enB, lb >= 2 && lb <= 4, vb >= 2, lap, after, pc.value("mz_salas") === lb, pc.value("mz_vistas") === vb], [true, true, true, [40, 3], [40, true, 40, true], true, true], "dos mazmorras en la misma partida no comparten el límite ni las salas vistas");
            await mc.execute("mz_nueva", { anotar: "si" });
            equal([lim(a), lim(b), pc.datos.valores.mz_salas], [40, lb, undefined], "empezar otra tampoco cambia el de las demás");
          }
          {
            // Deleting the sheet's notes before the first roll does not change the size.
            const [pc, mc] = newOne(), [m, el] = con(pc, "Mazmorra: cripta. Catacumbas (de 12 a 21 salas)", "cripta", 1);
            pc.edit("lugares", el.id, { notas: "" });
            const g = await mc.execute("mz_generar", {});
            equal([range(m, 12, 21), g.lineas.some((l) => /d20: /.test(l.texto))], [true, false], "si se borran las notas de la ficha, «Generar» usa el tamaño que decían");
          }
          {
            // Games from before: the value of the whole game goes to the current dungeon only if it matches its size; those already generated have the ones that were built.
            const pass = async (value, noteList) => {
              const [pc] = newOne(), [m] = con(pc, noteList, "cripta", 2);
              pc.datos.valores.mz_salas = value;
              await new N.Engine(cx, pc, fakeUi([])).execute("mz_generar", {});
              return lim(m);
            };
            const another = await pass(60, "Mazmorra: cripta. Catacumbas (de 12 a 21 salas)");
            equal([await pass(17, "Mazmorra: cripta. Catacumbas (de 12 a 21 salas)"), another >= 12 && another <= 21, await pass(33, "")], [17, true, 33], "partida de antes: conserva el límite que tenía; si era de otra mazmorra, no");
            const [pc] = newOne(), [m] = con(pc, "Mazmorra: cueva. Sin límite", "cueva", 9, { gen: { grupos: [] } });
            const mg = new N.Engine(cx, pc, fakeUi([]));
            equal([lim(m), !!mg], [9, true], "una mazmorra «Sin límite» ya generada entera queda con las salas que tiene");
          }
        }
        // If what the sheet says is not a size from the table, it is rolled as always.
        const py = testGame(["basico", "exploracion", "palabras", "pnj"]), my = new N.Engine(cx, py, fakeUi([]));
        const ey = py.add("lugares", { nombre: "Cueva", notas: "Mazmorra: cueva. Cambié esto a mano", campos: { tipo: "mazmorra", mz_tipo: "cueva" } });
        DG.createNew(py.datos, "Cueva", ey.id);
        my.currentPlan = true;
        const gy = await my.execute("mz_generar", {});
        equal(gy.lineas.some((l) => /^Tamaño de la mazmorra \(Cueva\) · d20: \d+ → /.test(l.texto)), true, "si la ficha no dice un tamaño de la tabla, «Generar» lo tira");
      }
      {
        // A real roll (without «Generate») leaves «you are here» on the last thing it drew; replacing it puts it back.
        const pz = testGame(["basico", "exploracion", "palabras", "pnj"]), dg = new N.Engine(cx, pz, fakeUi([]));
        dg.currentPlan = true;
        await dg.execute("mz_nueva", {});
        const beforeZ = DG.mark(pz.datos), hereBeforeZ = DG.here(pz.datos, DG.current(pz.datos));
        await dg.execute("mz_tras_puerta", { mz_tipo: "neutro" });
        const az = DG.current(pz.datos), idz = DG.here(pz.datos, az), elz = idz && az.elementos.find((e) => e.id === idz);
        equal([!!elz, !!elz && !elz.auto, !!elz && elz.id >= (beforeZ.sigs[az.id] || 1)], [true, true, true], "una tirada en el plano deja «estás acá» en algo que dibujó ella");
        const chz = DG.difference(beforeZ, pz.datos);
        DG.undoChange(pz.datos, chz);
        equal(DG.here(pz.datos, DG.current(pz.datos)), hereBeforeZ, "reemplazar esa tirada lo vuelve a donde estaba");
      }
      {
        // Pieces by hand (requested by the player, 2026-12-13): choosing a piece and tapping the plan; +x −x +y −y with the padlock open.
        const dp = {}, mp = DG.createNew(dp, "Piezas"), M2box = (dg, e) => { const b = dg.box(e); return [b.w, b.h]; };
        DG.placeRoom(mp, { forma: "cuadrada", ancho: 2, salidas: 2 });
        const cur0 = Object.assign({}, mp.cursor), wayOut0 = mp.salidas.find((s) => s.x === cur0.x && s.y === cur0.y);
        const rs = DG.placePiece(dp, mp, { tipo: "sala", forma: "circular" }, 10, 10);
        equal([rs.el && rs.el.forma, rs.el && M2box(DG, rs.el), rs.el && rs.el.celdas[0], rs.el && rs.el.movido, mp.cursor], ["circular", [3, 3], [9, 9], true, cur0], "una sala suelta: de 3 × 3, centrada en lo tocado, y la próxima tirada sigue saliendo de donde salía");
        equal(DG.placePiece(dp, mp, { tipo: "pasillo", forma: "recto" }, 10, 10).error ? "ocupado" : "", "ocupado", "un pasillo suelto no va sobre algo ya dibujado");
        const rp = DG.placePiece(dp, mp, { tipo: "pasillo", forma: "T" }, wayOut0.x, wayOut0.y);
        equal([rp.el && rp.el.celdas[0], rp.el && rp.el.d0, rp.el && rp.el.movido, mp.salidas.filter((s) => s.de === (rp.el && rp.el.id)).length], [[wayOut0.x, wayOut0.y], wayOut0.d, undefined, 2], "tocando una salida, el pasillo sale de ahí (unido, con su cruce en T)");
        DG.undo(mp);
        equal([mp.cursor, mp.elementos.length], [cur0, 2], "deshacer lo saca y vuelve el origen a donde estaba");
        rs.el = mp.elementos.find((e) => e.id === rs.el.id);   // «Undo» builds the elements again
        const rq = DG.placePiece(dp, mp, { tipo: "puerta" }, 11, 10, 1);
        equal([rq.puerta && [rq.puerta.x, rq.puerta.y, rq.puerta.d], DG.placePiece(dp, mp, { tipo: "puerta" }, 12, 10, 3).error ? "ya" : ""], [[11, 10, 1], "ya"], "una puerta en el borde tocado (y no dos en el mismo borde, se toque de un lado o del otro)");
        {
          // Choosing a door already placed (requested by the player, 2026-12-13): shifting it along its wall, making it secret, without a leaf or removing it.
          const dq = {}, mq = DG.createNew(dq, "Puertas");
          const sa = DG.placePiece(dq, mq, { tipo: "sala", forma: "cuadrada" }, 10, 10).el;   // 3 × 3, from (9, 9) to (11, 11)
          DG.placePiece(dq, mq, { tipo: "puerta" }, 11, 10, 1);
          equal([!!DG.doorAt(mq, 12, 10, 3), DG.doorSides(mq, DG.doorAt(mq, 11, 10, 1)).map((e) => e && e.id)], [true, [sa.id, null]], "la puerta se encuentra desde los dos lados; de un lado la sala, del otro nada");
          equal([DG.moveDoor(mq, 11, 10, 1, 1, 0), DG.moveDoor(mq, 11, 10, 1, 0, 3)], [null, null], "no se corre de costado ni fuera de la pared");
          const qm = DG.moveDoor(mq, 12, 10, 3, 0, 1);
          equal(qm && [qm.x, qm.y, qm.d], [11, 11, 1], "se corre un cuadrado sobre la misma pared (nombrada desde afuera)");
          equal([DG.secretDoor(mq, 11, 11, 1, true), qm.secreta, DG.secretDoor(mq, 11, 11, 1, true)], [true, true, false], "se hace secreta (y no dos veces)");
          equal([DG.removeDoor(mq, 11, 11, 1, true), qm.abertura, qm.secreta], [true, true, undefined], "sin hoja: queda un paso abierto");
          DG.undo(mq);
          equal([DG.removeDoor(mq, 11, 11, 1), mq.puertas.length], [true, 0], "quitarla la saca del plano");
          DG.undo(mq); DG.undo(mq); DG.undo(mq);
          equal(mq.puertas.map((q) => [q.x, q.y, q.d, !!q.secreta]), [[11, 10, 1, false]], "deshacer la vuelve a donde estaba");
        }
        const rx = DG.placePiece(dp, mp, { tipo: "salida", secreta: true }, 10, 9, 0);
        equal([rx.exit && [rx.exit.x, rx.exit.y, rx.exit.d, rx.exit.secreta, rx.exit.de], mp.cursor], [[10, 8, 0, true, rs.el.id], { x: 10, y: 8, d: 0 }], "un pasaje secreto en la pared tocada, afuera; la próxima tirada sale de ahí");
        equal(DG.placePiece(dp, mp, { tipo: "salida" }, 20, 20, 0).error ? "no" : "", "no", "una salida tiene que ir en la pared de algo");
        const re = DG.placePiece(dp, mp, { tipo: "escalera", sentido: "baja" }, 20, 20);
        equal([re.el && !!re.el.conecta, DG.state(dp).actual, DG.levels(dp, mp).length], [true, mp.id, 2], "unas escaleras que bajan abren el nivel de abajo, sin cambiar de plano");
        // Size of a room: it grows to the right (with its door on that wall) and shrinks without losing what is on the others.
        equal([DG.resize(mp, rs.el.id, "x", 1), M2box(DG, rs.el), rq.puerta.x, rx.exit.x], [true, [4, 3], 12, 10], "+x: la sala crece a la derecha y se lleva la puerta de esa pared");
        DG.resize(mp, rs.el.id, "x", -1); DG.resize(mp, rs.el.id, "x", -1); DG.resize(mp, rs.el.id, "y", 1);
        equal([M2box(DG, rs.el), rs.el.ancho, rs.el.alto, rq.puerta.x, rx.exit.x], [[2, 4], 2, 4, 10, 10], "−x dos veces y +y: 2 × 4, la puerta sigue en la pared derecha");
        equal([DG.resize(mp, rs.el.id, "x", -1), DG.resize(mp, rs.el.id, "x", -1)], [true, false], "no se achica a menos de un cuadrado");
        const rl = DG.placePiece(dp, mp, { tipo: "pasillo", forma: "recto" }, 30, 0);
        const sl = mp.salidas.find((s) => s.de === rl.el.id);
        equal([DG.resize(mp, rl.el.id, "y", 1), DG.resize(mp, rl.el.id, "x", 1), rl.el.celdas.length, sl && [sl.x, sl.y]], [false, true, 4, [34, 0]], "un pasillo se alarga por la punta, solo en su eje, y su salida lo acompaña");
        equal(DG.resize(mp, re.el.id, "x", 1), false, "las escaleras no cambian de tamaño");
      }
      {
        // Hidden passage (requested by the player, 2026-12-12): if the contents of a room or a corridor say «pasaje escondido», the
        // plan adds a secret exit (in another color) on a free wall; on using it, its door is also left secret.
        const ds = {}, ms = DG.createNew(ds, "Secreta"), ss = DG.placeRoom(ms, { forma: "cuadrada", ancho: 3, salidas: 2 });
        const curS = Object.assign({}, ms.cursor), sec = DG.placeSecret(ms);
        equal([sec && { x: sec.x, y: sec.y, d: sec.d, de: sec.de, secreta: sec.secreta }, ms.cursor, ms.salidas.length],
          [{ x: 2, y: 1, d: 1, de: ss.id, secreta: true }, curS, 2], "la salida secreta va en el medio de la pared más lejos de la entrada y de la otra salida; lo próximo sigue saliendo de donde salía");
        DG.chooseOrigin(ms, sec.id);
        const ps = DG.placeCorridor(ms, { largo: 2 }), qs = ms.puertas.find((q) => q.x === 2 && q.y === 1);
        equal([!!ps, qs && qs.d, qs && qs.secreta, qs && !qs.abertura, ms.salidas.some((x) => x.secreta)], [true, 3, true, true, false], "al usarla, la puerta de ese borde queda secreta (con hoja, aunque dé a un pasillo)");
        const mc = DG.createNew(ds, "Ciego");
        DG.placeCorridor(mc, { largo: 2, ciego: true });
        DG.placeSecret(mc);
        equal([mc.cursor, mc.salidas.length], [{ x: 0, y: 2, d: 2 }, 1], "en un pasillo sin salida, el pasaje secreto va al fondo y lo próximo sale de ahí");
        // With the pack: 97-100 of the contents of the room (d100).
        const pq = testGame(["basico", "exploracion", "palabras", "pnj"]), mq = new N.Engine(cx, pq, fakeUi([]));
        mq.currentPlan = true;
        DG.createNew(pq.datos, "Con paquete").datos = { salas: 10 };
        sequence([18, 2, 4, 100]);
        const rq = await mq.execute("mz_sala", { mz_tipo: "neutro" });
        const mpq = DG.current(pq.datos);
        equal([rq.lineas.some((l) => /pasaje escondido/.test(l.texto)), mpq.salidas.filter((x) => x.secreta).length], [true, 1], "«Una pared suena hueca: hay un pasaje escondido» suma la salida secreta en el plano");
        sequence([18, 2, 4, 1]);
        await mq.execute("mz_sala", { mz_tipo: "neutro" });
        equal(DG.current(pq.datos).salidas.filter((x) => x.secreta).length, 1, "otro contenido no suma ninguna");
        U.randomSource = null;   // real dice again
        // «Generate»: what is behind the secret passage is generated right away (otherwise, on reaching the planned rooms it was closed) and its
        // exit and its door are left secret in what is generated too.
        const dg2 = {}, rg = DG.createNew(dg2, "Gen secreta");
        DG.placeRoom(rg, { forma: "cuadrada", ancho: 2, salidas: 2 });
        let ng = 0;
        await DG.generate(dg2, rg, { salas: 3, run: async (m) => { ng++; DG.placeRoom(m, { forma: "cuadrada", ancho: 2, salidas: 1 }); if (ng === 1) DG.placeSecret(m); return { lineas: [] }; } });
        const rg1 = DG.find(dg2, rg.id), gs = rg1.gen.grupos;
        equal([gs.length, gs.map((g) => !!g.secreta), rg1.puertas.filter((q) => q.secreta).map((q) => q.g)], [2, [false, true], [2]], "al generar, la sala de detrás del pasaje secreto sale enseguida y su puerta queda secreta");
        const vs0 = DG.view(dg2, rg1).salidas.filter((x) => x.secreta).length;
        DG.reveal(dg2, rg1, 1);
        const vs1 = DG.view(dg2, rg1).salidas.filter((x) => x.secreta).length;
        equal([vs0, vs1, DG.view(dg2, rg1).puertas.some((q) => q.secreta)], [0, 1, false], "la salida secreta aparece al explorar la sala que la tiene; su puerta, al explorar lo de detrás");
      }
      {
        // Two dungeons with the same name (bug found by the player, 2026-12-10: «Behind a door» in a Mine drew the room in another
        // Mine). From the sheet of the second one, the roll goes to its plan and not to that of the first one with the same name.
        const pd = testGame(["basico", "exploracion", "palabras", "pnj"]), md = new N.Engine(cx, pd, fakeUi([]));
        const l1 = pd.add("lugares", { nombre: "Mina", campos: { tipo: "mazmorra" } }), l2 = pd.add("lugares", { nombre: "Mina", campos: { tipo: "mazmorra" } });
        const m1 = DG.ofPlace(pd.datos, l1, true), m2 = DG.ofPlace(pd.datos, l2, true);
        DG.placeCorridor(m1, { largo: 2 });
        DG.placeCorridor(m2, { largo: 1 });
        const n1 = m1.elementos.length, n2 = m2.elementos.length;
        pd.mention("lugares", pd.uniqueName("lugares", l2), l2.id);   // what a button on the sheet of the second one does
        await md.execute("mz_tras_puerta", { mz_tipo: "mina" });
        equal([DG.find(pd.datos, m1.id).elementos.length === n1, DG.find(pd.datos, m2.id).elementos.length > n2], [true, true], "dos mazmorras con el mismo nombre: la tirada lanzada desde la ficha de una va a su plano, no al de la otra");
        equal([pd.find("lugares", "Mina") === l2, pd.last("lugares") === l2], [true, true], "con dos que se llaman igual, nombrarlo es hablar del último mencionado");
        pd.mention("lugares", "mina");
        equal(pd.last("lugares") === l2, true, "nombrarlo otra vez por su nombre (sin decir cuál) sigue en el mismo");
        pd.mention("lugares", "Otra cosa");
        equal([pd.datos.ultimosId.lugares, pd.find("lugares", "Mina") === l1], [undefined, true], "al mencionar otro nombre se olvida cuál era: sin saberlo, vale el primero con ese nombre");
      }
      // The look of the plan (requested by the player, 2026-12-10): the pack says which drawing style goes with each type.
      const est = Object.values(cx.estado.listas).map((l) => l.mapa && l.mapa.mazmorra && l.mapa.mazmorra.estilos).find(Boolean) || {};
      equal([est.campo, est.defecto, (est.valores || {}).cueva, (est.valores || {}).mina, (est.valores || {}).cripta], ["mz_tipo", "piedra", "cueva", "cueva", undefined], "estilo del plano: Cueva y Mina con borde rayado; el resto, paredes de piedra");
    }

    section("Mazmorra");
    const m2 = new N.Engine(c, p, fakeUi([]));
    // Cave (d6: 1), network of caverns (d20: 12 → 2d4+4 = 10), the entrance leads to a cavern (d10: 8): cavern 1d6+1 (d20: 6; 1d6: 4), 3 exits, contents: a danger (d100: 70), two words from Dungeons (1, 2).
    sequence([1, 12, 2, 4, 8, 6, 4, 3, 70, 1, 2]);
    r = await m2.execute("mz_nueva", {});
    equal([p.value("mz_salas"), p.value("mz_vistas")], [10, 1], "red de cavernas: 2d4+4 = 10 salas; entrar en la primera la cuenta");
    equal(r.lineas.map((l) => l.texto).slice(0, 2), ["Tipo de mazmorra · d6: 1 → Cueva", "Tamaño de la mazmorra (Cueva) · d20: 12 → Red de cavernas (de 6 a 12 salas)"], "mazmorra nueva: primero el tipo y después el tamaño, que depende del tipo");
    equal(r.lineas.map((l) => l.texto).find((t) => t.startsWith("Cantidad de salas")), "Cantidad de salas · 2d4+4: 6 + 4 → 10 salas", "mazmorra nueva: en las tiradas dice cuántas salas salieron");
    const narratedText = (res) => res.lineas.filter((l) => l.tipo === "narrado").map((l) => l.texto);
    equal(narratedText(r), ["Cueva, red de cavernas (de 6 a 12 salas).", "La boca se abre directo a una caverna.", "Caverna irregular, de 15 m de ancho, más o menos; tiene 3 salidas.", "Contenido de la sala: Hongos o musgo que brillan.", "Cómo es: Antiguo / Acogedor."], "mazmorra nueva: todo lo importante (entrada, forma, medidas y contenido de la primera sala) está en el texto");
    equal(r.sugerencias.map((s) => s.lista + ": " + s.nombre), ["lugares: Cueva"], "la mazmorra se sugiere como lugar");
    equal([r.sugerencias[0].campos.tipo, r.sugerencias[0].campos.mz_tipo], ["mazmorra", "cueva"], "la mazmorra se sugiere con Tipo de lugar «Mazmorra» y su Tipo de mazmorra");
    equal(r.lineas.filter((l) => l.tipo !== "narrado").map((l) => l.texto.split(" · ")[0]).slice(-5), ["Entrada de la mazmorra (Cueva)", "Sala (Cueva)", "Medida de la sala (× 3 m)", "Salidas de la sala", "Contenido de la sala (Cueva)", "Palabras: Aspecto", "Palabras: Ánimo"].slice(-5), "la entrada le pasa el tipo a lo que encadena: la sala y su contenido salen de la columna de la cueva");
    {
      // What came up when each thing was drawn is kept in it (requested by the player, 2026-12-12): the entrance in the plan and the contents in the room.
      const dgN = N.dungeon.current(p.datos);
      equal([dgN.notas, dgN.elementos[0].notas], [["La boca se abre directo a una caverna."], ["Contenido de la sala: Hongos o musgo que brillan.", "Cómo es: Antiguo / Acogedor."]], "el plano guarda lo de la entrada, y la sala lo suyo (contenido y detalle), sin mezclar la descripción de la sala con la entrada");
    }
    r = await ev("mz_sala", {}, [1, 2, 3, 4, 61, 1, 2]);
    const cont5 = "Un salón con restos de muebles.";
    equal(r.lineas.map((l) => l.texto), ["Sala (Fortaleza en ruinas) · d20: 1 → Salón rectangular: (1d6 + 2) × (1d8 + 2) cuadrados de 3 m; salidas: 1d6", "Medida de la sala (× 3 m) · 1d6: 2", "Otra medida de la sala (× 3 m) · 1d8: 3", "Salidas de la sala · 1d6: 4",
      "Salón rectangular, de 12 m por 15 m; tiene 4 salidas.", "Contenido de la sala (Fortaleza en ruinas) · d100: 61 → " + cont5, "Contenido de la sala: " + cont5, "Palabras: Aspecto · d40: 1 → Antiguo", "Palabras: Ánimo · d40: 2 → Acogedor", "Cómo es: Antiguo / Acogedor."], "sala de una mazmorra sin anotar (sin tipo): forma, medidas, salidas y contenido (un rasgo, con dos palabras de cómo es), y las frases que lo cuentan");
    r = await ev("mz_sala", {}, [4, 3, 3, 5, 1, 2]);
    equal(narratedText(r)[0], "Sala cuadrada, de 15 m de lado; tiene 3 salidas.", "sala cuadrada: (1d6+2) × 3 m de lado");
    r = await ev("mz_sala", {}, [16, 2, 1, 1]);
    equal(narratedText(r)[0], "Sala de guardia octogonal, de 9 m de lado a lado; tiene 1 salida.", "octógono: 1d4 − 1 salidas, mínimo 1");
    {
      // «Contents of the room» redone (2026-12-15): in each type, half nothing (a phrase of its own), 6 features of its own, what is common and the passage.
      const tc = c.tablas.xp_mz_sala_contenido, types = Object.keys(tc.celdas);
      const features = types.map((k) => tc.celdas[k].entradas.filter((e) => (e.luego || []).some((l) => l.llamar === "xp_pal_como")).length);
      const nothing = types.map((k) => tc.celdas[k].entradas[0].rango + " " + /sin nada que destaque\.$/.test(tc.celdas[k].entradas[0].texto));
      const passage = types.map((k) => !!tc.celdas[k].entradas[tc.celdas[k].entradas.length - 1].datos.secreta);
      equal([types.length, features, nothing.every((x) => x === "1-50 true"), passage.every(Boolean), new Set(types.map((k) => tc.celdas[k].entradas[1].texto)).size],
        [6, [6, 6, 6, 6, 6, 6], true, true, 6], "Contenido de la sala: cada tipo con su «nada» (1-50), seis rasgos propios con cómo es, y el pasaje escondido");
    }
    r = await ev("mz_sala", {}, [4, 1, 1, 1]);
    equal(narratedText(r), ["Sala cuadrada, de 9 m de lado; tiene 1 salida.", "Contenido de la sala: Muros de piedra y restos de su antiguo uso, sin nada que destaque."], "sala cuadrada de 1d6+2, vacía (la frase de «nada» es propia del tipo)");
    const offr = (res) => (res.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad);
    equal([offr(r), r.lineas.some((l) => /^Oráculo/.test(l.texto)), /mazmorra está habitada/.test(r.ofertas[0].aviso)], [["mz_pasa_algo:improbable"], false, true],
      "al entrar en una sala no se tira «¿Pasa algo?»: queda ofrecido debajo, con la probabilidad sugerida de la sala (Improbable) y el aviso de qué puede cambiarla");
    p.datos.opciones.mz_prob_sala = "probable";
    r = await ev("mz_sala", {}, [4, 1, 1, 1]);
    equal(offr(r), ["mz_pasa_algo:probable"], "la probabilidad sugerida de la sala sale de Opciones");
    delete p.datos.opciones.mz_prob_sala;
    // The type of the dungeon comes from its sheet: a dungeon written down as a crypt rolls on the crypt column.
    {
      const before = (p.datos.ultimos || {}).lugares, stz = N.dungeon.state(p.datos), mapBefore = stz.actual;
      const cr = p.add("lugares", { nombre: "Cripta del Eco", campos: { tipo: "mazmorra", mz_tipo: "cripta" } });
      p.mention("lugares", "Cripta del Eco");
      N.dungeon.createNew(p.datos, "Cripta del Eco", cr.id).datos = { salas: 10 };
      r = await ev("mz_sala", {}, [18, 1, 2, 56, 1, 2]);
      equal([r.lineas[0].texto.split(" · ")[0], narratedText(r)], ["Sala (Cripta)", ["Celda cuadrada, de 6 m de lado; tiene 2 salidas.", "Contenido de la sala: Un sarcófago o una tumba principal.", "Cómo es: Antiguo / Acogedor."]], "una mazmorra con Tipo de mazmorra en la ficha usa las tablas de ese tipo (sala y rasgo propio de la cripta)");
      r = await ev("mz_pasillo", {}, [1, 1, 1, 4, 18, 1, 2, 1]);
      equal([r.lineas[0].texto.split(" · ")[0], narratedText(r)[0]], ["Pasillo (Cripta)", "A 6 m, una puerta de piedra."], "el pasillo también: en una cripta hay muchas puertas");
      equal([narratedText(r).slice(2, 4), (r.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad)], [["Una cámara.", "Celda cuadrada, de 6 m de lado; tiene 2 salidas."], ["mz_pasa_algo:improbable"]], "un pasillo que lleva a una sala: «¿Pasa algo?» queda ofrecido una sola vez, con la probabilidad de la sala");
      p.drop("lugares", cr.id);
      stz.mapas = stz.mapas.filter((m) => m.nombre !== "Cripta del Eco"); stz.actual = mapBefore; if (p.datos.ultimos) p.datos.ultimos.lugares = before;
    }
    p.setValue("mz_salas", 2, c.estado.valores.mz_salas); p.setValue("mz_vistas", 2, c.estado.valores.mz_vistas);
    r = await ev("mz_sala", {}, [4, 1, 1, 1]);
    equal([r.lineas[0].tipo, r.lineas[0].texto.startsWith("Con esta sala pasás el total de la mazmorra")], ["ayuda", true], "al pasar el total de salas avisa que las salidas que faltan se toman como cerradas");
    // As long as there are rooms left, a room or a corridor that would close the last unexplored exit is rolled again.
    {
      const stz = N.dungeon.state(p.datos), mapBefore = stz.actual;
      const newPlan = (rooms, seenOnes) => { N.dungeon.createNew(p.datos, "Prueba de salidas").datos = { salas: rooms, vistas: seenOnes }; };
      newPlan(10, 0);
      r = await ev("mz_sala", {}, [1, 2, 3, 1, 4, 5, 1, 2]);
      equal(r.lineas.find((l) => l.texto.startsWith("Salidas de la sala")).texto, "Salidas de la sala · 1d6: 1 [se vuelve a tirar: quedan 9 salas por ver y no hay otra salida sin explorar] → 4", "sala sin salidas nuevas cuando no hay otra salida y quedan salas: se vuelve a tirar");
      equal(narratedText(r)[0], "Salón rectangular, de 12 m por 15 m; tiene 4 salidas.", "la sala usa las salidas de la nueva tirada");
      r = await ev("mz_sala", {}, [1, 2, 3, 1, 5, 1, 2]);
      equal(r.lineas.find((l) => l.texto.startsWith("Salidas de la sala")).texto, "Salidas de la sala · 1d6: 1", "si quedan otras salidas sin explorar, una sala sin salidas nuevas vale");
      newPlan(10, 2);
      r = await ev("mz_pasillo", {}, [9, 7, 1, 1]);
      equal((r.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad), ["mz_pasa_algo:muy_improbable"], "al recorrer un pasillo queda ofrecido «¿Pasa algo?», con la probabilidad del pasillo (Muy improbable, más baja que la de la sala)");
      const lp = r.lineas[0].texto;
      equal([lp.startsWith("Pasillo (Fortaleza en ruinas) · d20: 9 [Un derrumbe corta el pasillo: no hay salida."), lp.includes("se vuelve a tirar: quedan 8 salas por ver y no hay otra salida sin explorar] → 7 → El pasillo dobla a la izquierda."), narratedText(r)[0]], [true, true, "El pasillo dobla a la izquierda."], "pasillo sin salida cuando no hay otra salida y quedan salas: se vuelve a tirar");
      newPlan(2, 2);
      r = await ev("mz_pasillo", {}, [9, 1, 1]);
      equal(narratedText(r)[0], "Un derrumbe corta el pasillo: no hay salida.", "con todas las salas vistas, el pasillo sin salida queda");
      stz.mapas = stz.mapas.filter((m) => m.nombre !== "Prueba de salidas"); stz.actual = mapBefore;
    }
    p.setValue("mz_salas", 99, c.estado.valores.mz_salas);   // it must not reach the limit in what follows
    r = await ev("mz_pasillo", {}, [1, 2, 89, 100, 7, 8]);
    equal(r.lineas.map((l) => l.texto), ["Pasillo (Fortaleza en ruinas) · d20: 1 → El pasillo sigue recto 1d4 × 3 m.", "Medida del pasillo (× 3 m) · 1d4: 2", "El pasillo sigue recto 6 m.", "Contenido de la sala (Fortaleza en ruinas) · d100: 89 y 100, el menor: 89 → Hay una trampa.", "Contenido del pasillo: Hay una trampa.", "Trampas · d100: 7 → Rodillo", "Trampas · d100: 8 → Rampa", "Trampa: Rodillo / Rampa."], "pasillo: medida tirada, contenido (el de la sala, el menor de dos tiradas: la línea muestra las dos) y lo que encadena (una trampa) están en el texto");
    {
      const dgP = N.dungeon.current(p.datos);
      equal(dgP.elementos[dgP.elementos.length - 1].notas, ["Contenido del pasillo: Hay una trampa.", "Trampa: Rodillo / Rampa."], "el pasillo guarda su contenido y lo que encadena");
    }
    r = await ev("mz_pasillo", { mz_tipo: "mina" }, [18, 1, 1, 1]);
    equal(narratedText(r)[0], "La galería se angosta a 1,5 m de ancho.", "pasillo que se angosta: mínimo 1,5 m");
    equal(r.lineas.some((l) => l.texto === "Medida del pasillo (× 0,5 m) · 1d3: 1"), true, "el pasillo angosto se mide en medios metros");
    for (const [n, m] of [[2, "2"], [3, "2,5"]]) { r = await ev("mz_pasillo", { mz_tipo: "mina" }, [18, n, 1, 1]); equal(narratedText(r)[0], "La galería se angosta a " + m + " m de ancho.", "pasillo que se angosta con " + n + ": " + m + " m, menos que uno común (3 m)"); }
    r = await ev("mz_pasillo", {}, [18, 1, 1, 1]);
    equal(narratedText(r)[0], "El pasillo se ensancha a 6 m de ancho.", "pasillo que se ensancha: 1d3+1 cuadrados, siempre más ancho que uno común");
    r = await ev("mz_pasillo", {}, [7, 1, 1]);
    equal([narratedText(r)[0], narratedText(r)[1].startsWith("Contenido del pasillo: ")], ["El pasillo dobla a la izquierda.", true], "pasillo sin medida: el texto usa el de la tabla");
    r = await ev("mz_pasillo", {}, [16, 1, 1, 17, 1, 2, 61, 1, 2]);
    equal(r.lineas.map((l) => l.tipo === "narrado" ? "(frase)" : l.texto.split(" · ")[0]), ["Pasillo (Fortaleza en ruinas)", "(frase)", "Contenido de la sala (Fortaleza en ruinas)", "(frase)", "Sala (Fortaleza en ruinas)", "Medida de la sala (× 3 m)", "Salidas de la sala", "(frase)", "Contenido de la sala (Fortaleza en ruinas)", "(frase)", "Palabras: Aspecto", "Palabras: Ánimo", "(frase)"], "un pasillo que termina en una sala: cuenta el pasillo y su contenido, y después tira la sala (desde el 2026-12-15; antes, el contenido del pasillo iba al final)");
    {
      // The hidden passage of a corridor that leads to a room is left in the corridor (before, it was drawn in the room, because the
      // contents of the corridor were rolled after it).
      const stz2 = N.dungeon.state(p.datos), before2 = stz2.actual;
      N.dungeon.createNew(p.datos, "Prueba de pasaje en pasillo").datos = { salas: 10 };
      r = await ev("mz_pasillo", {}, [16, 97, 100, 17, 1, 2, 1, 1, 1]);
      const mq = N.dungeon.current(p.datos), pas = mq.elementos.find((e) => e.tipo === "pasillo"), wayOut = mq.elementos.find((e) => e.tipo === "sala");
      const sec = mq.salidas.filter((x) => x.secreta);
      equal([narratedText(r)[1], !!pas, !!wayOut, sec.length, sec.length ? sec[0].de === pas.id : null], ["Contenido del pasillo: Una pared suena hueca: hay un pasaje escondido.", true, true, 1, true],
        "un pasillo que lleva a una sala: si su contenido es un pasaje escondido, la salida secreta queda en el pasillo, no en la sala");
      stz2.mapas = stz2.mapas.filter((m) => m.nombre !== "Prueba de pasaje en pasillo"); stz2.actual = before2;
    }
    r = await ev("xp_mz_tras_puerta", {}, [1, 7, 1, 1]);
    equal(r.lineas.map((l) => l.texto.split(" · ")[0]).slice(0, 2), ["Qué hay tras una puerta (Fortaleza en ruinas)", "Un pasillo."], "puerta (no hay tabla de puerta): directo a qué hay del otro lado");
    // What is on the other side of stairs goes on the plan of that level, not behind another door of the plan above.
    {
      const stz = N.dungeon.state(p.datos), mapBefore = stz.actual;
      const above = Object.assign(N.dungeon.createNew(p.datos, "Prueba de niveles"), { datos: { salas: 10 } });
      N.dungeon.placeRoom(above, { forma: "cuadrada", ancho: 2, salidas: 3 });
      const exitsAbove = above.salidas.length;
      // Stairs given by a roll are only shown (they say whether they go up or down); they are crossed with the next roll (requested by the player, 2026-12-10).
      r = await ev("mz_tras_puerta", {}, [5]);
      equal([N.dungeon.current(p.datos).nombre, above.elementos.map((e) => e.tipo), above.elementos[1].sentido, (r.botones || []).length], ["Prueba de niveles", ["sala", "escalera"], "baja", 0], "tras una puerta → escaleras que bajan: se dibujan con su sentido y el nivel no cambia solo");
      r = await ev("mz_tras_puerta", {}, [1, 7, 1, 1]);
      const below = N.dungeon.current(p.datos);
      equal([below.nombre, below.elementos.map((e) => e.tipo), above.elementos.map((e) => e.tipo), above.salidas.length], ["Prueba de niveles · nivel −1", ["escalera", "pasillo"], ["sala", "escalera"], exitsAbove - 1], "la tirada siguiente cruza las escaleras: el pasillo va en el plano del nivel −1, pegado a la escalera (y no dibuja otra puerta)");
      equal(r.lineas.some((l) => l.texto === "Plano: lo que sigue se dibuja en «Prueba de niveles · nivel −1» (plano nuevo)."), true, "el texto avisa en qué plano sigue");
      // Door on the wall of the corridor: what is behind goes out from that wall.
      const lat = Object.assign(N.dungeon.createNew(p.datos, "Prueba de niveles lateral"), { datos: { salas: 10 } });
      r = await ev("mz_pasillo", {}, [6, 1, 1, 7, 17, 1, 2, 5, 1, 2]);
      const room = lat.elementos.find((e) => e.tipo === "sala");
      equal([lat.elementos[0].tipo, room && room.d, lat.puertas.some((q) => q.x === -1 && q.y === 0 && q.d === 1), lat.salidas.some((q) => q.x === 0 && q.y === 1 && q.d === 2)], ["pasillo", 3, true, true], "puerta en la pared derecha del pasillo: se marca y la sala de atrás sale de ese costado (lo de adelante queda pendiente)");
      stz.mapas = stz.mapas.filter((m) => !m.nombre.startsWith("Prueba de niveles")); stz.actual = mapBefore;
    }
    // Stairs the player found (2026-12-09): they go up or down according to the phrase; if it does not say, it asks. They change one level and then comes what is behind a door.
    {
      const stz = N.dungeon.state(p.datos), mapBefore = stz.actual;
      N.dungeon.createNew(p.datos, "Prueba de escaleras").datos = { salas: 10 };
      r = await ev("mz_escaleras", { texto: "Subo por las escaleras" }, [1, 7, 1, 1]);
      equal([N.dungeon.current(p.datos).nombre, narratedText(r).slice(0, 2)], ["Prueba de escaleras · nivel +1", ["Subís un nivel.", "Un pasillo."]], "«subo las escaleras»: un nivel arriba y qué hay al llegar");
      let quest = "";
      r = await ev("mz_escaleras", {}, [1, 7, 1, 1], { question: async (q) => { quest = q.texto; return "baja"; } });
      equal([quest, N.dungeon.current(p.datos).nombre, narratedText(r)[0]], ["¿Subís o bajás?", "Prueba de escaleras", "Bajás un nivel."], "escaleras sin decir para dónde: pregunta, y al bajar vuelve al nivel de entrada");
      stz.mapas = stz.mapas.filter((m) => !m.nombre.startsWith("Prueba de escaleras")); stz.actual = mapBefore;
    }
    r = await ev("mz_evento", {}, [30]);
    equal(/^Oráculo de sí\/no \(Probable/.test(r.lineas[0].texto), true, "¿Pasa algo? en la mazmorra: pregunta al oráculo con Probable por defecto");
    {
      const maps = N.dungeon.state(p.datos).mapas, m0 = maps[0];
      equal([maps.length >= 1, m0.nombre, m0.elementos.some((e) => e.tipo === "sala"), m0.elementos.some((e) => e.tipo === "pasillo")], [true, "Cueva", true, true], "las tiradas de la mazmorra dibujan el mapa (se abre con «Mazmorra nueva», con su sala y su pasillo)");
    }

    section("Viaje casilla por casilla y mazmorras al explorar");
    const narr2 = (res) => res.lineas.filter((l) => l.tipo === "narrado").map((l) => l.texto);
    const ofv = (res) => (res.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad);
    r = await ev("vj_entrar", { lugar: "Bosque Negro", explorar: "no" }, [50]);
    equal([narr2(r), r.lineas.some((l) => /^Oráculo/.test(l.texto)), r.lineas.some((l) => /^Terreno de la casilla/.test(l.texto)), ofv(r), /zona es peligrosa/.test(r.ofertas[0].aviso)],
      [["Entrás en Bosque Negro: cruzar esta casilla lleva unas 12 horas (terreno muy difícil)."], false, false, ["vj_pasa_algo:muy_improbable"], true], "entrar sin explorar: tiempo según el terreno (pantano = 12 h); «¿Pasa algo?» no se tira: queda ofrecido con la probabilidad sugerida (Muy improbable por defecto) y su aviso");
    r = await ev("vj_entrar", { lugar: "Bosque Negro" }, [1]);
    const iTer = r.lineas.findIndex((l) => l.texto === "Terreno de la casilla (Pantano) · d100: 1 → Agua hasta los tobillos, niebla baja e insectos");
    equal([iTer >= 0, ofv(r)], [true, ["vj_pasa_algo:muy_improbable"]], "entrar en la casilla también explora su terreno, y deja «¿Pasa algo?» para elegir y tirar");
    r = await ev("vj_entrar", { terreno: "pradera", explorar: "no" }, [50]);
    equal(narr2(r)[0], "Cruzar esta casilla lleva unas 3 horas (terreno fácil).", "pradera = 3 horas");
    r = await ev("vj_entrar", { terreno: "mar", explorar: "no" }, [50]);
    equal(ofv(r), ["vj_pasa_algo:casi_imposible"], "entrar en una casilla de mar: «¿Pasa algo?» ofrecido con la probabilidad del mar (Casi imposible por defecto)");
    equal(narr2(r)[0], "Cruzar esta casilla lleva unas 3 horas (en barco).", "mar = 3 horas (en barco)");
    r = await ev("exp_terreno", { terreno: "mar" }, [1]);
    equal([r.lineas.some((l) => l.texto === "Explorar el mar · d100: 1 → Mar abierto, nada a la vista"), narr2(r).includes("Navegás por el mar: mar abierto, nada a la vista.")], [true, true], "explorar en el mar usa su propia tabla («Explorar el mar»)");
    r = await ev("exp_terreno", { terreno: "mar" }, [90]);
    equal(narr2(r).includes("Navegás por el mar: mar abierto, nada a la vista."), true, "explorar el mar: hasta 90 no hay nada");
    r = await ev("exp_terreno", { terreno: "mar" }, [95]);
    equal(narr2(r).includes("Navegás por el mar: restos de un naufragio (flotando o encallados)."), true, "explorar el mar: un hallazgo (naufragio)");
    r = await ev("vj_entrar", { terreno: "montanas", explorar: "no" }, [50]);
    equal(ofv(r), ["vj_pasa_algo:casi_imposible"], "entrar en una casilla de montañas: «¿Pasa algo?» ofrecido con la probabilidad de montañas (Casi imposible por defecto)");
    r = await ev("vj_evento", {}, [92, 1, 1]);
    equal([narr2(r).includes("¿Pasa algo? Sí."), r.lineas.some((l) => /^Palabras: Aspecto/.test(l.texto)), r.lineas.some((l) => /^Tipo de evento/.test(l.texto))], [true, true, false], "si el oráculo dice que sí, «pasa algo» da solo una descripción (sin Tipo de evento)");
    p.datos.opciones.vj_prob_evento = "50_50";
    r = await ev("vj_evento", {}, [30]);
    equal(/^Oráculo de sí\/no \(50\/50/.test(r.lineas[0].texto), true, "la probabilidad del evento sale de Opciones");
    delete p.datos.opciones.vj_prob_evento;
    r = await ev("vj_evento", { probabilidad: "probable" }, [20]);
    equal(/^Oráculo de sí\/no \(Probable/.test(r.lineas[0].texto), true, "esperar unas horas: la probabilidad elegida en la etiqueta manda");
    // Turned off (as they come by default): that result is rolled again and does not appear.
    p.datos.opciones.xp_interes = false; p.datos.opciones.xp_guaridas = false;
    r = await ev("exp_terreno", { terreno: "artico" }, [97, 10]);
    equal([r.lineas[0].texto, r.sugerencias.length], ["Terreno de la casilla (Ártico) · d100: 97 [Algo que no es nieve ni hielo: un lugar de interés, se vuelve a tirar] → 10 → Blanco parejo: nieve dura, viento y ninguna huella", 0], "lugar de interés desactivado: se vuelve a tirar");
    r = await ev("exp_terreno", { terreno: "desierto" }, [100, 10]);
    equal([r.lineas[0].texto, r.sugerencias.length], ["Terreno de la casilla (Desierto) · d100: 100 [Un agujero con rastros frescos: una guarida, se vuelve a tirar] → 10 → Calor, horizonte y suelo seco", 0], "guarida desactivada: se vuelve a tirar");
    p.datos.opciones.xp_interes = true; p.datos.opciones.xp_guaridas = true;
    // An unmarked settlement is always a small village, and «Write down» completes the hex where you are (it does not create another place).
    const CA = p.add("lugares", { nombre: "Costa", campos: { codigo: "0001", terreno: "artico", principal: "artico" } });
    p.mention("lugares", "0001");
    const beforePlaces = p.list("lugares").length;
    r = await ev("exp_terreno", { terreno: "artico" }, [94, 10, 5, 77, 15, 66, 22, 91, 35, 48, 12]);
    equal([r.lineas.some((l) => l.tipo === "narrado" && l.texto === "Avanzás por terreno de ártico y te encontrás con una pequeña aldea."), r.sugerencias.length, r.sugerencias[0].id === CA.id, r.sugerencias[0].campos, /^[A-Z][a-z]+$/.test(r.sugerencias[0].nombre), p.list("lugares").length],
      [true, 1, true, { principal: "asentamiento", tamano: "aldea", terreno: "artico" }, true, beforePlaces], "asentamiento sin marcar: «una pequeña aldea», con nombre sugerido, sobre la casilla donde estás");
    equal(r.sugerencias[0].pregunta, "¿Encontrás algo en el camino? Sí: la aldea de " + r.sugerencias[0].nombre + ". ¿Querés anotarla en la casilla 0001?", "la propuesta de la aldea dice su nombre y la casilla");
    p.drop("lugares", CA.id);
    r = await ev("exp_terreno", { terreno: "artico" }, [94, 10, 5, 77, 15, 66, 22, 91, 35, 48, 12]);
    equal([r.sugerencias.length, r.sugerencias[0].id, r.sugerencias[0].campos.tamano], [1, undefined, "aldea"], "asentamiento sin casilla: se sugiere un lugar nuevo, de tamaño aldea");
    // A hex that already has a feature: entering does not roll again; «Explore» warns before replacing it, and the new feature completes the hex.
    const CB = p.add("lugares", { nombre: "Lago Azul", campos: { codigo: "0002", terreno: "artico", principal: "lago", detalle: "Lago chico" } });
    p.mention("lugares", "0002");
    r = await ev("vj_entrar", { explorar: "si" }, [50, 50, 50, 50, 50, 50, 50, 50]);
    equal([r.lineas.some((l) => /^Terreno de la casilla/.test(l.texto)), r.lineas.some((l) => /ya tiene su rasgo/.test(l.texto))], [false, true], "entrar en una casilla con rasgo: no vuelve a explorar y lo avisa");
    let questionNotice = "";
    r = await ev("exp_terreno", {}, [78, 10, 10, 10, 10], { question: async (q) => { questionNotice = q.texto; return "si"; } });
    equal(/ya tiene un rasgo: Lago Azul/.test(questionNotice), true, "Explorar en una casilla con rasgo: avisa que el resultado reemplazaría lo que hay");
    equal([r.sugerencias.length, r.sugerencias[0].id === CB.id, r.sugerencias[0].campos.principal, r.sugerencias[0].vaciar, r.sugerencias[0].nombre], [1, true, "barranco", ["detalle"], "Quebrada de hielo"], "Explorar en una casilla con rasgo: si seguís, el rasgo nuevo se propone sobre la misma casilla");
    equal([r.sugerencias[0].pregunta, /no existe en el mundo/.test(r.sugerencias[0].aviso)], ["¿Encontrás algo en el camino? Sí: quebrada de hielo. ¿Querés anotarlo en la casilla 0002?", true], "la propuesta del rasgo dice cuál y en qué casilla (pregunta del paquete), y aclara que sin anotarlo no existe");
    p.drop("lugares", CB.id);
    // A feature that is also a terrain (hills found on the coast) has main = terrain: the note it left when written down tells it apart.
    const CC = p.add("lugares", { nombre: "Colinas", notas: "Colinas (con un mirador)", campos: { codigo: "0003", terreno: "colinas", principal: "colinas" } });
    p.mention("lugares", "0003");
    questionNotice = "";
    await ev("exp_terreno", {}, [55, 10, 10, 10, 10], { question: async (q) => { questionNotice = q.texto; return "si"; } });
    equal(/ya tiene un rasgo: Colinas/.test(questionNotice), true, "colinas halladas (principal = terreno, con nota): también cuentan como rasgo y Explorar avisa");
    p.drop("lugares", CC.id);
    p.mention("lugares", "0001");
    {
      // Exploring no longer asks you whether what was found is a dungeon (dungeons come from the map or from «New dungeon»).
      let didAsk = false;
      r = await ev("exp_terreno", { terreno: "desierto" }, [100], { question: async () => { didAsk = true; return "si"; } });
      equal([didAsk, r.sugerencias.map((s) => s.nombre), narr2(r).some((t) => /mazmorra/i.test(t))], [false, ["Guarida"], false], "una guarida no pregunta si es una mazmorra: se sugiere como lugar");
      r = await ev("exp_terreno", { terreno: "bosque" }, [58, 3, 5], { question: async () => { didAsk = true; return "si"; } });
      equal(didAsk, false, "un claro tampoco pregunta nada");
    }
    equal(c.avisos.filter((a) => /descubrir|acción al llegar/.test(a)), [], "el mapa (descubrir y acciones al llegar) no da avisos");

    section("Exploración: intérprete");
    const cases = [
      ["Entro en la casilla", "vj_entrar", {}], ["Espero unas horas", "vj_esperar", {}], ["Hacemos tiempo", "vj_esperar", {}],
      ["Exploro el bosque", "ex_terreno", { terreno: "bosque" }], ["Avanzamos por la montaña", "ex_terreno", { terreno: "montanas" }], ["Exploro", "ex_terreno", { terreno: null }],
      ["Viajo a #Valdehondo", "ex_viaje", { lugar: "Valdehondo" }], ["¿Cómo está el clima?", "ex_clima", {}], ["Armamos el campamento", "ex_campamento", {}], ["Descanso", "ex_campamento", {}],
      ["Entro a la taberna", "ex_taberna", {}], ["Escucho rumores en la taberna", "ex_rumor", {}], ["Diviso un asentamiento", "ex_asentamiento", {}],
      ["Entro en la mazmorra", "mz_nueva", {}], ["Nueva mazmorra", "mz_nueva", {}], ["Avanzo por el pasillo", "mz_pasillo", {}], ["Abro la puerta", "mz_puerta", {}],
      ["Busco una puerta secreta", "mz_secreta", {}], ["Bajo las escaleras", "mz_escaleras", {}], ["Entro en la sala", "mz_sala", {}],
      ["Busco una posada en la ciudad", "loc_buscar", { tipo: "posada", tamano: "ciudad" }], ["Busco un curandero", "loc_buscar", { tipo: "curandero", tamano: null }],
      ["Quiero encontrar un mercader en #Valdehondo", "loc_buscar", { tipo: "comerciante", lugar: "Valdehondo" }],
      ["Recorro la ciudad", "loc_azar", { tamano: "ciudad" }], ["Exploro la aldea", "loc_azar", { tamano: "aldea" }], ["Lugar al azar", "loc_azar", {}],
      ["Después de comer salgo a recorrer la aldea, qué lugar encuentro?", "loc_azar", { tamano: "aldea" }], ["¿Qué lugar encuentro?", "loc_azar", {}], ["Vamos a pasear por la ciudad", "loc_azar", { tamano: "ciudad" }],
      // What was there before stays the same.
      ["¿Hay una posada en el pueblo?", "pregunta", {}], ["¿Hay guardias en la puerta?", "pregunta", {}], ["Hablo con el herrero", "conversacion", {}], ["Nueva escena: llego al puerto", "escena", {}],
      ["Evento aleatorio", "evento", {}], ["Genera un PNJ", "generar_pnj", {}],
      // «¿Pasa algo…?» goes to its tool; a yes or no question about a door, to the oracle, and what is behind it, to the tool.
      ["¿Pasa algo en el camino?", "vj_pasa_algo", {}], ["¿Pasa algo en la mazmorra?", "mz_pasa_algo", {}],
      ["¿Hay una puerta secreta?", "pregunta", {}], ["¿Hay alguien detrás de la puerta?", "pregunta", {}],
      ["¿Qué hay detrás de la puerta?", "mz_tras_puerta", {}], ["¿Qué hay tras la puerta secreta?", "mz_secreta", {}], ["Hay una puerta secreta", "mz_secreta", {}],
    ];
    const badInteriors = [];
    for (const [text, intent, params] of cases) {
      const it = N.interpreter.interpret(text, c, p);
      const got = {};
      for (const k of Object.keys(params)) got[k] = it.parametros[k] === undefined ? null : it.parametros[k];
      if (it.intencion !== intent || JSON.stringify(got) !== JSON.stringify(params)) badInteriors.push("«" + text + "» → " + it.intencion + " " + JSON.stringify(got));
    }
    equal(badInteriors, [], cases.length + " frases se entienden como corresponde");
    const tt = (text) => { const it = N.interpreter.interpret(text, c, p); return it.intencion + ":" + (it.parametros.tabla || ""); };
    {
      const it = N.interpreter.interpret("tirá en nombre de taberna", c, p);
      equal([it.intencion + ":" + it.parametros.tabla, c.tablas.xp_taberna_primera.procedimiento], ["tabla:xp_taberna_primera", "exp_taberna_nombre"], "«nombre de taberna» por nombre da la tabla propia, que arma el nombre completo");
    }

    section("Crear un PNJ con género y edad (paquete PNJ)");
    const pcv = testGame(ids);
    const mcv = new N.Engine(c, pcv, fakeUi([]));
    // 2d12 with total T: two dice (T-1 and 1, or 12 and the rest).
    const dice = (t) => { const a = Math.min(12, t - 1); return [a, t - a]; };
    {
      // Gender, age and then «Create an NPC» of the NPC pack (appearance, identity, personality, motivations, two syllables: A + Ur).
      sequence([1, 1, 1, 2, 1, 2, 1, 2, 1, 2, 1, 10]);
      const rg = await mcv.execute("mt_generar_pnj", {});
      const sg = rg.sugerencias[0] || {};
      equal([/^[^.]+, [^.]+\. Aspecto: [^.]+\. A qué se dedica: [^.]+\. Personalidad: [^.]+\. Qué quiere: [^.]+\.$/.test(sg.notas || ""), sg.nombre, sg.lista, rg.sugerencias.length],
        [true, "Aur", "pnjs", 1], "Crear un PNJ: género y edad delante de lo demás, un solo PNJ propuesto, con nombre sugerido");
    }

    section("Básico: conflictos (barras Ganar y Perder, intercambios con el oráculo y giros)");
    const turn = (total, bias) => { sequence(dice(total)); return mcv.rollTable("bas_conflicto_giro", { sesgo: String(bias) }).entrada.id; };
    const GROUND_ES = [[2, "desastre"], [5, "desastre"], [6, "refuerzos"], [7, "refuerzos"], [8, "entorno_contra"], [9, "entorno_contra"], [10, "sin_algo"], [11, "sin_algo"], [12, "cambia"], [13, "tercero"],
      [14, "pausa"], [15, "algo_util"], [16, "algo_util"], [17, "entorno_favor"], [18, "entorno_favor"], [19, "flaquea"], [20, "flaquea"], [21, "ayuda"], [24, "ayuda"]];
    equal(GROUND_ES.map(([t]) => turn(t, 0)), GROUND_ES.map(([, id]) => id), "giro sin modificador: los bordes de cada resultado (2d12, bajo = malo para vos)");
    equal([turn(13, 3), turn(13, -3), turn(2, 6), turn(24, -6)], ["algo_util", "sin_algo", "entorno_contra", "entorno_favor"], "el modificador se suma: positivo hacia lo bueno, negativo hacia lo malo");

    const pcf = testGame(ids);
    const mcf = new N.Engine(c, pcf, fakeUi(["dificil", "dificil"]));
    sequence([]);
    let rf = await mcf.execute("bas_conflicto_nuevo", { texto: "conflicto escapar del puerto", que: "Escapar del puerto" });
    const cf = () => pcf.find("hilos", "Escapar del puerto");
    const bars = (x) => [Number(x.campos.avance), Number(x.campos.contra)];
    equal([cf().campos.subtipo, cf().campos.forma, cf().campos.lado_favor, cf().campos.lado_contra, cf().campos.largo, cf().campos.largo_contra, bars(cf()), cf().campos.mod, pcf.datos.ultimos.hilos, rf.lineas[rf.lineas.length - 1].texto],
      ["conflicto", "enfrentado", "Ganar", "Perder", "3", "2", [0, 0], "0", "Escapar del puerto", "Conflicto «Escapar del puerto» (Difícil): se gana al llenar 3 casilleros de Ganar y se pierde al llenar 2 de Perder."],
      "iniciar un conflicto Difícil: un marcador de subtipo conflicto con las barras Ganar (3) y Perder (2) en 0, y es el último mencionado");
    // To test several exchanges in a row, it is enlarged by hand (as from the sheet): both bars of 10.
    cf().campos.largo = "10"; cf().campos.largo_contra = "10";
    const buttonsSummary = (r) => r.botones.map((g) => [g.titulo, g.clave, g.botones.map((b) => b.texto + "|" + b.intencion + "|" + b.parametros.conflicto + "|" + b.parametros.probabilidad + "|" + (b.atajo || ""))]);
    const expectedButtons = (name) => [["Intercambio:", "conflicto:" + (name ? pcf.find("hilos", name).id : ""), [
      "Casi imposible|intercambio|" + name + "|casi_imposible|---", "Muy improbable|intercambio|" + name + "|muy_improbable|--", "Improbable|intercambio|" + name + "|improbable|-",
      "50/50|intercambio|" + name + "|50_50|", "Probable|intercambio|" + name + "|probable|+", "Muy probable|intercambio|" + name + "|muy_probable|++", "Casi seguro|intercambio|" + name + "|casi_seguro|+++"]]];
    equal(buttonsSummary(rf), expectedButtons("Escapar del puerto").concat([["", "intercambio-suelto", []], ["", "encuentro", []]]), "paso «botones»: al iniciar, un botón de intercambio por cada probabilidad del oráculo Básico, con el conflicto y una clave");
    // 50/50: exceptional yes ≥ 91, yes ≥ 64, yes but ≥ 51, no but ≥ 38, no ≥ 11, exceptional no < 11 (none is doubles).
    const values = [];
    for (const t of [70, 52, 40, 20, 5, 95]) {
      sequence([t]);
      rf = await mcf.execute("bas_intercambio", { conflicto: "Escapar del puerto" });
      values.push(bars(cf()));
    }
    equal(values, [[1, 0], [2, 0], [2, 1], [2, 2], [2, 4], [4, 4]], "sí y sí pero llenan 1 de Ganar; no pero y no, 1 de Perder; los excepcionales, 2");
    equal(rf.lineas.some((l) => l.texto === "«Escapar del puerto»: +2 a Ganar. Ganar 4 de 10, Perder 4 de 10."), true, "el intercambio dice qué barra llenó y cómo quedaron las dos");
    equal(rf.lineas.some((l) => l.texto === "¿Este intercambio te favorece en el conflicto? ¡Sí, y de forma excepcional!"), true, "la respuesta del intercambio va con su pregunta, para que se entienda qué dice el oráculo");
    equal(buttonsSummary(rf), expectedButtons("Escapar del puerto"), "cada intercambio deja de nuevo los botones (con la misma clave: solo se ven en el último)");
    equal(rf.botones.map((g) => g.con_texto || ""), ["¿Qué intentás? (opcional)"], "paso «botones» con `con_texto`: el grupo de intercambio lleva un cuadro para escribir lo que intentás");
    // Doubles (77, yes): Win 5 of 10, Lose 4 of 10 → how it is going 0 (even); by hand +2 → modifier +2; 2d12 = 13 → 15.
    pcf.find("hilos", "Escapar del puerto").campos.mod = "2";
    sequence([77, ...dice(13)]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Escapar del puerto" });
    let latest = rf.lineas[rf.lineas.length - 1].texto;
    equal([bars(cf()), /^Doble en el d100 \(77\): ¡giro!.*Modificador \+2 \(cómo va 0, a mano \+2\)\. Encontrás algo útil/.test(latest)], [[5, 4], true], "doble en el d100: giro con cómo va + el modificador a mano");
    // 100 (00) is doubles and an exceptional yes: Win 7 of 10, Lose 4 of 10 → how it is going +1; +2 by hand = +3; 2d12 = 24 → 27.
    sequence([100, ...dice(24)]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Escapar del puerto" });
    latest = rf.lineas[rf.lineas.length - 1].texto;
    equal([bars(cf()), /Doble en el d100 \(100\).*Modificador \+3 \(cómo va \+1, a mano \+2\)\. Llega ayuda/.test(latest)], [[7, 4], true], "el 00 cuenta como doble; cuando vas ganando, el giro se corre hacia lo bueno");
    cf().campos.largo = "8";
    sequence([70]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Escapar del puerto" });
    equal([bars(cf()), cf().cerrado, rf.lineas[rf.lineas.length - 1].texto], [[8, 4], true, "«Escapar del puerto» se resolvió a tu favor (se llenó Ganar: 8 de 8)."], "al llenarse Ganar se gana y el conflicto se tacha");
    const gsRes = buttonsSummary(rf).filter((g) => g[1] === "conflicto:" + cf().id);
    equal([gsRes.length > 0, gsRes.every((g) => g[2].length === 0)], [true, true], "un conflicto resuelto deja la clave sin botones (apaga los anteriores)");
    // Without an open conflict: loose exchange (it rolls, says how much it is worth and explains that it neither keeps count nor declares a winner).
    sequence([70]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Escapar del puerto" });
    let txs = rf.lineas.map((l) => l.texto);
    equal([bars(cf()), txs.includes("¿Este intercambio te favorece en el conflicto? Sí."), txs.includes("Intercambio suelto: vale +1."),
      txs.some((t) => /^No hay un conflicto abierto \(«Escapar del puerto» ya se resolvió\): este intercambio no lleva la cuenta del total ni declara si se gana o se pierde/.test(t))],
      [[8, 4], true, true, true], "con un conflicto ya resuelto, el intercambio es suelto: no toca las barras");
    const looseOnes = [["Intercambio suelto:", "intercambio-suelto", expectedButtons("")[0][2]]];
    equal(buttonsSummary(rf), looseOnes, "el intercambio suelto deja sus botones de probabilidad, sin conflicto y con su propia clave");
    // Without naming any; 44 (no but, doubles): it is worth −1 and there is a turn without a modifier (2d12 = 13 → «tercero»).
    sequence([44, ...dice(13)]);
    rf = await mcf.execute("bas_intercambio", {});
    txs = rf.lineas.map((l) => l.texto);
    equal([txs.includes("Intercambio suelto: vale -1."), txs.some((t) => /^No hay un conflicto abierto: este intercambio/.test(t)),
      /^Doble en el d100 \(44\): ¡giro!.*Sin modificador .*Entra un tercero/.test(txs[txs.length - 1])],
      [true, true, true], "intercambio suelto sin nombre: el doble tira el giro sin modificador");
    // A named thread or clock is not a conflict: the exchange is loose and does not touch it.
    const looseThread = pcf.add("hilos", { nombre: "Encontrar el mapa", campos: { subtipo: "hilo" } });
    sequence([70]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Encontrar el mapa", conflicto_id: looseThread.id });
    equal([Number(looseThread.campos.avance || 0), rf.lineas.some((l) => l.texto === "Intercambio suelto: vale +1.")], [0, true], "un intercambio con un hilo nombrado es suelto: no le mueve la barra");

    sequence([]);
    rf = await mcf.execute("bas_conflicto_nuevo", { que: "Huir de los guardias" });
    equal(buttonsSummary(rf).map((g) => [g[1], g[2].length]), [["conflicto:" + pcf.find("hilos", "Huir de los guardias").id, 7], ["intercambio-suelto", 0], ["encuentro", 0]], "iniciar un conflicto apaga los botones del intercambio suelto (y el del encuentro)");
    const cg2 = () => pcf.find("hilos", "Huir de los guardias");
    // Hard (Win 3, Lose 2). Doubles (33, no): Lose 1 of 2 → how it is going −1; without a modifier by hand; 2d12 = 13 → 12.
    sequence([33, ...dice(13)]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Huir de los guardias" });
    latest = rf.lineas[rf.lineas.length - 1].texto;
    equal([bars(cg2()), /Modificador -1 \(cómo va -1, a mano 0\)\./.test(latest)], [[0, 1], true], "cuando va mal, el giro se corre hacia lo malo");
    sequence([5]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Huir de los guardias" });
    equal([bars(cg2()), cg2().cerrado, /^«Huir de los guardias» se resolvió en tu contra \(se llenó Perder: 2 de 2\)/.test(rf.lineas[rf.lineas.length - 1].texto)], [[0, 2], true, true], "no pasa del largo, y al llenarse Perder se pierde");

    // Renaming the conflict in progress (from the panel or the sheet): it is still the last one mentioned, and the buttons (which keep the id) still find it.
    sequence([]);
    await mcf.execute("bas_conflicto_nuevo", { que: "Asalto" });
    const ambush = pcf.find("hilos", "Asalto");
    pcf.edit("hilos", ambush.id, { nombre: "Asalto al fuerte" });
    pcf.edit("pnjs", "no-existe", { nombre: "Otro" });
    equal([pcf.datos.ultimos.hilos, N.interpreter.interpret("intercambio ¿entro? +", c, pcf).parametros.conflicto], ["Asalto al fuerte", "Asalto al fuerte"],
      "renombrar el último mencionado lo sigue siendo con el nombre nuevo (el intercambio escrito va a él)");
    sequence([70]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Asalto", conflicto_id: ambush.id });
    equal([bars(ambush), rf.lineas.some((l) => l.texto === "«Asalto al fuerte»: +1 a Ganar. Ganar 1 de 3, Perder 0 de 3."), rf.lineas.some((l) => /suelto/.test(l.texto)), rf.botones[0].clave, rf.botones[0].botones[0].parametros.conflicto, rf.botones[0].botones[0].refs],
      [[1, 0], true, false, "conflicto:" + ambush.id, "Asalto al fuerte", { conflicto: { lista: "hilos", id: ambush.id } }], "un botón con el nombre viejo encuentra el conflicto renombrado por su id (no tira suelto)");
    // Naming a thread afterwards does not take the conflict's place: a written «intercambio» goes to the last conflict.
    pcf.mention("hilos", "Encontrar el mapa");
    equal(N.interpreter.interpret("intercambio ¿entro? +", c, pcf).parametros.conflicto, "Asalto al fuerte", "el intercambio escrito toma el último conflicto aunque el último marcador nombrado sea un hilo");

    // Closing a conflict: it offers the open ones (neither the crossed-out ones nor threads or clocks) and closes the chosen one without declaring a winner.
    const pcc = testGame(ids);
    const conf = (name, f, k, lf, lk) => pcc.add("hilos", { nombre: name, campos: { subtipo: "conflicto", forma: "enfrentado", lado_favor: "Ganar", lado_contra: "Perder", avance: f, contra: k, largo: lf, largo_contra: lk, mod: "0" } });
    conf("Duelo", 1, 0, "3", "3");
    conf("Persecución", 0, 2, "4", "4");
    conf("Viejo", 3, 0, "3", "3");
    pcc.add("hilos", { nombre: "Un hilo", campos: { subtipo: "hilo" } });
    pcc.find("hilos", "Viejo").cerrado = true;
    const seenOnes = [];
    const mcc = new N.Engine(c, pcc, { question: async (q) => { seenOnes.push(q.opciones.map((o) => o.texto)); return pcc.find("hilos", "Persecución").id; } });
    sequence([]);
    let reciprocal = await mcc.execute("bas_conflicto_cerrar", {});
    equal([seenOnes, pcc.find("hilos", "Persecución").cerrado, pcc.find("hilos", "Duelo").cerrado, reciprocal.lineas[reciprocal.lineas.length - 1].texto, buttonsSummary(reciprocal)],
      [[["Duelo", "Persecución"]], true, false, "Conflicto «Persecución» cerrado sin resolverse: quedó Ganar 0 de 4, Perder 2 de 4. No se declara ganador.", [["", "conflicto:" + pcc.find("hilos", "Persecución").id, []]]],
      "cerrar conflicto: ofrece los abiertos, tacha el elegido, dice cómo quedó y apaga sus botones");
    reciprocal = await mcc.execute("bas_conflicto_cerrar", { conflicto: "Duelo" });
    equal([seenOnes.length, pcc.find("hilos", "Duelo").cerrado, /^Conflicto «Duelo» cerrado sin resolverse: quedó Ganar 1 de 3/.test(reciprocal.lineas[reciprocal.lineas.length - 1].texto)], [1, true, true], "con el conflicto nombrado, lo cierra sin preguntar");
    reciprocal = await mcc.execute("bas_conflicto_cerrar", {});
    equal([seenOnes.length, reciprocal.lineas.map((l) => l.texto)], [1, ["No hay conflictos abiertos para cerrar."]], "sin conflictos abiertos (un hilo no cuenta), lo avisa y no pregunta");

    // Continuing a conflict (button on the sheet): it reopens it with the bars as they were and leaves its buttons.
    const pers = pcc.find("hilos", "Persecución");
    reciprocal = await mcc.execute("bas_conflicto_continuar", { conflicto: "Persecución", conflicto_id: pers.id });
    equal([pers.cerrado, bars(pers), reciprocal.lineas.map((l) => l.texto), reciprocal.botones.map((g) => [g.clave, g.botones.length])],
      [false, [0, 2], ["Conflicto «Persecución» reabierto: Ganar 0 de 4, Perder 2 de 4."], [["conflicto:" + pers.id, 7], ["intercambio-suelto", 0]]],
      "continuar un conflicto cerrado: lo reabre como estaba y deja sus botones de intercambio");
    reciprocal = await mcc.execute("bas_conflicto_continuar", { conflicto: "Viejo" });
    equal([pcc.find("hilos", "Viejo").cerrado, /^Una de las barras ya está llena/.test(reciprocal.lineas[reciprocal.lineas.length - 1].texto)], [false, true], "continuar uno con una barra llena avisa que el próximo intercambio lo puede volver a resolver");
    reciprocal = await mcc.execute("bas_conflicto_continuar", { conflicto: "Persecución", conflicto_id: pers.id });
    equal(reciprocal.lineas[0].texto, "Conflicto «Persecución» en curso: Ganar 0 de 4, Perder 2 de 4.", "continuar uno abierto solo lo vuelve el que está en curso");
    // With two conflicts of the same name, the id (passed by the sheet's button) chooses the right one.
    conf("Conflicto", 0, 0, "4", "4");
    conf("Conflicto", 1, 0, "4", "4");
    const [doubleA, doubleB] = pcc.list("hilos").filter((x) => x.nombre === "Conflicto");
    await mcc.execute("bas_conflicto_cerrar", { conflicto: "Conflicto", conflicto_id: doubleB.id });
    equal([doubleA.cerrado, doubleB.cerrado], [false, true], "cerrar con nombres repetidos cierra el del id, no el primero");
    sequence([70]);
    await mcc.execute("bas_intercambio", { conflicto: "Conflicto", conflicto_id: doubleA.id });
    equal([bars(doubleA), bars(doubleB)], [[1, 0], [1, 0]], "un intercambio con id va a ese conflicto aunque haya otro con el mismo nombre");

    // Conflict added by hand («Add to Progress trackers»): the list's `al_agregar` runs a procedure
    // that says how it is won and how it is lost and leaves the exchange buttons, like «Start a conflict».
    const aaH = c.estado.listas.hilos.al_agregar;
    const ifAdding = (fields, closed) => !!N.expressions.evaluate(aaH.si, { el: { nombre: "x", cerrado: !!closed, campos: fields } });
    equal([aaH.procedimiento, aaH.como, ifAdding({ subtipo: "conflicto" }), ifAdding({ subtipo: "conflicto" }, true), ifAdding({ subtipo: "hilo" }), ifAdding({ subtipo: "reloj" })],
      ["bas_conflicto_agregado", "conflicto", true, false, false, false], "al agregar a mano: corre solo con un conflicto sin tachar (no con hilos ni relojes)");
    const byHand = conf("Escape", 0, 0, "4", "3");
    reciprocal = await mcc.execute("bas_conflicto_agregado", { lista: "hilos", id: byHand.id, nombre: "Escape", conflicto: "Escape", conflicto_id: byHand.id });
    equal([reciprocal.lineas.map((l) => l.texto), buttonsSummary(reciprocal).map((g) => [g[0], g[1], g[2].length])],
      [["Conflicto «Escape»: se gana al llenar 4 casilleros de Ganar y se pierde al llenar 3 de Perder."], [["Intercambio:", "conflicto:" + byHand.id, 7], ["", "intercambio-suelto", 0], ["", "encuentro", 0]]],
      "conflicto agregado a mano: dice cómo se gana y se pierde y deja sus botones de intercambio");
    const byHandAdvanced = conf("Emboscada", 1, 2, "3", "4");
    reciprocal = await mcc.execute("bas_conflicto_agregado", { conflicto: "Emboscada", conflicto_id: byHandAdvanced.id });
    equal(reciprocal.lineas[0].texto, "Conflicto «Emboscada»: se gana al llenar 3 casilleros de Ganar y se pierde al llenar 4 de Perder. Ya va Ganar 1, Perder 2.", "agregado a mano con casilleros ya llenos: dice cómo va");

    // The rolls that name a tracker (the exchanges of a conflict, a question about a thread) also go in
    // the note of their scene (Basic's `diario_en_escena`).
    {
      const pde = testGame(ids);
      pde.openScene({ expectativa: "", tipo: "esperada" });
      const duel = pde.add("hilos", { nombre: "Duelo en el muelle", campos: { subtipo: "conflicto" } });
      pde.add("hilos", { nombre: "Rescatar a Ana", campos: { subtipo: "hilo" } });
      const roll = (text, resp) => pde.annotate({ tipo: "jugada", texto: text, lineas: [{ tipo: "narrado", texto: resp }] });
      const j1 = roll("Le tiro un golpe", "Sí. «Duelo en el muelle»: +1 a Ganar.");
      roll("¿Encuentro una pista?", "Sí. Sirve para !Rescatar_a_Ana.");
      pde.annotate({ tipo: "nota", texto: "El duelo en el muelle se complica.", deEscena: true });
      pde.openScene({ expectativa: "", tipo: "esperada" });
      roll("Me cubro", "No. «Duelo en el muelle»: +1 a Perder.");
      const inScene = (n) => N.hints.journalInScene(pde, c, n).map((x) => [x.el.nombre, x.m.texto, x.m.respuesta]);
      equal([c.estado.listas.hilos.diario_en_escena, inScene(1), inScene(2)],
        [true, [["Duelo en el muelle", "Le tiro un golpe", "Sí. «Duelo en el muelle»: +1 a Ganar."], ["Rescatar a Ana", "¿Encuentro una pista?", "Sí. Sirve para !Rescatar_a_Ana."]], [["Duelo en el muelle", "Me cubro", "No. «Duelo en el muelle»: +1 a Perder."]]],
        "nota de la escena: las tiradas de esa escena que nombran a un conflicto o a un hilo (no las notas, que ya están o no van)");
      pde.annotateIn("hilos", duel.id, { texto: "Le tiro un golpe → ¡Le acierto!", diario: j1.id, escena: 1, de: "tirada" });
      equal([inScene(1).map((x) => x[0]), pde.sceneAnnotations(1).map((x) => [x.a.texto, x.a.de])], [["Rescatar a Ana"], [["Le tiro un golpe → ¡Le acierto!", "tirada"]]],
        "corregida (en la ficha o en la escena): sale una sola vez, como lo sumado a la ficha");
    }

    // The interpreter: «conflicto …» starts one; «intercambio …» goes to the last conflict, with the likelihood of the Basic oracle.
    const icf = (t) => { const it = N.interpreter.interpret(t, c, pcf); return [it.intencion, it.parametros.que || it.parametros.conflicto || "", it.parametros.probabilidad || ""]; };
    equal([icf("conflicto escapar por los techos"), icf("intercambio ¿llego al bote? +"), icf("intercambio !Escapar del puerto ¿lo derribo? --"), icf("¿Llego al bote?")[0]],
      [["conflicto_nuevo", "escapar por los techos", ""], ["intercambio", "Asalto al fuerte", "probable"], ["intercambio", "Escapar del puerto", "muy_improbable"], "pregunta"],
      "el intérprete reconoce iniciar conflicto e intercambio (y el !conflicto nombrado)");
    equal([icf("cerrar conflicto"), icf("cierro el conflicto !Huir de los guardias"), icf("fin del conflicto")],
      [["conflicto_cerrar", "", ""], ["conflicto_cerrar", "Huir de los guardias", ""], ["conflicto_cerrar", "", ""]], "el intérprete reconoce cerrar conflicto (sin nombre pregunta cuál; con !nombre, ese)");

    section("Variantes propias: encuentros (dificultad y dinámica)");
    const dif = (t) => { sequence([t]); return mcv.rollTable("mt_dificultad").entrada.id; };
    const DESP = [[1, "muy_dificil"], [4, "muy_dificil"], [5, "dificil"], [10, "dificil"], [11, "moderado"], [16, "moderado"], [17, "facil"], [20, "facil"]];
    equal(DESP.map(([t]) => dif(t)), DESP.map(([, id]) => id), "dificultad (d20): los bordes de cada resultado");
    const din = (t) => { sequence([t]); return mcv.rollTable("mt_dinamica").entrada.id; };
    equal([din(1), din(5), din(13)], ["proteger", "escapar", "terreno"], "dinámica: 13 entradas con la misma chance");
    // Encounter: d20 = 7 (Hard); 50/50 with 70 (yes, it is not doubles) → dynamics 1 (protecting).
    const pen = testGame(ids);
    const mention = new N.Engine(c, pen, fakeUi(["Emboscada en el puente", "Duelo", "azar"]));
    sequence([7, 70, 1]);
    let ren = await mention.execute("mt_encuentro", { probabilidad: "50_50" });
    equal([ren.lineas.filter((l) => l.tipo !== "mecanico").map((l) => l.texto), ren.botones.map((g) => [g.clave, g.botones.map((b) => b.texto + "|" + b.intencion + "|" + b.parametros.dificultad)])],
      [["Encuentro difícil.", "¿Hay algo más en este encuentro?", "Sí.", "Hay algo más: Proteger o escoltar algo o a alguien."], [["encuentro", ["Iniciar conflicto (Difícil)|conflicto_nuevo|dificil"]]]],
      "encuentro: dificultad, pregunta al oráculo, la respuesta tal cual y, con un sí, la dinámica; deja el botón para iniciar un conflicto con esa dificultad");
    sequence([20, 20]);
    ren = await mention.execute("mt_encuentro", { probabilidad: "50_50" });
    equal(ren.lineas.filter((l) => l.tipo !== "mecanico").map((l) => l.texto), ["Encuentro fácil.", "¿Hay algo más en este encuentro?", "No.", "Nada más: es un encuentro directo."], "encuentro: con un no, no hay dinámica");
    // The encounter's button: it starts the conflict with that difficulty (it only asks what is at stake) and turns off the button.
    sequence([]);
    ren = await mention.execute("bas_conflicto_nuevo", { dificultad: "dificil", que: "" });
    const dock = pen.find("hilos", "Emboscada en el puente");
    equal([dock.campos.subtipo, dock.campos.largo, dock.campos.largo_contra, ren.lineas[ren.lineas.length - 1].texto, ren.botones.map((g) => [g.clave, g.botones.length]).pop()],
      ["conflicto", "3", "2", "Conflicto «Emboscada en el puente» (Difícil): se gana al llenar 3 casilleros de Ganar y se pierde al llenar 2 de Perder.", ["encuentro", 0]],
      "iniciar conflicto desde el encuentro: usa su dificultad y apaga el botón del encuentro");
    // Random difficulty on starting a conflict (Basic's table, d6): 6 → Very hard (Win 4, Lose 2).
    sequence([6]);
    ren = await mention.execute("bas_conflicto_nuevo", { que: "" });
    const duel = pen.find("hilos", "Duelo");
    equal([duel.campos.largo, duel.campos.largo_contra, /\(Muy difícil\): se gana al llenar 4 .* 2 de Perder\.$/.test(ren.lineas[ren.lineas.length - 1].texto)], ["4", "2", true], "dificultad al azar: tira la tabla y usa sus largos");
    // Asymmetric: on Very hard, one «exceptional no» is enough to lose.
    sequence([5]);
    ren = await mention.execute("bas_intercambio", { conflicto: "Duelo" });
    equal([Number(duel.campos.contra), duel.cerrado, /se resolvió en tu contra \(se llenó Perder: 2 de 2\)/.test(ren.lineas[ren.lineas.length - 1].texto)], [2, true, true], "Muy difícil: un «no excepcional» alcanza para perder");
    // The interpreter.
    const ien = (t) => N.interpreter.interpret(t, c, pen).intencion;
    equal([ien("encuentro"), ien("armo un encuentro"), ien("dificultad del encuentro"), ien("dinámica del encuentro"), ien("¿Encuentro mi espada?")],
      ["encuentro", "encuentro", "dificultad", "dinamica", "pregunta"], "el intérprete reconoce encuentro, dificultad y dinámica (y «¿Encuentro…?» sigue siendo una pregunta)");

    section("Qué tira cada botón (línea «Tira:» del menú)");
    const rollsIt = (id, op) => N.rollsOf(c, id, op).map((x) => x.tipo + ":" + x.id + (x.siempre ? "" : " (a veces)"));
    equal(rollsIt("mt_encuentro"), ["tabla:mt_dificultad", "tabla:oraculo", "tabla:mt_dinamica (a veces)", "procedimiento:bas_chequear_evento"],
      "Encuentro: dificultad y oráculo siempre, la dinámica a veces (dentro del «si»), y el procedimiento que llama, sin abrirlo");
    equal(rollsIt("bas_conflicto_nuevo"), ["tabla:bas_dificultad (a veces)"], "Iniciar conflicto: la dificultad solo si se elige al azar");
    equal(rollsIt("mt_dificultad"), ["tabla:mt_dificultad"], "una tabla sola se tira a sí misma");
    const exEnc = c.opciones.ex_encuentro.valor;
    equal([rollsIt("vj_evento").includes("procedimiento:" + exEnc + " (a veces)"), rollsIt("vj_evento", { ex_encuentro: "no-existe" }).some((t) => t.includes("no-existe"))], [true, false],
      "«{opciones.x}» se resuelve con la opción de la partida (o la de fábrica); si no existe, no se muestra");
    equal(N.rollsOf(c, "mt_encuentro")[0].nombre, "Dificultad de un encuentro", "cada ficha lleva el nombre de la tabla");
  }

  async function testBasic() {
    section("Paquete Básico: eventos por dobles");
    const c = N.packs.combine(["basico"]);
    equal(c.avisos, [], "sin avisos");
    const p = testGame(["basico"]);
    const quest = async (rolls, entry) => { sequence(rolls); return (await new N.Engine(c, p, fakeUi([])).execute("bas_pregunta", entry || { probabilidad: "50_50" })).lineas.map((l) => l.texto); };
    const hasEvent = (lines) => lines.some((l) => l.startsWith("¡Evento aleatorio!"));
    // Tables window: the oracle as ranges of the d100 per result (N.cellRanges).
    const orc = c.tablas.oraculo;
    const rgo = (prob) => N.cellRanges(orc, orc.cellsN[prob].valores, {}).map((r) => r.id + " " + r.rangos.map((x) => x.join("-")).join(","));
    equal(rgo("muy_improbable"), ["si_exc 98-100", "si 90-97", "si_pero 86-89", "no_pero 65-85", "no 18-64", "no_exc 1-17"], "rangos del oráculo en Muy improbable (cada número va a un solo resultado)");
    equal(rgo("casi_imposible")[0], "si_exc 100-100", "un solo número también es un rango");
    equal(N.cellRanges(Object.assign({}, orc, { dado: "d100000" }), orc.cellsN["50_50"].valores, {}), null, "un dado demasiado grande no se recorre");

    let l = await quest([33, 1, 1, 1]);
    equal([l.includes("¡Evento aleatorio! (dobles: 33)"), l.includes("Tipo de evento · d12: 1 → Un obstáculo se interpone")], [true, true], "por defecto (11 a 55): un 33 dispara un evento");
    equal([hasEvent(await quest([66])), hasEvent(await quest([34])), hasEvent(await quest([100]))], [false, false, false], "por defecto: 66, 34 y 00 no disparan nada");
    p.datos.opciones.bas_dobles = "todos";
    equal([hasEvent(await quest([66, 1, 1, 1])), (await quest([100, 1, 1, 1])).includes("¡Evento aleatorio! (dobles: 00)")], [true, true], "con «todos»: 66 y 00 disparan un evento");
    p.datos.opciones.bas_dobles = "ninguno";
    equal(hasEvent(await quest([11])), false, "con «ninguno»: ni el 11");
    delete p.datos.opciones.bas_dobles;
    sequence([33]);
    const esc = (await new N.Engine(c, p, fakeUi([])).execute("bas_escena", { expectativa: "llego al puerto" })).lineas.map((x) => x.texto);
    equal(hasEvent(esc), false, "al empezar una escena no se miran los dobles");

    section("Básico: tirada de dados");
    {
      const dice = async (entry, resp, rolls) => { sequence(rolls || []); const ui = fakeUi(resp); ui.preguntas = []; const quest = ui.question; ui.question = (...a) => { ui.preguntas.push(a); return quest(...a); }; const r = await new N.Engine(c, p, ui).execute("bas_dados", entry); return { r, ui }; };
      let d = await dice({ expresion: "Cuántos son?" }, ["2d6"], [3, 4]);
      equal([d.ui.preguntas.length, d.r.lineas.some((x) => /7/.test(x.texto) && /2d6/.test(x.texto))], [1, true],
        "si lo recibido no es una tirada (ej. al corregir una pregunta a «Tirada de dados»), pide los dados con el cartel y tira lo que se escribe");
      d = await dice({ expresion: "Cuántos son?" }, ["hola"]);
      equal(d.r.lineas.some((x) => x.texto.startsWith("No entendí esa tirada")), true, "si lo escrito en el cartel tampoco es una tirada, avisa");
      d = await dice({ expresion: "1d6" }, [], [5]);
      equal(d.ui.preguntas.length, 0, "una tirada válida no pregunta nada");
    }

    section("Básico: marcadores de progreso (avance de los hilos y relojes)");
    {
      const pt = testGame(["basico"]);
      const runT = async (id, entry, resp) => new N.Engine(c, pt, fakeUi(resp || [])).execute(id, entry || {});
      const texts = (r) => r.lineas.map((x) => x.texto);
      const h = pt.add("hilos", { nombre: "Escapar del palacio", campos: {} });
      equal(N.bar(c, "hilos", h, "avance"), { valor: 0, max: 10 }, "barra: un hilo sin datos va 0 de 10 (el largo por defecto)");
      let r = await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1 });
      const notesOf = (x) => (x.anotaciones || []).map((a) => a.texto);
      equal([h.campos.avance, texts(r), notesOf(h), r.sugerencias.map((s) => [s.tipo, s.estado, s.lista, s.id, s.texto])],
        [1, ["Hilo · Escapar del palacio: Avance 0 → 1 de 10"], ["«Escapar del palacio» avanza: 1 de 10."], [["nota-en", "anotada", "hilos", h.id, "«Escapar del palacio» avanza: 1 de 10."]]],
        "avanzar +1 suma y deja una nota sumada a la ficha (que también se ve en el diario, ya anotada)");
      r = await runT("bas_avanzar", { ficha_lista: "hilos", ficha_id: h.id, cuanto: -3, nota: "Nos tendieron una trampa." });
      equal([h.campos.avance, texts(r)[0], notesOf(h)[1]], [0, "Hilo · Escapar del palacio: Avance 1 → 0 de 10", "«Escapar del palacio» retrocede: 0 de 10. Nos tendieron una trampa."],
        "desde la ficha, nunca baja de 0, y el texto escrito se suma a la nota");
      r = await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: -1, nota: "Nada." });
      equal([notesOf(h).length, r.sugerencias.length], [2, 0], "si no cambió, no deja nota");
      // From the − / + of the panel (`al_mover`): it asks what happened, with «No comment» instead of «Skip».
      const questions = [];
      const noteUi = (resp) => ({ question: async (o) => { questions.push(o); return resp; } });
      r = await new N.Engine(c, pt, noteUi("Encontramos la llave.")).execute("bas_avanzar", { lista: "hilos", id: h.id, campo: "avance", cuanto: 1, pedir_nota: true });
      equal([h.campos.avance, notesOf(h)[2], questions[0].libre, questions[0].omitir, questions[0].texto],
        [1, "«Escapar del palacio» avanza: 1 de 10. Encontramos la llave.", true, "Sin comentario", "«Escapar del palacio» avanza. ¿Qué pasó? (Se suma a la nota del avance.)"],
        "con pedir_nota pregunta (libre, «Sin comentario») y suma la respuesta a la nota");
      await new N.Engine(c, pt, noteUi("")).execute("bas_avanzar", { lista: "hilos", id: h.id, campo: "avance", cuanto: -1, pedir_nota: true });
      equal([h.campos.avance, notesOf(h)[3]], [0, "«Escapar del palacio» retrocede: 0 de 10."], "«Sin comentario»: la nota dice solo cómo quedó");
      {
        // As in the app: what the engine returns is written down in the journal and the «próximas» notes are linked to that message.
        pt.annotate({ tipo: "jugada", texto: "(las anteriores)" });
        await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1, nota: "Otra vez." });
        const msg = pt.annotate({ tipo: "jugada", texto: "Avance 0 → 1" }), others = h.anotaciones.length, last = h.anotaciones[others - 1];
        equal([last.diario === msg.id, pt.journalNotes(new Set([msg.id])).map((x) => x.a.texto)], [true, ["«Escapar del palacio» avanza: 1 de 10. Otra vez."]],
          "la nota del avance está enlazada a su mensaje del diario");
        pt.deleteFromJournal(msg.id);
        equal([h.anotaciones.length, h.anotaciones.includes(last)], [others - 1, false], "borrar ese mensaje del diario borra también la nota que salió de él (las demás quedan)");
        pt.edit("hilos", h.id, { campos: { avance: 0 } });
      }
      equal(["avance", "contra"].map((k) => c.estado.listas.hilos.campos[k].al_mover.procedimiento),
        ["bas_avanzar", "bas_avanzar"], "el − / + del panel de los marcadores (los dos lados) pasa por el procedimiento que pregunta");
      {
        // A note that names a tracker with «!» offers to move it with the note (`nota_como` of `al_mover`).
        const pm = testGame(["basico"]);
        const h1 = pm.add("hilos", { nombre: "El pasado de Ilvar", campos: {} });
        const h2 = pm.add("hilos", { nombre: "Viejo asunto", campos: {} });
        pm.edit("hilos", h2.id, { cerrado: true });
        pm.add("pnjs", { nombre: "Ilvar", campos: {} });
        const I = N.interpreter;
        equal([["avance", "contra"].map((k) => c.estado.listas.hilos.campos[k].al_mover.nota_como),
          I.movableTrackers("Hablo con @Ilvar de !El pasado de Ilvar; !el pasado de ilvar otra vez, y !Viejo asunto.", c, pm).map((m) => [m.lista, m.id, m.nombre]),
          I.movableTrackers("Hablo del pasado de Ilvar", c, pm)],
          [["nota", "nota"], [["hilos", h1.id, "El pasado de Ilvar"]], []],
          "marcadores para mover desde una nota: solo los nombrados con «!», sin repetir y sin los tachados");
        const quest = [];
        await new N.Engine(c, pm, { question: async (o) => { quest.push(o); return "no"; } }).execute("bas_avanzar", { lista: "hilos", id: h1.id, campo: "avance", cuanto: 1, pedir_nota: true, nota: "Se pone evasivo con !El pasado de Ilvar." });
        equal([h1.campos.avance, quest.length, (h1.anotaciones || []).map((a) => a.texto)], [1, 0, ["«El pasado de Ilvar» avanza: 1 de 10. Se pone evasivo con !El pasado de Ilvar."]],
          "moverlo con la nota: no pregunta «¿Qué pasó?» y la nota va en la del avance");
        pm.openScene({ expectativa: "", tipo: "esperada" });
        const playOne = pm.annotate({ tipo: "jugada", texto: "¿Ilvar me cuenta de !El pasado de Ilvar?", lineas: [{ tipo: "mecanico", texto: "Probable · 34 → Sí" }, { tipo: "narrado", texto: "Sí." }] });
        const note = pm.annotate({ tipo: "nota", texto: "Se va sin hablar." });
        equal([N.hints.entryText(pm, playOne), N.hints.entryText(pm, note)], ["¿Ilvar me cuenta de !El pasado de Ilvar? → Sí.", "Se va sin hablar."],
          "el texto que va en la nota del avance: de una tirada, «pregunta → respuesta»; de una nota, la nota");
        const inScene = () => N.hints.journalInScene(pm, c, 1).some((x) => x.m.id === playOne.id);
        const before = inScene();
        playOne.sugerencias = [{ tipo: "mover", lista: "hilos", id: h1.id, estado: "anotada" }];
        equal([before, inScene()], [true, false], "una tirada que movió el marcador con «¿Mover…?» no se repite en la nota de la escena (ya está en la del avance)");
      }
      r = await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: -1 });
      equal(texts(r).includes("Ya estaba en el borde: no cambió."), true, "en el borde avisa que no cambió");
      pt.edit("hilos", h.id, { campos: { avance: 4, largo: "5" } });
      r = await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1 });
      equal([h.campos.avance, texts(r).includes("«Escapar del palacio» llegó al final de su avance: el hilo se puede resolver."), r.botones.length && r.botones[0].botones[0].texto],
        [5, true, "Tachar «Escapar del palacio»"], "al llenarse (largo 5): avisa y ofrece tacharlo");
      r = await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1 });
      equal([h.campos.avance, r.botones.length], [5, 0], "ya lleno no pasa del máximo ni vuelve a avisar");
      r = await runT("bas_tachar", { lista: "hilos", id: h.id });
      equal([h.cerrado, r.botones[0].clave, r.botones[0].botones.length], [true, "bas-completo:" + h.id, 0], "tachar lo cierra y apaga sus botones");

      const h2 = pt.add("hilos", { nombre: "Llegar a lo de Maruk", campos: {} });
      const rm = pt.add("hilos", { nombre: "Los soldados nos alcanzan", campos: { subtipo: "reloj", largo: "4" } });
      const rt = pt.add("hilos", { nombre: "El capellán avisa", campos: { subtipo: "reloj", largo: "4", avanza: "tirada", probabilidad: "50_50", avance: 3 } });
      pt.add("hilos", { nombre: "Solo a mano", campos: { subtipo: "reloj", avanza: "a_mano" } });
      pt.openScene({ expectativa: "huimos", tipo: "esperada" });
      sequence([70]);   // 50/50: 70 is «yes» → the clock with a roll advances and fills up
      r = await runT("bas_fin_escena", {});
      const tx = texts(r);
      equal([tx[0].startsWith("Escena 1 terminada"), tx.includes("¿Avanza el reloj «El capellán avisa»?"), rt.campos.avance, tx.includes("El reloj «El capellán avisa» se llenó.")],
        [true, true, 4, true], "al cerrar la escena: el reloj con tirada tira, avanza y avisa que se llenó");
      const group = (t) => r.botones.find((g) => g.titulo === t);
      equal(group("¿Avanzó algún hilo?").botones.map((b) => b.texto), ["+1 Llegar a lo de Maruk"], "botones de los hilos abiertos (no el tachado)");
      equal(group("¿Avanzó algún reloj?").botones.map((b) => [b.texto, b.parametros.id]), [["+1 Los soldados nos alcanzan", rm.id]], "botones de los relojes «preguntar al cerrar» (ni el de tirada ni el de a mano)");
      equal(pt.currentScene().abierta, false, "la escena quedó cerrada");
      sequence([]);
      r = await runT("bas_fin_escena", {});
      equal(r.botones.length, 0, "sin escena abierta no pregunta nada");
      pt.openScene({ expectativa: "otra", tipo: "esperada" });
      sequence([20]);   // full clock: it no longer rolls (and the 20 would be left over)
      pt.edit("hilos", rt.id, { cerrado: false });
      r = await runT("bas_fin_escena", {});
      equal(texts(r).some((t) => t.includes("El capellán")), false, "un reloj lleno no vuelve a tirar al cerrar");
      r = await runT("bas_reloj_reiniciar", { id: rt.id });
      equal(rt.campos.avance, 0, "«Empezar de nuevo» lo vuelve a 0");
      sequence([5]);
      r = await runT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: rt.id });
      equal([rt.campos.avance, texts(r).includes("El reloj «El capellán avisa» no avanza.")], [0, true], "«¿Avanza?» desde la ficha: con «no» no avanza");
      sequence([95]);
      r = await runT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: rt.id });
      equal([rt.campos.avance, texts(r).includes("El reloj «El capellán avisa» avanza: 2 de 4.")], [2, true], "con «sí excepcional» avanza 2 (y se lee en el mensaje)");

      r = await runT("bas_reloj_nuevo", { nombre: "El barco zarpa" }, ["simple", "8", "tirada", "probable"]);
      const fresh = pt.find("hilos", "El barco zarpa");
      equal(fresh && [fresh.campos.largo, fresh.campos.avanza, fresh.campos.probabilidad, texts(r)[0]],
        ["8", "tirada", "probable", "Reloj nuevo: «El barco zarpa», 0 de 8."], "Nuevo reloj con nombre y preguntas");
      equal(N.interpreter.interpret("nuevo reloj Los guardias despiertan", c, pt).intencion, "reloj_nuevo", "«nuevo reloj …» se entiende");
      await runT("bas_reloj_nuevo", { nombre: "A mano" }, ["simple", "7", "a_mano"]);
      await runT("bas_reloj_nuevo", { nombre: "Mal escrito" }, ["simple", "muchos", "a_mano"]);
      await runT("bas_reloj_nuevo", { nombre: "Enorme" }, ["simple", "1000", "a_mano"]);
      equal([pt.find("hilos", "A mano").campos.largo, pt.find("hilos", "Mal escrito").campos.largo, pt.find("hilos", "Enorme").campos.largo], ["7", "6", "100"], "Nuevo reloj: casilleros escritos a mano (7); si no es un número, 6; más de 100, 100");
      // Opposed clocks: two bars (in favor and against), each one with its name and its length.
      r = await runT("bas_reloj_nuevo", { nombre: "Huida" }, ["enfrentado", "Escapamos", "4", "Nos atrapan", "6", "tirada", "probable"]);
      const hu = pt.find("hilos", "Huida");
      equal(hu && [hu.campos.forma, hu.campos.lado_favor, hu.campos.largo, hu.campos.lado_contra, hu.campos.largo_contra, hu.campos.avanza, hu.campos.probabilidad, texts(r)[0]],
        ["enfrentado", "Escapamos", "4", "Nos atrapan", "6", "tirada", "probable", "Reloj nuevo: «Huida», enfrentado: «Escapamos» 0 de 4 contra «Nos atrapan» 0 de 6."], "Nuevo reloj enfrentado: nombres y largos de cada lado");
      equal([N.bar(c, "hilos", hu, "contra"), N.barLabel(c, "hilos", hu, "avance"), N.barLabel(c, "hilos", hu, "contra"), N.barLabel(c, "hilos", fresh, "avance")],
        [{ valor: 0, max: 6 }, "Escapamos", "Nos atrapan", ""], "cada barra con su largo y su rótulo (un reloj simple, sin rótulo)");
      await runT("bas_reloj_nuevo", { nombre: "Sin nombres" }, ["enfrentado", "", "", "", "", "a_mano"]);
      const sn = pt.find("hilos", "Sin nombres");
      equal([sn.campos.lado_favor, sn.campos.lado_contra, sn.campos.largo, sn.campos.largo_contra], ["A favor", "En contra", "6", "6"], "lados sin nombre: «A favor» y «En contra», de 6");
      sequence([70]);   // likely: 70 is «yes»
      r = await runT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: hu.id });
      equal([hu.campos.avance, Number(hu.campos.contra), texts(r).includes("En el reloj «Huida» avanza «Escapamos»: 1 de 4.")], [1, 0, true], "tirada de un enfrentado: un sí avanza el lado a favor");
      sequence([10]);   // «no»
      r = await runT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: hu.id });
      equal([hu.campos.avance, hu.campos.contra, texts(r).includes("En el reloj «Huida» avanza «Nos atrapan»: 1 de 6.")], [1, 1, true], "un no avanza el lado en contra");
      sequence([3]);    // «exceptional no»
      r = await runT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: hu.id });
      equal([hu.campos.avance, hu.campos.contra], [1, 3], "un no excepcional avanza 2 el lado en contra");
      r = await runT("bas_avanzar", { ficha_lista: "hilos", ficha_id: hu.id, cuanto: 3, campo: "contra" });
      equal([hu.campos.contra, texts(r)[0], texts(r).includes("En «Huida» se llenó «Nos atrapan»: gana ese lado."), r.botones[0].botones.map((b) => b.texto)],
        [6, "Reloj · Huida: Nos atrapan 3 → 6 de 6", true, ["Tachar «Huida»", "Empezar de nuevo"]], "al llenarse un lado: avisa cuál ganó y ofrece tachar o empezar de nuevo");
      pt.openScene({ expectativa: "x", tipo: "esperada" });
      sequence([20, 20, 20, 20]);   // the other clocks with a roll («no»)
      r = await runT("bas_fin_escena", {});
      equal(texts(r).some((t) => t.includes("Huida")), false, "un enfrentado con un lado lleno no vuelve a tirar al cerrar");
      await runT("bas_reloj_reiniciar", { id: hu.id });
      equal([hu.campos.avance, hu.campos.contra], [0, 0], "«Empezar de nuevo» vuelve los dos lados a 0");
      r = await runT("bas_avanzar", { lista: "hilos", id: hu.id, cuanto: 1 });
      equal([hu.campos.avance, (hu.anotaciones || []).map((a) => a.texto).pop()], [1, "«Huida» · Escapamos avanza: 1 de 4."], "sin decir el campo, avanza el lado a favor (y la nota lo nombra)");
      const pf = pt.add("hilos", { nombre: "Pelea", campos: { subtipo: "reloj", forma: "enfrentado", lado_favor: "Ganamos", lado_contra: "Perdemos", avanza: "al_cerrar", largo: "4", largo_contra: "4" } });
      pt.openScene({ expectativa: "y", tipo: "esperada" });
      sequence([20, 20, 20, 20, 20]);
      r = await runT("bas_fin_escena", {});
      const gRel = r.botones.find((g) => g.titulo === "¿Avanzó algún reloj?").botones.filter((b) => b.parametros.id === pf.id);
      equal(gRel.map((b) => [b.texto, b.parametros.campo]), [["+1 Pelea: Ganamos", "avance"], ["+1 Pelea: Perdemos", "contra"]], "«preguntar al cerrar» en un enfrentado: un botón por lado");
      const acts = (el) => c.estado.listas.hilos.acciones.filter((a) => a.si === undefined || N.expressions.evaluate(a.si, { el: { campos: Object.assign({ subtipo: "hilo", forma: "simple", avanza: "al_cerrar" }, el.campos) } })).map((a) => a.texto);
      equal([acts(pf), acts(fresh)], [["A favor +1", "En contra +1", "A favor −1", "En contra −1"], ["Avanzar +1", "Retroceder −1", "¿Avanza? (tirada)"]], "acciones de la ficha: por lado en un enfrentado, como siempre en uno simple");
      {
        const cf = pt.add("hilos", { nombre: "Riña", campos: { subtipo: "conflicto", largo: "2", largo_contra: "3" } });
        equal(acts(cf), ["Ganar +1", "Perder +1", "Ganar −1", "Perder −1", "Continuar conflicto", "Cerrar conflicto"], "acciones de la ficha de un conflicto: ±1 por barra, además de continuar y cerrar");
        const ac = c.estado.listas.hilos.acciones.find((a) => a.texto === "Perder +1");
        r = await runT(ac.procedimiento, Object.assign({ ficha_lista: "hilos", ficha_id: cf.id, nota: "Me caigo del caballo." }, ac.entrada));
        equal([cf.campos.contra, (cf.anotaciones || []).map((a) => a.texto).pop(), !!ac.con_nota], [1, "«Riña» · Perder avanza: 1 de 3. Me caigo del caballo.", true], "«Perder +1» llena un casillero de Perder y deja la nota con el comentario");
        const ag = c.estado.listas.hilos.acciones.find((a) => a.texto === "Ganar +1");
        await runT(ag.procedimiento, Object.assign({ ficha_lista: "hilos", ficha_id: cf.id }, ag.entrada));
        r = await runT(ag.procedimiento, Object.assign({ ficha_lista: "hilos", ficha_id: cf.id }, ag.entrada));
        equal([cf.campos.avance, !!cf.cerrado], [2, true], "«Ganar +1» que llena la barra gana el conflicto (y lo cierra)");
      }
      equal(N.packs.combineData([{ formato: 1, id: "y", nombre: "y", version: "1", estado: { listas: { cosas: { campos: { b: { tipo: "barra", max: 3, rotulo_campo: "nada" } } } } } }]).avisos.length, 1, "revisión: rótulo de barra desde un campo que no existe");

      // Progress trackers: default length according to the subtype, draw with a filter and old lists that go to the new one.
      {
        const lh = c.estado.listas.hilos;
        const rl = pt.add("hilos", { nombre: "Reloj sin largo", campos: { subtipo: "reloj" } });
        const cn = pt.add("hilos", { nombre: "Conflicto sin largo", campos: { subtipo: "conflicto" } });
        equal([N.bar(c, "hilos", rl, "avance").max, N.bar(c, "hilos", cn, "avance").max, N.bar(c, "hilos", cn, "contra").max, N.bar(c, "hilos", h2, "avance").max,
          N.packs.fieldValue(lh, cn.campos, "lado_favor"), N.packs.fieldValue(lh, rl.campos, "lado_favor")],
          [6, 3, 3, 10, "Ganar", ""], "el largo por defecto depende del subtipo (hilo 10, reloj 6, conflicto 3 y 3; `inferir` con `valores`)");
        pt.edit("hilos", rl.id, { cerrado: true }); pt.edit("hilos", cn.id, { cerrado: true });
        equal([lh.texto, lh.mencion, lh.agrupar, lh.campos.subtipo.valores.map((v) => v.id + ":" + v.grupo), lh.campos.subtipo.defecto],
          ["Marcadores de progreso", "!", "subtipo", ["hilo:Hilos", "reloj:Relojes", "conflicto:Conflictos"], "hilo"], "una sola lista con el símbolo !, agrupada por subtipo (Hilo por defecto)");
        if (lh.campos.estado) equal([lh.orden.slice(-3), !!lh.mostrar.estado, !!lh.mostrar.forma], [["estado", "lugar", "involucrados"], true, true],
          "otro paquete suma campos a la lista sin pisar el orden ni las reglas de mostrar del Básico");
        const cz = N.packs.combineData([{ formato: 1, id: "z", nombre: "z", version: "1", estado: { listas: { cosas: { texto: "Cosas", campos: { t: { defecto: "a" } } } } },
          textos: { "z.x": ["Salió {x ? x.nombre : 'nada'}."] },
          procedimientos: { p: { pasos: [{ elegir: "cosas", filtro: "el.campos.t == 'b'", texto: "Cosas b", guardar: "x", si_vacia: [] }, { decir: "z.x" }] } } }]);
        const pz = testGame(["z"]);
        pz.add("cosas", { nombre: "Uno" }); pz.add("cosas", { nombre: "Dos", campos: { t: "b" } }); pz.add("cosas", { nombre: "Tres", campos: { t: "a" } });
        const exits = [];
        for (let i = 0; i < 6; i++) { const rz = await new N.Engine(cz, pz, fakeUi([])).execute("p", {}); if (i === 0) exits.push(/^Cosas b al azar/.test(texts(rz)[0])); exits.push(texts(rz).pop()); }
        equal([cz.avisos, exits], [[], [true, "Salió Dos.", "Salió Dos.", "Salió Dos.", "Salió Dos.", "Salió Dos.", "Salió Dos."]], "elegir con filtro: solo sortea entre los que lo cumplen (con su campo por defecto), con su propio texto");

        const pv = testGame(["basico"]);
        pv.datos.listas.relojes = [{ id: "r1", nombre: "Soldados", notas: "", campos: { segmentos: "4", avance: 2, avanza: "tirada" }, cerrado: false }];
        pv.datos.listas.conflictos = [{ id: "c1", nombre: "Duelo", notas: "", campos: { valor: "-1", ganar: "3", perder: "2", mod: "1" }, cerrado: false },
          { id: "c2", nombre: "Viejo", notas: "", campos: { valor: "2", fin: "4" }, cerrado: true }];
        pv.datos.ultimos = { conflictos: "Duelo" };
        pv.datos.diario.push({ id: "d1", tipo: "jugada", texto: "x", botones: [{ clave: "c", botones: [{ parametros: { lista: "'relojes'", id: "r1" } }] }], elegidos: [{ lista: "conflictos", id: "c1", nombre: "Duelo" }] });
        pv.datos.conexiones = [{ id: "k", a: { lista: "relojes", id: "r1" }, b: { lista: "pnjs", id: "p" } }];
        const abs = pv.absorbLists(c);
        const rv = pv.find("hilos", "Soldados"), d1 = pv.find("hilos", "Duelo"), vj = pv.list("hilos").find((x) => x.nombre === "Viejo");
        equal([abs.movedOnes, abs.respaldo, pv.datos.listas.relojes, pv.datos.listas.conflictos, rv.id, rv.campos.subtipo, rv.campos.largo, rv.campos.avance, rv.campos.avanza],
          [3, true, undefined, undefined, "r1", "reloj", "4", 2, "tirada"], "absorbe: los relojes viejos pasan a Marcadores de progreso (mismo id, subtipo reloj, casilleros → largo)");
        equal([d1.campos.subtipo, d1.campos.forma, d1.campos.lado_favor, d1.campos.lado_contra, d1.campos.largo, d1.campos.largo_contra, d1.campos.avance, d1.campos.contra, d1.campos.mod,
          vj.campos.largo, vj.campos.largo_contra, vj.campos.avance, vj.campos.contra, vj.cerrado],
          ["conflicto", "enfrentado", "Ganar", "Perder", "3", "2", "0", "1", "1", "4", "4", "2", "0", true], "absorbe: los conflictos viejos pasan a barras (el número que iba: −1 → Perder 1; el «fin» de antes vale para los dos lados)");
        equal([pv.datos.ultimos.hilos, pv.datos.ultimos.conflictos, pv.datos.diario[0].botones[0].botones[0].parametros.lista, pv.datos.diario[0].elegidos[0].lista, pv.datos.conexiones[0].a.lista, pv.datos.conexiones[0].b.lista],
          ["Duelo", undefined, "'hilos'", "hilos", "hilos", "pnjs"], "absorbe: lo que los nombraba (último mencionado, diario, botones, conexiones) pasa a nombrar la lista nueva");
        const copy = JSON.parse(localStorage.getItem("narrador.respaldo." + pv.datos.id) || "null");
        equal([copy && copy.listas.relojes.length, copy && copy.listas.conflictos.length, pv.absorbLists(c).movedOnes], [1, 2, 0], "guarda una copia de la partida como estaba, y una segunda vez no hay nada que pasar");
        localStorage.removeItem("narrador.respaldo." + pv.datos.id);
      }

      // «Improve the result»: a folded group next to «Hints» in each answer of the oracle (except the exceptional yes).
      const collapsed = (rr) => rr.botones.find((g) => g.plegado);
      sequence([70]);   // 50/50: yes
      r = await runT("bas_pregunta", { probabilidad: "50_50" });
      const gm = collapsed(r);
      equal(gm && [gm.titulo, gm.botones.map((b) => [b.texto, b.procedimiento]), gm.explicacion.includes("Este «Sí» pasaría a **«Sí excepcional»**.")],
        ["Mejorar resultado", [["Tirar en Precio", "bas_precio_tirar"]], true], "pregunta al oráculo: «Mejorar resultado» plegado, con su explicación y el botón de Precio");
      sequence([5]);    // exceptional no
      r = await runT("bas_pregunta", { probabilidad: "50_50" });
      equal(collapsed(r).explicacion.includes("Este «No excepcional» pasaría a **«No»**."), true, "un no excepcional sube a no");
      sequence([40]);   // no, but
      r = await runT("bas_pregunta", { probabilidad: "50_50" });
      equal(collapsed(r).explicacion.includes("pasaría a **«Sí, pero»**"), true, "un no, pero sube a sí, pero");
      sequence([95]);   // exceptional yes: there is no higher step
      r = await runT("bas_pregunta", { probabilidad: "50_50" });
      equal(collapsed(r), undefined, "un sí excepcional no ofrece mejorarlo");
      pt.datos.opciones.bas_mejorar = false;
      sequence([70]);
      r = await runT("bas_pregunta", { probabilidad: "50_50" });
      equal(collapsed(r), undefined, "con la opción apagada no aparece");
      delete pt.datos.opciones.bas_mejorar;
      sequence([3]);
      r = await runT("bas_precio_tirar", {});
      equal([texts(r).includes("Precio: Perdés tiempo."), texts(r).some((t) => t.startsWith("Tardás más de lo que querías"))], [true, true], "«Tirar en Precio» tira en la tabla Precio y muestra la idea");
      equal(c.tablas.bas_precio.entradas.length, 12, "la tabla Precio tiene 12 entradas");
      const h3 = pt.add("hilos", { nombre: "Largo a mano", campos: { largo: "7", avance: 3 } });
      equal(N.bar(c, "hilos", h3, "avance"), { valor: 3, max: 7 }, "un largo escrito a mano (fuera de las opciones) es el máximo de la barra");

      const bad = N.packs.combineData([{ formato: 1, id: "x", nombre: "x", version: "1", al_cerrar_escena: ["no_existe"],
        estado: { listas: { cosas: { campos: { b: { tipo: "barra" }, c: { tipo: "barra", max_campo: "nada", al_llenarse: "tampoco" } } } } },
        procedimientos: { p: { pasos: [{ avanzar: "cosas", elemento: "e", campo: "z" }, { para_cada: "nadie", pasos: [] }] } } }]);
      equal(bad.avisos.length, 6, "revisión: barra sin máximo, campo de máximo y al_llenarse inexistentes, avanzar sin barra, lista inexistente, al_cerrar_escena inexistente");
    }

    section("Intenciones repetidas entre paquetes: cada botón usa la de su paquete");
    const packInterp = (id, extra) => Object.assign({ formato: 1, id, nombre: id, version: "1.0.0",
      procedimientos: { ["p_" + id]: { pasos: [{ decir: "de " + id }] } },
      interprete: { intenciones: [{ id: "pregunta", texto: "Pregunta de " + id, procedimiento: "p_" + id, patrones: ["\\?"] }] } }, extra || {});
    const pa = packInterp("a"), pb = packInterp("b");
    const pc = { formato: 1, id: "c", nombre: "c", version: "1.0.0", requiere: ["a"], interprete: { intenciones: [] } };
    const ci = N.packs.combineData([pa, pb, pc]);   // b wins (it comes later)
    equal(N.interpreter.interpret("¿Hay luz?", ci, testGame([])).intencion, "pregunta", "lo escrito va a la que gana");
    equal(N.interpreter.find(ci, "pregunta").paquete, "b", "sin paquete: la que gana");
    equal([N.interpreter.find(ci, "pregunta", "a").id, N.interpreter.find(ci, "pregunta", "a").procedimiento], ["pregunta@a", "p_a"], "el botón de a usa la de a (queda como «pregunta@a»)");
    equal(N.interpreter.find(ci, "pregunta", "b").id, "pregunta", "el botón de b usa la de b");
    equal(N.interpreter.find(ci, "pregunta", "c").id, "pregunta@a", "un paquete que no la tiene usa la del paquete que requiere");
    equal(N.interpreter.find(N.packs.combineData([pa]), "pregunta@b").id, "pregunta", "una tirada guardada de un paquete que ya no está vuelve a la que hay");
    equal([N.interpreter.baseId("pregunta@a"), N.interpreter.baseId("pregunta")], ["pregunta", "pregunta"], "idBase");
    equal(N.interpreter.intents(ci).filter((i) => i.id.startsWith("pregunta")).map((i) => i.id + (i.oculta ? " (oculta)" : "")), ["pregunta", "pregunta@a (oculta)"], "la que pierde queda oculta en la lista");
    const pl = packInterp("l", { estado: { listas: { cosas: { campos: {}, acciones: [{ texto: "Preguntar", intencion: "pregunta" }] } } } });
    const cl = N.packs.combineData([pl, pb]);
    equal([cl.estado.listas.cosas.acciones[0].paquete, pl.estado.listas.cosas.acciones[0].paquete], ["l", undefined], "las acciones de las fichas saben de qué paquete son (sin tocar los datos del paquete)");

    section("Básico: afirmaciones, sugerencias de anotar y partidas nuevas");
    const cs = N.packs.combine(["basico"]), ps = testGame(["basico"]);
    equal(cs.interprete.intenciones.find((i) => i.id === "pregunta").afirmable, true, "la pregunta de sí/no del Básico se puede tomar como afirmación (frase sin «?» que nombra un lugar con registro)");
    const suggB = (t) => N.interpreter.suggestions(t, cs, ps).map((s) => s.lista + ": " + s.nombre);
    equal([suggB("Ok, estoy en un coliseo, ¿yo soy un peleador?"), suggB("Voy a la taberna del puerto"), suggB("Entramos en la cueva"), suggB("Hablo con el herrero")],
      [["lugares: coliseo"], ["lugares: taberna del puerto"], ["lugares: cueva"], ["pnjs: herrero"]], "solo con el Básico: «estoy en…», «voy a…», «entramos en…» sugieren un lugar y «hablo con…» un PNJ");
    equal(suggB("Vamos a ver qué pasa. Estoy en problemas"), [], "«vamos a ver», «estoy en problemas» → nada");
    const regBas = N.packs.available.get("basico");
    regBas.datos.apagado_en_partidas_nuevas = true;
    try {
      const requiresIt = Array.from(N.packs.available.values()).some((r) => r.datos.id !== "basico" && r.datos.apagado_en_partidas_nuevas !== true && (r.datos.requiere || []).includes("basico"));
      equal(N.packs.defaultOrder().includes("basico"), requiresIt, "un paquete «apagado en partidas nuevas» queda afuera de una partida nueva, salvo que otro de la lista lo requiera");
    } finally { delete regBas.datos.apagado_en_partidas_nuevas; }
    equal(N.packs.defaultOrder().includes("basico"), true, "sin la marca, el Básico entra en las partidas nuevas");
  }

  // Free pack «Adventures» (plot twists).
  async function testFreeAdventures() {
    section("Paquete Aventuras (libre): giros de la trama");
    const ids = ["basico", "pnj", "palabras", "aventuras"];
    const c = N.packs.combine(ids);
    equal(c.avisos, [], "sin avisos (tablas completas, referencias válidas)");
    const def = N.packs.available.get("aventuras").datos;
    equal([def.requiere.filter((r) => !["basico", "pnj", "palabras"].includes(r)), def.activar_en_partidas_existentes],
      [[], true], "solo requiere paquetes de la app y se activa solo en las partidas existentes");
    equal(c.interprete.atajos.filter((a) => /^av_/.test(a.intencion)).map((a) => a.texto), ["Giro de la trama (5 giros)", "Giro"], "el menú: Giro de la trama y Giro (sin Personaje nuevo)");
    const rollsIt = (table, n) => { sequence([n]); return m.rollTable(table, {}).entrada.texto; };
    let p = testGame(ids), m = new N.Engine(c, p, fakeUi([]));
    equal([1, 2, 20].map((n) => rollsIt("av_tipo", n)), ["Meta", "Giro y tono", "Giro y tono"], "Giro: 1 de cada 20 es Meta");
    const goals = c.tablas.av_meta.entradas;
    equal([goals.length, goals.every((x, k) => String(x.rango) === (k * 5 + 1) + "," + (k * 5 + 5)), goals.filter((x) => !(x.datos || {}).elige).map((x) => x.id),
      new Set(goals.map((x) => x.texto)).size, goals.filter((x) => /[¿?]/.test(x.texto) || x.nota).map((x) => x.id)],
      [20, true, [], 20, []], "Meta: 20 resultados de 5 cada uno, cada uno dice qué elige, una sola frase (sin notas ni preguntas)");
    equal([1, 5, 6, 21, 96, 100].map((n) => rollsIt("av_meta", n)),
      ["Alguien que importaba sale de la historia: se va, cae o desaparece.", "Alguien que importaba sale de la historia: se va, cae o desaparece.", "Alguien que había quedado atrás vuelve.",
        "Alguien nuevo entra en la historia.", "La historia cambia de escenario: lo que sigue pasa en otro lugar.", "La historia cambia de escenario: lo que sigue pasa en otro lugar."], "Meta: bordes");

    const turns = c.tablas.pt_giros.entradas, tone = c.tablas.pt_tono.entradas;
    const text = (r, types) => r.lineas.filter((l) => types.includes(l.tipo)).map((l) => l.texto);
    p.add("pnjs", { nombre: "Brakk" });
    p.add("pnjs", { nombre: "Ilvar" });
    p.add("hilos", { nombre: "La deuda" });
    p.add("hilos", { nombre: "El reloj", campos: { subtipo: "reloj" } });
    p.add("hilos", { nombre: "El sello" });
    p.add("hilos", { nombre: "La boda" });
    p.datos.opciones.av_cantidad = 3;
    // 1: words (twist 3, tone 5). 2: Meta 1 → leaves, NPC 2 of 2. 3: Meta 46 → two matters: thread 1 of 3, then 2 of 2.
    sequence([5, 3, 5, 1, 1, 2, 1, 46, 1, 2]);
    let r = await m.execute("av_giro", {});
    equal(text(r, ["titulo", "narrado"]), [
      "Giro de la trama: 3 giros",
      "1. " + turns[2].texto + " · " + tone[4].texto,
      "2. Meta: Alguien que importaba sale de la historia: se va, cae o desaparece.",
      "Tiene que ver con: Ilvar.",
      "3. Meta: Dos asuntos que parecían distintos resultan ser el mismo.",
      "Tiene que ver con: La deuda y La boda.",
    ], "3 giros: una palabra de Giros y una de Tono; los Meta dicen con qué tienen que ver, de tus listas (los hilos, sin relojes)");
    equal(r.sugerencias.map((s) => s.lista + ": " + s.nombre + " — " + s.notas), ["hilos: " + turns[2].texto + " · " + tone[4].texto + " — Giro: " + turns[2].texto + " · " + tone[4].texto + "."],
      "solo el de palabras se propone como Hilo (los Meta que eligen de tus listas, no)");
    equal(r.lineas.some((l) => /Hilos al azar · d3: 1 → La deuda/.test(l.texto)) && r.lineas.some((l) => /Hilos al azar · d2: 2 → La boda/.test(l.texto)), true, "el segundo hilo no repite el primero");
    delete p.datos.opciones.av_cantidad;
    sequence([5, 1, 2, 5, 1, 2, 5, 1, 2, 5, 1, 2, 5, 1, 2]);
    equal(text(await m.execute("av_giro", {}), ["titulo"]), ["Giro de la trama: 5 giros"], "por defecto, 5 giros");

    const g = turns.findIndex((e) => tone.some((t) => t.texto === e.texto));
    if (g >= 0) {
      const t = tone.findIndex((e) => e.texto === turns[g].texto);
      sequence([5, g + 1, t + 1, t === 0 ? 2 : 1]);
      equal(text(await m.execute("av_plot_point", {}), ["narrado"]), [turns[g].texto + " · " + tone[t === 0 ? 1 : 0].texto], "Giro suelto (sin número); si Giro y Tono dan la misma palabra, se vuelve a tirar el Tono");
    }

    const meta = async (n, extra) => { sequence([1, n].concat(extra || [])); return m.execute("av_plot_point", {}); };
    p.list("pnjs")[0].cerrado = true;
    equal(text(await meta(6), ["narrado"]), ["Meta: Alguien que había quedado atrás vuelve.", "Tiene que ver con: Brakk."], "«vuelve» elige entre los PNJs tachados");
    p.list("pnjs")[0].cerrado = false;
    equal(text(await meta(6, [1]), ["narrado"])[1], "Tiene que ver con: Brakk.", "sin tachados, entre todos");
    equal(text(await meta(36, [1]), ["narrado"])[1], "Tiene que ver con: Brakk y Ilvar.", "«Dos personas…»: dos PNJs distintos");
    equal(text(await meta(86, [2, 1]), ["narrado"])[1], "Tiene que ver con: La deuda y Ilvar.", "«Un asunto queda atado a una persona»: un hilo y un PNJ");
    r = await meta(51, [3]);
    equal([text(r, ["narrado"]), r.sugerencias.map((s) => s.lista + ": " + s.nombre + " — " + s.notas)],
      [["Meta: Un asunto se parte en dos frentes.", "Tiene que ver con: La boda."], ["hilos:  — Se desprende de «La boda» (giro Meta)."]], "«Un asunto se parte» propone anotar el hilo nuevo");
    p.list("hilos")[0].cerrado = true;
    equal(text(await meta(81), ["narrado"])[1], "Tiene que ver con: La deuda.", "«…se reabre» elige entre los hilos tachados");
    p.add("lugares", { nombre: "La torre" });
    equal(text(await meta(96), ["narrado"])[1], "Tiene que ver con: La torre.", "«…cambia de escenario»: un lugar de tu lista");

    // On starting an adventure (empty lists): the same phrase, without «Tiene que ver con», and it is proposed as a Thread.
    p = testGame(ids); m = new N.Engine(c, p, fakeUi([]));
    const create = Array.from({ length: 80 }, (_, i) => (i % 7) + 1); // for Create an NPC
    r = await meta(31);
    equal([text(r, ["narrado"]), r.sugerencias.map((s) => s.lista + ": " + s.nombre + " — " + s.notas)],
      [["Meta: La relación de alguien con tu personaje da un vuelco."], ["hilos: La relación de alguien con tu personaje da un vuelco — Giro (Meta): La relación de alguien con tu personaje da un vuelco."]],
      "sin PNJs: la frase sola, propuesta como Hilo");
    r = await meta(56);
    equal(r.sugerencias.map((s) => s.nombre), ["Un asunto se vuelve urgente"], "el nombre del hilo propuesto es lo que va antes de los dos puntos");
    r = await meta(21, create);
    equal([text(r, ["narrado"])[0], r.sugerencias.map((s) => s.lista)], ["Meta: Alguien nuevo entra en la historia.", ["pnjs"]], "«Alguien nuevo» tira Crear un PNJ y propone anotarlo (no como hilo)");
    p.add("hilos", { nombre: "La deuda" });
    equal(text(await meta(46), ["narrado"])[1], "Tiene que ver con: La deuda.", "«Dos asuntos…» con un solo hilo: ese");
    // Twist from scratch: 1 Meta without lists, 2 and 3 with words, 4 joins two earlier ones (draw 2 and 1 → «el 2 y el 3»), 5 splits an earlier one (draw 1 → number 2).
    p = testGame(ids); m = new N.Engine(c, p, fakeUi([]));
    p.datos.opciones.av_cantidad = 5;
    sequence([1, 1, 5, 3, 5, 5, 4, 6, 1, 46, 2, 1, 1, 51, 1]);
    r = await m.execute("av_giro", {});
    equal(text(r, ["titulo", "narrado"]), [
      "Giro de la trama: 5 giros",
      "1. Meta: Alguien que importaba sale de la historia: se va, cae o desaparece.",
      "2. " + turns[2].texto + " · " + tone[4].texto,
      "3. " + turns[3].texto + " · " + tone[5].texto,
      "4. Meta: Dos asuntos que parecían distintos resultan ser el mismo.",
      "Tiene que ver con: el 2 y el 3 de este giro.",
      "5. Meta: Un asunto se parte en dos frentes.",
      "Tiene que ver con: el 2 de este giro.",
    ], "giro de cero: los Meta de asuntos nombran giros de palabras anteriores del giro (no otros Meta)");
    equal(r.sugerencias.map((s) => s.nombre || s.notas), ["Alguien que importaba sale de la historia", turns[2].texto + " · " + tone[4].texto, turns[3].texto + " · " + tone[5].texto, "Otro frente del giro 2 de esta tirada (giro Meta)."],
      "se proponen como Hilo el Meta sin listas, los de palabras y el frente nuevo");

    section("Intérprete con Aventuras");
    const cases = [
      ["Nueva aventura", "av_giro"], ["Giro de la trama", "av_giro"], ["Tirá un giro de la trama", "av_giro"], ["Tirá un giro", "av_plot_point"], ["Otro giro", "av_plot_point"], ["Giro", "av_plot_point"],
      ["Personaje nuevo", "generar_pnj"], ["Un nuevo personaje", "generar_pnj"], ["Genera un PNJ", "generar_pnj"], ["¿Qué tono tiene la aventura?", "elemento"],
    ];
    const variants = [[ids, "mt_generar_pnj"]];
    if (N.packs.available.has("exploracion")) variants.push([["basico", "pnj", "palabras", "exploracion", "aventuras"], "mt_generar_pnj"]);
    for (const [packList, create] of variants) {
      const cc = N.packs.combine(packList), pp = testGame(packList);
      equal(cases.map(([t]) => N.interpreter.interpret(t, cc, pp).intencion), cases.map((x) => x[1]), "frases con " + packList.join(", "));
      equal(cc.interprete.intenciones.find((i) => i.id === "generar_pnj").procedimiento, create, "«Personaje nuevo» va a Crear un PNJ (" + create + ")");
    }
  }

  async function testHints() {
    section("Pistas para interpretar");
    {
      const PI = N.hints;
      equal([PI.similarOnes("enfermo", "enfermedad"), PI.similarOnes("ayuda", "ayudar"), PI.similarOnes("herir", "herida"), PI.similarOnes("casa", "casas"),
        PI.similarOnes("casa", "cama"), PI.similarOnes("robo", "robar"), PI.similarOnes("mano", "mana")], [true, true, true, true, false, false, false], "palabras parecidas: misma raíz sí, solo letras sueltas no");
      equal(PI.wordsOf("El General y la enfermedad de Murk"), ["general", "enfermedad", "murk"], "palabras con contenido: sin relleno ni cortas ni tildes");

      const dp = {
        formato: 1, id: "pistas-prueba", nombre: "Pistas", version: "0",
        estado: { listas: {
          pnjs: { texto: "PNJs", mencion: "@", campos: { relacion: { defecto: "neutral", valores: [{ id: "neutral", texto: "Neutral" }, { id: "hostil", texto: "Hostil" }] } } },
          hilos: { texto: "Hilos", mencion: "!" },
        } },
        tablas: {
          ev: { tipo: "simple", dado: "d2", entradas: [{ rango: "1", id: "pide", texto: "Alguien pide ayuda" }, { rango: "2", id: "otro", texto: "Otro" }] },
          pal: { tipo: "simple", dado: "d2", palabras: true, lista: ["Descubrir", "Enfermedad"] },
        },
        interpretacion: { guias: [
          { id: "pide_dura", cuando: { tabla: "ev", resultado: "pide", lista: "pnjs", campos: { relacion: ["hostil"] } }, preguntas: ["{nombre} es {minuscula(campos.relacion)}: ¿trampa?"] },
          { id: "pide", cuando: { tabla: "ev", resultado: "pide" }, preguntas: ["¿Qué pide {nombre}? «{palabras}»"] },
          { id: "general", cuando: { con_palabras: true }, preguntas: ["¿Qué conecta esto?"] },
          { id: "nunca", cuando: { tabla: "ev", resultado: "otro" }, preguntas: ["no debería salir"] },
        ], ganchos: [
          { id: "principal", cuando: { relacion: "principal" }, plantillas: ["P {nombre} {palabra}"] },
          { id: "enemigo", cuando: { relacion: "conexion", conexion_tipo: ["enemigo"] }, plantillas: ["X {otro} {tipo} {nombre} {fuerza} {palabra}"] },
          { id: "escena", cuando: { relacion: "escena" }, plantillas: ["E {otro} {palabra} {nombre}"] },
        ] },
      };
      const c2 = N.packs.combineData([dp]);
      equal(c2.avisos, [], "paquete con guías: sin avisos");
      const p2 = testGame(["pistas-prueba"]);
      p2.useContent(c2);
      const m2 = new N.Engine(c2, p2, fakeUi([]));
      sequence([1]);
      const r2 = await m2.execute("ev", {});
      equal(r2.tiradas.map((t) => [t.tabla, t.id, t.texto]), [["ev", "pide", "Alguien pide ayuda"]], "el motor deja el rastro de lo que salió");

      const murk = p2.add("pnjs", { nombre: "General Murk", notas: "Sufre una enfermedad que oculta.", campos: { relacion: "hostil" } });
      p2.add("pnjs", { nombre: "Nimbra", notas: "Está enfermo y preso." });
      p2.addContext({ titulo: "Premisa", texto: "Una plaga avanza. @General_Murk la oculta." });
      p2.addContext({ titulo: "Tono", texto: "Fantasía oscura." });
      p2.annotate({ tipo: "jugada", texto: "antes de la escena", lineas: [{ tipo: "narrado", texto: "No cuenta: es de otra escena." }] });
      p2.openScene({ expectativa: "escapo", tipo: "esperada" });
      p2.annotate({ tipo: "nota", texto: "Los guardias de Nimbra nos persiguen." });
      const crossedOne = p2.annotate({ tipo: "jugada", texto: "tirada tachada", lineas: [{ tipo: "narrado", texto: "No cuenta." }] });
      p2.discard(crossedOne.id);
      const t = (table, id, text, words) => ({ tabla: table, tablaNombre: table, cruzada: false, palabras: !!words, id, texto: text, nota: "" });
      const e = p2.annotate({ tipo: "jugada", texto: "", interpretacion: "Evento", lineas: [{ tipo: "narrado", texto: "Alguien pide ayuda — General Murk. Palabras: «Descubrir / Enfermedad»." }],
        rastro: { tiradas: [t("ev", "pide", "Alguien pide ayuda"), t("pal", "1", "Descubrir", true), t("pal", "2", "Enfermedad", true)], elegidos: [{ lista: "pnjs", id: murk.id, nombre: "General Murk" }] } });
      const WITH_WORDS = { palabra: 15 };   // by default the words do not count (0); here they are turned on
      equal(PI.build(p2, c2, e).crossings.length, 0, "por defecto las palabras no se cruzan (peso 0)");
      const d = PI.build(p2, c2, e, WITH_WORDS);
      equal(d.involucrados.map((f) => f.nombre), ["General Murk"], "involucrado: el que eligió el sorteo");
      equal(d.involucrados[0].campos.relacion.valor, "Hostil", "la ficha trae el campo con su texto");
      equal(d.rolled.palabras, ["Descubrir", "Enfermedad"], "palabras: solo las de las tablas marcadas");
      equal(d.crossings.map((c) => [c.etiqueta, c.findings.map((h) => h.exact)]), [["Notas de «General Murk»", [true]], ["Notas de «Nimbra»", [false]]], "cruces: «enfermedad» exacta y «enfermo» parecida");
      equal(d.escena.messages.map((x) => x.tipo), ["escena", "nota"], "escena: todo lo de esa escena hasta acá (sin lo descartado ni lo de otra escena)");
      equal(d.related.map((x) => x.nombre), ["Nimbra"], "relacionados: lo nombrado en la escena");
      equal(d.contexto.relatedOnes.map((x) => x.titulo), ["Premisa"], "Contexto: la nota que nombra al involucrado");
      equal(d.contexto.others.map((x) => x.titulo), ["Tono"], "Contexto: de las otras, solo el título");
      equal(d.preguntas, ["General Murk es hostil: ¿trampa?", "¿Qué pide General Murk? «Descubrir / Enfermedad»", "¿Qué conecta esto?"], "preguntas guía: la más específica primero, solo las que corresponden");
      const text = PI.toText(d);
      equal([text.includes("PISTAS PARA INTERPRETAR"), text.includes("General Murk (PNJs)"), text.includes("LO MÁS RELEVANTE"), text.includes("PREGUNTAS GUÍA")], [true, true, true, true], "texto plano para copiar");

      const e2 = p2.annotate({ tipo: "jugada", texto: "¿Hay guardias?", lineas: [{ tipo: "mecanico", texto: "d100: 50" }, { tipo: "narrado", texto: "Sí." }] });
      const d2 = PI.build(p2, c2, e2);
      equal([d2.noWords, d2.crossings.length, d2.involucrados.length, d2.preguntas], [true, 0, 0, []], "tirada sin palabras: no hay cruces ni preguntas generales");
      equal(PI.namedIn(p2, c2, "hablo con @General_Murk y nimbra").map((x) => x.el.nombre), ["General Murk", "Nimbra"], "nombres dentro de un texto (sin distinguir mayúsculas, con guion bajo)");
      {
        const murk = p2.list("pnjs").find((x) => x.nombre === "General Murk");
        const n1 = p2.annotate({ tipo: "nota", texto: "Le hablo a @General_Murk" });
        const j1 = p2.annotate({ tipo: "jugada", texto: "¿Me ataca?", lineas: [{ tipo: "narrado", texto: "Sí, general murk desenvaina." }] });
        p2.annotate({ tipo: "nota", texto: "Nada que ver con nadie" });
        const jd = p2.annotate({ tipo: "jugada", texto: "¿General Murk huye?" });
        p2.discard(jd.id);
        const av1 = p2.annotate({ tipo: "nota", texto: "Anotado en PNJs: @@General Murk.", aviso: true });
        const av2 = p2.annotate({ tipo: "nota", texto: "Ya existe en PNJs: @Nimbra (nota sumada).", aviso: true, agregado: "le teme a General Murk" });
        const av3 = p2.annotate({ tipo: "nota", texto: "Anotado en PNJs: @General Murk." });
        const ap = PI.appearances(p2, c2, "pnjs", murk.id).map((x) => x.id);
        equal([ap.includes(n1.id), ap.includes(j1.id), ap.includes(jd.id), ap[ap.length - 1]], [true, true, false, av2.id], "apariciones: notas y tiradas (también en la respuesta, sin marca), sin descartadas, de la más vieja a la más nueva");
        equal([ap.includes(av1.id), ap.includes(av2.id), ap.includes(av3.id)], [false, true, false], "apariciones: de los avisos del sistema solo cuenta lo que escribió el jugador (también en avisos viejos, sin la marca)");
        equal(PI.appearances(p2, c2, "pnjs", "no-existe"), [], "apariciones de un elemento que no existe: ninguna");
        // A note added to someone else's sheet (e.g. from an event) that names it: it is not in the journal, but it counts.
        const nim = p2.list("pnjs").find((x) => x.nombre === "Nimbra");
        const ev = p2.annotate({ tipo: "jugada", texto: "Evento", lineas: [{ tipo: "narrado", texto: "Un personaje es puesto a prueba." }] });
        const toNim = p2.annotateIn("pnjs", nim.id, { texto: "Nos atacan; era una preocupación de @General_Murk", diario: ev.id });
        p2.annotateIn("pnjs", nim.id, { texto: "No nombra a nadie", diario: ev.id });
        p2.annotateIn("pnjs", murk.id, { texto: "Su propia nota: General Murk", diario: ev.id });
        const others = PI.annotationsNaming(p2, c2, "pnjs", murk.id);
        equal(others.map((o) => [o.el.nombre, o.a.id]), [["Nimbra", toNim.id]], "anotacionesQueNombran: lo sumado a otra ficha que lo nombra (no las suyas ni las que no lo nombran)");
        equal(PI.annotationsNaming(p2, c2, "pnjs", "no-existe"), [], "anotacionesQueNombran de un elemento que no existe: ninguna");
        equal([PI.marksIt(p2, c2, "Le hablo a @General_Murk", "pnjs", murk.id), PI.marksIt(p2, c2, "Sí, general murk desenvaina.", "pnjs", murk.id),
          PI.marksIt(p2, c2, "@Nimbra se va", "pnjs", murk.id), PI.marksIt(p2, c2, "", "pnjs", murk.id)], [true, false, false, false],
          "loMarca: solo cuenta el nombre con su símbolo (para separar «Sobre…» de «Lo nombran» en la ficha)");
      }

      // What weighs more
      equal(d.relevant.map((x) => x.nombre), ["General Murk", "Nimbra", "Premisa"], "lo más relevante: el involucrado, lo nombrado en la escena y la nota que lo nombra, de más a menos");
      equal(d.relevant[0].reasons, ["involucrado principal", "coincide con «Enfermedad»"], "motivos del puntaje");
      equal(PI.build(p2, c2, e, { palabra: 15, cantidad: 1 }).relevant.map((x) => x.nombre), ["General Murk"], "se puede ajustar cuántos se muestran");
      equal(PI.build(p2, c2, e, { palabra: 15, escena: 100 }).relevant.map((x) => x.nombre)[1], "Nimbra", "los pesos ajustados cambian el puntaje (nombrado en la escena sube)");
      p2.addContext({ titulo: "Historia", texto: "El invierno fue duro y las cosechas se perdieron en todas las aldeas del valle, y nadie recordaba un año peor que aquel. El invierno fue duro y las cosechas se perdieron en todas las aldeas del valle, y nadie recordaba un año peor que aquel. General Murk comandó el ejército del norte. El invierno fue duro y las cosechas se perdieron en todas las aldeas del valle, y nadie recordaba un año peor que aquel." });
      equal(PI.build(p2, c2, e, WITH_WORDS).contexto.relatedOnes.find((n) => n.titulo === "Historia").excerpt, "General Murk comandó el ejército del norte.", "Contexto: de una nota larga solo las frases que nombran al involucrado");

      // Roll from before the hints (without a trace): it is read from the lines
      const oldOne = p2.annotate({ tipo: "jugada", texto: "", interpretacion: "Evento", lineas: [
        { tipo: "mecanico", texto: "ev · d2: 1 → Alguien pide ayuda" }, { tipo: "mecanico", texto: "pal · d2: 1 → Descubrir" }, { tipo: "mecanico", texto: "pal · d2: 2 → Enfermedad" },
        { tipo: "narrado", texto: "Alguien pide ayuda — General Murk. Palabras: «Descubrir / Enfermedad»." }] });
      const dv = PI.build(p2, c2, oldOne, WITH_WORDS);
      equal([dv.rolled.rebuilt, dv.rolled.palabras, dv.crossings.length > 0, dv.preguntas[0]], [true, ["Descubrir", "Enfermedad"], true, "General Murk es hostil: ¿trampa?"], "tirada vieja: se reconstruye qué salió y las pistas funcionan igual");

      // Hooks: what is relevant crossed with the words, with templates of the pack
      equal(PI.build(p2, c2, e).ganchos.map((g) => g.texto), ["P General Murk Descubrir", "E Nimbra Enfermedad General Murk"], "ganchos: un dato relevante por gancho, con las palabras en rotación");
      equal([PI.build(p2, c2, e, { ganchos: 1 }).ganchos.length, PI.build(p2, c2, e, { ganchos: 0 }).ganchos.length], [1, 0], "ganchos: la cantidad se ajusta (0 = ninguno)");
      N.connections.save(p2, { a: { lista: "pnjs", id: murk.id }, b: { lista: "pnjs", id: p2.find("pnjs", "Nimbra").id }, fuerza: 3, tipo: "enemigo" });
      equal(PI.build(p2, c2, e).ganchos.map((g) => g.texto)[1], "X Nimbra enemigo General Murk 3 Enfermedad", "ganchos: la plantilla se elige según la conexión (tipo e intensidad)");
      equal(PI.build(p2, c2, e2).ganchos, [], "ganchos: sin palabras para interpretar no hay ganchos");
    }
  }

  // The browser's preferences (Options) are saved one at a time: what is accepted and how it is left.
  function testPreferences() {
    section("Preferencias del navegador");
    const D = N.query.DEFAULTS, applyChange = N.preferences.change;
    const base = { confirmar: false, marcaNota: "//", favoritos: ["a"], pistas: { escena: 5 }, ia: { activa: false, modelo: "otro" } };
    const before = JSON.stringify(base);
    const stays = (field, value) => { const r = applyChange(base, field, value); return [r.valor, r.prefs]; };
    const more = (change) => Object.assign({}, base, change);

    equal(stays("iaActiva", true), [true, more({ ia: { activa: true, modelo: "otro" } })], "prender la IA cambia solo eso: el modelo y las demás preferencias quedan");
    equal(applyChange({}, "iaActiva", true).prefs, { ia: { activa: true } }, "también si nunca se había guardado nada de la IA");
    equal(stays("confirmar", true), [true, more({ confirmar: true })], "confirmar antes de tirar");
    equal([stays("marcaNota", " ** ")[0], stays("marcaNota", "")[1].marcaNota], ["**", ""], "marca de nota: sin espacios alrededor; vacía, no hay marca");
    equal(stays("pp-principal", "50"), ["50", more({ pistas: { escena: 5, principal: 50 } })], "un peso se guarda como número, junto a los otros");
    equal(stays("pp-escena", ""), ["", more({ pistas: {} })], "un peso vacío vuelve al de siempre");
    equal([stays("pp-palabra", "0")[1].pistas.palabra, stays("pp-decaimiento", "0.83")[1].pistas.decaimiento, stays("pp-decaimiento", "1")[1].pistas.decaimiento], [0, 0.83, 1], "valen el 0 y, en lo que se conserva por mensaje, los decimales hasta 1");
    equal(stays("iaDireccion", " http://127.0.0.1:1234/ "), ["http://127.0.0.1:1234", more({ ia: { activa: false, modelo: "otro", direccion: "http://127.0.0.1:1234" } })], "dirección: sin espacios ni barra al final");
    equal([stays("iaDireccion", "")[0], stays("iaModelo", " ")], [D.direccion, [D.modelo, more({ ia: { activa: false } })]], "dirección y modelo vacíos vuelven a los de siempre");

    const fail = [["marcaNota", "#"], ["pp-principal", "-1"], ["pp-principal", "1.5"], ["pp-principal", "abc"], ["pp-cantidad", "0"], ["pp-decaimiento", "1.1"], ["iaDireccion", "localhost:1234"], ["iaDireccion", "ftp://localhost"], ["iaDireccion", "http://"]];
    equal(fail.map(([field, value]) => { const r = applyChange(base, field, value); return !!r.error && !("prefs" in r); }), fail.map(() => true), "un valor que no sirve da el motivo y no cambia nada: " + fail.map((x) => x[1]).join(", "));
    equal([applyChange(base, "pp-escena", "", true).error, applyChange(base, "pp-cantidad", "0").error, applyChange(base, "pp-decaimiento", "2").error], ["Eso no es un número.", "Tiene que ser 1 o más.", "Tiene que estar entre 0 y 1."], "letras en un número no se toman como vacío, y el motivo dice qué se espera");
    equal(JSON.stringify(base), before, "las preferencias que se le pasan no se tocan: guardar es cosa de la app");
  }

  // The Context notes that are always sent to the AI, whether or not they name somebody.
  function testGeneralNotes(c) {
    const CO = N.query;
    const newOne = () => { const p = testGame(["ia-prueba"]); p.useContent(c); return p; };
    const rollDice = (p) => p.annotate({ tipo: "jugada", texto: "¿Qué pasa?", lineas: [{ tipo: "narrado", texto: "Uno" }],
      rastro: { tiradas: [{ tabla: "giro", tablaNombre: "Giro", palabras: true, id: "", texto: "Uno", nota: "" }], elegidos: [] } });
    const context = (p, e) => CO.data(p, c, e).contexto;

    // A single note, which names nobody (the case that failed)
    let p = newOne();
    const situation = p.addContext({ titulo: "Situación", texto: "Una aldea de pescadores.\n\nTono: tranquilo." });
    let e = rollDice(p);
    const hints = () => JSON.stringify(N.hints.build(p, c, e));
    equal(context(p, e), "Nota «Situación»: Una aldea de pescadores.\nTono: tranquilo.", "una sola nota, que no nombra a nadie y sin marcar: va entera");
    equal([N.hints.build(p, c, e).relevant, N.hints.build(p, c, e).contexto.others.map((n) => n.titulo)], [[], ["Situación"]], "las Pistas siguen mostrando solo el título de esa nota");

    // Without checking any: the first one written
    const secondOne = p.addContext({ titulo: "", texto: "" });
    p.annotateInContext(secondOne.id, { texto: "Hay una feria." });
    situation.creada = "2026-01-02T00:00:00.000Z"; secondOne.creada = "2026-01-03T00:00:00.000Z";
    p.moveContext(secondOne.id, -1);
    equal([p.contextNotes()[0] === secondOne, context(p, e).startsWith("Nota «Situación»"), context(p, e).includes("feria")], [true, true, false], "sin marcar: va solo la primera que se escribió, aunque se reordene la lista");
    const oldOne = p.addContext({ titulo: "Vacía", texto: " " });
    oldOne.creada = "2026-01-01T00:00:00.000Z";
    equal(context(p, e).startsWith("Nota «Situación»"), true, "una nota vacía no cuenta como la primera");

    // Checked
    const before = hints(), unmarked = JSON.stringify(situation);
    p.editContext(secondOne.id, { siempre: true });
    equal(context(p, e), "Nota: Hay una feria.", "con una marcada, va esa y no la primera; lo sumado desde el diario también cuenta, y sin título no se inventa uno");
    p.editContext(situation.id, { siempre: true });
    equal(context(p, e), "Nota: Hay una feria.\nNota «Situación»: Una aldea de pescadores.\nTono: tranquilo.", "varias marcadas: van todas, en el orden de la lista");
    equal(hints(), before, "marcar una nota no cambia las Pistas");
    equal(N.Game.fromJson(p.exportGame()).contextNotes().map((n) => !!n.siempre), [true, true, false], "exportar e importar: la marca se conserva");
    p.editContext(situation.id, { texto: situation.texto });
    equal(situation.siempre, true, "guardar la nota sin decir nada de la marca no la saca");
    p.editContext(situation.id, { siempre: false });
    equal(["siempre" in situation, Object.keys(situation).join() === Object.keys(JSON.parse(unmarked)).join()], [false, true], "desmarcar: el dato se va de la nota");

    // The limit
    p.add("pnjs", { nombre: "Nimbra", notas: "Espía de la reina." });
    p.editContext(secondOne.id, { texto: "Nimbra anda por acá. " + "Llueve sin parar. ".repeat(60) });
    e = p.annotate({ tipo: "jugada", texto: "¿Qué quiere @Nimbra?", lineas: [{ tipo: "narrado", texto: "Uno" }] });
    let x = context(p, e);
    equal([x.length > 1000, x.indexOf("Hay una feria.") < x.indexOf("Nimbra (PNJs)"), x.split("Nimbra anda por acá").length], [true, true, 2], "marcada y larga: va entera, antes de la ficha, y no se repite lo que muestran las Pistas");
    p.editContext(secondOne.id, { texto: "Llueve sin parar. ".repeat(400) });
    x = context(p, e);
    equal([x.length <= CO.LIMITS.contexto, x.startsWith("Nota: Llueve"), x.endsWith("…")], [true, true, true], "una nota más larga que el límite se corta ahí");

    // Those of a scene
    p = newOne();
    p.openScene({ expectativa: "Llegamos al puerto", tipo: "esperada" });
    p.annotate({ tipo: "nota", texto: "Nadie nos recibe.", deEscena: true });
    const ofScene = p.sceneNote(1, true);
    p.openScene({ expectativa: "", tipo: "esperada" });
    e = rollDice(p);
    equal(context(p, e), "", "sin marcar, una nota de escena no va");
    p.editContext(ofScene.id, { siempre: true });
    equal(context(p, e), "Nota «Escena 1»: Llegamos al puerto\nNadie nos recibe.", "marcada, va con su premisa y sus notas");
  }

  // What the player writes with «Interpretation» below a roll (without AI): it is saved in the entry, in `significado`.
  // The request to the AI, always with a fake function instead of js/interpretation.js.
  async function testQuery() {
    section("Interpretar con IA (con una función falsa)");
    const trueOne = N.interpretation;
    try { await testFakeQuery(); }
    finally { if (trueOne === undefined) delete N.interpretation; else N.interpretation = trueOne; }
  }
  async function testFakeQuery() {
    const CO = N.query;
    const simple = (name, more) => Object.assign({ nombre: name, tipo: "simple", dado: "d2", lista: ["Uno", "Dos"] }, more);
    const c = N.packs.combineData([{
      formato: 1, id: "ia-prueba", nombre: "IA", version: "0",
      estado: { listas: { pnjs: { texto: "PNJs", mencion: "@", campos: { oficio: { texto: "Oficio", tipo: "texto" } } }, lugares: { texto: "Lugares", mencion: "#" } } },
      tablas: {
        quien: simple("Quién es", { palabras: true, tipo_interpretacion: "persona" }), giro: simple("Giro", { palabras: true, tipo_interpretacion: "gancho" }),
        pal: simple("Palabras", { palabras: true }), idea: simple("Idea"), medida: simple("Medida", { respuesta: true }), raro: simple("Raro", { palabras: true, tipo_interpretacion: "cosa" }),
      },
    }]);
    equal([c.avisos.length, c.avisos[0].includes("'cosa' no existe (persona, gancho, lugar, objeto, conversacion)"), "tipo_interpretacion" in c.tablas.raro, c.tablas.quien.tipo_interpretacion], [1, true, false, "persona"], "tipo de una tabla: uno que no existe da un aviso y no se usa");

    const p = testGame(["ia-prueba"]);
    p.useContent(c);
    const murk = p.add("pnjs", { nombre: "General Murk", notas: "Manda la guardia.", campos: { oficio: "Soldado" } });
    const nimbra = p.add("pnjs", { nombre: "Nimbra", notas: "Espía de la reina." });
    p.add("lugares", { nombre: "Faro viejo" });
    N.connections.save(p, { a: { lista: "pnjs", id: murk.id }, b: { lista: "pnjs", id: nimbra.id }, fuerza: 4, tipo: "enemigo", nota: "" });
    p.addContext({ titulo: "La traición", texto: "@General_Murk vendió el puerto." });
    const play = (text, outcome, rolls, more) => p.annotate(Object.assign({ tipo: "jugada", texto: text, lineas: [{ tipo: "narrado", texto: outcome }],
      rastro: { tiradas: rolls.map(([table, comesOut]) => ({ tabla: table, tablaNombre: table, cruzada: table === "oraculo", palabras: !!(c.tablas[table] || {}).palabras, id: "", texto: comesOut, nota: "" })), elegidos: [] } }, more));
    const data = (e) => CO.data(p, c, e);

    // What is sent
    p.openScene({ expectativa: "otra cosa", tipo: "esperada" });
    p.annotate({ tipo: "nota", texto: "Esto fue antes." });
    p.openScene({ expectativa: "escapo con @Nimbra", tipo: "esperada" });
    play("¿Nos siguen?", "Sí, y…", [["oraculo", "Sí, y…"]], { significado: "Nos sigue la guardia\nde @General_Murk." });
    p.discard(play("¿Llueve?", "No.", [["oraculo", "No"]]).id);
    p.annotate({ tipo: "nota", texto: "Nos metemos en el #Faro_viejo" });
    const e = play("¿Quién es @General_Murk?", "Uno / Dos", [["quien", "Uno"], ["quien", "Dos"]], { significado: "Esto ya lo escribí yo." });
    p.annotate({ tipo: "nota", texto: "Esto fue después." });
    const before = JSON.stringify(p.datos), d = data(e);
    equal([Object.keys(d), d.tipo, d.idioma, d.pregunta, d.palabras], [["tipo", "idioma", "contexto", "hechos", "pregunta", "palabras"], "persona", "es", "¿Quién es General Murk?", ["Uno", "Dos"]], "datos: tipo, idioma, contexto, hechos, pregunta y palabras (sin símbolos de mención)");
    const fromBeforeLanguage = N.language.current;
    try { equal(["es", "en"].map((i) => { N.language.current = i; return [CO.data(p, Object.assign({}, c, { idioma: "en" }), e).idioma, data(e).idioma]; }), [["en", "es"], ["en", "es"]], "idioma: el de la partida, sea cual sea el de la interfaz"); }
    finally { N.language.current = fromBeforeLanguage; }
    equal(d.hechos, ["Escena 2 (esperada): escapo con Nimbra", "¿Nos siguen? → Sí, y… → Nos sigue la guardia de General Murk.", "Nos metemos en el Faro viejo"],
      "hechos: lo de esta escena hasta la tirada, en orden y con las interpretaciones; sin lo descartado, lo de otra escena ni lo de después");
    const lines = d.contexto.split("\n");
    equal(lines.slice(0, 2), ["Nota «La traición»: General Murk vendió el puerto.", "General Murk (PNJs). Oficio: Soldado. Notas: Manda la guardia. Conexiones: Nimbra (enemigo)."], "contexto: primero, la nota general; después, el involucrado principal con su ficha");
    equal([lines.filter((x) => x.includes("La traición")).length === 1, lines.some((x) => x === "Nimbra (PNJs). Espía de la reina."), d.contexto.includes("Resultado completo")], [true, true, false],
      "contexto: después, lo demás que ordenan las Pistas, sin repetir la nota general; el resultado no se repite si son solo las palabras");
    equal([JSON.stringify(d).includes("ya lo escribí"), JSON.stringify(p.datos) === before], [false, true], "datos: no manda lo que ya se escribió en esa misma tirada, y armarlos no toca la partida");

    const o = data(play("¿Es una trampa?", "Sí, pero…", [["oraculo", "Sí, pero…"]]));
    equal(["tipo" in o, o.palabras], [false, ["Sí, pero…"]], "sin tipo, no se manda; si la tirada no da palabras, va el resultado");
    const m = data(play("Sala", "Chica. Hay: Uno.", [["medida", "Chica"], ["pal", "Uno"]]));
    equal([m.palabras, m.contexto.split("\n")[1] === "Resultado completo: Chica. Hay: Uno.", data(play("", "Uno", [["idea", "Uno"]], { interpretacion: "Idea suelta" })).pregunta], [["Uno"], true, "Idea suelta"],
      "un resultado que dice más que las palabras va entero, después de la nota general; sin pregunta escrita, va la etiqueta");
    equal([data(play("a", "b", [["giro", "Uno"], ["pal", "Dos"]])).tipo, data(play("a", "b", [["giro", "Uno"], ["quien", "Dos"]])).tipo], ["gancho", undefined], "tipo: el que declaran las tablas de la tirada; si declaran dos distintos, ninguno");

    // The limits
    for (let i = 1; i <= 40; i++) p.annotate({ tipo: "nota", texto: "Hecho " + i + ": " + "pasa algo ".repeat(30) });
    p.edit("pnjs", murk.id, { notas: "Manda la guardia. ".repeat(100) });
    for (let i = 1; i <= 60; i++) p.add("pnjs", { nombre: "Vecino del puerto número " + i });
    const l = data(play("¿Qué quiere @General_Murk?", "Uno. " + "Y algo más. ".repeat(100), [["quien", "Uno"]]));
    const sum = l.hechos.join("").length;
    equal([sum <= CO.LIMITS.hechos, sum > CO.LIMITS.hechos - 500, l.hechos[0].startsWith("Escena 2"), l.hechos[l.hechos.length - 1].startsWith("Hecho 40:")], [true, true, true, true], "límite de hechos: quedan el comienzo de la escena y lo más reciente");
    equal([l.contexto.length <= CO.LIMITS.contexto, l.contexto.indexOf("General Murk (PNJs)") > 0, l.contexto.split("\n")[1].length <= CO.LIMITS.resultado + 20], [true, true, true], "límite de contexto: un resultado muy largo no tapa la ficha del involucrado");

    testGeneralNotes(c);

    // The request
    const requests = [];
    delete N.interpretation;
    const without = CO.hasAny();
    N.interpretation = { interpret: (requestedData, options) => new Promise((ok, failure) => requests.push({ datos: requestedData, opciones: options, ok, falla: failure })) };
    equal([without, CO.hasAny()], [false, true], "sin js/interpretacion.js no hay consulta");
    equal([CO.DEFAULTS.activa, CO.DEFAULTS.direccion, CO.DEFAULTS.modelo], [false, "http://localhost:1234", "google/gemma-4-12b"], "viene apagada");
    let changes = 0;
    const q = CO.create(() => changes++), op = { activa: true, direccion: "http://localhost:1234", modelo: "prueba" };
    const free = { waiting: false, propuesta: "", error: "" };
    const saved = JSON.stringify(p.datos);
    let asks = q.ask(e.id, d, op);
    const trimmed = (i) => requests[i].opciones.abortSignal.aborted;
    equal([q.of(e.id).waiting, q.of("otra"), Object.keys(requests[0].opciones), requests[0].opciones.direccion, requests[0].opciones.modelo, requests[0].datos === d, changes],
      [true, free, ["direccion", "modelo", "abortSignal"], "http://localhost:1234", "prueba", true, 1], "pedir: espera (solo en esa entrada) y manda los datos, la dirección, el modelo y la señal");
    equal([requests[0].opciones.abortSignal instanceof AbortSignal, trimmed(0)], [true, false], "la señal sirve para `fetch`, y mientras se espera no corta nada");
    requests[0].ok("  Murk es su padre.  "); await asks;
    equal(q.of(e.id), { waiting: false, propuesta: "Murk es su padre.", error: "" }, "la respuesta queda como propuesta");
    equal([JSON.stringify(p.datos) === saved, p.exportGame().includes("Murk es su padre"), N.hints.toText(N.hints.build(p, c, e)).includes("Murk es su padre")], [true, false, false], "una propuesta sin elegir no está en la partida, ni al exportar, ni en las Pistas");
    asks = q.ask(e.id, d, op); requests[1].falla(new Error("El servidor está apagado.")); await asks;
    equal(q.of(e.id), { waiting: false, propuesta: "Murk es su padre.", error: "El servidor está apagado." }, "si «Otra» falla: se ve el mensaje del error y queda la propuesta anterior");
    asks = q.ask(e.id, d, op); q.cancel(); requests[2].ok("Tarde"); await asks;
    equal(q.of(e.id), { waiting: false, propuesta: "Murk es su padre.", error: "" }, "cancelar: lo que llega después se ignora");
    // Like `fetch`: on being cut, it fails
    const likeFetch = { interpret: (x, o) => new Promise((ok, failure) => o.abortSignal.addEventListener("abort", () => failure(new DOMException("Se cortó", "AbortError")))) };
    const fromBefore = N.interpretation;
    N.interpretation = likeFetch;
    asks = q.ask(e.id, d, op); q.cancel(); changes = 0; await asks;
    equal([q.of(e.id), changes], [{ waiting: false, propuesta: "Murk es su padre.", error: "" }, 0], "cancelar: el error que provoca el corte no se muestra ni vuelve a dibujar nada");
    N.interpretation = fromBefore;
    equal([trimmed(0), trimmed(1), trimmed(2)], [false, false, true], "cancelar corta el pedido en curso; los que ya habían terminado, no");
    p.saveMeaning(e.id, q.takeToken(e.id));
    equal([e.significado, q.of(e.id), N.hints.toText(N.hints.build(p, c, e)).includes("Murk es su padre")], ["Murk es su padre.", free, true], "usar: se guarda como la interpretación del jugador, y recién ahí la leen las Pistas");
    p.saveMeaning(e.id, "Murk es su tío.");
    equal(e.significado, "Murk es su tío.", "usada, se edita como cualquier otra");
    asks = q.ask(e.id, d, op); requests[3].ok("Otra más"); await asks; q.discard();
    equal([q.of(e.id), e.significado], [free, "Murk es su tío."], "descartar: la propuesta se va y lo guardado no cambia");
    asks = q.ask(e.id, d, op); const asks2 = q.ask("otra", d, op); requests[4].ok("De la primera"); requests[5].ok("De la segunda"); await asks; await asks2;
    equal([q.of(e.id), q.of("otra").propuesta, trimmed(4), trimmed(5)], [free, "De la segunda", true, false], "un pedido en otra entrada corta el anterior, sin mezclar las respuestas");
    q.discard();
    asks = q.ask(e.id, d, op); q.discard(); requests[6].falla(new Error("Tarde")); await asks;
    equal([trimmed(6), q.of(e.id)], [true, free], "cerrar el cuadro mientras se espera también corta el pedido, y un error tardío no se muestra");
    asks = q.ask(e.id, d, op); requests[7].ok("   "); await asks;
    N.interpretation = { interpret: () => { throw new Error("Falta el modelo."); } };
    const emptyOne = q.of(e.id);
    await q.ask(e.id, d, op);
    equal([emptyOne.propuesta, !!emptyOne.error, q.of(e.id).error], ["", true, "Falta el modelo."], "una respuesta vacía es un error; uno que salta al llamar también se muestra");

    // The app's tables
    if (!["pnj", "palabras"].every((id) => N.packs.available.has(id))) { skip("Tipos de las tablas de la app: faltan paquetes"); return; }
    const expectedOnes = ["pn_apariencia:persona", "pn_identidad:persona", "pn_motivaciones:persona", "pn_personalidad:persona", "pn_planteo:conversacion", "pn_tema:conversacion",
      "pt_ciudades:lugar", "pt_giros:gancho", "pt_lugares:lugar", "pt_mazmorras:lugar", "pt_objetos:objeto", "pt_poderes:objeto", "pt_trampas:objeto"];
    for (const suffix of ["", "-en"]) {
      const ids = ["basico", "palabras", "pnj"].map((x) => x + suffix);
      if (!ids.every((id) => N.packs.available.has(id))) { skip("Tipos de las tablas de la app: faltan los paquetes en inglés"); continue; }
      const cp = N.packs.combine(ids), pp = testGame(ids);
      pp.useContent(cp);
      equal(Object.values(cp.tablas).filter((t) => t.tipo_interpretacion).map((t) => t.id + ":" + t.tipo_interpretacion).sort(), expectedOnes, "tipos de las tablas de la app («" + cp.idioma + "»)");
      const r = await new N.Engine(cp, pp, fakeUi([])).execute("pn_conversacion", { pnj: "Ana" });
      const x = CO.data(pp, cp, pp.annotate({ tipo: "jugada", texto: "", lineas: r.lineas, rastro: { tiradas: r.tiradas, elegidos: r.elegidos } }));
      equal([x.tipo, x.idioma], ["conversacion", cp.idioma], "una conversación de verdad manda su tipo y su idioma («" + cp.idioma + "»)");
    }
  }

  async function testInterpretation() {
    section("Interpretación escrita por el jugador");
    const PI = N.hints;
    const c = N.packs.combineData([{
      formato: 1, id: "interp-prueba", nombre: "Interpretación", version: "0",
      estado: { listas: { pnjs: { texto: "PNJs", mencion: "@" } } },
      tablas: {
        pal: { nombre: "Palabras", tipo: "simple", dado: "d2", palabras: true, lista: ["Traición", "Puente"] },
        idea: { nombre: "Idea", tipo: "simple", dado: "d2", lista: ["Algo cambia", "Alguien duda"] },
        medida: { nombre: "Medida", tipo: "simple", dado: "d2", respuesta: true, lista: ["Chica", "Grande"] },
      },
    }]);
    equal(c.avisos, [], "una tabla con `respuesta: true` no da avisos");
    const p = testGame(["interp-prueba"]);
    p.useContent(c);
    const murk = p.add("pnjs", { nombre: "General Murk" }), nimbra = p.add("pnjs", { nombre: "Nimbra" });
    p.openScene({ expectativa: "escapo", tipo: "esperada" });
    const t = (table, text, words) => ({ tabla: table, tablaNombre: table, cruzada: false, palabras: !!words, id: "", texto: text, nota: "" });
    const e = p.annotate({ tipo: "jugada", texto: "¿Quién nos vendió?", interpretacion: "Acción + Tema", lineas: [{ tipo: "narrado", texto: "Traición / Puente" }],
      rastro: { tiradas: [t("pal", "Traición", true), t("pal", "Puente", true)], elegidos: [] } });
    const note = p.annotate({ tipo: "nota", texto: "Una nota" });

    // Saving, editing and deleting
    const apart = () => JSON.stringify([p.datos.listas, p.datos.contexto, p.datos.diario.length]);
    const before = apart(), withNothing = JSON.stringify(e);
    equal([p.saveMeaning(e.id, "   "), p.saveMeaning(note.id, "No va"), p.saveMeaning("no-existe", "No va"), JSON.stringify(e) === withNothing, note.significado], [null, null, null, true, undefined],
      "guardar: un texto vacío, una nota o una entrada que no existe no guardan nada");
    let notices = 0;
    p.onChange = () => notices++;
    p.saveMeaning(e.id, "  Nimbra nos vendió\nen el puente.  ");
    equal([e.significado, e.interpretacion, notices], ["Nimbra nos vendió\nen el puente.", "Acción + Tema", 1], "guardar: queda en la entrada (sin espacios de más); la etiqueta de la tirada no cambia");
    p.saveMeaning(e.id, "Nimbra avisó a la guardia.");
    equal(e.significado, "Nimbra avisó a la guardia.", "editar: reemplaza el texto");
    p.saveMeaning(e.id, " ");
    p.saveMeaning(e.id, "Nimbra avisó a la guardia.");
    equal([e.significado, notices], ["Nimbra avisó a la guardia.", 2], "editar: vacío no lo borra, y sin cambios no vuelve a guardar");
    equal(apart(), before, "no se copia a ninguna ficha ni nota, ni suma entradas al diario");

    // Exporting and importing
    const copy = N.Game.fromJson(p.exportGame());
    equal([copy.journalEntry(e.id).significado, JSON.stringify(copy.datos) === JSON.stringify(p.datos)], ["Nimbra avisó a la guardia.", true], "exportar e importar: se conserva");
    p.onChange = null;

    // Hints of a later roll
    const e2 = p.annotate({ tipo: "jugada", texto: "¿Nos siguen?", lineas: [{ tipo: "narrado", texto: "Sí." }] });
    const reads = () => { const d = PI.build(p, c, e2); return { d, texto: PI.toText(d), named: d.escena.named.map((x) => x.nombre) }; };
    let l = reads();
    equal(l.texto.includes("· ¿Quién nos vendió? → Traición / Puente → Nimbra avisó a la guardia."), true, "Pistas: en la escena se lee pregunta → resultado → interpretación");
    equal([l.named, l.d.relevant.map((x) => x.nombre)], [["Nimbra"], ["Nimbra"]], "Pistas: a quien nombra solo la interpretación cuenta como nombrado en la escena");
    // The sheet's «In the journal»: the roll that names it in its interpretation is shown, without copying anything
    const ap = (el) => PI.appearances(p, c, "pnjs", el.id).map((x) => [x.id === e.id, x.texto, x.respuesta, x.significado, x.inText, x.inMeaning]);
    const sheets = JSON.stringify(p.datos.listas);
    equal([ap(nimbra), ap(murk)], [[[true, "¿Quién nos vendió?", "Traición / Puente", "Nimbra avisó a la guardia.", false, true]], []],
      "ficha: la tirada sale en la de quien nombra su interpretación (y solo en esa), con la interpretación aparte del resultado");
    equal([JSON.stringify(p.datos.listas) === sheets, (nimbra.anotaciones || []).length], [true, 0], "ficha: es solo mostrarla, el texto no se copia");
    const withScene = Object.assign({}, c, { estado: Object.assign({}, c.estado, { listas: { pnjs: Object.assign({}, c.estado.listas.pnjs, { diario_en_escena: true }) } }) });
    equal(PI.journalInScene(p, withScene, e.escena), [], "nota de la escena: no suma una tirada que lo nombra solo en la interpretación");
    // Hints of the same roll
    let d = PI.build(p, c, e);
    equal([d.involucrados.map((x) => x.nombre), PI.toText(d).includes("Interpretación del jugador: Nimbra avisó a la guardia.")], [["Nimbra"], true], "Pistas de la misma tirada: quien nombra la interpretación está involucrado, y el texto copiado la incluye");
    const e3 = p.annotate({ tipo: "jugada", texto: "¿Quién manda?", lineas: [{ tipo: "narrado", texto: "General Murk." }], significado: "Nimbra le pasó el dato." });
    equal(PI.build(p, c, e3).involucrados.map((x) => x.nombre), ["General Murk", "Nimbra"], "el involucrado principal sigue siendo el que dice la tirada");
    equal([ap(murk).length, ap(murk)[0].slice(4), ap(nimbra).length], [1, [true, false], 2], "ficha: la misma tirada sale en la de quien nombra el resultado y en la de quien nombra la interpretación");

    // Deleting
    equal([p.deleteMeaning(e.id), "significado" in e, p.deleteMeaning(e.id)], [true, false, false], "borrar: el dato se va de la entrada (la segunda vez no hay nada)");
    equal(JSON.stringify(e), withNothing, "borrar: la tirada queda como antes de interpretarla");
    l = reads();
    equal([l.named, l.texto.includes("· ¿Quién nos vendió? → Traición / Puente\n")], [[], true], "borrada, las Pistas ya no la leen");
    equal(ap(nimbra).some((x) => x[0]), false, "borrada, la tirada ya no sale en la ficha");

    // Discarded (the tag was corrected): the interpretation stays with the crossed-out roll and does not count in the scene
    p.saveMeaning(e.id, "Fue Nimbra.");
    p.discard(e.id);
    equal([e.significado, reads().named], ["Fue Nimbra.", []], "tirada descartada: conserva su interpretación, pero las Pistas no la leen");

    // Game from before, without the datum
    const oldOne = testGame(["interp-prueba"]);
    oldOne.openScene({ expectativa: "", tipo: "esperada" });
    oldOne.annotate({ tipo: "jugada", texto: "¿Hay guardias?", interpretacion: "Pregunta de sí o no", lineas: [{ tipo: "narrado", texto: "Sí." }] });
    const openOne = N.Game.fromJson(oldOne.exportGame());
    equal([openOne.exportGame() === oldOne.exportGame(), openOne.datos.diario.some((x) => "significado" in x)], [true, false], "partida vieja, sin interpretaciones: abre igual y no se le agrega nada");

    // Where the button appears
    const va = (rolls, extra) => PI.isInterpreted(c, Object.assign({ tipo: "jugada", lineas: [], rastro: { tiradas: rolls, elegidos: [] } }, extra));
    equal([va([t("pal", "Puente", true)]), va([t("idea", "Algo cambia")]), va([t("medida", "Chica")]), va([t("medida", "Chica"), t("pal", "Puente", true)])], [true, true, false, true],
      "botón: sí con palabras o un resultado abierto; no si todo lo que salió ya es una respuesta; con una mezcla, sí");
    equal([va([]), PI.isInterpreted(c, { tipo: "jugada", lineas: [{ tipo: "mecanico", texto: "2d6: [4, 5] = 9" }] }), PI.isInterpreted(c, note)], [false, false, false], "botón: no en dados sueltos, en lo que no tiró tablas ni en una nota");
    equal([va([t("pal", "Puente", true)], { descartada: true }), va([t("pal", "Puente", true)], { retenida: { ofertas: [] } })], [false, false], "botón: no en una tirada descartada ni en una que todavía no se mostró");
    const withoutTrace = (text) => PI.isInterpreted(c, { tipo: "jugada", lineas: [{ tipo: "mecanico", texto: text }] });
    equal([withoutTrace("Idea · d2: 1 → Algo cambia"), withoutTrace("Medida · d2: 1 → Chica")], [true, false], "botón en una tirada vieja (sin rastro): se decide leyendo sus líneas");
    equal([va([t("ya-no-esta", "Puente", true)]), va([t("ya-no-esta", "Chica")])], [true, false], "botón: de una tabla que ya no está, solo si daba palabras");

    // With the app's packs
    const ids = ["basico", "palabras", "pnj", "exploracion", "aventuras"];
    if (!ids.every((id) => N.packs.available.has(id))) { skip("Dónde aparece «Interpretación»: faltan paquetes"); return; }
    const cp = N.packs.combine(ids);
    const rollDice = async (proc, entry) => {
      const pp = testGame(ids);
      pp.useContent(cp);
      const r = await new N.Engine(cp, pp, fakeUi([])).execute(proc, entry || {});
      return { r, va: PI.isInterpreted(cp, { tipo: "jugada", lineas: r.lineas, rastro: { tiradas: r.tiradas, elegidos: r.elegidos } }) };
    };
    U.randomSource = null;
    const si = [], no = [];
    for (const [proc, entry] of [["bas_pregunta"], ["bas_acciones"], ["bas_evento"], ["exp_rumor"], ["mt_generar_pnj"], ["pn_conversacion", { pnj: "Ana" }], ["av_plot_point"]]) si.push((await rollDice(proc, entry)).va);
    for (const [proc, entry] of [["bas_dados", { expresion: "2d6" }], ["exp_clima"], ["mt_dificultad_tirar"], ["xp_taberna_primera"], ["bas_reloj_nuevo", { nombre: "x" }]]) no.push((await rollDice(proc, entry)).va);
    equal(si, si.map(() => true), "con los paquetes de la app: aparece en el oráculo, las palabras, un evento, un rumor, un PNJ, una charla y un giro");
    equal(no, no.map(() => false), "con los paquetes de la app: no aparece en dados, clima, dificultad, nombre de taberna ni reloj nuevo");
    // A room: the measurements are an answer; it is only interpreted if words came up too.
    const bad2 = [];
    for (let i = 0; i < 40; i++) { const x = await rollDice("mz_sala"); if (x.va !== x.r.tiradas.some((y) => y.palabras)) bad2.push(x.r.lineas.map((y) => y.texto).join(" ")); }
    equal(bad2, [], "una sala de mazmorra: con medidas y nada que destaque, no; si trae palabras, sí");
  }

  // Typical questions and phrases in English: [«intent» or «intent|datum that has to come up in its parameters», phrases].
  const PHRASES_EN = [
    ["pregunta", `Is the door locked? / Will the blacksmith help me? - / Is there anyone else here? / Is there a secret door? / Is there someone behind the door? / Do they have a sword? / Isn't this the thief from last night? / Any guards around? / Has anyone been in this room? / Do I find a door? / Is the city under siege? / Does the innkeeper want something from me? / He is lying to me, right? / Does he believe me? / Do we make it in time? / Does the door open? / Do I manage to open the door? / Can I find a secret passage? / Does anything happen while we sleep? / Should I trust him? / Are we lost`],
    ["pregunta|muy_probable", `Are there guards at the door? ++`],
    ["pregunta|probable", `Is there anyone in the tavern? (likely)`],
    ["pregunta|50_50", `Does the merchant know the truth? maybe / Is anyone in the room? 50/50`],
    ["pregunta|muy_improbable", `Can I climb the wall? very unlikely`],
    ["escena", `New scene: I arrive at the inn / scene I reach the harbor`],
    ["fin_escena", `End scene`],
    ["reloj_nuevo", `new clock The soldiers catch up with us`],
    ["evento", `Random event`],
    ["dados", `"1d7+2d4`],
    ["elemento|pt_lugares", `Describe #tavern / What is the tavern like? / What do I see in the room? / What kind of place is it?`],
    ["descripcion", `Describe the sword / What is in the chest? / What's on the table? / What do I see? / What does the merchant look like? / What is the animal like? / How does the cave smell? / whats in the box / What do I find in the chest? / What is she like? / Tell me about the captain`],
    ["acciones", `What does @Brakk do? / What is going on? / What’s happening here? / What happens next? / Why did they leave? / What is the guard doing? / What is the merchant doing in the market? / What happens in the city? / What happened to the village? / What does the spell do? / What does the king do when he sees me? / What do the guards do at the market?`],
    ["elemento|pn_motivaciones", `What does the messenger want? / What does @Merchant want? / What is the thief looking for? / What do the bandits want from the village? / What drives him?`],
    ["elemento|pn_identidad", `What does the innkeeper do for a living? / What is her occupation? / What does he do for a living`],
    ["elemento|pn_personalidad", `What is his personality? / What kind of person is the captain? / How does the captain behave?`],
    ["elemento|pt_ciudades", `What is the city like? / What are the streets like? / How are things in the village? / Tell me about the town / What do I find in the village?`],
    ["elemento|pt_mazmorras", `What is the crypt like? / What is in the dungeon?`],
    ["elemento|pt_trampas", `What trap is it? / What kind of trap protects the chest?`],
    ["elemento|pt_objetos", `What object is it?`],
    ["elemento|pt_poderes", `What power does the ring have?`],
    ["elemento|pt_tono", `What is the tone of the adventure?`],
    ["elemento|pt_giros", `What twist comes next?`],
    ["conflicto_nuevo", `conflict escape from the harbor with the map / Start conflict`],
    ["intercambio", `exchange do I reach the boat? +`],
    ["conflicto_cerrar", `close conflict`],
    ["encuentro", `encounter / set up an encounter`],
    ["dificultad", `encounter difficulty`],
    ["dinamica", `encounter dynamics`],
    ["conversacion", `I talk to @Brakk / I talk to the old man about the map / What does the innkeeper tell me? / What does she say? / I speak to the king / And what does he tell us? / We have a word with the captain`],
    ["abierta", `What does the letter say? / Who is the traitor? / Where is the key? / How many soldiers are there? / Which way did they go? / Whose sword is this? / What does the old woman sell? / What color is the dragon? / What is that noise? / How far is the next town? / How many rooms are there? / Who lives in the tower? / Who runs the shop? / Where is the nearest inn? / When does the ship leave? / What does the book say? / How does the king react? / What's he hiding?`],
    ["generar_pnj", `Create an NPC / Random NPC`],
    ["av_giro", `New adventure / Plot twist`],
    ["av_plot_point", `One twist / Another twist`],
    ["ex_clima", `What is the weather like today? / How is the weather? / What's the weather`],
    ["vj_entrar", `I enter the hex`],
    ["vj_esperar", `I wait a few hours`],
    ["ex_campamento", `I camp / We make camp / I rest / We spend the night in the cave / I sleep until dawn / We stop to rest / I go to sleep`],
    ["ex_terreno|bosque", `I explore the forest / I walk through the forest`],
    ["ex_terreno", `We press on / We cross the river`],
    ["ex_viaje", `I travel to the coast / We set out at dawn / I head north / We ride to the castle`],
    ["mz_nueva", `I enter the dungeon / New dungeon / I go down into the crypt`],
    ["mz_pasillo", `I go down the corridor / I follow the tunnel`],
    ["mz_puerta", `I open the door`],
    ["mz_tras_puerta", `What is behind the door? / We go through the door`],
    ["mz_secreta", `I find a secret door`],
    ["mz_escaleras", `I go up the stairs / I take the stairs down / We walk down the stairs`],
    ["mz_sala", `I enter the room`],
    ["as_presentar", `I introduce the city / We arrive at the village / I enter the town`],
    ["loc_buscar|posada", `I look for an inn in the city / Let's find an inn`],
    ["loc_buscar|curandero", `We're looking for a healer`],
    ["loc_buscar|monturas", `I need a horse`],
    ["loc_azar", `I wander around the city / What places do I find? / I want to explore the city / I go out to explore the town`],
    ["ex_taberna", `I go into the tavern`],
    ["ex_rumor", `I listen for rumors / Any rumors? / I ask around for rumours`],
    ["ex_asentamiento", `We come across a village`],
    ["as_evento", `Does anything happen in the city?`],
    ["vj_pasa_algo", `Does anything happen on the road?`],
    ["mz_pasa_algo", `Does anything happen in the dungeon?`],
    ["tabla|xp_clima", `Roll on the weather table`],
    ["tabla|pn_personalidad", `Roll on Personality`],
    ["nota", `The guard is asleep / There is a village in #1307 / Someone knocks at the door / I hide the letter under the bed / I attack the goblin / I sneak past the guards / I look around / I search the room for clues / I open the chest / I open the window / I enter the temple / The door is locked / Something moves in the dark / We leave the city / I ask the innkeeper about the tower / We fight the bandits on the bridge`],
    ["loc_buscar|biblioteca", `Find me a library`],
  ];

  // Both languages: that no text is missing, that each pack has its twin and that what is written in English is understood.
  async function testLanguages() {
    const L = N.language, IDS = L.AVAILABLE.map((x) => x.id);
    section("Idiomas: textos de la interfaz");
    equal([L.recognize("en-US"), L.recognize("ES_ar"), L.recognize("fr"), L.fromBrowser(["fr", "es-AR", "en"]), L.fromBrowser(["fr"]), L.fromBrowser([])], ["en", "es", "", "es", "en", "en"], "el idioma sale del navegador; si la app no lo tiene, inglés");
    L.add("es", { "zz.prueba": "{n} {n|cosa|cosas} en {{x}" });
    equal([L.at("es", "zz.prueba", { n: 1 }), L.at("en", "zz.prueba", { n: 2 }), L.at("en", "zz.no_existe")], ["1 cosa en {x}", "2 cosas en {x}", "zz.no_existe"], "datos, plurales y llaves; lo que falta en un idioma sale en castellano");
    delete L.textos.es["zz.prueba"];
    const keys = [...new Set(IDS.flatMap((i) => Object.keys(L.textos[i])))];
    for (const i of IDS) equal(keys.filter((k) => typeof L.textos[i][k] !== "string" || !L.textos[i][k].trim()), [], "«" + i + "»: están los " + keys.length + " textos y ninguno vacío");
    const dataOf = (t) => [...new Set(Array.from(t.replace(/\{\{/g, "").matchAll(/\{(\w+)/g), (m) => m[1]))].sort().join();
    // «{n|one|several}» and «{x}» can be built differently in each language, but neither can ask for a datum the code does not send.
    equal(keys.filter((k) => dataOf(L.textos.en[k] || "").split(",").some((d) => d && !dataOf(L.textos.es[k] || "").split(",").includes(d))), [], "ningún texto en inglés pide un dato que el de castellano no tiene");
    equal(keys.filter((k) => /[ñ¿¡«»]/.test(L.textos.en[k]) && !/Español/.test(L.textos.en[k])), [], "en los textos en inglés no quedaron signos del castellano");
    // The keys used by the code. With a double click the browser does not allow the files to be read: it is skipped.
    let sources = null;
    try {
      const pageSize = await (await fetch("index.html")).text();
      sources = [pageSize];
      for (const m of pageSize.matchAll(/<script src="(js\/[\w-]+\.js)"/g)) sources.push(await (await fetch(m[1])).text());
    } catch (e) { skip("Claves de texto que usa el código: hay que servir la carpeta"); }
    if (sources) {
      const usedOnes = new Set(sources.flatMap((f) => Array.from(f.matchAll(/(?:\bT\(|language\.(?:t|everyone)\(|data-t(?:-[\w-]+)?=|language\.at\([\w".]+, )"([\w-]+\.[\w.]+)"/g), (m) => m[1])));
      equal([usedOnes.size > 1000, [...usedOnes].filter((k) => !keys.includes(k))], [true, []], "todas las claves que usa el código existen");
    }

    section("Idiomas: paquetes");
    const PACKS = ["basico", "palabras", "pnj", "exploracion", "aventuras"], ENGLISH = PACKS.map((x) => x + "-en");
    if (!PACKS.concat(ENGLISH).every((id) => N.packs.available.has(id))) { skip("Paquetes en dos idiomas: falta alguno"); return; }
    const data = (id) => N.packs.available.get(id).datos;
    // What changes from one language to another is the texts; the lists of `FREE` can have more or fewer things and the
    // keys of `SAME`, if they are an id (without spaces), do not change.
    const FREE = new Set(["patrones", "sinonimos", "temas", "pistas", "conexion_tipo"]);
    const SAME = new Set(["id", "procedimiento", "tirar", "llamar", "guardar", "decir", "tipo", "lista", "campo", "intencion", "eje", "dado", "rango", "mencion", "guia", "frase"]);
    const different = (a, b, r) => {
      if (Array.isArray(a) !== Array.isArray(b) || typeof a !== typeof b) return [r];
      if (Array.isArray(a)) return a.length !== b.length ? [r + ": " + a.length + "/" + b.length] : a.flatMap((x, i) => different(x, b[i], r + "." + i));
      if (U.isObject(a)) {
        const ka = Object.keys(a), kb = Object.keys(b);
        if (ka.join() !== kb.join()) return [r + ": claves " + ka.concat(kb).filter((k) => !(k in a) || !(k in b)).join()];
        return ka.flatMap((k) => (FREE.has(k) ? (a[k].length && !b[k].length ? [r + "." + k + ": vacío"] : []) : SAME.has(k) && typeof a[k] === "string" && !/\s/.test(a[k]) && a[k] !== b[k] ? [r + "." + k] : different(a[k], b[k], r + "." + k)));
      }
      return typeof a === "string" ? (a.trim() && !b.trim() ? [r + ": vacío"] : []) : a === b ? [] : [r];
    };
    const withoutCover = (d) => { const x = Object.assign({}, d); for (const k of ["id", "idioma", "requiere", "activar_en_partidas_existentes"]) delete x[k]; return x; };
    for (const id of PACKS) {
      const a = data(id), b = data(id + "-en");
      equal([a.idioma, b.idioma, b.requiere || [], different(withoutCover(a), withoutCover(b), "").slice(0, 5)], ["es", "en", (a.requiere || []).map((x) => x + "-en"), []], id + ": en inglés tiene los mismos ids y la misma estructura");
    }
    const repeats = (d) => Object.entries(d.tablas || {}).flatMap(([id, t]) => {
      const groups = [t.lista, t.entradas].concat(Object.values(t.celdas || {}).map((c) => (Array.isArray(c) ? c : c.entradas))).filter(Array.isArray);
      return groups.flatMap((g) => { const v = g.map((e) => U.normalizeText(typeof e === "string" ? e : e.texto || "")).filter(Boolean); return v.filter((x, i) => v.indexOf(x) !== i).map((x) => id + ": " + x); });
    });
    for (const id of ENGLISH) equal(repeats(data(id)), [], id + ": sin repetidos dentro de una tabla");
    const visibleOnes = (o) => (Array.isArray(o) ? o.flatMap(visibleOnes) : U.isObject(o) ? Object.values(o).flatMap(visibleOnes) : typeof o === "string" ? [o] : []);
    equal(ENGLISH.flatMap((id) => visibleOnes(data(id)).filter((x) => /[ñ¿¡«»]/.test(x)).map((x) => id + ": " + x.slice(0, 80))), [], "en los paquetes en inglés no quedaron signos del castellano");

    // One slash too few in a pattern («\b» instead of «\\b») leaves an invisible character, and the pattern never fits.
    equal(PACKS.concat(ENGLISH).flatMap((id) => visibleOnes(data(id)).filter((x) => /[\x00-\x08\x0b-\x1f]/.test(x)).map((x) => id + ": " + JSON.stringify(x).slice(0, 80))), [], "en los paquetes no hay caracteres invisibles");

    const ce = N.packs.combine(PACKS), ci = N.packs.combine(ENGLISH);
    for (const [c, phrase] of [[ce, "Hay un asentamiento en"], [ci, "There is a settlement in"]]) {
      const places = c.estado.listas.lugares, d = places.registro.deducir.find((x) => new RegExp(x.patron).test(U.normalizeText(phrase)));
      const badOnes = places.registro.deducir.flatMap((x) => Object.entries(x.campos).filter(([k, v]) => !places.campos[k].valores.some((o) => o.id === v)).map(([k, v]) => x.texto + ": " + k + " = " + JSON.stringify(v)));
      equal([d && d.campos, badOnes], [{ principal: "asentamiento" }, []], "«" + phrase + "…» ofrece marcar el rasgo Asentamiento, y todo lo que se ofrece marcar existe («" + c.idioma + "»)");
    }
    equal([ce.idioma, ci.idioma, ci.avisos, N.packs.combine([]).idioma], ["es", "en", [], "es"], "el idioma de una partida es el de sus paquetes; los de inglés se combinan sin avisos");
    equal(["es", "en"].map((i) => N.packs.defaultOrder(i).filter((id) => PACKS.concat(ENGLISH).includes(id)).sort()), [PACKS.slice().sort(), ENGLISH.slice().sort()], "una partida nueva arranca solo con los paquetes de su idioma");
    const oldOne = ["basico"], newOne = ["basico-en"];
    equal([N.packs.addNew(oldOne, []).some((x) => ENGLISH.includes(x)), N.packs.addNew(newOne, []), newOne], [false, [], ["basico-en"]], "al abrir una partida no se suman paquetes de otro idioma");
    // Without knowing in which language it is played (without packs, with one that does not say it or with both mixed), neither. And it is not noted: it is left for when it is known.
    {
      const withoutLanguage = "zz-sin-idioma";
      N.packs.available.set(withoutLanguage, { datos: { formato: 1, id: withoutLanguage, nombre: "Sin idioma" }, origen: "importado" });
      const test = (l) => { const s = []; return [N.packs.addNew(l, s).filter((x) => PACKS.includes(x)), l, s.filter((x) => PACKS.includes(x))]; };
      equal([[], [withoutLanguage], ["no-instalado-en"], ["basico-en", "basico"], ["basico", "basico-en"]].map((l) => test(l.slice())),
        [[], [withoutLanguage], ["no-instalado-en"], ["basico-en", "basico"], ["basico", "basico-en"]].map((l) => [[], l, []]), "si no se sabe en qué idioma juega una partida, no se le activa nada solo (ej. una en inglés a la que se le destildó todo)");
      equal(test(["basico", withoutLanguage])[0].sort(), ["aventuras", "exploracion", "palabras", "pnj"], "con un solo idioma a la vista, los nuevos de ese idioma se suman como siempre");

      // A game in Spanish that later had the English ones checked: it is played in English and has all ten.
      const MIX = ["palabras-en", "basico-en", "exploracion-en", "pnj-en", "aventuras-en", "basico", "exploracion", "pnj", "aventuras", "palabras"];
      const game = (ids) => {
        const p = testGame(ids.slice());
        p.datos.paquetes_sumados = ["exploracion", "pnj", "palabras", "aventuras"];
        p.datos.diario.push({ id: "d1", tipo: "jugada", texto: "¿Quién cuida el faro?", lineas: [{ texto: "Palabras: Acción · d40: 1 → Abrir" }] });
        return p;
      };
      const copyOf = (p) => JSON.parse(N.storage.read("narrador.respaldo." + p.datos.id) || "null");
      const onOpening = game(MIX);
      equal([N.packs.combine(MIX).idioma, N.packs.addNew(onOpening.datos.paquetes, onOpening.datos.paquetes_sumados), onOpening.datos.paquetes, onOpening.languagesToChoose(), copyOf(onOpening)],
        ["en", [], MIX, ["es", "en"], null], "partida con los dos idiomas: al abrirla no se cambia nada, falta elegir con cuál seguir");
      equal([PACKS, ENGLISH, [], [withoutLanguage, "basico"], ["no-instalado", "basico-en"]].map((l) => game(l).languagesToChoose()), [[], [], [], [], []], "con los paquetes de un solo idioma no hay nada que preguntar");
      for (const [language, remaining] of [["es", MIX.slice(5)], ["en", MIX.slice(0, 5)]]) {
        const p = game(MIX.concat(withoutLanguage, "no-instalado")), journal = JSON.stringify(p.datos.diario);
        p.datos.nombre = "vieja"; p.saveBackup(); p.datos.nombre = "de hoy";   // there was already a copy from another change
        const outOnes = p.chooseLanguage(language), copy = copyOf(p), c = N.packs.combine(remaining);
        equal([p.datos.paquetes, outOnes, JSON.stringify(p.datos.diario) === journal, c.idioma, c.avisos], [remaining.concat(withoutLanguage, "no-instalado"), MIX.filter((x) => !remaining.includes(x)), true, language, []],
          "elegir «" + language + "»: quedan solo esos paquetes, en el mismo orden, más los que no dicen su idioma o no están instalados");
        equal([copy.nombre, copy.paquetes, copy.idioma_elegido], ["de hoy", MIX.concat(withoutLanguage, "no-instalado"), undefined], "…con una copia de justo antes, con los dos («" + language + "»)");
        p.datos.paquetes = MIX.slice();
        equal(p.languagesToChoose(), [], "…y no se vuelve a preguntar, aunque después se tilde otra vez el otro («" + language + "»)");
        N.storage.drop("narrador.respaldo." + p.datos.id);
      }
      const bothLangs = game(MIX), outBoth = bothLangs.chooseLanguage("todos");
      equal([outBoth, bothLangs.datos.paquetes, copyOf(bothLangs), N.Game.fromJson(JSON.stringify(bothLangs.datos)).languagesToChoose()], [[], MIX, null, []], "seguir con los dos: no cambia nada y, al volver a abrirla, no se pregunta más");
      const withoutCopy = game(MIX);
      withoutCopy.saveBackup = () => false;
      equal([withoutCopy.chooseLanguage("es"), withoutCopy.datos.paquetes, withoutCopy.languagesToChoose()], [null, MIX, ["es", "en"]], "si no se puede guardar la copia, no cambia nada y queda sin contestar");
      N.packs.available.delete(withoutLanguage);
    }
    // The same dice give the same roll in both languages: the same number of lines, of the same kind, and the same suggestions.
    const playGame = async (c, ids, proc, seed) => {
      const p = testGame(ids); let k = 0;
      p.add("pnjs", { nombre: "Brakk" });
      p.add("hilos", { nombre: "Zeta", campos: { subtipo: "hilo", avance: 2, largo: 10 } });
      p.add("hilos", { nombre: "Yota", campos: { subtipo: "conflicto", largo: 3, largo_contra: 3 } });
      p.add("lugares", { nombre: "0101", campos: { tipo: "casilla", codigo: "0101", terreno: ["bosque", "mar", "montanas"][seed % 3], principal: seed % 2 ? "asentamiento" : "", tamano: seed % 2 ? "ciudad" : "" } });
      const ui = { question: async (q) => { const o = q.opciones || []; k++; if (!o.length) return "3"; const x = o[(seed + k) % o.length]; return U.isObject(x) && x.id !== undefined ? x.id : x; } };
      fixedDice(seed);
      try {
        const m = new N.Engine(c, p, ui);
        if (/^mz_(pasillo|sala|tras|esc|gen)/.test(proc)) await m.execute("mz_nueva", { lugar: "0101" });
        const r = await m.execute(proc, { lugar: "0101", texto: "", pnj: "Brakk" });
        return [r.lineas.map((l) => l.tipo).join(), (r.sugerencias || []).map((x) => x.lista).join()].join(" · ");
      } catch (e) { return "error"; } // it is missing a datum that is not given to it here: it has to be missing in both
      finally { U.randomSource = null; }
    };
    const differing = [];
    for (const proc of Object.keys(ce.procedimientos)) for (const s of [1, 2, 3]) if (await playGame(ce, PACKS, proc, s) !== await playGame(ci, ENGLISH, proc, s)) differing.push(proc + " (" + s + ")");
    equal(differing, [], "con los mismos dados, cada procedimiento da la misma jugada en los dos idiomas");

    section("Idiomas: entender lo que se escribe en inglés");
    const pi = testGame(ENGLISH), I = N.interpreter;
    for (const [expected, phrases] of PHRASES_EN) {
      const [intent, datum] = expected.split("|");
      const badOnes = phrases.split(" / ").map((f) => [f, I.interpret(f, ci, pi)]).filter(([, r]) => r.intencion !== intent || (datum && !Object.values(r.parametros).includes(datum))).map(([f, r]) => f + " → " + r.intencion + " " + JSON.stringify(r.parametros));
      equal(badOnes, [], "«" + phrases.split(" / ")[0] + "» y parecidas → " + (datum ? intent + " (" + datum + ")" : intent));
    }
    equal(I.interpret("What’s happening here?", ci, pi).intencion, I.interpret("What's happening here?", ci, pi).intencion, "el apóstrofo curvo vale como el recto");
    equal([I.separate("I'm at the harbor, are there any guards?", "en"), I.separate("Is he old, or is he young?", "en").contexto, I.separate("If I climb, will they see me?", "en").contexto, I.separate("Estoy en el puerto, hay barcos?", "es").contexto],
      [{ contexto: "I'm at the harbor", pregunta: "are there any guards?" }, "", "", ""], "en inglés, la pregunta también empieza después de una coma; en español no cambia nada");
    const notes = (t) => I.suggestions(t, ci, pi).map((x) => x.lista + ":" + x.nombre).join();
    equal(["I'm in the old lighthouse", "I arrive at the inn", "We enter the tower of the mage and wait", "I talk to the old man about the map", "I'm in trouble", "I talk to him", "I go to sleep"].map(notes),
      ["lugares:old lighthouse", "lugares:inn", "lugares:tower of the mage", "pnjs:old man", "", "", ""], "propone anotar lugares y PNJ nombrados en inglés");
    equal([I.nearTables("Which weather is it?", ci, pi)[0], N.hints.wordsOf("sobre los lobos about wolves")], ["xp_clima", ["lobos", "about", "wolves"]], "tablas cercanas en inglés; las palabras que no cuentan son las del idioma de la partida");

    const A = N.learning, S = N.storage, read = S.read, write0 = S.write, box = {};
    try {
      S.read = (k) => (k in box ? box[k] : null); S.write = (k, t) => { box[k] = t; };
      A.register({ texto: "¿Cómo es la bestia?", clave: "como es la bestia", corregida: { intencion: "nota", parametros: {} } });
      L.playGame("en");
      const before = A.data().ejemplos.length;
      A.register({ texto: "What is the beast like?", clave: "what is the beast like", corregida: { intencion: "elemento", parametros: { tabla: "pt_objetos" } } });
      const similar = I.interpret("What is this beast like?", ci, pi, { aprendizaje: A }), another = I.interpret("What is the merchant like?", ci, pi, { aprendizaje: A });
      equal([before, similar.parametros.tabla, another.aprendido, N.hints.wordsOf("sobre los lobos about wolves")], [0, "pt_objetos", false, ["sobre", "lobos", "wolves"]], "una corrección en inglés se aplica a frases parecidas en inglés");
      A.deleteAll(); L.playGame("es");
      equal([Object.keys(box).sort(), A.data().ejemplos.map((e) => e.clave)], [["narrador.aprendizaje", "narrador.aprendizaje.en"], ["como es la bestia"]], "cada idioma guarda sus correcciones: borrar unas no toca las otras");
    } finally { S.read = read; S.write = write0; L.playGame("es"); }
  }

  // ---------- Stored format: games and packs as always ----------

  // It opens a game and a pack written as text, in today's format (js/tests-fixtures.js). If anything here fails,
  // a player's saved games and private packs have stopped working.
  async function testStoredFormat() {
    if (!["basico", "exploracion", "pnj", "palabras", "aventuras"].every((id) => N.packs.available.has(id))) { skip("Stored format: packs are missing"); return; }
    section("Stored format: games and packs written before");
    const F = N.fixtures;

    // A pack's tutorials can highlight something with a selector: the names the page had before still work.
    equal([N.currentSelector('#form-mapa-generar .mapa-btn, [data-mapa-cfg="orientacion"]'), N.currentSelector('.map-btn > [data-propia="mapa-btn"], .propia')],
      ['#map-generate-form .map-btn, [data-map-cfg="orientacion"]', '.map-btn > [data-propia="mapa-btn"], .propia'], "a tutorial with the old names of the page finds the same thing; new and unknown names stay as they are");

    // The pack is loaded as the app does: a <script> that calls Narrador.paquete.
    const script = document.createElement("script");
    script.textContent = F.pack;
    document.head.appendChild(script);
    script.remove();
    const reg = N.packs.available.get("faros"), rawText = JSON.parse(F.pack.slice("Narrador.paquete(".length, F.pack.lastIndexOf(")")));
    equal(reg && reg.datos, rawText, "a pack file registers itself with Narrador.paquete and keeps every key");
    equal(N.packs.unwrap(F.pack), rawText, "the same file can be imported as text");
    equal(JSON.parse(N.packs.exportGame("faros").replace(/^Narrador\.paquete\(/, "").replace(/\);\s*$/, "")), rawText, "exporting the pack gives back the same data");

    // The game.
    const p = N.Game.fromJson(F.game);
    p.save = () => {};
    equal(JSON.parse(p.exportGame()), JSON.parse(F.game), "opening and exporting a game does not change any key or value");
    const c = N.packs.combine(p.datos.paquetes);
    p.useContent(c);
    equal([c.avisos, c.idioma, c.tablas.faro_cuidador.nombre, c.estado.listas.faros.texto], [[], "es", "Quién cuida el faro", "Faros"], "the pack combines with the bundled ones without warnings");
    equal([p.find("pnjs", "nela orto").id, p.location("lugares").nombre, p.last("pnjs").nombre, p.activeItems("hilos").length, p.list("faros")[0].campos.color], ["id4", "Faro viejo", "Nela Orto", 1, "blanco"], "items are found by name, by position and by last mention");
    equal([p.currentScene().expectativa, p.sceneNotes(1).map((e) => e.texto), p.journalEntry("id12").significado, p.previousQuestion("¿Nela miente?").resultado], ["Llegamos al faro de noche", ["El mar está en calma"], "Dice la verdad, pero tiene miedo.", "Sí, pero…"], "scene, journal, interpretation and answered question are read");
    equal([N.Game.notesText(p.find("pnjs", "Nela Orto")), p.sceneAnnotations(1).map((x) => x.lista + ":" + x.a.texto)], ["Cuida el faro\n\nPerdió la llave", ["pnjs:Perdió la llave", "lugares:La puerta está trabada"]], "notes, annotations and log lines are read");
    equal(N.connections.all(p, c).filter((x) => !x.derived).map((x) => [N.connections.item(p, x.a).nombre, N.connections.item(p, x.b).nombre, x.fuerza, x.tipo, x.nota]), [["Nela Orto", "Dovik", 4, "familia", "hermanos"]], "connections are read");
    const plan = N.dungeon.current(p.datos);
    equal([plan.nombre, N.dungeon.countRooms(p.datos, plan), plan.elementos.map((e) => e.tipo + " " + e.etiqueta), plan.puertas.length, plan.datos.salas], ["Cloacas", 2, ["pasillo P1", "pasillo P1", "sala S1", "sala S2"], 3, 19], "the dungeon plan is read: rooms, corridors, doors and its own values");
    equal(N.dungeon.undo(plan) && [plan.elementos.length, plan.cursor], [3, { x: 1, y: 3, d: 1 }], "the undo history saved in the plan still works");

    // Playing with both things.
    const playGame = async (text, dice) => {
      const r = N.interpreter.interpret(text, c, p);
      sequence(dice);
      try { return [r.intencion, r.parametros, await new N.Engine(c, p, fakeUi([])).execute(N.interpreter.procedure(N.interpreter.find(c, r.intencion), r.parametros), Object.assign({ texto: text }, r.parametros))]; }
      finally { U.randomSource = null; }
    };
    const [it1, pair1, r1] = await playGame("Hago guardia ~~", [7]);
    equal([it1, pair1, r1.lineas.filter((l) => l.tipo === "narrado").map((l) => l.texto), p.datos.valores.marea], ["guardia", { clima: "tormenta" }, ["Un barco entre la niebla (marea 5)."], 5], "a procedure of the pack runs: axis shortcut, condition, option, value and text");
    equal(r1.sugerencias.map((s) => [s.lista, s.nombre, s.campos]), [["faros", "Faro tormenta", { color: "rojo" }]], "the suggestion keeps its list, name and fields");
    const [, , r2] = await playGame("Hago guardia", [2]);
    equal(r2.lineas.map((l) => [l.tipo, l.texto]).slice(-1), [["narrado", "Noche tranquila: nada."]], "the other branch of the condition runs too");
    const e = p.annotate({ tipo: "jugada", texto: "Hago guardia", interpretacion: "Guardia", lineas: r2.lineas, sugerencias: r2.sugerencias, rastro: { tiradas: r2.tiradas, elegidos: r2.elegidos } });
    equal(Object.keys(JSON.parse(p.exportGame()).diario.slice(-1)[0]).sort(), ["escena", "fecha", "id", "interpretacion", "lineas", "rastro", "sugerencias", "texto", "tipo"], "a new journal entry is stored with the same keys as before");
    equal([Object.keys(e.rastro).sort(), Object.keys(e.rastro.tiradas[0]).sort(), Object.keys(e.lineas[0]).sort()], [["elegidos", "tiradas"], ["cruzada", "id", "nota", "palabras", "tabla", "tablaNombre", "texto"], ["tabla", "texto", "tipo"]], "…and so are its rolls");
    const fresh = p.add("lugares", { nombre: "Muelle", campos: { tipo: "locacion" } });
    equal([Object.keys(fresh), Object.keys(N.Game.createNew("x", []).datos)], [["id", "nombre", "notas", "campos", "cerrado", "escena", "diario"], ["formato", "id", "nombre", "creada", "actualizada", "paquetes", "opciones", "valores", "listas", "escenas", "diario", "preguntas", "contexto"]], "new items and new games are stored with the same keys as before");

    // Where each thing is left in the browser.
    const S = N.storage, read = S.read, write0 = S.write, box = {};
    try {
      S.read = (k) => (k in box ? box[k] : null); S.write = (k, t) => { box[k] = t; };
      N.Game.fromJson(F.game).save();
      N.packs.importPack(F.pack);
      N.learning.save(JSON.parse(F.corrections));
      equal(Object.keys(box).sort(), ["narrador.aprendizaje", "narrador.paquetes.importados", "narrador.partida.compat-1", "narrador.ultima"], "games, packs and corrections are stored under the same keys");
      equal(N.learning.find("como es el farol", c), { intencion: "elemento", parametros: { tabla: "faro_cuidador" }, ejemplo: JSON.parse(F.corrections).ejemplos[0] }, "a stored correction is still applied");
    } finally { S.read = read; S.write = write0; }
    const prefs = JSON.parse(F.preferences), change = N.preferences.change(prefs, "iaActiva", true);
    equal([Object.keys(change.prefs), change.prefs.ia, N.preferences.change(prefs, "pp-cantidad", "8").prefs.pistas], [Object.keys(prefs), { activa: true, direccion: "http://localhost:1234" }, { cantidad: 8 }], "stored preferences keep their keys when one of them changes");
    N.packs.available.delete("faros");
  }

  (async () => {
    await N.packs.loadAll(["paquetes/indice.js"]);
    try { await runSteps(); }
    catch (e) { fail++; write("bad", "✗ Unexpected error: " + e.message); console.error(e); }
    U.randomSource = null;
    const r = document.getElementById("summary");
    r.textContent = (fail ? "✗ " : "✓ ") + ok + " passed, " + fail + " failed" + (skipped ? ", " + skipped + " skipped" : "");
    r.className = fail ? "bad" : "ok";
  })();
})(Narrador);
