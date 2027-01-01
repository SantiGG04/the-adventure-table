// The tag with what was understood: the roll, its data and their options. Here they are drawn and corrected, without rolling.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const { withoutTable, shortName } = N.textView;
  const { visibleName } = N.sheetFields;

  // The options of an axis, to ask for them with buttons (with their shortcut, if they have one).
  function axisOptions(ref) {
    const [t, e] = String(ref).split(".");
    const table = App.content.tablas[t];
    const axis = table && table.ejes ? table.ejes.find((x) => x.id === e) : null;
    return axis ? axis.valores.map((v) => { const a = [].concat(v.atajo || [])[0]; return { id: v.id, texto: v.texto + (a ? " (" + a + ")" : "") }; }) : [];
  }

  // ---------- Interpretation ----------

  // With `pack` (that of the button that asks for it), it prefers the intent of that pack (see N.interpreter.find).
  function intentOf(id, pack) {
    return N.interpreter.find(App.content, id, pack) || undefined;
  }

  function listOfMark(mark) {
    const lists = App.content.estado.listas;
    return Object.keys(lists).find((k) => lists[k].mencion === mark) || null;
  }

  // `v`: the current value (an editable mention that is not in the list is offered anyway).
  function paramOptions(def, v) {
    const c = App.content;
    if (def.mencion && def.editable) {
      // Each option with its visible name (e.g. «0304 · Ohn»), and the one where you are (📍) first. If two have the
      // same name (several «Grassland» hexes), the value is their code, so as not to confuse them.
      const list = listOfMark(def.mencion);
      const here = list ? App.game.location(list) : null;
      let els = list ? App.game.activeItems(list).slice() : [];
      // With `filtro` ({ campo, valores }, e.g. only the trackers of subtype «conflicto»), only those that meet it.
      if (list && def.filtro && def.filtro.campo) {
        const ldef = c.estado.listas[list], vals = (def.filtro.valores || []).map(String);
        els = els.filter((e) => vals.includes(N.packs.fieldValue(ldef, e.campos, def.filtro.campo)));
      }
      if (here && els.includes(here)) { els.splice(els.indexOf(here), 1); els.unshift(here); }
      const ops = els.map((e) => ({ id: App.game.uniqueName(list, e), texto: (e === here ? "📍 " : "") + visibleName(list, e) }));
      if (v && !ops.some((o) => U.normalizeText(o.id) === U.normalizeText(v))) {
        const el = list ? App.game.find(list, v) : null;
        const same = el ? ops.find((o) => o.id === App.game.uniqueName(list, el)) : null;
        if (same) same.id = v; else ops.unshift({ id: v, texto: v });
      }
      return ops;
    }
    if (def.eje) {
      const [t, e] = def.eje.split(".");
      const axis = c.tablas[t] && c.tablas[t].ejes ? c.tablas[t].ejes.find((x) => x.id === e) : null;
      return axis ? axis.valores.map((v) => ({ id: v.id, texto: v.texto })) : [];
    }
    if (def.catalogo) {
      // With `grupo`, only the tables of that topic (e.g. "Palabras al azar ·", or a list of beginnings: ["Palabras por tema ·", "PNJ"]);
      // without it, all the tables and procedures that can be named.
      const groups = [].concat(def.grupo || []);
      const l = Object.values(c.tablas).filter((t) => !groups.length || groups.some((g) => String(t.grupo || "").startsWith(g)))
        .map((t) => ({ id: t.id, texto: T("app.table_3", { name: t.nombre }), grupo: t.grupo, paquete: t.paquete }));
      if (!def.grupo) for (const p of Object.values(c.procedimientos)) if (p.sinonimos) l.push({ id: p.id, texto: p.nombre || p.id, paquete: p.paquete });
      return l;
    }
    return null;
  }

  // <option>s of a select. Those that bring `grupo` (e.g. those of Words by topic) go in <optgroup>,
  // after those that do not. Those that bring `paquete` (the tables) are grouped by pack, in the order of the
  // packs, like the list for correcting: first «Pack» with the loose ones and then «Pack · topic» for each topic.
  function optionsHtml(ops, v, text) {
    const row = (o) => '<option value="' + esc(o.id) + '"' + (o.id === v ? " selected" : "") + ">" + esc(text ? text(o.texto) : o.texto) + "</option>";
    const groups = new Map();
    const order = App.content.paquetes.map((d) => d.id);
    const withPack = ops.filter((o) => o.paquete).sort((a, b) => order.indexOf(a.paquete) - order.indexOf(b.paquete));
    const put = (g, o) => { if (!groups.has(g)) groups.set(g, []); groups.get(g).push(o); };
    let h = "";
    for (const o of ops) {
      if (o.paquete) continue;
      if (!o.grupo) h += row(o); else put(o.grupo, o);
    }
    for (const pid of new Set(withPack.map((o) => o.paquete))) {
      const p = shortName(pid), itemDef = withPack.filter((o) => o.paquete === pid);
      for (const o of itemDef) if (!o.grupo) put(p, o);
      for (const o of itemDef) {
        if (!o.grupo) continue;
        const g = String(o.grupo).replace(/\s*·\s*$/, "");
        put(g === p || g.startsWith(p + " ·") ? g : p + " · " + g, o);
      }
    }
    for (const [g, l] of groups) h += '<optgroup label="' + esc(g) + '">' + l.map(row).join("") + "</optgroup>";
    return h;
  }

  // The «no value» option of a parameter select: with `vacio` (e.g. "Relación guardada") it is always offered.
  function emptyOption(def, v) {
    if (def.vacio) return '<option value=""' + (v ? "" : " selected") + ">" + esc(def.vacio) + "</option>";
    return v ? "" : '<option value="">—</option>';
  }

  // <option>s of all the intents to correct what was understood, grouped by pack (the note without rolling, first).
  // If the menu offers an intent in several options (shortcuts with `solo_grupo`, e.g. Random words by topic: Adventure, Characters…),
  // the dropdown offers the same ones instead of the generic intent. `group`: the current topic of the roll.
  const GROUP_SEP = "::";
  function groupShortcuts(intentId) {
    const id = N.interpreter.baseId(intentId);
    return App.content.interprete.atajos.filter((a) => a.intencion === id && a.solo_grupo);
  }
  function splitIntent(value) {
    const k = String(value).indexOf(GROUP_SEP);
    return k < 0 ? { id: value, grupo: null } : { id: value.slice(0, k), grupo: value.slice(k + GROUP_SEP.length) };
  }
  // The topic of a roll: the one chosen with the menu or, otherwise, that of the table it has chosen.
  function currentGroup(it) {
    if (it.soloGrupo) return it.soloGrupo;
    const intent = intentOf(it.intencion);
    if (!intent || !groupShortcuts(intent.id).length) return null;
    for (const [k, def] of Object.entries(intent.parametros || {})) {
      const table = def.catalogo && it.parametros[k] ? App.content.tablas[it.parametros[k]] : null;
      if (table && table.grupo) return table.grupo;
    }
    return null;
  }
  // The tables of that topic (for the table dropdown); without a topic, all of them.
  function filterByGroup(ops, def, group) {
    return group && def.catalogo ? ops.filter((o) => o.grupo === group) : ops;
  }
  // `without`: an intent that is not offered (e.g. the open question, when choosing how to resolve it).
  function intentOptions(chosen, group, without) {
    const op = (value, text, sel) => '<option value="' + esc(value) + '"' + (sel ? " selected" : "") + ">" + esc(text) + "</option>";
    const rows = (i) => {
      const as = groupShortcuts(i.id);
      if (!as.length) return op(i.id, i.texto || i.id, i.id === chosen);
      const matches = i.id === chosen && as.some((a) => a.solo_grupo === group);
      return (i.id === chosen && !matches ? op(i.id, i.texto || i.id, true) : "") +
        as.map((a) => op(i.id + GROUP_SEP + a.solo_grupo, a.texto, i.id === chosen && a.solo_grupo === group)).join("");
    };
    const groups = new Map();
    let h = "";
    for (const i of N.interpreter.intents(App.content)) {
      if (i.oculta && i.id !== chosen) continue; // the hidden ones are not offered (only the one already chosen is seen)
      if (without && i.id === without) continue;
      if (!i.paquete) { h = rows(i) + h; continue; }
      if (!groups.has(i.paquete)) groups.set(i.paquete, []);
      groups.get(i.paquete).push(i);
    }
    for (const [pid, l] of groups) h += '<optgroup label="' + esc(shortName(pid)) + '">' + l.map(rows).join("") + "</optgroup>";
    return h;
  }

  // The parameters of an intent that are chosen in a dropdown: [[key, definition], …].
  function selectorsOf(intent) {
    return Object.entries((intent && intent.parametros) || {}).filter(([, def]) => paramOptions(def));
  }

  // With a single, required dropdown (e.g. the table), it is rolled as soon as it is chosen; otherwise, «Roll» has to be pressed.
  function rollsOnChoose(selectors) {
    return selectors.length === 1 && !!selectors[0][1].obligatorio;
  }

  // `header`: it replaces the name of the intent (e.g. the topic of a shortcut).
  function interpretationSummary(interp, header) {
    const it = intentOf(interp.intencion);
    const parts = [header || (it ? it.texto || it.id : interp.intencion)];
    for (const [k, def] of Object.entries((it && it.parametros) || {})) {
      const v = interp.parametros[k];
      if (v === null || v === undefined || v === "" || def.resto) continue;
      const ops = paramOptions(def);
      const o = ops ? ops.find((x) => x.id === v) : null;
      parts.push(o ? withoutTable(o.texto) : String(v));
    }
    return parts.join(" · ");
  }

  function interpret(text) {
    return N.interpreter.interpret(text, App.content, App.game, { aprendizaje: N.learning });
  }

  // What is saved in the journal to be able to correct it later.
  function storable(it) {
    return {
      texto: it.texto, textoCompleto: it.textoCompleto || null, base: it.base, clave: it.clave,
      intencion: it.intencion, parametros: Object.assign({}, it.parametros), ejes: Object.assign({}, it.ejes),
      menciones: it.menciones.map((m) => ({ marca: m.marca, lista: m.lista, nombre: m.nombre })),
      aprendido: !!it.aprendido, propuesta: it.propuesta, desdeAtajo: !!it.desdeAtajo, soloGrupo: it.soloGrupo || null, pendiente: !!it.pendiente,
    };
  }

  // If the player changed the type of question or the table, it is remembered for similar phrases.
  function learnCorrection(it, final) {
    const corrected = N.interpreter.learnableSummary(final, App.content);
    const proposal = it.propuesta || N.interpreter.learnableSummary(it, App.content);
    if (JSON.stringify(corrected) === JSON.stringify(proposal)) return null;
    return N.learning.register({ texto: it.texto, clave: it.clave, propuesta: proposal, corregida: corrected, paquetes: App.game.datos.paquetes.slice() });
  }

  // Notice on the corrected roll: it was learned (or not) and a click changes the decision.
  function renderLearning(e) {
    const a = e.aprendizaje;
    if (!a || e.descartada) return "";
    return a.activo
      ? '<span class="learned" title="' + T("app.next_time_you_type_something_similar") + '">' + T("app.this_correction_will_be_remembered") + '</span><button type="button" data-learn="' + esc(e.id) + '" data-value="0">' + T("app.dont_learn") + "</button>"
      : '<span class="learned">' + T("app.it_will_not_be_remembered") + '</span><button type="button" data-learn="' + esc(e.id) + '" data-value="1">' + T("app.learn") + "</button>";
  }

  // Mode with confirmation: the interpretation is shown before rolling.
  function renderInterpretation() {
    const box = $("#interpretation");
    if (App.question) return; // the box is used by a question in progress
    const it = App.interp;
    if (!it) { box.hidden = true; box.innerHTML = ""; return; }
    const current = intentOf(it.intencion);
    let h = "";
    if (it.contexto) h += '<div class="row">' + T("app.first_it_is_written_down_as_a", { context: esc(it.contexto) }) + "</div>";
    h += '<div class="row"><span class="tag">' + T("app.i_understood") + '</span><select data-field="intencion">' + intentOptions(it.intencion, currentGroup(it)) + "</select>";
    for (const [k, def] of Object.entries((current && current.parametros) || {})) {
      const v = it.parametros[k];
      const ops0 = paramOptions(def, v);
      const ops = ops0 ? filterByGroup(ops0, def, currentGroup(it)) : ops0;
      if (ops) {
        h += '<select data-param="' + esc(k) + '" title="' + esc(def.texto || k) + '">' + emptyOption(def, v) + optionsHtml(ops, v) + "</select>";
      } else {
        h += '<input data-param="' + esc(k) + '" value="' + esc(v || "") + '" placeholder="' + esc(def.texto || k) + '">';
      }
    }
    if (it.aprendido) h += '<span class="learned">' + T("app.learned") + "</span>";
    h += "</div>";
    const earlier = current && current.recordar ? App.game.previousQuestion(it.base) : null;
    if (earlier) {
      h += '<div class="row previous">' + T("app.already_answered_scene", { scene: esc(earlier.escena), result: esc(earlier.resultado) }) + ' <button type="button" data-use-previous>' + T("app.use_that_answer") + "</button></div>";
    }
    h += '<div class="row"><button type="button" class="primary" data-confirm>' + (earlier ? T("app.roll_again") : T("app.confirm")) + " " + T("app.enter") + '</button><button type="button" data-cancel>' + T("app.cancel_esc") + "</button></div>";
    box.innerHTML = h;
    box.hidden = false;
  }

  // When a topic is chosen, a table of another topic is no longer valid: it is chosen again.
  function dropOtherGroupTable(intent, params, group) {
    if (!group || !intent) return;
    for (const [k, def] of Object.entries(intent.parametros || {})) {
      const table = def.catalogo && params[k] ? App.content.tablas[params[k]] : null;
      if (def.catalogo && (!table || table.grupo !== group)) params[k] = null;
    }
  }

  function changeIntent(value) {
    const it = App.interp;
    const { id, grupo: group } = splitIntent(value);
    it.intencion = id;
    it.soloGrupo = group;
    it.parametros = N.interpreter.params(intentOf(id), it.base, undefined, undefined, it.menciones, App.content, { ejes: it.ejes, partida: App.game });
    dropOtherGroupTable(intentOf(id), it.parametros, group);
    it.aprendido = false;
    renderInterpretation();
  }

  // «Auto tag»: if the text names something that is already in the lists without its symbol (@ # ! %), it proposes adding it.
  function marksSuggestion(text) {
    const r = N.interpreter.suggestMarks(text, App.content, App.game);
    return r ? [{ tipo: "marcar", texto: r.texto, marcas: r.marcas }] : [];
  }

  N.intentTag = { axisOptions, intentOf, listOfMark, paramOptions, optionsHtml, emptyOption, splitIntent, currentGroup,
    filterByGroup, intentOptions, selectorsOf, rollsOnChoose, interpretationSummary, interpret, storable, learnCorrection,
    renderLearning, renderInterpretation, dropOtherGroupTable, changeIntent, marksSuggestion };
})(Narrador);
