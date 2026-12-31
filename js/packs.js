// Loading, saving and combining content packs (see docs/pack-format.md).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const IMPORTED_KEY = "narrador.paquetes.importados";
  const EDITED_KEY = "narrador.paquetes.editados"; // the player's own versions of packs that come with the app
  const FORMAT = 1;

  const P = {
    available: new Map(), // id → { datos, origen: "app" | "importado", edited?, original? }
    loads: [],             // promises of the indexes in progress
    errors: [],            // problems when loading files
  };

  // ---- Registry ----

  function register(data, origin) {
    if (!U.isObject(data) || !data.id) throw new Error(T("packs.the_pack_has_no_id"));
    if (data.formato !== FORMAT) throw new Error(T("packs.pack_uses_format_this_engine", { id: data.id, format: data.formato, FORMAT }));
    P.available.set(data.id, { datos: data, origen: origin });
  }

  // Called by the packs' .js files: Narrador.paquete({...})
  N.paquete = function (data) {
    try { register(data, "app"); }
    catch (e) { P.errors.push(e.message); }
  };

  // Called by indice.js: Narrador.indice(["a.js", "b.js"]). Loads in order.
  N.indice = function (files) {
    const current = document.currentScript && document.currentScript.src;
    const base = current ? current.slice(0, current.lastIndexOf("/") + 1) : "";
    const loading = (async () => {
      for (const a of files) {
        try { await P.loadScript(base + a); }
        catch (e) { P.errors.push(T("packs.could_not_load_pack", { a })); }
      }
    })();
    P.loads.push(loading);
  };

  P.loadScript = function (url) {
    return new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = url;
      s.onload = () => ok();
      s.onerror = () => fail(new Error(T("packs.could_not_load", { url })));
      document.head.appendChild(s);
    });
  };

  // Loads the indexes that exist (missing ones are ignored) and the imported packs.
  P.loadAll = async function (indices) {
    for (const i of indices) {
      try { await P.loadScript(i); } catch (e) { /* optional index */ }
    }
    await Promise.all(P.loads);
    P.readImported();
    P.readEdited();
  };

  // ---- Imported (saved in the browser) ----

  // Accepts plain JSON or the Narrador.paquete({...}) wrapper; it never executes the file.
  P.unwrap = function (text) {
    let t = String(text).trim().replace(/^﻿/, "");
    const m = /^Narrador\.paquete\s*\(([\s\S]*)\)\s*;?\s*$/.exec(t);
    if (m) t = m[1];
    return JSON.parse(t);
  };

  function readStorage() {
    try { return JSON.parse(N.storage.read(IMPORTED_KEY) || "{}"); }
    catch (e) { return {}; }
  }

  P.readImported = function () {
    const savedOnes = readStorage();
    for (const id of Object.keys(savedOnes)) {
      try { register(savedOnes[id], "importado"); }
      catch (e) { P.errors.push(e.message); }
    }
  };

  P.importPack = function (text) {
    const data = P.unwrap(text);
    register(data, "importado");
    const savedOnes = readStorage();
    savedOnes[data.id] = data;
    N.storage.write(IMPORTED_KEY, JSON.stringify(savedOnes));
    return data;
  };

  P.deleteImported = function (id) {
    const savedOnes = readStorage();
    delete savedOnes[id];
    N.storage.write(IMPORTED_KEY, JSON.stringify(savedOnes));
    const editedOnes = readEditedStorage();
    if (editedOnes[id]) { delete editedOnes[id]; N.storage.write(EDITED_KEY, JSON.stringify(editedOnes)); }
    const d = P.available.get(id);
    if (d && d.origen === "importado") P.available.delete(id);
  };

  // ---- Created and edited from the app ----
  // A pack that comes with the app is not modified on disk: the edit stays as "my version" in the browser
  // and covers the original (it can be restored). A new, duplicated or imported pack is saved as imported.

  function readEditedStorage() {
    try { return JSON.parse(N.storage.read(EDITED_KEY) || "{}"); }
    catch (e) { return {}; }
  }

  P.readEdited = function () {
    const editedOnes = readEditedStorage();
    for (const id of Object.keys(editedOnes)) {
      try {
        const reg = P.available.get(id);
        if (reg && reg.origen === "app") {
          if (!U.isObject(editedOnes[id]) || editedOnes[id].formato !== FORMAT) throw new Error(T("packs.your_version_of_is_not_valid", { id }));
          P.available.set(id, { datos: editedOnes[id], origen: "app", edited: true, original: reg.datos });
        } else if (!reg) {
          register(editedOnes[id], "importado"); // the original is not in this installation: it stays as the player's own pack
        }
      } catch (e) { P.errors.push(e.message); }
    }
  };

  P.validId = function (id) { return /^[a-z0-9][a-z0-9_-]*$/.test(String(id)); };

  // Saves the pack as it was left in the editor (it keeps its id). Fails if the browser does not allow saving.
  P.saveEdit = function (data) {
    if (!U.isObject(data) || !data.id) throw new Error(T("packs.the_pack_has_no_id"));
    if (data.formato !== FORMAT) throw new Error(T("packs.the_format_has_to_be", { FORMAT }));
    const copy = U.clone(data);
    const reg = P.available.get(copy.id);
    if (reg && reg.origen === "app") {
      const editedOnes = readEditedStorage();
      editedOnes[copy.id] = copy;
      N.storage.write(EDITED_KEY, JSON.stringify(editedOnes));
      P.available.set(copy.id, { datos: copy, origen: "app", edited: true, original: reg.original || reg.datos });
    } else {
      const savedOnes = readStorage();
      savedOnes[copy.id] = copy;
      N.storage.write(IMPORTED_KEY, JSON.stringify(savedOnes));
      register(copy, "importado");
    }
    return copy;
  };

  // Returns a pack of the app to its original version.
  P.restore = function (id) {
    const reg = P.available.get(id);
    if (!reg || !reg.edited) return;
    const editedOnes = readEditedStorage();
    delete editedOnes[id];
    N.storage.write(EDITED_KEY, JSON.stringify(editedOnes));
    P.available.set(id, { datos: reg.original, origen: "app" });
  };

  P.createNew = function (id, name) {
    if (!P.validId(id)) throw new Error(T("packs.the_id_can_only_have_lowercase_letters"));
    if (P.available.has(id)) throw new Error(T("packs.there_is_already_a_pack_with_the", { id }));
    return P.saveEdit({
      formato: FORMAT, id, nombre: name || id, nombre_corto: name || id, version: "1.0.0", idioma: N.language.current, licencia: "", requiere: [],
      opciones: {}, estado: { valores: {}, listas: {} }, tablas: {}, procedimientos: {}, textos: {}, reformulaciones: {}, interprete: { atajos: [] },
    });
  };

  // The player's own copy of a pack (from the app, imported or their own) with another id.
  P.duplicate = function (id, newId, name) {
    const reg = P.available.get(id);
    if (!reg) throw new Error(T("packs.there_is_no_pack", { id }));
    if (!P.validId(newId)) throw new Error(T("packs.the_id_can_only_have_lowercase_letters_2"));
    if (P.available.has(newId)) throw new Error(T("packs.there_is_already_a_pack_with_the_2", { newId }));
    const copy = U.clone(reg.datos);
    copy.id = newId;
    copy.nombre = name || T("packs.copy", { name: (reg.datos.nombre || id) });
    copy.reemplaza = reg.datos.reemplaza || id;
    return P.saveEdit(copy);
  };

  // The file ready to be placed in paquetes/ or imported in another browser.
  P.exportGame = function (id) {
    const reg = P.available.get(id);
    if (!reg) throw new Error(T("packs.there_is_no_pack", { id }));
    return "Narrador.paquete(" + JSON.stringify(reg.datos, null, 1) + ");\n";
  };

  // The language of some packs: that of the first one that states one the app has. The old ones did not state it: Spanish.
  P.languageOf = function (list) {
    for (const d of list) { const id = N.language.recognize(d.idioma); if (id) return id; }
    return "es";
  };
  // Is it in another of the languages the app has? One that does not state its own, or states a different one, works for any.
  P.ofOtherLanguage = (data, language) => { const id = N.language.recognize(data.idioma); return !!id && id !== language; };
  const dataOf = (ids) => ids.filter((id) => P.available.has(id)).map((id) => P.available.get(id).datos);
  // The app's languages that those packs state (ids). More than one: the game has them mixed.
  P.languagesOf = (ids) => { const l = dataOf(ids).map((d) => N.language.recognize(d.idioma)); return N.language.AVAILABLE.map((x) => x.id).filter((id) => l.includes(id)); };

  // Default order (the packs of a new game): all those available in that language (the interface's, if no other is
  // given), each one after those it requires. A pack with `apagado_en_partidas_nuevas` stays out, unless another one
  // in the list requires it.
  P.defaultOrder = function (language) {
    const ids = Array.from(P.available.keys()).filter((id) => {
      const d = P.available.get(id).datos;
      return d.apagado_en_partidas_nuevas !== true && !P.ofOtherLanguage(d, language || N.language.current);
    });
    const res = [], seen = new Set();
    function visit(id, stack) {
      if (seen.has(id) || stack.has(id) || !P.available.has(id)) return;
      stack.add(id);
      for (const r of P.available.get(id).datos.requiere || []) visit(r, stack);
      seen.add(id);
      res.push(id);
    }
    ids.forEach((id) => visit(id, new Set()));
    return res;
  };

  // Packs with `activar_en_partidas_existentes`: they are added on their own, only once, to the list of packs of a game
  // (`list`, from lowest to highest priority) right before the first one that requires them, or at the end if none does. `added` (from the
  // game) remembers which ones were already seen, so the one the player unticks does not come back. Returns the ids that were added.
  // Those in a language other than the game's are not added. If it is not known which one it is (none of its packs states it, or they are
  // mixed), none that states its own is added, and it is not recorded either: it is left for when it is known.
  P.addNew = function (list, addedSoFar) {
    const freshOnes = [], languages = P.languagesOf(list), language = languages.length === 1 ? languages[0] : "";
    for (const [id, reg] of P.available) {
      if (reg.datos.activar_en_partidas_existentes !== true || addedSoFar.includes(id) || P.ofOtherLanguage(reg.datos, language)) continue;
      addedSoFar.push(id);
      if (list.includes(id)) continue;
      const i = list.findIndex((x) => P.available.has(x) && (P.available.get(x).datos.requiere || []).includes(id));
      if (i >= 0) list.splice(i, 0, id); else list.push(id);
      freshOnes.push(id);
    }
    return freshOnes;
  };

  // ---- Combination ----

  // Joins the active packs into a single "content". The last one in the list wins.
  P.combine = function (ids) {
    const list = [], missingOnes = [];
    for (const id of ids) {
      const reg = P.available.get(id);
      if (reg) list.push(reg.datos); else missingOnes.push(T("packs.pack_is_missing", { id }));
    }
    const c = P.combineData(list, ids);
    c.avisos.unshift(...missingOnes);
    return c;
  };

  // The same, but with the data at hand (the editor checks a pack without having saved it).
  P.combineData = function (list, ids) {
    ids = ids || list.map((d) => d.id);
    const c = {
      idioma: P.languageOf(list),   // which language the game is played in: it is used to understand what is written
      paquetes: [], tablas: {}, procedimientos: {}, textos: {}, opciones: {}, reformulaciones: {},
      estado: { valores: {}, listas: {} },
      interprete: { por_defecto: null, intenciones: [], atajos: [], fichas: null, sugerencias: [] },
      ayuda: { guias: {}, tutoriales: {}, sugerencias: [] },
      interpretacion: { guias: [], ganchos: [], inspiracion: [] },
      al_cerrar_escena: [],
      avisos: [],
    };
    const shadows = new Map();
    for (const d of list) {
      c.paquetes.push(d);
      for (const r of d.requiere || []) {
        // The player's own copy (`reemplaza`) fulfils what the original pack asked for.
        if (!ids.includes(r) && !list.some((x) => x.reemplaza === r)) c.avisos.push(T("packs.requires_pack_which_is_not_active", { id: d.id, r }));
      }
      for (const [k, t] of Object.entries(d.tablas || {})) {
        try { c.tablas[k] = normalizeTable(k, t, d.id, c.avisos); }
        catch (e) { c.avisos.push(T("packs.table", { k, id: d.id, message: e.message })); }
      }
      for (const [k, v] of Object.entries(d.procedimientos || {})) c.procedimientos[k] = Object.assign({ id: k, paquete: d.id }, v);
      // Procedures that run every time a scene ends (wherever the closing comes from). Those of all the packs are added up.
      for (const id of [].concat(d.al_cerrar_escena || [])) if (id && !c.al_cerrar_escena.includes(id)) c.al_cerrar_escena.push(String(id));
      for (const [k, v] of Object.entries(d.textos || {})) c.textos[k] = Array.isArray(v) ? v : [v];
      for (const [k, v] of Object.entries(d.opciones || {})) c.opciones[k] = Object.assign({ id: k, paquete: d.id }, v);
      for (const [k, v] of Object.entries(d.reformulaciones || {})) c.reformulaciones[k] = Object.assign({ id: k, paquete: d.id }, v);
      const est = d.estado || {};
      for (const [k, v] of Object.entries(est.valores || {})) c.estado.valores[k] = Object.assign({ id: k, paquete: d.id }, v);
      for (const [k, v] of Object.entries(est.listas || {})) {
        const earlier = c.estado.listas[k] || { id: k, campos: {} };
        const fields = Object.assign({}, earlier.campos);
        for (const [ck, cv] of Object.entries(v.campos || {})) fields[ck] = normalizeField(ck, cv);
        // The suggested rolls (sheets and map) remember which pack they come from: so an `intencion` repeated in
        // another pack uses this one's (see N.interpreter.find). They are copies: the pack's data is not touched.
        const withPack = (as) => Array.isArray(as) ? as.map((a) => U.isObject(a) ? Object.assign({ paquete: d.id }, a) : a) : as;
        const extra = { campos: fields };
        // `mostrar` and `inferir` are added field by field, and `orden` appends at the end the fields it did not name yet:
        // so a pack adds fields to another one's list (e.g. Exploration the Place field to the Basic pack's Trackers) without overriding its rules.
        if (v.mostrar && earlier.mostrar) extra.mostrar = Object.assign({}, earlier.mostrar, v.mostrar);
        if (v.inferir && earlier.inferir) extra.inferir = Object.assign({}, earlier.inferir, v.inferir);
        if (Array.isArray(v.orden) && Array.isArray(earlier.orden)) extra.orden = earlier.orden.concat(v.orden.filter((x) => !earlier.orden.includes(x)));
        if (v.absorbe && earlier.absorbe) extra.absorbe = [].concat(earlier.absorbe, v.absorbe);
        // The suggested rolls are also added up: so a pack adds buttons to the sheet of another one's list (e.g. NPC to the Basic pack's NPCs).
        if (v.acciones) extra.acciones = [].concat(earlier.acciones || [], withPack(v.acciones));
        if (U.isObject(v.mapa) && v.mapa.al_llegar_acciones) extra.mapa = Object.assign({}, v.mapa, { al_llegar_acciones: withPack(v.mapa.al_llegar_acciones) });
        c.estado.listas[k] = Object.assign({}, earlier, v, extra);
      }
      const int = d.interprete || {};
      if (int.por_defecto) c.interprete.por_defecto = int.por_defecto;
      for (const it0 of int.intenciones || []) {
        const it = Object.assign({ paquete: d.id }, it0);
        const i = c.interprete.intenciones.findIndex((x) => x.id === it.id);
        if (i >= 0) {
          // The losing one is not deleted: it stays «in the shadow» with another id («pregunta@basico»). The written text does not use it
          // (it always goes to the winning one), but its own pack's buttons do (see N.interpreter.find).
          const oldOne = c.interprete.intenciones[i];
          if (oldOne.paquete) shadows.set(oldOne.id + "@" + oldOne.paquete, Object.assign({}, oldOne, { id: oldOne.id + "@" + oldOne.paquete, base: oldOne.id, shadow: true, oculta: true }));
          c.interprete.intenciones[i] = it;
        } else c.interprete.intenciones.push(it);
      }
      for (const a of int.atajos || []) c.interprete.atajos.push(Object.assign({ paquete: d.id }, a));
      if (int.fichas) c.interprete.fichas = int.fichas;
      for (const s of int.sugerencias || []) c.interprete.sugerencias.push(s);
      // Hints to interpret: the question guides are added up (one with the same id replaces the earlier one); the extra rolls are joined.
      const interp = d.interpretacion || {};
      for (const g of interp.guias || []) {
        const newOne = Object.assign({ paquete: d.id }, g);
        const i = newOne.id ? c.interpretacion.guias.findIndex((x) => x.id === newOne.id) : -1;
        if (i >= 0) c.interpretacion.guias[i] = newOne; else c.interpretacion.guias.push(newOne);
      }
      for (const g of interp.ganchos || []) {
        const newOne = Object.assign({ paquete: d.id }, g);
        const i = newOne.id ? c.interpretacion.ganchos.findIndex((x) => x.id === newOne.id) : -1;
        if (i >= 0) c.interpretacion.ganchos[i] = newOne; else c.interpretacion.ganchos.push(newOne);
      }
      for (const t of interp.inspiracion || []) if (!c.interpretacion.inspiracion.includes(t)) c.interpretacion.inspiracion.push(t);
      // Help: there is one guide per pack; the tutorials share a namespace (the last one wins); the tips are added up.
      const ay = d.ayuda || {};
      if (U.isObject(ay.guia) && Object.keys(ay.guia).length) c.ayuda.guias[d.id] = ay.guia;
      for (const [k, v] of Object.entries(ay.tutoriales || {})) c.ayuda.tutoriales[k] = Object.assign({ id: k, paquete: d.id }, v);
      for (const s of ay.sugerencias || []) c.ayuda.sugerencias.push(Object.assign({ paquete: d.id }, s));
    }
    for (const s of shadows.values()) c.interprete.intenciones.push(s);
    removeMerged(c);
    addBuiltIns(c);
    validateReferences(c);
    return c;
  };

  // A `relaciones` field with `junta` replaces other fields of its list (e.g. «Relación con el PJ», «Amigos / aliados» and
  // «Enemigos» → «Relaciones»): those fields disappear from the list, whichever pack declares them (so an old field
  // does not come back even if another active pack declares it). Their data is moved to the new field when the game is opened (Game.convertRelations).
  function removeMerged(c) {
    for (const def of Object.values(c.estado.listas)) {
      const fields = def.campos || {};
      for (const cd of Object.values(fields)) {
        if (cd.tipo !== "relaciones") continue;
        for (const j of [].concat(cd.junta || [])) {
          const ck = j && j.campo;
          if (ck && fields[ck] && fields[ck].tipo !== "relaciones") delete fields[ck];
        }
      }
    }
  }

  // ---- What belongs to the program itself (not to any pack) ----
  // Two intents that always exist, with any combination of packs (if a pack defines one with the same id, the pack wins):
  //  · «Open question»: the text is a question (it starts with what, how, where…) but no tool recognizes it with
  //    enough conviction to roll on a table (it weighs less than the packs' intents, and loses on a tie),
  //    so the program asks the player how to answer it. It rolls nothing on its own.
  //    It offers the packs' intents marked `ofrecer_en_abierta`, the tables nearest to the phrase and «Another…» (the list used to correct the tag).
  //  · «Roll on a table by name»: asking for any table of the packs by writing its name.
  // The patterns are in the languages of the app; a pack can replace the texts the player sees.
  function addBuiltIns(c) {
    const list = c.interprete.intenciones;
    const hasIt = (id) => list.some((x) => x.id === id), isEnglish = c.idioma === "en";
    if (!hasIt("abierta")) {
      list.push({
        id: "abierta", texto: T("packs.open_question_you_choose_how"), procedimiento: "pregunta_abierta", peso: 2,
        patrones: [isEnglish ? "^(?:what|which|how|who|whose|whom|where|when|why)(?:'?s)?\\b" : "^(que|cual|cuales|como|cuanto|cuanta|cuantos|cuantas|quien|quienes|donde|adonde|cuando|por que|para que)\\b"],
      });
    }
    if (!hasIt("tabla")) {
      list.push({
        id: "tabla", texto: T("packs.roll_on_a_table_by_name"), procedimiento: "{tabla}", peso: 3, oculta: true,
        patrones: [isEnglish ? "^(?:(?:i|we) )?(?:roll|consult)\\b" : "^(tira|tirar|tiro|tirame|consulta|consultar)\\b"],
        parametros: { tabla: { texto: T("packs.table_2"), catalogo: true } },
      });
    }
    if (!c.procedimientos.pregunta_abierta) {
      const offered = list.filter((i) => i.ofrecer_en_abierta && i.procedimiento && !i.shadow).map((i) => ({ id: i.procedimiento, texto: i.texto, aprender: { intencion: i.id } }));
      c.procedimientos.pregunta_abierta = {
        id: "pregunta_abierta", nombre: T("packs.open_question"),
        pasos: [
          { preguntar: "abierta.como", guardar: "op",
            proponer: { texto: "entrada.texto", cantidad: 3, tablas: { intencion: "tabla", parametro: "tabla" } },
            otra: { texto: T("packs.another"), ayuda: T("packs.pick_from_the_list_how_to_resolve"), intencion: "tabla", parametro: "tabla", intenciones: true },
            opciones: offered },
          { si: "vacio(op)", entonces: [{ decir: "abierta.reformular", tipo: "ayuda" }] },
          { si: "!vacio(op)", entonces: [{ llamar: "{op}" }] },
        ],
      };
    }
    if (!c.textos["abierta.como"]) c.textos["abierta.como"] = [T("packs.im_not_sure_how_to_answer_this")];
    if (!c.textos["abierta.reformular"]) c.textos["abierta.reformular"] = [T("packs.try_rewording_it_as_a_yes_or")];
  }

  // Field of a list (e.g. the relationship of an NPC). `valores` accepts texts or { id, texto }.
  function normalizeField(id, def) {
    const d = Object.assign({ id, texto: id }, def);
    const norm = (v) => (U.isObject(v) ? Object.assign({}, v, { id: String(v.id), texto: v.texto || String(v.id) }) : { id: String(v), texto: String(v) });
    if (Array.isArray(def.valores)) d.valores = def.valores.map(norm);
    // `relaciones` field: the `niveles` (e.g. Ally … Enemy) are the values of each row; they are not `valores` on purpose,
    // so that it is not taken for a dropdown with a single value.
    if (Array.isArray(def.niveles)) d.niveles = def.niveles.map(norm);
    return d;
  }

  // ---- Table normalization ----
  // Every form is turned into: table.entradas (simple) or table.cellsN[key] (crossed),
  // where each normalized cell is { modo: "rangos", entradas } or { modo: "condicion", valores }.

  function normalizeEntry(e, i) {
    if (typeof e === "string") return { id: String(i + 1), texto: e, rango: [i + 1, i + 1] };
    const n = Object.assign({}, e);
    n.id = e.id !== undefined ? String(e.id) : String(i + 1);
    if (e.rango !== undefined) n.rango = U.readRange(e.rango);
    return n;
  }

  function normalizeSimple(def, die) {
    if (Array.isArray(def.lista)) return def.lista.map((t, i) => ({ id: String(i + 1), texto: t, rango: [i + 1, i + 1] }));
    if (Array.isArray(def.entradas)) return def.entradas.map(normalizeEntry);
    throw new Error(T("packs.it_needs_entradas_or_lista"));
  }

  function normalizeAxis(axis) {
    return Object.assign({}, axis, {
      texto: axis.texto || axis.id,
      valores: (axis.valores || []).map((v) =>
        U.isObject(v)
          ? Object.assign({}, v, { id: String(v.id), texto: v.texto || String(v.id) })
          : { id: String(v), texto: String(v), numeric: typeof v === "number" }
      ),
    });
  }

  // Checks that a table of ranges covers the whole die without gaps or overlaps.
  function reviewCoverage(name, entries, die, notices) {
    const ext = U.diceBounds(die);
    if (!ext) return;
    const usedSoFar = new Map();
    for (const e of entries) {
      if (!e.rango) continue;
      for (let n = e.rango[0]; n <= e.rango[1]; n++) {
        if (usedSoFar.has(n)) notices.push(T("packs.appears_in_and_in", { name, n, get: usedSoFar.get(n), text: e.texto }));
        usedSoFar.set(n, e.texto);
      }
    }
    const missingOnes = [];
    for (let n = ext[0]; n <= ext[1]; n++) if (!usedSoFar.has(n)) missingOnes.push(n);
    if (missingOnes.length) notices.push(T("packs.there_is_no_result_for", { name, missing: missingOnes.slice(0, 10).join(", "), x: (missingOnes.length > 10 ? "…" : "") }));
  }

  // What the result of a table, a procedure or a step talks about, to interpret it with AI (`tipo_interpretacion`, optional).
  // A new type is added here: the editor offers it and js/query.js sends it.
  P.INTERPRETATION_TYPES = [
    { id: "persona", texto: T("packs.person") }, { id: "gancho", texto: T("packs.hook") }, { id: "lugar", texto: T("packs.place") },
    { id: "objeto", texto: T("packs.object") }, { id: "conversacion", texto: T("packs.conversation") },
    { id: "suceso", texto: T("packs.event") }, { id: "oraculo", texto: T("packs.yes_or_no") }, { id: "rumor", texto: T("packs.rumor") },
    { id: "tono", texto: T("packs.tone") },
  ];
  P.isInterpretationType = (id) => P.INTERPRETATION_TYPES.some((x) => x.id === id);

  function normalizeTable(id, def, pack, notices) {
    const t = Object.assign({}, def, { id, paquete: pack, nombre: def.nombre || id });
    if (t.tipo_interpretacion && !P.isInterpretationType(t.tipo_interpretacion)) {
      notices.push(T("packs.table_the_interpretation_type_does_not", { name: t.nombre, pack, interpretation_type: t.tipo_interpretacion, INTERPRETATION_TYPES: P.INTERPRETATION_TYPES.map((x) => x.id).join(", ") }));
      delete t.tipo_interpretacion;
    }
    t.dado = def.dado || "d100";
    if (t.dado !== "pesos" && !U.readDie(t.dado)) throw new Error(T("packs.invalid_die", { die: t.dado }));
    const tag = T("packs.table_3", { name: t.nombre, pack });

    if (def.tipo === "simple") {
      t.entradas = normalizeSimple(def, t.dado);
      if (t.dado !== "pesos") reviewCoverage(tag, t.entradas, t.dado, notices);
      return t;
    }
    if (def.tipo !== "cruzada") throw new Error(T("packs.unknown_type", { type: def.tipo }));

    t.ejes = (def.ejes || []).map(normalizeAxis);
    if (!t.ejes.length) throw new Error(T("packs.a_crossed_table_needs_ejes"));
    t.resultados = (def.resultados || []).map(normalizeEntry);
    t.cellsN = {};

    // Every combination of values of the axes.
    let keys = [[]];
    for (const axis of t.ejes) {
      const newOnes = [];
      for (const c of keys) for (const v of axis.valores) newOnes.push(c.concat(v.id));
      keys = newOnes;
    }

    for (const combo of keys) {
      const key = combo.join("|");
      const cellName = tag + " [" + combo.join(" × ") + "]";
      let rawText = def.celdas;
      for (const v of combo) rawText = rawText && U.isObject(rawText) ? rawText[v] : undefined;

      if (Array.isArray(rawText)) {
        // Form (i): numbers of the cell + results with a condition.
        t.cellsN[key] = { modo: "condicion", valores: rawText };
      } else if (U.isObject(rawText) && (rawText.lista || rawText.entradas)) {
        // Form (ii): each cell is a simple table.
        const entries = normalizeSimple(rawText, t.dado);
        reviewCoverage(cellName, entries, t.dado, notices);
        t.cellsN[key] = { modo: "rangos", entradas: entries };
      } else if (t.ejes.length === 1 && t.resultados.some((r) => r.rangos)) {
        // Form (iii): each result states its range in each column.
        const entries = [];
        for (const r of t.resultados) {
          const rg = U.readRange(r.rangos ? r.rangos[combo[0]] : null);
          if (rg) entries.push(Object.assign({}, r, { rango: rg }));
        }
        reviewCoverage(cellName, entries, t.dado, notices);
        t.cellsN[key] = { modo: "rangos", entradas: entries };
      } else {
        notices.push(T("packs.the_cell_is_missing", { cellName }));
      }
    }
    return t;
  }

  // Warnings about broken references and malformed expressions.
  // Places a tutorial step can point to (`donde`) and views it can open (`abrir`). See docs/pack-format.md.
  const WHERE_FIXED = ["entrada", "atajos", "diario", "panel", "escena"];
  const WHERE_WITH_VALUE = ["seccion", "atajo", "menu", "accion", "css"];
  const OPEN_FIXED = ["tablas", "paquetes", "opciones", "ayuda", "guias", "partidas", "mazmorra", "conexiones", "cerrar"];
  const OPEN_WITH_VALUE = ["mapa", "generar-mapa"];
  const HELP_EVENTS = ["inicio", "partida-nueva", "mapa-abierto", "mapa-generado", "ubicacion-cambiada"];

  function validateHelp(c) {
    const ay = c.ayuda;
    for (const [id, t] of Object.entries(ay.tutoriales)) {
      const where = T("packs.help_tutorial", { id });
      if (!Array.isArray(t.pasos) || !t.pasos.length) { c.avisos.push(T("packs.it_has_no_steps", { where })); continue; }
      t.pasos.forEach((p, i) => {
        const en = T("packs.step", { where, x: (i + 1) });
        if (!p || (!p.texto && !p.titulo)) c.avisos.push(T("packs.it_has_no_text", { at: en }));
        const [type, ...rest] = String((p && p.donde) || "").split(":");
        const value = rest.join(":");
        if (p && p.donde && !WHERE_FIXED.includes(type) && !(WHERE_WITH_VALUE.includes(type) && value)) c.avisos.push(T("packs.donde_is_not_understood", { at: en, where: p.donde, WHERE_FIXED: WHERE_FIXED.concat(WHERE_WITH_VALUE.map((x) => x + ":…")).join(", ") }));
        if (p && p.donde && type === "seccion" && value && !/^(escena|contexto|conexiones)$/.test(value) && !/^(lista|valores):/.test(value)) c.avisos.push(T("packs.section_has_to_be_lista", { at: en, value }) + "<id>" + T("packs.valores") + "<paquete>" + T("packs.escena_contexto_or_conexiones"));
        if (p && p.donde && type === "seccion" && /^lista:/.test(value) && !c.estado.listas[value.slice(6)]) c.avisos.push(T("packs.list_does_not_exist", { at: en, value: value.slice(6) }));
        if (p && p.donde && type === "atajo" && !c.interprete.atajos.some((a) => a.texto === value)) c.avisos.push(T("packs.there_is_no_shortcut_called", { at: en, value }));
        if (p && p.abrir) {
          const [ta, ...ra] = String(p.abrir).split(":");
          if (!OPEN_FIXED.includes(ta) && !(OPEN_WITH_VALUE.includes(ta) && ra.join(":"))) c.avisos.push(T("packs.abrir_is_not_understood", { at: en, open: p.abrir }));
          if (OPEN_WITH_VALUE.includes(ta) && ra.length && !c.estado.listas[ra.join(":")]) c.avisos.push(T("packs.list_does_not_exist_2", { at: en, ra: ra.join(":") }));
        }
      });
    }
    // The pack's own events: those its procedures ask for with the `ayuda_evento` step.
    const owned = new Set();
    const find = (x) => {
      if (Array.isArray(x)) x.forEach(find);
      else if (U.isObject(x)) {
        if (typeof x.ayuda_evento === "string") owned.add(x.ayuda_evento);
        Object.values(x).forEach(find);
      }
    };
    find(c.procedimientos);
    ay.sugerencias.forEach((s, i) => {
      const en = T("packs.help_tip", { x: (i + 1) }) + (s.id ? " ('" + s.id + "')" : "");
      const w = s.cuando || {};
      if (!s.texto) c.avisos.push(T("packs.it_has_no_text", { at: en }));
      if (!w.procedimiento && !w.intencion && !w.evento) c.avisos.push(T("packs.cuando_has_to_name_a_procedure_an", { at: en }));
      if (w.procedimiento && !c.procedimientos[w.procedimiento]) c.avisos.push(T("packs.procedure_does_not_exist", { at: en, procedure: w.procedimiento }));
      if (w.intencion && !c.interprete.intenciones.some((x) => x.id === w.intencion)) c.avisos.push(T("packs.intent_does_not_exist", { at: en, intent: w.intencion }));
      // If some procedure builds the name of the event with {expressions}, it cannot be known which ones exist: there is no warning.
      const computed = [...owned].some((x) => x.includes("{"));
      if (w.evento && !HELP_EVENTS.includes(w.evento) && !owned.has(w.evento) && !computed) c.avisos.push(T("packs.event_does_not_exist", { at: en, event: w.evento, HELP_EVENTS: HELP_EVENTS.concat([...owned]).join(", ") }));
      if (s.lista_vacia && !c.estado.listas[s.lista_vacia]) c.avisos.push(T("packs.list_does_not_exist_3", { at: en, empty_list: s.lista_vacia }));
      if (s.tutorial && !ay.tutoriales[s.tutorial]) c.avisos.push(T("packs.tutorial_does_not_exist", { at: en, tutorial: s.tutorial }));
      const g = ay.guias[s.paquete];
      if (s.guia && !(g && (g.secciones || []).some((x) => x && x.id === s.guia))) c.avisos.push(T("packs.the_guide_of_its_pack_has_no", { at: en, guide: s.guia }));
    });
    for (const [pid, g] of Object.entries(ay.guias)) {
      (g.secciones || []).forEach((s, i) => {
        if (s && s.tutorial && !ay.tutoriales[s.tutorial]) c.avisos.push(T("packs.help_guide_of_section_tutorial_does", { pid, x: (i + 1), tutorial: s.tutorial }));
      });
    }
  }

  // Hints to interpret (`interpretacion`): what the guides and the extra rolls name has to exist.
  function validateHints(c) {
    const list = (x) => (x === undefined || x === null ? [] : [].concat(x).map(String));
    c.interpretacion.guias.forEach((g, i) => {
      const en = T("packs.interpretation_guide", { x: (i + 1) }) + (g.id ? " ('" + g.id + "')" : "");
      const w = g.cuando || {};
      if (!Array.isArray(g.preguntas) || !g.preguntas.length) c.avisos.push(T("packs.it_has_no_questions", { at: en }));
      for (const t of list(w.tabla)) if (!c.tablas[t]) c.avisos.push(T("packs.table_does_not_exist", { at: en, t }));
      for (const l of list(w.lista)) if (!c.estado.listas[l]) c.avisos.push(T("packs.list_does_not_exist_4", { at: en, l }));
      for (const x of list(w.intencion)) if (!c.interprete.intenciones.some((y) => y.id === x)) c.avisos.push(T("packs.intent_does_not_exist_2", { at: en, x }));
      // The result is looked for among the entries of the named tables (if there is a single way to know it).
      for (const t of list(w.tabla)) {
        const tb = c.tablas[t];
        const ids = tb && Array.isArray(tb.entradas) ? tb.entradas.map((x) => x.id) : tb && Array.isArray(tb.resultados) ? tb.resultados.map((x) => x.id) : null;
        if (ids) for (const r of list(w.resultado)) if (!ids.includes(r)) c.avisos.push(T("packs.table_has_no_result", { at: en, t, r }));
      }
    });
    const RELATIONS = ["principal", "involucrado", "conexion", "escena"];
    c.interpretacion.ganchos.forEach((g, i) => {
      const en = T("packs.interpretation_hook", { x: (i + 1) }) + (g.id ? " ('" + g.id + "')" : "");
      const w = g.cuando || {};
      if (!Array.isArray(g.plantillas) || !g.plantillas.length) c.avisos.push(T("packs.it_has_no_templates", { at: en }));
      for (const l of list(w.lista)) if (!c.estado.listas[l]) c.avisos.push(T("packs.list_does_not_exist_4", { at: en, l }));
      for (const r of list(w.relacion)) if (!RELATIONS.includes(r)) c.avisos.push(T("packs.relation_does_not_exist", { at: en, r, RELATIONS: RELATIONS.join(", ") }));
    });
    for (const t of c.interpretacion.inspiracion) {
      if (!c.interprete.atajos.some((a) => a.texto === t)) c.avisos.push(T("packs.interpretation_there_is_no_shortcut", { t }));
    }
  }

  function validateReferences(c) {
    const E = N.expressions;
    validateHelp(c);
    validateHints(c);
    // `principal` of an action (button in orange): true/false or a condition.
    const reviewMain = (a, where) => {
      if (a.principal === undefined || typeof a.principal === "boolean") return;
      if (typeof a.principal !== "string") { c.avisos.push(T("packs.principal_has_to_be_true_false_or", { where })); return; }
      const err = E.validate(a.principal);
      if (err) c.avisos.push(T("packs.the_principal_condition_is_not", { where, err }));
    };
    for (const [lk, l] of Object.entries(c.estado.listas)) {
      const gen = l.mapa && l.mapa.generador;
      if (gen) {
        if (!c.procedimientos[gen.procedimiento]) c.avisos.push(T("packs.list_map_generator_procedure_does_not", { lk, procedure: (gen.procedimiento || "") }));
        if (gen.rio && gen.rio.procedimiento && !c.procedimientos[gen.rio.procedimiento]) c.avisos.push(T("packs.list_map_generator_the_river_procedure", { lk, procedure: gen.rio.procedimiento }));
        const vt = ((l.campos || {})[gen.campo_terreno] || {}).valores || [];
        if (gen.mar && gen.mar.sigue !== undefined && !(typeof gen.mar.sigue === "number" && gen.mar.sigue >= 0 && gen.mar.sigue <= 1)) c.avisos.push(T("packs.list_map_generator_mar_sigue_has_to", { lk }));
        if (gen.mar && gen.mar.costa && !vt.some((v) => v.id === gen.mar.costa)) c.avisos.push(T("packs.list_map_generator_the_coast_is_not", { lk, coast: gen.mar.costa }));
        if (!(l.campos || {})[gen.campo_terreno]) c.avisos.push(T("packs.list_map_generator_the_terrain_field", { lk, terrain_field: (gen.campo_terreno || "") }));
      }
      // Discovering when traveling and actions on arrival.
      const desc = l.mapa && l.mapa.descubrir;
      if (desc) {
        for (const k of ["al_llegar", "vecinas"]) if (desc[k] && ["terreno", "todo"].indexOf(desc[k]) < 0) c.avisos.push(T("packs.list_map_descubrir_has_to_be_terreno", { lk, k }));
        const ct = desc.campo_terreno || (gen && gen.campo_terreno);
        if (!ct || !(l.campos || {})[ct]) c.avisos.push(T("packs.list_map_descubrir_needs_a_terrain", { lk }));
      }
      for (const a of (l.mapa && l.mapa.al_llegar_acciones) || []) {
        if (a.intencion && !a.procedimiento) {
          if (!(c.interprete.intenciones || []).some((x) => x.id === a.intencion)) c.avisos.push(T("packs.list_map_arrival_action_intent_does", { lk, text: (a.texto || ""), intent: a.intencion }));
        } else if (!c.procedimientos[a.procedimiento]) c.avisos.push(T("packs.list_map_arrival_action_procedure_does", { lk, text: (a.texto || ""), procedure: (a.procedimiento || "") }));
        if (a.donde !== undefined && !["aqui", "todas"].includes(a.donde)) c.avisos.push(T("packs.list_map_arrival_action_donde_has_to", { lk, text: (a.texto || "") }));
        if (a.si) { const err = N.expressions.validate(a.si); if (err) c.avisos.push(T("packs.list_map_arrival_action_the_si", { lk, text: (a.texto || ""), err })); }
        reviewMain(a, T("packs.list_map_arrival_action", { lk, text: (a.texto || "") }));
      }
      if (l.mapa && U.isObject(l.mapa.mazmorra)) reviewMain(l.mapa.mazmorra, T("packs.list_mapa_mazmorra_enter_the_dungeon", { lk }));
      const gz = l.mapa && U.isObject(l.mapa.mazmorra) && l.mapa.mazmorra.generar;
      if (gz) {
        const d = T("packs.list_mapa_mazmorra_generar", { lk });
        if (!U.isObject(gz) || !c.procedimientos[gz.procedimiento]) c.avisos.push(T("packs.procedure_does_not_exist_2", { d, x: ((gz && gz.procedimiento) || "") }));
        else for (const [t, pr] of Object.entries(gz.desde || {})) if (!c.procedimientos[pr]) c.avisos.push(T("packs.from_procedure_does_not_exist", { d, t, pr }));
        if (U.isObject(gz) && !Object.keys(gz.desde || {}).length) c.avisos.push(T("packs.desde_is_missing_which_procedure_runs", { d }));
      }
      const pz = l.mapa && U.isObject(l.mapa.mazmorra) && l.mapa.mazmorra.puntos;
      if (pz) {
        const d = T("packs.list_mapa_mazmorra_puntos", { lk });
        if (!U.isObject(pz)) c.avisos.push(T("packs.it_has_to_be_an_object_campos", { d }));
        else {
          for (const k of Object.keys(U.isObject(pz.campos) ? pz.campos : {})) if (!(l.campos || {})[k]) c.avisos.push(T("packs.field_does_not_exist", { d, k }));
          if (pz.campos !== undefined && !U.isObject(pz.campos)) c.avisos.push(T("packs.campos_has_to_be_an_object_field", { d }));
          if (pz.dentro && !(l.campos || {})[pz.dentro]) c.avisos.push(T("packs.field_dentro_does_not_exist", { d, inside: pz.dentro }));
        }
      }
      for (const m of (l.mapa && Array.isArray(l.mapa.marcas) ? l.mapa.marcas : [])) {
        const d = T("packs.list_map_marker", { lk, x: ((m && (m.texto || m.icono)) || "") });
        if (!U.isObject(m) || !m.icono) { c.avisos.push(T("packs.icono_is_missing", { d })); continue; }
        if (!(l.campos || {})[m.campo]) c.avisos.push(T("packs.field_does_not_exist_2", { d, field: (m.campo || "") }));
        if (!Array.isArray(m.valores) || !m.valores.length) c.avisos.push(T("packs.valores_is_missing_a_list_of_values", { d }));
      }
      const gm = l.mapa && l.mapa.generador && l.mapa.generador.mazmorras;
      if (gm) {
        const d = T("packs.list_map_generador_mazmorras", { lk });
        if (!c.procedimientos[gm.procedimiento]) c.avisos.push(T("packs.procedure_does_not_exist_3", { d, procedure: (gm.procedimiento || "") }));
        if (gm.entrada && !c.procedimientos[gm.entrada]) c.avisos.push(T("packs.the_entrance_procedure_does_not_exist", { d, entry: gm.entrada }));
        if (!Array.isArray(gm.opciones) || !gm.opciones.length || gm.opciones.some((x) => !U.isObject(x) || typeof x.prob !== "number" || !x.texto)) c.avisos.push(T("packs.opciones_has_to_be_a_list_of", { d }));
        if (gm.si) { const err = N.expressions.validate(gm.si); if (err) c.avisos.push(T("packs.the_si_condition_is_not_understood", { d, err })); }
      }
      const gr = l.mapa && l.mapa.guia_rapida;
      if (gr && !gr.texto) c.avisos.push(T("packs.list_map_guia_rapida_needs_a_text", { lk }));
      // Capacity (e.g. points of interest by settlement size): the field the maximum comes from and the one that says «inside» have to exist.
      const cap = l.capacidad;
      if (cap) {
        if (!(l.campos || {})[cap.campo]) c.avisos.push(T("packs.list_capacity_field_does_not_exist", { lk, field: (cap.campo || "") }));
        const cd = (l.campos || {})[cap.dentro];
        if (!cd || cd.tipo !== "lista" || cd.lista !== lk) c.avisos.push(T("packs.list_capacity_dentro_has_to_be_a", { lk }));
        if (!U.isObject(cap.valores) || !Object.keys(cap.valores).length) c.avisos.push(T("packs.list_capacity_valores_is_missing_the", { lk }));
        else {
          const ids = (((l.campos || {})[cap.campo] || {}).valores || []).map((v) => v.id);
          for (const [vk, vv] of Object.entries(cap.valores)) {
            if (ids.length && !ids.includes(vk)) c.avisos.push(T("packs.list_capacity_is_not_a_value_of", { lk, vk, field: cap.campo }));
            if (typeof vv !== "number" || vv < 0) c.avisos.push(T("packs.list_capacity_the_maximum_of_has_to", { lk, vk }));
          }
        }
      }
      // Fields that depend on others (`mostrar`, `inferir`, `orden`): everything they name has to exist.
      const exists = (ck) => !!(l.campos || {})[ck];
      for (const [ck, m] of Object.entries(l.mostrar || {})) {
        if (!exists(ck)) c.avisos.push(T("packs.list_mostrar_field_does_not_exist", { lk, ck }));
        // A condition `{ "alguna": [ … ] }` is met if any of the ones inside is met.
        for (const cond of [].concat(m || []).flatMap((x) => x && Array.isArray(x.alguna) ? x.alguna : [x])) {
          if (!exists((cond || {}).campo)) c.avisos.push(T("packs.list_mostrar_it_depends_on_field_which", { lk, ck, x: ((cond || {}).campo || "") }));
        }
      }
      for (const [ck, rules] of Object.entries(l.inferir || {})) {
        if (!exists(ck)) c.avisos.push(T("packs.list_inferir_field_does_not_exist", { lk, ck }));
        for (const r of rules || []) if (!exists(r.campo)) c.avisos.push(T("packs.list_inferir_it_uses_field_which_does", { lk, ck, field: (r.campo || "") }));
      }
      if (l.agrupar && !exists(l.agrupar)) c.avisos.push(T("packs.list_agrupar_field_does_not_exist", { lk, grouping: l.agrupar }));
      for (const a of [].concat(l.absorbe || [])) {
        if (!a || !a.lista) c.avisos.push(T("packs.list_absorbe_lista_is_missing", { lk }));
        for (const [ck, ex] of Object.entries((a && a.campos) || {})) {
          if (!exists(ck)) c.avisos.push(T("packs.list_absorbe_field_does_not_exist", { lk, list: a.lista, ck }));
          const err = N.expressions.validate(String(ex));
          if (err) c.avisos.push(T("packs.list_absorbe_field_the_expression_is", { lk, list: a.lista, ck, err }));
        }
      }
      if (l.al_agregar !== undefined) {
        const aa = l.al_agregar;
        if (!U.isObject(aa) || !c.procedimientos[aa.procedimiento]) c.avisos.push(T("packs.list_procedure_al_agregar_does_not", { lk, x: ((aa && aa.procedimiento) || "") }));
        else if (aa.si) { const err = N.expressions.validate(String(aa.si)); if (err) c.avisos.push(T("packs.list_al_agregar_the_si_condition_is", { lk, err })); }
      }
      if (typeof l.diario_en_escena === "string") { const err = N.expressions.validate(l.diario_en_escena); if (err) c.avisos.push(T("packs.list_diario_en_escena_the_condition_is", { lk, err })); }
      // `orden` does not warn: it can name fields of a pack that is not active (e.g. another one's relationship).
      for (const [ck, cd] of Object.entries(l.campos || {})) {
        if (cd.tipo && !["texto", "lista", "varios", "relaciones", "valores", "barra"].includes(cd.tipo)) c.avisos.push(T("packs.list_field_type_does_not_exist_texto", { lk, ck, type: cd.tipo }));
        if (cd.tipo === "relaciones") {
          for (const lx of cd.listas || []) if (!c.estado.listas[lx]) c.avisos.push(T("packs.list_field_it_points_to_list_which", { lk, ck, lx }));
          if (!Array.isArray(cd.listas) || !cd.listas.length) c.avisos.push(T("packs.list_field_a_relaciones_field_needs", { lk, ck }));
          const nv = (cd.niveles || []).map((v) => v.id);
          if (!nv.length) c.avisos.push(T("packs.list_field_a_relaciones_field_needs_2", { lk, ck }));
          if (cd.defecto && nv.length && !nv.includes(String(cd.defecto))) c.avisos.push(T("packs.list_field_the_default_is_not_one", { lk, ck, default: cd.defecto }));
          if (cd.panel_con && !(cd.listas || []).includes(cd.panel_con)) c.avisos.push(T("packs.list_field_panel_con_has_to_be", { lk, ck, panel_with: cd.panel_con }));
          for (const j of [].concat(cd.junta || [])) {
            if (!U.isObject(j) || !j.campo) { c.avisos.push(T("packs.list_field_junta_campo_is_missing", { lk, ck })); continue; }
            if (j.con && !c.estado.listas[j.con]) c.avisos.push(T("packs.list_field_junta_list_does_not_exist", { lk, ck, field: j.campo, with: j.con }));
            if (!j.con && !j.valor) c.avisos.push(T("packs.list_field_junta_it_needs_con_a", { lk, ck, field: j.campo }));
            if (j.valor && nv.length && !nv.includes(String(j.valor))) c.avisos.push(T("packs.list_field_junta_is_not_one_of", { lk, ck, field: j.campo, value: j.valor }));
          }
        }
        if (cd.tipo === "barra") {
          if (cd.max_campo && !exists(cd.max_campo)) c.avisos.push(T("packs.list_field_the_maximum_comes_from", { lk, ck, max_field: cd.max_campo }));
          if (cd.rotulo_campo && !exists(cd.rotulo_campo)) c.avisos.push(T("packs.list_field_the_label_comes_from_field", { lk, ck, caption_field: cd.rotulo_campo }));
          if (!cd.max_campo && !(Number(cd.max) > 0)) c.avisos.push(T("packs.list_field_a_bar_needs_max_a", { lk, ck }));
          if (cd.al_llenarse && !c.procedimientos[cd.al_llenarse]) c.avisos.push(T("packs.list_field_procedure_al_llenarse_does", { lk, ck, when_full: cd.al_llenarse }));
          if (cd.al_mover && !c.procedimientos[cd.al_mover.procedimiento]) c.avisos.push(T("packs.list_field_procedure_al_mover_does_not", { lk, ck, procedure: (cd.al_mover.procedimiento || "") }));
        }
        if (cd.tipo === "varios") for (const lx of cd.listas || []) if (!c.estado.listas[lx]) c.avisos.push(T("packs.list_field_it_points_to_list_which", { lk, ck, lx }));
        if (cd.tipo === "lista" && !c.estado.listas[cd.lista]) c.avisos.push(T("packs.list_field_it_points_to_list_which_2", { lk, ck, list: (cd.lista || "") }));
      }
    }
    // Suggested rolls on the sheets (`acciones` of each list).
    for (const [lk, l] of Object.entries(c.estado.listas)) {
      for (const [i, a] of (l.acciones || []).entries()) {
        const where = T("packs.list_action", { lk, x: (i + 1) }) + (a && a.texto ? " (" + N.language.quotes(a.texto) + ")" : "");
        if (!U.isObject(a) || !a.texto) { c.avisos.push(T("packs.texto_is_missing", { where })); continue; }
        if (!a.intencion && !a.procedimiento) c.avisos.push(T("packs.it_needs_intencion_or_procedimiento", { where }));
        if (a.procedimiento && !/[{]/.test(a.procedimiento) && !c.procedimientos[a.procedimiento] && !c.tablas[a.procedimiento]) c.avisos.push(T("packs.procedure_does_not_exist_4", { where, procedure: a.procedimiento }));
        if (a.intencion && !(c.interprete.intenciones || []).some((x) => x.id === a.intencion)) c.avisos.push(T("packs.intent_does_not_exist_3", { where, intent: a.intencion }));
        if (a.si) { const err = N.expressions.validate(a.si); if (err) c.avisos.push(T("packs.the_si_condition_is_not_understood_2", { where, err })); }
        reviewMain(a, where);
      }
    }
    // `tipo_interpretacion` of a procedure or a step. The engine ignores one that does not exist.
    const reviewType = (x, where) => {
      if (x.tipo_interpretacion && !P.isInterpretationType(x.tipo_interpretacion)) {
        c.avisos.push(T("packs.the_interpretation_type_does_not", { where, interpretation_type: x.tipo_interpretacion, INTERPRETATION_TYPES: P.INTERPRETATION_TYPES.map((t) => t.id).join(", ") }));
      }
    };
    const reviewSteps = (steps, where) => {
      for (const p of steps || []) {
        reviewType(p, where);
        if (p.tirar && !/[{]/.test(p.tirar) && !c.tablas[p.tirar]) c.avisos.push(T("packs.table_does_not_exist_2", { where, roll: p.tirar }));
        // `llamar` also accepts a table (its own procedure is run, e.g. the Words by theme ones).
        if (p.llamar && !/[{]/.test(p.llamar) && !c.procedimientos[p.llamar] && !c.tablas[p.llamar]) c.avisos.push(T("packs.procedure_does_not_exist_5", { where, call: p.llamar }));
        if (typeof p.dado === "string" && !/[{]/.test(p.dado) && !U.readDiceExpression(p.dado)) c.avisos.push(T("packs.the_roll_is_not_understood_e_g", { where, die: p.dado }));
        if (p.elegir && !c.estado.listas[p.elegir]) c.avisos.push(T("packs.list_does_not_exist_5", { where, choose: p.elegir }));
        if (p.elegir && p.filtro !== undefined) { const err = N.expressions.validate(String(p.filtro)); if (err) c.avisos.push(T("packs.the_elegir_filter_is_not_understood", { where, err })); }
        if (p.sugerir && !c.estado.listas[p.sugerir]) c.avisos.push(T("packs.list_does_not_exist_6", { where, suggest: p.sugerir }));
        if (p.sugerir_nota && !c.estado.listas[p.sugerir_nota]) c.avisos.push(T("packs.list_does_not_exist_7", { where, suggest_note: p.sugerir_nota }));
        if (p.buscar && !/[{]/.test(p.buscar) && !c.estado.listas[p.buscar]) c.avisos.push(T("packs.list_does_not_exist_8", { where, find: p.buscar }));
        if (p.capacidad && !/[{]/.test(p.capacidad) && !c.estado.listas[p.capacidad]) c.avisos.push(T("packs.list_does_not_exist_9", { where, capacity: p.capacidad }));
        if (p.capacidad && !(c.estado.listas[p.capacidad] || {}).capacidad) c.avisos.push(T("packs.list_does_not_declare_capacidad", { where, capacity: p.capacidad }));
        if (p.actualizar && !/[{]/.test(p.actualizar) && !c.estado.listas[p.actualizar]) c.avisos.push(T("packs.list_does_not_exist_10", { where, update: p.actualizar }));
        if (p.avanzar && !/[{]/.test(p.avanzar)) {
          const la = c.estado.listas[p.avanzar];
          if (!la) c.avisos.push(T("packs.list_does_not_exist_11", { where, advance: p.avanzar }));
          else if (p.campo && !/[{]/.test(p.campo) ? ((la.campos || {})[p.campo] || {}).tipo !== "barra" : !Object.values(la.campos || {}).some((x) => x.tipo === "barra")) c.avisos.push(T("packs.avanzar_needs_a_barra_field_in_list", { where, advance: p.avanzar, x: (p.campo ? " " + T("packs.field_is_not_one", { field: p.campo }) : "") }));
        }
        if (p.avanzar !== undefined && !p.elemento) c.avisos.push(T("packs.avanzar_needs_elemento", { where }));
        // `acciones` of a `sugerir_nota` (e.g. «Write down and advance»): the procedure can belong to another pack (if it is not there, the button does not appear).
        for (const a of p.sugerir_nota !== undefined && Array.isArray(p.acciones) ? p.acciones : []) {
          if (!U.isObject(a) || !a.procedimiento) { c.avisos.push(T("packs.acciones_each_one_needs_procedimiento", { where })); continue; }
          if (a.si !== undefined) { const err = E.validate(String(a.si)); if (err) c.avisos.push(T("packs.action_the_si_condition_is_not", { where, text: (a.texto || a.procedimiento), err })); }
        }
        if (p.para_cada && !/[{]/.test(p.para_cada) && !c.estado.listas[p.para_cada]) c.avisos.push(T("packs.list_does_not_exist_12", { where, for_each: p.para_cada }));
        for (const b of Array.isArray(p.botones) ? p.botones : []) {
          if (b && b.para_cada && !/[{]/.test(b.para_cada) && !c.estado.listas[b.para_cada]) c.avisos.push(T("packs.botones_list_does_not_exist", { where, for_each: b.para_cada }));
          if (b && b.procedimiento && !/[{]/.test(b.procedimiento) && !c.procedimientos[b.procedimiento] && !c.tablas[b.procedimiento]) c.avisos.push(T("packs.botones_procedure_does_not_exist", { where, procedure: b.procedimiento }));
        }
        if (p.ubicar && !/[{]/.test(p.ubicar) && !(c.estado.listas[p.ubicar] || {}).mapa) c.avisos.push(T("packs.list_does_not_exist_or_has_no", { where, locate: p.ubicar }));
        if (p.ubicar !== undefined && !p.de) c.avisos.push(T("packs.ubicar_needs_de_the_element_where_it", { where }));
        if (p.buscar && (!!p.subir !== !!p.hasta)) c.avisos.push(T("packs.buscar_with_subir_also_needs_hasta_and", { where }));
        for (const r of p.reformular !== undefined ? p.reglas || [] : []) {
          if (!c.reformulaciones[r]) c.avisos.push(T("packs.rewording_rule_does_not_exist", { where, r }));
        }
        const expressions = [p.si, p.valor, p.reformular, p.repetir_si, p.repetir, p.de, p.elemento, p.opciones_de, p.cerrado, p.cuanto, p.filtro];
        if (p.buscar !== undefined && typeof p.id === "string") expressions.push(p.id);
        if (typeof p.devolver === "string") expressions.push(p.devolver);
        else if (U.isObject(p.devolver)) expressions.push(...Object.values(p.devolver));
        if (U.isObject(p.con)) expressions.push(...Object.values(p.con));
        if (U.isObject(p.ejes)) expressions.push(...Object.values(p.ejes));
        if (U.isObject(p.campos)) expressions.push(...Object.values(p.campos));
        for (const ex of expressions) {
          if (typeof ex === "string") {
            const err = E.validate(ex);
            if (err) c.avisos.push(where + ": " + err);
          }
        }
        reviewSteps(p.entonces, where);
        reviewSteps(p.sino, where);
        reviewSteps(p.si_vacia, where);
        reviewSteps(p.pasos, where);
      }
    };
    for (const pr of Object.values(c.procedimientos)) {
      reviewType(pr, T("packs.procedure", { id: pr.id }));
      reviewSteps(pr.pasos, T("packs.procedure", { id: pr.id }));
    }
    for (const id of c.al_cerrar_escena) if (!c.procedimientos[id]) c.avisos.push(T("packs.on_closing_a_scene_procedure_does_not", { id }));
    for (const t of Object.values(c.tablas)) {
      if (t.procedimiento && !c.procedimientos[t.procedimiento]) c.avisos.push(T("packs.table_procedure_does_not_exist", { id: t.id, procedure: t.procedimiento }));
      for (const pat of t.temas || []) {
        try { new RegExp(pat); } catch (e) { c.avisos.push(T("packs.table_invalid_topic", { id: t.id, pat })); }
      }
      for (const e of t.entradas || []) reviewSteps(e.luego, T("packs.table_4", { id: t.id }));
      for (const r of t.resultados || []) {
        reviewSteps(r.luego, T("packs.table_4", { id: t.id }));
        if (r.si) { const err = E.validate(r.si); if (err) c.avisos.push(T("packs.table_5", { id: t.id, err })); }
      }
    }
    for (const rf of Object.values(c.reformulaciones)) {
      for (const r of rf.reglas || []) {
        if (r.de === undefined) continue;
        try { new RegExp(r.de, "iu"); } catch (e) { c.avisos.push(T("packs.rewording_rule_invalid_pattern", { id: rf.id, of: r.de })); }
      }
    }
    for (const it of c.interprete.intenciones) {
      for (const pat of it.patrones || []) {
        try { new RegExp(pat); } catch (e) { c.avisos.push(T("packs.intent_invalid_pattern", { id: it.id, pat })); }
      }
    }
    if (c.interprete.fichas) {
      const [t, e] = String(c.interprete.fichas).split(".");
      if (!c.tablas[t] || !(c.tablas[t].ejes || []).some((x) => x.id === e)) c.avisos.push(T("packs.interpreter_the_axis_for_the_chips", { sheets: c.interprete.fichas }));
    }
    for (const s of c.interprete.sugerencias) {
      if (!c.estado.listas[s.lista]) c.avisos.push(T("packs.suggestion_list_does_not_exist", { list: s.lista }));
      try { new RegExp(s.patron, "u"); } catch (e) { c.avisos.push(T("packs.suggestion_invalid_pattern", { pattern: s.patron })); }
    }
  }

  // Value of a field as everyone sees it (sheet, panel, engine): the saved one; if it is empty, what `inferir` deduces
  // (the first rule that is met) and otherwise, the `defecto`. Two kinds of rule:
  //   { "campo": "dentro", "valor": "locacion" }                       → if «dentro» has any data;
  //   { "campo": "subtipo", "valores": ["reloj"], "valor": "6" }       → if «subtipo» (with its own default) is any of those.
  P.fieldValue = function (def, fields, k, depth) {
    const v = (fields || {})[k];
    // A `relaciones` field stores an object { id → level } (without data: empty; the `defecto` is that of each row).
    const dr = def && def.campos && def.campos[k];
    if (dr && dr.tipo === "relaciones") return U.isObject(v) ? v : "";
    if (v !== undefined && v !== null && v !== "") return String(v);
    if ((depth || 0) < 5) {
      for (const r of ((def && def.inferir) || {})[k] || []) {
        if (!r || r.campo === k) continue;
        if (Array.isArray(r.valores)) {
          if (r.valores.map(String).includes(P.fieldValue(def, fields, r.campo, (depth || 0) + 1))) return String(r.valor);
          continue;
        }
        const o = (fields || {})[r.campo];
        if (o !== undefined && o !== null && o !== "") return String(r.valor);
      }
    }
    const d = def && def.campos && def.campos[k];
    return d && d.defecto ? String(d.defecto) : "";
  };

  // A field with `desde_notas: true` (e.g. the type of location) that is empty can be taken from the start of the notes: the
  // value whose text (or a piece of it: what is separated by «/» and what comes before a parenthesis) or any of its `sinonimos` is
  // what the notes start with (the longest wins). E.g. «Posada / Taberna. Encontrado en…» or «Taberna.» → posada.
  // Returns the id of the value, or "" if there is none.
  P.valueFromNotes = function (def, k, noteList) {
    const cd = def && def.campos && def.campos[k];
    if (!cd || !Array.isArray(cd.valores)) return "";
    const n = U.normalizeText(noteList || "");
    let best = "", len = 0;
    for (const v of cd.valores) {
      if (!v || v.id === "" || v.id === undefined) continue;
      const t = String(v.texto || "");
      const pieces = [t, t.split("(")[0], ...t.split("(")[0].split("/"), ...(v.sinonimos || [])].map((x) => U.normalizeText(x)).filter(Boolean);
      for (const p of pieces) {
        if (p.length > len && n.startsWith(p) && !/[a-z0-9ñ]/.test(n.charAt(p.length))) { best = String(v.id); len = p.length; }
      }
    }
    return best;
  };

  N.packs = P;
})(Narrador);
