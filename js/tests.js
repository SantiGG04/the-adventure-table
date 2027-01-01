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

  // The browser's small box, invented: what is saved in it does not touch what is really saved.
  function smallBox(o) {
    const m = new Map(Object.entries(o || {}));
    return { m, get length() { return m.size; }, key: (i) => Array.from(m.keys())[i] || null, getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } };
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
    section("Utilities");
    equal(U.readRange("1-7"), [1, 7], "range 1-7");
    equal(U.readRange("33"), [33, 33], "single range");
    equal(U.readRange("-"), null, "empty range");
    equal(U.diceBounds("2d6"), [2, 12], "bounds of 2d6");
    equal(U.normalizeText("  ¿Está   Ñandú? "), "esta nandu?", "normalize");
    equal(["1307", "0000", "-0105", "01-05", "-01-05", "-001-012", "130", "01-5", "-", "x0101"].map(U.readCode),
      [{ col: 13, row: 7, ancho: 2 }, { col: 0, row: 0, ancho: 2 }, { col: -1, row: 5, ancho: 2 }, { col: 1, row: -5, ancho: 2 }, { col: -1, row: -5, ancho: 2 }, { col: -1, row: -12, ancho: 3 }, null, null, null, null],
      "hex codes: with or without negatives (each half with its «-»)");
    equal([U.hexCode(13, 7, 2), U.hexCode(-1, 5, 2), U.hexCode(1, -5, 2), U.hexCode(-7, -12, 2), U.hexCode(0, 0, 2), U.digits(-7, 120, 3)],
      ["1307", "-0105", "01-05", "-07-12", "0000", 3], "hex codes: building the code (the opposite of reading it)");
    equal([[-3, 4], [0, -9], [-12, -1]].every(([c, f]) => { const r = U.readCode(U.hexCode(c, f, 2)); return r.col === c && r.row === f; }), true, "hex codes: round trip with negatives");
    equal(U.questionKey("¿Hay gente? (probable)"), U.questionKey("hay gente"), "the question key ignores parentheses");
    equal([U.questionKey("¿%Lyra confía en @Brakk?"), U.questionKey("Hay 50% de chances")], ["%lyra confia en @brakk", "hay 50 de chances"], "the key keeps a PC's % mark but not the % of a number");

    section("Saving without space in the browser");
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
          "without space: saving returns false and warns (without stopping); once it can again, it saves and warns only once");
      } finally { Storage.prototype.setItem = orig; }
      const other = new Error("otro"); other.name = "TypeError";
      equal([N.Game.isOutOfSpace(Object.assign(new Error("x"), { name: "QuotaExceededError" })), N.Game.isOutOfSpace(other)], [true, false], "only the lack of space is taken as lack of space");
      equal(N.Game.space().every((x) => typeof x.clave === "string" && x.tam >= x.clave.length), true, "space(): each saved thing with its size");
    }

    section("Where it is saved (browser and folder)");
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
      const fakeBox = smallBox;
      const text = (id, name, act, extra) => JSON.stringify(Object.assign({ formato: 1, id, nombre: name, actualizada: act, escenas: [], diario: [] }, extra || {}));
      const base = "narrador-pruebas-" + Date.now();
      const openItems = [];
      const fresh = async (op) => { const S = N.createStorage(Object.assign({ base, ls: fakeBox() }, op)); openItems.push(S); await S.start(); return S; };
      try {
        const ls = fakeBox({ "narrador.partida.a": text("a", "Aventura", "2026-01-01"), "narrador.respaldo.a": text("a", "Aventura", "2025-12-01", { respaldo: "2025-12-02" }),
          "narrador.preferencias": "{}", "otra.pagina": "x" });
        const S1 = await fresh({ ls });
        equal([S1.modo, S1.migrated, Array.from(ls.m.keys()), S1.read("narrador.preferencias")], ["chrome", 3, ["otra.pagina"], "{}"],
          "on starting, The Adventure Table's data moves from the small box to the browser's database (that of other pages is not touched)");
        S1.write("narrador.aprendizaje", "[1]"); S1.write("narrador.propuestas.a", "{\"t\":{\"propuesta\":\"Idea suelta\"}}"); await S1.ready(); S1.close();
        const S2 = await fresh();
        equal([S2.read("narrador.aprendizaje"), S2.read("narrador.partida.a") !== null, S2.space().length], ["[1]", true, 5], "what was written is saved when it is opened again");

        const dir = fakeFolder("Partidas");
        dir.archivos.set("exportada.json", JSON.stringify(JSON.parse(text("b", "Bosque", "2026-02-01")), null, 2));
        dir.archivos.set("vieja copia.json", text("a", "Aventura", "2025-06-01"));
        dir.archivos.set("notas.json", "{ no es una partida }");
        await S2.chooseFolder(dir); await S2.ready();
        equal([S2.placeOf("a"), S2.placeOf("b"), JSON.parse(S2.read("narrador.partida.b")).nombre, S2.read("narrador.partida.b").indexOf("\n"), dir.archivos.has("_datos del Narrador.json")],
          ["chrome", "carpeta", "Bosque", -1, true], "on choosing a folder: its games are added (if one is in both places, the newest one stays) and the shared data is copied there");
        await S2.move("a", "carpeta");
        const copies = () => dir.subs.get("_copias de antes del cambio");
        equal([S2.placeOf("a"), dir.archivos.get("Aventura.json") === S2.read("narrador.partida.a"), copies().archivos.has("Aventura.json"), dir.archivos.has("vieja copia.json"), S2.space().some((x) => x.clave.endsWith(".a") && !x.clave.startsWith("narrador.propuestas."))],
          ["carpeta", true, true, true, false], "moving to the folder: the game and its copy from before the change are left as files (and stop taking up space in the browser)");
        await S2.autoCopy("a", "abrir", S2.read("narrador.partida.a"));
        const everyFile = [dir].concat(Array.from(dir.subs.values())).flatMap((x) => Array.from(x.archivos.values())).join("\n");
        equal([everyFile.includes("Idea suelta"), everyFile.includes("narrador.propuestas"), everyFile.includes("narrador.aprendizaje"), S2.read("narrador.propuestas.a") !== null], [false, false, true, true],
          "the proposals of a game that is in the folder stay in the browser: they are in none of its files, nor in its copies");
        const b = JSON.parse(S2.read("narrador.partida.b")); b.nombre = "Bosque: Norte"; S2.write("narrador.partida.b", JSON.stringify(b)); await S2.ready();
        const a = JSON.parse(S2.read("narrador.partida.a")); a.nombre = "Aventura II"; S2.write("narrador.partida.a", JSON.stringify(a)); await S2.ready();
        equal([dir.archivos.has("Bosque Norte.json"), dir.archivos.has("exportada.json"), dir.archivos.has("Aventura II.json"), dir.archivos.has("Aventura.json")], [true, true, true, false],
          "renaming: the file takes the new name; the old one is deleted only if The Adventure Table had named it");
        const c = text("c", "Bosque: Norte", "2026-02-02"); S2.write("narrador.partida.c", c); await S2.setPlace("c", "carpeta"); S2.write("narrador.partida.c", c.replace("02-02", "02-03")); await S2.ready();
        equal(dir.archivos.has("Bosque Norte (c).json"), true, "two games with the same name: the second one carries its code in the file");

        dir.roto = true;
        S2.write("narrador.partida.a", JSON.stringify(Object.assign(a, { actualizada: "2026-03-01" }))); await S2.ready();
        const err = S2.error(); dir.roto = false; S2.retry(); await S2.ready();
        equal([err && err.lugar, S2.error(), JSON.parse(dir.archivos.get("Aventura II.json")).actualizada], ["carpeta", null, "2026-03-01"], "if the folder fails, it warns; on retrying, it saves what was missing");
        S2.close();

        const S3 = await fresh({ dir });
        equal([S3.folder().lista, S3.placeOf("a"), JSON.parse(S3.read("narrador.partida.a")).nombre, S3.read("narrador.respaldo.a") !== null], [true, "carpeta", "Aventura II", true],
          "when it is opened again, the folder's games are read from there");
        await S3.move("a", "chrome");
        equal([S3.placeOf("a"), dir.archivos.has("Aventura II.json"), copies().archivos.size, S3.read("narrador.partida.a") !== null], ["chrome", false, 0, true], "moving to the browser takes its files out of the folder");
        S3.drop("narrador.partida.b"); await S3.ready();
        equal([dir.archivos.has("Bosque Norte.json"), dir.archivos.has("exportada.json"), S3.placeOf("b")], [false, false, "chrome"], "deleting a game from the folder deletes its file and its old copies (otherwise, it would come back)");
        let blocks = null;
        try { await S3.forgetFolder(); } catch (e) { blocks = e.message; }
        S3.drop("narrador.partida.c"); await S3.ready(); await S3.forgetFolder();
        equal([!!blocks, S3.folder()], [true, null], "stop using the folder: only when it has no games left");
        S3.close();

        dir.archivos.set("_datos del Narrador.json", JSON.stringify({ formato: "narrador-datos", actualizado: "2999-01-01", datos: { "narrador.preferencias": "{\"x\":1}" } }));
        const S4 = await fresh({ dir });
        equal([S4.read("narrador.preferencias"), S4.read("narrador.aprendizaje")], ["{\"x\":1}", null], "if the folder's shared data is newer (from another computer), it is used");
        equal(S4.read("narrador.propuestas.a") !== null, true, "and the proposals of this browser stay");
        S4.close();
        dir.permission = "prompt";
        const S5 = await fresh({ dir });
        equal(S5.folder().lista, false, "without permission, the folder waits for the player to give it");

        // Trash and automatic copies (2026-12-18, requested by the player: in case a game is deleted or broken by accident).
        const fresh2 = async (op) => { const S = N.createStorage(Object.assign({ base: base + "-2", ls: fakeBox() }, op)); openItems.push(S); await S.start(); return S; };
        const dir2 = fakeFolder("Otra");
        dir2.archivos.set("Dragón.json", text("d", "Dragón", "2026-04-01"));
        const P1 = await fresh2({ dir: dir2 });
        P1.write("narrador.papelera.d", text("d", "Dragón", "2026-04-01", { enPapelera: "2026-04-02" })); P1.drop("narrador.partida.d"); await P1.ready();
        const trashed = dir2.subs.get("_papelera");
        equal([dir2.archivos.has("Dragón.json"), !!trashed && trashed.archivos.has("Dragón.json"), P1.placeOf("d"), "narrador.papelera.d" in JSON.parse(dir2.archivos.get("_datos del Narrador.json")).datos],
          [false, true, "carpeta", false], "to the trash from the folder: the file goes to «_papelera» (and is not mixed with the shared data)");
        P1.close();
        const P2 = await fresh2({ dir: dir2 });
        equal([P2.read("narrador.papelera.d") !== null, P2.read("narrador.partida.d"), P2.placeOf("d")], [true, null, "carpeta"], "when it is opened again, the folder's trash is read from there");
        const n1 = await P2.autoCopy("d", "abrir", text("d", "Dragón", "2026-04-03T10:00:00"));
        const n2 = await P2.autoCopy("d", "abrir", text("d", "Dragón", "2026-04-03T11:00:00"));
        equal([n1, n2], ["Dragón (al abrir, 2026-04-03 10.00) [d].json", null], "automatic copy: with the type and the date of the last change; if only that date changed, it does not make another one");
        for (let i = 1; i <= 4; i++) await P2.autoCopy("d", "sesion", text("d", "Dragón", "2026-04-03T1" + i + ":30:00", { escenas: [i] }));
        const cs = await P2.autoCopies("d");
        equal([cs.length, cs.filter((c) => c.tipo === "sesion").map((c) => c.fecha), cs.filter((c) => c.tipo === "abrir").length], [4, ["2026-04-03 14.30", "2026-04-03 13.30", "2026-04-03 12.30"], 1],
          "the last 3 of each type are kept for each game (on opening and during the session), from the newest to the oldest");
        equal(JSON.parse(await P2.readAutoCopy(cs[0].file)).escenas, [4], "an automatic copy is read whole");
        await P2.autoCopy("e", "abrir", text("e", "Elfo", "2026-04-03T10:00:00"));
        await P2.deleteAutoCopies("d");
        equal(Array.from(dir2.subs.get("_copias automáticas").archivos.keys()), ["Elfo (al abrir, 2026-04-03 10.00) [e].json"], "deleting the copies of one game does not touch those of another");
        P2.write("narrador.partida.d", P2.read("narrador.papelera.d")); P2.drop("narrador.papelera.d"); await P2.ready();
        equal([dir2.archivos.has("Dragón.json"), trashed.archivos.size, P2.placeOf("d")], [true, 0, "carpeta"], "restoring from the trash: it goes back to the folder");
        P2.close();
        const P3 = await fresh2();
        equal([await P3.autoCopy("d", "abrir", text("d", "Dragón", "2026-04-05")), (await P3.autoCopies("d")).length], [null, 0], "without a folder, there are no automatic copies");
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
          equal([N.Game.listSaved().length, pa.length, pa[0].nombre, !!pa[0].enPapelera, N.Game.lastId()], [0, 1, "Gnomo", true, null], "deleting a game sends it to the trash");
          equal([N.Game.restore(id), N.Game.listSaved().length, N.Game.listTrash().length, "enPapelera" in JSON.parse(N.storage.read("narrador.partida." + id))], [true, 1, 0, false],
            "restoring it returns it to the list, as it was");
          N.Game.remove(id); N.Game.deleteForever(id);
          equal([N.Game.listSaved().length, N.Game.listTrash().length], [0, 0], "deleting it for good takes it out of the trash");
          const p2 = N.Game.createNew("Hada", []); p2.save();
          N.Game.setAutoCopies(p2.datos.id, false);
          const saved = () => JSON.parse(N.storage.read("narrador.partida." + p2.datos.id));
          const another = N.Game.saveAsNew(N.storage.read("narrador.partida." + p2.datos.id), "Hada (copia)");
          equal([N.Game.listSaved().find((x) => x.id === p2.datos.id).copiasAutomaticas, saved().actualizada === p2.datos.actualizada, N.Game.listSaved().length, another !== p2.datos.id, JSON.parse(N.storage.read("narrador.partida." + another)).nombre],
            [false, true, 2, true, "Hada (copia)"], "automatic copies: they are turned off per game (without touching the date of its last change); a copy is restored as another game");
          N.Game.setAutoCopies(p2.datos.id, true);
          equal("copiasAutomaticas" in saved(), false, "when they are turned on again, the game is left as at the start");
        } finally { N.storage = real; }
      }
      equal(N.storage.cleanName('a<b>:"c"/d\\e|f?g*. '), "abcdefg", "file name: without what Windows does not accept");
      equal(N.storage.modo, "local", "in the tests, the app's storage is still the small box (it does not touch what is really saved)");
    }

    section("Expressions");
    equal(E.evaluate("1 + 2 * 3", {}), 7, "precedence");
    equal(E.evaluate("55 % 11 == 0 && 55 / 11 <= c", { c: 5 }), true, "doubles with chaos 5");
    equal(E.evaluate("55 / 11 <= c", { c: 4 }), false, "doubles with chaos 4");
    equal(E.evaluate("x ? 'si' : 'no'", { x: null }), "no", "ternary with null");
    equal(E.evaluate("a.b[1]", { a: { b: [10, 20] } }), 20, "properties and indexes");
    equal(E.evaluate("a.constructor", { a: {} }), null, "internal properties cannot be reached");
    equal([E.evaluate("contiene(t, 'cueva|ruina')", { t: "Lomas secas llenas de Cuevas" }), E.evaluate("contiene(t, 'tunel')", { t: "Túnel cavado a pico" }),
      E.evaluate("contiene(t, 'mina')", { t: "Camina sin rumbo" }), E.evaluate("contiene(t, 'pozo viejo')", { t: "Pozo viejo. 50 %" }), E.evaluate("contiene(t, 'ruina')", { t: null })],
      [true, true, false, true, false], "contiene: words that start like that, ignoring capitals and accents; phrases with spaces; never in the middle of a word");
    equal([E.evaluate("coincide(t, '[aeiouy]')", { t: "Prph" }), E.evaluate("coincide(a + b, '[^aeiouy]{4}')", { a: "Ick", b: "Kr" }),
      E.evaluate("coincide(t, '^ANG')", { t: "Ángrah" }), E.evaluate("coincide(t, '[a-')", { t: "algo" })],
      [false, true, true, false], "coincide: regular expression ignoring capitals and accents; a badly written pattern gives false");
    equal([E.evaluate("antes(t, '(')", { t: "Templo (rituales, bautizos)" }), E.evaluate("antes(t, '(')", { t: "Banco" }), E.evaluate("antes(t, '')", { t: "Banco (x)" })],
      ["Templo", "Banco", "Banco (x)"], "antes: the text up to the separator, without the trailing spaces; without a separator, all of it");
    equal([E.evaluate("despues(t, '. ')", { t: "Mazmorra: cripta. Muy chica" }), E.evaluate("despues(t, 'Tamaño:')", { t: "Tipo: X · Tamaño: Chica" }), E.evaluate("despues(t, '. ')", { t: "Banco" }), E.evaluate("despues(t, '')", { t: "Banco" })],
      ["Muy chica", "Chica", "", ""], "despues: the text after the separator, without the leading spaces; without a separator, empty");
    equal([E.evaluate("parte(t, 0, 1)", { t: "Pr" }), E.evaluate("parte(t, 1)", { t: "Pr" }), E.evaluate("parte(t, -1)", { t: "col" }), E.evaluate("parte(t, 0, 1)", { t: null })],
      ["P", "r", "l", ""], "parte: piece of a text (without an end, up to the end; negative counts from the end)");
    equal(E.evaluate("vacio(x) && !vacio('a')", {}), true, "functions");
    equal(E.interpolate("Hola {n + 1} {>k}", { n: 1 }, (k) => "[" + k + "]"), "Hola 2 [k]", "interpolate");
    equal(E.validate("1 +"), "Expresión incompleta: 1 +", "syntax error");

    section("Generic format (table by weights, crossed ii and iii, rerolling)");
    const cg = N.packs.combine(["prueba-generica"]);
    equal(cg.avisos, [], "the test pack has no notices");
    equal(cg.interprete.atajos.map((a) => a.paquete), ["prueba-generica"], "each shortcut knows which pack it comes from (for its menu)");
    equal(cg.estado.valores.tension.paquete, "prueba-generica", "each value knows which pack it comes from (for its section of the panel)");
    const pg = testGame(["prueba-generica"]);
    const mg = new N.Engine(cg, pg, fakeUi([]));
    sequence([2]); equal(mg.rollTable("temas").entrada.id, "b", "weights: 2 of 4 → B");
    pg.datos.opciones.pesos_temas = { a: 3, b: 1 };
    sequence([2]); equal(mg.rollTable("temas").entrada.id, "a", "weights replaced by an option");
    pg.datos.opciones.pesos_temas = { a: 0, b: 0 };
    sequence([1]); equal(mg.rollTable("temas").entrada.id, "a", "option with all the weights at 0 → those of the pack count");
    pg.datos.opciones.pesos_temas = { a: 0, b: 2 };
    sequence([1]); equal(mg.rollTable("temas").entrada.id, "b", "weight 0 → that entry does not come up");
    pg.datos.opciones.pesos_temas = { a: 3, b: 1 };
    sequence([5]); equal(mg.rollTable("animo", { relacion: "amigo" }).entrada.texto, "Amable", "crossed (ii) with ranges");
    sequence([7]); equal(mg.rollTable("animo", { relacion: "enemigo" }).entrada.texto, "H7", "crossed (ii) with a list");
    sequence([3, 8]); const rp = mg.rollTable("puntos", { tema: "accion" });
    equal([rp.entrada.id, rp.tiradas.length], ["pelea", 2], "crossed (iii): \'Nada\' is rolled again");
    pg.datos.opciones.relanzar_nada = false;
    sequence([3]); equal(mg.rollTable("puntos", { tema: "accion" }).entrada.id, "nada", "option off: \'Nada\' stays");
    pg.add("gente", { nombre: "Ana" }); pg.add("gente", { nombre: "Beto" });
    equal((await mg.execute("contar")).lineas[0].texto, "Hay 2 personas.", "state and lists in expressions");
    await mg.execute("subir");
    equal(pg.value("tension"), 3, "setting respects the maximum");

    section("Capacity, updating and questions with built options (generic)");
    const cc = N.packs.combine(["prueba-capacidad"]);
    equal(cc.avisos, [], "the capacity pack has no notices");
    const pc = testGame(["prueba-capacidad"]);
    const defS = cc.estado.listas.sitios;
    const town = pc.add("sitios", { nombre: "Pueblo", campos: { tam: "chico" } });
    const withoutSize = pc.add("sitios", { nombre: "Sin tamaño" });
    equal([pc.capacity("sitios", town, defS).max, pc.capacity("sitios", withoutSize, defS)], [2, null], "capacity: the maximum comes from the size; without a size there is no limit");
    const a1 = pc.add("sitios", { nombre: "A", campos: { en: town.id } });
    pc.add("sitios", { nombre: "B", campos: { en: town.id } });
    const mc = new N.Engine(cc, pc, fakeUi([a1.id]));
    equal((await mc.execute("cupo", { donde: "Pueblo" })).lineas[0].texto, "2/2 llena libres 0 ocupados 2", "capacidad step: it counts what is inside and says whether it is full");
    equal((await mc.execute("cupo", { donde: "Sin tamaño" })).lineas[0].texto, "sin dato", "capacidad step: null if the size is missing");
    const rl = await mc.execute("liberar", { donde: "Pueblo" });
    equal([rl.lineas.map((l) => l.texto), pc.find("sitios", "A").cerrado], [["Sitios: A (liberado)", "A"], true], "preguntar with opciones_de + find by id + update cerrado");
    equal((await mc.execute("cupo", { donde: "Pueblo" })).lineas[0].texto, "1/2 libres 1 ocupados 1", "a crossed-out item stops taking up space");
    pc.edit("sitios", a1.id, { cerrado: false });
    equal(pc.capacity("sitios", town, defS).usados, 2, "reopening it counts it again");
    pc.mention("sitios", "Sin tamaño");
    await mc.execute("bautizar", { donde: "Sin tamaño", nuevo: "Villa Nueva" });
    const vn = pc.find("sitios", "Villa Nueva");
    equal([vn && vn.id === withoutSize.id, vn.campos.tam, N.Game.notesText(vn), pc.datos.ultimos.sitios, pc.find("sitios", "Sin tamaño")], [true, "grande", "Fundado.", "Villa Nueva", null], "actualizar: it renames, completes fields (null does not touch), adds notes and keeps «where you are»");
    // Going up through «inside», where you are (📍) and «the last one» set by the tag (2026-11-15).
    equal([pc.raise("sitios", a1, "en", "tam") === town, pc.raise("sitios", withoutSize, "en", "tam") === withoutSize], [true, true], "subir: from what is inside to the one that has the field; if nobody has it, the same one");
    pc.datos.mapas = { sitios: { aquiId: town.id } };
    const cx0 = mc.newContext({ __latest: { sitios: null } });
    equal([pc.location("sitios") === town, cx0.aqui.sitios, cx0.ultimo.sitios], [true, "Pueblo", null], "saved location (aqui.*) and «No …» in the tag leaves ultimo.* empty");
    pc.mention("sitios", "A");
    equal(cx0.ultimo.sitios, "A", "if the roll names another one, that one rules");
    delete pc.datos.mapas;
    const bad1 = N.packs.combine(["prueba-capacidad-mala"]);
    equal(bad1.avisos.length, 3, "badly declared capacity: it warns about the field that does not exist, the wrong «inside» and the maximum that is not a number");

    section("Dice rolls (expressions)");
    equal(["1d10", "d20", "1d7+2d4", "1d100 + 10d12 + 30", "2d6-1", "30", "2D6"].map((x) => !!U.readDiceExpression(x)), [true, true, true, true, true, true, true], "valid expressions");
    equal(["", "abc", "1d", "0d6", "1d0", "2d6+", "+", "1d6 2d4", "1d6++2", "2d6x3", "1001d6"].map((x) => !!U.readDiceExpression(x)), [false, false, false, false, false, false, false, false, false, false, false], "invalid expressions");
    sequence([5, 2, 3]);
    equal(U.rollExpression("1d7+2d4+3"), { total: 13, texto: "1d7 + 2d4 + 3", detalle: "[5] + [2, 3] + 3", simple: false }, "1d7+2d4+3: it adds up each roll and the modifier");
    sequence([4, 6]);
    equal(U.rollExpression(" 2d6 - 3 "), { total: 7, texto: "2d6 - 3", detalle: "[4, 6] - 3", simple: false }, "modifiers can be subtracted (and spaces are ignored)");
    sequence([9]);
    equal(U.rollExpression("d20").simple, true, "a single die is simple");
    equal(E.evaluate("dado_valido('1d7+2d4')", {}) === true && E.evaluate("dado_valido('hola')", {}) === false, true, "dado_valido in the expressions of the format");
    sequence([3, 4]);
    let rdice = await new N.Engine(cg, pg, fakeUi([])).execute("dado_simple", {});
    equal(rdice.lineas.map((l) => l.texto), ["Daño · 2d6: 7"], "a single die without «detalle» shows only the total (as always)");
    sequence([5, 2, 3]);
    rdice = await new N.Engine(cg, pg, fakeUi([])).execute("dados", { expresion: "1d7+2d4+3" });
    equal(rdice.lineas.map((l) => l.texto), ["1d7 + 2d4 + 3: [5] + [2, 3] + 3 = 13", "Total 13."], "procedure with an expression: it shows each die and the total");
    rdice = await new N.Engine(cg, pg, fakeUi([])).execute("dados", { expresion: "quiero tirar" });
    equal(rdice.lineas.map((l) => l.texto), ["No se entiende."], "a roll that is not understood does not roll");
    U.randomSource = null;
    const itd = N.interpreter.interpret("\"1d7 + 2d4 + 3", cg, pg);
    equal([itd.intencion, itd.parametros.expresion], ["dados", "1d7 + 2d4 + 3"], "«\"» builds a dice roll and takes everything that was written");
    equal(N.interpreter.interpret("\"2d6 - 1", cg, pg).parametros.expresion, "2d6 - 1", "a literal intent does not lose the shortcuts «+» and «-»");
    equal(N.interpreter.interpret("Charlo con Ana +", cg, pg).intencion, "charla", "without the quotation mark, the shortcuts still work");

    section("Interpreter (generic)");
    const ig =N.interpreter.interpret("Hablo con @Ana y @Carlos_Pérez", cg, pg);
    equal(ig.menciones.map((m) => [m.nombre, !!m.exists]), [["Ana", true], ["Carlos Pérez", false]], "existing and new mentions");
    equal(ig.intencion, "nota", "without patterns → note");

    section("Speed: notes, shortcuts, suggestions and corrections (generic)");
    const I = N.interpreter;
    equal(I.noteMark("# El guardia miente", "#"), "El guardia miente", "«# text» is a note");
    equal(I.noteMark("#taberna llena", "#"), null, "«#place» with no space is not a note");
    equal(I.noteMark("¿Hay guardias?", "#"), null, "a question is not a note");
    equal(I.noteMark("// El guardia miente", "//"), "El guardia miente", "«// text» is a note");
    equal(I.noteMark("//El guardia miente", "//"), "El guardia miente", "«//text» with no space is also a note");
    equal(I.noteMark("//", "//"), null, "«//» alone is not a note");
    equal(I.noteMark("#taberna llena", "//"), null, "with «//», «#place» is not a note");
    equal(I.separate("Ok, estoy en un coliseo, ¿yo soy un peleador?"), { contexto: "Ok, estoy en un coliseo", pregunta: "¿yo soy un peleador?" }, "statement + question are separated");
    equal(I.separate("Estoy en el puerto. Hay barcos?"), { contexto: "Estoy en el puerto", pregunta: "Hay barcos?" }, "it also separates without ¿");
    equal(I.separate("¿Hay guardias?").contexto, "", "a question alone is not separated");
    equal(I.extractShortcuts("¿Charlo con él? -", cg), { texto: "¿Charlo con él?", ejes: { "animo.relacion": "enemigo" } }, "shortcut as a loose word");
    equal(I.extractShortcuts("Charlo con él?-", cg).ejes, { "animo.relacion": "enemigo" }, "shortcut right against the question mark");
    equal(I.extractShortcuts("a+b x-y", cg).ejes, {}, "signs inside words are not shortcuts");
    equal(I.interpret("Charlo con Ana", cg, pg).parametros.relacion, "amigo", "without a shortcut → default value");
    equal(I.interpret("Charlo con Ana +", cg, pg).parametros.relacion, "amigo", "with the shortcut + → amigo");
    equal(I.suggestions("Charlo con la herrera y @Dani", cg, pg), [{ lista: "gente", nombre: "Dani" }, { lista: "gente", nombre: "herrera", deFrase: true }], "it suggests new mentions and what the patterns recognize");
    equal(I.suggestions("Charlo con la Ana y @Beto", cg, pg), [], "it does not suggest what is already in the list");
    equal((await mg.execute("proponer")).sugerencias, [{ lista: "gente", nombre: "Carla", notas: "" }, { lista: "gente", nombre: "", notas: "sin nombre" }], "sugerir step (it skips what already exists)");
    equal((await mg.execute("proponer_nota")).sugerencias.map((x) => [x.tipo, x.lista, x.nombre, x.texto]), [["nota-en", "gente", "Ana", "Se complicó."]], "sugerir_nota step (only if the item exists; it uses its real name)");
    equal((await mg.execute("proponer_nota_botones")).sugerencias.map((x) => x.botones), [[{ texto: "Anotar y proponer Ana", procedimiento: "proponer", entrada: { cuanto: 1 }, nota_como: "nota" }]], "sugerir_nota with actions: only those that meet `si` and whose procedure exists (text with `el`; `nota_como` goes through)");
    equal((await mg.execute("proponer_nota")).sugerencias[0].botones, undefined, "sugerir_nota without buttons: it does not carry the list");

    section("List fields, find and repeat (generic)");
    equal(cg.estado.listas.gente.campos.trato.valores.map((v) => v.id), ["bueno", "malo"], "values of a field as texts → { id, texto }");
    pg.add("gente", { nombre: "Carmen", campos: { trato: "malo" } });
    equal((await mg.execute("trato", { quien: "carmen" })).lineas[0].texto, "Carmen: malo", "buscar reads the saved field (ignoring capitals)");
    equal((await mg.execute("trato", { quien: "Ana" })).lineas[0].texto, "Ana: bueno", "a field without a value takes the pack's default");
    const rt = await mg.execute("trato", { quien: "Dora" });
    equal([rt.lineas[0].texto, rt.sugerencias], ["nadie", [{ lista: "gente", nombre: "Dora", notas: "", campos: { trato: "malo" } }]], "buscar → null if it is not there; sugerir with fields");
    sequence([4, 4, 4, 9]);
    const rd = await mg.execute("distintos");
    equal([rd.lineas[1].texto, rd.lineas[2].texto], ["d10 · d10: 4 [4, se vuelve a tirar] → 4 [4, se vuelve a tirar] → 9 → 9", "4-9"], "repetir_si rolls again as long as it is met");
    sequence([5]);
    equal((await mg.execute("con_eje")).lineas[1].texto, "Amigo: Amable", "what tirar saves brings the text of each axis");
    sequence([5]);
    { const l0 = (await mg.execute("con_eje")).lineas[0]; equal([l0.tipo, l0.tabla], ["mecanico", "animo"], "the line of a roll saves the table (to open it from the journal)"); }
    sequence([7, 2, 9]);
    equal((await mg.execute("varias", { n: 3 })).lineas.map((l) => l.texto), ["1:7", "2:2", "3:9"], "repetir runs the steps n times with «vuelta»");
    equal((await mg.execute("varias", { n: 0 })).lineas, [], "repetir 0 times does nothing");
    const withGame = (t) => I.params(I.intents(cg).find((x) => x.id === "charla"), t, undefined, undefined, I.mentions(t, cg, pg), cg, { partida: pg }).quien;
    equal([withGame("Charlo con Beto"), withGame("charlo con la herrera"), withGame("Charlo con @Ana"), withGame("Charlo un rato")],
      ["Beto", "herrera", "Ana", null], "mention without a mark: name from the list, or what a suggestion pattern captures");
    equal(I.interpret("Charlo con Beto", cg, pg).parametros.quien, "Beto", "interpreting passes the game");
    const sm = I.suggestMarks("Charlo con Beto y con @Ana, luego con carmen", cg, pg);
    equal([sm && sm.texto, sm && sm.marcas.map((m) => m.nombre)], ["Charlo con @Beto y con @Ana, luego con @carmen", ["Beto", "Carmen"]], "auto tag: it adds the mark to what exists without it and leaves what is already marked");
    equal([I.suggestMarks("Charlo con @Beto", cg, pg), I.suggestMarks("Betonera nueva", cg, pg), I.suggestMarks("Nadie conocido", cg, pg)], [null, null, null], "auto tag: nothing if it is already marked, if it is part of another word or if it does not exist");

    section("Tables by topic and with a procedure of their own (generic)");
    equal([I.tableByTopics("como es el animal del bosque?", cg), I.tableByTopics("como es el bosque del animal?", cg)], ["t_animal", "t_bosque"], "topics: the one that appears first in the phrase wins");
    equal(I.tableByTopics("como es la casa noble?", cg), "t_casa_noble", "topics: if they start the same, the longest wins");
    const ie = I.interpret("¿Cómo es el bosque?", cg, pg);
    equal([ie.intencion, ie.parametros.tabla], ["elegir", "t_bosque"], "intent with topics: it adds the patterns of the tables and chooses the table");
    equal(I.interpret("¿Hay un bosque?", cg, pg).intencion, "nota", "without the form of an open question, no table is chosen");
    sequence([3, 7]);
    equal((await mg.execute("t_casa_noble")).lineas.map((l) => l.texto), ["3+7"], "table with a procedure: rolling it runs the procedure with the variable tabla");
    sequence([4]);
    equal((await mg.execute("t_casa")).lineas.length, 1, "table without a procedure: one roll");

    const pd = testGame([]);
    const j1 = pd.annotate({ tipo: "jugada", texto: "uno" });
    pd.annotate({ tipo: "nota", texto: "nota de uno", sobre: j1.id });
    pd.annotate({ tipo: "jugada", texto: "dos" });
    pd.rememberQuestion("uno", "Sí", j1.id);
    pd.discard(j1.id);
    pd.annotate({ tipo: "jugada", texto: "uno bis" }, j1.id);
    equal(pd.datos.diario.map((e) => e.texto + (e.descartada ? " (tachada)" : "")), ["uno (tachada)", "nota de uno", "uno bis", "dos"], "the correction stays next to the crossed-out roll");
    equal([pd.previousQuestion("uno"), pd.lastAnnotatable().texto], [null, "dos"], "the crossed-out one does not count as an answer");

    const A = N.learning, realStorage = A.storage;
    let memory = null;
    A.storage = { read: () => memory, write: (t) => { memory = t; } };
    try {
      equal([A.similarity("que hay en el cofre", "que hay en la caja") > 0, A.similarity("hay gente", "hay comida en la mesa") > 0], [true, false], "similar phrases: how they start matters");
      equal([A.similarity("como es el lugar", "como es el mercader") > 0, A.similarity("como es @", "como es @") > 0, A.similarity("como es el guardian", "como es el guardian viejo") > 0], [false, true, true], "similar phrases: different topics are not mixed");
      const prop = I.interpret("¿Qué hay en el cofre?", cg, pg);
      A.register({ texto: prop.texto, clave: prop.clave, propuesta: prop.propuesta, corregida: { intencion: "charla", parametros: {} } });
      const ap = I.interpret("¿Qué hay en la caja? -", cg, pg, { aprendizaje: A });
      equal([ap.intencion, ap.aprendido, ap.parametros.relacion], ["charla", true, "enemigo"], "a learned correction is applied to a similar phrase (the likelihood is not learned)");
      equal(I.interpret("Hay gente afuera", cg, pg, { aprendizaje: A }).aprendido, false, "it is not applied to different phrases");
      const pp = A.searchByWords("describime el cofre viejo", cg, "charla");
      equal([!!pp, !!A.searchByWords("describime el cofre viejo", cg, "nota"), !!A.searchByWords("describime la espada", cg, "charla")], [true, false, false], "it learns by word: same intent and a meaningful word in common");
      A.register({ texto: "¿Qué hay en el cofre?", clave: prop.clave, corregida: { intencion: "nota", parametros: {} } });
      equal(A.data().ejemplos.length, 1, "the same phrase corrected twice is saved once");
      // «Do not learn»: it undoes the record and returns the correction there was before for the same phrase.
      const r1 = A.register({ texto: "¿Qué hay en el cofre?", clave: prop.clave, corregida: { intencion: "descripcion", parametros: {} } });
      A.forget(r1);
      equal([A.data().ejemplos.length, A.data().ejemplos[0].corregida.intencion], [1, "nota"], "do not learn: it undoes the record and the earlier correction comes back");
      const r2 = A.register({ texto: "¿Cómo es la cueva?", clave: "como es la cueva", corregida: { intencion: "nota", parametros: {} } });
      A.forget(r2);
      equal(A.data().ejemplos.length, 1, "do not learn: a new phrase is left unsaved");
      // To suggest options: corrections of similar phrases or that share a meaningful word.
      A.register({ texto: "¿Quién puedo ser?", clave: "quien puedo ser", corregida: { intencion: "charla", parametros: {} } });
      equal([A.similarOnes("quien sera el visitante", cg).map((e) => e.clave), A.similarOnes("hay gente", cg).length, A.similarOnes("que hay en la caja", cg).map((e) => e.clave)],
        [["quien puedo ser"], 0, [prop.clave]], "similar corrections: by meaningful word, none if there is no relation");
    } finally {
      A.storage = realStorage;
    }

    // Game with Basic: Context notes, notes on the sheets, connections, interpreter, exporting and importing.
    const c = N.packs.combine(["basico"]);
    const p = testGame(["basico"]);
    p.add("pnjs", { nombre: "Brakk" }); p.add("pnjs", { nombre: "Capitana Roja" });
    p.add("hilos", { nombre: "Encontrar el mapa" });
    p.openScene({ expectativa: "Llego al puerto", tipo: "esperada" });

    section("Context (notes of the game)");
    {
      p.datos.contexto = []; // without the scene notes created by the earlier tests
      const n1 = p.addContext({ titulo: " Situación inicial ", texto: "Llegué a @Brakk en #puerto." });
      const n2 = p.addContext({ titulo: "Trama", texto: "" });
      equal([p.contextNotes().map((x) => x.titulo), n1.escena], [["Situación inicial", "Trama"], undefined], "adding notes (title without extra spaces)");
      p.editContext(n2.id, { texto: "El mercader miente." });
      equal(p.contextNotes()[1].texto, "El mercader miente.", "editing a note");
      p.moveContext(n2.id, -1);
      equal(p.contextNotes().map((x) => x.titulo), ["Trama", "Situación inicial"], "moving a note up");
      p.moveContext(n2.id, -1);
      equal(p.contextNotes().map((x) => x.titulo), ["Trama", "Situación inicial"], "moving the first one up does nothing");
      p.deleteContext(n2.id);
      equal(p.contextNotes().map((x) => x.titulo), ["Situación inicial"], "deleting a note");
      equal(N.Game.fromJson(p.exportGame()).contextNotes().filter((x) => !x.escena).length, 1, "the notes travel with the exported game");
      equal(N.Game.fromJson({ formato: 1, id: "x", nombre: "vieja" }).contextNotes(), [], "a game without context notes opens fine");
      // The @/# tags are read with the lists of the active packs.
      const ms = N.interpreter.mentions(n1.texto, c, p).map((x) => [x.marca, x.nombre]);
      equal(ms, [["@", "Brakk"], ["#", "puerto"]], "the tags of a note are read as mentions");
      p.deleteContext(n1.id);
      let r2 = p.annotateContext(" Trama: El mercader miente");
      const entR2 = p.annotate({ tipo: "contexto", titulo: "Trama", texto: r2.agregado, notaId: r2.nota.id });
      equal([r2.wasAdded, r2.nota.titulo, r2.nota.texto, r2.nota.anotaciones.map((a) => [a.texto, a.diario])], [false, "Trama", "", [["El mercader miente", entR2.id]]],
        "«>> Title: text» creates the note: the text goes in a box linked to the journal message (the Text stays empty, for writing by hand)");
      r2 = p.annotateContext("trama: Y su hijo lo sabe");
      equal([r2.wasAdded, p.contextNotes().length, p.contextNotes()[0].texto, p.contextNotes()[0].anotaciones.map((a) => a.texto)], [true, 1, "", ["El mercader miente", "Y su hijo lo sabe"]],
        "same title (ignoring capitals) → another box (it is not appended to the Text)");
      equal(p.noteText(p.contextNotes()[0]), "El mercader miente\nY su hijo lo sabe", "noteText: the Text and the boxes together (for tags, search and Hints)");
      r2 = p.annotateContext("Hoy llegamos tarde al puerto de la ciudad vieja");
      equal([r2.nota.titulo, r2.agregado], ["Hoy llegamos tarde al puerto de", "Hoy llegamos tarde al puerto de la ciudad vieja"], "without «Title:», the title is the start of the text");
      // Correcting and deleting a box.
      const ntr = p.contextNotes()[0], cu = ntr.anotaciones[0];
      equal([p.editContextAnnotation(ntr.id, cu.id, "El mercader mintió"), p.editContextAnnotation(ntr.id, cu.id, "  "), ntr.anotaciones[0].texto], [true, false, "El mercader mintió"], "editContextAnnotation: it changes the text; empty does not delete it");
      p.removeContextAnnotation(ntr.id, cu.id);
      equal(ntr.anotaciones.map((a) => a.texto), ["Y su hijo lo sabe"], "removeContextAnnotation");
      equal(p.annotateContext("  "), null, "an empty «>>» does nothing");
      p.datos.contexto = [];

      // Scene note: there is no longer a summary on closing it (it was removed on 2026-12-02).
      const num = p.currentScene().numero;
      p.annotate({ tipo: "nota", texto: "Llegamos al puerto", deEscena: true });
      p.datos.contexto = [];
      p.addContext({ titulo: "Trama", texto: "El mercader miente" });
      const su = p.addToContext("trama: Y su hijo lo sabe");
      equal([su && su.agregado, p.contextNotes()[0].texto, p.contextNotes()[0].anotaciones.map((a) => a.texto)], ["Y su hijo lo sabe", "El mercader miente", ["Y su hijo lo sabe"]], "«> Title: text» adds a box to the existing Context note (the Text does not change)");
      // Games from before: the bullets that had been appended to the Text become boxes, if the message they came from is recognized.
      const vc = testGame([]);
      const nv = vc.addContext({ titulo: "Trama", texto: "Escrito a mano.\n• El mercader miente\nEditada sin viñeta\n• Y su hijo lo sabe" });
      const c1 = vc.annotate({ tipo: "contexto", titulo: "Trama", texto: "El mercader miente", notaId: nv.id });
      vc.annotate({ tipo: "contexto", titulo: "Trama", texto: "Editada a mano antes", notaId: nv.id });
      const c3 = vc.annotate({ tipo: "contexto", titulo: "Trama", texto: "Y su hijo lo sabe", notaId: nv.id });
      vc.annotate({ tipo: "contexto", titulo: "Trama", texto: "Escrito a mano.\n• El mercader miente", notaId: nv.id }); // a «Save» (whole text): it is not separated
      const wc = N.Game.fromJson(vc.exportGame()), nw = wc.contextNotes()[0];
      equal([nw.texto, nw.anotaciones.map((a) => [a.texto, a.diario])], ["Escrito a mano.\nEditada sin viñeta", [["El mercader miente", c1.id], ["Y su hijo lo sabe", c3.id]]],
        "old game: the bullets added from the journal become boxes; what was edited and what was written by hand stay in the Text");
      equal([wc.separateContextAnnotations(), N.Game.fromJson(wc.exportGame()).contextNotes()[0].anotaciones.length], [0, 2], "the Context separation is done only once");
      equal(p.addToContext("Sin título que exista: algo"), null, "«> Title: text» with a title that does not exist → it is a scene note");
      equal(p.addToContext("solo una nota"), null, "«> text» without a title → it is a scene note");
      p.datos.contexto = [];

      let request = null;
      const uiCtx = (resp) => ({ question: async () => "igual", context: async (q) => { request = q; return resp(q); } });
      p.editContext(p.sceneNote(num, true).id, { texto: "Escrito a mano." });
      await new N.Engine(c, p, uiCtx(() => ({ titulo: "x", texto: "y" }))).execute("bas_fin_escena", {});
      equal([request, p.sceneNote(num).titulo, p.sceneNote(num).texto, p.contextNotes().length], [null, "Escena " + num, "Escrito a mano.", 1],
        "on closing the scene a summary is no longer offered: the scene's note stays as it was");
      equal(p.noteText(p.sceneNote(num)), "", "the note of a scene does not use its old Text (it stays saved, but it is not shown nor goes into search or Hints)");
      const another = p.openScene({ expectativa: "otra", tipo: "esperada" }).numero;
      equal([p.sceneNote(another).titulo, p.sceneNote(another).texto], ["Escena " + another, ""], "on starting a scene its Context note is created («Escena N», empty)");
      await new N.Engine(c, p, uiCtx(() => null)).execute("bas_fin_escena", {});
      equal(p.currentScene().abierta, false, "end of scene without a summary: the scene is closed anyway");

      // Deleting a scene from the journal takes its note with it (otherwise, the next scene with that number would inherit the old one).
      const last = p.currentScene().numero;
      const probe = p.add("pnjs", { nombre: "Testigo" });
      p.annotateIn("pnjs", probe.id, { texto: "Vio todo." });
      equal(p.sceneAnnotations(last).length, 1, "(a note added to a sheet during the scene)");
      p.deleteFromJournal(p.datos.diario.find((e) => e.tipo === "escena" && e.escena === last).id);
      equal(p.contextNotes().some((x) => x.escena === last), false, "deleting a scene deletes its Context note");
      equal([(probe.anotaciones || []).length, p.sceneAnnotations(last).length], [0, 0], "and the notes that were added to the sheets during the scene");

      // Games from before: each scene gets its note; a summary that already existed becomes its note, without repeating the «>» notes.
      const ve = testGame([]);
      ve.openScene({ expectativa: "Llegar", tipo: "esperada" });
      ve.annotate({ tipo: "nota", texto: "Llegamos al puerto", deEscena: true });
      ve.openScene({ expectativa: "", tipo: "al azar" });
      ve.datos.contexto = [{ id: "r1", titulo: "Resumen de la escena 1", texto: "Empezó (esperada): Llegar\n• Llegamos al puerto\n• ¿Hay guardias? → Sí.", escena: 1 }];
      const we = N.Game.fromJson(ve.exportGame());
      equal(we.contextNotes().map((x) => [x.titulo, x.escena, x.texto]), [["Escena 1", 1, "Empezó (esperada): Llegar\n• ¿Hay guardias? → Sí."], ["Escena 2", 2, ""]],
        "old game: the existing summary is the note of its scene (default title → «Escena N», without the repeated «>» notes) and the missing ones are created");
      we.sceneNote(1).texto += "\n• Llegamos al puerto";
      equal(N.Game.fromJson(we.exportGame()).sceneNote(1).texto.endsWith("• Llegamos al puerto"), true, "the cleanup of the old summary is done only once");
    }

    section("Journal notes on the sheets (one box per note)");
    {
      const q = testGame([]);
      q.openScene({ expectativa: "", tipo: "esperada" });
      const pc = q.add("pjs", { nombre: "Dorvan", notas: "Valiente." });
      const ev = q.annotate({ tipo: "jugada", texto: "Evento" });
      const a = q.annotateIn("pjs", pc.id, { texto: "  Lo ponen a prueba.  ", diario: ev.id });
      equal([a.texto, a.diario, a.escena, pc.notas, pc.anotaciones.length], ["Lo ponen a prueba.", ev.id, 1, "Valiente.", 1], "annotateIn: separate box, linked to the message and to the scene; the notes by hand do not change");
      equal(q.annotateIn("pjs", pc.id, { texto: "   " }), null, "annotateIn: an empty note is not written down");
      const noDatum = q.annotateIn("pjs", pc.id, { texto: "Otra" });
      equal(noDatum.diario, ev.id, "annotateIn without a message: it is linked to the last one of the journal");
      equal(N.Game.notesText(pc), "Valiente.\n\nLo ponen a prueba.\n\nOtra", "notesText: the notes by hand and the boxes together (for Hints and the search)");
      equal(q.sceneAnnotations(1).map((x) => [x.lista, x.el.nombre, x.a.texto]), [["pjs", "Dorvan", "Lo ponen a prueba."], ["pjs", "Dorvan", "Otra"]],
        "sceneAnnotations: what was added to sheets in that scene (it also goes in the scene's note)");
      equal(q.sceneAnnotations(2), [], "sceneAnnotations: another scene, nothing");
      const changes = [q.editAnnotation("pjs", pc.id, a.id, "Lo pusieron a prueba."), q.editAnnotation("pjs", pc.id, a.id, "  "), q.editAnnotation("pjs", pc.id, a.id, "Lo pusieron a prueba.")];
      equal(pc.anotaciones[0].texto, "Lo pusieron a prueba.", "editAnnotation: it changes the text; empty does not delete it");
      equal(changes, [true, false, false], "editAnnotation: it says whether it changed (empty or the same, no)");
      equal(q.sceneAnnotations(1)[0].a.texto, "Lo pusieron a prueba.", "corrected on the sheet, it is seen corrected in the scene (it is the same note)");
      q.removeAnnotation("pjs", pc.id, noDatum.id);
      equal(pc.anotaciones.map((x) => x.texto), ["Lo pusieron a prueba."], "removeAnnotation");
      const nextUp = q.annotateIn("pjs", pc.id, { texto: "De un procedimiento", diario: "proximo" });
      const nextId = q.annotate({ tipo: "jugada", texto: "La tirada" });
      equal(nextUp.diario, nextId.id, "annotateIn with «proximo»: it is linked to the message written next");
      const copy = q.annotateIn("pjs", pc.id, { texto: "La tirada, con lo mío", diario: ev.id, escena: 3, de: "tirada" });
      equal([copy.diario, copy.escena, copy.de], [ev.id, 3, "tirada"], "annotateIn: corrected copy of a roll, with the scene of its message and what it was");
      equal(q.annotateIn("pjs", pc.id, { texto: "Sin escena", escena: null }).escena, null, "annotateIn: a scene given empty (message outside a scene) does not take the current one");

      // Games from before: what had been appended to the end of the notes is separated into boxes, if it is recognized.
      const v = testGame([]);
      const npc = v.add("pnjs", { nombre: "Ilvar", notas: "Leal.\n\nJura protegerme.\nEditada a mano" });
      const pj2 = v.add("pjs", { nombre: "Dorvan", notas: "Rasgo: astuto.\nEvento: puesto a prueba.\nEncontramos un sabueso." });
      const e1 = v.annotate({ tipo: "nota", texto: "Ya existe en PNJs: @Ilvar (nota sumada).", aviso: true, notaDe: { lista: "pnjs", id: npc.id }, agregado: "Jura protegerme." });
      const e2 = v.annotate({ tipo: "nota", texto: "Ya existe: @Ilvar (nota sumada).", aviso: true, notaDe: { lista: "pnjs", id: npc.id }, agregado: "Algo que después se borró" });
      const e3 = v.annotate({ tipo: "jugada", texto: "", sugerencias: [{ tipo: "nota-en", lista: "pjs", id: pj2.id, nombre: "Dorvan", texto: "Evento: puesto a prueba.\nEncontramos un sabueso.", estado: "anotada" }] });
      const w = N.Game.fromJson(v.exportGame());
      const npcW = w.list("pnjs")[0], pcW = w.list("pjs")[0];
      equal([npcW.notas, npcW.anotaciones.map((x) => [x.texto, x.diario])], ["Leal.\n\nEditada a mano", [["Jura protegerme.", e1.id]]], "old game: the note «@NPC: text» becomes a box; what is not found stays");
      equal([pcW.notas, pcW.anotaciones.map((x) => [x.texto, x.diario])], ["Rasgo: astuto.", [["Evento: puesto a prueba.\nEncontramos un sabueso.", e3.id]]], "old game: the note accepted from an event becomes a box");
      equal([w.separateAnnotations(), N.Game.fromJson(w.exportGame()).list("pnjs")[0].anotaciones.length], [0, 1], "the separation is done only once");
      void e2;
    }

    section("Connections (mind map)");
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
      equal(all.length, 3, "the connections of the marked fields come up on their own (place, allies, enemies; the deleted id is ignored)");
      equal(all.every((c) => c.derived), true, "those that come from fields are derived");
      equal(CX.neighbors(all, B).map((v) => [v.con.id, v.conexion.fuerza]), [[cleo.id, 5], [ana.id, 4], [tavern.id, 2]], "Beto's neighbors ordered from the strongest to the weakest");

      // A connection by hand replaces the derived one between the same two (the order does not matter).
      const m = CX.save(q, { a: A, b: B, fuerza: 9, tipo: " familia " });
      equal([m.fuerza, m.tipo], [5, "familia"], "the strength is limited to 1–5 and the type is trimmed");
      all = CX.all(q, cont);
      equal([all.length, all.filter((c) => c.derived).length], [3, 2], "the manual one replaces the derived one of the same pair (it is not duplicated)");
      equal(CX.save(q, { a: B, b: A, fuerza: 2 }).id, m.id, "connecting the same pair again (in reverse) updates the same connection");
      equal(CX.save(q, { a: A, b: A }), null, "an item is not connected with itself");
      equal(CX.save(q, { a: A, b: { lista: "pnjs", id: "nada" } }), null, "it is not connected with something that does not exist");
      equal(CX.save(q, { a: A, b: Cl, fuerza: 1 }).fuerza, 1, "new connection by hand");

      // Deleting the manual one brings back the derived one.
      CX.remove(q, m.id);
      equal(CX.all(q, cont).find((c) => CX.pairKey(c.a, c.b) === CX.pairKey(A, B)).derived, true, "deleting the manual one → the derived one comes back");

      // An item that is deleted takes its connections by hand with it.
      q.drop("pnjs", cleo.id);
      equal([q.datos.conexiones.length, CX.all(q, cont).some((c) => c.a.id === cleo.id || c.b.id === cleo.id)], [0, false], "when an item is deleted its connections go away");

      // Choosing with a weighted die: Ana weighs 4 and the tavern 2 (total 6): 1-4 → Ana, 5-6 → Taberna.
      const neighb = CX.neighbors(CX.all(q, cont), B);
      equal(neighb.map((v) => v.conexion.fuerza), [4, 2], "Beto's neighbors without Cleo");
      const cases = [[1, ana.id], [4, ana.id], [5, tavern.id], [6, tavern.id]];
      for (const [roll, expected] of cases) {
        sequence([roll]);
        const r = CX.choose(neighb);
        equal([r.elegido.con.id, r.tirada, r.total], [expected, roll, 6], "roll " + roll + " of 6 → " + (expected === ana.id ? "Ana" : "Taberna"));
      }
      equal(CX.choose([]), null, "without neighbors nothing is chosen");
      sequence([1]);
      equal(CX.choose(neighb).candidates.map((c) => [c.desde, c.hasta, Math.round(c.probabilidad * 100)]), [[1, 4, 67], [5, 6, 33]], "the candidates give range and probability");
      U.randomSource = null;

      // It is saved and recovered with the game.
      CX.save(q, { a: A, b: T, fuerza: 3, tipo: "otro", nota: "va seguido" });
      const q2 = N.Game.fromJson(q.exportGame());
      equal(q2.datos.conexiones.map((c) => [c.fuerza, c.tipo, c.nota]), [[3, "otro", "va seguido"]], "the connections travel in the exported game");
      equal(CX.colorOfType("Enemigo"), "#c0392b", "the color of the type ignores capitals");
    }

    section("Interpreter with Basic");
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
    equal(N.interpreter.interpret("Nueva escena: llegamos al puerto", c, p).parametros.expectativa, "llegamos al puerto", "the expectation is the rest of the text");
    equal(N.interpreter.interpret("¿Qué hace @Capitana Roja?", c, p).menciones[0].exists.nombre, "Capitana Roja", "mention of a name with a space");
    const hm = N.interpreter.interpret("¿Avanzo con !Encontrar el mapa? Sigo !Pista_nueva", c, p).menciones;
    equal(hm.map((m) => [m.marca, m.lista, m.nombre, !!m.exists]), [["!", "hilos", "Encontrar el mapa", true], ["!", "hilos", "Pista nueva", false]], "!thread is recognized as a mention of Threads (existing and new)");
    equal(N.interpreter.interpret("¡Cuidado! Un guardia", c, p).menciones, [], "an exclamation «!» is not a mention");
    for (const [a, prob] of [["---", "casi_imposible"], ["--", "muy_improbable"], ["-", "improbable"], ["+", "probable"], ["++", "muy_probable"], ["+++", "casi_seguro"]]) {
      const it = N.interpreter.interpret("¿El guardia está despierto? " + a, c, p);
      equal([it.intencion, it.parametros.probabilidad], ["pregunta", prob], "«¿El guardia está despierto? " + a + "»");
    }
    equal(N.interpreter.interpret("++ ¿Hay guardias?", c, p).base, "Hay guardias?", "the shortcut does not stay in the text");
    const iq = N.interpreter.interpret("¿Quién me sigue?", c, p);
    equal([iq.intencion, N.interpreter.intents(c).filter((i) => ["abierta", "tabla"].includes(i.id)).map((i) => i.paquete || "programa")], ["abierta", ["programa", "programa"]],
      "«Open question» and «Roll on a table» belong to the program, not to a pack");
    equal(N.interpreter.interpret(N.interpreter.separate("Ok, estoy en un coliseo, ¿yo soy un peleador?").pregunta, c, p).intencion, "pregunta", "only the question of the mix is rolled");
    const sugg = (t) => N.interpreter.suggestions(t, c, p).map((s) => s.lista + ": " + s.nombre);
    equal(sugg("Hablo con @Brakk"), [], "an existing mention is not suggested");
    equal(sugg("Hablo con @Zoe en #el_faro"), ["pnjs: Zoe", "lugares: el faro"], "new mentions → they are suggested");

    section("Game");
    p.ensureSceneNotes(); // the Context tests emptied the scene notes on purpose; a real game always has them
    const copy = N.Game.fromJson(p.exportGame());
    equal(JSON.stringify(copy.datos), JSON.stringify(p.datos), "exporting and importing give the same");

    await testEditor();
    testHelp();
    await testWelcome();
    await testHints();
    await testInterpretation();
    testNotes();
    await testVault();
    await testQuery();
    testPreferences();
    await testLanguages();
    await testStoredFormat();
    await testPacks();
  }

  // Tests of each pack.
  async function testPacks() {
    if (!N.packs.available.has("basico")) skip("Tests of Basic: the pack is missing");
    else await testBasic();
    if (!N.packs.available.has("exploracion")) skip("Tests of the free pack Exploration: the pack is missing");
    else await testFreeExploration();
    if (!N.packs.available.has("pnj") || !N.packs.available.has("exploracion")) skip("Tests of the free pack NPC: NPC or Exploration are missing");
    else await testFreeNpc();
    if (!["basico", "pnj", "palabras"].every((id) => N.packs.available.has(id))) skip("Tests of the free pack Words by topic: Basic, NPC or Words by topic are missing");
    else await testFreeWords();
    if (!["basico", "pnj", "palabras"].every((id) => N.packs.available.has(id))) skip("Tests of Create an NPC and Conversation (NPC pack): Basic, NPC or Words by topic are missing");
    else await testFreeConversation();
    if (!["basico", "pnj", "palabras", "aventuras"].every((id) => N.packs.available.has(id))) skip("Tests of the free pack Adventures: Basic, NPC, Words by topic or Adventures are missing");
    else await testFreeAdventures();
    if (!["basico", "exploracion", "pnj", "palabras"].every((id) => N.packs.available.has(id))) skip("Exploration tests (map, travel, dungeons, settlements): packs are missing");
    else await testExploration();
  }

  // Free pack «Exploration» (terrain and features of the hex, content of our own).
  async function testFreeExploration() {
    section("Exploration pack (free): terrain and features of the hex");
    const data = N.packs.available.get("exploracion").datos;
    const trial = { formato: 1, id: "zz-xp", procedimientos: { t: { pasos: [{ tirar: "xp_terreno", ejes: { terreno: "entrada.terreno" }, guardar: "r" }] } } };
    // What each feature is like comes from words of Basic, Words by topic and NPC (since 2026-12-09).
    const base = ["basico", "palabras", "pnj"].map((id) => N.packs.available.get(id).datos);
    const c = N.packs.combineData([...base, data, trial]);
    // Since 2026-12-10 Exploration also brings the map, Places and the procedures that belonged to My tables: no notices about anything.
    equal(c.avisos, [], "no notices (full ranges; tables, procedures and options that exist)");
    const simples = Object.entries(c.tablas).filter(([id, t]) => id.startsWith("xp_") && !id.startsWith("xp_mz_") && !/^xp_taberna_/.test(id) && id !== "xp_asentamiento" && t.tipo === "simple");
    equal([Object.keys(c.tablas.xp_terreno.cellsN).length, simples.map(([id]) => id).sort()], [8, []], "8 terrains; no detail table (what each feature, and the place of interest, is like comes up in words)");
    const TYPES = ["asentamiento", "rio", "lago", "interes", "guarida", "bosquecillo", "claro", "tala", "barranco", "colinas", "afloramiento", "montanas", "pantano"];
    const badOnes = [], texts = [];
    for (const [k, cel] of Object.entries(c.tablas.xp_terreno.cellsN)) for (const e of cel.entradas) {
      texts.push(e.texto);
      if (e.datos && e.datos.rasgo && (!e.datos.corto || !TYPES.includes(e.datos.tipo))) badOnes.push(k + " " + e.texto);
      for (const l of e.luego || []) if (l.tirar ? !c.tablas[l.tirar] : !c.procedimientos[l.llamar]) badOnes.push(k + ": falta " + (l.tirar || l.llamar));
      if (e.relanzar_si && !/^!opciones\.xp_(interes|guaridas)$/.test(e.relanzar_si)) badOnes.push(k + ": relanzar " + e.relanzar_si);
    }
    for (const [id, t] of simples) for (const e of t.entradas) { texts.push(e.texto); for (const l of e.luego || []) if (l.tirar ? !c.tablas[l.tirar] : !c.procedimientos[l.llamar]) badOnes.push(id + ": falta " + (l.tirar || l.llamar)); }
    equal(badOnes, [], "each feature has a short name and a type the map understands, and refers to tables that exist");
    equal([texts.filter((x) => /\?\s*$/.test(x)), texts.filter((x) => /(\d+ ?%|1d\d)/.test(x))], [[], []], "the results state: none ends in «?» nor brings percentages or dice");
    equal([c.opciones.xp_interes.valor, c.opciones.xp_guaridas.valor], [false, false], "places of interest and lairs come turned off, as before");
    const p = testGame(["exploracion"]);
    const rollDice = async (terrain, rolls) => { sequence(rolls); return (await new N.Engine(c, p, fakeUi([])).execute("t", { terreno: terrain })).lineas.map((l) => l.texto); };
    equal(await rollDice("bosque", [58, 3, 5]), ["Terreno de la casilla (Bosque / jungla) · d100: 58 → Los árboles se apartan y dejan un claro", "Palabras: Aspecto · d40: 3 → Roto", "Palabras: Ánimo · d40: 5 → Tenso"], "forest 58: a clearing, and what it is like in two words (Look + Mood of Basic)");
    equal(await rollDice("pantano", [1]), ["Terreno de la casilla (Pantano) · d100: 1 → Agua hasta los tobillos, niebla baja e insectos"], "swamp 1: nothing that stands out");
    equal(await rollDice("artico", [97, 10]), ["Terreno de la casilla (Ártico) · d100: 97 [Algo que no es nieve ni hielo: un lugar de interés, se vuelve a tirar] → 10 → Blanco parejo: nieve dura, viento y ninguna huella"], "place of interest turned off: it is rolled again");
    p.datos.opciones.xp_interes = true;
    equal(await rollDice("artico", [97, 3, 12]), ["Terreno de la casilla (Ártico) · d100: 97 → Algo que no es nieve ni hielo: un lugar de interés", "Lugares · d100: 3 → Escalera", "Lugares · d100: 12 → Ventana"], "with places of interest: terrain → two words from Places (the player decides what it is)");
    delete p.datos.opciones.xp_interes;
    // It is activated on its own in existing games (once): it was added like that when it replaced third-party tables. «NPC» too (section 6).
    // Since 2026-12-10 also «Adventures» (section 9). Since 2026-12-09 Exploration requires NPC and Words by topic (it rolls their words): they are added right before it.
    const l1 = ["basico"], s1 = [];
    equal([N.packs.addNew(l1, s1), l1, s1], [["exploracion", "pnj", "palabras", "aventuras"], ["basico", "pnj", "palabras", "exploracion", "aventuras"], ["exploracion", "pnj", "palabras", "aventuras"]], "existing game without Exploration, NPC, Words by topic or Adventures: they are added on their own and noted (Adventures at the top: nobody requires it)");
    const l2 = ["basico"];
    equal([N.packs.addNew(l2, s1), l2], [[], ["basico"]], "if the player unchecks it, it is not added again");
    const l3 = ["basico", "exploracion"], s3 = [];
    equal([N.packs.addNew(l3, s3), l3, s3], [["pnj", "palabras", "aventuras"], ["basico", "pnj", "palabras", "exploracion", "aventuras"], ["exploracion", "pnj", "palabras", "aventuras"]], "game that already has Exploration: it is only noted as seen (and NPC, Words by topic and Adventures are added)");
    {
      const l4 = ["basico", "zz-otro", "zz-mas"];
      N.packs.addNew(l4, []);
      equal(l4, ["basico", "zz-otro", "zz-mas", "pnj", "palabras", "exploracion", "aventuras"], "they are added right before whoever requires them (NPC and Words by topic before Exploration) or at the very top");
    }
    equal(N.packs.available.has("exploracion-variantes"), false, "My tables no longer exists: it was split up among Exploration, Basic and NPC (2026-12-10)");
    await testFreeDungeons(data);
  }

  // Dungeons of the free pack «Exploration»: only its tables, without other packs.
  async function testFreeDungeons(data) {
    section("Exploration pack (free): dungeons");
    const trial = { formato: 1, id: "zz-mz", procedimientos: {
      sala: { pasos: [{ tirar: "xp_mz_sala", ejes: { tipo: "entrada.tipo" }, guardar: "r" }] },
      tam: { pasos: [{ tirar: "xp_mz_tamano", ejes: { tipo: "entrada.tipo" }, guardar: "r" }] } } };
    const c = N.packs.combineData([data, trial]);
    const PROCS = /el procedimiento 'mz_(pasillo|sala|tras_puerta)' no existe/;
    equal(c.avisos.filter((a) => /xp_mz_/.test(a) && !PROCS.test(a)), [], "no notices in the dungeon tables (full ranges; they only name procedures)");
    const tables = Object.entries(c.tablas).filter(([id]) => id.startsWith("xp_mz_"));
    const TYPES = ["cloacas", "cripta", "cueva", "fortaleza", "mina", "torre"];
    const crossTables = tables.filter(([, t]) => t.tipo === "cruzada");
    equal([tables.length, crossTables.map(([id]) => id).sort(), crossTables.filter(([, t]) => JSON.stringify(Object.keys(t.cellsN).sort()) !== JSON.stringify(TYPES)).map(([id]) => id)],
      [7, ["xp_mz_entrada", "xp_mz_pasillo", "xp_mz_sala", "xp_mz_sala_contenido", "xp_mz_tamano", "xp_mz_tras_puerta"], []], "7 tables (danger, trap and detail are words; doors and stairs have no table; the corridor uses the contents of the room); those that change with the type have one column per type (without «no type»: the dungeons from before use Ruined fortress)");
    equal(c.tablas.xp_mz_tipo.entradas.map((e) => e.datos.id).sort(), TYPES, "each type of dungeon is a column of the crossed tables");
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
    equal(badOnes, [], "everything chained exists and passes the type; each measurement has its phrase; each room shape is drawn");
    equal([texts.filter((x) => /\?\s*$/.test(x)), texts.filter((x) => /\bda[ñn]o\b|salvaci[oó]n|puntos de golpe|\bPG\b/i.test(x))], [[], []], "the results state and resolve no mechanics (neither damage nor saving throws)");
    equal(N.dungeon.silhouette("irregular", 3).puntos.length, 14, "the plan draws the shape «irregular» as a cave");
    const p = testGame(["exploracion"]);
    const rollDice = async (id, type, rolls) => { sequence(rolls); return (await new N.Engine(c, p, fakeUi([])).execute(id, { tipo: type })).lineas.map((l) => l.texto); };
    equal(await rollDice("tam", "cripta", [20]), ["Tamaño de la mazmorra (Cripta) · d20: 20 → Necrópolis (de 22 a 50 salas)"], "the largest thing in a crypt is a necropolis");
    equal(await rollDice("tam", "cloacas", [20]), ["Tamaño de la mazmorra (Cloacas) · d20: 20 → Laberinto bajo la ciudad (de 45 a 80 salas)"], "the largest thing in the sewers also has a limit");
    equal(await rollDice("sala", "cloacas", [7]), ["Sala (Cloacas) · d20: 7 → Cisterna circular: (1d6 + 2) cuadrados de 3 m de diámetro; salidas: 1d6"], "each type has its rooms (in the sewers, cisterns)");
    // The plan says which dungeon it belongs to: the name of its entrance map and the place it is tied to (to read the type from the sheet).
    N.dungeon.createNew(p.datos, "Mina Vieja", "lugar-1");
    const vp = new N.Engine(c, p, fakeUi([])).planView();
    equal([vp.raiz, vp.lugar], ["Mina Vieja", "lugar-1"], "the plan says the name and the place of its dungeon");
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
    equal(!!gmz.rehacer, true, "the Places generator asks to redo the dungeons of the games in progress");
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
    equal([n, LL.length, LL[0].id, LL[2].id], [2, 4, "c1", "o1"], "the dungeon of the hex and that of the loose plan are redone; what is inside the old one goes away and the rest stays where it was");
    equal([newOne.campos.tipo, newOne.campos.dentro, newOne.cerrado, newOne.generado, TYPES.includes(newOne.campos.mz_tipo), newOne.nombre !== "Mina de Tarn", newOne.notas.startsWith("Mazmorra: ")],
      ["mazmorra", "c1", true, "lote9", true, true, true], "the new one goes in the same place of the list, in the same hex, crossed out like the old one and from the same batch, with new type, name and notes");
    equal([loose.campos.tipo, loose.campos.dentro || "", TYPES.includes(loose.campos.mz_tipo)], ["mazmorra", "", true], "the loose plan becomes a dungeon with a sheet, at the end of the list");
    const plans = p.datos.mazmorras.mapas.filter((x) => !x.base);   // (the new entrance can be stairs that already go down a level)
    equal([plans.length, plans.map((x) => x.lugar), plans.every((x) => x.elementos.length + x.puertas.length + x.salidas.length > 0)],
      [2, [newOne.id, loose.id], true], "the old plans (with their levels) are deleted and each new dungeon has its own, with the entrance drawn");
    equal(p.datos.mazmorras.mapas.filter((x) => x.base).every((x) => plans.some((r) => r.id === x.base)), true, "no level of the old plans is left");
    equal([p.datos.conexiones.map((x) => x.id), "mazmorra" in p.datos.diario.find((x) => x.id === "d1")], [["k2"], false], "the connections of what was deleted go away and the journal stops naming the old plans");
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
        [true, true, true, true, 1], "redoing the dungeons does not touch the interior plans (nor their floors, nor their journal entries)");
    }
    const p2 = testGame(freeOnes);
    p2.list("lugares").push({ id: "c1", nombre: "Bosque", notas: "", campos: { tipo: "casilla" }, cerrado: false });
    equal([await redo(p2), "mazmorras" in p2.datos, p2.list("lugares").length], [0, false, 1], "without dungeons it touches nothing");
    // The copy from before the change: when the dungeons are redone it replaces that of an earlier change (requested by the player).
    const p3 = testGame(freeOnes), key = "narrador.respaldo." + p3.datos.id, nameFor = () => JSON.parse(N.storage.read(key)).nombre;
    p3.datos.nombre = "antes"; p3.saveBackup();
    p3.datos.nombre = "despues"; p3.saveBackup();
    const withoutOverwriting = nameFor();
    p3.saveBackup(true);
    equal([withoutOverwriting, nameFor()], ["antes", "despues"], "the copy from before the change is not overwritten, except when asked to replace it");
    N.storage.drop(key);
  }

  // Weather of the day (season × zone according to the terrain) and unmarked settlement.
  async function testExplorationTravel(data) {
    section("Exploration pack (free): weather and unmarked settlement");
    const trial = { formato: 1, id: "zz-vj", procedimientos: {
      clima: { pasos: [{ fijar: "terreno", valor: "entrada.terreno" }, { tirar: "xp_clima", guardar: "r" }] },
      asent: { pasos: [{ tirar: "xp_asentamiento", guardar: "a" }, { sugerir: "lugares", nombre: "", notas: "{a.texto}.", campos: { tamano: "a.datos.tamano" } }] } } };
    const c = N.packs.combineData([data, trial]);
    equal(c.avisos.filter((a) => /xp_clima|xp_asentamiento/.test(a) && !/exp_asentamiento/.test(a)), [], "no notices in weather and settlement (each cell covers its die)");
    const cl = c.tablas.xp_clima;
    equal([cl.dado, cl.ejes.map((e) => e.id), Object.keys(cl.cellsN).length], ["d20", ["estacion", "zona"], 16], "weather: d20, four seasons by four zones");
    const p = testGame(["exploracion"]);
    const zone = async (terrain) => { sequence([10]); const r = await new N.Engine(c, p, fakeUi([])).execute("clima", { terreno: terrain }); return r.lineas[0].texto.match(/\(([^)]*)\)/)[1]; };
    const terrains = ["pradera", "bosque", "colinas", "desierto", "artico", "montanas", "pantano", "costa", "mar", ""];
    const zones = [];
    for (const t of terrains) zones.push(await zone(t));
    equal(zones, ["Verano · Templada", "Verano · Templada", "Verano · Templada", "Verano · Seca", "Verano · Fría", "Verano · Fría", "Verano · Húmeda", "Verano · Húmeda", "Verano · Húmeda", "Verano · Templada"],
      "the zone comes from the terrain (without a terrain, Temperate) and, without the option, the season is Summer");
    const as = c.tablas.xp_asentamiento;
    equal([as.dado, as.entradas.length, as.entradas.filter((e) => !["asentamiento", "aldea", "pueblo", "ciudad", "metropolis"].includes(e.datos.tamano) || e.nota).length], ["d10", 10, 0],
      "unmarked settlement: d10, each kind with its size and without a note (what it is like is given by the words when it is introduced)");
    sequence([10]);
    const r = await new N.Engine(c, p, fakeUi([])).execute("asent", {});
    equal([r.sugerencias.length, r.sugerencias[0].campos.tamano, r.sugerencias[0].notas], [1, "pueblo", as.entradas[9].texto + "."], "the settlement is proposed with its size (so it is not asked when it is introduced)");
  }

  // The tavern and rumor tables, alone (here the name is tested with a test
  // procedure that does the same as that of Exploration).
  async function testExplorationTavern(data) {
    section("Exploration pack (free): tavern name");
    const trial = { formato: 1, id: "zz-tb", procedimientos: { nombre: { pasos: [
      { tirar: "xp_taberna_primera", guardar: "a" }, { tirar: "xp_taberna_segunda", guardar: "b" }, { fijar: "g", valor: "b.datos.g" }, { fijar: "art", valor: "g == 'f' ? 'La ' : 'El '" },
      { devolver: "a.datos.modo == 'adj' ? art + b.texto + ' ' + (g == 'f' ? a.datos.f : a.datos.m) : (a.datos.modo == 'y' ? a.datos.pref + ' ' + (g == 'f' ? 'la ' : 'el ') + b.texto : (a.datos.modo == 'de' ? a.datos.pref + (g == 'f' ? ' de la ' : ' del ') + b.texto : art + b.texto + ' ' + a.datos.pref))" }] } } };
    const c = N.packs.combineData([data, trial]);
    equal(c.avisos.filter((a) => /\bxp_taberna/.test(a)), [], "no notices in the tavern name (each table covers its die)");
    const IDS = ["xp_taberna_primera", "xp_taberna_segunda"];
    equal(IDS.map((id) => c.tablas[id].dado), ["d20", "d20"], "the same die as the old tables");
    equal(Object.keys(c.tablas).filter((id) => /^xp_(taberna_(cuartos|rumores)|rumor_|interiores)/.test(id)), [], "without tables of rooms, rumors or interiors: dice or tables that already existed are used");
    equal([c.tablas.xp_taberna_primera.entradas.filter((e) => !["adj", "y", "de", "final"].includes(e.datos.modo) || (e.datos.modo == "adj" && !(e.datos.m && e.datos.f))).length,
      c.tablas.xp_taberna_segunda.entradas.filter((e) => !["m", "f"].includes(e.datos.g)).length], [0, 0], "each first part with its mode and each second one with its gender");
    equal(IDS.flatMap((id) => c.tablas[id].entradas.map((e) => e.texto)).filter((x) => /[?¿]/.test(x)), [], "no questions: the results state");
    const p = testGame(["exploracion"]);
    const name = async (a, b) => { sequence([a, b]); return (await new N.Engine(c, p, fakeUi([])).execute("nombre", {})).resultado; };
    equal([await name(1, 7), await name(7, 7), await name(16, 7), await name(9, 7), await name(4, 2), await name(18, 19), await name(6, 13)],
      ["La Liebre Tuerta", "El Barquero y la Liebre", "La Guarida de la Liebre", "La Liebre sin Dueño", "El Rincón del Gallo", "El Tambor y el Lobo", "El Tejón Risueño"],
      "tavern names in the four modes: the article, the adjective and «del» / «de la» agree");
  }

  // Creating, duplicating, editing and exporting packs from the app. It leaves the browser's storage as it was
  // (the app and these tests share the same origin).
  function testHelp() {
    section("Help: guides, tutorials and tips brought by the packs");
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
    equal([Object.keys(c.ayuda.guias), Object.keys(c.ayuda.tutoriales), c.ayuda.sugerencias.length, c.ayuda.tutoriales.t1.paquete, c.ayuda.sugerencias[0].paquete], [["zz-ay"], ["t1"], 2, "zz-ay", "zz-ay"], "combining: the guide, the tutorials and the tips of each pack");
    equal(c.avisos.filter((a) => /Ayuda/.test(a)), [], "well-built help gives no notices");
    equal(c.estado.listas.cosas.ayuda, "Sobre las cosas", "the help («?») of a list reaches the combined content");
    equal(Object.keys(P.combineData([Object.assign(U.clone(base), { ayuda: { guia: {} } })]).ayuda.guias), [], "an empty guide does not count as a guide");
    equal(P.combineData([{ formato: 1, id: "zz-sin" }]).ayuda, { guias: {}, tutoriales: {}, sugerencias: [] }, "a pack without help brings nothing");

    const bad = U.clone(base);
    bad.ayuda.tutoriales.t1.pasos = [{ texto: "x", donde: "cielo" }, { texto: "y", donde: "atajo:Nada" }, { texto: "z", donde: "seccion:lista:fantasma", abrir: "mapa:fantasma" }, { donde: "css:" }, { texto: "w", abrir: "volar" }];
    bad.ayuda.tutoriales.vacio = { titulo: "sin pasos" };
    bad.ayuda.sugerencias = [{ texto: "a", cuando: {} }, { texto: "b", cuando: { procedimiento: "q" } }, { texto: "c", cuando: { evento: "nunca" } }, { texto: "d", cuando: { evento: "inicio" }, tutorial: "no" }, { cuando: { intencion: "i" } }, { texto: "e", cuando: { intencion: "zz" }, lista_vacia: "nada" }, { texto: "f", cuando: { evento: "partida-nueva" }, guia: "fantasma" }];
    bad.ayuda.guia.secciones[0].tutorial = "nope";
    const av = P.combineData([bad]).avisos.filter((a) => /Ayuda/.test(a));
    const hasAny = (re) => av.some((a) => re.test(a));
    equal([hasAny(/'cielo' no se entiende/), hasAny(/no hay un atajo llamado 'Nada'/), hasAny(/la lista 'fantasma' no existe/), hasAny(/paso 4: no tiene texto/), hasAny(/«donde» 'css:' no se entiende/), hasAny(/«abrir» 'volar' no se entiende/), hasAny(/'vacio': no tiene pasos/)],
      [true, true, true, true, true, true, true], "it warns about badly built tutorial steps (donde, abrir, list or shortcut that does not exist, without text, without steps)");
    equal([hasAny(/aviso 1: «cuando» tiene que decir/), hasAny(/el procedimiento 'q' no existe/), hasAny(/el evento 'nunca' no existe/), hasAny(/el tutorial 'no' no existe/), hasAny(/aviso 5: no tiene texto/), hasAny(/la intención 'zz' no existe/), hasAny(/la lista 'nada' no existe/), hasAny(/sección 1: el tutorial 'nope' no existe/), hasAny(/sección con id 'fantasma'/), hasAny(/'partida-nueva' no existe/)],
      [true, true, true, true, true, true, true, true, true, false], "it warns about badly built tips (cuando, procedure, intent, event, list, tutorial or section of the guide that does not exist, without text) and about a guide that offers a tutorial that does not exist");

    // Events of one's own: a procedure with the `ayuda_evento` step creates an event that a tip can wait for.
    const own = U.clone(base);
    own.procedimientos.p.pasos = [{ si: "1 == 1", entonces: [{ ayuda_evento: "algo_raro" }] }];
    own.ayuda.sugerencias = [{ texto: "a", cuando: { evento: "algo_raro" } }, { texto: "b", cuando: { evento: "nunca" } }];
    const avp = P.combineData([own]).avisos.filter((a) => /Ayuda/.test(a));
    equal([avp.some((a) => /'algo_raro' no existe/.test(a)), avp.some((a) => /'nunca' no existe/.test(a))], [false, true], "an event asked for by a procedure (ayuda_evento) is valid for a tip; one that nobody asks for, is not");

    if (N.help) {
      const F = N.help.format;
      equal(F("**a** y `b`\n\nc <i>"), "<p><b>a</b> y <code>b</code></p><p>c &lt;i&gt;</p>", "help text: bold, code and paragraphs; the HTML is escaped");
      equal([F(""), F(undefined), F("a\nb")], ["", "", "<p>a<br>b</p>"], "help text: empty and line break");
    } else skip("format of the help text (js/help.js is not loaded)");
  }

  // The welcome of the empty journal: the texts, and that each question is rolled on a click, without the app asking for anything else.
  async function testWelcome() {
    section("Welcome of the empty journal");
    equal(N.Game.createNew("Prueba", ["basico"]).datos.diario, [], "a new game starts with the empty journal");
    const b = N.help.welcome, h = N.help.welcomeHtml(true), without = N.help.welcomeHtml(false);
    equal([h.includes(b.texto), h.includes(b.invites), (h.match(/data-welcome="\d"/g) || []).length], [true, true, 3], "it shows the introduction and the three questions");
    equal([without.includes(b.texto), without.includes("data-welcome")], [true, false], "without active packs, only the introduction (there would be nothing to answer with)");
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
    equal(exits.map((s) => s.slice(1)), b.preguntas.map(() => [[], false, true]), "each question is rolled directly: " + exits.map((s) => s[0]).join(", "));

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
      equal([notices(), Object.keys(prefs.ayuda.vistos)], [[], []], "if they would cover the questions, «Tutorial available» and «New game» do not appear (nor count as seen)");
      covers.remove();
      N.help.event("jugada", {});
      equal(notices(), ["Tutorial disponible"], "after the first roll «Tutorial available» appears");
      N.help.event("jugada", {});
      N.help.event("jugada", {});
      equal(notices(), ["Tutorial disponible", "Partida nueva"], "the other one appears on the next roll, and neither is repeated");
      clean();
      N.app = { prefs: {}, content: c, partida: p, savePreferences() {} };
      N.help.onStart();
      equal(notices(), ["Tutorial disponible"], "if it does not cover the questions, it appears on opening, as always");
      phone = true;
      N.help.event("partida-nueva");
      equal(notices(), ["Partida nueva"], "on a phone there is one tip at a time: the new one replaces the earlier one");
      document.querySelector("#help-layer .help-notice").remove();
      N.help.event("jugada", {});
      equal(notices(), ["Tutorial disponible"], "and the one that had just appeared comes back on the next roll");
    } finally { window.matchMedia = measure; covers.remove(); clean(); if (before === undefined) delete N.app; else N.app = before; }
  }

  async function testEditor() {
    section("Pack editor: saving, duplicating, restoring and exporting");
    const P = N.packs;
    const KEYS = ["narrador.paquetes.importados", "narrador.paquetes.editados"];
    const rawText = KEYS.map((k) => localStorage.getItem(k));
    const original = P.available.get("prueba-generica");
    const ids = ["zz-prueba-nuevo", "zz-prueba-copia"];
    try {
      equal(["mis-tablas", "a1", "Mis Tablas", "x y", "", "-a"].map(P.validId), [true, true, false, false, false, false], "valid pack ids");

      const fresh = P.createNew("zz-prueba-nuevo", "Prueba nuevo");
      equal([fresh.id, fresh.nombre, P.available.get("zz-prueba-nuevo").origen], ["zz-prueba-nuevo", "Prueba nuevo", "importado"], "new pack: it is registered as your own");
      let failure = null;
      try { P.createNew("zz-prueba-nuevo", "otra vez"); } catch (e) { failure = e.message; }
      equal(Boolean(failure), true, "another one with the same id cannot be created");
      failure = null;
      try { P.createNew("Con Espacios", "x"); } catch (e) { failure = e.message; }
      equal(Boolean(failure), true, "an id with capitals or spaces is not accepted");

      const edited = U.clone(fresh);
      edited.tablas = { t: { nombre: "T", tipo: "simple", dado: "d6", entradas: [{ rango: "1-6", texto: "x" }] } };
      P.saveEdit(edited);
      equal(Object.keys(P.available.get("zz-prueba-nuevo").datos.tablas), ["t"], "saving your own pack updates the record");
      equal(Object.keys(JSON.parse(localStorage.getItem(KEYS[0]))).includes("zz-prueba-nuevo"), true, "…and writes it to the browser");
      const text = P.exportGame("zz-prueba-nuevo");
      equal([text.startsWith("Narrador.paquete("), JSON.stringify(P.unwrap(text)) === JSON.stringify(P.available.get("zz-prueba-nuevo").datos)], [true, true], "exporting gives a .js that is read back the same");

      const copy = P.duplicate("prueba-generica", "zz-prueba-copia", "Mi copia");
      equal([copy.id, copy.nombre, JSON.stringify(copy.tablas) === JSON.stringify(original.datos.tablas), P.available.get("prueba-generica").datos === original.datos], ["zz-prueba-copia", "Mi copia", true, true], "duplicating: it copies the tables and does not touch the original");
      const avRequires = (list) => P.combineData(list).avisos.filter((a) => /requiere/.test(a)).length;
      equal([copy.reemplaza, avRequires([{ formato: 1, id: "zz-x", requiere: ["prueba-generica"] }]), avRequires([{ formato: 1, id: "zz-x", requiere: ["prueba-generica"] }, copy])], ["prueba-generica", 1, 0], "a copy meets the «requiere» of the pack it replaces");
      failure = null;
      try { P.duplicate("prueba-generica", "zz-prueba-copia"); } catch (e) { failure = e.message; }
      equal(Boolean(failure), true, "it cannot be duplicated over an id that already exists");

      // Editing a pack that comes with the app: it is left as your own version and can be restored.
      const change = U.clone(original.datos);
      change.nombre = "Prueba editada";
      P.saveEdit(change);
      let reg = P.available.get("prueba-generica");
      equal([reg.edited, reg.origen, reg.datos.nombre, reg.original.nombre], [true, "app", "Prueba editada", "Prueba"], "editing a pack of the app: your own version, the original is saved apart");
      equal(Boolean(JSON.parse(localStorage.getItem(KEYS[1]))["prueba-generica"]), true, "…and it is written to the browser's edits");
      P.available.set("prueba-generica", { datos: original.datos, origen: "app" }); // as when the page is reloaded
      P.readEdited();
      reg = P.available.get("prueba-generica");
      equal([reg.edited, reg.datos.nombre], [true, "Prueba editada"], "on reloading, your own version covers the original again");
      P.restore("prueba-generica");
      reg = P.available.get("prueba-generica");
      equal([reg.edited, reg.datos.nombre, Boolean((JSON.parse(localStorage.getItem(KEYS[1])) || {})["prueba-generica"])], [undefined, "Prueba", false], "restoring: the original comes back and your own version is deleted");

      // Checking a pack without registering it.
      const bad = { formato: 1, id: "zz-malo", tablas: { t: { tipo: "simple", dado: "d6", lista: ["a", "b", "c", "d", "e"] } }, procedimientos: { p: { pasos: [{ tirar: "no_existe" }, { si: "1 +", entonces: [] }] } } };
      const av = P.combineData([bad]).avisos;
      equal([av.some((a) => /no hay resultado para 6/.test(a)), av.some((a) => /no_existe/.test(a)), av.some((a) => /1 \+/.test(a) || /Procedimiento 'p'/.test(a))], [true, true, true], "combineData warns about gaps, tables that do not exist and badly written expressions");

      // Pasting rows into a table.
      const f = N.editor.rowsFromText;
      equal(f("1-3 | Nada\n4: Algo\n\nOtra", 1, false), [{ rango: "1-3", texto: "Nada" }, { rango: "4", texto: "Algo" }, { rango: "5", texto: "Otra" }], "pasting rows: written ranges and numbering that follows on");
      equal(f("Uno\nDos", 7, false), [{ rango: "7", texto: "Uno" }, { rango: "8", texto: "Dos" }], "pasting rows: without a number it goes on from where it is asked");
      const pa = N.editor.assistedPattern;
      equal([pa("empieza", "Hablo, Charlo"), pa("contiene", "Ñandú, a.b"), pa("empieza", " , ")], ["^(hablo|charlo)\\b", "\\b(nandu|a\\.b)\\b", null], "pattern assistant: starts with / contains, without accents and with escaped signs");
      equal(f("Uno\nDos", 1, true), [{ texto: "Uno", peso: 1 }, { texto: "Dos", peso: 1 }], "pasting rows in a table by weights");
    } catch (e) {
      equal("error: " + e.message, "sin errores", "the pack editor did not fail");
    } finally {
      KEYS.forEach((k, i) => { if (rawText[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, rawText[i]); });
      for (const id of ids) P.available.delete(id);
      P.available.set("prueba-generica", original);
    }
  }

  // Free pack «NPC».
  async function testFreeNpc() {
    section("NPC pack (free): words of its own");
    const c = N.packs.combineData(["basico", "pnj", "exploracion"].map((id) => N.packs.available.get(id).datos));
    equal(c.avisos.filter((a) => /pn_/.test(a)), [], "no notices in the tables of the NPC pack");
    const IDS = ["pn_silabas", "pn_apariencia"];
    equal(IDS.map((id) => [c.tablas[id].dado, c.tablas[id].entradas.length]), IDS.map(() => ["d100", 100]), "d100 with a hundred words each ");
    equal(c.tablas.pn_silabas.entradas.filter((e) => e.texto.length > 4 || /\s/.test(e.texto)).map((e) => e.texto), [], "syllables of 1 to 4 letters, without spaces");
    const all = IDS.flatMap((id) => c.tablas[id].entradas.map((e) => e.texto));
    equal(all.filter((x) => /[?¿.:;]/.test(x) || x.split(" ").length > 4), [], "words that inspire: no questions or phrases");
    equal(c.tablas.pn_apariencia.palabras, true, "appearance is words to interpret");
    const ap = c.tablas.pn_apariencia.entradas;
    sequence([1, 100]);
    const r = await new N.Engine(c, testGame(["pnj", "exploracion"]), fakeUi([])).execute("pn_apariencia", {});
    equal(r.lineas.map((l) => l.texto).pop(), ap[0].texto + " / " + ap[99].texto, "asking for Appearance of a person by their name rolls two words and joins them");
    sequence([5, 5, 7]);
    const r2 = await new N.Engine(c, testGame(["pnj", "exploracion"]), fakeUi([])).execute("pn_apariencia", {});
    equal(r2.lineas.map((l) => l.texto).pop(), ap[4].texto + " / " + ap[6].texto, "the second word does not repeat the first one (it is rolled again)");
  }

  // Free pack «Words by topic» and the words for characters of the NPC pack (section 10).
  async function testFreeWords() {
    section("Words by topic pack (free) and words for characters");
    const ids = ["basico", "pnj", "palabras"];
    const c = N.packs.combine(ids);
    equal(c.avisos, [], "no notices (complete tables, valid references)");
    const ownOnes = Object.values(c.tablas).filter((t) => /^(pt|pn)_/.test(t.id) && t.id !== "pn_silabas" && t.id !== "pn_apariencia" && t.grupo !== "PNJ · Conversación");
    const fullOnes = ownOnes.filter((t) => !t.vacia), emptyOnes = ownOnes.filter((t) => t.vacia);
    equal([fullOnes.map((t) => t.id).sort(), emptyOnes.length],
      [["pn_identidad", "pn_motivaciones", "pn_personalidad", "pt_ciudades", "pt_giros", "pt_lugares", "pt_mazmorras", "pt_objetos", "pt_poderes", "pt_tono", "pt_trampas"], 31],
      "11 tables have words; the other 31 are empty");
    equal(fullOnes.filter((t) => t.dado !== "d100" || t.entradas.length !== 100 || new Set(t.entradas.map((e) => e.texto)).size !== 100 || !t.procedimiento || !(t.temas || []).length).map((t) => t.id), [],
      "d100 with a hundred different words, two per roll, and topics that choose them in an open question");
    equal(fullOnes.flatMap((t) => t.entradas.map((e) => e.texto)).filter((x) => /[?¿.:;]/.test(x) || x.split(" ").length > 4), [], "words that inspire: no questions or phrases");
    equal(emptyOnes.filter((t) => !/ \(vacía\)$/.test(t.nombre) || t.temas || t.entradas.length !== 1).map((t) => t.id), [], "the empty ones say «(vacía)», warn that they have no words and no question chooses them on its own");
    const menus = c.interprete.atajos.filter((a) => a.intencion === "elemento").map((a) => a.solo_grupo);
    equal(ownOnes.filter((t) => !menus.includes(t.grupo)).map((t) => t.id), [], "each table is in a menu (those of Words by topic and NPC's «Words for characters»)");

    const p = testGame(ids), m = new N.Engine(c, p, fakeUi([]));
    const ci = c.tablas.pt_ciudades.entradas;
    sequence([3, 3, 8]);
    equal((await m.execute("pt_pedido", { tabla: "pt_ciudades" })).lineas.map((l) => l.texto).pop(), ci[2].texto + " / " + ci[7].texto, "the table chosen in the tag: two words, the second one without repeating");
    equal((await m.execute("pt_pedido", { tabla: "pt_olores" })).lineas.map((l) => l.texto), ["Esta tabla todavía no tiene palabras: si te hace falta, se escribe."], "an empty one warns that it has no words yet, without rolling anything");
    equal((await m.execute("pn_rasgos", {})).lineas.map((l) => l.texto), ["Esta tabla todavía no tiene palabras: si te hace falta, se escribe."], "also the empty ones for characters");
    equal((await m.execute("pt_pedido", {})).lineas.map((l) => l.tipo), ["ayuda"], "without a chosen table: it warns that it is chosen in the tag");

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
    equal(N.interpreter.tablesByTopics("¿Cómo es el zorgo?", ce), ["zz2_t", "zz1_t"], "tie of topics: first the one of the pack that loads later");

    // Buttons on the sheet of each NPC (NPC adds `acciones` to Basic's list, which keeps its own).
    const acc = c.estado.listas.pnjs.acciones;
    const look = (type) => acc.filter((a) => N.expressions.evaluate(a.si, { el: { campos: type ? { tipo: type } : {} } })).map((a) => a.texto);
    equal([look(), look("persona"), look("faccion"), look("criatura"), c.estado.listas.pnjs.texto], [["A qué se dedica", "Qué quiere", "Personalidad"], ["A qué se dedica", "Qué quiere", "Personalidad"], [], [], "PNJs y facciones"],
      "an NPC's sheet (not a faction's nor a creature's) has one button per character table");
    const addedOnes = N.packs.combineData([{ formato: 1, id: "zz1", estado: { listas: { cosas: { texto: "Cosas", acciones: [{ texto: "A", procedimiento: "p" }] } } }, procedimientos: { p: { pasos: [] } } },
      { formato: 1, id: "zz2", estado: { listas: { cosas: { acciones: [{ texto: "B", procedimiento: "p" }] } } } }]);
    equal([addedOnes.estado.listas.cosas.acciones.map((a) => a.texto + "@" + a.paquete), addedOnes.estado.listas.cosas.texto], [["A@zz1", "B@zz2"], "Cosas"], "two packs add buttons to the sheet of the same list");
    const npc = { id: "x1", nombre: "Brenna", campos: {} };
    p.datos.listas = p.datos.listas || {};
    sequence([1, 100]);
    const rm = await m.execute("pn_motivaciones", { pnj: "Brenna", pnj_id: npc.id });
    const mo = c.tablas.pn_motivaciones.entradas;
    equal(rm.lineas.map((l) => l.texto).pop(), mo[0].texto + " / " + mo[99].texto, "the button «What they want» rolls two words from Motivations");
  }

  // Create an NPC and Conversation of the NPC pack.
  async function testFreeConversation() {
    section("NPC pack: creating an NPC and conversation");
    const ids = ["basico", "pnj", "palabras"];
    const c = N.packs.combine(ids);
    equal(c.avisos, [], "no notices");
    const T = c.tablas;
    equal([T.pn_animo.ejes[0].valores.map((v) => v.id), T.pn_animo.resultados.length, !!T.pn_actitud, T.pn_planteo.dado, new Set(T.pn_planteo.entradas.map((e) => e.texto)).size, T.pn_tema.entradas.length, new Set(T.pn_tema.entradas.map((e) => e.texto)).size],
      [["aliado", "amistoso", "neutral", "desconfiado", "enemigo"], 9, false, "d100", 100, 100, 100], "5 relationships, 9 moods, no attitude table, 100 words for what they bring to the talk and 100 different topics");
    const p0 = testGame(ids), m0 = new N.Engine(c, p0, fakeUi([]));
    const rollsIt = (t, axes, n) => { sequence([n]); return m0.rollTable(t, axes).entrada.id; };
    equal([rollsIt("pn_animo", { relacion: "enemigo" }, 1), rollsIt("pn_animo", { relacion: "enemigo" }, 95), rollsIt("pn_animo", { relacion: "enemigo" }, 96), rollsIt("pn_animo", { relacion: "neutral" }, 50), rollsIt("pn_animo", { relacion: "aliado" }, 100), rollsIt("pn_animo", { relacion: "aliado" }, 6), rollsIt("pn_animo", { relacion: "aliado" }, 13)],
      ["cortante", "indiferente", "amable", "indiferente", "entusiasta", "indiferente", "amable"], "mood according to the relationship: the edges of the columns");
    {
      // How many times each side comes up according to the relationship (revised 2026-12-10: fewer «odd» results).
      const side = (rel) => { const c = { neg: 0, ind: 0, pos: 0 }; for (let n = 1; n <= 100; n++) { const i = T.pn_animo.resultados.findIndex((r) => r.id === rollsIt("pn_animo", { relacion: rel }, n)); c[i < 4 ? "neg" : i === 4 ? "ind" : "pos"]++; } return [c.neg, c.ind, c.pos]; };
      equal(["aliado", "amistoso", "neutral", "desconfiado", "enemigo"].map(side), [[5, 7, 88], [12, 15, 73], [34, 32, 34], [73, 15, 12], [88, 7, 5]], "negative / indifferent / positive by relationship: an ally comes up negative or indifferent 12 % of the time, an enemy positive 5 %");
    }
    const dice = (t) => { const a = Math.min(12, t - 1); return [a, t - a]; };
    const acc = (total, bias) => { sequence(dice(total)); return m0.rollTable("pn_conv_accion", { sesgo: String(bias) }).entrada.id; };
    // 1 against you, 2 a trick, 3 a condition, 4 a deal, 5 knows something about you, 6 lets something slip, 7 interruption, 8 asks you for help, 9 gives you something, 10 reveals, 11 takes a risk for you.
    const ESP = [[2, "1"], [5, "1"], [6, "2"], [7, "2"], [8, "3"], [9, "3"], [10, "4"], [11, "4"], [12, "5"], [13, "6"], [14, "7"], [15, "8"], [16, "8"], [17, "9"], [18, "9"], [19, "10"], [20, "10"], [21, "11"], [24, "11"]];
    equal(ESP.map(([t]) => acc(t, 0)), ESP.map(([, id]) => id), "the NPC's action without a bias: the edges of each result (2d12)");
    equal([acc(13, 3), acc(13, -3), acc(24, 6), acc(2, -6), acc(13, 6), acc(13, -6)], ["8", "4", "11", "1", "10", "2"], "the bias is added: positive toward the good (the high ones), negative toward the bad");

    const p = testGame(ids), m = new N.Engine(c, p, fakeUi([]));
    p.saveBackup = () => true;
    const ana = p.add("pjs", { nombre: "Ana" });
    p.add("pnjs", { nombre: "Brakk", campos: { relaciones: { [ana.id]: "enemigo" } } });
    p.add("pnjs", { nombre: "Lucía", campos: { relaciones: { [ana.id]: "aliado" } } });
    // Orsa still has the old relationship («hostil», field from before): it is converted when the game is opened.
    p.add("pnjs", { nombre: "Orsa", campos: { relacion: "hostil" } });
    equal(p.convertRelations(c).changedOnes, 1, "Orsa's old relationship goes to Relationships when the game is opened");
    const tx = (r) => r.lineas.map((l) => l.texto);
    const topic = (n) => T.pn_tema.entradas[n - 1].texto.toLowerCase();
    // Brakk (enemy, −2): mood 89 → Indifferent (0), what they bring 5, topic 44 (doubles), d10 5, 2d12 = 13 → adjusted 11.
    sequence([89, 5, 44, 5, ...dice(13)]);
    let r = await m.execute("pn_conversacion", { texto: "Hablo con Brakk", pnj: "Brakk" });
    let l = tx(r);
    equal([l.some((x) => x === "Brakk está indiferente. Trae a la charla «" + T.pn_planteo.entradas[4].texto.toLowerCase() + "» y quiere hablar de «" + topic(44) + "»." && x.endsWith("» y quiere hablar de «" + topic(44) + "».")),
      l.some((x) => /^Doble en el tema \(44\): además de hablar, hace algo\. Sesgo -2 \(ánimo indiferente, relación enemigo\)\. Te propone un trato/.test(x))],
      [true, true], "conversation: mood, what they bring and topic; with doubles on the topic, the action with the bias of mood + relationship");
    sequence([89, 5, 45, 5]);
    equal(tx(await m.execute("pn_conversacion", { pnj: "Brakk" })).some((x) => /Doble/.test(x)), false, "without doubles on the topic there is no action");
    // Lucía (ally, +2), mood 100 → Enthusiastic (+4): bias +6; topic 100 counts as doubles; 2d12 = 2 → adjusted 8.
    sequence([100, 5, 100, 5, ...dice(2)]);
    l = tx(await m.execute("pn_conversacion", { pnj: "Lucía" }));
    equal(l.some((x) => /^Doble en el tema \(100\).*Sesgo \+6.*Pone una condición/.test(x)), true, "100 counts as doubles; the bias is added and limited to ±6");
    // Doubles on the mood do not count.
    sequence([55, 5, 46, 5]);
    equal(tx(await m.execute("pn_conversacion", { pnj: "Lucía" })).some((x) => /Doble/.test(x)), false, "doubles on the mood do not count: only those of the topic");
    // 1 out of 10, the topic has to do with something in the game (d10 = 1, d3 = 1: an NPC, who is not the one talking).
    sequence([50, 1, 46, 1, 1, 1]);
    l = tx(await m.execute("pn_conversacion", { pnj: "Lucía" }));
    equal(l.some((x) => /^El tema tiene que ver con (Brakk|Orsa)\.$/.test(x)), true, "1 time out of 10, the topic has to do with another NPC, a place or a thread of the game");
    // An old relationship (Orsa: hostil), already converted, counts as Enemy.
    sequence([1, 1, 46, 5]);
    l = tx(await m.execute("pn_conversacion", { pnj: "Orsa" }));
    equal(l.some((x) => x.startsWith("Orsa está cortante.")), true, "an old relationship (hostil) is taken as Enemy");
    equal(l.some((x) => /^Relación de Orsa con/.test(x)), false, "with a single PC it does not say with whom");
    sequence([50, 1, 46, 5]);
    r = await m.execute("pn_conversacion", { pnj: "Fulgencio" });
    equal([r.sugerencias.map((x) => x.lista + ":" + x.nombre), r.lineas.some((x) => /no está en la lista de PNJs/.test(x.texto))], [["pnjs:Fulgencio"], true], "an NPC not written down: neutral relationship and it proposes writing it down");
    // With two PCs: the one named with %; otherwise, it asks which one it is talking to.
    const beto = p.add("pjs", { nombre: "Beto" });
    p.edit("pnjs", p.find("pnjs", "Lucía").id, { campos: { relaciones: { [ana.id]: "aliado", [beto.id]: "enemigo" } } });
    sequence([1, 1, 46, 5]);
    l = tx(await m.execute("pn_conversacion", { pnj: "Lucía", pj: "Beto" }));
    equal([l.some((x) => x.startsWith("Lucía está cortante.")), l.includes("Relación de Lucía con Beto: enemigo.")], [true, true], "with two PCs, the one named with % decides the relationship");
    const m2 = new N.Engine(c, p, fakeUi([ana.id]));
    sequence([100, 1, 46, 5]);
    l = tx(await m2.execute("pn_conversacion", { pnj: "Lucía" }));
    equal([l.some((x) => x.startsWith("Lucía está entusiasta.")), l.includes("Relación de Lucía con Ana: aliado.")], [true, true], "with two PCs and neither named, it asks which one it is talking to");
    equal(N.interpreter.interpret("Hablo con @Lucía y %Beto", c, p).parametros.pj, "Beto", "the Conversation takes the PC named with %");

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
      "the relationship with the PC counts for each PC (Amado → Ally, Pacífico → Friendly, Hostil and Odiado → Enemy); a check in Allies overrides it; Neutral is not saved; a single copy");
    equal([["relacion", "aliados", "enemigos"].some((k) => pv.list("pnjs").concat(pv.list("pjs")).some((e) => k in e.campos)), pv.find("pjs", "Y").campos.lugar], [false, ""], "the old fields are deleted and the rest stays");
    equal(pv.convertRelations(c).changedOnes, 0, "the second time there is nothing to convert");
    {
      const L = c.estado.listas;
      equal([["relacion", "aliados", "enemigos"].filter((k) => L.pnjs.campos[k] || L.pjs.campos[k]), L.pnjs.campos.relaciones.niveles.map((x) => x.id), L.pnjs.campos.relaciones.panel_con, L.pjs.campos.relaciones.listas],
        [[], ["aliado", "amistoso", "neutral", "desconfiado", "enemigo"], "pjs", ["pjs", "pnjs"]], "PCs and NPCs have a single Relationships field, with 5 levels; the old fields are not there");
      const cx = N.connections.derivedOnes(pv, c).map((x) => pv.list(x.a.lista).find((e) => e.id === x.a.id).nombre + ">" + pv.list(x.b.lista).find((e) => e.id === x.b.id).nombre + ":" + x.tipo + ":" + x.fuerza);
      equal([cx.includes("B>G:aliado:3"), cx.includes("B>Y:amigo:2"), cx.includes("F>X:desconfiado:2"), cx.includes("Y>G:enemigo:3"), cx.some((x) => x.startsWith("C>"))], [true, true, true, true, false], "the relationships are connections according to their level; Neutral does not connect");
    }

    // Create an NPC: appearance, identity, personality, motivations (two of each) and suggested name (A + Ur).
    sequence([1, 2, 1, 2, 1, 2, 1, 2, 1, 10]);
    r = await m.execute("pn_crear_pnj", {});
    const w = (t, i) => T[t].entradas[i].texto.toLowerCase();
    equal([r.sugerencias[0].nombre, r.sugerencias[0].notas], ["Aur", "Aspecto: " + w("pn_apariencia", 0) + " / " + w("pn_apariencia", 1) + ". A qué se dedica: " + w("pn_identidad", 0) + " / " + w("pn_identidad", 1) +
      ". Personalidad: " + w("pn_personalidad", 0) + " / " + w("pn_personalidad", 1) + ". Qué quiere: " + w("pn_motivaciones", 0) + " / " + w("pn_motivaciones", 1) + "."], "Create an NPC: two words from each table and a suggested name");
    equal(r.lineas.some((x) => /poder/i.test(x.texto)), false, "without a power level");
    const it = (t) => { const x = N.interpreter.interpret(t, c, p); return x.intencion + ":" + (x.parametros.pnj || ""); };
    equal([it("Hablo con @Brakk"), it("¿Qué me dice @Lucía?"), it("Genera un PNJ")], ["conversacion:Brakk", "conversacion:Lucía", "generar_pnj:"], "phrases for conversation and for creating an NPC");
    equal([c.interprete.intenciones.find((x) => x.id === "conversacion").procedimiento, c.interprete.intenciones.some((x) => x.id === "conversacion_accion")], ["pn_conversacion", false], "a single Conversation (the one that had an action)");
  }

  async function testExploration() {
    section("Exploration packs");
    // Since 2026-12-10 what belonged to My tables is in Exploration (and the encounter in Basic, Create an NPC in NPC).
    const ids = ["basico", "pnj", "palabras", "exploracion"];
    const c = N.packs.combine(ids);
    equal(c.avisos, [], "no notices (full ranges, valid references)");

    // Each number from 1 to the maximum of the die falls in exactly one entry, in each table and in each column.
    const coverage = (entries, max, name, problems) => {
      const tally = new Array(max + 1).fill(0);
      for (const e of entries) for (let n = e.rango[0]; n <= e.rango[1]; n++) tally[n]++;
      for (let n = 1; n <= max; n++) if (tally[n] !== 1) problems.push(name + " " + n + ": " + tally[n]);
    };
    const problems = [];
    const WERE_FROM_MY_TABLES = ["ex_mar", "mt_dificultad", "mt_dinamica", "mt_pnj_genero", "mt_pnj_edad", "as_tam_azar", "loc_buscar", "loc_azar"];
    equal(WERE_FROM_MY_TABLES.map((k) => (c.tablas[k] || {}).paquete), ["exploracion", "basico", "basico", "pnj", "pnj", "exploracion", "exploracion", "exploracion"], "the tables that belonged to My tables are in Exploration, Basic and NPC");
    const ownOnes = WERE_FROM_MY_TABLES.map((k) => c.tablas[k]).filter((t) => t && t.tipo === "simple" && U.diceBounds(t.dado)); // without those by weights
    for (const t of ownOnes) {
      coverage(t.entradas, U.diceBounds(t.dado)[1], t.nombre, problems);
      if (t.entradas.some((e) => !e.texto)) problems.push(t.nombre + ": hay una entrada vacía");
    }
    for (const [k, cel] of Object.entries(c.tablas.loc_azar.cellsN)) coverage(cel.entradas, 100, "loc_azar " + k, problems);
    equal(problems, [], "the tables that belonged to My tables cover their die without gaps or overlaps");
    // What belonged to My tables brings neither Quality nor Find an object (they were removed).
    equal([c.tablas.as_calidad, c.tablas.as_objeto, c.procedimientos.as_calidad, c.procedimientos.as_objeto].filter(Boolean).length, 0, "without Quality of the place or Find an object (they were removed)");
    {
      const xp = N.packs.available.get("exploracion").datos;
      const text = JSON.stringify([xp.estado, xp.procedimientos, xp.interprete, xp.ayuda, xp.opciones]);
      equal([Object.keys(xp.tablas).filter((k) => /^ln_/.test(k)), xp.textos["loc.nombre"]], [[], undefined], "without the 22 tables of Place names (2026-12-10, D8: no lists of names by type)");
      const place = xp.estado.listas.lugares;
      equal([place.campos.calidad, place.orden.includes("calidad"), place.mostrar.calidad], [undefined, false, undefined], "the sheet of the places no longer has the Quality field (2026-12-10, requested by the player)");
      equal([xp.requiere, /\blibro\b|Mis tablas/i.test(text.replace(/\\b/g, ""))], [["basico", "palabras", "pnj"], false], "Exploration only requires free packs and names neither books nor My tables");
      const free = N.packs.combine(["basico", "pnj", "palabras", "exploracion"]);
      equal(free.avisos, [], "with only the free packs, Exploration has no broken references");
    }

    section("Variants of our own: locations of a settlement");
    const SIZE = ["asentamiento", "aldea", "pueblo", "ciudad", "metropolis"];
    const PLACE = ["posada", "monturas", "biblioteca", "comerciante", "banco", "templo", "necromancia", "mensajeria", "burdel", "curandero", "universidad", "mercenarios"];
    const DC = [[5, 5, 3, 2, 1], [11, 11, 7, 5, 5], [18, 17, 13, 9, 6], [8, 7, 4, 2, 1], [17, 14, 10, 8, 6], [10, 10, 8, 6, 6],
      [20, 19, 17, 16, 16], [19, 18, 15, 13, 11], [17, 16, 11, 9, 7], [18, 16, 10, 7, 5], [20, 20, 15, 14, 13], [19, 18, 15, 14, 12]];
    const dcs = PLACE.map((l) => SIZE.map((t) => c.tablas.loc_buscar.cellsN[l + "|" + t].valores[0]));
    equal(dcs, DC, "search difficulties: 12 places × 5 sizes, each one with its number");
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
    equal(badOnes, [], "random location: the last number of each range and the next one, in the 5 sizes");
    const searches = async (entry, roll, ui) => { sequence(roll); return new N.Engine(c, p, ui || fakeUi([])).execute("loc_buscar", entry); };
    let r = await searches({ tipo: "posada", tamano: "ciudad" }, [1]);
    equal([r.lineas[0].texto, r.lineas[1].texto, r.sugerencias.length], ["Buscar un lugar en un asentamiento (Posada / Taberna · Ciudad) · d20: 1 (dificultad 2) → No lo encontrás", "No encontrás posada / taberna. Eso no quiere decir que no haya: solo que no lo encontraste.", 0], "difficulty 2: with a 1 it is not found (and the notice explains that it may exist)");
    r = await searches({ tipo: "posada", tamano: "ciudad" }, [2, 6, 16, 1, 2]);
    equal([r.lineas[1].texto, r.sugerencias.map((s) => s.lista + ": «" + s.nombre + "» " + s.notas)], ["Encontrás posada / taberna.", ["lugares: «La Corona Risueña» Posada / Taberna. Encontrado en ciudad. Cómo es: Antiguo / Acogedor."]], "with a 2 (equal to the difficulty) it is found and writing it down is suggested, with a suggested name and, in the notes, the type and two words for what it is like");
    equal(r.lineas.some((l) => l.texto === "Cómo es: Antiguo / Acogedor."), true, "the place found says its two words in the journal (Look + Mood of Basic)");
    // «Roll again» (`conservar_al_repetir`): what was found is kept and only the details of the place are rolled again.
    // With the 1 first: if the search were rolled again, it would not be found.
    const r2 = await searches({ tipo: "posada", tamano: "ciudad", __kept: r.conservados }, [1, 1, 1, 3]);
    equal([r2.lineas[0].texto, r2.lineas[1].texto, r2.sugerencias.length, r2.sugerencias[0].nombre !== "La Corona Risueña", !!r2.conservados, r2.sugerencias[0].notas.split("Cómo es: ")[1]],
      [r.lineas[0].texto + " (se mantiene)", "Encontrás posada / taberna.", 1, true, true, "Antiguo / Triste."], "«Roll again» with the place found: the search is kept and another name and other words come up");
    equal(Object.values(r2.conservados).map((x) => x.boton), ["Tirar otros datos del lugar"], "what is kept brings the text of the button (`boton_repetir`)");
    equal((await searches({ tipo: "posada", tamano: "ciudad" }, [1])).conservados, null, "if it was not found, nothing is kept (Roll again searches again)");
    p.add("lugares", { nombre: "Valdehondo", campos: { tamano: "pueblo" } });
    r = await searches({ tipo: "banco", lugar: "Valdehondo" }, [10, 1, 1]);
    equal(r.lineas[0].texto.startsWith("Buscar un lugar en un asentamiento (Banco · Pueblo) · d20: 10 (dificultad 10) → Lo encontrás"), true, "it uses the size saved in the place: Bank in a town, difficulty 10");
    equal([r.sugerencias[0].nombre, r.lineas.some((l) => /^Se llama/.test(l.texto))], ["Banco", false], "the bank found has only its type as its name (without lists of names by type, D8)");
    r = await searches({ tipo: "curandero" }, [6], fakeUi(["aldea"]));
    equal(r.lineas[0].texto.startsWith("Buscar un lugar en un asentamiento (Curandero · Aldea) · d20: 6 (dificultad 16) → No lo encontrás"), true, "without a size: it asks (village, difficulty 16)");
    // Places with hierarchy and log: what is found in a settlement is suggested «inside» that settlement.
    const gh = p.add("lugares", { nombre: "Greenhaven", campos: { tamano: "ciudad", codigo: "1307" } });
    r = await searches({ tipo: "posada", lugar: "Greenhaven" }, [5, 6, 16, 1, 1]);
    equal(r.sugerencias.map((s) => s.notas.split(".")[0] + " → " + (s.campos || {}).dentro), ["Posada / Taberna → " + gh.id], "the inn found is suggested inside the city where it was searched for");
    // Part 3 of the settlement plans (2026-12-12): the type of location is left in its field (for its interior plan).
    equal(r.sugerencias.map((s) => (s.campos || {}).loc_tipo), ["posada"], "the inn found carries its type of location");
    {
      const dl = c.estado.listas.lugares, vdn = (t) => N.packs.valueFromNotes(dl, "loc_tipo", t);
      equal([vdn("Posada / Taberna. Encontrado en ciudad."), vdn("Taberna. Nombre sugerido: X."), vdn("Templo (rituales, bautizos, casamientos, etc.). Cómo es: …"),
        vdn("Casa de apuestas."), vdn("Bancos de arena."), vdn("Una posada vieja."), vdn("")], ["posada", "posada", "templo", "burdel", "", "", ""],
        "the type of location is taken from the start of the notes (text, pieces and whole word)");
    }
    // Searching from an inn (2026-11-15): it goes up to the city where it is and uses its size.
    const innGhost = p.add("lugares", { nombre: "La Jarra", campos: { dentro: gh.id } });
    r = await searches({ tipo: "banco", lugar: "La Jarra" }, [10, 3, 1, 1, 1]);
    equal([r.lineas[0].texto.startsWith("Buscar un lugar en un asentamiento (Banco · Ciudad)"), r.sugerencias.map((s) => (s.campos || {}).dentro)], [true, [gh.id]], "searching from an inn: it goes up to the city where it is");
    p.drop("lugares", innGhost.id);
    r = await searches({ tipo: "posada", tamano: "ciudad" }, [5, 6, 16, 1, 1]);
    equal(r.sugerencias.map((s) => Object.keys(s.campos || {}).includes("dentro")), [false], "without a known place no «inside» is suggested");
    equal(c.estado.listas.lugares.registro.texto && ["tipo", "codigo", "dentro", "principal", "tamano"].every((k) => c.estado.listas.lugares.campos[k]) && c.estado.listas.pnjs.campos.lugar.lista, "lugares", "Places have type, code, inside of, main feature and log; NPCs have «Place»");
    equal([c.estado.listas.lugares.campos.conocimiento, c.estado.listas.lugares.registro.origenes], [undefined, undefined], "Places no longer have «What I know» nor «where it came from» in the log");
    equal(c.avisos.filter((a) => /campo '|mostrar|inferir|orden/.test(a)), [], "the new fields and their conditions give no notices");
    const reg1 = p.addLog("lugares", gh.id, { texto: "Hay una universidad", origen: "escuche" });
    p.addLog("lugares", gh.id, { texto: "   ", origen: "escuche" });
    equal([(p.find("lugares", "Greenhaven").registro || []).map((x) => x.texto + "/" + x.origen)], [["Hay una universidad/escuche"]], "the log saves each fact with its origin; an empty text is not written down");
    const inScene = p.sceneAnnotations(reg1.escena).filter((x) => x.registro && x.el.id === gh.id);
    equal(inScene.map((x) => x.a.texto), ["Hay una universidad"], "sceneAnnotations: also the lines of the Log of that scene (marked `registro`)");
    equal([p.editLog("lugares", gh.id, reg1.id, "Hay dos universidades"), p.editLog("lugares", gh.id, reg1.id, "  "), p.editLog("lugares", gh.id, reg1.id, "Hay dos universidades")], [true, false, false],
      "editLog: it changes the text and says whether it changed (empty or the same, no)");
    equal(inScene[0].a.texto, "Hay dos universidades", "the corrected line is the same one seen in the scene (there is no copy)");
    p.removeLog("lugares", gh.id, reg1.id);
    equal((p.find("lugares", "Greenhaven").registro || []).length, 0, "a line of the log can be deleted");
    equal([p.find("lugares", "1307").nombre, p.find("lugares", "9999")], ["Greenhaven", null], "a place is also found by its code");
    // A crossed-out hex and the one the map generated later in the same place (2026-12-07, «no me deja entrar en -1108»):
    // the code finds the one that is not crossed out, even if the crossed-out one is earlier in the list.
    const crossed = p.add("lugares", { nombre: "Bosque viejo", campos: { codigo: "-1108" } });
    p.edit("lugares", crossed.id, { cerrado: true });
    const newOne = p.add("lugares", { nombre: "Asentamiento", campos: { codigo: "-1108" } });
    equal([p.find("lugares", "-1108").id === newOne.id, p.find("lugares", "Bosque viejo").id === crossed.id], [true, true],
      "by the code the hex that is not crossed out is found; the crossed-out one is still found by its name");
    p.drop("lugares", crossed.id); p.drop("lugares", newOne.id);
    const mc = N.interpreter.mentions("Hay una universidad en #1307, cerca de #Greenhaven", c, p);
    equal(mc.map((m) => m.nombre + "/" + !!m.exists), ["Greenhaven/true", "Greenhaven/true"], "#1307 is recognized as the place with that code");
    equal(N.interpreter.suggestions("Voy a #1307", c, p), [], "#1307 (a known code) is not suggested as a new place");
    // Exploration's proposals are born «inside» the current location (the last place mentioned).
    p.mention("lugares", "Greenhaven");
    sequence([4]);
    r = await new N.Engine(c, p, fakeUi([])).execute("exp_asentamiento", {});
    equal(r.sugerencias.map((s) => s.campos && s.campos.dentro), [gh.id], "an unmarked settlement is proposed inside the current location");
    delete p.datos.ultimos;
    // Statements that name a place: the pack says which size to deduce from the phrase.
    const inferFrom = (phrase) => { const n = N.utils.normalizeText(phrase); const d = c.estado.listas.lugares.registro.deducir.find((x) => new RegExp(x.patron).test(n)); return d ? d.campos.tamano : null; };
    equal(["Hay una aldea en", "Hay un campamento en", "Hay una ciudad enorme en", "Un pueblo chico en", "Es una metrópolis", "Hay un lugar raro en", "Hay un asentamiento en"].map(inferFrom),
      ["aldea", "asentamiento", "ciudad", "pueblo", "metropolis", null, null], "deducing the size: village, camp (the smallest), city, town, metropolis; just «asentamiento» or no size word deduces nothing (it is asked)");
    const renameFrom = (f0) => { const phrase = f0.replace(/[¿¡]/g, "").replace(/\s+/g, " ").trim(); for (const r of c.estado.listas.lugares.registro.renombrar) { const mm = new RegExp(r.patron, "d").exec(N.utils.normalizeText(phrase)); if (mm) return phrase.slice(mm.indices[1][0], mm.indices[1][1]).trim(); } return null; };
    equal(["La ciudad en   se llama Ohn", "Se llama Puerto Rojo.", "La aldea se llamaba Brisas, según dicen", "Hay una ciudad", "¿Cómo se llama?"].map(renameFrom),
      ["Ohn", "Puerto Rojo", "Brisas, según dicen", null, null], "renaming: «se llama X» captures the name with its capitals (without the final period); without that phrase there is no name");
    equal(c.interprete.intenciones.find((i) => i.id === "pregunta").afirmable, true, "the yes/no question can be taken as a statement if it names a place and has no «?»");
    p.drop("lugares", gh.id);
    sequence([77, 3, 4]);
    r = await new N.Engine(c, p, fakeUi([])).execute("loc_azar", { tamano: "pueblo" });
    equal(r.sugerencias[0].nombre, "Burdel / Casa de Apuestas", "random place: the suggested name is the type of place");
    {
      sequence([35, 3, 4]);
      const rb = await new N.Engine(c, p, fakeUi([])).execute("loc_azar", { tamano: "aldea" });
      equal([rb.lineas[0].texto.endsWith("→ Biblioteca (Libros y Mapas)"), rb.sugerencias[0].nombre], [true, "Biblioteca"], "the suggested name is the type without what goes in parentheses");
      sequence([77, 3, 4]);
      r = await new N.Engine(c, p, fakeUi([])).execute("loc_azar", { tamano: "pueblo" });
    }
    equal([r.lineas[0].texto, r.lineas[1].texto, r.sugerencias[0].notas], ["Punto de interés al azar en un asentamiento (Pueblo) · d100: 77 → Burdel / Casa de Apuestas", "Llegás a un lugar: burdel / casa de apuestas.", "Burdel / Casa de Apuestas. Encontrado en pueblo. Cómo es: Roto / Alegre."], "random point of interest in a town: 77 is the brothel, with two words for what it is like in the note");
    equal(r.lineas.some((l) => l.texto === "Cómo es: Roto / Alegre."), true, "random place: it says its two words in the journal");

    section("Settlements: introducing them and Area table");
    const asx = (id, entry, rolls, resp) => { sequence(rolls || [1]); return new N.Engine(c, p, fakeUi(resp || [])).execute(id, entry); };
    const txt = (rr) => rr.lineas.map((l) => l.texto);
    // Introducing a settlement: name and size; only the hex where you are changes even if another one has the same name.
    const A1 = p.add("lugares", { nombre: "Asentamiento sin marcar", campos: { codigo: "1307", principal: "asentamiento", terreno: "pradera" } });
    const A2 = p.add("lugares", { nombre: "Asentamiento sin marcar", campos: { codigo: "1308", principal: "asentamiento" } });
    p.mention("lugares", "1307");
    r = await asx("as_presentar", {}, [1, 2], ["Ohn", "pueblo"]);
    equal([txt(r).find((x) => x.startsWith("Ohn:")), A1.nombre, A1.campos.tamano, A2.nombre, p.datos.ultimos.lugares], ["Ohn: Pueblo, con lugar para 10 puntos de interés (0 anotados). Cómo es: Antiguo / Acogedor.", "Ohn", "pueblo", "Asentamiento sin marcar", "Ohn"], "introducing: it asks for name and size, rolls two words for what it is like and gives them to the hex where you are (not to another one with the same name)");
    equal([N.Game.notesText(A1), txt(r).filter((x) => x.startsWith("Palabras: ")).length], ["Cómo es: Antiguo / Acogedor.", 2], "introducing: the two words (Look + Mood of Basic) are left as a note on the settlement's sheet");
    r = await asx("as_presentar", {}, [1], []);
    equal(txt(r), ["Ohn ya está presentado: Pueblo, 0 de 10 puntos de interés anotados."], "introducing: if it was already introduced, it does not ask again");
    p.mention("lugares", "1308");
    r = await asx("as_presentar", {}, [5, 3, 10, 40, 20, 33, 60, 70, 30, 90, 12, 13, 14, 15, 1, 1], ["", "__azar"]);
    equal([A2.nombre !== "Asentamiento sin marcar" && /^[A-Z][a-z]+$/.test(A2.nombre), A2.campos.tamano, txt(r)[0].startsWith("Tamaño de un asentamiento al azar · d100:")], [true, "pueblo", true], "introducing at random: name built with syllables from Name syllables (NPC pack) and size from the table of sizes");
    const A3 = p.add("lugares", { nombre: "Asentamiento", campos: { codigo: "1309", principal: "asentamiento", tamano: "aldea" } });
    p.mention("lugares", "1309");
    r = await asx("as_presentar", {}, [1, 1], ["Ohn"]);
    equal([A3.nombre, txt(r).some((x) => x.startsWith("Ya hay un lugar con ese nombre"))], ["Ohn (1309)", true], "introducing: if the name already exists, it adds the hex's code");
    // Replacing a settlement already introduced (2026-11-15): it asks, confirms, crosses out its points of interest and asks for a new name and size.
    const AV = p.add("lugares", { nombre: "Vieja", campos: { codigo: "1310", principal: "asentamiento", tamano: "aldea" } });
    const dAV = [p.add("lugares", { nombre: "Posada vieja", campos: { dentro: AV.id } }), p.add("lugares", { nombre: "Herrero viejo", campos: { dentro: AV.id } })];
    p.mention("lugares", "Vieja");
    r = await asx("as_presentar", {}, [1], ["no"]);
    equal([AV.nombre, AV.campos.tamano, dAV.some((x) => x.cerrado), txt(r)], ["Vieja", "aldea", false, ["Vieja ya está presentado: Aldea, 2 de 8 puntos de interés anotados."]], "introducing one already introduced: if you do not want to replace it, nothing changes");
    r = await asx("as_presentar", {}, [1], ["si", null]);
    equal([AV.nombre, dAV.some((x) => x.cerrado), txt(r).pop()], ["Vieja", false, "No se cambió nada."], "replacing: if you cancel the confirmation, nothing changes");
    r = await asx("as_presentar", {}, [1, 1], ["si", "si", "Nueva", "ciudad"]);
    equal([AV.nombre, AV.campos.tamano, dAV.every((x) => x.cerrado), N.Game.notesText(AV)], ["Nueva", "ciudad", true, "Antes había otro asentamiento acá: Vieja (aldea); sus 2 puntos de interés quedaron tachados.\n\nCómo es: Antiguo / Amenazante."], "replacing: it crosses out its points of interest, leaves the history in the notes and asks for new name, size and words");
    for (const x of dAV.concat([AV])) p.drop("lugares", x.id);
    // Area table: the maximum comes from the size, what is crossed out takes up no space and, with the area full, one has to be freed.
    p.mention("lugares", "Ohn");
    const zone = A1;
    const places = [];
    for (let i = 1; i <= 10; i++) places.push(p.add("lugares", { nombre: "Local " + i, campos: { dentro: zone.id } }));
    equal([p.capacity("lugares", zone, c.estado.listas.lugares).usados, p.capacity("lugares", zone, c.estado.listas.lugares).llena, p.capacity("lugares", A2, c.estado.listas.lugares).max], [10, true, 10], "Area table: a town allows 10 points of interest");
    r = await asx("loc_azar", {}, [50], ["__no"]);
    equal([txt(r).length, txt(r)[0].startsWith("La Tabla de la Zona de Ohn está llena (10 de 10"), r.sugerencias.length], [2, true, 0], "full area and none freed: nothing is rolled or suggested");
    r = await asx("loc_buscar", { tipo: "posada" }, [5, 6, 16, 1, 1], [places[4].id]);
    equal([places[4].cerrado, txt(r).some((x) => x.startsWith("Buscar un lugar") && x.includes("→ Lo encontrás")), r.sugerencias.map((s) => s.campos.dentro)], [true, true, [zone.id]], "full area: which one to free is chosen (it is crossed out) and only then is it searched; what is found is suggested inside the settlement");
    equal(p.capacity("lugares", zone, c.estado.listas.lugares).usados, 9, "what is crossed out no longer takes up space");
    // «Enter the hex» offers to introduce the settlement only if that is missing.
    const A4 = p.add("lugares", { nombre: "Asentamiento sin marcar", campos: { codigo: "1401", principal: "asentamiento", terreno: "pradera" } });
    p.mention("lugares", "1401");
    r = await asx("vj_entrar", { explorar: "no" }, [50, 50, 1, 1], ["Brisas del Sur", "ciudad"]);
    equal([A4.nombre, A4.campos.tamano, txt(r).some((x) => x.startsWith("Brisas del Sur: Ciudad, con lugar para 12 puntos de interés"))], ["Brisas del Sur", "ciudad", true], "entering a hex with a settlement without data: it asks for name and size");
    r = await asx("vj_entrar", { explorar: "no" }, [50, 50], []);
    equal(txt(r).some((x) => /presentado|puntos de interés/.test(x)), false, "entering again a settlement already introduced neither asks nor repeats");
    delete p.datos.ultimos;

    section("Plan of a settlement (optional)");
    {
      U.randomSource = null;   // real dice: it is checked that it always holds
      const AS = N.settlement, defL = c.estado.listas.lugares, cfgA = defL.mapa.asentamiento;
      const ids = (field) => defL.campos[field].valores.map((v) => v.id).filter(Boolean);
      equal([ids("tamano").filter((t) => !cfgA.tamanos[t]), ids("terreno").filter((t) => !cfgA.terrenos[t]), cfgA.campo, cfgA.terreno], [[], [], "tamano", "terreno"], "the pack says how much each size and each terrain of Places has");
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
      equal(problems.slice(0, 5), [], "100 plans (5 sizes × 5 terrains × 4): as many spaces as points of interest, buildings that do not overlap and face a street (or, in the blocks, stand right against another one; the spaces always face a street), water and piers only on the coast, whole fields, a wall in cities, and the drawing always the same");
      equal([withWater, withoutWater, docks > 0, walls], [20, 80, true, 40], "the coast brings water (and piers); cities and metropolises, a wall");
      // Autotile: a single square is left round (4 curved corners); a 2×2 square, too (4); an L also has its nook filled in.
      const arcs = (cells) => (AS.outline(4, (x, y) => cells.includes(x + "," + y)).match(/A/g) || []).length;
      equal([arcs(["1,1"]), arcs(["1,1", "2,1", "1,2", "2,2"]), arcs(["1,1", "2,1", "1,2"]), arcs([])], [4, 4, 6, 0], "joined outline: loose corners rounded and nooks filled in");
      // Saving, finding and deleting the plan of a place.
      const d0 = {};
      AS.save(d0, "L1", { lado: 10 }); AS.save(d0, "L1", { lado: 12 }); AS.save(d0, "L2", { lado: 14 });
      equal([d0.asentamientos.planos.length, AS.ofPlace(d0, "L1").lado, AS.remove(d0, "L1"), AS.ofPlace(d0, "L1"), AS.ofPlace({}, "L2")], [2, 12, true, null, null], "each place has a single plan; it is replaced and deleted");

      // Points of interest in the spaces of the plan (part 2).
      const pe = AS.generate(AS.params(cfgA, "asentamiento", "pradera"), 4);   // 4 spaces
      const occupants = () => Object.values(pe.espacios || {}).sort();
      let sy = AS.sync(pe, ["a", "b", "c"], []);
      equal([sy.cambio, sy.withoutPlace, occupants(), new Set(Object.keys(pe.espacios)).size, Object.keys(pe.espacios).every((k) => AS.spaceNumbers(pe).includes(Number(k)))], [true, [], ["a", "b", "c"], 3, true], "three points of interest take three different spaces of the plan");
      const before = JSON.stringify(pe.espacios);
      sy = AS.sync(pe, ["a", "b", "c"], []);
      equal([sy.cambio, JSON.stringify(pe.espacios) === before], [false, true], "syncing again moves nobody");
      sy = AS.sync(pe, ["a", "b", "c", "d", "e", "f"], []);
      equal([occupants().length, sy.withoutPlace.length, pe.espacios[AS.spaceOf(pe, "a")]], [4, 2, "a"], "with more points than spaces, those that do not fit are left without a space and those already there do not move");
      sy = AS.sync(pe, ["b", "c", "d", "e", "f"], []);
      equal([AS.spaceOf(pe, "a"), occupants().includes("a"), sy.withoutPlace.length, occupants().length], [0, false, 1, 4], "a deleted place frees its space and one that had none takes it");
      // Crossing out: its space is free for others, but if nobody took it, it comes back when the cross is removed.
      const pt2 = AS.generate(AS.params(cfgA, "asentamiento", "pradera"), 4);
      AS.sync(pt2, ["a", "b"], []);
      const ea = AS.spaceOf(pt2, "a");
      AS.sync(pt2, ["b"], ["a"]);
      equal(AS.spaceOf(pt2, "a"), ea, "a crossed-out place keeps its space as long as nobody needs it");
      AS.sync(pt2, ["b", "c", "d"], ["a"]);
      equal([AS.spaceOf(pt2, "a") === ea, AS.spaceOf(pt2, "c") !== ea, AS.spaceOf(pt2, "d") !== ea], [true, true, true], "those that arrive first take the spaces that are really free");
      AS.sync(pt2, ["b", "c", "d", "e"], ["a"]);
      equal([AS.spaceOf(pt2, "e"), AS.spaceOf(pt2, "a")], [ea, 0], "without free spaces, a new one takes that of a crossed-out one");
      AS.sync(pt2, ["b", "c", "d", "e", "a"], []);
      equal([AS.spaceOf(pt2, "a"), Object.keys(pt2.espacios).length], [0, 4], "on removing the cross, if its space was taken and there is no other free one, it is left without a space");
      {
        // Pieces by hand (requested by the player, 2026-12-13): painting the terrain and placing, moving, enlarging and removing buildings.
        const pp = { lado: 6, celdas: ["......", "......", "......", "~~~~~~", "~~~~~~", "~~~~~~"], edificios: [], cultivos: [], muelles: [], espacios: {} };
        const snapshot = AS.snapshot(pp);
        equal([AS.render(pp, 1, 1, "T"), pp.celdas[1], AS.render(pp, 1, 1, "T"), AS.render(pp, 9, 1, "T"), AS.render(pp, 0, 0, "x")], [true, ".T....", false, false, false], "painting a square of forest (not outside the plan nor with a letter that is not a terrain)");
        const rc = AS.place(pp, { tipo: "casa" }, 5, 0);
        equal([rc.ref, pp.edificios[0]], [{ tipo: "edificios", i: 0 }, { x: 4, y: 0, w: 2, h: 2 }], "a 2 × 2 house, without leaving the plan");
        const re2 = AS.place(pp, { tipo: "espacio" }, 0, 0);
        equal([pp.edificios[1].destacado, pp.edificios[1].espacio, AS.spaceNumbers(pp)], [true, 1, [1]], "a point of interest adds a space with the next number");
        equal([AS.resizeObject(pp, rc.ref, "x", 1), AS.resizeObject(pp, rc.ref, "y", 1), pp.edificios[0].h, AS.resizeObject(pp, rc.ref, "x", -1), pp.edificios[0].w], [false, true, 3, true, 1], "+x does not leave the plan; +y and −x change the size");
        equal([AS.moveObject(pp, rc.ref, -1, 0), pp.edificios[0].x, AS.moveObject(pp, rc.ref, 0, -1)], [true, 3, false], "moving a house (without leaving the plan)");
        const rm = AS.place(pp, { tipo: "muelle" }, 2, 2), m = pp.muelles[0];
        equal([rm.ref && rm.ref.tipo, m && [m.x, m.y, m.d, m.largo], AS.place(pp, { tipo: "muelle" }, 0, 0).error ? "no" : ""], ["muelles", [2, 2, 2, 3], "no"], "a pier goes out from the shore into the water (and not far from it)");
        equal([AS.objectAt(pp, 2, 4), AS.objectAt(pp, 0, 1), AS.objectAt(pp, 1, 2)], [{ tipo: "muelles", i: 0 }, re2.ref, null], "which building there is in a square");
        equal([AS.resizeObject(pp, rm.ref, "x", 1), AS.resizeObject(pp, rm.ref, "y", -1), m.largo], [false, true, 2], "a pier is shortened or lengthened only toward the water");
        pp.espacios = { 1: "a" };
        equal([AS.removeObject(pp, re2.ref), pp.edificios.length, pp.espacios], [true, 1, {}], "removing a space leaves without a space what took it up");
        AS.returnTo(pp, snapshot);
        equal([pp.celdas[1], pp.edificios.length, pp.muelles.length], ["......", 0, 0], "going back to the snapshot undoes everything");
      }
      // Moving.
      const pm = AS.generate(AS.params(cfgA, "asentamiento", "pradera"), 4);
      pm.espacios = { 1: "a", 2: "b" };
      equal([AS.move(pm, "a", 3, ["a", "b"]), pm.espacios], [true, { 2: "b", 3: "a" }], "moving to a free space");
      equal([AS.move(pm, "a", 2, ["a", "b"]), pm.espacios], [true, { 2: "a", 3: "b" }], "moving to a taken one: they are swapped");
      equal([AS.move(pm, "a", 2, ["a", "b"]), AS.move(pm, "a", 9, ["a", "b"]), AS.move(pm, "a", 0, ["a", "b"])], [false, false, false], "moving to the same space or to one that does not exist does nothing");
      pm.espacios = { 2: "b" };
      AS.move(pm, "z", 2, ["b", "z"]);
      equal(pm.espacios, { 2: "z" }, "one without a space that chooses a taken one: the other one loses it (later it is given another free one)");
      // Drawing: the taken ones look different, with their number, and one can be highlighted.
      const sv0 = AS.svg(pe, { colores: cfgA.colores, titulo: "P" }), sv1 = AS.svg(pe, { colores: cfgA.colores, titulo: "P", espacios: { 1: "Posada del Cuervo", 3: "Banco" }, highlight: 3 });
      equal([(sv0.match(/st-taken/g) || []).length, (sv1.match(/st-taken/g) || []).length, sv1.includes("Espacio 1: Posada del Cuervo"), sv1.includes("Espacio 2: libre"), (sv1.match(/data-st-space="/g) || []).length, sv1.includes(AS.COLORS.resalte), sv0.includes(AS.COLORS.resalte)], [0, 2, true, true, 4, true, false], "the plan shows taken ones (with their name) and free ones, and the ring of the highlight");
      // 2026-12-12: the player's tokens also on the settlement's plan (they land in the square; the plan has no «cursor»).
      const pf = { lado: 10, plaza: [4, 6] }, DG = N.dungeon;
      const f1 = DG.addSheet(pf, "azul", 3, { x: pf.plaza[0], y: pf.plaza[1] }), f2 = DG.addSheet(pf, "azul", 1, { x: 4, y: 6 });
      equal([f1.x, f1.y, f1.tam, f1.n, f2.n, f2.x === f1.x && f2.y === f1.y, pf.fichas.length], [4.5, 6.5, 3, 1, 2, false, 2], "a new token lands in the origin square it is given (the second one, next to it)");
      equal([DG.addSheet({ lado: 3 }, "rojo", 2).x, DG.removeSheet(pf, f1.id), pf.fichas.length], [0.5, true, 1], "without an origin or a cursor, in the square 0,0; and they are deleted the same as in the dungeon");
    }

    // Part 3 (2026-12-12): the interior plan of a point of interest (js/interior.js), saved like a dungeon plan.
    section("Interior plan of a point of interest");
    {
      U.randomSource = null;
      const I = N.interior, DG = N.dungeon, defL = c.estado.listas.lugares, ci = defL.mapa.asentamiento.interiores;
      const placeTypes = defL.campos.loc_tipo.valores.map((v) => v.id).filter(Boolean), sizes = Object.keys(ci.ajuste);
      const sizeOk = (h) => ["grande", "mediana", "chica", undefined].includes(h.tamano);
      const recipes = Object.values(ci.tipos);
      equal([placeTypes.filter((t) => !ci.tipos[t]), !!ci.tipos[ci.defecto], !!c.procedimientos[ci.procedimiento], ci.campo,
        recipes.flatMap((r) => [...(r.siempre || []), ...(r.pueden || []), ...(r.pisos || []).flatMap((p) => [...(p.siempre || []), ...(p.pueden || [])])]).filter((h) => !h.nombre || !sizeOk(h)).length,
        c.avisos.filter((a) => /int_/.test(a))], [[], true, true, "loc_tipo", 0, []], "each type of location has its recipe (and there is one for those without a type), with well-written rooms");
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
      equal([problems.slice(0, 5), total, withFloors > 20], [[], (placeTypes.length + 1) * sizes.length * 3, true], "interiors of all the types and sizes: they fill the building, doors between rooms, the street one on its side, joined stairs, they are revealed down to the last one");
      // Which way the street is, according to the settlement's plan.
      const pl = { celdas: ["......", ".=hh..", ".=hh..", "......"] };
      equal([I.front(pl, { x: 2, y: 1, w: 2, h: 2 }), I.front({ celdas: ["....", ".hh.", ".hh.", "=ooo"] }, { x: 1, y: 1, w: 2, h: 2 }), I.front(null, null)], [3, 2, 2], "the front is the side with the most street or square");
      equal([I.floorName(0), I.floorName(1), I.floorName(-1), I.range("3-5"), I.range("2")], ["planta baja", "planta alta", "sótano", [3, 5], [2, 2]], "names of the floors and ranges");
      // Deleting.
      const dB = {};
      I.generate(dB, { nombre: "B", lugar: "LB", cfg: ci, tipo: "templo", tamano: "ciudad", w: 2, h: 2, front: 2 });
      I.generate(dB, { nombre: "C", lugar: "LC", cfg: ci, tipo: "posada", tamano: "aldea", w: 2, h: 2, front: 2 });
      const before = dB.mazmorras.mapas.length, nC = dB.mazmorras.mapas.filter((m) => m.lugar === "LC" || (m.base && DG.find(dB, m.base).lugar === "LC")).length;
      equal([I.remove(dB, "LB") > 0, dB.mazmorras.mapas.length, !!I.ofPlace(dB, "LC")], [true, nC, true], "deleting the interior of a place takes its floors with it and leaves the others (" + before + " plans before)");
      // The room in the journal: name and measurements, what it is like and who is there; in the entrance one there is always somebody.
      const seenSoFar = new Set();
      for (let i = 0; i < 30; i++) {
        const r = await new N.Engine(c, p, fakeUi([])).execute(ci.procedimiento, { habitacion: "Cocina", medidas: "6 × 4,5 m", entrada: i % 2 === 0 });
        const t = r.lineas.map((l) => l.texto);
        seenSoFar.add((i % 2 === 0 ? "E:" : "O:") + (t.some((x) => x === "No hay nadie.") ? "nadie" : "alguien"));
        if (t[0] !== "Cocina (6 × 4,5 m)." || !t.some((x) => /^Cómo es: /.test(x))) seenSoFar.add("mal: " + t.slice(0, 3).join(" | "));
      }
      equal([...seenSoFar].filter((x) => /^mal|^E:nadie/.test(x)), [], "each room says its name and measurements and what it is like; in the entrance one there is always somebody");
    }

    section("Wild terrain");
    const ev = (id, entry, rolls, ui) => { sequence(rolls); return new N.Engine(c, p, ui || fakeUi([])).execute(id, entry); };
    // Places of interest and lairs come turned off by default (options): the tests below use them, so they are turned on.
    p.datos.opciones.xp_interes = true; p.datos.opciones.xp_guaridas = true;
    r = await ev("exp_terreno", { terreno: "bosque" }, [58, 3, 5]);
    equal(r.lineas.map((l) => l.texto), ["Terreno de la casilla (Bosque / jungla) · d100: 58 → Los árboles se apartan y dejan un claro", "Palabras: Aspecto · d40: 3 → Roto", "Palabras: Ánimo · d40: 5 → Tenso", "Avanzás por terreno de bosque / jungla. Los árboles se apartan y dejan un claro."], "forest 58: a clearing → what it is like, in two words (Look + Mood)");
    equal(r.sugerencias.map((s) => s.lista + ": " + s.nombre + " (" + s.campos.terreno + ")"), ["lugares: Claro (bosque)"], "a feature of the terrain is suggested as a place, with its terrain");
    r = await ev("mapa_casilla", { terreno: "bosque", nivel: "principal" }, [58, 3, 5]);
    equal([r.resultado.notable, r.resultado.titulo, r.resultado.detalle, r.lineas.length], [1, "Claro", "Los árboles se apartan y dejan un claro", 2], "map generator: forest 58 → notable hex «Claro» (the two words are left in two lines)");
    r = await ev("mapa_casilla", { terreno: "bosque", nivel: "principal" }, [52]);
    equal([r.resultado.notable, r.resultado.titulo, r.resultado.detalle, r.lineas.length], [0, "", "", 0], "map generator: forest 52 → hex with nothing notable");
    r = await ev("mapa_detalle", { tipo: "asentamiento", terreno: "bosque" }, [1, 1]);
    equal([r.resultado.detalle, r.lineas.length], [c.tablas.pn_identidad.entradas[0].texto + " / " + c.tablas.palabras_aspecto.entradas[0].texto, 0], "«Complete hex»: a settlement already written down gets two words (What it lives on + Look), without lines");
    r = await ev("mapa_detalle", { tipo: "lago", terreno: "bosque" }, [1, 1]);
    equal(r.resultado.detalle, c.tablas.palabras_aspecto.entradas[0].texto + " / " + c.tablas.palabras_animo.entradas[0].texto, "«Complete hex»: a lake gets Look + Mood");
    r = await ev("mapa_detalle", { tipo: "guarida", terreno: "bosque" }, [1]);
    equal(r.resultado.detalle, "", "«Complete hex»: a feature without a detail table (lair) makes nothing up");
    r = await ev("mapa_rio", { nivel: "completo" }, [1, 1, 1, 1, 1]);
    equal(typeof r.resultado.detalle === "string" && r.resultado.detalle.length > 0, true, "map generator: the detail of a river is two words (Look + Mood)");
    equal(c.avisos.filter((a) => /generador de mapas/.test(a)), [], "the map generator gives no notices");
    const mapL = c.estado.listas.lugares.mapa, mainIds = c.estado.listas.lugares.campos.principal.valores.map((v) => v.id).filter(Boolean);
    equal(mainIds.filter((id) => !mapL.colores.paleta[id]), [], "map: all the main features have a color in the palette");
    equal(mapL.generador.rasgos.map((x) => x.tipo).concat([mapL.generador.mar.tipo, mapL.generador.rio.tipo]).filter((t) => !mainIds.includes(t)), [], "map: each kind of feature of the generator is a valid main feature");
    equal(c.estado.listas.lugares.campos.terreno.valores.map((v) => v.id).filter((id) => id && !mainIds.includes(id)), [], "map: each terrain is also a main feature (to color the hex)");
    equal(mapL.generador.mar.sigue, 0.9, "map: when the map grows, the open sea goes on being sea 90 % of the time (requested by the player)");
    const defaultOf = (ops) => (ops.find((x) => x.defecto) || {}).prob;
    equal([defaultOf(mapL.generador.asentamiento.opciones), defaultOf(mapL.generador.mazmorras.opciones)], [0.067, 0.067], "map: by default, settlements and dungeons come up equally often, ~1 out of every 15 hexes (requested by the player)");
    equal(c.estado.listas.lugares.campos.terreno.valores.some((v) => v.id === mapL.generador.mar.tipo), true, "map: the generator's sea is also a terrain (the sea hexes have terrain Sea)");
    // Orange buttons of a hex (`principal` of each action): only those recommended at that moment.
    {
      const E = N.expressions;
      const orangeOnes = (fields, here, noteList) => {
        const ctx = { el: { nombre: "X", notas: noteList || "", campos: Object.assign({ tipo: "casilla", codigo: "0001" }, fields) }, aqui: here, conocida: true, mazmorra: "" };
        return mapL.al_llegar_acciones.filter((a) => (here || a.donde === "todas") && (!a.si || E.evaluate(a.si, ctx)))
          .filter((a) => !a.secundaria && (typeof a.principal === "string" ? !!E.evaluate(a.principal, ctx) : a.principal === true)).map((a) => a.texto);
      };
      equal(c.avisos.filter((a) => /'principal'/.test(a)), [], "the pack's «principal» conditions are understood");
      equal(orangeOnes({ terreno: "montanas", principal: "rio", detalle: "Arroyo" }, true), [], "hex with a feature (and its «What it is like») where you are: Explore does not go in orange (it would warn that it already has a feature)");
      equal(orangeOnes({ terreno: "montanas", principal: "rio" }, true), ["🔎 Cómo es"], "feature without «What it is like»: «What it is like» goes in orange");
      equal(orangeOnes({ terreno: "colinas", principal: "colinas" }, true, "Colinas (con un mirador)"), [], "hills found (with a note) count as a feature: Explore does not go in orange");
      equal(orangeOnes({ terreno: "bosque", principal: "bosque" }, true), ["Explorar"], "hex without a feature where you are: Explore in orange");
      equal(orangeOnes({ terreno: "bosque", principal: "bosque" }, false), ["🎲 Entrar en la casilla"], "another hex: «Enter the hex» in orange");
      equal(orangeOnes({ terreno: "pradera", principal: "asentamiento" }, false), ["🎲 Entrar en la casilla", "🏘 Presentar el asentamiento"], "settlement not introduced: several can go in orange");
      equal(orangeOnes({ terreno: "pradera", principal: "asentamiento", tamano: "aldea" }, true), ["Buscar lugar"], "settlement introduced, where you are: «Find a place» in orange (and never «Change settlement»)");
      const bad = { formato: 1, id: "zz-pr", estado: { listas: { cosas: { texto: "Cosas", acciones: [{ texto: "A", procedimiento: "p", principal: "((" }, { texto: "B", procedimiento: "p", principal: 5 }, { texto: "C", procedimiento: "p", principal: "vacio(el.notas)" }] } } }, procedimientos: { p: { pasos: [] } } };
      const avP = N.packs.combineData([bad]).avisos.filter((a) => /principal/.test(a));
      equal([avP.length, avP.some((a) => /«A».*no se entiende/.test(a)), avP.some((a) => /«B».*true, false o una condición/.test(a))], [2, true, true], "it warns if «principal» is neither true/false nor a condition that is understood");
      const badDungeon = { formato: 1, id: "zz-prm", estado: { listas: { cosas: { texto: "Cosas", campos: { tipo: { tipo: "texto" } }, mapa: { campo: "tipo", mazmorra: { campo: "tipo", valores: ["mazmorra"], principal: "aqui &&" } } } } } };
      equal(N.packs.combineData([badDungeon]).avisos.some((a) => /mapa\.mazmorra.*'principal' no se entiende/.test(a)), true, "it warns if the «principal» of «Enter the dungeon» is not understood");
      equal(mapL.mazmorra.principal, undefined, "«Enter the dungeon»: the pack does not change it (it goes in orange where you are)");
    }
    // Minor features (2026-11-15): grove, clearing, felled area, wooded ravine and outcrop are features of their own (they do not
    // change the terrain of the hex); swamp, hills and mountain range do become the terrain.
    const classOf = (t) => { const n = U.normalizeText(t); const x = mapL.generador.rasgos.find((r) => new RegExp(r.patron).test(n)); return x ? x.tipo : null; };
    equal(["Bosquecillo", "Claro", "Zona talada", "Barranco", "Afloramiento", "Cadena montañosa", "Colinas", "Pantano", "Rasgo interesante"].map(classOf),
      ["bosquecillo", "claro", "tala", "barranco", "afloramiento", "montanas", "colinas", "pantano", "interes"], "map generator: the old names (hexes already generated) still give their kind");
    {
      const badOnes = [];
      for (const [k, cel] of Object.entries(c.tablas.xp_terreno.cellsN)) for (const e of cel.entradas) if (e.datos && e.datos.rasgo && classOf(e.datos.corto) !== e.datos.tipo) badOnes.push(k + " " + e.datos.corto + " → " + classOf(e.datos.corto) + " (tipo " + e.datos.tipo + ")");
      equal(badOnes, [], "map generator: each name of «Terrain of the hex» gives the same kind as its type (grove, rocky ground, clearing, ravine, ridge, hamlet…)");
    }
    // «What it is like»: with the minor features too, and it warns before replacing a description that was already there.
    const BQ = p.add("lugares", { nombre: "Bosquecillo", campos: { codigo: "0909", tipo: "casilla", principal: "bosquecillo", terreno: "pradera" } });
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [1, 1]);
    equal([BQ.campos.detalle, r.lineas.pop().texto], ["Antiguo / Amenazante", "Cómo es Bosquecillo: Antiguo / Amenazante"], "«What it is like» of a grove: two words (Look + Mood) that are saved, without asking if it was empty");
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [58], fakeUi(["no"]));
    equal([BQ.campos.detalle, r.lineas.map((l) => l.texto)], ["Antiguo / Amenazante", ["La descripción de Bosquecillo queda como estaba."]], "«What it is like» with a description: if you say no, the one there was stays");
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [58], fakeUi([null]));
    equal(BQ.campos.detalle, "Antiguo / Amenazante", "«What it is like» with a description: if you cancel, the one there was stays");
    let askedOne = "";
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [3, 5], { question: async (q) => { askedOne = q.texto; return "si"; } });
    equal([askedOne, BQ.campos.detalle], ["Bosquecillo ya tiene una descripción: «Antiguo / Amenazante». Si tirás de nuevo, se reemplaza por la nueva. ¿Tirar igual?",
      "Roto / Tenso"], "«What it is like» with a description: it warns that it will be overwritten and, if you say yes, it replaces it");
    p.drop("lugares", BQ.id);
    // Place of interest (since 2026-12-09): two words from Places, in any terrain (the forest no longer has a d6 of its own).
    const LI = p.add("lugares", { nombre: "Lugar de interés", campos: { codigo: "0910", tipo: "casilla", principal: "interes", terreno: "bosque" } });
    r = await ev("vj_rasgo", { lugar: "Lugar de interés" }, [6, 1]);
    equal([r.lineas.slice(0, 2).map((l) => l.texto), LI.campos.detalle], [["Lugares · d100: 6 → Ruina", "Lugares · d100: 1 → Altar"], "Ruina / Altar"], "«What it is like» of a place of interest: two words from Places, which are left in «What it is like»");
    p.drop("lugares", LI.id);
    r = await ev("mapa_detalle", { tipo: "interes", terreno: "bosque" }, [5, 5, 6]);
    equal(r.resultado.detalle, "Torre / Ruina", "«Complete» of a place of interest: two words from Places (different)");
    r = await ev("exp_terreno", { terreno: "bosque" }, [52]);
    equal([r.lineas.length, r.sugerencias.length], [2, 0], "forest 52: nothing that stands out, without a suggestion");
    r = await ev("exp_terreno", { terreno: "artico" }, [97, 3, 12]);
    equal(r.lineas.slice(0, 3).map((l) => l.texto), ["Terreno de la casilla (Ártico) · d100: 97 → Algo que no es nieve ni hielo: un lugar de interés",
      "Lugares · d100: 3 → Escalera", "Lugares · d100: 12 → Ventana"], "terrain → place of interest, in two words from Places");
    equal(r.sugerencias[0].nombre, "Lugar de interés", "a feature without a name of its own is suggested as «Lugar de interés»");
    p.add("lugares", { nombre: "Bosque Negro", campos: { terreno: "pantano" } });
    r = await ev("exp_terreno", { lugar: "Bosque Negro" }, [1]);
    equal(r.lineas[0].texto, "Terreno de la casilla (Pantano) · d100: 1 → Agua hasta los tobillos, niebla baja e insectos", "without a terrain in the text: it uses that of the current place");
    r = await ev("exp_terreno", {}, [100], fakeUi(["desierto"]));
    equal(r.lineas[0].texto, "Terreno de la casilla (Desierto) · d100: 100 → Un agujero con rastros frescos: una guarida", "without a terrain or a place: it asks");
    r = await ev("exp_clima", {}, [5]);
    equal(r.lineas.map((l) => l.texto), ["Clima del día (Verano · Templada) · d20: 5 → Nubes bajas y aire pesado", "Hoy el clima: nubes bajas y aire pesado."], "summer weather, table of our own (without a terrain: Temperate zone)");
    p.datos.opciones.ex_estacion = "invierno";
    r = await ev("exp_clima", {}, [1]);
    equal(r.lineas[0].texto, "Clima del día (Invierno · Templada) · d20: 1 → Nevada espesa", "the season comes from the option");
    delete p.datos.opciones.ex_estacion;
    r = await ev("exp_clima", { lugar: "Bosque Negro" }, [5]);
    equal(r.lineas[0].texto, "Clima del día (Verano · Húmeda) · d20: 5 → Bochorno: aire quieto y nubes de mosquitos", "the zone comes from the terrain of the place (Bosque Negro is a swamp: Humid)");

    section("Travel, camp, tavern and rumors");
    r = await ev("exp_viaje", {}, [12, 90, 80, 70, 60, 3, 5, 4, 50]);
    equal(r.lineas.map((l) => l.texto), [
      "Viajás: una jornada de camino (4 tiradas de encuentros).", "Clima del día (Verano · Templada) · d20: 12 → Cielo limpio y calor",
      "Encuentros en el camino (1 de 4; con 25 o menos pasa algo) · 1d100: 90", "Encuentros en el camino (2 de 4; con 25 o menos pasa algo) · 1d100: 80",
      "Encuentros en el camino (3 de 4; con 25 o menos pasa algo) · 1d100: 70", "Encuentros en el camino (4 de 4; con 25 o menos pasa algo) · 1d100: 60",
      "Tiradas de asentamientos sin marcar (resultado − 1) · 1d4: 3", "¿Asentamiento sin marcar? (con 10 o menos) · 1d100: 5",
      "Asentamiento sin marcar · d10: 4 → Una feria de paso, con mercaderes reunidos por unos días", "Encontrás un asentamiento que no figura en el mapa: una feria de paso, con mercaderes reunidos por unos días.",
      "¿Asentamiento sin marcar? (con 10 o menos) · 1d100: 50", "Clima del día: cielo limpio y calor."], "one-day travel, medium density: 4 encounter rolls and 2 settlement rolls");
    equal(r.sugerencias.map((s) => [s.lista, s.campos.tamano]), [["lugares", "asentamiento"]], "the settlement found is suggested as a place, with its size");
    p.datos.opciones.ex_densidad = "baja";
    r = await ev("exp_viaje", { lugar: "Valdehondo" }, [12, 90, 80, 1]);
    equal([r.lineas[0].texto, r.lineas.length], ["Viajás hacia Valdehondo: una jornada de camino (2 tiradas de encuentros).", 6], "low density: 2 rolls, and it names the destination");
    delete p.datos.opciones.ex_densidad;
    r = await ev("exp_viaje", {}, [12, 10, 1, 1, 90, 80, 70, 1]);
    equal(r.lineas.some((l) => l.texto === "Pasa algo en el camino:") && r.lineas.some((l) => l.texto.startsWith("Palabras: Aspecto")), true, "a 25 or less on the way triggers «something happens» (a description)");
    r = await ev("exp_campamento", { probabilidad: "50_50" }, [70, 15, 3]);
    equal(r.lineas.map((l) => l.texto).slice(1), ["Oráculo de sí/no (50/50) · d100: 70 (50% sí) → Sí", "Palabras: Acción · d40: 15 → Esperar", "Palabras: Tema · d40: 3 → Secreto", "Sí: algo interrumpe el descanso. Palabras: «Esperar / Secreto»."],
      "camp: the question is answered with the Basic oracle and, if yes, two words of Basic are rolled (Action + Theme), which are also seen in the phrase");
    r = await ev("exp_campamento", { probabilidad: "50_50" }, [30]);
    equal(r.lineas[r.lineas.length - 1].texto, "No.", "camp: without a disturbance (the oracle's answer is seen)");
    r = await ev("as_evento", { probabilidad: "50_50" }, [52, 1, 1]);
    equal([r.lineas.some((l) => l.tipo === "mecanico" && /Sí, pero/.test(l.texto)), r.lineas.some((l) => l.texto === "¿Pasa algo? Sí, pero."), r.lineas.some((l) => /^Palabras: Aspecto/.test(l.texto))], [true, true, true],
      "does anything happen? the oracle's answer («yes, but») is seen on its own line and the event is rolled");
    r = await ev("as_evento", { probabilidad: "50_50" }, [40]);
    equal([r.lineas.some((l) => l.tipo === "mecanico" && /No, pero/.test(l.texto)), r.lineas[r.lineas.length - 1].texto], [true, "¿Pasa algo? No, pero."], "«no, but»: the answer is seen and no event is rolled");
    // With doubles that trigger a random event, the answer to the question is still seen (it does not stay only in the folded roll).
    const withDouble = async (id, pre) => {
      const rr = await ev(id, { probabilidad: "50_50" }, [22, 1, 1, 1, 1, 1, 1]);
      const i = rr.lineas.findIndex((l) => l.tipo !== "mecanico" && l.texto.startsWith(pre + "No"));
      const j = rr.lineas.findIndex((l) => l.texto === "¡Evento aleatorio! (dobles: 22)");
      return i >= 0 && j > i;
    };
    equal([await withDouble("exp_campamento", ""), await withDouble("as_evento", "¿Pasa algo? "), await withDouble("vj_evento", "¿Pasa algo? "), await withDouble("mz_evento", "¿Pasa algo? ")], [true, true, true, true],
      "with doubles: the answer is seen («No…» / «Does anything happen? No…») before the random event in Camp and in the three «Does anything happen?»");
    // Tavern name with tables of our own (Exploration); the tavern keeper is an NPC like any other;
    // the rumor comes from Plot twists + Theme (without tables of its own), and 1 out of 10 has to do with something in the game.
    const name = async (a, b) => (await ev("exp_taberna_nombre", {}, [a, b])).resultado;
    equal([await name(1, 7), await name(16, 2)], ["La Liebre Tuerta", "La Guarida del Gallo"], "tavern name with tables of our own");
    // Varied values for what Create an NPC rolls (so that neither the groups of motivations nor the words are repeated).
    const rest = Array.from({ length: 80 }, (_, i) => 1 + (i * 37) % 97);
    const lin = (rr) => rr.lineas.map((l) => l.texto);
    r = await ev("exp_taberna", {}, [1, 7, ...rest], fakeUi([]));
    equal([lin(r).includes("La taberna se llama «La Liebre Tuerta»."), lin(r).includes("La atiende:"), r.sugerencias.map((s) => s.lista), "calidad" in r.sugerencias[0].campos],
      [true, true, ["lugares", "pnjs"], false], "tavern: name (without quality since section 8) and it is proposed to write down the tavern and whoever runs it (an NPC), without asking anything");
    equal(r.lineas.some((l) => /Trato|Gnom|Tiefling|abitaciones|umores:|\bcalidad\b/i.test(l.texto)), false, "there is no longer quality, treatment of customers, species from another game, rooms or how many rumors");
    equal((r.botones || []).flatMap((g) => g.botones.map((b) => b.texto + "|" + b.intencion)), ["Escuchar un rumor|ex_rumor"], "it leaves the button to hear a rumor");
    {
      const pt = testGame(ids);
      const town = pt.add("lugares", { nombre: "Villaduna", campos: { tamano: "ciudad" } });
      const inn = pt.add("lugares", { nombre: "La posada del puerto", campos: { tipo: "locacion", dentro: town.id } });
      sequence([1, 7, ...rest]);
      let rt = await new N.Engine(c, pt, fakeUi([])).execute("exp_taberna", { lugar: "La posada del puerto" });
      const pos = pt.list("lugares").find((x) => x.id === inn.id);
      equal([lin(rt).includes("La taberna se llama «La Liebre Tuerta»."), N.Game.notesText(pos).includes("Nombre sugerido: La Liebre Tuerta."), "calidad" in pos.campos, rt.sugerencias.map((s) => s.lista)],
        [true, true, false, ["pnjs"]], "in an inn already written down: it completes it on its sheet (suggested name, without quality) and only proposes writing down the NPC");

      const rumor = async (rolls) => { sequence(rolls); return lin(await new N.Engine(c, pt, fakeUi([])).execute("exp_rumor", {})); };
      const g0 = c.tablas.pt_giros.entradas[0].texto, t0 = c.tablas.palabras_tema.entradas[0].texto;
      let l = await rumor([1, 1, 2]);
      equal([l.includes("Rumor: «" + g0 + "» + «" + t0 + "»."), l.some((x) => /^Tiene que ver|lista está vacía/.test(x))], [true, false], "rumor: one word from Plot twists and one from Theme; with 2 to 10 on the d10, nothing from your game");
      l = await rumor([1, 1, 1, 1]);
      equal(l.includes("Tocaba que tuviera que ver con algo de tu partida, pero esa lista está vacía."), true, "with a 1 on the d10 and an empty list (NPCs), it says so");
      pt.add("pnjs", { nombre: "Brakk" });
      pt.add("hilos", { nombre: "El traidor del puerto", campos: { subtipo: "hilo" } });
      pt.add("hilos", { nombre: "Reloj de la tormenta", campos: { subtipo: "reloj" } });
      l = await rumor([1, 1, 1, 1, 1]);
      equal(l.includes("Tiene que ver con Brakk."), true, "1 on the d10 and 1 on the d3: an NPC from your list, at random");
      l = await rumor([1, 1, 1, 2, 2]);
      equal(l.includes("Tiene que ver con La posada del puerto."), true, "2 on the d3: one of your places");
      l = await rumor([1, 1, 1, 3, 1]);
      equal(l.includes("Tiene que ver con El traidor del puerto."), true, "3 on the d3: a thread (not a clock)");
    }
    {
      // «What it is like inside» (button on the sheet of a location) uses Places, from Words by topic.
      const pl = c.tablas.pt_lugares.entradas;
      const ri = await ev("mt_interiores", {}, [1, 100]);
      equal(ri.resultado.texto, pl[0].texto + " / " + pl[99].texto, "What it is like inside: two words from Places");
    }

    section("Dungeon map (squares)");
    {
      const DG = N.dungeon, dd = {};
      const M2box = (dg, e) => { const b = dg.box(e); return [b.w, b.h]; };
      const mp = DG.createNew(dd, "Prueba");
      equal([mp.nombre, mp.cursor], ["Prueba", { x: 0, y: 0, d: 2 }], "new map: the entrance is at (0, 0) looking down");
      const s1 = DG.placeRoom(mp, { forma: "rectangular", ancho: 3, alto: 2, salidas: 3 });
      equal([s1.celdas.length, s1.etiqueta, mp.salidas.length, mp.puertas.length, mp.cursor], [6, "S1", 2, 1, { x: 0, y: 2, d: 2 }], "3 × 2 room with 3 exits: 6 squares, the entrance and 2 unused exits (the back one is the origin)");
      const p1 = DG.placeCorridor(mp, { largo: 2, giro: "der" });
      equal([p1.celdas, p1.d1, mp.cursor, mp.salidas.length], [[[0, 2], [0, 3]], 3, { x: -1, y: 3, d: 3 }, 2], "corridor of 2 that turns right: it uses up the back exit and goes on toward the left of the screen");
      equal(DG.undo(mp) && [mp.elementos.length, mp.cursor, mp.salidas.length], [1, { x: 0, y: 2, d: 2 }, 2], "undoing goes back to the earlier state (origin and exits)");
      mp.cursor = { x: 0, y: 0, d: 2 };
      mp.salidas = [];
      equal(DG.placeRoom(mp, { forma: "cuadrada", ancho: 2 }).superpone, true, "a room that lands on another one is marked as overlapping");
      const t = DG.createNew(dd, "T");
      DG.placeCorridor(t, { largo: 1, cruce: "T" });
      equal([t.salidas.length, t.salidas.map((s) => s.d).sort()], [2, [1, 3]], "corridor with a T junction: only the two sides go out");
      DG.chooseOrigin(t, t.salidas[1].id);
      equal(t.cursor, { x: t.salidas[1].x, y: t.salidas[1].y, d: t.salidas[1].d }, "choosing an exit leaves it as the origin of what comes next");
      DG.placeStairs(t, {});
      equal([t.elementos[t.elementos.length - 1].tipo, t.salidas.length], ["escalera", 1], "the stairs use up their exit and do not go on");
      // Levels: stairs that go down lead to another plan, which starts with the arrival stairs.
      {
        const dn = {}, n0 = DG.createNew(dn, "Cripta");
        DG.placeRoom(n0, { forma: "cuadrada", ancho: 2, salidas: 3 });
        const before = DG.mark(dn);
        DG.placeStairs(n0, {});
        const e0 = n0.elementos[n0.elementos.length - 1], remaining = n0.salidas.length;
        const r1 = DG.changeLevel(dn, n0, -1), n1 = r1.mapa, l1 = n1.elementos[0];
        const [ex, ey] = e0.celdas[0], ev = DG.DIR[e0.d];
        equal([r1.nuevo, n1.nombre, n1.base, n1.nivel, DG.state(dn).actual, n1.elementos.length, l1.tipo, n1.cursor, n1.salidas.length], [true, "Cripta · nivel −1", n0.id, -1, n1.id, 1, "escalera", { x: ex + ev[0], y: ey + ev[1], d: e0.d }, 1], "stairs that go down: new plan of level −1 with the arrival stairs and their exit in the direction of travel (what comes next goes there)");
        equal([l1.celdas[0], l1.d, l1.etiqueta], [[ex, ey], e0.d, e0.etiqueta], "the arrival lands right below the stairs that were taken and has the same name");
        equal([e0.conecta, l1.conecta, n0.salidas.length], [{ mapa: n1.id, el: l1.id }, { mapa: n0.id, el: e0.id }, remaining], "the two stairs are joined and the level above keeps its exits");
        DG.placeRoom(n1, { forma: "cuadrada", ancho: 2, salidas: 2 });
        DG.placeStairs(n1, {}, dn);
        const e1 = n1.elementos[n1.elementos.length - 1], r2 = DG.changeLevel(dn, n1, 1), l0 = n0.elementos[n0.elementos.length - 1];
        equal([r2.mapa === n0, r2.nuevo, l0.tipo, l0.llegada, e1.etiqueta, l0.etiqueta, l0.superpone, DG.state(dn).actual], [true, false, "escalera", true, "E2", "E2", false, n0.id], "going up to the entrance level: the new stairs follow the numbering of the whole dungeon (E2, not another E1) and the arrival has their name, without overwriting anything");
        equal([DG.levels(dn, n1).map((m) => m.id), DG.root(dn, n1) === n0], [[n0.id, n1.id], true], "the levels of a dungeon: the entrance one and the others");
        const change = DG.difference(before, dn);
        equal(DG.undoChange(dn, change) && [DG.state(dn).mapas.length, n0.elementos.length], [1, 1], "undoing the roll removes the stairs, the plan of the other level and the arrival");
      }
      // «Roll again» on a roll that drew on the plan: it is redone in place only if nothing else was placed there later.
      {
        const dr = {}, mr = DG.createNew(dr, "Cripta");
        DG.placeRoom(mr, { forma: "cuadrada", ancho: 2, salidas: 2 });
        const m1 = DG.mark(dr);
        DG.placeRoom(mr, { forma: "cuadrada", ancho: 2, salidas: 2 });
        const c1 = DG.difference(m1, dr);
        equal([DG.undoable(dr, c1), DG.undoable(dr, null)], [true, false], "the last room placed can be removed to roll it again");
        const m2 = DG.mark(dr), cursor1 = JSON.stringify(mr.cursor);
        DG.placeCorridor(mr, { largo: 2 });
        const c2 = DG.difference(m2, dr);
        equal([DG.undoable(dr, c1), DG.undoChange(dr, c1), mr.elementos.length], [false, false, 3], "with something placed later, the earlier room is no longer removed (what came after is not broken)");
        equal([DG.undoChange(dr, c2), mr.elementos.length, JSON.stringify(mr.cursor)], [true, 2, cursor1], "removing the last corridor returns the plan to the exit it was rolled from");
        const m3 = DG.mark(dr);
        DG.placeCorridor(mr, { largo: 3 });
        const c3 = DG.difference(m3, dr);
        equal([DG.undoable(dr, c3), DG.undoChange(dr, c3), mr.elementos.length, JSON.stringify(mr.cursor)], [true, true, 2, cursor1], "what was rolled again can also be rolled again (once more from the same place)");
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
        equal([b1.elementos[0].celdas[0], ll.celdas[0], ll.etiqueta, ll.superpone], [[0, 3], [-2, 1], "E2", false], "the stairs above land inside a room: the arrival goes next to it, in the nearest free spot");
      }
      // Requested by the player (2026-12-11): stairs that do not fit are rolled again. DG.stairsDoNotFit says why.
      {
        const dq = {}, q0 = DG.createNew(dq, "Torre");
        DG.placeRoom(q0, { forma: "cuadrada", ancho: 5, salidas: 2 });   // it takes up x −2..2, y 0..4; it goes out at (0, 5) downward
        equal(DG.stairsDoNotFit(dq, q0, "baja"), "", "stairs that go down to a level that does not exist yet fit");
        DG.placeStairs(q0, { sentido: "baja" }, dq);
        const q1 = DG.crossStairs(dq, q0).mapa;
        equal([DG.beyondStairs(q1), DG.stairsDoNotFit(dq, q1, "sube"), DG.stairsDoNotFit(dq, q1, "baja")], [true, "se acaban de cruzar otras escaleras", "se acaban de cruzar otras escaleras"], "right after crossing stairs, other ones do not fit (it is rolled again)");
        equal([DG.stairsDoNotFit(dq, q1, "sube", 2), DG.stairsDoNotFit(dq, q1, "sube", 5)], ["hay otras escaleras muy cerca", ""], "at the end of a long corridor they do fit; a few steps from other stairs (going down, up and down again), they do not");
        // On level −1, below the room above: stairs that go up would land inside it (the arrival is at (0, 5)).
        q1.cursor = { x: 0, y: 1, d: 2 };
        q1.salidas = [];
        equal([DG.stairsDoNotFit(dq, q1, "sube"), DG.stairsDoNotFit(dq, q1, "baja")], ["en el nivel de arriba ya hay algo justo ahí", ""], "if that square is taken above, those that go up do not fit (those that go down, yes)");
        equal([DG.stairsDoNotFit(dq, q1, "baja", 4), DG.stairsDoNotFit(dq, q1, "baja", 5), DG.stairsDoNotFit(dq, q1, "baja", 2, "izq")], ["ahí ya hay algo dibujado", "el pasillo choca con algo ya dibujado", ""],
          "at the end of a corridor: the whole corridor and the square of the stairs (ahead or to the side) have to be free");
        // If there is something ahead of the arrival, it stays in the same square (aligned) and goes out to one side.
        const dr = {}, r0 = DG.createNew(dr, "Sótano");
        r0.cursor = { x: 0, y: 0, d: 2 };
        DG.placeStairs(r0, { sentido: "baja" }, dr);
        const r1 = DG.crossStairs(dr, r0).mapa;
        r0.cursor = { x: 5, y: -1, d: 0 };
        DG.placeCorridor(r0, { largo: 1 });   // above it takes up (5, −1)
        r1.cursor = { x: 5, y: 0, d: 0 };
        equal(DG.stairsDoNotFit(dr, r1, "sube"), "", "stairs that go up to (5, 0) fit even if above, ahead, there is something");
        DG.placeStairs(r1, { sentido: "sube" }, dr);
        DG.crossStairs(dr, r1);
        const lq = r0.elementos[r0.elementos.length - 1];
        equal([lq.llegada, lq.celdas[0], lq.d, r0.cursor], [true, [5, 0], 1, { x: 6, y: 0, d: 1 }], "if there is something ahead of the arrival, it lands in its square anyway (aligned) and goes out to one side");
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
        equal([c.creados, Object.keys(c.despues)], [[], [myTurn.id]], "what the map generated on growing does not belong to the roll");
        equal(DG.undoChange(dg, c) && [DG.state(dg).mapas.length, myTurn.elementos.length], [3, 0], "rolling again removes only what belongs to the roll");
        // Games from before the fix: those plans are taken off the roll when the game is opened.
        const mark2 = DG.mark(dg);
        DG.placeRoom(myTurn, { forma: "cuadrada", ancho: 2, salidas: 1 });
        const gen2 = DG.createNew(dg, "Cueva");
        gen2.generado = "lote2";
        DG.placeStairs(gen2, {});
        DG.changeLevel(dg, gen2, -1);
        const oldOne = { id: "e1", mazmorra: DG.difference(mark2, dg) }, another = { id: "e2", mazmorra: { actualAntes: null, creados: [gen2.id], pasos: {}, despues: { [gen2.id]: 2 }, desde: { [gen2.id]: 1 } } };
        dg.diario = [oldOne, another];
        equal([DG.dropGeneratedFromRolls(dg), Object.keys(oldOne.mazmorra.despues), oldOne.mazmorra.creados, "mazmorra" in another], [2, [myTurn.id], [], false], "when the game is opened, the plans the map generated are taken off the roll (and if nothing is left, the whole change)");
        equal(DG.dropGeneratedFromRolls({ diario: [{ mazmorra: { creados: ["mz1"], despues: { mz1: 1 } } }] }), 0, "without dungeon maps it touches nothing");
        // If the last thing mentioned is the dungeon and you are already on another one of its levels, you stay there.
        const dl = {}, place = { id: "L1", nombre: "Torre" }, m0 = DG.ofPlace(dl, place, true);
        DG.sync(dl, [place], () => true);
        DG.placeStairs(m0, {});
        const m1 = DG.changeLevel(dl, m0, 2).mapa;
        DG.state(dl).visto = null;
        DG.sync(dl, [place], () => true);
        equal([m1.nivel, m1.nombre, DG.state(dl).actual], [2, "Torre · nivel +2", m1.id], "mentioning the dungeon again does not take you out of the level you are on");
      }
      // Corridor with a door on the wall: what comes next goes out from that door, not from ahead.
      {
        const dp = {}, pl = DG.createNew(dp, "Lateral");
        DG.placeCorridor(pl, { largo: 2, lado: "der", por_lado: true });
        equal([pl.cursor, pl.salidas.length], [{ x: -1, y: 1, d: 3 }, 2], "corridor with a door on the right and por_lado: what comes next goes out from the right and what is ahead stays pending");
        DG.undo(pl);
        DG.placeCorridor(pl, { largo: 2, lado: "der" });
        equal(pl.cursor, { x: 0, y: 2, d: 2 }, "without por_lado, it goes straight on");
      }
      // Regular polygons have a flat side against the entrance wall and fill the whole box.
      const plans = ["pentagonal", "hexagonal", "octogonal"].map((fm) => { const p = DG.silhouette(fm).puntos; return [p.filter((q) => Math.abs(q[1]) < 1e-9).length, Math.min(...p.map((q) => q[0])).toFixed(2), Math.max(...p.map((q) => q[0])).toFixed(2), Math.max(...p.map((q) => q[1])).toFixed(2)].join("/"); });
      equal(plans, ["2/0.00/1.00/1.00", "2/0.00/1.00/1.00", "2/0.00/1.00/1.00"], "pentagon, hexagon and octagon: a flat side at the entrance and they touch the edges of the box");
      equal([DG.silhouette("Circular").ellipse, DG.silhouette("Pentagonal").puntos.length, DG.silhouette("de cueva irregular", 3).puntos.length], [true, 5, 14], "outlines by shape");
      equal(DG.remove(t, t.elementos[0].id) && t.elementos.length, 1, "removing an element");
      const g = DG.createNew(dd, "G");
      const sg = DG.placeRoom(g, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      const before = JSON.stringify(sg.celdas.map((c) => c.join(",")).sort());
      DG.move(g, sg.id, 2, 1);
      equal([sg.celdas[0], g.salidas[0].y, g.puertas[0].x, g.cursor.y], [[3, 1], 3, 2, 3], "moving a room drags along its exits, its door and the origin");
      DG.move(g, sg.id, -2, -1);
      for (let k = 0; k < 4; k++) DG.rotate(g, sg.id);
      equal([JSON.stringify(sg.celdas.map((c) => c.join(",")).sort()), sg.d, g.cursor], [before, 2, { x: 0, y: 2, d: 2 }], "four 90° turns leave everything as it was (cells, direction and origin)");
      DG.rotate(g, sg.id);
      equal([M2box(DG, sg), sg.d, g.salidas[0].d], [[2, 3], 3, 3], "a 90° turn: the 3 × 2 box becomes 2 × 3 and the exits turn with the room");
      // Replacing a roll removes what it drew (only once), unless the map changed in some other way later.
      const q2 = testGame([]);
      const a0 = DG.mark(q2.datos);
      DG.placeRoom(DG.current(q2.datos, true), { forma: "cuadrada", ancho: 2 });
      const ch = DG.difference(a0, q2.datos);
      equal([ch.creados.length, Object.values(ch.pasos)], [1, [1]], "a roll that opens a map and places a room: the change remembers the map created");
      const e1 = q2.annotate({ tipo: "jugada", texto: "sala", mazmorra: ch });
      q2.discard(e1.id);
      equal([q2.datos.mazmorras.mapas.length, q2.datos.mazmorras.actual], [0, null], "replacing that roll deletes the map it had opened");
      const m5 = DG.createNew(q2.datos, "M");
      const a1 = DG.mark(q2.datos);
      DG.placeRoom(m5, { forma: "cuadrada", ancho: 2 });
      DG.placeCorridor(m5, { largo: 2 });
      const ch2 = DG.difference(a1, q2.datos);
      const e2 = q2.annotate({ tipo: "jugada", texto: "sala y pasillo", mazmorra: ch2 });
      q2.discard(e2.id);
      equal([m5.elementos.length, q2.datos.mazmorras.mapas.length, e2.mazmorra], [0, 1, undefined], "replacing a roll that placed two things removes both and leaves the map");
      const a2 = DG.mark(q2.datos);
      DG.placeRoom(m5, { forma: "cuadrada", ancho: 2 });
      const e3 = q2.annotate({ tipo: "jugada", texto: "sala", mazmorra: DG.difference(a2, q2.datos) });
      DG.placeCorridor(m5, { largo: 1 });
      q2.discard(e3.id);
      equal(m5.elementos.length, 2, "if something else was placed later, replacing the first roll does not touch the map");
      // Placing without collisions: the room shifts along the wall, moves away with a corridor or, if there is no room, is left marked.
      const block = (map, cells) => map.elementos.push({ id: 900 + map.elementos.length, tipo: "sala", forma: "x", ancho: 1, alto: 1, d: 2, celdas: cells, etiqueta: "X", superpone: false });
      const ds = DG.createNew(dd, "Desliza");
      block(ds, [[1, 0], [2, 0], [1, 1], [2, 1]]);
      const sd = DG.placeRoom(ds, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      equal([sd.superpone, sd.celdas.map((c) => c[0]).sort((a, b) => a - b).filter((x, i, v) => v.indexOf(x) === i), ds.elementos.length], [false, [-2, -1, 0], 2], "a room that would collide shifts along the wall (the door is still against it) and does not overlap");
      equal(sd.aviso.includes("corrió"), true, "and it says that it shifted");
      const dp = DG.createNew(dd, "Aleja");
      block(dp, [-3, -2, -1, 1, 2, 3].map((x) => [x, 1]));
      const sp = DG.placeRoom(dp, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      const connectors = dp.elementos.filter((e) => e.auto);
      equal([sp.superpone, connectors.length, connectors[0] && connectors[0].celdas.length], [false, 1, 2], "if it does not fit against the door, it moves away with a short corridor to a free spot");
      const dq = DG.createNew(dd, "Cerrada");
      block(dq, Array.from({ length: 15 }, (_, i) => [i - 7, 0]).concat(Array.from({ length: 15 }, (_, i) => [i - 7, 1])));
      dq.cursor = { x: 0, y: -1, d: 2 };
      equal(DG.placeRoom(dq, { forma: "cuadrada", ancho: 2 }).superpone, true, "without any possible spot, it leaves it where it belonged marked as overlapping");
      const dc = DG.createNew(dd, "Pasillo");
      block(dc, [[0, 3]]);
      const pc = DG.placeCorridor(dc, { largo: 5, giro: "der" });
      equal([pc.celdas.length, pc.aviso.includes("acortó"), dc.salidas.length], [3, true, 0], "a corridor that collides is shortened up to there, without a turn or an exit ahead");
      dc.cursor = { x: 0, y: 3, d: 2 };
      const hist = dc.historial.length;
      equal([DG.placeCorridor(dc, { largo: 2 }), DG.placeStairs(dc, {}), dc.historial.length], [null, null, hist], "a corridor or stairs that start against something already drawn are not drawn (and leave no false step to undo)");
      equal(pc.choca, true, "the corridor that was shortened is marked (`choca`): on the plan it is joined to what cut it");
      // What goes straight on from a corridor is the same corridor (requested by the player, 2026-12-11): one more segment, with its name.
      {
        const dt = DG.createNew(dd, "Tramos");
        const a = DG.placeCorridor(dt, { largo: 1, lado: "der" });   // it goes straight on (down) and another one goes out to one side
        const b = DG.placeCorridor(dt, { largo: 2, giro: "izq" });
        const c = DG.placeCorridor(dt, { largo: 1 });
        DG.chooseOrigin(dt, dt.salidas.find((q) => q.de === a.id).id);
        const d = DG.placeCorridor(dt, { largo: 1 });
        equal([a.etiqueta, b.etiqueta, b.sigue, c.etiqueta, c.sigue, d.etiqueta, d.sigue], ["P1", "P1", a.id, "P1", a.id, "P2", undefined], "a corridor that goes straight on from another one (even if it turns) is a segment of the same one (P1); the one that goes out from a side is another one (P2)");
        equal([DG.firstSegment(dt, c) === a, DG.firstSegment(dt, d) === d], [true, true], "firstSegment: the first segment of each corridor");
        DG.remove(dt, a.id);
        equal(DG.firstSegment(dt, c) === b, true, "if the first segment is deleted, the oldest one left becomes the first");
        const ds = DG.createNew(dd, "Tramo y sala");
        DG.placeCorridor(ds, { largo: 1 });
        block(ds, [[-1, 1], [1, 1]]);   // the 2 × 2 room does not fit right against the exit (0, 1): it moves one square away
        const sa = DG.placeRoom(ds, { forma: "cuadrada", ancho: 2 }), auto = ds.elementos.find((e) => e.auto);
        equal([sa.superpone, !!auto, auto && auto.etiqueta, auto && auto.sigue], [false, true, "P1", ds.elementos[0].id], "the short corridor that brings a room to its spot is also a segment of the corridor it goes out from");
        // Plans from before: when the game is opened, the corridors that go straight on from another one become its segments (the numbers do not shift).
        const dv = { mazmorras: { actual: "mz1", mapas: [{ id: "mz1", nombre: "Vieja", cursor: { x: 9, y: 9, d: 2 }, salidas: [], puertas: [], sig: 9, historial: [], elementos: [
          { id: 1, tipo: "pasillo", celdas: [[0, 0]], d0: 2, d1: 2, etiqueta: "P1" },
          { id: 2, tipo: "pasillo", celdas: [[0, 1]], d0: 2, d1: 1, etiqueta: "P2" },
          { id: 3, tipo: "pasillo", celdas: [[1, 1], [2, 1]], d0: 1, d1: 1, etiqueta: "P3" },
          { id: 4, tipo: "pasillo", celdas: [[0, 2]], d0: 2, d1: 2, etiqueta: "P4" },
        ] }] } };
        const mv = dv.mazmorras.mapas[0];
        equal([DG.joinOldSegments(dv), mv.elementos.map((e) => e.etiqueta), mv.elementos.map((e) => e.sigue)], [2, ["P1", "P1", "P1", "P4"], [undefined, 1, 1, undefined]], "old plan: the corridors that go straight on from another one become its segments (P4 goes out from a side: it stays)");
        mv.cursor = { x: 0, y: 3, d: 2 };
        equal([DG.joinOldSegments(dv), DG.placeCorridor(mv, { largo: 1, etiqueta: undefined }).etiqueta], [0, "P5"], "it is done only once, and a new corridor takes the number after the highest one (it does not repeat P4)");
      }
      // A corridor that turns (or opens a side) right against something already drawn reaches it: it is joined to that (before, the exit was lost).
      {
        const dj = DG.createNew(dd, "Dobla contra un pasillo");
        dj.elementos.push({ id: dj.sig++, tipo: "pasillo", celdas: [[1, 1], [1, 2]], d0: 2, d1: 2, etiqueta: "X", superpone: false });
        const pc = DG.placeCorridor(dj, { largo: 2, giro: "izq" });
        const qj = dj.puertas.find((q) => q.x === 1 && q.y === 1);
        equal([dj.salidas.length, !!qj, qj && qj.d, qj && qj.abertura, qj && qj.de], [0, true, 3, true, pc.id], "it turns against another corridor: they are joined with an opening (without a door), which goes away if the corridor is deleted");
        const dk = DG.createNew(dd, "Dobla contra una sala");
        dk.elementos.push({ id: dk.sig++, tipo: "sala", forma: "cuadrada", ancho: 2, alto: 2, d: 2, celdas: [[1, 1], [2, 1], [1, 2], [2, 2]], etiqueta: "S9", superpone: false });
        DG.placeCorridor(dk, { largo: 2, giro: "izq" });
        const qk = dk.puertas.find((q) => q.x === 1 && q.y === 1);
        equal([!!qk, qk && !!qk.abertura], [true, false], "it turns against a room: they are joined with a door");
        const dl = DG.createNew(dd, "Dobla contra escaleras");
        dl.elementos.push({ id: dl.sig++, tipo: "escalera", celdas: [[1, 1]], d: 2, etiqueta: "E9", superpone: false });
        DG.placeCorridor(dl, { largo: 2, giro: "izq" });
        equal([dl.salidas.length, dl.puertas.length], [0, 0], "it turns against stairs: it is not joined (it would enter from their side): the wall stays");
        DG.remove(dj, pc.id);
        equal(dj.puertas.some((q) => q.abertura), false, "when the corridor is deleted its opening goes away");
      }
      // The chosen door is respected: even if there are other exits with room, the room does not change its door.
      const da = DG.createNew(dd, "Misma puerta");
      DG.placeRoom(da, { forma: "rectangular", ancho: 3, alto: 2, salidas: 3 });
      da.elementos.push({ id: 950, tipo: "sala", forma: "x", ancho: 1, alto: 1, d: 2, celdas: Array.from({ length: 17 }, (_, i) => i - 8).flatMap((x) => [2, 3, 4, 5, 6, 7, 8].map((y) => [x, y])), etiqueta: "X", superpone: false });
      const originGives = JSON.stringify(da.cursor);
      const so = DG.placeRoom(da, { forma: "cuadrada", ancho: 2 });
      equal([so.superpone, JSON.stringify(so.celdas.map((q) => q[1]).sort()[0]) >= "2", originGives === JSON.stringify({ x: 0, y: 2, d: 2 })], [true, true, true], "if there is no room from the chosen door, the room is left there marked as overlapping (the door is not changed)");
      // Well-spread exits: one per wall and none where there is no room.
      const dr = DG.createNew(dd, "Reparto");
      DG.placeRoom(dr, { forma: "cuadrada", ancho: 4, salidas: 4 });
      equal(dr.salidas.map((q) => q.d).sort(), [1, 2, 3], "a room with 4 exits (the entrance one and 3): one per wall");
      const dw = DG.createNew(dd, "Pared tapada");
      dw.elementos.push({ id: 960, tipo: "sala", forma: "x", ancho: 1, alto: 1, d: 2, celdas: [-3, -4].flatMap((x) => [0, 1, 2, 3].map((y) => [x, y])), etiqueta: "X", superpone: false });
      DG.placeRoom(dw, { forma: "cuadrada", ancho: 4, salidas: 4 });
      equal([dw.salidas.length, dw.salidas.some((q) => q.d === 3)], [3, false], "exits are not left on a wall that faces another room: they are spread over the others");
      // Moving an exit along its wall.
      const dm = DG.createNew(dd, "Puerta");
      const sm = DG.placeRoom(dm, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      const exitId = dm.salidas[0].id;
      equal([DG.moveExit(dm, exitId, 1, 2), dm.salidas[0].x, dm.cursor.x], [true, 1, 1], "an exit is shifted to another square of the same wall (and the origin goes with it)");
      equal([DG.moveExit(dm, exitId, 5, 2), DG.moveExit(dm, exitId, 1, 3), sm.id > 0], [false, false, true], "an exit cannot be shifted away from its wall");
      // Several dungeons: each place has its map and the rolls go to that of the last place mentioned.
      const q3 = testGame([]).datos, stm = DG.state(q3);
      const mA = DG.createNew(q3, "Mina"), mB = DG.createNew(q3, "Cripta");
      const lA = { id: "a", nombre: "mina" }, lB = { id: "b", nombre: "Cripta" };
      equal([DG.sync(q3, [lA]).id === mA.id, mA.lugar, stm.actual === mA.id], [true, "a", true], "on naming a dungeon with a map (by name) the rolls go to its map and it is tied to the place");
      stm.actual = mB.id;
      DG.sync(q3, [lA]);
      equal(stm.actual === mB.id, true, "if the last thing mentioned did not change, it does not change the chosen map again");
      DG.sync(q3, [lB]);
      equal([stm.actual === mB.id, mB.lugar], [true, "b"], "changing to another dungeon changes the map");
      equal([DG.sync(q3, [{ id: "z", nombre: "Taberna" }]), stm.actual === mB.id], [null, true], "a place without a map changes nothing");
      const lC = { id: "c", nombre: "Torre" }, mC = DG.ofPlace(q3, lC, true);
      equal([mC.lugar, mC.nombre, DG.ofPlace(q3, lC, true) === mC, stm.mapas.length], ["c", "Torre", true, 3], "from the sheet the place's map is opened (or reused)");
    }

    section("Dungeon generated whole (Generate, Reveal)");
    {
      const DG = N.dungeon, dg = {};
      const r = DG.createNew(dg, "Gen");
      DG.placeRoom(r, { forma: "cuadrada", ancho: 2, salidas: 3 });   // the entrance: a room with 2 unused exits
      let runsDone = 0;
      const res = await DG.generate(dg, r, { salas: 5, run: async (m) => { runsDone++; DG.placeRoom(m, { forma: "cuadrada", ancho: 2, salidas: 2 }); return { lineas: [{ tipo: "narrado", texto: "Una sala." }, { tipo: "ayuda", texto: "En el plano…" }], ofertas: runsDone === 1 ? [{ intencion: "mz_pasa_algo", parametros: { probabilidad: "improbable" } }] : [] }; } });
      const r1 = DG.find(dg, r.id), everyone = r1.elementos;
      equal([res.salas, everyone.filter((e) => e.tipo === "sala").length, everyone.some((e) => e.superpone), r1.salidas.length, r1.historial.length], [4, 5, false, 0, 0], "generating builds the missing rooms (5 in total, counting the entrance one), without overlapping anything; what is left over stays closed and is not undone piece by piece");
      equal(await DG.generate(dg, r1, { run: async () => null }), null, "a dungeon already generated is not generated again");
      const v = DG.view(dg, r1);
      equal([v.elementos.length, v.salidas.filter((s) => s.grupo).length, DG.pendingOnes(dg, r1).length], [1, 2, 2], "what is generated stays hidden: the entrance is seen, with its 2 unexplored exits");
      equal(r1.gen.grupos[0].lineas, [{ tipo: "narrado", texto: "Una sala." }], "each part keeps what its roll said (without the plan's notices)");
      equal([r1.gen.grupos[0].ofertas, r1.gen.grupos[1].ofertas], [[{ intencion: "mz_pasa_algo", parametros: { probabilidad: "improbable" } }], undefined], "each part keeps what its roll left to choose (e.g. «Does anything happen?»), to offer it when it is revealed, not when generating");
      const g1 = DG.groupToAdvance(dg, r1);
      equal([g1.x, g1.y], [r1.cursor.x, r1.cursor.y], "what comes next goes out from the chosen exit");
      const deG1 = everyone.filter((e) => e.g === g1.id).length, rv = DG.reveal(dg, r1, g1.id);
      equal([DG.view(dg, r1).elementos.length, rv.grupo.visto, DG.reveal(dg, r1, g1.id)], [1 + deG1, true, null], "revealing shows what is behind that exit (only once)");
      // Where you are (requested by the player, 2026-12-10): it stays on its own on the last thing revealed; it is changed by tapping something already seen, not something hidden.
      const deG1ult = everyone.filter((e) => e.g === g1.id && !e.auto).pop(), hidden1 = everyone.find((e) => e.g && e.g !== g1.id);
      equal([DG.here(dg, r1), DG.setHere(dg, r1, hidden1.id), DG.here(dg, r1)], [deG1ult.id, false, deG1ult.id], "«you are here» stays on the last thing revealed; it cannot be put on something unexplored");
      r1.gen.ver = true;
      equal([DG.setHere(dg, r1, hidden1.id), DG.setHere(dg, r1, everyone[0].id), DG.here(dg, r1), r1.aqui], [false, true, everyone[0].id, { mapa: r1.id, el: everyone[0].id }], "not even with «Reveal» is it put on what is unexplored; on something already seen, it is (it is saved in the entrance level)");
      r1.gen.ver = false;
      {
        const da = {}, ma = DG.createNew(da, "Aquí"), sa = DG.placeRoom(ma, { forma: "cuadrada", ancho: 2, salidas: 1 });
        equal(DG.here(da, ma), null, "a plan without «you are here» shows nothing");
        DG.setHere(da, ma, sa.id);
        const markA = DG.mark(da), pa = DG.placeCorridor(ma, { largo: 2 });
        DG.setHere(da, ma, pa.id);
        const changedTo = DG.difference(markA, da);
        equal([DG.here(da, ma), DG.undoChange(da, changedTo), DG.here(da, ma)], [pa.id, true, sa.id], "on undoing a roll, «you are here» goes back to where it was");
        DG.setHere(da, ma, sa.id); DG.placeCorridor(ma, { largo: 1 }); const pb = ma.elementos[ma.elementos.length - 1]; DG.setHere(da, ma, pb.id); DG.undo(ma);
        equal(DG.here(da, ma), null, "if what it marked was removed from the plan, it is not shown");
      }
      {
        // Points of interest linked to a room (requested by the player, 2026-12-16).
        const dp = {}, mp = DG.createNew(dp, "Cueva", "L1"), s1 = DG.placeRoom(mp, { forma: "cuadrada", ancho: 2, salidas: 1 });
        const p1 = DG.placeCorridor(mp, { largo: 2 }), s2 = DG.placeRoom(mp, { forma: "cuadrada", ancho: 2, salidas: 1 });
        equal([DG.planOfPlace(dp, "L1") === mp, DG.planOfPlace(dp, "otro"), DG.pointOf(dp, "P1")], [true, null, null], "the plan of a place; a place that is not linked is in no room");
        DG.linkPoint(dp, "P1", mp.id, s1.id); DG.linkPoint(dp, "P2", mp.id, s1.id);
        equal([s1.puntos, DG.pointOf(dp, "P2").el.id], [["P1", "P2"], s1.id], "a room can have several points of interest");
        DG.linkPoint(dp, "P1", mp.id, s2.id);
        equal([s1.puntos, s2.puntos, DG.pointOf(dp, "P1").el.id], [["P2"], ["P1"], s2.id], "on linking it to another room it leaves the earlier one");
        equal([DG.linkPoint(dp, "P1", mp.id, "no-existe"), DG.pointOf(dp, "P1").el.id], [false, s2.id], "it is not linked to an element that does not exist (and stays where it was)");
        DG.linkPoint(dp, "P1", null);
        equal([s2.puntos, DG.pointOf(dp, "P1")], [undefined, null], "without a room, it is unlinked");
        DG.linkPoint(dp, "P3", mp.id, p1.id);
        equal(DG.pointOf(dp, "P3").el.id, DG.firstSegment(mp, p1).id, "in a corridor, it goes in its first segment");
        equal([DG.forgetPoints(dp, (id) => id !== "P2"), s1.puntos], [1, undefined], "a deleted place leaves its room");
        DG.linkPoint(dp, "P4", mp.id, s2.id); DG.undo(mp);
        equal([DG.pointOf(dp, "P4"), DG.pointOf(dp, "P3").el.id], [null, DG.firstSegment(mp, p1).id], "if the room is removed from the plan (Undo), it takes its points of interest with it; what is left keeps its own");
        const s3 = mp.elementos.find((e) => e.id === s1.id);
        DG.linkPoint(dp, "P5", mp.id, s3.id); DG.remove(mp, s3.id);
        equal(DG.pointOf(dp, "P5"), null, "«Remove from the map» takes its points of interest with it");
        DG.undo(mp);
        equal(DG.pointOf(dp, "P5") && DG.pointOf(dp, "P5").el.id, s1.id, "and «Undo» brings them back");
      }
      r1.gen.ver = true;
      const vt = DG.view(dg, r1);
      equal([vt.elementos.length, vt.elementos.filter((e) => e.off).length, everyone.some((e) => e.off)], [everyone.length, everyone.length - 1 - deG1, false], "with «Reveal» everything is seen and what is unexplored is dimmed (without touching the saved plan)");
      r1.gen.ver = false;
      equal(DG.view(dg, r1).elementos.length, 1 + deG1, "«Hide» hides again what is unexplored");

      // If what comes up does not fit, it is rolled again from that exit.
      const dc = {}, rc = DG.createNew(dc, "Choque");
      DG.placeCorridor(rc, { largo: 1 });
      const wallSide = []; for (let x = -20; x <= 20; x++) wallSide.push([x, 3]);
      rc.elementos.push({ id: rc.sig++, tipo: "pasillo", celdas: wallSide, d0: 1, d1: 1, etiqueta: "Pared", superpone: false });
      let attempts = 0;
      await DG.generate(dc, rc, { salas: 0, run: async (m) => { attempts++; if (attempts < 3) DG.placeRoom(m, { forma: "cuadrada", ancho: 10 }); else DG.placeCorridor(m, { largo: 1, ciego: true }); return { lineas: [] }; } });
      const rc1 = DG.find(dc, rc.id);
      equal([attempts, rc1.elementos.some((e) => e.superpone), rc1.elementos.filter((e) => e.g).map((e) => e.tipo)], [3, false, ["pasillo"]], "a room that does not fit is rolled again until something that fits comes up");

      // If an exit never works, the roll that opened it is also redone.
      const dp = {}, rp = DG.createNew(dp, "Padre");
      let parentItem = 0, child = 0;
      await DG.generate(dp, rp, { salas: 0, run: async (m, s) => {
        if (s.x === 0 && s.y === 0) { parentItem++; DG.placeCorridor(m, { largo: 1, ciego: parentItem > 1 }); return { lineas: [] }; }
        child++; return null;
      } });
      const rp1 = DG.find(dp, rp.id);
      equal([parentItem, child, rp1.gen.grupos.length, rp1.elementos.length, rp1.salidas.length], [2, 4, 1, 1, 0], "an empty plan starts with the entrance; if what comes next does not come up in 4 tries, the earlier roll is redone");

      // An exit that leads right against something already drawn is joined with a door, without rolling.
      const du = {}, ru = DG.createNew(du, "Unir");
      DG.placeCorridor(ru, { largo: 1 });
      ru.elementos.push({ id: ru.sig++, tipo: "sala", forma: "cuadrada", ancho: 2, alto: 1, d: 2, celdas: [[0, 1], [1, 1]], etiqueta: "S9", superpone: false });
      let rolls = 0;
      await DG.generate(du, ru, { salas: 0, run: async () => { rolls++; return null; } });
      const ru1 = DG.find(du, ru.id);
      equal([rolls, ru1.puertas.some((q) => q.x === 0 && q.y === 1 && q.d === 0), ru1.salidas.length], [0, true, 0], "a corridor that ends right before something else is joined to it with a door");
      // …and if it is another corridor, with an opening (without a door).
      const dv = {}, rw = DG.createNew(dv, "Unir pasillos");
      DG.placeCorridor(rw, { largo: 1 });
      rw.elementos.push({ id: rw.sig++, tipo: "pasillo", celdas: [[-1, 1], [0, 1], [1, 1]], d0: 1, d1: 1, etiqueta: "P9", superpone: false });
      await DG.generate(dv, rw, { salas: 0, run: async () => null });
      equal(DG.find(dv, rw.id).puertas.some((q) => q.x === 0 && q.y === 1 && q.d === 0 && q.abertura), true, "a corridor that ends right before another corridor is joined to it with an opening");
      // A corridor that would be shortened (it collides) does not fit: it is rolled again (otherwise, the text would say «it goes on for 15 m and opens in a T» and it would not).
      const dz = {}, rz = DG.createNew(dz, "Sin acortar");
      DG.placeCorridor(rz, { largo: 1 });
      rz.elementos.push({ id: rz.sig++, tipo: "sala", forma: "cuadrada", ancho: 1, alto: 1, d: 2, celdas: [[0, 4]], etiqueta: "S9", superpone: false });
      let rollsZ = 0;
      await DG.generate(dz, rz, { salas: 0, run: async (m) => { rollsZ++; DG.placeCorridor(m, rollsZ === 1 ? { largo: 5, cruce: "T" } : { largo: 1, ciego: true }); return { lineas: [] }; } });
      const rz1 = DG.find(dz, rz.id);
      equal([rollsZ, rz1.elementos.some((e) => e.choca), rz1.elementos.filter((e) => e.g).map((e) => e.celdas.length)], [2, false, [1]], "when generating, a corridor that collides and would be shortened is rolled again");
      // A dungeon that starts with stairs not crossed yet (the entrance «Unas escaleras bajan…»): the first thing generated is crossing them.
      {
        const de = {}, re = DG.createNew(de, "Sótanos");
        DG.placeStairs(re, { sentido: "baja" }, de);
        let crossed = 0;
        const res = await DG.generate(de, re, { salas: 1, run: async (m) => { if (DG.crossStairs(de, m)) crossed++; DG.placeRoom(DG.current(de), { forma: "cuadrada", ancho: 2, salidas: 1 }); return { lineas: [] }; } });
        const r1 = DG.find(de, re.id), lvl = DG.levels(de, r1), sv = DG.view(de, r1).salidas;
        equal([crossed, res.salas, lvl.length, r1.salidas.length, r1.puertas.length, sv.length, sv[0] && sv[0].grupo], [1, 1, 2, 0, 0, 1, 1], "entrance stairs not crossed yet: «Generate» crosses them and goes on on the other level (before, it generated nothing); on the plan their exit stays unexplored");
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
        equal([DG.sideBySide(mq, [pq]), DG.sideBySide(mr, [pr]), DG.sideBySide(ms2, [ps2])], [true, false, false], "stuck side by side: two corridors that run next to each other, yes; an end against the side of another one or one that turns and joins another one, no");
        const dg2 = {}, rg2 = DG.createNew(dg2, "No pegar");
        DG.placeCorridor(rg2, { largo: 1 });
        pas(rg2, [[1, 2], [1, 3], [1, 4]], 2, 2);
        let rollsP = 0;
        await DG.generate(dg2, rg2, { salas: 0, run: async (m) => { rollsP++; DG.placeCorridor(m, rollsP === 1 ? { largo: 3, ciego: true } : { largo: 1, ciego: true }); return { lineas: [] }; } });
        equal([rollsP, DG.find(dg2, rg2.id).elementos.filter((e) => e.g).map((e) => e.celdas.length)], [2, [1]], "when generating, a corridor that would run stuck to the side of another one is rolled again");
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
        equal([na, DG.levels(da, DG.find(da, ra.id)).length, roomsOf(da, ra)], [2, 1, 1], "when generating, stairs that lead to no room on the other side are rolled again");
        // What is on the other side goes first (before another, older exit above), until a room appears there.
        const db = {}, rb = DG.createNew(db, "Primero lo de abajo");
        DG.placeRoom(rb, { forma: "cuadrada", ancho: 2, salidas: 3 });
        const whereB = [];
        let nb = 0;
        await DG.generate(db, rb, { salas: 0, run: async (m) => { nb++; whereB.push(m.id === rb.id ? "arriba" : "abajo"); if (nb === 1) lower(db, m, (o) => DG.placeCorridor(o, { largo: 1 })); else DG.placeRoom(m, { forma: "cuadrada", ancho: 2, salidas: 1 }); return { lineas: [] }; } });
        equal([whereB, DG.levels(db, DG.find(db, rb.id)).length, roomsOf(db, rb)], [["arriba", "abajo", "arriba"], 2, 3], "when generating, what is on the other side of stairs is generated before the other exits, and with a room there, they fit");
        // A dungeon of 2 rooms has a single level: stairs that would open another one are rolled again.
        const dc = {}, rc = DG.createNew(dc, "Un nivel");
        let nc = 0;
        await DG.generate(dc, rc, { salas: 2, run: async (m) => { nc++; if (nc === 1) lower(dc, m, (o) => DG.placeRoom(o, { forma: "cuadrada", ancho: 2, salidas: 1 })); else DG.placeRoom(m, { forma: "cuadrada", ancho: 2, salidas: nc === 2 ? 2 : 1 }); return { lineas: [] }; } });
        equal([nc, DG.levels(dc, DG.find(dc, rc.id)).length, roomsOf(dc, rc)], [3, 1, 2], "when generating, no more than one level for every 10 rooms: what would open one too many is rolled again");
        // (In placeRoom, «salidas» counts the door it is entered through.) If the only exit always gives stairs, after 4 rolls they fit anyway (otherwise, the dungeon would be left without rooms).
        const dd = {}, rd = DG.createNew(dd, "Única salida");
        let nd = 0;
        await DG.generate(dd, rd, { salas: 2, run: async (m) => { nd++; if (m.id === rd.id) lower(dd, m, (o) => DG.placeRoom(o, { forma: "cuadrada", ancho: 2, salidas: 2 })); else DG.placeRoom(m, { forma: "cuadrada", ancho: 2, salidas: 1 }); return { lineas: [] }; } });
        equal([nd, DG.levels(dd, DG.find(dd, rd.id)).length, roomsOf(dd, rd)], [6, 2, 2], "when generating, if the only exit does not fit because of the limit of levels, after 4 rolls it fits anyway");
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
      equal([collisions, withRooms > 6], [0, true], "12 dungeons generated with fixed dice (2 of each type): nothing overlapping on any level");
      equal(hereHidden, 0, "when generating, «you are here» does not move to anything generated (it is still hidden)");
      equal([shortenedOnes, otherName, touchingOnes], [0, 0, 0], "in those 12 dungeons no corridor was shortened against something nor stuck to the side of another one, and what goes straight on from a corridor has its name");
      equal([misaligned, behind], [0, 0], "in those 12 dungeons, each arrival lands right below (or above) its stairs and there are never other stairs right ahead");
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
        equal([distinct, withoutRolling, badOnes, total], [0, 14, 0, 14], "«Generate» does not roll again the size nor the number of rooms of «New dungeon» (14 at random), and the dungeon has no more rooms than those");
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
          equal([badL, tried], [[], 120], "no type or size result is left without a limit (6 types × 20 numbers, through «New dungeon» and through the map)");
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
        equal([outOnes, used], [0, 10], "«Generate» in a dungeon of the map uses the size on its sheet (Family tomb: 2 to 4 rooms)");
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
          equal([v1.g.resultado.mz_tipo, v1.salas, v1.tiro], ["fortaleza", 51, false], "old game: a dungeon without a type uses Ruined fortress and keeps its 51 rooms");
          let fail = 0;
          for (let i = 0; i < 20; i++) { const v = await oldWith("Mazmorra. Rara (de 7 a 9 salas)", 0); if (v.tiro || !(v.salas >= 7 && v.salas <= 9)) fail++; }
          equal(fail, 0, "old game: a size that is no longer in the table is valid anyway, and the number comes from the range it gave");
          const rv = [];
          for (const id of ["mz_pasillo", "mz_sala", "mz_tras_puerta"]) rv.push((await v1.mv.execute(id, { mz_tipo: "neutro" })).lineas.some((l) => /\(Fortaleza en ruinas\)/.test(l.texto)));
          equal(rv, [true, true, true], "old game: Corridor, Room and Behind a door roll on the fortress column");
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
            equal(fail, [], "path 1: a dungeon of the map, by hand, rolls its limit with the first roll (within what the sheet says) and keeps it");
            const [pc, mc] = newOne(), mp = DG.createNew(pc.datos, "Del mapa");
            mc.fixedMap = mp;
            await mc.execute("mapa_mazmorra_entrada", { mz_tipo: "cripta" });
            mc.fixedMap = null;
            equal([lim(mp), pc.withoutValue("mz_salas")], [0, true], "when the entrance is drawn from the map the limit is not rolled yet: the panel says «—»");
          }
          {
            const fail = [];
            for (const id of ["mz_sala", "mz_pasillo", "mz_tras_puerta", "mz_escaleras"]) for (const isEmpty of [true, false]) {
              const [pc, mc] = newOne();
              if (isEmpty) DG.createNew(pc.datos, "");
              await mc.execute(id, { texto: "bajo" });
              if (!(lim(DG.state(pc.datos).mapas[0]) > 0)) fail.push(id + " " + isEmpty);
            }
            equal(fail, [], "path 2: «New map», or rolling Room, Corridor, Behind a door or Stairs without a dungeon, also gives it a limit");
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
            equal(fail, [], "path 3: a sheet with «No limit» gets one: up to 5 rooms drawn, a size of its type; with more, the largest one; never less than what is drawn plus 1d6, and what is drawn does not change");
            equal([sheets, smallOnes > 10], [[], true], "on the sheet, the new size replaces «No limit» and the rest stays the same");
            const [pc, mc] = newOne(), [m] = con(pc, "Mazmorra: cueva. Sin límite", "cueva", 5);
            U.randomSource = ((q) => () => (q.length ? q.shift() : 1))([1, 1, 6]);   // A pair of grottoes, 1d3 + 2 = 3; 1d6: 6
            await mc.execute("mz_generar", {});
            U.randomSource = null;
            equal(lim(m), 11, "with 5 rooms drawn and a size of 3, the limit is 5 + 1d6");
          }
          {
            const fail = [];
            for (const [drawing, a, b] of [[2, 3, 76], [8, 46, 76]]) for (const id of ["mz_generar", "mz_pasillo"]) {
              const [pc, mc] = newOne(), [m] = con(pc, "", "cueva", drawing, { datos: { salas: 0 }, resumen: "Tipo: Cueva · Tamaño: Sin límite" });
              await mc.execute(id, {});
              if (!range(m, a, b) || /Sin límite/.test(m.resumen)) fail.push([drawing, id, lim(m), m.resumen]);
            }
            equal(fail, [], "path 4: a plan that saved «No limit» gets one, and the line below its name says the new size");
          }
          {
            const [pc, mc] = newOne(), def = cx.estado.valores.mz_salas;
            await mc.execute("mz_nueva", {});
            for (let i = 0; i < 100; i++) pc.setValue("mz_salas", pc.value("mz_salas", def) - 1, def);
            equal([pc.value("mz_salas"), lim(DG.state(pc.datos).mapas[0])], [1, 1], "path 5: in the panel, the dungeon's rooms do not go below 1");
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
            equal([enB, lb >= 2 && lb <= 4, vb >= 2, lap, after, pc.value("mz_salas") === lb, pc.value("mz_vistas") === vb], [true, true, true, [40, 3], [40, true, 40, true], true, true], "two dungeons in the same game share neither the limit nor the rooms seen");
            await mc.execute("mz_nueva", { anotar: "si" });
            equal([lim(a), lim(b), pc.datos.valores.mz_salas], [40, lb, undefined], "starting another one does not change that of the others either");
          }
          {
            // Deleting the sheet's notes before the first roll does not change the size.
            const [pc, mc] = newOne(), [m, el] = con(pc, "Mazmorra: cripta. Catacumbas (de 12 a 21 salas)", "cripta", 1);
            pc.edit("lugares", el.id, { notas: "" });
            const g = await mc.execute("mz_generar", {});
            equal([range(m, 12, 21), g.lineas.some((l) => /d20: /.test(l.texto))], [true, false], "if the sheet's notes are deleted, «Generate» uses the size they gave");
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
            equal([await pass(17, "Mazmorra: cripta. Catacumbas (de 12 a 21 salas)"), another >= 12 && another <= 21, await pass(33, "")], [17, true, 33], "game from before: it keeps the limit it had; if it belonged to another dungeon, no");
            const [pc] = newOne(), [m] = con(pc, "Mazmorra: cueva. Sin límite", "cueva", 9, { gen: { grupos: [] } });
            const mg = new N.Engine(cx, pc, fakeUi([]));
            equal([lim(m), !!mg], [9, true], "a dungeon with «No limit» already generated whole stays with the rooms it has");
          }
        }
        // If what the sheet says is not a size from the table, it is rolled as always.
        const py = testGame(["basico", "exploracion", "palabras", "pnj"]), my = new N.Engine(cx, py, fakeUi([]));
        const ey = py.add("lugares", { nombre: "Cueva", notas: "Mazmorra: cueva. Cambié esto a mano", campos: { tipo: "mazmorra", mz_tipo: "cueva" } });
        DG.createNew(py.datos, "Cueva", ey.id);
        my.currentPlan = true;
        const gy = await my.execute("mz_generar", {});
        equal(gy.lineas.some((l) => /^Tamaño de la mazmorra \(Cueva\) · d20: \d+ → /.test(l.texto)), true, "if the sheet does not give a size from the table, «Generate» rolls it");
      }
      {
        // A real roll (without «Generate») leaves «you are here» on the last thing it drew; replacing it puts it back.
        const pz = testGame(["basico", "exploracion", "palabras", "pnj"]), dg = new N.Engine(cx, pz, fakeUi([]));
        dg.currentPlan = true;
        await dg.execute("mz_nueva", {});
        const beforeZ = DG.mark(pz.datos), hereBeforeZ = DG.here(pz.datos, DG.current(pz.datos));
        await dg.execute("mz_tras_puerta", { mz_tipo: "neutro" });
        const az = DG.current(pz.datos), idz = DG.here(pz.datos, az), elz = idz && az.elementos.find((e) => e.id === idz);
        equal([!!elz, !!elz && !elz.auto, !!elz && elz.id >= (beforeZ.sigs[az.id] || 1)], [true, true, true], "a roll on the plan leaves «you are here» on something it drew");
        const chz = DG.difference(beforeZ, pz.datos);
        DG.undoChange(pz.datos, chz);
        equal(DG.here(pz.datos, DG.current(pz.datos)), hereBeforeZ, "replacing that roll returns it to where it was");
      }
      {
        // Pieces by hand (requested by the player, 2026-12-13): choosing a piece and tapping the plan; +x −x +y −y with the padlock open.
        const dp = {}, mp = DG.createNew(dp, "Piezas"), M2box = (dg, e) => { const b = dg.box(e); return [b.w, b.h]; };
        DG.placeRoom(mp, { forma: "cuadrada", ancho: 2, salidas: 2 });
        const cur0 = Object.assign({}, mp.cursor), wayOut0 = mp.salidas.find((s) => s.x === cur0.x && s.y === cur0.y);
        const rs = DG.placePiece(dp, mp, { tipo: "sala", forma: "circular" }, 10, 10);
        equal([rs.el && rs.el.forma, rs.el && M2box(DG, rs.el), rs.el && rs.el.celdas[0], rs.el && rs.el.movido, mp.cursor], ["circular", [3, 3], [9, 9], true, cur0], "a loose room: 3 × 3, centered on what was tapped, and the next roll still goes out from where it did");
        equal(DG.placePiece(dp, mp, { tipo: "pasillo", forma: "recto" }, 10, 10).error ? "ocupado" : "", "ocupado", "a loose corridor does not go over something already drawn");
        const rp = DG.placePiece(dp, mp, { tipo: "pasillo", forma: "T" }, wayOut0.x, wayOut0.y);
        equal([rp.el && rp.el.celdas[0], rp.el && rp.el.d0, rp.el && rp.el.movido, mp.salidas.filter((s) => s.de === (rp.el && rp.el.id)).length], [[wayOut0.x, wayOut0.y], wayOut0.d, undefined, 2], "tapping an exit, the corridor goes out from there (joined, with its T junction)");
        DG.undo(mp);
        equal([mp.cursor, mp.elementos.length], [cur0, 2], "undoing removes it and the origin goes back to where it was");
        rs.el = mp.elementos.find((e) => e.id === rs.el.id);   // «Undo» builds the elements again
        const rq = DG.placePiece(dp, mp, { tipo: "puerta" }, 11, 10, 1);
        equal([rq.puerta && [rq.puerta.x, rq.puerta.y, rq.puerta.d], DG.placePiece(dp, mp, { tipo: "puerta" }, 12, 10, 3).error ? "ya" : ""], [[11, 10, 1], "ya"], "a door on the tapped edge (and not two on the same edge, whether it is tapped from one side or the other)");
        {
          // Choosing a door already placed (requested by the player, 2026-12-13): shifting it along its wall, making it secret, without a leaf or removing it.
          const dq = {}, mq = DG.createNew(dq, "Puertas");
          const sa = DG.placePiece(dq, mq, { tipo: "sala", forma: "cuadrada" }, 10, 10).el;   // 3 × 3, from (9, 9) to (11, 11)
          DG.placePiece(dq, mq, { tipo: "puerta" }, 11, 10, 1);
          equal([!!DG.doorAt(mq, 12, 10, 3), DG.doorSides(mq, DG.doorAt(mq, 11, 10, 1)).map((e) => e && e.id)], [true, [sa.id, null]], "the door is found from both sides; on one side the room, on the other nothing");
          equal([DG.moveDoor(mq, 11, 10, 1, 1, 0), DG.moveDoor(mq, 11, 10, 1, 0, 3)], [null, null], "it is not shifted sideways nor off the wall");
          const qm = DG.moveDoor(mq, 12, 10, 3, 0, 1);
          equal(qm && [qm.x, qm.y, qm.d], [11, 11, 1], "it shifts one square along the same wall (named from outside)");
          equal([DG.secretDoor(mq, 11, 11, 1, true), qm.secreta, DG.secretDoor(mq, 11, 11, 1, true)], [true, true, false], "it is made secret (and not twice)");
          equal([DG.removeDoor(mq, 11, 11, 1, true), qm.abertura, qm.secreta], [true, true, undefined], "without a leaf: an open way through is left");
          DG.undo(mq);
          equal([DG.removeDoor(mq, 11, 11, 1), mq.puertas.length], [true, 0], "removing it takes it off the plan");
          DG.undo(mq); DG.undo(mq); DG.undo(mq);
          equal(mq.puertas.map((q) => [q.x, q.y, q.d, !!q.secreta]), [[11, 10, 1, false]], "undoing returns it to where it was");
        }
        const rx = DG.placePiece(dp, mp, { tipo: "salida", secreta: true }, 10, 9, 0);
        equal([rx.exit && [rx.exit.x, rx.exit.y, rx.exit.d, rx.exit.secreta, rx.exit.de], mp.cursor], [[10, 8, 0, true, rs.el.id], { x: 10, y: 8, d: 0 }], "a secret passage on the tapped wall, outside; the next roll goes out from there");
        equal(DG.placePiece(dp, mp, { tipo: "salida" }, 20, 20, 0).error ? "no" : "", "no", "an exit has to go on the wall of something");
        const re = DG.placePiece(dp, mp, { tipo: "escalera", sentido: "baja" }, 20, 20);
        equal([re.el && !!re.el.conecta, DG.state(dp).actual, DG.levels(dp, mp).length], [true, mp.id, 2], "stairs that go down open the level below, without changing plan");
        // Size of a room: it grows to the right (with its door on that wall) and shrinks without losing what is on the others.
        equal([DG.resize(mp, rs.el.id, "x", 1), M2box(DG, rs.el), rq.puerta.x, rx.exit.x], [true, [4, 3], 12, 10], "+x: the room grows to the right and takes the door of that wall with it");
        DG.resize(mp, rs.el.id, "x", -1); DG.resize(mp, rs.el.id, "x", -1); DG.resize(mp, rs.el.id, "y", 1);
        equal([M2box(DG, rs.el), rs.el.ancho, rs.el.alto, rq.puerta.x, rx.exit.x], [[2, 4], 2, 4, 10, 10], "−x twice and +y: 2 × 4, the door is still on the right wall");
        equal([DG.resize(mp, rs.el.id, "x", -1), DG.resize(mp, rs.el.id, "x", -1)], [true, false], "it does not shrink below one square");
        const rl = DG.placePiece(dp, mp, { tipo: "pasillo", forma: "recto" }, 30, 0);
        const sl = mp.salidas.find((s) => s.de === rl.el.id);
        equal([DG.resize(mp, rl.el.id, "y", 1), DG.resize(mp, rl.el.id, "x", 1), rl.el.celdas.length, sl && [sl.x, sl.y]], [false, true, 4, [34, 0]], "a corridor is lengthened at its end, only along its axis, and its exit goes with it");
        equal(DG.resize(mp, re.el.id, "x", 1), false, "stairs do not change size");
      }
      {
        // Hidden passage (requested by the player, 2026-12-12): if the contents of a room or a corridor say «pasaje escondido», the
        // plan adds a secret exit (in another color) on a free wall; on using it, its door is also left secret.
        const ds = {}, ms = DG.createNew(ds, "Secreta"), ss = DG.placeRoom(ms, { forma: "cuadrada", ancho: 3, salidas: 2 });
        const curS = Object.assign({}, ms.cursor), sec = DG.placeSecret(ms);
        equal([sec && { x: sec.x, y: sec.y, d: sec.d, de: sec.de, secreta: sec.secreta }, ms.cursor, ms.salidas.length],
          [{ x: 2, y: 1, d: 1, de: ss.id, secreta: true }, curS, 2], "the secret exit goes in the middle of the wall farthest from the entrance and from the other exit; what comes next still goes out from where it did");
        DG.chooseOrigin(ms, sec.id);
        const ps = DG.placeCorridor(ms, { largo: 2 }), qs = ms.puertas.find((q) => q.x === 2 && q.y === 1);
        equal([!!ps, qs && qs.d, qs && qs.secreta, qs && !qs.abertura, ms.salidas.some((x) => x.secreta)], [true, 3, true, true, false], "on using it, the door of that edge is left secret (with a leaf, even if it leads to a corridor)");
        const mc = DG.createNew(ds, "Ciego");
        DG.placeCorridor(mc, { largo: 2, ciego: true });
        DG.placeSecret(mc);
        equal([mc.cursor, mc.salidas.length], [{ x: 0, y: 2, d: 2 }, 1], "in a dead-end corridor, the secret passage goes at the back and what comes next goes out from there");
        // With the pack: 97-100 of the contents of the room (d100).
        const pq = testGame(["basico", "exploracion", "palabras", "pnj"]), mq = new N.Engine(cx, pq, fakeUi([]));
        mq.currentPlan = true;
        DG.createNew(pq.datos, "Con paquete").datos = { salas: 10 };
        sequence([18, 2, 4, 100]);
        const rq = await mq.execute("mz_sala", { mz_tipo: "neutro" });
        const mpq = DG.current(pq.datos);
        equal([rq.lineas.some((l) => /pasaje escondido/.test(l.texto)), mpq.salidas.filter((x) => x.secreta).length], [true, 1], "«Una pared suena hueca: hay un pasaje escondido» adds the secret exit on the plan");
        sequence([18, 2, 4, 1]);
        await mq.execute("mz_sala", { mz_tipo: "neutro" });
        equal(DG.current(pq.datos).salidas.filter((x) => x.secreta).length, 1, "other contents add none");
        U.randomSource = null;   // real dice again
        // «Generate»: what is behind the secret passage is generated right away (otherwise, on reaching the planned rooms it was closed) and its
        // exit and its door are left secret in what is generated too.
        const dg2 = {}, rg = DG.createNew(dg2, "Gen secreta");
        DG.placeRoom(rg, { forma: "cuadrada", ancho: 2, salidas: 2 });
        let ng = 0;
        await DG.generate(dg2, rg, { salas: 3, run: async (m) => { ng++; DG.placeRoom(m, { forma: "cuadrada", ancho: 2, salidas: 1 }); if (ng === 1) DG.placeSecret(m); return { lineas: [] }; } });
        const rg1 = DG.find(dg2, rg.id), gs = rg1.gen.grupos;
        equal([gs.length, gs.map((g) => !!g.secreta), rg1.puertas.filter((q) => q.secreta).map((q) => q.g)], [2, [false, true], [2]], "when generating, the room behind the secret passage comes up right away and its door is left secret");
        const vs0 = DG.view(dg2, rg1).salidas.filter((x) => x.secreta).length;
        DG.reveal(dg2, rg1, 1);
        const vs1 = DG.view(dg2, rg1).salidas.filter((x) => x.secreta).length;
        equal([vs0, vs1, DG.view(dg2, rg1).puertas.some((q) => q.secreta)], [0, 1, false], "the secret exit appears on exploring the room that has it; its door, on exploring what is behind");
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
        equal([DG.find(pd.datos, m1.id).elementos.length === n1, DG.find(pd.datos, m2.id).elementos.length > n2], [true, true], "two dungeons with the same name: the roll launched from the sheet of one goes to its plan, not to that of the other");
        equal([pd.find("lugares", "Mina") === l2, pd.last("lugares") === l2], [true, true], "with two that have the same name, naming it is talking about the last one mentioned");
        pd.mention("lugares", "mina");
        equal(pd.last("lugares") === l2, true, "naming it once more by its name (without saying which) stays on the same one");
        pd.mention("lugares", "Otra cosa");
        equal([pd.datos.ultimosId.lugares, pd.find("lugares", "Mina") === l1], [undefined, true], "on mentioning another name, which one it was is forgotten: without knowing it, the first one with that name counts");
      }
      // The look of the plan (requested by the player, 2026-12-10): the pack says which drawing style goes with each type.
      const est = Object.values(cx.estado.listas).map((l) => l.mapa && l.mapa.mazmorra && l.mapa.mazmorra.estilos).find(Boolean) || {};
      equal([est.campo, est.defecto, (est.valores || {}).cueva, (est.valores || {}).mina, (est.valores || {}).cripta], ["mz_tipo", "piedra", "cueva", "cueva", undefined], "style of the plan: Cave and Mine with a hatched edge; the rest, stone walls");
    }

    section("Dungeon");
    const m2 = new N.Engine(c, p, fakeUi([]));
    // Cave (d6: 1), network of caverns (d20: 12 → 2d4+4 = 10), the entrance leads to a cavern (d10: 8): cavern 1d6+1 (d20: 6; 1d6: 4), 3 exits, contents: a danger (d100: 70), two words from Dungeons (1, 2).
    sequence([1, 12, 2, 4, 8, 6, 4, 3, 70, 1, 2]);
    r = await m2.execute("mz_nueva", {});
    equal([p.value("mz_salas"), p.value("mz_vistas")], [10, 1], "network of caverns: 2d4+4 = 10 rooms; entering the first one counts it");
    equal(r.lineas.map((l) => l.texto).slice(0, 2), ["Tipo de mazmorra · d6: 1 → Cueva", "Tamaño de la mazmorra (Cueva) · d20: 12 → Red de cavernas (de 6 a 12 salas)"], "new dungeon: first the type and then the size, which depends on the type");
    equal(r.lineas.map((l) => l.texto).find((t) => t.startsWith("Cantidad de salas")), "Cantidad de salas · 2d4+4: 6 + 4 → 10 salas", "new dungeon: the rolls say how many rooms came up");
    const narratedText = (res) => res.lineas.filter((l) => l.tipo === "narrado").map((l) => l.texto);
    equal(narratedText(r), ["Cueva, red de cavernas (de 6 a 12 salas).", "La boca se abre directo a una caverna.", "Caverna irregular, de 15 m de ancho, más o menos; tiene 3 salidas.", "Contenido de la sala: Hongos o musgo que brillan.", "Cómo es: Antiguo / Acogedor."], "new dungeon: everything important (entrance, shape, measurements and contents of the first room) is in the text");
    equal(r.sugerencias.map((s) => s.lista + ": " + s.nombre), ["lugares: Cueva"], "the dungeon is suggested as a place");
    equal([r.sugerencias[0].campos.tipo, r.sugerencias[0].campos.mz_tipo], ["mazmorra", "cueva"], "the dungeon is suggested with Type of place «Mazmorra» and its Type of dungeon");
    equal(r.lineas.filter((l) => l.tipo !== "narrado").map((l) => l.texto.split(" · ")[0]).slice(-5), ["Entrada de la mazmorra (Cueva)", "Sala (Cueva)", "Medida de la sala (× 3 m)", "Salidas de la sala", "Contenido de la sala (Cueva)", "Palabras: Aspecto", "Palabras: Ánimo"].slice(-5), "the entrance passes the type to what it chains: the room and its contents come from the cave column");
    {
      // What came up when each thing was drawn is kept in it (requested by the player, 2026-12-12): the entrance in the plan and the contents in the room.
      const dgN = N.dungeon.current(p.datos);
      equal([dgN.notas, dgN.elementos[0].notas], [["La boca se abre directo a una caverna."], ["Contenido de la sala: Hongos o musgo que brillan.", "Cómo es: Antiguo / Acogedor."]], "the plan keeps what belongs to the entrance, and the room its own (contents and detail), without mixing the room's description with the entrance");
    }
    r = await ev("mz_sala", {}, [1, 2, 3, 4, 61, 1, 2]);
    const cont5 = "Un salón con restos de muebles.";
    equal(r.lineas.map((l) => l.texto), ["Sala (Fortaleza en ruinas) · d20: 1 → Salón rectangular: (1d6 + 2) × (1d8 + 2) cuadrados de 3 m; salidas: 1d6", "Medida de la sala (× 3 m) · 1d6: 2", "Otra medida de la sala (× 3 m) · 1d8: 3", "Salidas de la sala · 1d6: 4",
      "Salón rectangular, de 12 m por 15 m; tiene 4 salidas.", "Contenido de la sala (Fortaleza en ruinas) · d100: 61 → " + cont5, "Contenido de la sala: " + cont5, "Palabras: Aspecto · d40: 1 → Antiguo", "Palabras: Ánimo · d40: 2 → Acogedor", "Cómo es: Antiguo / Acogedor."], "room of a dungeon not written down (without a type): shape, measurements, exits and contents (a feature, with two words for what it is like), and the phrases that tell it");
    r = await ev("mz_sala", {}, [4, 3, 3, 5, 1, 2]);
    equal(narratedText(r)[0], "Sala cuadrada, de 15 m de lado; tiene 3 salidas.", "square room: (1d6+2) × 3 m on each side");
    r = await ev("mz_sala", {}, [16, 2, 1, 1]);
    equal(narratedText(r)[0], "Sala de guardia octogonal, de 9 m de lado a lado; tiene 1 salida.", "octagon: 1d4 − 1 exits, minimum 1");
    {
      // «Contents of the room» redone (2026-12-15): in each type, half nothing (a phrase of its own), 6 features of its own, what is common and the passage.
      const tc = c.tablas.xp_mz_sala_contenido, types = Object.keys(tc.celdas);
      const features = types.map((k) => tc.celdas[k].entradas.filter((e) => (e.luego || []).some((l) => l.llamar === "xp_pal_como")).length);
      const nothing = types.map((k) => tc.celdas[k].entradas[0].rango + " " + /sin nada que destaque\.$/.test(tc.celdas[k].entradas[0].texto));
      const passage = types.map((k) => !!tc.celdas[k].entradas[tc.celdas[k].entradas.length - 1].datos.secreta);
      equal([types.length, features, nothing.every((x) => x === "1-50 true"), passage.every(Boolean), new Set(types.map((k) => tc.celdas[k].entradas[1].texto)).size],
        [6, [6, 6, 6, 6, 6, 6], true, true, 6], "Contents of the room: each type with its «nothing» (1-50), six features of its own with what they are like, and the hidden passage");
    }
    r = await ev("mz_sala", {}, [4, 1, 1, 1]);
    equal(narratedText(r), ["Sala cuadrada, de 9 m de lado; tiene 1 salida.", "Contenido de la sala: Muros de piedra y restos de su antiguo uso, sin nada que destaque."], "square room of 1d6+2, empty (the phrase of «nothing» belongs to the type)");
    const offr = (res) => (res.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad);
    equal([offr(r), r.lineas.some((l) => /^Oráculo/.test(l.texto)), /mazmorra está habitada/.test(r.ofertas[0].aviso)], [["mz_pasa_algo:improbable"], false, true],
      "on entering a room «Does anything happen?» is not rolled: it is offered below, with the room's suggested likelihood (Unlikely) and the notice of what can change it");
    p.datos.opciones.mz_prob_sala = "probable";
    r = await ev("mz_sala", {}, [4, 1, 1, 1]);
    equal(offr(r), ["mz_pasa_algo:probable"], "the room's suggested likelihood comes from Options");
    delete p.datos.opciones.mz_prob_sala;
    // The type of the dungeon comes from its sheet: a dungeon written down as a crypt rolls on the crypt column.
    {
      const before = (p.datos.ultimos || {}).lugares, stz = N.dungeon.state(p.datos), mapBefore = stz.actual;
      const cr = p.add("lugares", { nombre: "Cripta del Eco", campos: { tipo: "mazmorra", mz_tipo: "cripta" } });
      p.mention("lugares", "Cripta del Eco");
      N.dungeon.createNew(p.datos, "Cripta del Eco", cr.id).datos = { salas: 10 };
      r = await ev("mz_sala", {}, [18, 1, 2, 56, 1, 2]);
      equal([r.lineas[0].texto.split(" · ")[0], narratedText(r)], ["Sala (Cripta)", ["Celda cuadrada, de 6 m de lado; tiene 2 salidas.", "Contenido de la sala: Un sarcófago o una tumba principal.", "Cómo es: Antiguo / Acogedor."]], "a dungeon with Type of dungeon on its sheet uses the tables of that type (room and feature of the crypt)");
      r = await ev("mz_pasillo", {}, [1, 1, 1, 4, 18, 1, 2, 1]);
      equal([r.lineas[0].texto.split(" · ")[0], narratedText(r)[0]], ["Pasillo (Cripta)", "A 6 m, una puerta de piedra."], "the corridor too: in a crypt there are many doors");
      equal([narratedText(r).slice(2, 4), (r.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad)], [["Una cámara.", "Celda cuadrada, de 6 m de lado; tiene 2 salidas."], ["mz_pasa_algo:improbable"]], "a corridor that leads to a room: «Does anything happen?» is offered only once, with the room's likelihood");
      p.drop("lugares", cr.id);
      stz.mapas = stz.mapas.filter((m) => m.nombre !== "Cripta del Eco"); stz.actual = mapBefore; if (p.datos.ultimos) p.datos.ultimos.lugares = before;
    }
    p.setValue("mz_salas", 2, c.estado.valores.mz_salas); p.setValue("mz_vistas", 2, c.estado.valores.mz_vistas);
    r = await ev("mz_sala", {}, [4, 1, 1, 1]);
    equal([r.lineas[0].tipo, r.lineas[0].texto.startsWith("Con esta sala pasás el total de la mazmorra")], ["ayuda", true], "on going past the total number of rooms it warns that the remaining exits are taken as closed");
    // As long as there are rooms left, a room or a corridor that would close the last unexplored exit is rolled again.
    {
      const stz = N.dungeon.state(p.datos), mapBefore = stz.actual;
      const newPlan = (rooms, seenOnes) => { N.dungeon.createNew(p.datos, "Prueba de salidas").datos = { salas: rooms, vistas: seenOnes }; };
      newPlan(10, 0);
      r = await ev("mz_sala", {}, [1, 2, 3, 1, 4, 5, 1, 2]);
      equal(r.lineas.find((l) => l.texto.startsWith("Salidas de la sala")).texto, "Salidas de la sala · 1d6: 1 [se vuelve a tirar: quedan 9 salas por ver y no hay otra salida sin explorar] → 4", "room without new exits when there is no other exit and rooms are left: it is rolled again");
      equal(narratedText(r)[0], "Salón rectangular, de 12 m por 15 m; tiene 4 salidas.", "the room uses the exits of the new roll");
      r = await ev("mz_sala", {}, [1, 2, 3, 1, 5, 1, 2]);
      equal(r.lineas.find((l) => l.texto.startsWith("Salidas de la sala")).texto, "Salidas de la sala · 1d6: 1", "if other unexplored exits are left, a room without new exits is valid");
      newPlan(10, 2);
      r = await ev("mz_pasillo", {}, [9, 7, 1, 1]);
      equal((r.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad), ["mz_pasa_algo:muy_improbable"], "on going along a corridor «Does anything happen?» is offered, with the corridor's likelihood (Very unlikely, lower than the room's)");
      const lp = r.lineas[0].texto;
      equal([lp.startsWith("Pasillo (Fortaleza en ruinas) · d20: 9 [Un derrumbe corta el pasillo: no hay salida."), lp.includes("se vuelve a tirar: quedan 8 salas por ver y no hay otra salida sin explorar] → 7 → El pasillo dobla a la izquierda."), narratedText(r)[0]], [true, true, "El pasillo dobla a la izquierda."], "dead-end corridor when there is no other exit and rooms are left: it is rolled again");
      newPlan(2, 2);
      r = await ev("mz_pasillo", {}, [9, 1, 1]);
      equal(narratedText(r)[0], "Un derrumbe corta el pasillo: no hay salida.", "with all the rooms seen, the dead-end corridor stays");
      stz.mapas = stz.mapas.filter((m) => m.nombre !== "Prueba de salidas"); stz.actual = mapBefore;
    }
    p.setValue("mz_salas", 99, c.estado.valores.mz_salas);   // it must not reach the limit in what follows
    r = await ev("mz_pasillo", {}, [1, 2, 89, 100, 7, 8]);
    equal(r.lineas.map((l) => l.texto), ["Pasillo (Fortaleza en ruinas) · d20: 1 → El pasillo sigue recto 1d4 × 3 m.", "Medida del pasillo (× 3 m) · 1d4: 2", "El pasillo sigue recto 6 m.", "Contenido de la sala (Fortaleza en ruinas) · d100: 89 y 100, el menor: 89 → Hay una trampa.", "Contenido del pasillo: Hay una trampa.", "Trampas · d100: 7 → Rodillo", "Trampas · d100: 8 → Rampa", "Trampa: Rodillo / Rampa."], "corridor: rolled measurement, contents (that of the room, the lower of two rolls: the line shows both) and what it chains (a trap) are in the text");
    {
      const dgP = N.dungeon.current(p.datos);
      equal(dgP.elementos[dgP.elementos.length - 1].notas, ["Contenido del pasillo: Hay una trampa.", "Trampa: Rodillo / Rampa."], "the corridor keeps its contents and what it chains");
    }
    r = await ev("mz_pasillo", { mz_tipo: "mina" }, [18, 1, 1, 1]);
    equal(narratedText(r)[0], "La galería se angosta a 1,5 m de ancho.", "corridor that narrows: minimum 1.5 m");
    equal(r.lineas.some((l) => l.texto === "Medida del pasillo (× 0,5 m) · 1d3: 1"), true, "the narrow corridor is measured in half meters");
    for (const [n, m] of [[2, "2"], [3, "2,5"]]) { r = await ev("mz_pasillo", { mz_tipo: "mina" }, [18, n, 1, 1]); equal(narratedText(r)[0], "La galería se angosta a " + m + " m de ancho.", "corridor that narrows with " + n + ": " + m + " m, less than an ordinary one (3 m)"); }
    r = await ev("mz_pasillo", {}, [18, 1, 1, 1]);
    equal(narratedText(r)[0], "El pasillo se ensancha a 6 m de ancho.", "corridor that widens: 1d3+1 squares, always wider than an ordinary one");
    r = await ev("mz_pasillo", {}, [7, 1, 1]);
    equal([narratedText(r)[0], narratedText(r)[1].startsWith("Contenido del pasillo: ")], ["El pasillo dobla a la izquierda.", true], "corridor without a measurement: the text uses that of the table");
    r = await ev("mz_pasillo", {}, [16, 1, 1, 17, 1, 2, 61, 1, 2]);
    equal(r.lineas.map((l) => l.tipo === "narrado" ? "(frase)" : l.texto.split(" · ")[0]), ["Pasillo (Fortaleza en ruinas)", "(frase)", "Contenido de la sala (Fortaleza en ruinas)", "(frase)", "Sala (Fortaleza en ruinas)", "Medida de la sala (× 3 m)", "Salidas de la sala", "(frase)", "Contenido de la sala (Fortaleza en ruinas)", "(frase)", "Palabras: Aspecto", "Palabras: Ánimo", "(frase)"], "a corridor that ends in a room: it tells the corridor and its contents, and then rolls the room (since 2026-12-15; before, the corridor's contents went at the end)");
    {
      // The hidden passage of a corridor that leads to a room is left in the corridor (before, it was drawn in the room, because the
      // contents of the corridor were rolled after it).
      const stz2 = N.dungeon.state(p.datos), before2 = stz2.actual;
      N.dungeon.createNew(p.datos, "Prueba de pasaje en pasillo").datos = { salas: 10 };
      r = await ev("mz_pasillo", {}, [16, 97, 100, 17, 1, 2, 1, 1, 1]);
      const mq = N.dungeon.current(p.datos), pas = mq.elementos.find((e) => e.tipo === "pasillo"), wayOut = mq.elementos.find((e) => e.tipo === "sala");
      const sec = mq.salidas.filter((x) => x.secreta);
      equal([narratedText(r)[1], !!pas, !!wayOut, sec.length, sec.length ? sec[0].de === pas.id : null], ["Contenido del pasillo: Una pared suena hueca: hay un pasaje escondido.", true, true, 1, true],
        "a corridor that leads to a room: if its contents are a hidden passage, the secret exit is left in the corridor, not in the room");
      stz2.mapas = stz2.mapas.filter((m) => m.nombre !== "Prueba de pasaje en pasillo"); stz2.actual = before2;
    }
    r = await ev("xp_mz_tras_puerta", {}, [1, 7, 1, 1]);
    equal(r.lineas.map((l) => l.texto.split(" · ")[0]).slice(0, 2), ["Qué hay tras una puerta (Fortaleza en ruinas)", "Un pasillo."], "door (there is no door table): straight to what is on the other side");
    // What is on the other side of stairs goes on the plan of that level, not behind another door of the plan above.
    {
      const stz = N.dungeon.state(p.datos), mapBefore = stz.actual;
      const above = Object.assign(N.dungeon.createNew(p.datos, "Prueba de niveles"), { datos: { salas: 10 } });
      N.dungeon.placeRoom(above, { forma: "cuadrada", ancho: 2, salidas: 3 });
      const exitsAbove = above.salidas.length;
      // Stairs given by a roll are only shown (they say whether they go up or down); they are crossed with the next roll (requested by the player, 2026-12-10).
      r = await ev("mz_tras_puerta", {}, [5]);
      equal([N.dungeon.current(p.datos).nombre, above.elementos.map((e) => e.tipo), above.elementos[1].sentido, (r.botones || []).length], ["Prueba de niveles", ["sala", "escalera"], "baja", 0], "behind a door → stairs that go down: they are drawn with their direction and the level does not change on its own");
      r = await ev("mz_tras_puerta", {}, [1, 7, 1, 1]);
      const below = N.dungeon.current(p.datos);
      equal([below.nombre, below.elementos.map((e) => e.tipo), above.elementos.map((e) => e.tipo), above.salidas.length], ["Prueba de niveles · nivel −1", ["escalera", "pasillo"], ["sala", "escalera"], exitsAbove - 1], "the next roll crosses the stairs: the corridor goes on the plan of level −1, right against the stairs (and does not draw another door)");
      equal(r.lineas.some((l) => l.texto === "Plano: lo que sigue se dibuja en «Prueba de niveles · nivel −1» (plano nuevo)."), true, "the text says which plan it goes on on");
      // Door on the wall of the corridor: what is behind goes out from that wall.
      const lat = Object.assign(N.dungeon.createNew(p.datos, "Prueba de niveles lateral"), { datos: { salas: 10 } });
      r = await ev("mz_pasillo", {}, [6, 1, 1, 7, 17, 1, 2, 5, 1, 2]);
      const room = lat.elementos.find((e) => e.tipo === "sala");
      equal([lat.elementos[0].tipo, room && room.d, lat.puertas.some((q) => q.x === -1 && q.y === 0 && q.d === 1), lat.salidas.some((q) => q.x === 0 && q.y === 1 && q.d === 2)], ["pasillo", 3, true, true], "door on the right wall of the corridor: it is marked and the room behind goes out from that side (what is ahead stays pending)");
      stz.mapas = stz.mapas.filter((m) => !m.nombre.startsWith("Prueba de niveles")); stz.actual = mapBefore;
    }
    // Stairs the player found (2026-12-09): they go up or down according to the phrase; if it does not say, it asks. They change one level and then comes what is behind a door.
    {
      const stz = N.dungeon.state(p.datos), mapBefore = stz.actual;
      N.dungeon.createNew(p.datos, "Prueba de escaleras").datos = { salas: 10 };
      r = await ev("mz_escaleras", { texto: "Subo por las escaleras" }, [1, 7, 1, 1]);
      equal([N.dungeon.current(p.datos).nombre, narratedText(r).slice(0, 2)], ["Prueba de escaleras · nivel +1", ["Subís un nivel.", "Un pasillo."]], "«subo las escaleras»: one level up and what there is on arriving");
      let quest = "";
      r = await ev("mz_escaleras", {}, [1, 7, 1, 1], { question: async (q) => { quest = q.texto; return "baja"; } });
      equal([quest, N.dungeon.current(p.datos).nombre, narratedText(r)[0]], ["¿Subís o bajás?", "Prueba de escaleras", "Bajás un nivel."], "stairs without saying which way: it asks, and on going down it returns to the entrance level");
      stz.mapas = stz.mapas.filter((m) => !m.nombre.startsWith("Prueba de escaleras")); stz.actual = mapBefore;
    }
    r = await ev("mz_evento", {}, [30]);
    equal(/^Oráculo de sí\/no \(Probable/.test(r.lineas[0].texto), true, "Does anything happen? in the dungeon: question to the oracle with Likely by default");
    {
      const maps = N.dungeon.state(p.datos).mapas, m0 = maps[0];
      equal([maps.length >= 1, m0.nombre, m0.elementos.some((e) => e.tipo === "sala"), m0.elementos.some((e) => e.tipo === "pasillo")], [true, "Cueva", true, true], "the dungeon rolls draw the map (it is opened with «New dungeon», with its room and its corridor)");
    }

    section("Traveling hex by hex and dungeons on exploring");
    const narr2 = (res) => res.lineas.filter((l) => l.tipo === "narrado").map((l) => l.texto);
    const ofv = (res) => (res.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad);
    r = await ev("vj_entrar", { lugar: "Bosque Negro", explorar: "no" }, [50]);
    equal([narr2(r), r.lineas.some((l) => /^Oráculo/.test(l.texto)), r.lineas.some((l) => /^Terreno de la casilla/.test(l.texto)), ofv(r), /zona es peligrosa/.test(r.ofertas[0].aviso)],
      [["Entrás en Bosque Negro: cruzar esta casilla lleva unas 12 horas (terreno muy difícil)."], false, false, ["vj_pasa_algo:muy_improbable"], true], "entering without exploring: time according to the terrain (swamp = 12 h); «Does anything happen?» is not rolled: it is offered with the suggested likelihood (Very unlikely by default) and its notice");
    r = await ev("vj_entrar", { lugar: "Bosque Negro" }, [1]);
    const iTer = r.lineas.findIndex((l) => l.texto === "Terreno de la casilla (Pantano) · d100: 1 → Agua hasta los tobillos, niebla baja e insectos");
    equal([iTer >= 0, ofv(r)], [true, ["vj_pasa_algo:muy_improbable"]], "entering the hex also explores its terrain, and leaves «Does anything happen?» to choose and roll");
    r = await ev("vj_entrar", { terreno: "pradera", explorar: "no" }, [50]);
    equal(narr2(r)[0], "Cruzar esta casilla lleva unas 3 horas (terreno fácil).", "grassland = 3 hours");
    r = await ev("vj_entrar", { terreno: "mar", explorar: "no" }, [50]);
    equal(ofv(r), ["vj_pasa_algo:casi_imposible"], "entering a sea hex: «Does anything happen?» offered with the likelihood of the sea (Almost impossible by default)");
    equal(narr2(r)[0], "Cruzar esta casilla lleva unas 3 horas (en barco).", "sea = 3 hours (by boat)");
    r = await ev("exp_terreno", { terreno: "mar" }, [1]);
    equal([r.lineas.some((l) => l.texto === "Explorar el mar · d100: 1 → Mar abierto, nada a la vista"), narr2(r).includes("Navegás por el mar: mar abierto, nada a la vista.")], [true, true], "exploring at sea uses its own table («Explore the sea»)");
    r = await ev("exp_terreno", { terreno: "mar" }, [90]);
    equal(narr2(r).includes("Navegás por el mar: mar abierto, nada a la vista."), true, "exploring the sea: up to 90 there is nothing");
    r = await ev("exp_terreno", { terreno: "mar" }, [95]);
    equal(narr2(r).includes("Navegás por el mar: restos de un naufragio (flotando o encallados)."), true, "exploring the sea: a find (shipwreck)");
    r = await ev("vj_entrar", { terreno: "montanas", explorar: "no" }, [50]);
    equal(ofv(r), ["vj_pasa_algo:casi_imposible"], "entering a mountain hex: «Does anything happen?» offered with the likelihood of mountains (Almost impossible by default)");
    r = await ev("vj_evento", {}, [92, 1, 1]);
    equal([narr2(r).includes("¿Pasa algo? Sí."), r.lineas.some((l) => /^Palabras: Aspecto/.test(l.texto)), r.lineas.some((l) => /^Tipo de evento/.test(l.texto))], [true, true, false], "if the oracle says yes, «something happens» gives only a description (without Type of event)");
    p.datos.opciones.vj_prob_evento = "50_50";
    r = await ev("vj_evento", {}, [30]);
    equal(/^Oráculo de sí\/no \(50\/50/.test(r.lineas[0].texto), true, "the likelihood of the event comes from Options");
    delete p.datos.opciones.vj_prob_evento;
    r = await ev("vj_evento", { probabilidad: "probable" }, [20]);
    equal(/^Oráculo de sí\/no \(Probable/.test(r.lineas[0].texto), true, "waiting a few hours: the likelihood chosen in the tag rules");
    // Turned off (as they come by default): that result is rolled again and does not appear.
    p.datos.opciones.xp_interes = false; p.datos.opciones.xp_guaridas = false;
    r = await ev("exp_terreno", { terreno: "artico" }, [97, 10]);
    equal([r.lineas[0].texto, r.sugerencias.length], ["Terreno de la casilla (Ártico) · d100: 97 [Algo que no es nieve ni hielo: un lugar de interés, se vuelve a tirar] → 10 → Blanco parejo: nieve dura, viento y ninguna huella", 0], "place of interest turned off: it is rolled again");
    r = await ev("exp_terreno", { terreno: "desierto" }, [100, 10]);
    equal([r.lineas[0].texto, r.sugerencias.length], ["Terreno de la casilla (Desierto) · d100: 100 [Un agujero con rastros frescos: una guarida, se vuelve a tirar] → 10 → Calor, horizonte y suelo seco", 0], "lair turned off: it is rolled again");
    p.datos.opciones.xp_interes = true; p.datos.opciones.xp_guaridas = true;
    // An unmarked settlement is always a small village, and «Write down» completes the hex where you are (it does not create another place).
    const CA = p.add("lugares", { nombre: "Costa", campos: { codigo: "0001", terreno: "artico", principal: "artico" } });
    p.mention("lugares", "0001");
    const beforePlaces = p.list("lugares").length;
    r = await ev("exp_terreno", { terreno: "artico" }, [94, 10, 5, 77, 15, 66, 22, 91, 35, 48, 12]);
    equal([r.lineas.some((l) => l.tipo === "narrado" && l.texto === "Avanzás por terreno de ártico y te encontrás con una pequeña aldea."), r.sugerencias.length, r.sugerencias[0].id === CA.id, r.sugerencias[0].campos, /^[A-Z][a-z]+$/.test(r.sugerencias[0].nombre), p.list("lugares").length],
      [true, 1, true, { principal: "asentamiento", tamano: "aldea", terreno: "artico" }, true, beforePlaces], "unmarked settlement: «una pequeña aldea», with a suggested name, about the hex where you are");
    equal(r.sugerencias[0].pregunta, "¿Encontrás algo en el camino? Sí: la aldea de " + r.sugerencias[0].nombre + ". ¿Querés anotarla en la casilla 0001?", "the proposal of the village says its name and the hex");
    p.drop("lugares", CA.id);
    r = await ev("exp_terreno", { terreno: "artico" }, [94, 10, 5, 77, 15, 66, 22, 91, 35, 48, 12]);
    equal([r.sugerencias.length, r.sugerencias[0].id, r.sugerencias[0].campos.tamano], [1, undefined, "aldea"], "settlement without a hex: a new place is suggested, of village size");
    // A hex that already has a feature: entering does not roll again; «Explore» warns before replacing it, and the new feature completes the hex.
    const CB = p.add("lugares", { nombre: "Lago Azul", campos: { codigo: "0002", terreno: "artico", principal: "lago", detalle: "Lago chico" } });
    p.mention("lugares", "0002");
    r = await ev("vj_entrar", { explorar: "si" }, [50, 50, 50, 50, 50, 50, 50, 50]);
    equal([r.lineas.some((l) => /^Terreno de la casilla/.test(l.texto)), r.lineas.some((l) => /ya tiene su rasgo/.test(l.texto))], [false, true], "entering a hex with a feature: it does not explore again and says so");
    let questionNotice = "";
    r = await ev("exp_terreno", {}, [78, 10, 10, 10, 10], { question: async (q) => { questionNotice = q.texto; return "si"; } });
    equal(/ya tiene un rasgo: Lago Azul/.test(questionNotice), true, "Explore in a hex with a feature: it warns that the result would replace what is there");
    equal([r.sugerencias.length, r.sugerencias[0].id === CB.id, r.sugerencias[0].campos.principal, r.sugerencias[0].vaciar, r.sugerencias[0].nombre], [1, true, "barranco", ["detalle"], "Quebrada de hielo"], "Explore in a hex with a feature: if you go on, the new feature is proposed about the same hex");
    equal([r.sugerencias[0].pregunta, /no existe en el mundo/.test(r.sugerencias[0].aviso)], ["¿Encontrás algo en el camino? Sí: quebrada de hielo. ¿Querés anotarlo en la casilla 0002?", true], "the proposal of the feature says which one and in which hex (question of the pack), and explains that it does not exist unless it is written down");
    p.drop("lugares", CB.id);
    // A feature that is also a terrain (hills found on the coast) has main = terrain: the note it left when written down tells it apart.
    const CC = p.add("lugares", { nombre: "Colinas", notas: "Colinas (con un mirador)", campos: { codigo: "0003", terreno: "colinas", principal: "colinas" } });
    p.mention("lugares", "0003");
    questionNotice = "";
    await ev("exp_terreno", {}, [55, 10, 10, 10, 10], { question: async (q) => { questionNotice = q.texto; return "si"; } });
    equal(/ya tiene un rasgo: Colinas/.test(questionNotice), true, "hills found (main = terrain, with a note): they also count as a feature and Explore warns");
    p.drop("lugares", CC.id);
    p.mention("lugares", "0001");
    {
      // Exploring no longer asks you whether what was found is a dungeon (dungeons come from the map or from «New dungeon»).
      let didAsk = false;
      r = await ev("exp_terreno", { terreno: "desierto" }, [100], { question: async () => { didAsk = true; return "si"; } });
      equal([didAsk, r.sugerencias.map((s) => s.nombre), narr2(r).some((t) => /mazmorra/i.test(t))], [false, ["Guarida"], false], "a lair does not ask whether it is a dungeon: it is suggested as a place");
      r = await ev("exp_terreno", { terreno: "bosque" }, [58, 3, 5], { question: async () => { didAsk = true; return "si"; } });
      equal(didAsk, false, "a clearing asks nothing either");
    }
    equal(c.avisos.filter((a) => /descubrir|acción al llegar/.test(a)), [], "the map (discovering and actions on arriving) gives no notices");

    section("Exploration: interpreter");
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
    equal(badInteriors, [], cases.length + " phrases are understood as they should be");
    const tt = (text) => { const it = N.interpreter.interpret(text, c, p); return it.intencion + ":" + (it.parametros.tabla || ""); };
    {
      const it = N.interpreter.interpret("tirá en nombre de taberna", c, p);
      equal([it.intencion + ":" + it.parametros.tabla, c.tablas.xp_taberna_primera.procedimiento], ["tabla:xp_taberna_primera", "exp_taberna_nombre"], "«nombre de taberna» by name gives the table of our own, which builds the full name");
    }

    section("Create an NPC with gender and age (NPC pack)");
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
        [true, "Aur", "pnjs", 1], "Create an NPC: gender and age before the rest, a single NPC proposed, with a suggested name");
    }

    section("Basic: conflicts (Win and Lose bars, exchanges with the oracle and turns)");
    const turn = (total, bias) => { sequence(dice(total)); return mcv.rollTable("bas_conflicto_giro", { sesgo: String(bias) }).entrada.id; };
    const GROUND_ES = [[2, "desastre"], [5, "desastre"], [6, "refuerzos"], [7, "refuerzos"], [8, "entorno_contra"], [9, "entorno_contra"], [10, "sin_algo"], [11, "sin_algo"], [12, "cambia"], [13, "tercero"],
      [14, "pausa"], [15, "algo_util"], [16, "algo_util"], [17, "entorno_favor"], [18, "entorno_favor"], [19, "flaquea"], [20, "flaquea"], [21, "ayuda"], [24, "ayuda"]];
    equal(GROUND_ES.map(([t]) => turn(t, 0)), GROUND_ES.map(([, id]) => id), "turn without a modifier: the edges of each result (2d12, low = bad for you)");
    equal([turn(13, 3), turn(13, -3), turn(2, 6), turn(24, -6)], ["algo_util", "sin_algo", "entorno_contra", "entorno_favor"], "the modifier is added: positive toward the good, negative toward the bad");

    const pcf = testGame(ids);
    const mcf = new N.Engine(c, pcf, fakeUi(["dificil", "dificil"]));
    sequence([]);
    let rf = await mcf.execute("bas_conflicto_nuevo", { texto: "conflicto escapar del puerto", que: "Escapar del puerto" });
    const cf = () => pcf.find("hilos", "Escapar del puerto");
    const bars = (x) => [Number(x.campos.avance), Number(x.campos.contra)];
    equal([cf().campos.subtipo, cf().campos.forma, cf().campos.lado_favor, cf().campos.lado_contra, cf().campos.largo, cf().campos.largo_contra, bars(cf()), cf().campos.mod, pcf.datos.ultimos.hilos, rf.lineas[rf.lineas.length - 1].texto],
      ["conflicto", "enfrentado", "Ganar", "Perder", "3", "2", [0, 0], "0", "Escapar del puerto", "Conflicto «Escapar del puerto» (Difícil): se gana al llenar 3 casilleros de Ganar y se pierde al llenar 2 de Perder."],
      "starting a Hard conflict: a tracker of subtype conflicto with the bars Win (3) and Lose (2) at 0, and it is the last one mentioned");
    // To test several exchanges in a row, it is enlarged by hand (as from the sheet): both bars of 10.
    cf().campos.largo = "10"; cf().campos.largo_contra = "10";
    const buttonsSummary = (r) => r.botones.map((g) => [g.titulo, g.clave, g.botones.map((b) => b.texto + "|" + b.intencion + "|" + b.parametros.conflicto + "|" + b.parametros.probabilidad + "|" + (b.atajo || ""))]);
    const expectedButtons = (name) => [["Intercambio:", "conflicto:" + (name ? pcf.find("hilos", name).id : ""), [
      "Casi imposible|intercambio|" + name + "|casi_imposible|---", "Muy improbable|intercambio|" + name + "|muy_improbable|--", "Improbable|intercambio|" + name + "|improbable|-",
      "50/50|intercambio|" + name + "|50_50|", "Probable|intercambio|" + name + "|probable|+", "Muy probable|intercambio|" + name + "|muy_probable|++", "Casi seguro|intercambio|" + name + "|casi_seguro|+++"]]];
    equal(buttonsSummary(rf), expectedButtons("Escapar del puerto").concat([["", "intercambio-suelto", []], ["", "encuentro", []]]), "«botones» step: on starting, an exchange button for each likelihood of the Basic oracle, with the conflict and a key");
    // 50/50: exceptional yes ≥ 91, yes ≥ 64, yes but ≥ 51, no but ≥ 38, no ≥ 11, exceptional no < 11 (none is doubles).
    const values = [];
    for (const t of [70, 52, 40, 20, 5, 95]) {
      sequence([t]);
      rf = await mcf.execute("bas_intercambio", { conflicto: "Escapar del puerto" });
      values.push(bars(cf()));
    }
    equal(values, [[1, 0], [2, 0], [2, 1], [2, 2], [2, 4], [4, 4]], "yes and yes but fill 1 of Win; no but and no, 1 of Lose; the exceptional ones, 2");
    equal(rf.lineas.some((l) => l.texto === "«Escapar del puerto»: +2 a Ganar. Ganar 4 de 10, Perder 4 de 10."), true, "the exchange says which bar it filled and how the two were left");
    equal(rf.lineas.some((l) => l.texto === "¿Este intercambio te favorece en el conflicto? ¡Sí, y de forma excepcional!"), true, "the exchange's answer goes with its question, so that what the oracle says is understood");
    equal(buttonsSummary(rf), expectedButtons("Escapar del puerto"), "each exchange leaves the buttons again (with the same key: they are only seen in the last one)");
    equal(rf.botones.map((g) => g.con_texto || ""), ["¿Qué intentás? (opcional)"], "«botones» step with `con_texto`: the exchange group carries a box to write what you are trying to do");
    // Doubles (77, yes): Win 5 of 10, Lose 4 of 10 → how it is going 0 (even); by hand +2 → modifier +2; 2d12 = 13 → 15.
    pcf.find("hilos", "Escapar del puerto").campos.mod = "2";
    sequence([77, ...dice(13)]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Escapar del puerto" });
    let latest = rf.lineas[rf.lineas.length - 1].texto;
    equal([bars(cf()), /^Doble en el d100 \(77\): ¡giro!.*Modificador \+2 \(cómo va 0, a mano \+2\)\. Encontrás algo útil/.test(latest)], [[5, 4], true], "doubles on the d100: turn with how it is going + the modifier by hand");
    // 100 (00) is doubles and an exceptional yes: Win 7 of 10, Lose 4 of 10 → how it is going +1; +2 by hand = +3; 2d12 = 24 → 27.
    sequence([100, ...dice(24)]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Escapar del puerto" });
    latest = rf.lineas[rf.lineas.length - 1].texto;
    equal([bars(cf()), /Doble en el d100 \(100\).*Modificador \+3 \(cómo va \+1, a mano \+2\)\. Llega ayuda/.test(latest)], [[7, 4], true], "00 counts as doubles; when you are winning, the turn shifts toward the good");
    cf().campos.largo = "8";
    sequence([70]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Escapar del puerto" });
    equal([bars(cf()), cf().cerrado, rf.lineas[rf.lineas.length - 1].texto], [[8, 4], true, "«Escapar del puerto» se resolvió a tu favor (se llenó Ganar: 8 de 8)."], "when Win fills up the conflict is won and crossed out");
    const gsRes = buttonsSummary(rf).filter((g) => g[1] === "conflicto:" + cf().id);
    equal([gsRes.length > 0, gsRes.every((g) => g[2].length === 0)], [true, true], "a resolved conflict leaves the key without buttons (it turns off the earlier ones)");
    // Without an open conflict: loose exchange (it rolls, says how much it is worth and explains that it neither keeps count nor declares a winner).
    sequence([70]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Escapar del puerto" });
    let txs = rf.lineas.map((l) => l.texto);
    equal([bars(cf()), txs.includes("¿Este intercambio te favorece en el conflicto? Sí."), txs.includes("Intercambio suelto: vale +1."),
      txs.some((t) => /^No hay un conflicto abierto \(«Escapar del puerto» ya se resolvió\): este intercambio no lleva la cuenta del total ni declara si se gana o se pierde/.test(t))],
      [[8, 4], true, true, true], "with a conflict already resolved, the exchange is loose: it does not touch the bars");
    const looseOnes = [["Intercambio suelto:", "intercambio-suelto", expectedButtons("")[0][2]]];
    equal(buttonsSummary(rf), looseOnes, "the loose exchange leaves its likelihood buttons, without a conflict and with a key of its own");
    // Without naming any; 44 (no but, doubles): it is worth −1 and there is a turn without a modifier (2d12 = 13 → «tercero»).
    sequence([44, ...dice(13)]);
    rf = await mcf.execute("bas_intercambio", {});
    txs = rf.lineas.map((l) => l.texto);
    equal([txs.includes("Intercambio suelto: vale -1."), txs.some((t) => /^No hay un conflicto abierto: este intercambio/.test(t)),
      /^Doble en el d100 \(44\): ¡giro!.*Sin modificador .*Entra un tercero/.test(txs[txs.length - 1])],
      [true, true, true], "loose exchange without a name: doubles roll the turn without a modifier");
    // A named thread or clock is not a conflict: the exchange is loose and does not touch it.
    const looseThread = pcf.add("hilos", { nombre: "Encontrar el mapa", campos: { subtipo: "hilo" } });
    sequence([70]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Encontrar el mapa", conflicto_id: looseThread.id });
    equal([Number(looseThread.campos.avance || 0), rf.lineas.some((l) => l.texto === "Intercambio suelto: vale +1.")], [0, true], "an exchange with a named thread is loose: it does not move its bar");

    sequence([]);
    rf = await mcf.execute("bas_conflicto_nuevo", { que: "Huir de los guardias" });
    equal(buttonsSummary(rf).map((g) => [g[1], g[2].length]), [["conflicto:" + pcf.find("hilos", "Huir de los guardias").id, 7], ["intercambio-suelto", 0], ["encuentro", 0]], "starting a conflict turns off the buttons of the loose exchange (and that of the encounter)");
    const cg2 = () => pcf.find("hilos", "Huir de los guardias");
    // Hard (Win 3, Lose 2). Doubles (33, no): Lose 1 of 2 → how it is going −1; without a modifier by hand; 2d12 = 13 → 12.
    sequence([33, ...dice(13)]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Huir de los guardias" });
    latest = rf.lineas[rf.lineas.length - 1].texto;
    equal([bars(cg2()), /Modificador -1 \(cómo va -1, a mano 0\)\./.test(latest)], [[0, 1], true], "when it is going badly, the turn shifts toward the bad");
    sequence([5]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Huir de los guardias" });
    equal([bars(cg2()), cg2().cerrado, /^«Huir de los guardias» se resolvió en tu contra \(se llenó Perder: 2 de 2\)/.test(rf.lineas[rf.lineas.length - 1].texto)], [[0, 2], true, true], "it does not go past the length, and when Lose fills up it is lost");

    // Renaming the conflict in progress (from the panel or the sheet): it is still the last one mentioned, and the buttons (which keep the id) still find it.
    sequence([]);
    await mcf.execute("bas_conflicto_nuevo", { que: "Asalto" });
    const ambush = pcf.find("hilos", "Asalto");
    pcf.edit("hilos", ambush.id, { nombre: "Asalto al fuerte" });
    pcf.edit("pnjs", "no-existe", { nombre: "Otro" });
    equal([pcf.datos.ultimos.hilos, N.interpreter.interpret("intercambio ¿entro? +", c, pcf).parametros.conflicto], ["Asalto al fuerte", "Asalto al fuerte"],
      "after renaming the last one mentioned, it still is with the new name (the written exchange goes to it)");
    sequence([70]);
    rf = await mcf.execute("bas_intercambio", { conflicto: "Asalto", conflicto_id: ambush.id });
    equal([bars(ambush), rf.lineas.some((l) => l.texto === "«Asalto al fuerte»: +1 a Ganar. Ganar 1 de 3, Perder 0 de 3."), rf.lineas.some((l) => /suelto/.test(l.texto)), rf.botones[0].clave, rf.botones[0].botones[0].parametros.conflicto, rf.botones[0].botones[0].refs],
      [[1, 0], true, false, "conflicto:" + ambush.id, "Asalto al fuerte", { conflicto: { lista: "hilos", id: ambush.id } }], "a button with the old name finds the renamed conflict by its id (it does not roll a loose one)");
    // Naming a thread afterwards does not take the conflict's place: a written «intercambio» goes to the last conflict.
    pcf.mention("hilos", "Encontrar el mapa");
    equal(N.interpreter.interpret("intercambio ¿entro? +", c, pcf).parametros.conflicto, "Asalto al fuerte", "the written exchange takes the last conflict even if the last tracker named is a thread");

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
      "closing a conflict: it offers the open ones, crosses out the chosen one, says how it ended and turns off its buttons");
    reciprocal = await mcc.execute("bas_conflicto_cerrar", { conflicto: "Duelo" });
    equal([seenOnes.length, pcc.find("hilos", "Duelo").cerrado, /^Conflicto «Duelo» cerrado sin resolverse: quedó Ganar 1 de 3/.test(reciprocal.lineas[reciprocal.lineas.length - 1].texto)], [1, true, true], "with the conflict named, it closes it without asking");
    reciprocal = await mcc.execute("bas_conflicto_cerrar", {});
    equal([seenOnes.length, reciprocal.lineas.map((l) => l.texto)], [1, ["No hay conflictos abiertos para cerrar."]], "without open conflicts (a thread does not count), it says so and does not ask");

    // Continuing a conflict (button on the sheet): it reopens it with the bars as they were and leaves its buttons.
    const pers = pcc.find("hilos", "Persecución");
    reciprocal = await mcc.execute("bas_conflicto_continuar", { conflicto: "Persecución", conflicto_id: pers.id });
    equal([pers.cerrado, bars(pers), reciprocal.lineas.map((l) => l.texto), reciprocal.botones.map((g) => [g.clave, g.botones.length])],
      [false, [0, 2], ["Conflicto «Persecución» reabierto: Ganar 0 de 4, Perder 2 de 4."], [["conflicto:" + pers.id, 7], ["intercambio-suelto", 0]]],
      "continuing a closed conflict: it reopens it as it was and leaves its exchange buttons");
    reciprocal = await mcc.execute("bas_conflicto_continuar", { conflicto: "Viejo" });
    equal([pcc.find("hilos", "Viejo").cerrado, /^Una de las barras ya está llena/.test(reciprocal.lineas[reciprocal.lineas.length - 1].texto)], [false, true], "continuing one with a full bar warns that the next exchange may resolve it again");
    reciprocal = await mcc.execute("bas_conflicto_continuar", { conflicto: "Persecución", conflicto_id: pers.id });
    equal(reciprocal.lineas[0].texto, "Conflicto «Persecución» en curso: Ganar 0 de 4, Perder 2 de 4.", "continuing an open one only makes it the one in progress");
    // With two conflicts of the same name, the id (passed by the sheet's button) chooses the right one.
    conf("Conflicto", 0, 0, "4", "4");
    conf("Conflicto", 1, 0, "4", "4");
    const [doubleA, doubleB] = pcc.list("hilos").filter((x) => x.nombre === "Conflicto");
    await mcc.execute("bas_conflicto_cerrar", { conflicto: "Conflicto", conflicto_id: doubleB.id });
    equal([doubleA.cerrado, doubleB.cerrado], [false, true], "closing with repeated names closes the one with the id, not the first one");
    sequence([70]);
    await mcc.execute("bas_intercambio", { conflicto: "Conflicto", conflicto_id: doubleA.id });
    equal([bars(doubleA), bars(doubleB)], [[1, 0], [1, 0]], "an exchange with an id goes to that conflict even if there is another one with the same name");

    // Conflict added by hand («Add to Progress trackers»): the list's `al_agregar` runs a procedure
    // that says how it is won and how it is lost and leaves the exchange buttons, like «Start a conflict».
    const aaH = c.estado.listas.hilos.al_agregar;
    const ifAdding = (fields, closed) => !!N.expressions.evaluate(aaH.si, { el: { nombre: "x", cerrado: !!closed, campos: fields } });
    equal([aaH.procedimiento, aaH.como, ifAdding({ subtipo: "conflicto" }), ifAdding({ subtipo: "conflicto" }, true), ifAdding({ subtipo: "hilo" }), ifAdding({ subtipo: "reloj" })],
      ["bas_conflicto_agregado", "conflicto", true, false, false, false], "on adding by hand: it runs only with a conflict that is not crossed out (not with threads or clocks)");
    const byHand = conf("Escape", 0, 0, "4", "3");
    reciprocal = await mcc.execute("bas_conflicto_agregado", { lista: "hilos", id: byHand.id, nombre: "Escape", conflicto: "Escape", conflicto_id: byHand.id });
    equal([reciprocal.lineas.map((l) => l.texto), buttonsSummary(reciprocal).map((g) => [g[0], g[1], g[2].length])],
      [["Conflicto «Escape»: se gana al llenar 4 casilleros de Ganar y se pierde al llenar 3 de Perder."], [["Intercambio:", "conflicto:" + byHand.id, 7], ["", "intercambio-suelto", 0], ["", "encuentro", 0]]],
      "conflict added by hand: it says how it is won and lost and leaves its exchange buttons");
    const byHandAdvanced = conf("Emboscada", 1, 2, "3", "4");
    reciprocal = await mcc.execute("bas_conflicto_agregado", { conflicto: "Emboscada", conflicto_id: byHandAdvanced.id });
    equal(reciprocal.lineas[0].texto, "Conflicto «Emboscada»: se gana al llenar 3 casilleros de Ganar y se pierde al llenar 4 de Perder. Ya va Ganar 1, Perder 2.", "added by hand with boxes already full: it says how it is going");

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
        "scene note: the rolls of that scene that name a conflict or a thread (not the notes, which are already there or do not go)");
      pde.annotateIn("hilos", duel.id, { texto: "Le tiro un golpe → ¡Le acierto!", diario: j1.id, escena: 1, de: "tirada" });
      equal([inScene(1).map((x) => x[0]), pde.sceneAnnotations(1).map((x) => [x.a.texto, x.a.de])], [["Rescatar a Ana"], [["Le tiro un golpe → ¡Le acierto!", "tirada"]]],
        "corrected (on the sheet or in the scene): it appears only once, like what was added to the sheet");
    }

    // The interpreter: «conflicto …» starts one; «intercambio …» goes to the last conflict, with the likelihood of the Basic oracle.
    const icf = (t) => { const it = N.interpreter.interpret(t, c, pcf); return [it.intencion, it.parametros.que || it.parametros.conflicto || "", it.parametros.probabilidad || ""]; };
    equal([icf("conflicto escapar por los techos"), icf("intercambio ¿llego al bote? +"), icf("intercambio !Escapar del puerto ¿lo derribo? --"), icf("¿Llego al bote?")[0]],
      [["conflicto_nuevo", "escapar por los techos", ""], ["intercambio", "Asalto al fuerte", "probable"], ["intercambio", "Escapar del puerto", "muy_improbable"], "pregunta"],
      "the interpreter recognizes starting a conflict and an exchange (and the !conflict named)");
    equal([icf("cerrar conflicto"), icf("cierro el conflicto !Huir de los guardias"), icf("fin del conflicto")],
      [["conflicto_cerrar", "", ""], ["conflicto_cerrar", "Huir de los guardias", ""], ["conflicto_cerrar", "", ""]], "the interpreter recognizes closing a conflict (without a name it asks which one; with !name, that one)");

    section("Variants of our own: encounters (difficulty and dynamics)");
    const dif = (t) => { sequence([t]); return mcv.rollTable("mt_dificultad").entrada.id; };
    const DESP = [[1, "muy_dificil"], [4, "muy_dificil"], [5, "dificil"], [10, "dificil"], [11, "moderado"], [16, "moderado"], [17, "facil"], [20, "facil"]];
    equal(DESP.map(([t]) => dif(t)), DESP.map(([, id]) => id), "difficulty (d20): the edges of each result");
    const din = (t) => { sequence([t]); return mcv.rollTable("mt_dinamica").entrada.id; };
    equal([din(1), din(5), din(13)], ["proteger", "escapar", "terreno"], "dynamics: 13 entries with the same chance");
    // Encounter: d20 = 7 (Hard); 50/50 with 70 (yes, it is not doubles) → dynamics 1 (protecting).
    const pen = testGame(ids);
    const mention = new N.Engine(c, pen, fakeUi(["Emboscada en el puente", "Duelo", "azar"]));
    sequence([7, 70, 1]);
    let ren = await mention.execute("mt_encuentro", { probabilidad: "50_50" });
    equal([ren.lineas.filter((l) => l.tipo !== "mecanico").map((l) => l.texto), ren.botones.map((g) => [g.clave, g.botones.map((b) => b.texto + "|" + b.intencion + "|" + b.parametros.dificultad)])],
      [["Encuentro difícil.", "¿Hay algo más en este encuentro?", "Sí.", "Hay algo más: Proteger o escoltar algo o a alguien."], [["encuentro", ["Iniciar conflicto (Difícil)|conflicto_nuevo|dificil"]]]],
      "encounter: difficulty, question to the oracle, the answer as is and, with a yes, the dynamics; it leaves the button to start a conflict with that difficulty");
    sequence([20, 20]);
    ren = await mention.execute("mt_encuentro", { probabilidad: "50_50" });
    equal(ren.lineas.filter((l) => l.tipo !== "mecanico").map((l) => l.texto), ["Encuentro fácil.", "¿Hay algo más en este encuentro?", "No.", "Nada más: es un encuentro directo."], "encounter: with a no, there are no dynamics");
    // The encounter's button: it starts the conflict with that difficulty (it only asks what is at stake) and turns off the button.
    sequence([]);
    ren = await mention.execute("bas_conflicto_nuevo", { dificultad: "dificil", que: "" });
    const dock = pen.find("hilos", "Emboscada en el puente");
    equal([dock.campos.subtipo, dock.campos.largo, dock.campos.largo_contra, ren.lineas[ren.lineas.length - 1].texto, ren.botones.map((g) => [g.clave, g.botones.length]).pop()],
      ["conflicto", "3", "2", "Conflicto «Emboscada en el puente» (Difícil): se gana al llenar 3 casilleros de Ganar y se pierde al llenar 2 de Perder.", ["encuentro", 0]],
      "starting a conflict from the encounter: it uses its difficulty and turns off the encounter's button");
    // Random difficulty on starting a conflict (Basic's table, d6): 6 → Very hard (Win 4, Lose 2).
    sequence([6]);
    ren = await mention.execute("bas_conflicto_nuevo", { que: "" });
    const duel = pen.find("hilos", "Duelo");
    equal([duel.campos.largo, duel.campos.largo_contra, /\(Muy difícil\): se gana al llenar 4 .* 2 de Perder\.$/.test(ren.lineas[ren.lineas.length - 1].texto)], ["4", "2", true], "random difficulty: it rolls the table and uses its lengths");
    // Asymmetric: on Very hard, one «exceptional no» is enough to lose.
    sequence([5]);
    ren = await mention.execute("bas_intercambio", { conflicto: "Duelo" });
    equal([Number(duel.campos.contra), duel.cerrado, /se resolvió en tu contra \(se llenó Perder: 2 de 2\)/.test(ren.lineas[ren.lineas.length - 1].texto)], [2, true, true], "Very hard: one «exceptional no» is enough to lose");
    // The interpreter.
    const ien = (t) => N.interpreter.interpret(t, c, pen).intencion;
    equal([ien("encuentro"), ien("armo un encuentro"), ien("dificultad del encuentro"), ien("dinámica del encuentro"), ien("¿Encuentro mi espada?")],
      ["encuentro", "encuentro", "dificultad", "dinamica", "pregunta"], "the interpreter recognizes encounter, difficulty and dynamics (and «¿Encuentro…?» is still a question)");

    section("What each button rolls («Rolls:» line of the menu)");
    const rollsIt = (id, op) => N.rollsOf(c, id, op).map((x) => x.tipo + ":" + x.id + (x.siempre ? "" : " (a veces)"));
    equal(rollsIt("mt_encuentro"), ["tabla:mt_dificultad", "tabla:oraculo", "tabla:mt_dinamica (a veces)", "procedimiento:bas_chequear_evento"],
      "Encounter: difficulty and oracle always, the dynamics sometimes (inside the «si»), and the procedure it calls, without opening it");
    equal(rollsIt("bas_conflicto_nuevo"), ["tabla:bas_dificultad (a veces)"], "Start conflict: the difficulty only if it is chosen at random");
    equal(rollsIt("mt_dificultad"), ["tabla:mt_dificultad"], "a table alone rolls itself");
    const exEnc = c.opciones.ex_encuentro.valor;
    equal([rollsIt("vj_evento").includes("procedimiento:" + exEnc + " (a veces)"), rollsIt("vj_evento", { ex_encuentro: "no-existe" }).some((t) => t.includes("no-existe"))], [true, false],
      "«{opciones.x}» is resolved with the option of the game (or the factory one); if it does not exist, it is not shown");
    equal(N.rollsOf(c, "mt_encuentro")[0].nombre, "Dificultad de un encuentro", "each chip carries the name of the table");
  }

  async function testBasic() {
    section("Basic pack: events on doubles");
    const c = N.packs.combine(["basico"]);
    equal(c.avisos, [], "no notices");
    const p = testGame(["basico"]);
    const quest = async (rolls, entry) => { sequence(rolls); return (await new N.Engine(c, p, fakeUi([])).execute("bas_pregunta", entry || { probabilidad: "50_50" })).lineas.map((l) => l.texto); };
    const hasEvent = (lines) => lines.some((l) => l.startsWith("¡Evento aleatorio!"));
    // Tables window: the oracle as ranges of the d100 per result (N.cellRanges).
    const orc = c.tablas.oraculo;
    const rgo = (prob) => N.cellRanges(orc, orc.cellsN[prob].valores, {}).map((r) => r.id + " " + r.rangos.map((x) => x.join("-")).join(","));
    equal(rgo("muy_improbable"), ["si_exc 98-100", "si 90-97", "si_pero 86-89", "no_pero 65-85", "no 18-64", "no_exc 1-17"], "ranges of the oracle on Very unlikely (each number goes to a single result)");
    equal(rgo("casi_imposible")[0], "si_exc 100-100", "a single number is also a range");
    equal(N.cellRanges(Object.assign({}, orc, { dado: "d100000" }), orc.cellsN["50_50"].valores, {}), null, "a die that is too large is not gone through");

    let l = await quest([33, 1, 1, 1]);
    equal([l.includes("¡Evento aleatorio! (dobles: 33)"), l.includes("Tipo de evento · d12: 1 → Un obstáculo se interpone")], [true, true], "by default (11 to 55): a 33 triggers an event");
    equal([hasEvent(await quest([66])), hasEvent(await quest([34])), hasEvent(await quest([100]))], [false, false, false], "by default: 66, 34 and 00 trigger nothing");
    p.datos.opciones.bas_dobles = "todos";
    equal([hasEvent(await quest([66, 1, 1, 1])), (await quest([100, 1, 1, 1])).includes("¡Evento aleatorio! (dobles: 00)")], [true, true], "with «todos»: 66 and 00 trigger an event");
    p.datos.opciones.bas_dobles = "ninguno";
    equal(hasEvent(await quest([11])), false, "with «ninguno»: not even 11");
    delete p.datos.opciones.bas_dobles;
    sequence([33]);
    const esc = (await new N.Engine(c, p, fakeUi([])).execute("bas_escena", { expectativa: "llego al puerto" })).lineas.map((x) => x.texto);
    equal(hasEvent(esc), false, "on starting a scene doubles are not looked at");

    section("Basic: dice roll");
    {
      const dice = async (entry, resp, rolls) => { sequence(rolls || []); const ui = fakeUi(resp); ui.preguntas = []; const quest = ui.question; ui.question = (...a) => { ui.preguntas.push(a); return quest(...a); }; const r = await new N.Engine(c, p, ui).execute("bas_dados", entry); return { r, ui }; };
      let d = await dice({ expresion: "Cuántos son?" }, ["2d6"], [3, 4]);
      equal([d.ui.preguntas.length, d.r.lineas.some((x) => /7/.test(x.texto) && /2d6/.test(x.texto))], [1, true],
        "if what it receives is not a roll (e.g. on correcting a question to «Dice roll»), it asks for the dice with the prompt and rolls what is written");
      d = await dice({ expresion: "Cuántos son?" }, ["hola"]);
      equal(d.r.lineas.some((x) => x.texto.startsWith("No entendí esa tirada")), true, "if what is written in the prompt is not a roll either, it says so");
      d = await dice({ expresion: "1d6" }, [], [5]);
      equal(d.ui.preguntas.length, 0, "a valid roll asks nothing");
    }

    section("Basic: progress trackers (advance of the threads and clocks)");
    {
      const pt = testGame(["basico"]);
      const runT = async (id, entry, resp) => new N.Engine(c, pt, fakeUi(resp || [])).execute(id, entry || {});
      const texts = (r) => r.lineas.map((x) => x.texto);
      const h = pt.add("hilos", { nombre: "Escapar del palacio", campos: {} });
      equal(N.bar(c, "hilos", h, "avance"), { valor: 0, max: 10 }, "bar: a thread without data is at 0 of 10 (the default length)");
      let r = await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1 });
      const notesOf = (x) => (x.anotaciones || []).map((a) => a.texto);
      equal([h.campos.avance, texts(r), notesOf(h), r.sugerencias.map((s) => [s.tipo, s.estado, s.lista, s.id, s.texto])],
        [1, ["Hilo · Escapar del palacio: Avance 0 → 1 de 10"], ["«Escapar del palacio» avanza: 1 de 10."], [["nota-en", "anotada", "hilos", h.id, "«Escapar del palacio» avanza: 1 de 10."]]],
        "advancing +1 adds and leaves a note added to the sheet (which is also seen in the journal, already written down)");
      r = await runT("bas_avanzar", { ficha_lista: "hilos", ficha_id: h.id, cuanto: -3, nota: "Nos tendieron una trampa." });
      equal([h.campos.avance, texts(r)[0], notesOf(h)[1]], [0, "Hilo · Escapar del palacio: Avance 1 → 0 de 10", "«Escapar del palacio» retrocede: 0 de 10. Nos tendieron una trampa."],
        "from the sheet, it never goes below 0, and the text written is added to the note");
      r = await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: -1, nota: "Nada." });
      equal([notesOf(h).length, r.sugerencias.length], [2, 0], "if it did not change, it leaves no note");
      // From the − / + of the panel (`al_mover`): it asks what happened, with «No comment» instead of «Skip».
      const questions = [];
      const noteUi = (resp) => ({ question: async (o) => { questions.push(o); return resp; } });
      r = await new N.Engine(c, pt, noteUi("Encontramos la llave.")).execute("bas_avanzar", { lista: "hilos", id: h.id, campo: "avance", cuanto: 1, pedir_nota: true });
      equal([h.campos.avance, notesOf(h)[2], questions[0].libre, questions[0].omitir, questions[0].texto],
        [1, "«Escapar del palacio» avanza: 1 de 10. Encontramos la llave.", true, "Sin comentario", "«Escapar del palacio» avanza. ¿Qué pasó? (Se suma a la nota del avance.)"],
        "with pedir_nota it asks (free, «No comment») and adds the answer to the note");
      await new N.Engine(c, pt, noteUi("")).execute("bas_avanzar", { lista: "hilos", id: h.id, campo: "avance", cuanto: -1, pedir_nota: true });
      equal([h.campos.avance, notesOf(h)[3]], [0, "«Escapar del palacio» retrocede: 0 de 10."], "«No comment»: the note only says how it was left");
      {
        // As in the app: what the engine returns is written down in the journal and the «próximas» notes are linked to that message.
        pt.annotate({ tipo: "jugada", texto: "(las anteriores)" });
        await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1, nota: "Otra vez." });
        const msg = pt.annotate({ tipo: "jugada", texto: "Avance 0 → 1" }), others = h.anotaciones.length, last = h.anotaciones[others - 1];
        equal([last.diario === msg.id, pt.journalNotes(new Set([msg.id])).map((x) => x.a.texto)], [true, ["«Escapar del palacio» avanza: 1 de 10. Otra vez."]],
          "the note of the advance is linked to its journal message");
        pt.deleteFromJournal(msg.id);
        equal([h.anotaciones.length, h.anotaciones.includes(last)], [others - 1, false], "deleting that journal message also deletes the note that came from it (the others stay)");
        pt.edit("hilos", h.id, { campos: { avance: 0 } });
      }
      equal(["avance", "contra"].map((k) => c.estado.listas.hilos.campos[k].al_mover.procedimiento),
        ["bas_avanzar", "bas_avanzar"], "the − / + of the panel for the trackers (both sides) goes through the procedure that asks");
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
          "trackers to move from a note: only those named with «!», without repeating and without the crossed-out ones");
        const quest = [];
        await new N.Engine(c, pm, { question: async (o) => { quest.push(o); return "no"; } }).execute("bas_avanzar", { lista: "hilos", id: h1.id, campo: "avance", cuanto: 1, pedir_nota: true, nota: "Se pone evasivo con !El pasado de Ilvar." });
        equal([h1.campos.avance, quest.length, (h1.anotaciones || []).map((a) => a.texto)], [1, 0, ["«El pasado de Ilvar» avanza: 1 de 10. Se pone evasivo con !El pasado de Ilvar."]],
          "moving it with the note: it does not ask «What happened?» and the note goes in that of the advance");
        pm.openScene({ expectativa: "", tipo: "esperada" });
        const playOne = pm.annotate({ tipo: "jugada", texto: "¿Ilvar me cuenta de !El pasado de Ilvar?", lineas: [{ tipo: "mecanico", texto: "Probable · 34 → Sí" }, { tipo: "narrado", texto: "Sí." }] });
        const note = pm.annotate({ tipo: "nota", texto: "Se va sin hablar." });
        equal([N.hints.entryText(pm, playOne), N.hints.entryText(pm, note)], ["¿Ilvar me cuenta de !El pasado de Ilvar? → Sí.", "Se va sin hablar."],
          "the text that goes in the note of the advance: from a roll, «question → answer»; from a note, the note");
        const inScene = () => N.hints.journalInScene(pm, c, 1).some((x) => x.m.id === playOne.id);
        const before = inScene();
        playOne.sugerencias = [{ tipo: "mover", lista: "hilos", id: h1.id, estado: "anotada" }];
        equal([before, inScene()], [true, false], "a roll that moved the tracker with «Move…?» is not repeated in the scene's note (it is already in that of the advance)");
      }
      r = await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: -1 });
      equal(texts(r).includes("Ya estaba en el borde: no cambió."), true, "at the edge it says that it did not change");
      pt.edit("hilos", h.id, { campos: { avance: 4, largo: "5" } });
      r = await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1 });
      equal([h.campos.avance, texts(r).includes("«Escapar del palacio» llegó al final de su avance: el hilo se puede resolver."), r.botones.length && r.botones[0].botones[0].texto],
        [5, true, "Tachar «Escapar del palacio»"], "when it fills up (length 5): it says so and offers to cross it out");
      r = await runT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1 });
      equal([h.campos.avance, r.botones.length], [5, 0], "already full, it does not go past the maximum nor warns again");
      r = await runT("bas_tachar", { lista: "hilos", id: h.id });
      equal([h.cerrado, r.botones[0].clave, r.botones[0].botones.length], [true, "bas-completo:" + h.id, 0], "crossing it out closes it and turns off its buttons");

      const h2 = pt.add("hilos", { nombre: "Llegar a lo de Maruk", campos: {} });
      const rm = pt.add("hilos", { nombre: "Los soldados nos alcanzan", campos: { subtipo: "reloj", largo: "4" } });
      const rt = pt.add("hilos", { nombre: "El capellán avisa", campos: { subtipo: "reloj", largo: "4", avanza: "tirada", probabilidad: "50_50", avance: 3 } });
      pt.add("hilos", { nombre: "Solo a mano", campos: { subtipo: "reloj", avanza: "a_mano" } });
      pt.openScene({ expectativa: "huimos", tipo: "esperada" });
      sequence([70]);   // 50/50: 70 is «yes» → the clock with a roll advances and fills up
      r = await runT("bas_fin_escena", {});
      const tx = texts(r);
      equal([tx[0].startsWith("Escena 1 terminada"), tx.includes("¿Avanza el reloj «El capellán avisa»?"), rt.campos.avance, tx.includes("El reloj «El capellán avisa» se llenó.")],
        [true, true, 4, true], "on closing the scene: the clock with a roll rolls, advances and says that it filled up");
      const group = (t) => r.botones.find((g) => g.titulo === t);
      equal(group("¿Avanzó algún hilo?").botones.map((b) => b.texto), ["+1 Llegar a lo de Maruk"], "buttons of the open threads (not the crossed-out one)");
      equal(group("¿Avanzó algún reloj?").botones.map((b) => [b.texto, b.parametros.id]), [["+1 Los soldados nos alcanzan", rm.id]], "buttons of the clocks set to «ask when closing» (neither the one with a roll nor the one by hand)");
      equal(pt.currentScene().abierta, false, "the scene was closed");
      sequence([]);
      r = await runT("bas_fin_escena", {});
      equal(r.botones.length, 0, "without an open scene it asks nothing");
      pt.openScene({ expectativa: "otra", tipo: "esperada" });
      sequence([20]);   // full clock: it no longer rolls (and the 20 would be left over)
      pt.edit("hilos", rt.id, { cerrado: false });
      r = await runT("bas_fin_escena", {});
      equal(texts(r).some((t) => t.includes("El capellán")), false, "a full clock does not roll again on closing");
      r = await runT("bas_reloj_reiniciar", { id: rt.id });
      equal(rt.campos.avance, 0, "«Start over» returns it to 0");
      sequence([5]);
      r = await runT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: rt.id });
      equal([rt.campos.avance, texts(r).includes("El reloj «El capellán avisa» no avanza.")], [0, true], "«Does it advance?» from the sheet: with «no» it does not advance");
      sequence([95]);
      r = await runT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: rt.id });
      equal([rt.campos.avance, texts(r).includes("El reloj «El capellán avisa» avanza: 2 de 4.")], [2, true], "with «exceptional yes» it advances 2 (and the message says so)");

      r = await runT("bas_reloj_nuevo", { nombre: "El barco zarpa" }, ["simple", "8", "tirada", "probable"]);
      const fresh = pt.find("hilos", "El barco zarpa");
      equal(fresh && [fresh.campos.largo, fresh.campos.avanza, fresh.campos.probabilidad, texts(r)[0]],
        ["8", "tirada", "probable", "Reloj nuevo: «El barco zarpa», 0 de 8."], "New clock with a name and questions");
      equal(N.interpreter.interpret("nuevo reloj Los guardias despiertan", c, pt).intencion, "reloj_nuevo", "«nuevo reloj …» is understood");
      await runT("bas_reloj_nuevo", { nombre: "A mano" }, ["simple", "7", "a_mano"]);
      await runT("bas_reloj_nuevo", { nombre: "Mal escrito" }, ["simple", "muchos", "a_mano"]);
      await runT("bas_reloj_nuevo", { nombre: "Enorme" }, ["simple", "1000", "a_mano"]);
      equal([pt.find("hilos", "A mano").campos.largo, pt.find("hilos", "Mal escrito").campos.largo, pt.find("hilos", "Enorme").campos.largo], ["7", "6", "100"], "New clock: boxes written by hand (7); if it is not a number, 6; more than 100, 100");
      // Opposed clocks: two bars (in favor and against), each one with its name and its length.
      r = await runT("bas_reloj_nuevo", { nombre: "Huida" }, ["enfrentado", "Escapamos", "4", "Nos atrapan", "6", "tirada", "probable"]);
      const hu = pt.find("hilos", "Huida");
      equal(hu && [hu.campos.forma, hu.campos.lado_favor, hu.campos.largo, hu.campos.lado_contra, hu.campos.largo_contra, hu.campos.avanza, hu.campos.probabilidad, texts(r)[0]],
        ["enfrentado", "Escapamos", "4", "Nos atrapan", "6", "tirada", "probable", "Reloj nuevo: «Huida», enfrentado: «Escapamos» 0 de 4 contra «Nos atrapan» 0 de 6."], "New opposed clock: names and lengths of each side");
      equal([N.bar(c, "hilos", hu, "contra"), N.barLabel(c, "hilos", hu, "avance"), N.barLabel(c, "hilos", hu, "contra"), N.barLabel(c, "hilos", fresh, "avance")],
        [{ valor: 0, max: 6 }, "Escapamos", "Nos atrapan", ""], "each bar with its length and its label (a simple clock, without a label)");
      await runT("bas_reloj_nuevo", { nombre: "Sin nombres" }, ["enfrentado", "", "", "", "", "a_mano"]);
      const sn = pt.find("hilos", "Sin nombres");
      equal([sn.campos.lado_favor, sn.campos.lado_contra, sn.campos.largo, sn.campos.largo_contra], ["A favor", "En contra", "6", "6"], "sides without a name: «A favor» and «En contra», of 6");
      sequence([70]);   // likely: 70 is «yes»
      r = await runT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: hu.id });
      equal([hu.campos.avance, Number(hu.campos.contra), texts(r).includes("En el reloj «Huida» avanza «Escapamos»: 1 de 4.")], [1, 0, true], "roll of an opposed one: a yes advances the side in favor");
      sequence([10]);   // «no»
      r = await runT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: hu.id });
      equal([hu.campos.avance, hu.campos.contra, texts(r).includes("En el reloj «Huida» avanza «Nos atrapan»: 1 de 6.")], [1, 1, true], "a no advances the side against");
      sequence([3]);    // «exceptional no»
      r = await runT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: hu.id });
      equal([hu.campos.avance, hu.campos.contra], [1, 3], "an exceptional no advances the side against by 2");
      r = await runT("bas_avanzar", { ficha_lista: "hilos", ficha_id: hu.id, cuanto: 3, campo: "contra" });
      equal([hu.campos.contra, texts(r)[0], texts(r).includes("En «Huida» se llenó «Nos atrapan»: gana ese lado."), r.botones[0].botones.map((b) => b.texto)],
        [6, "Reloj · Huida: Nos atrapan 3 → 6 de 6", true, ["Tachar «Huida»", "Empezar de nuevo"]], "when a side fills up: it says which one won and offers to cross it out or start over");
      pt.openScene({ expectativa: "x", tipo: "esperada" });
      sequence([20, 20, 20, 20]);   // the other clocks with a roll («no»)
      r = await runT("bas_fin_escena", {});
      equal(texts(r).some((t) => t.includes("Huida")), false, "an opposed one with a full side does not roll again on closing");
      await runT("bas_reloj_reiniciar", { id: hu.id });
      equal([hu.campos.avance, hu.campos.contra], [0, 0], "«Start over» returns both sides to 0");
      r = await runT("bas_avanzar", { lista: "hilos", id: hu.id, cuanto: 1 });
      equal([hu.campos.avance, (hu.anotaciones || []).map((a) => a.texto).pop()], [1, "«Huida» · Escapamos avanza: 1 de 4."], "without saying the field, the side in favor advances (and the note names it)");
      const pf = pt.add("hilos", { nombre: "Pelea", campos: { subtipo: "reloj", forma: "enfrentado", lado_favor: "Ganamos", lado_contra: "Perdemos", avanza: "al_cerrar", largo: "4", largo_contra: "4" } });
      pt.openScene({ expectativa: "y", tipo: "esperada" });
      sequence([20, 20, 20, 20, 20]);
      r = await runT("bas_fin_escena", {});
      const gRel = r.botones.find((g) => g.titulo === "¿Avanzó algún reloj?").botones.filter((b) => b.parametros.id === pf.id);
      equal(gRel.map((b) => [b.texto, b.parametros.campo]), [["+1 Pelea: Ganamos", "avance"], ["+1 Pelea: Perdemos", "contra"]], "«ask when closing» in an opposed one: one button per side");
      const acts = (el) => c.estado.listas.hilos.acciones.filter((a) => a.si === undefined || N.expressions.evaluate(a.si, { el: { campos: Object.assign({ subtipo: "hilo", forma: "simple", avanza: "al_cerrar" }, el.campos) } })).map((a) => a.texto);
      equal([acts(pf), acts(fresh)], [["A favor +1", "En contra +1", "A favor −1", "En contra −1"], ["Avanzar +1", "Retroceder −1", "¿Avanza? (tirada)"]], "actions of the sheet: by side in an opposed one, as always in a simple one");
      {
        const cf = pt.add("hilos", { nombre: "Riña", campos: { subtipo: "conflicto", largo: "2", largo_contra: "3" } });
        equal(acts(cf), ["Ganar +1", "Perder +1", "Ganar −1", "Perder −1", "Continuar conflicto", "Cerrar conflicto"], "actions of a conflict's sheet: ±1 per bar, besides continuing and closing");
        const ac = c.estado.listas.hilos.acciones.find((a) => a.texto === "Perder +1");
        r = await runT(ac.procedimiento, Object.assign({ ficha_lista: "hilos", ficha_id: cf.id, nota: "Me caigo del caballo." }, ac.entrada));
        equal([cf.campos.contra, (cf.anotaciones || []).map((a) => a.texto).pop(), !!ac.con_nota], [1, "«Riña» · Perder avanza: 1 de 3. Me caigo del caballo.", true], "«Lose +1» fills one box of Lose and leaves the note with the comment");
        const ag = c.estado.listas.hilos.acciones.find((a) => a.texto === "Ganar +1");
        await runT(ag.procedimiento, Object.assign({ ficha_lista: "hilos", ficha_id: cf.id }, ag.entrada));
        r = await runT(ag.procedimiento, Object.assign({ ficha_lista: "hilos", ficha_id: cf.id }, ag.entrada));
        equal([cf.campos.avance, !!cf.cerrado], [2, true], "a «Win +1» that fills the bar wins the conflict (and closes it)");
      }
      equal(N.packs.combineData([{ formato: 1, id: "y", nombre: "y", version: "1", estado: { listas: { cosas: { campos: { b: { tipo: "barra", max: 3, rotulo_campo: "nada" } } } } } }]).avisos.length, 1, "check: label of a bar from a field that does not exist");

      // Progress trackers: default length according to the subtype, draw with a filter and old lists that go to the new one.
      {
        const lh = c.estado.listas.hilos;
        const rl = pt.add("hilos", { nombre: "Reloj sin largo", campos: { subtipo: "reloj" } });
        const cn = pt.add("hilos", { nombre: "Conflicto sin largo", campos: { subtipo: "conflicto" } });
        equal([N.bar(c, "hilos", rl, "avance").max, N.bar(c, "hilos", cn, "avance").max, N.bar(c, "hilos", cn, "contra").max, N.bar(c, "hilos", h2, "avance").max,
          N.packs.fieldValue(lh, cn.campos, "lado_favor"), N.packs.fieldValue(lh, rl.campos, "lado_favor")],
          [6, 3, 3, 10, "Ganar", ""], "the default length depends on the subtype (thread 10, clock 6, conflict 3 and 3; `inferir` with `valores`)");
        pt.edit("hilos", rl.id, { cerrado: true }); pt.edit("hilos", cn.id, { cerrado: true });
        equal([lh.texto, lh.mencion, lh.agrupar, lh.campos.subtipo.valores.map((v) => v.id + ":" + v.grupo), lh.campos.subtipo.defecto],
          ["Marcadores de progreso", "!", "subtipo", ["hilo:Hilos", "reloj:Relojes", "conflicto:Conflictos"], "hilo"], "a single list with the symbol !, grouped by subtype (Thread by default)");
        if (lh.campos.estado) equal([lh.orden.slice(-3), !!lh.mostrar.estado, !!lh.mostrar.forma], [["estado", "lugar", "involucrados"], true, true],
          "another pack adds fields to the list without overriding Basic's order or its rules for showing");
        const cz = N.packs.combineData([{ formato: 1, id: "z", nombre: "z", version: "1", estado: { listas: { cosas: { texto: "Cosas", campos: { t: { defecto: "a" } } } } },
          textos: { "z.x": ["Salió {x ? x.nombre : 'nada'}."] },
          procedimientos: { p: { pasos: [{ elegir: "cosas", filtro: "el.campos.t == 'b'", texto: "Cosas b", guardar: "x", si_vacia: [] }, { decir: "z.x" }] } } }]);
        const pz = testGame(["z"]);
        pz.add("cosas", { nombre: "Uno" }); pz.add("cosas", { nombre: "Dos", campos: { t: "b" } }); pz.add("cosas", { nombre: "Tres", campos: { t: "a" } });
        const exits = [];
        for (let i = 0; i < 6; i++) { const rz = await new N.Engine(cz, pz, fakeUi([])).execute("p", {}); if (i === 0) exits.push(/^Cosas b al azar/.test(texts(rz)[0])); exits.push(texts(rz).pop()); }
        equal([cz.avisos, exits], [[], [true, "Salió Dos.", "Salió Dos.", "Salió Dos.", "Salió Dos.", "Salió Dos.", "Salió Dos."]], "elegir with a filter: it only draws among those that meet it (with its default field), with its own text");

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
          [3, true, undefined, undefined, "r1", "reloj", "4", 2, "tirada"], "absorbing: the old clocks go to Progress trackers (same id, subtype reloj, casilleros → length)");
        equal([d1.campos.subtipo, d1.campos.forma, d1.campos.lado_favor, d1.campos.lado_contra, d1.campos.largo, d1.campos.largo_contra, d1.campos.avance, d1.campos.contra, d1.campos.mod,
          vj.campos.largo, vj.campos.largo_contra, vj.campos.avance, vj.campos.contra, vj.cerrado],
          ["conflicto", "enfrentado", "Ganar", "Perder", "3", "2", "0", "1", "1", "4", "4", "2", "0", true], "absorbing: the old conflicts become bars (the number it was at: −1 → Lose 1; the «end» from before counts for both sides)");
        equal([pv.datos.ultimos.hilos, pv.datos.ultimos.conflictos, pv.datos.diario[0].botones[0].botones[0].parametros.lista, pv.datos.diario[0].elegidos[0].lista, pv.datos.conexiones[0].a.lista, pv.datos.conexiones[0].b.lista],
          ["Duelo", undefined, "'hilos'", "hilos", "hilos", "pnjs"], "absorbing: what named them (last one mentioned, journal, buttons, connections) now names the new list");
        const copy = JSON.parse(localStorage.getItem("narrador.respaldo." + pv.datos.id) || "null");
        equal([copy && copy.listas.relojes.length, copy && copy.listas.conflictos.length, pv.absorbLists(c).movedOnes], [1, 2, 0], "it saves a copy of the game as it was, and a second time there is nothing to move");
        localStorage.removeItem("narrador.respaldo." + pv.datos.id);
      }

      // «Improve result»: a folded group next to «Hints» in each answer of the oracle (except the exceptional yes).
      const collapsed = (rr) => rr.botones.find((g) => g.plegado);
      sequence([70]);   // 50/50: yes
      r = await runT("bas_pregunta", { probabilidad: "50_50" });
      const gm = collapsed(r);
      equal(gm && [gm.titulo, gm.botones.map((b) => [b.texto, b.procedimiento]), gm.explicacion.includes("Este «Sí» pasaría a **«Sí excepcional»**.")],
        ["Mejorar resultado", [["Tirar en Precio", "bas_precio_tirar"]], true], "question to the oracle: «Improve result» folded, with its explanation and the Price button");
      sequence([5]);    // exceptional no
      r = await runT("bas_pregunta", { probabilidad: "50_50" });
      equal(collapsed(r).explicacion.includes("Este «No excepcional» pasaría a **«No»**."), true, "an exceptional no goes up to no");
      sequence([40]);   // no, but
      r = await runT("bas_pregunta", { probabilidad: "50_50" });
      equal(collapsed(r).explicacion.includes("pasaría a **«Sí, pero»**"), true, "a no, but goes up to yes, but");
      sequence([95]);   // exceptional yes: there is no higher step
      r = await runT("bas_pregunta", { probabilidad: "50_50" });
      equal(collapsed(r), undefined, "an exceptional yes does not offer improving it");
      pt.datos.opciones.bas_mejorar = false;
      sequence([70]);
      r = await runT("bas_pregunta", { probabilidad: "50_50" });
      equal(collapsed(r), undefined, "with the option turned off it does not appear");
      delete pt.datos.opciones.bas_mejorar;
      sequence([3]);
      r = await runT("bas_precio_tirar", {});
      equal([texts(r).includes("Precio: Perdés tiempo."), texts(r).some((t) => t.startsWith("Tardás más de lo que querías"))], [true, true], "«Roll on Price» rolls on the Price table and shows the idea");
      equal(c.tablas.bas_precio.entradas.length, 12, "the Price table has 12 entries");
      const h3 = pt.add("hilos", { nombre: "Largo a mano", campos: { largo: "7", avance: 3 } });
      equal(N.bar(c, "hilos", h3, "avance"), { valor: 3, max: 7 }, "a length written by hand (outside the options) is the maximum of the bar");

      const bad = N.packs.combineData([{ formato: 1, id: "x", nombre: "x", version: "1", al_cerrar_escena: ["no_existe"],
        estado: { listas: { cosas: { campos: { b: { tipo: "barra" }, c: { tipo: "barra", max_campo: "nada", al_llenarse: "tampoco" } } } } },
        procedimientos: { p: { pasos: [{ avanzar: "cosas", elemento: "e", campo: "z" }, { para_cada: "nadie", pasos: [] }] } } }]);
      equal(bad.avisos.length, 6, "check: bar without a maximum, maximum field and al_llenarse that do not exist, avanzar without a bar, list that does not exist, al_cerrar_escena that does not exist");
    }

    section("Intents repeated between packs: each button uses that of its pack");
    const packInterp = (id, extra) => Object.assign({ formato: 1, id, nombre: id, version: "1.0.0",
      procedimientos: { ["p_" + id]: { pasos: [{ decir: "de " + id }] } },
      interprete: { intenciones: [{ id: "pregunta", texto: "Pregunta de " + id, procedimiento: "p_" + id, patrones: ["\\?"] }] } }, extra || {});
    const pa = packInterp("a"), pb = packInterp("b");
    const pc = { formato: 1, id: "c", nombre: "c", version: "1.0.0", requiere: ["a"], interprete: { intenciones: [] } };
    const ci = N.packs.combineData([pa, pb, pc]);   // b wins (it comes later)
    equal(N.interpreter.interpret("¿Hay luz?", ci, testGame([])).intencion, "pregunta", "what is written goes to the one that wins");
    equal(N.interpreter.find(ci, "pregunta").paquete, "b", "without a pack: the one that wins");
    equal([N.interpreter.find(ci, "pregunta", "a").id, N.interpreter.find(ci, "pregunta", "a").procedimiento], ["pregunta@a", "p_a"], "the button of a uses that of a (it is left as «pregunta@a»)");
    equal(N.interpreter.find(ci, "pregunta", "b").id, "pregunta", "the button of b uses that of b");
    equal(N.interpreter.find(ci, "pregunta", "c").id, "pregunta@a", "a pack that does not have it uses that of the pack it requires");
    equal(N.interpreter.find(N.packs.combineData([pa]), "pregunta@b").id, "pregunta", "a roll saved from a pack that is gone goes back to the one there is");
    equal([N.interpreter.baseId("pregunta@a"), N.interpreter.baseId("pregunta")], ["pregunta", "pregunta"], "baseId");
    equal(N.interpreter.intents(ci).filter((i) => i.id.startsWith("pregunta")).map((i) => i.id + (i.oculta ? " (oculta)" : "")), ["pregunta", "pregunta@a (oculta)"], "the one that loses is left hidden in the list");
    const pl = packInterp("l", { estado: { listas: { cosas: { campos: {}, acciones: [{ texto: "Preguntar", intencion: "pregunta" }] } } } });
    const cl = N.packs.combineData([pl, pb]);
    equal([cl.estado.listas.cosas.acciones[0].paquete, pl.estado.listas.cosas.acciones[0].paquete], ["l", undefined], "the actions of the sheets know which pack they belong to (without touching the pack's data)");

    section("Basic: statements, suggestions to write down and new games");
    const cs = N.packs.combine(["basico"]), ps = testGame(["basico"]);
    equal(cs.interprete.intenciones.find((i) => i.id === "pregunta").afirmable, true, "Basic's yes/no question can be taken as a statement (phrase without «?» that names a place with a log)");
    const suggB = (t) => N.interpreter.suggestions(t, cs, ps).map((s) => s.lista + ": " + s.nombre);
    equal([suggB("Ok, estoy en un coliseo, ¿yo soy un peleador?"), suggB("Voy a la taberna del puerto"), suggB("Entramos en la cueva"), suggB("Hablo con el herrero")],
      [["lugares: coliseo"], ["lugares: taberna del puerto"], ["lugares: cueva"], ["pnjs: herrero"]], "with Basic alone: «estoy en…», «voy a…», «entramos en…» suggest a place and «hablo con…» an NPC");
    equal(suggB("Vamos a ver qué pasa. Estoy en problemas"), [], "«vamos a ver», «estoy en problemas» → nothing");
    const regBas = N.packs.available.get("basico");
    regBas.datos.apagado_en_partidas_nuevas = true;
    try {
      const requiresIt = Array.from(N.packs.available.values()).some((r) => r.datos.id !== "basico" && r.datos.apagado_en_partidas_nuevas !== true && (r.datos.requiere || []).includes("basico"));
      equal(N.packs.defaultOrder().includes("basico"), requiresIt, "a pack «off in new games» is left out of a new game, unless another one of the list requires it");
    } finally { delete regBas.datos.apagado_en_partidas_nuevas; }
    equal(N.packs.defaultOrder().includes("basico"), true, "without the mark, Basic goes into new games");
  }

  // Free pack «Adventures» (plot twists).
  async function testFreeAdventures() {
    section("Adventures pack (free): plot twists");
    const ids = ["basico", "pnj", "palabras", "aventuras"];
    const c = N.packs.combine(ids);
    equal(c.avisos, [], "no notices (complete tables, valid references)");
    const def = N.packs.available.get("aventuras").datos;
    equal([def.requiere.filter((r) => !["basico", "pnj", "palabras"].includes(r)), def.activar_en_partidas_existentes],
      [[], true], "it only requires packs of the app and is activated on its own in existing games");
    equal(c.interprete.atajos.filter((a) => /^av_/.test(a.intencion)).map((a) => a.texto), ["Giro de la trama (5 giros)", "Giro"], "the menu: Plot twist and Twist (without New character)");
    const rollsIt = (table, n) => { sequence([n]); return m.rollTable(table, {}).entrada.texto; };
    let p = testGame(ids), m = new N.Engine(c, p, fakeUi([]));
    equal([1, 2, 20].map((n) => rollsIt("av_tipo", n)), ["Meta", "Giro y tono", "Giro y tono"], "Twist: 1 out of 20 is Meta");
    const goals = c.tablas.av_meta.entradas;
    equal([goals.length, goals.every((x, k) => String(x.rango) === (k * 5 + 1) + "," + (k * 5 + 5)), goals.filter((x) => !(x.datos || {}).elige).map((x) => x.id),
      new Set(goals.map((x) => x.texto)).size, goals.filter((x) => /[¿?]/.test(x.texto) || x.nota).map((x) => x.id)],
      [20, true, [], 20, []], "Meta: 20 results of 5 each, each one says what it chooses, a single phrase (without notes or questions)");
    equal([1, 5, 6, 21, 96, 100].map((n) => rollsIt("av_meta", n)),
      ["Alguien que importaba sale de la historia: se va, cae o desaparece.", "Alguien que importaba sale de la historia: se va, cae o desaparece.", "Alguien que había quedado atrás vuelve.",
        "Alguien nuevo entra en la historia.", "La historia cambia de escenario: lo que sigue pasa en otro lugar.", "La historia cambia de escenario: lo que sigue pasa en otro lugar."], "Meta: edges");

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
    ], "3 twists: one word from Twists and one from Tone; the Meta ones say what they have to do with, from your lists (the threads, without clocks)");
    equal(r.sugerencias.map((s) => s.lista + ": " + s.nombre + " — " + s.notas), ["hilos: " + turns[2].texto + " · " + tone[4].texto + " — Giro: " + turns[2].texto + " · " + tone[4].texto + "."],
      "only the one with words is proposed as a Thread (the Meta ones that choose from your lists, no)");
    equal(r.lineas.some((l) => /Hilos al azar · d3: 1 → La deuda/.test(l.texto)) && r.lineas.some((l) => /Hilos al azar · d2: 2 → La boda/.test(l.texto)), true, "the second thread does not repeat the first one");
    delete p.datos.opciones.av_cantidad;
    sequence([5, 1, 2, 5, 1, 2, 5, 1, 2, 5, 1, 2, 5, 1, 2]);
    equal(text(await m.execute("av_giro", {}), ["titulo"]), ["Giro de la trama: 5 giros"], "by default, 5 twists");

    const g = turns.findIndex((e) => tone.some((t) => t.texto === e.texto));
    if (g >= 0) {
      const t = tone.findIndex((e) => e.texto === turns[g].texto);
      sequence([5, g + 1, t + 1, t === 0 ? 2 : 1]);
      equal(text(await m.execute("av_plot_point", {}), ["narrado"]), [turns[g].texto + " · " + tone[t === 0 ? 1 : 0].texto], "Loose twist (without a number); if Twist and Tone give the same word, Tone is rolled again");
    }

    const meta = async (n, extra) => { sequence([1, n].concat(extra || [])); return m.execute("av_plot_point", {}); };
    p.list("pnjs")[0].cerrado = true;
    equal(text(await meta(6), ["narrado"]), ["Meta: Alguien que había quedado atrás vuelve.", "Tiene que ver con: Brakk."], "«vuelve» chooses among the crossed-out NPCs");
    p.list("pnjs")[0].cerrado = false;
    equal(text(await meta(6, [1]), ["narrado"])[1], "Tiene que ver con: Brakk.", "without crossed-out ones, among all of them");
    equal(text(await meta(36, [1]), ["narrado"])[1], "Tiene que ver con: Brakk y Ilvar.", "«Dos personas…»: two different NPCs");
    equal(text(await meta(86, [2, 1]), ["narrado"])[1], "Tiene que ver con: La deuda y Ilvar.", "«Un asunto queda atado a una persona»: a thread and an NPC");
    r = await meta(51, [3]);
    equal([text(r, ["narrado"]), r.sugerencias.map((s) => s.lista + ": " + s.nombre + " — " + s.notas)],
      [["Meta: Un asunto se parte en dos frentes.", "Tiene que ver con: La boda."], ["hilos:  — Se desprende de «La boda» (giro Meta)."]], "«Un asunto se parte» proposes writing down the new thread");
    p.list("hilos")[0].cerrado = true;
    equal(text(await meta(81), ["narrado"])[1], "Tiene que ver con: La deuda.", "«…se reabre» chooses among the crossed-out threads");
    p.add("lugares", { nombre: "La torre" });
    equal(text(await meta(96), ["narrado"])[1], "Tiene que ver con: La torre.", "«…cambia de escenario»: a place from your list");

    // On starting an adventure (empty lists): the same phrase, without «Tiene que ver con», and it is proposed as a Thread.
    p = testGame(ids); m = new N.Engine(c, p, fakeUi([]));
    const create = Array.from({ length: 80 }, (_, i) => (i % 7) + 1); // for Create an NPC
    r = await meta(31);
    equal([text(r, ["narrado"]), r.sugerencias.map((s) => s.lista + ": " + s.nombre + " — " + s.notas)],
      [["Meta: La relación de alguien con tu personaje da un vuelco."], ["hilos: La relación de alguien con tu personaje da un vuelco — Giro (Meta): La relación de alguien con tu personaje da un vuelco."]],
      "without NPCs: the phrase alone, proposed as a Thread");
    r = await meta(56);
    equal(r.sugerencias.map((s) => s.nombre), ["Un asunto se vuelve urgente"], "the name of the proposed thread is what goes before the colon");
    r = await meta(21, create);
    equal([text(r, ["narrado"])[0], r.sugerencias.map((s) => s.lista)], ["Meta: Alguien nuevo entra en la historia.", ["pnjs"]], "«Alguien nuevo» rolls Create an NPC and proposes writing it down (not as a thread)");
    p.add("hilos", { nombre: "La deuda" });
    equal(text(await meta(46), ["narrado"])[1], "Tiene que ver con: La deuda.", "«Dos asuntos…» with a single thread: that one");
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
    ], "twist from scratch: the Meta ones about matters name earlier word twists of the same roll (not other Meta ones)");
    equal(r.sugerencias.map((s) => s.nombre || s.notas), ["Alguien que importaba sale de la historia", turns[2].texto + " · " + tone[4].texto, turns[3].texto + " · " + tone[5].texto, "Otro frente del giro 2 de esta tirada (giro Meta)."],
      "the Meta without lists, those with words and the new front are proposed as a Thread");

    section("Interpreter with Adventures");
    const cases = [
      ["Nueva aventura", "av_giro"], ["Giro de la trama", "av_giro"], ["Tirá un giro de la trama", "av_giro"], ["Tirá un giro", "av_plot_point"], ["Otro giro", "av_plot_point"], ["Giro", "av_plot_point"],
      ["Personaje nuevo", "generar_pnj"], ["Un nuevo personaje", "generar_pnj"], ["Genera un PNJ", "generar_pnj"], ["¿Qué tono tiene la aventura?", "elemento"],
    ];
    const variants = [[ids, "mt_generar_pnj"]];
    if (N.packs.available.has("exploracion")) variants.push([["basico", "pnj", "palabras", "exploracion", "aventuras"], "mt_generar_pnj"]);
    for (const [packList, create] of variants) {
      const cc = N.packs.combine(packList), pp = testGame(packList);
      equal(cases.map(([t]) => N.interpreter.interpret(t, cc, pp).intencion), cases.map((x) => x[1]), "phrases with " + packList.join(", "));
      equal(cc.interprete.intenciones.find((i) => i.id === "generar_pnj").procedimiento, create, "«Personaje nuevo» goes to Create an NPC (" + create + ")");
    }
  }

  async function testHints() {
    section("Hints to interpret");
    {
      const PI = N.hints;
      equal([PI.similarOnes("enfermo", "enfermedad"), PI.similarOnes("ayuda", "ayudar"), PI.similarOnes("herir", "herida"), PI.similarOnes("casa", "casas"),
        PI.similarOnes("casa", "cama"), PI.similarOnes("robo", "robar"), PI.similarOnes("mano", "mana")], [true, true, true, true, false, false, false], "similar words: same root yes, only loose letters no");
      equal(PI.wordsOf("El General y la enfermedad de Murk"), ["general", "enfermedad", "murk"], "meaningful words: without filler, short ones or accents");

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
      equal(c2.avisos, [], "pack with guides: no notices");
      const p2 = testGame(["pistas-prueba"]);
      p2.useContent(c2);
      const m2 = new N.Engine(c2, p2, fakeUi([]));
      sequence([1]);
      const r2 = await m2.execute("ev", {});
      equal(r2.tiradas.map((t) => [t.tabla, t.id, t.texto]), [["ev", "pide", "Alguien pide ayuda"]], "the engine leaves the trace of what came up");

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
      equal(PI.build(p2, c2, e).crossings.length, 0, "by default the words are not crossed (weight 0)");
      const d = PI.build(p2, c2, e, WITH_WORDS);
      equal(d.involucrados.map((f) => f.nombre), ["General Murk"], "involved: the one chosen by the draw");
      equal(d.involucrados[0].campos.relacion.valor, "Hostil", "the sheet brings the field with its text");
      equal(d.rolled.palabras, ["Descubrir", "Enfermedad"], "words: only those of the marked tables");
      equal(d.crossings.map((c) => [c.etiqueta, c.findings.map((h) => h.exact)]), [["Notas de «General Murk»", [true]], ["Notas de «Nimbra»", [false]]], "crossings: «enfermedad» exact and «enfermo» similar");
      equal(d.escena.messages.map((x) => x.tipo), ["escena", "nota"], "scene: everything of that scene up to here (without what was discarded or what belongs to another scene)");
      equal(d.related.map((x) => x.nombre), ["Nimbra"], "related: what was named in the scene");
      equal(d.contexto.relatedOnes.map((x) => x.titulo), ["Premisa"], "Context: the note that names the one involved");
      equal(d.contexto.others.map((x) => x.titulo), ["Tono"], "Context: of the others, only the title");
      equal(d.preguntas, ["General Murk es hostil: ¿trampa?", "¿Qué pide General Murk? «Descubrir / Enfermedad»", "¿Qué conecta esto?"], "guiding questions: the most specific first, only those that apply");
      const text = PI.toText(d);
      equal([text.includes("PISTAS PARA INTERPRETAR"), text.includes("General Murk (PNJs)"), text.includes("LO MÁS RELEVANTE"), text.includes("PREGUNTAS GUÍA")], [true, true, true, true], "plain text to copy");

      const e2 = p2.annotate({ tipo: "jugada", texto: "¿Hay guardias?", lineas: [{ tipo: "mecanico", texto: "d100: 50" }, { tipo: "narrado", texto: "Sí." }] });
      const d2 = PI.build(p2, c2, e2);
      equal([d2.noWords, d2.crossings.length, d2.involucrados.length, d2.preguntas], [true, 0, 0, []], "roll without words: there are no crossings or general questions");
      equal(PI.namedIn(p2, c2, "hablo con @General_Murk y nimbra").map((x) => x.el.nombre), ["General Murk", "Nimbra"], "names inside a text (ignoring capitals, with an underscore)");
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
        equal([ap.includes(n1.id), ap.includes(j1.id), ap.includes(jd.id), ap[ap.length - 1]], [true, true, false, av2.id], "appearances: notes and rolls (also in the answer, without a mark), without discarded ones, from the oldest to the newest");
        equal([ap.includes(av1.id), ap.includes(av2.id), ap.includes(av3.id)], [false, true, false], "appearances: of the system's notices only what the player wrote counts (also in old notices, without the mark)");
        equal(PI.appearances(p2, c2, "pnjs", "no-existe"), [], "appearances of an item that does not exist: none");
        // A note added to someone else's sheet (e.g. from an event) that names it: it is not in the journal, but it counts.
        const nim = p2.list("pnjs").find((x) => x.nombre === "Nimbra");
        const ev = p2.annotate({ tipo: "jugada", texto: "Evento", lineas: [{ tipo: "narrado", texto: "Un personaje es puesto a prueba." }] });
        const toNim = p2.annotateIn("pnjs", nim.id, { texto: "Nos atacan; era una preocupación de @General_Murk", diario: ev.id });
        p2.annotateIn("pnjs", nim.id, { texto: "No nombra a nadie", diario: ev.id });
        p2.annotateIn("pnjs", murk.id, { texto: "Su propia nota: General Murk", diario: ev.id });
        const others = PI.annotationsNaming(p2, c2, "pnjs", murk.id);
        equal(others.map((o) => [o.el.nombre, o.a.id]), [["Nimbra", toNim.id]], "annotationsNaming: what was added to another sheet and names it (not its own nor those that do not name it)");
        equal(PI.annotationsNaming(p2, c2, "pnjs", "no-existe"), [], "annotationsNaming of an item that does not exist: none");
        equal([PI.marksIt(p2, c2, "Le hablo a @General_Murk", "pnjs", murk.id), PI.marksIt(p2, c2, "Sí, general murk desenvaina.", "pnjs", murk.id),
          PI.marksIt(p2, c2, "@Nimbra se va", "pnjs", murk.id), PI.marksIt(p2, c2, "", "pnjs", murk.id)], [true, false, false, false],
          "marksIt: only the name with its symbol counts (to separate «About…» from «Named in» on the sheet)");
      }

      // What weighs more
      equal(d.relevant.map((x) => x.nombre), ["General Murk", "Nimbra", "Premisa"], "the most relevant: the one involved, what was named in the scene and the note that names it, from most to least");
      equal(d.relevant[0].reasons, ["involucrado principal", "coincide con «Enfermedad»"], "reasons for the score");
      equal(PI.build(p2, c2, e, { palabra: 15, cantidad: 1 }).relevant.map((x) => x.nombre), ["General Murk"], "how many are shown can be adjusted");
      equal(PI.build(p2, c2, e, { palabra: 15, escena: 100 }).relevant.map((x) => x.nombre)[1], "Nimbra", "the adjusted weights change the score (named in the scene goes up)");
      p2.addContext({ titulo: "Historia", texto: "El invierno fue duro y las cosechas se perdieron en todas las aldeas del valle, y nadie recordaba un año peor que aquel. El invierno fue duro y las cosechas se perdieron en todas las aldeas del valle, y nadie recordaba un año peor que aquel. General Murk comandó el ejército del norte. El invierno fue duro y las cosechas se perdieron en todas las aldeas del valle, y nadie recordaba un año peor que aquel." });
      equal(PI.build(p2, c2, e, WITH_WORDS).contexto.relatedOnes.find((n) => n.titulo === "Historia").excerpt, "General Murk comandó el ejército del norte.", "Context: of a long note only the sentences that name the one involved");

      // Roll from before the hints (without a trace): it is read from the lines
      const oldOne = p2.annotate({ tipo: "jugada", texto: "", interpretacion: "Evento", lineas: [
        { tipo: "mecanico", texto: "ev · d2: 1 → Alguien pide ayuda" }, { tipo: "mecanico", texto: "pal · d2: 1 → Descubrir" }, { tipo: "mecanico", texto: "pal · d2: 2 → Enfermedad" },
        { tipo: "narrado", texto: "Alguien pide ayuda — General Murk. Palabras: «Descubrir / Enfermedad»." }] });
      const dv = PI.build(p2, c2, oldOne, WITH_WORDS);
      equal([dv.rolled.rebuilt, dv.rolled.palabras, dv.crossings.length > 0, dv.preguntas[0]], [true, ["Descubrir", "Enfermedad"], true, "General Murk es hostil: ¿trampa?"], "old roll: what came up is rebuilt and the hints work the same");

      // Hooks: what is relevant crossed with the words, with templates of the pack
      equal(PI.build(p2, c2, e).ganchos.map((g) => g.texto), ["P General Murk Descubrir", "E Nimbra Enfermedad General Murk"], "hooks: one relevant fact per hook, with the words in rotation");
      equal([PI.build(p2, c2, e, { ganchos: 1 }).ganchos.length, PI.build(p2, c2, e, { ganchos: 0 }).ganchos.length], [1, 0], "hooks: the number is adjusted (0 = none)");
      N.connections.save(p2, { a: { lista: "pnjs", id: murk.id }, b: { lista: "pnjs", id: p2.find("pnjs", "Nimbra").id }, fuerza: 3, tipo: "enemigo" });
      equal(PI.build(p2, c2, e).ganchos.map((g) => g.texto)[1], "X Nimbra enemigo General Murk 3 Enfermedad", "hooks: the template is chosen according to the connection (type and strength)");
      equal(PI.build(p2, c2, e2).ganchos, [], "hooks: without words to interpret there are no hooks");
    }
  }

  // The browser's preferences (Options) are saved one at a time: what is accepted and how it is left.
  function testPreferences() {
    section("Browser preferences");
    const D = N.query.DEFAULTS, applyChange = N.preferences.change;
    const base = { confirmar: false, marcaNota: "//", favoritos: ["a"], pistas: { escena: 5 }, ia: { activa: false, modelo: "otro" } };
    const before = JSON.stringify(base);
    const stays = (field, value) => { const r = applyChange(base, field, value); return [r.valor, r.prefs]; };
    const more = (change) => Object.assign({}, base, change);

    equal(stays("iaActiva", true), [true, more({ ia: { activa: true, modelo: "otro" } })], "turning on the AI changes only that: the model and the other preferences stay");
    equal(applyChange({}, "iaActiva", true).prefs, { ia: { activa: true } }, "also if nothing about the AI had ever been saved");
    equal(stays("confirmar", true), [true, more({ confirmar: true })], "confirm before rolling");
    equal([stays("marcaNota", " ** ")[0], stays("marcaNota", "")[1].marcaNota], ["**", ""], "note mark: without spaces around it; empty, there is no mark");
    equal(stays("pp-principal", "50"), ["50", more({ pistas: { escena: 5, principal: 50 } })], "a weight is saved as a number, along with the others");
    equal(stays("pp-escena", ""), ["", more({ pistas: {} })], "an empty weight goes back to the usual one");
    equal([stays("pp-palabra", "0")[1].pistas.palabra, stays("pp-decaimiento", "0.83")[1].pistas.decaimiento, stays("pp-decaimiento", "1")[1].pistas.decaimiento], [0, 0.83, 1], "0 is valid and, in what is kept per message, decimals up to 1");
    equal(stays("iaDireccion", " http://127.0.0.1:1234/ "), ["http://127.0.0.1:1234", more({ ia: { activa: false, modelo: "otro", direccion: "http://127.0.0.1:1234" } })], "address: without spaces or a slash at the end");
    equal([stays("iaDireccion", "")[0], stays("iaModelo", " ")], [D.direccion, [D.modelo, more({ ia: { activa: false } })]], "empty address and model go back to the usual ones");

    const fail = [["marcaNota", "#"], ["pp-principal", "-1"], ["pp-principal", "1.5"], ["pp-principal", "abc"], ["pp-cantidad", "0"], ["pp-decaimiento", "1.1"], ["iaDireccion", "localhost:1234"], ["iaDireccion", "ftp://localhost"], ["iaDireccion", "http://"]];
    equal(fail.map(([field, value]) => { const r = applyChange(base, field, value); return !!r.error && !("prefs" in r); }), fail.map(() => true), "a value that is not valid gives the reason and changes nothing: " + fail.map((x) => x[1]).join(", "));
    equal([applyChange(base, "pp-escena", "", true).error, applyChange(base, "pp-cantidad", "0").error, applyChange(base, "pp-decaimiento", "2").error], ["Eso no es un número.", "Tiene que ser 1 o más.", "Tiene que estar entre 0 y 1."], "letters in a number are not taken as empty, and the reason says what is expected");
    equal(JSON.stringify(base), before, "the preferences passed to it are not touched: saving is up to the app");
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
    equal(context(p, e), "Nota «Situación»: Una aldea de pescadores.\nTono: tranquilo.", "a single note, which names nobody and is not checked: it goes whole");
    equal([N.hints.build(p, c, e).relevant, N.hints.build(p, c, e).contexto.others.map((n) => n.titulo)], [[], ["Situación"]], "the Hints still show only the title of that note");

    // Without checking any: the first one written
    const secondOne = p.addContext({ titulo: "", texto: "" });
    p.annotateInContext(secondOne.id, { texto: "Hay una feria." });
    situation.creada = "2026-01-02T00:00:00.000Z"; secondOne.creada = "2026-01-03T00:00:00.000Z";
    p.moveContext(secondOne.id, -1);
    equal([p.contextNotes()[0] === secondOne, context(p, e).startsWith("Nota «Situación»"), context(p, e).includes("feria")], [true, true, false], "without checking any: only the first one written goes, even if the list is reordered");
    const oldOne = p.addContext({ titulo: "Vacía", texto: " " });
    oldOne.creada = "2026-01-01T00:00:00.000Z";
    equal(context(p, e).startsWith("Nota «Situación»"), true, "an empty note does not count as the first one");

    // Checked
    const before = hints(), unmarked = JSON.stringify(situation);
    p.editContext(secondOne.id, { siempre: true });
    equal(context(p, e), "Nota: Hay una feria.", "with one checked, that one goes and not the first one; what was added from the journal also counts, and without a title none is made up");
    p.editContext(situation.id, { siempre: true });
    equal(context(p, e), "Nota: Hay una feria.\nNota «Situación»: Una aldea de pescadores.\nTono: tranquilo.", "several checked: they all go, in the order of the list");
    equal(hints(), before, "checking a note does not change the Hints");
    equal(N.Game.fromJson(p.exportGame()).contextNotes().map((n) => !!n.siempre), [true, true, false], "exporting and importing: the check is kept");
    p.editContext(situation.id, { texto: situation.texto });
    equal(situation.siempre, true, "saving the note without saying anything about the check does not remove it");
    p.editContext(situation.id, { siempre: false });
    equal(["siempre" in situation, Object.keys(situation).join() === Object.keys(JSON.parse(unmarked)).join()], [false, true], "unchecking: the datum goes away from the note");

    // The limit
    p.add("pnjs", { nombre: "Nimbra", notas: "Espía de la reina." });
    p.editContext(secondOne.id, { texto: "Nimbra anda por acá. " + "Llueve sin parar. ".repeat(60) });
    e = p.annotate({ tipo: "jugada", texto: "¿Qué quiere @Nimbra?", lineas: [{ tipo: "narrado", texto: "Uno" }] });
    let x = context(p, e);
    equal([x.length > 1000, x.indexOf("Hay una feria.") < x.indexOf("Nimbra (PNJs)"), x.split("Nimbra anda por acá").length], [true, true, 2], "checked and long: it goes whole, before the sheet, and what the Hints show is not repeated");
    p.editContext(secondOne.id, { texto: "Llueve sin parar. ".repeat(400) });
    x = context(p, e);
    equal([x.length <= CO.LIMITS.contexto, x.startsWith("Nota: Llueve"), x.endsWith("…")], [true, true, true], "a note longer than the limit is cut there");

    // Those of a scene
    p = newOne();
    p.openScene({ expectativa: "Llegamos al puerto", tipo: "esperada" });
    p.annotate({ tipo: "nota", texto: "Nadie nos recibe.", deEscena: true });
    const ofScene = p.sceneNote(1, true);
    p.openScene({ expectativa: "", tipo: "esperada" });
    e = rollDice(p);
    equal(context(p, e), "", "without checking it, a scene note does not go");
    p.editContext(ofScene.id, { siempre: true });
    equal(context(p, e), "Nota «Escena 1»: Llegamos al puerto\nNadie nos recibe.", "checked, it goes with its premise and its notes");
  }

  // What is sent to the AI goes in the game's language, labels included, whatever the interface's is.
  async function testQueryLanguage() {
    const CO = N.query, L = N.language, earlier = L.current;
    const content = (language) => N.packs.combineData([{
      formato: 1, id: "ia-idioma", nombre: "Idioma", version: "0", idioma: language,
      estado: { listas: {
        pjs: { texto: "PJs", mencion: "%" },
        pnjs: { texto: "PNJs", mencion: "@", campos: {
          vida: { texto: "Vida", tipo: "barra", max: 6 },
          trato: { texto: "Trato", tipo: "relaciones", listas: ["pjs"], panel_con: "pjs", defecto: "neutral", niveles: [{ id: "neutral", texto: "Neutral" }, { id: "aliado", texto: "Aliado" }] },
        } },
      } },
      tablas: { pal: { nombre: "Palabras", tipo: "simple", dado: "d2", lista: ["Uno", "Dos"], palabras: true } },
    }]);
    const IN = { es: content("es"), en: content("en") };
    // The game is created with the interface in `interfaceLanguage`: the title of the scene's note is written in it.
    const build = (interfaceLanguage) => {
      L.current = interfaceLanguage;
      const p = testGame(["ia-idioma"]);
      p.useContent(IN.es);
      const ana = p.add("pjs", { nombre: "Ana" });
      p.add("pjs", { nombre: "Beto" });
      const rhan = p.add("pnjs", { nombre: "Rhan", notas: "Cuida el puente.", campos: { vida: "3", trato: { [ana.id]: "aliado" } } });
      rhan.registro = [{ texto: "Perdió la llave" }];
      rhan.cerrado = true;
      const mora = p.add("pnjs", { nombre: "Mora" });
      N.connections.save(p, { a: { lista: "pnjs", id: rhan.id }, b: { lista: "pnjs", id: mora.id }, fuerza: 4, tipo: "", nota: "" });
      p.openScene({ expectativa: "Llegamos al puente", tipo: "" });
      p.editContext(p.sceneNote(1, true).id, { siempre: true });
      p.addContext({ titulo: "", texto: "Rhan miente." });
      p.addContext({ titulo: "El río", texto: "Rhan no sabe nadar." });
      const e = p.annotate({ tipo: "jugada", texto: "¿Qué hace @Rhan?", lineas: [{ tipo: "narrado", texto: "Sale: Uno" }],
        rastro: { tiradas: [{ tabla: "pal", tablaNombre: "Palabras", palabras: true, id: "", texto: "Uno", nota: "" }], elegidos: [] } });
      return { p, e };
    };
    const EXPECTED = {
      es: { contexto: ["Nota «Escena 1»: Llegamos al puente", "Resultado completo: Sale: Uno",
        "Rhan (PNJs, tachado). Vida: 3 de 6. Trato: Aliado con Ana, Neutral con Beto. Notas: Cuida el puente. Últimos registros: Perdió la llave. Conexiones: Mora.",
        "Mora (PNJs).", "Nota «(sin título)»: Rhan miente.", "Nota «El río»: Rhan no sabe nadar.", "También en la partida: PJs: Ana, Beto"], hechos: ["Escena 1: Llegamos al puente"] },
      en: { contexto: ["Note “Scene 1”: Llegamos al puente", "Full result: Sale: Uno",
        "Rhan (PNJs, crossed out). Vida: 3 of 6. Trato: Aliado with Ana, Neutral with Beto. Notes: Cuida el puente. Latest log entries: Perdió la llave. Connections: Mora.",
        "Mora (PNJs).", "Note “(untitled)”: Rhan miente.", "Note “El río”: Rhan no sabe nadar.", "Also in the game: PJs: Ana, Beto"], hechos: ["Scene 1: Llegamos al puente"] },
    };
    const trueOne = N.interpretation;
    try {
      for (const [interfaceLanguage, gameLanguage] of [["en", "es"], ["es", "en"], ["es", "es"], ["en", "en"]]) {
        const { p, e } = build(interfaceLanguage), d = CO.data(p, IN[gameLanguage], e);
        equal([d.idioma, d.contexto.split("\n"), d.hechos], [gameLanguage, EXPECTED[gameLanguage].contexto, EXPECTED[gameLanguage].hechos], "interface in «" + interfaceLanguage + "», game in «" + gameLanguage + "»: every label sent is in the game's language");
      }
      // A game from before `rastro`, with a line written in the other language: who was drawn is known all the same.
      const { p } = build("es"), old = p.annotate({ tipo: "jugada", texto: "¿Quién?", lineas: [{ tipo: "mecanico", texto: "PNJs al azar · d1: 1 → Mora" }] });
      equal(["es", "en"].map((i) => { L.current = i; return N.hints.build(p, IN.es, old).principal.nombre; }), ["Mora", "Mora"], "an old roll is read the same with the interface in either language");
      // What only the player sees stays in the interface's language.
      const { p: p2, e: e2 } = build("en");
      equal([N.hints.build(p2, IN.es, e2).escena.messages[0].texto, N.hints.toText(N.hints.build(p2, IN.es, e2)).startsWith("HINTS FOR")], ["Scene 1: Llegamos al puente", true], "the Hints on screen stay in the interface's language");
      const both = p2.annotate({ tipo: "jugada", texto: "¿@Rhan conoce a @Mora?", lineas: [{ tipo: "narrado", texto: "Sí." }] });
      const reasons = (i) => { L.current = i; return N.hints.build(p2, IN.es, both).relevant.slice(0, 2).map((x) => x.reasons[0]); };
      equal([reasons("es"), reasons("en")], [["involucrado principal", "involucrado"], ["main one involved", "another one involved"]], "the reason of each one involved is in the interface's language");
      N.interpretation = { interpret: async () => "" };
      const q = CO.create(N.createProposals(), () => {});
      await q.ask(p2.datos.id, e2.id, CO.data(p2, IN.es, e2), CO.DEFAULTS);
      equal(q.of(p2.datos.id, e2.id).error, "The AI returned no text. Try again.", "…and so do the errors of the request");
    } finally { L.current = earlier; N.interpretation = trueOne; }
  }

  // «Also in the game»: the map fills the places with hexes that are only terrain, all with the same name.
  function testOtherNames() {
    const EX = N.packs.available.has("exploracion") && N.packs.available.has("exploracion-en");
    if (!EX) { skip("Names sent to the AI: the Exploration pack is missing"); return; }
    for (const language of ["es", "en"]) {
      const c = N.packs.combine(N.packs.defaultOrder(language)), def = c.estado.listas.lugares, g = def.mapa.generador;
      const text = (k, id) => def.campos[k].valores.find((v) => v.id === id).texto;
      const p = testGame(N.packs.defaultOrder(language));
      p.useContent(c);
      let column = 0;
      const hex = (name, terrain, main, more) => p.add("lugares", Object.assign({ nombre: name, campos: { [def.mapa.campo]: "0" + ++column + "00", [g.campo_terreno]: terrain, [g.campo_principal]: main } }, more));
      const plain = text(g.campo_terreno, "pradera"), forest = text(g.campo_terreno, "bosque"), lake = text(g.campo_principal, "lago");
      const block = () => {
        const e = p.annotate({ tipo: "jugada", texto: "¿?", lineas: [{ tipo: "narrado", texto: "Uno" }] });
        const label = N.language.at(language, "query.also_in_the_game") + " ";
        return N.query.data(p, c, e).contexto.split("\n").filter((x) => x.startsWith(label)).map((x) => x.slice(label.length));
      };
      for (let i = 0; i < 3; i++) hex(plain, "pradera", "pradera");
      hex(plain, "pradera", "");
      hex(g.mar.texto, "mar", "mar");
      equal(block(), [], "«" + language + "»: with only terrain hexes there is no list of names");

      hex("Valdura", "pradera", "pradera");
      hex(forest, "bosque", "bosque", { notas: "Huellas frescas." });
      hex(lake, "pradera", "lago");
      hex(lake, "bosque", "lago");
      p.add("lugares", { nombre: plain });
      p.add("lugares", { nombre: "valdura" });
      p.add("pnjs", { nombre: "Valdura" });
      const hintsNames = N.hints.build(p, c, p.annotate({ tipo: "jugada", texto: "¿?", lineas: [] })).otros.find((x) => x.lista === "lugares").names;
      const sent = block()[0].split("; ");
      equal([sent.find((x) => x.startsWith(def.texto + ": ")), sent.filter((x) => x.includes("Valdura")).length, hintsNames.length],
        [def.texto + ": " + ["Valdura", forest, lake, plain].join(", "), 2, 11],
        "«" + language + "»: a hex with a name of its own, notes or another feature goes, and so does a place that is not a hex; each name once per list; the Hints still show them all");

      hex("Olmeda", "bosque", "bosque");
      p.add("lugares", { nombre: "Olmeda" });
      const e = p.annotate({ tipo: "jugada", texto: "¿Qué hay en #Olmeda?", lineas: [{ tipo: "narrado", texto: "Uno" }] });
      const context = N.query.data(p, c, e).contexto.split("\n");
      equal([context.filter((x) => x.startsWith("Olmeda (")).length, context.pop().includes("Olmeda")], [1, false], "«" + language + "»: a name that already went with its sheet is not repeated");
    }
  }

  // The premise of a scene is corrected in Context: what is sent, the Hints and the notes of Obsidian read the current one, and the
  // journal entry keeps the one it started with. A scene without a premise is not a fact.
  function testScenePremise() {
    const TEXTS = {
      es: { first: "Cruzamos el vado con @Ilvar", second: "Subimos a la Torre Gris con @Nerea", scene: "Escena 1 (al azar): ", sent: "Subimos a la Torre Gris con Nerea", open: "Nueva escena", question: "¿Nos vieron?", answer: "No.", note: "Hace frío." },
      en: { first: "We cross the ford with @Ilvar", second: "We climb the Torre Gris with @Nerea", scene: "Scene 1 (al azar): ", sent: "We climb the Torre Gris with Nerea", open: "New scene", question: "Did they see us?", answer: "No.", note: "It is cold." },
    };
    const earlier = N.language.current;
    try {
      for (const language of ["es", "en"]) {
        N.language.current = language;
        const t = TEXTS[language], say = (text) => "«" + language + "»: " + text;
        const c = N.packs.combineData([{
          formato: 1, id: "ia-premisa", nombre: "P", version: "0", idioma: language,
          estado: { listas: { pnjs: { texto: "PNJs", mencion: "@" } } },
          tablas: { pal: { nombre: "Pal", tipo: "simple", dado: "d2", lista: ["Uno", "Dos"], palabras: true } },
        }]);
        const p = testGame(["ia-premisa"]);
        p.useContent(c);
        const ilvar = p.add("pnjs", { nombre: "Ilvar" }), nerea = p.add("pnjs", { nombre: "Nerea" });
        const scene = p.openScene({ expectativa: t.first, tipo: "al azar" }), entry = p.datos.diario.find((x) => x.tipo === "escena");
        const e = p.annotate({ tipo: "jugada", texto: t.question, lineas: [{ tipo: "narrado", texto: t.answer }] });
        const facts = (g, x) => N.query.data(g, c, x).hechos, named = (g) => N.hints.build(g, c, e).escena.named.map((x) => x.nombre);
        const appears = (g, el) => N.hints.appearances(g, c, "pnjs", el.id).map((m) => m.id);
        const source = (g, text) => N.query.request(g, c, e).sources.some((x) => x.text.includes(text));
        equal([named(p), appears(p, ilvar), source(p, "Ilvar")], [["Ilvar"], [entry.id], true], say("premise: the one it started with, as always"));

        scene.expectativa = t.second;   // as the scene's note does in Context
        const before = JSON.stringify(p.datos);
        equal(facts(p, e), [t.scene + t.sent], say("premise corrected: the facts have the current one"));
        equal([N.hints.build(p, c, e).escena.messages[0].texto, named(p)], [t.scene + t.second, ["Nerea"]], say("premise corrected: the Hints show it and look for names in it"));
        equal([appears(p, ilvar), appears(p, nerea)], [[], [entry.id]], say("premise corrected: «In the journal», on the sheets, too"));
        equal([source(p, "Torre Gris"), source(p, "Ilvar")], [true, false], say("premise corrected: names of the player's notes are looked for in it, not in the old one"));
        equal([p.scenePremise(entry), entry.expectativa, JSON.stringify(p.datos) === before], [t.second, t.first, true], say("premise corrected: the journal reads it from the scene, and the saved game is not touched"));

        // The roll that opened the scene says the premise too, if it was written there
        const g = testGame(["ia-premisa"]);
        g.useContent(c);
        g.add("pnjs", { nombre: "Ilvar" }); g.add("pnjs", { nombre: "Nerea" });
        const s2 = g.openScene({ expectativa: t.first, tipo: "al azar" });
        const play = (text, params) => g.annotate({ tipo: "jugada", texto: text, lineas: [{ tipo: "narrado", texto: "Uno" }], interp: { intencion: "escena", parametros: params } });
        const opening = play(t.open + ": " + t.first, { expectativa: t.first }), again = play(t.first, { expectativa: t.first });
        const wrote = JSON.stringify([opening, again]), plain = (text) => text.replace("@", "");
        equal([g.rollText(opening), facts(g, again)], [opening.texto, [t.scene + plain(t.first), t.open + ": " + plain(t.first) + " → Uno"]], say("the roll that opened the scene: without corrections, as it was written"));
        s2.expectativa = t.second;
        equal(facts(g, again), [t.scene + t.sent, t.open + ": " + t.sent + " → Uno"], say("the roll that opened the scene: the current premise also goes there"));
        const r = N.query.request(g, c, opening);
        equal([r.data.pregunta, r.sources.some((x) => x.text.includes("Ilvar")), N.hints.build(g, c, opening).involucrados.map((x) => x.nombre)], [t.open + ": " + t.sent, false, ["Nerea"]], say("the same when that roll is the one being interpreted"));
        equal([g.rollText(again), JSON.stringify([opening, again]) === wrote], [t.first, true], say("another roll with the same words stays as it was written, and what is saved does not change"));
        s2.expectativa = "";
        equal(facts(g, again), [t.open + " → Uno"], say("premise deleted: the roll that opened the scene does not say it either"));

        // A game saved before this, with the old copy in the journal
        const old = N.Game.fromJson(p.exportGame());
        old.useContent(c);
        equal([facts(old, old.journalEntry(e.id)), JSON.stringify(old.journalEntry(entry.id)) === JSON.stringify(entry)], [[t.scene + t.sent], true], say("a saved game opens with the same data and sends the current premise"));
        old.datos.escenas = [];
        equal(old.scenePremise(old.journalEntry(entry.id)), t.first, say("if the scene is not in the game, the journal's copy stays"));

        // Without a premise
        scene.expectativa = "";
        equal([facts(p, e), p.scenePremise(entry), named(p), N.hints.build(p, c, e).escena.messages.length], [[], "", [], 1], say("premise deleted: the scene is not a fact, and the old one does not come back"));
        p.annotate({ tipo: "nota", texto: t.note });
        const last = p.annotate({ tipo: "jugada", texto: "¿?", lineas: [{ tipo: "narrado", texto: "Uno" }] });
        equal(facts(p, last), [t.note, t.question + " → " + t.answer].reverse(), say("without a premise, the rest of the scene goes as always"));
      }
    } finally { N.language.current = earlier; }
  }

  // The same question or roll made again in the scene («Roll again» leaves the earlier one in the journal).
  function testRepeatedFacts() {
    const TEXTS = {
      es: { open: "¿Está abierta?", likely: "¿está abierta? (probable)", other: "¿Hay alguien?", wants: "¿Qué quiere?", yes: "Sí.", no: "No.", meaning: "La cerraron por dentro." },
      en: { open: "Is it open?", likely: "is it open? (likely)", other: "Is anyone there?", wants: "What do they want?", yes: "Yes.", no: "No.", meaning: "It was locked from inside." },
    };
    const earlier = N.language.current;
    try {
      for (const language of ["es", "en"]) {
        N.language.current = language === "es" ? "en" : "es";   // the interface's does not matter
        const t = TEXTS[language], say = (text) => "«" + language + "»: " + text;
        const c = N.packs.combineData([{
          formato: 1, id: "ia-repetidas", nombre: "R", version: "0", idioma: language,
          estado: { listas: { pnjs: { texto: "PNJs", mencion: "@" } } },
          tablas: { pal: { nombre: "Pal", tipo: "simple", dado: "d2", lista: ["Uno", "Dos"], palabras: true }, pal2: { nombre: "Pal2", tipo: "simple", dado: "d2", lista: ["Uno", "Dos"], palabras: true } },
          interprete: { intenciones: [
            { id: "quiere", texto: "Quiere", procedimiento: "pal", patrones: ["^quiere"], parametros: { pnj: { texto: "PNJ", mencion: "@", ultimo: true } } },
            { id: "dados", texto: "Dados", procedimiento: "pal", literal: true, patrones: ['^"'], parametros: { expresion: { resto: true } } },
            { id: "viaje", texto: "Viaje", procedimiento: "pal", acumula: true, patrones: ["^viajo"] },
            { id: "cierre", texto: "Cierre", procedimiento: "pal", repetible: false, patrones: ["^cierro"] },
          ] },
        }]);
        const newOne = () => { const p = testGame(["ia-repetidas"]); p.useContent(c); p.openScene({ expectativa: "", tipo: "" }); return p; };
        const roll = (p, text, answer, more) => p.annotate(Object.assign({ tipo: "jugada", texto: text, lineas: [{ tipo: "narrado", texto: answer }] }, more));
        const tag = (intent, params) => ({ interpretacion: intent, interp: { intencion: intent, parametros: params } });
        const facts = (p, e) => N.query.data(p, c, e).hechos;

        // The case that failed
        let p = newOne();
        const first = roll(p, t.open, t.no);
        p.annotate({ tipo: "nota", texto: "Uno" });
        const second = roll(p, t.likely, t.yes);
        const other = roll(p, t.other, t.no);
        const hints = JSON.stringify(N.hints.build(p, c, other)), before = JSON.stringify(p.datos);
        equal(facts(p, other), ["Uno", t.likely + " → " + t.yes], say("the same question asked again: only the last answer goes, whatever its likelihood, and the rest stays in order"));
        equal([facts(p, second), facts(p, first)], [["Uno"], []], say("the roll being interpreted counts as the last one"));
        equal([JSON.stringify(p.datos) === before, JSON.stringify(N.hints.build(p, c, other)) === hints, N.hints.build(p, c, other).escena.messages.length], [true, true, 4], say("neither the game nor the Hints change: the Hints still show both"));

        // With an interpretation saved
        p.saveMeaning(first.id, t.meaning);
        const accepted = t.open + " → " + t.no + " → " + t.meaning;
        equal([facts(p, other), facts(p, second)], [[accepted, "Uno", t.likely + " → " + t.yes], [accepted, "Uno"]], say("an earlier one with an interpretation still goes"));
        p.deleteMeaning(first.id);
        p.saveMeaning(second.id, t.meaning);
        const third = roll(p, t.open, t.no);
        equal(facts(p, roll(p, t.other, t.yes)), ["Uno", t.likely + " → " + t.yes + " → " + t.meaning, t.open + " → " + t.no], say("of several, those with an interpretation and the last one go"));
        p.discard(third.id);
        p.deleteMeaning(second.id);
        equal(facts(p, roll(p, t.wants, "Uno")).filter((x) => x.includes(t.no) || x.includes(t.yes)), [t.likely + " → " + t.yes, t.other + " → " + t.yes], say("a discarded one does not count as the last one"));

        // Only within the scene
        p.openScene({ expectativa: "", tipo: "" });
        roll(p, t.open, t.no);
        equal(facts(p, roll(p, t.other, t.yes)), [t.open + " → " + t.no], say("each scene on its own"));

        // The same text about somebody else, and the rolls without a written question
        p = newOne();
        const end = () => { const e = roll(p, t.other, t.no), res = facts(p, e); p.deleteFromJournal(e.id); return res; };
        roll(p, t.wants, "Uno", tag("quiere", { pnj: "Rhan" }));
        roll(p, t.wants, "Dos", tag("quiere", { pnj: "Mora" }));
        roll(p, t.wants, "Tres", tag("quiere", { pnj: "Rhan" }));
        equal(end(), [t.wants + " → Dos", t.wants + " → Tres"], say("the same words about another NPC are another question"));
        p = newOne();
        roll(p, "", "Uno", tag("quiere", { pnj: "Rhan" }));
        roll(p, "", "Dos", tag("quiere", { pnj: "Mora" }));
        roll(p, "", "Tres", tag("quiere", { pnj: "Rhan" }));
        equal(end(), ["quiere → Dos", "quiere → Tres"], say("a roll from a button: it is the same one with the same data"));
        p = newOne();
        for (const [text, answer] of [['"1d6+2', "Uno"], ['"1d6-2', "Dos"], ['"1d6+2', "Tres"]]) roll(p, text, answer, tag("dados", { expresion: text.slice(1) }));
        equal(end(), ['"1d6-2 → Dos', '"1d6+2 → Tres'], say("dice: the signs count"));
        p = newOne();
        const label = N.language.t("app.table_roll");
        for (const [table, answer] of [["pal", "Uno"], ["pal2", "Dos"], ["pal", "Tres"]]) roll(p, "", answer, { interpretacion: label, rastro: { tiradas: [{ tabla: table, tablaNombre: table, palabras: true, id: "", texto: answer, nota: "" }], elegidos: [] } });
        roll(p, "", "1/6", { interpretacion: "+1" });
        roll(p, "", "2/6", { interpretacion: "+1" });
        equal(end(), [label + " → Dos", label + " → Tres", "+1 → 1/6", "+1 → 2/6"], say("a loose table: the same one, not any; an action without a tag, which adds up, is not a repeated roll"));

        // A table asked for with «$»
        p = newOne();
        p.annotate({ tipo: "nota", texto: "$50, US$5 y @Rhan" });
        for (const name of ["Tono de la aventura", "20 rumores", "¿Qué hay?"]) roll(p, "$" + name, "Uno", { rastro: { tiradas: [], elegidos: [] } });
        p.annotate({ tipo: "nota", texto: "Sale de $Tono de la aventura → Uno" });
        const asked = N.query.data(p, c, roll(p, "$Pal", "Dos"));
        equal([asked.hechos, asked.pregunta], [["$50, US$5 y Rhan", "Tono de la aventura → Uno", "20 rumores → Uno", "¿Qué hay? → Uno", "Sale de Tono de la aventura → Uno"], "Pal"], say("the «$» that asks for a table is not sent; that of a price, yes"));

        // «Generate» on the plan of a dungeon, in either language of the interface
        p = newOne();
        for (const label of N.language.everyone("app.generate", { name: "Cloacas" })) {
          p.annotate({ tipo: "jugada", texto: "", interpretacion: label, lineas: [{ tipo: "mecanico", texto: "Tamaño de la mazmorra → Chica" }, { tipo: "mecanico", texto: "8" }], revelado: true });
          roll(p, "", "Una sala vacía.", { interpretacion: "Tras una puerta", revelado: true });
          roll(p, label, "Sí.");
        }
        const generated = facts(p, roll(p, t.other, t.no));
        equal([generated.length, generated.filter((x) => x.includes("Tamaño") || x.endsWith("8")), generated.filter((x) => x.startsWith("Tras una puerta")).length], [4, [], 2], say("generating a dungeon is not a fact; what is found in it, and what the player writes, is"));
        equal(N.hints.build(p, c, p.datos.diario[p.datos.diario.length - 1]).escena.messages.length, 7, say("the Hints still show it"));

        // What moves the story on
        for (const [name, more] of [["an intent with `acumula`", tag("viaje", {})], ["one that cannot be rolled again", tag("cierre", {})], ["what is still drawn on a plan", Object.assign(tag("quiere", {}), { mazmorra: { x: 1 } })]]) {
          p = newOne();
          for (const answer of ["Uno", "Dos"]) roll(p, t.wants, answer, more);
          roll(p, "", "Tres", more);
          const e = roll(p, "", "Cuatro", more), label = more.interpretacion;
          equal(facts(p, e), [t.wants + " → Uno", t.wants + " → Dos", label + " → Tres"], say(name + ": they all go, also when the one being interpreted is the same"));
        }
      }
      // The app's own packs
      for (const suffix of ["", "-en"]) {
        const ids = ["basico", "exploracion"].map((x) => x + suffix);
        if (!ids.every((id) => N.packs.available.has(id))) { skip("Actions that move the story on: packs are missing"); continue; }
        const c = N.packs.combine(ids), p = testGame(ids);
        p.useContent(c);
        p.openScene({ expectativa: "", tipo: "" });
        const roll = (id, answer) => p.annotate({ tipo: "jugada", texto: "", interpretacion: id, interp: { intencion: id, parametros: {} }, lineas: [{ tipo: "narrado", texto: answer }] });
        const sent = (id) => { for (const n of [1, 2]) roll(id, id + n); return N.query.data(p, c, roll("evento", "x")).hechos.filter((x) => x.startsWith(id + " → ")).length; };
        const onward = ["intercambio", "ex_viaje", "ex_terreno", "ex_campamento", "vj_entrar", "vj_esperar", "mz_pasillo", "mz_sala", "mz_puerta", "mz_tras_puerta", "mz_secreta", "mz_escaleras"];
        equal([onward.filter((id) => sent(id) !== 2), ["pregunta", "acciones", "ex_clima", "mz_pasa_algo"].filter((id) => sent(id) !== 1)], [[], []], "«" + c.idioma + "»: traveling, exchanges, corridors and rooms are all sent; of questions and ideas, only the last");
      }
    } finally { N.language.current = earlier; }
  }

  // What the player writes with «Interpretation» below a roll (without AI): it is saved in the entry, in `significado`.
  // The request to the AI, always with a fake function instead of js/interpretation.js.
  // The Obsidian notes. All the notes are made up and live in memory: no folder of the computer is opened.
  function fakeVault(name, notes) {
    const files = new Map(), log = { reads: [], modes: [], asked: 0 };
    const V = { log, permission: "granted", afterAsking: "granted", gone: false, slow: null, unreadable: new Set() };
    let clock = 1000;
    V.put = (path, text) => { files.set(path, { text, date: ++clock }); };
    V.remove = (path) => files.delete(path);
    for (const [path, text] of Object.entries(notes)) V.put(path, text);
    const fails = (n) => { throw Object.assign(new Error(n), { name: n }); };
    const check = () => { if (V.permission !== "granted") fails("NotAllowedError"); if (V.gone) fails("NotFoundError"); };
    const file = (path) => ({ kind: "file", getFile: async () => {
      check();
      const f = files.get(path) || fails("NotFoundError");
      if (V.unreadable.has(path)) fails("NotReadableError");
      return { size: f.text.length, lastModified: f.date, text: async () => { if (V.slow) await V.slow; log.reads.push(path); return (V.onRead && V.onRead(path)) || f.text; } };
    } });
    // Without anything to write with: if the app tried to, it would fail.
    const folder = (path, label) => ({
      kind: "directory", name: label,
      async queryPermission(o) { log.modes.push(o && o.mode); return V.permission; },
      async requestPermission(o) { log.modes.push(o && o.mode); log.asked++; return (V.permission = V.afterAsking); },
      async *entries() {
        check();
        const seen = new Set();
        for (const p of Array.from(files.keys())) {
          if (!p.startsWith(path)) continue;
          const rest = p.slice(path.length), cut = rest.indexOf("/"), n = cut < 0 ? rest : rest.slice(0, cut);
          if (seen.has(n)) continue;
          seen.add(n);
          yield [n, cut < 0 ? file(p) : folder(path + n + "/", n)];
        }
      },
      async getDirectoryHandle(n) { if (!Array.from(files.keys()).some((p) => p.startsWith(path + n + "/"))) fails("NotFoundError"); return folder(path + n + "/", n); },
    });
    V.dir = folder("", name);
    return V;
  }

  function testNotes() {
    section("Obsidian notes: names, secrets and excerpts");
    const O = N.notes, T = N.language.textsIn("es");
    const named = (notes, text) => O.search(Object.entries(notes).map(([p, t]) => O.entry(p, t)), [{ text, weight: 1 }]).map((f) => f.entry.title);
    const block = (notes, question, o) => {
      o = o || {};
      const sources = [{ text: question, weight: 3, question: true }].concat(o.more || []);
      const entries = Object.entries(notes).map(([p, t]) => O.entry(p, t));
      const found = O.search(entries, sources);
      return O.block(found.concat(O.mentions(entries, found, sources)).map((f) => Object.assign({ raw: notes[f.entry.path] }, f)), sources, o.already || [], N.language.textsIn(o.language || "es"), O.sceneNames(entries, found, sources));
    };

    // Names
    const people = { "Gente/Mara Vell.md": "Posadera.", "Gente/Ana.md": "Pescadora.", "Gente/Ana Torres.md": "Jueza.", "Lugares/La Posada del Ciervo.md": "Techo de paja.", "Gente/Íñigo Peñalba.md": "Herrero." };
    equal(["¿Qué quiere Mara Vell?", "¿QUE QUIERE MARA VELL?", "llego a la posada del ciervo", "¿Está Inigo Penalba?", "mará véll"].map((t) => named(people, t)),
      [["Mara Vell"], ["Mara Vell"], ["La Posada del Ciervo"], ["Íñigo Peñalba"], ["Mara Vell"]], "a note is found by its title, whatever the case, the accents and the article in front");
    equal(["¿Qué pasa mañana?", "Vamos a Marav", "La semana que viene", "¿Quién es Ana?", "Le hablo a Ana Torres"].map((t) => named(people, t)), [[], [], [], ["Ana"], ["Ana Torres"]], "only whole words, and the longest name wins");
    const aliases = {
      "a.md": "---\naliases: [La Zorra, \"Vell, Mara\"]\n---\nx", "b.md": "---\nalias: Capitán Rojo\n---\nx", "c.md": "---\ntags: [pnj]\naliases:\n  - El Tuerto\n  - 'Don Braulio'\ntipo: pnj\n---\nx",
      "d.md": "---\r\naliases:\r\n- Torre Gris\r\n---\r\nx", "e.md": "{\"aliases\": [\"No vale\"]}", "f.md": "---\n{\"aliases\": [\"Cala Honda\"]}\n---\nx",
    };
    equal(["veo a la zorra", "Vell, Mara", "el capitan rojo", "¿Don Braulio?", "hablo con el Tuerto", "la torre gris", "no vale", "cala honda"].map((t) => named(aliases, t).join()), ["a", "a", "b", "c", "c", "d", "", "f"], "aliases: in one line, in a list, quoted, and with the line ends of Windows");
    const inside = { "Robledal.md": "Una aldea.\n## La herrería de [[Íñigo]]\nHay un yunque.\n## Historia\nVieja.\n### 2. El molino quemado\nCenizas.\n```\n## Torre falsa\n```\n%%\n## Torre oculta\n%%" };
    equal(["la herreria de Íñigo", "voy al molino quemado", "¿Cuál es la historia?", "torre falsa", "torre oculta"].map((t) => named(inside, t).length), [1, 1, 0, 0, 0], "headings are names too, except the usual ones of a note and those in code or comments");
    const short = { "Io.md": "x", "Sol.md": "x", "El.md": "x", "Notas.md": "x", "Sesión 3.md": "x", "Quién.md": "x", "12.md": "x", "Nada.md": "x", "The.md": "x", "Escena.md": "x" };
    equal(named(short, "¿Quién es él? Nada, io. Notas de la sesión 3, the escena 12"), [], "very short or common words are not names");
    equal(named(short, "¿Dónde está Sol?"), ["Sol"], "…but a name of three letters is");
    const template = Object.fromEntries(["Uno", "Dos", "Tres", "Cuatro"].map((n) => ["pnj " + n + "x.md", "## Vestimenta\nCapa."]));
    equal([named(template, "¿Qué vestimenta lleva?").length, named(Object.fromEntries(Object.entries(template).slice(1)), "¿Qué vestimenta lleva?").length], [0, 3], "a heading repeated in many notes is that of a template: it is not a name");

    // A word of the title
    const some = Object.fromEntries(["Gente/Bruno Salvatierra", "Gente/Íñigo Peñalba", "Gente/Lena Ostrova", "Gente/Lena Quiroga", "Gente/Ada Robles", "Lugares/Torre del Vado", "Sesión Larga"].map((n) => [n + ".md", "x"]));
    const asked = (text, o, notes) => O.search(Object.entries(notes || some).map(([p, t]) => O.entry(p, t)), [Object.assign({ text, weight: 3, question: true }, o)]).map((f) => f.entry.title);
    equal(["¿Qué quiere Bruno?", "What does Bruno want?", "¿Salvatierra me miente?", "¿Me miente Salvatierra?", "¿Dónde vive Inigo?", "Where is Íñigo's boat?", "Hablo con el Sr. Bruno", "¿Y Bruno?"].map((t) => asked(t).join()),
      ["Bruno Salvatierra", "Bruno Salvatierra", "", "Bruno Salvatierra", "Íñigo Peñalba", "Íñigo Peñalba", "Bruno Salvatierra", "Bruno Salvatierra"], "a single word of the title is enough, if it has a capital letter that is not that of the start of the sentence");
    equal(["¿Qué quiere bruno?", "Bruno llega tarde.", "Llueve. Bruno llega tarde.", "¡Bruno!", "Le digo: Bruno espera", "¿QUÉ QUIERE BRUNO?", "¿La torre cayó?", "Is the vado deep?"].map((t) => asked(t).length), [0, 0, 0, 0, 0, 0, 0, 0], "…not in lower case, nor only for starting a sentence, nor if everything is in capitals");
    equal([asked("¿Qué quiere Lena?"), asked("What does Lena want?"), asked("¿Qué quiere Lena Quiroga?"), asked("¿Y Quiroga?")], [[], [], ["Lena Quiroga"], ["Lena Quiroga"]], "if several titles have it, none is chosen: the full name is needed");
    equal([asked("¿Qué quiere Ada?"), asked("¿Fue en esa Sesión?"), asked("¿Qué quiere Bruno Montes?"), asked("¿Está en la Torre?")], [[], [], [], ["Torre del Vado"]], "nor with less than four letters, a common word or another surname");
    equal([asked("Bruno", { isName: true }), asked("¿Qué quiere Bruno?", { question: false })], [["Bruno Salvatierra"], []], "what is already known to be a name counts; outside the question, the full name is needed");
    equal([asked("¿Qué quiere Bruno?", {}, { "Bruno Salvatierra.md": "x", "Otro.md": "---\naliases: Bruno\n---\nx" }), asked("¿Qué quiere Bruno?", {}, { "Bruno Salvatierra.md": "x", "Bruno.md": "x" })], [["Otro"], ["Bruno"]], "a full title or an alias goes before");
    equal([asked("¿Qué quiere Bruno?", {}, { "Bruno Salvatierra.md": "x", "Bruno Montes.md": "#secreto" }), asked("¿Qué quiere Bruno?", {}, { "Bruno Montes.md": "#secreto" })], [["Bruno Salvatierra"], []], "a secret note does not count for this either: it is as if it did not exist");

    // Secrets
    const secret = {
      "front, list": "---\ntags: [pnj, secreto]\n---\nx", "front, lines": "---\ntags:\n  - pnj\n  - \"#secret\"\n---\nx", "front, words": "---\ntags: pnj secreto\n---\nx", "front, one tag": "---\nTag: Secret\n---\nx",
      "front, long list": "---\ntags: [pnj,\n  secreto]\n---\nx", "front, JSON": "---\n{\"tags\":[\"secreto\"]}\n---\nx", "front, Windows": "---\r\ntags:\r\n- secreto\r\n---\r\nx", "front, with BOM": "\uFEFF---\ntags: secreto\n---\nx",
      "front that never ends": "---\ntags:\n- secreto\nTexto", "property": "---\nsecreto: true\n---\nx", "text": "Hola #secreto", "at the start": "#secret", "a section": "Todo bien.\n## Verdad #secreto\nEs el asesino.",
      "upper case": "#SECRETO", "nested": "#secreto/villano", "parent": "#trama/secreto", "comment": "%% #secreto %%", "code": "`#secreto`", "stuck": "Es él.#secreto", "after a link": "[[Mara]]#secreto", "almost": "#secretos y #secreta", "written": "Tags: #pnj, secreto", "invisible sign": "#\u200Bsecreto",
    };
    equal(Object.entries(secret).filter(([, t]) => !O.isSecret(t)).map(([k]) => k), [], "the tag makes the whole note secret, wherever and however it is written");
    equal(["---\ntags: [pnj]\naliases: [El jardín secreto]\nsecreto: false\n---\nx", "Guarda un secreto.", "## Secreto\nx", "# Secret", "[[Mara#Secreto|lo de Mara]]", "#secretario", "#secretary", "", "---\n\nTexto suelto"].filter(O.isSecret), [], "the word without the tag does not, nor a link to a heading, nor other tags");
    const both = { "Mara Vell.md": "Posadera.", "El duque.md": "Manda.\n## Verdad\nMató al rey. #secreto" };
    const b = block(both, "¿Qué le dice el duque a Mara Vell?");
    equal([b.used.map((x) => x.title), /duque|rey/i.test(b.text)], [["Mara Vell"], false], "of a secret note nothing goes: neither its text nor its title");
    const links = block({ "Mara Vell.md": "Posadera. Le teme a [[El duque traidor]].\nVer [El duque traidor](El%20duque%20traidor.md).", "El duque traidor.md": "Mató al rey. #secreto" }, "¿El duque traidor y Mara Vell?");
    equal([links.used.map((x) => x.title), links.used[0].text.includes("Le teme a El duque traidor."), links.text.includes("rey")], [["Mara Vell"], true, false], "another note that names or links to a secret one goes whole; the secret one does not");
    equal(block({ "The Red Duke.md": "He did it. #secret", "Mara Vell.md": "Afraid of [[The Red Duke]]." }, "What does Mara Vell know?", { language: "en" }).used.map((x) => x.text), ["Afraid of The Red Duke."], "the same in English");
    const alone = { "El duque.md": "#secreto" };
    equal([block(alone, "¿Quién es el duque?"), block(alone, "¿Quién es nadie?")], [{ text: "", used: [], left: [] }, { text: "", used: [], left: [] }], "asking for a secret note gives the same as asking for one that does not exist");
    equal(["es", "en"].map((l) => /Si otra nota la nombra, esa otra sí se usa\.|If another note mentions it, that other note is still used\./.test(N.language.at(l, "app.a_note_with_the_tag_secret"))), [true, true], "Options says so, in both languages");

    // Cleaning
    const dirty = "---\nedad: 40\n---\n![[retrato.png]]\n> [!info] Ficha\n**Posadera** de [[Robledal|la aldea]] y prima de [[Gente/Ana Torres]]. #pnj\n- [ ] Tiene _una_ ==deuda== ^abc\n%% borrar\nesto %%\n```js\nconst x = 1;\n```\nCobra `1d6` monedas[^1]. ![mapa](a (1).png)\n<!-- nada -->\n| Oficio | Edad |\n|---|---|\n| Cocina | 40 |\nVer [su libro](https://ejemplo.test/x).\n%% sin cerrar\nEsto tampoco";
    equal(block({ "Mara Vell.md": dirty }, "¿Mara Vell?").used[0].text, "Ficha. Posadera de la aldea y prima de Ana Torres. Tiene una deuda. Cobra monedas. Oficio, Edad. Cocina, 40. Ver su libro.", "without front matter, links, images, comments, code or format marks");

    const lines = (text, language) => block({ "Mara Vell.md": text }, "¿Mara Vell?", { language }).used[0].text;
    equal([lines("Perdió el anillo de su abuela\nBruno le prestó un bote\n\n- Teme al agua\n- Sabe nadar"), lines("She lost her ring\nBruno lent her a boat", "en")],
      ["Perdió el anillo de su abuela. Bruno le prestó un bote. Teme al agua. Sabe nadar", "She lost her ring. Bruno lent her a boat"], "lines without a period at the end are joined with one");
    equal(lines("¿Miente?\n¡Sí!\nTiene:\nun bote,\nuna red;\ny dijo «basta.»\n(Es zurda)\nDuerme…\nCanta.\n## Casa\nChica"), "¿Miente? ¡Sí! Tiene: un bote, una red; y dijo «basta.» (Es zurda). Duerme… Canta. Casa: Chica", "…but none is added where there is already a sign");

    // Which part goes, and the limits
    const filler = (n, w) => Array.from({ length: n }, (x, i) => "Frase de relleno " + w + " número " + i + ".").join(" ");
    const long = { "Robledal.md": "# Robledal\n" + filler(40, "uno") + "\n## El molino quemado\n" + filler(10, "dos") + "\n## La herrería\nÍñigo guarda ahí la espada rota.\n" + filler(40, "tres"), "Íñigo Peñalba.md": "Herrero." };
    const smithy = block(long, "¿Qué hay en la herrería de Robledal?").used[0].text;
    equal([smithy.length <= O.LIMITS.total, smithy.includes("La herrería: Íñigo guarda ahí la espada rota."), smithy.includes("relleno uno número 0.")], [true, true, false], "a long note: the part about what was named goes, not the start");
    const mill = block(long, "Subo al molino quemado").used[0].text;
    equal([mill.startsWith("El molino quemado: Frase de relleno dos"), /uno|tres|espada/.test(mill)], [true, false], "found by a heading: only that section goes");
    equal(block(long, "¿Dónde está la espada en Robledal?").used[0].text.includes("espada rota"), true, "the words of the question also guide which part goes");
    equal(block(long, "¿Robledal?").used[0].text.startsWith("Frase de relleno uno número 0."), true, "only if nothing guides it, the start goes");
    equal(block({ "Mara Vell.md": "Cocina. Canta.\n- Cocina.\n" }, "¿Mara Vell?").used[0].text, "Cocina. Canta.", "what the note itself repeats goes once");
    const single = block({ "Robledal.md": "palabra ".repeat(500) }, "¿Robledal?").used[0].text;
    equal([single.length <= O.LIMITS.total, single.endsWith("…")], [true, true], "a phrase longer than the limit is cut");
    const many = Object.fromEntries(Array.from({ length: 9 }, (x, i) => ["Torre " + "ABCDEFGHI"[i] + "lta.md", filler(60, "t" + i)]));
    const lot = block(many, Object.keys(many).map((k) => k.slice(0, -3)).join(", "));
    equal([lot.text.length <= O.LIMITS.total, lot.text.length > O.LIMITS.total - 300, lot.used.length < 9, lot.used.every((x) => x.text.length > O.LIMITS.least / 2)], [true, true, true, true], "all the notes together have a limit of their own");
    // The question goes first
    for (const [language, question, scene] of [["es", "¿Qué esconde Mara Vell?", "Bruno nos siguió."], ["en", "What is Mara Vell hiding?", "Bruno followed us."]]) {
      const share = (own, other) => {
        const r = block({ "Mara Vell.md": filler(own, "m"), "Bruno.md": filler(other, "b") }, question, { language, more: [{ text: scene, weight: 1 }] });
        return [r.used.map((x) => x.title), r.used.map((x) => x.text.length), r.text.length <= O.LIMITS.total];
      };
      const [onlyOwn, [size], fits] = share(80, 80);
      equal([onlyOwn, size > O.LIMITS.total * 0.8, fits], [["Mara Vell"], true, true], "what the question names takes all the room it needs («" + language + "»)");
      const [two, sizes] = share(5, 80);
      equal([two, sizes[0] < 250, sizes[1] > 900], [["Mara Vell", "Bruno"], true, true], "…and what is only in the scene uses all that is left over («" + language + "»)");
    }
    const three = block({ "Mara Vell.md": "Cocina.", "Bruno.md": filler(80, "b"), "Robledal.md": filler(80, "r") }, "¿Mara Vell, Bruno o Robledal?").used.map((x) => x.text.length);
    equal([three.length, Math.min(...three) < 10, three.filter((n) => n > 500).length], [3, true, 2], "several in the question share the room, and a short one leaves its part to the others");
    // What is only in the scene
    const SCENES = {
      es: { premise: "Llegamos a Robledal con Mara Vell, Bruno Salvatierra y Lena Ostrova.", question: "¿Qué pasa?", latest: "Aparece Dorian Pike.", ask: "¿Qué esconde Mara Vell?",
        starts: ["Es la posadera del puerto.", "Pesca de noche.", "Fue jueza.", "Es una aldea entre robles."], tie: "Mara le debe plata a Lena.", filler: (w, i) => "El detalle " + w + " número " + i + " no dice gran cosa.",
        endless: "Es la hija mayor del molinero, " + "que camina de noche por el monte ".repeat(60) + ".", pause: "Es la hija mayor del molinero" },
      en: { premise: "We reach Robledal with Mara Vell, Bruno Salvatierra and Lena Ostrova.", question: "What happens?", latest: "Dorian Pike shows up.", ask: "What is Mara Vell hiding?",
        starts: ["She keeps the inn at the harbor.", "He fishes at night.", "She was a judge.", "It is a village among oaks."], tie: "Mara owes Lena money.", filler: (w, i) => "The detail " + w + " number " + i + " does not say much.",
        endless: "She is the eldest daughter of the miller, " + "who walks at night through the hills ".repeat(60) + ".", pause: "She is the eldest daughter of the miller" },
    };
    for (const [language, t] of Object.entries(SCENES)) {
      const say = (text) => text + " («" + language + "»)", lots = (w, n) => Array.from({ length: n || 60 }, (x, i) => t.filler(w, i)).join(" ");
      const people4 = ["Mara Vell", "Bruno Salvatierra", "Lena Ostrova", "Robledal"], longOnes = Object.fromEntries(people4.map((n, i) => [n + ".md", t.starts[i] + " " + lots("abcd"[i])]));
      const scene = (notes, texts, question) => block(notes, question || t.question, { language, more: texts.map((text, i) => ({ text, weight: 1 - i / 10 })) });
      const titles = (list) => list.map((x) => x.title).sort(), sizes = (x) => x.used.map((n) => n.text.length);
      const real = scene(longOnes, [t.premise]), ns = sizes(real);
      equal([titles(real.used), real.left, real.text.length <= O.LIMITS.total, real.text.length > O.LIMITS.total - 120, Math.min(...ns) >= O.LIMITS.least, Math.max(...ns) - Math.min(...ns) < 130],
        [people4.slice().sort(), [], true, true, true, true], say("three characters and a village in the premise: there is a similar part of each one"));
      equal(real.used.filter((x) => !x.text.startsWith(t.starts[people4.indexOf(x.title)]) || !/\.$/.test(x.text) || x.text.includes("…")), [], say("…each one from its start, and without phrases cut in half"));
      const tiny = scene(Object.assign({}, longOnes, { "Robledal.md": t.starts[3] }), [t.premise]);
      equal([tiny.used.find((x) => x.title === "Robledal").text, Math.min(...sizes(tiny).filter((n) => n > 60)) > Math.max(...ns)], [t.starts[3], true], say("what a short note does not use goes to the others"));

      // The start and, after it, what it says about the rest of the scene
      const tied = Object.assign({}, longOnes, { "Bruno Salvatierra.md": t.starts[1] + " " + lots("b", 30) + " " + t.tie + " " + lots("z", 30) });
      const bruno = scene(tied, [t.premise]).used.find((x) => x.title === "Bruno Salvatierra").text;
      equal([bruno.startsWith(t.starts[1]), bruno.includes(" … " + t.tie), bruno.length <= 400], [true, true, true], say("after the start go the phrases that name something else of the scene, also by its short name"));
      const unrelated = scene({ "Bruno Salvatierra.md": tied["Bruno Salvatierra.md"], "Robledal.md": lots("r") }, ["Bruno Salvatierra, Robledal"]).used[0].text;
      equal(unrelated.includes(t.tie), false, say("…but not those that name what is not in it"));

      // When they do not all fit
      const crowded = Object.assign({ "Dorian Pike.md": lots("p") }, longOnes, Object.fromEntries("EFGH".split("").map((x) => ["Torre " + x + "lta.md", lots(x)])), { "Duque Orsini.md": "#secreto\n" + lots("s") });
      const full = scene(crowded, [t.latest, t.premise, "Torre Elta, Torre Flta, Torre Glta, Torre Hlta, Duque Orsini."]);
      equal([titles(full.used).filter((n) => !/^Torre/.test(n)), full.used.length + full.left.length, full.left.length > 0 && full.left.every((x) => /^Torre/.test(x.title)), Math.min(...sizes(full)) >= O.LIMITS.least * 0.75, full.text.length <= O.LIMITS.total],
        [["Dorian Pike"].concat(people4).sort(), 9, true, true, true], say("if they do not all fit, first those of the latest and of the premise; the others are told, and never a secret one"));
      const own = scene(Object.assign({}, longOnes, { "Duque Orsini.md": "#secret" }), [t.premise, "Duque Orsini"], t.ask);
      equal([titles(own.used), titles(own.left), own.used[0].text.length > O.LIMITS.total * 0.8], [["Mara Vell"], ["Bruno Salvatierra", "Lena Ostrova", "Robledal"], true], say("what the question names can still use all the room, and it is told which ones were left out"));
      equal(scene({ "Mara Vell.md": t.starts[0], "Robledal.md": "" }, [t.premise]).left, [], say("a note with nothing to tell is not one without room"));
      const six = Object.fromEntries("ABCDEF".split("").map((x) => ["Torre " + x + "lta.md", x + t.pause.slice(1).padEnd(150, "o") + ", " + t.endless]));
      const cut = scene(six, [Object.keys(six).map((k) => k.slice(0, -3)).join(", ")]).used;
      equal([cut.length, cut.every((x) => x.text.endsWith(", " + t.pause + "…"))], [6, true], say("a phrase that does not fit on its own is cut where it makes a pause"));
    }
    equal(O.sections("Vive con el Sr. Pike y la Dra. Ostrova. Canta.\nMr. Pike left. He is back.")[0].phrases, ["Vive con el Sr. Pike y la Dra. Ostrova.", "Canta.", "Mr. Pike left.", "He is back."], "«Mr.» and the like do not end a phrase");
    // What the question names, in other notes
    const told = (notes, question, o) => block(notes, question, o).used.map((x) => x.title + ": " + x.text);
    const talk = {
      es: [{ "Bruno Salvatierra.md": "Pescador.", "Robledal.md": "Aldea chica. Bruno le vendió el bote a la alcaldesa. Llueve seguido.\n## Deudas de Bruno\nTres monedas.", "Diario.md": "El bruno del bosque es un arbusto. Vimos a Bruno Salvatierra en el puerto.", "Otra.md": "Nada que ver." }, "¿Qué esconde Bruno?",
        ["Bruno Salvatierra: Pescador.", "Diario: Vimos a Bruno Salvatierra en el puerto.", "Robledal: Bruno le vendió el bote a la alcaldesa. Deudas de Bruno: Tres monedas."]],
      en: [{ "Bruno Salvatierra.md": "Fisherman.", "Oakhollow.md": "Small village. Bruno sold his boat to the mayor. It rains a lot.", "Other.md": "Nothing." }, "What is Bruno hiding?", ["Bruno Salvatierra: Fisherman.", "Oakhollow: Bruno sold his boat to the mayor."]],
    };
    for (const [language, [notes, question, expected]] of Object.entries(talk)) equal(told(notes, question, { language }), expected, "after its own note, the phrases of other notes that mention it («" + language + "»)");
    const orphan = { "Robledal.md": "Aldea chica. Dorian Pike construyó el puente. Nadie lo cruza.", "Puerto.md": "Hay niebla. El faro es de la Orden del Cuervo." };
    equal([told(orphan, "¿Quién es Dorian Pike?"), told(orphan, "Who is Dorian Pike?", { language: "en" }), told(orphan, "¿Qué busca la Orden del Cuervo?"), told(orphan, "¿Quién es Dorian?"), told(orphan, "¿quién es dorian?")],
      [["Robledal: Dorian Pike construyó el puente."], ["Robledal: Dorian Pike construyó el puente."], ["Puerto: El faro es de la Orden del Cuervo."], ["Robledal: Dorian Pike construyó el puente."], []], "what has no note of its own is also looked for in the others, if it is written as a name");
    equal([told({ "Robledal.md": "Lena canta." , "Lena Ostrova.md": "x", "Lena Quiroga.md": "x" }, "¿Qué quiere Lena?"), told({ "Bruno Salvatierra.md": "Pesca.", "Robledal.md": "Bruno Montes es otro. La posada abre." }, "¿Qué quiere Bruno?")], [[], ["Bruno Salvatierra: Pesca."]], "not if the name can be that of several notes, nor if it has another surname");
    equal(told({ "El duque.md": "Mató al rey. #secreto", "Robledal.md": "Todos temen a Duque Orsini. Llueve.", "Duque Orsini.md": "#secret" }, "¿Dónde está Duque Orsini?"), ["Robledal: Todos temen a Duque Orsini."], "asking for a secret note brings what the others say about it, and nothing of it");
    const crowd = Object.assign({ "Bruno Salvatierra.md": "Pescador." }, Object.fromEntries(Array.from({ length: 9 }, (x, i) => ["Lugar " + i + ".md", "Bruno estuvo en el sitio " + i + ". " + ("Bruno volvió con la red número " + i + " y otra cosa más. ").repeat(i === 7 ? 1 : 0)])));
    const some4 = block(crowd, "¿Qué esconde Bruno?");
    equal([some4.used.length, some4.used[1].title], [1 + O.LIMITS.mentions, "Lugar 7"], "only a few notes of those that mention it go, first the ones that say the most");
    equal(told({ "Bruno Salvatierra.md": filler(80, "b"), "Robledal.md": "Bruno pasó por la aldea." }, "¿Qué esconde Bruno?").length, 1, "if its own note needs all the room, the mentions do not go");
    equal(told({ "Bruno Salvatierra.md": "Pesca.", "Mara Vell.md": "Cocina bien. Bruno es su primo. Le gusta el mar.", "Robledal.md": "Aldea." }, "¿Qué esconde Bruno?", { more: [{ text: "Hablamos con Mara Vell en Robledal", weight: 1 }] }),
      ["Bruno Salvatierra: Pesca.", "Mara Vell: Bruno es su primo. … Cocina bien. Le gusta el mar.", "Robledal: Aldea."], "a note that mentions it and is also in the scene goes once, with the rest of it only if there is room");
    equal(told({ "Robledal.md": "Bruno pasó por la aldea.", "Bruno Salvatierra.md": "Pesca." }, "¿Llueve?", { more: [{ text: "Hablamos con Bruno Salvatierra", weight: 1 }] }), ["Bruno Salvatierra: Pesca."], "what is only named in the scene is not looked for in other notes");
    const again = block({ "Mara Vell.md": "Es la dueña de la posada del puerto. Debe tres monedas de plata." }, "¿Mara Vell?", { already: ["Nota: MARA es la dueña de la posada del puerto"] });
    equal(again.used[0].text, "Debe tres monedas de plata.", "what is already in the context is not repeated");
    equal(block({ "Mara Vell.md": "Es la dueña de la posada del puerto." }, "¿Mara Vell?", { already: ["Es la dueña de la posada del puerto."] }), { text: "", used: [], left: [] }, "…and if nothing is left, the note does not go");
    equal(["es", "en"].map((language) => block({ "Mara Vell.md": "Cocina." }, "¿Mara Vell?", { language }).text), [
      "Información previa, de las notas del jugador. Si algo contradice lo que ya pasó, vale lo que ya pasó:\nNota «Mara Vell»: Cocina.",
      "Prior information, from the player's notes. If anything contradicts what already happened, what already happened is true:\nNote “Mara Vell”: Cocina."], "they go as prior information, each with its name, in the game's language");
    equal(block({ "Ana.md": "x", "Mara Vell.md": "Cocina.", "Robledal.md": "Aldea." }, "¿Mara Vell?", { more: [{ text: "Robledal", weight: 2 }] }).used.map((x) => x.title), ["Mara Vell", "Robledal"], "what the question names goes first");
    equal(T("notes.prior_information") !== "notes.prior_information", true, "the label is in the texts");
  }

  async function testVault() {
    section("Obsidian notes: the folder of each game");
    const T = N.language.textsIn("es"), real = N.storage, realVault = N.vault;
    const notes = () => ({ "Gente/Mara Vell.md": "Posadera.", "Gente/Duque Orsini.md": "#secreto\nEs el asesino.", "DM/Final.md": "x", "DM/Trampas/Pozo Negro.md": "Hay estacas.", "Lugares/Robledal.md": "Una aldea.", ".obsidian/Mara Vell.md": "configuración", "foto.png": "x" });
    N.storage = N.createStorage({ ls: smallBox() });   // without the browser's database: what is saved lasts only here
    try {
      const F = fakeVault("Campaña", notes()), V = N.createVault({ timeLimit: 300 });
      const ask = (text, game) => V.find(game || "g", [{ text, weight: 3, question: true }], [], T);
      const titles = async (text) => (await ask(text)).used.map((x) => x.path);
      equal([await V.status("g"), await ask("Mara Vell")], [null, { text: "", used: [], left: [], more: 0, reason: "" }], "without a folder, nothing is added and nothing is warned about");
      equal(await V.connect("g", F.dir), false, "connecting says whether the browser will remember it");
      equal(await V.status("g"), { name: "Campaña", excluded: [], permission: "granted" }, "connected");
      equal([await titles("¿Mara Vell?"), await V.status("otra"), (await ask("¿Mara Vell?", "otra")).used], [["Gente/Mara Vell.md"], null, []], "the folder belongs to that game only");
      equal(V.progress("g").summary, { notes: 4, secret: 1, unread: 0, folders: ["DM", "DM/Trampas", "Gente", "Lugares"], missing: [] }, "what there is: notes and folders, without those of the program itself");
      equal(await titles("¿Duque Orsini?"), [], "a secret note is not used");

      // Speed and changes
      F.log.reads.length = 0;
      await ask("¿Qué hay?");
      equal(F.log.reads, [], "asking again does not read what did not change");
      await ask("¿Mara Vell?");
      equal(F.log.reads, ["Gente/Mara Vell.md"], "…only the notes that are going to be sent");
      F.put("Gente/Mara Vell.md", "---\naliases: La Zorra\n---\nAhora es alcaldesa.");
      equal([(await ask("¿La Zorra?")).used.map((x) => x.text), F.log.reads.filter((p) => !p.includes("Mara")).length], [["Ahora es alcaldesa."], 0], "an edited note: the next request uses the new version, and only that one is read");
      F.put("Gente/Bruno.md", "Pescador."); F.remove("Lugares/Robledal.md");
      equal([await titles("Bruno"), await titles("Robledal")], [["Gente/Bruno.md"], []], "new and deleted notes are noticed");
      F.put("Gente/Bruno.md", "Pescador. #secreto");
      equal(await titles("Bruno"), [], "if the tag is added, the note stops being used");

      // Excluded folders
      equal(await titles("Pozo Negro"), ["DM/Trampas/Pozo Negro.md"], "before excluding its folder, it is found");
      await V.exclude("g", "DM", true);
      F.log.reads.length = 0;
      equal([await titles("Pozo Negro"), (await V.status("g")).excluded], [[], ["DM"]], "excluding a folder leaves out what it has inside, at any depth");
      F.put("DM/Nueva Cripta.md", "x"); F.put("DMs/Otra Cripta.md", "x");
      equal([await titles("Nueva Cripta y Otra Cripta"), F.log.reads.some((p) => p.startsWith("DM/"))], [["DMs/Otra Cripta.md"], false], "its notes are not even read, and another folder that starts the same is not excluded");
      for (const p of ["DM/Final.md", "DM/Trampas/Pozo Negro.md", "DM/Nueva Cripta.md"]) F.remove(p);
      F.put("Dirección/Pozo Negro.md", "Hay estacas.");
      equal(await ask("Pozo Negro y Mara Vell"), { text: "", used: [], left: [], more: 0, reason: "excluded" }, "an excluded folder that is gone (it may have been renamed): nothing is sent until it is checked");
      await V.exclude("g", "dm", false);
      equal([await titles("Pozo Negro"), (await V.status("g")).excluded], [["Dirección/Pozo Negro.md"], []], "unticking it uses the notes again");

      // Without permission, without a folder, and what cannot be read
      F.permission = "prompt";
      equal([await ask("¿Mara Vell?"), (await V.status("g")).permission, F.log.asked], [{ text: "", used: [], left: [], more: 0, reason: "permission" }, "prompt", 0], "if the browser asks for the permission again, the notes are not used and it says why; it is not asked for on its own");
      equal([await V.reconnect("g"), await titles("¿Mara Vell?"), F.log.asked], [true, ["Gente/Mara Vell.md"], 1], "reconnecting asks for it and everything works again");
      F.permission = "prompt"; F.afterAsking = "denied";
      equal([await V.reconnect("g"), (await ask("¿Mara Vell?")).reason], [false, "permission"], "if the player says no, it goes on without notes");
      F.permission = "granted"; F.gone = true;
      equal((await ask("¿Mara Vell?")).reason, "missing", "a folder that is no longer there is told");
      F.gone = false; F.unreadable.add("Lugares/Cala Honda.md"); F.put("Lugares/Cala Honda.md", "x"); F.put("Gente/Mara Vell.md", "Nació en [[Cala Honda]].\nCocina.");
      equal([(await ask("Mara Vell en Cala Honda")).used.map((x) => x.text), V.progress("g").summary.unread], [["Nació en Cala Honda. Cocina."], 1], "a note that cannot be read may be secret: it does not go");
      equal(Array.from(new Set(F.log.modes)), ["read"], "the only permission used is that of reading");

      // A folder that takes long
      let release;
      F.slow = new Promise((ok) => { release = ok; });
      F.put("Gente/Mara Vell.md", "Cocina muy bien.");
      const late = await ask("¿Mara Vell?");
      release(); F.slow = null;
      equal([late.reason, late.text, await titles("¿Mara Vell?")], ["reading", "", ["Gente/Mara Vell.md"]], "if reading takes too long, the request goes without notes, and the next one has them");
      F.slow = new Promise((ok) => { release = ok; });
      F.put("Gente/Mara Vell.md", "Cocina bien.");
      const during = ask("¿Mara Vell?");
      await V.exclude("g", "Gente", true);
      release(); F.slow = null;
      equal([(await during).text, (await titles("¿Mara Vell?"))], ["", []], "a folder excluded while its notes were being read is already out");

      // Changing and disconnecting
      const another = fakeVault("Otra", { "Gente/Mara Vell.md": "x", "Z.md": "x" }), third = fakeVault("Tercera", { "Zafiro.md": "x" });
      await V.connect("g", F.dir);
      const same = (await V.status("g")).excluded;
      await V.connect("g", another.dir);
      const other = (await V.status("g")).excluded;
      await V.connect("g", third.dir);
      equal([same, other, (await V.status("g")).excluded], [["Gente"], ["Gente"], []], "choosing the same folder keeps what was excluded; another one, only what it also has");
      await V.disconnect("g");
      equal([await V.status("g"), (await ask("Zafiro")).text], [null, ""], "disconnecting forgets the folder");
      await V.connect("g", third.dir);
      N.vault = V; N.Game.deleteForever("g"); await V.disconnect("nadie");
      equal(await V.status("g"), null, "deleting the game for good forgets it too");

      // Many notes
      const big = {};
      for (let i = 0; i < 1000; i++) big["Carpeta " + (i % 25) + "/Persona Número" + i + ".md"] = "---\ntags: [pnj]\naliases: [Apodo" + i + "]\n---\n# Persona\n" + "Texto con [[enlaces]] y **formato** para limpiar. ".repeat(40) + "\n## Rincón " + i + "\nAlgo.";
      const B = fakeVault("Grande", big), W = N.createVault({ timeLimit: 60000 });
      await W.connect("grande", B.dir);
      const t0 = performance.now(); await W.prepare("grande");
      const t1 = performance.now(); B.log.reads.length = 0;
      const found = await W.find("grande", [{ text: "¿Qué quiere Apodo777?", weight: 3 }], [], T);
      const t2 = performance.now();
      equal([found.used.map((x) => x.title), B.log.reads.length, t1 - t0 < 5000, t2 - t1 < 500], [["Persona Número777"], 1, true, true], "with 1000 notes it answers at once and reads only the one it needs");
      big["Aparte.md"] = "Nada. Dorian Pike cruzó el río. Nada más.";
      const M = fakeVault("Grande", big), X = N.createVault({ timeLimit: 60000 });
      await X.connect("grande2", M.dir); await X.prepare("grande2");
      M.log.reads.length = 0;
      const t3 = performance.now(), inText = await X.find("grande2", [{ text: "¿Quién es Dorian Pike?", weight: 3, question: true }], [], T), t4 = performance.now();
      equal([inText.used.map((x) => x.text), M.log.reads.length, t4 - t3 < 500], [["Dorian Pike cruzó el río."], 1, true], "looking in the text of 1000 notes is also fast, and reads again only the one that mentions it");
      // The same, with a scene that names several of them, all long.
      const PLACES = { es: ["¿Qué pasa?", "Estoy con Apodo1, Apodo2 y Apodo3 en la Aldea Honda."], en: ["What happens?", "I am with Apodo1, Apodo2 and Apodo3 in Aldea Honda."] };
      big["Aldea Honda.md"] = "Una aldea. " + "Hay niebla y casas de piedra por todos lados. ".repeat(80); big["Aldea Oculta.md"] = "#secreto";
      for (let i = 0; i < 60; i++) big["Cerro " + i + "/Cerro Alto.md"] = Array.from({ length: 60 }, (x, k) => "Piedra " + i + " " + k + " del cerro pelado.").join(" ");
      let inScene = 0;
      for (const language of ["es", "en"]) {
        const S = fakeVault("Grande", big), Y = N.createVault({ timeLimit: 60000 }), TL = N.language.textsIn(language), [question, premise] = PLACES[language], game = "grande-" + language;
        const sources = [{ text: question, weight: 3, question: true }, { text: premise, weight: 1 }];
        await Y.connect(game, S.dir); await Y.prepare(game);
        S.log.reads.length = 0;
        const t5 = performance.now(), several = await Y.find(game, sources, [], TL);
        inScene = Math.max(inScene, performance.now() - t5);
        equal([several.used.map((x) => x.title).sort(), several.left, several.more, S.log.reads.length, inScene < 500], [["Aldea Honda", "Persona Número1", "Persona Número2", "Persona Número3"], [], 0, 4, true], "the whole scene with 1000 notes is also fast, and reads again only those four («" + language + "»)");
        const t6 = performance.now(), lots = await Y.find(game, sources.concat({ text: "Cerro Alto, Aldea Oculta", weight: 0.9 }), [], TL);
        equal([lots.used.length + lots.left.length + lots.more, lots.more > 0, lots.text.length <= N.notes.LIMITS.total, lots.left.some((x) => /Oculta/.test(x.title)), performance.now() - t6 < 1000], [64, true, true, false, true], "if dozens are named, those that were not read are counted («" + language + "»)");
        // The tag is added just when it is going to be read, once the list of notes has already been made.
        let first = true;
        S.put("Aldea Honda.md", "Una aldea. " + "Hay niebla. ".repeat(300));
        await Y.prepare(game);
        S.onRead = (path) => { if (first && path === "Aldea Honda.md") { first = false; return "#secreto"; } };
        const hidden = await Y.find(game, sources.concat({ text: "Cerro Alto", weight: 1 }), [], TL);
        equal([first, hidden.used.concat(hidden.left).some((x) => /Honda/.test(x.title)), /niebla|Honda/.test(hidden.text)], [false, false, false], "a note that has just become secret is not named among those without room («" + language + "»)");
      }
      console.info("1000 notas, escena con cuatro: " + Math.round(inScene) + " ms");
      console.info("1000 notas en memoria: índice " + Math.round(t1 - t0) + " ms, pedido " + Math.round(t2 - t1) + " ms, menciones " + Math.round(t4 - t3) + " ms");
    } finally { N.storage = real; N.vault = realVault; }

    // What stays in the browser: with a real (empty, private) folder of the browser, which is not one of the computer.
    let own = null;
    try { own = await navigator.storage.getDirectory(); } catch (e) { skip("Obsidian notes: what is saved in the browser (the folder has to be served)"); }
    if (own) {
      const base = "narrador-pruebas-notas-" + Date.now(), openItems = [];
      const open = async () => { const S = N.createStorage({ base, ls: smallBox() }); openItems.push(S); await S.start(); return S; };
      try {
        N.storage = await open();
        const V = N.createVault(), kept = await V.connect("g", own);
        await V.exclude("g", "DM", true);
        const status = await V.status("g");
        N.storage.close(); N.storage = await open();
        equal([kept, (await N.createVault().status("g")).excluded, status.excluded, N.storage.keys(), N.storage.space()], [true, ["DM"], ["DM"], [], []], "the folder and what is excluded are remembered on opening it again, apart from the games and from what is copied to their folder");
        await V.disconnect("g");
        equal(await V.status("g"), null, "…until it is disconnected");
      } finally { for (const S of openItems) S.close(); indexedDB.deleteDatabase(base); N.storage = real; }
    }
  }

  async function testQuery() {
    section("Interpret with AI (with a fake function)");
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
    equal([c.avisos.length, c.avisos[0].includes("'cosa' no existe (persona, gancho, lugar, objeto, conversacion, suceso, oraculo, rumor, tono)"), "tipo_interpretacion" in c.tablas.raro, c.tablas.quien.tipo_interpretacion], [1, true, false, "persona"], "type of a table: one that does not exist gives a notice and is not used");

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
    equal([Object.keys(d), d.tipo, d.idioma, d.pregunta, d.palabras], [["tipo", "idioma", "contexto", "hechos", "pregunta", "palabras"], "persona", "es", "¿Quién es General Murk?", ["Uno", "Dos"]], "data: type, language, context, facts, question and words (without mention symbols)");
    const fromBeforeLanguage = N.language.current;
    try { equal(["es", "en"].map((i) => { N.language.current = i; return [CO.data(p, Object.assign({}, c, { idioma: "en" }), e).idioma, data(e).idioma]; }), [["en", "es"], ["en", "es"]], "language: that of the game, whatever that of the interface is"); }
    finally { N.language.current = fromBeforeLanguage; }
    equal(d.hechos, ["Escena 2 (esperada): escapo con Nimbra", "¿Nos siguen? → Sí, y… → Nos sigue la guardia de General Murk.", "Nos metemos en el Faro viejo"],
      "facts: those of this scene up to the roll, in order and with the interpretations; without what was discarded, another scene's or what came after");
    const lines = d.contexto.split("\n");
    equal(lines.slice(0, 2), ["Nota «La traición»: General Murk vendió el puerto.", "General Murk (PNJs). Oficio: Soldado. Notas: Manda la guardia. Conexiones: Nimbra (enemigo)."], "context: first, the general note; then, the main one involved with their sheet");
    equal([lines.filter((x) => x.includes("La traición")).length === 1, lines.some((x) => x === "Nimbra (PNJs). Espía de la reina."), d.contexto.includes("Resultado completo")], [true, true, false],
      "context: then, the rest ordered by the Hints, without repeating the general note; the result is not repeated if it is only the words");
    equal([JSON.stringify(d).includes("ya lo escribí"), JSON.stringify(p.datos) === before], [false, true], "data: it does not send what was already written in that same roll, and building it does not touch the game");

    const o = data(play("¿Es una trampa?", "Sí, pero…", [["oraculo", "Sí, pero…"]]));
    equal(["tipo" in o, o.palabras], [false, ["Sí, pero…"]], "without a type, it is not sent; if the roll gives no words, the result goes");
    const m = data(play("Sala", "Chica. Hay: Uno.", [["medida", "Chica"], ["pal", "Uno"]]));
    equal([m.palabras, m.contexto.split("\n")[1] === "Resultado completo: Chica. Hay: Uno.", data(play("", "Uno", [["idea", "Uno"]], { interpretacion: "Idea suelta" })).pregunta], [["Uno"], true, "Idea suelta"],
      "a result that says more than the words goes whole, after the general note; without a written question, the tag goes");
    equal([data(play("a", "b", [["giro", "Uno"], ["pal", "Dos"]])).tipo, data(play("a", "b", [["giro", "Uno"], ["quien", "Dos"]])).tipo], ["gancho", undefined], "type: the one declared by the tables of the roll; if they declare two different ones, none");

    // The limits
    for (let i = 1; i <= 40; i++) p.annotate({ tipo: "nota", texto: "Hecho " + i + ": " + "pasa algo ".repeat(30) });
    p.edit("pnjs", murk.id, { notas: "Manda la guardia. ".repeat(100) });
    for (let i = 1; i <= 60; i++) p.add("pnjs", { nombre: "Vecino del puerto número " + i });
    const l = data(play("¿Qué quiere @General_Murk?", "Uno. " + "Y algo más. ".repeat(100), [["quien", "Uno"]]));
    const sum = l.hechos.join("").length;
    equal([sum <= CO.LIMITS.hechos, sum > CO.LIMITS.hechos - 500, l.hechos[0].startsWith("Escena 2"), l.hechos[l.hechos.length - 1].startsWith("Hecho 40:")], [true, true, true, true], "limit of facts: the start of the scene and the most recent ones stay");
    equal([l.contexto.length <= CO.LIMITS.contexto, l.contexto.indexOf("General Murk (PNJs)") > 0, l.contexto.split("\n")[1].length <= CO.LIMITS.resultado + 20], [true, true, true], "limit of context: a very long result does not hide the sheet of the one involved");

    testGeneralNotes(c);
    await testQueryLanguage();
    testOtherNames();
    testScenePremise();
    testRepeatedFacts();

    // The request
    const requests = [];
    delete N.interpretation;
    const without = CO.hasAny();
    N.interpretation = { interpret: (requestedData, options) => new Promise((ok, failure) => requests.push({ datos: requestedData, opciones: options, ok, falla: failure })) };
    equal([without, CO.hasAny()], [false, true], "without js/interpretation.js there is no request");
    equal([CO.DEFAULTS.activa, CO.DEFAULTS.direccion, CO.DEFAULTS.modelo], [false, "http://localhost:1234", "google/gemma-4-12b"], "it comes turned off");
    let changes = 0;
    const real = N.storage;
    N.storage = N.createStorage({ ls: smallBox() });
    try {
      const G = p.datos.id, store = N.createProposals();
      const q = CO.create(store, () => changes++), op = { activa: true, direccion: "http://localhost:1234", modelo: "prueba" };
      const free = { waiting: false, propuesta: "", error: "" };
      const saved = JSON.stringify(p.datos);
      let asks = q.ask(G, e.id, d, op);
      const trimmed = (i) => requests[i].opciones.abortSignal.aborted;
      equal([q.of(G, e.id).waiting, q.of(G, "otra"), q.of("otra partida", e.id), Object.keys(requests[0].opciones), requests[0].opciones.direccion, requests[0].opciones.modelo, requests[0].datos === d, changes],
        [true, free, free, ["direccion", "modelo", "abortSignal"], "http://localhost:1234", "prueba", true, 1], "asking: it waits (only in that roll of that game) and sends the data, the address, the model and the signal");
      equal([requests[0].opciones.abortSignal instanceof AbortSignal, trimmed(0)], [true, false], "the signal works for `fetch`, and while it waits it cuts nothing");
      requests[0].ok("  Murk es su padre.  "); await asks;
      equal(q.of(G, e.id), { waiting: false, propuesta: "Murk es su padre.", error: "" }, "the answer is left as a proposal");
      equal([JSON.stringify(p.datos) === saved, p.exportGame().includes("Murk es su padre"), N.hints.toText(N.hints.build(p, c, e)).includes("Murk es su padre")], [true, false, false], "a proposal not chosen is not in the game, nor on exporting, nor in the Hints");
      asks = q.ask(G, e.id, d, op); requests[1].falla(new Error("El servidor está apagado.")); await asks;
      equal(q.of(G, e.id), { waiting: false, propuesta: "Murk es su padre.", error: "El servidor está apagado." }, "if «Another» fails: the error message is seen and the earlier proposal stays");
      asks = q.ask(G, e.id, d, op); q.cancel(G, e.id); requests[2].ok("Tarde"); await asks;
      equal(q.of(G, e.id), { waiting: false, propuesta: "Murk es su padre.", error: "" }, "canceling: what arrives later is ignored");
      // Like `fetch`: on being cut, it fails
      const likeFetch = { interpret: (x, o) => new Promise((ok, failure) => o.abortSignal.addEventListener("abort", () => failure(new DOMException("Se cortó", "AbortError")))) };
      const fromBefore = N.interpretation;
      N.interpretation = likeFetch;
      asks = q.ask(G, e.id, d, op); q.cancel(G, e.id); changes = 0; await asks;
      equal([q.of(G, e.id), changes], [{ waiting: false, propuesta: "Murk es su padre.", error: "" }, 0], "canceling: the error caused by the cut is not shown and nothing is drawn again");
      N.interpretation = fromBefore;
      equal([trimmed(0), trimmed(1), trimmed(2)], [false, false, true], "canceling cuts the request in progress; those already finished, no");
      p.saveMeaning(e.id, q.of(G, e.id).propuesta); q.discard(G, e.id);
      equal([e.significado, q.of(G, e.id), N.hints.toText(N.hints.build(p, c, e)).includes("Murk es su padre")], ["Murk es su padre.", free, true], "using: it is saved as the player's interpretation, and only then do the Hints read it");
      p.saveMeaning(e.id, "Murk es su tío.");
      equal(e.significado, "Murk es su tío.", "once used, it is edited like any other");
      asks = q.ask(G, e.id, d, op); requests[3].ok("Otra más"); await asks; q.discard(G, e.id);
      equal([q.of(G, e.id), e.significado], [free, "Murk es su tío."], "discarding: the proposal goes away and what is saved does not change");
      asks = q.ask(G, e.id, d, op); const asks2 = q.ask(G, "otra", d, op), asks3 = q.ask("otra partida", e.id, d, op);
      requests[5].ok("De la segunda"); requests[6].ok("De otra partida"); requests[4].ok("De la primera"); await asks; await asks2; await asks3;
      equal([q.of(G, e.id).propuesta, q.of(G, "otra").propuesta, q.of("otra partida", e.id).propuesta, trimmed(4), trimmed(5), trimmed(6)], ["De la primera", "De la segunda", "De otra partida", false, false, false],
        "a request in another roll or in another game does not cut the earlier one, and each answer stays in its own");
      q.discard(G, e.id);
      asks = q.ask(G, e.id, d, op); q.discard(G, e.id); requests[7].falla(new Error("Tarde")); await asks;
      equal([trimmed(7), q.of(G, e.id)], [true, free], "discarding while waiting also cuts the request, and a late error is not shown");
      asks = q.ask(G, e.id, d, op); const asks4 = q.ask("otra partida", e.id, d, op); q.cancelAll(); requests[8].ok("Tarde"); requests[9].ok("Tarde"); await asks; await asks4;
      equal([trimmed(8), trimmed(9), q.of(G, e.id), q.of("otra partida", e.id).propuesta], [true, true, free, "De otra partida"], "turning the AI off cuts every request, and the proposals already there stay");
      asks = q.ask(G, e.id, d, op); store.forget(G, [e.id]); requests[10].ok("Tarde"); await asks;
      const asks5 = q.ask("otra partida", e.id, d, op); store.forget("otra partida"); requests[11].ok("Tarde"); await asks5;
      equal([trimmed(10), q.of(G, e.id), trimmed(11), q.of("otra partida", e.id)], [true, free, true, free], "deleting the roll or its game while waiting cuts the request, and nothing is left of it");
      asks = q.ask(G, e.id, d, op); requests[12].ok("   "); await asks;
      N.interpretation = { interpret: () => { throw new Error("Falta el modelo."); } };
      const emptyOne = q.of(G, e.id);
      await q.ask(G, e.id, d, op);
      equal([emptyOne.propuesta, !!emptyOne.error, q.of(G, e.id).error], ["", true, "Falta el modelo."], "an empty answer is an error; one thrown on calling is also shown");
      // What is sent may have to be prepared first (the player's notes).
      const sentSoFar = [];
      N.interpretation = { interpret: async (x) => { sentSoFar.push(x); return "Idea"; } };
      let ready;
      const later = () => new Promise((ok) => { ready = ok; });
      asks = q.ask(G, e.id, later, op);
      const waits = q.of(G, e.id).waiting;
      ready({ data: { a: 1 }, notice: "permission" }); await asks;
      equal([waits, sentSoFar, q.of(G, e.id)], [true, [{ a: 1 }], { waiting: false, propuesta: "Idea", error: "", notice: "permission" }], "while it is being prepared it waits; what has to be told comes with the answer");
      q.cancel(G, e.id);
      equal(q.of(G, e.id).notice, "permission", "closing the box does not take it away: it is about the proposal that stays");
      asks = q.ask(G, e.id, later, op); q.cancel(G, e.id); ready({ data: { a: 2 } }); await asks;
      asks = q.ask(G, e.id, later, op); q.cancelAll(); ready({ data: { a: 3 } }); await asks;
      equal([sentSoFar.length, q.of(G, e.id)], [1, { waiting: false, propuesta: "Idea", error: "" }], "canceled (or with the AI turned off) while it was being prepared, nothing is sent");
    } finally { N.storage = real; }
    await testQueryNotes(p, c, murk);

    // The app's tables
    if (!["pnj", "palabras"].every((id) => N.packs.available.has(id))) { skip("Types of the app's tables: packs are missing"); return; }
    const expectedOnes = ["pn_apariencia:persona", "pn_identidad:persona", "pn_motivaciones:persona", "pn_personalidad:persona", "pn_planteo:conversacion", "pn_tema:conversacion",
      "pt_ciudades:lugar", "pt_giros:gancho", "pt_lugares:lugar", "pt_mazmorras:lugar", "pt_objetos:objeto", "pt_poderes:objeto", "pt_tono:tono", "pt_trampas:objeto"];
    for (const suffix of ["", "-en"]) {
      const ids = ["basico", "palabras", "pnj"].map((x) => x + suffix);
      if (!ids.every((id) => N.packs.available.has(id))) { skip("Types of the app's tables: the English packs are missing"); continue; }
      const cp = N.packs.combine(ids), pp = testGame(ids);
      pp.useContent(cp);
      equal(Object.values(cp.tablas).filter((t) => t.tipo_interpretacion).map((t) => t.id + ":" + t.tipo_interpretacion).sort(), expectedOnes, "types of the app's tables («" + cp.idioma + "»)");
      const r = await new N.Engine(cp, pp, fakeUi([])).execute("pn_conversacion", { pnj: "Ana" });
      const x = CO.data(pp, cp, pp.annotate({ tipo: "jugada", texto: "", lineas: r.lineas, rastro: { tiradas: r.tiradas, elegidos: r.elegidos } }));
      equal([x.tipo, x.idioma], ["conversacion", cp.idioma], "a real conversation sends its type and its language («" + cp.idioma + "»)");
    }
    await testProposals();
    await testActionTypes();
    await testTypesOfTheApp();
    await testEventBesides();
  }

  // The player's Obsidian notes inside what is sent. The game is the one of `testFakeQuery`, with its limits already full.
  async function testQueryNotes(p, c, murk) {
    const CO = N.query, real = N.storage, filler = "Relleno de la nota sin nada nuevo. ".repeat(80);
    N.storage = N.createStorage({ ls: smallBox() });
    try {
      const F = fakeVault("Campaña", {
        "General Murk.md": "Tiene un mapa tatuado.\n" + filler, "Nimbra.md": "Canta.", "Cala Honda.md": "Agua tibia.", "Torre Gris.md": "Está torcida. " + filler, "Vado Hondo.md": "Se inunda. " + filler,
        "Isla Lejana.md": "Nadie va.", "Duque Orsini.md": "#secreto\nEs el asesino.",
      });
      const V = N.createVault(), id = p.datos.id;
      await V.connect(id, F.dir);
      const roll = (text, outcome) => p.annotate({ tipo: "jugada", texto: text, lineas: [{ tipo: "narrado", texto: outcome }], rastro: { tiradas: [{ tabla: "quien", tablaNombre: "quien", cruzada: false, palabras: true, id: "", texto: outcome, nota: "" }], elegidos: [] } });
      const ask = async (e) => {
        const r = CO.request(p, c, e), notes = await V.find(id, r.sources, [r.data.contexto].concat(r.data.hechos), N.language.textsIn(c.idioma));
        return { before: r.data, notes, data: CO.withNotes(r.data, notes.text) };
      };
      p.annotate({ tipo: "nota", texto: "Pasamos por la Isla Lejana." });
      for (let i = 0; i < 4; i++) p.annotate({ tipo: "nota", texto: i === 1 ? "Cruzamos el Vado Hondo." : "Seguimos viaje " + i + "." });
      p.editContext(p.addContext({ titulo: "Mundo", texto: "Todo es niebla y sal. ".repeat(200) }).id, { siempre: true });
      const y = await ask(roll("¿Llueve?", "Llueve"));
      equal([y.notes.used.map((n) => n.title), y.notes.text.includes("Se inunda.")], [["Nimbra", "Vado Hondo"], true], "notes: those named in the premise and in the most recent part of the scene, not those of long ago");
      // The premise, whole and however many things have happened since, with everything that is sent.
      const premise = "Torre Gris, Vado Hondo y Nimbra. " + "Caminamos sin hablar entre la niebla. ".repeat(15) + "Al final se ve la Isla Lejana, y el Duque Orsini.", sceneBefore = p.openScene({ expectativa: premise, tipo: "esperada" });
      for (let i = 0; i < 6; i++) p.annotate({ tipo: "nota", texto: "Otro paso " + i + "." });
      const far = await ask(roll("¿Qué pasa?", "Nada"));
      equal([!!sceneBefore, far.notes.used.map((n) => n.title).sort(), far.notes.left, /Orsini/.test(JSON.stringify(far.notes.used))], [true, ["Isla Lejana", "Nimbra", "Torre Gris", "Vado Hondo"], [], false], "notes: all those of the premise, even if it is long and the scene is already well on; never the secret one");
      const e = roll("¿Qué esconde @General_Murk en la Torre Gris con el Duque Orsini?", "Cala Honda");
      const x = await ask(e);
      equal(x.notes.used.map((n) => n.title).slice(0, 3), ["General Murk", "Torre Gris", "Cala Honda"], "first those named in the question (also with a mark) and then in the result; not the secret one");
      equal([x.data.contexto.startsWith(x.before.contexto + "\n"), x.data.contexto.length - x.before.contexto.length <= N.notes.LIMITS.total + 1, x.before.contexto.length > CO.LIMITS.contexto - 30], [true, true, true], "with the context full, the notes go below and take nothing out of it");
      equal([JSON.stringify(x.data.hechos) === JSON.stringify(x.before.hechos), Object.keys(x.data).join() === Object.keys(x.before).join(), x.data.contexto.split("\n").filter((l) => l.startsWith("Nota «Mundo»: Todo es niebla")).length], [true, true, 1], "the facts, the general note and the parts of the request stay the same");
      const saved = [JSON.stringify(p.datos), p.exportGame(), N.storage.keys().map((k) => N.storage.read(k)).join()].join();
      equal(["tatuado", "torcida", "Agua tibia", "Campaña", "Se inunda"].filter((t) => saved.includes(t)), [], "the text of the notes is not in the game, nor on exporting it, nor saved in the browser");
      F.permission = "prompt";
      const z = await ask(e);
      equal([z.notes.reason, z.data === z.before], ["permission", true], "without permission, the request is the usual one");
    } finally { N.storage = real; }
  }

  // The proposals and the texts without saving: each one in its roll until it is decided, in this browser and outside the game.
  async function testProposals() {
    const TEXTS = {
      es: { question: "¿Quién es?", idea: "Es la hermana de Rhan.", idea2: "Vino a cobrar.", draft: "Creo que miente" },
      en: { question: "Who is it?", idea: "It is Rhan's sister.", idea2: "They came to collect.", draft: "I think they lie" },
    };
    const earlier = { storage: N.storage, proposals: N.proposals, language: N.language.current };
    try {
      for (const language of ["es", "en"]) {
        const t = TEXTS[language], say = (text) => "«" + language + "»: " + text;
        N.language.current = language;
        const box = smallBox(), key = (g) => "narrador.propuestas." + g.datos.id;
        // As when the page is loaded again: only what was saved is left.
        const reload = () => { N.storage = N.createStorage({ ls: box }); N.proposals = N.createProposals(); };
        reload();
        const c = N.packs.combineData([{ formato: 1, id: "propuestas", nombre: "P", version: "0", idioma: language, estado: { listas: {} },
          tablas: { quien: { nombre: "Q", tipo: "simple", dado: "d2", palabras: true, lista: ["Uno", "Dos"] } } }]);
        const newOne = (name) => { const g = N.Game.createNew(name, []); g.useContent(c); g.openScene({ expectativa: "", tipo: "" }); return g; };
        const roll = (g, word) => g.annotate({ tipo: "jugada", texto: t.question, lineas: [{ tipo: "narrado", texto: word }], rastro: { tiradas: [{ tabla: "quien", tablaNombre: "Q", palabras: true, id: "", texto: word, nota: "" }], elegidos: [] } });
        const of = (g, e) => { const x = N.proposals.of(g.datos.id, e.id); return [x.propuesta, x.borrador]; };
        const g1 = newOne("Una"), g2 = newOne("Otra"), a = roll(g1, "Uno"), before = JSON.stringify(g1.datos);
        N.proposals.save(g1.datos.id, a.id, "propuesta", t.idea);
        N.proposals.save(g1.datos.id, a.id, "borrador", t.draft);
        equal([JSON.stringify(g1.datos), box.m.get("narrador.partida." + g1.datos.id)], [before, before], say("a proposal does not touch the game, nor what is saved of it"));

        // Another roll, a reload and another game
        const b = roll(g1, "Dos");
        N.proposals.save(g1.datos.id, b.id, "propuesta", t.idea2);
        g1.discard(a.id);   // «Roll again» crosses it out
        equal([of(g1, a), of(g1, b)], [[t.idea, t.draft], [t.idea2, ""]], say("another roll does not take it away, not even «Roll again»: there is one in each"));
        reload();
        equal([of(g1, a), of(g1, b)], [[t.idea, t.draft], [t.idea2, ""]], say("after reloading, they are still there"));
        const opened = N.Game.open(g2.datos.id);
        equal([of(opened, a), of(N.Game.open(g1.datos.id), a)], [["", ""], [t.idea, t.draft]], say("in another game it is not seen, even with the same roll; on going back, it is there"));

        // What is exported, what is sent and the Hints
        const has = (text) => [t.idea, t.idea2, t.draft].some((x) => text.includes(x));
        const e = roll(g1, "Uno"), sent = N.query.data(g1, c, e);
        const file = g1.exportGame(), copy = N.Game.saveAsNew(file, "Copia");
        equal([has(file), has(box.m.get("narrador.partida." + g1.datos.id)), of(N.Game.open(copy), a), has(N.Game.fromJson(file).exportGame())], [false, false, ["", ""], false], say("it is not in the exported file, nor in the game saved from it"));
        equal([has(JSON.stringify(sent)), sent.hechos, has(JSON.stringify(N.hints.build(g1, c, e))), has(N.hints.toText(N.hints.build(g1, c, b)))], [false, [], false, false], say("it is not sent among the facts nor does it appear in the Hints"));
        g1.saveMeaning(b.id, N.proposals.of(g1.datos.id, b.id).propuesta);
        N.proposals.save(g1.datos.id, b.id, "propuesta", "");
        equal([of(g1, b), N.query.data(g1, c, e).hechos.some((x) => x.endsWith(t.idea2)), Object.keys(JSON.parse(box.m.get(key(g1))))], [["", ""], true, [a.id]], say("once used, it is a fact and stops being a proposal"));

        // Deleting
        N.proposals.save(g1.datos.id, e.id, "propuesta", t.idea);
        g1.deleteFromJournal(a.id);
        equal([of(g1, a), of(g1, e)], [["", ""], [t.idea, ""]], say("deleting a roll deletes its proposal and what was written, and no other"));
        reload();
        equal(of(g1, a), ["", ""], say("nor does it come back on reloading"));
        g1.deleteFromJournal(g1.datos.diario.find((x) => x.tipo === "escena").id);
        equal([of(g1, e), box.m.has(key(g1))], [["", ""], false], say("deleting the scene deletes those of its rolls; without any, nothing is left saved"));
        const f = roll(g2, "Uno");
        N.proposals.save(g2.datos.id, f.id, "propuesta", t.idea);
        N.Game.remove(g2.datos.id);
        reload();
        const inTrash = of(g2, f);
        N.Game.restore(g2.datos.id);
        const restored = of(g2, f);
        N.Game.remove(g2.datos.id); N.Game.saveAsNew(g2.exportGame(), "Otra", g2.datos.id); N.Game.deleteForever(g2.datos.id);
        const stillInList = of(g2, f);
        N.Game.remove(g2.datos.id); N.Game.deleteForever(g2.datos.id);
        equal([inTrash, restored, stillInList, of(g2, f), box.m.has(key(g2))], [[t.idea, ""], [t.idea, ""], [t.idea, ""], ["", ""], false],
          say("in the trash the game keeps them; deleting it for good deletes them, unless the same game is in the list again"));

        // A browser that does not save, and something damaged
        const x = roll(g1, "Uno"), fail = () => { throw new DOMException("No", "QuotaExceededError"); };
        N.storage = N.createStorage({ ls: Object.assign(smallBox(), { setItem: fail, removeItem: fail, getItem: fail }) }); N.proposals = N.createProposals();
        N.proposals.save(g1.datos.id, x.id, "propuesta", t.idea);
        const inMemory = of(g1, x);
        N.proposals.forget(g1.datos.id, [x.id]);
        equal([inMemory, of(g1, x)], [[t.idea, ""], ["", ""]], say("if the browser does not let it be saved, it goes on in memory"));
        N.storage = N.createStorage({ ls: smallBox({ [key(g1)]: "{ roto" }) }); N.proposals = N.createProposals();
        equal(of(g1, x), ["", ""], say("if what is saved is damaged, it starts empty"));
      }
    } finally { N.storage = earlier.storage; N.proposals = earlier.proposals; N.language.current = earlier.language; }
  }

  // `tipo_interpretacion` declared by an action (a procedure or a step), with an invented pack.
  async function testActionTypes() {
    const simple = (type) => Object.assign({ tipo: "simple", dado: "d2", palabras: true, lista: ["Uno", "Dos"] }, type ? { tipo_interpretacion: type } : {});
    const yesNo = { tipo: "cruzada", dado: "d2", ejes: [{ id: "p", valores: ["x"] }], resultados: [{ id: "si", texto: "Sí", rangos: { x: "1" } }, { id: "no", texto: "No", rangos: { x: "2" } }] };
    const roll = (table, type) => Object.assign({ tirar: table, guardar: "r" }, table === "moneda" ? { ejes: { p: "'x'" } } : {}, type ? { tipo_interpretacion: type } : {});
    const c = N.packs.combineData([{
      formato: 1, id: "tipos-prueba", nombre: "Tipos", version: "0",
      estado: { listas: { pnjs: { texto: "PNJs", mencion: "@" } } },
      tablas: { quien: simple("persona"), giro: simple("gancho"), pal: simple(), moneda: yesNo, medida: { tipo: "simple", dado: "d2", respuesta: true, lista: ["Chica", "Grande"] } },
      procedimientos: {
        sin: { pasos: [roll("quien")] }, dos: { pasos: [roll("quien"), roll("giro")] },
        accion: { tipo_interpretacion: "rumor", pasos: [roll("quien"), roll("giro")] },
        paso: { pasos: [roll("quien", "tono")] },
        adentro: { tipo_interpretacion: "rumor", pasos: [roll("pal"), { llamar: "paso" }] },
        despues: { pasos: [{ llamar: "accion" }, roll("pal")] },
        rama: { tipo_interpretacion: "oraculo", pasos: [roll("moneda"), { decir: "Pasa: {r.texto}." }, { si: "r.id == 'si'", entonces: [{ llamar: "sin", tipo_interpretacion: "suceso" }] }] },
        moneda_sola: { pasos: [roll("moneda"), { decir: "{r.texto}." }] },
        moneda_y_palabras: { pasos: [{ llamar: "rama" }, roll("pal")] },
        medidas: { tipo_interpretacion: "lugar", pasos: [roll("medida")] },
        malo: { tipo_interpretacion: "cosa", pasos: [roll("quien", "otra")] },
      },
    }]);
    equal([c.avisos.length, c.avisos.some((x) => x.includes("malo") && x.includes("'cosa'")), c.avisos.some((x) => x.includes("malo") && x.includes("'otra'"))], [2, true, true], "type of an action: one that does not exist gives a notice, in the procedure and in the step");
    const p = testGame(["tipos-prueba"]);
    p.useContent(c);
    const run = async (proc, rolls) => { sequence(rolls); const r = await new N.Engine(c, p, fakeUi([])).execute(proc, {}); return Object.assign(N.query.data(p, c, p.annotate({ tipo: "jugada", texto: "¿?", lineas: r.lineas, rastro: { tiradas: r.tiradas, elegidos: [] } })), { rolls: r.tiradas }); };
    const type = async (proc, rolls) => (await run(proc, rolls)).tipo;
    equal([await type("sin", [1]), await type("dos", [1, 1]), "tipo" in (await run("sin", [1])).rolls[0]], ["persona", undefined, false], "without a type in the action: that of its tables, as always, and nothing new is saved");
    equal([await type("accion", [1, 1]), await type("paso", [1])], ["rumor", "tono"], "the action's type (in the procedure or in the step) wins over that of its tables");
    equal([await type("adentro", [1, 1]), await type("despues", [1, 1, 1])], ["tono", "rumor"], "one action inside another: the inner one's; when it ends, its type does not pass on to the rest");
    const no = await run("rama", [2]);
    equal([await type("rama", [1, 1]), no.tipo, no.palabras, await type("moneda_sola", [2]), await type("moneda_y_palabras", [2, 1])], ["suceso", "oraculo", ["Pasa: No."], undefined, undefined],
      "a step can change the type according to what came up; `oraculo` goes only if nothing else came up to interpret");
    equal([await type("medidas", [1]), await type("malo", [1])], [undefined, "persona"], "what is already an answer has no type; one that does not exist does not count");
    equal(N.query.data(p, c, p.annotate({ tipo: "jugada", texto: "", lineas: [], rastro: { tiradas: [{ tabla: "quien", tablaNombre: "quien", cruzada: false, palabras: true, id: "", texto: "Uno", nota: "" }], elegidos: [] } })).tipo, "persona", "an entry from before, without the type in its rolls, goes on with that of its tables");
    U.randomSource = null;
  }

  // Which type each roll of the app's packs sends, in both languages.
  async function testTypesOfTheApp() {
    const PACKS = ["basico", "palabras", "pnj", "exploracion", "aventuras"];
    for (const suffix of ["", "-en"]) {
      const ids = PACKS.map((x) => x + suffix);
      if (!ids.every((id) => N.packs.available.has(id))) { skip("Types of the app's rolls: packs are missing"); continue; }
      const c = N.packs.combine(ids), of = " («" + c.idioma + "»)", en = suffix === "-en";
      const answer = (id) => c.tablas.oraculo.resultados.find((x) => x.id === id).texto;
      const options = {};
      const hex = (g, feature, more) => g.add("lugares", { nombre: "Valle", campos: Object.assign({ tipo: "casilla", codigo: "0101", terreno: "bosque", principal: feature }, more) });
      // Runs several procedures and joins them in one entry, like a held result with «Does anything happen?».
      const run = async (steps, rolls, prepare, each) => {
        const g = testGame(ids);
        g.useContent(c);
        Object.assign(g.datos.opciones, options);
        if (prepare) prepare(g);
        if (Array.isArray(rolls)) sequence(rolls.concat(Array(20).fill(1))); else fixedDice(rolls);   // the extra ones, for the texts with variants
        const e = { tipo: "jugada", texto: "¿?", lineas: [], rastro: { tiradas: [], elegidos: [] } };
        for (const [n, [proc, entry]] of steps.entries()) {
          const r = await new N.Engine(c, g, fakeUi(proc === "as_presentar" ? ["__azar"] : [])).execute(proc, entry || {});
          e.lineas.push(...r.lineas); e.rastro.tiradas.push(...r.tiradas); e.rastro.elegidos.push(...r.elegidos);
          if (each) each(n, r.tiradas);
        }
        return N.query.data(g, c, g.annotate(e));
      };
      const half = { probabilidad: "50_50" }, YES = 70, YES_BUT = 52, NO = 30, NO_BUT = 40, DOUBLE_NO = 22;
      const types = async (list) => { const res = []; for (const x of list) res.push((await run(...x)).tipo); return res; };

      // oraculo
      const o = await run([["bas_pregunta", half]], [YES_BUT]);
      equal([o.tipo, o.palabras], ["oraculo", [en ? "Yes, but…" : "Sí, pero…"]], "oraculo: a yes or no question, with the result the player read" + of);
      for (const proc of ["vj_evento", "as_evento", "mz_evento"]) {
        const no = await run([[proc, half]], [NO_BUT]);
        equal([no.tipo, no.palabras.length, no.palabras[0].endsWith(" " + answer("no_pero") + ".")], ["oraculo", 1, true], "oraculo: " + proc + " with a no" + of);
      }

      // suceso
      const yes = (proc) => [[[proc, half]], [YES, 1, 1]];
      equal(await types([[[["bas_evento"]], 1], yes("vj_evento"), yes("as_evento"), yes("mz_evento"), [[["ex_pasa_algo"]], [1, 1]]]), Array(5).fill("suceso"), "suceso: a random event and «Does anything happen?» with a yes" + of);
      equal(await types([[[["bas_pregunta", half]], [DOUBLE_NO, 1, 1, 1]], [[["bas_escena"]], 1]]), ["suceso", "suceso"], "suceso: the event of a double and that of a scene without expectations" + of);
      options.ex_encuentro = "pn_crear_pnj";
      equal(await types([[[["vj_evento", { probabilidad: "casi_seguro" }]], 5]]), ["suceso"], "suceso: also if the option rolls something whose tables have another type" + of);
      delete options.ex_encuentro;

      // rumor and tono
      const ru = await run([["exp_rumor"]], [1, 1, 2]);
      equal([ru.tipo, ru.palabras], ["rumor", [c.tablas.pt_giros.entradas[0].texto, c.tablas.palabras_tema.entradas[0].texto]], "rumor: it no longer sends that of Plot twists" + of);
      equal(await types([[[["pt_tono"]], [1, 2]], [[["pt_giros"]], [1, 2]], [[["av_plot_point"]], [10, 1, 2]]]), ["tono", "gancho", "gancho"], "tono: the Tone table; a plot twist, which also uses it, is still a hook" + of);

      // lugar
      const river = (g) => hex(g, "rio"), enter = ["vj_entrar", { lugar: "Valle" }];
      const quiet = await run([enter, ["vj_evento", half]], [1, 2, NO], river);
      equal([(await run([enter], [1, 2], river)).tipo, quiet.tipo, quiet.palabras.length], ["lugar", "lugar", 2], "lugar: what a hex is like on entering, also if nothing happens" + of);
      equal(await types([[[enter, ["vj_evento", half]], [1, 2, YES, 3, 4], river]]), ["suceso"], "suceso: if something does happen on entering, that rules" + of);
      // If something happens, `palabras` brings only what happens; what the place is like is still in the context. Many different
      // rolls, in a hex, a settlement and a dungeon (its rooms and corridors bring words of several types, or none).
      const settle = ["as_presentar", { lugar: "Valle" }], explore = ["exp_terreno", { terreno: "bosque" }];
      for (const [name, step, event, prepare] of [["a described hex", enter, "vj_evento", river], ["an explored hex", explore, "vj_evento"], ["a settlement", settle, "as_evento", (g) => hex(g, "asentamiento")],
        ["a room", ["mz_sala"], "mz_evento"], ["a corridor", ["mz_pasillo"], "mz_evento"]]) {
        const wrong = [];
        let withPlace = 0;
        for (let seed = 1; seed <= 60; seed++) {
          let place = [], happened = [];
          const x = await run([step, [event, { probabilidad: "casi_seguro" }]], seed, prepare, (n, rolls) => {
            const texts = rolls.filter((t) => t.palabras).map((t) => t.texto);
            if (n) happened = texts; else place = texts;
          });
          if (x.tipo !== "suceso") continue;   // it came up that nothing happens
          if (place.length) withPlace++;
          const inContext = U.normalizeText(x.contexto);
          if (JSON.stringify(x.palabras) !== JSON.stringify(happened) || !place.concat(happened).every((w) => inContext.includes(U.normalizeText(w)))) wrong.push([place, x.palabras, x.contexto]);
        }
        equal([withPlace > 0, wrong.slice(0, 2)], [true, []], "suceso: in " + name + ", only the words of what happens; those of the place, in the context" + of);
      }
      const known = await run([enter, ["vj_evento", half]], [NO], (g) => hex(g, "rio", { detalle: "x" }));
      equal([known.tipo, known.palabras.length, known.palabras[0].endsWith(" " + answer("no") + "."), /\d/.test(known.palabras[0]), /\d/.test(known.contexto)], ["oraculo", 1, true, false, true],
        "oraculo: entering a hex already described where nothing happens sends only the answer; how long it takes goes in the context" + of);
      equal(await types([[[["vj_rasgo", { lugar: "Valle" }]], [1, 2], (g) => hex(g, "interes")], [[["as_presentar", { lugar: "Valle" }]], 3, (g) => hex(g, "asentamiento")]]), ["lugar", "lugar"], "lugar: a place of interest and a settlement" + of);
      // Exploring: every feature that brings words is a place; without any, there is no type.
      const bad = [], seen = new Set();
      for (let seed = 1; seed <= 60; seed++) {
        const x = await run([["exp_terreno", { terreno: "bosque" }]], seed), withWords = x.palabras.length > 1;
        seen.add(withWords);
        if (x.tipo !== (withWords ? "lugar" : undefined)) bad.push(x.tipo + ": " + x.palabras.join(" / "));
      }
      equal([seen.size, bad], [2, []], "lugar: what is found when exploring a hex" + of);

      // Without a type
      equal(await types([[[["bas_acciones"]], [1, 2]], [[["bas_descripcion"]], [1, 2]], [[["exp_campamento", half]], [YES, 1, 2]], [[["exp_campamento", half]], [NO]], [[["bas_escena", { expectativa: "x" }]], [YES]]]),
        Array(5).fill(undefined), "without a type: loose words, camping and a scene that starts as expected" + of);
    }
    U.randomSource = null;
  }

  // An answer that, besides, brings an event for a double: the answer is a fact and what is asked about is the event.
  async function testEventBesides() {
    const TEXTS = {
      es: { question: "¿Hay alguien en la taberna?", fact: "¿Hay alguien en la taberna? → No.", now: "¿Qué pasa ahora?", words: ["Ceder", "Cárcel"], also: "También salió: ",
        event: "Suceso: Se abre una oportunidad. Palabras: «Ceder / Cárcel». Un hilo encuentra un atajo, una puerta entreabierta o una ayuda inesperada." },
      en: { question: "Is there anyone in the tavern?", fact: "Is there anyone in the tavern? → No.", now: "What happens now?", words: ["Yield", "Prison"], also: "Also rolled: ",
        event: "Event: An opportunity opens up. Words: “Yield / Prison”. A thread finds a shortcut, a door left ajar or unexpected help." },
    };
    const earlier = N.language.current;
    try {
      for (const language of ["es", "en"]) {
        const ids = ["basico", "exploracion"].map((x) => x + (language === "en" ? "-en" : ""));
        if (!ids.every((id) => N.packs.available.has(id))) { skip("Event besides an answer: packs are missing"); continue; }
        N.language.current = language === "es" ? "en" : "es";   // the interface's does not matter
        const t = TEXTS[language], c = N.packs.combine(ids), say = (text) => "«" + language + "»: " + text;
        const half = { probabilidad: "50_50" }, DOUBLE_NO = 22, NO = 30, DOUBLE_YES = 77, YES = 70;
        const EVENT = [10, 14, 36];   // an opportunity, and its two words
        let p;
        const roll = async (text, steps, rolls, more) => {
          sequence(rolls.concat(Array(20).fill(1)));
          const e = Object.assign({ tipo: "jugada", texto: text, lineas: [], rastro: { tiradas: [], elegidos: [] } }, more);
          for (const [proc, entry] of steps) {
            const r = await new N.Engine(c, p, fakeUi([])).execute(proc, entry || {});
            e.lineas.push(...r.lineas); e.rastro.tiradas.push(...r.tiradas); e.rastro.elegidos.push(...r.elegidos);
          }
          return p.annotate(e);
        };
        const data = (e) => N.query.data(p, c, e);
        const newOne = () => { p = testGame(ids); p.useContent(c); p.openScene({ expectativa: "", tipo: "" }); Object.assign(p.datos.opciones, { bas_dobles: "todos" }); };

        // The real case
        newOne();
        const first = await roll(t.question, [["bas_pregunta", half]], [NO]);
        const e = await roll(t.question, [["bas_pregunta", half]], [DOUBLE_NO].concat(EVENT));
        const plain = data(first), before = JSON.stringify(p.datos), d = data(e);
        equal([d.tipo, d.pregunta, d.palabras, d.hechos, d.contexto], ["suceso", t.now, t.words, [t.fact], t.event], say("a no with an event: the answer is the last fact, the question is about the event, and the context says which one it is and explains it"));
        equal(JSON.stringify(p.datos), before, say("the game does not change"));
        equal([plain.tipo, plain.pregunta, plain.palabras.length, plain.hechos.length], ["oraculo", t.question, 1, 0], say("a no without an event goes as always"));

        // The answer is not cut
        for (let i = 1; i <= 40; i++) p.annotate({ tipo: "nota", texto: "Hecho " + i + ": " + "pasa algo ".repeat(30) });
        const long = data(await roll(t.question, [["bas_pregunta", half]], [DOUBLE_NO].concat(EVENT))).hechos;
        equal([long[long.length - 1], long[long.length - 2].startsWith("Hecho 40:"), long.join("").length <= N.query.LIMITS.hechos], [t.fact, true, true], say("with many facts, the answer goes whole at the end and the oldest ones are left out"));

        // Any other roll with an answer of its own
        const last = (x) => x.hechos[x.hechos.length - 1];
        for (const proc of ["vj_evento", "as_evento", "mz_evento", "exp_campamento", "mt_encuentro"]) {
          newOne();
          const x = await roll("", [[proc, half]], (proc === "mt_encuentro" ? [1] : []).concat(DOUBLE_NO, EVENT), { interpretacion: "Label" });
          const y = data(x), said = x.lineas.filter((l) => l.tipo === "narrado")[0].texto;
          equal([y.tipo, y.pregunta, y.palabras, last(y).startsWith("Label → " + said), last(y).includes(t.words[0]), y.contexto.split("\n")[0]], ["suceso", t.now, t.words, true, false, t.event], say(proc + " with a double: the same"));
        }
        newOne();
        const camp = data(await roll("", [["exp_campamento", half]], [DOUBLE_YES, 1, 2].concat(EVENT)));
        const [w1, w2] = [c.tablas.palabras_accion.entradas[0].texto, c.tablas.palabras_tema.entradas[1].texto];
        equal([camp.palabras, last(camp).includes(w1 + " / " + w2), camp.contexto.split("\n").slice(0, 2)], [t.words, true, [t.event, t.also + w1 + " / " + w2]], say("the words of the answer are not among those of the event"));

        // The «Random event» button, and the same event asked for in writing
        newOne();
        const tag = (id) => ({ interpretacion: "Label", interp: { intencion: id, parametros: {} } });
        const button = data(await roll("", [["bas_evento"]], EVENT, tag("evento"))), written = data(await roll(t.question, [["bas_evento"]], EVENT, tag("evento")));
        equal([button.tipo, button.pregunta, button.palabras, written.pregunta], ["suceso", t.now, t.words, t.question], say("the «Random event» button asks what happens now; if the player wrote something, that goes"));
        newOne();
        const fromScene = data(await roll("", [["bas_evento"]], EVENT, tag("escena")));
        equal([fromScene.tipo, fromScene.pregunta], ["suceso", "Label"], say("an event that starts a scene keeps its label"));

        // An event that is the answer itself, or that opens a scene
        newOne();
        const yes = data(await roll(t.question, [["vj_evento", half]], [YES, 1, 2]));
        equal([yes.tipo, yes.pregunta, yes.hechos.length], ["suceso", t.question, 0], say("«Does anything happen?» with a yes and no double: the event is the answer, as always"));
        newOne();
        p.add("hilos", { nombre: "Reloj", campos: { subtipo: "reloj", avanza: "tirada", avance: "0", largo: "6", probabilidad: "50_50" } });
        const opening = await roll(t.question, [["bas_escena"]], [NO].concat(EVENT), { cierraEscena: 1 }), scene = data(opening);
        equal([opening.rastro.tiradas.map((x) => x.tabla)[0], opening.rastro.tiradas.length, scene.tipo, scene.pregunta], ["oraculo", 4, "suceso", t.question], say("a scene that starts from an event: as always, even if a clock was rolled on closing the previous one"));
      }
    } finally { U.randomSource = null; N.language.current = earlier; }
  }

  async function testInterpretation() {
    section("Interpretation written by the player");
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
    equal(c.avisos, [], "a table with `respuesta: true` gives no notices");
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
      "saving: an empty text, a note or an entry that does not exist save nothing");
    let notices = 0;
    p.onChange = () => notices++;
    p.saveMeaning(e.id, "  Nimbra nos vendió\nen el puente.  ");
    equal([e.significado, e.interpretacion, notices], ["Nimbra nos vendió\nen el puente.", "Acción + Tema", 1], "saving: it stays in the entry (without extra spaces); the roll's tag does not change");
    p.saveMeaning(e.id, "Nimbra avisó a la guardia.");
    equal(e.significado, "Nimbra avisó a la guardia.", "editing: it replaces the text");
    p.saveMeaning(e.id, " ");
    p.saveMeaning(e.id, "Nimbra avisó a la guardia.");
    equal([e.significado, notices], ["Nimbra avisó a la guardia.", 2], "editing: empty does not delete it, and without changes it does not save again");
    equal(apart(), before, "it is not copied to any sheet or note, nor does it add entries to the journal");

    // Exporting and importing
    const copy = N.Game.fromJson(p.exportGame());
    equal([copy.journalEntry(e.id).significado, JSON.stringify(copy.datos) === JSON.stringify(p.datos)], ["Nimbra avisó a la guardia.", true], "exporting and importing: it is kept");
    p.onChange = null;

    // Hints of a later roll
    const e2 = p.annotate({ tipo: "jugada", texto: "¿Nos siguen?", lineas: [{ tipo: "narrado", texto: "Sí." }] });
    const reads = () => { const d = PI.build(p, c, e2); return { d, texto: PI.toText(d), named: d.escena.named.map((x) => x.nombre) }; };
    let l = reads();
    equal(l.texto.includes("· ¿Quién nos vendió? → Traición / Puente → Nimbra avisó a la guardia."), true, "Hints: in the scene, question → result → interpretation is read");
    equal([l.named, l.d.relevant.map((x) => x.nombre)], [["Nimbra"], ["Nimbra"]], "Hints: whoever is named only by the interpretation counts as named in the scene");
    // The sheet's «In the journal»: the roll that names it in its interpretation is shown, without copying anything
    const ap = (el) => PI.appearances(p, c, "pnjs", el.id).map((x) => [x.id === e.id, x.texto, x.respuesta, x.significado, x.inText, x.inMeaning]);
    const sheets = JSON.stringify(p.datos.listas);
    equal([ap(nimbra), ap(murk)], [[[true, "¿Quién nos vendió?", "Traición / Puente", "Nimbra avisó a la guardia.", false, true]], []],
      "sheet: the roll appears on that of whoever its interpretation names (and only on that one), with the interpretation apart from the result");
    equal([JSON.stringify(p.datos.listas) === sheets, (nimbra.anotaciones || []).length], [true, 0], "sheet: it is only shown, the text is not copied");
    const withScene = Object.assign({}, c, { estado: Object.assign({}, c.estado, { listas: { pnjs: Object.assign({}, c.estado.listas.pnjs, { diario_en_escena: true }) } }) });
    equal(PI.journalInScene(p, withScene, e.escena), [], "scene note: it does not add a roll that names it only in the interpretation");
    // Hints of the same roll
    let d = PI.build(p, c, e);
    equal([d.involucrados.map((x) => x.nombre), PI.toText(d).includes("Interpretación del jugador: Nimbra avisó a la guardia.")], [["Nimbra"], true], "Hints of the same roll: whoever the interpretation names is involved, and the copied text includes it");
    const e3 = p.annotate({ tipo: "jugada", texto: "¿Quién manda?", lineas: [{ tipo: "narrado", texto: "General Murk." }], significado: "Nimbra le pasó el dato." });
    equal(PI.build(p, c, e3).involucrados.map((x) => x.nombre), ["General Murk", "Nimbra"], "the main one involved is still the one the roll says");
    equal([ap(murk).length, ap(murk)[0].slice(4), ap(nimbra).length], [1, [true, false], 2], "sheet: the same roll appears on that of whoever the result names and on that of whoever the interpretation names");

    // Deleting
    equal([p.deleteMeaning(e.id), "significado" in e, p.deleteMeaning(e.id)], [true, false, false], "deleting: the datum goes away from the entry (the second time there is nothing)");
    equal(JSON.stringify(e), withNothing, "deleting: the roll is left as before it was interpreted");
    l = reads();
    equal([l.named, l.texto.includes("· ¿Quién nos vendió? → Traición / Puente\n")], [[], true], "once deleted, the Hints no longer read it");
    equal(ap(nimbra).some((x) => x[0]), false, "once deleted, the roll no longer appears on the sheet");

    // Discarded (the tag was corrected): the interpretation stays with the crossed-out roll and does not count in the scene
    p.saveMeaning(e.id, "Fue Nimbra.");
    p.discard(e.id);
    equal([e.significado, reads().named], ["Fue Nimbra.", []], "discarded roll: it keeps its interpretation, but the Hints do not read it");

    // Game from before, without the datum
    const oldOne = testGame(["interp-prueba"]);
    oldOne.openScene({ expectativa: "", tipo: "esperada" });
    oldOne.annotate({ tipo: "jugada", texto: "¿Hay guardias?", interpretacion: "Pregunta de sí o no", lineas: [{ tipo: "narrado", texto: "Sí." }] });
    const openOne = N.Game.fromJson(oldOne.exportGame());
    equal([openOne.exportGame() === oldOne.exportGame(), openOne.datos.diario.some((x) => "significado" in x)], [true, false], "old game, without interpretations: it opens the same and nothing is added to it");

    // Where the button appears
    const va = (rolls, extra) => PI.isInterpreted(c, Object.assign({ tipo: "jugada", lineas: [], rastro: { tiradas: rolls, elegidos: [] } }, extra));
    equal([va([t("pal", "Puente", true)]), va([t("idea", "Algo cambia")]), va([t("medida", "Chica")]), va([t("medida", "Chica"), t("pal", "Puente", true)])], [true, true, false, true],
      "button: yes with words or an open result; no if everything that came up is already an answer; with a mix, yes");
    equal([va([]), PI.isInterpreted(c, { tipo: "jugada", lineas: [{ tipo: "mecanico", texto: "2d6: [4, 5] = 9" }] }), PI.isInterpreted(c, note)], [false, false, false], "button: not in loose dice, in what rolled no tables or in a note");
    equal([va([t("pal", "Puente", true)], { descartada: true }), va([t("pal", "Puente", true)], { retenida: { ofertas: [] } })], [false, false], "button: not in a discarded roll nor in one that was not shown yet");
    const withoutTrace = (text) => PI.isInterpreted(c, { tipo: "jugada", lineas: [{ tipo: "mecanico", texto: text }] });
    equal([withoutTrace("Idea · d2: 1 → Algo cambia"), withoutTrace("Medida · d2: 1 → Chica")], [true, false], "button in an old roll (without a trace): it is decided by reading its lines");
    equal([va([t("ya-no-esta", "Puente", true)]), va([t("ya-no-esta", "Chica")])], [true, false], "button: from a table that is gone, only if it gave words");

    // With the app's packs
    const ids = ["basico", "palabras", "pnj", "exploracion", "aventuras"];
    if (!ids.every((id) => N.packs.available.has(id))) { skip("Where «Interpretation» appears: packs are missing"); return; }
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
    equal(si, si.map(() => true), "with the app's packs: it appears in the oracle, the words, an event, a rumor, an NPC, a talk and a twist");
    equal(no, no.map(() => false), "with the app's packs: it does not appear in dice, weather, difficulty, tavern name or new clock");
    // A room: the measurements are an answer; it is only interpreted if words came up too.
    const bad2 = [];
    for (let i = 0; i < 40; i++) { const x = await rollDice("mz_sala"); if (x.va !== x.r.tiradas.some((y) => y.palabras)) bad2.push(x.r.lineas.map((y) => y.texto).join(" ")); }
    equal(bad2, [], "a dungeon room: with measurements and nothing that stands out, no; if it brings words, yes");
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
    section("Languages: interface texts");
    equal([L.recognize("en-US"), L.recognize("ES_ar"), L.recognize("fr"), L.fromBrowser(["fr", "es-AR", "en"]), L.fromBrowser(["fr"]), L.fromBrowser([])], ["en", "es", "", "es", "en", "en"], "the language comes from the browser; if the app does not have it, English");
    const fromBefore = L.current;
    try {
      equal(IDS.map((i) => {
        L.current = i;
        const page = new DOMParser().parseFromString('<!doctype html><html lang="en"><body><button data-t="page.games"></button></body></html>', "text/html");
        L.apply(page);
        return [page.documentElement.lang, page.querySelector("button").textContent === L.at(i, "page.games")];
      }), IDS.map((i) => [i, true]), "on opening, the page states the interface's language and takes its texts");
    } finally { L.current = fromBefore; }
    L.add("es", { "zz.prueba": "{n} {n|cosa|cosas} en {{x}" });
    equal([L.at("es", "zz.prueba", { n: 1 }), L.at("en", "zz.prueba", { n: 2 }), L.at("en", "zz.no_existe")], ["1 cosa en {x}", "2 cosas en {x}", "zz.no_existe"], "data, plurals and braces; what is missing in a language comes out in Spanish");
    delete L.textos.es["zz.prueba"];
    const keys = [...new Set(IDS.flatMap((i) => Object.keys(L.textos[i])))];
    for (const i of IDS) equal(keys.filter((k) => typeof L.textos[i][k] !== "string" || !L.textos[i][k].trim()), [], "«" + i + "»: the " + keys.length + " texts are there and none is empty");
    const dataOf = (t) => [...new Set(Array.from(t.replace(/\{\{/g, "").matchAll(/\{(\w+)/g), (m) => m[1]))].sort().join();
    // «{n|one|several}» and «{x}» can be built differently in each language, but neither can ask for a datum the code does not send.
    equal(keys.filter((k) => dataOf(L.textos.en[k] || "").split(",").some((d) => d && !dataOf(L.textos.es[k] || "").split(",").includes(d))), [], "no text in English asks for a datum that the Spanish one does not have");
    equal(keys.filter((k) => /[ñ¿¡«»]/.test(L.textos.en[k]) && !/Español/.test(L.textos.en[k])), [], "no Spanish signs were left in the English texts");
    // The keys used by the code. With a double click the browser does not allow the files to be read: it is skipped.
    let sources = null;
    try {
      const pageSize = await (await fetch("index.html")).text();
      sources = [pageSize];
      for (const m of pageSize.matchAll(/<script src="(js\/[\w-]+\.js)"/g)) sources.push(await (await fetch(m[1])).text());
    } catch (e) { skip("Text keys used by the code: the folder has to be served"); }
    if (sources) {
      const usedOnes = new Set(sources.flatMap((f) => Array.from(f.matchAll(/(?:\bT\(|language\.(?:t|everyone)\(|data-t(?:-[\w-]+)?=|language\.at\([\w".]+, )"([\w-]+\.[\w.]+)"/g), (m) => m[1])));
      equal([usedOnes.size > 1000, [...usedOnes].filter((k) => !keys.includes(k))], [true, []], "all the keys used by the code exist");
      equal(new DOMParser().parseFromString(sources[0], "text/html").documentElement.lang, "en", "index.html comes in English, which is the language if the browser's is not one of the app's");
    }

    section("Languages: packs");
    const PACKS = ["basico", "palabras", "pnj", "exploracion", "aventuras"], ENGLISH = PACKS.map((x) => x + "-en");
    if (!PACKS.concat(ENGLISH).every((id) => N.packs.available.has(id))) { skip("Packs in two languages: one is missing"); return; }
    const data = (id) => N.packs.available.get(id).datos;
    // What changes from one language to another is the texts; the lists of `FREE` can have more or fewer things and the
    // keys of `SAME`, if they are an id (without spaces), do not change.
    const FREE = new Set(["patrones", "sinonimos", "temas", "pistas", "conexion_tipo"]);
    const SAME = new Set(["id", "procedimiento", "tirar", "llamar", "guardar", "decir", "tipo", "lista", "campo", "intencion", "eje", "dado", "rango", "mencion", "guia", "frase", "tipo_interpretacion"]);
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
      equal([a.idioma, b.idioma, b.requiere || [], different(withoutCover(a), withoutCover(b), "").slice(0, 5)], ["es", "en", (a.requiere || []).map((x) => x + "-en"), []], id + ": in English it has the same ids and the same structure");
    }
    const repeats = (d) => Object.entries(d.tablas || {}).flatMap(([id, t]) => {
      const groups = [t.lista, t.entradas].concat(Object.values(t.celdas || {}).map((c) => (Array.isArray(c) ? c : c.entradas))).filter(Array.isArray);
      return groups.flatMap((g) => { const v = g.map((e) => U.normalizeText(typeof e === "string" ? e : e.texto || "")).filter(Boolean); return v.filter((x, i) => v.indexOf(x) !== i).map((x) => id + ": " + x); });
    });
    for (const id of ENGLISH) equal(repeats(data(id)), [], id + ": no repeats inside a table");
    const visibleOnes = (o) => (Array.isArray(o) ? o.flatMap(visibleOnes) : U.isObject(o) ? Object.values(o).flatMap(visibleOnes) : typeof o === "string" ? [o] : []);
    equal(ENGLISH.flatMap((id) => visibleOnes(data(id)).filter((x) => /[ñ¿¡«»]/.test(x)).map((x) => id + ": " + x.slice(0, 80))), [], "no Spanish signs were left in the English packs");

    // One slash too few in a pattern («\b» instead of «\\b») leaves an invisible character, and the pattern never fits.
    equal(PACKS.concat(ENGLISH).flatMap((id) => visibleOnes(data(id)).filter((x) => /[\x00-\x08\x0b-\x1f]/.test(x)).map((x) => id + ": " + JSON.stringify(x).slice(0, 80))), [], "there are no invisible characters in the packs");

    const ce = N.packs.combine(PACKS), ci = N.packs.combine(ENGLISH);
    for (const [c, phrase] of [[ce, "Hay un asentamiento en"], [ci, "There is a settlement in"]]) {
      const places = c.estado.listas.lugares, d = places.registro.deducir.find((x) => new RegExp(x.patron).test(U.normalizeText(phrase)));
      const badOnes = places.registro.deducir.flatMap((x) => Object.entries(x.campos).filter(([k, v]) => !places.campos[k].valores.some((o) => o.id === v)).map(([k, v]) => x.texto + ": " + k + " = " + JSON.stringify(v)));
      equal([d && d.campos, badOnes], [{ principal: "asentamiento" }, []], "«" + phrase + "…» offers to mark the feature Settlement, and everything offered to be marked exists («" + c.idioma + "»)");
    }
    equal([ce.idioma, ci.idioma, ci.avisos, N.packs.combine([]).idioma], ["es", "en", [], "es"], "the language of a game is that of its packs; the English ones combine without notices");
    equal(["es", "en"].map((i) => N.packs.defaultOrder(i).filter((id) => PACKS.concat(ENGLISH).includes(id)).sort()), [PACKS.slice().sort(), ENGLISH.slice().sort()], "a new game starts only with the packs of its language");
    const oldOne = ["basico"], newOne = ["basico-en"];
    equal([N.packs.addNew(oldOne, []).some((x) => ENGLISH.includes(x)), N.packs.addNew(newOne, []), newOne], [false, [], ["basico-en"]], "on opening a game no packs of another language are added");
    // Without knowing in which language it is played (without packs, with one that does not say it or with both mixed), neither. And it is not noted: it is left for when it is known.
    {
      const withoutLanguage = "zz-sin-idioma";
      N.packs.available.set(withoutLanguage, { datos: { formato: 1, id: withoutLanguage, nombre: "Sin idioma" }, origen: "importado" });
      const test = (l) => { const s = []; return [N.packs.addNew(l, s).filter((x) => PACKS.includes(x)), l, s.filter((x) => PACKS.includes(x))]; };
      equal([[], [withoutLanguage], ["no-instalado-en"], ["basico-en", "basico"], ["basico", "basico-en"]].map((l) => test(l.slice())),
        [[], [withoutLanguage], ["no-instalado-en"], ["basico-en", "basico"], ["basico", "basico-en"]].map((l) => [[], l, []]), "if it is not known in which language a game is played, nothing is activated on its own (e.g. one in English with everything unchecked)");
      equal(test(["basico", withoutLanguage])[0].sort(), ["aventuras", "exploracion", "palabras", "pnj"], "with a single language in sight, the new ones of that language are added as always");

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
        ["en", [], MIX, ["es", "en"], null], "game with both languages: on opening it nothing changes, choosing which one to go on with is pending");
      equal([PACKS, ENGLISH, [], [withoutLanguage, "basico"], ["no-instalado", "basico-en"]].map((l) => game(l).languagesToChoose()), [[], [], [], [], []], "with the packs of a single language there is nothing to ask");
      for (const [language, remaining] of [["es", MIX.slice(5)], ["en", MIX.slice(0, 5)]]) {
        const p = game(MIX.concat(withoutLanguage, "no-instalado")), journal = JSON.stringify(p.datos.diario);
        p.datos.nombre = "vieja"; p.saveBackup(); p.datos.nombre = "de hoy";   // there was already a copy from another change
        const outOnes = p.chooseLanguage(language), copy = copyOf(p), c = N.packs.combine(remaining);
        equal([p.datos.paquetes, outOnes, JSON.stringify(p.datos.diario) === journal, c.idioma, c.avisos], [remaining.concat(withoutLanguage, "no-instalado"), MIX.filter((x) => !remaining.includes(x)), true, language, []],
          "choosing «" + language + "»: only those packs stay, in the same order, plus those that do not say their language or are not installed");
        equal([copy.nombre, copy.paquetes, copy.idioma_elegido], ["de hoy", MIX.concat(withoutLanguage, "no-instalado"), undefined], "…with a copy from right before, with both («" + language + "»)");
        p.datos.paquetes = MIX.slice();
        equal(p.languagesToChoose(), [], "…and it is not asked again, even if the other one is checked again later («" + language + "»)");
        N.storage.drop("narrador.respaldo." + p.datos.id);
      }
      const bothLangs = game(MIX), outBoth = bothLangs.chooseLanguage("todos");
      equal([outBoth, bothLangs.datos.paquetes, copyOf(bothLangs), N.Game.fromJson(JSON.stringify(bothLangs.datos)).languagesToChoose()], [[], MIX, null, []], "going on with both: nothing changes and, on opening it again, it is not asked anymore");
      const withoutCopy = game(MIX);
      withoutCopy.saveBackup = () => false;
      equal([withoutCopy.chooseLanguage("es"), withoutCopy.datos.paquetes, withoutCopy.languagesToChoose()], [null, MIX, ["es", "en"]], "if the copy cannot be saved, nothing changes and it stays unanswered");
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
    equal(differing, [], "with the same dice, each procedure gives the same roll in both languages");

    section("Languages: understanding what is written in English");
    const pi = testGame(ENGLISH), I = N.interpreter;
    for (const [expected, phrases] of PHRASES_EN) {
      const [intent, datum] = expected.split("|");
      const badOnes = phrases.split(" / ").map((f) => [f, I.interpret(f, ci, pi)]).filter(([, r]) => r.intencion !== intent || (datum && !Object.values(r.parametros).includes(datum))).map(([f, r]) => f + " → " + r.intencion + " " + JSON.stringify(r.parametros));
      equal(badOnes, [], "«" + phrases.split(" / ")[0] + "» and similar ones → " + (datum ? intent + " (" + datum + ")" : intent));
    }
    equal(I.interpret("What’s happening here?", ci, pi).intencion, I.interpret("What's happening here?", ci, pi).intencion, "the curly apostrophe counts as the straight one");
    equal([I.separate("I'm at the harbor, are there any guards?", "en"), I.separate("Is he old, or is he young?", "en").contexto, I.separate("If I climb, will they see me?", "en").contexto, I.separate("Estoy en el puerto, hay barcos?", "es").contexto],
      [{ contexto: "I'm at the harbor", pregunta: "are there any guards?" }, "", "", ""], "in English, the question also starts after a comma; in Spanish nothing changes");
    const notes = (t) => I.suggestions(t, ci, pi).map((x) => x.lista + ":" + x.nombre).join();
    equal(["I'm in the old lighthouse", "I arrive at the inn", "We enter the tower of the mage and wait", "I talk to the old man about the map", "I'm in trouble", "I talk to him", "I go to sleep"].map(notes),
      ["lugares:old lighthouse", "lugares:inn", "lugares:tower of the mage", "pnjs:old man", "", "", ""], "it proposes writing down places and NPCs named in English");
    equal([I.nearTables("Which weather is it?", ci, pi)[0], N.hints.wordsOf("sobre los lobos about wolves")], ["xp_clima", ["lobos", "about", "wolves"]], "nearby tables in English; the words that do not count are those of the game's language");

    const A = N.learning, S = N.storage, read = S.read, write0 = S.write, box = {};
    try {
      S.read = (k) => (k in box ? box[k] : null); S.write = (k, t) => { box[k] = t; };
      A.register({ texto: "¿Cómo es la bestia?", clave: "como es la bestia", corregida: { intencion: "nota", parametros: {} } });
      L.playGame("en");
      const before = A.data().ejemplos.length;
      A.register({ texto: "What is the beast like?", clave: "what is the beast like", corregida: { intencion: "elemento", parametros: { tabla: "pt_objetos" } } });
      const similar = I.interpret("What is this beast like?", ci, pi, { aprendizaje: A }), another = I.interpret("What is the merchant like?", ci, pi, { aprendizaje: A });
      equal([before, similar.parametros.tabla, another.aprendido, N.hints.wordsOf("sobre los lobos about wolves")], [0, "pt_objetos", false, ["sobre", "lobos", "wolves"]], "a correction in English is applied to similar phrases in English");
      A.deleteAll(); L.playGame("es");
      equal([Object.keys(box).sort(), A.data().ejemplos.map((e) => e.clave)], [["narrador.aprendizaje", "narrador.aprendizaje.en"], ["como es la bestia"]], "each language saves its own corrections: deleting some does not touch the others");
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
