// Carga, guardado y combinación de paquetes de contenido (ver docs/formato-paquetes.md).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const U = N.utiles;
  const CLAVE_IMPORTADOS = "narrador.paquetes.importados";
  const CLAVE_EDITADOS = "narrador.paquetes.editados"; // versiones propias de paquetes que vienen con la app
  const FORMATO = 1;

  const P = {
    disponibles: new Map(), // id → { datos, origen: "app" | "importado", editado?, original? }
    cargas: [],             // promesas de los índices en curso
    errores: [],            // problemas al cargar archivos
  };

  // ---- Registro ----

  function registrar(datos, origen) {
    if (!U.esObjeto(datos) || !datos.id) throw new Error("El paquete no tiene id.");
    if (datos.formato !== FORMATO) throw new Error("El paquete '" + datos.id + "' usa el formato " + datos.formato + "; este motor entiende el formato " + FORMATO + ".");
    P.disponibles.set(datos.id, { datos, origen });
  }

  // Llamado por los archivos .js de paquetes: Narrador.paquete({...})
  N.paquete = function (datos) {
    try { registrar(datos, "app"); }
    catch (e) { P.errores.push(e.message); }
  };

  // Llamado por indice.js: Narrador.indice(["a.js", "b.js"]). Carga en orden.
  N.indice = function (archivos) {
    const actual = document.currentScript && document.currentScript.src;
    const base = actual ? actual.slice(0, actual.lastIndexOf("/") + 1) : "";
    const carga = (async () => {
      for (const a of archivos) {
        try { await P.cargarScript(base + a); }
        catch (e) { P.errores.push("No se pudo cargar el paquete " + a); }
      }
    })();
    P.cargas.push(carga);
  };

  P.cargarScript = function (url) {
    return new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = url;
      s.onload = () => ok();
      s.onerror = () => mal(new Error("No se pudo cargar " + url));
      document.head.appendChild(s);
    });
  };

  // Carga los índices que existan (los que falten se ignoran) y los paquetes importados.
  P.cargarTodo = async function (indices) {
    for (const i of indices) {
      try { await P.cargarScript(i); } catch (e) { /* índice opcional */ }
    }
    await Promise.all(P.cargas);
    P.leerImportados();
    P.leerEditados();
  };

  // ---- Importados (guardados en el navegador) ----

  // Acepta JSON puro o el envoltorio Narrador.paquete({...}); nunca ejecuta el archivo.
  P.desenvolver = function (texto) {
    let t = String(texto).trim().replace(/^﻿/, "");
    const m = /^Narrador\.paquete\s*\(([\s\S]*)\)\s*;?\s*$/.exec(t);
    if (m) t = m[1];
    return JSON.parse(t);
  };

  function leerAlmacen() {
    try { return JSON.parse(N.almacen.leer(CLAVE_IMPORTADOS) || "{}"); }
    catch (e) { return {}; }
  }

  P.leerImportados = function () {
    const guardados = leerAlmacen();
    for (const id of Object.keys(guardados)) {
      try { registrar(guardados[id], "importado"); }
      catch (e) { P.errores.push(e.message); }
    }
  };

  P.importar = function (texto) {
    const datos = P.desenvolver(texto);
    registrar(datos, "importado");
    const guardados = leerAlmacen();
    guardados[datos.id] = datos;
    N.almacen.escribir(CLAVE_IMPORTADOS, JSON.stringify(guardados));
    return datos;
  };

  P.borrarImportado = function (id) {
    const guardados = leerAlmacen();
    delete guardados[id];
    N.almacen.escribir(CLAVE_IMPORTADOS, JSON.stringify(guardados));
    const editados = leerEditadosAlmacen();
    if (editados[id]) { delete editados[id]; N.almacen.escribir(CLAVE_EDITADOS, JSON.stringify(editados)); }
    const d = P.disponibles.get(id);
    if (d && d.origen === "importado") P.disponibles.delete(id);
  };

  // ---- Creados y editados desde la app ----
  // Un paquete que viene con la app no se modifica en disco: la edición queda como "versión mía" en el navegador
  // y tapa al original (se puede restaurar). Un paquete nuevo, duplicado o importado se guarda como importado.

  function leerEditadosAlmacen() {
    try { return JSON.parse(N.almacen.leer(CLAVE_EDITADOS) || "{}"); }
    catch (e) { return {}; }
  }

  P.leerEditados = function () {
    const editados = leerEditadosAlmacen();
    for (const id of Object.keys(editados)) {
      try {
        const reg = P.disponibles.get(id);
        if (reg && reg.origen === "app") {
          if (!U.esObjeto(editados[id]) || editados[id].formato !== FORMATO) throw new Error("La versión propia de '" + id + "' no es válida.");
          P.disponibles.set(id, { datos: editados[id], origen: "app", editado: true, original: reg.datos });
        } else if (!reg) {
          registrar(editados[id], "importado"); // el original no está en esta instalación: queda como paquete propio
        }
      } catch (e) { P.errores.push(e.message); }
    }
  };

  P.idValido = function (id) { return /^[a-z0-9][a-z0-9_-]*$/.test(String(id)); };

  // Guarda el paquete tal como quedó en el editor (conserva su id). Falla si el navegador no deja guardar.
  P.guardarEdicion = function (datos) {
    if (!U.esObjeto(datos) || !datos.id) throw new Error("El paquete no tiene id.");
    if (datos.formato !== FORMATO) throw new Error("El formato tiene que ser " + FORMATO + ".");
    const copia = U.clonar(datos);
    const reg = P.disponibles.get(copia.id);
    if (reg && reg.origen === "app") {
      const editados = leerEditadosAlmacen();
      editados[copia.id] = copia;
      N.almacen.escribir(CLAVE_EDITADOS, JSON.stringify(editados));
      P.disponibles.set(copia.id, { datos: copia, origen: "app", editado: true, original: reg.original || reg.datos });
    } else {
      const guardados = leerAlmacen();
      guardados[copia.id] = copia;
      N.almacen.escribir(CLAVE_IMPORTADOS, JSON.stringify(guardados));
      registrar(copia, "importado");
    }
    return copia;
  };

  // Vuelve un paquete de la app a su versión original.
  P.restaurar = function (id) {
    const reg = P.disponibles.get(id);
    if (!reg || !reg.editado) return;
    const editados = leerEditadosAlmacen();
    delete editados[id];
    N.almacen.escribir(CLAVE_EDITADOS, JSON.stringify(editados));
    P.disponibles.set(id, { datos: reg.original, origen: "app" });
  };

  P.nuevo = function (id, nombre) {
    if (!P.idValido(id)) throw new Error("El id solo puede tener minúsculas sin tildes, números, guiones y guion bajo (ej. mis-tablas).");
    if (P.disponibles.has(id)) throw new Error("Ya hay un paquete con el id '" + id + "'.");
    return P.guardarEdicion({
      formato: FORMATO, id, nombre: nombre || id, nombre_corto: nombre || id, version: "1.0.0", idioma: "es", licencia: "", requiere: [],
      opciones: {}, estado: { valores: {}, listas: {} }, tablas: {}, procedimientos: {}, textos: {}, reformulaciones: {}, interprete: { atajos: [] },
    });
  };

  // Copia propia de un paquete (de la app, importado o propio) con otro id.
  P.duplicar = function (id, idNuevo, nombre) {
    const reg = P.disponibles.get(id);
    if (!reg) throw new Error("No existe el paquete '" + id + "'.");
    if (!P.idValido(idNuevo)) throw new Error("El id solo puede tener minúsculas sin tildes, números, guiones y guion bajo (ej. basico-mio).");
    if (P.disponibles.has(idNuevo)) throw new Error("Ya hay un paquete con el id '" + idNuevo + "'.");
    const copia = U.clonar(reg.datos);
    copia.id = idNuevo;
    copia.nombre = nombre || (reg.datos.nombre || id) + " (copia)";
    copia.reemplaza = reg.datos.reemplaza || id;
    return P.guardarEdicion(copia);
  };

  // El archivo listo para poner en paquetes/ o importar en otro navegador.
  P.exportar = function (id) {
    const reg = P.disponibles.get(id);
    if (!reg) throw new Error("No existe el paquete '" + id + "'.");
    return "Narrador.paquete(" + JSON.stringify(reg.datos, null, 1) + ");\n";
  };

  // Orden por defecto (los paquetes de una partida nueva): todos los disponibles, cada uno después de los que requiere.
  // Un paquete con `apagado_en_partidas_nuevas` queda afuera, salvo que otro de la lista lo requiera.
  P.ordenPorDefecto = function () {
    const ids = Array.from(P.disponibles.keys()).filter((id) => P.disponibles.get(id).datos.apagado_en_partidas_nuevas !== true);
    const res = [], visto = new Set();
    function visitar(id, pila) {
      if (visto.has(id) || pila.has(id) || !P.disponibles.has(id)) return;
      pila.add(id);
      for (const r of P.disponibles.get(id).datos.requiere || []) visitar(r, pila);
      visto.add(id);
      res.push(id);
    }
    ids.forEach((id) => visitar(id, new Set()));
    return res;
  };

  // Paquetes con `activar_en_partidas_existentes`: se suman solos, una sola vez, a la lista de paquetes de una partida
  // (`lista`, de menor a mayor prioridad) justo antes del primero que los requiere, o al final si ninguno. `sumados` (de la
  // partida) recuerda cuáles ya se vieron, así el que el jugador destilda no vuelve. Devuelve los ids que se sumaron.
  P.sumarNuevos = function (lista, sumados) {
    const nuevos = [];
    for (const [id, reg] of P.disponibles) {
      if (reg.datos.activar_en_partidas_existentes !== true || sumados.includes(id)) continue;
      sumados.push(id);
      if (lista.includes(id)) continue;
      const i = lista.findIndex((x) => P.disponibles.has(x) && (P.disponibles.get(x).datos.requiere || []).includes(id));
      if (i >= 0) lista.splice(i, 0, id); else lista.push(id);
      nuevos.push(id);
    }
    return nuevos;
  };

  // ---- Combinación ----

  // Une los paquetes activos en un solo "contenido". El último en la lista gana.
  P.combinar = function (ids) {
    const lista = [], faltan = [];
    for (const id of ids) {
      const reg = P.disponibles.get(id);
      if (reg) lista.push(reg.datos); else faltan.push("Falta el paquete '" + id + "'.");
    }
    const c = P.combinarDatos(lista, ids);
    c.avisos.unshift(...faltan);
    return c;
  };

  // Igual, pero con los datos a mano (el editor revisa un paquete sin haberlo guardado).
  P.combinarDatos = function (lista, ids) {
    ids = ids || lista.map((d) => d.id);
    const c = {
      paquetes: [], tablas: {}, procedimientos: {}, textos: {}, opciones: {}, reformulaciones: {},
      estado: { valores: {}, listas: {} },
      interprete: { por_defecto: null, intenciones: [], atajos: [], fichas: null, sugerencias: [] },
      ayuda: { guias: {}, tutoriales: {}, sugerencias: [] },
      interpretacion: { guias: [], ganchos: [], inspiracion: [] },
      al_cerrar_escena: [],
      avisos: [],
    };
    const sombras = new Map();
    for (const d of lista) {
      c.paquetes.push(d);
      for (const r of d.requiere || []) {
        // Una copia propia (`reemplaza`) cumple lo que pedía el paquete original.
        if (!ids.includes(r) && !lista.some((x) => x.reemplaza === r)) c.avisos.push("'" + d.id + "' requiere el paquete '" + r + "', que no está activo.");
      }
      for (const [k, t] of Object.entries(d.tablas || {})) {
        try { c.tablas[k] = normalizarTabla(k, t, d.id, c.avisos); }
        catch (e) { c.avisos.push("Tabla '" + k + "' (" + d.id + "): " + e.message); }
      }
      for (const [k, v] of Object.entries(d.procedimientos || {})) c.procedimientos[k] = Object.assign({ id: k, paquete: d.id }, v);
      // Procedimientos que corren cada vez que se cierra una escena (venga de donde venga el cierre). Se suman los de todos los paquetes.
      for (const id of [].concat(d.al_cerrar_escena || [])) if (id && !c.al_cerrar_escena.includes(id)) c.al_cerrar_escena.push(String(id));
      for (const [k, v] of Object.entries(d.textos || {})) c.textos[k] = Array.isArray(v) ? v : [v];
      for (const [k, v] of Object.entries(d.opciones || {})) c.opciones[k] = Object.assign({ id: k, paquete: d.id }, v);
      for (const [k, v] of Object.entries(d.reformulaciones || {})) c.reformulaciones[k] = Object.assign({ id: k, paquete: d.id }, v);
      const est = d.estado || {};
      for (const [k, v] of Object.entries(est.valores || {})) c.estado.valores[k] = Object.assign({ id: k, paquete: d.id }, v);
      for (const [k, v] of Object.entries(est.listas || {})) {
        const previa = c.estado.listas[k] || { id: k, campos: {} };
        const campos = Object.assign({}, previa.campos);
        for (const [ck, cv] of Object.entries(v.campos || {})) campos[ck] = normalizarCampo(ck, cv);
        // Las tiradas sugeridas (fichas y mapa) recuerdan de qué paquete vienen: así una `intencion` repetida en
        // otro paquete usa la de este (ver N.interprete.buscar). Son copias: los datos del paquete no se tocan.
        const conPaquete = (as) => Array.isArray(as) ? as.map((a) => U.esObjeto(a) ? Object.assign({ paquete: d.id }, a) : a) : as;
        const extra = { campos };
        // `mostrar` e `inferir` se suman campo por campo, y `orden` agrega al final los campos que todavía no nombraba:
        // así un paquete suma campos a una lista de otro (ej. Exploración el campo Lugar a los Marcadores del Básico) sin pisar sus reglas.
        if (v.mostrar && previa.mostrar) extra.mostrar = Object.assign({}, previa.mostrar, v.mostrar);
        if (v.inferir && previa.inferir) extra.inferir = Object.assign({}, previa.inferir, v.inferir);
        if (Array.isArray(v.orden) && Array.isArray(previa.orden)) extra.orden = previa.orden.concat(v.orden.filter((x) => !previa.orden.includes(x)));
        if (v.absorbe && previa.absorbe) extra.absorbe = [].concat(previa.absorbe, v.absorbe);
        // Las tiradas sugeridas también se suman: así un paquete agrega botones a la ficha de una lista de otro (ej. PNJ a los PNJ del Básico).
        if (v.acciones) extra.acciones = [].concat(previa.acciones || [], conPaquete(v.acciones));
        if (U.esObjeto(v.mapa) && v.mapa.al_llegar_acciones) extra.mapa = Object.assign({}, v.mapa, { al_llegar_acciones: conPaquete(v.mapa.al_llegar_acciones) });
        c.estado.listas[k] = Object.assign({}, previa, v, extra);
      }
      const int = d.interprete || {};
      if (int.por_defecto) c.interprete.por_defecto = int.por_defecto;
      for (const it0 of int.intenciones || []) {
        const it = Object.assign({ paquete: d.id }, it0);
        const i = c.interprete.intenciones.findIndex((x) => x.id === it.id);
        if (i >= 0) {
          // La que pierde no se borra: queda «a la sombra» con otro id («pregunta@basico»). El texto escrito no la usa
          // (va siempre a la que gana), pero los botones de su propio paquete sí (ver N.interprete.buscar).
          const vieja = c.interprete.intenciones[i];
          if (vieja.paquete) sombras.set(vieja.id + "@" + vieja.paquete, Object.assign({}, vieja, { id: vieja.id + "@" + vieja.paquete, base: vieja.id, sombra: true, oculta: true }));
          c.interprete.intenciones[i] = it;
        } else c.interprete.intenciones.push(it);
      }
      for (const a of int.atajos || []) c.interprete.atajos.push(Object.assign({ paquete: d.id }, a));
      if (int.fichas) c.interprete.fichas = int.fichas;
      for (const s of int.sugerencias || []) c.interprete.sugerencias.push(s);
      // Pistas para interpretar: las guías de preguntas se suman (una con el mismo id reemplaza a la anterior); las tiradas extra se juntan.
      const interp = d.interpretacion || {};
      for (const g of interp.guias || []) {
        const nueva = Object.assign({ paquete: d.id }, g);
        const i = nueva.id ? c.interpretacion.guias.findIndex((x) => x.id === nueva.id) : -1;
        if (i >= 0) c.interpretacion.guias[i] = nueva; else c.interpretacion.guias.push(nueva);
      }
      for (const g of interp.ganchos || []) {
        const nueva = Object.assign({ paquete: d.id }, g);
        const i = nueva.id ? c.interpretacion.ganchos.findIndex((x) => x.id === nueva.id) : -1;
        if (i >= 0) c.interpretacion.ganchos[i] = nueva; else c.interpretacion.ganchos.push(nueva);
      }
      for (const t of interp.inspiracion || []) if (!c.interpretacion.inspiracion.includes(t)) c.interpretacion.inspiracion.push(t);
      // Ayuda: la guía es una por paquete; los tutoriales comparten espacio de nombres (gana el último); los avisos se suman.
      const ay = d.ayuda || {};
      if (U.esObjeto(ay.guia) && Object.keys(ay.guia).length) c.ayuda.guias[d.id] = ay.guia;
      for (const [k, v] of Object.entries(ay.tutoriales || {})) c.ayuda.tutoriales[k] = Object.assign({ id: k, paquete: d.id }, v);
      for (const s of ay.sugerencias || []) c.ayuda.sugerencias.push(Object.assign({ paquete: d.id }, s));
    }
    for (const s of sombras.values()) c.interprete.intenciones.push(s);
    quitarJuntados(c);
    agregarPropias(c);
    validarReferencias(c);
    return c;
  };

  // Un campo `relaciones` con `junta` reemplaza a otros campos de su lista (ej. «Relación con el PJ», «Amigos / aliados» y
  // «Enemigos» → «Relaciones»): esos campos desaparecen de la lista, los declare el paquete que los declare (así un campo
  // viejo no vuelve aunque lo declare otro paquete activo). Sus datos se pasan al campo nuevo al abrir la partida (Partida.convertirRelaciones).
  function quitarJuntados(c) {
    for (const def of Object.values(c.estado.listas)) {
      const campos = def.campos || {};
      for (const cd of Object.values(campos)) {
        if (cd.tipo !== "relaciones") continue;
        for (const j of [].concat(cd.junta || [])) {
          const ck = j && j.campo;
          if (ck && campos[ck] && campos[ck].tipo !== "relaciones") delete campos[ck];
        }
      }
    }
  }

  // ---- Lo propio del programa (no es de ningún paquete) ----
  // Dos intenciones que existen siempre, con cualquier combinación de paquetes (si un paquete define una con el mismo id, gana el paquete):
  //  · «Pregunta abierta»: el texto es una pregunta (empieza con qué, cómo, dónde…) pero ninguna herramienta lo reconoce con
  //    convicción suficiente para tirar en una tabla (pesa menos que las intenciones de los paquetes, y en un empate pierde),
  //    así que el programa le pregunta al jugador cómo responderla. No tira nada por su cuenta.
  //    Ofrece las intenciones de los paquetes marcadas `ofrecer_en_abierta`, las tablas más cercanas a la frase y «Otra…» (la lista de corregir la etiqueta).
  //  · «Tirar en una tabla por nombre»: pedir cualquier tabla de los paquetes escribiendo su nombre.
  // Los patrones están en castellano (el idioma de la app); los textos que ve el jugador los puede reemplazar un paquete.
  function agregarPropias(c) {
    const lista = c.interprete.intenciones;
    const tiene = (id) => lista.some((x) => x.id === id);
    if (!tiene("abierta")) {
      lista.push({
        id: "abierta", texto: "Pregunta abierta (elegís cómo)", procedimiento: "pregunta_abierta", peso: 2,
        patrones: ["^(que|cual|cuales|como|cuanto|cuanta|cuantos|cuantas|quien|quienes|donde|adonde|cuando|por que|para que)\\b"],
      });
    }
    if (!tiene("tabla")) {
      lista.push({
        id: "tabla", texto: "Tirar en una tabla por nombre", procedimiento: "{tabla}", peso: 3, oculta: true,
        patrones: ["^(tira|tirar|tiro|tirame|consulta|consultar)\\b"],
        parametros: { tabla: { texto: "Tabla", catalogo: true } },
      });
    }
    if (!c.procedimientos.pregunta_abierta) {
      const ofrecidas = lista.filter((i) => i.ofrecer_en_abierta && i.procedimiento && !i.sombra).map((i) => ({ id: i.procedimiento, texto: i.texto, aprender: { intencion: i.id } }));
      c.procedimientos.pregunta_abierta = {
        id: "pregunta_abierta", nombre: "Pregunta abierta",
        pasos: [
          { preguntar: "abierta.como", guardar: "op",
            proponer: { texto: "entrada.texto", cantidad: 3, tablas: { intencion: "tabla", parametro: "tabla" } },
            otra: { texto: "Otra…", ayuda: "Elegí de la lista cómo resolverlo (la próxima vez con una frase parecida se usa directo):", intencion: "tabla", parametro: "tabla", intenciones: true },
            opciones: ofrecidas },
          { si: "vacio(op)", entonces: [{ decir: "abierta.reformular", tipo: "ayuda" }] },
          { si: "!vacio(op)", entonces: [{ llamar: "{op}" }] },
        ],
      };
    }
    if (!c.textos["abierta.como"]) c.textos["abierta.como"] = ["No estoy seguro de cómo responder esto. ¿Cómo lo resuelvo?"];
    if (!c.textos["abierta.reformular"]) c.textos["abierta.reformular"] = ["Probá reformularla como una pregunta de sí o no (por ejemplo: «¿Hay…?», «¿Está…?»)."];
  }

  // Campo de una lista (ej. la relación de un PNJ). `valores` acepta textos o { id, texto }.
  function normalizarCampo(id, def) {
    const d = Object.assign({ id, texto: id }, def);
    const norm = (v) => (U.esObjeto(v) ? Object.assign({}, v, { id: String(v.id), texto: v.texto || String(v.id) }) : { id: String(v), texto: String(v) });
    if (Array.isArray(def.valores)) d.valores = def.valores.map(norm);
    // Campo `relaciones`: los `niveles` (ej. Aliado … Enemigo) son los valores de cada fila; no son `valores` a propósito,
    // para que no se lo tome por un desplegable de un solo valor.
    if (Array.isArray(def.niveles)) d.niveles = def.niveles.map(norm);
    return d;
  }

  // ---- Normalización de tablas ----
  // Todas las formas se llevan a: tabla.entradas (simple) o tabla.celdasN[clave] (cruzada),
  // donde cada celda normalizada es { modo: "rangos", entradas } o { modo: "condicion", valores }.

  function normalizarEntrada(e, i) {
    if (typeof e === "string") return { id: String(i + 1), texto: e, rango: [i + 1, i + 1] };
    const n = Object.assign({}, e);
    n.id = e.id !== undefined ? String(e.id) : String(i + 1);
    if (e.rango !== undefined) n.rango = U.leerRango(e.rango);
    return n;
  }

  function normalizarSimple(def, dado) {
    if (Array.isArray(def.lista)) return def.lista.map((t, i) => ({ id: String(i + 1), texto: t, rango: [i + 1, i + 1] }));
    if (Array.isArray(def.entradas)) return def.entradas.map(normalizarEntrada);
    throw new Error("le faltan 'entradas' o 'lista'");
  }

  function normalizarEje(eje) {
    return Object.assign({}, eje, {
      texto: eje.texto || eje.id,
      valores: (eje.valores || []).map((v) =>
        U.esObjeto(v)
          ? Object.assign({}, v, { id: String(v.id), texto: v.texto || String(v.id) })
          : { id: String(v), texto: String(v), numerico: typeof v === "number" }
      ),
    });
  }

  // Revisa que una tabla de rangos cubra el dado completo sin huecos ni superposiciones.
  function revisarCobertura(nombre, entradas, dado, avisos) {
    const ext = U.extremosDado(dado);
    if (!ext) return;
    const usados = new Map();
    for (const e of entradas) {
      if (!e.rango) continue;
      for (let n = e.rango[0]; n <= e.rango[1]; n++) {
        if (usados.has(n)) avisos.push(nombre + ": el " + n + " aparece en '" + usados.get(n) + "' y en '" + e.texto + "'.");
        usados.set(n, e.texto);
      }
    }
    const faltan = [];
    for (let n = ext[0]; n <= ext[1]; n++) if (!usados.has(n)) faltan.push(n);
    if (faltan.length) avisos.push(nombre + ": no hay resultado para " + faltan.slice(0, 10).join(", ") + (faltan.length > 10 ? "…" : "") + ".");
  }

  // De qué habla lo que sale de una tabla, para interpretarlo con IA (`tipo_interpretacion`, opcional). Un tipo nuevo se
  // suma acá: lo ofrece el editor y lo manda js/consulta.js.
  P.TIPOS_INTERPRETACION = [{ id: "persona", texto: "Persona" }, { id: "gancho", texto: "Gancho" }];

  function normalizarTabla(id, def, paquete, avisos) {
    const t = Object.assign({}, def, { id, paquete, nombre: def.nombre || id });
    if (t.tipo_interpretacion && !P.TIPOS_INTERPRETACION.some((x) => x.id === t.tipo_interpretacion)) {
      avisos.push("Tabla '" + t.nombre + "' (" + paquete + "): el tipo de interpretación '" + t.tipo_interpretacion + "' no existe (" + P.TIPOS_INTERPRETACION.map((x) => x.id).join(", ") + "). Se usa sin tipo.");
      delete t.tipo_interpretacion;
    }
    t.dado = def.dado || "d100";
    if (t.dado !== "pesos" && !U.leerDado(t.dado)) throw new Error("dado inválido '" + t.dado + "'");
    const etiqueta = "Tabla '" + t.nombre + "' (" + paquete + ")";

    if (def.tipo === "simple") {
      t.entradas = normalizarSimple(def, t.dado);
      if (t.dado !== "pesos") revisarCobertura(etiqueta, t.entradas, t.dado, avisos);
      return t;
    }
    if (def.tipo !== "cruzada") throw new Error("tipo desconocido '" + def.tipo + "'");

    t.ejes = (def.ejes || []).map(normalizarEje);
    if (!t.ejes.length) throw new Error("una tabla cruzada necesita 'ejes'");
    t.resultados = (def.resultados || []).map(normalizarEntrada);
    t.celdasN = {};

    // Todas las combinaciones de valores de los ejes.
    let claves = [[]];
    for (const eje of t.ejes) {
      const nuevas = [];
      for (const c of claves) for (const v of eje.valores) nuevas.push(c.concat(v.id));
      claves = nuevas;
    }

    for (const combo of claves) {
      const clave = combo.join("|");
      const nombreCelda = etiqueta + " [" + combo.join(" × ") + "]";
      let crudo = def.celdas;
      for (const v of combo) crudo = crudo && U.esObjeto(crudo) ? crudo[v] : undefined;

      if (Array.isArray(crudo)) {
        // Forma (i): números de la celda + resultados con condición.
        t.celdasN[clave] = { modo: "condicion", valores: crudo };
      } else if (U.esObjeto(crudo) && (crudo.lista || crudo.entradas)) {
        // Forma (ii): cada celda es una tabla simple.
        const entradas = normalizarSimple(crudo, t.dado);
        revisarCobertura(nombreCelda, entradas, t.dado, avisos);
        t.celdasN[clave] = { modo: "rangos", entradas };
      } else if (t.ejes.length === 1 && t.resultados.some((r) => r.rangos)) {
        // Forma (iii): cada resultado dice su rango en cada columna.
        const entradas = [];
        for (const r of t.resultados) {
          const rg = U.leerRango(r.rangos ? r.rangos[combo[0]] : null);
          if (rg) entradas.push(Object.assign({}, r, { rango: rg }));
        }
        revisarCobertura(nombreCelda, entradas, t.dado, avisos);
        t.celdasN[clave] = { modo: "rangos", entradas };
      } else {
        avisos.push(nombreCelda + ": falta la celda.");
      }
    }
    return t;
  }

  // Avisos sobre referencias rotas y expresiones mal escritas.
  // Lugares a los que puede apuntar un paso de tutorial (`donde`) y vistas que puede abrir (`abrir`). Ver docs/formato-paquetes.md.
  const DONDE_FIJOS = ["entrada", "atajos", "diario", "panel", "escena"];
  const DONDE_CON_VALOR = ["seccion", "atajo", "menu", "accion", "css"];
  const ABRIR_FIJOS = ["tablas", "paquetes", "opciones", "ayuda", "guias", "partidas", "mazmorra", "conexiones", "cerrar"];
  const ABRIR_CON_VALOR = ["mapa", "generar-mapa"];
  const EVENTOS_AYUDA = ["inicio", "partida-nueva", "mapa-abierto", "mapa-generado", "ubicacion-cambiada"];

  function validarAyuda(c) {
    const ay = c.ayuda;
    for (const [id, t] of Object.entries(ay.tutoriales)) {
      const donde = "Ayuda, tutorial '" + id + "'";
      if (!Array.isArray(t.pasos) || !t.pasos.length) { c.avisos.push(donde + ": no tiene pasos."); continue; }
      t.pasos.forEach((p, i) => {
        const en = donde + ", paso " + (i + 1);
        if (!p || (!p.texto && !p.titulo)) c.avisos.push(en + ": no tiene texto.");
        const [tipo, ...resto] = String((p && p.donde) || "").split(":");
        const valor = resto.join(":");
        if (p && p.donde && !DONDE_FIJOS.includes(tipo) && !(DONDE_CON_VALOR.includes(tipo) && valor)) c.avisos.push(en + ": «donde» '" + p.donde + "' no se entiende (" + DONDE_FIJOS.concat(DONDE_CON_VALOR.map((x) => x + ":…")).join(", ") + ").");
        if (p && p.donde && tipo === "seccion" && valor && !/^(escena|contexto|conexiones)$/.test(valor) && !/^(lista|valores):/.test(valor)) c.avisos.push(en + ": la sección '" + valor + "' tiene que ser lista:<id>, valores:<paquete>, escena, contexto o conexiones.");
        if (p && p.donde && tipo === "seccion" && /^lista:/.test(valor) && !c.estado.listas[valor.slice(6)]) c.avisos.push(en + ": la lista '" + valor.slice(6) + "' no existe.");
        if (p && p.donde && tipo === "atajo" && !c.interprete.atajos.some((a) => a.texto === valor)) c.avisos.push(en + ": no hay un atajo llamado '" + valor + "'.");
        if (p && p.abrir) {
          const [ta, ...ra] = String(p.abrir).split(":");
          if (!ABRIR_FIJOS.includes(ta) && !(ABRIR_CON_VALOR.includes(ta) && ra.join(":"))) c.avisos.push(en + ": «abrir» '" + p.abrir + "' no se entiende.");
          if (ABRIR_CON_VALOR.includes(ta) && ra.length && !c.estado.listas[ra.join(":")]) c.avisos.push(en + ": la lista '" + ra.join(":") + "' no existe.");
        }
      });
    }
    // Eventos propios del paquete: los que sus procedimientos piden con el paso `ayuda_evento`.
    const propios = new Set();
    const buscar = (x) => {
      if (Array.isArray(x)) x.forEach(buscar);
      else if (U.esObjeto(x)) {
        if (typeof x.ayuda_evento === "string") propios.add(x.ayuda_evento);
        Object.values(x).forEach(buscar);
      }
    };
    buscar(c.procedimientos);
    ay.sugerencias.forEach((s, i) => {
      const en = "Ayuda, aviso " + (i + 1) + (s.id ? " ('" + s.id + "')" : "");
      const w = s.cuando || {};
      if (!s.texto) c.avisos.push(en + ": no tiene texto.");
      if (!w.procedimiento && !w.intencion && !w.evento) c.avisos.push(en + ": «cuando» tiene que decir un procedimiento, una intención o un evento.");
      if (w.procedimiento && !c.procedimientos[w.procedimiento]) c.avisos.push(en + ": el procedimiento '" + w.procedimiento + "' no existe.");
      if (w.intencion && !c.interprete.intenciones.some((x) => x.id === w.intencion)) c.avisos.push(en + ": la intención '" + w.intencion + "' no existe.");
      // Si algún procedimiento arma el nombre del evento con {expresiones}, no se puede saber cuáles existen: no se avisa.
      const calculado = [...propios].some((x) => x.includes("{"));
      if (w.evento && !EVENTOS_AYUDA.includes(w.evento) && !propios.has(w.evento) && !calculado) c.avisos.push(en + ": el evento '" + w.evento + "' no existe (" + EVENTOS_AYUDA.concat([...propios]).join(", ") + ").");
      if (s.lista_vacia && !c.estado.listas[s.lista_vacia]) c.avisos.push(en + ": la lista '" + s.lista_vacia + "' no existe.");
      if (s.tutorial && !ay.tutoriales[s.tutorial]) c.avisos.push(en + ": el tutorial '" + s.tutorial + "' no existe.");
      const g = ay.guias[s.paquete];
      if (s.guia && !(g && (g.secciones || []).some((x) => x && x.id === s.guia))) c.avisos.push(en + ": la guía de su paquete no tiene una sección con id '" + s.guia + "'.");
    });
    for (const [pid, g] of Object.entries(ay.guias)) {
      (g.secciones || []).forEach((s, i) => {
        if (s && s.tutorial && !ay.tutoriales[s.tutorial]) c.avisos.push("Ayuda, guía de '" + pid + "', sección " + (i + 1) + ": el tutorial '" + s.tutorial + "' no existe.");
      });
    }
  }

  // Pistas para interpretar (`interpretacion`): lo que nombran las guías y las tiradas extra tiene que existir.
  function validarPistas(c) {
    const lista = (x) => (x === undefined || x === null ? [] : [].concat(x).map(String));
    c.interpretacion.guias.forEach((g, i) => {
      const en = "Interpretación, guía " + (i + 1) + (g.id ? " ('" + g.id + "')" : "");
      const w = g.cuando || {};
      if (!Array.isArray(g.preguntas) || !g.preguntas.length) c.avisos.push(en + ": no tiene preguntas.");
      for (const t of lista(w.tabla)) if (!c.tablas[t]) c.avisos.push(en + ": la tabla '" + t + "' no existe.");
      for (const l of lista(w.lista)) if (!c.estado.listas[l]) c.avisos.push(en + ": la lista '" + l + "' no existe.");
      for (const x of lista(w.intencion)) if (!c.interprete.intenciones.some((y) => y.id === x)) c.avisos.push(en + ": la intención '" + x + "' no existe.");
      // El resultado se busca entre las entradas de las tablas nombradas (si hay una sola forma de saberlo).
      for (const t of lista(w.tabla)) {
        const tb = c.tablas[t];
        const ids = tb && Array.isArray(tb.entradas) ? tb.entradas.map((x) => x.id) : tb && Array.isArray(tb.resultados) ? tb.resultados.map((x) => x.id) : null;
        if (ids) for (const r of lista(w.resultado)) if (!ids.includes(r)) c.avisos.push(en + ": la tabla '" + t + "' no tiene un resultado '" + r + "'.");
      }
    });
    const RELACIONES = ["principal", "involucrado", "conexion", "escena"];
    c.interpretacion.ganchos.forEach((g, i) => {
      const en = "Interpretación, gancho " + (i + 1) + (g.id ? " ('" + g.id + "')" : "");
      const w = g.cuando || {};
      if (!Array.isArray(g.plantillas) || !g.plantillas.length) c.avisos.push(en + ": no tiene plantillas.");
      for (const l of lista(w.lista)) if (!c.estado.listas[l]) c.avisos.push(en + ": la lista '" + l + "' no existe.");
      for (const r of lista(w.relacion)) if (!RELACIONES.includes(r)) c.avisos.push(en + ": la relación '" + r + "' no existe (" + RELACIONES.join(", ") + ").");
    });
    for (const t of c.interpretacion.inspiracion) {
      if (!c.interprete.atajos.some((a) => a.texto === t)) c.avisos.push("Interpretación: no hay un atajo llamado '" + t + "' (se usa para «tirar más» en las pistas).");
    }
  }

  function validarReferencias(c) {
    const E = N.expresiones;
    validarAyuda(c);
    validarPistas(c);
    // `principal` de una acción (botón en naranja): true/false o una condición.
    const revisarPrincipal = (a, donde) => {
      if (a.principal === undefined || typeof a.principal === "boolean") return;
      if (typeof a.principal !== "string") { c.avisos.push(donde + ": 'principal' tiene que ser true, false o una condición."); return; }
      const err = E.validar(a.principal);
      if (err) c.avisos.push(donde + ": la condición 'principal' no se entiende (" + err + ").");
    };
    for (const [lk, l] of Object.entries(c.estado.listas)) {
      const gen = l.mapa && l.mapa.generador;
      if (gen) {
        if (!c.procedimientos[gen.procedimiento]) c.avisos.push("Lista '" + lk + "', generador de mapas: el procedimiento '" + (gen.procedimiento || "") + "' no existe.");
        if (gen.rio && gen.rio.procedimiento && !c.procedimientos[gen.rio.procedimiento]) c.avisos.push("Lista '" + lk + "', generador de mapas: el procedimiento del río '" + gen.rio.procedimiento + "' no existe.");
        const vt = ((l.campos || {})[gen.campo_terreno] || {}).valores || [];
        if (gen.mar && gen.mar.sigue !== undefined && !(typeof gen.mar.sigue === "number" && gen.mar.sigue >= 0 && gen.mar.sigue <= 1)) c.avisos.push("Lista '" + lk + "', generador de mapas: mar.sigue tiene que ser un número entre 0 y 1.");
        if (gen.mar && gen.mar.costa && !vt.some((v) => v.id === gen.mar.costa)) c.avisos.push("Lista '" + lk + "', generador de mapas: la costa '" + gen.mar.costa + "' no es un valor del terreno.");
        if (!(l.campos || {})[gen.campo_terreno]) c.avisos.push("Lista '" + lk + "', generador de mapas: el campo de terreno '" + (gen.campo_terreno || "") + "' no existe.");
      }
      // Descubrir al recorrer y acciones al llegar.
      const desc = l.mapa && l.mapa.descubrir;
      if (desc) {
        for (const k of ["al_llegar", "vecinas"]) if (desc[k] && ["terreno", "todo"].indexOf(desc[k]) < 0) c.avisos.push("Lista '" + lk + "', mapa: descubrir." + k + " tiene que ser 'terreno' o 'todo'.");
        const ct = desc.campo_terreno || (gen && gen.campo_terreno);
        if (!ct || !(l.campos || {})[ct]) c.avisos.push("Lista '" + lk + "', mapa: descubrir necesita un campo de terreno que exista.");
      }
      for (const a of (l.mapa && l.mapa.al_llegar_acciones) || []) {
        if (a.intencion && !a.procedimiento) {
          if (!(c.interprete.intenciones || []).some((x) => x.id === a.intencion)) c.avisos.push("Lista '" + lk + "', mapa, acción al llegar '" + (a.texto || "") + "': la intención '" + a.intencion + "' no existe.");
        } else if (!c.procedimientos[a.procedimiento]) c.avisos.push("Lista '" + lk + "', mapa, acción al llegar '" + (a.texto || "") + "': el procedimiento '" + (a.procedimiento || "") + "' no existe.");
        if (a.donde !== undefined && !["aqui", "todas"].includes(a.donde)) c.avisos.push("Lista '" + lk + "', mapa, acción al llegar '" + (a.texto || "") + "': 'donde' tiene que ser \"aqui\" o \"todas\".");
        if (a.si) { const err = N.expresiones.validar(a.si); if (err) c.avisos.push("Lista '" + lk + "', mapa, acción al llegar '" + (a.texto || "") + "': la condición 'si' no se entiende (" + err + ")."); }
        revisarPrincipal(a, "Lista '" + lk + "', mapa, acción al llegar '" + (a.texto || "") + "'");
      }
      if (l.mapa && U.esObjeto(l.mapa.mazmorra)) revisarPrincipal(l.mapa.mazmorra, "Lista '" + lk + "', mapa.mazmorra («Entrar en la mazmorra»)");
      const gz = l.mapa && U.esObjeto(l.mapa.mazmorra) && l.mapa.mazmorra.generar;
      if (gz) {
        const d = "Lista '" + lk + "', mapa.mazmorra.generar";
        if (!U.esObjeto(gz) || !c.procedimientos[gz.procedimiento]) c.avisos.push(d + ": el procedimiento '" + ((gz && gz.procedimiento) || "") + "' no existe.");
        else for (const [t, pr] of Object.entries(gz.desde || {})) if (!c.procedimientos[pr]) c.avisos.push(d + ", desde '" + t + "': el procedimiento '" + pr + "' no existe.");
        if (U.esObjeto(gz) && !Object.keys(gz.desde || {}).length) c.avisos.push(d + ": falta 'desde' (qué procedimiento se corre desde una salida de cada tipo: sala, pasillo, escalera).");
      }
      const pz = l.mapa && U.esObjeto(l.mapa.mazmorra) && l.mapa.mazmorra.puntos;
      if (pz) {
        const d = "Lista '" + lk + "', mapa.mazmorra.puntos";
        if (!U.esObjeto(pz)) c.avisos.push(d + ": tiene que ser un objeto ({ campos, dentro }).");
        else {
          for (const k of Object.keys(U.esObjeto(pz.campos) ? pz.campos : {})) if (!(l.campos || {})[k]) c.avisos.push(d + ": el campo '" + k + "' no existe.");
          if (pz.campos !== undefined && !U.esObjeto(pz.campos)) c.avisos.push(d + ": 'campos' tiene que ser un objeto (campo: valor).");
          if (pz.dentro && !(l.campos || {})[pz.dentro]) c.avisos.push(d + ": el campo '" + pz.dentro + "' (dentro) no existe.");
        }
      }
      for (const m of (l.mapa && Array.isArray(l.mapa.marcas) ? l.mapa.marcas : [])) {
        const d = "Lista '" + lk + "', mapa, marca '" + ((m && (m.texto || m.icono)) || "") + "'";
        if (!U.esObjeto(m) || !m.icono) { c.avisos.push(d + ": falta 'icono'."); continue; }
        if (!(l.campos || {})[m.campo]) c.avisos.push(d + ": el campo '" + (m.campo || "") + "' no existe.");
        if (!Array.isArray(m.valores) || !m.valores.length) c.avisos.push(d + ": falta 'valores' (una lista de valores del campo).");
      }
      const gm = l.mapa && l.mapa.generador && l.mapa.generador.mazmorras;
      if (gm) {
        const d = "Lista '" + lk + "', mapa, generador.mazmorras";
        if (!c.procedimientos[gm.procedimiento]) c.avisos.push(d + ": el procedimiento '" + (gm.procedimiento || "") + "' no existe.");
        if (gm.entrada && !c.procedimientos[gm.entrada]) c.avisos.push(d + ": el procedimiento de entrada '" + gm.entrada + "' no existe.");
        if (!Array.isArray(gm.opciones) || !gm.opciones.length || gm.opciones.some((x) => !U.esObjeto(x) || typeof x.prob !== "number" || !x.texto)) c.avisos.push(d + ": 'opciones' tiene que ser una lista de { texto, prob } (prob de 0 a 1).");
        if (gm.si) { const err = N.expresiones.validar(gm.si); if (err) c.avisos.push(d + ": la condición 'si' no se entiende (" + err + ")."); }
      }
      const gr = l.mapa && l.mapa.guia_rapida;
      if (gr && !gr.texto) c.avisos.push("Lista '" + lk + "', mapa: guia_rapida necesita un texto.");
      // Capacidad (ej. puntos de interés por tamaño de asentamiento): el campo del que sale el máximo y el que dice «dentro de» tienen que existir.
      const cap = l.capacidad;
      if (cap) {
        if (!(l.campos || {})[cap.campo]) c.avisos.push("Lista '" + lk + "', capacidad: el campo '" + (cap.campo || "") + "' no existe.");
        const cd = (l.campos || {})[cap.dentro];
        if (!cd || cd.tipo !== "lista" || cd.lista !== lk) c.avisos.push("Lista '" + lk + "', capacidad: 'dentro' tiene que ser un campo de esta lista que apunte a la misma lista (ej. «dentro»).");
        if (!U.esObjeto(cap.valores) || !Object.keys(cap.valores).length) c.avisos.push("Lista '" + lk + "', capacidad: falta 'valores' (máximo por cada valor del campo).");
        else {
          const ids = (((l.campos || {})[cap.campo] || {}).valores || []).map((v) => v.id);
          for (const [vk, vv] of Object.entries(cap.valores)) {
            if (ids.length && !ids.includes(vk)) c.avisos.push("Lista '" + lk + "', capacidad: '" + vk + "' no es un valor del campo '" + cap.campo + "'.");
            if (typeof vv !== "number" || vv < 0) c.avisos.push("Lista '" + lk + "', capacidad: el máximo de '" + vk + "' tiene que ser un número.");
          }
        }
      }
      // Campos que dependen de otros (`mostrar`, `inferir`, `orden`): todo lo que nombran tiene que existir.
      const existe = (ck) => !!(l.campos || {})[ck];
      for (const [ck, m] of Object.entries(l.mostrar || {})) {
        if (!existe(ck)) c.avisos.push("Lista '" + lk + "', mostrar: el campo '" + ck + "' no existe.");
        // Una condición `{ "alguna": [ … ] }` se cumple si se cumple cualquiera de las de adentro.
        for (const cond of [].concat(m || []).flatMap((x) => x && Array.isArray(x.alguna) ? x.alguna : [x])) {
          if (!existe((cond || {}).campo)) c.avisos.push("Lista '" + lk + "', mostrar '" + ck + "': depende del campo '" + ((cond || {}).campo || "") + "', que no existe.");
        }
      }
      for (const [ck, reglas] of Object.entries(l.inferir || {})) {
        if (!existe(ck)) c.avisos.push("Lista '" + lk + "', inferir: el campo '" + ck + "' no existe.");
        for (const r of reglas || []) if (!existe(r.campo)) c.avisos.push("Lista '" + lk + "', inferir '" + ck + "': usa el campo '" + (r.campo || "") + "', que no existe.");
      }
      if (l.agrupar && !existe(l.agrupar)) c.avisos.push("Lista '" + lk + "', agrupar: el campo '" + l.agrupar + "' no existe.");
      for (const a of [].concat(l.absorbe || [])) {
        if (!a || !a.lista) c.avisos.push("Lista '" + lk + "', absorbe: falta 'lista'.");
        for (const [ck, ex] of Object.entries((a && a.campos) || {})) {
          if (!existe(ck)) c.avisos.push("Lista '" + lk + "', absorbe '" + a.lista + "': el campo '" + ck + "' no existe.");
          const err = N.expresiones.validar(String(ex));
          if (err) c.avisos.push("Lista '" + lk + "', absorbe '" + a.lista + "', campo '" + ck + "': la expresión no se entiende (" + err + ").");
        }
      }
      if (l.al_agregar !== undefined) {
        const aa = l.al_agregar;
        if (!U.esObjeto(aa) || !c.procedimientos[aa.procedimiento]) c.avisos.push("Lista '" + lk + "': el procedimiento '" + ((aa && aa.procedimiento) || "") + "' (al_agregar) no existe.");
        else if (aa.si) { const err = N.expresiones.validar(String(aa.si)); if (err) c.avisos.push("Lista '" + lk + "', al_agregar: la condición 'si' no se entiende (" + err + ")."); }
      }
      if (typeof l.diario_en_escena === "string") { const err = N.expresiones.validar(l.diario_en_escena); if (err) c.avisos.push("Lista '" + lk + "', diario_en_escena: la condición no se entiende (" + err + ")."); }
      // `orden` no avisa: puede nombrar campos de un paquete que no está activo (ej. la relación de otro).
      for (const [ck, cd] of Object.entries(l.campos || {})) {
        if (cd.tipo && !["texto", "lista", "varios", "relaciones", "valores", "barra"].includes(cd.tipo)) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': el tipo '" + cd.tipo + "' no existe (texto, lista, varios, relaciones, valores o barra).");
        if (cd.tipo === "relaciones") {
          for (const lx of cd.listas || []) if (!c.estado.listas[lx]) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': apunta a la lista '" + lx + "', que no existe.");
          if (!Array.isArray(cd.listas) || !cd.listas.length) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': un campo de relaciones necesita 'listas'.");
          const nv = (cd.niveles || []).map((v) => v.id);
          if (!nv.length) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': un campo de relaciones necesita 'niveles'.");
          if (cd.defecto && nv.length && !nv.includes(String(cd.defecto))) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': el defecto '" + cd.defecto + "' no es uno de sus niveles.");
          if (cd.panel_con && !(cd.listas || []).includes(cd.panel_con)) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': panel_con '" + cd.panel_con + "' tiene que ser una de sus listas.");
          for (const j of [].concat(cd.junta || [])) {
            if (!U.esObjeto(j) || !j.campo) { c.avisos.push("Lista '" + lk + "', campo '" + ck + "', junta: falta 'campo'."); continue; }
            if (j.con && !c.estado.listas[j.con]) c.avisos.push("Lista '" + lk + "', campo '" + ck + "', junta '" + j.campo + "': la lista '" + j.con + "' no existe.");
            if (!j.con && !j.valor) c.avisos.push("Lista '" + lk + "', campo '" + ck + "', junta '" + j.campo + "': necesita 'con' (una lista) o 'valor' (un nivel).");
            if (j.valor && nv.length && !nv.includes(String(j.valor))) c.avisos.push("Lista '" + lk + "', campo '" + ck + "', junta '" + j.campo + "': '" + j.valor + "' no es uno de sus niveles.");
          }
        }
        if (cd.tipo === "barra") {
          if (cd.max_campo && !existe(cd.max_campo)) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': el máximo sale del campo '" + cd.max_campo + "', que no existe.");
          if (cd.rotulo_campo && !existe(cd.rotulo_campo)) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': el rótulo sale del campo '" + cd.rotulo_campo + "', que no existe.");
          if (!cd.max_campo && !(Number(cd.max) > 0)) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': una barra necesita 'max' (un número) o 'max_campo'.");
          if (cd.al_llenarse && !c.procedimientos[cd.al_llenarse]) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': el procedimiento '" + cd.al_llenarse + "' (al_llenarse) no existe.");
          if (cd.al_mover && !c.procedimientos[cd.al_mover.procedimiento]) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': el procedimiento '" + (cd.al_mover.procedimiento || "") + "' (al_mover) no existe.");
        }
        if (cd.tipo === "varios") for (const lx of cd.listas || []) if (!c.estado.listas[lx]) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': apunta a la lista '" + lx + "', que no existe.");
        if (cd.tipo === "lista" && !c.estado.listas[cd.lista]) c.avisos.push("Lista '" + lk + "', campo '" + ck + "': apunta a la lista '" + (cd.lista || "") + "', que no existe.");
      }
    }
    // Tiradas sugeridas en las fichas (`acciones` de cada lista).
    for (const [lk, l] of Object.entries(c.estado.listas)) {
      for (const [i, a] of (l.acciones || []).entries()) {
        const donde = "Lista '" + lk + "', acción " + (i + 1) + (a && a.texto ? " («" + a.texto + "»)" : "");
        if (!U.esObjeto(a) || !a.texto) { c.avisos.push(donde + ": falta 'texto'."); continue; }
        if (!a.intencion && !a.procedimiento) c.avisos.push(donde + ": necesita 'intencion' o 'procedimiento'.");
        if (a.procedimiento && !/[{]/.test(a.procedimiento) && !c.procedimientos[a.procedimiento] && !c.tablas[a.procedimiento]) c.avisos.push(donde + ": el procedimiento '" + a.procedimiento + "' no existe.");
        if (a.intencion && !(c.interprete.intenciones || []).some((x) => x.id === a.intencion)) c.avisos.push(donde + ": la intención '" + a.intencion + "' no existe.");
        if (a.si) { const err = N.expresiones.validar(a.si); if (err) c.avisos.push(donde + ": la condición 'si' no se entiende (" + err + ")."); }
        revisarPrincipal(a, donde);
      }
    }
    const revisarPasos = (pasos, donde) => {
      for (const p of pasos || []) {
        if (p.tirar && !/[{]/.test(p.tirar) && !c.tablas[p.tirar]) c.avisos.push(donde + ": la tabla '" + p.tirar + "' no existe.");
        // `llamar` también acepta una tabla (se corre su procedimiento propio, ej. las de Palabras por tema).
        if (p.llamar && !/[{]/.test(p.llamar) && !c.procedimientos[p.llamar] && !c.tablas[p.llamar]) c.avisos.push(donde + ": el procedimiento '" + p.llamar + "' no existe.");
        if (typeof p.dado === "string" && !/[{]/.test(p.dado) && !U.leerExpresionDados(p.dado)) c.avisos.push(donde + ": la tirada '" + p.dado + "' no se entiende (ej. 1d10, 1d7+2d4+3).");
        if (p.elegir && !c.estado.listas[p.elegir]) c.avisos.push(donde + ": la lista '" + p.elegir + "' no existe.");
        if (p.elegir && p.filtro !== undefined) { const err = N.expresiones.validar(String(p.filtro)); if (err) c.avisos.push(donde + ": el filtro de 'elegir' no se entiende (" + err + ")."); }
        if (p.sugerir && !c.estado.listas[p.sugerir]) c.avisos.push(donde + ": la lista '" + p.sugerir + "' no existe.");
        if (p.sugerir_nota && !c.estado.listas[p.sugerir_nota]) c.avisos.push(donde + ": la lista '" + p.sugerir_nota + "' no existe.");
        if (p.buscar && !/[{]/.test(p.buscar) && !c.estado.listas[p.buscar]) c.avisos.push(donde + ": la lista '" + p.buscar + "' no existe.");
        if (p.capacidad && !/[{]/.test(p.capacidad) && !c.estado.listas[p.capacidad]) c.avisos.push(donde + ": la lista '" + p.capacidad + "' no existe.");
        if (p.capacidad && !(c.estado.listas[p.capacidad] || {}).capacidad) c.avisos.push(donde + ": la lista '" + p.capacidad + "' no declara 'capacidad'.");
        if (p.actualizar && !/[{]/.test(p.actualizar) && !c.estado.listas[p.actualizar]) c.avisos.push(donde + ": la lista '" + p.actualizar + "' no existe.");
        if (p.avanzar && !/[{]/.test(p.avanzar)) {
          const la = c.estado.listas[p.avanzar];
          if (!la) c.avisos.push(donde + ": la lista '" + p.avanzar + "' no existe.");
          else if (p.campo && !/[{]/.test(p.campo) ? ((la.campos || {})[p.campo] || {}).tipo !== "barra" : !Object.values(la.campos || {}).some((x) => x.tipo === "barra")) c.avisos.push(donde + ": «avanzar» necesita un campo «barra» en la lista '" + p.avanzar + "'" + (p.campo ? " (el campo '" + p.campo + "' no lo es)" : "") + ".");
        }
        if (p.avanzar !== undefined && !p.elemento) c.avisos.push(donde + ": «avanzar» necesita 'elemento'.");
        // `acciones` de un `sugerir_nota` (ej. «Anotar y avanzar»): el procedimiento puede ser de otro paquete (si no está, el botón no sale).
        for (const a of p.sugerir_nota !== undefined && Array.isArray(p.acciones) ? p.acciones : []) {
          if (!U.esObjeto(a) || !a.procedimiento) { c.avisos.push(donde + ", acciones: cada una necesita 'procedimiento'."); continue; }
          if (a.si !== undefined) { const err = E.validar(String(a.si)); if (err) c.avisos.push(donde + ", acción '" + (a.texto || a.procedimiento) + "': la condición 'si' no se entiende (" + err + ")."); }
        }
        if (p.para_cada && !/[{]/.test(p.para_cada) && !c.estado.listas[p.para_cada]) c.avisos.push(donde + ": la lista '" + p.para_cada + "' no existe.");
        for (const b of Array.isArray(p.botones) ? p.botones : []) {
          if (b && b.para_cada && !/[{]/.test(b.para_cada) && !c.estado.listas[b.para_cada]) c.avisos.push(donde + ", botones: la lista '" + b.para_cada + "' no existe.");
          if (b && b.procedimiento && !/[{]/.test(b.procedimiento) && !c.procedimientos[b.procedimiento] && !c.tablas[b.procedimiento]) c.avisos.push(donde + ", botones: el procedimiento '" + b.procedimiento + "' no existe.");
        }
        if (p.ubicar && !/[{]/.test(p.ubicar) && !(c.estado.listas[p.ubicar] || {}).mapa) c.avisos.push(donde + ": la lista '" + p.ubicar + "' no existe o no tiene mapa.");
        if (p.ubicar !== undefined && !p.de) c.avisos.push(donde + ": «ubicar» necesita 'de' (el elemento donde te ubica).");
        if (p.buscar && (!!p.subir !== !!p.hasta)) c.avisos.push(donde + ": «buscar» con 'subir' necesita también 'hasta' (y al revés).");
        for (const r of p.reformular !== undefined ? p.reglas || [] : []) {
          if (!c.reformulaciones[r]) c.avisos.push(donde + ": la reformulación '" + r + "' no existe.");
        }
        const expresiones = [p.si, p.valor, p.reformular, p.repetir_si, p.repetir, p.de, p.elemento, p.opciones_de, p.cerrado, p.cuanto, p.filtro];
        if (p.buscar !== undefined && typeof p.id === "string") expresiones.push(p.id);
        if (typeof p.devolver === "string") expresiones.push(p.devolver);
        else if (U.esObjeto(p.devolver)) expresiones.push(...Object.values(p.devolver));
        if (U.esObjeto(p.con)) expresiones.push(...Object.values(p.con));
        if (U.esObjeto(p.ejes)) expresiones.push(...Object.values(p.ejes));
        if (U.esObjeto(p.campos)) expresiones.push(...Object.values(p.campos));
        for (const ex of expresiones) {
          if (typeof ex === "string") {
            const err = E.validar(ex);
            if (err) c.avisos.push(donde + ": " + err);
          }
        }
        revisarPasos(p.entonces, donde);
        revisarPasos(p.sino, donde);
        revisarPasos(p.si_vacia, donde);
        revisarPasos(p.pasos, donde);
      }
    };
    for (const pr of Object.values(c.procedimientos)) revisarPasos(pr.pasos, "Procedimiento '" + pr.id + "'");
    for (const id of c.al_cerrar_escena) if (!c.procedimientos[id]) c.avisos.push("Al cerrar escena: el procedimiento '" + id + "' no existe.");
    for (const t of Object.values(c.tablas)) {
      if (t.procedimiento && !c.procedimientos[t.procedimiento]) c.avisos.push("Tabla '" + t.id + "': el procedimiento '" + t.procedimiento + "' no existe.");
      for (const pat of t.temas || []) {
        try { new RegExp(pat); } catch (e) { c.avisos.push("Tabla '" + t.id + "': tema inválido " + pat); }
      }
      for (const e of t.entradas || []) revisarPasos(e.luego, "Tabla '" + t.id + "'");
      for (const r of t.resultados || []) {
        revisarPasos(r.luego, "Tabla '" + t.id + "'");
        if (r.si) { const err = E.validar(r.si); if (err) c.avisos.push("Tabla '" + t.id + "': " + err); }
      }
    }
    for (const rf of Object.values(c.reformulaciones)) {
      for (const r of rf.reglas || []) {
        if (r.de === undefined) continue;
        try { new RegExp(r.de, "iu"); } catch (e) { c.avisos.push("Reformulación '" + rf.id + "': patrón inválido " + r.de); }
      }
    }
    for (const it of c.interprete.intenciones) {
      for (const pat of it.patrones || []) {
        try { new RegExp(pat); } catch (e) { c.avisos.push("Intención '" + it.id + "': patrón inválido " + pat); }
      }
    }
    if (c.interprete.fichas) {
      const [t, e] = String(c.interprete.fichas).split(".");
      if (!c.tablas[t] || !(c.tablas[t].ejes || []).some((x) => x.id === e)) c.avisos.push("Intérprete: el eje de las fichas '" + c.interprete.fichas + "' no existe.");
    }
    for (const s of c.interprete.sugerencias) {
      if (!c.estado.listas[s.lista]) c.avisos.push("Sugerencia: la lista '" + s.lista + "' no existe.");
      try { new RegExp(s.patron, "u"); } catch (e) { c.avisos.push("Sugerencia: patrón inválido " + s.patron); }
    }
  }

  // Valor de un campo como lo ve todo el mundo (ficha, panel, motor): el guardado; si está vacío, lo que deduce `inferir`
  // (la primera regla que se cumple) y si no, el `defecto`. Dos clases de regla:
  //   { "campo": "dentro", "valor": "locacion" }                       → si «dentro» tiene algún dato;
  //   { "campo": "subtipo", "valores": ["reloj"], "valor": "6" }       → si «subtipo» (con su propio defecto) vale alguno de esos.
  P.valorCampo = function (def, campos, k, prof) {
    const v = (campos || {})[k];
    // Un campo `relaciones` guarda un objeto { id → nivel } (sin dato: vacío; el `defecto` es el de cada fila).
    const dr = def && def.campos && def.campos[k];
    if (dr && dr.tipo === "relaciones") return U.esObjeto(v) ? v : "";
    if (v !== undefined && v !== null && v !== "") return String(v);
    if ((prof || 0) < 5) {
      for (const r of ((def && def.inferir) || {})[k] || []) {
        if (!r || r.campo === k) continue;
        if (Array.isArray(r.valores)) {
          if (r.valores.map(String).includes(P.valorCampo(def, campos, r.campo, (prof || 0) + 1))) return String(r.valor);
          continue;
        }
        const o = (campos || {})[r.campo];
        if (o !== undefined && o !== null && o !== "") return String(r.valor);
      }
    }
    const d = def && def.campos && def.campos[k];
    return d && d.defecto ? String(d.defecto) : "";
  };

  // Un campo con `desde_notas: true` (ej. el tipo de locación) que está vacío se puede sacar del principio de las notas: el
  // valor cuyo texto (o un pedazo de él: lo separado por «/» y lo de antes de un paréntesis) o alguno de sus `sinonimos` es
  // con lo que empiezan las notas (gana el más largo). Ej. «Posada / Taberna. Encontrado en…» o «Taberna.» → posada.
  // Devuelve el id del valor, o "" si no hay ninguno.
  P.valorDesdeNotas = function (def, k, notas) {
    const cd = def && def.campos && def.campos[k];
    if (!cd || !Array.isArray(cd.valores)) return "";
    const n = U.normalizar(notas || "");
    let mejor = "", largo = 0;
    for (const v of cd.valores) {
      if (!v || v.id === "" || v.id === undefined) continue;
      const t = String(v.texto || "");
      const piezas = [t, t.split("(")[0], ...t.split("(")[0].split("/"), ...(v.sinonimos || [])].map((x) => U.normalizar(x)).filter(Boolean);
      for (const p of piezas) {
        if (p.length > largo && n.startsWith(p) && !/[a-z0-9ñ]/.test(n.charAt(p.length))) { mejor = String(v.id); largo = p.length; }
      }
    }
    return mejor;
  };

  N.paquetes = P;
})(Narrador);
