// Carga, guardado y combinación de paquetes de contenido (ver docs/formato-paquetes.md).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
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
    if (!U.esObjeto(datos) || !datos.id) throw new Error(T("paquetes.el_paquete_no_tiene_id"));
    if (datos.formato !== FORMATO) throw new Error(T("paquetes.el_paquete_usa_el_formato_este", { id: datos.id, formato: datos.formato, FORMATO }));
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
        catch (e) { P.errores.push(T("paquetes.no_se_pudo_cargar_el_paquete", { a })); }
      }
    })();
    P.cargas.push(carga);
  };

  P.cargarScript = function (url) {
    return new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = url;
      s.onload = () => ok();
      s.onerror = () => mal(new Error(T("paquetes.no_se_pudo_cargar", { url })));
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
          if (!U.esObjeto(editados[id]) || editados[id].formato !== FORMATO) throw new Error(T("paquetes.la_version_propia_de_no_es", { id }));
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
    if (!U.esObjeto(datos) || !datos.id) throw new Error(T("paquetes.el_paquete_no_tiene_id"));
    if (datos.formato !== FORMATO) throw new Error(T("paquetes.el_formato_tiene_que_ser", { FORMATO }));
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
    if (!P.idValido(id)) throw new Error(T("paquetes.el_id_solo_puede_tener_minusculas"));
    if (P.disponibles.has(id)) throw new Error(T("paquetes.ya_hay_un_paquete_con_el", { id }));
    return P.guardarEdicion({
      formato: FORMATO, id, nombre: nombre || id, nombre_corto: nombre || id, version: "1.0.0", idioma: N.language.actual, licencia: "", requiere: [],
      opciones: {}, estado: { valores: {}, listas: {} }, tablas: {}, procedimientos: {}, textos: {}, reformulaciones: {}, interprete: { atajos: [] },
    });
  };

  // Copia propia de un paquete (de la app, importado o propio) con otro id.
  P.duplicar = function (id, idNuevo, nombre) {
    const reg = P.disponibles.get(id);
    if (!reg) throw new Error(T("paquetes.no_existe_el_paquete", { id }));
    if (!P.idValido(idNuevo)) throw new Error(T("paquetes.el_id_solo_puede_tener_minusculas_2"));
    if (P.disponibles.has(idNuevo)) throw new Error(T("paquetes.ya_hay_un_paquete_con_el_2", { idNuevo }));
    const copia = U.clonar(reg.datos);
    copia.id = idNuevo;
    copia.nombre = nombre || T("paquetes.copia", { nombre: (reg.datos.nombre || id) });
    copia.reemplaza = reg.datos.reemplaza || id;
    return P.guardarEdicion(copia);
  };

  // El archivo listo para poner en paquetes/ o importar en otro navegador.
  P.exportar = function (id) {
    const reg = P.disponibles.get(id);
    if (!reg) throw new Error(T("paquetes.no_existe_el_paquete", { id }));
    return "Narrador.paquete(" + JSON.stringify(reg.datos, null, 1) + ");\n";
  };

  // El idioma de unos paquetes: el del primero que diga uno de los que tiene la app. Los de antes no lo decían: castellano.
  P.idiomaDe = function (lista) {
    for (const d of lista) { const id = N.language.recognize(d.idioma); if (id) return id; }
    return "es";
  };
  // ¿Está en otro idioma de los que tiene la app? Uno que no dice el suyo, o que dice otro, sirve para cualquiera.
  P.deOtroIdioma = (datos, idioma) => { const id = N.language.recognize(datos.idioma); return !!id && id !== idioma; };
  const datosDe = (ids) => ids.filter((id) => P.disponibles.has(id)).map((id) => P.disponibles.get(id).datos);
  // Los idiomas de la app que dicen esos paquetes (ids). Más de uno: la partida los tiene mezclados.
  P.idiomasDe = (ids) => { const l = datosDe(ids).map((d) => N.language.recognize(d.idioma)); return N.language.AVAILABLE.map((x) => x.id).filter((id) => l.includes(id)); };

  // Orden por defecto (los paquetes de una partida nueva): todos los disponibles en ese idioma (el de la interfaz, si no se
  // dice otro), cada uno después de los que requiere. Un paquete con `apagado_en_partidas_nuevas` queda afuera, salvo que otro
  // de la lista lo requiera.
  P.ordenPorDefecto = function (idioma) {
    const ids = Array.from(P.disponibles.keys()).filter((id) => {
      const d = P.disponibles.get(id).datos;
      return d.apagado_en_partidas_nuevas !== true && !P.deOtroIdioma(d, idioma || N.language.actual);
    });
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
  // Los de otro idioma que el de la partida no se suman. Si no se sabe cuál es (ninguno de sus paquetes lo dice, o están
  // mezclados), no se suma ninguno que diga el suyo, y tampoco se anota: queda para cuando se sepa.
  P.sumarNuevos = function (lista, sumados) {
    const nuevos = [], idiomas = P.idiomasDe(lista), idioma = idiomas.length === 1 ? idiomas[0] : "";
    for (const [id, reg] of P.disponibles) {
      if (reg.datos.activar_en_partidas_existentes !== true || sumados.includes(id) || P.deOtroIdioma(reg.datos, idioma)) continue;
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
      if (reg) lista.push(reg.datos); else faltan.push(T("paquetes.falta_el_paquete", { id }));
    }
    const c = P.combinarDatos(lista, ids);
    c.avisos.unshift(...faltan);
    return c;
  };

  // Igual, pero con los datos a mano (el editor revisa un paquete sin haberlo guardado).
  P.combinarDatos = function (lista, ids) {
    ids = ids || lista.map((d) => d.id);
    const c = {
      idioma: P.idiomaDe(lista),   // en qué idioma se juega: con él se entiende lo que se escribe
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
        if (!ids.includes(r) && !lista.some((x) => x.reemplaza === r)) c.avisos.push(T("paquetes.requiere_el_paquete_que_no_esta", { id: d.id, r }));
      }
      for (const [k, t] of Object.entries(d.tablas || {})) {
        try { c.tablas[k] = normalizarTabla(k, t, d.id, c.avisos); }
        catch (e) { c.avisos.push(T("paquetes.tabla", { k, id: d.id, message: e.message })); }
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
    const tiene = (id) => lista.some((x) => x.id === id), ingles = c.idioma === "en";
    if (!tiene("abierta")) {
      lista.push({
        id: "abierta", texto: T("paquetes.pregunta_abierta_elegis_como"), procedimiento: "pregunta_abierta", peso: 2,
        patrones: [ingles ? "^(?:what|which|how|who|whose|whom|where|when|why)(?:'?s)?\\b" : "^(que|cual|cuales|como|cuanto|cuanta|cuantos|cuantas|quien|quienes|donde|adonde|cuando|por que|para que)\\b"],
      });
    }
    if (!tiene("tabla")) {
      lista.push({
        id: "tabla", texto: T("paquetes.tirar_en_una_tabla_por_nombre"), procedimiento: "{tabla}", peso: 3, oculta: true,
        patrones: [ingles ? "^(?:(?:i|we) )?(?:roll|consult)\\b" : "^(tira|tirar|tiro|tirame|consulta|consultar)\\b"],
        parametros: { tabla: { texto: T("paquetes.tabla_2"), catalogo: true } },
      });
    }
    if (!c.procedimientos.pregunta_abierta) {
      const ofrecidas = lista.filter((i) => i.ofrecer_en_abierta && i.procedimiento && !i.sombra).map((i) => ({ id: i.procedimiento, texto: i.texto, aprender: { intencion: i.id } }));
      c.procedimientos.pregunta_abierta = {
        id: "pregunta_abierta", nombre: T("paquetes.pregunta_abierta"),
        pasos: [
          { preguntar: "abierta.como", guardar: "op",
            proponer: { texto: "entrada.texto", cantidad: 3, tablas: { intencion: "tabla", parametro: "tabla" } },
            otra: { texto: T("paquetes.otra"), ayuda: T("paquetes.elegi_de_la_lista_como_resolverlo"), intencion: "tabla", parametro: "tabla", intenciones: true },
            opciones: ofrecidas },
          { si: "vacio(op)", entonces: [{ decir: "abierta.reformular", tipo: "ayuda" }] },
          { si: "!vacio(op)", entonces: [{ llamar: "{op}" }] },
        ],
      };
    }
    if (!c.textos["abierta.como"]) c.textos["abierta.como"] = [T("paquetes.no_estoy_seguro_de_como_responder")];
    if (!c.textos["abierta.reformular"]) c.textos["abierta.reformular"] = [T("paquetes.proba_reformularla_como_una_pregunta_de")];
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
    throw new Error(T("paquetes.le_faltan_entradas_o_lista"));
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
        if (usados.has(n)) avisos.push(T("paquetes.el_aparece_en_y_en", { nombre, n, get: usados.get(n), texto: e.texto }));
        usados.set(n, e.texto);
      }
    }
    const faltan = [];
    for (let n = ext[0]; n <= ext[1]; n++) if (!usados.has(n)) faltan.push(n);
    if (faltan.length) avisos.push(T("paquetes.no_hay_resultado_para", { nombre, faltan: faltan.slice(0, 10).join(", "), x: (faltan.length > 10 ? "…" : "") }));
  }

  // De qué habla lo que sale de una tabla, para interpretarlo con IA (`tipo_interpretacion`, opcional). Un tipo nuevo se
  // suma acá: lo ofrece el editor y lo manda js/consulta.js.
  P.TIPOS_INTERPRETACION = [
    { id: "persona", texto: T("paquetes.persona") }, { id: "gancho", texto: T("paquetes.gancho") }, { id: "lugar", texto: T("paquetes.lugar") },
    { id: "objeto", texto: T("paquetes.objeto") }, { id: "conversacion", texto: T("paquetes.conversacion") },
  ];

  function normalizarTabla(id, def, paquete, avisos) {
    const t = Object.assign({}, def, { id, paquete, nombre: def.nombre || id });
    if (t.tipo_interpretacion && !P.TIPOS_INTERPRETACION.some((x) => x.id === t.tipo_interpretacion)) {
      avisos.push(T("paquetes.tabla_el_tipo_de_interpretacion_no", { nombre: t.nombre, paquete, tipo_interpretacion: t.tipo_interpretacion, TIPOS_INTERPRETACION: P.TIPOS_INTERPRETACION.map((x) => x.id).join(", ") }));
      delete t.tipo_interpretacion;
    }
    t.dado = def.dado || "d100";
    if (t.dado !== "pesos" && !U.leerDado(t.dado)) throw new Error(T("paquetes.dado_invalido", { dado: t.dado }));
    const etiqueta = T("paquetes.tabla_3", { nombre: t.nombre, paquete });

    if (def.tipo === "simple") {
      t.entradas = normalizarSimple(def, t.dado);
      if (t.dado !== "pesos") revisarCobertura(etiqueta, t.entradas, t.dado, avisos);
      return t;
    }
    if (def.tipo !== "cruzada") throw new Error(T("paquetes.tipo_desconocido", { tipo: def.tipo }));

    t.ejes = (def.ejes || []).map(normalizarEje);
    if (!t.ejes.length) throw new Error(T("paquetes.una_tabla_cruzada_necesita_ejes"));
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
        avisos.push(T("paquetes.falta_la_celda", { nombreCelda }));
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
      const donde = T("paquetes.ayuda_tutorial", { id });
      if (!Array.isArray(t.pasos) || !t.pasos.length) { c.avisos.push(T("paquetes.no_tiene_pasos", { donde })); continue; }
      t.pasos.forEach((p, i) => {
        const en = T("paquetes.paso", { donde, x: (i + 1) });
        if (!p || (!p.texto && !p.titulo)) c.avisos.push(T("paquetes.no_tiene_texto", { en }));
        const [tipo, ...resto] = String((p && p.donde) || "").split(":");
        const valor = resto.join(":");
        if (p && p.donde && !DONDE_FIJOS.includes(tipo) && !(DONDE_CON_VALOR.includes(tipo) && valor)) c.avisos.push(T("paquetes.donde_no_se_entiende", { en, donde: p.donde, DONDE_FIJOS: DONDE_FIJOS.concat(DONDE_CON_VALOR.map((x) => x + ":…")).join(", ") }));
        if (p && p.donde && tipo === "seccion" && valor && !/^(escena|contexto|conexiones)$/.test(valor) && !/^(lista|valores):/.test(valor)) c.avisos.push(T("paquetes.la_seccion_tiene_que_ser_lista", { en, valor }) + "<id>" + T("paquetes.valores") + "<paquete>" + T("paquetes.escena_contexto_o_conexiones"));
        if (p && p.donde && tipo === "seccion" && /^lista:/.test(valor) && !c.estado.listas[valor.slice(6)]) c.avisos.push(T("paquetes.la_lista_no_existe", { en, valor: valor.slice(6) }));
        if (p && p.donde && tipo === "atajo" && !c.interprete.atajos.some((a) => a.texto === valor)) c.avisos.push(T("paquetes.no_hay_un_atajo_llamado", { en, valor }));
        if (p && p.abrir) {
          const [ta, ...ra] = String(p.abrir).split(":");
          if (!ABRIR_FIJOS.includes(ta) && !(ABRIR_CON_VALOR.includes(ta) && ra.join(":"))) c.avisos.push(T("paquetes.abrir_no_se_entiende", { en, abrir: p.abrir }));
          if (ABRIR_CON_VALOR.includes(ta) && ra.length && !c.estado.listas[ra.join(":")]) c.avisos.push(T("paquetes.la_lista_no_existe_2", { en, ra: ra.join(":") }));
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
      const en = T("paquetes.ayuda_aviso", { x: (i + 1) }) + (s.id ? " ('" + s.id + "')" : "");
      const w = s.cuando || {};
      if (!s.texto) c.avisos.push(T("paquetes.no_tiene_texto", { en }));
      if (!w.procedimiento && !w.intencion && !w.evento) c.avisos.push(T("paquetes.cuando_tiene_que_decir_un_procedimiento", { en }));
      if (w.procedimiento && !c.procedimientos[w.procedimiento]) c.avisos.push(T("paquetes.el_procedimiento_no_existe", { en, procedimiento: w.procedimiento }));
      if (w.intencion && !c.interprete.intenciones.some((x) => x.id === w.intencion)) c.avisos.push(T("paquetes.la_intencion_no_existe", { en, intencion: w.intencion }));
      // Si algún procedimiento arma el nombre del evento con {expresiones}, no se puede saber cuáles existen: no se avisa.
      const calculado = [...propios].some((x) => x.includes("{"));
      if (w.evento && !EVENTOS_AYUDA.includes(w.evento) && !propios.has(w.evento) && !calculado) c.avisos.push(T("paquetes.el_evento_no_existe", { en, evento: w.evento, EVENTOS_AYUDA: EVENTOS_AYUDA.concat([...propios]).join(", ") }));
      if (s.lista_vacia && !c.estado.listas[s.lista_vacia]) c.avisos.push(T("paquetes.la_lista_no_existe_3", { en, lista_vacia: s.lista_vacia }));
      if (s.tutorial && !ay.tutoriales[s.tutorial]) c.avisos.push(T("paquetes.el_tutorial_no_existe", { en, tutorial: s.tutorial }));
      const g = ay.guias[s.paquete];
      if (s.guia && !(g && (g.secciones || []).some((x) => x && x.id === s.guia))) c.avisos.push(T("paquetes.la_guia_de_su_paquete_no", { en, guia: s.guia }));
    });
    for (const [pid, g] of Object.entries(ay.guias)) {
      (g.secciones || []).forEach((s, i) => {
        if (s && s.tutorial && !ay.tutoriales[s.tutorial]) c.avisos.push(T("paquetes.ayuda_guia_de_seccion_el_tutorial", { pid, x: (i + 1), tutorial: s.tutorial }));
      });
    }
  }

  // Pistas para interpretar (`interpretacion`): lo que nombran las guías y las tiradas extra tiene que existir.
  function validarPistas(c) {
    const lista = (x) => (x === undefined || x === null ? [] : [].concat(x).map(String));
    c.interpretacion.guias.forEach((g, i) => {
      const en = T("paquetes.interpretacion_guia", { x: (i + 1) }) + (g.id ? " ('" + g.id + "')" : "");
      const w = g.cuando || {};
      if (!Array.isArray(g.preguntas) || !g.preguntas.length) c.avisos.push(T("paquetes.no_tiene_preguntas", { en }));
      for (const t of lista(w.tabla)) if (!c.tablas[t]) c.avisos.push(T("paquetes.la_tabla_no_existe", { en, t }));
      for (const l of lista(w.lista)) if (!c.estado.listas[l]) c.avisos.push(T("paquetes.la_lista_no_existe_4", { en, l }));
      for (const x of lista(w.intencion)) if (!c.interprete.intenciones.some((y) => y.id === x)) c.avisos.push(T("paquetes.la_intencion_no_existe_2", { en, x }));
      // El resultado se busca entre las entradas de las tablas nombradas (si hay una sola forma de saberlo).
      for (const t of lista(w.tabla)) {
        const tb = c.tablas[t];
        const ids = tb && Array.isArray(tb.entradas) ? tb.entradas.map((x) => x.id) : tb && Array.isArray(tb.resultados) ? tb.resultados.map((x) => x.id) : null;
        if (ids) for (const r of lista(w.resultado)) if (!ids.includes(r)) c.avisos.push(T("paquetes.la_tabla_no_tiene_un_resultado", { en, t, r }));
      }
    });
    const RELACIONES = ["principal", "involucrado", "conexion", "escena"];
    c.interpretacion.ganchos.forEach((g, i) => {
      const en = T("paquetes.interpretacion_gancho", { x: (i + 1) }) + (g.id ? " ('" + g.id + "')" : "");
      const w = g.cuando || {};
      if (!Array.isArray(g.plantillas) || !g.plantillas.length) c.avisos.push(T("paquetes.no_tiene_plantillas", { en }));
      for (const l of lista(w.lista)) if (!c.estado.listas[l]) c.avisos.push(T("paquetes.la_lista_no_existe_4", { en, l }));
      for (const r of lista(w.relacion)) if (!RELACIONES.includes(r)) c.avisos.push(T("paquetes.la_relacion_no_existe", { en, r, RELACIONES: RELACIONES.join(", ") }));
    });
    for (const t of c.interpretacion.inspiracion) {
      if (!c.interprete.atajos.some((a) => a.texto === t)) c.avisos.push(T("paquetes.interpretacion_no_hay_un_atajo_llamado", { t }));
    }
  }

  function validarReferencias(c) {
    const E = N.expresiones;
    validarAyuda(c);
    validarPistas(c);
    // `principal` de una acción (botón en naranja): true/false o una condición.
    const revisarPrincipal = (a, donde) => {
      if (a.principal === undefined || typeof a.principal === "boolean") return;
      if (typeof a.principal !== "string") { c.avisos.push(T("paquetes.principal_tiene_que_ser_true_false", { donde })); return; }
      const err = E.validar(a.principal);
      if (err) c.avisos.push(T("paquetes.la_condicion_principal_no_se_entiende", { donde, err }));
    };
    for (const [lk, l] of Object.entries(c.estado.listas)) {
      const gen = l.mapa && l.mapa.generador;
      if (gen) {
        if (!c.procedimientos[gen.procedimiento]) c.avisos.push(T("paquetes.lista_generador_de_mapas_el", { lk, procedimiento: (gen.procedimiento || "") }));
        if (gen.rio && gen.rio.procedimiento && !c.procedimientos[gen.rio.procedimiento]) c.avisos.push(T("paquetes.lista_generador_de_mapas_el_2", { lk, procedimiento: gen.rio.procedimiento }));
        const vt = ((l.campos || {})[gen.campo_terreno] || {}).valores || [];
        if (gen.mar && gen.mar.sigue !== undefined && !(typeof gen.mar.sigue === "number" && gen.mar.sigue >= 0 && gen.mar.sigue <= 1)) c.avisos.push(T("paquetes.lista_generador_de_mapas_mar_sigue", { lk }));
        if (gen.mar && gen.mar.costa && !vt.some((v) => v.id === gen.mar.costa)) c.avisos.push(T("paquetes.lista_generador_de_mapas_la_costa", { lk, costa: gen.mar.costa }));
        if (!(l.campos || {})[gen.campo_terreno]) c.avisos.push(T("paquetes.lista_generador_de_mapas_el_campo", { lk, campo_terreno: (gen.campo_terreno || "") }));
      }
      // Descubrir al recorrer y acciones al llegar.
      const desc = l.mapa && l.mapa.descubrir;
      if (desc) {
        for (const k of ["al_llegar", "vecinas"]) if (desc[k] && ["terreno", "todo"].indexOf(desc[k]) < 0) c.avisos.push(T("paquetes.lista_mapa_descubrir_tiene_que_ser", { lk, k }));
        const ct = desc.campo_terreno || (gen && gen.campo_terreno);
        if (!ct || !(l.campos || {})[ct]) c.avisos.push(T("paquetes.lista_mapa_descubrir_necesita_un_campo", { lk }));
      }
      for (const a of (l.mapa && l.mapa.al_llegar_acciones) || []) {
        if (a.intencion && !a.procedimiento) {
          if (!(c.interprete.intenciones || []).some((x) => x.id === a.intencion)) c.avisos.push(T("paquetes.lista_mapa_accion_al_llegar_la", { lk, texto: (a.texto || ""), intencion: a.intencion }));
        } else if (!c.procedimientos[a.procedimiento]) c.avisos.push(T("paquetes.lista_mapa_accion_al_llegar_el", { lk, texto: (a.texto || ""), procedimiento: (a.procedimiento || "") }));
        if (a.donde !== undefined && !["aqui", "todas"].includes(a.donde)) c.avisos.push(T("paquetes.lista_mapa_accion_al_llegar_donde", { lk, texto: (a.texto || "") }));
        if (a.si) { const err = N.expresiones.validar(a.si); if (err) c.avisos.push(T("paquetes.lista_mapa_accion_al_llegar_la_2", { lk, texto: (a.texto || ""), err })); }
        revisarPrincipal(a, T("paquetes.lista_mapa_accion_al_llegar", { lk, texto: (a.texto || "") }));
      }
      if (l.mapa && U.esObjeto(l.mapa.mazmorra)) revisarPrincipal(l.mapa.mazmorra, T("paquetes.lista_mapa_mazmorra_entrar_en_la", { lk }));
      const gz = l.mapa && U.esObjeto(l.mapa.mazmorra) && l.mapa.mazmorra.generar;
      if (gz) {
        const d = T("paquetes.lista_mapa_mazmorra_generar", { lk });
        if (!U.esObjeto(gz) || !c.procedimientos[gz.procedimiento]) c.avisos.push(T("paquetes.el_procedimiento_no_existe_2", { d, x: ((gz && gz.procedimiento) || "") }));
        else for (const [t, pr] of Object.entries(gz.desde || {})) if (!c.procedimientos[pr]) c.avisos.push(T("paquetes.desde_el_procedimiento_no_existe", { d, t, pr }));
        if (U.esObjeto(gz) && !Object.keys(gz.desde || {}).length) c.avisos.push(T("paquetes.falta_desde_que_procedimiento_se_corre", { d }));
      }
      const pz = l.mapa && U.esObjeto(l.mapa.mazmorra) && l.mapa.mazmorra.puntos;
      if (pz) {
        const d = T("paquetes.lista_mapa_mazmorra_puntos", { lk });
        if (!U.esObjeto(pz)) c.avisos.push(T("paquetes.tiene_que_ser_un_objeto", { d }));
        else {
          for (const k of Object.keys(U.esObjeto(pz.campos) ? pz.campos : {})) if (!(l.campos || {})[k]) c.avisos.push(T("paquetes.el_campo_no_existe", { d, k }));
          if (pz.campos !== undefined && !U.esObjeto(pz.campos)) c.avisos.push(T("paquetes.campos_tiene_que_ser_un_objeto", { d }));
          if (pz.dentro && !(l.campos || {})[pz.dentro]) c.avisos.push(T("paquetes.el_campo_dentro_no_existe", { d, dentro: pz.dentro }));
        }
      }
      for (const m of (l.mapa && Array.isArray(l.mapa.marcas) ? l.mapa.marcas : [])) {
        const d = T("paquetes.lista_mapa_marca", { lk, x: ((m && (m.texto || m.icono)) || "") });
        if (!U.esObjeto(m) || !m.icono) { c.avisos.push(T("paquetes.falta_icono", { d })); continue; }
        if (!(l.campos || {})[m.campo]) c.avisos.push(T("paquetes.el_campo_no_existe_2", { d, campo: (m.campo || "") }));
        if (!Array.isArray(m.valores) || !m.valores.length) c.avisos.push(T("paquetes.falta_valores_una_lista_de_valores", { d }));
      }
      const gm = l.mapa && l.mapa.generador && l.mapa.generador.mazmorras;
      if (gm) {
        const d = T("paquetes.lista_mapa_generador_mazmorras", { lk });
        if (!c.procedimientos[gm.procedimiento]) c.avisos.push(T("paquetes.el_procedimiento_no_existe_3", { d, procedimiento: (gm.procedimiento || "") }));
        if (gm.entrada && !c.procedimientos[gm.entrada]) c.avisos.push(T("paquetes.el_procedimiento_de_entrada_no_existe", { d, entrada: gm.entrada }));
        if (!Array.isArray(gm.opciones) || !gm.opciones.length || gm.opciones.some((x) => !U.esObjeto(x) || typeof x.prob !== "number" || !x.texto)) c.avisos.push(T("paquetes.opciones_tiene_que_ser_una_lista", { d }));
        if (gm.si) { const err = N.expresiones.validar(gm.si); if (err) c.avisos.push(T("paquetes.la_condicion_si_no_se_entiende", { d, err })); }
      }
      const gr = l.mapa && l.mapa.guia_rapida;
      if (gr && !gr.texto) c.avisos.push(T("paquetes.lista_mapa_guia_rapida_necesita_un", { lk }));
      // Capacidad (ej. puntos de interés por tamaño de asentamiento): el campo del que sale el máximo y el que dice «dentro de» tienen que existir.
      const cap = l.capacidad;
      if (cap) {
        if (!(l.campos || {})[cap.campo]) c.avisos.push(T("paquetes.lista_capacidad_el_campo_no_existe", { lk, campo: (cap.campo || "") }));
        const cd = (l.campos || {})[cap.dentro];
        if (!cd || cd.tipo !== "lista" || cd.lista !== lk) c.avisos.push(T("paquetes.lista_capacidad_dentro_tiene_que_ser", { lk }));
        if (!U.esObjeto(cap.valores) || !Object.keys(cap.valores).length) c.avisos.push(T("paquetes.lista_capacidad_falta_valores_maximo", { lk }));
        else {
          const ids = (((l.campos || {})[cap.campo] || {}).valores || []).map((v) => v.id);
          for (const [vk, vv] of Object.entries(cap.valores)) {
            if (ids.length && !ids.includes(vk)) c.avisos.push(T("paquetes.lista_capacidad_no_es_un_valor", { lk, vk, campo: cap.campo }));
            if (typeof vv !== "number" || vv < 0) c.avisos.push(T("paquetes.lista_capacidad_el_maximo_de_tiene", { lk, vk }));
          }
        }
      }
      // Campos que dependen de otros (`mostrar`, `inferir`, `orden`): todo lo que nombran tiene que existir.
      const existe = (ck) => !!(l.campos || {})[ck];
      for (const [ck, m] of Object.entries(l.mostrar || {})) {
        if (!existe(ck)) c.avisos.push(T("paquetes.lista_mostrar_el_campo_no_existe", { lk, ck }));
        // Una condición `{ "alguna": [ … ] }` se cumple si se cumple cualquiera de las de adentro.
        for (const cond of [].concat(m || []).flatMap((x) => x && Array.isArray(x.alguna) ? x.alguna : [x])) {
          if (!existe((cond || {}).campo)) c.avisos.push(T("paquetes.lista_mostrar_depende_del_campo_que", { lk, ck, x: ((cond || {}).campo || "") }));
        }
      }
      for (const [ck, reglas] of Object.entries(l.inferir || {})) {
        if (!existe(ck)) c.avisos.push(T("paquetes.lista_inferir_el_campo_no_existe", { lk, ck }));
        for (const r of reglas || []) if (!existe(r.campo)) c.avisos.push(T("paquetes.lista_inferir_usa_el_campo_que", { lk, ck, campo: (r.campo || "") }));
      }
      if (l.agrupar && !existe(l.agrupar)) c.avisos.push(T("paquetes.lista_agrupar_el_campo_no_existe", { lk, agrupar: l.agrupar }));
      for (const a of [].concat(l.absorbe || [])) {
        if (!a || !a.lista) c.avisos.push(T("paquetes.lista_absorbe_falta_lista", { lk }));
        for (const [ck, ex] of Object.entries((a && a.campos) || {})) {
          if (!existe(ck)) c.avisos.push(T("paquetes.lista_absorbe_el_campo_no_existe", { lk, lista: a.lista, ck }));
          const err = N.expresiones.validar(String(ex));
          if (err) c.avisos.push(T("paquetes.lista_absorbe_campo_la_expresion_no", { lk, lista: a.lista, ck, err }));
        }
      }
      if (l.al_agregar !== undefined) {
        const aa = l.al_agregar;
        if (!U.esObjeto(aa) || !c.procedimientos[aa.procedimiento]) c.avisos.push(T("paquetes.lista_el_procedimiento_al_agregar_no", { lk, x: ((aa && aa.procedimiento) || "") }));
        else if (aa.si) { const err = N.expresiones.validar(String(aa.si)); if (err) c.avisos.push(T("paquetes.lista_al_agregar_la_condicion_si", { lk, err })); }
      }
      if (typeof l.diario_en_escena === "string") { const err = N.expresiones.validar(l.diario_en_escena); if (err) c.avisos.push(T("paquetes.lista_diario_en_escena_la_condicion", { lk, err })); }
      // `orden` no avisa: puede nombrar campos de un paquete que no está activo (ej. la relación de otro).
      for (const [ck, cd] of Object.entries(l.campos || {})) {
        if (cd.tipo && !["texto", "lista", "varios", "relaciones", "valores", "barra"].includes(cd.tipo)) c.avisos.push(T("paquetes.lista_campo_el_tipo_no_existe", { lk, ck, tipo: cd.tipo }));
        if (cd.tipo === "relaciones") {
          for (const lx of cd.listas || []) if (!c.estado.listas[lx]) c.avisos.push(T("paquetes.lista_campo_apunta_a_la_lista", { lk, ck, lx }));
          if (!Array.isArray(cd.listas) || !cd.listas.length) c.avisos.push(T("paquetes.lista_campo_un_campo_de_relaciones", { lk, ck }));
          const nv = (cd.niveles || []).map((v) => v.id);
          if (!nv.length) c.avisos.push(T("paquetes.lista_campo_un_campo_de_relaciones_2", { lk, ck }));
          if (cd.defecto && nv.length && !nv.includes(String(cd.defecto))) c.avisos.push(T("paquetes.lista_campo_el_defecto_no_es", { lk, ck, defecto: cd.defecto }));
          if (cd.panel_con && !(cd.listas || []).includes(cd.panel_con)) c.avisos.push(T("paquetes.lista_campo_panel_con_tiene_que", { lk, ck, panel_con: cd.panel_con }));
          for (const j of [].concat(cd.junta || [])) {
            if (!U.esObjeto(j) || !j.campo) { c.avisos.push(T("paquetes.lista_campo_junta_falta_campo", { lk, ck })); continue; }
            if (j.con && !c.estado.listas[j.con]) c.avisos.push(T("paquetes.lista_campo_junta_la_lista_no", { lk, ck, campo: j.campo, con: j.con }));
            if (!j.con && !j.valor) c.avisos.push(T("paquetes.lista_campo_junta_necesita_con_una", { lk, ck, campo: j.campo }));
            if (j.valor && nv.length && !nv.includes(String(j.valor))) c.avisos.push(T("paquetes.lista_campo_junta_no_es_uno", { lk, ck, campo: j.campo, valor: j.valor }));
          }
        }
        if (cd.tipo === "barra") {
          if (cd.max_campo && !existe(cd.max_campo)) c.avisos.push(T("paquetes.lista_campo_el_maximo_sale_del", { lk, ck, max_campo: cd.max_campo }));
          if (cd.rotulo_campo && !existe(cd.rotulo_campo)) c.avisos.push(T("paquetes.lista_campo_el_rotulo_sale_del", { lk, ck, rotulo_campo: cd.rotulo_campo }));
          if (!cd.max_campo && !(Number(cd.max) > 0)) c.avisos.push(T("paquetes.lista_campo_una_barra_necesita_max", { lk, ck }));
          if (cd.al_llenarse && !c.procedimientos[cd.al_llenarse]) c.avisos.push(T("paquetes.lista_campo_el_procedimiento_al", { lk, ck, al_llenarse: cd.al_llenarse }));
          if (cd.al_mover && !c.procedimientos[cd.al_mover.procedimiento]) c.avisos.push(T("paquetes.lista_campo_el_procedimiento_al_mover", { lk, ck, procedimiento: (cd.al_mover.procedimiento || "") }));
        }
        if (cd.tipo === "varios") for (const lx of cd.listas || []) if (!c.estado.listas[lx]) c.avisos.push(T("paquetes.lista_campo_apunta_a_la_lista", { lk, ck, lx }));
        if (cd.tipo === "lista" && !c.estado.listas[cd.lista]) c.avisos.push(T("paquetes.lista_campo_apunta_a_la_lista_2", { lk, ck, lista: (cd.lista || "") }));
      }
    }
    // Tiradas sugeridas en las fichas (`acciones` de cada lista).
    for (const [lk, l] of Object.entries(c.estado.listas)) {
      for (const [i, a] of (l.acciones || []).entries()) {
        const donde = T("paquetes.lista_accion", { lk, x: (i + 1) }) + (a && a.texto ? " (" + N.language.quotes(a.texto) + ")" : "");
        if (!U.esObjeto(a) || !a.texto) { c.avisos.push(T("paquetes.falta_texto", { donde })); continue; }
        if (!a.intencion && !a.procedimiento) c.avisos.push(T("paquetes.necesita_intencion_o_procedimiento", { donde }));
        if (a.procedimiento && !/[{]/.test(a.procedimiento) && !c.procedimientos[a.procedimiento] && !c.tablas[a.procedimiento]) c.avisos.push(T("paquetes.el_procedimiento_no_existe_4", { donde, procedimiento: a.procedimiento }));
        if (a.intencion && !(c.interprete.intenciones || []).some((x) => x.id === a.intencion)) c.avisos.push(T("paquetes.la_intencion_no_existe_3", { donde, intencion: a.intencion }));
        if (a.si) { const err = N.expresiones.validar(a.si); if (err) c.avisos.push(T("paquetes.la_condicion_si_no_se_entiende_2", { donde, err })); }
        revisarPrincipal(a, donde);
      }
    }
    const revisarPasos = (pasos, donde) => {
      for (const p of pasos || []) {
        if (p.tirar && !/[{]/.test(p.tirar) && !c.tablas[p.tirar]) c.avisos.push(T("paquetes.la_tabla_no_existe_2", { donde, tirar: p.tirar }));
        // `llamar` también acepta una tabla (se corre su procedimiento propio, ej. las de Palabras por tema).
        if (p.llamar && !/[{]/.test(p.llamar) && !c.procedimientos[p.llamar] && !c.tablas[p.llamar]) c.avisos.push(T("paquetes.el_procedimiento_no_existe_5", { donde, llamar: p.llamar }));
        if (typeof p.dado === "string" && !/[{]/.test(p.dado) && !U.leerExpresionDados(p.dado)) c.avisos.push(T("paquetes.la_tirada_no_se_entiende_ej", { donde, dado: p.dado }));
        if (p.elegir && !c.estado.listas[p.elegir]) c.avisos.push(T("paquetes.la_lista_no_existe_5", { donde, elegir: p.elegir }));
        if (p.elegir && p.filtro !== undefined) { const err = N.expresiones.validar(String(p.filtro)); if (err) c.avisos.push(T("paquetes.el_filtro_de_elegir_no_se", { donde, err })); }
        if (p.sugerir && !c.estado.listas[p.sugerir]) c.avisos.push(T("paquetes.la_lista_no_existe_6", { donde, sugerir: p.sugerir }));
        if (p.sugerir_nota && !c.estado.listas[p.sugerir_nota]) c.avisos.push(T("paquetes.la_lista_no_existe_7", { donde, sugerir_nota: p.sugerir_nota }));
        if (p.buscar && !/[{]/.test(p.buscar) && !c.estado.listas[p.buscar]) c.avisos.push(T("paquetes.la_lista_no_existe_8", { donde, buscar: p.buscar }));
        if (p.capacidad && !/[{]/.test(p.capacidad) && !c.estado.listas[p.capacidad]) c.avisos.push(T("paquetes.la_lista_no_existe_9", { donde, capacidad: p.capacidad }));
        if (p.capacidad && !(c.estado.listas[p.capacidad] || {}).capacidad) c.avisos.push(T("paquetes.la_lista_no_declara_capacidad", { donde, capacidad: p.capacidad }));
        if (p.actualizar && !/[{]/.test(p.actualizar) && !c.estado.listas[p.actualizar]) c.avisos.push(T("paquetes.la_lista_no_existe_10", { donde, actualizar: p.actualizar }));
        if (p.avanzar && !/[{]/.test(p.avanzar)) {
          const la = c.estado.listas[p.avanzar];
          if (!la) c.avisos.push(T("paquetes.la_lista_no_existe_11", { donde, avanzar: p.avanzar }));
          else if (p.campo && !/[{]/.test(p.campo) ? ((la.campos || {})[p.campo] || {}).tipo !== "barra" : !Object.values(la.campos || {}).some((x) => x.tipo === "barra")) c.avisos.push(T("paquetes.avanzar_necesita_un_campo_barra_en", { donde, avanzar: p.avanzar, x: (p.campo ? " " + T("paquetes.el_campo_no_lo_es", { campo: p.campo }) : "") }));
        }
        if (p.avanzar !== undefined && !p.elemento) c.avisos.push(T("paquetes.avanzar_necesita_elemento", { donde }));
        // `acciones` de un `sugerir_nota` (ej. «Anotar y avanzar»): el procedimiento puede ser de otro paquete (si no está, el botón no sale).
        for (const a of p.sugerir_nota !== undefined && Array.isArray(p.acciones) ? p.acciones : []) {
          if (!U.esObjeto(a) || !a.procedimiento) { c.avisos.push(T("paquetes.acciones_cada_una_necesita", { donde })); continue; }
          if (a.si !== undefined) { const err = E.validar(String(a.si)); if (err) c.avisos.push(T("paquetes.accion_la_condicion_si_no_se", { donde, texto: (a.texto || a.procedimiento), err })); }
        }
        if (p.para_cada && !/[{]/.test(p.para_cada) && !c.estado.listas[p.para_cada]) c.avisos.push(T("paquetes.la_lista_no_existe_12", { donde, para_cada: p.para_cada }));
        for (const b of Array.isArray(p.botones) ? p.botones : []) {
          if (b && b.para_cada && !/[{]/.test(b.para_cada) && !c.estado.listas[b.para_cada]) c.avisos.push(T("paquetes.botones_la_lista_no_existe", { donde, para_cada: b.para_cada }));
          if (b && b.procedimiento && !/[{]/.test(b.procedimiento) && !c.procedimientos[b.procedimiento] && !c.tablas[b.procedimiento]) c.avisos.push(T("paquetes.botones_el_procedimiento_no_existe", { donde, procedimiento: b.procedimiento }));
        }
        if (p.ubicar && !/[{]/.test(p.ubicar) && !(c.estado.listas[p.ubicar] || {}).mapa) c.avisos.push(T("paquetes.la_lista_no_existe_o_no", { donde, ubicar: p.ubicar }));
        if (p.ubicar !== undefined && !p.de) c.avisos.push(T("paquetes.ubicar_necesita_de_el_elemento_donde", { donde }));
        if (p.buscar && (!!p.subir !== !!p.hasta)) c.avisos.push(T("paquetes.buscar_con_subir_necesita_tambien_hasta", { donde }));
        for (const r of p.reformular !== undefined ? p.reglas || [] : []) {
          if (!c.reformulaciones[r]) c.avisos.push(T("paquetes.la_reformulacion_no_existe", { donde, r }));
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
    for (const pr of Object.values(c.procedimientos)) revisarPasos(pr.pasos, T("paquetes.procedimiento", { id: pr.id }));
    for (const id of c.al_cerrar_escena) if (!c.procedimientos[id]) c.avisos.push(T("paquetes.al_cerrar_escena_el_procedimiento_no", { id }));
    for (const t of Object.values(c.tablas)) {
      if (t.procedimiento && !c.procedimientos[t.procedimiento]) c.avisos.push(T("paquetes.tabla_el_procedimiento_no_existe", { id: t.id, procedimiento: t.procedimiento }));
      for (const pat of t.temas || []) {
        try { new RegExp(pat); } catch (e) { c.avisos.push(T("paquetes.tabla_tema_invalido", { id: t.id, pat })); }
      }
      for (const e of t.entradas || []) revisarPasos(e.luego, T("paquetes.tabla_4", { id: t.id }));
      for (const r of t.resultados || []) {
        revisarPasos(r.luego, T("paquetes.tabla_4", { id: t.id }));
        if (r.si) { const err = E.validar(r.si); if (err) c.avisos.push(T("paquetes.tabla_5", { id: t.id, err })); }
      }
    }
    for (const rf of Object.values(c.reformulaciones)) {
      for (const r of rf.reglas || []) {
        if (r.de === undefined) continue;
        try { new RegExp(r.de, "iu"); } catch (e) { c.avisos.push(T("paquetes.reformulacion_patron_invalido", { id: rf.id, de: r.de })); }
      }
    }
    for (const it of c.interprete.intenciones) {
      for (const pat of it.patrones || []) {
        try { new RegExp(pat); } catch (e) { c.avisos.push(T("paquetes.intencion_patron_invalido", { id: it.id, pat })); }
      }
    }
    if (c.interprete.fichas) {
      const [t, e] = String(c.interprete.fichas).split(".");
      if (!c.tablas[t] || !(c.tablas[t].ejes || []).some((x) => x.id === e)) c.avisos.push(T("paquetes.interprete_el_eje_de_las_fichas", { fichas: c.interprete.fichas }));
    }
    for (const s of c.interprete.sugerencias) {
      if (!c.estado.listas[s.lista]) c.avisos.push(T("paquetes.sugerencia_la_lista_no_existe", { lista: s.lista }));
      try { new RegExp(s.patron, "u"); } catch (e) { c.avisos.push(T("paquetes.sugerencia_patron_invalido", { patron: s.patron })); }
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
