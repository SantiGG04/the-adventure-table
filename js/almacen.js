// Dónde guarda el Narrador lo suyo: partidas, sus copias de antes del cambio, preferencias, paquetes y lo aprendido.
//
// Hasta iniciar() (y en las pruebas, o si el navegador no deja usar su base de datos) usa la «cajita» chica del
// navegador (localStorage: unos 5 MB compartidos con las otras páginas abiertas desde archivos), como siempre.
// Con iniciar() pasa a la base de datos del navegador (IndexedDB, mucho más grande): lo que había en la cajita se
// muda ahí solo, al arrancar se lee todo a la memoria y cada cambio se escribe en segundo plano.
//
// Cada partida (con su copia de antes del cambio y, si se borró, en la papelera) puede estar, en cambio, en una carpeta
// que elige el jugador, como archivo «Nombre.json» (el mismo formato que Exportar), con copias automáticas si se quiere. Lo demás (preferencias, paquetes, lo aprendido) queda en el
// navegador y, si hay carpeta, también se copia en ella («_datos del Narrador.json»), para llevarse todo a otra compu.
// La última partida abierta es de cada navegador: no va a la carpeta.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const PARTIDA = "narrador.partida.", RESPALDO = "narrador.respaldo.", PAPELERA = "narrador.papelera.", ULTIMA = "narrador.ultima";
  const ARCHIVO_DATOS = "_datos del Narrador.json", CARPETA_COPIAS = "_copias de antes del cambio", CARPETA_PAPELERA = "_papelera";
  const CARPETA_AUTO = "_copias automáticas";
  const TABLA = "datos", META = "meta";

  // Lo de cada partida: ella, su copia de antes del cambio y, si se borró, su lugar en la papelera. En la carpeta,
  // la partida va suelta y las otras dos, cada una en su subcarpeta.
  const PREFIJOS = [PARTIDA, RESPALDO, PAPELERA];
  const SUBCARPETA = { [RESPALDO]: CARPETA_COPIAS, [PAPELERA]: CARPETA_PAPELERA };
  const prefijoDe = (k) => PREFIJOS.find((p) => k.startsWith(p)) || null;
  const idDe = (k) => { const p = prefijoDe(k); return p ? k.slice(p.length) : null; };
  const clavesDe = (id) => PREFIJOS.map((p) => p + id);

  // Copias automáticas (solo de las partidas en la carpeta), en su subcarpeta: «Nombre (al abrir, 2026-12-18 14.30)
  // [id].json». La fecha es la del último cambio de la partida: abrirla de nuevo sin haber jugado pisa la misma copia
  // en vez de gastar otra. De cada partida quedan las últimas 3 de cada tipo (pedido del jugador: «3 y 3»).
  const TIPOS_AUTO = { abrir: "al abrir", sesion: "durante la sesión" };
  const GUARDAR_AUTO = 3;
  const dos = (n) => String(n).padStart(2, "0");
  function fechaArchivo(iso) {
    let d = new Date(iso);
    if (isNaN(d)) d = new Date();
    return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()) + " " + dos(d.getHours()) + "." + dos(d.getMinutes());
  }
  function leerNombreAuto(n) {
    const m = /^(.*) \((al abrir|durante la sesión), (\d{4}-\d\d-\d\d \d\d\.\d\d)\) \[([^\]]+)\]\.json$/.exec(n);
    return m ? { archivo: n, nombre: m[1], tipo: m[2] === "al abrir" ? "abrir" : "sesion", fecha: m[3], id: m[4] } : null;
  }
  // Preferencias, paquetes, lo aprendido: lo del Narrador que no es de una partida (ni la última abierta).
  const esCompartida = (k) => k.startsWith("narrador.") && idDe(k) === null && k !== ULTIMA;
  const fechaDe = (texto) => { try { const d = JSON.parse(texto); return String(d.respaldo || d.actualizada || ""); } catch (e) { return ""; } };

  // ---- Base de datos del navegador (IndexedDB) ----

  function abrirBase(idb, nombre) {
    return new Promise((ok, mal) => {
      let r;
      try { r = idb.open(nombre, 1); } catch (e) { mal(e); return; }
      r.onupgradeneeded = () => { r.result.createObjectStore(TABLA); r.result.createObjectStore(META); };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
      r.onblocked = () => mal(new Error("La base de datos del navegador está ocupada por otra pestaña."));
    });
  }

  // Una transacción: `fn(tabla)` pide cosas; termina cuando el navegador confirma que quedó escrito.
  function transaccion(db, tabla, modo, fn) {
    return new Promise((ok, mal) => {
      let res;
      const t = db.transaction(tabla, modo);
      res = fn(t.objectStore(tabla));
      t.oncomplete = () => ok(res && "result" in res ? res.result : res);
      t.onerror = () => mal(t.error);
      t.onabort = () => mal(t.error || new Error("No se pudo guardar en el navegador."));
    });
  }

  async function leerTabla(db, tabla) {
    const m = new Map();
    await transaccion(db, tabla, "readonly", (s) => {
      const c = s.openCursor();
      c.onsuccess = () => { const x = c.result; if (x) { m.set(x.key, x.value); x.continue(); } };
    });
    return m;
  }

  // pares: [clave, valor]; valor undefined = borrar.
  function escribirTabla(db, tabla, pares) {
    return transaccion(db, tabla, "readwrite", (s) => { for (const [k, v] of pares) { if (v === undefined) s.delete(k); else s.put(v, k); } });
  }

  // ---- Carpeta elegida por el jugador ----

  // Nombre de archivo para una partida: su nombre, sin lo que Windows no acepta; si otra partida ya usa ese nombre,
  // se le suma el id.
  function limpiarNombre(nombre) {
    const n = String(nombre || "").replace(/[<>:"/\\|?*\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().replace(/[. ]+$/, "").slice(0, 80);
    return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(n) ? n + "_" : n;
  }

  function crearCarpeta(dir) {
    const archivos = new Map();   // clave → nombre del archivo de donde salió (o donde se escribió)
    const propios = new Set();    // archivos con el nombre que les da el Narrador: solo esos se borran al renombrar
    const duplicados = new Map(); // clave → otros archivos de la misma partida (más viejos): se borran solo al borrarla
    const sumarDuplicado = (k, n) => { if (!duplicados.has(k)) duplicados.set(k, new Set()); duplicados.get(k).add(n); };

    const convencion = (nombre, id) => { const n = limpiarNombre(nombre); return n ? [n + ".json", n + " (" + id + ").json"] : ["Partida " + id + ".json"]; };

    async function subcarpeta(nombre, crear) {
      try { return await dir.getDirectoryHandle(nombre, { create: crear }); }
      catch (e) { if (!crear && e && e.name === "NotFoundError") return null; throw e; }
    }

    async function textoDe(h) { return (await h.getFile()).text(); }

    async function escribirArchivo(d, nombre, texto) {
      const fh = await d.getFileHandle(nombre, { create: true });
      const w = await fh.createWritable();
      await w.write(texto);
      await w.close();
    }

    async function borrarArchivo(d, nombre) {
      try { await d.removeEntry(nombre); } catch (e) { if (!e || e.name !== "NotFoundError") throw e; }
    }

    // Lee las partidas de una carpeta (o de la de copias). Si dos archivos son de la misma partida, queda el más nuevo.
    async function leerPartidas(d, prefijo, res) {
      for await (const [nombre, h] of d.entries()) {
        if (h.kind !== "file" || !/\.json$/i.test(nombre) || nombre === ARCHIVO_DATOS) continue;
        let texto, datos;
        try { texto = await textoDe(h); datos = JSON.parse(texto); } catch (e) { continue; }
        if (!datos || datos.formato !== 1 || !datos.id || !Array.isArray(datos.escenas)) continue;
        const k = prefijo + datos.id, antes = res.get(k);
        if (antes && fechaDe(antes) >= fechaDe(texto)) { sumarDuplicado(k, nombre); continue; }
        if (antes) sumarDuplicado(k, archivos.get(k));
        // El formato de Exportar viene con sangría: se guarda compacto, como en el navegador.
        res.set(k, JSON.stringify(datos));
        archivos.set(k, nombre);
        if (convencion(datos.nombre, datos.id).includes(nombre)) propios.add(prefijo + nombre);
      }
    }

    const C = {
      dir,
      get nombre() { return dir.name; },

      async permiso(pedir) {
        const o = { mode: "readwrite" };
        if (typeof dir.queryPermission !== "function") return true;
        if ((await dir.queryPermission(o)) === "granted") return true;
        return pedir ? (await dir.requestPermission(o)) === "granted" : false;
      },

      // { claves: Map(clave → texto), datos: { actualizado, datos } | null }
      async leerTodo() {
        const claves = new Map();
        let datos = null;
        await leerPartidas(dir, PARTIDA, claves);
        for (const [pre, nombre] of Object.entries(SUBCARPETA)) {
          const sub = await subcarpeta(nombre, false);
          if (sub) await leerPartidas(sub, pre, claves);
        }
        try {
          const h = await dir.getFileHandle(ARCHIVO_DATOS);
          const d = JSON.parse(await textoDe(h));
          if (d && d.formato === "narrador-datos" && d.datos && typeof d.datos === "object") datos = d;
        } catch (e) { /* no está o está dañado */ }
        return { claves, datos };
      },

      // texto null = borrar el archivo.
      async escribir(k, texto) {
        const pre = prefijoDe(k), id = idDe(k), suelta = pre === PARTIDA;
        const d = suelta ? dir : await subcarpeta(SUBCARPETA[pre], texto != null);
        const antes = archivos.get(k);
        if (texto == null) {
          // Borrar la partida borra también las copias viejas de ella que hubiera en la carpeta (si no, volverían).
          if (d) for (const n of [antes].concat(Array.from(duplicados.get(k) || []))) if (n) await borrarArchivo(d, n);
          archivos.delete(k); propios.delete(pre + antes); duplicados.delete(k);
          return;
        }
        let nombre = "";
        try { nombre = JSON.parse(texto).nombre; } catch (e) { /* sin nombre */ }
        const usados = new Set();
        for (const [k2, n] of archivos) if (k2 !== k && k2.startsWith(pre)) usados.add(n.toLowerCase());
        if (suelta) usados.add(ARCHIVO_DATOS.toLowerCase());
        const nuevo = convencion(nombre, id).find((n) => !usados.has(n.toLowerCase())) || "Partida " + id + ".json";
        await escribirArchivo(d, nuevo, texto);
        archivos.set(k, nuevo);
        // Al renombrar la partida, el archivo viejo se borra solo si es uno que nombró el Narrador (no, por ejemplo,
        // un archivo exportado que el jugador puso en la carpeta: ese queda como estaba).
        if (antes && antes.toLowerCase() !== nuevo.toLowerCase()) {
          if (propios.has(pre + antes)) await borrarArchivo(d, antes); else sumarDuplicado(k, antes);
        }
        if (antes !== nuevo) propios.delete(pre + antes);
        propios.add(pre + nuevo);
      },

      async leer(k) {
        const n = archivos.get(k);
        if (!n) return null;
        const pre = prefijoDe(k), d = pre === PARTIDA ? dir : await subcarpeta(SUBCARPETA[pre], false);
        if (!d) return null;
        try { return JSON.stringify(JSON.parse(await textoDe(await d.getFileHandle(n)))); } catch (e) { return null; }
      },

      archivoDe(k) { return archivos.get(k) || null; },

      escribirDatos(actualizado, datos) {
        return escribirArchivo(dir, ARCHIVO_DATOS, JSON.stringify({ formato: "narrador-datos", actualizado, datos }, null, 1));
      },

      // ---- Copias automáticas ----

      // Si es igual a la última de ese tipo (salvo la fecha del último cambio: abrir la partida la guarda), no hace
      // otra y devuelve null.
      async copiaAuto(id, tipo, texto) {
        const datos = JSON.parse(texto), d = await subcarpeta(CARPETA_AUTO, true);
        const sinFecha = (t) => { try { const o = JSON.parse(t); delete o.actualizada; return JSON.stringify(o); } catch (e) { return t; } };
        const ultima = (await C.copiasAuto(id)).find((c) => c.tipo === tipo);
        if (ultima && sinFecha(await C.leerCopiaAuto(ultima.archivo)) === sinFecha(texto)) return null;
        const nombre = (limpiarNombre(datos.nombre) || "Partida") + " (" + TIPOS_AUTO[tipo] + ", " + fechaArchivo(datos.actualizada) + ") [" + limpiarNombre(id) + "].json";
        await escribirArchivo(d, nombre, texto);
        const viejas = (await C.copiasAuto(id)).filter((c) => c.tipo === tipo).slice(GUARDAR_AUTO);
        for (const c of viejas) await borrarArchivo(d, c.archivo);
        return nombre;
      },

      // Las de una partida, de la más nueva a la más vieja: [{ archivo, nombre, tipo, fecha }].
      async copiasAuto(id) {
        const d = await subcarpeta(CARPETA_AUTO, false), res = [], suyo = limpiarNombre(id);
        if (!d) return res;
        for await (const [n, h] of d.entries()) {
          const c = h.kind === "file" ? leerNombreAuto(n) : null;
          if (c && c.id === suyo) res.push(c);
        }
        return res.sort((a, b) => b.fecha.localeCompare(a.fecha) || a.archivo.localeCompare(b.archivo));
      },

      async leerCopiaAuto(archivo) {
        const d = await subcarpeta(CARPETA_AUTO, false);
        if (!d) return null;
        try { return JSON.stringify(JSON.parse(await textoDe(await d.getFileHandle(archivo)))); } catch (e) { return null; }
      },

      async borrarCopiasAuto(id) {
        const d = await subcarpeta(CARPETA_AUTO, false);
        if (d) for (const c of await C.copiasAuto(id)) await borrarArchivo(d, c.archivo);
      },
    };
    return C;
  }

  // ---- El almacén ----

  function crearAlmacen(op) {
    op = op || {};
    const base = op.base || "narrador";
    const ls = () => op.ls || window.localStorage;

    let db = null;
    const mem = new Map();
    let lugares = {};            // id de partida → "carpeta" (las demás están en el navegador)
    let datosActualizados = "";  // cuándo cambiaron por última vez preferencias, paquetes o lo aprendido
    let carpeta = null;          // crearCarpeta(...) o null
    let carpetaLista = false;    // con permiso y leída
    const sucias = new Set();
    let datosSucios = false;
    let cadena = Promise.resolve(), programado = false, vaciando = false;
    const errores = { chrome: null, carpeta: null };

    const A = {
      modo: "local",
      alCambiarEstado: null,   // (error | null) → la interfaz avisa si no se está guardando

      // ---- Leer y escribir (sincrónico: en modo chrome, sobre la memoria) ----

      leer(k) {
        if (A.modo === "local") return ls().getItem(k);
        return mem.has(k) ? mem.get(k) : null;
      },

      // En modo local, si no hay lugar, tira el error del navegador (como antes). En modo chrome no tira: si algo
      // falla al escribir en segundo plano, avisa con alCambiarEstado.
      escribir(k, v) {
        v = String(v);
        if (A.modo === "local") { ls().setItem(k, v); return; }
        if (mem.get(k) === v) return;
        mem.set(k, v);
        marcar(k);
      },

      quitar(k) {
        if (A.modo === "local") { ls().removeItem(k); return; }
        if (!mem.has(k)) return;
        mem.delete(k);
        marcar(k);
      },

      claves() {
        if (A.modo !== "local") return Array.from(mem.keys());
        const s = ls(), res = [];
        for (let i = 0; i < s.length; i++) res.push(s.key(i));
        return res;
      },

      // Lo que ocupa lugar en el navegador: [{ clave, tam }] (las partidas en la carpeta no cuentan).
      espacio() {
        return A.claves().filter((k) => A.modo === "local" || A.lugarDe(idDe(k)) !== "carpeta")
          .map((k) => ({ clave: k, tam: k.length + (A.leer(k) || "").length }));
      },

      // ---- Arranque ----

      // Pasa a la base de datos del navegador. Devuelve false si no se puede (queda en modo local, como antes).
      async iniciar() {
        try {
          const idb = op.idb || window.indexedDB;
          if (!idb) return false;
          db = await abrirBase(idb, base);
        } catch (e) { return false; }
        const datos = await leerTabla(db, TABLA), meta = await leerTabla(db, META);
        // Lo que había en la cajita chica se muda (y se borra de ahí solo cuando quedó escrito).
        const mudar = [];
        try {
          const s = ls();
          for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && k.startsWith("narrador.") && !datos.has(k)) mudar.push([k, s.getItem(k)]); }
        } catch (e) { /* sin cajita */ }
        if (mudar.length) {
          await escribirTabla(db, TABLA, mudar);
          for (const [k, v] of mudar) datos.set(k, v);
          for (const [k] of mudar) try { ls().removeItem(k); } catch (e) { /* queda */ }
          A.mudadas = mudar.length;
        }
        lugares = Object.assign({}, meta.get("lugares") || {});
        datosActualizados = meta.get("datosActualizados") || "";
        for (const [k, v] of datos) if (A.lugarDe(idDe(k)) !== "carpeta") mem.set(k, v);
        A.modo = "chrome";
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
        const dir = op.dir || meta.get("carpeta");
        if (dir) {
          carpeta = crearCarpeta(dir);
          try { if (await carpeta.permiso(false)) await conectar(); } catch (e) { /* queda sin permiso */ }
        }
        return true;
      },

      // ---- Lugares ----

      lugarDe(id) { return id != null && lugares[id] === "carpeta" ? "carpeta" : "chrome"; },

      // Para una partida nueva, antes de guardarla por primera vez.
      async ponerLugar(id, lugar) {
        if (lugar === "carpeta") lugares[id] = "carpeta"; else delete lugares[id];
        await escribirTabla(db, META, [["lugares", Object.assign({}, lugares)]]);
      },

      hayCarpetaPosible() { return A.modo === "chrome" && (typeof window.showDirectoryPicker === "function" || !!op.dir); },
      // null | { nombre, lista } (lista: con permiso y leída)
      carpeta() { return carpeta ? { nombre: carpeta.nombre, lista: carpetaLista } : null; },
      archivoDe(id) { return carpeta ? carpeta.archivoDe(PARTIDA + id) : null; },
      ultimaEnCarpeta() {
        const u = mem.get(ULTIMA);
        return !!u && lugares[u] === "carpeta";
      },

      // Elige carpeta (con el selector del navegador, o `dir` en las pruebas). Devuelve si cambiaron los datos
      // compartidos (preferencias, paquetes, lo aprendido): entonces conviene recargar la página.
      async elegirCarpeta(dir) {
        dir = dir || await window.showDirectoryPicker({ id: "narrador", mode: "readwrite" });
        await A.listo();
        carpeta = crearCarpeta(dir);
        carpetaLista = false;
        try { await escribirTabla(db, META, [["carpeta", dir]]); } catch (e) { /* (en las pruebas, una carpeta de mentira no se puede guardar) */ }
        if (!(await carpeta.permiso(true))) throw new Error("Sin permiso para usar la carpeta.");
        return conectar();
      },

      // Deja de usar la carpeta (solo si ya no hay partidas en ella; sus archivos quedan donde están).
      async olvidarCarpeta() {
        await A.listo();
        if (Object.keys(lugares).length) throw new Error("Todavía hay partidas en la carpeta (o en su papelera): primero movelas a Chrome o borralas de la papelera.");
        carpeta = null; carpetaLista = false;
        await escribirTabla(db, META, [["carpeta", undefined]]);
        ponerError("carpeta", null);
      },

      // Con un clic del jugador (el navegador lo pide así). Devuelve null si no dio permiso, "reintentado" si la
      // carpeta ya estaba leída (se vuelve a intentar guardar) o "conectada" si se acaba de leer.
      async darPermiso() {
        if (!carpeta) return null;
        if (!(await carpeta.permiso(true))) return null;
        if (carpetaLista) { A.reintentar(); return "reintentado"; }
        await conectar();
        return "conectada";
      },

      // Mueve una partida (y su copia de antes del cambio) a «chrome» o «carpeta»: primero la escribe en el lugar
      // nuevo, comprueba que quedó bien, y recién ahí la borra del anterior.
      async mover(id, destino) {
        await A.listo();
        if (A.lugarDe(id) === destino) return;
        if (destino === "carpeta" && !carpetaLista) throw new Error("La carpeta no está disponible.");
        if (destino === "chrome" && !carpetaLista) throw new Error("La carpeta no está disponible: no se puede leer la partida.");
        const claves = clavesDe(id).filter((k) => mem.has(k));
        const copia = new Map(claves.map((k) => [k, mem.get(k)]));
        if (destino === "carpeta") {
          for (const k of claves) {
            await carpeta.escribir(k, copia.get(k));
            if ((await carpeta.leer(k)) !== copia.get(k)) throw new Error("No se pudo comprobar la copia en la carpeta.");
          }
          lugares[id] = "carpeta";
          await escribirTabla(db, META, [["lugares", Object.assign({}, lugares)]]);
          await escribirTabla(db, TABLA, claves.map((k) => [k, undefined]));
        } else {
          await escribirTabla(db, TABLA, claves.map((k) => [k, copia.get(k)]));
          const vuelta = await leerTabla(db, TABLA);
          if (claves.some((k) => vuelta.get(k) !== copia.get(k))) throw new Error("No se pudo comprobar la copia en el navegador.");
          delete lugares[id];
          await escribirTabla(db, META, [["lugares", Object.assign({}, lugares)]]);
          for (const k of claves) await carpeta.escribir(k, null);
        }
        // Si se jugó mientras se movía, lo último se escribe ahora en el lugar nuevo.
        for (const k of claves) if (mem.get(k) !== copia.get(k)) sucias.add(k);
        A.reintentar();
      },

      // ---- Escritura en segundo plano ----

      hayPendientes() { return programado || vaciando || sucias.size > 0 || datosSucios; },
      error() { return errores.carpeta || errores.chrome; },

      // Espera a que todo lo cambiado quede escrito (o falle).
      async listo() {
        do { await cadena; } while (programado);
      },

      reintentar() { if (sucias.size || datosSucios) programar(); },

      // ---- Copias automáticas (solo con la carpeta lista; las pide la interfaz para las partidas que están ahí) ----

      // tipo: "abrir" | "sesion". Devuelve el nombre del archivo, o null si no hay carpeta.
      copiaAuto(id, tipo, texto) { return carpetaLista ? enCadena(() => carpeta.copiaAuto(id, tipo, texto)) : Promise.resolve(null); },
      copiasAuto(id) { return carpetaLista ? enCadena(() => carpeta.copiasAuto(id)) : Promise.resolve([]); },
      leerCopiaAuto(archivo) { return carpetaLista ? enCadena(() => carpeta.leerCopiaAuto(archivo)) : Promise.resolve(null); },
      borrarCopiasAuto(id) { return carpetaLista ? enCadena(() => carpeta.borrarCopiasAuto(id)) : Promise.resolve(); },

      cerrar() { if (db) db.close(); },
    };

    // Las tareas con la carpeta van en fila, después de lo que se esté guardando (un error no frena a las que siguen).
    function enCadena(fn) {
      const p = cadena.then(fn);
      cadena = p.catch(() => {});
      return p;
    }

    function marcar(k) {
      sucias.add(k);
      if (esCompartida(k)) { datosSucios = true; datosActualizados = new Date().toISOString(); }
      programar();
    }

    function programar() {
      if (programado) return;
      programado = true;
      cadena = cadena.then(() => new Promise((r) => setTimeout(r, 20))).then(() => { programado = false; return vaciar(); });
    }

    function ponerError(lugar, e) {
      const antes = A.error();
      errores[lugar] = e ? { lugar, nombre: e.name || "", mensaje: e.message || String(e) } : null;
      const ahora = A.error();
      if ((antes === null) !== (ahora === null) || (antes && ahora && antes.lugar !== ahora.lugar) ) { if (A.alCambiarEstado) A.alCambiarEstado(ahora); }
    }

    async function vaciar() {
      vaciando = true;
      try { await vaciarYa(); } finally { vaciando = false; }
    }

    async function vaciarYa() {
      const claves = Array.from(sucias), datos = datosSucios;
      sucias.clear(); datosSucios = false;
      const aCarpeta = claves.filter((k) => A.lugarDe(idDe(k)) === "carpeta");
      const aChrome = claves.filter((k) => A.lugarDe(idDe(k)) !== "carpeta");
      if (aChrome.length || datos) {
        try {
          await escribirTabla(db, TABLA, aChrome.map((k) => [k, mem.has(k) ? mem.get(k) : undefined]));
          if (datos) await escribirTabla(db, META, [["datosActualizados", datosActualizados]]);
          ponerError("chrome", null);
        } catch (e) { for (const k of aChrome) sucias.add(k); ponerError("chrome", e); }
      }
      if (aCarpeta.length || (datos && carpeta)) {
        try {
          if (!carpetaLista) { const e = new Error("Falta el permiso para usar la carpeta."); e.name = "NotAllowedError"; throw e; }
          for (const k of aCarpeta) await carpeta.escribir(k, mem.has(k) ? mem.get(k) : null);
          if (datos) await carpeta.escribirDatos(datosActualizados, compartidas());
          ponerError("carpeta", null);
        } catch (e) {
          for (const k of aCarpeta) if (!sucias.has(k)) sucias.add(k);
          if (datos) datosSucios = true;
          ponerError("carpeta", e);
        }
      }
      // Una partida borrada del todo (ella, su copia y su lugar en la papelera) deja de tener lugar.
      let cambio = false;
      for (const k of aCarpeta) {
        const id = idDe(k);
        if (lugares[id] && clavesDe(id).every((k2) => !mem.has(k2) && !sucias.has(k2))) { delete lugares[id]; cambio = true; }
      }
      if (cambio) try { await escribirTabla(db, META, [["lugares", Object.assign({}, lugares)]]); } catch (e) { /* se reintenta con el próximo cambio */ }
    }

    function compartidas() {
      const o = {};
      for (const [k, v] of mem) if (esCompartida(k)) o[k] = v;
      return o;
    }

    // Lee la carpeta y la suma a lo que hay. Si una partida está en los dos lugares, queda la más nueva (la otra no
    // se toca). Si los datos compartidos de la carpeta son más nuevos (de otra compu), se usan esos y devuelve true.
    async function conectar() {
      const leido = await carpeta.leerTodo();
      const ids = new Set();
      for (const k of leido.claves.keys()) ids.add(idDe(k));
      const ganan = new Set(), aBorrar = [];
      for (const id of ids) {
        const ks = clavesDe(id), kp = ks[0], fp = leido.claves.get(kp);
        const eraCarpeta = lugares[id] === "carpeta";
        let gana;
        if (eraCarpeta) gana = true;
        else if (fp != null) gana = !mem.has(kp) || fechaDe(fp) > fechaDe(mem.get(kp));
        else gana = ks.every((k) => !mem.has(k));   // solo la copia o la papelera: si en el navegador no hay nada de esa partida
        if (!gana) continue;
        ganan.add(id);
        lugares[id] = "carpeta";
        for (const [k, f] of ks.map((k) => [k, leido.claves.get(k)])) {
          if (f != null) { if (!eraCarpeta && mem.has(k)) aBorrar.push(k); mem.set(k, f); }
          else if (!eraCarpeta && mem.has(k)) { await carpeta.escribir(k, mem.get(k)); aBorrar.push(k); }   // la copia que estaba en el navegador va con su partida
          else if (eraCarpeta) mem.delete(k);
        }
      }
      // Las que figuraban en la carpeta pero ya no están (se borraron o se movieron a mano): se olvidan.
      for (const id of Object.keys(lugares)) if (!ganan.has(id)) { delete lugares[id]; for (const k of clavesDe(id)) mem.delete(k); }
      if (aBorrar.length) await escribirTabla(db, TABLA, aBorrar.map((k) => [k, undefined]));
      await escribirTabla(db, META, [["lugares", Object.assign({}, lugares)]]);
      carpetaLista = true;
      let cambiaron = false;
      const d = leido.datos, suya = d ? String(d.actualizado || "") : "";
      if (d && suya > datosActualizados) {
        const pares = [];
        for (const k of Object.keys(compartidas())) if (!(k in d.datos)) { mem.delete(k); pares.push([k, undefined]); }
        for (const [k, v] of Object.entries(d.datos)) if (esCompartida(k) && typeof v === "string") { mem.set(k, v); pares.push([k, v]); }
        datosActualizados = suya;
        await escribirTabla(db, TABLA, pares);
        await escribirTabla(db, META, [["datosActualizados", datosActualizados]]);
        cambiaron = true;
      } else if (!d || suya < datosActualizados || !datosActualizados) datosSucios = true;
      ponerError("carpeta", null);
      A.reintentar();
      return cambiaron;
    }

    return A;
  }

  N.crearAlmacen = crearAlmacen;
  N.almacen = crearAlmacen();
  N.almacen.limpiarNombre = limpiarNombre;
})(Narrador);
