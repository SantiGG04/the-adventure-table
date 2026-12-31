// Pruebas del motor. Se abren con tests.html.
(function (N) {
  "use strict";

  const U = N.utiles, E = N.expresiones;
  let ok = 0, mal = 0, saltos = 0;
  const salida = document.getElementById("salida");

  function escribir(clase, texto) {
    const d = document.createElement("div");
    d.className = clase;
    d.textContent = texto;
    salida.appendChild(d);
  }
  function seccion(t) { const h = document.createElement("h2"); h.textContent = t; salida.appendChild(h); }
  function igual(obtenido, esperado, nombre) {
    const a = JSON.stringify(obtenido), b = JSON.stringify(esperado);
    if (a === b) { ok++; escribir("ok", "✓ " + nombre); }
    else { mal++; escribir("mal", "✗ " + nombre + " — obtenido " + a + ", esperado " + b); }
  }
  function saltar(nombre) { saltos++; escribir("salto", "– " + nombre + " (salteada)"); }

  // Azar controlado: devuelve los valores de la lista, en orden.
  function secuencia(valores) {
    let i = 0;
    U.fuenteAzar = (n) => {
      if (i >= valores.length) throw new Error("La secuencia de prueba se quedó sin valores");
      const v = valores[i++];
      return Math.min(v, n);
    };
  }

  // Dados fijos: con la misma `semilla` sale siempre la misma serie, repartida como con dados de verdad.
  function dadosFijos(semilla) {
    let s = semilla | 0;
    U.fuenteAzar = (n) => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return 1 + (((t ^ (t >>> 14)) >>> 0) % n);
    };
  }

  // Partida que no se guarda en el navegador.
  function partidaDePrueba(paquetes) {
    const p = N.Partida.nueva("prueba", paquetes);
    p.guardar = () => {};
    return p;
  }

  // Interfaz falsa: responde a las preguntas de los procedimientos con una lista fija.
  function uiFalsa(respuestas) {
    let i = 0;
    return { preguntar: async () => respuestas[i++] };
  }

  // Paquete propio y genérico para probar todas las formas del formato.
  const DIEZ = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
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
      // Tablas con temas (se eligen según la pregunta) y con procedimiento propio.
      t_animal: { tipo: "simple", dado: "d10", lista: DIEZ, grupo: "Seres", temas: ["^(?:que|como)\\b.*?\\b(animal)\\b"] },
      t_bosque: { tipo: "simple", dado: "d10", lista: DIEZ, grupo: "Lugares", temas: ["^(?:que|como)\\b.*?\\b(bosque)\\b"] },
      t_casa: { tipo: "simple", dado: "d10", lista: DIEZ, temas: ["^(?:que|como)\\b.*?\\b(casa)\\b"] },
      t_casa_noble: { tipo: "simple", dado: "d10", lista: DIEZ, procedimiento: "doble", temas: ["^(?:que|como)\\b.*?\\b(casa noble)\\b"] },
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

  // Paquete genérico para la capacidad de una lista (cuánto entra en un elemento), actualizar elementos y preguntas con opciones armadas.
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

  async function correr() {
    seccion("Utilidades");
    igual(U.leerRango("1-7"), [1, 7], "rango 1-7");
    igual(U.leerRango("33"), [33, 33], "rango simple");
    igual(U.leerRango("-"), null, "rango vacío");
    igual(U.extremosDado("2d6"), [2, 12], "extremos 2d6");
    igual(U.normalizar("  ¿Está   Ñandú? "), "esta nandu?", "normalizar");
    igual(["1307", "0000", "-0105", "01-05", "-01-05", "-001-012", "130", "01-5", "-", "x0101"].map(U.leerCodigo),
      [{ col: 13, fila: 7, ancho: 2 }, { col: 0, fila: 0, ancho: 2 }, { col: -1, fila: 5, ancho: 2 }, { col: 1, fila: -5, ancho: 2 }, { col: -1, fila: -5, ancho: 2 }, { col: -1, fila: -12, ancho: 3 }, null, null, null, null],
      "códigos de casilla: con o sin negativos (cada mitad con su «-»)");
    igual([U.codigoCasilla(13, 7, 2), U.codigoCasilla(-1, 5, 2), U.codigoCasilla(1, -5, 2), U.codigoCasilla(-7, -12, 2), U.codigoCasilla(0, 0, 2), U.cifras(-7, 120, 3)],
      ["1307", "-0105", "01-05", "-07-12", "0000", 3], "códigos de casilla: armar el código (el contrario de leerlo)");
    igual([[-3, 4], [0, -9], [-12, -1]].every(([c, f]) => { const r = U.leerCodigo(U.codigoCasilla(c, f, 2)); return r.col === c && r.fila === f; }), true, "códigos de casilla: ida y vuelta con negativos");
    igual(U.clavePregunta("¿Hay gente? (probable)"), U.clavePregunta("hay gente"), "clave de pregunta ignora paréntesis");
    igual([U.clavePregunta("¿%Lyra confía en @Brakk?"), U.clavePregunta("Hay 50% de chances")], ["%lyra confia en @brakk", "hay 50 de chances"], "la clave conserva la marca % de un PJ pero no el % de un número");

    seccion("Guardar sin lugar en el navegador");
    // 2026-12-07 (el jugador no podía moverse ni presentar un asentamiento: «exceeded the quota»): guardar ya no corta lo
    // que se estaba haciendo; marca `sinLugar`, avisa con alGuardar(false) y, cuando vuelve a poder, con alGuardar(true).
    {
      const orig = Storage.prototype.setItem, avisos = [];
      let lleno = true, guardada = null;
      Storage.prototype.setItem = function (k, v) {
        if (String(k).indexOf("zz-prueba-lleno") >= 0) {
          if (lleno) { const e = new Error("lleno"); e.name = "QuotaExceededError"; throw e; }
          guardada = k; return undefined;
        }
        if (k === "narrador.ultima") return undefined;   // no tocar la última partida abierta de verdad
        return orig.call(this, k, v);
      };
      try {
        const p = N.Partida.nueva("prueba", []);
        p.datos.id = "zz-prueba-lleno"; p.alGuardar = (ok) => avisos.push(ok);
        const r1 = p.guardar(), r2 = p.guardar(), s1 = p.sinLugar;
        lleno = false;
        const r3 = p.guardar(), r4 = p.guardar();
        igual([r1, r2, s1, r3, r4, p.sinLugar, avisos, guardada], [false, false, true, true, true, false, [false, false, true], "narrador.partida.zz-prueba-lleno"],
          "sin lugar: guardar devuelve false y avisa (sin cortar); al volver a poder, guarda y avisa una sola vez");
      } finally { Storage.prototype.setItem = orig; }
      const otro = new Error("otro"); otro.name = "TypeError";
      igual([N.Partida.esFaltaDeLugar(Object.assign(new Error("x"), { name: "QuotaExceededError" })), N.Partida.esFaltaDeLugar(otro)], [true, false], "solo la falta de lugar se toma como falta de lugar");
      igual(N.Partida.espacio().every((x) => typeof x.clave === "string" && x.tam >= x.clave.length), true, "espacio(): cada cosa guardada con su tamaño");
    }

    seccion("Dónde se guarda (navegador y carpeta)");
    // 2026-12-07: la cajita chica del navegador (5 MB) se llenaba. Ahora todo va a la base de datos del navegador, y
    // cada partida puede ir, en cambio, a una carpeta (como archivo). Acá, con una cajita y una carpeta de mentira.
    {
      const noEsta = () => Object.assign(new Error("no está"), { name: "NotFoundError" });
      const carpetaFalsa = (nombre) => {
        const archivos = new Map(), subs = new Map();
        const archivo = (n) => ({ kind: "file", getFile: async () => ({ text: async () => archivos.get(n) }),
          createWritable: async () => { let t = ""; return { write: async (x) => { t += x; }, close: async () => { archivos.set(n, t); } }; } });
        const d = {
          name: nombre, kind: "directory", archivos, subs, permiso: "granted", roto: false,
          async queryPermission() { return d.permiso; }, async requestPermission() { return d.permiso; },
          async *entries() { for (const n of Array.from(archivos.keys())) yield [n, archivo(n)]; for (const [n, x] of subs) yield [n, x]; },
          async getFileHandle(n, o) { if (d.roto) throw Object.assign(new Error("rota"), { name: "NotReadableError" }); if (!archivos.has(n) && !(o && o.create)) throw noEsta(); return archivo(n); },
          async getDirectoryHandle(n, o) { if (!subs.has(n)) { if (!(o && o.create)) throw noEsta(); subs.set(n, carpetaFalsa(n)); } return subs.get(n); },
          async removeEntry(n) { if (archivos.has(n)) archivos.delete(n); else if (subs.has(n)) subs.delete(n); else throw noEsta(); },
        };
        return d;
      };
      const cajitaFalsa = (o) => {
        const m = new Map(Object.entries(o || {}));
        return { m, get length() { return m.size; }, key: (i) => Array.from(m.keys())[i] || null, getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } };
      };
      const texto = (id, nombre, act, extra) => JSON.stringify(Object.assign({ formato: 1, id, nombre, actualizada: act, escenas: [], diario: [] }, extra || {}));
      const base = "narrador-pruebas-" + Date.now();
      const abiertos = [];
      const nuevo = async (op) => { const S = N.crearAlmacen(Object.assign({ base, ls: cajitaFalsa() }, op)); abiertos.push(S); await S.iniciar(); return S; };
      try {
        const ls = cajitaFalsa({ "narrador.partida.a": texto("a", "Aventura", "2026-01-01"), "narrador.respaldo.a": texto("a", "Aventura", "2025-12-01", { respaldo: "2025-12-02" }),
          "narrador.preferencias": "{}", "otra.pagina": "x" });
        const S1 = await nuevo({ ls });
        igual([S1.modo, S1.mudadas, Array.from(ls.m.keys()), S1.leer("narrador.preferencias")], ["chrome", 3, ["otra.pagina"], "{}"],
          "al iniciar, lo de The Adventure Table se muda de la cajita chica a la base de datos del navegador (lo de otras páginas no se toca)");
        S1.escribir("narrador.aprendizaje", "[1]"); await S1.listo(); S1.cerrar();
        const S2 = await nuevo();
        igual([S2.leer("narrador.aprendizaje"), S2.leer("narrador.partida.a") !== null, S2.espacio().length], ["[1]", true, 4], "lo escrito queda guardado al volver a abrir");

        const dir = carpetaFalsa("Partidas");
        dir.archivos.set("exportada.json", JSON.stringify(JSON.parse(texto("b", "Bosque", "2026-02-01")), null, 2));
        dir.archivos.set("vieja copia.json", texto("a", "Aventura", "2025-06-01"));
        dir.archivos.set("notas.json", "{ no es una partida }");
        await S2.elegirCarpeta(dir); await S2.listo();
        igual([S2.lugarDe("a"), S2.lugarDe("b"), JSON.parse(S2.leer("narrador.partida.b")).nombre, S2.leer("narrador.partida.b").indexOf("\n"), dir.archivos.has("_datos del Narrador.json")],
          ["chrome", "carpeta", "Bosque", -1, true], "al elegir carpeta: sus partidas se suman (si una está en los dos lugares, queda la más nueva) y se copian ahí los datos compartidos");
        await S2.mover("a", "carpeta");
        const copias = () => dir.subs.get("_copias de antes del cambio");
        igual([S2.lugarDe("a"), dir.archivos.get("Aventura.json") === S2.leer("narrador.partida.a"), copias().archivos.has("Aventura.json"), dir.archivos.has("vieja copia.json"), S2.espacio().some((x) => x.clave.endsWith(".a"))],
          ["carpeta", true, true, true, false], "mover a la carpeta: la partida y su copia de antes del cambio quedan como archivos (y dejan de ocupar lugar en el navegador)");
        const b = JSON.parse(S2.leer("narrador.partida.b")); b.nombre = "Bosque: Norte"; S2.escribir("narrador.partida.b", JSON.stringify(b)); await S2.listo();
        const a = JSON.parse(S2.leer("narrador.partida.a")); a.nombre = "Aventura II"; S2.escribir("narrador.partida.a", JSON.stringify(a)); await S2.listo();
        igual([dir.archivos.has("Bosque Norte.json"), dir.archivos.has("exportada.json"), dir.archivos.has("Aventura II.json"), dir.archivos.has("Aventura.json")], [true, true, true, false],
          "renombrar: el archivo toma el nombre nuevo; el viejo se borra solo si lo había nombrado The Adventure Table");
        const c = texto("c", "Bosque: Norte", "2026-02-02"); S2.escribir("narrador.partida.c", c); await S2.ponerLugar("c", "carpeta"); S2.escribir("narrador.partida.c", c.replace("02-02", "02-03")); await S2.listo();
        igual(dir.archivos.has("Bosque Norte (c).json"), true, "dos partidas con el mismo nombre: la segunda lleva su código en el archivo");

        dir.roto = true;
        S2.escribir("narrador.partida.a", JSON.stringify(Object.assign(a, { actualizada: "2026-03-01" }))); await S2.listo();
        const err = S2.error(); dir.roto = false; S2.reintentar(); await S2.listo();
        igual([err && err.lugar, S2.error(), JSON.parse(dir.archivos.get("Aventura II.json")).actualizada], ["carpeta", null, "2026-03-01"], "si la carpeta falla, avisa; al reintentar, guarda lo que faltaba");
        S2.cerrar();

        const S3 = await nuevo({ dir });
        igual([S3.carpeta().lista, S3.lugarDe("a"), JSON.parse(S3.leer("narrador.partida.a")).nombre, S3.leer("narrador.respaldo.a") !== null], [true, "carpeta", "Aventura II", true],
          "al volver a abrir, las partidas de la carpeta se leen de ahí");
        await S3.mover("a", "chrome");
        igual([S3.lugarDe("a"), dir.archivos.has("Aventura II.json"), copias().archivos.size, S3.leer("narrador.partida.a") !== null], ["chrome", false, 0, true], "mover al navegador saca sus archivos de la carpeta");
        S3.quitar("narrador.partida.b"); await S3.listo();
        igual([dir.archivos.has("Bosque Norte.json"), dir.archivos.has("exportada.json"), S3.lugarDe("b")], [false, false, "chrome"], "borrar una partida de la carpeta borra su archivo y sus copias viejas (si no, volvería)");
        let noDeja = null;
        try { await S3.olvidarCarpeta(); } catch (e) { noDeja = e.message; }
        S3.quitar("narrador.partida.c"); await S3.listo(); await S3.olvidarCarpeta();
        igual([!!noDeja, S3.carpeta()], [true, null], "dejar de usar la carpeta: solo cuando ya no tiene partidas");
        S3.cerrar();

        dir.archivos.set("_datos del Narrador.json", JSON.stringify({ formato: "narrador-datos", actualizado: "2999-01-01", datos: { "narrador.preferencias": "{\"x\":1}" } }));
        const S4 = await nuevo({ dir });
        igual([S4.leer("narrador.preferencias"), S4.leer("narrador.aprendizaje")], ["{\"x\":1}", null], "si los datos compartidos de la carpeta son más nuevos (de otra compu), se usan esos");
        S4.cerrar();
        dir.permiso = "prompt";
        const S5 = await nuevo({ dir });
        igual(S5.carpeta().lista, false, "sin permiso, la carpeta queda esperando que el jugador lo dé");

        // Papelera y copias automáticas (2026-12-18, pedido del jugador: por si se borra o se rompe una partida sin querer).
        const nuevo2 = async (op) => { const S = N.crearAlmacen(Object.assign({ base: base + "-2", ls: cajitaFalsa() }, op)); abiertos.push(S); await S.iniciar(); return S; };
        const dir2 = carpetaFalsa("Otra");
        dir2.archivos.set("Dragón.json", texto("d", "Dragón", "2026-04-01"));
        const P1 = await nuevo2({ dir: dir2 });
        P1.escribir("narrador.papelera.d", texto("d", "Dragón", "2026-04-01", { enPapelera: "2026-04-02" })); P1.quitar("narrador.partida.d"); await P1.listo();
        const pap = dir2.subs.get("_papelera");
        igual([dir2.archivos.has("Dragón.json"), !!pap && pap.archivos.has("Dragón.json"), P1.lugarDe("d"), "narrador.papelera.d" in JSON.parse(dir2.archivos.get("_datos del Narrador.json")).datos],
          [false, true, "carpeta", false], "a la papelera desde la carpeta: el archivo pasa a «_papelera» (y no se mezcla con los datos compartidos)");
        P1.cerrar();
        const P2 = await nuevo2({ dir: dir2 });
        igual([P2.leer("narrador.papelera.d") !== null, P2.leer("narrador.partida.d"), P2.lugarDe("d")], [true, null, "carpeta"], "al volver a abrir, la papelera de la carpeta se lee de ahí");
        const n1 = await P2.copiaAuto("d", "abrir", texto("d", "Dragón", "2026-04-03T10:00:00"));
        const n2 = await P2.copiaAuto("d", "abrir", texto("d", "Dragón", "2026-04-03T11:00:00"));
        igual([n1, n2], ["Dragón (al abrir, 2026-04-03 10.00) [d].json", null], "copia automática: con el tipo y la fecha del último cambio; si solo cambió esa fecha, no hace otra");
        for (let i = 1; i <= 4; i++) await P2.copiaAuto("d", "sesion", texto("d", "Dragón", "2026-04-03T1" + i + ":30:00", { escenas: [i] }));
        const cs = await P2.copiasAuto("d");
        igual([cs.length, cs.filter((c) => c.tipo === "sesion").map((c) => c.fecha), cs.filter((c) => c.tipo === "abrir").length], [4, ["2026-04-03 14.30", "2026-04-03 13.30", "2026-04-03 12.30"], 1],
          "de cada partida quedan las últimas 3 de cada tipo (al abrir y durante la sesión), de la más nueva a la más vieja");
        igual(JSON.parse(await P2.leerCopiaAuto(cs[0].archivo)).escenas, [4], "una copia automática se lee entera");
        await P2.copiaAuto("e", "abrir", texto("e", "Elfo", "2026-04-03T10:00:00"));
        await P2.borrarCopiasAuto("d");
        igual(Array.from(dir2.subs.get("_copias automáticas").archivos.keys()), ["Elfo (al abrir, 2026-04-03 10.00) [e].json"], "borrar las copias de una partida no toca las de otra");
        P2.escribir("narrador.partida.d", P2.leer("narrador.papelera.d")); P2.quitar("narrador.papelera.d"); await P2.listo();
        igual([dir2.archivos.has("Dragón.json"), pap.archivos.size, P2.lugarDe("d")], [true, 0, "carpeta"], "restaurar desde la papelera: vuelve a la carpeta");
        P2.cerrar();
        const P3 = await nuevo2();
        igual([await P3.copiaAuto("d", "abrir", texto("d", "Dragón", "2026-04-05")), (await P3.copiasAuto("d")).length], [null, 0], "sin carpeta, no hay copias automáticas");
      } finally {
        for (const S of abiertos) S.cerrar();
        indexedDB.deleteDatabase(base);
        indexedDB.deleteDatabase(base + "-2");
      }
      // La papelera desde la partida (con un almacén de mentira en la cajita: no toca lo guardado de verdad).
      {
        const real = N.almacen;
        N.almacen = N.crearAlmacen({ ls: cajitaFalsa() });
        try {
          const p = N.Partida.nueva("Gnomo", []); p.guardar();
          const id = p.datos.id;
          N.Partida.borrar(id);
          const pa = N.Partida.listarPapelera();
          igual([N.Partida.listarGuardadas().length, pa.length, pa[0].nombre, !!pa[0].enPapelera, N.Partida.ultimaId()], [0, 1, "Gnomo", true, null], "borrar una partida la manda a la papelera");
          igual([N.Partida.restaurar(id), N.Partida.listarGuardadas().length, N.Partida.listarPapelera().length, "enPapelera" in JSON.parse(N.almacen.leer("narrador.partida." + id))], [true, 1, 0, false],
            "restaurar la devuelve a la lista, como estaba");
          N.Partida.borrar(id); N.Partida.borrarParaSiempre(id);
          igual([N.Partida.listarGuardadas().length, N.Partida.listarPapelera().length], [0, 0], "borrar para siempre la saca de la papelera");
          const p2 = N.Partida.nueva("Hada", []); p2.guardar();
          N.Partida.ponerCopiasAutomaticas(p2.datos.id, false);
          const guardada = () => JSON.parse(N.almacen.leer("narrador.partida." + p2.datos.id));
          const otra = N.Partida.guardarComoNueva(N.almacen.leer("narrador.partida." + p2.datos.id), "Hada (copia)");
          igual([N.Partida.listarGuardadas().find((x) => x.id === p2.datos.id).copiasAutomaticas, guardada().actualizada === p2.datos.actualizada, N.Partida.listarGuardadas().length, otra !== p2.datos.id, JSON.parse(N.almacen.leer("narrador.partida." + otra)).nombre],
            [false, true, 2, true, "Hada (copia)"], "copias automáticas: se apagan por partida (sin tocar la fecha de su último cambio); una copia se restaura como otra partida");
          N.Partida.ponerCopiasAutomaticas(p2.datos.id, true);
          igual("copiasAutomaticas" in guardada(), false, "al prenderlas de nuevo, la partida queda como al principio");
        } finally { N.almacen = real; }
      }
      igual(N.almacen.limpiarNombre('a<b>:"c"/d\\e|f?g*. '), "abcdefg", "nombre de archivo: sin lo que Windows no acepta");
      igual(N.almacen.modo, "local", "en las pruebas, el almacén de la app sigue en la cajita (no toca lo guardado de verdad)");
    }

    seccion("Expresiones");
    igual(E.evaluar("1 + 2 * 3", {}), 7, "precedencia");
    igual(E.evaluar("55 % 11 == 0 && 55 / 11 <= c", { c: 5 }), true, "dobles con caos 5");
    igual(E.evaluar("55 / 11 <= c", { c: 4 }), false, "dobles con caos 4");
    igual(E.evaluar("x ? 'si' : 'no'", { x: null }), "no", "ternario con null");
    igual(E.evaluar("a.b[1]", { a: { b: [10, 20] } }), 20, "propiedades e índices");
    igual(E.evaluar("a.constructor", { a: {} }), null, "no se accede a propiedades internas");
    igual([E.evaluar("contiene(t, 'cueva|ruina')", { t: "Lomas secas llenas de Cuevas" }), E.evaluar("contiene(t, 'tunel')", { t: "Túnel cavado a pico" }),
      E.evaluar("contiene(t, 'mina')", { t: "Camina sin rumbo" }), E.evaluar("contiene(t, 'pozo viejo')", { t: "Pozo viejo. 50 %" }), E.evaluar("contiene(t, 'ruina')", { t: null })],
      [true, true, false, true, false], "contiene: palabras que empiezan así, sin mayúsculas ni tildes; frases con espacios; nunca a mitad de palabra");
    igual([E.evaluar("coincide(t, '[aeiouy]')", { t: "Prph" }), E.evaluar("coincide(a + b, '[^aeiouy]{4}')", { a: "Ick", b: "Kr" }),
      E.evaluar("coincide(t, '^ANG')", { t: "Ángrah" }), E.evaluar("coincide(t, '[a-')", { t: "algo" })],
      [false, true, true, false], "coincide: expresión regular sin mayúsculas ni tildes; un patrón mal escrito da falso");
    igual([E.evaluar("antes(t, '(')", { t: "Templo (rituales, bautizos)" }), E.evaluar("antes(t, '(')", { t: "Banco" }), E.evaluar("antes(t, '')", { t: "Banco (x)" })],
      ["Templo", "Banco", "Banco (x)"], "antes: el texto hasta el separador, sin los espacios del final; sin separador, entero");
    igual([E.evaluar("despues(t, '. ')", { t: "Mazmorra: cripta. Muy chica" }), E.evaluar("despues(t, 'Tamaño:')", { t: "Tipo: X · Tamaño: Chica" }), E.evaluar("despues(t, '. ')", { t: "Banco" }), E.evaluar("despues(t, '')", { t: "Banco" })],
      ["Muy chica", "Chica", "", ""], "despues: el texto después del separador, sin los espacios del principio; sin separador, vacío");
    igual([E.evaluar("parte(t, 0, 1)", { t: "Pr" }), E.evaluar("parte(t, 1)", { t: "Pr" }), E.evaluar("parte(t, -1)", { t: "col" }), E.evaluar("parte(t, 0, 1)", { t: null })],
      ["P", "r", "l", ""], "parte: pedazo de un texto (sin final, hasta el final; negativo cuenta desde el final)");
    igual(E.evaluar("vacio(x) && !vacio('a')", {}), true, "funciones");
    igual(E.interpolar("Hola {n + 1} {>k}", { n: 1 }, (k) => "[" + k + "]"), "Hola 2 [k]", "interpolar");
    igual(E.validar("1 +"), "Expresión incompleta: 1 +", "error de sintaxis");

    seccion("Formato genérico (tabla por pesos, cruzadas ii y iii, relanzar)");
    const cg = N.paquetes.combinar(["prueba-generica"]);
    igual(cg.avisos, [], "el paquete de prueba no tiene avisos");
    igual(cg.interprete.atajos.map((a) => a.paquete), ["prueba-generica"], "cada atajo sabe de qué paquete viene (para su menú)");
    igual(cg.estado.valores.tension.paquete, "prueba-generica", "cada valor sabe de qué paquete viene (para su sección del panel)");
    const pg = partidaDePrueba(["prueba-generica"]);
    const mg = new N.Motor(cg, pg, uiFalsa([]));
    secuencia([2]); igual(mg.tirarTabla("temas").entrada.id, "b", "pesos: 2 de 4 → B");
    pg.datos.opciones.pesos_temas = { a: 3, b: 1 };
    secuencia([2]); igual(mg.tirarTabla("temas").entrada.id, "a", "pesos reemplazados por una opción");
    pg.datos.opciones.pesos_temas = { a: 0, b: 0 };
    secuencia([1]); igual(mg.tirarTabla("temas").entrada.id, "a", "opción con todos los pesos en 0 → valen los del paquete");
    pg.datos.opciones.pesos_temas = { a: 0, b: 2 };
    secuencia([1]); igual(mg.tirarTabla("temas").entrada.id, "b", "peso 0 → esa entrada no sale");
    pg.datos.opciones.pesos_temas = { a: 3, b: 1 };
    secuencia([5]); igual(mg.tirarTabla("animo", { relacion: "amigo" }).entrada.texto, "Amable", "cruzada (ii) con rangos");
    secuencia([7]); igual(mg.tirarTabla("animo", { relacion: "enemigo" }).entrada.texto, "H7", "cruzada (ii) con lista");
    secuencia([3, 8]); const rp = mg.tirarTabla("puntos", { tema: "accion" });
    igual([rp.entrada.id, rp.tiradas.length], ["pelea", 2], "cruzada (iii): 'Nada' se vuelve a tirar");
    pg.datos.opciones.relanzar_nada = false;
    secuencia([3]); igual(mg.tirarTabla("puntos", { tema: "accion" }).entrada.id, "nada", "opción apagada: 'Nada' se queda");
    pg.agregar("gente", { nombre: "Ana" }); pg.agregar("gente", { nombre: "Beto" });
    igual((await mg.ejecutar("contar")).lineas[0].texto, "Hay 2 personas.", "estado y listas en expresiones");
    await mg.ejecutar("subir");
    igual(pg.valor("tension"), 3, "fijar respeta el máximo");

    seccion("Capacidad, actualizar y preguntas con opciones armadas (genérico)");
    const cc = N.paquetes.combinar(["prueba-capacidad"]);
    igual(cc.avisos, [], "el paquete de capacidad no tiene avisos");
    const pc = partidaDePrueba(["prueba-capacidad"]);
    const defS = cc.estado.listas.sitios;
    const pueblo = pc.agregar("sitios", { nombre: "Pueblo", campos: { tam: "chico" } });
    const sinTam = pc.agregar("sitios", { nombre: "Sin tamaño" });
    igual([pc.capacidad("sitios", pueblo, defS).max, pc.capacidad("sitios", sinTam, defS)], [2, null], "capacidad: el máximo sale del tamaño; sin tamaño no hay límite");
    const a1 = pc.agregar("sitios", { nombre: "A", campos: { en: pueblo.id } });
    pc.agregar("sitios", { nombre: "B", campos: { en: pueblo.id } });
    const mc = new N.Motor(cc, pc, uiFalsa([a1.id]));
    igual((await mc.ejecutar("cupo", { donde: "Pueblo" })).lineas[0].texto, "2/2 llena libres 0 ocupados 2", "paso capacidad: cuenta lo que está adentro y avisa si está llena");
    igual((await mc.ejecutar("cupo", { donde: "Sin tamaño" })).lineas[0].texto, "sin dato", "paso capacidad: null si falta el tamaño");
    const rl = await mc.ejecutar("liberar", { donde: "Pueblo" });
    igual([rl.lineas.map((l) => l.texto), pc.buscar("sitios", "A").cerrado], [["Sitios: A (liberado)", "A"], true], "preguntar con opciones_de + buscar por id + actualizar cerrado");
    igual((await mc.ejecutar("cupo", { donde: "Pueblo" })).lineas[0].texto, "1/2 libres 1 ocupados 1", "un elemento tachado deja de ocupar lugar");
    pc.editar("sitios", a1.id, { cerrado: false });
    igual(pc.capacidad("sitios", pueblo, defS).usados, 2, "reabrir lo vuelve a contar");
    pc.mencionar("sitios", "Sin tamaño");
    await mc.ejecutar("bautizar", { donde: "Sin tamaño", nuevo: "Villa Nueva" });
    const vn = pc.buscar("sitios", "Villa Nueva");
    igual([vn && vn.id === sinTam.id, vn.campos.tam, N.Partida.textoNotas(vn), pc.datos.ultimos.sitios, pc.buscar("sitios", "Sin tamaño")], [true, "grande", "Fundado.", "Villa Nueva", null], "actualizar: renombra, completa campos (null no toca), suma notas y mantiene «dónde estás»");
    // Subir por «dentro de», dónde estás (📍) y «el último» que fija la etiqueta (2026-11-15).
    igual([pc.subir("sitios", a1, "en", "tam") === pueblo, pc.subir("sitios", sinTam, "en", "tam") === sinTam], [true, true], "subir: de lo que está adentro al que tiene el campo; si nadie lo tiene, el mismo");
    pc.datos.mapas = { sitios: { aquiId: pueblo.id } };
    const cx0 = mc.nuevoContexto({ __ultimos: { sitios: null } });
    igual([pc.ubicacion("sitios") === pueblo, cx0.aqui.sitios, cx0.ultimo.sitios], [true, "Pueblo", null], "ubicación guardada (aqui.*) y «Sin …» en la etiqueta deja ultimo.* vacío");
    pc.mencionar("sitios", "A");
    igual(cx0.ultimo.sitios, "A", "si la tirada nombra otro, ese manda");
    delete pc.datos.mapas;
    const mal1 = N.paquetes.combinar(["prueba-capacidad-mala"]);
    igual(mal1.avisos.length, 3, "capacidad mal declarada: avisa el campo inexistente, el «dentro» equivocado y el máximo que no es número");

    seccion("Tiradas de dados (expresiones)");
    igual(["1d10", "d20", "1d7+2d4", "1d100 + 10d12 + 30", "2d6-1", "30", "2D6"].map((x) => !!U.leerExpresionDados(x)), [true, true, true, true, true, true, true], "expresiones válidas");
    igual(["", "abc", "1d", "0d6", "1d0", "2d6+", "+", "1d6 2d4", "1d6++2", "2d6x3", "1001d6"].map((x) => !!U.leerExpresionDados(x)), [false, false, false, false, false, false, false, false, false, false, false], "expresiones inválidas");
    secuencia([5, 2, 3]);
    igual(U.tirarExpresion("1d7+2d4+3"), { total: 13, texto: "1d7 + 2d4 + 3", detalle: "[5] + [2, 3] + 3", simple: false }, "1d7+2d4+3: suma cada tirada y el modificador");
    secuencia([4, 6]);
    igual(U.tirarExpresion(" 2d6 - 3 "), { total: 7, texto: "2d6 - 3", detalle: "[4, 6] - 3", simple: false }, "se pueden restar modificadores (y se ignoran los espacios)");
    secuencia([9]);
    igual(U.tirarExpresion("d20").simple, true, "un solo dado es simple");
    igual(E.evaluar("dado_valido('1d7+2d4')", {}) === true && E.evaluar("dado_valido('hola')", {}) === false, true, "dado_valido en las expresiones del formato");
    secuencia([3, 4]);
    let rdados = await new N.Motor(cg, pg, uiFalsa([])).ejecutar("dado_simple", {});
    igual(rdados.lineas.map((l) => l.texto), ["Daño · 2d6: 7"], "un solo dado sin «detalle» muestra solo el total (como siempre)");
    secuencia([5, 2, 3]);
    rdados = await new N.Motor(cg, pg, uiFalsa([])).ejecutar("dados", { expresion: "1d7+2d4+3" });
    igual(rdados.lineas.map((l) => l.texto), ["1d7 + 2d4 + 3: [5] + [2, 3] + 3 = 13", "Total 13."], "procedimiento con una expresión: muestra cada dado y el total");
    rdados = await new N.Motor(cg, pg, uiFalsa([])).ejecutar("dados", { expresion: "quiero tirar" });
    igual(rdados.lineas.map((l) => l.texto), ["No se entiende."], "una tirada que no se entiende no tira");
    U.fuenteAzar = null;
    const itd = N.interprete.interpretar("\"1d7 + 2d4 + 3", cg, pg);
    igual([itd.intencion, itd.parametros.expresion], ["dados", "1d7 + 2d4 + 3"], "«\"» arma una tirada de dados y se queda con todo lo escrito");
    igual(N.interprete.interpretar("\"2d6 - 1", cg, pg).parametros.expresion, "2d6 - 1", "una intención literal no pierde los atajos «+» y «-»");
    igual(N.interprete.interpretar("Charlo con Ana +", cg, pg).intencion, "charla", "sin la comilla, los atajos siguen funcionando");

    seccion("Intérprete (genérico)");
    const ig =N.interprete.interpretar("Hablo con @Ana y @Carlos_Pérez", cg, pg);
    igual(ig.menciones.map((m) => [m.nombre, !!m.existe]), [["Ana", true], ["Carlos Pérez", false]], "menciones existentes y nuevas");
    igual(ig.intencion, "nota", "sin patrones → nota");

    seccion("Agilidad: notas, atajos, sugerencias y correcciones (genérico)");
    const I = N.interprete;
    igual(I.marcaNota("# El guardia miente", "#"), "El guardia miente", "«# texto» es una nota");
    igual(I.marcaNota("#taberna llena", "#"), null, "«#lugar» pegado no es una nota");
    igual(I.marcaNota("¿Hay guardias?", "#"), null, "una pregunta no es una nota");
    igual(I.marcaNota("// El guardia miente", "//"), "El guardia miente", "«// texto» es una nota");
    igual(I.marcaNota("//El guardia miente", "//"), "El guardia miente", "«//texto» pegado también es una nota");
    igual(I.marcaNota("//", "//"), null, "«//» solo no es una nota");
    igual(I.marcaNota("#taberna llena", "//"), null, "con «//», «#lugar» no es una nota");
    igual(I.separar("Ok, estoy en un coliseo, ¿yo soy un peleador?"), { contexto: "Ok, estoy en un coliseo", pregunta: "¿yo soy un peleador?" }, "afirmación + pregunta se separan");
    igual(I.separar("Estoy en el puerto. Hay barcos?"), { contexto: "Estoy en el puerto", pregunta: "Hay barcos?" }, "separa también sin ¿");
    igual(I.separar("¿Hay guardias?").contexto, "", "una pregunta sola no se separa");
    igual(I.extraerAtajos("¿Charlo con él? -", cg), { texto: "¿Charlo con él?", ejes: { "animo.relacion": "enemigo" } }, "atajo como palabra suelta");
    igual(I.extraerAtajos("Charlo con él?-", cg).ejes, { "animo.relacion": "enemigo" }, "atajo pegado al signo de pregunta");
    igual(I.extraerAtajos("a+b x-y", cg).ejes, {}, "signos dentro de palabras no son atajos");
    igual(I.interpretar("Charlo con Ana", cg, pg).parametros.relacion, "amigo", "sin atajo → valor por defecto");
    igual(I.interpretar("Charlo con Ana +", cg, pg).parametros.relacion, "amigo", "con el atajo + → amigo");
    igual(I.sugerencias("Charlo con la herrera y @Dani", cg, pg), [{ lista: "gente", nombre: "Dani" }, { lista: "gente", nombre: "herrera", deFrase: true }], "sugiere menciones nuevas y lo que reconocen los patrones");
    igual(I.sugerencias("Charlo con la Ana y @Beto", cg, pg), [], "no sugiere lo que ya está en la lista");
    igual((await mg.ejecutar("proponer")).sugerencias, [{ lista: "gente", nombre: "Carla", notas: "" }, { lista: "gente", nombre: "", notas: "sin nombre" }], "paso sugerir (salta lo que ya existe)");
    igual((await mg.ejecutar("proponer_nota")).sugerencias.map((x) => [x.tipo, x.lista, x.nombre, x.texto]), [["nota-en", "gente", "Ana", "Se complicó."]], "paso sugerir_nota (solo si el elemento existe; usa su nombre real)");
    igual((await mg.ejecutar("proponer_nota_botones")).sugerencias.map((x) => x.botones), [[{ texto: "Anotar y proponer Ana", procedimiento: "proponer", entrada: { cuanto: 1 }, nota_como: "nota" }]], "sugerir_nota con acciones: solo los que cumplen `si` y cuyo procedimiento existe (texto con `el`; `nota_como` pasa)");
    igual((await mg.ejecutar("proponer_nota")).sugerencias[0].botones, undefined, "sugerir_nota sin botones: no lleva la lista");

    seccion("Campos de lista, buscar y repetir (genérico)");
    igual(cg.estado.listas.gente.campos.trato.valores.map((v) => v.id), ["bueno", "malo"], "valores de un campo como textos → { id, texto }");
    pg.agregar("gente", { nombre: "Carmen", campos: { trato: "malo" } });
    igual((await mg.ejecutar("trato", { quien: "carmen" })).lineas[0].texto, "Carmen: malo", "buscar lee el campo guardado (sin distinguir mayúsculas)");
    igual((await mg.ejecutar("trato", { quien: "Ana" })).lineas[0].texto, "Ana: bueno", "un campo sin valor toma el defecto del paquete");
    const rt = await mg.ejecutar("trato", { quien: "Dora" });
    igual([rt.lineas[0].texto, rt.sugerencias], ["nadie", [{ lista: "gente", nombre: "Dora", notas: "", campos: { trato: "malo" } }]], "buscar → null si no está; sugerir con campos");
    secuencia([4, 4, 4, 9]);
    const rd = await mg.ejecutar("distintos");
    igual([rd.lineas[1].texto, rd.lineas[2].texto], ["d10 · d10: 4 [4, se vuelve a tirar] → 4 [4, se vuelve a tirar] → 9 → 9", "4-9"], "repetir_si vuelve a tirar mientras se cumpla");
    secuencia([5]);
    igual((await mg.ejecutar("con_eje")).lineas[1].texto, "Amigo: Amable", "lo guardado por tirar trae el texto de cada eje");
    secuencia([5]);
    { const l0 = (await mg.ejecutar("con_eje")).lineas[0]; igual([l0.tipo, l0.tabla], ["mecanico", "animo"], "la línea de una tirada guarda la tabla (para abrirla desde el diario)"); }
    secuencia([7, 2, 9]);
    igual((await mg.ejecutar("varias", { n: 3 })).lineas.map((l) => l.texto), ["1:7", "2:2", "3:9"], "repetir corre los pasos n veces con «vuelta»");
    igual((await mg.ejecutar("varias", { n: 0 })).lineas, [], "repetir 0 veces no hace nada");
    const conPartida = (t) => I.parametros(I.intenciones(cg).find((x) => x.id === "charla"), t, undefined, undefined, I.menciones(t, cg, pg), cg, { partida: pg }).quien;
    igual([conPartida("Charlo con Beto"), conPartida("charlo con la herrera"), conPartida("Charlo con @Ana"), conPartida("Charlo un rato")],
      ["Beto", "herrera", "Ana", null], "mención sin marca: nombre de la lista, o lo que captura un patrón de sugerencia");
    igual(I.interpretar("Charlo con Beto", cg, pg).parametros.quien, "Beto", "interpretar pasa la partida");
    const sm = I.sugerirMarcas("Charlo con Beto y con @Ana, luego con carmen", cg, pg);
    igual([sm && sm.texto, sm && sm.marcas.map((m) => m.nombre)], ["Charlo con @Beto y con @Ana, luego con @carmen", ["Beto", "Carmen"]], "auto tag: pone la marca a lo que existe sin ella y deja lo ya marcado");
    igual([I.sugerirMarcas("Charlo con @Beto", cg, pg), I.sugerirMarcas("Betonera nueva", cg, pg), I.sugerirMarcas("Nadie conocido", cg, pg)], [null, null, null], "auto tag: nada si ya está marcado, si es parte de otra palabra o si no existe");

    seccion("Tablas por tema y con procedimiento propio (genérico)");
    igual([I.tablaPorTemas("como es el animal del bosque?", cg), I.tablaPorTemas("como es el bosque del animal?", cg)], ["t_animal", "t_bosque"], "temas: gana el que aparece primero en la frase");
    igual(I.tablaPorTemas("como es la casa noble?", cg), "t_casa_noble", "temas: si empiezan igual, gana el más largo");
    const ie = I.interpretar("¿Cómo es el bosque?", cg, pg);
    igual([ie.intencion, ie.parametros.tabla], ["elegir", "t_bosque"], "intención con temas: suma los patrones de las tablas y elige la tabla");
    igual(I.interpretar("¿Hay un bosque?", cg, pg).intencion, "nota", "sin forma de pregunta abierta, no se elige tabla");
    secuencia([3, 7]);
    igual((await mg.ejecutar("t_casa_noble")).lineas.map((l) => l.texto), ["3+7"], "tabla con procedimiento: tirarla corre el procedimiento con la variable tabla");
    secuencia([4]);
    igual((await mg.ejecutar("t_casa")).lineas.length, 1, "tabla sin procedimiento: una tirada");

    const pd = partidaDePrueba([]);
    const j1 = pd.anotar({ tipo: "jugada", texto: "uno" });
    pd.anotar({ tipo: "nota", texto: "nota de uno", sobre: j1.id });
    pd.anotar({ tipo: "jugada", texto: "dos" });
    pd.recordarPregunta("uno", "Sí", j1.id);
    pd.descartar(j1.id);
    pd.anotar({ tipo: "jugada", texto: "uno bis" }, j1.id);
    igual(pd.datos.diario.map((e) => e.texto + (e.descartada ? " (tachada)" : "")), ["uno (tachada)", "nota de uno", "uno bis", "dos"], "la corrección queda al lado de la tirada tachada");
    igual([pd.preguntaPrevia("uno"), pd.ultimaAnotable().texto], [null, "dos"], "la tachada no cuenta como respuesta");

    const A = N.aprendizaje, almacenReal = A.almacen;
    let memoria = null;
    A.almacen = { leer: () => memoria, escribir: (t) => { memoria = t; } };
    try {
      igual([A.similitud("que hay en el cofre", "que hay en la caja") > 0, A.similitud("hay gente", "hay comida en la mesa") > 0], [true, false], "frases parecidas: importa cómo empiezan");
      igual([A.similitud("como es el lugar", "como es el mercader") > 0, A.similitud("como es @", "como es @") > 0, A.similitud("como es el guardian", "como es el guardian viejo") > 0], [false, true, true], "frases parecidas: no se mezclan temas distintos");
      const prop = I.interpretar("¿Qué hay en el cofre?", cg, pg);
      A.registrar({ texto: prop.texto, clave: prop.clave, propuesta: prop.propuesta, corregida: { intencion: "charla", parametros: {} } });
      const ap = I.interpretar("¿Qué hay en la caja? -", cg, pg, { aprendizaje: A });
      igual([ap.intencion, ap.aprendido, ap.parametros.relacion], ["charla", true, "enemigo"], "corrección aprendida se aplica a una frase parecida (la probabilidad no se aprende)");
      igual(I.interpretar("Hay gente afuera", cg, pg, { aprendizaje: A }).aprendido, false, "no se aplica a frases distintas");
      const pp = A.buscarPorPalabras("describime el cofre viejo", cg, "charla");
      igual([!!pp, !!A.buscarPorPalabras("describime el cofre viejo", cg, "nota"), !!A.buscarPorPalabras("describime la espada", cg, "charla")], [true, false, false], "aprende por palabra: misma intención y una palabra con contenido en común");
      A.registrar({ texto: "¿Qué hay en el cofre?", clave: prop.clave, corregida: { intencion: "nota", parametros: {} } });
      igual(A.datos().ejemplos.length, 1, "la misma frase corregida dos veces se guarda una vez");
      // «No aprender»: deshace el registro y devuelve la corrección que había antes de la misma frase.
      const r1 = A.registrar({ texto: "¿Qué hay en el cofre?", clave: prop.clave, corregida: { intencion: "descripcion", parametros: {} } });
      A.olvidar(r1);
      igual([A.datos().ejemplos.length, A.datos().ejemplos[0].corregida.intencion], [1, "nota"], "no aprender: deshace el registro y vuelve la corrección anterior");
      const r2 = A.registrar({ texto: "¿Cómo es la cueva?", clave: "como es la cueva", corregida: { intencion: "nota", parametros: {} } });
      A.olvidar(r2);
      igual(A.datos().ejemplos.length, 1, "no aprender: una frase nueva queda sin guardar");
      // Para sugerir opciones: correcciones de frases parecidas o que comparten una palabra con contenido.
      A.registrar({ texto: "¿Quién puedo ser?", clave: "quien puedo ser", corregida: { intencion: "charla", parametros: {} } });
      igual([A.parecidas("quien sera el visitante", cg).map((e) => e.clave), A.parecidas("hay gente", cg).length, A.parecidas("que hay en la caja", cg).map((e) => e.clave)],
        [["quien puedo ser"], 0, [prop.clave]], "correcciones parecidas: por palabra con contenido, ninguna si no hay relación");
    } finally {
      A.almacen = almacenReal;
    }

    // Partida con el Básico: notas de Contexto, notas en las fichas, conexiones, intérprete, exportar e importar.
    const c = N.paquetes.combinar(["basico"]);
    const p = partidaDePrueba(["basico"]);
    p.agregar("pnjs", { nombre: "Brakk" }); p.agregar("pnjs", { nombre: "Capitana Roja" });
    p.agregar("hilos", { nombre: "Encontrar el mapa" });
    p.abrirEscena({ expectativa: "Llego al puerto", tipo: "esperada" });

    seccion("Contexto (notas de la partida)");
    {
      p.datos.contexto = []; // sin las notas de escena que crearon las pruebas anteriores
      const n1 = p.agregarContexto({ titulo: " Situación inicial ", texto: "Llegué a @Brakk en #puerto." });
      const n2 = p.agregarContexto({ titulo: "Trama", texto: "" });
      igual([p.notasContexto().map((x) => x.titulo), n1.escena], [["Situación inicial", "Trama"], undefined], "agregar notas (título sin espacios sobrantes)");
      p.editarContexto(n2.id, { texto: "El mercader miente." });
      igual(p.notasContexto()[1].texto, "El mercader miente.", "editar una nota");
      p.moverContexto(n2.id, -1);
      igual(p.notasContexto().map((x) => x.titulo), ["Trama", "Situación inicial"], "subir una nota");
      p.moverContexto(n2.id, -1);
      igual(p.notasContexto().map((x) => x.titulo), ["Trama", "Situación inicial"], "subir la primera no hace nada");
      p.borrarContexto(n2.id);
      igual(p.notasContexto().map((x) => x.titulo), ["Situación inicial"], "borrar una nota");
      igual(N.Partida.desdeJson(p.exportar()).notasContexto().filter((x) => !x.escena).length, 1, "las notas viajan con la partida exportada");
      igual(N.Partida.desdeJson({ formato: 1, id: "x", nombre: "vieja" }).notasContexto(), [], "una partida sin notas de contexto abre bien");
      // Las etiquetas @/# se leen con las listas de los paquetes activos.
      const ms = N.interprete.menciones(n1.texto, c, p).map((x) => [x.marca, x.nombre]);
      igual(ms, [["@", "Brakk"], ["#", "puerto"]], "las etiquetas de una nota se leen como menciones");
      p.borrarContexto(n1.id);
      let r2 = p.anotarContexto(" Trama: El mercader miente");
      const entR2 = p.anotar({ tipo: "contexto", titulo: "Trama", texto: r2.agregado, notaId: r2.nota.id });
      igual([r2.sumada, r2.nota.titulo, r2.nota.texto, r2.nota.anotaciones.map((a) => [a.texto, a.diario])], [false, "Trama", "", [["El mercader miente", entR2.id]]],
        "«>> Título: texto» crea la nota: el texto va en un cuadro enlazado al mensaje del diario (el Texto queda vacío, para escribir a mano)");
      r2 = p.anotarContexto("trama: Y su hijo lo sabe");
      igual([r2.sumada, p.notasContexto().length, p.notasContexto()[0].texto, p.notasContexto()[0].anotaciones.map((a) => a.texto)], [true, 1, "", ["El mercader miente", "Y su hijo lo sabe"]],
        "mismo título (sin distinguir mayúsculas) → otro cuadro (no se pega al Texto)");
      igual(p.textoNota(p.notasContexto()[0]), "El mercader miente\nY su hijo lo sabe", "textoNota: el Texto y los cuadros juntos (para etiquetas, búsqueda y Pistas)");
      r2 = p.anotarContexto("Hoy llegamos tarde al puerto de la ciudad vieja");
      igual([r2.nota.titulo, r2.agregado], ["Hoy llegamos tarde al puerto de", "Hoy llegamos tarde al puerto de la ciudad vieja"], "sin «Título:», el título es el comienzo del texto");
      // Corregir y borrar un cuadro.
      const ntr = p.notasContexto()[0], cu = ntr.anotaciones[0];
      igual([p.editarAnotacionContexto(ntr.id, cu.id, "El mercader mintió"), p.editarAnotacionContexto(ntr.id, cu.id, "  "), ntr.anotaciones[0].texto], [true, false, "El mercader mintió"], "editarAnotacionContexto: cambia el texto; vacío no lo borra");
      p.quitarAnotacionContexto(ntr.id, cu.id);
      igual(ntr.anotaciones.map((a) => a.texto), ["Y su hijo lo sabe"], "quitarAnotacionContexto");
      igual(p.anotarContexto("  "), null, "«>>» vacío no hace nada");
      p.datos.contexto = [];

      // Nota de la escena: ya no hay resumen al cerrarla (se sacó el 2026-12-02).
      const num = p.escenaActual().numero;
      p.anotar({ tipo: "nota", texto: "Llegamos al puerto", deEscena: true });
      p.datos.contexto = [];
      p.agregarContexto({ titulo: "Trama", texto: "El mercader miente" });
      const su = p.sumarAContexto("trama: Y su hijo lo sabe");
      igual([su && su.agregado, p.notasContexto()[0].texto, p.notasContexto()[0].anotaciones.map((a) => a.texto)], ["Y su hijo lo sabe", "El mercader miente", ["Y su hijo lo sabe"]], "«> Título: texto» suma un cuadro a la nota de Contexto existente (el Texto no cambia)");
      // Partidas de antes: las viñetas que se habían pegado al Texto pasan a cuadros, si se reconoce de qué mensaje vinieron.
      const vc = partidaDePrueba([]);
      const nv = vc.agregarContexto({ titulo: "Trama", texto: "Escrito a mano.\n• El mercader miente\nEditada sin viñeta\n• Y su hijo lo sabe" });
      const c1 = vc.anotar({ tipo: "contexto", titulo: "Trama", texto: "El mercader miente", notaId: nv.id });
      vc.anotar({ tipo: "contexto", titulo: "Trama", texto: "Editada a mano antes", notaId: nv.id });
      const c3 = vc.anotar({ tipo: "contexto", titulo: "Trama", texto: "Y su hijo lo sabe", notaId: nv.id });
      vc.anotar({ tipo: "contexto", titulo: "Trama", texto: "Escrito a mano.\n• El mercader miente", notaId: nv.id }); // un «Guardar» (texto entero): no se separa
      const wc = N.Partida.desdeJson(vc.exportar()), nw = wc.notasContexto()[0];
      igual([nw.texto, nw.anotaciones.map((a) => [a.texto, a.diario])], ["Escrito a mano.\nEditada sin viñeta", [["El mercader miente", c1.id], ["Y su hijo lo sabe", c3.id]]],
        "partida vieja: las viñetas sumadas desde el diario pasan a cuadros; lo editado y lo escrito a mano quedan en el Texto");
      igual([wc.separarAnotacionesContexto(), N.Partida.desdeJson(wc.exportar()).notasContexto()[0].anotaciones.length], [0, 2], "la separación de Contexto se hace una sola vez");
      igual(p.sumarAContexto("Sin título que exista: algo"), null, "«> Título: texto» con título inexistente → es nota de escena");
      igual(p.sumarAContexto("solo una nota"), null, "«> texto» sin título → es nota de escena");
      p.datos.contexto = [];

      let pedido = null;
      const uiCtx = (resp) => ({ preguntar: async () => "igual", contexto: async (q) => { pedido = q; return resp(q); } });
      p.editarContexto(p.notaDeEscena(num, true).id, { texto: "Escrito a mano." });
      await new N.Motor(c, p, uiCtx(() => ({ titulo: "x", texto: "y" }))).ejecutar("bas_fin_escena", {});
      igual([pedido, p.notaDeEscena(num).titulo, p.notaDeEscena(num).texto, p.notasContexto().length], [null, "Escena " + num, "Escrito a mano.", 1],
        "al cerrar la escena ya no se ofrece un resumen: la nota de la escena queda como estaba");
      igual(p.textoNota(p.notaDeEscena(num)), "", "la nota de una escena no usa su Texto viejo (queda guardado, pero no se muestra ni entra en búsqueda ni Pistas)");
      const otra = p.abrirEscena({ expectativa: "otra", tipo: "esperada" }).numero;
      igual([p.notaDeEscena(otra).titulo, p.notaDeEscena(otra).texto], ["Escena " + otra, ""], "al empezar una escena se crea su nota de Contexto («Escena N», vacía)");
      await new N.Motor(c, p, uiCtx(() => null)).ejecutar("bas_fin_escena", {});
      igual(p.escenaActual().abierta, false, "fin de escena sin resumen: la escena se cierra igual");

      // Borrar una escena desde el diario se lleva su nota (si no, la próxima escena con ese número heredaría la vieja).
      const ultima = p.escenaActual().numero;
      const testigo = p.agregar("pnjs", { nombre: "Testigo" });
      p.anotarEn("pnjs", testigo.id, { texto: "Vio todo." });
      igual(p.anotacionesDeEscena(ultima).length, 1, "(una nota sumada a una ficha durante la escena)");
      p.borrarDelDiario(p.datos.diario.find((e) => e.tipo === "escena" && e.escena === ultima).id);
      igual(p.notasContexto().some((x) => x.escena === ultima), false, "borrar una escena borra su nota de Contexto");
      igual([(testigo.anotaciones || []).length, p.anotacionesDeEscena(ultima).length], [0, 0], "y las notas que se sumaron a las fichas durante la escena");

      // Partidas de antes: cada escena recibe su nota; un resumen que ya existía pasa a ser su nota, sin repetir las notas «>».
      const ve = partidaDePrueba([]);
      ve.abrirEscena({ expectativa: "Llegar", tipo: "esperada" });
      ve.anotar({ tipo: "nota", texto: "Llegamos al puerto", deEscena: true });
      ve.abrirEscena({ expectativa: "", tipo: "al azar" });
      ve.datos.contexto = [{ id: "r1", titulo: "Resumen de la escena 1", texto: "Empezó (esperada): Llegar\n• Llegamos al puerto\n• ¿Hay guardias? → Sí.", escena: 1 }];
      const we = N.Partida.desdeJson(ve.exportar());
      igual(we.notasContexto().map((x) => [x.titulo, x.escena, x.texto]), [["Escena 1", 1, "Empezó (esperada): Llegar\n• ¿Hay guardias? → Sí."], ["Escena 2", 2, ""]],
        "partida vieja: el resumen existente es la nota de su escena (título por defecto → «Escena N», sin las notas «>» repetidas) y se crean las que faltan");
      we.notaDeEscena(1).texto += "\n• Llegamos al puerto";
      igual(N.Partida.desdeJson(we.exportar()).notaDeEscena(1).texto.endsWith("• Llegamos al puerto"), true, "la limpieza del resumen viejo se hace una sola vez");
    }

    seccion("Notas del diario en las fichas (un cuadro por nota)");
    {
      const q = partidaDePrueba([]);
      q.abrirEscena({ expectativa: "", tipo: "esperada" });
      const pj = q.agregar("pjs", { nombre: "Dorvan", notas: "Valiente." });
      const ev = q.anotar({ tipo: "jugada", texto: "Evento" });
      const a = q.anotarEn("pjs", pj.id, { texto: "  Lo ponen a prueba.  ", diario: ev.id });
      igual([a.texto, a.diario, a.escena, pj.notas, pj.anotaciones.length], ["Lo ponen a prueba.", ev.id, 1, "Valiente.", 1], "anotarEn: cuadro aparte, enlazado al mensaje y a la escena; las notas a mano no cambian");
      igual(q.anotarEn("pjs", pj.id, { texto: "   " }), null, "anotarEn: una nota vacía no se anota");
      const sinDato = q.anotarEn("pjs", pj.id, { texto: "Otra" });
      igual(sinDato.diario, ev.id, "anotarEn sin mensaje: se enlaza al último del diario");
      igual(N.Partida.textoNotas(pj), "Valiente.\n\nLo ponen a prueba.\n\nOtra", "textoNotas: las notas a mano y los cuadros juntos (para Pistas y el buscador)");
      igual(q.anotacionesDeEscena(1).map((x) => [x.lista, x.el.nombre, x.a.texto]), [["pjs", "Dorvan", "Lo ponen a prueba."], ["pjs", "Dorvan", "Otra"]],
        "anotacionesDeEscena: lo sumado a fichas en esa escena (va también en la nota de la escena)");
      igual(q.anotacionesDeEscena(2), [], "anotacionesDeEscena: otra escena, nada");
      const cambios = [q.editarAnotacion("pjs", pj.id, a.id, "Lo pusieron a prueba."), q.editarAnotacion("pjs", pj.id, a.id, "  "), q.editarAnotacion("pjs", pj.id, a.id, "Lo pusieron a prueba.")];
      igual(pj.anotaciones[0].texto, "Lo pusieron a prueba.", "editarAnotacion: cambia el texto; vacío no lo borra");
      igual(cambios, [true, false, false], "editarAnotacion: dice si cambió (vacío o igual, no)");
      igual(q.anotacionesDeEscena(1)[0].a.texto, "Lo pusieron a prueba.", "corregida en la ficha, se ve corregida en la escena (es la misma nota)");
      q.quitarAnotacion("pjs", pj.id, sinDato.id);
      igual(pj.anotaciones.map((x) => x.texto), ["Lo pusieron a prueba."], "quitarAnotacion");
      const prox = q.anotarEn("pjs", pj.id, { texto: "De un procedimiento", diario: "proximo" });
      const sig = q.anotar({ tipo: "jugada", texto: "La tirada" });
      igual(prox.diario, sig.id, "anotarEn con «proximo»: se enlaza al mensaje que se escribe después");
      const copia = q.anotarEn("pjs", pj.id, { texto: "La tirada, con lo mío", diario: ev.id, escena: 3, de: "tirada" });
      igual([copia.diario, copia.escena, copia.de], [ev.id, 3, "tirada"], "anotarEn: copia corregida de una tirada, con la escena de su mensaje y qué era");
      igual(q.anotarEn("pjs", pj.id, { texto: "Sin escena", escena: null }).escena, null, "anotarEn: escena dada vacía (mensaje fuera de escena) no toma la actual");

      // Partidas de antes: lo que se había pegado al final de las notas se separa en cuadros, si se reconoce.
      const v = partidaDePrueba([]);
      const pnj = v.agregar("pnjs", { nombre: "Ilvar", notas: "Leal.\n\nJura protegerme.\nEditada a mano" });
      const pj2 = v.agregar("pjs", { nombre: "Dorvan", notas: "Rasgo: astuto.\nEvento: puesto a prueba.\nEncontramos un sabueso." });
      const e1 = v.anotar({ tipo: "nota", texto: "Ya existe en PNJs: @Ilvar (nota sumada).", aviso: true, notaDe: { lista: "pnjs", id: pnj.id }, agregado: "Jura protegerme." });
      const e2 = v.anotar({ tipo: "nota", texto: "Ya existe: @Ilvar (nota sumada).", aviso: true, notaDe: { lista: "pnjs", id: pnj.id }, agregado: "Algo que después se borró" });
      const e3 = v.anotar({ tipo: "jugada", texto: "", sugerencias: [{ tipo: "nota-en", lista: "pjs", id: pj2.id, nombre: "Dorvan", texto: "Evento: puesto a prueba.\nEncontramos un sabueso.", estado: "anotada" }] });
      const w = N.Partida.desdeJson(v.exportar());
      const pnjW = w.lista("pnjs")[0], pjW = w.lista("pjs")[0];
      igual([pnjW.notas, pnjW.anotaciones.map((x) => [x.texto, x.diario])], ["Leal.\n\nEditada a mano", [["Jura protegerme.", e1.id]]], "partida vieja: la nota «@PNJ: texto» pasa a un cuadro; lo que no se encuentra queda");
      igual([pjW.notas, pjW.anotaciones.map((x) => [x.texto, x.diario])], ["Rasgo: astuto.", [["Evento: puesto a prueba.\nEncontramos un sabueso.", e3.id]]], "partida vieja: la nota aceptada desde un evento pasa a un cuadro");
      igual([w.separarAnotaciones(), N.Partida.desdeJson(w.exportar()).lista("pnjs")[0].anotaciones.length], [0, 1], "la separación se hace una sola vez");
      void e2;
    }

    seccion("Conexiones (mapa mental)");
    {
      const CX = N.conexiones;
      const q = partidaDePrueba([]);
      // Contenido de mentira: solo lo que leen las conexiones (campos marcados con `conexion`).
      const cont = { estado: { listas: {
        pnjs: { texto: "PNJs", campos: {
          lugar: { texto: "Lugar", tipo: "lista", lista: "lugares", conexion: { fuerza: 2, tipo: "otro" } },
          aliados: { texto: "Aliados", tipo: "varios", listas: ["pnjs"], conexion: { fuerza: 4, tipo: "aliado" } },
          enemigos: { texto: "Enemigos", tipo: "varios", listas: ["pnjs"], conexion: { fuerza: 5, tipo: "enemigo" } },
        } },
        lugares: { texto: "Lugares", campos: {} },
      } } };
      const taberna = q.agregar("lugares", { nombre: "Taberna" });
      const ana = q.agregar("pnjs", { nombre: "Ana" });
      const beto = q.agregar("pnjs", { nombre: "Beto", campos: { lugar: taberna.id, aliados: [ana.id] } });
      const cleo = q.agregar("pnjs", { nombre: "Cleo", campos: { enemigos: [beto.id, "borrado"] } });
      const A = { lista: "pnjs", id: ana.id }, B = { lista: "pnjs", id: beto.id }, Cl = { lista: "pnjs", id: cleo.id }, T = { lista: "lugares", id: taberna.id };

      let todas = CX.todas(q, cont);
      igual(todas.length, 3, "salen solas las conexiones de los campos marcados (lugar, aliados, enemigos; el id borrado se ignora)");
      igual(todas.every((c) => c.derivada), true, "las que salen de campos son derivadas");
      igual(CX.vecinos(todas, B).map((v) => [v.con.id, v.conexion.fuerza]), [[cleo.id, 5], [ana.id, 4], [taberna.id, 2]], "vecinos de Beto ordenados de la más fuerte a la más débil");

      // Una conexión a mano reemplaza a la derivada entre los mismos dos (el orden no importa).
      const m = CX.guardar(q, { a: A, b: B, fuerza: 9, tipo: " familia " });
      igual([m.fuerza, m.tipo], [5, "familia"], "la intensidad se limita a 1–5 y el tipo se recorta");
      todas = CX.todas(q, cont);
      igual([todas.length, todas.filter((c) => c.derivada).length], [3, 2], "la manual reemplaza a la derivada del mismo par (no se duplica)");
      igual(CX.guardar(q, { a: B, b: A, fuerza: 2 }).id, m.id, "volver a conectar el mismo par (al revés) actualiza la misma conexión");
      igual(CX.guardar(q, { a: A, b: A }), null, "no se conecta un elemento consigo mismo");
      igual(CX.guardar(q, { a: A, b: { lista: "pnjs", id: "nada" } }), null, "no se conecta con algo que no existe");
      igual(CX.guardar(q, { a: A, b: Cl, fuerza: 1 }).fuerza, 1, "conexión nueva a mano");

      // Borrar la manual hace volver a la derivada.
      CX.borrar(q, m.id);
      igual(CX.todas(q, cont).find((c) => CX.clavePar(c.a, c.b) === CX.clavePar(A, B)).derivada, true, "borrar la manual → vuelve la derivada");

      // Un elemento que se borra se lleva sus conexiones a mano.
      q.quitar("pnjs", cleo.id);
      igual([q.datos.conexiones.length, CX.todas(q, cont).some((c) => c.a.id === cleo.id || c.b.id === cleo.id)], [0, false], "al borrar un elemento se van sus conexiones");

      // Elegir con dado ponderado: Ana pesa 4 y la taberna 2 (total 6): 1-4 → Ana, 5-6 → Taberna.
      const vec = CX.vecinos(CX.todas(q, cont), B);
      igual(vec.map((v) => v.conexion.fuerza), [4, 2], "vecinos de Beto sin Cleo");
      const casos = [[1, ana.id], [4, ana.id], [5, taberna.id], [6, taberna.id]];
      for (const [tirada, esperado] of casos) {
        secuencia([tirada]);
        const r = CX.elegir(vec);
        igual([r.elegido.con.id, r.tirada, r.total], [esperado, tirada, 6], "tirada " + tirada + " de 6 → " + (esperado === ana.id ? "Ana" : "Taberna"));
      }
      igual(CX.elegir([]), null, "sin vecinos no se elige nada");
      secuencia([1]);
      igual(CX.elegir(vec).candidatos.map((c) => [c.desde, c.hasta, Math.round(c.probabilidad * 100)]), [[1, 4, 67], [5, 6, 33]], "los candidatos informan rango y probabilidad");
      U.fuenteAzar = null;

      // Se guarda y se recupera con la partida.
      CX.guardar(q, { a: A, b: T, fuerza: 3, tipo: "otro", nota: "va seguido" });
      const q2 = N.Partida.desdeJson(q.exportar());
      igual(q2.datos.conexiones.map((c) => [c.fuerza, c.tipo, c.nota]), [[3, "otro", "va seguido"]], "las conexiones viajan en la partida exportada");
      igual(CX.colorDeTipo("Enemigo"), "#c0392b", "el color del tipo no distingue mayúsculas");
    }

    seccion("Intérprete con el Básico");
    const casos = [
      ["¿Hay guardias en la entrada?", "pregunta", null],   // el texto no dice nada: la app pregunta la probabilidad antes de tirar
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
    for (const [texto, intencion, prob] of casos) {
      const it = N.interprete.interpretar(texto, c, p);
      igual([it.intencion, it.parametros.probabilidad !== undefined ? it.parametros.probabilidad : null], [intencion, prob], "«" + texto + "»");
    }
    igual(N.interprete.interpretar("Nueva escena: llegamos al puerto", c, p).parametros.expectativa, "llegamos al puerto", "la expectativa es el resto del texto");
    igual(N.interprete.interpretar("¿Qué hace @Capitana Roja?", c, p).menciones[0].existe.nombre, "Capitana Roja", "mención de nombre con espacio");
    const hm = N.interprete.interpretar("¿Avanzo con !Encontrar el mapa? Sigo !Pista_nueva", c, p).menciones;
    igual(hm.map((m) => [m.marca, m.lista, m.nombre, !!m.existe]), [["!", "hilos", "Encontrar el mapa", true], ["!", "hilos", "Pista nueva", false]], "!hilo se reconoce como mención de Hilos (existente y nuevo)");
    igual(N.interprete.interpretar("¡Cuidado! Un guardia", c, p).menciones, [], "un «!» de exclamación no es una mención");
    for (const [a, prob] of [["---", "casi_imposible"], ["--", "muy_improbable"], ["-", "improbable"], ["+", "probable"], ["++", "muy_probable"], ["+++", "casi_seguro"]]) {
      const it = N.interprete.interpretar("¿El guardia está despierto? " + a, c, p);
      igual([it.intencion, it.parametros.probabilidad], ["pregunta", prob], "«¿El guardia está despierto? " + a + "»");
    }
    igual(N.interprete.interpretar("++ ¿Hay guardias?", c, p).base, "Hay guardias?", "el atajo no queda en el texto");
    const iq = N.interprete.interpretar("¿Quién me sigue?", c, p);
    igual([iq.intencion, N.interprete.intenciones(c).filter((i) => ["abierta", "tabla"].includes(i.id)).map((i) => i.paquete || "programa")], ["abierta", ["programa", "programa"]],
      "«Pregunta abierta» y «Tirar en una tabla» son del programa, no de un paquete");
    igual(N.interprete.interpretar(N.interprete.separar("Ok, estoy en un coliseo, ¿yo soy un peleador?").pregunta, c, p).intencion, "pregunta", "de la mezcla se tira solo la pregunta");
    const sug = (t) => N.interprete.sugerencias(t, c, p).map((s) => s.lista + ": " + s.nombre);
    igual(sug("Hablo con @Brakk"), [], "una mención existente no se sugiere");
    igual(sug("Hablo con @Zoe en #el_faro"), ["pnjs: Zoe", "lugares: el faro"], "menciones nuevas → se sugieren");

    seccion("Partida");
    p.asegurarNotasDeEscena(); // las pruebas de Contexto vaciaron las notas de escena a propósito; una partida real siempre las tiene
    const copia = N.Partida.desdeJson(p.exportar());
    igual(JSON.stringify(copia.datos), JSON.stringify(p.datos), "exportar e importar dan lo mismo");

    await pruebasEditor();
    pruebasAyuda();
    await pruebasBienvenida();
    await pruebasPistas();
    await pruebasInterpretacion();
    await pruebasConsulta();
    pruebasPreferencias();
    await pruebasIdiomas();
    await pruebasFormatoGuardado();
    await pruebasDePaquetes();
  }

  // Pruebas de cada paquete.
  async function pruebasDePaquetes() {
    if (!N.paquetes.disponibles.has("basico")) saltar("Pruebas del Básico: falta el paquete");
    else await pruebasBasico();
    if (!N.paquetes.disponibles.has("exploracion")) saltar("Pruebas del paquete libre Exploración: falta el paquete");
    else await pruebasExploracionLibre();
    if (!N.paquetes.disponibles.has("pnj") || !N.paquetes.disponibles.has("exploracion")) saltar("Pruebas del paquete libre PNJ: faltan PNJ o Exploración");
    else await pruebasPnjLibre();
    if (!["basico", "pnj", "palabras"].every((id) => N.paquetes.disponibles.has(id))) saltar("Pruebas del paquete libre Palabras por tema: faltan el Básico, PNJ o Palabras por tema");
    else await pruebasPalabrasLibre();
    if (!["basico", "pnj", "palabras"].every((id) => N.paquetes.disponibles.has(id))) saltar("Pruebas de Crear un PNJ y Conversación (paquete PNJ): faltan el Básico, PNJ o Palabras por tema");
    else await pruebasConversacionLibre();
    if (!["basico", "pnj", "palabras", "aventuras"].every((id) => N.paquetes.disponibles.has(id))) saltar("Pruebas del paquete libre Aventuras: faltan el Básico, PNJ, Palabras por tema o Aventuras");
    else await pruebasAventurasLibre();
    if (!["basico", "exploracion", "pnj", "palabras"].every((id) => N.paquetes.disponibles.has(id))) saltar("Pruebas de exploración (mapa, viaje, mazmorras, asentamientos): faltan paquetes");
    else await pruebasExploracion();
  }

  // Paquete libre «Exploración» (terreno y rasgos de la casilla, contenido propio).
  async function pruebasExploracionLibre() {
    seccion("Paquete Exploración (libre): terreno y rasgos de la casilla");
    const datos = N.paquetes.disponibles.get("exploracion").datos;
    const prueba = { formato: 1, id: "zz-xp", procedimientos: { t: { pasos: [{ tirar: "xp_terreno", ejes: { terreno: "entrada.terreno" }, guardar: "r" }] } } };
    // Cómo es cada rasgo sale de palabras del Básico, de Palabras por tema y de PNJ (desde 2026-12-09).
    const base = ["basico", "palabras", "pnj"].map((id) => N.paquetes.disponibles.get(id).datos);
    const c = N.paquetes.combinarDatos([...base, datos, prueba]);
    // Desde 2026-12-10 Exploración trae también el mapa, Lugares y los procedimientos que eran de Mis tablas: sin avisos de nada.
    igual(c.avisos, [], "sin avisos (rangos completos, tablas, procedimientos y opciones que existen)");
    const simples = Object.entries(c.tablas).filter(([id, t]) => id.startsWith("xp_") && !id.startsWith("xp_mz_") && !/^xp_taberna_/.test(id) && id !== "xp_asentamiento" && t.tipo === "simple");
    igual([Object.keys(c.tablas.xp_terreno.celdasN).length, simples.map(([id]) => id).sort()], [8, []], "8 terrenos; ninguna tabla de detalle (cómo es cada rasgo, y el lugar de interés, salen en palabras)");
    const TIPOS = ["asentamiento", "rio", "lago", "interes", "guarida", "bosquecillo", "claro", "tala", "barranco", "colinas", "afloramiento", "montanas", "pantano"];
    const malos = [], textos = [];
    for (const [k, cel] of Object.entries(c.tablas.xp_terreno.celdasN)) for (const e of cel.entradas) {
      textos.push(e.texto);
      if (e.datos && e.datos.rasgo && (!e.datos.corto || !TIPOS.includes(e.datos.tipo))) malos.push(k + " " + e.texto);
      for (const l of e.luego || []) if (l.tirar ? !c.tablas[l.tirar] : !c.procedimientos[l.llamar]) malos.push(k + ": falta " + (l.tirar || l.llamar));
      if (e.relanzar_si && !/^!opciones\.xp_(interes|guaridas)$/.test(e.relanzar_si)) malos.push(k + ": relanzar " + e.relanzar_si);
    }
    for (const [id, t] of simples) for (const e of t.entradas) { textos.push(e.texto); for (const l of e.luego || []) if (l.tirar ? !c.tablas[l.tirar] : !c.procedimientos[l.llamar]) malos.push(id + ": falta " + (l.tirar || l.llamar)); }
    igual(malos, [], "cada rasgo tiene nombre corto y un tipo que entiende el mapa, y remite a tablas que existen");
    igual([textos.filter((x) => /\?\s*$/.test(x)), textos.filter((x) => /(\d+ ?%|1d\d)/.test(x))], [[], []], "los resultados afirman: ninguno termina en «?» ni trae porcentajes o dados");
    igual([c.opciones.xp_interes.valor, c.opciones.xp_guaridas.valor], [false, false], "lugares de interés y guaridas vienen apagados, como antes");
    const p = partidaDePrueba(["exploracion"]);
    const tirar = async (terreno, tiradas) => { secuencia(tiradas); return (await new N.Motor(c, p, uiFalsa([])).ejecutar("t", { terreno })).lineas.map((l) => l.texto); };
    igual(await tirar("bosque", [58, 3, 5]), ["Terreno de la casilla (Bosque / jungla) · d100: 58 → Los árboles se apartan y dejan un claro", "Palabras: Aspecto · d40: 3 → Roto", "Palabras: Ánimo · d40: 5 → Tenso"], "bosque 58: un claro, y cómo es en dos palabras (Aspecto + Ánimo del Básico)");
    igual(await tirar("pantano", [1]), ["Terreno de la casilla (Pantano) · d100: 1 → Agua hasta los tobillos, niebla baja e insectos"], "pantano 1: nada que destaque");
    igual(await tirar("artico", [97, 10]), ["Terreno de la casilla (Ártico) · d100: 97 [Algo que no es nieve ni hielo: un lugar de interés, se vuelve a tirar] → 10 → Blanco parejo: nieve dura, viento y ninguna huella"], "lugar de interés apagado: se vuelve a tirar");
    p.datos.opciones.xp_interes = true;
    igual(await tirar("artico", [97, 3, 12]), ["Terreno de la casilla (Ártico) · d100: 97 → Algo que no es nieve ni hielo: un lugar de interés", "Lugares · d100: 3 → Escalera", "Lugares · d100: 12 → Ventana"], "con lugares de interés: terreno → dos palabras de Lugares (qué es lo decide el jugador)");
    delete p.datos.opciones.xp_interes;
    // Se activa solo en las partidas existentes (una vez): se sumó así cuando reemplazó tablas de terceros. «PNJ» también (sección 6).
    // Desde 2026-12-10 también «Aventuras» (sección 9). Desde 2026-12-09 Exploración requiere PNJ y Palabras por tema (tira sus palabras): se suman justo antes que ella.
    const l1 = ["basico"], s1 = [];
    igual([N.paquetes.sumarNuevos(l1, s1), l1, s1], [["exploracion", "pnj", "palabras", "aventuras"], ["basico", "pnj", "palabras", "exploracion", "aventuras"], ["exploracion", "pnj", "palabras", "aventuras"]], "partida existente sin Exploración, PNJ, Palabras por tema ni Aventuras: se suman solos y quedan anotados (Aventuras arriba: nadie la requiere)");
    const l2 = ["basico"];
    igual([N.paquetes.sumarNuevos(l2, s1), l2], [[], ["basico"]], "si el jugador la destilda, no vuelve a sumarse");
    const l3 = ["basico", "exploracion"], s3 = [];
    igual([N.paquetes.sumarNuevos(l3, s3), l3, s3], [["pnj", "palabras", "aventuras"], ["basico", "pnj", "palabras", "exploracion", "aventuras"], ["exploracion", "pnj", "palabras", "aventuras"]], "partida que ya tiene Exploración: solo se anota como vista (y se suman PNJ, Palabras por tema y Aventuras)");
    {
      const l4 = ["basico", "zz-otro", "zz-mas"];
      N.paquetes.sumarNuevos(l4, []);
      igual(l4, ["basico", "zz-otro", "zz-mas", "pnj", "palabras", "exploracion", "aventuras"], "se suman justo antes de quien los requiere (PNJ y Palabras por tema antes de Exploración) o arriba de todo");
    }
    igual(N.paquetes.disponibles.has("exploracion-variantes"), false, "Mis tablas ya no existe: se repartió entre Exploración, Básico y PNJ (2026-12-10)");
    await pruebasMazmorrasLibre(datos);
  }

  // Mazmorras del paquete libre «Exploración»: solo sus tablas, sin otros paquetes.
  async function pruebasMazmorrasLibre(datos) {
    seccion("Paquete Exploración (libre): mazmorras");
    const prueba = { formato: 1, id: "zz-mz", procedimientos: {
      sala: { pasos: [{ tirar: "xp_mz_sala", ejes: { tipo: "entrada.tipo" }, guardar: "r" }] },
      tam: { pasos: [{ tirar: "xp_mz_tamano", ejes: { tipo: "entrada.tipo" }, guardar: "r" }] } } };
    const c = N.paquetes.combinarDatos([datos, prueba]);
    const PROCS = /el procedimiento 'mz_(pasillo|sala|tras_puerta)' no existe/;
    igual(c.avisos.filter((a) => /xp_mz_/.test(a) && !PROCS.test(a)), [], "sin avisos en las tablas de mazmorra (rangos completos; solo nombran procedimientos)");
    const tablas = Object.entries(c.tablas).filter(([id]) => id.startsWith("xp_mz_"));
    const TIPOS = ["cloacas", "cripta", "cueva", "fortaleza", "mina", "torre"];
    const cruzadas = tablas.filter(([, t]) => t.tipo === "cruzada");
    igual([tablas.length, cruzadas.map(([id]) => id).sort(), cruzadas.filter(([, t]) => JSON.stringify(Object.keys(t.celdasN).sort()) !== JSON.stringify(TIPOS)).map(([id]) => id)],
      [7, ["xp_mz_entrada", "xp_mz_pasillo", "xp_mz_sala", "xp_mz_sala_contenido", "xp_mz_tamano", "xp_mz_tras_puerta"], []], "7 tablas (peligro, trampa y detalle son palabras; puertas y escaleras no tienen tabla; el pasillo usa el contenido de la sala); las que cambian según el tipo tienen una columna por tipo (sin «sin tipo»: las mazmorras de antes usan Fortaleza en ruinas)");
    igual(c.tablas.xp_mz_tipo.entradas.map((e) => e.datos.id).sort(), TIPOS, "cada tipo de mazmorra es una columna de las tablas cruzadas");
    // Todo lo encadenado existe y pasa el tipo; las medidas tienen su frase; las salas tienen una forma que el plano sabe dibujar.
    const malos = [], textos = [];
    const entradas = (t) => t.tipo === "cruzada" ? Object.values(t.celdasN).flatMap((cel) => cel.entradas) : t.entradas;
    for (const [id, t] of tablas) for (const e of entradas(t)) {
      textos.push(e.texto);
      for (const l of e.luego || []) {
        if (l.tirar && !c.tablas[l.tirar]) malos.push(id + " " + e.rango + ": falta " + l.tirar);
        if (l.tirar && c.tablas[l.tirar] && c.tablas[l.tirar].tipo === "cruzada" && !(l.ejes && l.ejes.tipo)) malos.push(id + " " + e.rango + ": " + l.tirar + " sin tipo");
        if (l.llamar && !/^mz_(pasillo|sala)$/.test(l.llamar) && !(/^xp_pal_/.test(l.llamar) && c.procedimientos[l.llamar])) malos.push(id + " " + e.rango + ": llama a " + l.llamar);
        if (l.llamar && /^mz_/.test(l.llamar) && !(l.con && l.con.tmz)) malos.push(id + " " + e.rango + ": no le pasa el tipo a " + l.llamar);
      }
      if (e.datos && e.datos.frase && !c.textos[e.datos.frase]) malos.push(id + ": falta la frase " + e.datos.frase);
    }
    const sil = (f) => JSON.stringify(N.mazmorra.silueta(f, 1));
    for (const e of entradas(c.tablas.xp_mz_sala)) {
      if (sil(e.datos.forma) === sil("rectangular") && !/rectangular|cuadrad/.test(e.datos.forma)) malos.push("sala " + e.datos.forma + ": el plano no la dibuja");
      if (!e.datos.nombre || !e.datos.salidas || !e.datos.da) malos.push("sala " + e.texto + ": faltan datos");
    }
    igual(malos, [], "todo lo encadenado existe y pasa el tipo; cada medida tiene su frase; cada forma de sala se dibuja");
    igual([textos.filter((x) => /\?\s*$/.test(x)), textos.filter((x) => /\bda[ñn]o\b|salvaci[oó]n|puntos de golpe|\bPG\b/i.test(x))], [[], []], "los resultados afirman y no resuelven mecánicas (ni daño ni tiradas de salvación)");
    igual(N.mazmorra.silueta("irregular", 3).puntos.length, 14, "el plano dibuja la forma «irregular» como una cueva");
    const p = partidaDePrueba(["exploracion"]);
    const tirar = async (id, tipo, tiradas) => { secuencia(tiradas); return (await new N.Motor(c, p, uiFalsa([])).ejecutar(id, { tipo })).lineas.map((l) => l.texto); };
    igual(await tirar("tam", "cripta", [20]), ["Tamaño de la mazmorra (Cripta) · d20: 20 → Necrópolis (de 22 a 50 salas)"], "lo más grande de una cripta es una necrópolis");
    igual(await tirar("tam", "cloacas", [20]), ["Tamaño de la mazmorra (Cloacas) · d20: 20 → Laberinto bajo la ciudad (de 45 a 80 salas)"], "lo más grande de las cloacas también tiene límite");
    igual(await tirar("sala", "cloacas", [7]), ["Sala (Cloacas) · d20: 7 → Cisterna circular: (1d6 + 2) cuadrados de 3 m de diámetro; salidas: 1d6"], "cada tipo tiene sus salas (en las cloacas, cisternas)");
    // El plano dice de qué mazmorra es: el nombre de su mapa de entrada y el lugar al que está atado (para leer el tipo de la ficha).
    N.mazmorra.nuevo(p.datos, "Mina Vieja", "lugar-1");
    const vp = new N.Motor(c, p, uiFalsa([])).vistaPlano();
    igual([vp.raiz, vp.lugar], ["Mina Vieja", "lugar-1"], "el plano dice el nombre y el lugar de su mazmorra");
    await pruebasRehacerMazmorras();
    await pruebasExploracionViaje(datos);
    await pruebasExploracionTaberna(datos);
  }

  // Rehacer las mazmorras de una partida en curso (pedido del jugador, 2026-12-10): con el procedimiento y la entrada del
  // generador de Lugares, como hace la app al abrir la partida.
  async function pruebasRehacerMazmorras() {
    const c = N.paquetes.combinar(["basico", "palabras", "pnj", "exploracion"]);   // la entrada usa palabras de los otros paquetes libres
    const MZ = N.mazmorra, defL = c.estado.listas.lugares, gmz = defL.mapa.generador.mazmorras;
    U.fuenteAzar = null;   // dados de verdad
    igual(!!gmz.rehacer, true, "el generador de Lugares pide rehacer las mazmorras de las partidas en curso");
    const rehacer = async (p) => {
      const m = new N.Motor(c, p, uiFalsa([]));
      return MZ.rehacer(p, "lugares", defL, {
        ejecutar: async (proc, ent) => (await m.ejecutar(proc, ent)).resultado,
        dibujar: async (nombre, id, lote, terreno, campos) => {
          const plano = MZ.nuevo(p.datos, nombre, id);
          plano.generado = lote;
          m.mapaFijo = plano;
          try { await m.ejecutar(gmz.entrada, Object.assign({}, campos, { terreno })); } finally { m.mapaFijo = null; }
        },
        nuevoId: N.utiles.nuevoId,
      });
    };
    const libres = ["basico", "palabras", "pnj", "exploracion"];
    const p = partidaDePrueba(libres), L = p.lista("lugares");
    L.push({ id: "c1", nombre: "Bosque", notas: "", campos: { tipo: "casilla", terreno: "bosque" }, cerrado: false },
      { id: "v1", nombre: "Mina de Tarn", notas: "mía", campos: { tipo: "mazmorra", dentro: "c1", mz_tipo: "" }, cerrado: true, generado: "lote9" },
      { id: "s1", nombre: "Sala del trono", notas: "", campos: { tipo: "locacion", dentro: "v1" }, cerrado: false },
      { id: "o1", nombre: "Posada", notas: "", campos: { tipo: "locacion", dentro: "c1" }, cerrado: false });
    p.datos.conexiones = [{ id: "k1", a: { lista: "lugares", id: "s1" }, b: { lista: "lugares", id: "o1" }, fuerza: 1 },
      { id: "k2", a: { lista: "lugares", id: "c1" }, b: { lista: "lugares", id: "o1" }, fuerza: 1 }];
    const pv = MZ.nuevo(p.datos, "Mina de Tarn", "v1");
    MZ.colocarSala(pv, { forma: "cuadrada", ancho: 2, salidas: 1 });
    MZ.cambiarNivel(p.datos, pv, -1);
    MZ.nuevo(p.datos, "Mazmorra 1");   // un plano suelto, sin ficha
    p.datos.diario.push({ id: "d1", tipo: "mecanico", texto: "Sala", mazmorra: { creados: [], pasos: { [pv.id]: 1 }, despues: { [pv.id]: 1 }, desde: {} } });
    const n = await rehacer(p);
    const LL = p.lista("lugares"), nueva = LL[1], suelta = LL[3];
    const TIPOS = ["cloacas", "cripta", "cueva", "fortaleza", "mina", "torre"];
    igual([n, LL.length, LL[0].id, LL[2].id], [2, 4, "c1", "o1"], "se rehacen la mazmorra de la casilla y la del plano suelto; lo de adentro de la vieja se va y lo demás queda donde estaba");
    igual([nueva.campos.tipo, nueva.campos.dentro, nueva.cerrado, nueva.generado, TIPOS.includes(nueva.campos.mz_tipo), nueva.nombre !== "Mina de Tarn", nueva.notas.startsWith("Mazmorra: ")],
      ["mazmorra", "c1", true, "lote9", true, true, true], "la nueva va en el mismo lugar de la lista, en la misma casilla, tachada como la vieja y del mismo lote, con tipo, nombre y notas nuevos");
    igual([suelta.campos.tipo, suelta.campos.dentro || "", TIPOS.includes(suelta.campos.mz_tipo)], ["mazmorra", "", true], "el plano suelto pasa a ser una mazmorra con ficha, al final de la lista");
    const planos = p.datos.mazmorras.mapas.filter((x) => !x.base);   // (la entrada nueva puede ser una escalera que ya baja un nivel)
    igual([planos.length, planos.map((x) => x.lugar), planos.every((x) => x.elementos.length + x.puertas.length + x.salidas.length > 0)],
      [2, [nueva.id, suelta.id], true], "los planos viejos (con sus niveles) se borran y cada mazmorra nueva tiene el suyo, con la entrada dibujada");
    igual(p.datos.mazmorras.mapas.filter((x) => x.base).every((x) => planos.some((r) => r.id === x.base)), true, "no queda ningún nivel de los planos viejos");
    igual([p.datos.conexiones.map((x) => x.id), "mazmorra" in p.datos.diario.find((x) => x.id === "d1")], [["k2"], false], "se van las conexiones de lo borrado y el diario deja de nombrar los planos viejos");
    {   // El plano interior de un punto de interés (parte 3 de los planos de asentamientos) no es una mazmorra: se conserva.
      const p4 = partidaDePrueba(libres), L4 = p4.lista("lugares"), ci = defL.mapa.asentamiento.interiores;
      L4.push({ id: "c1", nombre: "Bosque", notas: "", campos: { tipo: "casilla", terreno: "bosque" }, cerrado: false },
        { id: "v1", nombre: "Mina", notas: "", campos: { tipo: "mazmorra", dentro: "c1", mz_tipo: "" }, cerrado: false },
        { id: "o1", nombre: "Posada", notas: "", campos: { tipo: "locacion", dentro: "c1", loc_tipo: "posada" }, cerrado: false });
      MZ.nuevo(p4.datos, "Mina", "v1");
      let ri = null;
      for (let i = 0; i < 30 && !(ri && MZ.niveles(p4.datos, ri).length > 1); i++) { N.interior.borrar(p4.datos, "o1"); ri = N.interior.generar(p4.datos, { nombre: "Posada", lugar: "o1", cfg: ci, tipo: "posada", tamano: "ciudad", w: 2, h: 2, frente: 2 }).raiz; }
      const nPisos = MZ.niveles(p4.datos, ri).length;
      p4.datos.diario.push({ id: "d4", tipo: "jugada", mazmorra: { creados: [], pasos: {}, despues: { [ri.id]: 1 }, desde: {} } });
      await rehacer(p4);
      const r2 = N.interior.deLugar(p4.datos, "o1");
      igual([r2 === ri, MZ.niveles(p4.datos, r2).length === nPisos, nPisos > 1, "mazmorra" in p4.datos.diario.find((x) => x.id === "d4"), p4.datos.mazmorras.mapas.filter((m) => !m.base && !m.interior).length],
        [true, true, true, true, 1], "rehacer las mazmorras no toca los planos interiores (ni sus pisos, ni sus entradas del diario)");
    }
    const p2 = partidaDePrueba(libres);
    p2.lista("lugares").push({ id: "c1", nombre: "Bosque", notas: "", campos: { tipo: "casilla" }, cerrado: false });
    igual([await rehacer(p2), "mazmorras" in p2.datos, p2.lista("lugares").length], [0, false, 1], "sin mazmorras no toca nada");
    // La copia de antes del cambio: al rehacer las mazmorras reemplaza la de un cambio anterior (pedido del jugador).
    const p3 = partidaDePrueba(libres), clave = "narrador.respaldo." + p3.datos.id, nombreDe = () => JSON.parse(N.almacen.leer(clave)).nombre;
    p3.datos.nombre = "antes"; p3.guardarRespaldo();
    p3.datos.nombre = "despues"; p3.guardarRespaldo();
    const sinPisar = nombreDe();
    p3.guardarRespaldo(true);
    igual([sinPisar, nombreDe()], ["antes", "despues"], "la copia de antes del cambio no se pisa, salvo al pedir reemplazarla");
    N.almacen.quitar(clave);
  }

  // Clima del día (estación × zona según el terreno) y asentamiento sin marcar.
  async function pruebasExploracionViaje(datos) {
    seccion("Paquete Exploración (libre): clima y asentamiento sin marcar");
    const prueba = { formato: 1, id: "zz-vj", procedimientos: {
      clima: { pasos: [{ fijar: "terreno", valor: "entrada.terreno" }, { tirar: "xp_clima", guardar: "r" }] },
      asent: { pasos: [{ tirar: "xp_asentamiento", guardar: "a" }, { sugerir: "lugares", nombre: "", notas: "{a.texto}.", campos: { tamano: "a.datos.tamano" } }] } } };
    const c = N.paquetes.combinarDatos([datos, prueba]);
    igual(c.avisos.filter((a) => /xp_clima|xp_asentamiento/.test(a) && !/exp_asentamiento/.test(a)), [], "sin avisos en clima y asentamiento (cada celda cubre su dado)");
    const cl = c.tablas.xp_clima;
    igual([cl.dado, cl.ejes.map((e) => e.id), Object.keys(cl.celdasN).length], ["d20", ["estacion", "zona"], 16], "clima: d20, cuatro estaciones por cuatro zonas");
    const p = partidaDePrueba(["exploracion"]);
    const zona = async (terreno) => { secuencia([10]); const r = await new N.Motor(c, p, uiFalsa([])).ejecutar("clima", { terreno }); return r.lineas[0].texto.match(/\(([^)]*)\)/)[1]; };
    const terrenos = ["pradera", "bosque", "colinas", "desierto", "artico", "montanas", "pantano", "costa", "mar", ""];
    const zonas = [];
    for (const t of terrenos) zonas.push(await zona(t));
    igual(zonas, ["Verano · Templada", "Verano · Templada", "Verano · Templada", "Verano · Seca", "Verano · Fría", "Verano · Fría", "Verano · Húmeda", "Verano · Húmeda", "Verano · Húmeda", "Verano · Templada"],
      "la zona sale del terreno (sin terreno, Templada) y, sin la opción, la estación es Verano");
    const as = c.tablas.xp_asentamiento;
    igual([as.dado, as.entradas.length, as.entradas.filter((e) => !["asentamiento", "aldea", "pueblo", "ciudad", "metropolis"].includes(e.datos.tamano) || e.nota).length], ["d10", 10, 0],
      "asentamiento sin marcar: d10, cada clase con su tamaño y sin nota (cómo es lo dan las palabras al presentarlo)");
    secuencia([10]);
    const r = await new N.Motor(c, p, uiFalsa([])).ejecutar("asent", {});
    igual([r.sugerencias.length, r.sugerencias[0].campos.tamano, r.sugerencias[0].notas], [1, "pueblo", as.entradas[9].texto + "."], "el asentamiento se propone con su tamaño (así no se pregunta al presentarlo)");
  }

  // Las tablas de taberna y rumores, solas (acá se prueba el nombre con un procedimiento
  // de prueba que hace lo mismo que el de Exploración).
  async function pruebasExploracionTaberna(datos) {
    seccion("Paquete Exploración (libre): nombre de taberna");
    const prueba = { formato: 1, id: "zz-tb", procedimientos: { nombre: { pasos: [
      { tirar: "xp_taberna_primera", guardar: "a" }, { tirar: "xp_taberna_segunda", guardar: "b" }, { fijar: "g", valor: "b.datos.g" }, { fijar: "art", valor: "g == 'f' ? 'La ' : 'El '" },
      { devolver: "a.datos.modo == 'adj' ? art + b.texto + ' ' + (g == 'f' ? a.datos.f : a.datos.m) : (a.datos.modo == 'y' ? a.datos.pref + ' ' + (g == 'f' ? 'la ' : 'el ') + b.texto : (a.datos.modo == 'de' ? a.datos.pref + (g == 'f' ? ' de la ' : ' del ') + b.texto : art + b.texto + ' ' + a.datos.pref))" }] } } };
    const c = N.paquetes.combinarDatos([datos, prueba]);
    igual(c.avisos.filter((a) => /\bxp_taberna/.test(a)), [], "sin avisos en el nombre de taberna (cada tabla cubre su dado)");
    const IDS = ["xp_taberna_primera", "xp_taberna_segunda"];
    igual(IDS.map((id) => c.tablas[id].dado), ["d20", "d20"], "el mismo dado que las tablas viejas");
    igual(Object.keys(c.tablas).filter((id) => /^xp_(taberna_(cuartos|rumores)|rumor_|interiores)/.test(id)), [], "sin tablas de habitaciones, rumores ni interiores: se usan dados o tablas que ya existían");
    igual([c.tablas.xp_taberna_primera.entradas.filter((e) => !["adj", "y", "de", "final"].includes(e.datos.modo) || (e.datos.modo == "adj" && !(e.datos.m && e.datos.f))).length,
      c.tablas.xp_taberna_segunda.entradas.filter((e) => !["m", "f"].includes(e.datos.g)).length], [0, 0], "cada primera parte con su modo y cada segunda con su género");
    igual(IDS.flatMap((id) => c.tablas[id].entradas.map((e) => e.texto)).filter((x) => /[?¿]/.test(x)), [], "sin preguntas: los resultados afirman");
    const p = partidaDePrueba(["exploracion"]);
    const nombre = async (a, b) => { secuencia([a, b]); return (await new N.Motor(c, p, uiFalsa([])).ejecutar("nombre", {})).resultado; };
    igual([await nombre(1, 7), await nombre(7, 7), await nombre(16, 7), await nombre(9, 7), await nombre(4, 2), await nombre(18, 19), await nombre(6, 13)],
      ["La Liebre Tuerta", "El Barquero y la Liebre", "La Guarida de la Liebre", "La Liebre sin Dueño", "El Rincón del Gallo", "El Tambor y el Lobo", "El Tejón Risueño"],
      "nombres de taberna en los cuatro modos: concuerdan el artículo, el adjetivo y «del» / «de la»");
  }

  // Crear, duplicar, editar y exportar paquetes desde la app. Deja el almacenamiento del navegador como estaba
  // (la app y estas pruebas comparten el mismo origen).
  function pruebasAyuda() {
    seccion("Ayuda: guías, tutoriales y avisos que traen los paquetes");
    const P = N.paquetes;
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
    const c = P.combinarDatos([base]);
    igual([Object.keys(c.ayuda.guias), Object.keys(c.ayuda.tutoriales), c.ayuda.sugerencias.length, c.ayuda.tutoriales.t1.paquete, c.ayuda.sugerencias[0].paquete], [["zz-ay"], ["t1"], 2, "zz-ay", "zz-ay"], "combinar: la guía, los tutoriales y los avisos de cada paquete");
    igual(c.avisos.filter((a) => /Ayuda/.test(a)), [], "una ayuda bien armada no da avisos");
    igual(c.estado.listas.cosas.ayuda, "Sobre las cosas", "la ayuda («?») de una lista llega al contenido combinado");
    igual(Object.keys(P.combinarDatos([Object.assign(U.clonar(base), { ayuda: { guia: {} } })]).ayuda.guias), [], "una guía vacía no cuenta como guía");
    igual(P.combinarDatos([{ formato: 1, id: "zz-sin" }]).ayuda, { guias: {}, tutoriales: {}, sugerencias: [] }, "un paquete sin ayuda no trae nada");

    const malo = U.clonar(base);
    malo.ayuda.tutoriales.t1.pasos = [{ texto: "x", donde: "cielo" }, { texto: "y", donde: "atajo:Nada" }, { texto: "z", donde: "seccion:lista:fantasma", abrir: "mapa:fantasma" }, { donde: "css:" }, { texto: "w", abrir: "volar" }];
    malo.ayuda.tutoriales.vacio = { titulo: "sin pasos" };
    malo.ayuda.sugerencias = [{ texto: "a", cuando: {} }, { texto: "b", cuando: { procedimiento: "q" } }, { texto: "c", cuando: { evento: "nunca" } }, { texto: "d", cuando: { evento: "inicio" }, tutorial: "no" }, { cuando: { intencion: "i" } }, { texto: "e", cuando: { intencion: "zz" }, lista_vacia: "nada" }, { texto: "f", cuando: { evento: "partida-nueva" }, guia: "fantasma" }];
    malo.ayuda.guia.secciones[0].tutorial = "nope";
    const av = P.combinarDatos([malo]).avisos.filter((a) => /Ayuda/.test(a));
    const hay = (re) => av.some((a) => re.test(a));
    igual([hay(/'cielo' no se entiende/), hay(/no hay un atajo llamado 'Nada'/), hay(/la lista 'fantasma' no existe/), hay(/paso 4: no tiene texto/), hay(/«donde» 'css:' no se entiende/), hay(/«abrir» 'volar' no se entiende/), hay(/'vacio': no tiene pasos/)],
      [true, true, true, true, true, true, true], "avisa de pasos de tutorial mal armados (donde, abrir, lista o atajo inexistente, sin texto, sin pasos)");
    igual([hay(/aviso 1: «cuando» tiene que decir/), hay(/el procedimiento 'q' no existe/), hay(/el evento 'nunca' no existe/), hay(/el tutorial 'no' no existe/), hay(/aviso 5: no tiene texto/), hay(/la intención 'zz' no existe/), hay(/la lista 'nada' no existe/), hay(/sección 1: el tutorial 'nope' no existe/), hay(/sección con id 'fantasma'/), hay(/'partida-nueva' no existe/)],
      [true, true, true, true, true, true, true, true, true, false], "avisa de avisos mal armados (cuando, procedimiento, intención, evento, lista, tutorial o sección de la guía inexistente, sin texto) y de una guía que ofrece un tutorial inexistente");

    // Eventos propios: un procedimiento con el paso `ayuda_evento` crea un evento que un aviso puede esperar.
    const propio = U.clonar(base);
    propio.procedimientos.p.pasos = [{ si: "1 == 1", entonces: [{ ayuda_evento: "algo_raro" }] }];
    propio.ayuda.sugerencias = [{ texto: "a", cuando: { evento: "algo_raro" } }, { texto: "b", cuando: { evento: "nunca" } }];
    const avp = P.combinarDatos([propio]).avisos.filter((a) => /Ayuda/.test(a));
    igual([avp.some((a) => /'algo_raro' no existe/.test(a)), avp.some((a) => /'nunca' no existe/.test(a))], [false, true], "un evento que pide un procedimiento (ayuda_evento) es válido para un aviso; uno que nadie pide, no");

    if (N.ayuda) {
      const F = N.ayuda.formato;
      igual(F("**a** y `b`\n\nc <i>"), "<p><b>a</b> y <code>b</code></p><p>c &lt;i&gt;</p>", "texto de ayuda: negrita, código y párrafos; el HTML se escapa");
      igual([F(""), F(undefined), F("a\nb")], ["", "", "<p>a<br>b</p>"], "texto de ayuda: vacío y salto de línea");
    } else saltar("formato del texto de ayuda (js/ayuda.js no está cargado)");
  }

  // La bienvenida del diario vacío: los textos y que cada pregunta se tire al hacer clic, sin que la app pida nada más.
  async function pruebasBienvenida() {
    seccion("Bienvenida del diario vacío");
    igual(N.Partida.nueva("Prueba", ["basico"]).datos.diario, [], "una partida nueva arranca con el diario vacío");
    const b = N.ayuda.bienvenida, h = N.ayuda.htmlBienvenida(true), sin = N.ayuda.htmlBienvenida(false);
    igual([h.includes(b.texto), h.includes(b.invita), (h.match(/data-bienvenida="\d"/g) || []).length], [true, true, 3], "muestra la presentación y las tres preguntas");
    igual([sin.includes(b.texto), sin.includes("data-bienvenida")], [true, false], "sin paquetes activos, la presentación sola (no habría con qué responder)");
    const ids = N.paquetes.ordenPorDefecto(), c = N.paquetes.combinar(ids), p = partidaDePrueba(ids);
    const salidas = [];
    for (const t of b.preguntas) {
      const it = N.interprete.interpretar(t, c, p), def = N.interprete.intenciones(c).find((i) => i.id === it.intencion) || {};
      const falta = Object.entries(def.parametros || {}).filter(([k, d]) => d.eje && d.preguntar && !it.parametros[k]).map(([k]) => k);
      let pidio = false;
      const ui = { preguntar: async () => { pidio = true; return null; } };
      secuencia([20, 60, 20, 60, 20, 60]);
      const r = await new N.Motor(c, p, ui).ejecutar(N.interprete.procedimiento(def, it.parametros), it.parametros);
      salidas.push([it.intencion, falta, pidio, r.lineas.length > 0]);
    }
    igual(salidas.map((s) => s.slice(1)), b.preguntas.map(() => [[], false, true]), "cada pregunta se tira directo: " + salidas.map((s) => s[0]).join(", "));

    // Los avisos no tapan las preguntas: con una pregunta de mentira que ocupa toda la página (acá no se cargan los estilos), y después sin ella.
    const antes = N.app, prefs = {}, tapa = document.createElement("div");
    const avisos = () => Array.from(document.querySelectorAll("#capa-ayuda .ayuda-aviso .ayuda-titulo")).map((x) => x.textContent);
    const limpiar = () => { const capa = document.getElementById("capa-ayuda"); if (capa) capa.remove(); };
    tapa.innerHTML = '<button type="button" data-bienvenida="0" style="position:fixed;top:-100000px;left:0;width:100vw;height:200000px;opacity:0"></button>';
    N.app = { prefs, contenido: c, partida: p, guardarPreferencias() {} };
    const medida = window.matchMedia;
    let celular = false;
    window.matchMedia = () => ({ matches: celular });   // así da lo mismo en qué pantalla se corran las pruebas
    try {
      limpiar();
      document.body.appendChild(tapa);
      N.ayuda.alIniciar();
      N.ayuda.evento("partida-nueva");
      igual([avisos(), Object.keys(prefs.ayuda.vistos)], [[], []], "si taparían las preguntas, «Tutorial disponible» y «Partida nueva» no salen (ni cuentan como vistos)");
      tapa.remove();
      N.ayuda.evento("jugada", {});
      igual(avisos(), ["Tutorial disponible"], "después de la primera tirada sale «Tutorial disponible»");
      N.ayuda.evento("jugada", {});
      N.ayuda.evento("jugada", {});
      igual(avisos(), ["Tutorial disponible", "Partida nueva"], "el otro sale en la tirada siguiente, y ninguno se repite");
      limpiar();
      N.app = { prefs: {}, contenido: c, partida: p, guardarPreferencias() {} };
      N.ayuda.alIniciar();
      igual(avisos(), ["Tutorial disponible"], "si no tapa las preguntas, sale al abrir, como siempre");
      celular = true;
      N.ayuda.evento("partida-nueva");
      igual(avisos(), ["Partida nueva"], "en celular hay un aviso a la vez: el nuevo reemplaza al anterior");
      document.querySelector("#capa-ayuda .ayuda-aviso").remove();
      N.ayuda.evento("jugada", {});
      igual(avisos(), ["Tutorial disponible"], "y el que recién había salido vuelve en la tirada siguiente");
    } finally { window.matchMedia = medida; tapa.remove(); limpiar(); if (antes === undefined) delete N.app; else N.app = antes; }
  }

  async function pruebasEditor() {
    seccion("Editor de paquetes: guardado, duplicado, restauración y exportación");
    const P = N.paquetes;
    const CLAVES = ["narrador.paquetes.importados", "narrador.paquetes.editados"];
    const crudo = CLAVES.map((k) => localStorage.getItem(k));
    const original = P.disponibles.get("prueba-generica");
    const ids = ["zz-prueba-nuevo", "zz-prueba-copia"];
    try {
      igual(["mis-tablas", "a1", "Mis Tablas", "x y", "", "-a"].map(P.idValido), [true, true, false, false, false, false], "ids de paquete válidos");

      const nuevo = P.nuevo("zz-prueba-nuevo", "Prueba nuevo");
      igual([nuevo.id, nuevo.nombre, P.disponibles.get("zz-prueba-nuevo").origen], ["zz-prueba-nuevo", "Prueba nuevo", "importado"], "paquete nuevo: queda registrado como propio");
      let falla = null;
      try { P.nuevo("zz-prueba-nuevo", "otra vez"); } catch (e) { falla = e.message; }
      igual(Boolean(falla), true, "no se puede crear otro con el mismo id");
      falla = null;
      try { P.nuevo("Con Espacios", "x"); } catch (e) { falla = e.message; }
      igual(Boolean(falla), true, "no se acepta un id con mayúsculas ni espacios");

      const editado = U.clonar(nuevo);
      editado.tablas = { t: { nombre: "T", tipo: "simple", dado: "d6", entradas: [{ rango: "1-6", texto: "x" }] } };
      P.guardarEdicion(editado);
      igual(Object.keys(P.disponibles.get("zz-prueba-nuevo").datos.tablas), ["t"], "guardar un paquete propio actualiza el registro");
      igual(Object.keys(JSON.parse(localStorage.getItem(CLAVES[0]))).includes("zz-prueba-nuevo"), true, "…y lo escribe en el navegador");
      const texto = P.exportar("zz-prueba-nuevo");
      igual([texto.startsWith("Narrador.paquete("), JSON.stringify(P.desenvolver(texto)) === JSON.stringify(P.disponibles.get("zz-prueba-nuevo").datos)], [true, true], "exportar da un .js que se vuelve a leer igual");

      const copia = P.duplicar("prueba-generica", "zz-prueba-copia", "Mi copia");
      igual([copia.id, copia.nombre, JSON.stringify(copia.tablas) === JSON.stringify(original.datos.tablas), P.disponibles.get("prueba-generica").datos === original.datos], ["zz-prueba-copia", "Mi copia", true, true], "duplicar: copia las tablas y no toca al original");
      const avRequiere = (lista) => P.combinarDatos(lista).avisos.filter((a) => /requiere/.test(a)).length;
      igual([copia.reemplaza, avRequiere([{ formato: 1, id: "zz-x", requiere: ["prueba-generica"] }]), avRequiere([{ formato: 1, id: "zz-x", requiere: ["prueba-generica"] }, copia])], ["prueba-generica", 1, 0], "una copia cumple el «requiere» del paquete que reemplaza");
      falla = null;
      try { P.duplicar("prueba-generica", "zz-prueba-copia"); } catch (e) { falla = e.message; }
      igual(Boolean(falla), true, "no se puede duplicar sobre un id que ya existe");

      // Editar un paquete que viene con la app: queda como versión propia y se puede restaurar.
      const cambio = U.clonar(original.datos);
      cambio.nombre = "Prueba editada";
      P.guardarEdicion(cambio);
      let reg = P.disponibles.get("prueba-generica");
      igual([reg.editado, reg.origen, reg.datos.nombre, reg.original.nombre], [true, "app", "Prueba editada", "Prueba"], "editar un paquete de la app: versión propia, el original queda guardado aparte");
      igual(Boolean(JSON.parse(localStorage.getItem(CLAVES[1]))["prueba-generica"]), true, "…y se escribe en las ediciones del navegador");
      P.disponibles.set("prueba-generica", { datos: original.datos, origen: "app" }); // como al recargar la página
      P.leerEditados();
      reg = P.disponibles.get("prueba-generica");
      igual([reg.editado, reg.datos.nombre], [true, "Prueba editada"], "al recargar, la versión propia vuelve a tapar al original");
      P.restaurar("prueba-generica");
      reg = P.disponibles.get("prueba-generica");
      igual([reg.editado, reg.datos.nombre, Boolean((JSON.parse(localStorage.getItem(CLAVES[1])) || {})["prueba-generica"])], [undefined, "Prueba", false], "restaurar: vuelve el original y se borra la versión propia");

      // Revisar un paquete sin registrarlo.
      const malo = { formato: 1, id: "zz-malo", tablas: { t: { tipo: "simple", dado: "d6", lista: ["a", "b", "c", "d", "e"] } }, procedimientos: { p: { pasos: [{ tirar: "no_existe" }, { si: "1 +", entonces: [] }] } } };
      const av = P.combinarDatos([malo]).avisos;
      igual([av.some((a) => /no hay resultado para 6/.test(a)), av.some((a) => /no_existe/.test(a)), av.some((a) => /1 \+/.test(a) || /Procedimiento 'p'/.test(a))], [true, true, true], "combinarDatos avisa de huecos, tablas inexistentes y expresiones mal escritas");

      // Pegar filas en una tabla.
      const f = N.editor.filasDesdeTexto;
      igual(f("1-3 | Nada\n4: Algo\n\nOtra", 1, false), [{ rango: "1-3", texto: "Nada" }, { rango: "4", texto: "Algo" }, { rango: "5", texto: "Otra" }], "pegar filas: rangos escritos y numeración a continuación");
      igual(f("Uno\nDos", 7, false), [{ rango: "7", texto: "Uno" }, { rango: "8", texto: "Dos" }], "pegar filas: sin número se sigue desde donde se pide");
      const pa = N.editor.patronAsistido;
      igual([pa("empieza", "Hablo, Charlo"), pa("contiene", "Ñandú, a.b"), pa("empieza", " , ")], ["^(hablo|charlo)\\b", "\\b(nandu|a\\.b)\\b", null], "asistente de patrones: empieza con / contiene, sin tildes y con signos escapados");
      igual(f("Uno\nDos", 1, true), [{ texto: "Uno", peso: 1 }, { texto: "Dos", peso: 1 }], "pegar filas en una tabla por pesos");
    } catch (e) {
      igual("error: " + e.message, "sin errores", "el editor de paquetes no falló");
    } finally {
      CLAVES.forEach((k, i) => { if (crudo[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, crudo[i]); });
      for (const id of ids) P.disponibles.delete(id);
      P.disponibles.set("prueba-generica", original);
    }
  }

  // Paquete libre «PNJ».
  async function pruebasPnjLibre() {
    seccion("Paquete PNJ (libre): palabras propias");
    const c = N.paquetes.combinarDatos(["basico", "pnj", "exploracion"].map((id) => N.paquetes.disponibles.get(id).datos));
    igual(c.avisos.filter((a) => /pn_/.test(a)), [], "sin avisos en las tablas del paquete PNJ");
    const IDS = ["pn_silabas", "pn_apariencia"];
    igual(IDS.map((id) => [c.tablas[id].dado, c.tablas[id].entradas.length]), IDS.map(() => ["d100", 100]), "d100 con cien palabras cada una ");
    igual(c.tablas.pn_silabas.entradas.filter((e) => e.texto.length > 4 || /\s/.test(e.texto)).map((e) => e.texto), [], "sílabas de 1 a 4 letras, sin espacios");
    const todas = IDS.flatMap((id) => c.tablas[id].entradas.map((e) => e.texto));
    igual(todas.filter((x) => /[?¿.:;]/.test(x) || x.split(" ").length > 4), [], "palabras que inspiran: sin preguntas ni frases");
    igual(c.tablas.pn_apariencia.palabras, true, "apariencia son palabras para interpretar");
    const ap = c.tablas.pn_apariencia.entradas;
    secuencia([1, 100]);
    const r = await new N.Motor(c, partidaDePrueba(["pnj", "exploracion"]), uiFalsa([])).ejecutar("pn_apariencia", {});
    igual(r.lineas.map((l) => l.texto).pop(), ap[0].texto + " / " + ap[99].texto, "pedir Apariencia de una persona por su nombre tira dos palabras y las junta");
    secuencia([5, 5, 7]);
    const r2 = await new N.Motor(c, partidaDePrueba(["pnj", "exploracion"]), uiFalsa([])).ejecutar("pn_apariencia", {});
    igual(r2.lineas.map((l) => l.texto).pop(), ap[4].texto + " / " + ap[6].texto, "la segunda palabra no repite la primera (se vuelve a tirar)");
  }

  // Paquete libre «Palabras por tema» y las palabras de personajes del paquete PNJ (sección 10).
  async function pruebasPalabrasLibre() {
    seccion("Paquete Palabras por tema (libre) y palabras de personajes");
    const ids = ["basico", "pnj", "palabras"];
    const c = N.paquetes.combinar(ids);
    igual(c.avisos, [], "sin avisos (tablas completas, referencias válidas)");
    const propias = Object.values(c.tablas).filter((t) => /^(pt|pn)_/.test(t.id) && t.id !== "pn_silabas" && t.id !== "pn_apariencia" && t.grupo !== "PNJ · Conversación");
    const llenas = propias.filter((t) => !t.vacia), vacias = propias.filter((t) => t.vacia);
    igual([llenas.map((t) => t.id).sort(), vacias.length],
      [["pn_identidad", "pn_motivaciones", "pn_personalidad", "pt_ciudades", "pt_giros", "pt_lugares", "pt_mazmorras", "pt_objetos", "pt_poderes", "pt_tono", "pt_trampas"], 31],
      "11 tablas tienen palabras; las otras 31 están vacías");
    igual(llenas.filter((t) => t.dado !== "d100" || t.entradas.length !== 100 || new Set(t.entradas.map((e) => e.texto)).size !== 100 || !t.procedimiento || !(t.temas || []).length).map((t) => t.id), [],
      "d100 con cien palabras distintas, dos por tirada, y temas que las eligen en una pregunta abierta");
    igual(llenas.flatMap((t) => t.entradas.map((e) => e.texto)).filter((x) => /[?¿.:;]/.test(x) || x.split(" ").length > 4), [], "palabras que inspiran: sin preguntas ni frases");
    igual(vacias.filter((t) => !/ \(vacía\)$/.test(t.nombre) || t.temas || t.entradas.length !== 1).map((t) => t.id), [], "las vacías dicen «(vacía)», avisan que no tienen palabras y ninguna pregunta las elige sola");
    const menus = c.interprete.atajos.filter((a) => a.intencion === "elemento").map((a) => a.solo_grupo);
    igual(propias.filter((t) => !menus.includes(t.grupo)).map((t) => t.id), [], "cada tabla está en un menú (los de Palabras por tema y «Palabras de personajes» del PNJ)");

    const p = partidaDePrueba(ids), m = new N.Motor(c, p, uiFalsa([]));
    const ci = c.tablas.pt_ciudades.entradas;
    secuencia([3, 3, 8]);
    igual((await m.ejecutar("pt_pedido", { tabla: "pt_ciudades" })).lineas.map((l) => l.texto).pop(), ci[2].texto + " / " + ci[7].texto, "la tabla elegida en la etiqueta: dos palabras, la segunda sin repetir");
    igual((await m.ejecutar("pt_pedido", { tabla: "pt_olores" })).lineas.map((l) => l.texto), ["Esta tabla todavía no tiene palabras: si te hace falta, se escribe."], "una vacía avisa que todavía no tiene palabras, sin tirar nada");
    igual((await m.ejecutar("pn_rasgos", {})).lineas.map((l) => l.texto), ["Esta tabla todavía no tiene palabras: si te hace falta, se escribe."], "también las vacías de personajes");
    igual((await m.ejecutar("pt_pedido", {})).lineas.map((l) => l.tipo), ["ayuda"], "sin tabla elegida: avisa que se elige en la etiqueta");

    const casos = [
      ["¿Cómo es la ciudad?", "pt_ciudades"], ["¿Qué tono tiene la aventura?", "pt_tono"], ["¿Cómo es la trampa?", "pt_trampas"],
      ["¿Qué quiere el guardia?", "pn_motivaciones"], ["¿A qué se dedica el viejo?", "pn_identidad"], ["¿Cómo es su personalidad?", "pn_personalidad"],
      ["¿Cómo es la cripta?", "pt_mazmorras"], ["¿Qué poderes tiene?", "pt_poderes"],
    ];
    for (const [texto, tabla] of casos) {
      const it = N.interprete.interpretar(texto, c, p);
      igual([it.intencion, it.parametros.tabla], ["elemento", tabla], "«" + texto + "»");
    }
    // Si dos tablas empatan en el tema, gana la del paquete con más prioridad (la del que carga después).
    const zz = (id) => ({ formato: 1, id, tablas: { [id + "_t"]: { nombre: "T", tipo: "simple", dado: "d2", lista: ["x", "y"], temas: ["^(?:que|como)\\b.*?\\b(zorgos?)\\b"] } } });
    const ce = N.paquetes.combinarDatos([zz("zz1"), zz("zz2")]);
    igual(N.interprete.tablasPorTemas("¿Cómo es el zorgo?", ce), ["zz2_t", "zz1_t"], "empate de temas: primero la del paquete que carga después");

    // Botones en la ficha de cada PNJ (el PNJ suma `acciones` a la lista del Básico, que conserva lo suyo).
    const acc = c.estado.listas.pnjs.acciones;
    const ver = (tipo) => acc.filter((a) => N.expresiones.evaluar(a.si, { el: { campos: tipo ? { tipo } : {} } })).map((a) => a.texto);
    igual([ver(), ver("persona"), ver("faccion"), ver("criatura"), c.estado.listas.pnjs.texto], [["A qué se dedica", "Qué quiere", "Personalidad"], ["A qué se dedica", "Qué quiere", "Personalidad"], [], [], "PNJs y facciones"],
      "la ficha de un PNJ (no la de una facción ni la de una criatura) tiene un botón por tabla de personajes");
    const sumadas = N.paquetes.combinarDatos([{ formato: 1, id: "zz1", estado: { listas: { cosas: { texto: "Cosas", acciones: [{ texto: "A", procedimiento: "p" }] } } }, procedimientos: { p: { pasos: [] } } },
      { formato: 1, id: "zz2", estado: { listas: { cosas: { acciones: [{ texto: "B", procedimiento: "p" }] } } } }]);
    igual([sumadas.estado.listas.cosas.acciones.map((a) => a.texto + "@" + a.paquete), sumadas.estado.listas.cosas.texto], [["A@zz1", "B@zz2"], "Cosas"], "dos paquetes suman botones a la ficha de la misma lista");
    const pnj = { id: "x1", nombre: "Brenna", campos: {} };
    p.datos.listas = p.datos.listas || {};
    secuencia([1, 100]);
    const rm = await m.ejecutar("pn_motivaciones", { pnj: "Brenna", pnj_id: pnj.id });
    const mo = c.tablas.pn_motivaciones.entradas;
    igual(rm.lineas.map((l) => l.texto).pop(), mo[0].texto + " / " + mo[99].texto, "el botón «Qué quiere» tira dos palabras de Motivaciones");
  }

  // Crear un PNJ y Conversación del paquete PNJ .
  async function pruebasConversacionLibre() {
    seccion("Paquete PNJ: crear un PNJ y conversación");
    const ids = ["basico", "pnj", "palabras"];
    const c = N.paquetes.combinar(ids);
    igual(c.avisos, [], "sin avisos");
    const T = c.tablas;
    igual([T.pn_animo.ejes[0].valores.map((v) => v.id), T.pn_animo.resultados.length, !!T.pn_actitud, T.pn_planteo.dado, new Set(T.pn_planteo.entradas.map((e) => e.texto)).size, T.pn_tema.entradas.length, new Set(T.pn_tema.entradas.map((e) => e.texto)).size],
      [["aliado", "amistoso", "neutral", "desconfiado", "enemigo"], 9, false, "d100", 100, 100, 100], "5 relaciones, 9 ánimos, sin tabla de actitud, 100 palabras de qué trae a la charla y 100 temas distintos");
    const p0 = partidaDePrueba(ids), m0 = new N.Motor(c, p0, uiFalsa([]));
    const tira = (t, ejes, n) => { secuencia([n]); return m0.tirarTabla(t, ejes).entrada.id; };
    igual([tira("pn_animo", { relacion: "enemigo" }, 1), tira("pn_animo", { relacion: "enemigo" }, 95), tira("pn_animo", { relacion: "enemigo" }, 96), tira("pn_animo", { relacion: "neutral" }, 50), tira("pn_animo", { relacion: "aliado" }, 100), tira("pn_animo", { relacion: "aliado" }, 6), tira("pn_animo", { relacion: "aliado" }, 13)],
      ["cortante", "indiferente", "amable", "indiferente", "entusiasta", "indiferente", "amable"], "ánimo según la relación: los bordes de las columnas");
    {
      // Cuántas veces sale cada lado según la relación (revisado 2026-12-10: menos resultados «raros»).
      const lado = (rel) => { const c = { neg: 0, ind: 0, pos: 0 }; for (let n = 1; n <= 100; n++) { const i = T.pn_animo.resultados.findIndex((r) => r.id === tira("pn_animo", { relacion: rel }, n)); c[i < 4 ? "neg" : i === 4 ? "ind" : "pos"]++; } return [c.neg, c.ind, c.pos]; };
      igual(["aliado", "amistoso", "neutral", "desconfiado", "enemigo"].map(lado), [[5, 7, 88], [12, 15, 73], [34, 32, 34], [73, 15, 12], [88, 7, 5]], "negativo / indiferente / positivo por relación: un aliado sale negativo o indiferente el 12 %, un enemigo positivo el 5 %");
    }
    const dados = (t) => { const a = Math.min(12, t - 1); return [a, t - a]; };
    const acc = (total, sesgo) => { secuencia(dados(total)); return m0.tirarTabla("pn_conv_accion", { sesgo: String(sesgo) }).entrada.id; };
    // 1 en tu contra, 2 trampa, 3 condición, 4 trato, 5 sabe algo de vos, 6 se le escapa algo, 7 interrupción, 8 te pide ayuda, 9 te da algo, 10 revela, 11 se juega por vos.
    const ESP = [[2, "1"], [5, "1"], [6, "2"], [7, "2"], [8, "3"], [9, "3"], [10, "4"], [11, "4"], [12, "5"], [13, "6"], [14, "7"], [15, "8"], [16, "8"], [17, "9"], [18, "9"], [19, "10"], [20, "10"], [21, "11"], [24, "11"]];
    igual(ESP.map(([t]) => acc(t, 0)), ESP.map(([, id]) => id), "acción del PNJ sin sesgo: los bordes de cada resultado (2d12)");
    igual([acc(13, 3), acc(13, -3), acc(24, 6), acc(2, -6), acc(13, 6), acc(13, -6)], ["8", "4", "11", "1", "10", "2"], "el sesgo se suma: positivo hacia lo bueno (los altos), negativo hacia lo malo");

    const p = partidaDePrueba(ids), m = new N.Motor(c, p, uiFalsa([]));
    p.guardarRespaldo = () => true;
    const ana = p.agregar("pjs", { nombre: "Ana" });
    p.agregar("pnjs", { nombre: "Brakk", campos: { relaciones: { [ana.id]: "enemigo" } } });
    p.agregar("pnjs", { nombre: "Lucía", campos: { relaciones: { [ana.id]: "aliado" } } });
    // Orsa tiene todavía la relación vieja («hostil», campo de antes): se convierte al abrir la partida.
    p.agregar("pnjs", { nombre: "Orsa", campos: { relacion: "hostil" } });
    igual(p.convertirRelaciones(c).cambiados, 1, "la relación vieja de Orsa pasa a Relaciones al abrir la partida");
    const tx = (r) => r.lineas.map((l) => l.texto);
    const tema = (n) => T.pn_tema.entradas[n - 1].texto.toLowerCase();
    // Brakk (enemigo, −2): ánimo 89 → Indiferente (0), qué trae 5, tema 44 (doble), d10 5, 2d12 = 13 → ajustada 11.
    secuencia([89, 5, 44, 5, ...dados(13)]);
    let r = await m.ejecutar("pn_conversacion", { texto: "Hablo con Brakk", pnj: "Brakk" });
    let l = tx(r);
    igual([l.some((x) => x === "Brakk está indiferente. Trae a la charla «" + T.pn_planteo.entradas[4].texto.toLowerCase() + "» y quiere hablar de «" + tema(44) + "»." && x.endsWith("» y quiere hablar de «" + tema(44) + "».")),
      l.some((x) => /^Doble en el tema \(44\): además de hablar, hace algo\. Sesgo -2 \(ánimo indiferente, relación enemigo\)\. Te propone un trato/.test(x))],
      [true, true], "conversación: ánimo, qué trae y tema; con doble en el tema, la acción con el sesgo de ánimo + relación");
    secuencia([89, 5, 45, 5]);
    igual(tx(await m.ejecutar("pn_conversacion", { pnj: "Brakk" })).some((x) => /Doble/.test(x)), false, "sin doble en el tema no hay acción");
    // Lucía (aliada, +2), ánimo 100 → Entusiasta (+4): sesgo +6; tema 100 cuenta como doble; 2d12 = 2 → ajustada 8.
    secuencia([100, 5, 100, 5, ...dados(2)]);
    l = tx(await m.ejecutar("pn_conversacion", { pnj: "Lucía" }));
    igual(l.some((x) => /^Doble en el tema \(100\).*Sesgo \+6.*Pone una condición/.test(x)), true, "el 100 cuenta como doble; el sesgo se suma y se limita a ±6");
    // Un doble en el ánimo no cuenta.
    secuencia([55, 5, 46, 5]);
    igual(tx(await m.ejecutar("pn_conversacion", { pnj: "Lucía" })).some((x) => /Doble/.test(x)), false, "un doble en el ánimo no cuenta: solo el del tema");
    // 1 de cada 10, el tema tiene que ver con algo de la partida (d10 = 1, d3 = 1: un PNJ, que no es el que habla).
    secuencia([50, 1, 46, 1, 1, 1]);
    l = tx(await m.ejecutar("pn_conversacion", { pnj: "Lucía" }));
    igual(l.some((x) => /^El tema tiene que ver con (Brakk|Orsa)\.$/.test(x)), true, "1 de cada 10, el tema tiene que ver con otro PNJ, un lugar o un hilo de la partida");
    // Una relación vieja (Orsa: hostil), ya convertida, cuenta como Enemigo.
    secuencia([1, 1, 46, 5]);
    l = tx(await m.ejecutar("pn_conversacion", { pnj: "Orsa" }));
    igual(l.some((x) => x.startsWith("Orsa está cortante.")), true, "una relación vieja (hostil) se toma como Enemigo");
    igual(l.some((x) => /^Relación de Orsa con/.test(x)), false, "con un solo PJ no aclara con quién");
    secuencia([50, 1, 46, 5]);
    r = await m.ejecutar("pn_conversacion", { pnj: "Fulgencio" });
    igual([r.sugerencias.map((x) => x.lista + ":" + x.nombre), r.lineas.some((x) => /no está en la lista de PNJs/.test(x.texto))], [["pnjs:Fulgencio"], true], "un PNJ sin anotar: relación neutral y se propone anotarlo");
    // Con dos PJs: el nombrado con %; si no, pregunta con cuál habla.
    const beto = p.agregar("pjs", { nombre: "Beto" });
    p.editar("pnjs", p.buscar("pnjs", "Lucía").id, { campos: { relaciones: { [ana.id]: "aliado", [beto.id]: "enemigo" } } });
    secuencia([1, 1, 46, 5]);
    l = tx(await m.ejecutar("pn_conversacion", { pnj: "Lucía", pj: "Beto" }));
    igual([l.some((x) => x.startsWith("Lucía está cortante.")), l.includes("Relación de Lucía con Beto: enemigo.")], [true, true], "con dos PJs, el nombrado con % decide la relación");
    const m2 = new N.Motor(c, p, uiFalsa([ana.id]));
    secuencia([100, 1, 46, 5]);
    l = tx(await m2.ejecutar("pn_conversacion", { pnj: "Lucía" }));
    igual([l.some((x) => x.startsWith("Lucía está entusiasta.")), l.includes("Relación de Lucía con Ana: aliado.")], [true, true], "con dos PJs y ninguno nombrado, pregunta con cuál habla");
    igual(N.interprete.interpretar("Hablo con @Lucía y %Beto", c, p).parametros.pj, "Beto", "la Conversación toma el PJ nombrado con %");

    // «Relación con el PJ», «Amigos / aliados» y «Enemigos» pasan a Relaciones al abrir la partida, con copia.
    const pv = partidaDePrueba(ids);
    let copias = 0;
    pv.guardarRespaldo = () => { copias++; return true; };
    const x1 = pv.agregar("pjs", { nombre: "X" }), x2 = pv.agregar("pjs", { nombre: "Y" });
    const g = pv.agregar("pnjs", { nombre: "G", campos: {} });
    for (const [n, rel] of [["A", "amado"], ["B", "pacifico"], ["C", "neutral"], ["D", "hostil"], ["E", "odiado"], ["F", "desconfiado"]]) pv.agregar("pnjs", { nombre: n, campos: { relacion: rel } });
    pv.editar("pnjs", pv.buscar("pnjs", "B").id, { campos: { relacion: "pacifico", aliados: [x1.id, g.id], enemigos: [] } });
    pv.editar("pjs", x2.id, { campos: { enemigos: [g.id], lugar: "" } });
    const conv = pv.convertirRelaciones(c);
    const rels = (l, n) => JSON.stringify(pv.buscar(l, n).campos.relaciones || {});
    igual([conv.cambiados, copias, ["A", "B", "C", "D", "E", "F", "G"].map((n) => rels("pnjs", n)), rels("pjs", "Y")],
      [7, 1, [{ [x1.id]: "aliado", [x2.id]: "aliado" }, { [x1.id]: "aliado", [x2.id]: "amistoso", [g.id]: "aliado" }, {}, { [x1.id]: "enemigo", [x2.id]: "enemigo" }, { [x1.id]: "enemigo", [x2.id]: "enemigo" },
        { [x1.id]: "desconfiado", [x2.id]: "desconfiado" }, {}].map((o) => JSON.stringify(o)), JSON.stringify({ [g.id]: "enemigo" })],
      "la relación con el PJ vale para cada PJ (Amado → Aliado, Pacífico → Amistoso, Hostil y Odiado → Enemigo); un tilde en Aliados la pisa; Neutral no se guarda; una sola copia");
    igual([["relacion", "aliados", "enemigos"].some((k) => pv.lista("pnjs").concat(pv.lista("pjs")).some((e) => k in e.campos)), pv.buscar("pjs", "Y").campos.lugar], [false, ""], "los campos viejos se borran y lo demás queda");
    igual(pv.convertirRelaciones(c).cambiados, 0, "la segunda vez no hay nada que convertir");
    {
      const L = c.estado.listas;
      igual([["relacion", "aliados", "enemigos"].filter((k) => L.pnjs.campos[k] || L.pjs.campos[k]), L.pnjs.campos.relaciones.niveles.map((x) => x.id), L.pnjs.campos.relaciones.panel_con, L.pjs.campos.relaciones.listas],
        [[], ["aliado", "amistoso", "neutral", "desconfiado", "enemigo"], "pjs", ["pjs", "pnjs"]], "PJs y PNJs tienen un solo campo Relaciones, con 5 niveles; los campos viejos no están");
      const cx = N.conexiones.derivadas(pv, c).map((x) => pv.lista(x.a.lista).find((e) => e.id === x.a.id).nombre + ">" + pv.lista(x.b.lista).find((e) => e.id === x.b.id).nombre + ":" + x.tipo + ":" + x.fuerza);
      igual([cx.includes("B>G:aliado:3"), cx.includes("B>Y:amigo:2"), cx.includes("F>X:desconfiado:2"), cx.includes("Y>G:enemigo:3"), cx.some((x) => x.startsWith("C>"))], [true, true, true, true, false], "las relaciones son conexiones según su nivel; Neutral no conecta");
    }

    // Crear un PNJ: aspecto, identidad, personalidad, motivaciones (dos de cada una) y nombre sugerido (A + Ur).
    secuencia([1, 2, 1, 2, 1, 2, 1, 2, 1, 10]);
    r = await m.ejecutar("pn_crear_pnj", {});
    const w = (t, i) => T[t].entradas[i].texto.toLowerCase();
    igual([r.sugerencias[0].nombre, r.sugerencias[0].notas], ["Aur", "Aspecto: " + w("pn_apariencia", 0) + " / " + w("pn_apariencia", 1) + ". A qué se dedica: " + w("pn_identidad", 0) + " / " + w("pn_identidad", 1) +
      ". Personalidad: " + w("pn_personalidad", 0) + " / " + w("pn_personalidad", 1) + ". Qué quiere: " + w("pn_motivaciones", 0) + " / " + w("pn_motivaciones", 1) + "."], "Crear un PNJ: dos palabras de cada tabla y un nombre sugerido");
    igual(r.lineas.some((x) => /poder/i.test(x.texto)), false, "sin nivel de poder");
    const it = (t) => { const x = N.interprete.interpretar(t, c, p); return x.intencion + ":" + (x.parametros.pnj || ""); };
    igual([it("Hablo con @Brakk"), it("¿Qué me dice @Lucía?"), it("Genera un PNJ")], ["conversacion:Brakk", "conversacion:Lucía", "generar_pnj:"], "frases de conversación y de crear un PNJ");
    igual([c.interprete.intenciones.find((x) => x.id === "conversacion").procedimiento, c.interprete.intenciones.some((x) => x.id === "conversacion_accion")], ["pn_conversacion", false], "una sola Conversación (la que tenía acción)");
  }

  async function pruebasExploracion() {
    seccion("Paquetes de Exploración");
    // Desde 2026-12-10 lo que era de Mis tablas está en Exploración (y el encuentro en el Básico, Crear un PNJ en PNJ).
    const ids = ["basico", "pnj", "palabras", "exploracion"];
    const c = N.paquetes.combinar(ids);
    igual(c.avisos, [], "sin avisos (rangos completos, referencias válidas)");

    // Cada número de 1 al máximo del dado cae en exactamente una entrada, en cada tabla y en cada columna.
    const cobertura = (entradas, max, nombre, problemas) => {
      const cuenta = new Array(max + 1).fill(0);
      for (const e of entradas) for (let n = e.rango[0]; n <= e.rango[1]; n++) cuenta[n]++;
      for (let n = 1; n <= max; n++) if (cuenta[n] !== 1) problemas.push(nombre + " " + n + ": " + cuenta[n]);
    };
    const problemas = [];
    const ERAN_DE_MIS_TABLAS = ["ex_mar", "mt_dificultad", "mt_dinamica", "mt_pnj_genero", "mt_pnj_edad", "as_tam_azar", "loc_buscar", "loc_azar"];
    igual(ERAN_DE_MIS_TABLAS.map((k) => (c.tablas[k] || {}).paquete), ["exploracion", "basico", "basico", "pnj", "pnj", "exploracion", "exploracion", "exploracion"], "las tablas que eran de Mis tablas están en Exploración, Básico y PNJ");
    const propias = ERAN_DE_MIS_TABLAS.map((k) => c.tablas[k]).filter((t) => t && t.tipo === "simple" && U.extremosDado(t.dado)); // sin las de pesos
    for (const t of propias) {
      cobertura(t.entradas, U.extremosDado(t.dado)[1], t.nombre, problemas);
      if (t.entradas.some((e) => !e.texto)) problemas.push(t.nombre + ": hay una entrada vacía");
    }
    for (const [k, cel] of Object.entries(c.tablas.loc_azar.celdasN)) cobertura(cel.entradas, 100, "loc_azar " + k, problemas);
    igual(problemas, [], "las tablas que eran de Mis tablas cubren su dado sin huecos ni solapamientos");
    // Lo que era de Mis tablas no trae Calidad ni Buscar objeto (se sacaron).
    igual([c.tablas.as_calidad, c.tablas.as_objeto, c.procedimientos.as_calidad, c.procedimientos.as_objeto].filter(Boolean).length, 0, "sin Calidad del lugar ni Buscar objeto (se sacaron)");
    {
      const xp = N.paquetes.disponibles.get("exploracion").datos;
      const texto = JSON.stringify([xp.estado, xp.procedimientos, xp.interprete, xp.ayuda, xp.opciones]);
      igual([Object.keys(xp.tablas).filter((k) => /^ln_/.test(k)), xp.textos["loc.nombre"]], [[], undefined], "sin las 22 tablas de Nombres de lugares (2026-12-10, D8: nada de listas de nombres por tipo)");
      const lug = xp.estado.listas.lugares;
      igual([lug.campos.calidad, lug.orden.includes("calidad"), lug.mostrar.calidad], [undefined, false, undefined], "la ficha de los lugares ya no tiene campo Calidad (2026-12-10, a pedido del jugador)");
      igual([xp.requiere, /\blibro\b|Mis tablas/i.test(texto.replace(/\\b/g, ""))], [["basico", "palabras", "pnj"], false], "Exploración solo requiere paquetes libres y no nombra libros ni a Mis tablas");
      const libre = N.paquetes.combinar(["basico", "pnj", "palabras", "exploracion"]);
      igual(libre.avisos, [], "con solo los paquetes libres, Exploración no tiene referencias rotas");
    }

    seccion("Variantes propias: locaciones de un asentamiento");
    const TAM = ["asentamiento", "aldea", "pueblo", "ciudad", "metropolis"];
    const LUG = ["posada", "monturas", "biblioteca", "comerciante", "banco", "templo", "necromancia", "mensajeria", "burdel", "curandero", "universidad", "mercenarios"];
    const DC = [[5, 5, 3, 2, 1], [11, 11, 7, 5, 5], [18, 17, 13, 9, 6], [8, 7, 4, 2, 1], [17, 14, 10, 8, 6], [10, 10, 8, 6, 6],
      [20, 19, 17, 16, 16], [19, 18, 15, 13, 11], [17, 16, 11, 9, 7], [18, 16, 10, 7, 5], [20, 20, 15, 14, 13], [19, 18, 15, 14, 12]];
    const dcs = LUG.map((l) => TAM.map((t) => c.tablas.loc_buscar.celdasN[l + "|" + t].valores[0]));
    igual(dcs, DC, "dificultades de búsqueda: 12 lugares × 5 tamaños, cada una con su número");
    // Último número de cada rango (posada … mercenarios) en cada tamaño.
    const FIN = [[23, 37, 41, 60, 66, 82, 83, 86, 92, 96, 97, 100], [20, 32, 37, 54, 63, 77, 79, 83, 89, 95, 96, 100], [15, 26, 32, 46, 55, 65, 68, 73, 81, 90, 95, 100], [13, 24, 32, 45, 54, 64, 67, 72, 80, 90, 95, 100], [12, 22, 31, 43, 52, 61, 64, 70, 79, 89, 94, 100]];
    const p = partidaDePrueba(ids);
    const m = new N.Motor(c, p, uiFalsa([]));
    const malos = [];
    TAM.forEach((t, i) => {
      FIN[i].forEach((fin, k) => {
        secuencia([fin]); const a = m.tirarTabla("loc_azar", { tamano: t }).entrada.id;
        if (a !== LUG[k]) malos.push(t + " " + fin + " → " + a + " (esperado " + LUG[k] + ")");
        if (k < LUG.length - 1) { secuencia([fin + 1]); const b = m.tirarTabla("loc_azar", { tamano: t }).entrada.id; if (b !== LUG[k + 1]) malos.push(t + " " + (fin + 1) + " → " + b + " (esperado " + LUG[k + 1] + ")"); }
      });
    });
    igual(malos, [], "locación aleatoria: el último número de cada rango y el siguiente, en los 5 tamaños");
    const busca = async (entrada, tirada, ui) => { secuencia(tirada); return new N.Motor(c, p, ui || uiFalsa([])).ejecutar("loc_buscar", entrada); };
    let r = await busca({ tipo: "posada", tamano: "ciudad" }, [1]);
    igual([r.lineas[0].texto, r.lineas[1].texto, r.sugerencias.length], ["Buscar un lugar en un asentamiento (Posada / Taberna · Ciudad) · d20: 1 (dificultad 2) → No lo encontrás", "No encontrás posada / taberna. Eso no quiere decir que no haya: solo que no lo encontraste.", 0], "dificultad 2: con 1 no se encuentra (y el aviso aclara que puede existir)");
    r = await busca({ tipo: "posada", tamano: "ciudad" }, [2, 6, 16, 1, 2]);
    igual([r.lineas[1].texto, r.sugerencias.map((s) => s.lista + ": «" + s.nombre + "» " + s.notas)], ["Encontrás posada / taberna.", ["lugares: «La Corona Risueña» Posada / Taberna. Encontrado en ciudad. Cómo es: Antiguo / Acogedor."]], "con 2 (igual a la dificultad) se encuentra y se sugiere anotarlo, con nombre sugerido y, en las notas, el tipo y dos palabras de cómo es");
    igual(r.lineas.some((l) => l.texto === "Cómo es: Antiguo / Acogedor."), true, "el lugar encontrado dice en el diario sus dos palabras (Aspecto + Ánimo del Básico)");
    // «Tirar de nuevo» (`conservar_al_repetir`): lo encontrado se mantiene y solo se vuelven a tirar los datos del lugar.
    // Con el 1 primero: si se volviera a tirar la búsqueda, no se encontraría.
    const r2 = await busca({ tipo: "posada", tamano: "ciudad", __conservados: r.conservados }, [1, 1, 1, 3]);
    igual([r2.lineas[0].texto, r2.lineas[1].texto, r2.sugerencias.length, r2.sugerencias[0].nombre !== "La Corona Risueña", !!r2.conservados, r2.sugerencias[0].notas.split("Cómo es: ")[1]],
      [r.lineas[0].texto + " (se mantiene)", "Encontrás posada / taberna.", 1, true, true, "Antiguo / Triste."], "«Tirar de nuevo» con el lugar encontrado: la búsqueda se mantiene y salen otro nombre y otras palabras");
    igual(Object.values(r2.conservados).map((x) => x.boton), ["Tirar otros datos del lugar"], "lo que se mantiene trae el texto del botón (`boton_repetir`)");
    igual((await busca({ tipo: "posada", tamano: "ciudad" }, [1])).conservados, null, "si no se encontró, no se mantiene nada (Tirar de nuevo vuelve a buscar)");
    p.agregar("lugares", { nombre: "Valdehondo", campos: { tamano: "pueblo" } });
    r = await busca({ tipo: "banco", lugar: "Valdehondo" }, [10, 1, 1]);
    igual(r.lineas[0].texto.startsWith("Buscar un lugar en un asentamiento (Banco · Pueblo) · d20: 10 (dificultad 10) → Lo encontrás"), true, "usa el tamaño guardado en el lugar: Banco en un pueblo, dificultad 10");
    igual([r.sugerencias[0].nombre, r.lineas.some((l) => /^Se llama/.test(l.texto))], ["Banco", false], "el banco hallado lleva como nombre solo su tipo (sin listas de nombres por tipo, D8)");
    r = await busca({ tipo: "curandero" }, [6], uiFalsa(["aldea"]));
    igual(r.lineas[0].texto.startsWith("Buscar un lugar en un asentamiento (Curandero · Aldea) · d20: 6 (dificultad 16) → No lo encontrás"), true, "sin tamaño: lo pregunta (aldea, dificultad 16)");
    // Lugares con jerarquía y registro: lo hallado en un asentamiento se sugiere «dentro de» ese asentamiento.
    const gh = p.agregar("lugares", { nombre: "Greenhaven", campos: { tamano: "ciudad", codigo: "1307" } });
    r = await busca({ tipo: "posada", lugar: "Greenhaven" }, [5, 6, 16, 1, 1]);
    igual(r.sugerencias.map((s) => s.notas.split(".")[0] + " → " + (s.campos || {}).dentro), ["Posada / Taberna → " + gh.id], "la posada hallada se sugiere dentro de la ciudad donde se buscó");
    // Parte 3 de los planos de asentamientos (2026-12-12): el tipo de locación queda en su campo (para su plano interior).
    igual(r.sugerencias.map((s) => (s.campos || {}).loc_tipo), ["posada"], "la posada hallada lleva su tipo de locación");
    {
      const dl = c.estado.listas.lugares, vdn = (t) => N.paquetes.valorDesdeNotas(dl, "loc_tipo", t);
      igual([vdn("Posada / Taberna. Encontrado en ciudad."), vdn("Taberna. Nombre sugerido: X."), vdn("Templo (rituales, bautizos, casamientos, etc.). Cómo es: …"),
        vdn("Casa de apuestas."), vdn("Bancos de arena."), vdn("Una posada vieja."), vdn("")], ["posada", "posada", "templo", "burdel", "", "", ""],
        "el tipo de locación se saca del principio de las notas (texto, pedazos y palabra entera)");
    }
    // Buscar desde una posada (2026-11-15): sube a la ciudad donde está y usa su tamaño.
    const posadaGh = p.agregar("lugares", { nombre: "La Jarra", campos: { dentro: gh.id } });
    r = await busca({ tipo: "banco", lugar: "La Jarra" }, [10, 3, 1, 1, 1]);
    igual([r.lineas[0].texto.startsWith("Buscar un lugar en un asentamiento (Banco · Ciudad)"), r.sugerencias.map((s) => (s.campos || {}).dentro)], [true, [gh.id]], "buscar desde una posada: sube a la ciudad donde está");
    p.quitar("lugares", posadaGh.id);
    r = await busca({ tipo: "posada", tamano: "ciudad" }, [5, 6, 16, 1, 1]);
    igual(r.sugerencias.map((s) => Object.keys(s.campos || {}).includes("dentro")), [false], "sin lugar conocido no se sugiere «dentro de»");
    igual(c.estado.listas.lugares.registro.texto && ["tipo", "codigo", "dentro", "principal", "tamano"].every((k) => c.estado.listas.lugares.campos[k]) && c.estado.listas.pnjs.campos.lugar.lista, "lugares", "Lugares tiene tipo, código, dentro de, rasgo principal y registro; los PNJs tienen «Lugar»");
    igual([c.estado.listas.lugares.campos.conocimiento, c.estado.listas.lugares.registro.origenes], [undefined, undefined], "Lugares ya no tiene «Lo que sé» ni «de dónde salió» en el registro");
    igual(c.avisos.filter((a) => /campo '|mostrar|inferir|orden/.test(a)), [], "los campos nuevos y sus condiciones no dan avisos");
    const reg1 = p.agregarRegistro("lugares", gh.id, { texto: "Hay una universidad", origen: "escuche" });
    p.agregarRegistro("lugares", gh.id, { texto: "   ", origen: "escuche" });
    igual([(p.buscar("lugares", "Greenhaven").registro || []).map((x) => x.texto + "/" + x.origen)], [["Hay una universidad/escuche"]], "el registro guarda cada dato con su origen; un texto vacío no se anota");
    const enEsc = p.anotacionesDeEscena(reg1.escena).filter((x) => x.registro && x.el.id === gh.id);
    igual(enEsc.map((x) => x.a.texto), ["Hay una universidad"], "anotacionesDeEscena: también las líneas del Registro de esa escena (marcadas `registro`)");
    igual([p.editarRegistro("lugares", gh.id, reg1.id, "Hay dos universidades"), p.editarRegistro("lugares", gh.id, reg1.id, "  "), p.editarRegistro("lugares", gh.id, reg1.id, "Hay dos universidades")], [true, false, false],
      "editarRegistro: cambia el texto y dice si cambió (vacío o igual, no)");
    igual(enEsc[0].a.texto, "Hay dos universidades", "la línea corregida es la misma que se ve en la escena (no hay copia)");
    p.quitarRegistro("lugares", gh.id, reg1.id);
    igual((p.buscar("lugares", "Greenhaven").registro || []).length, 0, "se puede borrar una línea del registro");
    igual([p.buscar("lugares", "1307").nombre, p.buscar("lugares", "9999")], ["Greenhaven", null], "un lugar se encuentra también por su código");
    // Una casilla tachada y la que el mapa generó después en el mismo lugar (2026-12-07, «no me deja entrar en -1108»):
    // por el código se encuentra la que no está tachada, aunque la tachada esté antes en la lista.
    const tach = p.agregar("lugares", { nombre: "Bosque viejo", campos: { codigo: "-1108" } });
    p.editar("lugares", tach.id, { cerrado: true });
    const nueva = p.agregar("lugares", { nombre: "Asentamiento", campos: { codigo: "-1108" } });
    igual([p.buscar("lugares", "-1108").id === nueva.id, p.buscar("lugares", "Bosque viejo").id === tach.id], [true, true],
      "por el código se encuentra la casilla sin tachar; la tachada se sigue encontrando por su nombre");
    p.quitar("lugares", tach.id); p.quitar("lugares", nueva.id);
    const mc = N.interprete.menciones("Hay una universidad en #1307, cerca de #Greenhaven", c, p);
    igual(mc.map((m) => m.nombre + "/" + !!m.existe), ["Greenhaven/true", "Greenhaven/true"], "#1307 se reconoce como el lugar con ese código");
    igual(N.interprete.sugerencias("Voy a #1307", c, p), [], "#1307 (un código conocido) no se sugiere como lugar nuevo");
    // Las propuestas de Exploración nacen «dentro de» la ubicación actual (el último lugar mencionado).
    p.mencionar("lugares", "Greenhaven");
    secuencia([4]);
    r = await new N.Motor(c, p, uiFalsa([])).ejecutar("exp_asentamiento", {});
    igual(r.sugerencias.map((s) => s.campos && s.campos.dentro), [gh.id], "un asentamiento sin marcar se propone dentro de la ubicación actual");
    delete p.datos.ultimos;
    // Afirmaciones que nombran un lugar: el paquete dice qué tamaño deducir de la frase.
    const deducirDe = (frase) => { const n = N.utiles.normalizar(frase); const d = c.estado.listas.lugares.registro.deducir.find((x) => new RegExp(x.patron).test(n)); return d ? d.campos.tamano : null; };
    igual(["Hay una aldea en", "Hay un campamento en", "Hay una ciudad enorme en", "Un pueblo chico en", "Es una metrópolis", "Hay un lugar raro en", "Hay un asentamiento en"].map(deducirDe),
      ["aldea", "asentamiento", "ciudad", "pueblo", "metropolis", null, null], "deducir el tamaño: aldea, campamento (el más chico), ciudad, pueblo, metrópolis; «asentamiento» a secas o sin palabra de tamaño no deduce nada (se pregunta)");
    const renombrarDe = (f0) => { const frase = f0.replace(/[¿¡]/g, "").replace(/\s+/g, " ").trim(); for (const r of c.estado.listas.lugares.registro.renombrar) { const mm = new RegExp(r.patron, "d").exec(N.utiles.normalizar(frase)); if (mm) return frase.slice(mm.indices[1][0], mm.indices[1][1]).trim(); } return null; };
    igual(["La ciudad en   se llama Ohn", "Se llama Puerto Rojo.", "La aldea se llamaba Brisas, según dicen", "Hay una ciudad", "¿Cómo se llama?"].map(renombrarDe),
      ["Ohn", "Puerto Rojo", "Brisas, según dicen", null, null], "renombrar: «se llama X» captura el nombre con sus mayúsculas (sin el punto final); sin esa frase no hay nombre");
    igual(c.interprete.intenciones.find((i) => i.id === "pregunta").afirmable, true, "la pregunta de sí/no se puede tomar como afirmación si nombra un lugar y no lleva «?»");
    p.quitar("lugares", gh.id);
    secuencia([77, 3, 4]);
    r = await new N.Motor(c, p, uiFalsa([])).ejecutar("loc_azar", { tamano: "pueblo" });
    igual(r.sugerencias[0].nombre, "Burdel / Casa de Apuestas", "lugar al azar: el nombre sugerido es el tipo de lugar");
    {
      secuencia([35, 3, 4]);
      const rb = await new N.Motor(c, p, uiFalsa([])).ejecutar("loc_azar", { tamano: "aldea" });
      igual([rb.lineas[0].texto.endsWith("→ Biblioteca (Libros y Mapas)"), rb.sugerencias[0].nombre], [true, "Biblioteca"], "el nombre sugerido es el tipo sin lo que va entre paréntesis");
      secuencia([77, 3, 4]);
      r = await new N.Motor(c, p, uiFalsa([])).ejecutar("loc_azar", { tamano: "pueblo" });
    }
    igual([r.lineas[0].texto, r.lineas[1].texto, r.sugerencias[0].notas], ["Punto de interés al azar en un asentamiento (Pueblo) · d100: 77 → Burdel / Casa de Apuestas", "Llegás a un lugar: burdel / casa de apuestas.", "Burdel / Casa de Apuestas. Encontrado en pueblo. Cómo es: Roto / Alegre."], "punto de interés al azar en un pueblo: 77 es el burdel, con dos palabras de cómo es en la nota");
    igual(r.lineas.some((l) => l.texto === "Cómo es: Roto / Alegre."), true, "lugar al azar: dice en el diario sus dos palabras");

    seccion("Asentamientos: presentar y Tabla de la Zona");
    const asx = (id, entrada, tiradas, resp) => { secuencia(tiradas || [1]); return new N.Motor(c, p, uiFalsa(resp || [])).ejecutar(id, entrada); };
    const txt = (rr) => rr.lineas.map((l) => l.texto);
    // Presentar un asentamiento: nombre y tamaño; solo se cambia la casilla donde estás aunque otra se llame igual.
    const A1 = p.agregar("lugares", { nombre: "Asentamiento sin marcar", campos: { codigo: "1307", principal: "asentamiento", terreno: "pradera" } });
    const A2 = p.agregar("lugares", { nombre: "Asentamiento sin marcar", campos: { codigo: "1308", principal: "asentamiento" } });
    p.mencionar("lugares", "1307");
    r = await asx("as_presentar", {}, [1, 2], ["Ohn", "pueblo"]);
    igual([txt(r).find((x) => x.startsWith("Ohn:")), A1.nombre, A1.campos.tamano, A2.nombre, p.datos.ultimos.lugares], ["Ohn: Pueblo, con lugar para 10 puntos de interés (0 anotados). Cómo es: Antiguo / Acogedor.", "Ohn", "pueblo", "Asentamiento sin marcar", "Ohn"], "presentar: pide nombre y tamaño, tira dos palabras de cómo es y se los pone a la casilla donde estás (no a otra con el mismo nombre)");
    igual([N.Partida.textoNotas(A1), txt(r).filter((x) => x.startsWith("Palabras: ")).length], ["Cómo es: Antiguo / Acogedor.", 2], "presentar: las dos palabras (Aspecto + Ánimo del Básico) quedan como nota en la ficha del asentamiento");
    r = await asx("as_presentar", {}, [1], []);
    igual(txt(r), ["Ohn ya está presentado: Pueblo, 0 de 10 puntos de interés anotados."], "presentar: si ya está presentado, no vuelve a preguntar");
    p.mencionar("lugares", "1308");
    r = await asx("as_presentar", {}, [5, 3, 10, 40, 20, 33, 60, 70, 30, 90, 12, 13, 14, 15, 1, 1], ["", "__azar"]);
    igual([A2.nombre !== "Asentamiento sin marcar" && /^[A-Z][a-z]+$/.test(A2.nombre), A2.campos.tamano, txt(r)[0].startsWith("Tamaño de un asentamiento al azar · d100:")], [true, "pueblo", true], "presentar al azar: nombre armado con sílabas de Sílabas de nombres (paquete PNJ) y tamaño de la tabla de tamaños");
    const A3 = p.agregar("lugares", { nombre: "Asentamiento", campos: { codigo: "1309", principal: "asentamiento", tamano: "aldea" } });
    p.mencionar("lugares", "1309");
    r = await asx("as_presentar", {}, [1, 1], ["Ohn"]);
    igual([A3.nombre, txt(r).some((x) => x.startsWith("Ya hay un lugar con ese nombre"))], ["Ohn (1309)", true], "presentar: si el nombre ya existe, suma el código de la casilla");
    // Reemplazar un asentamiento ya presentado (2026-11-15): pregunta, confirma, tacha sus puntos de interés y pide nombre y tamaño nuevos.
    const AV = p.agregar("lugares", { nombre: "Vieja", campos: { codigo: "1310", principal: "asentamiento", tamano: "aldea" } });
    const dAV = [p.agregar("lugares", { nombre: "Posada vieja", campos: { dentro: AV.id } }), p.agregar("lugares", { nombre: "Herrero viejo", campos: { dentro: AV.id } })];
    p.mencionar("lugares", "Vieja");
    r = await asx("as_presentar", {}, [1], ["no"]);
    igual([AV.nombre, AV.campos.tamano, dAV.some((x) => x.cerrado), txt(r)], ["Vieja", "aldea", false, ["Vieja ya está presentado: Aldea, 2 de 8 puntos de interés anotados."]], "presentar uno ya presentado: si no querés reemplazarlo, no cambia nada");
    r = await asx("as_presentar", {}, [1], ["si", null]);
    igual([AV.nombre, dAV.some((x) => x.cerrado), txt(r).pop()], ["Vieja", false, "No se cambió nada."], "reemplazar: si cancelás la confirmación, no cambia nada");
    r = await asx("as_presentar", {}, [1, 1], ["si", "si", "Nueva", "ciudad"]);
    igual([AV.nombre, AV.campos.tamano, dAV.every((x) => x.cerrado), N.Partida.textoNotas(AV)], ["Nueva", "ciudad", true, "Antes había otro asentamiento acá: Vieja (aldea); sus 2 puntos de interés quedaron tachados.\n\nCómo es: Antiguo / Amenazante."], "reemplazar: tacha sus puntos de interés, deja la historia en las notas y pide nombre, tamaño y palabras nuevos");
    for (const x of dAV.concat([AV])) p.quitar("lugares", x.id);
    // Tabla de la Zona: el máximo sale del tamaño, lo tachado no ocupa lugar y, con la zona llena, hay que liberar uno.
    p.mencionar("lugares", "Ohn");
    const zona = A1;
    const lugares = [];
    for (let i = 1; i <= 10; i++) lugares.push(p.agregar("lugares", { nombre: "Local " + i, campos: { dentro: zona.id } }));
    igual([p.capacidad("lugares", zona, c.estado.listas.lugares).usados, p.capacidad("lugares", zona, c.estado.listas.lugares).llena, p.capacidad("lugares", A2, c.estado.listas.lugares).max], [10, true, 10], "Tabla de la Zona: un pueblo admite 10 puntos de interés");
    r = await asx("loc_azar", {}, [50], ["__no"]);
    igual([txt(r).length, txt(r)[0].startsWith("La Tabla de la Zona de Ohn está llena (10 de 10"), r.sugerencias.length], [2, true, 0], "zona llena y sin liberar: no se tira ni se sugiere nada");
    r = await asx("loc_buscar", { tipo: "posada" }, [5, 6, 16, 1, 1], [lugares[4].id]);
    igual([lugares[4].cerrado, txt(r).some((x) => x.startsWith("Buscar un lugar") && x.includes("→ Lo encontrás")), r.sugerencias.map((s) => s.campos.dentro)], [true, true, [zona.id]], "zona llena: se elige cuál liberar (se tacha) y recién ahí se busca; lo hallado se sugiere dentro del asentamiento");
    igual(p.capacidad("lugares", zona, c.estado.listas.lugares).usados, 9, "lo tachado ya no ocupa lugar");
    // «Entrar en la casilla» ofrece presentar el asentamiento solo si falta.
    const A4 = p.agregar("lugares", { nombre: "Asentamiento sin marcar", campos: { codigo: "1401", principal: "asentamiento", terreno: "pradera" } });
    p.mencionar("lugares", "1401");
    r = await asx("vj_entrar", { explorar: "no" }, [50, 50, 1, 1], ["Brisas del Sur", "ciudad"]);
    igual([A4.nombre, A4.campos.tamano, txt(r).some((x) => x.startsWith("Brisas del Sur: Ciudad, con lugar para 12 puntos de interés"))], ["Brisas del Sur", "ciudad", true], "entrar en una casilla con un asentamiento sin datos: pide nombre y tamaño");
    r = await asx("vj_entrar", { explorar: "no" }, [50, 50], []);
    igual(txt(r).some((x) => /presentado|puntos de interés/.test(x)), false, "entrar de nuevo en un asentamiento ya presentado no pregunta ni repite");
    delete p.datos.ultimos;

    seccion("Plano de un asentamiento (opcional)");
    {
      U.fuenteAzar = null;   // dados de verdad: se revisa que se cumpla siempre
      const AS = N.asentamiento, defL = c.estado.listas.lugares, cfgA = defL.mapa.asentamiento;
      const ids = (campo) => defL.campos[campo].valores.map((v) => v.id).filter(Boolean);
      igual([ids("tamano").filter((t) => !cfgA.tamanos[t]), ids("terreno").filter((t) => !cfgA.terrenos[t]), cfgA.campo, cfgA.terreno], [[], [], "tamano", "terreno"], "el paquete dice cuánto lleva cada tamaño y cada terreno de Lugares");
      const problemas = [];
      let conAgua = 0, sinAgua = 0, muelles = 0, murallas = 0;
      for (const tam of ids("tamano")) for (const ter of ["pradera", "costa", "bosque", "desierto", "pantano"]) for (let k = 0; k < 4; k++) {
        const par = AS.parametros(cfgA, tam, ter), cap = defL.capacidad.valores[tam];
        const pl = AS.generar(par, cap), L = pl.lado, at = (x, y) => (x >= 0 && y >= 0 && x < L && y < L ? pl.celdas[y][x] : null);
        const mal = (m) => problemas.push(tam + "/" + ter + ": " + m);
        if (pl.celdas.length !== L || pl.celdas.some((f) => f.length !== L)) mal("medidas");
        const dest = pl.edificios.filter((e) => e.destacado);
        if (dest.length !== cap) mal(dest.length + " espacios en vez de " + cap);
        if (dest.map((e) => e.espacio).sort((a, b) => a - b).join() !== Array.from({ length: cap }, (_, i) => i + 1).join()) mal("espacios mal numerados");
        const ocupado = new Set();
        for (const e of pl.edificios) {
          let toca = false, pegado = false;
          const suyo = (x, y) => x >= e.x && y >= e.y && x < e.x + e.w && y < e.y + e.h;
          for (let y = e.y; y < e.y + e.h; y++) for (let x = e.x; x < e.x + e.w; x++) {
            if (ocupado.has(x + "," + y)) mal("edificios encimados");
            ocupado.add(x + "," + y);
            if (at(x, y) !== "h") mal("edificio sobre «" + at(x, y) + "»");
            if (AS.DIR.some(([dx, dy]) => "=o".includes(at(x + dx, y + dy) || "."))) toca = true;
            if (AS.DIR.some(([dx, dy]) => at(x + dx, y + dy) === "h" && !suyo(x + dx, y + dy))) pegado = true;
          }
          if (!toca && (e.destacado || !par.manzanas || !pegado)) mal(e.destacado ? "espacio que no da a ninguna calle" : "edificio suelto, sin calle ni vecino");
          if (par.carpas !== (e.forma === "carpa")) mal("forma " + e.forma);
        }
        if (pl.celdas.join("").split("h").length - 1 !== ocupado.size) mal("cuadrados «h» sin edificio");
        if (!pl.celdas.join("").includes("o")) mal("sin plaza");
        const agua = pl.celdas.join("").includes("~");
        if (agua !== par.agua || (pl.agua >= 0) !== par.agua) mal("agua: " + agua);
        if (agua) conAgua++; else sinAgua++;
        for (const m of pl.muelles) { muelles++; for (let i = 1; i <= m.largo; i++) if (at(m.x + AS.DIR[m.d][0] * i, m.y + AS.DIR[m.d][1] * i) !== "m") mal("muelle fuera del agua"); }
        for (const cu of pl.cultivos) for (let y = cu.y; y < cu.y + cu.h; y++) for (let x = cu.x; x < cu.x + cu.w; x++) if (at(x, y) !== "#") mal("cultivo pisado");
        if (!!pl.muralla !== par.muralla) mal("muralla");
        if (pl.muralla) murallas++;
        const svg = AS.svg(pl, { colores: cfgA.colores, titulo: "Prueba" });
        if ((svg.match(/data-as-espacio="/g) || []).length !== cap) mal("el dibujo no tiene los " + cap + " espacios");
        if (svg.replace(/as\d+c/g, "") !== AS.svg(pl, { colores: cfgA.colores, titulo: "Prueba" }).replace(/as\d+c/g, "")) mal("el dibujo cambia al redibujarlo");
      }
      igual(problemas.slice(0, 5), [], "100 planos (5 tamaños × 5 terrenos × 4): tantos espacios como puntos de interés, edificios sin encimarse y dando a una calle (o, en las manzanas, pegados a otro; los espacios siempre a una calle), agua y muelles solo en la costa, cultivos enteros, muralla en ciudades, y el dibujo siempre igual");
      igual([conAgua, sinAgua, muelles > 0, murallas], [20, 80, true, 40], "la costa trae agua (y muelles); las ciudades y metrópolis, muralla");
      // Autotile: una sola casilla queda redonda (4 esquinas curvas); un cuadrado de 2×2, también (4); una L lleva además el rincón relleno.
      const arcos = (celdas) => (AS.contorno(4, (x, y) => celdas.includes(x + "," + y)).match(/A/g) || []).length;
      igual([arcos(["1,1"]), arcos(["1,1", "2,1", "1,2", "2,2"]), arcos(["1,1", "2,1", "1,2"]), arcos([])], [4, 4, 6, 0], "contorno unido: esquinas sueltas redondeadas y rincones rellenos");
      // Guardar, buscar y borrar el plano de un lugar.
      const d0 = {};
      AS.guardar(d0, "L1", { lado: 10 }); AS.guardar(d0, "L1", { lado: 12 }); AS.guardar(d0, "L2", { lado: 14 });
      igual([d0.asentamientos.planos.length, AS.deLugar(d0, "L1").lado, AS.borrar(d0, "L1"), AS.deLugar(d0, "L1"), AS.deLugar({}, "L2")], [2, 12, true, null, null], "cada lugar tiene un solo plano; se reemplaza y se borra");

      // Puntos de interés en los espacios del plano (parte 2).
      const pe = AS.generar(AS.parametros(cfgA, "asentamiento", "pradera"), 4);   // 4 espacios
      const ocupantes = () => Object.values(pe.espacios || {}).sort();
      let sy = AS.sincronizar(pe, ["a", "b", "c"], []);
      igual([sy.cambio, sy.sinLugar, ocupantes(), new Set(Object.keys(pe.espacios)).size, Object.keys(pe.espacios).every((k) => AS.numerosDeEspacios(pe).includes(Number(k)))], [true, [], ["a", "b", "c"], 3, true], "tres puntos de interés toman tres espacios distintos del plano");
      const antes = JSON.stringify(pe.espacios);
      sy = AS.sincronizar(pe, ["a", "b", "c"], []);
      igual([sy.cambio, JSON.stringify(pe.espacios) === antes], [false, true], "sincronizar de nuevo no mueve a nadie");
      sy = AS.sincronizar(pe, ["a", "b", "c", "d", "e", "f"], []);
      igual([ocupantes().length, sy.sinLugar.length, pe.espacios[AS.espacioDe(pe, "a")]], [4, 2, "a"], "con más puntos que espacios, los que no entran quedan sin espacio y los que ya estaban no se mueven");
      sy = AS.sincronizar(pe, ["b", "c", "d", "e", "f"], []);
      igual([AS.espacioDe(pe, "a"), ocupantes().includes("a"), sy.sinLugar.length, ocupantes().length], [0, false, 1, 4], "un lugar borrado libera su espacio y lo toma uno que estaba sin lugar");
      // Tachar: su espacio queda libre para otros, pero si nadie lo tomó vuelve al destachar.
      const pt2 = AS.generar(AS.parametros(cfgA, "asentamiento", "pradera"), 4);
      AS.sincronizar(pt2, ["a", "b"], []);
      const ea = AS.espacioDe(pt2, "a");
      AS.sincronizar(pt2, ["b"], ["a"]);
      igual(AS.espacioDe(pt2, "a"), ea, "un lugar tachado conserva su espacio mientras nadie lo necesite");
      AS.sincronizar(pt2, ["b", "c", "d"], ["a"]);
      igual([AS.espacioDe(pt2, "a") === ea, AS.espacioDe(pt2, "c") !== ea, AS.espacioDe(pt2, "d") !== ea], [true, true, true], "los que llegan toman primero los espacios realmente libres");
      AS.sincronizar(pt2, ["b", "c", "d", "e"], ["a"]);
      igual([AS.espacioDe(pt2, "e"), AS.espacioDe(pt2, "a")], [ea, 0], "sin espacios libres, uno nuevo toma el de un tachado");
      AS.sincronizar(pt2, ["b", "c", "d", "e", "a"], []);
      igual([AS.espacioDe(pt2, "a"), Object.keys(pt2.espacios).length], [0, 4], "al destachar, si su espacio fue tomado y no hay otro libre, queda sin espacio");
      {
        // Piezas a mano (pedido del jugador, 2026-12-13): pintar el terreno y poner, mover, agrandar y quitar construcciones.
        const pp = { lado: 6, celdas: ["......", "......", "......", "~~~~~~", "~~~~~~", "~~~~~~"], edificios: [], cultivos: [], muelles: [], espacios: {} };
        const foto = AS.foto(pp);
        igual([AS.pintar(pp, 1, 1, "T"), pp.celdas[1], AS.pintar(pp, 1, 1, "T"), AS.pintar(pp, 9, 1, "T"), AS.pintar(pp, 0, 0, "x")], [true, ".T....", false, false, false], "pintar un cuadrado de bosque (no fuera del plano ni con una letra que no es terreno)");
        const rc = AS.colocar(pp, { tipo: "casa" }, 5, 0);
        igual([rc.ref, pp.edificios[0]], [{ tipo: "edificios", i: 0 }, { x: 4, y: 0, w: 2, h: 2 }], "una casa de 2 × 2, sin salirse del plano");
        const re2 = AS.colocar(pp, { tipo: "espacio" }, 0, 0);
        igual([pp.edificios[1].destacado, pp.edificios[1].espacio, AS.numerosDeEspacios(pp)], [true, 1, [1]], "un punto de interés suma un espacio con el número siguiente");
        igual([AS.redimensionarObjeto(pp, rc.ref, "x", 1), AS.redimensionarObjeto(pp, rc.ref, "y", 1), pp.edificios[0].h, AS.redimensionarObjeto(pp, rc.ref, "x", -1), pp.edificios[0].w], [false, true, 3, true, 1], "+x no se sale del plano; +y y −x cambian el tamaño");
        igual([AS.moverObjeto(pp, rc.ref, -1, 0), pp.edificios[0].x, AS.moverObjeto(pp, rc.ref, 0, -1)], [true, 3, false], "mover una casa (sin salirse del plano)");
        const rm = AS.colocar(pp, { tipo: "muelle" }, 2, 2), m = pp.muelles[0];
        igual([rm.ref && rm.ref.tipo, m && [m.x, m.y, m.d, m.largo], AS.colocar(pp, { tipo: "muelle" }, 0, 0).error ? "no" : ""], ["muelles", [2, 2, 2, 3], "no"], "un muelle sale de la orilla hacia el agua (y no lejos de ella)");
        igual([AS.objetoEn(pp, 2, 4), AS.objetoEn(pp, 0, 1), AS.objetoEn(pp, 1, 2)], [{ tipo: "muelles", i: 0 }, re2.ref, null], "qué construcción hay en un cuadrado");
        igual([AS.redimensionarObjeto(pp, rm.ref, "x", 1), AS.redimensionarObjeto(pp, rm.ref, "y", -1), m.largo], [false, true, 2], "un muelle se acorta o alarga solo hacia el agua");
        pp.espacios = { 1: "a" };
        igual([AS.quitarObjeto(pp, re2.ref), pp.edificios.length, pp.espacios], [true, 1, {}], "quitar un espacio deja sin espacio a lo que lo ocupaba");
        AS.volverA(pp, foto);
        igual([pp.celdas[1], pp.edificios.length, pp.muelles.length], ["......", 0, 0], "volver a la foto deshace todo");
      }
      // Mover.
      const pm = AS.generar(AS.parametros(cfgA, "asentamiento", "pradera"), 4);
      pm.espacios = { 1: "a", 2: "b" };
      igual([AS.mover(pm, "a", 3, ["a", "b"]), pm.espacios], [true, { 2: "b", 3: "a" }], "mover a un espacio libre");
      igual([AS.mover(pm, "a", 2, ["a", "b"]), pm.espacios], [true, { 2: "a", 3: "b" }], "mover a uno ocupado: se intercambian");
      igual([AS.mover(pm, "a", 2, ["a", "b"]), AS.mover(pm, "a", 9, ["a", "b"]), AS.mover(pm, "a", 0, ["a", "b"])], [false, false, false], "mover al mismo espacio o a uno que no existe no hace nada");
      pm.espacios = { 2: "b" };
      AS.mover(pm, "z", 2, ["b", "z"]);
      igual(pm.espacios, { 2: "z" }, "uno sin espacio que elige uno ocupado: el otro lo pierde (después se le da otro libre)");
      // Dibujo: los ocupados se ven distintos, con su número, y se puede resaltar uno.
      const sv0 = AS.svg(pe, { colores: cfgA.colores, titulo: "P" }), sv1 = AS.svg(pe, { colores: cfgA.colores, titulo: "P", espacios: { 1: "Posada del Cuervo", 3: "Banco" }, resaltar: 3 });
      igual([(sv0.match(/as-ocupado/g) || []).length, (sv1.match(/as-ocupado/g) || []).length, sv1.includes("Espacio 1: Posada del Cuervo"), sv1.includes("Espacio 2: libre"), (sv1.match(/data-as-espacio="/g) || []).length, sv1.includes(AS.COLORES.resalte), sv0.includes(AS.COLORES.resalte)], [0, 2, true, true, 4, true, false], "el plano muestra ocupados (con su nombre) y libres, y el aro del resaltado");
      // 2026-12-12: fichas del jugador también en el plano del asentamiento (caen en la plaza; el plano no tiene «cursor»).
      const pf = { lado: 10, plaza: [4, 6] }, MZ = N.mazmorra;
      const f1 = MZ.agregarFicha(pf, "azul", 3, { x: pf.plaza[0], y: pf.plaza[1] }), f2 = MZ.agregarFicha(pf, "azul", 1, { x: 4, y: 6 });
      igual([f1.x, f1.y, f1.tam, f1.n, f2.n, f2.x === f1.x && f2.y === f1.y, pf.fichas.length], [4.5, 6.5, 3, 1, 2, false, 2], "una ficha nueva cae en el cuadrado de origen que se le da (la segunda, al lado)");
      igual([MZ.agregarFicha({ lado: 3 }, "rojo", 2).x, MZ.quitarFicha(pf, f1.id), pf.fichas.length], [0.5, true, 1], "sin origen ni cursor, en el cuadrado 0,0; y se borran igual que en la mazmorra");
    }

    // Parte 3 (2026-12-12): el plano interior de un punto de interés (js/interior.js), guardado como un plano de mazmorra.
    seccion("Plano interior de un punto de interés");
    {
      U.fuenteAzar = null;
      const I = N.interior, MZ = N.mazmorra, defL = c.estado.listas.lugares, ci = defL.mapa.asentamiento.interiores;
      const tiposLoc = defL.campos.loc_tipo.valores.map((v) => v.id).filter(Boolean), tams = Object.keys(ci.ajuste);
      const tamOk = (h) => ["grande", "mediana", "chica", undefined].includes(h.tamano);
      const recetas = Object.values(ci.tipos);
      igual([tiposLoc.filter((t) => !ci.tipos[t]), !!ci.tipos[ci.defecto], !!c.procedimientos[ci.procedimiento], ci.campo,
        recetas.flatMap((r) => [...(r.siempre || []), ...(r.pueden || []), ...(r.pisos || []).flatMap((p) => [...(p.siempre || []), ...(p.pueden || [])])]).filter((h) => !h.nombre || !tamOk(h)).length,
        c.avisos.filter((a) => /int_/.test(a))], [[], true, true, "loc_tipo", 0, []], "cada tipo de locación tiene su receta (y hay una para los que no tienen tipo), con habitaciones bien escritas");
      const problemas = [];
      let conPisos = 0, total = 0;
      const k = (x, y) => x + "," + y;
      for (const tipo of [...tiposLoc, ""]) for (const tam of tams) for (let n = 0; n < 3; n++) {
        const datos = {}, w = 1 + U.azar(3), h = 1 + U.azar(3), frente = U.azar(4) - 1;
        const res = I.generar(datos, { nombre: "Lugar", lugar: "L1", cfg: ci, tipo, tamano: tam, w, h, frente });
        const mal = (m) => problemas.push((tipo || "sin tipo") + "/" + tam + ": " + m);
        if (!res) { mal("no se generó"); continue; }
        total++;
        const raiz = res.raiz, niv = MZ.niveles(datos, raiz), salas = (m) => m.elementos.filter((e) => e.tipo === "sala");
        if (niv.length > 1) conPisos++;
        const bx = Math.max(...salas(raiz).flatMap((e) => e.celdas.map((q) => q[0]))) + 1, by = Math.max(...salas(raiz).flatMap((e) => e.celdas.map((q) => q[1]))) + 1;
        if ((bx >= by) !== (w >= h) && w !== h && Math.abs(bx - by) > 1) mal("no respeta las proporciones del edificio (" + w + "×" + h + " → " + bx + "×" + by + ")");
        // Cada piso: las habitaciones llenan el edificio sin encimarse.
        const enCelda = {};
        for (const m of niv) {
          const quien = {};
          for (const e of salas(m)) for (const [x, y] of e.celdas) { if (quien[k(x, y)]) mal("habitaciones encimadas en " + m.nombre); quien[k(x, y)] = e; }
          for (let y = 0; y < by; y++) for (let x = 0; x < bx; x++) if (!quien[k(x, y)]) mal("un hueco en " + m.nombre);
          if (Object.keys(quien).length !== bx * by) mal("se sale del edificio en " + m.nombre);
          if (salas(m).some((e) => Math.min(e.ancho, e.alto) < 2)) mal("una habitación de menos de 2 cuadrados de lado");
          enCelda[m.id] = quien;
          // Las puertas unen dos habitaciones distintas que se tocan (menos la de la calle).
          for (const q of m.puertas) {
            const b = quien[k(q.x, q.y)], a = quien[k(q.x + MZ.DIR[q.d][0], q.y + MZ.DIR[q.d][1])];   // la puerta da del cuadrado (x, y) hacia `d`
            if (q.calle) { if (m !== raiz || a || !b) mal("la puerta de la calle no da afuera"); continue; }
            if (!a || !b || a === b) mal("una puerta que no une dos habitaciones");
          }
        }
        const calle = raiz.puertas.filter((q) => q.calle);
        if (calle.length !== 1 || calle[0].d !== frente) mal("la puerta de la calle no está en el lado que da a la calle");
        if (calle.length && enCelda[raiz.id][k(calle[0].x, calle[0].y)] !== salas(raiz)[0]) mal("la puerta de la calle no es de la habitación de entrada");
        // Escaleras: cada piso de más tiene una llegada en el mismo cuadrado que la de la planta baja.
        for (const m of niv.slice(1)) {
          const ll = m.elementos.filter((e) => e.tipo === "escalera" && e.llegada);
          const ab = ll[0] && raiz.elementos.find((e) => e.id === ll[0].conecta.el);
          if (ll.length !== 1 || !ab || ab.celdas[0][0] !== ll[0].celdas[0][0] || ab.celdas[0][1] !== ll[0].celdas[0][1] || ab.conecta.mapa !== m.id) mal("escaleras mal unidas con " + m.nombre);
        }
        // Grupos: uno por habitación (menos la de entrada); al principio se ve solo la de entrada; revelando, se llega a todas.
        const nHab = niv.reduce((s, m) => s + salas(m).length, 0);
        if (res.habitaciones.length !== nHab || raiz.gen.grupos.length !== nHab - 1) mal("grupos: " + raiz.gen.grupos.length + " para " + nHab + " habitaciones");
        if (MZ.vista(datos, raiz).elementos.filter((e) => e.tipo === "sala").length !== 1) mal("al entrar se ve más que la habitación de entrada");
        let vueltas = 0;
        for (let g; (g = MZ.pendientes(datos, raiz)[0]) && vueltas < 200; vueltas++) MZ.revelar(datos, MZ.buscar(datos, g.mapa), g.id);
        if (vueltas !== raiz.gen.grupos.length || raiz.gen.grupos.some((g) => !g.visto)) mal("no se llega a todas las habitaciones (" + vueltas + " de " + raiz.gen.grupos.length + ")");
        // Cantidad de habitaciones de la planta baja, según el tipo y el tamaño del asentamiento.
        const rc = I.receta(ci, tipo), [a0, b0] = I.rango(rc.cantidad), aj = ci.ajuste[tam], n0 = salas(raiz).length;
        if (n0 < Math.max(1, a0 + aj) || n0 > Math.max(1, b0 + aj)) mal("planta baja con " + n0 + " habitaciones (" + rc.cantidad + " " + (aj >= 0 ? "+" : "") + aj + ")");
        if (salas(raiz)[0].etiqueta !== (rc.siempre || [])[0].nombre) mal("la de entrada no es la primera de la receta");
        if (I.deLugar(datos, "L1") !== raiz || MZ.deLugar(datos, { id: "L1", nombre: "Lugar" }, false)) mal("el plano interior se confunde con el plano de una mazmorra");
      }
      igual([problemas.slice(0, 5), total, conPisos > 20], [[], (tiposLoc.length + 1) * tams.length * 3, true], "interiores de todos los tipos y tamaños: llenan el edificio, puertas entre habitaciones, la de la calle en su lado, escaleras unidas, se revelan hasta la última");
      // Para dónde da la calle, según el plano del asentamiento.
      const pl = { celdas: ["......", ".=hh..", ".=hh..", "......"] };
      igual([I.frente(pl, { x: 2, y: 1, w: 2, h: 2 }), I.frente({ celdas: ["....", ".hh.", ".hh.", "=ooo"] }, { x: 1, y: 1, w: 2, h: 2 }), I.frente(null, null)], [3, 2, 2], "el frente es el lado con más calle o plaza");
      igual([I.nombrePiso(0), I.nombrePiso(1), I.nombrePiso(-1), I.rango("3-5"), I.rango("2")], ["planta baja", "planta alta", "sótano", [3, 5], [2, 2]], "nombres de los pisos y rangos");
      // Borrar.
      const dB = {};
      I.generar(dB, { nombre: "B", lugar: "LB", cfg: ci, tipo: "templo", tamano: "ciudad", w: 2, h: 2, frente: 2 });
      I.generar(dB, { nombre: "C", lugar: "LC", cfg: ci, tipo: "posada", tamano: "aldea", w: 2, h: 2, frente: 2 });
      const antes = dB.mazmorras.mapas.length, nC = dB.mazmorras.mapas.filter((m) => m.lugar === "LC" || (m.base && MZ.buscar(dB, m.base).lugar === "LC")).length;
      igual([I.borrar(dB, "LB") > 0, dB.mazmorras.mapas.length, !!I.deLugar(dB, "LC")], [true, nC, true], "borrar el interior de un lugar se lleva sus pisos y deja los otros (" + antes + " planos antes)");
      // La habitación en el diario: nombre y medidas, cómo es y quién hay; en la de entrada siempre hay alguien.
      const vistos = new Set();
      for (let i = 0; i < 30; i++) {
        const r = await new N.Motor(c, p, uiFalsa([])).ejecutar(ci.procedimiento, { habitacion: "Cocina", medidas: "6 × 4,5 m", entrada: i % 2 === 0 });
        const t = r.lineas.map((l) => l.texto);
        vistos.add((i % 2 === 0 ? "E:" : "O:") + (t.some((x) => x === "No hay nadie.") ? "nadie" : "alguien"));
        if (t[0] !== "Cocina (6 × 4,5 m)." || !t.some((x) => /^Cómo es: /.test(x))) vistos.add("mal: " + t.slice(0, 3).join(" | "));
      }
      igual([...vistos].filter((x) => /^mal|^E:nadie/.test(x)), [], "cada habitación dice su nombre y medidas y cómo es; en la de entrada siempre hay alguien");
    }

    seccion("Terreno salvaje");
    const ev = (id, entrada, tiradas, ui) => { secuencia(tiradas); return new N.Motor(c, p, ui || uiFalsa([])).ejecutar(id, entrada); };
    // Lugares de interés y guaridas vienen desactivados de fábrica (opciones): las pruebas de abajo los usan, así que se activan.
    p.datos.opciones.xp_interes = true; p.datos.opciones.xp_guaridas = true;
    r = await ev("exp_terreno", { terreno: "bosque" }, [58, 3, 5]);
    igual(r.lineas.map((l) => l.texto), ["Terreno de la casilla (Bosque / jungla) · d100: 58 → Los árboles se apartan y dejan un claro", "Palabras: Aspecto · d40: 3 → Roto", "Palabras: Ánimo · d40: 5 → Tenso", "Avanzás por terreno de bosque / jungla. Los árboles se apartan y dejan un claro."], "bosque 58: un claro → cómo es, en dos palabras (Aspecto + Ánimo)");
    igual(r.sugerencias.map((s) => s.lista + ": " + s.nombre + " (" + s.campos.terreno + ")"), ["lugares: Claro (bosque)"], "un rasgo del terreno se sugiere como lugar, con su terreno");
    r = await ev("mapa_casilla", { terreno: "bosque", nivel: "principal" }, [58, 3, 5]);
    igual([r.resultado.notable, r.resultado.titulo, r.resultado.detalle, r.lineas.length], [1, "Claro", "Los árboles se apartan y dejan un claro", 2], "generador de mapas: bosque 58 → casilla notable «Claro» (las dos palabras quedan en dos líneas)");
    r = await ev("mapa_casilla", { terreno: "bosque", nivel: "principal" }, [52]);
    igual([r.resultado.notable, r.resultado.titulo, r.resultado.detalle, r.lineas.length], [0, "", "", 0], "generador de mapas: bosque 52 → casilla sin nada notable");
    r = await ev("mapa_detalle", { tipo: "asentamiento", terreno: "bosque" }, [1, 1]);
    igual([r.resultado.detalle, r.lineas.length], [c.tablas.pn_identidad.entradas[0].texto + " / " + c.tablas.palabras_aspecto.entradas[0].texto, 0], "«Completar casilla»: un asentamiento ya anotado recibe dos palabras (A qué se dedica + Aspecto), sin líneas");
    r = await ev("mapa_detalle", { tipo: "lago", terreno: "bosque" }, [1, 1]);
    igual(r.resultado.detalle, c.tablas.palabras_aspecto.entradas[0].texto + " / " + c.tablas.palabras_animo.entradas[0].texto, "«Completar casilla»: un lago recibe Aspecto + Ánimo");
    r = await ev("mapa_detalle", { tipo: "guarida", terreno: "bosque" }, [1]);
    igual(r.resultado.detalle, "", "«Completar casilla»: un rasgo sin tabla de detalle (guarida) no inventa nada");
    r = await ev("mapa_rio", { nivel: "completo" }, [1, 1, 1, 1, 1]);
    igual(typeof r.resultado.detalle === "string" && r.resultado.detalle.length > 0, true, "generador de mapas: el detalle de un río son dos palabras (Aspecto + Ánimo)");
    igual(c.avisos.filter((a) => /generador de mapas/.test(a)), [], "el generador de mapas no da avisos");
    const mapaL = c.estado.listas.lugares.mapa, idsPrincipal = c.estado.listas.lugares.campos.principal.valores.map((v) => v.id).filter(Boolean);
    igual(idsPrincipal.filter((id) => !mapaL.colores.paleta[id]), [], "mapa: todos los rasgos principales tienen color en la paleta");
    igual(mapaL.generador.rasgos.map((x) => x.tipo).concat([mapaL.generador.mar.tipo, mapaL.generador.rio.tipo]).filter((t) => !idsPrincipal.includes(t)), [], "mapa: cada clase de rasgo del generador es un rasgo principal válido");
    igual(c.estado.listas.lugares.campos.terreno.valores.map((v) => v.id).filter((id) => id && !idsPrincipal.includes(id)), [], "mapa: cada terreno también es un rasgo principal (para colorear la casilla)");
    igual(mapaL.generador.mar.sigue, 0.9, "mapa: cuando el mapa crece, el mar abierto sigue siendo mar el 90 % de las veces (pedido del jugador)");
    const defectoDe = (ops) => (ops.find((x) => x.defecto) || {}).prob;
    igual([defectoDe(mapaL.generador.asentamiento.opciones), defectoDe(mapaL.generador.mazmorras.opciones)], [0.067, 0.067], "mapa: por defecto, asentamientos y mazmorras salen igual de seguido, ~1 de cada 15 casillas (pedido del jugador)");
    igual(c.estado.listas.lugares.campos.terreno.valores.some((v) => v.id === mapaL.generador.mar.tipo), true, "mapa: el mar del generador es también un terreno (las casillas de mar llevan terreno Mar)");
    // Botones en naranja de una casilla (`principal` de cada acción): solo los recomendables en ese momento.
    {
      const E = N.expresiones;
      const naranjas = (campos, aqui, notas) => {
        const ctx = { el: { nombre: "X", notas: notas || "", campos: Object.assign({ tipo: "casilla", codigo: "0001" }, campos) }, aqui, conocida: true, mazmorra: "" };
        return mapaL.al_llegar_acciones.filter((a) => (aqui || a.donde === "todas") && (!a.si || E.evaluar(a.si, ctx)))
          .filter((a) => !a.secundaria && (typeof a.principal === "string" ? !!E.evaluar(a.principal, ctx) : a.principal === true)).map((a) => a.texto);
      };
      igual(c.avisos.filter((a) => /'principal'/.test(a)), [], "las condiciones «principal» del paquete se entienden");
      igual(naranjas({ terreno: "montanas", principal: "rio", detalle: "Arroyo" }, true), [], "casilla con rasgo (y su «Cómo es») donde estás: Explorar no va en naranja (avisaría que ya tiene rasgo)");
      igual(naranjas({ terreno: "montanas", principal: "rio" }, true), ["🔎 Cómo es"], "rasgo sin «Cómo es»: va en naranja «Cómo es»");
      igual(naranjas({ terreno: "colinas", principal: "colinas" }, true, "Colinas (con un mirador)"), [], "colinas halladas (con nota) cuentan como rasgo: Explorar no va en naranja");
      igual(naranjas({ terreno: "bosque", principal: "bosque" }, true), ["Explorar"], "casilla sin rasgo donde estás: Explorar en naranja");
      igual(naranjas({ terreno: "bosque", principal: "bosque" }, false), ["🎲 Entrar en la casilla"], "otra casilla: «Entrar en la casilla» en naranja");
      igual(naranjas({ terreno: "pradera", principal: "asentamiento" }, false), ["🎲 Entrar en la casilla", "🏘 Presentar el asentamiento"], "asentamiento sin presentar: pueden ir varios en naranja");
      igual(naranjas({ terreno: "pradera", principal: "asentamiento", tamano: "aldea" }, true), ["Buscar lugar"], "asentamiento presentado, donde estás: «Buscar lugar» en naranja (y nunca «Cambiar asentamiento»)");
      const malo = { formato: 1, id: "zz-pr", estado: { listas: { cosas: { texto: "Cosas", acciones: [{ texto: "A", procedimiento: "p", principal: "((" }, { texto: "B", procedimiento: "p", principal: 5 }, { texto: "C", procedimiento: "p", principal: "vacio(el.notas)" }] } } }, procedimientos: { p: { pasos: [] } } };
      const avP = N.paquetes.combinarDatos([malo]).avisos.filter((a) => /principal/.test(a));
      igual([avP.length, avP.some((a) => /«A».*no se entiende/.test(a)), avP.some((a) => /«B».*true, false o una condición/.test(a))], [2, true, true], "avisa si «principal» no es true/false ni una condición que se entienda");
      const maloMz = { formato: 1, id: "zz-prm", estado: { listas: { cosas: { texto: "Cosas", campos: { tipo: { tipo: "texto" } }, mapa: { campo: "tipo", mazmorra: { campo: "tipo", valores: ["mazmorra"], principal: "aqui &&" } } } } } };
      igual(N.paquetes.combinarDatos([maloMz]).avisos.some((a) => /mapa\.mazmorra.*'principal' no se entiende/.test(a)), true, "avisa si el «principal» de «Entrar en la mazmorra» no se entiende");
      igual(mapaL.mazmorra.principal, undefined, "«Entrar en la mazmorra»: el paquete no lo cambia (va en naranja donde estás)");
    }
    // Rasgos menores (2026-11-15): bosquecillo, claro, zona talada, barranco boscoso y afloramiento son rasgos propios (no
    // cambian el terreno de la casilla); pantano, colinas y cadena montañosa sí pasan a ser el terreno.
    const claseDe = (t) => { const n = U.normalizar(t); const x = mapaL.generador.rasgos.find((r) => new RegExp(r.patron).test(n)); return x ? x.tipo : null; };
    igual(["Bosquecillo", "Claro", "Zona talada", "Barranco", "Afloramiento", "Cadena montañosa", "Colinas", "Pantano", "Rasgo interesante"].map(claseDe),
      ["bosquecillo", "claro", "tala", "barranco", "afloramiento", "montanas", "colinas", "pantano", "interes"], "generador de mapas: los nombres viejos (casillas ya generadas) siguen dando su clase");
    {
      const malos = [];
      for (const [k, cel] of Object.entries(c.tablas.xp_terreno.celdasN)) for (const e of cel.entradas) if (e.datos && e.datos.rasgo && claseDe(e.datos.corto) !== e.datos.tipo) malos.push(k + " " + e.datos.corto + " → " + claseDe(e.datos.corto) + " (tipo " + e.datos.tipo + ")");
      igual(malos, [], "generador de mapas: cada nombre de «Terreno de la casilla» da la misma clase que su tipo (arboleda, peñascal, desmonte, quebrada, sierra, poblado…)");
    }
    // «Cómo es»: con los rasgos menores también, y avisa antes de reemplazar una descripción que ya estaba.
    const BQ = p.agregar("lugares", { nombre: "Bosquecillo", campos: { codigo: "0909", tipo: "casilla", principal: "bosquecillo", terreno: "pradera" } });
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [1, 1]);
    igual([BQ.campos.detalle, r.lineas.pop().texto], ["Antiguo / Amenazante", "Cómo es Bosquecillo: Antiguo / Amenazante"], "«Cómo es» de un bosquecillo: dos palabras (Aspecto + Ánimo) que se guardan, sin preguntar si estaba vacío");
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [58], uiFalsa(["no"]));
    igual([BQ.campos.detalle, r.lineas.map((l) => l.texto)], ["Antiguo / Amenazante", ["La descripción de Bosquecillo queda como estaba."]], "«Cómo es» con descripción: si decís que no, queda la que estaba");
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [58], uiFalsa([null]));
    igual(BQ.campos.detalle, "Antiguo / Amenazante", "«Cómo es» con descripción: si cancelás, queda la que estaba");
    let preguntado = "";
    r = await ev("vj_rasgo", { lugar: "Bosquecillo" }, [3, 5], { preguntar: async (q) => { preguntado = q.texto; return "si"; } });
    igual([preguntado, BQ.campos.detalle], ["Bosquecillo ya tiene una descripción: «Antiguo / Amenazante». Si tirás de nuevo, se reemplaza por la nueva. ¿Tirar igual?",
      "Roto / Tenso"], "«Cómo es» con descripción: avisa que se pisa y, si decís que sí, la reemplaza");
    p.quitar("lugares", BQ.id);
    // Lugar de interés (desde 2026-12-09): dos palabras de Lugares, en cualquier terreno (el bosque ya no tiene una d6 propia).
    const LI = p.agregar("lugares", { nombre: "Lugar de interés", campos: { codigo: "0910", tipo: "casilla", principal: "interes", terreno: "bosque" } });
    r = await ev("vj_rasgo", { lugar: "Lugar de interés" }, [6, 1]);
    igual([r.lineas.slice(0, 2).map((l) => l.texto), LI.campos.detalle], [["Lugares · d100: 6 → Ruina", "Lugares · d100: 1 → Altar"], "Ruina / Altar"], "«Cómo es» de un lugar de interés: dos palabras de Lugares, que quedan en «Cómo es»");
    p.quitar("lugares", LI.id);
    r = await ev("mapa_detalle", { tipo: "interes", terreno: "bosque" }, [5, 5, 6]);
    igual(r.resultado.detalle, "Torre / Ruina", "«Completo» de un lugar de interés: dos palabras de Lugares (distintas)");
    r = await ev("exp_terreno", { terreno: "bosque" }, [52]);
    igual([r.lineas.length, r.sugerencias.length], [2, 0], "bosque 52: nada que destaque, sin sugerencia");
    r = await ev("exp_terreno", { terreno: "artico" }, [97, 3, 12]);
    igual(r.lineas.slice(0, 3).map((l) => l.texto), ["Terreno de la casilla (Ártico) · d100: 97 → Algo que no es nieve ni hielo: un lugar de interés",
      "Lugares · d100: 3 → Escalera", "Lugares · d100: 12 → Ventana"], "terreno → lugar de interés, en dos palabras de Lugares");
    igual(r.sugerencias[0].nombre, "Lugar de interés", "un rasgo sin nombre propio se sugiere como «Lugar de interés»");
    p.agregar("lugares", { nombre: "Bosque Negro", campos: { terreno: "pantano" } });
    r = await ev("exp_terreno", { lugar: "Bosque Negro" }, [1]);
    igual(r.lineas[0].texto, "Terreno de la casilla (Pantano) · d100: 1 → Agua hasta los tobillos, niebla baja e insectos", "sin terreno en el texto: usa el del lugar actual");
    r = await ev("exp_terreno", {}, [100], uiFalsa(["desierto"]));
    igual(r.lineas[0].texto, "Terreno de la casilla (Desierto) · d100: 100 → Un agujero con rastros frescos: una guarida", "sin terreno ni lugar: lo pregunta");
    r = await ev("exp_clima", {}, [5]);
    igual(r.lineas.map((l) => l.texto), ["Clima del día (Verano · Templada) · d20: 5 → Nubes bajas y aire pesado", "Hoy el clima: nubes bajas y aire pesado."], "clima de verano, tabla propia (sin terreno: zona Templada)");
    p.datos.opciones.ex_estacion = "invierno";
    r = await ev("exp_clima", {}, [1]);
    igual(r.lineas[0].texto, "Clima del día (Invierno · Templada) · d20: 1 → Nevada espesa", "la estación sale de la opción");
    delete p.datos.opciones.ex_estacion;
    r = await ev("exp_clima", { lugar: "Bosque Negro" }, [5]);
    igual(r.lineas[0].texto, "Clima del día (Verano · Húmeda) · d20: 5 → Bochorno: aire quieto y nubes de mosquitos", "la zona sale del terreno del lugar (Bosque Negro es un pantano: Húmeda)");

    seccion("Viaje, campamento, taberna y rumores");
    r = await ev("exp_viaje", {}, [12, 90, 80, 70, 60, 3, 5, 4, 50]);
    igual(r.lineas.map((l) => l.texto), [
      "Viajás: una jornada de camino (4 tiradas de encuentros).", "Clima del día (Verano · Templada) · d20: 12 → Cielo limpio y calor",
      "Encuentros en el camino (1 de 4; con 25 o menos pasa algo) · 1d100: 90", "Encuentros en el camino (2 de 4; con 25 o menos pasa algo) · 1d100: 80",
      "Encuentros en el camino (3 de 4; con 25 o menos pasa algo) · 1d100: 70", "Encuentros en el camino (4 de 4; con 25 o menos pasa algo) · 1d100: 60",
      "Tiradas de asentamientos sin marcar (resultado − 1) · 1d4: 3", "¿Asentamiento sin marcar? (con 10 o menos) · 1d100: 5",
      "Asentamiento sin marcar · d10: 4 → Una feria de paso, con mercaderes reunidos por unos días", "Encontrás un asentamiento que no figura en el mapa: una feria de paso, con mercaderes reunidos por unos días.",
      "¿Asentamiento sin marcar? (con 10 o menos) · 1d100: 50", "Clima del día: cielo limpio y calor."], "viaje de una jornada, densidad media: 4 tiradas de encuentros y 2 de asentamientos");
    igual(r.sugerencias.map((s) => [s.lista, s.campos.tamano]), [["lugares", "asentamiento"]], "el asentamiento hallado se sugiere como lugar, con su tamaño");
    p.datos.opciones.ex_densidad = "baja";
    r = await ev("exp_viaje", { lugar: "Valdehondo" }, [12, 90, 80, 1]);
    igual([r.lineas[0].texto, r.lineas.length], ["Viajás hacia Valdehondo: una jornada de camino (2 tiradas de encuentros).", 6], "densidad baja: 2 tiradas, y nombra el destino");
    delete p.datos.opciones.ex_densidad;
    r = await ev("exp_viaje", {}, [12, 10, 1, 1, 90, 80, 70, 1]);
    igual(r.lineas.some((l) => l.texto === "Pasa algo en el camino:") && r.lineas.some((l) => l.texto.startsWith("Palabras: Aspecto")), true, "un 25 o menos en el camino dispara «pasa algo» (una descripción)");
    r = await ev("exp_campamento", { probabilidad: "50_50" }, [70, 15, 3]);
    igual(r.lineas.map((l) => l.texto).slice(1), ["Oráculo de sí/no (50/50) · d100: 70 (50% sí) → Sí", "Palabras: Acción · d40: 15 → Esperar", "Palabras: Tema · d40: 3 → Secreto", "Sí: algo interrumpe el descanso. Palabras: «Esperar / Secreto»."],
      "campamento: la pregunta se responde con el oráculo Básico y, si sí, se tiran dos palabras del Básico (Acción + Tema), que se ven también en la frase");
    r = await ev("exp_campamento", { probabilidad: "50_50" }, [30]);
    igual(r.lineas[r.lineas.length - 1].texto, "No.", "campamento: sin perturbación (se ve la respuesta del oráculo)");
    r = await ev("as_evento", { probabilidad: "50_50" }, [52, 1, 1]);
    igual([r.lineas.some((l) => l.tipo === "mecanico" && /Sí, pero/.test(l.texto)), r.lineas.some((l) => l.texto === "¿Pasa algo? Sí, pero."), r.lineas.some((l) => /^Palabras: Aspecto/.test(l.texto))], [true, true, true],
      "¿pasa algo? la respuesta del oráculo («sí, pero») se ve en su propia línea y se tira el evento");
    r = await ev("as_evento", { probabilidad: "50_50" }, [40]);
    igual([r.lineas.some((l) => l.tipo === "mecanico" && /No, pero/.test(l.texto)), r.lineas[r.lineas.length - 1].texto], [true, "¿Pasa algo? No, pero."], "«no, pero»: se ve la respuesta y no se tira evento");
    // Con un doble que dispara evento aleatorio, la respuesta a la pregunta igual se ve (no queda solo en la tirada plegada).
    const conDoble = async (id, pre) => {
      const rr = await ev(id, { probabilidad: "50_50" }, [22, 1, 1, 1, 1, 1, 1]);
      const i = rr.lineas.findIndex((l) => l.tipo !== "mecanico" && l.texto.startsWith(pre + "No"));
      const j = rr.lineas.findIndex((l) => l.texto === "¡Evento aleatorio! (dobles: 22)");
      return i >= 0 && j > i;
    };
    igual([await conDoble("exp_campamento", ""), await conDoble("as_evento", "¿Pasa algo? "), await conDoble("vj_evento", "¿Pasa algo? "), await conDoble("mz_evento", "¿Pasa algo? ")], [true, true, true, true],
      "con doble: se ve la respuesta («No…» / «¿Pasa algo? No…») antes del evento aleatorio en Acampar y en los tres «¿Pasa algo?»");
    // Nombre de taberna con tablas propias (Exploración); el tabernero es un PNJ como cualquier otro;
    // el rumor sale de Giros de la trama + Tema (sin tablas propias), y 1 de cada 10 tiene que ver con algo de la partida.
    const nombre = async (a, b) => (await ev("exp_taberna_nombre", {}, [a, b])).resultado;
    igual([await nombre(1, 7), await nombre(16, 2)], ["La Liebre Tuerta", "La Guarida del Gallo"], "nombre de taberna con las tablas propias");
    // Valores variados para lo que tira Crear un PNJ (que no se repitan los grupos de motivaciones ni las palabras).
    const resto = Array.from({ length: 80 }, (_, i) => 1 + (i * 37) % 97);
    const lin = (rr) => rr.lineas.map((l) => l.texto);
    r = await ev("exp_taberna", {}, [1, 7, ...resto], uiFalsa([]));
    igual([lin(r).includes("La taberna se llama «La Liebre Tuerta»."), lin(r).includes("La atiende:"), r.sugerencias.map((s) => s.lista), "calidad" in r.sugerencias[0].campos],
      [true, true, ["lugares", "pnjs"], false], "taberna: nombre (sin calidad desde la sección 8) y se propone anotar la taberna y quien la atiende (un PNJ), sin preguntar nada");
    igual(r.lineas.some((l) => /Trato|Gnom|Tiefling|abitaciones|umores:|\bcalidad\b/i.test(l.texto)), false, "ya no hay calidad, trato al cliente, especies de otro juego, habitaciones ni cuántos rumores");
    igual((r.botones || []).flatMap((g) => g.botones.map((b) => b.texto + "|" + b.intencion)), ["Escuchar un rumor|ex_rumor"], "deja el botón para escuchar un rumor");
    {
      const pt = partidaDePrueba(ids);
      const pueblo = pt.agregar("lugares", { nombre: "Villaduna", campos: { tamano: "ciudad" } });
      const posada = pt.agregar("lugares", { nombre: "La posada del puerto", campos: { tipo: "locacion", dentro: pueblo.id } });
      secuencia([1, 7, ...resto]);
      let rt = await new N.Motor(c, pt, uiFalsa([])).ejecutar("exp_taberna", { lugar: "La posada del puerto" });
      const pos = pt.lista("lugares").find((x) => x.id === posada.id);
      igual([lin(rt).includes("La taberna se llama «La Liebre Tuerta»."), N.Partida.textoNotas(pos).includes("Nombre sugerido: La Liebre Tuerta."), "calidad" in pos.campos, rt.sugerencias.map((s) => s.lista)],
        [true, true, false, ["pnjs"]], "en una posada anotada: la completa en su ficha (nombre sugerido, sin calidad) y solo propone anotar al PNJ");

      const rumor = async (tiradas) => { secuencia(tiradas); return lin(await new N.Motor(c, pt, uiFalsa([])).ejecutar("exp_rumor", {})); };
      const g0 = c.tablas.pt_giros.entradas[0].texto, t0 = c.tablas.palabras_tema.entradas[0].texto;
      let l = await rumor([1, 1, 2]);
      igual([l.includes("Rumor: «" + g0 + "» + «" + t0 + "»."), l.some((x) => /^Tiene que ver|lista está vacía/.test(x))], [true, false], "rumor: una palabra de Giros de la trama y una de Tema; con 2 a 10 en el d10, nada de tu partida");
      l = await rumor([1, 1, 1, 1]);
      igual(l.includes("Tocaba que tuviera que ver con algo de tu partida, pero esa lista está vacía."), true, "con 1 en el d10 y la lista que toca vacía (PNJs), lo avisa");
      pt.agregar("pnjs", { nombre: "Brakk" });
      pt.agregar("hilos", { nombre: "El traidor del puerto", campos: { subtipo: "hilo" } });
      pt.agregar("hilos", { nombre: "Reloj de la tormenta", campos: { subtipo: "reloj" } });
      l = await rumor([1, 1, 1, 1, 1]);
      igual(l.includes("Tiene que ver con Brakk."), true, "1 en el d10 y 1 en el d3: un PNJ de tu lista, al azar");
      l = await rumor([1, 1, 1, 2, 2]);
      igual(l.includes("Tiene que ver con La posada del puerto."), true, "2 en el d3: uno de tus lugares");
      l = await rumor([1, 1, 1, 3, 1]);
      igual(l.includes("Tiene que ver con El traidor del puerto."), true, "3 en el d3: un hilo (no un reloj)");
    }
    {
      // «Cómo es por dentro» (botón de la ficha de una locación) usa Lugares, de Palabras por tema.
      const pl = c.tablas.pt_lugares.entradas;
      const ri = await ev("mt_interiores", {}, [1, 100]);
      igual(ri.resultado.texto, pl[0].texto + " / " + pl[99].texto, "Cómo es por dentro: dos palabras de Lugares");
    }

    seccion("Mapa de mazmorra (cuadrados)");
    {
      const MZ = N.mazmorra, dd = {};
      const M2caja = (mz, e) => { const b = mz.caja(e); return [b.w, b.h]; };
      const mp = MZ.nuevo(dd, "Prueba");
      igual([mp.nombre, mp.cursor], ["Prueba", { x: 0, y: 0, d: 2 }], "mapa nuevo: la entrada está en (0, 0) mirando hacia abajo");
      const s1 = MZ.colocarSala(mp, { forma: "rectangular", ancho: 3, alto: 2, salidas: 3 });
      igual([s1.celdas.length, s1.etiqueta, mp.salidas.length, mp.puertas.length, mp.cursor], [6, "S1", 2, 1, { x: 0, y: 2, d: 2 }], "sala de 3 × 2 con 3 salidas: 6 cuadrados, la entrada y 2 salidas sin usar (la del fondo es el origen)");
      const p1 = MZ.colocarPasillo(mp, { largo: 2, giro: "der" });
      igual([p1.celdas, p1.d1, mp.cursor, mp.salidas.length], [[[0, 2], [0, 3]], 3, { x: -1, y: 3, d: 3 }, 2], "pasillo de 2 que gira a la derecha: gasta la salida del fondo y sigue hacia la izquierda de la pantalla");
      igual(MZ.deshacer(mp) && [mp.elementos.length, mp.cursor, mp.salidas.length], [1, { x: 0, y: 2, d: 2 }, 2], "deshacer vuelve al estado anterior (origen y salidas)");
      mp.cursor = { x: 0, y: 0, d: 2 };
      mp.salidas = [];
      igual(MZ.colocarSala(mp, { forma: "cuadrada", ancho: 2 }).superpone, true, "una sala que cae sobre otra queda marcada como superpuesta");
      const t = MZ.nuevo(dd, "T");
      MZ.colocarPasillo(t, { largo: 1, cruce: "T" });
      igual([t.salidas.length, t.salidas.map((s) => s.d).sort()], [2, [1, 3]], "pasillo con bifurcación en T: solo salen los dos costados");
      MZ.elegirOrigen(t, t.salidas[1].id);
      igual(t.cursor, { x: t.salidas[1].x, y: t.salidas[1].y, d: t.salidas[1].d }, "elegir una salida la deja como origen de lo próximo");
      MZ.colocarEscalera(t, {});
      igual([t.elementos[t.elementos.length - 1].tipo, t.salidas.length], ["escalera", 1], "la escalera gasta su salida y no sigue");
      // Niveles: unas escaleras que bajan llevan a otro plano, que empieza con la escalera de llegada.
      {
        const dn = {}, n0 = MZ.nuevo(dn, "Cripta");
        MZ.colocarSala(n0, { forma: "cuadrada", ancho: 2, salidas: 3 });
        const antes = MZ.marca(dn);
        MZ.colocarEscalera(n0, {});
        const e0 = n0.elementos[n0.elementos.length - 1], quedan = n0.salidas.length;
        const r1 = MZ.cambiarNivel(dn, n0, -1), n1 = r1.mapa, l1 = n1.elementos[0];
        const [ex, ey] = e0.celdas[0], ev = MZ.DIR[e0.d];
        igual([r1.nuevo, n1.nombre, n1.base, n1.nivel, MZ.estado(dn).actual, n1.elementos.length, l1.tipo, n1.cursor, n1.salidas.length], [true, "Cripta · nivel −1", n0.id, -1, n1.id, 1, "escalera", { x: ex + ev[0], y: ey + ev[1], d: e0.d }, 1], "escaleras que bajan: plano nuevo del nivel −1 con la escalera de llegada y su salida hacia donde se iba (lo próximo va ahí)");
        igual([l1.celdas[0], l1.d, l1.etiqueta], [[ex, ey], e0.d, e0.etiqueta], "la llegada cae justo debajo de la escalera que se bajó y lleva su mismo nombre");
        igual([e0.conecta, l1.conecta, n0.salidas.length], [{ mapa: n1.id, el: l1.id }, { mapa: n0.id, el: e0.id }, quedan], "las dos escaleras quedan unidas y el nivel de arriba conserva sus salidas");
        MZ.colocarSala(n1, { forma: "cuadrada", ancho: 2, salidas: 2 });
        MZ.colocarEscalera(n1, {}, dn);
        const e1 = n1.elementos[n1.elementos.length - 1], r2 = MZ.cambiarNivel(dn, n1, 1), l0 = n0.elementos[n0.elementos.length - 1];
        igual([r2.mapa === n0, r2.nuevo, l0.tipo, l0.llegada, e1.etiqueta, l0.etiqueta, l0.superpone, MZ.estado(dn).actual], [true, false, "escalera", true, "E2", "E2", false, n0.id], "subir al nivel de entrada: la escalera nueva sigue la numeración de toda la mazmorra (E2, no otra E1) y la llegada lleva su nombre, sin pisar nada");
        igual([MZ.niveles(dn, n1).map((m) => m.id), MZ.raiz(dn, n1) === n0], [[n0.id, n1.id], true], "los niveles de una mazmorra: el de entrada y los otros");
        const cambio = MZ.diferencia(antes, dn);
        igual(MZ.deshacerCambio(dn, cambio) && [MZ.estado(dn).mapas.length, n0.elementos.length], [1, 1], "deshacer la tirada saca la escalera, el plano del otro nivel y la llegada");
      }
      // «Tirar de nuevo» sobre una tirada que dibujó en el plano: se rehace en su lugar solo si después no se colocó nada más ahí.
      {
        const dr = {}, mr = MZ.nuevo(dr, "Cripta");
        MZ.colocarSala(mr, { forma: "cuadrada", ancho: 2, salidas: 2 });
        const m1 = MZ.marca(dr);
        MZ.colocarSala(mr, { forma: "cuadrada", ancho: 2, salidas: 2 });
        const c1 = MZ.diferencia(m1, dr);
        igual([MZ.deshacible(dr, c1), MZ.deshacible(dr, null)], [true, false], "la última sala colocada se puede sacar para volver a tirarla");
        const m2 = MZ.marca(dr), cursor1 = JSON.stringify(mr.cursor);
        MZ.colocarPasillo(mr, { largo: 2 });
        const c2 = MZ.diferencia(m2, dr);
        igual([MZ.deshacible(dr, c1), MZ.deshacerCambio(dr, c1), mr.elementos.length], [false, false, 3], "con algo colocado después, la sala anterior ya no se saca (no se rompe lo de después)");
        igual([MZ.deshacerCambio(dr, c2), mr.elementos.length, JSON.stringify(mr.cursor)], [true, 2, cursor1], "sacar el último pasillo vuelve el plano a la salida desde donde se tiró");
        const m3 = MZ.marca(dr);
        MZ.colocarPasillo(mr, { largo: 3 });
        const c3 = MZ.diferencia(m3, dr);
        igual([MZ.deshacible(dr, c3), MZ.deshacerCambio(dr, c3), mr.elementos.length, JSON.stringify(mr.cursor)], [true, true, 2, cursor1], "lo que se tiró de nuevo también se puede volver a tirar (otra vez desde el mismo lugar)");
      }
      // Si debajo (o encima) de la escalera ya hay algo dibujado en el otro nivel, la llegada va al cuadrado libre más cercano.
      {
        const dc = {}, a0 = MZ.nuevo(dc, "Pozo");
        MZ.colocarSala(a0, { forma: "cuadrada", ancho: 3, salidas: 2 });   // ocupa x −1..1, y 0..2; sale por (0, 3)
        MZ.colocarEscalera(a0, {}, dc);
        const b1 = MZ.cambiarNivel(dc, a0, -1).mapa;
        b1.cursor = { x: 0, y: 1, d: 2 };
        MZ.colocarEscalera(b1, {}, dc);
        MZ.cambiarNivel(dc, b1, 1);
        const ll = a0.elementos[a0.elementos.length - 1];
        igual([b1.elementos[0].celdas[0], ll.celdas[0], ll.etiqueta, ll.superpone], [[0, 3], [-2, 1], "E2", false], "la escalera de arriba cae dentro de una sala: la llegada va al lado, en lo libre más cercano");
      }
      // Pedido del jugador (2026-12-11): unas escaleras que no entran se vuelven a tirar. MZ.escaleraNoEntra dice por qué.
      {
        const dq = {}, q0 = MZ.nuevo(dq, "Torre");
        MZ.colocarSala(q0, { forma: "cuadrada", ancho: 5, salidas: 2 });   // ocupa x −2..2, y 0..4; sale por (0, 5) hacia abajo
        igual(MZ.escaleraNoEntra(dq, q0, "baja"), "", "unas escaleras que bajan a un nivel que todavía no existe entran");
        MZ.colocarEscalera(q0, { sentido: "baja" }, dq);
        const q1 = MZ.cruzarEscaleras(dq, q0).mapa;
        igual([MZ.trasEscaleras(q1), MZ.escaleraNoEntra(dq, q1, "sube"), MZ.escaleraNoEntra(dq, q1, "baja")], [true, "se acaban de cruzar otras escaleras", "se acaban de cruzar otras escaleras"], "justo después de cruzar unas escaleras no entran otras (se vuelve a tirar)");
        igual([MZ.escaleraNoEntra(dq, q1, "sube", 2), MZ.escaleraNoEntra(dq, q1, "sube", 5)], ["hay otras escaleras muy cerca", ""], "al final de un pasillo largo sí entran; a pocos pasos de otras escaleras (bajar, subir y volver a bajar), no");
        // En el nivel −1, debajo de la sala de arriba: unas escaleras que suben caerían dentro de ella (la llegada está en (0, 5)).
        q1.cursor = { x: 0, y: 1, d: 2 };
        q1.salidas = [];
        igual([MZ.escaleraNoEntra(dq, q1, "sube"), MZ.escaleraNoEntra(dq, q1, "baja")], ["en el nivel de arriba ya hay algo justo ahí", ""], "si arriba ese cuadrado está ocupado, las que suben no entran (las que bajan, sí)");
        igual([MZ.escaleraNoEntra(dq, q1, "baja", 4), MZ.escaleraNoEntra(dq, q1, "baja", 5), MZ.escaleraNoEntra(dq, q1, "baja", 2, "izq")], ["ahí ya hay algo dibujado", "el pasillo choca con algo ya dibujado", ""],
          "al final de un pasillo: el pasillo entero y el cuadrado de las escaleras (adelante o al costado) tienen que estar libres");
        // Si adelante de la llegada hay algo, sigue en el mismo cuadrado (alineada) y sale hacia un costado.
        const dr = {}, r0 = MZ.nuevo(dr, "Sótano");
        r0.cursor = { x: 0, y: 0, d: 2 };
        MZ.colocarEscalera(r0, { sentido: "baja" }, dr);
        const r1 = MZ.cruzarEscaleras(dr, r0).mapa;
        r0.cursor = { x: 5, y: -1, d: 0 };
        MZ.colocarPasillo(r0, { largo: 1 });   // arriba ocupa (5, −1)
        r1.cursor = { x: 5, y: 0, d: 0 };
        igual(MZ.escaleraNoEntra(dr, r1, "sube"), "", "unas escaleras que suben a (5, 0) entran aunque arriba, adelante, haya algo");
        MZ.colocarEscalera(r1, { sentido: "sube" }, dr);
        MZ.cruzarEscaleras(dr, r1);
        const lq = r0.elementos[r0.elementos.length - 1];
        igual([lq.llegada, lq.celdas[0], lq.d, r0.cursor], [true, [5, 0], 1, { x: 6, y: 0, d: 1 }], "si adelante de la llegada hay algo, cae igual en su cuadrado (alineada) y sale hacia un costado");
      }
      // El mapa crece en medio de una tirada («Entrar en la casilla») y genera una mazmorra con su plano (y otro nivel):
      // eso no es de la tirada (no sale en su mensaje ni se borra al volver a tirarla); lo que dibuja la tirada, sí.
      {
        const dg = {}, mio = MZ.nuevo(dg, "Mía");
        const marca = MZ.marca(dg);
        MZ.colocarSala(mio, { forma: "cuadrada", ancho: 2, salidas: 1 });
        const antesGen = MZ.marca(dg), gen = MZ.nuevo(dg, "Tumba");
        gen.generado = "lote1";
        MZ.colocarEscalera(gen, {});
        MZ.cambiarNivel(dg, gen, 1);
        MZ.absorber(marca, antesGen, dg);
        const c = MZ.diferencia(marca, dg);
        igual([c.creados, Object.keys(c.despues)], [[], [mio.id]], "lo que generó el mapa al crecer no es de la tirada");
        igual(MZ.deshacerCambio(dg, c) && [MZ.estado(dg).mapas.length, mio.elementos.length], [3, 0], "volver a tirar saca solo lo de la tirada");
        // Partidas de antes del arreglo: a la tirada se le sacan esos planos al abrir la partida.
        const marca2 = MZ.marca(dg);
        MZ.colocarSala(mio, { forma: "cuadrada", ancho: 2, salidas: 1 });
        const gen2 = MZ.nuevo(dg, "Cueva");
        gen2.generado = "lote2";
        MZ.colocarEscalera(gen2, {});
        MZ.cambiarNivel(dg, gen2, -1);
        const vieja = { id: "e1", mazmorra: MZ.diferencia(marca2, dg) }, otra = { id: "e2", mazmorra: { actualAntes: null, creados: [gen2.id], pasos: {}, despues: { [gen2.id]: 2 }, desde: { [gen2.id]: 1 } } };
        dg.diario = [vieja, otra];
        igual([MZ.sacarGeneradosDeTiradas(dg), Object.keys(vieja.mazmorra.despues), vieja.mazmorra.creados, "mazmorra" in otra], [2, [mio.id], [], false], "al abrir la partida, a la tirada se le sacan los planos que generó el mapa (y si no queda nada, el cambio entero)");
        igual(MZ.sacarGeneradosDeTiradas({ diario: [{ mazmorra: { creados: ["mz1"], despues: { mz1: 1 } } }] }), 0, "sin mapas de mazmorra no toca nada");
        // Si lo último mencionado es la mazmorra y ya se está en otro de sus niveles, se sigue ahí.
        const dl = {}, lugar = { id: "L1", nombre: "Torre" }, m0 = MZ.deLugar(dl, lugar, true);
        MZ.sincronizar(dl, [lugar], () => true);
        MZ.colocarEscalera(m0, {});
        const m1 = MZ.cambiarNivel(dl, m0, 2).mapa;
        MZ.estado(dl).visto = null;
        MZ.sincronizar(dl, [lugar], () => true);
        igual([m1.nivel, m1.nombre, MZ.estado(dl).actual], [2, "Torre · nivel +2", m1.id], "volver a mencionar la mazmorra no saca del nivel en el que se está");
      }
      // Pasillo con una puerta en la pared: lo próximo sale de esa puerta, no de adelante.
      {
        const dp = {}, pl = MZ.nuevo(dp, "Lateral");
        MZ.colocarPasillo(pl, { largo: 2, lado: "der", por_lado: true });
        igual([pl.cursor, pl.salidas.length], [{ x: -1, y: 1, d: 3 }, 2], "pasillo con puerta a la derecha y por_lado: lo próximo sale de la derecha y lo de adelante queda pendiente");
        MZ.deshacer(pl);
        MZ.colocarPasillo(pl, { largo: 2, lado: "der" });
        igual(pl.cursor, { x: 0, y: 2, d: 2 }, "sin por_lado, sigue de frente");
      }
      // Los polígonos regulares tienen un lado plano contra la pared de entrada y llenan toda la caja.
      const planos = ["pentagonal", "hexagonal", "octogonal"].map((fm) => { const p = MZ.silueta(fm).puntos; return [p.filter((q) => Math.abs(q[1]) < 1e-9).length, Math.min(...p.map((q) => q[0])).toFixed(2), Math.max(...p.map((q) => q[0])).toFixed(2), Math.max(...p.map((q) => q[1])).toFixed(2)].join("/"); });
      igual(planos, ["2/0.00/1.00/1.00", "2/0.00/1.00/1.00", "2/0.00/1.00/1.00"], "pentágono, hexágono y octógono: un lado plano en la entrada y tocan los bordes de la caja");
      igual([MZ.silueta("Circular").elipse, MZ.silueta("Pentagonal").puntos.length, MZ.silueta("de cueva irregular", 3).puntos.length], [true, 5, 14], "siluetas por forma");
      igual(MZ.borrar(t, t.elementos[0].id) && t.elementos.length, 1, "quitar un elemento");
      const g = MZ.nuevo(dd, "G");
      const sg = MZ.colocarSala(g, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      const antes = JSON.stringify(sg.celdas.map((c) => c.join(",")).sort());
      MZ.mover(g, sg.id, 2, 1);
      igual([sg.celdas[0], g.salidas[0].y, g.puertas[0].x, g.cursor.y], [[3, 1], 3, 2, 3], "mover una sala arrastra sus salidas, su puerta y el origen");
      MZ.mover(g, sg.id, -2, -1);
      for (let k = 0; k < 4; k++) MZ.girar(g, sg.id);
      igual([JSON.stringify(sg.celdas.map((c) => c.join(",")).sort()), sg.d, g.cursor], [antes, 2, { x: 0, y: 2, d: 2 }], "cuatro giros de 90° dejan todo como estaba (celdas, dirección y origen)");
      MZ.girar(g, sg.id);
      igual([M2caja(MZ, sg), sg.d, g.salidas[0].d], [[2, 3], 3, 3], "un giro de 90°: la caja de 3 × 2 pasa a 2 × 3 y las salidas giran con la sala");
      // Reemplazar una tirada saca lo que dibujó (una sola vez), salvo que el mapa haya cambiado por otro lado después.
      const q2 = partidaDePrueba([]);
      const a0 = MZ.marca(q2.datos);
      MZ.colocarSala(MZ.actual(q2.datos, true), { forma: "cuadrada", ancho: 2 });
      const ch = MZ.diferencia(a0, q2.datos);
      igual([ch.creados.length, Object.values(ch.pasos)], [1, [1]], "una tirada que abre un mapa y coloca una sala: el cambio recuerda el mapa creado");
      const e1 = q2.anotar({ tipo: "jugada", texto: "sala", mazmorra: ch });
      q2.descartar(e1.id);
      igual([q2.datos.mazmorras.mapas.length, q2.datos.mazmorras.actual], [0, null], "reemplazar esa tirada borra el mapa que había abierto");
      const m5 = MZ.nuevo(q2.datos, "M");
      const a1 = MZ.marca(q2.datos);
      MZ.colocarSala(m5, { forma: "cuadrada", ancho: 2 });
      MZ.colocarPasillo(m5, { largo: 2 });
      const ch2 = MZ.diferencia(a1, q2.datos);
      const e2 = q2.anotar({ tipo: "jugada", texto: "sala y pasillo", mazmorra: ch2 });
      q2.descartar(e2.id);
      igual([m5.elementos.length, q2.datos.mazmorras.mapas.length, e2.mazmorra], [0, 1, undefined], "reemplazar una tirada que colocó dos cosas las saca a las dos y deja el mapa");
      const a2 = MZ.marca(q2.datos);
      MZ.colocarSala(m5, { forma: "cuadrada", ancho: 2 });
      const e3 = q2.anotar({ tipo: "jugada", texto: "sala", mazmorra: MZ.diferencia(a2, q2.datos) });
      MZ.colocarPasillo(m5, { largo: 1 });
      q2.descartar(e3.id);
      igual(m5.elementos.length, 2, "si después se colocó otra cosa, reemplazar la primera tirada no toca el mapa");
      // Colocación sin choques: la sala se corre a lo largo de la pared, se aleja con un pasillo o, si no hay lugar, queda marcada.
      const bloque = (mapa, celdas) => mapa.elementos.push({ id: 900 + mapa.elementos.length, tipo: "sala", forma: "x", ancho: 1, alto: 1, d: 2, celdas, etiqueta: "X", superpone: false });
      const ds = MZ.nuevo(dd, "Desliza");
      bloque(ds, [[1, 0], [2, 0], [1, 1], [2, 1]]);
      const sd = MZ.colocarSala(ds, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      igual([sd.superpone, sd.celdas.map((c) => c[0]).sort((a, b) => a - b).filter((x, i, v) => v.indexOf(x) === i), ds.elementos.length], [false, [-2, -1, 0], 2], "una sala que chocaría se corre a lo largo de la pared (la puerta sigue pegada a ella) y no queda superpuesta");
      igual(sd.aviso.includes("corrió"), true, "y avisa que se corrió");
      const dp = MZ.nuevo(dd, "Aleja");
      bloque(dp, [-3, -2, -1, 1, 2, 3].map((x) => [x, 1]));
      const sp = MZ.colocarSala(dp, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      const conectores = dp.elementos.filter((e) => e.auto);
      igual([sp.superpone, conectores.length, conectores[0] && conectores[0].celdas.length], [false, 1, 2], "si no entra pegada a la puerta, se aleja con un pasillo corto hasta un lugar libre");
      const dq = MZ.nuevo(dd, "Cerrada");
      bloque(dq, Array.from({ length: 15 }, (_, i) => [i - 7, 0]).concat(Array.from({ length: 15 }, (_, i) => [i - 7, 1])));
      dq.cursor = { x: 0, y: -1, d: 2 };
      igual(MZ.colocarSala(dq, { forma: "cuadrada", ancho: 2 }).superpone, true, "sin ningún lugar posible, la deja donde correspondía marcada como superpuesta");
      const dc = MZ.nuevo(dd, "Pasillo");
      bloque(dc, [[0, 3]]);
      const pc = MZ.colocarPasillo(dc, { largo: 5, giro: "der" });
      igual([pc.celdas.length, pc.aviso.includes("acortó"), dc.salidas.length], [3, true, 0], "un pasillo que choca se acorta hasta ahí, sin giro ni salida adelante");
      dc.cursor = { x: 0, y: 3, d: 2 };
      const hist = dc.historial.length;
      igual([MZ.colocarPasillo(dc, { largo: 2 }), MZ.colocarEscalera(dc, {}), dc.historial.length], [null, null, hist], "un pasillo o escalera que empieza contra algo ya dibujado no se dibuja (y no deja un paso falso para deshacer)");
      igual(pc.choca, true, "el pasillo que se acortó queda marcado (`choca`): en el plano se une a lo que lo cortó");
      // Lo que sigue de frente a un pasillo es el mismo pasillo (pedido del jugador, 2026-12-11): un tramo más, con su nombre.
      {
        const dt = MZ.nuevo(dd, "Tramos");
        const a = MZ.colocarPasillo(dt, { largo: 1, lado: "der" });   // sigue de frente (abajo) y sale otro a un costado
        const b = MZ.colocarPasillo(dt, { largo: 2, giro: "izq" });
        const c = MZ.colocarPasillo(dt, { largo: 1 });
        MZ.elegirOrigen(dt, dt.salidas.find((q) => q.de === a.id).id);
        const d = MZ.colocarPasillo(dt, { largo: 1 });
        igual([a.etiqueta, b.etiqueta, b.sigue, c.etiqueta, c.sigue, d.etiqueta, d.sigue], ["P1", "P1", a.id, "P1", a.id, "P2", undefined], "un pasillo que sigue de frente a otro (aunque doble) es un tramo del mismo (P1); el que sale por un costado es otro (P2)");
        igual([MZ.primerTramo(dt, c) === a, MZ.primerTramo(dt, d) === d], [true, true], "primerTramo: el primer tramo de cada pasillo");
        MZ.borrar(dt, a.id);
        igual(MZ.primerTramo(dt, c) === b, true, "si se borra el primer tramo, el primero pasa a ser el más viejo que queda");
        const ds = MZ.nuevo(dd, "Tramo y sala");
        MZ.colocarPasillo(ds, { largo: 1 });
        bloque(ds, [[-1, 1], [1, 1]]);   // la sala de 2 × 2 no entra pegada a la salida (0, 1): se aleja un cuadrado
        const sa = MZ.colocarSala(ds, { forma: "cuadrada", ancho: 2 }), auto = ds.elementos.find((e) => e.auto);
        igual([sa.superpone, !!auto, auto && auto.etiqueta, auto && auto.sigue], [false, true, "P1", ds.elementos[0].id], "el pasillo corto que acerca una sala a su lugar también es un tramo del pasillo del que sale");
        // Planos de antes: al abrir la partida, los pasillos que siguen de frente a otro pasan a ser tramos suyos (los números no se corren).
        const dv = { mazmorras: { actual: "mz1", mapas: [{ id: "mz1", nombre: "Vieja", cursor: { x: 9, y: 9, d: 2 }, salidas: [], puertas: [], sig: 9, historial: [], elementos: [
          { id: 1, tipo: "pasillo", celdas: [[0, 0]], d0: 2, d1: 2, etiqueta: "P1" },
          { id: 2, tipo: "pasillo", celdas: [[0, 1]], d0: 2, d1: 1, etiqueta: "P2" },
          { id: 3, tipo: "pasillo", celdas: [[1, 1], [2, 1]], d0: 1, d1: 1, etiqueta: "P3" },
          { id: 4, tipo: "pasillo", celdas: [[0, 2]], d0: 2, d1: 2, etiqueta: "P4" },
        ] }] } };
        const mv = dv.mazmorras.mapas[0];
        igual([MZ.unirTramosViejos(dv), mv.elementos.map((e) => e.etiqueta), mv.elementos.map((e) => e.sigue)], [2, ["P1", "P1", "P1", "P4"], [undefined, 1, 1, undefined]], "plano viejo: los pasillos que siguen de frente a otro pasan a ser sus tramos (P4 sale de un costado: queda)");
        mv.cursor = { x: 0, y: 3, d: 2 };
        igual([MZ.unirTramosViejos(dv), MZ.colocarPasillo(mv, { largo: 1, etiqueta: undefined }).etiqueta], [0, "P5"], "se hace una sola vez, y un pasillo nuevo toma el número que sigue al mayor (no repite P4)");
      }
      // Un pasillo que dobla (o abre un costado) justo contra algo ya dibujado llega ahí: se une a eso (antes, la salida se perdía).
      {
        const dj = MZ.nuevo(dd, "Dobla contra un pasillo");
        dj.elementos.push({ id: dj.sig++, tipo: "pasillo", celdas: [[1, 1], [1, 2]], d0: 2, d1: 2, etiqueta: "X", superpone: false });
        const pj = MZ.colocarPasillo(dj, { largo: 2, giro: "izq" });
        const qj = dj.puertas.find((q) => q.x === 1 && q.y === 1);
        igual([dj.salidas.length, !!qj, qj && qj.d, qj && qj.abertura, qj && qj.de], [0, true, 3, true, pj.id], "dobla contra otro pasillo: se unen con una abertura (sin puerta), que se va si se borra el pasillo");
        const dk = MZ.nuevo(dd, "Dobla contra una sala");
        dk.elementos.push({ id: dk.sig++, tipo: "sala", forma: "cuadrada", ancho: 2, alto: 2, d: 2, celdas: [[1, 1], [2, 1], [1, 2], [2, 2]], etiqueta: "S9", superpone: false });
        MZ.colocarPasillo(dk, { largo: 2, giro: "izq" });
        const qk = dk.puertas.find((q) => q.x === 1 && q.y === 1);
        igual([!!qk, qk && !!qk.abertura], [true, false], "dobla contra una sala: se unen con una puerta");
        const dl = MZ.nuevo(dd, "Dobla contra escaleras");
        dl.elementos.push({ id: dl.sig++, tipo: "escalera", celdas: [[1, 1]], d: 2, etiqueta: "E9", superpone: false });
        MZ.colocarPasillo(dl, { largo: 2, giro: "izq" });
        igual([dl.salidas.length, dl.puertas.length], [0, 0], "dobla contra unas escaleras: no se une (entraría por su costado): queda la pared");
        MZ.borrar(dj, pj.id);
        igual(dj.puertas.some((q) => q.abertura), false, "al borrar el pasillo se va su abertura");
      }
      // Se respeta la puerta elegida: aunque haya otras salidas con lugar, la sala no cambia de puerta.
      const da = MZ.nuevo(dd, "Misma puerta");
      MZ.colocarSala(da, { forma: "rectangular", ancho: 3, alto: 2, salidas: 3 });
      da.elementos.push({ id: 950, tipo: "sala", forma: "x", ancho: 1, alto: 1, d: 2, celdas: Array.from({ length: 17 }, (_, i) => i - 8).flatMap((x) => [2, 3, 4, 5, 6, 7, 8].map((y) => [x, y])), etiqueta: "X", superpone: false });
      const origenDa = JSON.stringify(da.cursor);
      const so = MZ.colocarSala(da, { forma: "cuadrada", ancho: 2 });
      igual([so.superpone, JSON.stringify(so.celdas.map((q) => q[1]).sort()[0]) >= "2", origenDa === JSON.stringify({ x: 0, y: 2, d: 2 })], [true, true, true], "si desde la puerta elegida no hay lugar, la sala queda ahí marcada como superpuesta (no se cambia de puerta)");
      // Salidas bien repartidas: una por pared y ninguna donde no hay lugar.
      const dr = MZ.nuevo(dd, "Reparto");
      MZ.colocarSala(dr, { forma: "cuadrada", ancho: 4, salidas: 4 });
      igual(dr.salidas.map((q) => q.d).sort(), [1, 2, 3], "una sala con 4 salidas (la de entrada y 3): una por pared");
      const dw = MZ.nuevo(dd, "Pared tapada");
      dw.elementos.push({ id: 960, tipo: "sala", forma: "x", ancho: 1, alto: 1, d: 2, celdas: [-3, -4].flatMap((x) => [0, 1, 2, 3].map((y) => [x, y])), etiqueta: "X", superpone: false });
      MZ.colocarSala(dw, { forma: "cuadrada", ancho: 4, salidas: 4 });
      igual([dw.salidas.length, dw.salidas.some((q) => q.d === 3)], [3, false], "las salidas no se dejan en una pared que da contra otra sala: se reparten en las otras");
      // Mover una salida a lo largo de su pared.
      const dm = MZ.nuevo(dd, "Puerta");
      const sm = MZ.colocarSala(dm, { forma: "rectangular", ancho: 3, alto: 2, salidas: 2 });
      const idSalida = dm.salidas[0].id;
      igual([MZ.moverSalida(dm, idSalida, 1, 2), dm.salidas[0].x, dm.cursor.x], [true, 1, 1], "una salida se corre a otro cuadrado de la misma pared (y el origen la acompaña)");
      igual([MZ.moverSalida(dm, idSalida, 5, 2), MZ.moverSalida(dm, idSalida, 1, 3), sm.id > 0], [false, false, true], "no se puede correr una salida lejos de su pared");
      // Varias mazmorras: cada lugar tiene su mapa y las tiradas van al del último lugar mencionado.
      const q3 = partidaDePrueba([]).datos, stm = MZ.estado(q3);
      const mA = MZ.nuevo(q3, "Mina"), mB = MZ.nuevo(q3, "Cripta");
      const lA = { id: "a", nombre: "mina" }, lB = { id: "b", nombre: "Cripta" };
      igual([MZ.sincronizar(q3, [lA]).id === mA.id, mA.lugar, stm.actual === mA.id], [true, "a", true], "al nombrar una mazmorra con mapa (por nombre) las tiradas pasan a su mapa y queda atado al lugar");
      stm.actual = mB.id;
      MZ.sincronizar(q3, [lA]);
      igual(stm.actual === mB.id, true, "si lo último mencionado no cambió, no vuelve a cambiar el mapa elegido");
      MZ.sincronizar(q3, [lB]);
      igual([stm.actual === mB.id, mB.lugar], [true, "b"], "cambiar a otra mazmorra cambia de mapa");
      igual([MZ.sincronizar(q3, [{ id: "z", nombre: "Taberna" }]), stm.actual === mB.id], [null, true], "un lugar sin mapa no cambia nada");
      const lC = { id: "c", nombre: "Torre" }, mC = MZ.deLugar(q3, lC, true);
      igual([mC.lugar, mC.nombre, MZ.deLugar(q3, lC, true) === mC, stm.mapas.length], ["c", "Torre", true, 3], "desde la ficha se abre (o se reusa) el mapa del lugar");
    }

    seccion("Mazmorra generada entera (Generar, Revelar)");
    {
      const MZ = N.mazmorra, dg = {};
      const r = MZ.nuevo(dg, "Gen");
      MZ.colocarSala(r, { forma: "cuadrada", ancho: 2, salidas: 3 });   // la entrada: una sala con 2 salidas sin usar
      let corridas = 0;
      const res = await MZ.generar(dg, r, { salas: 5, correr: async (m) => { corridas++; MZ.colocarSala(m, { forma: "cuadrada", ancho: 2, salidas: 2 }); return { lineas: [{ tipo: "narrado", texto: "Una sala." }, { tipo: "ayuda", texto: "En el plano…" }], ofertas: corridas === 1 ? [{ intencion: "mz_pasa_algo", parametros: { probabilidad: "improbable" } }] : [] }; } });
      const r1 = MZ.buscar(dg, r.id), todos = r1.elementos;
      igual([res.salas, todos.filter((e) => e.tipo === "sala").length, todos.some((e) => e.superpone), r1.salidas.length, r1.historial.length], [4, 5, false, 0, 0], "generar arma las salas que faltan (5 en total, contando la de entrada), sin superponer nada; lo que sobra queda cerrado y no se deshace de a pedazos");
      igual(await MZ.generar(dg, r1, { correr: async () => null }), null, "una mazmorra ya generada no se vuelve a generar");
      const v = MZ.vista(dg, r1);
      igual([v.elementos.length, v.salidas.filter((s) => s.grupo).length, MZ.pendientes(dg, r1).length], [1, 2, 2], "lo generado queda oculto: se ve la entrada, con sus 2 salidas sin explorar");
      igual(r1.gen.grupos[0].lineas, [{ tipo: "narrado", texto: "Una sala." }], "cada parte guarda lo que dijo su tirada (sin los avisos del plano)");
      igual([r1.gen.grupos[0].ofertas, r1.gen.grupos[1].ofertas], [[{ intencion: "mz_pasa_algo", parametros: { probabilidad: "improbable" } }], undefined], "cada parte guarda lo que su tirada dejó para elegir (ej. «¿Pasa algo?»), para ofrecerlo al revelarla, no al generar");
      const g1 = MZ.grupoParaAvanzar(dg, r1);
      igual([g1.x, g1.y], [r1.cursor.x, r1.cursor.y], "lo próximo sale de la salida elegida");
      const deG1 = todos.filter((e) => e.g === g1.id).length, rv = MZ.revelar(dg, r1, g1.id);
      igual([MZ.vista(dg, r1).elementos.length, rv.grupo.visto, MZ.revelar(dg, r1, g1.id)], [1 + deG1, true, null], "revelar muestra lo de esa salida (una sola vez)");
      // Dónde estás (pedido del jugador, 2026-12-10): queda solo en lo último revelado; se cambia tocando algo ya visto, no algo oculto.
      const deG1ult = todos.filter((e) => e.g === g1.id && !e.auto).pop(), oculto1 = todos.find((e) => e.g && e.g !== g1.id);
      igual([MZ.aqui(dg, r1), MZ.ponerAqui(dg, r1, oculto1.id), MZ.aqui(dg, r1)], [deG1ult.id, false, deG1ult.id], "«estás acá» queda en lo último que se reveló; no se puede poner en algo sin explorar");
      r1.gen.ver = true;
      igual([MZ.ponerAqui(dg, r1, oculto1.id), MZ.ponerAqui(dg, r1, todos[0].id), MZ.aqui(dg, r1), r1.aqui], [false, true, todos[0].id, { mapa: r1.id, el: todos[0].id }], "ni con «Revelar» se pone en lo no explorado; en algo ya visto, sí (se guarda en el nivel de entrada)");
      r1.gen.ver = false;
      {
        const da = {}, ma = MZ.nuevo(da, "Aquí"), sa = MZ.colocarSala(ma, { forma: "cuadrada", ancho: 2, salidas: 1 });
        igual(MZ.aqui(da, ma), null, "un plano sin «estás acá» no muestra nada");
        MZ.ponerAqui(da, ma, sa.id);
        const marcaA = MZ.marca(da), pa = MZ.colocarPasillo(ma, { largo: 2 });
        MZ.ponerAqui(da, ma, pa.id);
        const cambioA = MZ.diferencia(marcaA, da);
        igual([MZ.aqui(da, ma), MZ.deshacerCambio(da, cambioA), MZ.aqui(da, ma)], [pa.id, true, sa.id], "al deshacer una tirada, «estás acá» vuelve a donde estaba");
        MZ.ponerAqui(da, ma, sa.id); MZ.colocarPasillo(ma, { largo: 1 }); const pb = ma.elementos[ma.elementos.length - 1]; MZ.ponerAqui(da, ma, pb.id); MZ.deshacer(ma);
        igual(MZ.aqui(da, ma), null, "si lo que marcaba se quitó del plano, no se muestra");
      }
      {
        // Puntos de interés ligados a una sala (pedido del jugador, 2026-12-16).
        const dp = {}, mp = MZ.nuevo(dp, "Cueva", "L1"), s1 = MZ.colocarSala(mp, { forma: "cuadrada", ancho: 2, salidas: 1 });
        const p1 = MZ.colocarPasillo(mp, { largo: 2 }), s2 = MZ.colocarSala(mp, { forma: "cuadrada", ancho: 2, salidas: 1 });
        igual([MZ.planoDeLugar(dp, "L1") === mp, MZ.planoDeLugar(dp, "otro"), MZ.puntoDe(dp, "P1")], [true, null, null], "el plano de un lugar; un lugar sin ligar no está en ninguna sala");
        MZ.ligarPunto(dp, "P1", mp.id, s1.id); MZ.ligarPunto(dp, "P2", mp.id, s1.id);
        igual([s1.puntos, MZ.puntoDe(dp, "P2").el.id], [["P1", "P2"], s1.id], "una sala puede tener varios puntos de interés");
        MZ.ligarPunto(dp, "P1", mp.id, s2.id);
        igual([s1.puntos, s2.puntos, MZ.puntoDe(dp, "P1").el.id], [["P2"], ["P1"], s2.id], "al ligarlo a otra sala deja la anterior");
        igual([MZ.ligarPunto(dp, "P1", mp.id, "no-existe"), MZ.puntoDe(dp, "P1").el.id], [false, s2.id], "a un elemento que no existe no se liga (y queda donde estaba)");
        MZ.ligarPunto(dp, "P1", null);
        igual([s2.puntos, MZ.puntoDe(dp, "P1")], [undefined, null], "sin sala, se desliga");
        MZ.ligarPunto(dp, "P3", mp.id, p1.id);
        igual(MZ.puntoDe(dp, "P3").el.id, MZ.primerTramo(mp, p1).id, "en un pasillo, va en su primer tramo");
        igual([MZ.olvidarPuntos(dp, (id) => id !== "P2"), s1.puntos], [1, undefined], "un lugar borrado deja su sala");
        MZ.ligarPunto(dp, "P4", mp.id, s2.id); MZ.deshacer(mp);
        igual([MZ.puntoDe(dp, "P4"), MZ.puntoDe(dp, "P3").el.id], [null, MZ.primerTramo(mp, p1).id], "si la sala se quita del plano (Deshacer), se lleva sus puntos de interés; lo que queda conserva los suyos");
        const s3 = mp.elementos.find((e) => e.id === s1.id);
        MZ.ligarPunto(dp, "P5", mp.id, s3.id); MZ.borrar(mp, s3.id);
        igual(MZ.puntoDe(dp, "P5"), null, "«Quitar del mapa» se lleva sus puntos de interés");
        MZ.deshacer(mp);
        igual(MZ.puntoDe(dp, "P5") && MZ.puntoDe(dp, "P5").el.id, s1.id, "y «Deshacer» los trae de vuelta");
      }
      r1.gen.ver = true;
      const vt = MZ.vista(dg, r1);
      igual([vt.elementos.length, vt.elementos.filter((e) => e.apagado).length, todos.some((e) => e.apagado)], [todos.length, todos.length - 1 - deG1, false], "con «Revelar» se ve todo y lo no explorado va apagado (sin tocar el plano guardado)");
      r1.gen.ver = false;
      igual(MZ.vista(dg, r1).elementos.length, 1 + deG1, "«Ocultar» vuelve a esconder lo no explorado");

      // Si lo que sale no entra, se vuelve a tirar desde esa salida.
      const dc = {}, rc = MZ.nuevo(dc, "Choque");
      MZ.colocarPasillo(rc, { largo: 1 });
      const pared = []; for (let x = -20; x <= 20; x++) pared.push([x, 3]);
      rc.elementos.push({ id: rc.sig++, tipo: "pasillo", celdas: pared, d0: 1, d1: 1, etiqueta: "Pared", superpone: false });
      let intentos = 0;
      await MZ.generar(dc, rc, { salas: 0, correr: async (m) => { intentos++; if (intentos < 3) MZ.colocarSala(m, { forma: "cuadrada", ancho: 10 }); else MZ.colocarPasillo(m, { largo: 1, ciego: true }); return { lineas: [] }; } });
      const rc1 = MZ.buscar(dc, rc.id);
      igual([intentos, rc1.elementos.some((e) => e.superpone), rc1.elementos.filter((e) => e.g).map((e) => e.tipo)], [3, false, ["pasillo"]], "una sala que no entra se vuelve a tirar hasta que salga algo que entre");

      // Si una salida nunca sirve, se rehace también la tirada que la abrió.
      const dp = {}, rp = MZ.nuevo(dp, "Padre");
      let padre = 0, hijo = 0;
      await MZ.generar(dp, rp, { salas: 0, correr: async (m, s) => {
        if (s.x === 0 && s.y === 0) { padre++; MZ.colocarPasillo(m, { largo: 1, ciego: padre > 1 }); return { lineas: [] }; }
        hijo++; return null;
      } });
      const rp1 = MZ.buscar(dp, rp.id);
      igual([padre, hijo, rp1.gen.grupos.length, rp1.elementos.length, rp1.salidas.length], [2, 4, 1, 1, 0], "un plano vacío empieza por la entrada; si lo que sigue no sale en 4 intentos, se rehace la tirada anterior");

      // Una salida que da justo contra algo ya dibujado se une con una puerta, sin tirar.
      const du = {}, ru = MZ.nuevo(du, "Unir");
      MZ.colocarPasillo(ru, { largo: 1 });
      ru.elementos.push({ id: ru.sig++, tipo: "sala", forma: "cuadrada", ancho: 2, alto: 1, d: 2, celdas: [[0, 1], [1, 1]], etiqueta: "S9", superpone: false });
      let tiradas = 0;
      await MZ.generar(du, ru, { salas: 0, correr: async () => { tiradas++; return null; } });
      const ru1 = MZ.buscar(du, ru.id);
      igual([tiradas, ru1.puertas.some((q) => q.x === 0 && q.y === 1 && q.d === 0), ru1.salidas.length], [0, true, 0], "un pasillo que termina justo antes de otra cosa se une a ella con una puerta");
      // …y si es otro pasillo, con una abertura (sin puerta).
      const dv = {}, rw = MZ.nuevo(dv, "Unir pasillos");
      MZ.colocarPasillo(rw, { largo: 1 });
      rw.elementos.push({ id: rw.sig++, tipo: "pasillo", celdas: [[-1, 1], [0, 1], [1, 1]], d0: 1, d1: 1, etiqueta: "P9", superpone: false });
      await MZ.generar(dv, rw, { salas: 0, correr: async () => null });
      igual(MZ.buscar(dv, rw.id).puertas.some((q) => q.x === 0 && q.y === 1 && q.d === 0 && q.abertura), true, "un pasillo que termina justo antes de otro pasillo se une a él con una abertura");
      // Un pasillo que se acortaría (choca) no entra: se vuelve a tirar (si no, el texto diría «sigue 15 m y se abre en T» y no).
      const dz = {}, rz = MZ.nuevo(dz, "Sin acortar");
      MZ.colocarPasillo(rz, { largo: 1 });
      rz.elementos.push({ id: rz.sig++, tipo: "sala", forma: "cuadrada", ancho: 1, alto: 1, d: 2, celdas: [[0, 4]], etiqueta: "S9", superpone: false });
      let tiradasZ = 0;
      await MZ.generar(dz, rz, { salas: 0, correr: async (m) => { tiradasZ++; MZ.colocarPasillo(m, tiradasZ === 1 ? { largo: 5, cruce: "T" } : { largo: 1, ciego: true }); return { lineas: [] }; } });
      const rz1 = MZ.buscar(dz, rz.id);
      igual([tiradasZ, rz1.elementos.some((e) => e.choca), rz1.elementos.filter((e) => e.g).map((e) => e.celdas.length)], [2, false, [1]], "al generar, un pasillo que choca y se acortaría se vuelve a tirar");
      // Una mazmorra que empieza con unas escaleras sin cruzar (la entrada «Unas escaleras bajan…»): lo primero que se genera es cruzarlas.
      {
        const de = {}, re = MZ.nuevo(de, "Sótanos");
        MZ.colocarEscalera(re, { sentido: "baja" }, de);
        let cruzo = 0;
        const res = await MZ.generar(de, re, { salas: 1, correr: async (m) => { if (MZ.cruzarEscaleras(de, m)) cruzo++; MZ.colocarSala(MZ.actual(de), { forma: "cuadrada", ancho: 2, salidas: 1 }); return { lineas: [] }; } });
        const r1 = MZ.buscar(de, re.id), niv = MZ.niveles(de, r1), sv = MZ.vista(de, r1).salidas;
        igual([cruzo, res.salas, niv.length, r1.salidas.length, r1.puertas.length, sv.length, sv[0] && sv[0].grupo], [1, 1, 2, 0, 0, 1, 1], "unas escaleras de entrada sin cruzar: «Generar» las cruza y sigue en el otro nivel (antes no generaba nada); en el plano queda su salida sin explorar");
      }
      // Pasillos pegados de costado a otro (pedido del jugador, 2026-12-11): al generar no entran.
      {
        const pas = (m, celdas, d0, d1) => { const e = { id: m.sig++, tipo: "pasillo", celdas, d0, d1, etiqueta: "X", superpone: false }; m.elementos.push(e); return e; };
        const dq = {}, mq = MZ.nuevo(dq, "Pegados");
        pas(mq, [[1, 0], [1, 1], [1, 2]], 2, 2);
        const pq = MZ.colocarPasillo(mq, { largo: 3 });
        const dr = {}, mr = MZ.nuevo(dr, "Punta");
        pas(mr, [[-1, 3], [0, 3], [1, 3]], 1, 1);
        const pr = MZ.colocarPasillo(mr, { largo: 3, ciego: true });
        const ds2 = {}, ms2 = MZ.nuevo(ds2, "Dobla y se une");
        pas(ms2, [[1, 1], [1, 2]], 2, 2);
        const ps2 = MZ.colocarPasillo(ms2, { largo: 2, giro: "izq" });
        igual([MZ.pegadoDeCostado(mq, [pq]), MZ.pegadoDeCostado(mr, [pr]), MZ.pegadoDeCostado(ms2, [ps2])], [true, false, false], "pegado de costado: dos pasillos que corren lado a lado sí; una punta contra el costado de otro o uno que dobla y se une a otro, no");
        const dg2 = {}, rg2 = MZ.nuevo(dg2, "No pegar");
        MZ.colocarPasillo(rg2, { largo: 1 });
        pas(rg2, [[1, 2], [1, 3], [1, 4]], 2, 2);
        let tiradasP = 0;
        await MZ.generar(dg2, rg2, { salas: 0, correr: async (m) => { tiradasP++; MZ.colocarPasillo(m, tiradasP === 1 ? { largo: 3, ciego: true } : { largo: 1, ciego: true }); return { lineas: [] }; } });
        igual([tiradasP, MZ.buscar(dg2, rg2.id).elementos.filter((e) => e.g).map((e) => e.celdas.length)], [2, [1]], "al generar, un pasillo que correría pegado de costado a otro se vuelve a tirar");
      }
      // Escaleras y niveles al generar (pedido del jugador, 2026-12-11): unas escaleras tienen que llevar a una sala en el nivel
      // al que llegan (lo de su lado se genera primero); no más de un nivel cada 10 salas; la única salida no se cierra por eso.
      {
        const bajar = (d, m, extra) => { MZ.colocarEscalera(m, { sentido: "baja" }, d); MZ.cruzarEscaleras(d, m); extra(MZ.actual(d)); };
        const salasDe = (d, r) => MZ.niveles(d, MZ.buscar(d, r.id)).reduce((n, m) => n + m.elementos.filter((e) => e.tipo === "sala").length, 0);
        // Del otro lado, solo un pasillo sin salida: no entra, y se vuelve a tirar esa salida.
        const da = {}, ra = MZ.nuevo(da, "Escaleras a nada");
        let na = 0;
        await MZ.generar(da, ra, { salas: 0, correr: async (m) => { na++; if (na === 1) bajar(da, m, (o) => MZ.colocarPasillo(o, { largo: 1, ciego: true })); else MZ.colocarSala(m, { forma: "cuadrada", ancho: 2, salidas: 1 }); return { lineas: [] }; } });
        igual([na, MZ.niveles(da, MZ.buscar(da, ra.id)).length, salasDe(da, ra)], [2, 1, 1], "al generar, unas escaleras que del otro lado no llevan a ninguna sala se vuelven a tirar");
        // Lo del otro lado va primero (antes que otra salida más vieja de arriba), hasta que aparece una sala allá.
        const db = {}, rb = MZ.nuevo(db, "Primero lo de abajo");
        MZ.colocarSala(rb, { forma: "cuadrada", ancho: 2, salidas: 3 });
        const dondeB = [];
        let nb = 0;
        await MZ.generar(db, rb, { salas: 0, correr: async (m) => { nb++; dondeB.push(m.id === rb.id ? "arriba" : "abajo"); if (nb === 1) bajar(db, m, (o) => MZ.colocarPasillo(o, { largo: 1 })); else MZ.colocarSala(m, { forma: "cuadrada", ancho: 2, salidas: 1 }); return { lineas: [] }; } });
        igual([dondeB, MZ.niveles(db, MZ.buscar(db, rb.id)).length, salasDe(db, rb)], [["arriba", "abajo", "arriba"], 2, 3], "al generar, lo que hay del otro lado de unas escaleras se genera antes que las otras salidas, y con una sala allá, entran");
        // Una mazmorra de 2 salas tiene un solo nivel: unas escaleras que abrirían otro se vuelven a tirar.
        const dc = {}, rc = MZ.nuevo(dc, "Un nivel");
        let nc = 0;
        await MZ.generar(dc, rc, { salas: 2, correr: async (m) => { nc++; if (nc === 1) bajar(dc, m, (o) => MZ.colocarSala(o, { forma: "cuadrada", ancho: 2, salidas: 1 })); else MZ.colocarSala(m, { forma: "cuadrada", ancho: 2, salidas: nc === 2 ? 2 : 1 }); return { lineas: [] }; } });
        igual([nc, MZ.niveles(dc, MZ.buscar(dc, rc.id)).length, salasDe(dc, rc)], [3, 1, 2], "al generar, no más de un nivel cada 10 salas: lo que abriría uno de más se vuelve a tirar");
        // (En colocarSala, «salidas» cuenta la puerta por la que se entra.) Si la única salida da siempre escaleras, después de 4 tiradas entran igual (si no, la mazmorra quedaría sin salas).
        const dd = {}, rd = MZ.nuevo(dd, "Única salida");
        let nd = 0;
        await MZ.generar(dd, rd, { salas: 2, correr: async (m) => { nd++; if (m.id === rd.id) bajar(dd, m, (o) => MZ.colocarSala(o, { forma: "cuadrada", ancho: 2, salidas: 2 })); else MZ.colocarSala(m, { forma: "cuadrada", ancho: 2, salidas: 1 }); return { lineas: [] }; } });
        igual([nd, MZ.niveles(dd, MZ.buscar(dd, rd.id)).length, salasDe(dd, rd)], [6, 2, 2], "al generar, si la única salida no entra por el límite de niveles, después de 4 tiradas entra igual");
      }

      // Con las tablas de verdad y dados fijos (siempre las mismas mazmorras): 12 mazmorras (2 de cada tipo), sin nada superpuesto en ningún nivel.
      dadosFijos(20261230);
      const cx = N.paquetes.combinar(["basico", "exploracion", "palabras", "pnj"]);
      let choques = 0, conSalas = 0, aquiOculto = 0, desalineadas = 0, tras = 0, acortados = 0, otroNombre = 0, pegados = 0;
      for (let i = 0; i < 14; i++) {
        const tt = ["cueva", "mina", "cripta", "fortaleza", "cloacas", "torre"][i % 6];
        const px = partidaDePrueba(["basico", "exploracion", "palabras", "pnj"]), mx = new N.Motor(cx, px, uiFalsa([]));
        mx.planoActual = true;
        await mx.ejecutar("mz_nueva", {});
        const rid = MZ.estado(px.datos).mapas[0].id, r0 = (await mx.ejecutar("mz_generar", { mz_tipo: tt })).resultado || {};
        await MZ.generar(px.datos, MZ.buscar(px.datos, rid), { salas: Number(r0.salas) || 0, foto: () => JSON.stringify(px.datos.valores), restaurar: (f) => { px.datos.valores = JSON.parse(f); },
          correr: async (mp, s) => { const de = mp.elementos.find((e) => e.id === s.de); return { lineas: (await mx.ejecutar(de && de.tipo === "pasillo" ? "mz_pasillo" : "mz_tras_puerta", { mz_tipo: tt })).lineas }; } });
        const niv = MZ.niveles(px.datos, MZ.buscar(px.datos, rid));
        for (const mp of niv) { const vistas = new Set(); for (const e of mp.elementos) { if (e.superpone) choques++; for (const [x, y] of e.celdas) { if (vistas.has(x + "," + y)) choques++; vistas.add(x + "," + y); } } }
        for (const mp of niv) for (const e of mp.elementos) {
          if (e.choca) acortados++;
          if (e === mp.elementos[0] && MZ.pegadoDeCostado(mp, mp.elementos)) pegados++;
          if (e.tipo !== "pasillo") continue;
          const u = e.celdas[e.celdas.length - 1], v = MZ.DIR[e.d1];
          if (mp.elementos.some((o) => o.tipo === "pasillo" && o.celdas[0][0] === u[0] + v[0] && o.celdas[0][1] === u[1] + v[1] && o.d0 === e.d1 && o.etiqueta !== e.etiqueta)) otroNombre++;
        }
        for (const mp of niv) for (const e of mp.elementos) {
          if (e.tipo !== "escalera" || !e.llegada) continue;
          const o = MZ.buscar(px.datos, e.conecta.mapa), oe = o && o.elementos.find((x) => x.id === e.conecta.el);
          if (!oe || oe.celdas[0][0] !== e.celdas[0][0] || oe.celdas[0][1] !== e.celdas[0][1]) desalineadas++;
          const v = MZ.DIR[e.d], f = [e.celdas[0][0] + v[0], e.celdas[0][1] + v[1]];
          if (mp.elementos.some((x) => x.tipo === "escalera" && !x.llegada && x.celdas[0][0] === f[0] && x.celdas[0][1] === f[1])) tras++;
        }
        if (niv.some((mp) => mp.elementos.some((e) => e.tipo === "sala" && e.g))) conSalas++;
        const rz = MZ.buscar(px.datos, rid), mpAqui = rz.aqui && niv.find((mp) => mp.id === rz.aqui.mapa), elAqui = mpAqui && mpAqui.elementos.find((e) => e.id === rz.aqui.el);
        if (rz.aqui && (!elAqui || elAqui.g)) aquiOculto++;
      }
      igual([choques, conSalas > 6], [0, true], "12 mazmorras generadas con dados fijos (2 de cada tipo): nada superpuesto en ningún nivel");
      igual(aquiOculto, 0, "al generar, «estás acá» no se mueve a nada de lo generado (sigue oculto)");
      igual([acortados, otroNombre, pegados], [0, 0, 0], "en esas 12 mazmorras ningún pasillo quedó acortado contra algo ni pegado de costado a otro, y lo que sigue de frente a un pasillo lleva su nombre");
      igual([desalineadas, tras], [0, 0], "en esas 12 mazmorras, cada llegada cae justo debajo (o encima) de su escalera y nunca hay otras escaleras pegadas adelante");
      U.fuenteAzar = null;   // dados de verdad otra vez
      {
        // «Generar» usa el tamaño que salió al crear la mazmorra (pedido del jugador, 2026-12-11: una «Muy chica» salía con 13 salas
        // porque Generar volvía a tirar el tamaño). Con «Mazmorra nueva»: el tamaño y la cantidad de salas quedan en el plano.
        let distintos = 0, sinTirar = 0, total = 0, malas = 0;
        for (let i = 0; i < 14; i++) {
          const px = partidaDePrueba(["basico", "exploracion", "palabras", "pnj"]), mx = new N.Motor(cx, px, uiFalsa([]));
          mx.planoActual = true;
          await mx.ejecutar("mz_nueva", { anotar: "si" });
          const rz = MZ.estado(px.datos).mapas[0], g = await mx.ejecutar("mz_generar", {});
          if (Number(g.resultado.salas) !== Number(rz.datos.salas)) distintos++;
          if (g.lineas.filter((l) => /ya estaba: no se tira/.test(l.texto)).length === (Number(rz.datos.salas) > 0 ? 2 : 1)) sinTirar++;
          // Y la mazmorra generada tiene esa cantidad de salas (o menos, si no entraron).
          const rid = rz.id, tt = g.resultado.mz_tipo;
          await MZ.generar(px.datos, rz, { salas: Number(g.resultado.salas) || 0, foto: () => JSON.stringify(px.datos.valores), restaurar: (f) => { px.datos.valores = JSON.parse(f); },
            correr: async (mp, s) => { const de = mp.elementos.find((e) => e.id === s.de); return { lineas: (await mx.ejecutar(de && de.tipo === "pasillo" ? "mz_pasillo" : "mz_tras_puerta", { mz_tipo: tt })).lineas }; } });
          const n = MZ.niveles(px.datos, MZ.buscar(px.datos, rid)).reduce((k, mp) => k + mp.elementos.filter((e) => e.tipo === "sala").length, 0);
          if (Number(g.resultado.salas) > 0 && n > Number(g.resultado.salas)) malas++;
          total++;
        }
        igual([distintos, sinTirar, malas, total], [0, 14, 0, 14], "«Generar» no vuelve a tirar el tamaño ni la cantidad de salas de «Mazmorra nueva» (14 al azar), y la mazmorra no tiene más salas que esas");
        {
          // Ninguna mazmorra nueva queda sin límite (pedido del jugador, 2026-12-30): los seis tipos con cada número del d20, por
          // «Mazmorra nueva» y por el mapa + «Generar». La cantidad está entre lo que dice el tamaño.
          const malasL = []; let probadas = 0;
          const conTipo = (t, d) => { const primeras = [t, d]; U.fuenteAzar = (n) => (primeras.length ? primeras.shift() : 1 + Math.floor(Math.random() * n)); };
          const entre = (txt, n) => { const m = /\(de (\d+) a (\d+) salas\)/.exec(txt); return !!m && Number(m[1]) > 0 && n >= Number(m[1]) && n <= Number(m[2]); };
          for (let t = 1; t <= 6; t++) for (let d = 1; d <= 20; d++) {
            const pa = partidaDePrueba(["basico", "exploracion", "palabras", "pnj"]), ma = new N.Motor(cx, pa, uiFalsa([]));
            conTipo(t, d);
            await ma.ejecutar("mz_nueva", { anotar: "si" });
            const ra = MZ.estado(pa.datos).mapas[0];
            if (!(pa.valor("mz_salas") > 0) || pa.valor("mz_salas") !== Number(ra.datos.salas) || !entre(ra.resumen, Number(ra.datos.salas))) malasL.push("nueva " + t + "/" + d);
            const pb = partidaDePrueba(["basico", "exploracion", "palabras", "pnj"]), mb = new N.Motor(cx, pb, uiFalsa([]));
            conTipo(t, d);
            const g0 = (await mb.ejecutar("mapa_mazmorra", {})).resultado;
            const eb = pb.agregar("lugares", { nombre: g0.nombre, notas: g0.notas, campos: { tipo: "mazmorra", mz_tipo: g0.mz_tipo } });
            MZ.nuevo(pb.datos, g0.nombre, eb.id);
            mb.planoActual = true;
            const gb = await mb.ejecutar("mz_generar", {});
            if (!entre(g0.notas, Number(gb.resultado.salas))) malasL.push("mapa " + t + "/" + d);
            probadas++;
          }
          U.fuenteAzar = null;
          igual([malasL, probadas], [[], 120], "ningún tipo ni resultado de tamaño queda sin límite (6 tipos × 20 números, por «Mazmorra nueva» y por el mapa)");
        }
        // Las del generador de mapas: el tamaño está en las notas de la ficha («Mazmorra: tipo. Tamaño»); se usa ese y se tira la cantidad.
        let fuera = 0, usado = 0;
        for (let i = 0; i < 10; i++) {
          const px = partidaDePrueba(["basico", "exploracion", "palabras", "pnj"]), mx = new N.Motor(cx, px, uiFalsa([]));
          const el = px.agregar("lugares", { nombre: "Cripta", notas: "Mazmorra: cripta. Tumba familiar (de 2 a 4 salas)\nCon algo anotado abajo.", campos: { tipo: "mazmorra", mz_tipo: "cripta" } });
          MZ.nuevo(px.datos, "Cripta", el.id);
          mx.planoActual = true;
          const g = await mx.ejecutar("mz_generar", {}), n = Number(g.resultado.salas);
          if (!(n >= 2 && n <= 4)) fuera++;
          if (g.lineas.some((l) => /Tumba familiar \(de 2 a 4 salas\) \(ya estaba: no se tira\)/.test(l.texto))) usado++;
        }
        igual([fuera, usado], [0, 10], "«Generar» en una mazmorra del mapa usa el tamaño de su ficha (Tumba familiar: de 2 a 4 salas)");
        {
          // Partidas viejas: una mazmorra sin tipo se arma como Fortaleza en ruinas y conserva su tamaño y su límite, aunque la tabla ya no los tenga.
          const viejaCon = async (notas, salas) => {
            const pv = partidaDePrueba(["basico", "exploracion", "palabras", "pnj"]), mv = new N.Motor(cx, pv, uiFalsa([]));
            const ev = pv.agregar("lugares", { nombre: "Vieja", notas, campos: { tipo: "mazmorra", mz_tipo: "" } });
            const mapaV = MZ.nuevo(pv.datos, "Vieja", ev.id);
            if (salas) mapaV.datos = { salas };
            mv.planoActual = true;
            const g = await mv.ejecutar("mz_generar", {});
            return { g, mv, tiro: g.lineas.some((l) => /d20: /.test(l.texto)), salas: Number(g.resultado.salas) };
          };
          const v1 = await viejaCon("Mazmorra. Enorme (de 40 a 90 salas)", 51);
          igual([v1.g.resultado.mz_tipo, v1.salas, v1.tiro], ["fortaleza", 51, false], "partida vieja: una mazmorra sin tipo usa Fortaleza en ruinas y conserva sus 51 salas");
          let mal = 0;
          for (let i = 0; i < 20; i++) { const v = await viejaCon("Mazmorra. Rara (de 7 a 9 salas)", 0); if (v.tiro || !(v.salas >= 7 && v.salas <= 9)) mal++; }
          igual(mal, 0, "partida vieja: un tamaño que ya no está en la tabla vale igual, y la cantidad sale entre lo que decía");
          const rv = [];
          for (const id of ["mz_pasillo", "mz_sala", "mz_tras_puerta"]) rv.push((await v1.mv.ejecutar(id, { mz_tipo: "neutro" })).lineas.some((l) => /\(Fortaleza en ruinas\)/.test(l.texto)));
          igual(rv, [true, true, true], "partida vieja: Pasillo, Sala y Tras una puerta tiran en la columna de la fortaleza");
        }
        {
          // Los cinco caminos por los que una mazmorra podía quedar sin límite (pedido del jugador, 2026-12-30). El límite se
          // guarda en cada mazmorra (`datos.salas` de su plano de entrada).
          const nueva = () => { const pc = partidaDePrueba(["basico", "exploracion", "palabras", "pnj"]); return [pc, new N.Motor(cx, pc, uiFalsa([]))]; };
          const con = (pc, notas, tipo, dibujadas, extra) => {
            const el = pc.agregar("lugares", { nombre: "Honda", notas, campos: { tipo: "mazmorra", mz_tipo: tipo } });
            const m = MZ.nuevo(pc.datos, "Honda", el.id);
            for (let i = 0; i < dibujadas; i++) m.elementos.push({ id: m.sig++, tipo: "sala", etiqueta: "S" + (i + 1), celdas: [[i * 2, 50]] });
            Object.assign(m, extra || {});
            pc.mencionar("lugares", "Honda", el.id);
            return [m, el];
          };
          const lim = (m) => Number((m.datos || {}).salas) || 0;
          const rango = (m, a, b) => lim(m) >= a && lim(m) <= b;
          {
            const mal = [];
            for (const id of ["mz_sala", "mz_pasillo", "mz_tras_puerta"]) for (let i = 0; i < 6; i++) {
              const [pc, mc] = nueva(), [m] = con(pc, "Mazmorra: cripta. Catacumbas (de 12 a 21 salas)", "cripta", 1);
              const g = await mc.ejecutar(id, {}), l1 = lim(m);
              await mc.ejecutar("mz_sala", {});
              if (!rango(m, 12, 21) || l1 !== lim(m) || pc.valor("mz_salas") !== l1 || !g.lineas.some((l) => /^Cantidad de salas/.test(l.texto))) mal.push(id + " " + l1 + " " + lim(m));
            }
            igual(mal, [], "camino 1: una mazmorra del mapa, a mano, tira su límite con la primera tirada (entre lo que dice la ficha) y lo conserva");
            const [pc, mc] = nueva(), mp = MZ.nuevo(pc.datos, "Del mapa");
            mc.mapaFijo = mp;
            await mc.ejecutar("mapa_mazmorra_entrada", { mz_tipo: "cripta" });
            mc.mapaFijo = null;
            igual([lim(mp), pc.sinValor("mz_salas")], [0, true], "al dibujar la entrada desde el mapa todavía no se tira el límite: el panel dice «—»");
          }
          {
            const mal = [];
            for (const id of ["mz_sala", "mz_pasillo", "mz_tras_puerta", "mz_escaleras"]) for (const vacio of [true, false]) {
              const [pc, mc] = nueva();
              if (vacio) MZ.nuevo(pc.datos, "");
              await mc.ejecutar(id, { texto: "bajo" });
              if (!(lim(MZ.estado(pc.datos).mapas[0]) > 0)) mal.push(id + " " + vacio);
            }
            igual(mal, [], "camino 2: «Mapa nuevo», o tirar Sala, Pasillo, Tras una puerta o Escaleras sin mazmorra, también le da un límite");
          }
          {
            // El más grande de cada tipo, y un tamaño normal con pocas salas dibujadas. Siempre, al menos lo dibujado más 1d6.
            const grande = { cueva: [46, 76], mina: [32, 74], cripta: [22, 50], fortaleza: [38, 78], cloacas: [45, 80], torre: [24, 44] };
            const mal = [], fichas = []; let chicas = 0;
            for (const [tipo, [a, b]] of Object.entries(grande)) for (const dib of [0, 1, 5, 6, 30, 90]) for (const id of ["mz_generar", "mz_sala"]) {
              const [pc, mc] = nueva(), [m, el] = con(pc, "Mazmorra: x. Sin límite\nMi nota", tipo === "fortaleza" ? "" : tipo, dib);
              const antes = JSON.stringify(m.elementos), g = await mc.ejecutar(id, {});
              const tiro = g.lineas.some((l) => /^Tamaño de la mazmorra .* · d20: /.test(l.texto)), n = lim(m);
              if (tiro !== (dib <= 5) || (dib && n < dib + 1) || (dib > 5 && !(n >= Math.max(a, dib + 1) && n <= Math.max(b, dib + 6)))) mal.push([tipo, dib, id, n]);
              if (JSON.stringify(m.elementos.slice(0, dib)) !== antes) mal.push([tipo, dib, id, "cambió lo dibujado"]);
              if (/sin límite/i.test(el.notas) || !/salas\)\nMi nota$/.test(el.notas)) fichas.push(el.notas);
              if (dib <= 5 && n < a) chicas++;
            }
            igual(mal, [], "camino 3: una ficha «Sin límite» recibe uno: hasta 5 salas dibujadas, un tamaño de su tipo; con más, el más grande; nunca menos que lo dibujado más 1d6, y lo dibujado no cambia");
            igual([fichas, chicas > 10], [[], true], "en la ficha, el tamaño nuevo reemplaza a «Sin límite» y lo demás queda igual");
            const [pc, mc] = nueva(), [m] = con(pc, "Mazmorra: cueva. Sin límite", "cueva", 5);
            U.fuenteAzar = ((q) => () => (q.length ? q.shift() : 1))([1, 1, 6]);   // Un par de grutas, 1d3 + 2 = 3; 1d6: 6
            await mc.ejecutar("mz_generar", {});
            U.fuenteAzar = null;
            igual(lim(m), 11, "con 5 salas dibujadas y un tamaño de 3, el límite es 5 + 1d6");
          }
          {
            const mal = [];
            for (const [dib, a, b] of [[2, 3, 76], [8, 46, 76]]) for (const id of ["mz_generar", "mz_pasillo"]) {
              const [pc, mc] = nueva(), [m] = con(pc, "", "cueva", dib, { datos: { salas: 0 }, resumen: "Tipo: Cueva · Tamaño: Sin límite" });
              await mc.ejecutar(id, {});
              if (!rango(m, a, b) || /Sin límite/.test(m.resumen)) mal.push([dib, id, lim(m), m.resumen]);
            }
            igual(mal, [], "camino 4: un plano que guardó «Sin límite» recibe uno, y la línea bajo su nombre dice el tamaño nuevo");
          }
          {
            const [pc, mc] = nueva(), def = cx.estado.valores.mz_salas;
            await mc.ejecutar("mz_nueva", {});
            for (let i = 0; i < 100; i++) pc.fijarValor("mz_salas", pc.valor("mz_salas", def) - 1, def);
            igual([pc.valor("mz_salas"), lim(MZ.estado(pc.datos).mapas[0])], [1, 1], "camino 5: en el panel, las salas de la mazmorra no bajan de 1");
          }
          {
            // Dos mazmorras en la misma partida: cada una con su límite y su cuenta (antes la segunda le cambiaba el límite a la primera).
            const [pc, mc] = nueva();
            await mc.ejecutar("mz_nueva", { anotar: "si" });
            const a = MZ.estado(pc.datos).mapas[0], elA = pc.lista("lugares").find((x) => x.id === a.lugar) || pc.lista("lugares")[0];
            pc.fijarValor("mz_salas", 40, cx.estado.valores.mz_salas); pc.fijarValor("mz_vistas", 3, cx.estado.valores.mz_vistas);
            const [b, elB] = con(pc, "Mazmorra: cripta. Tumba familiar (de 2 a 4 salas)", "cripta", 1);
            const enB = pc.sinValor("mz_salas");
            await mc.ejecutar("mz_sala", {});
            const lb = lim(b), vb = pc.valor("mz_vistas");
            pc.mencionar("lugares", elA.nombre, elA.id);
            const vuelta = [pc.valor("mz_salas"), pc.valor("mz_vistas")];
            await mc.ejecutar("mz_sala", {});
            const despues = [pc.valor("mz_salas"), pc.valor("mz_vistas") > 3, lim(a), lim(b) === lb];
            pc.mencionar("lugares", elB.nombre, elB.id);
            igual([enB, lb >= 2 && lb <= 4, vb >= 2, vuelta, despues, pc.valor("mz_salas") === lb, pc.valor("mz_vistas") === vb], [true, true, true, [40, 3], [40, true, 40, true], true, true], "dos mazmorras en la misma partida no comparten el límite ni las salas vistas");
            await mc.ejecutar("mz_nueva", { anotar: "si" });
            igual([lim(a), lim(b), pc.datos.valores.mz_salas], [40, lb, undefined], "empezar otra tampoco cambia el de las demás");
          }
          {
            // Borrar las notas de la ficha antes de la primera tirada no cambia el tamaño.
            const [pc, mc] = nueva(), [m, el] = con(pc, "Mazmorra: cripta. Catacumbas (de 12 a 21 salas)", "cripta", 1);
            pc.editar("lugares", el.id, { notas: "" });
            const g = await mc.ejecutar("mz_generar", {});
            igual([rango(m, 12, 21), g.lineas.some((l) => /d20: /.test(l.texto))], [true, false], "si se borran las notas de la ficha, «Generar» usa el tamaño que decían");
          }
          {
            // Partidas de antes: el valor de toda la partida pasa a la mazmorra actual solo si va con su tamaño; las ya generadas tienen las que se armaron.
            const pasar = async (valor, notas) => {
              const [pc] = nueva(), [m] = con(pc, notas, "cripta", 2);
              pc.datos.valores.mz_salas = valor;
              await new N.Motor(cx, pc, uiFalsa([])).ejecutar("mz_generar", {});
              return lim(m);
            };
            const otra = await pasar(60, "Mazmorra: cripta. Catacumbas (de 12 a 21 salas)");
            igual([await pasar(17, "Mazmorra: cripta. Catacumbas (de 12 a 21 salas)"), otra >= 12 && otra <= 21, await pasar(33, "")], [17, true, 33], "partida de antes: conserva el límite que tenía; si era de otra mazmorra, no");
            const [pc] = nueva(), [m] = con(pc, "Mazmorra: cueva. Sin límite", "cueva", 9, { gen: { grupos: [] } });
            const mg = new N.Motor(cx, pc, uiFalsa([]));
            igual([lim(m), !!mg], [9, true], "una mazmorra «Sin límite» ya generada entera queda con las salas que tiene");
          }
        }
        // Si lo que dice la ficha no es un tamaño de la tabla, se tira como siempre.
        const py = partidaDePrueba(["basico", "exploracion", "palabras", "pnj"]), my = new N.Motor(cx, py, uiFalsa([]));
        const ey = py.agregar("lugares", { nombre: "Cueva", notas: "Mazmorra: cueva. Cambié esto a mano", campos: { tipo: "mazmorra", mz_tipo: "cueva" } });
        MZ.nuevo(py.datos, "Cueva", ey.id);
        my.planoActual = true;
        const gy = await my.ejecutar("mz_generar", {});
        igual(gy.lineas.some((l) => /^Tamaño de la mazmorra \(Cueva\) · d20: \d+ → /.test(l.texto)), true, "si la ficha no dice un tamaño de la tabla, «Generar» lo tira");
      }
      {
        // Una tirada de verdad (sin «Generar») deja «estás acá» en lo último que dibujó; reemplazarla lo vuelve atrás.
        const pz = partidaDePrueba(["basico", "exploracion", "palabras", "pnj"]), mz = new N.Motor(cx, pz, uiFalsa([]));
        mz.planoActual = true;
        await mz.ejecutar("mz_nueva", {});
        const antesZ = MZ.marca(pz.datos), aquiAntesZ = MZ.aqui(pz.datos, MZ.actual(pz.datos));
        await mz.ejecutar("mz_tras_puerta", { mz_tipo: "neutro" });
        const az = MZ.actual(pz.datos), idz = MZ.aqui(pz.datos, az), elz = idz && az.elementos.find((e) => e.id === idz);
        igual([!!elz, !!elz && !elz.auto, !!elz && elz.id >= (antesZ.sigs[az.id] || 1)], [true, true, true], "una tirada en el plano deja «estás acá» en algo que dibujó ella");
        const chz = MZ.diferencia(antesZ, pz.datos);
        MZ.deshacerCambio(pz.datos, chz);
        igual(MZ.aqui(pz.datos, MZ.actual(pz.datos)), aquiAntesZ, "reemplazar esa tirada lo vuelve a donde estaba");
      }
      {
        // Piezas a mano (pedido del jugador, 2026-12-13): elegir una pieza y tocar el plano; +x −x +y −y con el candado abierto.
        const dp = {}, mp = MZ.nuevo(dp, "Piezas"), M2caja = (mz, e) => { const b = mz.caja(e); return [b.w, b.h]; };
        MZ.colocarSala(mp, { forma: "cuadrada", ancho: 2, salidas: 2 });
        const cur0 = Object.assign({}, mp.cursor), sal0 = mp.salidas.find((s) => s.x === cur0.x && s.y === cur0.y);
        const rs = MZ.colocarPieza(dp, mp, { tipo: "sala", forma: "circular" }, 10, 10);
        igual([rs.el && rs.el.forma, rs.el && M2caja(MZ, rs.el), rs.el && rs.el.celdas[0], rs.el && rs.el.movido, mp.cursor], ["circular", [3, 3], [9, 9], true, cur0], "una sala suelta: de 3 × 3, centrada en lo tocado, y la próxima tirada sigue saliendo de donde salía");
        igual(MZ.colocarPieza(dp, mp, { tipo: "pasillo", forma: "recto" }, 10, 10).error ? "ocupado" : "", "ocupado", "un pasillo suelto no va sobre algo ya dibujado");
        const rp = MZ.colocarPieza(dp, mp, { tipo: "pasillo", forma: "T" }, sal0.x, sal0.y);
        igual([rp.el && rp.el.celdas[0], rp.el && rp.el.d0, rp.el && rp.el.movido, mp.salidas.filter((s) => s.de === (rp.el && rp.el.id)).length], [[sal0.x, sal0.y], sal0.d, undefined, 2], "tocando una salida, el pasillo sale de ahí (unido, con su cruce en T)");
        MZ.deshacer(mp);
        igual([mp.cursor, mp.elementos.length], [cur0, 2], "deshacer lo saca y vuelve el origen a donde estaba");
        rs.el = mp.elementos.find((e) => e.id === rs.el.id);   // «Deshacer» vuelve a armar los elementos
        const rq = MZ.colocarPieza(dp, mp, { tipo: "puerta" }, 11, 10, 1);
        igual([rq.puerta && [rq.puerta.x, rq.puerta.y, rq.puerta.d], MZ.colocarPieza(dp, mp, { tipo: "puerta" }, 12, 10, 3).error ? "ya" : ""], [[11, 10, 1], "ya"], "una puerta en el borde tocado (y no dos en el mismo borde, se toque de un lado o del otro)");
        {
          // Elegir una puerta ya puesta (pedido del jugador, 2026-12-13): correrla por su pared, hacerla secreta, sin hoja o quitarla.
          const dq = {}, mq = MZ.nuevo(dq, "Puertas");
          const sa = MZ.colocarPieza(dq, mq, { tipo: "sala", forma: "cuadrada" }, 10, 10).el;   // 3 × 3, de (9, 9) a (11, 11)
          MZ.colocarPieza(dq, mq, { tipo: "puerta" }, 11, 10, 1);
          igual([!!MZ.puertaEn(mq, 12, 10, 3), MZ.ladosPuerta(mq, MZ.puertaEn(mq, 11, 10, 1)).map((e) => e && e.id)], [true, [sa.id, null]], "la puerta se encuentra desde los dos lados; de un lado la sala, del otro nada");
          igual([MZ.moverPuerta(mq, 11, 10, 1, 1, 0), MZ.moverPuerta(mq, 11, 10, 1, 0, 3)], [null, null], "no se corre de costado ni fuera de la pared");
          const qm = MZ.moverPuerta(mq, 12, 10, 3, 0, 1);
          igual(qm && [qm.x, qm.y, qm.d], [11, 11, 1], "se corre un cuadrado sobre la misma pared (nombrada desde afuera)");
          igual([MZ.puertaSecreta(mq, 11, 11, 1, true), qm.secreta, MZ.puertaSecreta(mq, 11, 11, 1, true)], [true, true, false], "se hace secreta (y no dos veces)");
          igual([MZ.quitarPuerta(mq, 11, 11, 1, true), qm.abertura, qm.secreta], [true, true, undefined], "sin hoja: queda un paso abierto");
          MZ.deshacer(mq);
          igual([MZ.quitarPuerta(mq, 11, 11, 1), mq.puertas.length], [true, 0], "quitarla la saca del plano");
          MZ.deshacer(mq); MZ.deshacer(mq); MZ.deshacer(mq);
          igual(mq.puertas.map((q) => [q.x, q.y, q.d, !!q.secreta]), [[11, 10, 1, false]], "deshacer la vuelve a donde estaba");
        }
        const rx = MZ.colocarPieza(dp, mp, { tipo: "salida", secreta: true }, 10, 9, 0);
        igual([rx.salida && [rx.salida.x, rx.salida.y, rx.salida.d, rx.salida.secreta, rx.salida.de], mp.cursor], [[10, 8, 0, true, rs.el.id], { x: 10, y: 8, d: 0 }], "un pasaje secreto en la pared tocada, afuera; la próxima tirada sale de ahí");
        igual(MZ.colocarPieza(dp, mp, { tipo: "salida" }, 20, 20, 0).error ? "no" : "", "no", "una salida tiene que ir en la pared de algo");
        const re = MZ.colocarPieza(dp, mp, { tipo: "escalera", sentido: "baja" }, 20, 20);
        igual([re.el && !!re.el.conecta, MZ.estado(dp).actual, MZ.niveles(dp, mp).length], [true, mp.id, 2], "unas escaleras que bajan abren el nivel de abajo, sin cambiar de plano");
        // Tamaño de una sala: crece por la derecha (con su puerta de esa pared) y se achica sin perder lo que está en las otras.
        igual([MZ.redimensionar(mp, rs.el.id, "x", 1), M2caja(MZ, rs.el), rq.puerta.x, rx.salida.x], [true, [4, 3], 12, 10], "+x: la sala crece a la derecha y se lleva la puerta de esa pared");
        MZ.redimensionar(mp, rs.el.id, "x", -1); MZ.redimensionar(mp, rs.el.id, "x", -1); MZ.redimensionar(mp, rs.el.id, "y", 1);
        igual([M2caja(MZ, rs.el), rs.el.ancho, rs.el.alto, rq.puerta.x, rx.salida.x], [[2, 4], 2, 4, 10, 10], "−x dos veces y +y: 2 × 4, la puerta sigue en la pared derecha");
        igual([MZ.redimensionar(mp, rs.el.id, "x", -1), MZ.redimensionar(mp, rs.el.id, "x", -1)], [true, false], "no se achica a menos de un cuadrado");
        const rl = MZ.colocarPieza(dp, mp, { tipo: "pasillo", forma: "recto" }, 30, 0);
        const sl = mp.salidas.find((s) => s.de === rl.el.id);
        igual([MZ.redimensionar(mp, rl.el.id, "y", 1), MZ.redimensionar(mp, rl.el.id, "x", 1), rl.el.celdas.length, sl && [sl.x, sl.y]], [false, true, 4, [34, 0]], "un pasillo se alarga por la punta, solo en su eje, y su salida lo acompaña");
        igual(MZ.redimensionar(mp, re.el.id, "x", 1), false, "las escaleras no cambian de tamaño");
      }
      {
        // Pasaje escondido (pedido del jugador, 2026-12-12): si el contenido de una sala o un pasillo dice «pasaje escondido», el
        // plano suma una salida secreta (de otro color) en una pared libre; al usarla, su puerta también queda secreta.
        const ds = {}, ms = MZ.nuevo(ds, "Secreta"), ss = MZ.colocarSala(ms, { forma: "cuadrada", ancho: 3, salidas: 2 });
        const curS = Object.assign({}, ms.cursor), sec = MZ.colocarSecreta(ms);
        igual([sec && { x: sec.x, y: sec.y, d: sec.d, de: sec.de, secreta: sec.secreta }, ms.cursor, ms.salidas.length],
          [{ x: 2, y: 1, d: 1, de: ss.id, secreta: true }, curS, 2], "la salida secreta va en el medio de la pared más lejos de la entrada y de la otra salida; lo próximo sigue saliendo de donde salía");
        MZ.elegirOrigen(ms, sec.id);
        const ps = MZ.colocarPasillo(ms, { largo: 2 }), qs = ms.puertas.find((q) => q.x === 2 && q.y === 1);
        igual([!!ps, qs && qs.d, qs && qs.secreta, qs && !qs.abertura, ms.salidas.some((x) => x.secreta)], [true, 3, true, true, false], "al usarla, la puerta de ese borde queda secreta (con hoja, aunque dé a un pasillo)");
        const mc = MZ.nuevo(ds, "Ciego");
        MZ.colocarPasillo(mc, { largo: 2, ciego: true });
        MZ.colocarSecreta(mc);
        igual([mc.cursor, mc.salidas.length], [{ x: 0, y: 2, d: 2 }, 1], "en un pasillo sin salida, el pasaje secreto va al fondo y lo próximo sale de ahí");
        // Con el paquete: el 97-100 del contenido de la sala (d100).
        const pq = partidaDePrueba(["basico", "exploracion", "palabras", "pnj"]), mq = new N.Motor(cx, pq, uiFalsa([]));
        mq.planoActual = true;
        MZ.nuevo(pq.datos, "Con paquete").datos = { salas: 10 };
        secuencia([18, 2, 4, 100]);
        const rq = await mq.ejecutar("mz_sala", { mz_tipo: "neutro" });
        const mpq = MZ.actual(pq.datos);
        igual([rq.lineas.some((l) => /pasaje escondido/.test(l.texto)), mpq.salidas.filter((x) => x.secreta).length], [true, 1], "«Una pared suena hueca: hay un pasaje escondido» suma la salida secreta en el plano");
        secuencia([18, 2, 4, 1]);
        await mq.ejecutar("mz_sala", { mz_tipo: "neutro" });
        igual(MZ.actual(pq.datos).salidas.filter((x) => x.secreta).length, 1, "otro contenido no suma ninguna");
        U.fuenteAzar = null;   // dados de verdad otra vez
        // «Generar»: lo de detrás del pasaje secreto se genera enseguida (si no, al llegar a las salas previstas se cerraba) y su
        // salida y su puerta quedan secretas también en lo generado.
        const dg2 = {}, rg = MZ.nuevo(dg2, "Gen secreta");
        MZ.colocarSala(rg, { forma: "cuadrada", ancho: 2, salidas: 2 });
        let ng = 0;
        await MZ.generar(dg2, rg, { salas: 3, correr: async (m) => { ng++; MZ.colocarSala(m, { forma: "cuadrada", ancho: 2, salidas: 1 }); if (ng === 1) MZ.colocarSecreta(m); return { lineas: [] }; } });
        const rg1 = MZ.buscar(dg2, rg.id), gs = rg1.gen.grupos;
        igual([gs.length, gs.map((g) => !!g.secreta), rg1.puertas.filter((q) => q.secreta).map((q) => q.g)], [2, [false, true], [2]], "al generar, la sala de detrás del pasaje secreto sale enseguida y su puerta queda secreta");
        const vs0 = MZ.vista(dg2, rg1).salidas.filter((x) => x.secreta).length;
        MZ.revelar(dg2, rg1, 1);
        const vs1 = MZ.vista(dg2, rg1).salidas.filter((x) => x.secreta).length;
        igual([vs0, vs1, MZ.vista(dg2, rg1).puertas.some((q) => q.secreta)], [0, 1, false], "la salida secreta aparece al explorar la sala que la tiene; su puerta, al explorar lo de detrás");
      }
      {
        // Dos mazmorras con el mismo nombre (bug del jugador, 2026-12-10: «Tras una puerta» en una Mina dibujó la sala en otra
        // Mina). Desde la ficha de la segunda, la tirada va a su plano y no al de la primera que se llama igual.
        const pd = partidaDePrueba(["basico", "exploracion", "palabras", "pnj"]), md = new N.Motor(cx, pd, uiFalsa([]));
        const l1 = pd.agregar("lugares", { nombre: "Mina", campos: { tipo: "mazmorra" } }), l2 = pd.agregar("lugares", { nombre: "Mina", campos: { tipo: "mazmorra" } });
        const m1 = MZ.deLugar(pd.datos, l1, true), m2 = MZ.deLugar(pd.datos, l2, true);
        MZ.colocarPasillo(m1, { largo: 2 });
        MZ.colocarPasillo(m2, { largo: 1 });
        const n1 = m1.elementos.length, n2 = m2.elementos.length;
        pd.mencionar("lugares", pd.nombreUnico("lugares", l2), l2.id);   // lo que hace un botón de la ficha de la segunda
        await md.ejecutar("mz_tras_puerta", { mz_tipo: "mina" });
        igual([MZ.buscar(pd.datos, m1.id).elementos.length === n1, MZ.buscar(pd.datos, m2.id).elementos.length > n2], [true, true], "dos mazmorras con el mismo nombre: la tirada lanzada desde la ficha de una va a su plano, no al de la otra");
        igual([pd.buscar("lugares", "Mina") === l2, pd.ultimo("lugares") === l2], [true, true], "con dos que se llaman igual, nombrarlo es hablar del último mencionado");
        pd.mencionar("lugares", "mina");
        igual(pd.ultimo("lugares") === l2, true, "nombrarlo otra vez por su nombre (sin decir cuál) sigue en el mismo");
        pd.mencionar("lugares", "Otra cosa");
        igual([pd.datos.ultimosId.lugares, pd.buscar("lugares", "Mina") === l1], [undefined, true], "al mencionar otro nombre se olvida cuál era: sin saberlo, vale el primero con ese nombre");
      }
      // El aspecto del plano (pedido del jugador, 2026-12-10): el paquete dice qué estilo de dibujo va con cada tipo.
      const est = Object.values(cx.estado.listas).map((l) => l.mapa && l.mapa.mazmorra && l.mapa.mazmorra.estilos).find(Boolean) || {};
      igual([est.campo, est.defecto, (est.valores || {}).cueva, (est.valores || {}).mina, (est.valores || {}).cripta], ["mz_tipo", "piedra", "cueva", "cueva", undefined], "estilo del plano: Cueva y Mina con borde rayado; el resto, paredes de piedra");
    }

    seccion("Mazmorra");
    const m2 = new N.Motor(c, p, uiFalsa([]));
    // Cueva (d6: 1), red de cavernas (d20: 12 → 2d4+4 = 10), la entrada da a una caverna (d10: 8): caverna 1d6+1 (d20: 6; 1d6: 4), 3 salidas, contenido: un peligro (d100: 70), dos palabras de Mazmorras (1, 2).
    secuencia([1, 12, 2, 4, 8, 6, 4, 3, 70, 1, 2]);
    r = await m2.ejecutar("mz_nueva", {});
    igual([p.valor("mz_salas"), p.valor("mz_vistas")], [10, 1], "red de cavernas: 2d4+4 = 10 salas; entrar en la primera la cuenta");
    igual(r.lineas.map((l) => l.texto).slice(0, 2), ["Tipo de mazmorra · d6: 1 → Cueva", "Tamaño de la mazmorra (Cueva) · d20: 12 → Red de cavernas (de 6 a 12 salas)"], "mazmorra nueva: primero el tipo y después el tamaño, que depende del tipo");
    igual(r.lineas.map((l) => l.texto).find((t) => t.startsWith("Cantidad de salas")), "Cantidad de salas · 2d4+4: 6 + 4 → 10 salas", "mazmorra nueva: en las tiradas dice cuántas salas salieron");
    const narrado = (res) => res.lineas.filter((l) => l.tipo === "narrado").map((l) => l.texto);
    igual(narrado(r), ["Cueva, red de cavernas (de 6 a 12 salas).", "La boca se abre directo a una caverna.", "Caverna irregular, de 15 m de ancho, más o menos; tiene 3 salidas.", "Contenido de la sala: Hongos o musgo que brillan.", "Cómo es: Antiguo / Acogedor."], "mazmorra nueva: todo lo importante (entrada, forma, medidas y contenido de la primera sala) está en el texto");
    igual(r.sugerencias.map((s) => s.lista + ": " + s.nombre), ["lugares: Cueva"], "la mazmorra se sugiere como lugar");
    igual([r.sugerencias[0].campos.tipo, r.sugerencias[0].campos.mz_tipo], ["mazmorra", "cueva"], "la mazmorra se sugiere con Tipo de lugar «Mazmorra» y su Tipo de mazmorra");
    igual(r.lineas.filter((l) => l.tipo !== "narrado").map((l) => l.texto.split(" · ")[0]).slice(-5), ["Entrada de la mazmorra (Cueva)", "Sala (Cueva)", "Medida de la sala (× 3 m)", "Salidas de la sala", "Contenido de la sala (Cueva)", "Palabras: Aspecto", "Palabras: Ánimo"].slice(-5), "la entrada le pasa el tipo a lo que encadena: la sala y su contenido salen de la columna de la cueva");
    {
      // Lo que salió al dibujar cada cosa queda guardado en ella (pedido del jugador, 2026-12-12): la entrada en el plano y el contenido en la sala.
      const mzN = N.mazmorra.actual(p.datos);
      igual([mzN.notas, mzN.elementos[0].notas], [["La boca se abre directo a una caverna."], ["Contenido de la sala: Hongos o musgo que brillan.", "Cómo es: Antiguo / Acogedor."]], "el plano guarda lo de la entrada, y la sala lo suyo (contenido y detalle), sin mezclar la descripción de la sala con la entrada");
    }
    r = await ev("mz_sala", {}, [1, 2, 3, 4, 61, 1, 2]);
    const cont5 = "Un salón con restos de muebles.";
    igual(r.lineas.map((l) => l.texto), ["Sala (Fortaleza en ruinas) · d20: 1 → Salón rectangular: (1d6 + 2) × (1d8 + 2) cuadrados de 3 m; salidas: 1d6", "Medida de la sala (× 3 m) · 1d6: 2", "Otra medida de la sala (× 3 m) · 1d8: 3", "Salidas de la sala · 1d6: 4",
      "Salón rectangular, de 12 m por 15 m; tiene 4 salidas.", "Contenido de la sala (Fortaleza en ruinas) · d100: 61 → " + cont5, "Contenido de la sala: " + cont5, "Palabras: Aspecto · d40: 1 → Antiguo", "Palabras: Ánimo · d40: 2 → Acogedor", "Cómo es: Antiguo / Acogedor."], "sala de una mazmorra sin anotar (sin tipo): forma, medidas, salidas y contenido (un rasgo, con dos palabras de cómo es), y las frases que lo cuentan");
    r = await ev("mz_sala", {}, [4, 3, 3, 5, 1, 2]);
    igual(narrado(r)[0], "Sala cuadrada, de 15 m de lado; tiene 3 salidas.", "sala cuadrada: (1d6+2) × 3 m de lado");
    r = await ev("mz_sala", {}, [16, 2, 1, 1]);
    igual(narrado(r)[0], "Sala de guardia octogonal, de 9 m de lado a lado; tiene 1 salida.", "octógono: 1d4 − 1 salidas, mínimo 1");
    {
      // «Contenido de la sala» rehecho (2026-12-15): en cada tipo, mitad nada (frase propia), 6 rasgos propios, lo común y el pasaje.
      const tc = c.tablas.xp_mz_sala_contenido, tipos = Object.keys(tc.celdas);
      const rasgos = tipos.map((k) => tc.celdas[k].entradas.filter((e) => (e.luego || []).some((l) => l.llamar === "xp_pal_como")).length);
      const nada = tipos.map((k) => tc.celdas[k].entradas[0].rango + " " + /sin nada que destaque\.$/.test(tc.celdas[k].entradas[0].texto));
      const pasaje = tipos.map((k) => !!tc.celdas[k].entradas[tc.celdas[k].entradas.length - 1].datos.secreta);
      igual([tipos.length, rasgos, nada.every((x) => x === "1-50 true"), pasaje.every(Boolean), new Set(tipos.map((k) => tc.celdas[k].entradas[1].texto)).size],
        [6, [6, 6, 6, 6, 6, 6], true, true, 6], "Contenido de la sala: cada tipo con su «nada» (1-50), seis rasgos propios con cómo es, y el pasaje escondido");
    }
    r = await ev("mz_sala", {}, [4, 1, 1, 1]);
    igual(narrado(r), ["Sala cuadrada, de 9 m de lado; tiene 1 salida.", "Contenido de la sala: Muros de piedra y restos de su antiguo uso, sin nada que destaque."], "sala cuadrada de 1d6+2, vacía (la frase de «nada» es propia del tipo)");
    const ofr = (res) => (res.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad);
    igual([ofr(r), r.lineas.some((l) => /^Oráculo/.test(l.texto)), /mazmorra está habitada/.test(r.ofertas[0].aviso)], [["mz_pasa_algo:improbable"], false, true],
      "al entrar en una sala no se tira «¿Pasa algo?»: queda ofrecido debajo, con la probabilidad sugerida de la sala (Improbable) y el aviso de qué puede cambiarla");
    p.datos.opciones.mz_prob_sala = "probable";
    r = await ev("mz_sala", {}, [4, 1, 1, 1]);
    igual(ofr(r), ["mz_pasa_algo:probable"], "la probabilidad sugerida de la sala sale de Opciones");
    delete p.datos.opciones.mz_prob_sala;
    // El tipo de la mazmorra sale de su ficha: una mazmorra anotada como cripta tira en la columna de la cripta.
    {
      const antes = (p.datos.ultimos || {}).lugares, stz = N.mazmorra.estado(p.datos), mapaAntes = stz.actual;
      const cr = p.agregar("lugares", { nombre: "Cripta del Eco", campos: { tipo: "mazmorra", mz_tipo: "cripta" } });
      p.mencionar("lugares", "Cripta del Eco");
      N.mazmorra.nuevo(p.datos, "Cripta del Eco", cr.id).datos = { salas: 10 };
      r = await ev("mz_sala", {}, [18, 1, 2, 56, 1, 2]);
      igual([r.lineas[0].texto.split(" · ")[0], narrado(r)], ["Sala (Cripta)", ["Celda cuadrada, de 6 m de lado; tiene 2 salidas.", "Contenido de la sala: Un sarcófago o una tumba principal.", "Cómo es: Antiguo / Acogedor."]], "una mazmorra con Tipo de mazmorra en la ficha usa las tablas de ese tipo (sala y rasgo propio de la cripta)");
      r = await ev("mz_pasillo", {}, [1, 1, 1, 4, 18, 1, 2, 1]);
      igual([r.lineas[0].texto.split(" · ")[0], narrado(r)[0]], ["Pasillo (Cripta)", "A 6 m, una puerta de piedra."], "el pasillo también: en una cripta hay muchas puertas");
      igual([narrado(r).slice(2, 4), (r.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad)], [["Una cámara.", "Celda cuadrada, de 6 m de lado; tiene 2 salidas."], ["mz_pasa_algo:improbable"]], "un pasillo que lleva a una sala: «¿Pasa algo?» queda ofrecido una sola vez, con la probabilidad de la sala");
      p.quitar("lugares", cr.id);
      stz.mapas = stz.mapas.filter((m) => m.nombre !== "Cripta del Eco"); stz.actual = mapaAntes; if (p.datos.ultimos) p.datos.ultimos.lugares = antes;
    }
    p.fijarValor("mz_salas", 2, c.estado.valores.mz_salas); p.fijarValor("mz_vistas", 2, c.estado.valores.mz_vistas);
    r = await ev("mz_sala", {}, [4, 1, 1, 1]);
    igual([r.lineas[0].tipo, r.lineas[0].texto.startsWith("Con esta sala pasás el total de la mazmorra")], ["ayuda", true], "al pasar el total de salas avisa que las salidas que faltan se toman como cerradas");
    // Mientras queden salas, una sala o un pasillo que cerrarían la última salida sin explorar se vuelven a tirar.
    {
      const stz = N.mazmorra.estado(p.datos), mapaAntes = stz.actual;
      const planoNuevo = (salas, vistas) => { N.mazmorra.nuevo(p.datos, "Prueba de salidas").datos = { salas, vistas }; };
      planoNuevo(10, 0);
      r = await ev("mz_sala", {}, [1, 2, 3, 1, 4, 5, 1, 2]);
      igual(r.lineas.find((l) => l.texto.startsWith("Salidas de la sala")).texto, "Salidas de la sala · 1d6: 1 [se vuelve a tirar: quedan 9 salas por ver y no hay otra salida sin explorar] → 4", "sala sin salidas nuevas cuando no hay otra salida y quedan salas: se vuelve a tirar");
      igual(narrado(r)[0], "Salón rectangular, de 12 m por 15 m; tiene 4 salidas.", "la sala usa las salidas de la nueva tirada");
      r = await ev("mz_sala", {}, [1, 2, 3, 1, 5, 1, 2]);
      igual(r.lineas.find((l) => l.texto.startsWith("Salidas de la sala")).texto, "Salidas de la sala · 1d6: 1", "si quedan otras salidas sin explorar, una sala sin salidas nuevas vale");
      planoNuevo(10, 2);
      r = await ev("mz_pasillo", {}, [9, 7, 1, 1]);
      igual((r.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad), ["mz_pasa_algo:muy_improbable"], "al recorrer un pasillo queda ofrecido «¿Pasa algo?», con la probabilidad del pasillo (Muy improbable, más baja que la de la sala)");
      const lp = r.lineas[0].texto;
      igual([lp.startsWith("Pasillo (Fortaleza en ruinas) · d20: 9 [Un derrumbe corta el pasillo: no hay salida."), lp.includes("se vuelve a tirar: quedan 8 salas por ver y no hay otra salida sin explorar] → 7 → El pasillo dobla a la izquierda."), narrado(r)[0]], [true, true, "El pasillo dobla a la izquierda."], "pasillo sin salida cuando no hay otra salida y quedan salas: se vuelve a tirar");
      planoNuevo(2, 2);
      r = await ev("mz_pasillo", {}, [9, 1, 1]);
      igual(narrado(r)[0], "Un derrumbe corta el pasillo: no hay salida.", "con todas las salas vistas, el pasillo sin salida queda");
      stz.mapas = stz.mapas.filter((m) => m.nombre !== "Prueba de salidas"); stz.actual = mapaAntes;
    }
    p.fijarValor("mz_salas", 99, c.estado.valores.mz_salas);   // que no llegue al límite en lo que sigue
    r = await ev("mz_pasillo", {}, [1, 2, 89, 100, 7, 8]);
    igual(r.lineas.map((l) => l.texto), ["Pasillo (Fortaleza en ruinas) · d20: 1 → El pasillo sigue recto 1d4 × 3 m.", "Medida del pasillo (× 3 m) · 1d4: 2", "El pasillo sigue recto 6 m.", "Contenido de la sala (Fortaleza en ruinas) · d100: 89 y 100, el menor: 89 → Hay una trampa.", "Contenido del pasillo: Hay una trampa.", "Trampas · d100: 7 → Rodillo", "Trampas · d100: 8 → Rampa", "Trampa: Rodillo / Rampa."], "pasillo: medida tirada, contenido (el de la sala, el menor de dos tiradas: la línea muestra las dos) y lo que encadena (una trampa) están en el texto");
    {
      const mzP = N.mazmorra.actual(p.datos);
      igual(mzP.elementos[mzP.elementos.length - 1].notas, ["Contenido del pasillo: Hay una trampa.", "Trampa: Rodillo / Rampa."], "el pasillo guarda su contenido y lo que encadena");
    }
    r = await ev("mz_pasillo", { mz_tipo: "mina" }, [18, 1, 1, 1]);
    igual(narrado(r)[0], "La galería se angosta a 1,5 m de ancho.", "pasillo que se angosta: mínimo 1,5 m");
    igual(r.lineas.some((l) => l.texto === "Medida del pasillo (× 0,5 m) · 1d3: 1"), true, "el pasillo angosto se mide en medios metros");
    for (const [n, m] of [[2, "2"], [3, "2,5"]]) { r = await ev("mz_pasillo", { mz_tipo: "mina" }, [18, n, 1, 1]); igual(narrado(r)[0], "La galería se angosta a " + m + " m de ancho.", "pasillo que se angosta con " + n + ": " + m + " m, menos que uno común (3 m)"); }
    r = await ev("mz_pasillo", {}, [18, 1, 1, 1]);
    igual(narrado(r)[0], "El pasillo se ensancha a 6 m de ancho.", "pasillo que se ensancha: 1d3+1 cuadrados, siempre más ancho que uno común");
    r = await ev("mz_pasillo", {}, [7, 1, 1]);
    igual([narrado(r)[0], narrado(r)[1].startsWith("Contenido del pasillo: ")], ["El pasillo dobla a la izquierda.", true], "pasillo sin medida: el texto usa el de la tabla");
    r = await ev("mz_pasillo", {}, [16, 1, 1, 17, 1, 2, 61, 1, 2]);
    igual(r.lineas.map((l) => l.tipo === "narrado" ? "(frase)" : l.texto.split(" · ")[0]), ["Pasillo (Fortaleza en ruinas)", "(frase)", "Contenido de la sala (Fortaleza en ruinas)", "(frase)", "Sala (Fortaleza en ruinas)", "Medida de la sala (× 3 m)", "Salidas de la sala", "(frase)", "Contenido de la sala (Fortaleza en ruinas)", "(frase)", "Palabras: Aspecto", "Palabras: Ánimo", "(frase)"], "un pasillo que termina en una sala: cuenta el pasillo y su contenido, y después tira la sala (desde el 2026-12-15; antes, el contenido del pasillo iba al final)");
    {
      // El pasaje escondido de un pasillo que lleva a una sala queda en el pasillo (antes se dibujaba en la sala, porque el
      // contenido del pasillo se tiraba después de ella).
      const stz2 = N.mazmorra.estado(p.datos), antes2 = stz2.actual;
      N.mazmorra.nuevo(p.datos, "Prueba de pasaje en pasillo").datos = { salas: 10 };
      r = await ev("mz_pasillo", {}, [16, 97, 100, 17, 1, 2, 1, 1, 1]);
      const mq = N.mazmorra.actual(p.datos), pas = mq.elementos.find((e) => e.tipo === "pasillo"), sal = mq.elementos.find((e) => e.tipo === "sala");
      const sec = mq.salidas.filter((x) => x.secreta);
      igual([narrado(r)[1], !!pas, !!sal, sec.length, sec.length ? sec[0].de === pas.id : null], ["Contenido del pasillo: Una pared suena hueca: hay un pasaje escondido.", true, true, 1, true],
        "un pasillo que lleva a una sala: si su contenido es un pasaje escondido, la salida secreta queda en el pasillo, no en la sala");
      stz2.mapas = stz2.mapas.filter((m) => m.nombre !== "Prueba de pasaje en pasillo"); stz2.actual = antes2;
    }
    r = await ev("xp_mz_tras_puerta", {}, [1, 7, 1, 1]);
    igual(r.lineas.map((l) => l.texto.split(" · ")[0]).slice(0, 2), ["Qué hay tras una puerta (Fortaleza en ruinas)", "Un pasillo."], "puerta (no hay tabla de puerta): directo a qué hay del otro lado");
    // Lo que hay al otro lado de unas escaleras va en el plano de ese nivel, no en otra puerta del plano de arriba.
    {
      const stz = N.mazmorra.estado(p.datos), mapaAntes = stz.actual;
      const arriba = Object.assign(N.mazmorra.nuevo(p.datos, "Prueba de niveles"), { datos: { salas: 10 } });
      N.mazmorra.colocarSala(arriba, { forma: "cuadrada", ancho: 2, salidas: 3 });
      const salidasArriba = arriba.salidas.length;
      // Unas escaleras que da una tirada solo se muestran (dicen si suben o bajan); se cruzan con la tirada que sigue (pedido del jugador, 2026-12-10).
      r = await ev("mz_tras_puerta", {}, [5]);
      igual([N.mazmorra.actual(p.datos).nombre, arriba.elementos.map((e) => e.tipo), arriba.elementos[1].sentido, (r.botones || []).length], ["Prueba de niveles", ["sala", "escalera"], "baja", 0], "tras una puerta → escaleras que bajan: se dibujan con su sentido y el nivel no cambia solo");
      r = await ev("mz_tras_puerta", {}, [1, 7, 1, 1]);
      const abajo = N.mazmorra.actual(p.datos);
      igual([abajo.nombre, abajo.elementos.map((e) => e.tipo), arriba.elementos.map((e) => e.tipo), arriba.salidas.length], ["Prueba de niveles · nivel −1", ["escalera", "pasillo"], ["sala", "escalera"], salidasArriba - 1], "la tirada siguiente cruza las escaleras: el pasillo va en el plano del nivel −1, pegado a la escalera (y no dibuja otra puerta)");
      igual(r.lineas.some((l) => l.texto === "Plano: lo que sigue se dibuja en «Prueba de niveles · nivel −1» (plano nuevo)."), true, "el texto avisa en qué plano sigue");
      // Puerta en la pared del pasillo: lo de atrás sale de esa pared.
      const lat = Object.assign(N.mazmorra.nuevo(p.datos, "Prueba de niveles lateral"), { datos: { salas: 10 } });
      r = await ev("mz_pasillo", {}, [6, 1, 1, 7, 17, 1, 2, 5, 1, 2]);
      const sala = lat.elementos.find((e) => e.tipo === "sala");
      igual([lat.elementos[0].tipo, sala && sala.d, lat.puertas.some((q) => q.x === -1 && q.y === 0 && q.d === 1), lat.salidas.some((q) => q.x === 0 && q.y === 1 && q.d === 2)], ["pasillo", 3, true, true], "puerta en la pared derecha del pasillo: se marca y la sala de atrás sale de ese costado (lo de adelante queda pendiente)");
      stz.mapas = stz.mapas.filter((m) => !m.nombre.startsWith("Prueba de niveles")); stz.actual = mapaAntes;
    }
    // Escaleras que encontró el jugador (2026-12-09): suben o bajan según la frase; si no lo dice, pregunta. Cambian un nivel y sigue qué hay tras una puerta.
    {
      const stz = N.mazmorra.estado(p.datos), mapaAntes = stz.actual;
      N.mazmorra.nuevo(p.datos, "Prueba de escaleras").datos = { salas: 10 };
      r = await ev("mz_escaleras", { texto: "Subo por las escaleras" }, [1, 7, 1, 1]);
      igual([N.mazmorra.actual(p.datos).nombre, narrado(r).slice(0, 2)], ["Prueba de escaleras · nivel +1", ["Subís un nivel.", "Un pasillo."]], "«subo las escaleras»: un nivel arriba y qué hay al llegar");
      let preg = "";
      r = await ev("mz_escaleras", {}, [1, 7, 1, 1], { preguntar: async (q) => { preg = q.texto; return "baja"; } });
      igual([preg, N.mazmorra.actual(p.datos).nombre, narrado(r)[0]], ["¿Subís o bajás?", "Prueba de escaleras", "Bajás un nivel."], "escaleras sin decir para dónde: pregunta, y al bajar vuelve al nivel de entrada");
      stz.mapas = stz.mapas.filter((m) => !m.nombre.startsWith("Prueba de escaleras")); stz.actual = mapaAntes;
    }
    r = await ev("mz_evento", {}, [30]);
    igual(/^Oráculo de sí\/no \(Probable/.test(r.lineas[0].texto), true, "¿Pasa algo? en la mazmorra: pregunta al oráculo con Probable por defecto");
    {
      const mapas = N.mazmorra.estado(p.datos).mapas, m0 = mapas[0];
      igual([mapas.length >= 1, m0.nombre, m0.elementos.some((e) => e.tipo === "sala"), m0.elementos.some((e) => e.tipo === "pasillo")], [true, "Cueva", true, true], "las tiradas de la mazmorra dibujan el mapa (se abre con «Mazmorra nueva», con su sala y su pasillo)");
    }

    seccion("Viaje casilla por casilla y mazmorras al explorar");
    const narr2 = (res) => res.lineas.filter((l) => l.tipo === "narrado").map((l) => l.texto);
    const ofv = (res) => (res.ofertas || []).map((o) => o.intencion + ":" + o.parametros.probabilidad);
    r = await ev("vj_entrar", { lugar: "Bosque Negro", explorar: "no" }, [50]);
    igual([narr2(r), r.lineas.some((l) => /^Oráculo/.test(l.texto)), r.lineas.some((l) => /^Terreno de la casilla/.test(l.texto)), ofv(r), /zona es peligrosa/.test(r.ofertas[0].aviso)],
      [["Entrás en Bosque Negro: cruzar esta casilla lleva unas 12 horas (terreno muy difícil)."], false, false, ["vj_pasa_algo:muy_improbable"], true], "entrar sin explorar: tiempo según el terreno (pantano = 12 h); «¿Pasa algo?» no se tira: queda ofrecido con la probabilidad sugerida (Muy improbable por defecto) y su aviso");
    r = await ev("vj_entrar", { lugar: "Bosque Negro" }, [1]);
    const iTer = r.lineas.findIndex((l) => l.texto === "Terreno de la casilla (Pantano) · d100: 1 → Agua hasta los tobillos, niebla baja e insectos");
    igual([iTer >= 0, ofv(r)], [true, ["vj_pasa_algo:muy_improbable"]], "entrar en la casilla también explora su terreno, y deja «¿Pasa algo?» para elegir y tirar");
    r = await ev("vj_entrar", { terreno: "pradera", explorar: "no" }, [50]);
    igual(narr2(r)[0], "Cruzar esta casilla lleva unas 3 horas (terreno fácil).", "pradera = 3 horas");
    r = await ev("vj_entrar", { terreno: "mar", explorar: "no" }, [50]);
    igual(ofv(r), ["vj_pasa_algo:casi_imposible"], "entrar en una casilla de mar: «¿Pasa algo?» ofrecido con la probabilidad del mar (Casi imposible por defecto)");
    igual(narr2(r)[0], "Cruzar esta casilla lleva unas 3 horas (en barco).", "mar = 3 horas (en barco)");
    r = await ev("exp_terreno", { terreno: "mar" }, [1]);
    igual([r.lineas.some((l) => l.texto === "Explorar el mar · d100: 1 → Mar abierto, nada a la vista"), narr2(r).includes("Navegás por el mar: mar abierto, nada a la vista.")], [true, true], "explorar en el mar usa su propia tabla («Explorar el mar»)");
    r = await ev("exp_terreno", { terreno: "mar" }, [90]);
    igual(narr2(r).includes("Navegás por el mar: mar abierto, nada a la vista."), true, "explorar el mar: hasta 90 no hay nada");
    r = await ev("exp_terreno", { terreno: "mar" }, [95]);
    igual(narr2(r).includes("Navegás por el mar: restos de un naufragio (flotando o encallados)."), true, "explorar el mar: un hallazgo (naufragio)");
    r = await ev("vj_entrar", { terreno: "montanas", explorar: "no" }, [50]);
    igual(ofv(r), ["vj_pasa_algo:casi_imposible"], "entrar en una casilla de montañas: «¿Pasa algo?» ofrecido con la probabilidad de montañas (Casi imposible por defecto)");
    r = await ev("vj_evento", {}, [92, 1, 1]);
    igual([narr2(r).includes("¿Pasa algo? Sí."), r.lineas.some((l) => /^Palabras: Aspecto/.test(l.texto)), r.lineas.some((l) => /^Tipo de evento/.test(l.texto))], [true, true, false], "si el oráculo dice que sí, «pasa algo» da solo una descripción (sin Tipo de evento)");
    p.datos.opciones.vj_prob_evento = "50_50";
    r = await ev("vj_evento", {}, [30]);
    igual(/^Oráculo de sí\/no \(50\/50/.test(r.lineas[0].texto), true, "la probabilidad del evento sale de Opciones");
    delete p.datos.opciones.vj_prob_evento;
    r = await ev("vj_evento", { probabilidad: "probable" }, [20]);
    igual(/^Oráculo de sí\/no \(Probable/.test(r.lineas[0].texto), true, "esperar unas horas: la probabilidad elegida en la etiqueta manda");
    // Desactivados (como vienen de fábrica): ese resultado se vuelve a tirar y no aparece.
    p.datos.opciones.xp_interes = false; p.datos.opciones.xp_guaridas = false;
    r = await ev("exp_terreno", { terreno: "artico" }, [97, 10]);
    igual([r.lineas[0].texto, r.sugerencias.length], ["Terreno de la casilla (Ártico) · d100: 97 [Algo que no es nieve ni hielo: un lugar de interés, se vuelve a tirar] → 10 → Blanco parejo: nieve dura, viento y ninguna huella", 0], "lugar de interés desactivado: se vuelve a tirar");
    r = await ev("exp_terreno", { terreno: "desierto" }, [100, 10]);
    igual([r.lineas[0].texto, r.sugerencias.length], ["Terreno de la casilla (Desierto) · d100: 100 [Un agujero con rastros frescos: una guarida, se vuelve a tirar] → 10 → Calor, horizonte y suelo seco", 0], "guarida desactivada: se vuelve a tirar");
    p.datos.opciones.xp_interes = true; p.datos.opciones.xp_guaridas = true;
    // Un asentamiento sin marcar es siempre una pequeña aldea, y «Anotar» completa la casilla donde estás (no crea otro lugar).
    const CA = p.agregar("lugares", { nombre: "Costa", campos: { codigo: "0001", terreno: "artico", principal: "artico" } });
    p.mencionar("lugares", "0001");
    const antesLugares = p.lista("lugares").length;
    r = await ev("exp_terreno", { terreno: "artico" }, [94, 10, 5, 77, 15, 66, 22, 91, 35, 48, 12]);
    igual([r.lineas.some((l) => l.tipo === "narrado" && l.texto === "Avanzás por terreno de ártico y te encontrás con una pequeña aldea."), r.sugerencias.length, r.sugerencias[0].id === CA.id, r.sugerencias[0].campos, /^[A-Z][a-z]+$/.test(r.sugerencias[0].nombre), p.lista("lugares").length],
      [true, 1, true, { principal: "asentamiento", tamano: "aldea", terreno: "artico" }, true, antesLugares], "asentamiento sin marcar: «una pequeña aldea», con nombre sugerido, sobre la casilla donde estás");
    igual(r.sugerencias[0].pregunta, "¿Encontrás algo en el camino? Sí: la aldea de " + r.sugerencias[0].nombre + ". ¿Querés anotarla en la casilla 0001?", "la propuesta de la aldea dice su nombre y la casilla");
    p.quitar("lugares", CA.id);
    r = await ev("exp_terreno", { terreno: "artico" }, [94, 10, 5, 77, 15, 66, 22, 91, 35, 48, 12]);
    igual([r.sugerencias.length, r.sugerencias[0].id, r.sugerencias[0].campos.tamano], [1, undefined, "aldea"], "asentamiento sin casilla: se sugiere un lugar nuevo, de tamaño aldea");
    // Una casilla que ya tiene rasgo: entrar no vuelve a tirar; «Explorar» avisa antes de reemplazarlo, y el rasgo nuevo completa la casilla.
    const CB = p.agregar("lugares", { nombre: "Lago Azul", campos: { codigo: "0002", terreno: "artico", principal: "lago", detalle: "Lago chico" } });
    p.mencionar("lugares", "0002");
    r = await ev("vj_entrar", { explorar: "si" }, [50, 50, 50, 50, 50, 50, 50, 50]);
    igual([r.lineas.some((l) => /^Terreno de la casilla/.test(l.texto)), r.lineas.some((l) => /ya tiene su rasgo/.test(l.texto))], [false, true], "entrar en una casilla con rasgo: no vuelve a explorar y lo avisa");
    let avisoPregunta = "";
    r = await ev("exp_terreno", {}, [78, 10, 10, 10, 10], { preguntar: async (q) => { avisoPregunta = q.texto; return "si"; } });
    igual(/ya tiene un rasgo: Lago Azul/.test(avisoPregunta), true, "Explorar en una casilla con rasgo: avisa que el resultado reemplazaría lo que hay");
    igual([r.sugerencias.length, r.sugerencias[0].id === CB.id, r.sugerencias[0].campos.principal, r.sugerencias[0].vaciar, r.sugerencias[0].nombre], [1, true, "barranco", ["detalle"], "Quebrada de hielo"], "Explorar en una casilla con rasgo: si seguís, el rasgo nuevo se propone sobre la misma casilla");
    igual([r.sugerencias[0].pregunta, /no existe en el mundo/.test(r.sugerencias[0].aviso)], ["¿Encontrás algo en el camino? Sí: quebrada de hielo. ¿Querés anotarlo en la casilla 0002?", true], "la propuesta del rasgo dice cuál y en qué casilla (pregunta del paquete), y aclara que sin anotarlo no existe");
    p.quitar("lugares", CB.id);
    // Un rasgo que es también un terreno (colinas halladas en la costa) tiene principal = terreno: lo distingue la nota que dejó al anotarse.
    const CC = p.agregar("lugares", { nombre: "Colinas", notas: "Colinas (con un mirador)", campos: { codigo: "0003", terreno: "colinas", principal: "colinas" } });
    p.mencionar("lugares", "0003");
    avisoPregunta = "";
    await ev("exp_terreno", {}, [55, 10, 10, 10, 10], { preguntar: async (q) => { avisoPregunta = q.texto; return "si"; } });
    igual(/ya tiene un rasgo: Colinas/.test(avisoPregunta), true, "colinas halladas (principal = terreno, con nota): también cuentan como rasgo y Explorar avisa");
    p.quitar("lugares", CC.id);
    p.mencionar("lugares", "0001");
    {
      // Explorar ya no te pregunta si lo hallado es una mazmorra (las mazmorras salen del mapa o de «Mazmorra nueva»).
      let pregunto = false;
      r = await ev("exp_terreno", { terreno: "desierto" }, [100], { preguntar: async () => { pregunto = true; return "si"; } });
      igual([pregunto, r.sugerencias.map((s) => s.nombre), narr2(r).some((t) => /mazmorra/i.test(t))], [false, ["Guarida"], false], "una guarida no pregunta si es una mazmorra: se sugiere como lugar");
      r = await ev("exp_terreno", { terreno: "bosque" }, [58, 3, 5], { preguntar: async () => { pregunto = true; return "si"; } });
      igual(pregunto, false, "un claro tampoco pregunta nada");
    }
    igual(c.avisos.filter((a) => /descubrir|acción al llegar/.test(a)), [], "el mapa (descubrir y acciones al llegar) no da avisos");

    seccion("Exploración: intérprete");
    const casos = [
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
      // Lo de antes sigue igual.
      ["¿Hay una posada en el pueblo?", "pregunta", {}], ["¿Hay guardias en la puerta?", "pregunta", {}], ["Hablo con el herrero", "conversacion", {}], ["Nueva escena: llego al puerto", "escena", {}],
      ["Evento aleatorio", "evento", {}], ["Genera un PNJ", "generar_pnj", {}],
      // «¿Pasa algo…?» va a su herramienta; una pregunta de sí o no sobre una puerta, al oráculo, y qué hay detrás, a la herramienta.
      ["¿Pasa algo en el camino?", "vj_pasa_algo", {}], ["¿Pasa algo en la mazmorra?", "mz_pasa_algo", {}],
      ["¿Hay una puerta secreta?", "pregunta", {}], ["¿Hay alguien detrás de la puerta?", "pregunta", {}],
      ["¿Qué hay detrás de la puerta?", "mz_tras_puerta", {}], ["¿Qué hay tras la puerta secreta?", "mz_secreta", {}], ["Hay una puerta secreta", "mz_secreta", {}],
    ];
    const malosI = [];
    for (const [texto, intencion, parametros] of casos) {
      const it = N.interprete.interpretar(texto, c, p);
      const obt = {};
      for (const k of Object.keys(parametros)) obt[k] = it.parametros[k] === undefined ? null : it.parametros[k];
      if (it.intencion !== intencion || JSON.stringify(obt) !== JSON.stringify(parametros)) malosI.push("«" + texto + "» → " + it.intencion + " " + JSON.stringify(obt));
    }
    igual(malosI, [], casos.length + " frases se entienden como corresponde");
    const tt = (texto) => { const it = N.interprete.interpretar(texto, c, p); return it.intencion + ":" + (it.parametros.tabla || ""); };
    {
      const it = N.interprete.interpretar("tirá en nombre de taberna", c, p);
      igual([it.intencion + ":" + it.parametros.tabla, c.tablas.xp_taberna_primera.procedimiento], ["tabla:xp_taberna_primera", "exp_taberna_nombre"], "«nombre de taberna» por nombre da la tabla propia, que arma el nombre completo");
    }

    seccion("Crear un PNJ con género y edad (paquete PNJ)");
    const pcv = partidaDePrueba(ids);
    const mcv = new N.Motor(c, pcv, uiFalsa([]));
    // 2d12 con total T: dos dados (T-1 y 1, o 12 y el resto).
    const dados = (t) => { const a = Math.min(12, t - 1); return [a, t - a]; };
    {
      // Género, edad y después «Crear un PNJ» del paquete PNJ (aspecto, identidad, personalidad, motivaciones, dos sílabas: A + Ur).
      secuencia([1, 1, 1, 2, 1, 2, 1, 2, 1, 2, 1, 10]);
      const rg = await mcv.ejecutar("mt_generar_pnj", {});
      const sg = rg.sugerencias[0] || {};
      igual([/^[^.]+, [^.]+\. Aspecto: [^.]+\. A qué se dedica: [^.]+\. Personalidad: [^.]+\. Qué quiere: [^.]+\.$/.test(sg.notas || ""), sg.nombre, sg.lista, rg.sugerencias.length],
        [true, "Aur", "pnjs", 1], "Crear un PNJ: género y edad delante de lo demás, un solo PNJ propuesto, con nombre sugerido");
    }

    seccion("Básico: conflictos (barras Ganar y Perder, intercambios con el oráculo y giros)");
    const giro = (total, sesgo) => { secuencia(dados(total)); return mcv.tirarTabla("bas_conflicto_giro", { sesgo: String(sesgo) }).entrada.id; };
    const GESP = [[2, "desastre"], [5, "desastre"], [6, "refuerzos"], [7, "refuerzos"], [8, "entorno_contra"], [9, "entorno_contra"], [10, "sin_algo"], [11, "sin_algo"], [12, "cambia"], [13, "tercero"],
      [14, "pausa"], [15, "algo_util"], [16, "algo_util"], [17, "entorno_favor"], [18, "entorno_favor"], [19, "flaquea"], [20, "flaquea"], [21, "ayuda"], [24, "ayuda"]];
    igual(GESP.map(([t]) => giro(t, 0)), GESP.map(([, id]) => id), "giro sin modificador: los bordes de cada resultado (2d12, bajo = malo para vos)");
    igual([giro(13, 3), giro(13, -3), giro(2, 6), giro(24, -6)], ["algo_util", "sin_algo", "entorno_contra", "entorno_favor"], "el modificador se suma: positivo hacia lo bueno, negativo hacia lo malo");

    const pcf = partidaDePrueba(ids);
    const mcf = new N.Motor(c, pcf, uiFalsa(["dificil", "dificil"]));
    secuencia([]);
    let rf = await mcf.ejecutar("bas_conflicto_nuevo", { texto: "conflicto escapar del puerto", que: "Escapar del puerto" });
    const cf = () => pcf.buscar("hilos", "Escapar del puerto");
    const barras = (x) => [Number(x.campos.avance), Number(x.campos.contra)];
    igual([cf().campos.subtipo, cf().campos.forma, cf().campos.lado_favor, cf().campos.lado_contra, cf().campos.largo, cf().campos.largo_contra, barras(cf()), cf().campos.mod, pcf.datos.ultimos.hilos, rf.lineas[rf.lineas.length - 1].texto],
      ["conflicto", "enfrentado", "Ganar", "Perder", "3", "2", [0, 0], "0", "Escapar del puerto", "Conflicto «Escapar del puerto» (Difícil): se gana al llenar 3 casilleros de Ganar y se pierde al llenar 2 de Perder."],
      "iniciar un conflicto Difícil: un marcador de subtipo conflicto con las barras Ganar (3) y Perder (2) en 0, y es el último mencionado");
    // Para probar varios intercambios seguidos, se agranda a mano (como desde la ficha): las dos barras de 10.
    cf().campos.largo = "10"; cf().campos.largo_contra = "10";
    const resumenBotones = (r) => r.botones.map((g) => [g.titulo, g.clave, g.botones.map((b) => b.texto + "|" + b.intencion + "|" + b.parametros.conflicto + "|" + b.parametros.probabilidad + "|" + (b.atajo || ""))]);
    const botonesEsperados = (nombre) => [["Intercambio:", "conflicto:" + (nombre ? pcf.buscar("hilos", nombre).id : ""), [
      "Casi imposible|intercambio|" + nombre + "|casi_imposible|---", "Muy improbable|intercambio|" + nombre + "|muy_improbable|--", "Improbable|intercambio|" + nombre + "|improbable|-",
      "50/50|intercambio|" + nombre + "|50_50|", "Probable|intercambio|" + nombre + "|probable|+", "Muy probable|intercambio|" + nombre + "|muy_probable|++", "Casi seguro|intercambio|" + nombre + "|casi_seguro|+++"]]];
    igual(resumenBotones(rf), botonesEsperados("Escapar del puerto").concat([["", "intercambio-suelto", []], ["", "encuentro", []]]), "paso «botones»: al iniciar, un botón de intercambio por cada probabilidad del oráculo Básico, con el conflicto y una clave");
    // 50/50: sí excepcional ≥ 91, sí ≥ 64, sí pero ≥ 51, no pero ≥ 38, no ≥ 11, no excepcional < 11 (ninguno es doble).
    const valores = [];
    for (const t of [70, 52, 40, 20, 5, 95]) {
      secuencia([t]);
      rf = await mcf.ejecutar("bas_intercambio", { conflicto: "Escapar del puerto" });
      valores.push(barras(cf()));
    }
    igual(valores, [[1, 0], [2, 0], [2, 1], [2, 2], [2, 4], [4, 4]], "sí y sí pero llenan 1 de Ganar; no pero y no, 1 de Perder; los excepcionales, 2");
    igual(rf.lineas.some((l) => l.texto === "«Escapar del puerto»: +2 a Ganar. Ganar 4 de 10, Perder 4 de 10."), true, "el intercambio dice qué barra llenó y cómo quedaron las dos");
    igual(rf.lineas.some((l) => l.texto === "¿Este intercambio te favorece en el conflicto? ¡Sí, y de forma excepcional!"), true, "la respuesta del intercambio va con su pregunta, para que se entienda qué dice el oráculo");
    igual(resumenBotones(rf), botonesEsperados("Escapar del puerto"), "cada intercambio deja de nuevo los botones (con la misma clave: solo se ven en el último)");
    igual(rf.botones.map((g) => g.con_texto || ""), ["¿Qué intentás? (opcional)"], "paso «botones» con `con_texto`: el grupo de intercambio lleva un cuadro para escribir lo que intentás");
    // Doble (77, sí): Ganar 5 de 10, Perder 4 de 10 → cómo va 0 (parejo); a mano +2 → modificador +2; 2d12 = 13 → 15.
    pcf.buscar("hilos", "Escapar del puerto").campos.mod = "2";
    secuencia([77, ...dados(13)]);
    rf = await mcf.ejecutar("bas_intercambio", { conflicto: "Escapar del puerto" });
    let ult = rf.lineas[rf.lineas.length - 1].texto;
    igual([barras(cf()), /^Doble en el d100 \(77\): ¡giro!.*Modificador \+2 \(cómo va 0, a mano \+2\)\. Encontrás algo útil/.test(ult)], [[5, 4], true], "doble en el d100: giro con cómo va + el modificador a mano");
    // El 100 (00) es doble y sí excepcional: Ganar 7 de 10, Perder 4 de 10 → cómo va +1; +2 a mano = +3; 2d12 = 24 → 27.
    secuencia([100, ...dados(24)]);
    rf = await mcf.ejecutar("bas_intercambio", { conflicto: "Escapar del puerto" });
    ult = rf.lineas[rf.lineas.length - 1].texto;
    igual([barras(cf()), /Doble en el d100 \(100\).*Modificador \+3 \(cómo va \+1, a mano \+2\)\. Llega ayuda/.test(ult)], [[7, 4], true], "el 00 cuenta como doble; cuando vas ganando, el giro se corre hacia lo bueno");
    cf().campos.largo = "8";
    secuencia([70]);
    rf = await mcf.ejecutar("bas_intercambio", { conflicto: "Escapar del puerto" });
    igual([barras(cf()), cf().cerrado, rf.lineas[rf.lineas.length - 1].texto], [[8, 4], true, "«Escapar del puerto» se resolvió a tu favor (se llenó Ganar: 8 de 8)."], "al llenarse Ganar se gana y el conflicto se tacha");
    const gsRes = resumenBotones(rf).filter((g) => g[1] === "conflicto:" + cf().id);
    igual([gsRes.length > 0, gsRes.every((g) => g[2].length === 0)], [true, true], "un conflicto resuelto deja la clave sin botones (apaga los anteriores)");
    // Sin conflicto abierto: intercambio suelto (tira, dice cuánto vale y aclara que no lleva la cuenta ni declara ganador).
    secuencia([70]);
    rf = await mcf.ejecutar("bas_intercambio", { conflicto: "Escapar del puerto" });
    let txs = rf.lineas.map((l) => l.texto);
    igual([barras(cf()), txs.includes("¿Este intercambio te favorece en el conflicto? Sí."), txs.includes("Intercambio suelto: vale +1."),
      txs.some((t) => /^No hay un conflicto abierto \(«Escapar del puerto» ya se resolvió\): este intercambio no lleva la cuenta del total ni declara si se gana o se pierde/.test(t))],
      [[8, 4], true, true, true], "con un conflicto ya resuelto, el intercambio es suelto: no toca las barras");
    const sueltos = [["Intercambio suelto:", "intercambio-suelto", botonesEsperados("")[0][2]]];
    igual(resumenBotones(rf), sueltos, "el intercambio suelto deja sus botones de probabilidad, sin conflicto y con su propia clave");
    // Sin nombrar ninguno; 44 (no pero, doble): vale −1 y hay giro sin modificador (2d12 = 13 → «tercero»).
    secuencia([44, ...dados(13)]);
    rf = await mcf.ejecutar("bas_intercambio", {});
    txs = rf.lineas.map((l) => l.texto);
    igual([txs.includes("Intercambio suelto: vale -1."), txs.some((t) => /^No hay un conflicto abierto: este intercambio/.test(t)),
      /^Doble en el d100 \(44\): ¡giro!.*Sin modificador .*Entra un tercero/.test(txs[txs.length - 1])],
      [true, true, true], "intercambio suelto sin nombre: el doble tira el giro sin modificador");
    // Un hilo o un reloj nombrado no es un conflicto: el intercambio es suelto y no lo toca.
    const hiloSuelto = pcf.agregar("hilos", { nombre: "Encontrar el mapa", campos: { subtipo: "hilo" } });
    secuencia([70]);
    rf = await mcf.ejecutar("bas_intercambio", { conflicto: "Encontrar el mapa", conflicto_id: hiloSuelto.id });
    igual([Number(hiloSuelto.campos.avance || 0), rf.lineas.some((l) => l.texto === "Intercambio suelto: vale +1.")], [0, true], "un intercambio con un hilo nombrado es suelto: no le mueve la barra");

    secuencia([]);
    rf = await mcf.ejecutar("bas_conflicto_nuevo", { que: "Huir de los guardias" });
    igual(resumenBotones(rf).map((g) => [g[1], g[2].length]), [["conflicto:" + pcf.buscar("hilos", "Huir de los guardias").id, 7], ["intercambio-suelto", 0], ["encuentro", 0]], "iniciar un conflicto apaga los botones del intercambio suelto (y el del encuentro)");
    const cg2 = () => pcf.buscar("hilos", "Huir de los guardias");
    // Difícil (Ganar 3, Perder 2). Doble (33, no): Perder 1 de 2 → cómo va −1; sin modificador a mano; 2d12 = 13 → 12.
    secuencia([33, ...dados(13)]);
    rf = await mcf.ejecutar("bas_intercambio", { conflicto: "Huir de los guardias" });
    ult = rf.lineas[rf.lineas.length - 1].texto;
    igual([barras(cg2()), /Modificador -1 \(cómo va -1, a mano 0\)\./.test(ult)], [[0, 1], true], "cuando va mal, el giro se corre hacia lo malo");
    secuencia([5]);
    rf = await mcf.ejecutar("bas_intercambio", { conflicto: "Huir de los guardias" });
    igual([barras(cg2()), cg2().cerrado, /^«Huir de los guardias» se resolvió en tu contra \(se llenó Perder: 2 de 2\)/.test(rf.lineas[rf.lineas.length - 1].texto)], [[0, 2], true, true], "no pasa del largo, y al llenarse Perder se pierde");

    // Renombrar el conflicto en curso (desde el panel o la ficha): sigue siendo el último mencionado, y los botones (que guardan el id) lo siguen encontrando.
    secuencia([]);
    await mcf.ejecutar("bas_conflicto_nuevo", { que: "Asalto" });
    const asalto = pcf.buscar("hilos", "Asalto");
    pcf.editar("hilos", asalto.id, { nombre: "Asalto al fuerte" });
    pcf.editar("pnjs", "no-existe", { nombre: "Otro" });
    igual([pcf.datos.ultimos.hilos, N.interprete.interpretar("intercambio ¿entro? +", c, pcf).parametros.conflicto], ["Asalto al fuerte", "Asalto al fuerte"],
      "renombrar el último mencionado lo sigue siendo con el nombre nuevo (el intercambio escrito va a él)");
    secuencia([70]);
    rf = await mcf.ejecutar("bas_intercambio", { conflicto: "Asalto", conflicto_id: asalto.id });
    igual([barras(asalto), rf.lineas.some((l) => l.texto === "«Asalto al fuerte»: +1 a Ganar. Ganar 1 de 3, Perder 0 de 3."), rf.lineas.some((l) => /suelto/.test(l.texto)), rf.botones[0].clave, rf.botones[0].botones[0].parametros.conflicto, rf.botones[0].botones[0].refs],
      [[1, 0], true, false, "conflicto:" + asalto.id, "Asalto al fuerte", { conflicto: { lista: "hilos", id: asalto.id } }], "un botón con el nombre viejo encuentra el conflicto renombrado por su id (no tira suelto)");
    // Nombrar después un hilo no le saca el lugar al conflicto: «intercambio» escrito va al último conflicto.
    pcf.mencionar("hilos", "Encontrar el mapa");
    igual(N.interprete.interpretar("intercambio ¿entro? +", c, pcf).parametros.conflicto, "Asalto al fuerte", "el intercambio escrito toma el último conflicto aunque el último marcador nombrado sea un hilo");

    // Cerrar un conflicto: ofrece los abiertos (no los tachados ni los hilos o relojes) y cierra el elegido sin declarar ganador.
    const pcc = partidaDePrueba(ids);
    const conf = (nombre, f, k, lf, lk) => pcc.agregar("hilos", { nombre, campos: { subtipo: "conflicto", forma: "enfrentado", lado_favor: "Ganar", lado_contra: "Perder", avance: f, contra: k, largo: lf, largo_contra: lk, mod: "0" } });
    conf("Duelo", 1, 0, "3", "3");
    conf("Persecución", 0, 2, "4", "4");
    conf("Viejo", 3, 0, "3", "3");
    pcc.agregar("hilos", { nombre: "Un hilo", campos: { subtipo: "hilo" } });
    pcc.buscar("hilos", "Viejo").cerrado = true;
    const vistas = [];
    const mcc = new N.Motor(c, pcc, { preguntar: async (q) => { vistas.push(q.opciones.map((o) => o.texto)); return pcc.buscar("hilos", "Persecución").id; } });
    secuencia([]);
    let rcc = await mcc.ejecutar("bas_conflicto_cerrar", {});
    igual([vistas, pcc.buscar("hilos", "Persecución").cerrado, pcc.buscar("hilos", "Duelo").cerrado, rcc.lineas[rcc.lineas.length - 1].texto, resumenBotones(rcc)],
      [[["Duelo", "Persecución"]], true, false, "Conflicto «Persecución» cerrado sin resolverse: quedó Ganar 0 de 4, Perder 2 de 4. No se declara ganador.", [["", "conflicto:" + pcc.buscar("hilos", "Persecución").id, []]]],
      "cerrar conflicto: ofrece los abiertos, tacha el elegido, dice cómo quedó y apaga sus botones");
    rcc = await mcc.ejecutar("bas_conflicto_cerrar", { conflicto: "Duelo" });
    igual([vistas.length, pcc.buscar("hilos", "Duelo").cerrado, /^Conflicto «Duelo» cerrado sin resolverse: quedó Ganar 1 de 3/.test(rcc.lineas[rcc.lineas.length - 1].texto)], [1, true, true], "con el conflicto nombrado, lo cierra sin preguntar");
    rcc = await mcc.ejecutar("bas_conflicto_cerrar", {});
    igual([vistas.length, rcc.lineas.map((l) => l.texto)], [1, ["No hay conflictos abiertos para cerrar."]], "sin conflictos abiertos (un hilo no cuenta), lo avisa y no pregunta");

    // Continuar un conflicto (botón de la ficha): lo reabre con las barras como estaban y deja sus botones.
    const pers = pcc.buscar("hilos", "Persecución");
    rcc = await mcc.ejecutar("bas_conflicto_continuar", { conflicto: "Persecución", conflicto_id: pers.id });
    igual([pers.cerrado, barras(pers), rcc.lineas.map((l) => l.texto), rcc.botones.map((g) => [g.clave, g.botones.length])],
      [false, [0, 2], ["Conflicto «Persecución» reabierto: Ganar 0 de 4, Perder 2 de 4."], [["conflicto:" + pers.id, 7], ["intercambio-suelto", 0]]],
      "continuar un conflicto cerrado: lo reabre como estaba y deja sus botones de intercambio");
    rcc = await mcc.ejecutar("bas_conflicto_continuar", { conflicto: "Viejo" });
    igual([pcc.buscar("hilos", "Viejo").cerrado, /^Una de las barras ya está llena/.test(rcc.lineas[rcc.lineas.length - 1].texto)], [false, true], "continuar uno con una barra llena avisa que el próximo intercambio lo puede volver a resolver");
    rcc = await mcc.ejecutar("bas_conflicto_continuar", { conflicto: "Persecución", conflicto_id: pers.id });
    igual(rcc.lineas[0].texto, "Conflicto «Persecución» en curso: Ganar 0 de 4, Perder 2 de 4.", "continuar uno abierto solo lo vuelve el que está en curso");
    // Con dos conflictos del mismo nombre, el id (que pasa el botón de la ficha) elige el correcto.
    conf("Conflicto", 0, 0, "4", "4");
    conf("Conflicto", 1, 0, "4", "4");
    const [dobleA, dobleB] = pcc.lista("hilos").filter((x) => x.nombre === "Conflicto");
    await mcc.ejecutar("bas_conflicto_cerrar", { conflicto: "Conflicto", conflicto_id: dobleB.id });
    igual([dobleA.cerrado, dobleB.cerrado], [false, true], "cerrar con nombres repetidos cierra el del id, no el primero");
    secuencia([70]);
    await mcc.ejecutar("bas_intercambio", { conflicto: "Conflicto", conflicto_id: dobleA.id });
    igual([barras(dobleA), barras(dobleB)], [[1, 0], [1, 0]], "un intercambio con id va a ese conflicto aunque haya otro con el mismo nombre");

    // Conflicto agregado a mano («Agregar a Marcadores de progreso»): `al_agregar` de la lista corre un procedimiento
    // que dice cómo se gana y cómo se pierde y deja los botones de intercambio, como «Iniciar un conflicto».
    const aaH = c.estado.listas.hilos.al_agregar;
    const siAgregar = (campos, cerrado) => !!N.expresiones.evaluar(aaH.si, { el: { nombre: "x", cerrado: !!cerrado, campos } });
    igual([aaH.procedimiento, aaH.como, siAgregar({ subtipo: "conflicto" }), siAgregar({ subtipo: "conflicto" }, true), siAgregar({ subtipo: "hilo" }), siAgregar({ subtipo: "reloj" })],
      ["bas_conflicto_agregado", "conflicto", true, false, false, false], "al agregar a mano: corre solo con un conflicto sin tachar (no con hilos ni relojes)");
    const aMano = conf("Escape", 0, 0, "4", "3");
    rcc = await mcc.ejecutar("bas_conflicto_agregado", { lista: "hilos", id: aMano.id, nombre: "Escape", conflicto: "Escape", conflicto_id: aMano.id });
    igual([rcc.lineas.map((l) => l.texto), resumenBotones(rcc).map((g) => [g[0], g[1], g[2].length])],
      [["Conflicto «Escape»: se gana al llenar 4 casilleros de Ganar y se pierde al llenar 3 de Perder."], [["Intercambio:", "conflicto:" + aMano.id, 7], ["", "intercambio-suelto", 0], ["", "encuentro", 0]]],
      "conflicto agregado a mano: dice cómo se gana y se pierde y deja sus botones de intercambio");
    const aManoAvanzado = conf("Emboscada", 1, 2, "3", "4");
    rcc = await mcc.ejecutar("bas_conflicto_agregado", { conflicto: "Emboscada", conflicto_id: aManoAvanzado.id });
    igual(rcc.lineas[0].texto, "Conflicto «Emboscada»: se gana al llenar 3 casilleros de Ganar y se pierde al llenar 4 de Perder. Ya va Ganar 1, Perder 2.", "agregado a mano con casilleros ya llenos: dice cómo va");

    // Las tiradas que nombran a un marcador (los intercambios de un conflicto, una pregunta sobre un hilo) van también en
    // la nota de su escena (`diario_en_escena` del Básico).
    {
      const pde = partidaDePrueba(ids);
      pde.abrirEscena({ expectativa: "", tipo: "esperada" });
      const duelo = pde.agregar("hilos", { nombre: "Duelo en el muelle", campos: { subtipo: "conflicto" } });
      pde.agregar("hilos", { nombre: "Rescatar a Ana", campos: { subtipo: "hilo" } });
      const tirada = (texto, resp) => pde.anotar({ tipo: "jugada", texto, lineas: [{ tipo: "narrado", texto: resp }] });
      const j1 = tirada("Le tiro un golpe", "Sí. «Duelo en el muelle»: +1 a Ganar.");
      tirada("¿Encuentro una pista?", "Sí. Sirve para !Rescatar_a_Ana.");
      pde.anotar({ tipo: "nota", texto: "El duelo en el muelle se complica.", deEscena: true });
      pde.abrirEscena({ expectativa: "", tipo: "esperada" });
      tirada("Me cubro", "No. «Duelo en el muelle»: +1 a Perder.");
      const enEsc = (n) => N.pistas.diarioEnEscena(pde, c, n).map((x) => [x.el.nombre, x.m.texto, x.m.respuesta]);
      igual([c.estado.listas.hilos.diario_en_escena, enEsc(1), enEsc(2)],
        [true, [["Duelo en el muelle", "Le tiro un golpe", "Sí. «Duelo en el muelle»: +1 a Ganar."], ["Rescatar a Ana", "¿Encuentro una pista?", "Sí. Sirve para !Rescatar_a_Ana."]], [["Duelo en el muelle", "Me cubro", "No. «Duelo en el muelle»: +1 a Perder."]]],
        "nota de la escena: las tiradas de esa escena que nombran a un conflicto o a un hilo (no las notas, que ya están o no van)");
      pde.anotarEn("hilos", duelo.id, { texto: "Le tiro un golpe → ¡Le acierto!", diario: j1.id, escena: 1, de: "tirada" });
      igual([enEsc(1).map((x) => x[0]), pde.anotacionesDeEscena(1).map((x) => [x.a.texto, x.a.de])], [["Rescatar a Ana"], [["Le tiro un golpe → ¡Le acierto!", "tirada"]]],
        "corregida (en la ficha o en la escena): sale una sola vez, como lo sumado a la ficha");
    }

    // El intérprete: «conflicto …» inicia uno; «intercambio …» va al último conflicto, con la probabilidad del oráculo Básico.
    const icf = (t) => { const it = N.interprete.interpretar(t, c, pcf); return [it.intencion, it.parametros.que || it.parametros.conflicto || "", it.parametros.probabilidad || ""]; };
    igual([icf("conflicto escapar por los techos"), icf("intercambio ¿llego al bote? +"), icf("intercambio !Escapar del puerto ¿lo derribo? --"), icf("¿Llego al bote?")[0]],
      [["conflicto_nuevo", "escapar por los techos", ""], ["intercambio", "Asalto al fuerte", "probable"], ["intercambio", "Escapar del puerto", "muy_improbable"], "pregunta"],
      "el intérprete reconoce iniciar conflicto e intercambio (y el !conflicto nombrado)");
    igual([icf("cerrar conflicto"), icf("cierro el conflicto !Huir de los guardias"), icf("fin del conflicto")],
      [["conflicto_cerrar", "", ""], ["conflicto_cerrar", "Huir de los guardias", ""], ["conflicto_cerrar", "", ""]], "el intérprete reconoce cerrar conflicto (sin nombre pregunta cuál; con !nombre, ese)");

    seccion("Variantes propias: encuentros (dificultad y dinámica)");
    const dif = (t) => { secuencia([t]); return mcv.tirarTabla("mt_dificultad").entrada.id; };
    const DESP = [[1, "muy_dificil"], [4, "muy_dificil"], [5, "dificil"], [10, "dificil"], [11, "moderado"], [16, "moderado"], [17, "facil"], [20, "facil"]];
    igual(DESP.map(([t]) => dif(t)), DESP.map(([, id]) => id), "dificultad (d20): los bordes de cada resultado");
    const din = (t) => { secuencia([t]); return mcv.tirarTabla("mt_dinamica").entrada.id; };
    igual([din(1), din(5), din(13)], ["proteger", "escapar", "terreno"], "dinámica: 13 entradas con la misma chance");
    // Encuentro: d20 = 7 (Difícil); 50/50 con 70 (sí, no es doble) → dinámica 1 (proteger).
    const pen = partidaDePrueba(ids);
    const men = new N.Motor(c, pen, uiFalsa(["Emboscada en el puente", "Duelo", "azar"]));
    secuencia([7, 70, 1]);
    let ren = await men.ejecutar("mt_encuentro", { probabilidad: "50_50" });
    igual([ren.lineas.filter((l) => l.tipo !== "mecanico").map((l) => l.texto), ren.botones.map((g) => [g.clave, g.botones.map((b) => b.texto + "|" + b.intencion + "|" + b.parametros.dificultad)])],
      [["Encuentro difícil.", "¿Hay algo más en este encuentro?", "Sí.", "Hay algo más: Proteger o escoltar algo o a alguien."], [["encuentro", ["Iniciar conflicto (Difícil)|conflicto_nuevo|dificil"]]]],
      "encuentro: dificultad, pregunta al oráculo, la respuesta tal cual y, con un sí, la dinámica; deja el botón para iniciar un conflicto con esa dificultad");
    secuencia([20, 20]);
    ren = await men.ejecutar("mt_encuentro", { probabilidad: "50_50" });
    igual(ren.lineas.filter((l) => l.tipo !== "mecanico").map((l) => l.texto), ["Encuentro fácil.", "¿Hay algo más en este encuentro?", "No.", "Nada más: es un encuentro directo."], "encuentro: con un no, no hay dinámica");
    // El botón del encuentro: inicia el conflicto con esa dificultad (pregunta solo qué está en juego) y apaga el botón.
    secuencia([]);
    ren = await men.ejecutar("bas_conflicto_nuevo", { dificultad: "dificil", que: "" });
    const emb = pen.buscar("hilos", "Emboscada en el puente");
    igual([emb.campos.subtipo, emb.campos.largo, emb.campos.largo_contra, ren.lineas[ren.lineas.length - 1].texto, ren.botones.map((g) => [g.clave, g.botones.length]).pop()],
      ["conflicto", "3", "2", "Conflicto «Emboscada en el puente» (Difícil): se gana al llenar 3 casilleros de Ganar y se pierde al llenar 2 de Perder.", ["encuentro", 0]],
      "iniciar conflicto desde el encuentro: usa su dificultad y apaga el botón del encuentro");
    // Dificultad al azar al iniciar un conflicto (tabla del Básico, d6): 6 → Muy difícil (Ganar 4, Perder 2).
    secuencia([6]);
    ren = await men.ejecutar("bas_conflicto_nuevo", { que: "" });
    const duelo = pen.buscar("hilos", "Duelo");
    igual([duelo.campos.largo, duelo.campos.largo_contra, /\(Muy difícil\): se gana al llenar 4 .* 2 de Perder\.$/.test(ren.lineas[ren.lineas.length - 1].texto)], ["4", "2", true], "dificultad al azar: tira la tabla y usa sus largos");
    // Asimétrico: en Muy difícil, un «no excepcional» alcanza para perder.
    secuencia([5]);
    ren = await men.ejecutar("bas_intercambio", { conflicto: "Duelo" });
    igual([Number(duelo.campos.contra), duelo.cerrado, /se resolvió en tu contra \(se llenó Perder: 2 de 2\)/.test(ren.lineas[ren.lineas.length - 1].texto)], [2, true, true], "Muy difícil: un «no excepcional» alcanza para perder");
    // El intérprete.
    const ien = (t) => N.interprete.interpretar(t, c, pen).intencion;
    igual([ien("encuentro"), ien("armo un encuentro"), ien("dificultad del encuentro"), ien("dinámica del encuentro"), ien("¿Encuentro mi espada?")],
      ["encuentro", "encuentro", "dificultad", "dinamica", "pregunta"], "el intérprete reconoce encuentro, dificultad y dinámica (y «¿Encuentro…?» sigue siendo una pregunta)");

    seccion("Qué tira cada botón (línea «Tira:» del menú)");
    const tira = (id, op) => N.tiradasDe(c, id, op).map((x) => x.tipo + ":" + x.id + (x.siempre ? "" : " (a veces)"));
    igual(tira("mt_encuentro"), ["tabla:mt_dificultad", "tabla:oraculo", "tabla:mt_dinamica (a veces)", "procedimiento:bas_chequear_evento"],
      "Encuentro: dificultad y oráculo siempre, la dinámica a veces (dentro del «si»), y el procedimiento que llama, sin abrirlo");
    igual(tira("bas_conflicto_nuevo"), ["tabla:bas_dificultad (a veces)"], "Iniciar conflicto: la dificultad solo si se elige al azar");
    igual(tira("mt_dificultad"), ["tabla:mt_dificultad"], "una tabla sola se tira a sí misma");
    const exEnc = c.opciones.ex_encuentro.valor;
    igual([tira("vj_evento").includes("procedimiento:" + exEnc + " (a veces)"), tira("vj_evento", { ex_encuentro: "no-existe" }).some((t) => t.includes("no-existe"))], [true, false],
      "«{opciones.x}» se resuelve con la opción de la partida (o la de fábrica); si no existe, no se muestra");
    igual(N.tiradasDe(c, "mt_encuentro")[0].nombre, "Dificultad de un encuentro", "cada ficha lleva el nombre de la tabla");
  }

  async function pruebasBasico() {
    seccion("Paquete Básico: eventos por dobles");
    const c = N.paquetes.combinar(["basico"]);
    igual(c.avisos, [], "sin avisos");
    const p = partidaDePrueba(["basico"]);
    const preg = async (tiradas, entrada) => { secuencia(tiradas); return (await new N.Motor(c, p, uiFalsa([])).ejecutar("bas_pregunta", entrada || { probabilidad: "50_50" })).lineas.map((l) => l.texto); };
    const hayEvento = (lineas) => lineas.some((l) => l.startsWith("¡Evento aleatorio!"));
    // Ventana Tablas: el oráculo como rangos del d100 por resultado (N.rangosCelda).
    const orc = c.tablas.oraculo;
    const rgo = (prob) => N.rangosCelda(orc, orc.celdasN[prob].valores, {}).map((r) => r.id + " " + r.rangos.map((x) => x.join("-")).join(","));
    igual(rgo("muy_improbable"), ["si_exc 98-100", "si 90-97", "si_pero 86-89", "no_pero 65-85", "no 18-64", "no_exc 1-17"], "rangos del oráculo en Muy improbable (cada número va a un solo resultado)");
    igual(rgo("casi_imposible")[0], "si_exc 100-100", "un solo número también es un rango");
    igual(N.rangosCelda(Object.assign({}, orc, { dado: "d100000" }), orc.celdasN["50_50"].valores, {}), null, "un dado demasiado grande no se recorre");

    let l = await preg([33, 1, 1, 1]);
    igual([l.includes("¡Evento aleatorio! (dobles: 33)"), l.includes("Tipo de evento · d12: 1 → Un obstáculo se interpone")], [true, true], "por defecto (11 a 55): un 33 dispara un evento");
    igual([hayEvento(await preg([66])), hayEvento(await preg([34])), hayEvento(await preg([100]))], [false, false, false], "por defecto: 66, 34 y 00 no disparan nada");
    p.datos.opciones.bas_dobles = "todos";
    igual([hayEvento(await preg([66, 1, 1, 1])), (await preg([100, 1, 1, 1])).includes("¡Evento aleatorio! (dobles: 00)")], [true, true], "con «todos»: 66 y 00 disparan un evento");
    p.datos.opciones.bas_dobles = "ninguno";
    igual(hayEvento(await preg([11])), false, "con «ninguno»: ni el 11");
    delete p.datos.opciones.bas_dobles;
    secuencia([33]);
    const esc = (await new N.Motor(c, p, uiFalsa([])).ejecutar("bas_escena", { expectativa: "llego al puerto" })).lineas.map((x) => x.texto);
    igual(hayEvento(esc), false, "al empezar una escena no se miran los dobles");

    seccion("Básico: tirada de dados");
    {
      const dados = async (entrada, resp, tiradas) => { secuencia(tiradas || []); const ui = uiFalsa(resp); ui.preguntas = []; const preg = ui.preguntar; ui.preguntar = (...a) => { ui.preguntas.push(a); return preg(...a); }; const r = await new N.Motor(c, p, ui).ejecutar("bas_dados", entrada); return { r, ui }; };
      let d = await dados({ expresion: "Cuántos son?" }, ["2d6"], [3, 4]);
      igual([d.ui.preguntas.length, d.r.lineas.some((x) => /7/.test(x.texto) && /2d6/.test(x.texto))], [1, true],
        "si lo recibido no es una tirada (ej. al corregir una pregunta a «Tirada de dados»), pide los dados con el cartel y tira lo que se escribe");
      d = await dados({ expresion: "Cuántos son?" }, ["hola"]);
      igual(d.r.lineas.some((x) => x.texto.startsWith("No entendí esa tirada")), true, "si lo escrito en el cartel tampoco es una tirada, avisa");
      d = await dados({ expresion: "1d6" }, [], [5]);
      igual(d.ui.preguntas.length, 0, "una tirada válida no pregunta nada");
    }

    seccion("Básico: marcadores de progreso (avance de los hilos y relojes)");
    {
      const pt = partidaDePrueba(["basico"]);
      const correrT = async (id, entrada, resp) => new N.Motor(c, pt, uiFalsa(resp || [])).ejecutar(id, entrada || {});
      const textos = (r) => r.lineas.map((x) => x.texto);
      const h = pt.agregar("hilos", { nombre: "Escapar del palacio", campos: {} });
      igual(N.barra(c, "hilos", h, "avance"), { valor: 0, max: 10 }, "barra: un hilo sin datos va 0 de 10 (el largo por defecto)");
      let r = await correrT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1 });
      const notasDe = (x) => (x.anotaciones || []).map((a) => a.texto);
      igual([h.campos.avance, textos(r), notasDe(h), r.sugerencias.map((s) => [s.tipo, s.estado, s.lista, s.id, s.texto])],
        [1, ["Hilo · Escapar del palacio: Avance 0 → 1 de 10"], ["«Escapar del palacio» avanza: 1 de 10."], [["nota-en", "anotada", "hilos", h.id, "«Escapar del palacio» avanza: 1 de 10."]]],
        "avanzar +1 suma y deja una nota sumada a la ficha (que también se ve en el diario, ya anotada)");
      r = await correrT("bas_avanzar", { ficha_lista: "hilos", ficha_id: h.id, cuanto: -3, nota: "Nos tendieron una trampa." });
      igual([h.campos.avance, textos(r)[0], notasDe(h)[1]], [0, "Hilo · Escapar del palacio: Avance 1 → 0 de 10", "«Escapar del palacio» retrocede: 0 de 10. Nos tendieron una trampa."],
        "desde la ficha, nunca baja de 0, y el texto escrito se suma a la nota");
      r = await correrT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: -1, nota: "Nada." });
      igual([notasDe(h).length, r.sugerencias.length], [2, 0], "si no cambió, no deja nota");
      // Desde el − / + del panel (`al_mover`): pregunta qué pasó, con «Sin comentario» en vez de «Omitir».
      const preguntas = [];
      const uiNota = (resp) => ({ preguntar: async (o) => { preguntas.push(o); return resp; } });
      r = await new N.Motor(c, pt, uiNota("Encontramos la llave.")).ejecutar("bas_avanzar", { lista: "hilos", id: h.id, campo: "avance", cuanto: 1, pedir_nota: true });
      igual([h.campos.avance, notasDe(h)[2], preguntas[0].libre, preguntas[0].omitir, preguntas[0].texto],
        [1, "«Escapar del palacio» avanza: 1 de 10. Encontramos la llave.", true, "Sin comentario", "«Escapar del palacio» avanza. ¿Qué pasó? (Se suma a la nota del avance.)"],
        "con pedir_nota pregunta (libre, «Sin comentario») y suma la respuesta a la nota");
      await new N.Motor(c, pt, uiNota("")).ejecutar("bas_avanzar", { lista: "hilos", id: h.id, campo: "avance", cuanto: -1, pedir_nota: true });
      igual([h.campos.avance, notasDe(h)[3]], [0, "«Escapar del palacio» retrocede: 0 de 10."], "«Sin comentario»: la nota dice solo cómo quedó");
      {
        // Como en la app: lo que devuelve el motor se anota en el diario y las notas «próximas» se enlazan a ese mensaje.
        pt.anotar({ tipo: "jugada", texto: "(las anteriores)" });
        await correrT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1, nota: "Otra vez." });
        const msj = pt.anotar({ tipo: "jugada", texto: "Avance 0 → 1" }), otras = h.anotaciones.length, ultima = h.anotaciones[otras - 1];
        igual([ultima.diario === msj.id, pt.notasDeDiario(new Set([msj.id])).map((x) => x.a.texto)], [true, ["«Escapar del palacio» avanza: 1 de 10. Otra vez."]],
          "la nota del avance está enlazada a su mensaje del diario");
        pt.borrarDelDiario(msj.id);
        igual([h.anotaciones.length, h.anotaciones.includes(ultima)], [otras - 1, false], "borrar ese mensaje del diario borra también la nota que salió de él (las demás quedan)");
        pt.editar("hilos", h.id, { campos: { avance: 0 } });
      }
      igual(["avance", "contra"].map((k) => c.estado.listas.hilos.campos[k].al_mover.procedimiento),
        ["bas_avanzar", "bas_avanzar"], "el − / + del panel de los marcadores (los dos lados) pasa por el procedimiento que pregunta");
      {
        // Una nota que nombra un marcador con «!» ofrece moverlo con la nota (`nota_como` del `al_mover`).
        const pm = partidaDePrueba(["basico"]);
        const h1 = pm.agregar("hilos", { nombre: "El pasado de Ilvar", campos: {} });
        const h2 = pm.agregar("hilos", { nombre: "Viejo asunto", campos: {} });
        pm.editar("hilos", h2.id, { cerrado: true });
        pm.agregar("pnjs", { nombre: "Ilvar", campos: {} });
        const I = N.interprete;
        igual([["avance", "contra"].map((k) => c.estado.listas.hilos.campos[k].al_mover.nota_como),
          I.marcadoresMovibles("Hablo con @Ilvar de !El pasado de Ilvar; !el pasado de ilvar otra vez, y !Viejo asunto.", c, pm).map((m) => [m.lista, m.id, m.nombre]),
          I.marcadoresMovibles("Hablo del pasado de Ilvar", c, pm)],
          [["nota", "nota"], [["hilos", h1.id, "El pasado de Ilvar"]], []],
          "marcadores para mover desde una nota: solo los nombrados con «!», sin repetir y sin los tachados");
        const preg = [];
        await new N.Motor(c, pm, { preguntar: async (o) => { preg.push(o); return "no"; } }).ejecutar("bas_avanzar", { lista: "hilos", id: h1.id, campo: "avance", cuanto: 1, pedir_nota: true, nota: "Se pone evasivo con !El pasado de Ilvar." });
        igual([h1.campos.avance, preg.length, (h1.anotaciones || []).map((a) => a.texto)], [1, 0, ["«El pasado de Ilvar» avanza: 1 de 10. Se pone evasivo con !El pasado de Ilvar."]],
          "moverlo con la nota: no pregunta «¿Qué pasó?» y la nota va en la del avance");
        pm.abrirEscena({ expectativa: "", tipo: "esperada" });
        const jug = pm.anotar({ tipo: "jugada", texto: "¿Ilvar me cuenta de !El pasado de Ilvar?", lineas: [{ tipo: "mecanico", texto: "Probable · 34 → Sí" }, { tipo: "narrado", texto: "Sí." }] });
        const nota = pm.anotar({ tipo: "nota", texto: "Se va sin hablar." });
        igual([N.pistas.textoDeEntrada(pm, jug), N.pistas.textoDeEntrada(pm, nota)], ["¿Ilvar me cuenta de !El pasado de Ilvar? → Sí.", "Se va sin hablar."],
          "el texto que va en la nota del avance: de una tirada, «pregunta → respuesta»; de una nota, la nota");
        const enEscena = () => N.pistas.diarioEnEscena(pm, c, 1).some((x) => x.m.id === jug.id);
        const antes = enEscena();
        jug.sugerencias = [{ tipo: "mover", lista: "hilos", id: h1.id, estado: "anotada" }];
        igual([antes, enEscena()], [true, false], "una tirada que movió el marcador con «¿Mover…?» no se repite en la nota de la escena (ya está en la del avance)");
      }
      r = await correrT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: -1 });
      igual(textos(r).includes("Ya estaba en el borde: no cambió."), true, "en el borde avisa que no cambió");
      pt.editar("hilos", h.id, { campos: { avance: 4, largo: "5" } });
      r = await correrT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1 });
      igual([h.campos.avance, textos(r).includes("«Escapar del palacio» llegó al final de su avance: el hilo se puede resolver."), r.botones.length && r.botones[0].botones[0].texto],
        [5, true, "Tachar «Escapar del palacio»"], "al llenarse (largo 5): avisa y ofrece tacharlo");
      r = await correrT("bas_avanzar", { lista: "hilos", id: h.id, cuanto: 1 });
      igual([h.campos.avance, r.botones.length], [5, 0], "ya lleno no pasa del máximo ni vuelve a avisar");
      r = await correrT("bas_tachar", { lista: "hilos", id: h.id });
      igual([h.cerrado, r.botones[0].clave, r.botones[0].botones.length], [true, "bas-completo:" + h.id, 0], "tachar lo cierra y apaga sus botones");

      const h2 = pt.agregar("hilos", { nombre: "Llegar a lo de Maruk", campos: {} });
      const rm = pt.agregar("hilos", { nombre: "Los soldados nos alcanzan", campos: { subtipo: "reloj", largo: "4" } });
      const rt = pt.agregar("hilos", { nombre: "El capellán avisa", campos: { subtipo: "reloj", largo: "4", avanza: "tirada", probabilidad: "50_50", avance: 3 } });
      pt.agregar("hilos", { nombre: "Solo a mano", campos: { subtipo: "reloj", avanza: "a_mano" } });
      pt.abrirEscena({ expectativa: "huimos", tipo: "esperada" });
      secuencia([70]);   // 50/50: 70 es «sí» → el reloj con tirada avanza y se llena
      r = await correrT("bas_fin_escena", {});
      const tx = textos(r);
      igual([tx[0].startsWith("Escena 1 terminada"), tx.includes("¿Avanza el reloj «El capellán avisa»?"), rt.campos.avance, tx.includes("El reloj «El capellán avisa» se llenó.")],
        [true, true, 4, true], "al cerrar la escena: el reloj con tirada tira, avanza y avisa que se llenó");
      const grupo = (t) => r.botones.find((g) => g.titulo === t);
      igual(grupo("¿Avanzó algún hilo?").botones.map((b) => b.texto), ["+1 Llegar a lo de Maruk"], "botones de los hilos abiertos (no el tachado)");
      igual(grupo("¿Avanzó algún reloj?").botones.map((b) => [b.texto, b.parametros.id]), [["+1 Los soldados nos alcanzan", rm.id]], "botones de los relojes «preguntar al cerrar» (ni el de tirada ni el de a mano)");
      igual(pt.escenaActual().abierta, false, "la escena quedó cerrada");
      secuencia([]);
      r = await correrT("bas_fin_escena", {});
      igual(r.botones.length, 0, "sin escena abierta no pregunta nada");
      pt.abrirEscena({ expectativa: "otra", tipo: "esperada" });
      secuencia([20]);   // reloj lleno: ya no tira (y el 20 sobraría)
      pt.editar("hilos", rt.id, { cerrado: false });
      r = await correrT("bas_fin_escena", {});
      igual(textos(r).some((t) => t.includes("El capellán")), false, "un reloj lleno no vuelve a tirar al cerrar");
      r = await correrT("bas_reloj_reiniciar", { id: rt.id });
      igual(rt.campos.avance, 0, "«Empezar de nuevo» lo vuelve a 0");
      secuencia([5]);
      r = await correrT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: rt.id });
      igual([rt.campos.avance, textos(r).includes("El reloj «El capellán avisa» no avanza.")], [0, true], "«¿Avanza?» desde la ficha: con «no» no avanza");
      secuencia([95]);
      r = await correrT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: rt.id });
      igual([rt.campos.avance, textos(r).includes("El reloj «El capellán avisa» avanza: 2 de 4.")], [2, true], "con «sí excepcional» avanza 2 (y se lee en el mensaje)");

      r = await correrT("bas_reloj_nuevo", { nombre: "El barco zarpa" }, ["simple", "8", "tirada", "probable"]);
      const nuevo = pt.buscar("hilos", "El barco zarpa");
      igual(nuevo && [nuevo.campos.largo, nuevo.campos.avanza, nuevo.campos.probabilidad, textos(r)[0]],
        ["8", "tirada", "probable", "Reloj nuevo: «El barco zarpa», 0 de 8."], "Nuevo reloj con nombre y preguntas");
      igual(N.interprete.interpretar("nuevo reloj Los guardias despiertan", c, pt).intencion, "reloj_nuevo", "«nuevo reloj …» se entiende");
      await correrT("bas_reloj_nuevo", { nombre: "A mano" }, ["simple", "7", "a_mano"]);
      await correrT("bas_reloj_nuevo", { nombre: "Mal escrito" }, ["simple", "muchos", "a_mano"]);
      await correrT("bas_reloj_nuevo", { nombre: "Enorme" }, ["simple", "1000", "a_mano"]);
      igual([pt.buscar("hilos", "A mano").campos.largo, pt.buscar("hilos", "Mal escrito").campos.largo, pt.buscar("hilos", "Enorme").campos.largo], ["7", "6", "100"], "Nuevo reloj: casilleros escritos a mano (7); si no es un número, 6; más de 100, 100");
      // Relojes enfrentados: dos barras (a favor y en contra), cada una con su nombre y su largo.
      r = await correrT("bas_reloj_nuevo", { nombre: "Huida" }, ["enfrentado", "Escapamos", "4", "Nos atrapan", "6", "tirada", "probable"]);
      const hu = pt.buscar("hilos", "Huida");
      igual(hu && [hu.campos.forma, hu.campos.lado_favor, hu.campos.largo, hu.campos.lado_contra, hu.campos.largo_contra, hu.campos.avanza, hu.campos.probabilidad, textos(r)[0]],
        ["enfrentado", "Escapamos", "4", "Nos atrapan", "6", "tirada", "probable", "Reloj nuevo: «Huida», enfrentado: «Escapamos» 0 de 4 contra «Nos atrapan» 0 de 6."], "Nuevo reloj enfrentado: nombres y largos de cada lado");
      igual([N.barra(c, "hilos", hu, "contra"), N.rotuloBarra(c, "hilos", hu, "avance"), N.rotuloBarra(c, "hilos", hu, "contra"), N.rotuloBarra(c, "hilos", nuevo, "avance")],
        [{ valor: 0, max: 6 }, "Escapamos", "Nos atrapan", ""], "cada barra con su largo y su rótulo (un reloj simple, sin rótulo)");
      await correrT("bas_reloj_nuevo", { nombre: "Sin nombres" }, ["enfrentado", "", "", "", "", "a_mano"]);
      const sn = pt.buscar("hilos", "Sin nombres");
      igual([sn.campos.lado_favor, sn.campos.lado_contra, sn.campos.largo, sn.campos.largo_contra], ["A favor", "En contra", "6", "6"], "lados sin nombre: «A favor» y «En contra», de 6");
      secuencia([70]);   // probable: 70 es «sí»
      r = await correrT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: hu.id });
      igual([hu.campos.avance, Number(hu.campos.contra), textos(r).includes("En el reloj «Huida» avanza «Escapamos»: 1 de 4.")], [1, 0, true], "tirada de un enfrentado: un sí avanza el lado a favor");
      secuencia([10]);   // «no»
      r = await correrT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: hu.id });
      igual([hu.campos.avance, hu.campos.contra, textos(r).includes("En el reloj «Huida» avanza «Nos atrapan»: 1 de 6.")], [1, 1, true], "un no avanza el lado en contra");
      secuencia([3]);    // «no excepcional»
      r = await correrT("bas_reloj_tirada", { ficha_lista: "hilos", ficha_id: hu.id });
      igual([hu.campos.avance, hu.campos.contra], [1, 3], "un no excepcional avanza 2 el lado en contra");
      r = await correrT("bas_avanzar", { ficha_lista: "hilos", ficha_id: hu.id, cuanto: 3, campo: "contra" });
      igual([hu.campos.contra, textos(r)[0], textos(r).includes("En «Huida» se llenó «Nos atrapan»: gana ese lado."), r.botones[0].botones.map((b) => b.texto)],
        [6, "Reloj · Huida: Nos atrapan 3 → 6 de 6", true, ["Tachar «Huida»", "Empezar de nuevo"]], "al llenarse un lado: avisa cuál ganó y ofrece tachar o empezar de nuevo");
      pt.abrirEscena({ expectativa: "x", tipo: "esperada" });
      secuencia([20, 20, 20, 20]);   // los otros relojes con tirada («no»)
      r = await correrT("bas_fin_escena", {});
      igual(textos(r).some((t) => t.includes("Huida")), false, "un enfrentado con un lado lleno no vuelve a tirar al cerrar");
      await correrT("bas_reloj_reiniciar", { id: hu.id });
      igual([hu.campos.avance, hu.campos.contra], [0, 0], "«Empezar de nuevo» vuelve los dos lados a 0");
      r = await correrT("bas_avanzar", { lista: "hilos", id: hu.id, cuanto: 1 });
      igual([hu.campos.avance, (hu.anotaciones || []).map((a) => a.texto).pop()], [1, "«Huida» · Escapamos avanza: 1 de 4."], "sin decir el campo, avanza el lado a favor (y la nota lo nombra)");
      const pf = pt.agregar("hilos", { nombre: "Pelea", campos: { subtipo: "reloj", forma: "enfrentado", lado_favor: "Ganamos", lado_contra: "Perdemos", avanza: "al_cerrar", largo: "4", largo_contra: "4" } });
      pt.abrirEscena({ expectativa: "y", tipo: "esperada" });
      secuencia([20, 20, 20, 20, 20]);
      r = await correrT("bas_fin_escena", {});
      const gRel = r.botones.find((g) => g.titulo === "¿Avanzó algún reloj?").botones.filter((b) => b.parametros.id === pf.id);
      igual(gRel.map((b) => [b.texto, b.parametros.campo]), [["+1 Pelea: Ganamos", "avance"], ["+1 Pelea: Perdemos", "contra"]], "«preguntar al cerrar» en un enfrentado: un botón por lado");
      const accs = (el) => c.estado.listas.hilos.acciones.filter((a) => a.si === undefined || N.expresiones.evaluar(a.si, { el: { campos: Object.assign({ subtipo: "hilo", forma: "simple", avanza: "al_cerrar" }, el.campos) } })).map((a) => a.texto);
      igual([accs(pf), accs(nuevo)], [["A favor +1", "En contra +1", "A favor −1", "En contra −1"], ["Avanzar +1", "Retroceder −1", "¿Avanza? (tirada)"]], "acciones de la ficha: por lado en un enfrentado, como siempre en uno simple");
      {
        const cf = pt.agregar("hilos", { nombre: "Riña", campos: { subtipo: "conflicto", largo: "2", largo_contra: "3" } });
        igual(accs(cf), ["Ganar +1", "Perder +1", "Ganar −1", "Perder −1", "Continuar conflicto", "Cerrar conflicto"], "acciones de la ficha de un conflicto: ±1 por barra, además de continuar y cerrar");
        const ac = c.estado.listas.hilos.acciones.find((a) => a.texto === "Perder +1");
        r = await correrT(ac.procedimiento, Object.assign({ ficha_lista: "hilos", ficha_id: cf.id, nota: "Me caigo del caballo." }, ac.entrada));
        igual([cf.campos.contra, (cf.anotaciones || []).map((a) => a.texto).pop(), !!ac.con_nota], [1, "«Riña» · Perder avanza: 1 de 3. Me caigo del caballo.", true], "«Perder +1» llena un casillero de Perder y deja la nota con el comentario");
        const ag = c.estado.listas.hilos.acciones.find((a) => a.texto === "Ganar +1");
        await correrT(ag.procedimiento, Object.assign({ ficha_lista: "hilos", ficha_id: cf.id }, ag.entrada));
        r = await correrT(ag.procedimiento, Object.assign({ ficha_lista: "hilos", ficha_id: cf.id }, ag.entrada));
        igual([cf.campos.avance, !!cf.cerrado], [2, true], "«Ganar +1» que llena la barra gana el conflicto (y lo cierra)");
      }
      igual(N.paquetes.combinarDatos([{ formato: 1, id: "y", nombre: "y", version: "1", estado: { listas: { cosas: { campos: { b: { tipo: "barra", max: 3, rotulo_campo: "nada" } } } } } }]).avisos.length, 1, "revisión: rótulo de barra desde un campo que no existe");

      // Marcadores de progreso: largo por defecto según el subtipo, sorteo con filtro y listas viejas que pasan a la nueva.
      {
        const lh = c.estado.listas.hilos;
        const rl = pt.agregar("hilos", { nombre: "Reloj sin largo", campos: { subtipo: "reloj" } });
        const cn = pt.agregar("hilos", { nombre: "Conflicto sin largo", campos: { subtipo: "conflicto" } });
        igual([N.barra(c, "hilos", rl, "avance").max, N.barra(c, "hilos", cn, "avance").max, N.barra(c, "hilos", cn, "contra").max, N.barra(c, "hilos", h2, "avance").max,
          N.paquetes.valorCampo(lh, cn.campos, "lado_favor"), N.paquetes.valorCampo(lh, rl.campos, "lado_favor")],
          [6, 3, 3, 10, "Ganar", ""], "el largo por defecto depende del subtipo (hilo 10, reloj 6, conflicto 3 y 3; `inferir` con `valores`)");
        pt.editar("hilos", rl.id, { cerrado: true }); pt.editar("hilos", cn.id, { cerrado: true });
        igual([lh.texto, lh.mencion, lh.agrupar, lh.campos.subtipo.valores.map((v) => v.id + ":" + v.grupo), lh.campos.subtipo.defecto],
          ["Marcadores de progreso", "!", "subtipo", ["hilo:Hilos", "reloj:Relojes", "conflicto:Conflictos"], "hilo"], "una sola lista con el símbolo !, agrupada por subtipo (Hilo por defecto)");
        if (lh.campos.estado) igual([lh.orden.slice(-3), !!lh.mostrar.estado, !!lh.mostrar.forma], [["estado", "lugar", "involucrados"], true, true],
          "otro paquete suma campos a la lista sin pisar el orden ni las reglas de mostrar del Básico");
        const cz = N.paquetes.combinarDatos([{ formato: 1, id: "z", nombre: "z", version: "1", estado: { listas: { cosas: { texto: "Cosas", campos: { t: { defecto: "a" } } } } },
          textos: { "z.x": ["Salió {x ? x.nombre : 'nada'}."] },
          procedimientos: { p: { pasos: [{ elegir: "cosas", filtro: "el.campos.t == 'b'", texto: "Cosas b", guardar: "x", si_vacia: [] }, { decir: "z.x" }] } } }]);
        const pz = partidaDePrueba(["z"]);
        pz.agregar("cosas", { nombre: "Uno" }); pz.agregar("cosas", { nombre: "Dos", campos: { t: "b" } }); pz.agregar("cosas", { nombre: "Tres", campos: { t: "a" } });
        const salidas = [];
        for (let i = 0; i < 6; i++) { const rz = await new N.Motor(cz, pz, uiFalsa([])).ejecutar("p", {}); if (i === 0) salidas.push(/^Cosas b al azar/.test(textos(rz)[0])); salidas.push(textos(rz).pop()); }
        igual([cz.avisos, salidas], [[], [true, "Salió Dos.", "Salió Dos.", "Salió Dos.", "Salió Dos.", "Salió Dos.", "Salió Dos."]], "elegir con filtro: solo sortea entre los que lo cumplen (con su campo por defecto), con su propio texto");

        const pv = partidaDePrueba(["basico"]);
        pv.datos.listas.relojes = [{ id: "r1", nombre: "Soldados", notas: "", campos: { segmentos: "4", avance: 2, avanza: "tirada" }, cerrado: false }];
        pv.datos.listas.conflictos = [{ id: "c1", nombre: "Duelo", notas: "", campos: { valor: "-1", ganar: "3", perder: "2", mod: "1" }, cerrado: false },
          { id: "c2", nombre: "Viejo", notas: "", campos: { valor: "2", fin: "4" }, cerrado: true }];
        pv.datos.ultimos = { conflictos: "Duelo" };
        pv.datos.diario.push({ id: "d1", tipo: "jugada", texto: "x", botones: [{ clave: "c", botones: [{ parametros: { lista: "'relojes'", id: "r1" } }] }], elegidos: [{ lista: "conflictos", id: "c1", nombre: "Duelo" }] });
        pv.datos.conexiones = [{ id: "k", a: { lista: "relojes", id: "r1" }, b: { lista: "pnjs", id: "p" } }];
        const abs = pv.absorberListas(c);
        const rv = pv.buscar("hilos", "Soldados"), d1 = pv.buscar("hilos", "Duelo"), vj = pv.lista("hilos").find((x) => x.nombre === "Viejo");
        igual([abs.movidos, abs.respaldo, pv.datos.listas.relojes, pv.datos.listas.conflictos, rv.id, rv.campos.subtipo, rv.campos.largo, rv.campos.avance, rv.campos.avanza],
          [3, true, undefined, undefined, "r1", "reloj", "4", 2, "tirada"], "absorbe: los relojes viejos pasan a Marcadores de progreso (mismo id, subtipo reloj, casilleros → largo)");
        igual([d1.campos.subtipo, d1.campos.forma, d1.campos.lado_favor, d1.campos.lado_contra, d1.campos.largo, d1.campos.largo_contra, d1.campos.avance, d1.campos.contra, d1.campos.mod,
          vj.campos.largo, vj.campos.largo_contra, vj.campos.avance, vj.campos.contra, vj.cerrado],
          ["conflicto", "enfrentado", "Ganar", "Perder", "3", "2", "0", "1", "1", "4", "4", "2", "0", true], "absorbe: los conflictos viejos pasan a barras (el número que iba: −1 → Perder 1; el «fin» de antes vale para los dos lados)");
        igual([pv.datos.ultimos.hilos, pv.datos.ultimos.conflictos, pv.datos.diario[0].botones[0].botones[0].parametros.lista, pv.datos.diario[0].elegidos[0].lista, pv.datos.conexiones[0].a.lista, pv.datos.conexiones[0].b.lista],
          ["Duelo", undefined, "'hilos'", "hilos", "hilos", "pnjs"], "absorbe: lo que los nombraba (último mencionado, diario, botones, conexiones) pasa a nombrar la lista nueva");
        const copia = JSON.parse(localStorage.getItem("narrador.respaldo." + pv.datos.id) || "null");
        igual([copia && copia.listas.relojes.length, copia && copia.listas.conflictos.length, pv.absorberListas(c).movidos], [1, 2, 0], "guarda una copia de la partida como estaba, y una segunda vez no hay nada que pasar");
        localStorage.removeItem("narrador.respaldo." + pv.datos.id);
      }

      // «Mejorar resultado»: un grupo plegado al lado de «Pistas» en cada respuesta del oráculo (menos el sí excepcional).
      const plegado = (rr) => rr.botones.find((g) => g.plegado);
      secuencia([70]);   // 50/50: sí
      r = await correrT("bas_pregunta", { probabilidad: "50_50" });
      const gm = plegado(r);
      igual(gm && [gm.titulo, gm.botones.map((b) => [b.texto, b.procedimiento]), gm.explicacion.includes("Este «Sí» pasaría a **«Sí excepcional»**.")],
        ["Mejorar resultado", [["Tirar en Precio", "bas_precio_tirar"]], true], "pregunta al oráculo: «Mejorar resultado» plegado, con su explicación y el botón de Precio");
      secuencia([5]);    // no excepcional
      r = await correrT("bas_pregunta", { probabilidad: "50_50" });
      igual(plegado(r).explicacion.includes("Este «No excepcional» pasaría a **«No»**."), true, "un no excepcional sube a no");
      secuencia([40]);   // no, pero
      r = await correrT("bas_pregunta", { probabilidad: "50_50" });
      igual(plegado(r).explicacion.includes("pasaría a **«Sí, pero»**"), true, "un no, pero sube a sí, pero");
      secuencia([95]);   // sí excepcional: no hay escalón más arriba
      r = await correrT("bas_pregunta", { probabilidad: "50_50" });
      igual(plegado(r), undefined, "un sí excepcional no ofrece mejorarlo");
      pt.datos.opciones.bas_mejorar = false;
      secuencia([70]);
      r = await correrT("bas_pregunta", { probabilidad: "50_50" });
      igual(plegado(r), undefined, "con la opción apagada no aparece");
      delete pt.datos.opciones.bas_mejorar;
      secuencia([3]);
      r = await correrT("bas_precio_tirar", {});
      igual([textos(r).includes("Precio: Perdés tiempo."), textos(r).some((t) => t.startsWith("Tardás más de lo que querías"))], [true, true], "«Tirar en Precio» tira en la tabla Precio y muestra la idea");
      igual(c.tablas.bas_precio.entradas.length, 12, "la tabla Precio tiene 12 entradas");
      const h3 = pt.agregar("hilos", { nombre: "Largo a mano", campos: { largo: "7", avance: 3 } });
      igual(N.barra(c, "hilos", h3, "avance"), { valor: 3, max: 7 }, "un largo escrito a mano (fuera de las opciones) es el máximo de la barra");

      const malo = N.paquetes.combinarDatos([{ formato: 1, id: "x", nombre: "x", version: "1", al_cerrar_escena: ["no_existe"],
        estado: { listas: { cosas: { campos: { b: { tipo: "barra" }, c: { tipo: "barra", max_campo: "nada", al_llenarse: "tampoco" } } } } },
        procedimientos: { p: { pasos: [{ avanzar: "cosas", elemento: "e", campo: "z" }, { para_cada: "nadie", pasos: [] }] } } }]);
      igual(malo.avisos.length, 6, "revisión: barra sin máximo, campo de máximo y al_llenarse inexistentes, avanzar sin barra, lista inexistente, al_cerrar_escena inexistente");
    }

    seccion("Intenciones repetidas entre paquetes: cada botón usa la de su paquete");
    const intPk = (id, extra) => Object.assign({ formato: 1, id, nombre: id, version: "1.0.0",
      procedimientos: { ["p_" + id]: { pasos: [{ decir: "de " + id }] } },
      interprete: { intenciones: [{ id: "pregunta", texto: "Pregunta de " + id, procedimiento: "p_" + id, patrones: ["\\?"] }] } }, extra || {});
    const pa = intPk("a"), pb = intPk("b");
    const pc = { formato: 1, id: "c", nombre: "c", version: "1.0.0", requiere: ["a"], interprete: { intenciones: [] } };
    const ci = N.paquetes.combinarDatos([pa, pb, pc]);   // b gana (está después)
    igual(N.interprete.interpretar("¿Hay luz?", ci, partidaDePrueba([])).intencion, "pregunta", "lo escrito va a la que gana");
    igual(N.interprete.buscar(ci, "pregunta").paquete, "b", "sin paquete: la que gana");
    igual([N.interprete.buscar(ci, "pregunta", "a").id, N.interprete.buscar(ci, "pregunta", "a").procedimiento], ["pregunta@a", "p_a"], "el botón de a usa la de a (queda como «pregunta@a»)");
    igual(N.interprete.buscar(ci, "pregunta", "b").id, "pregunta", "el botón de b usa la de b");
    igual(N.interprete.buscar(ci, "pregunta", "c").id, "pregunta@a", "un paquete que no la tiene usa la del paquete que requiere");
    igual(N.interprete.buscar(N.paquetes.combinarDatos([pa]), "pregunta@b").id, "pregunta", "una tirada guardada de un paquete que ya no está vuelve a la que hay");
    igual([N.interprete.idBase("pregunta@a"), N.interprete.idBase("pregunta")], ["pregunta", "pregunta"], "idBase");
    igual(N.interprete.intenciones(ci).filter((i) => i.id.startsWith("pregunta")).map((i) => i.id + (i.oculta ? " (oculta)" : "")), ["pregunta", "pregunta@a (oculta)"], "la que pierde queda oculta en la lista");
    const pl = intPk("l", { estado: { listas: { cosas: { campos: {}, acciones: [{ texto: "Preguntar", intencion: "pregunta" }] } } } });
    const cl = N.paquetes.combinarDatos([pl, pb]);
    igual([cl.estado.listas.cosas.acciones[0].paquete, pl.estado.listas.cosas.acciones[0].paquete], ["l", undefined], "las acciones de las fichas saben de qué paquete son (sin tocar los datos del paquete)");

    seccion("Básico: afirmaciones, sugerencias de anotar y partidas nuevas");
    const cs = N.paquetes.combinar(["basico"]), ps = partidaDePrueba(["basico"]);
    igual(cs.interprete.intenciones.find((i) => i.id === "pregunta").afirmable, true, "la pregunta de sí/no del Básico se puede tomar como afirmación (frase sin «?» que nombra un lugar con registro)");
    const sugB = (t) => N.interprete.sugerencias(t, cs, ps).map((s) => s.lista + ": " + s.nombre);
    igual([sugB("Ok, estoy en un coliseo, ¿yo soy un peleador?"), sugB("Voy a la taberna del puerto"), sugB("Entramos en la cueva"), sugB("Hablo con el herrero")],
      [["lugares: coliseo"], ["lugares: taberna del puerto"], ["lugares: cueva"], ["pnjs: herrero"]], "solo con el Básico: «estoy en…», «voy a…», «entramos en…» sugieren un lugar y «hablo con…» un PNJ");
    igual(sugB("Vamos a ver qué pasa. Estoy en problemas"), [], "«vamos a ver», «estoy en problemas» → nada");
    const regBas = N.paquetes.disponibles.get("basico");
    regBas.datos.apagado_en_partidas_nuevas = true;
    try {
      const loRequiere = Array.from(N.paquetes.disponibles.values()).some((r) => r.datos.id !== "basico" && r.datos.apagado_en_partidas_nuevas !== true && (r.datos.requiere || []).includes("basico"));
      igual(N.paquetes.ordenPorDefecto().includes("basico"), loRequiere, "un paquete «apagado en partidas nuevas» queda afuera de una partida nueva, salvo que otro de la lista lo requiera");
    } finally { delete regBas.datos.apagado_en_partidas_nuevas; }
    igual(N.paquetes.ordenPorDefecto().includes("basico"), true, "sin la marca, el Básico entra en las partidas nuevas");
  }

  // Paquete libre «Aventuras» (giros de la trama).
  async function pruebasAventurasLibre() {
    seccion("Paquete Aventuras (libre): giros de la trama");
    const ids = ["basico", "pnj", "palabras", "aventuras"];
    const c = N.paquetes.combinar(ids);
    igual(c.avisos, [], "sin avisos (tablas completas, referencias válidas)");
    const def = N.paquetes.disponibles.get("aventuras").datos;
    igual([def.requiere.filter((r) => !["basico", "pnj", "palabras"].includes(r)), def.activar_en_partidas_existentes],
      [[], true], "solo requiere paquetes de la app y se activa solo en las partidas existentes");
    igual(c.interprete.atajos.filter((a) => /^av_/.test(a.intencion)).map((a) => a.texto), ["Giro de la trama (5 giros)", "Giro"], "el menú: Giro de la trama y Giro (sin Personaje nuevo)");
    const tira = (tabla, n) => { secuencia([n]); return m.tirarTabla(tabla, {}).entrada.texto; };
    let p = partidaDePrueba(ids), m = new N.Motor(c, p, uiFalsa([]));
    igual([1, 2, 20].map((n) => tira("av_tipo", n)), ["Meta", "Giro y tono", "Giro y tono"], "Giro: 1 de cada 20 es Meta");
    const metas = c.tablas.av_meta.entradas;
    igual([metas.length, metas.every((x, k) => String(x.rango) === (k * 5 + 1) + "," + (k * 5 + 5)), metas.filter((x) => !(x.datos || {}).elige).map((x) => x.id),
      new Set(metas.map((x) => x.texto)).size, metas.filter((x) => /[¿?]/.test(x.texto) || x.nota).map((x) => x.id)],
      [20, true, [], 20, []], "Meta: 20 resultados de 5 cada uno, cada uno dice qué elige, una sola frase (sin notas ni preguntas)");
    igual([1, 5, 6, 21, 96, 100].map((n) => tira("av_meta", n)),
      ["Alguien que importaba sale de la historia: se va, cae o desaparece.", "Alguien que importaba sale de la historia: se va, cae o desaparece.", "Alguien que había quedado atrás vuelve.",
        "Alguien nuevo entra en la historia.", "La historia cambia de escenario: lo que sigue pasa en otro lugar.", "La historia cambia de escenario: lo que sigue pasa en otro lugar."], "Meta: bordes");

    const giros = c.tablas.pt_giros.entradas, tono = c.tablas.pt_tono.entradas;
    const texto = (r, tipos) => r.lineas.filter((l) => tipos.includes(l.tipo)).map((l) => l.texto);
    p.agregar("pnjs", { nombre: "Brakk" });
    p.agregar("pnjs", { nombre: "Ilvar" });
    p.agregar("hilos", { nombre: "La deuda" });
    p.agregar("hilos", { nombre: "El reloj", campos: { subtipo: "reloj" } });
    p.agregar("hilos", { nombre: "El sello" });
    p.agregar("hilos", { nombre: "La boda" });
    p.datos.opciones.av_cantidad = 3;
    // 1: palabras (giro 3, tono 5). 2: Meta 1 → sale, PNJ 2 de 2. 3: Meta 46 → dos asuntos: hilo 1 de 3, después 2 de 2.
    secuencia([5, 3, 5, 1, 1, 2, 1, 46, 1, 2]);
    let r = await m.ejecutar("av_giro", {});
    igual(texto(r, ["titulo", "narrado"]), [
      "Giro de la trama: 3 giros",
      "1. " + giros[2].texto + " · " + tono[4].texto,
      "2. Meta: Alguien que importaba sale de la historia: se va, cae o desaparece.",
      "Tiene que ver con: Ilvar.",
      "3. Meta: Dos asuntos que parecían distintos resultan ser el mismo.",
      "Tiene que ver con: La deuda y La boda.",
    ], "3 giros: una palabra de Giros y una de Tono; los Meta dicen con qué tienen que ver, de tus listas (los hilos, sin relojes)");
    igual(r.sugerencias.map((s) => s.lista + ": " + s.nombre + " — " + s.notas), ["hilos: " + giros[2].texto + " · " + tono[4].texto + " — Giro: " + giros[2].texto + " · " + tono[4].texto + "."],
      "solo el de palabras se propone como Hilo (los Meta que eligen de tus listas, no)");
    igual(r.lineas.some((l) => /Hilos al azar · d3: 1 → La deuda/.test(l.texto)) && r.lineas.some((l) => /Hilos al azar · d2: 2 → La boda/.test(l.texto)), true, "el segundo hilo no repite el primero");
    delete p.datos.opciones.av_cantidad;
    secuencia([5, 1, 2, 5, 1, 2, 5, 1, 2, 5, 1, 2, 5, 1, 2]);
    igual(texto(await m.ejecutar("av_giro", {}), ["titulo"]), ["Giro de la trama: 5 giros"], "por defecto, 5 giros");

    const g = giros.findIndex((e) => tono.some((t) => t.texto === e.texto));
    if (g >= 0) {
      const t = tono.findIndex((e) => e.texto === giros[g].texto);
      secuencia([5, g + 1, t + 1, t === 0 ? 2 : 1]);
      igual(texto(await m.ejecutar("av_plot_point", {}), ["narrado"]), [giros[g].texto + " · " + tono[t === 0 ? 1 : 0].texto], "Giro suelto (sin número); si Giro y Tono dan la misma palabra, se vuelve a tirar el Tono");
    }

    const meta = async (n, extra) => { secuencia([1, n].concat(extra || [])); return m.ejecutar("av_plot_point", {}); };
    p.lista("pnjs")[0].cerrado = true;
    igual(texto(await meta(6), ["narrado"]), ["Meta: Alguien que había quedado atrás vuelve.", "Tiene que ver con: Brakk."], "«vuelve» elige entre los PNJs tachados");
    p.lista("pnjs")[0].cerrado = false;
    igual(texto(await meta(6, [1]), ["narrado"])[1], "Tiene que ver con: Brakk.", "sin tachados, entre todos");
    igual(texto(await meta(36, [1]), ["narrado"])[1], "Tiene que ver con: Brakk y Ilvar.", "«Dos personas…»: dos PNJs distintos");
    igual(texto(await meta(86, [2, 1]), ["narrado"])[1], "Tiene que ver con: La deuda y Ilvar.", "«Un asunto queda atado a una persona»: un hilo y un PNJ");
    r = await meta(51, [3]);
    igual([texto(r, ["narrado"]), r.sugerencias.map((s) => s.lista + ": " + s.nombre + " — " + s.notas)],
      [["Meta: Un asunto se parte en dos frentes.", "Tiene que ver con: La boda."], ["hilos:  — Se desprende de «La boda» (giro Meta)."]], "«Un asunto se parte» propone anotar el hilo nuevo");
    p.lista("hilos")[0].cerrado = true;
    igual(texto(await meta(81), ["narrado"])[1], "Tiene que ver con: La deuda.", "«…se reabre» elige entre los hilos tachados");
    p.agregar("lugares", { nombre: "La torre" });
    igual(texto(await meta(96), ["narrado"])[1], "Tiene que ver con: La torre.", "«…cambia de escenario»: un lugar de tu lista");

    // Al empezar una aventura (listas vacías): la misma frase, sin «Tiene que ver con», y se propone como Hilo.
    p = partidaDePrueba(ids); m = new N.Motor(c, p, uiFalsa([]));
    const crear = Array.from({ length: 80 }, (_, i) => (i % 7) + 1); // para Crear un PNJ
    r = await meta(31);
    igual([texto(r, ["narrado"]), r.sugerencias.map((s) => s.lista + ": " + s.nombre + " — " + s.notas)],
      [["Meta: La relación de alguien con tu personaje da un vuelco."], ["hilos: La relación de alguien con tu personaje da un vuelco — Giro (Meta): La relación de alguien con tu personaje da un vuelco."]],
      "sin PNJs: la frase sola, propuesta como Hilo");
    r = await meta(56);
    igual(r.sugerencias.map((s) => s.nombre), ["Un asunto se vuelve urgente"], "el nombre del hilo propuesto es lo que va antes de los dos puntos");
    r = await meta(21, crear);
    igual([texto(r, ["narrado"])[0], r.sugerencias.map((s) => s.lista)], ["Meta: Alguien nuevo entra en la historia.", ["pnjs"]], "«Alguien nuevo» tira Crear un PNJ y propone anotarlo (no como hilo)");
    p.agregar("hilos", { nombre: "La deuda" });
    igual(texto(await meta(46), ["narrado"])[1], "Tiene que ver con: La deuda.", "«Dos asuntos…» con un solo hilo: ese");
    // Giro de cero: 1 Meta sin listas, 2 y 3 de palabras, 4 junta dos anteriores (sorteo 2 y 1 → «el 2 y el 3»), 5 parte uno anterior (sorteo 1 → el 2).
    p = partidaDePrueba(ids); m = new N.Motor(c, p, uiFalsa([]));
    p.datos.opciones.av_cantidad = 5;
    secuencia([1, 1, 5, 3, 5, 5, 4, 6, 1, 46, 2, 1, 1, 51, 1]);
    r = await m.ejecutar("av_giro", {});
    igual(texto(r, ["titulo", "narrado"]), [
      "Giro de la trama: 5 giros",
      "1. Meta: Alguien que importaba sale de la historia: se va, cae o desaparece.",
      "2. " + giros[2].texto + " · " + tono[4].texto,
      "3. " + giros[3].texto + " · " + tono[5].texto,
      "4. Meta: Dos asuntos que parecían distintos resultan ser el mismo.",
      "Tiene que ver con: el 2 y el 3 de este giro.",
      "5. Meta: Un asunto se parte en dos frentes.",
      "Tiene que ver con: el 2 de este giro.",
    ], "giro de cero: los Meta de asuntos nombran giros de palabras anteriores del giro (no otros Meta)");
    igual(r.sugerencias.map((s) => s.nombre || s.notas), ["Alguien que importaba sale de la historia", giros[2].texto + " · " + tono[4].texto, giros[3].texto + " · " + tono[5].texto, "Otro frente del giro 2 de esta tirada (giro Meta)."],
      "se proponen como Hilo el Meta sin listas, los de palabras y el frente nuevo");

    seccion("Intérprete con Aventuras");
    const casos = [
      ["Nueva aventura", "av_giro"], ["Giro de la trama", "av_giro"], ["Tirá un giro de la trama", "av_giro"], ["Tirá un giro", "av_plot_point"], ["Otro giro", "av_plot_point"], ["Giro", "av_plot_point"],
      ["Personaje nuevo", "generar_pnj"], ["Un nuevo personaje", "generar_pnj"], ["Genera un PNJ", "generar_pnj"], ["¿Qué tono tiene la aventura?", "elemento"],
    ];
    const variantes = [[ids, "mt_generar_pnj"]];
    if (N.paquetes.disponibles.has("exploracion")) variantes.push([["basico", "pnj", "palabras", "exploracion", "aventuras"], "mt_generar_pnj"]);
    for (const [paqs, crear] of variantes) {
      const cc = N.paquetes.combinar(paqs), pp = partidaDePrueba(paqs);
      igual(casos.map(([t]) => N.interprete.interpretar(t, cc, pp).intencion), casos.map((x) => x[1]), "frases con " + paqs.join(", "));
      igual(cc.interprete.intenciones.find((i) => i.id === "generar_pnj").procedimiento, crear, "«Personaje nuevo» va a Crear un PNJ (" + crear + ")");
    }
  }

  async function pruebasPistas() {
    seccion("Pistas para interpretar");
    {
      const PI = N.pistas;
      igual([PI.parecidas("enfermo", "enfermedad"), PI.parecidas("ayuda", "ayudar"), PI.parecidas("herir", "herida"), PI.parecidas("casa", "casas"),
        PI.parecidas("casa", "cama"), PI.parecidas("robo", "robar"), PI.parecidas("mano", "mana")], [true, true, true, true, false, false, false], "palabras parecidas: misma raíz sí, solo letras sueltas no");
      igual(PI.palabrasDe("El General y la enfermedad de Murk"), ["general", "enfermedad", "murk"], "palabras con contenido: sin relleno ni cortas ni tildes");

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
      const c2 = N.paquetes.combinarDatos([dp]);
      igual(c2.avisos, [], "paquete con guías: sin avisos");
      const p2 = partidaDePrueba(["pistas-prueba"]);
      p2.usarContenido(c2);
      const m2 = new N.Motor(c2, p2, uiFalsa([]));
      secuencia([1]);
      const r2 = await m2.ejecutar("ev", {});
      igual(r2.tiradas.map((t) => [t.tabla, t.id, t.texto]), [["ev", "pide", "Alguien pide ayuda"]], "el motor deja el rastro de lo que salió");

      const murk = p2.agregar("pnjs", { nombre: "General Murk", notas: "Sufre una enfermedad que oculta.", campos: { relacion: "hostil" } });
      p2.agregar("pnjs", { nombre: "Nimbra", notas: "Está enfermo y preso." });
      p2.agregarContexto({ titulo: "Premisa", texto: "Una plaga avanza. @General_Murk la oculta." });
      p2.agregarContexto({ titulo: "Tono", texto: "Fantasía oscura." });
      p2.anotar({ tipo: "jugada", texto: "antes de la escena", lineas: [{ tipo: "narrado", texto: "No cuenta: es de otra escena." }] });
      p2.abrirEscena({ expectativa: "escapo", tipo: "esperada" });
      p2.anotar({ tipo: "nota", texto: "Los guardias de Nimbra nos persiguen." });
      const tachada = p2.anotar({ tipo: "jugada", texto: "tirada tachada", lineas: [{ tipo: "narrado", texto: "No cuenta." }] });
      p2.descartar(tachada.id);
      const t = (tabla, id, texto, palabras) => ({ tabla, tablaNombre: tabla, cruzada: false, palabras: !!palabras, id, texto, nota: "" });
      const e = p2.anotar({ tipo: "jugada", texto: "", interpretacion: "Evento", lineas: [{ tipo: "narrado", texto: "Alguien pide ayuda — General Murk. Palabras: «Descubrir / Enfermedad»." }],
        rastro: { tiradas: [t("ev", "pide", "Alguien pide ayuda"), t("pal", "1", "Descubrir", true), t("pal", "2", "Enfermedad", true)], elegidos: [{ lista: "pnjs", id: murk.id, nombre: "General Murk" }] } });
      const CON_PALABRAS = { palabra: 15 };   // por defecto las palabras no cuentan (0); acá se activan
      igual(PI.armar(p2, c2, e).cruces.length, 0, "por defecto las palabras no se cruzan (peso 0)");
      const d = PI.armar(p2, c2, e, CON_PALABRAS);
      igual(d.involucrados.map((f) => f.nombre), ["General Murk"], "involucrado: el que eligió el sorteo");
      igual(d.involucrados[0].campos.relacion.valor, "Hostil", "la ficha trae el campo con su texto");
      igual(d.salio.palabras, ["Descubrir", "Enfermedad"], "palabras: solo las de las tablas marcadas");
      igual(d.cruces.map((c) => [c.etiqueta, c.hallazgos.map((h) => h.exacta)]), [["Notas de «General Murk»", [true]], ["Notas de «Nimbra»", [false]]], "cruces: «enfermedad» exacta y «enfermo» parecida");
      igual(d.escena.mensajes.map((x) => x.tipo), ["escena", "nota"], "escena: todo lo de esa escena hasta acá (sin lo descartado ni lo de otra escena)");
      igual(d.relacionados.map((x) => x.nombre), ["Nimbra"], "relacionados: lo nombrado en la escena");
      igual(d.contexto.relacionadas.map((x) => x.titulo), ["Premisa"], "Contexto: la nota que nombra al involucrado");
      igual(d.contexto.otras.map((x) => x.titulo), ["Tono"], "Contexto: de las otras, solo el título");
      igual(d.preguntas, ["General Murk es hostil: ¿trampa?", "¿Qué pide General Murk? «Descubrir / Enfermedad»", "¿Qué conecta esto?"], "preguntas guía: la más específica primero, solo las que corresponden");
      const texto = PI.aTexto(d);
      igual([texto.includes("PISTAS PARA INTERPRETAR"), texto.includes("General Murk (PNJs)"), texto.includes("LO MÁS RELEVANTE"), texto.includes("PREGUNTAS GUÍA")], [true, true, true, true], "texto plano para copiar");

      const e2 = p2.anotar({ tipo: "jugada", texto: "¿Hay guardias?", lineas: [{ tipo: "mecanico", texto: "d100: 50" }, { tipo: "narrado", texto: "Sí." }] });
      const d2 = PI.armar(p2, c2, e2);
      igual([d2.sinPalabras, d2.cruces.length, d2.involucrados.length, d2.preguntas], [true, 0, 0, []], "tirada sin palabras: no hay cruces ni preguntas generales");
      igual(PI.nombradosEn(p2, c2, "hablo con @General_Murk y nimbra").map((x) => x.el.nombre), ["General Murk", "Nimbra"], "nombres dentro de un texto (sin distinguir mayúsculas, con guion bajo)");
      {
        const murk = p2.lista("pnjs").find((x) => x.nombre === "General Murk");
        const n1 = p2.anotar({ tipo: "nota", texto: "Le hablo a @General_Murk" });
        const j1 = p2.anotar({ tipo: "jugada", texto: "¿Me ataca?", lineas: [{ tipo: "narrado", texto: "Sí, general murk desenvaina." }] });
        p2.anotar({ tipo: "nota", texto: "Nada que ver con nadie" });
        const jd = p2.anotar({ tipo: "jugada", texto: "¿General Murk huye?" });
        p2.descartar(jd.id);
        const av1 = p2.anotar({ tipo: "nota", texto: "Anotado en PNJs: @@General Murk.", aviso: true });
        const av2 = p2.anotar({ tipo: "nota", texto: "Ya existe en PNJs: @Nimbra (nota sumada).", aviso: true, agregado: "le teme a General Murk" });
        const av3 = p2.anotar({ tipo: "nota", texto: "Anotado en PNJs: @General Murk." });
        const ap = PI.apariciones(p2, c2, "pnjs", murk.id).map((x) => x.id);
        igual([ap.includes(n1.id), ap.includes(j1.id), ap.includes(jd.id), ap[ap.length - 1]], [true, true, false, av2.id], "apariciones: notas y tiradas (también en la respuesta, sin marca), sin descartadas, de la más vieja a la más nueva");
        igual([ap.includes(av1.id), ap.includes(av2.id), ap.includes(av3.id)], [false, true, false], "apariciones: de los avisos del sistema solo cuenta lo que escribió el jugador (también en avisos viejos, sin la marca)");
        igual(PI.apariciones(p2, c2, "pnjs", "no-existe"), [], "apariciones de un elemento que no existe: ninguna");
        // Una nota sumada a la ficha de otro (ej. desde un evento) que lo nombra: no está en el diario, pero cuenta.
        const nim = p2.lista("pnjs").find((x) => x.nombre === "Nimbra");
        const ev = p2.anotar({ tipo: "jugada", texto: "Evento", lineas: [{ tipo: "narrado", texto: "Un personaje es puesto a prueba." }] });
        const aNim = p2.anotarEn("pnjs", nim.id, { texto: "Nos atacan; era una preocupación de @General_Murk", diario: ev.id });
        p2.anotarEn("pnjs", nim.id, { texto: "No nombra a nadie", diario: ev.id });
        p2.anotarEn("pnjs", murk.id, { texto: "Su propia nota: General Murk", diario: ev.id });
        const otras = PI.anotacionesQueNombran(p2, c2, "pnjs", murk.id);
        igual(otras.map((o) => [o.el.nombre, o.a.id]), [["Nimbra", aNim.id]], "anotacionesQueNombran: lo sumado a otra ficha que lo nombra (no las suyas ni las que no lo nombran)");
        igual(PI.anotacionesQueNombran(p2, c2, "pnjs", "no-existe"), [], "anotacionesQueNombran de un elemento que no existe: ninguna");
        igual([PI.loMarca(p2, c2, "Le hablo a @General_Murk", "pnjs", murk.id), PI.loMarca(p2, c2, "Sí, general murk desenvaina.", "pnjs", murk.id),
          PI.loMarca(p2, c2, "@Nimbra se va", "pnjs", murk.id), PI.loMarca(p2, c2, "", "pnjs", murk.id)], [true, false, false, false],
          "loMarca: solo cuenta el nombre con su símbolo (para separar «Sobre…» de «Lo nombran» en la ficha)");
      }

      // Qué pesa más
      igual(d.relevantes.map((x) => x.nombre), ["General Murk", "Nimbra", "Premisa"], "lo más relevante: el involucrado, lo nombrado en la escena y la nota que lo nombra, de más a menos");
      igual(d.relevantes[0].motivos, ["involucrado principal", "coincide con «Enfermedad»"], "motivos del puntaje");
      igual(PI.armar(p2, c2, e, { palabra: 15, cantidad: 1 }).relevantes.map((x) => x.nombre), ["General Murk"], "se puede ajustar cuántos se muestran");
      igual(PI.armar(p2, c2, e, { palabra: 15, escena: 100 }).relevantes.map((x) => x.nombre)[1], "Nimbra", "los pesos ajustados cambian el puntaje (nombrado en la escena sube)");
      p2.agregarContexto({ titulo: "Historia", texto: "El invierno fue duro y las cosechas se perdieron en todas las aldeas del valle, y nadie recordaba un año peor que aquel. El invierno fue duro y las cosechas se perdieron en todas las aldeas del valle, y nadie recordaba un año peor que aquel. General Murk comandó el ejército del norte. El invierno fue duro y las cosechas se perdieron en todas las aldeas del valle, y nadie recordaba un año peor que aquel." });
      igual(PI.armar(p2, c2, e, CON_PALABRAS).contexto.relacionadas.find((n) => n.titulo === "Historia").fragmento, "General Murk comandó el ejército del norte.", "Contexto: de una nota larga solo las frases que nombran al involucrado");

      // Tirada anterior a las pistas (sin rastro): se lee de las líneas
      const vieja = p2.anotar({ tipo: "jugada", texto: "", interpretacion: "Evento", lineas: [
        { tipo: "mecanico", texto: "ev · d2: 1 → Alguien pide ayuda" }, { tipo: "mecanico", texto: "pal · d2: 1 → Descubrir" }, { tipo: "mecanico", texto: "pal · d2: 2 → Enfermedad" },
        { tipo: "narrado", texto: "Alguien pide ayuda — General Murk. Palabras: «Descubrir / Enfermedad»." }] });
      const dv = PI.armar(p2, c2, vieja, CON_PALABRAS);
      igual([dv.salio.reconstruido, dv.salio.palabras, dv.cruces.length > 0, dv.preguntas[0]], [true, ["Descubrir", "Enfermedad"], true, "General Murk es hostil: ¿trampa?"], "tirada vieja: se reconstruye qué salió y las pistas funcionan igual");

      // Ganchos: lo relevante cruzado con las palabras, con plantillas del paquete
      igual(PI.armar(p2, c2, e).ganchos.map((g) => g.texto), ["P General Murk Descubrir", "E Nimbra Enfermedad General Murk"], "ganchos: un dato relevante por gancho, con las palabras en rotación");
      igual([PI.armar(p2, c2, e, { ganchos: 1 }).ganchos.length, PI.armar(p2, c2, e, { ganchos: 0 }).ganchos.length], [1, 0], "ganchos: la cantidad se ajusta (0 = ninguno)");
      N.conexiones.guardar(p2, { a: { lista: "pnjs", id: murk.id }, b: { lista: "pnjs", id: p2.buscar("pnjs", "Nimbra").id }, fuerza: 3, tipo: "enemigo" });
      igual(PI.armar(p2, c2, e).ganchos.map((g) => g.texto)[1], "X Nimbra enemigo General Murk 3 Enfermedad", "ganchos: la plantilla se elige según la conexión (tipo e intensidad)");
      igual(PI.armar(p2, c2, e2).ganchos, [], "ganchos: sin palabras para interpretar no hay ganchos");
    }
  }

  // Las preferencias del navegador (Opciones) se guardan de a una: qué se acepta y cómo queda.
  function pruebasPreferencias() {
    seccion("Preferencias del navegador");
    const D = N.consulta.DEFECTO, cambiar = N.preferencias.cambiar;
    const base = { confirmar: false, marcaNota: "//", favoritos: ["a"], pistas: { escena: 5 }, ia: { activa: false, modelo: "otro" } };
    const antes = JSON.stringify(base);
    const queda = (campo, valor) => { const r = cambiar(base, campo, valor); return [r.valor, r.prefs]; };
    const mas = (cambio) => Object.assign({}, base, cambio);

    igual(queda("iaActiva", true), [true, mas({ ia: { activa: true, modelo: "otro" } })], "prender la IA cambia solo eso: el modelo y las demás preferencias quedan");
    igual(cambiar({}, "iaActiva", true).prefs, { ia: { activa: true } }, "también si nunca se había guardado nada de la IA");
    igual(queda("confirmar", true), [true, mas({ confirmar: true })], "confirmar antes de tirar");
    igual([queda("marcaNota", " ** ")[0], queda("marcaNota", "")[1].marcaNota], ["**", ""], "marca de nota: sin espacios alrededor; vacía, no hay marca");
    igual(queda("pp-principal", "50"), ["50", mas({ pistas: { escena: 5, principal: 50 } })], "un peso se guarda como número, junto a los otros");
    igual(queda("pp-escena", ""), ["", mas({ pistas: {} })], "un peso vacío vuelve al de siempre");
    igual([queda("pp-palabra", "0")[1].pistas.palabra, queda("pp-decaimiento", "0.83")[1].pistas.decaimiento, queda("pp-decaimiento", "1")[1].pistas.decaimiento], [0, 0.83, 1], "valen el 0 y, en lo que se conserva por mensaje, los decimales hasta 1");
    igual(queda("iaDireccion", " http://127.0.0.1:1234/ "), ["http://127.0.0.1:1234", mas({ ia: { activa: false, modelo: "otro", direccion: "http://127.0.0.1:1234" } })], "dirección: sin espacios ni barra al final");
    igual([queda("iaDireccion", "")[0], queda("iaModelo", " ")], [D.direccion, [D.modelo, mas({ ia: { activa: false } })]], "dirección y modelo vacíos vuelven a los de siempre");

    const mal = [["marcaNota", "#"], ["pp-principal", "-1"], ["pp-principal", "1.5"], ["pp-principal", "abc"], ["pp-cantidad", "0"], ["pp-decaimiento", "1.1"], ["iaDireccion", "localhost:1234"], ["iaDireccion", "ftp://localhost"], ["iaDireccion", "http://"]];
    igual(mal.map(([campo, valor]) => { const r = cambiar(base, campo, valor); return !!r.error && !("prefs" in r); }), mal.map(() => true), "un valor que no sirve da el motivo y no cambia nada: " + mal.map((x) => x[1]).join(", "));
    igual([cambiar(base, "pp-escena", "", true).error, cambiar(base, "pp-cantidad", "0").error, cambiar(base, "pp-decaimiento", "2").error], ["Eso no es un número.", "Tiene que ser 1 o más.", "Tiene que estar entre 0 y 1."], "letras en un número no se toman como vacío, y el motivo dice qué se espera");
    igual(JSON.stringify(base), antes, "las preferencias que se le pasan no se tocan: guardar es cosa de la app");
  }

  // Las notas de Contexto que se le mandan siempre a la IA, nombren o no a alguien.
  function pruebasNotasGenerales(c) {
    const CO = N.consulta;
    const nueva = () => { const p = partidaDePrueba(["ia-prueba"]); p.usarContenido(c); return p; };
    const tirar = (p) => p.anotar({ tipo: "jugada", texto: "¿Qué pasa?", lineas: [{ tipo: "narrado", texto: "Uno" }],
      rastro: { tiradas: [{ tabla: "giro", tablaNombre: "Giro", palabras: true, id: "", texto: "Uno", nota: "" }], elegidos: [] } });
    const contexto = (p, e) => CO.datos(p, c, e).contexto;

    // Una sola nota, que no nombra a nadie (el caso que falló)
    let p = nueva();
    const situacion = p.agregarContexto({ titulo: "Situación", texto: "Una aldea de pescadores.\n\nTono: tranquilo." });
    let e = tirar(p);
    const pistas = () => JSON.stringify(N.pistas.armar(p, c, e));
    igual(contexto(p, e), "Nota «Situación»: Una aldea de pescadores.\nTono: tranquilo.", "una sola nota, que no nombra a nadie y sin marcar: va entera");
    igual([N.pistas.armar(p, c, e).relevantes, N.pistas.armar(p, c, e).contexto.otras.map((n) => n.titulo)], [[], ["Situación"]], "las Pistas siguen mostrando solo el título de esa nota");

    // Sin marcar: la primera que se escribió
    const segunda = p.agregarContexto({ titulo: "", texto: "" });
    p.anotarEnContexto(segunda.id, { texto: "Hay una feria." });
    situacion.creada = "2026-01-02T00:00:00.000Z"; segunda.creada = "2026-01-03T00:00:00.000Z";
    p.moverContexto(segunda.id, -1);
    igual([p.notasContexto()[0] === segunda, contexto(p, e).startsWith("Nota «Situación»"), contexto(p, e).includes("feria")], [true, true, false], "sin marcar: va solo la primera que se escribió, aunque se reordene la lista");
    const vieja = p.agregarContexto({ titulo: "Vacía", texto: " " });
    vieja.creada = "2026-01-01T00:00:00.000Z";
    igual(contexto(p, e).startsWith("Nota «Situación»"), true, "una nota vacía no cuenta como la primera");

    // Marcadas
    const antes = pistas(), sinMarcar = JSON.stringify(situacion);
    p.editarContexto(segunda.id, { siempre: true });
    igual(contexto(p, e), "Nota: Hay una feria.", "con una marcada, va esa y no la primera; lo sumado desde el diario también cuenta, y sin título no se inventa uno");
    p.editarContexto(situacion.id, { siempre: true });
    igual(contexto(p, e), "Nota: Hay una feria.\nNota «Situación»: Una aldea de pescadores.\nTono: tranquilo.", "varias marcadas: van todas, en el orden de la lista");
    igual(pistas(), antes, "marcar una nota no cambia las Pistas");
    igual(N.Partida.desdeJson(p.exportar()).notasContexto().map((n) => !!n.siempre), [true, true, false], "exportar e importar: la marca se conserva");
    p.editarContexto(situacion.id, { texto: situacion.texto });
    igual(situacion.siempre, true, "guardar la nota sin decir nada de la marca no la saca");
    p.editarContexto(situacion.id, { siempre: false });
    igual(["siempre" in situacion, Object.keys(situacion).join() === Object.keys(JSON.parse(sinMarcar)).join()], [false, true], "desmarcar: el dato se va de la nota");

    // El límite
    p.agregar("pnjs", { nombre: "Nimbra", notas: "Espía de la reina." });
    p.editarContexto(segunda.id, { texto: "Nimbra anda por acá. " + "Llueve sin parar. ".repeat(60) });
    e = p.anotar({ tipo: "jugada", texto: "¿Qué quiere @Nimbra?", lineas: [{ tipo: "narrado", texto: "Uno" }] });
    let x = contexto(p, e);
    igual([x.length > 1000, x.indexOf("Hay una feria.") < x.indexOf("Nimbra (PNJs)"), x.split("Nimbra anda por acá").length], [true, true, 2], "marcada y larga: va entera, antes de la ficha, y no se repite lo que muestran las Pistas");
    p.editarContexto(segunda.id, { texto: "Llueve sin parar. ".repeat(400) });
    x = contexto(p, e);
    igual([x.length <= CO.LIMITES.contexto, x.startsWith("Nota: Llueve"), x.endsWith("…")], [true, true, true], "una nota más larga que el límite se corta ahí");

    // Las de escena
    p = nueva();
    p.abrirEscena({ expectativa: "Llegamos al puerto", tipo: "esperada" });
    p.anotar({ tipo: "nota", texto: "Nadie nos recibe.", deEscena: true });
    const deEscena = p.notaDeEscena(1, true);
    p.abrirEscena({ expectativa: "", tipo: "esperada" });
    e = tirar(p);
    igual(contexto(p, e), "", "sin marcar, una nota de escena no va");
    p.editarContexto(deEscena.id, { siempre: true });
    igual(contexto(p, e), "Nota «Escena 1»: Llegamos al puerto\nNadie nos recibe.", "marcada, va con su premisa y sus notas");
  }

  // Lo que el jugador escribe con «Interpretación» debajo de una tirada (sin IA): se guarda en la entrada, en `significado`.
  // La consulta a la IA, siempre con una función falsa en lugar de js/interpretacion.js.
  async function pruebasConsulta() {
    seccion("Interpretar con IA (con una función falsa)");
    const verdadera = N.interpretacion;
    try { await pruebasConsultaFalsa(); }
    finally { if (verdadera === undefined) delete N.interpretacion; else N.interpretacion = verdadera; }
  }
  async function pruebasConsultaFalsa() {
    const CO = N.consulta;
    const simple = (nombre, mas) => Object.assign({ nombre, tipo: "simple", dado: "d2", lista: ["Uno", "Dos"] }, mas);
    const c = N.paquetes.combinarDatos([{
      formato: 1, id: "ia-prueba", nombre: "IA", version: "0",
      estado: { listas: { pnjs: { texto: "PNJs", mencion: "@", campos: { oficio: { texto: "Oficio", tipo: "texto" } } }, lugares: { texto: "Lugares", mencion: "#" } } },
      tablas: {
        quien: simple("Quién es", { palabras: true, tipo_interpretacion: "persona" }), giro: simple("Giro", { palabras: true, tipo_interpretacion: "gancho" }),
        pal: simple("Palabras", { palabras: true }), idea: simple("Idea"), medida: simple("Medida", { respuesta: true }), raro: simple("Raro", { palabras: true, tipo_interpretacion: "cosa" }),
      },
    }]);
    igual([c.avisos.length, c.avisos[0].includes("'cosa' no existe (persona, gancho, lugar, objeto, conversacion)"), "tipo_interpretacion" in c.tablas.raro, c.tablas.quien.tipo_interpretacion], [1, true, false, "persona"], "tipo de una tabla: uno que no existe da un aviso y no se usa");

    const p = partidaDePrueba(["ia-prueba"]);
    p.usarContenido(c);
    const murk = p.agregar("pnjs", { nombre: "General Murk", notas: "Manda la guardia.", campos: { oficio: "Soldado" } });
    const nimbra = p.agregar("pnjs", { nombre: "Nimbra", notas: "Espía de la reina." });
    p.agregar("lugares", { nombre: "Faro viejo" });
    N.conexiones.guardar(p, { a: { lista: "pnjs", id: murk.id }, b: { lista: "pnjs", id: nimbra.id }, fuerza: 4, tipo: "enemigo", nota: "" });
    p.agregarContexto({ titulo: "La traición", texto: "@General_Murk vendió el puerto." });
    const jugada = (texto, resultado, tiradas, mas) => p.anotar(Object.assign({ tipo: "jugada", texto, lineas: [{ tipo: "narrado", texto: resultado }],
      rastro: { tiradas: tiradas.map(([tabla, sale]) => ({ tabla, tablaNombre: tabla, cruzada: tabla === "oraculo", palabras: !!(c.tablas[tabla] || {}).palabras, id: "", texto: sale, nota: "" })), elegidos: [] } }, mas));
    const datos = (e) => CO.datos(p, c, e);

    // Qué se manda
    p.abrirEscena({ expectativa: "otra cosa", tipo: "esperada" });
    p.anotar({ tipo: "nota", texto: "Esto fue antes." });
    p.abrirEscena({ expectativa: "escapo con @Nimbra", tipo: "esperada" });
    jugada("¿Nos siguen?", "Sí, y…", [["oraculo", "Sí, y…"]], { significado: "Nos sigue la guardia\nde @General_Murk." });
    p.descartar(jugada("¿Llueve?", "No.", [["oraculo", "No"]]).id);
    p.anotar({ tipo: "nota", texto: "Nos metemos en el #Faro_viejo" });
    const e = jugada("¿Quién es @General_Murk?", "Uno / Dos", [["quien", "Uno"], ["quien", "Dos"]], { significado: "Esto ya lo escribí yo." });
    p.anotar({ tipo: "nota", texto: "Esto fue después." });
    const antes = JSON.stringify(p.datos), d = datos(e);
    igual([Object.keys(d), d.tipo, d.idioma, d.pregunta, d.palabras], [["tipo", "idioma", "contexto", "hechos", "pregunta", "palabras"], "persona", "es", "¿Quién es General Murk?", ["Uno", "Dos"]], "datos: tipo, idioma, contexto, hechos, pregunta y palabras (sin símbolos de mención)");
    const deAntesIdioma = N.idioma.actual;
    try { igual(["es", "en"].map((i) => { N.idioma.actual = i; return [CO.datos(p, Object.assign({}, c, { idioma: "en" }), e).idioma, datos(e).idioma]; }), [["en", "es"], ["en", "es"]], "idioma: el de la partida, sea cual sea el de la interfaz"); }
    finally { N.idioma.actual = deAntesIdioma; }
    igual(d.hechos, ["Escena 2 (esperada): escapo con Nimbra", "¿Nos siguen? → Sí, y… → Nos sigue la guardia de General Murk.", "Nos metemos en el Faro viejo"],
      "hechos: lo de esta escena hasta la tirada, en orden y con las interpretaciones; sin lo descartado, lo de otra escena ni lo de después");
    const lineas = d.contexto.split("\n");
    igual(lineas.slice(0, 2), ["Nota «La traición»: General Murk vendió el puerto.", "General Murk (PNJs). Oficio: Soldado. Notas: Manda la guardia. Conexiones: Nimbra (enemigo)."], "contexto: primero, la nota general; después, el involucrado principal con su ficha");
    igual([lineas.filter((x) => x.includes("La traición")).length === 1, lineas.some((x) => x === "Nimbra (PNJs). Espía de la reina."), d.contexto.includes("Resultado completo")], [true, true, false],
      "contexto: después, lo demás que ordenan las Pistas, sin repetir la nota general; el resultado no se repite si son solo las palabras");
    igual([JSON.stringify(d).includes("ya lo escribí"), JSON.stringify(p.datos) === antes], [false, true], "datos: no manda lo que ya se escribió en esa misma tirada, y armarlos no toca la partida");

    const o = datos(jugada("¿Es una trampa?", "Sí, pero…", [["oraculo", "Sí, pero…"]]));
    igual(["tipo" in o, o.palabras], [false, ["Sí, pero…"]], "sin tipo, no se manda; si la tirada no da palabras, va el resultado");
    const m = datos(jugada("Sala", "Chica. Hay: Uno.", [["medida", "Chica"], ["pal", "Uno"]]));
    igual([m.palabras, m.contexto.split("\n")[1] === "Resultado completo: Chica. Hay: Uno.", datos(jugada("", "Uno", [["idea", "Uno"]], { interpretacion: "Idea suelta" })).pregunta], [["Uno"], true, "Idea suelta"],
      "un resultado que dice más que las palabras va entero, después de la nota general; sin pregunta escrita, va la etiqueta");
    igual([datos(jugada("a", "b", [["giro", "Uno"], ["pal", "Dos"]])).tipo, datos(jugada("a", "b", [["giro", "Uno"], ["quien", "Dos"]])).tipo], ["gancho", undefined], "tipo: el que declaran las tablas de la tirada; si declaran dos distintos, ninguno");

    // Los límites
    for (let i = 1; i <= 40; i++) p.anotar({ tipo: "nota", texto: "Hecho " + i + ": " + "pasa algo ".repeat(30) });
    p.editar("pnjs", murk.id, { notas: "Manda la guardia. ".repeat(100) });
    for (let i = 1; i <= 60; i++) p.agregar("pnjs", { nombre: "Vecino del puerto número " + i });
    const l = datos(jugada("¿Qué quiere @General_Murk?", "Uno. " + "Y algo más. ".repeat(100), [["quien", "Uno"]]));
    const suma = l.hechos.join("").length;
    igual([suma <= CO.LIMITES.hechos, suma > CO.LIMITES.hechos - 500, l.hechos[0].startsWith("Escena 2"), l.hechos[l.hechos.length - 1].startsWith("Hecho 40:")], [true, true, true, true], "límite de hechos: quedan el comienzo de la escena y lo más reciente");
    igual([l.contexto.length <= CO.LIMITES.contexto, l.contexto.indexOf("General Murk (PNJs)") > 0, l.contexto.split("\n")[1].length <= CO.LIMITES.resultado + 20], [true, true, true], "límite de contexto: un resultado muy largo no tapa la ficha del involucrado");

    pruebasNotasGenerales(c);

    // El pedido
    const pedidos = [];
    delete N.interpretacion;
    const sin = CO.hay();
    N.interpretacion = { interpretar: (datosPedidos, opciones) => new Promise((ok, falla) => pedidos.push({ datos: datosPedidos, opciones, ok, falla })) };
    igual([sin, CO.hay()], [false, true], "sin js/interpretacion.js no hay consulta");
    igual([CO.DEFECTO.activa, CO.DEFECTO.direccion, CO.DEFECTO.modelo], [false, "http://localhost:1234", "google/gemma-4-12b"], "viene apagada");
    let cambios = 0;
    const q = CO.crear(() => cambios++), op = { activa: true, direccion: "http://localhost:1234", modelo: "prueba" };
    const libre = { esperando: false, propuesta: "", error: "" };
    const guardada = JSON.stringify(p.datos);
    let pide = q.pedir(e.id, d, op);
    const cortado = (i) => pedidos[i].opciones.senal.aborted;
    igual([q.de(e.id).esperando, q.de("otra"), Object.keys(pedidos[0].opciones), pedidos[0].opciones.direccion, pedidos[0].opciones.modelo, pedidos[0].datos === d, cambios],
      [true, libre, ["direccion", "modelo", "senal"], "http://localhost:1234", "prueba", true, 1], "pedir: espera (solo en esa entrada) y manda los datos, la dirección, el modelo y la señal");
    igual([pedidos[0].opciones.senal instanceof AbortSignal, cortado(0)], [true, false], "la señal sirve para `fetch`, y mientras se espera no corta nada");
    pedidos[0].ok("  Murk es su padre.  "); await pide;
    igual(q.de(e.id), { esperando: false, propuesta: "Murk es su padre.", error: "" }, "la respuesta queda como propuesta");
    igual([JSON.stringify(p.datos) === guardada, p.exportar().includes("Murk es su padre"), N.pistas.aTexto(N.pistas.armar(p, c, e)).includes("Murk es su padre")], [true, false, false], "una propuesta sin elegir no está en la partida, ni al exportar, ni en las Pistas");
    pide = q.pedir(e.id, d, op); pedidos[1].falla(new Error("El servidor está apagado.")); await pide;
    igual(q.de(e.id), { esperando: false, propuesta: "Murk es su padre.", error: "El servidor está apagado." }, "si «Otra» falla: se ve el mensaje del error y queda la propuesta anterior");
    pide = q.pedir(e.id, d, op); q.cancelar(); pedidos[2].ok("Tarde"); await pide;
    igual(q.de(e.id), { esperando: false, propuesta: "Murk es su padre.", error: "" }, "cancelar: lo que llega después se ignora");
    // Como `fetch`: al cortar, falla
    const comoFetch = { interpretar: (x, o) => new Promise((ok, falla) => o.senal.addEventListener("abort", () => falla(new DOMException("Se cortó", "AbortError")))) };
    const deAntes = N.interpretacion;
    N.interpretacion = comoFetch;
    pide = q.pedir(e.id, d, op); q.cancelar(); cambios = 0; await pide;
    igual([q.de(e.id), cambios], [{ esperando: false, propuesta: "Murk es su padre.", error: "" }, 0], "cancelar: el error que provoca el corte no se muestra ni vuelve a dibujar nada");
    N.interpretacion = deAntes;
    igual([cortado(0), cortado(1), cortado(2)], [false, false, true], "cancelar corta el pedido en curso; los que ya habían terminado, no");
    p.guardarSignificado(e.id, q.tomar(e.id));
    igual([e.significado, q.de(e.id), N.pistas.aTexto(N.pistas.armar(p, c, e)).includes("Murk es su padre")], ["Murk es su padre.", libre, true], "usar: se guarda como la interpretación del jugador, y recién ahí la leen las Pistas");
    p.guardarSignificado(e.id, "Murk es su tío.");
    igual(e.significado, "Murk es su tío.", "usada, se edita como cualquier otra");
    pide = q.pedir(e.id, d, op); pedidos[3].ok("Otra más"); await pide; q.descartar();
    igual([q.de(e.id), e.significado], [libre, "Murk es su tío."], "descartar: la propuesta se va y lo guardado no cambia");
    pide = q.pedir(e.id, d, op); const pide2 = q.pedir("otra", d, op); pedidos[4].ok("De la primera"); pedidos[5].ok("De la segunda"); await pide; await pide2;
    igual([q.de(e.id), q.de("otra").propuesta, cortado(4), cortado(5)], [libre, "De la segunda", true, false], "un pedido en otra entrada corta el anterior, sin mezclar las respuestas");
    q.descartar();
    pide = q.pedir(e.id, d, op); q.descartar(); pedidos[6].falla(new Error("Tarde")); await pide;
    igual([cortado(6), q.de(e.id)], [true, libre], "cerrar el cuadro mientras se espera también corta el pedido, y un error tardío no se muestra");
    pide = q.pedir(e.id, d, op); pedidos[7].ok("   "); await pide;
    N.interpretacion = { interpretar: () => { throw new Error("Falta el modelo."); } };
    const vacia = q.de(e.id);
    await q.pedir(e.id, d, op);
    igual([vacia.propuesta, !!vacia.error, q.de(e.id).error], ["", true, "Falta el modelo."], "una respuesta vacía es un error; uno que salta al llamar también se muestra");

    // Las tablas de la app
    if (!["pnj", "palabras"].every((id) => N.paquetes.disponibles.has(id))) { saltar("Tipos de las tablas de la app: faltan paquetes"); return; }
    const esperados = ["pn_apariencia:persona", "pn_identidad:persona", "pn_motivaciones:persona", "pn_personalidad:persona", "pn_planteo:conversacion", "pn_tema:conversacion",
      "pt_ciudades:lugar", "pt_giros:gancho", "pt_lugares:lugar", "pt_mazmorras:lugar", "pt_objetos:objeto", "pt_poderes:objeto", "pt_trampas:objeto"];
    for (const sufijo of ["", "-en"]) {
      const ids = ["basico", "palabras", "pnj"].map((x) => x + sufijo);
      if (!ids.every((id) => N.paquetes.disponibles.has(id))) { saltar("Tipos de las tablas de la app: faltan los paquetes en inglés"); continue; }
      const cp = N.paquetes.combinar(ids), pp = partidaDePrueba(ids);
      pp.usarContenido(cp);
      igual(Object.values(cp.tablas).filter((t) => t.tipo_interpretacion).map((t) => t.id + ":" + t.tipo_interpretacion).sort(), esperados, "tipos de las tablas de la app («" + cp.idioma + "»)");
      const r = await new N.Motor(cp, pp, uiFalsa([])).ejecutar("pn_conversacion", { pnj: "Ana" });
      const x = CO.datos(pp, cp, pp.anotar({ tipo: "jugada", texto: "", lineas: r.lineas, rastro: { tiradas: r.tiradas, elegidos: r.elegidos } }));
      igual([x.tipo, x.idioma], ["conversacion", cp.idioma], "una conversación de verdad manda su tipo y su idioma («" + cp.idioma + "»)");
    }
  }

  async function pruebasInterpretacion() {
    seccion("Interpretación escrita por el jugador");
    const PI = N.pistas;
    const c = N.paquetes.combinarDatos([{
      formato: 1, id: "interp-prueba", nombre: "Interpretación", version: "0",
      estado: { listas: { pnjs: { texto: "PNJs", mencion: "@" } } },
      tablas: {
        pal: { nombre: "Palabras", tipo: "simple", dado: "d2", palabras: true, lista: ["Traición", "Puente"] },
        idea: { nombre: "Idea", tipo: "simple", dado: "d2", lista: ["Algo cambia", "Alguien duda"] },
        medida: { nombre: "Medida", tipo: "simple", dado: "d2", respuesta: true, lista: ["Chica", "Grande"] },
      },
    }]);
    igual(c.avisos, [], "una tabla con `respuesta: true` no da avisos");
    const p = partidaDePrueba(["interp-prueba"]);
    p.usarContenido(c);
    const murk = p.agregar("pnjs", { nombre: "General Murk" }), nimbra = p.agregar("pnjs", { nombre: "Nimbra" });
    p.abrirEscena({ expectativa: "escapo", tipo: "esperada" });
    const t = (tabla, texto, palabras) => ({ tabla, tablaNombre: tabla, cruzada: false, palabras: !!palabras, id: "", texto, nota: "" });
    const e = p.anotar({ tipo: "jugada", texto: "¿Quién nos vendió?", interpretacion: "Acción + Tema", lineas: [{ tipo: "narrado", texto: "Traición / Puente" }],
      rastro: { tiradas: [t("pal", "Traición", true), t("pal", "Puente", true)], elegidos: [] } });
    const nota = p.anotar({ tipo: "nota", texto: "Una nota" });

    // Guardar, editar y borrar
    const aparte = () => JSON.stringify([p.datos.listas, p.datos.contexto, p.datos.diario.length]);
    const antes = aparte(), sinNada = JSON.stringify(e);
    igual([p.guardarSignificado(e.id, "   "), p.guardarSignificado(nota.id, "No va"), p.guardarSignificado("no-existe", "No va"), JSON.stringify(e) === sinNada, nota.significado], [null, null, null, true, undefined],
      "guardar: un texto vacío, una nota o una entrada que no existe no guardan nada");
    let avisos = 0;
    p.alCambiar = () => avisos++;
    p.guardarSignificado(e.id, "  Nimbra nos vendió\nen el puente.  ");
    igual([e.significado, e.interpretacion, avisos], ["Nimbra nos vendió\nen el puente.", "Acción + Tema", 1], "guardar: queda en la entrada (sin espacios de más); la etiqueta de la tirada no cambia");
    p.guardarSignificado(e.id, "Nimbra avisó a la guardia.");
    igual(e.significado, "Nimbra avisó a la guardia.", "editar: reemplaza el texto");
    p.guardarSignificado(e.id, " ");
    p.guardarSignificado(e.id, "Nimbra avisó a la guardia.");
    igual([e.significado, avisos], ["Nimbra avisó a la guardia.", 2], "editar: vacío no lo borra, y sin cambios no vuelve a guardar");
    igual(aparte(), antes, "no se copia a ninguna ficha ni nota, ni suma entradas al diario");

    // Exportar e importar
    const copia = N.Partida.desdeJson(p.exportar());
    igual([copia.entradaDiario(e.id).significado, JSON.stringify(copia.datos) === JSON.stringify(p.datos)], ["Nimbra avisó a la guardia.", true], "exportar e importar: se conserva");
    p.alCambiar = null;

    // Pistas de una tirada posterior
    const e2 = p.anotar({ tipo: "jugada", texto: "¿Nos siguen?", lineas: [{ tipo: "narrado", texto: "Sí." }] });
    const lee = () => { const d = PI.armar(p, c, e2); return { d, texto: PI.aTexto(d), nombrados: d.escena.nombrados.map((x) => x.nombre) }; };
    let l = lee();
    igual(l.texto.includes("· ¿Quién nos vendió? → Traición / Puente → Nimbra avisó a la guardia."), true, "Pistas: en la escena se lee pregunta → resultado → interpretación");
    igual([l.nombrados, l.d.relevantes.map((x) => x.nombre)], [["Nimbra"], ["Nimbra"]], "Pistas: a quien nombra solo la interpretación cuenta como nombrado en la escena");
    // «En el diario» de la ficha: se muestra la tirada que lo nombra en su interpretación, sin copiar nada
    const ap = (el) => PI.apariciones(p, c, "pnjs", el.id).map((x) => [x.id === e.id, x.texto, x.respuesta, x.significado, x.enTexto, x.enSignificado]);
    const fichas = JSON.stringify(p.datos.listas);
    igual([ap(nimbra), ap(murk)], [[[true, "¿Quién nos vendió?", "Traición / Puente", "Nimbra avisó a la guardia.", false, true]], []],
      "ficha: la tirada sale en la de quien nombra su interpretación (y solo en esa), con la interpretación aparte del resultado");
    igual([JSON.stringify(p.datos.listas) === fichas, (nimbra.anotaciones || []).length], [true, 0], "ficha: es solo mostrarla, el texto no se copia");
    const conEscena = Object.assign({}, c, { estado: Object.assign({}, c.estado, { listas: { pnjs: Object.assign({}, c.estado.listas.pnjs, { diario_en_escena: true }) } }) });
    igual(PI.diarioEnEscena(p, conEscena, e.escena), [], "nota de la escena: no suma una tirada que lo nombra solo en la interpretación");
    // Pistas de la misma tirada
    let d = PI.armar(p, c, e);
    igual([d.involucrados.map((x) => x.nombre), PI.aTexto(d).includes("Interpretación del jugador: Nimbra avisó a la guardia.")], [["Nimbra"], true], "Pistas de la misma tirada: quien nombra la interpretación está involucrado, y el texto copiado la incluye");
    const e3 = p.anotar({ tipo: "jugada", texto: "¿Quién manda?", lineas: [{ tipo: "narrado", texto: "General Murk." }], significado: "Nimbra le pasó el dato." });
    igual(PI.armar(p, c, e3).involucrados.map((x) => x.nombre), ["General Murk", "Nimbra"], "el involucrado principal sigue siendo el que dice la tirada");
    igual([ap(murk).length, ap(murk)[0].slice(4), ap(nimbra).length], [1, [true, false], 2], "ficha: la misma tirada sale en la de quien nombra el resultado y en la de quien nombra la interpretación");

    // Borrar
    igual([p.borrarSignificado(e.id), "significado" in e, p.borrarSignificado(e.id)], [true, false, false], "borrar: el dato se va de la entrada (la segunda vez no hay nada)");
    igual(JSON.stringify(e), sinNada, "borrar: la tirada queda como antes de interpretarla");
    l = lee();
    igual([l.nombrados, l.texto.includes("· ¿Quién nos vendió? → Traición / Puente\n")], [[], true], "borrada, las Pistas ya no la leen");
    igual(ap(nimbra).some((x) => x[0]), false, "borrada, la tirada ya no sale en la ficha");

    // Descartada (se corrigió la etiqueta): la interpretación queda con la tirada tachada y no cuenta en la escena
    p.guardarSignificado(e.id, "Fue Nimbra.");
    p.descartar(e.id);
    igual([e.significado, lee().nombrados], ["Fue Nimbra.", []], "tirada descartada: conserva su interpretación, pero las Pistas no la leen");

    // Partida de antes, sin el dato
    const vieja = partidaDePrueba(["interp-prueba"]);
    vieja.abrirEscena({ expectativa: "", tipo: "esperada" });
    vieja.anotar({ tipo: "jugada", texto: "¿Hay guardias?", interpretacion: "Pregunta de sí o no", lineas: [{ tipo: "narrado", texto: "Sí." }] });
    const abierta = N.Partida.desdeJson(vieja.exportar());
    igual([abierta.exportar() === vieja.exportar(), abierta.datos.diario.some((x) => "significado" in x)], [true, false], "partida vieja, sin interpretaciones: abre igual y no se le agrega nada");

    // Dónde aparece el botón
    const va = (tiradas, extra) => PI.seInterpreta(c, Object.assign({ tipo: "jugada", lineas: [], rastro: { tiradas, elegidos: [] } }, extra));
    igual([va([t("pal", "Puente", true)]), va([t("idea", "Algo cambia")]), va([t("medida", "Chica")]), va([t("medida", "Chica"), t("pal", "Puente", true)])], [true, true, false, true],
      "botón: sí con palabras o un resultado abierto; no si todo lo que salió ya es una respuesta; con una mezcla, sí");
    igual([va([]), PI.seInterpreta(c, { tipo: "jugada", lineas: [{ tipo: "mecanico", texto: "2d6: [4, 5] = 9" }] }), PI.seInterpreta(c, nota)], [false, false, false], "botón: no en dados sueltos, en lo que no tiró tablas ni en una nota");
    igual([va([t("pal", "Puente", true)], { descartada: true }), va([t("pal", "Puente", true)], { retenida: { ofertas: [] } })], [false, false], "botón: no en una tirada descartada ni en una que todavía no se mostró");
    const sinRastro = (texto) => PI.seInterpreta(c, { tipo: "jugada", lineas: [{ tipo: "mecanico", texto }] });
    igual([sinRastro("Idea · d2: 1 → Algo cambia"), sinRastro("Medida · d2: 1 → Chica")], [true, false], "botón en una tirada vieja (sin rastro): se decide leyendo sus líneas");
    igual([va([t("ya-no-esta", "Puente", true)]), va([t("ya-no-esta", "Chica")])], [true, false], "botón: de una tabla que ya no está, solo si daba palabras");

    // Con los paquetes de la app
    const ids = ["basico", "palabras", "pnj", "exploracion", "aventuras"];
    if (!ids.every((id) => N.paquetes.disponibles.has(id))) { saltar("Dónde aparece «Interpretación»: faltan paquetes"); return; }
    const cp = N.paquetes.combinar(ids);
    const tirar = async (proc, entrada) => {
      const pp = partidaDePrueba(ids);
      pp.usarContenido(cp);
      const r = await new N.Motor(cp, pp, uiFalsa([])).ejecutar(proc, entrada || {});
      return { r, va: PI.seInterpreta(cp, { tipo: "jugada", lineas: r.lineas, rastro: { tiradas: r.tiradas, elegidos: r.elegidos } }) };
    };
    U.fuenteAzar = null;
    const si = [], no = [];
    for (const [proc, entrada] of [["bas_pregunta"], ["bas_acciones"], ["bas_evento"], ["exp_rumor"], ["mt_generar_pnj"], ["pn_conversacion", { pnj: "Ana" }], ["av_plot_point"]]) si.push((await tirar(proc, entrada)).va);
    for (const [proc, entrada] of [["bas_dados", { expresion: "2d6" }], ["exp_clima"], ["mt_dificultad_tirar"], ["xp_taberna_primera"], ["bas_reloj_nuevo", { nombre: "x" }]]) no.push((await tirar(proc, entrada)).va);
    igual(si, si.map(() => true), "con los paquetes de la app: aparece en el oráculo, las palabras, un evento, un rumor, un PNJ, una charla y un giro");
    igual(no, no.map(() => false), "con los paquetes de la app: no aparece en dados, clima, dificultad, nombre de taberna ni reloj nuevo");
    // Una sala: las medidas son una respuesta; solo se interpreta si además salieron palabras.
    const mal2 = [];
    for (let i = 0; i < 40; i++) { const x = await tirar("mz_sala"); if (x.va !== x.r.tiradas.some((y) => y.palabras)) mal2.push(x.r.lineas.map((y) => y.texto).join(" ")); }
    igual(mal2, [], "una sala de mazmorra: con medidas y nada que destaque, no; si trae palabras, sí");
  }

  // Preguntas y frases típicas en inglés: [«intención» o «intención|dato que tiene que salir en sus parámetros», frases].
  const FRASES_EN = [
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

  // Los dos idiomas: que no falte ningún texto, que cada paquete tenga su gemelo y que en inglés se entienda lo que se escribe.
  async function pruebasIdiomas() {
    const L = N.idioma, IDS = L.DISPONIBLES.map((x) => x.id);
    seccion("Idiomas: textos de la interfaz");
    igual([L.reconocer("en-US"), L.reconocer("ES_ar"), L.reconocer("fr"), L.delNavegador(["fr", "es-AR", "en"]), L.delNavegador(["fr"]), L.delNavegador([])], ["en", "es", "", "es", "en", "en"], "el idioma sale del navegador; si la app no lo tiene, inglés");
    L.agregar("es", { "zz.prueba": "{n} {n|cosa|cosas} en {{x}" });
    igual([L.en("es", "zz.prueba", { n: 1 }), L.en("en", "zz.prueba", { n: 2 }), L.en("en", "zz.no_existe")], ["1 cosa en {x}", "2 cosas en {x}", "zz.no_existe"], "datos, plurales y llaves; lo que falta en un idioma sale en castellano");
    delete L.textos.es["zz.prueba"];
    const claves = [...new Set(IDS.flatMap((i) => Object.keys(L.textos[i])))];
    for (const i of IDS) igual(claves.filter((k) => typeof L.textos[i][k] !== "string" || !L.textos[i][k].trim()), [], "«" + i + "»: están los " + claves.length + " textos y ninguno vacío");
    const datosDe = (t) => [...new Set(Array.from(t.replace(/\{\{/g, "").matchAll(/\{(\w+)/g), (m) => m[1]))].sort().join();
    // «{n|uno|varios}» y «{x}» se pueden armar distinto en cada idioma, pero ninguno puede pedir un dato que el código no manda.
    igual(claves.filter((k) => datosDe(L.textos.en[k] || "").split(",").some((d) => d && !datosDe(L.textos.es[k] || "").split(",").includes(d))), [], "ningún texto en inglés pide un dato que el de castellano no tiene");
    igual(claves.filter((k) => /[ñ¿¡«»]/.test(L.textos.en[k]) && !/Español/.test(L.textos.en[k])), [], "en los textos en inglés no quedaron signos del castellano");
    // Las claves que usa el código. Con doble clic el navegador no deja leer los archivos: se saltea.
    let fuentes = null;
    try {
      const pagina = await (await fetch("index.html")).text();
      fuentes = [pagina];
      for (const m of pagina.matchAll(/<script src="(js\/[\w-]+\.js)"/g)) fuentes.push(await (await fetch(m[1])).text());
    } catch (e) { saltar("Claves de texto que usa el código: hay que servir la carpeta"); }
    if (fuentes) {
      const usadas = new Set(fuentes.flatMap((f) => Array.from(f.matchAll(/(?:\bT\(|idioma\.(?:t|todos)\(|data-t(?:-[\w-]+)?=|idioma\.en\([\w".]+, )"([\w-]+\.[\w.]+)"/g), (m) => m[1])));
      igual([usadas.size > 1000, [...usadas].filter((k) => !claves.includes(k))], [true, []], "todas las claves que usa el código existen");
    }

    seccion("Idiomas: paquetes");
    const PAQUETES = ["basico", "palabras", "pnj", "exploracion", "aventuras"], INGLES = PAQUETES.map((x) => x + "-en");
    if (!PAQUETES.concat(INGLES).every((id) => N.paquetes.disponibles.has(id))) { saltar("Paquetes en dos idiomas: falta alguno"); return; }
    const datos = (id) => N.paquetes.disponibles.get(id).datos;
    // Lo que cambia de un idioma a otro son los textos; las listas de `LIBRES` pueden tener más o menos cosas y las
    // claves de `IGUALES`, si son un id (sin espacios), no cambian.
    const LIBRES = new Set(["patrones", "sinonimos", "temas", "pistas", "conexion_tipo"]);
    const IGUALES = new Set(["id", "procedimiento", "tirar", "llamar", "guardar", "decir", "tipo", "lista", "campo", "intencion", "eje", "dado", "rango", "mencion", "guia", "frase"]);
    const distinto = (a, b, r) => {
      if (Array.isArray(a) !== Array.isArray(b) || typeof a !== typeof b) return [r];
      if (Array.isArray(a)) return a.length !== b.length ? [r + ": " + a.length + "/" + b.length] : a.flatMap((x, i) => distinto(x, b[i], r + "." + i));
      if (U.esObjeto(a)) {
        const ka = Object.keys(a), kb = Object.keys(b);
        if (ka.join() !== kb.join()) return [r + ": claves " + ka.concat(kb).filter((k) => !(k in a) || !(k in b)).join()];
        return ka.flatMap((k) => (LIBRES.has(k) ? (a[k].length && !b[k].length ? [r + "." + k + ": vacío"] : []) : IGUALES.has(k) && typeof a[k] === "string" && !/\s/.test(a[k]) && a[k] !== b[k] ? [r + "." + k] : distinto(a[k], b[k], r + "." + k)));
      }
      return typeof a === "string" ? (a.trim() && !b.trim() ? [r + ": vacío"] : []) : a === b ? [] : [r];
    };
    const sinPortada = (d) => { const x = Object.assign({}, d); for (const k of ["id", "idioma", "requiere", "activar_en_partidas_existentes"]) delete x[k]; return x; };
    for (const id of PAQUETES) {
      const a = datos(id), b = datos(id + "-en");
      igual([a.idioma, b.idioma, b.requiere || [], distinto(sinPortada(a), sinPortada(b), "").slice(0, 5)], ["es", "en", (a.requiere || []).map((x) => x + "-en"), []], id + ": en inglés tiene los mismos ids y la misma estructura");
    }
    const repetidos = (d) => Object.entries(d.tablas || {}).flatMap(([id, t]) => {
      const grupos = [t.lista, t.entradas].concat(Object.values(t.celdas || {}).map((c) => (Array.isArray(c) ? c : c.entradas))).filter(Array.isArray);
      return grupos.flatMap((g) => { const v = g.map((e) => U.normalizar(typeof e === "string" ? e : e.texto || "")).filter(Boolean); return v.filter((x, i) => v.indexOf(x) !== i).map((x) => id + ": " + x); });
    });
    for (const id of INGLES) igual(repetidos(datos(id)), [], id + ": sin repetidos dentro de una tabla");
    const visibles = (o) => (Array.isArray(o) ? o.flatMap(visibles) : U.esObjeto(o) ? Object.values(o).flatMap(visibles) : typeof o === "string" ? [o] : []);
    igual(INGLES.flatMap((id) => visibles(datos(id)).filter((x) => /[ñ¿¡«»]/.test(x)).map((x) => id + ": " + x.slice(0, 80))), [], "en los paquetes en inglés no quedaron signos del castellano");

    // Una barra de menos en un patrón («\b» en vez de «\\b») deja un carácter invisible, y el patrón nunca encaja.
    igual(PAQUETES.concat(INGLES).flatMap((id) => visibles(datos(id)).filter((x) => /[\x00-\x08\x0b-\x1f]/.test(x)).map((x) => id + ": " + JSON.stringify(x).slice(0, 80))), [], "en los paquetes no hay caracteres invisibles");

    const ce = N.paquetes.combinar(PAQUETES), ci = N.paquetes.combinar(INGLES);
    for (const [c, frase] of [[ce, "Hay un asentamiento en"], [ci, "There is a settlement in"]]) {
      const lugares = c.estado.listas.lugares, d = lugares.registro.deducir.find((x) => new RegExp(x.patron).test(U.normalizar(frase)));
      const malos = lugares.registro.deducir.flatMap((x) => Object.entries(x.campos).filter(([k, v]) => !lugares.campos[k].valores.some((o) => o.id === v)).map(([k, v]) => x.texto + ": " + k + " = " + JSON.stringify(v)));
      igual([d && d.campos, malos], [{ principal: "asentamiento" }, []], "«" + frase + "…» ofrece marcar el rasgo Asentamiento, y todo lo que se ofrece marcar existe («" + c.idioma + "»)");
    }
    igual([ce.idioma, ci.idioma, ci.avisos, N.paquetes.combinar([]).idioma], ["es", "en", [], "es"], "el idioma de una partida es el de sus paquetes; los de inglés se combinan sin avisos");
    igual(["es", "en"].map((i) => N.paquetes.ordenPorDefecto(i).filter((id) => PAQUETES.concat(INGLES).includes(id)).sort()), [PAQUETES.slice().sort(), INGLES.slice().sort()], "una partida nueva arranca solo con los paquetes de su idioma");
    const vieja = ["basico"], nueva = ["basico-en"];
    igual([N.paquetes.sumarNuevos(vieja, []).some((x) => INGLES.includes(x)), N.paquetes.sumarNuevos(nueva, []), nueva], [false, [], ["basico-en"]], "al abrir una partida no se suman paquetes de otro idioma");
    // Sin saber en qué idioma juega (sin paquetes, con uno que no lo dice o con los dos mezclados), tampoco. Y no se anota: queda para cuando se sepa.
    {
      const sinIdioma = "zz-sin-idioma";
      N.paquetes.disponibles.set(sinIdioma, { datos: { formato: 1, id: sinIdioma, nombre: "Sin idioma" }, origen: "importado" });
      const probar = (l) => { const s = []; return [N.paquetes.sumarNuevos(l, s).filter((x) => PAQUETES.includes(x)), l, s.filter((x) => PAQUETES.includes(x))]; };
      igual([[], [sinIdioma], ["no-instalado-en"], ["basico-en", "basico"], ["basico", "basico-en"]].map((l) => probar(l.slice())),
        [[], [sinIdioma], ["no-instalado-en"], ["basico-en", "basico"], ["basico", "basico-en"]].map((l) => [[], l, []]), "si no se sabe en qué idioma juega una partida, no se le activa nada solo (ej. una en inglés a la que se le destildó todo)");
      igual(probar(["basico", sinIdioma])[0].sort(), ["aventuras", "exploracion", "palabras", "pnj"], "con un solo idioma a la vista, los nuevos de ese idioma se suman como siempre");

      // Una partida en español a la que después se le tildaron los de inglés: juega en inglés y tiene los diez.
      const MEZCLA = ["palabras-en", "basico-en", "exploracion-en", "pnj-en", "aventuras-en", "basico", "exploracion", "pnj", "aventuras", "palabras"];
      const partida = (ids) => {
        const p = partidaDePrueba(ids.slice());
        p.datos.paquetes_sumados = ["exploracion", "pnj", "palabras", "aventuras"];
        p.datos.diario.push({ id: "d1", tipo: "jugada", texto: "¿Quién cuida el faro?", lineas: [{ texto: "Palabras: Acción · d40: 1 → Abrir" }] });
        return p;
      };
      const copiaDe = (p) => JSON.parse(N.almacen.leer("narrador.respaldo." + p.datos.id) || "null");
      const alAbrir = partida(MEZCLA);
      igual([N.paquetes.combinar(MEZCLA).idioma, N.paquetes.sumarNuevos(alAbrir.datos.paquetes, alAbrir.datos.paquetes_sumados), alAbrir.datos.paquetes, alAbrir.idiomasPorElegir(), copiaDe(alAbrir)],
        ["en", [], MEZCLA, ["es", "en"], null], "partida con los dos idiomas: al abrirla no se cambia nada, falta elegir con cuál seguir");
      igual([PAQUETES, INGLES, [], [sinIdioma, "basico"], ["no-instalado", "basico-en"]].map((l) => partida(l).idiomasPorElegir()), [[], [], [], [], []], "con los paquetes de un solo idioma no hay nada que preguntar");
      for (const [idioma, quedan] of [["es", MEZCLA.slice(5)], ["en", MEZCLA.slice(0, 5)]]) {
        const p = partida(MEZCLA.concat(sinIdioma, "no-instalado")), diario = JSON.stringify(p.datos.diario);
        p.datos.nombre = "vieja"; p.guardarRespaldo(); p.datos.nombre = "de hoy";   // ya había una copia de otro cambio
        const fuera = p.elegirIdioma(idioma), copia = copiaDe(p), c = N.paquetes.combinar(quedan);
        igual([p.datos.paquetes, fuera, JSON.stringify(p.datos.diario) === diario, c.idioma, c.avisos], [quedan.concat(sinIdioma, "no-instalado"), MEZCLA.filter((x) => !quedan.includes(x)), true, idioma, []],
          "elegir «" + idioma + "»: quedan solo esos paquetes, en el mismo orden, más los que no dicen su idioma o no están instalados");
        igual([copia.nombre, copia.paquetes, copia.idioma_elegido], ["de hoy", MEZCLA.concat(sinIdioma, "no-instalado"), undefined], "…con una copia de justo antes, con los dos («" + idioma + "»)");
        p.datos.paquetes = MEZCLA.slice();
        igual(p.idiomasPorElegir(), [], "…y no se vuelve a preguntar, aunque después se tilde otra vez el otro («" + idioma + "»)");
        N.almacen.quitar("narrador.respaldo." + p.datos.id);
      }
      const losDos = partida(MEZCLA), fueraDos = losDos.elegirIdioma("todos");
      igual([fueraDos, losDos.datos.paquetes, copiaDe(losDos), N.Partida.desdeJson(JSON.stringify(losDos.datos)).idiomasPorElegir()], [[], MEZCLA, null, []], "seguir con los dos: no cambia nada y, al volver a abrirla, no se pregunta más");
      const sinCopia = partida(MEZCLA);
      sinCopia.guardarRespaldo = () => false;
      igual([sinCopia.elegirIdioma("es"), sinCopia.datos.paquetes, sinCopia.idiomasPorElegir()], [null, MEZCLA, ["es", "en"]], "si no se puede guardar la copia, no cambia nada y queda sin contestar");
      N.paquetes.disponibles.delete(sinIdioma);
    }
    // Los mismos dados dan la misma jugada en los dos idiomas: igual cantidad de líneas, de la misma clase, y las mismas sugerencias.
    const jugar = async (c, ids, proc, semilla) => {
      const p = partidaDePrueba(ids); let k = 0;
      p.agregar("pnjs", { nombre: "Brakk" });
      p.agregar("hilos", { nombre: "Zeta", campos: { subtipo: "hilo", avance: 2, largo: 10 } });
      p.agregar("hilos", { nombre: "Yota", campos: { subtipo: "conflicto", largo: 3, largo_contra: 3 } });
      p.agregar("lugares", { nombre: "0101", campos: { tipo: "casilla", codigo: "0101", terreno: ["bosque", "mar", "montanas"][semilla % 3], principal: semilla % 2 ? "asentamiento" : "", tamano: semilla % 2 ? "ciudad" : "" } });
      const ui = { preguntar: async (q) => { const o = q.opciones || []; k++; if (!o.length) return "3"; const x = o[(semilla + k) % o.length]; return U.esObjeto(x) && x.id !== undefined ? x.id : x; } };
      dadosFijos(semilla);
      try {
        const m = new N.Motor(c, p, ui);
        if (/^mz_(pasillo|sala|tras|esc|gen)/.test(proc)) await m.ejecutar("mz_nueva", { lugar: "0101" });
        const r = await m.ejecutar(proc, { lugar: "0101", texto: "", pnj: "Brakk" });
        return [r.lineas.map((l) => l.tipo).join(), (r.sugerencias || []).map((x) => x.lista).join()].join(" · ");
      } catch (e) { return "error"; } // le falta un dato que acá no se le da: tiene que faltar en los dos
      finally { U.fuenteAzar = null; }
    };
    const difieren = [];
    for (const proc of Object.keys(ce.procedimientos)) for (const s of [1, 2, 3]) if (await jugar(ce, PAQUETES, proc, s) !== await jugar(ci, INGLES, proc, s)) difieren.push(proc + " (" + s + ")");
    igual(difieren, [], "con los mismos dados, cada procedimiento da la misma jugada en los dos idiomas");

    seccion("Idiomas: entender lo que se escribe en inglés");
    const pi = partidaDePrueba(INGLES), I = N.interprete;
    for (const [esperado, frases] of FRASES_EN) {
      const [intencion, dato] = esperado.split("|");
      const malas = frases.split(" / ").map((f) => [f, I.interpretar(f, ci, pi)]).filter(([, r]) => r.intencion !== intencion || (dato && !Object.values(r.parametros).includes(dato))).map(([f, r]) => f + " → " + r.intencion + " " + JSON.stringify(r.parametros));
      igual(malas, [], "«" + frases.split(" / ")[0] + "» y parecidas → " + (dato ? intencion + " (" + dato + ")" : intencion));
    }
    igual(I.interpretar("What’s happening here?", ci, pi).intencion, I.interpretar("What's happening here?", ci, pi).intencion, "el apóstrofo curvo vale como el recto");
    igual([I.separar("I'm at the harbor, are there any guards?", "en"), I.separar("Is he old, or is he young?", "en").contexto, I.separar("If I climb, will they see me?", "en").contexto, I.separar("Estoy en el puerto, hay barcos?", "es").contexto],
      [{ contexto: "I'm at the harbor", pregunta: "are there any guards?" }, "", "", ""], "en inglés, la pregunta también empieza después de una coma; en español no cambia nada");
    const anota = (t) => I.sugerencias(t, ci, pi).map((x) => x.lista + ":" + x.nombre).join();
    igual(["I'm in the old lighthouse", "I arrive at the inn", "We enter the tower of the mage and wait", "I talk to the old man about the map", "I'm in trouble", "I talk to him", "I go to sleep"].map(anota),
      ["lugares:old lighthouse", "lugares:inn", "lugares:tower of the mage", "pnjs:old man", "", "", ""], "propone anotar lugares y PNJ nombrados en inglés");
    igual([I.tablasCercanas("Which weather is it?", ci, pi)[0], N.pistas.palabrasDe("sobre los lobos about wolves")], ["xp_clima", ["lobos", "about", "wolves"]], "tablas cercanas en inglés; las palabras que no cuentan son las del idioma de la partida");

    const A = N.aprendizaje, S = N.almacen, leer = S.leer, escribir0 = S.escribir, caja = {};
    try {
      S.leer = (k) => (k in caja ? caja[k] : null); S.escribir = (k, t) => { caja[k] = t; };
      A.registrar({ texto: "¿Cómo es la bestia?", clave: "como es la bestia", corregida: { intencion: "nota", parametros: {} } });
      L.jugar("en");
      const antes = A.datos().ejemplos.length;
      A.registrar({ texto: "What is the beast like?", clave: "what is the beast like", corregida: { intencion: "elemento", parametros: { tabla: "pt_objetos" } } });
      const parecida = I.interpretar("What is this beast like?", ci, pi, { aprendizaje: A }), otra = I.interpretar("What is the merchant like?", ci, pi, { aprendizaje: A });
      igual([antes, parecida.parametros.tabla, otra.aprendido, N.pistas.palabrasDe("sobre los lobos about wolves")], [0, "pt_objetos", false, ["sobre", "lobos", "wolves"]], "una corrección en inglés se aplica a frases parecidas en inglés");
      A.borrarTodo(); L.jugar("es");
      igual([Object.keys(caja).sort(), A.datos().ejemplos.map((e) => e.clave)], [["narrador.aprendizaje", "narrador.aprendizaje.en"], ["como es la bestia"]], "cada idioma guarda sus correcciones: borrar unas no toca las otras");
    } finally { S.leer = leer; S.escribir = escribir0; L.jugar("es"); }
  }

  // ---------- Formato guardado: partidas y paquetes de siempre ----------

  // Abre una partida y un paquete escritos como texto, con el formato de hoy (js/tests-fixtures.js). Si algo de acá falla,
  // las partidas guardadas y los paquetes privados de un jugador dejaron de andar.
  async function pruebasFormatoGuardado() {
    if (!["basico", "exploracion", "pnj", "palabras", "aventuras"].every((id) => N.paquetes.disponibles.has(id))) { saltar("Stored format: packs are missing"); return; }
    seccion("Stored format: games and packs written before");
    const F = N.fixtures;

    // El paquete se carga como lo hace la app: un <script> que llama a Narrador.paquete.
    const guion = document.createElement("script");
    guion.textContent = F.pack;
    document.head.appendChild(guion);
    guion.remove();
    const reg = N.paquetes.disponibles.get("faros"), crudo = JSON.parse(F.pack.slice("Narrador.paquete(".length, F.pack.lastIndexOf(")")));
    igual(reg && reg.datos, crudo, "a pack file registers itself with Narrador.paquete and keeps every key");
    igual(N.paquetes.desenvolver(F.pack), crudo, "the same file can be imported as text");
    igual(JSON.parse(N.paquetes.exportar("faros").replace(/^Narrador\.paquete\(/, "").replace(/\);\s*$/, "")), crudo, "exporting the pack gives back the same data");

    // La partida.
    const p = N.Partida.desdeJson(F.game);
    p.guardar = () => {};
    igual(JSON.parse(p.exportar()), JSON.parse(F.game), "opening and exporting a game does not change any key or value");
    const c = N.paquetes.combinar(p.datos.paquetes);
    p.usarContenido(c);
    igual([c.avisos, c.idioma, c.tablas.faro_cuidador.nombre, c.estado.listas.faros.texto], [[], "es", "Quién cuida el faro", "Faros"], "the pack combines with the bundled ones without warnings");
    igual([p.buscar("pnjs", "nela orto").id, p.ubicacion("lugares").nombre, p.ultimo("pnjs").nombre, p.activos("hilos").length, p.lista("faros")[0].campos.color], ["id4", "Faro viejo", "Nela Orto", 1, "blanco"], "items are found by name, by position and by last mention");
    igual([p.escenaActual().expectativa, p.notasDeEscena(1).map((e) => e.texto), p.entradaDiario("id12").significado, p.preguntaPrevia("¿Nela miente?").resultado], ["Llegamos al faro de noche", ["El mar está en calma"], "Dice la verdad, pero tiene miedo.", "Sí, pero…"], "scene, journal, interpretation and answered question are read");
    igual([N.Partida.textoNotas(p.buscar("pnjs", "Nela Orto")), p.anotacionesDeEscena(1).map((x) => x.lista + ":" + x.a.texto)], ["Cuida el faro\n\nPerdió la llave", ["pnjs:Perdió la llave", "lugares:La puerta está trabada"]], "notes, annotations and log lines are read");
    igual(N.conexiones.todas(p, c).filter((x) => !x.derivada).map((x) => [N.conexiones.elemento(p, x.a).nombre, N.conexiones.elemento(p, x.b).nombre, x.fuerza, x.tipo, x.nota]), [["Nela Orto", "Dovik", 4, "familia", "hermanos"]], "connections are read");
    const plano = N.mazmorra.actual(p.datos);
    igual([plano.nombre, N.mazmorra.contarSalas(p.datos, plano), plano.elementos.map((e) => e.tipo + " " + e.etiqueta), plano.puertas.length, plano.datos.salas], ["Cloacas", 2, ["pasillo P1", "pasillo P1", "sala S1", "sala S2"], 3, 19], "the dungeon plan is read: rooms, corridors, doors and its own values");
    igual(N.mazmorra.deshacer(plano) && [plano.elementos.length, plano.cursor], [3, { x: 1, y: 3, d: 1 }], "the undo history saved in the plan still works");

    // Jugar con las dos cosas.
    const jugar = async (texto, dados) => {
      const r = N.interprete.interpretar(texto, c, p);
      secuencia(dados);
      try { return [r.intencion, r.parametros, await new N.Motor(c, p, uiFalsa([])).ejecutar(N.interprete.procedimiento(N.interprete.buscar(c, r.intencion), r.parametros), Object.assign({ texto }, r.parametros))]; }
      finally { U.fuenteAzar = null; }
    };
    const [it1, par1, r1] = await jugar("Hago guardia ~~", [7]);
    igual([it1, par1, r1.lineas.filter((l) => l.tipo === "narrado").map((l) => l.texto), p.datos.valores.marea], ["guardia", { clima: "tormenta" }, ["Un barco entre la niebla (marea 5)."], 5], "a procedure of the pack runs: axis shortcut, condition, option, value and text");
    igual(r1.sugerencias.map((s) => [s.lista, s.nombre, s.campos]), [["faros", "Faro tormenta", { color: "rojo" }]], "the suggestion keeps its list, name and fields");
    const [, , r2] = await jugar("Hago guardia", [2]);
    igual(r2.lineas.map((l) => [l.tipo, l.texto]).slice(-1), [["narrado", "Noche tranquila: nada."]], "the other branch of the condition runs too");
    const e = p.anotar({ tipo: "jugada", texto: "Hago guardia", interpretacion: "Guardia", lineas: r2.lineas, sugerencias: r2.sugerencias, rastro: { tiradas: r2.tiradas, elegidos: r2.elegidos } });
    igual(Object.keys(JSON.parse(p.exportar()).diario.slice(-1)[0]).sort(), ["escena", "fecha", "id", "interpretacion", "lineas", "rastro", "sugerencias", "texto", "tipo"], "a new journal entry is stored with the same keys as before");
    igual([Object.keys(e.rastro).sort(), Object.keys(e.rastro.tiradas[0]).sort(), Object.keys(e.lineas[0]).sort()], [["elegidos", "tiradas"], ["cruzada", "id", "nota", "palabras", "tabla", "tablaNombre", "texto"], ["tabla", "texto", "tipo"]], "…and so are its rolls");
    const nuevo = p.agregar("lugares", { nombre: "Muelle", campos: { tipo: "locacion" } });
    igual([Object.keys(nuevo), Object.keys(N.Partida.nueva("x", []).datos)], [["id", "nombre", "notas", "campos", "cerrado", "escena", "diario"], ["formato", "id", "nombre", "creada", "actualizada", "paquetes", "opciones", "valores", "listas", "escenas", "diario", "preguntas", "contexto"]], "new items and new games are stored with the same keys as before");

    // Dónde queda cada cosa en el navegador.
    const S = N.almacen, leer = S.leer, escribir0 = S.escribir, caja = {};
    try {
      S.leer = (k) => (k in caja ? caja[k] : null); S.escribir = (k, t) => { caja[k] = t; };
      N.Partida.desdeJson(F.game).guardar();
      N.paquetes.importar(F.pack);
      N.aprendizaje.guardar(JSON.parse(F.corrections));
      igual(Object.keys(caja).sort(), ["narrador.aprendizaje", "narrador.paquetes.importados", "narrador.partida.compat-1", "narrador.ultima"], "games, packs and corrections are stored under the same keys");
      igual(N.aprendizaje.buscar("como es el farol", c), { intencion: "elemento", parametros: { tabla: "faro_cuidador" }, ejemplo: JSON.parse(F.corrections).ejemplos[0] }, "a stored correction is still applied");
    } finally { S.leer = leer; S.escribir = escribir0; }
    const prefs = JSON.parse(F.preferences), cambio = N.preferencias.cambiar(prefs, "iaActiva", true);
    igual([Object.keys(cambio.prefs), cambio.prefs.ia, N.preferencias.cambiar(prefs, "pp-cantidad", "8").prefs.pistas], [Object.keys(prefs), { activa: true, direccion: "http://localhost:1234" }, { cantidad: 8 }], "stored preferences keep their keys when one of them changes");
    N.paquetes.disponibles.delete("faros");
  }

  (async () => {
    await N.paquetes.cargarTodo(["paquetes/indice.js"]);
    try { await correr(); }
    catch (e) { mal++; escribir("mal", "✗ Error inesperado: " + e.message); console.error(e); }
    U.fuenteAzar = null;
    const r = document.getElementById("resumen");
    r.textContent = (mal ? "✗ " : "✓ ") + ok + " bien, " + mal + " mal" + (saltos ? ", " + saltos + " salteadas" : "");
    r.className = mal ? "mal" : "ok";
  })();
})(Narrador);
