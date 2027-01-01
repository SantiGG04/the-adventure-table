// From what is written, or a button, to the result in the journal: interpreting, asking what is missing, rolling and correcting.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const { withoutTable, noteName } = N.textView;
  const { findCommand } = N.commands;
  const { linkIfInDungeon } = N.placePlans;
  const { axisOptions, intentOf, listOfMark, paramOptions, optionsHtml, splitIntent, intentOptions, selectorsOf, rollsOnChoose,
    interpretationSummary, interpret, storable, learnCorrection, renderInterpretation, dropOtherGroupTable,
    marksSuggestion } = N.intentTag;
  const { openDialog, closeDialog } = N.sidePanel;
  const { releaseEarlierHeld, renderJournal, register } = N.journalView;
  const { revealGroup, generatedProgress } = N.dungeonView;

  // Runs something shaped like a shortcut ({ texto, intencion | procedimiento, parametros, solo_grupo }): a shortcut of the menu,
  // a roll suggested by a sheet, or what was asked for with `$Name`.
  function launchAction(a, extra) {
    if (App.busy || !a) return;
    const params = Object.assign({}, a.parametros || {}, extra || {});
    const intent = a.intencion ? intentOf(a.intencion, a.paquete) : null;
    if (intent && !a.procedimiento) {
      // As if it had been written: so the roll keeps its editable tag (e.g. choosing the NPC).
      const it = interpret("");
      // `texto_jugador`: what was written in the box of a group of buttons (e.g. «I hide among the barrels»): it stays
      // above the result, as if the question had been written, and with it the roll appears on the sheet of what it names.
      if (a.texto_jugador) it.texto = String(a.texto_jugador);
      it.intencion = intent.id;
      it.parametros = Object.assign(N.interpreter.params(intent, "", undefined, null, [], App.content, { partida: App.game }), params);
      // `defecto_opcion` in a parameter: if the shortcut brings no value, it starts with what that option of the game says (e.g. the likelihood in Options).
      // The shortcut can change which option it uses: `defecto_opcion: { probabilidad: "otra_opcion" }` (e.g. the «Does anything happen?» of a sea hex).
      const ops = App.engine ? App.engine.options() : {};
      for (const [k, def] of Object.entries(intent.parametros || {})) {
        const op = (a.defecto_opcion && a.defecto_opcion[k]) || def.defecto_opcion;
        if (op && !params[k] && ops[op]) it.parametros[k] = ops[op];
      }
      it.aprendido = false;
      it.desdeAtajo = true;
      it.soloGrupo = a.solo_grupo || null;
      it.propuesta = N.interpreter.learnableSummary(it, App.content);
      // With text by the player, as when writing it: it is offered to write down a new @NPC or #place it names.
      it.sugerencias = a.texto_jugador ? N.interpreter.suggestions(it.texto, App.content, App.game).concat(marksSuggestion(it.texto)) : [];
      // If there is something to choose without a default value, it is not rolled yet: it is chosen first.
      // With `elegir_antes: true` neither: the dropdowns are shown with the value it brings (or the default one) already chosen.
      const selectors = selectorsOf(intent);
      if ((a.elegir_antes && selectors.length) || selectors.some(([k, def]) => def.defecto === undefined && !params[k])) {
        it.pendiente = true;
        const lines = [{ tipo: "ayuda", texto: rollsOnChoose(selectors) ? T("app.choose_an_option_from_the_list_and") : T("app.choose_whatever_you_like_and_press") }];
        // `aviso`: text of the pack that goes with the choice (e.g. what can change the suggested likelihood). It goes away with the prompt on rolling.
        if (a.aviso) lines.push({ tipo: "ayuda", texto: String(a.aviso) });
        register({ tipo: "jugada", texto: "", interpretacion: "", interp: storable(it), lineas: lines, sugerencias: [] });
        return;
      }
      return runInterp(it, {});
    }
    const proc = a.procedimiento || N.interpreter.procedure(intent, params);
    if (proc) return runSteps(proc, Object.assign({ texto: "" }, params), { texto: "", interpretacion: a.texto });
  }

  // Choose what is missing in a pending roll and roll. With `onChange`, only if the dropdown is the only one and required.
  function rollPending(id, onChange) {
    if (App.busy) return;
    const e = App.game.journalEntry(id);
    if (!e || !e.interp || !e.interp.pendiente) return;
    const fresh = U.clone(e.interp);
    const intent = intentOf(fresh.intencion);
    if (onChange && !rollsOnChoose(selectorsOf(intent))) return;
    const box = document.querySelector('[data-pending="' + CSS.escape(id) + '"]');
    if (!box) return;
    let missing = null;
    for (const s of box.querySelectorAll("select[data-pend]")) {
      fresh.parametros[s.dataset.param] = s.value || null;
      if (!s.value && intent.parametros[s.dataset.param].obligatorio && !missing) missing = s;
    }
    if (missing) { missing.focus(); return; }
    fresh.pendiente = false;
    App.game.deleteFromJournal(id);
    runInterp(fresh, { force: true });
  }

  function changeLearning(id, activate) {
    const e = App.game.journalEntry(id);
    if (!e || !e.aprendizaje) return;
    const a = e.aprendizaje;
    if (activate && !a.activo) {
      const r = N.learning.register(a.ejemplo);
      if (r) a.anterior = r.anterior;
    } else if (!activate && a.activo) {
      N.learning.forget({ ejemplo: a.ejemplo, anterior: a.anterior });
    }
    a.activo = activate;
    App.game.change();
    renderJournal();
  }

  // ---------- Sending ----------

  function clearInput() {
    $("#entry-text").value = "";
    App.interp = null;
    renderInterpretation();
  }

  // A question of the welcome: it is the same as writing it and sending it. If something was half-written in the box, it comes back.
  function askExample(text) {
    if (App.busy || !text) return;
    const box = $("#entry-text"), written = box.value;
    box.value = text;
    send(false);
    if (written && !box.value) box.value = written;
  }

  // Enter: it is interpreted and rolled directly. Ctrl+Enter, the Note button or the note mark: it is only written down.
  function send(asNote) {
    if (App.busy) return;
    const rawText = $("#entry-text").value.trim();
    if (!rawText) return;
    if (App.prefs.confirmar && !asNote && App.interp && App.interp.textoCompleto === rawText) { confirmIt(); return; }

    // «>> Title: text» → Context note (it is added to the one with the same title). It rolls nothing.
    if (!asNote && rawText.startsWith(">>")) {
      const r = App.game.annotateContext(rawText.slice(2));
      if (!r) return;
      clearInput();
      // The text stays in a box of the note, linked to this journal entry (the one being written now).
      App.game.annotate({ tipo: "contexto", titulo: noteName(r.nota), texto: r.agregado, notaId: r.nota.id });
      renderJournal();
      return;
    }
    // «$Name» → rolls on that table or runs that option of the menus (e.g. «$Find a place»). See `findCommand`.
    if (!asNote && rawText.startsWith("$")) {
      const r = findCommand(rawText.slice(1));
      if (!r) { alert(T("app.there_is_no_table_or_menu_option", { raw: rawText.slice(1).trim() })); return; }
      clearInput();
      if (r.atajo) launchAction(r.atajo);
      else runSteps(r.id, { texto: "" }, { texto: rawText, interpretacion: T("app.table_3", { name: r.texto }) });
      return;
    }
    // «> Title: text» → adds the text to the Context note with that title (if it does not exist, it creates it). «> text» (without a title)
    // → scene note: it stays in the journal and is seen as a box in the scene's note (Context). If there is no open scene,
    // it asks what to do (start a scene, make it a new Context note or leave it as a note). It rolls nothing.
    if (!asNote && /^>(?!>)/.test(rawText)) {
      let body = rawText.slice(1).trim();
      if (!body) return;
      // «> Scene N: text» (or «Current scene: text») is the same as «> text»: scene note.
      const sceneMatch = /^([^:\n]{1,60}):\s*(\S[\s\S]*)$/.exec(body);
      const sceneNum = App.game.currentScene();
      const sceneTitle = sceneMatch ? U.normalizeText(sceneMatch[1].trim()) : "";
      const asScene = [].concat(sceneNum ? N.language.everyone("app.scene_2", { number: sceneNum.numero }) : [], N.language.everyone("app.current_scene"), N.language.everyone("app.scene_4"));
      const isScene = sceneMatch && asScene.some((t) => sceneTitle === U.normalizeText(t));
      if (isScene) body = sceneMatch[2].trim();
      if (!isScene && /^[^:\n]{1,60}:\s*\S/.test(body)) {
        const r = App.game.annotateContext(body);
        if (!r) return;
        clearInput();
        App.game.annotate({ tipo: "contexto", titulo: noteName(r.nota), texto: r.agregado, notaId: r.nota.id });
        renderJournal();
        return;
      }
      const currentScene = App.game.currentScene();
      if (!currentScene || !currentScene.abierta) { noSceneDialog(body); return; }
      clearInput();
      sceneNote(body);
      return;
    }
    // Double mark («!! Title: notes», «@@ Name», «## Place», «%% PC»): it writes down a new item in the list of that mark,
    // linked to the moment of the journal when it was written (the sheet brings «↩ see in the journal»). It rolls nothing.
    // Single mark with a colon («!Title: text»): if that item already exists, it adds the text to its notes (below those it has);
    // if it does not exist, it goes on as always (it creates nothing: to create, double mark).
    let dbl = !asNote && /^([^\s\w])\1\s*(\S[\s\S]*)$/.exec(rawText);
    if (!dbl && !asNote) {
      const single = /^([^\s\w])\s*([^:\n]+?)\s*:\s*(\S[\s\S]*)$/.exec(rawText), lu = single ? listOfMark(single[1]) : null;
      if (lu && App.game.find(lu, single[2])) dbl = [rawText, single[1], single[2] + ": " + single[3]];
    }
    const doubleList = dbl ? listOfMark(dbl[1]) : null;
    if (doubleList) {
      const i = dbl[2].indexOf(":"), name = (i < 0 ? dbl[2] : dbl[2].slice(0, i)).trim(), noteList = i < 0 ? "" : dbl[2].slice(i + 1).trim();
      if (!name) return;
      const exists = App.game.find(doubleList, name);
      clearInput();
      const caption = App.content.estado.listas[doubleList].texto || doubleList;
      if (exists) {
        // `notaDe` and `agregado`: whose note it is (so «In the journal», on the sheet, does not repeat it).
        // `aviso`: the line is written by the system; for the sheet's «In the journal» only the player's words count (`agregado`).
        const ent = App.game.annotate(Object.assign({ tipo: "nota", texto: T("app.already_in", { caption: caption, x: dbl[1], name: exists.nombre }) + (noteList ? " " + T("app.note_added") : "."), sobre: null, sugerencias: [], aviso: true },
          noteList ? { notaDe: { lista: doubleList, id: exists.id }, agregado: noteList } : {}));
        // The note goes in a separate box of the sheet, with «↩ see in the journal» to this message.
        if (noteList) App.game.annotateIn(doubleList, exists.id, { texto: noteList, diario: ent.id });
      } else {
        const before = App.game.last(doubleList), fresh = App.game.add(doubleList, { nombre: name, notas: noteList }), en = linkIfInDungeon(doubleList, fresh, before);
        App.game.annotate(Object.assign({ tipo: "nota", texto: T("app.written_down_in_on_its_sheet_see", { caption: caption, x: dbl[1], name: name, x2: (en ? T("app.in_2", { at: en }) : ""), x3: (noteList ? " — " + noteList : "") }), sobre: null, sugerencias: [], aviso: true }, noteList ? { agregado: noteList } : {}));
      }
      renderJournal();
      return;
    }
    const marked = N.interpreter.noteMark(rawText, App.prefs.marcaNota);
    if (asNote || marked !== null) {
      const text = marked !== null ? marked : rawText;
      clearInput();
      if (text) addNote(text, N.interpreter.suggestions(text, App.content, App.game).concat(marksSuggestion(text), moveSuggestions(text)));
      return;
    }

    let sep = N.interpreter.separate(rawText, App.content.idioma);
    // An intent with `entera: true` (e.g. «exchange do I reach the boat?») takes the whole text: it is not split into note + question.
    if (sep.contexto) {
      const ie = intentOf(interpret(rawText).intencion);
      if (ie && ie.entera) sep = { contexto: "", pregunta: rawText };
    }
    const it = interpret(sep.pregunta);
    it.textoCompleto = rawText;
    it.contexto = sep.contexto;
    it.sugerencias = N.interpreter.suggestions(rawText, App.content, App.game).concat(marksSuggestion(it.texto));
    // A phrase without question marks that names a place with a log («There is a village in #1307») is a statement, not a question
    // to the oracle: it stays in the journal and offers to add it to the log. To ask the oracle about that place, use «?».
    const intentItem = intentOf(it.intencion);
    if (intentItem && intentItem.afirmable && !/[?¿]/.test(rawText)) {
      const sr = logSuggestions(rawText);
      if (sr.length) { clearInput(); addNote(rawText, it.sugerencias.concat(sr, moveSuggestions(rawText, it.sugerencias)), null, true); return; }   // loose: it does not hang from the earlier roll
    }
    if (App.prefs.confirmar) { App.interp = it; renderInterpretation(); return; }
    clearInput(it);
    App.sentText = rawText;   // if a question of the roll is canceled, it goes back to the box (see cancelQuestion)
    runInterp(it, {});
  }

  // A note or roll that names a progress tracker with its symbol («!El pasado de Ilvar») offers to move it with that message
  // as the text of the advance (see I.movableTrackers). `ya`: the suggestions the message already has (it does not repeat an item, nor
  // one that the procedure already proposes to write down). `didMove`: the ids the roll already moved on its own (e.g. an exchange): not those.
  function moveSuggestions(text, ya, didMove) {
    return N.interpreter.movableTrackers(text, App.content, App.game)
      .filter((m) => !(ya || []).some((s) => (s.tipo === "mover" || s.tipo === "nota-en") && s.lista === m.lista && s.id === m.id) && !(didMove || []).includes(m.id))
      .map((m) => ({ tipo: "mover", lista: m.lista, id: m.id, nombre: m.nombre }));
  }

  // How the bars of the items are, in the lists with bars moved by a note (to know what a roll moved).
  function barsSnapshot() {
    const snapshot = new Map();
    for (const [k, def] of Object.entries(App.content.estado.listas)) {
      const cks = Object.entries(def.campos || {}).filter(([, cd]) => cd && cd.tipo === "barra" && cd.al_mover && cd.al_mover.nota_como).map(([ck]) => ck);
      if (cks.length) for (const el of App.game.list(k)) snapshot.set(el.id, cks.map((ck) => String((el.campos || {})[ck] || 0)).join("|"));
    }
    return snapshot;
  }

  function confirmIt() {
    const it = App.interp;
    if (!it || App.busy) return;
    const didLearn = learnCorrection(it, it);
    clearInput(it);
    App.sentText = it.textoCompleto || it.texto;
    runInterp(it, { didLearn });
  }

  // A statement that names something that has a log (e.g. «There is a university in #Greenhaven») offers to add it to that log.
  // Explicit notes (//) do nothing: they do not call this. If the pack brings `registro.deducir` (patterns → fields) and the
  // phrase names a single item, it also offers to mark it (e.g. «a village» → Size: Village).
  function logSuggestions(text) {
    const res = [], mentions = N.interpreter.mentions(text, App.content, App.game);
    // The text of the log: the phrase with each mention replaced by the name (without @/#; «#1307» becomes the name of the place).
    let cleaned = text;
    for (const m of mentions.slice().reverse()) cleaned = cleaned.slice(0, m.desde) + m.nombre + cleaned.slice(m.hasta);
    const loggable = mentions.filter((m) => { const d = App.content.estado.listas[m.lista]; return m.exists && d && d.registro && d.registro.texto; });
    for (const m of loggable) {
      if (res.some((s) => s.id === m.exists.id)) continue;
      res.push({ tipo: "registro", lista: m.lista, id: m.exists.id, nombre: m.exists.nombre, texto: cleaned });
    }
    if (new Set(loggable.map((m) => m.exists.id)).size === 1) {
      // The phrase is looked at without the mentions: the name of the place («#Pueblo_Roca») does not count as a size word.
      let without = text;
      for (const x of mentions.slice().reverse()) without = without.slice(0, x.desde) + " " + without.slice(x.hasta);
      // Same order as `normalize` (without ¿¡, single spaces), so that the positions of `norm` are also valid on `without`.
      without = without.replace(/[¿¡]/g, "").replace(/\s+/g, " ").trim();
      const m = loggable[0], reg = App.content.estado.listas[m.lista].registro, norm = U.normalizeText(without);
      for (const d of reg.deducir || []) {
        let re;
        try { re = new RegExp(d.patron); } catch (e) { continue; }
        if (!re.test(norm)) continue;
        if (!Object.entries(d.campos || {}).every(([k, v]) => String((m.exists.campos || {})[k] || "") === String(v))) {
          res.push({ tipo: "campos", lista: m.lista, id: m.exists.id, nombre: m.exists.nombre, texto: d.texto, campos: d.campos });
        }
        break;
      }
      // «… is called Ohn»: it offers to give the item that name (with the name filled in and editable).
      for (const r of reg.renombrar || []) {
        let re;
        try { re = new RegExp(r.patron, "d"); } catch (e) { continue; }
        const mm = re.exec(norm);
        if (!mm || !mm.indices || !mm.indices[1]) continue;
        const fresh = without.slice(mm.indices[1][0], mm.indices[1][1]).trim();
        if (fresh && fresh !== m.exists.nombre) res.push({ tipo: "nombre", lista: m.lista, id: m.exists.id, nombre: m.exists.nombre, texto: fresh });
        break;
      }
    }
    return res;
  }

  // loose = it does not hang from the earlier roll (e.g. the statement that comes before a question).
  // didLearn: what was learned if the note comes from correcting a roll to «Note» (it shows «will be remembered / Do not learn»).
  // interp: the interpretation that gave a note (when the player did not mark it): it allows correcting it from the tag.
  // extra: fields added to the entry (e.g. { deEscena: true } for the notes seen in the scene's note, in Context).
  function addNote(text, suggestions, replaces, loose, didLearn, interp, extra) {
    for (const m of N.interpreter.mentions(text, App.content, App.game)) App.game.mention(m.lista, m.nombre);
    if (replaces) App.game.discard(replaces);
    const anchor = loose ? null : App.game.lastAnnotatable();
    const e = Object.assign({ tipo: "nota", texto: text, sobre: anchor ? anchor.id : null, sugerencias: (suggestions || []).slice() }, extra || {});
    if (interp) e.interp = interp;
    if (didLearn) e.aprendizaje = { ejemplo: didLearn.ejemplo, anterior: didLearn.anterior, activo: true };
    App.game.annotate(e, replaces);
    renderJournal();
  }

  function sceneNote(body) {
    addNote(body, N.interpreter.suggestions(body, App.content, App.game).concat(marksSuggestion(body), moveSuggestions(body)), null, false, null, null, { deEscena: true });
  }

  // «> text» without an open scene: prompt with the three ways out. The text stays in the box until one is chosen.
  function noSceneDialog(body) {
    App.noScene = body;
    openDialog("<h2>" + T("app.there_is_no_open_scene") + "</h2><p>" + T("app.gt_text_is_a_note_of_the") + "</p>" +
      '<blockquote>' + esc(body) + '</blockquote>' +
      '<div class="row"><button class="primary" data-no-scene="escena">' + T("app.start_a_scene") + "</button> " +
      '<button data-no-scene="contexto">' + T("app.turn_it_into_a_new_context_note") + "</button> " +
      '<button data-no-scene="nota">' + T("app.write_it_down_as_a_note") + "</button> " +
      "<button data-close-dialog>" + T("app.cancel") + "</button></div>");
  }

  async function resolveNoScene(mode, title) {
    const body = App.noScene;
    if (body == null) return;
    App.noScene = null;
    closeDialog();
    clearInput();
    if (mode === "escena") {
      // It starts the same as with the «New scene» button of the menu (it asks what you expect and runs its procedure); the note comes in afterwards.
      const ns = findCommand(T("app.new_scene")), before = App.game.sceneNumber();
      if (ns && ns.atajo) await launchAction(ns.atajo); else App.game.openScene({});
      const e = App.game.currentScene();
      if (e && e.abierta && e.numero !== before) sceneNote(body);
      else { $("#entry-text").value = "> " + body; $("#entry-text").focus(); } // it was canceled: the text goes back to the box
    }
    else if (mode === "contexto") {
      // It comes from the journal: it goes in a box of the new note (the Text is left for writing by hand).
      const n = App.game.addContext({ titulo: title, texto: "" });
      App.game.annotateInContext(n.id, { texto: body, diario: "proximo" });
      App.game.annotate({ tipo: "contexto", titulo: noteName(n), texto: body, notaId: n.id });
      renderJournal();
    } else addNote(body, N.interpreter.suggestions(body, App.content, App.game).concat(marksSuggestion(body)));
  }

  // Executes an interpretation. options: { reemplaza: id of the roll being corrected, force: roll even if there is already an answer }.
  async function runInterp(it, options) {
    const intent = intentOf(it.intencion);
    const suggestions = it.sugerencias || [];
    for (const m of it.menciones) App.game.mention(m.lista, m.nombre);
    // An NPC named without @ (or chosen in the tag) also counts as the last one mentioned.
    for (const [k, def] of Object.entries((intent && intent.parametros) || {})) {
      const list = def.mencion ? listOfMark(def.mencion) : null;
      if (list && it.parametros[k]) App.game.mention(list, it.parametros[k]);
    }
    // An intent that needs a table («{tabla}» in its procedure) but the text names none
    // (e.g. «Roll on a table by name» chosen by hand): it asks on which one. «Roll again» does not ask again.
    if (intent && intent.procedimiento) {
      for (const [k, def] of Object.entries(intent.parametros || {})) {
        if (!def.catalogo || it.parametros[k] || !String(intent.procedimiento).includes("{" + k + "}")) continue;
        App.busy = true;
        const chosen = await askThePlayer({ texto: T("app.which_table_do_i_roll_on"), opciones: [], otra: { ayuda: T("app.choose_the_table"), intencion: intent.id, parametro: k }, direct: true });
        App.busy = false;
        it.parametros[k] = chosen;
      }
    }
    const proc = N.interpreter.procedure(intent, it.parametros);
    if (!proc) {
      App.sentText = null;
      const text = options.reemplaza ? it.texto : it.textoCompleto || it.texto;
      const regs = logSuggestions(text);
      // Without a note mark: it offers to add to the log and, if it does, the phrase stays loose (a statement is not a comment on the earlier roll).
      addNote(text, suggestions.concat(regs, moveSuggestions(text, suggestions)), options.reemplaza, regs.length > 0, options.didLearn, it.desdeAtajo ? null : storable(it));
      return;
    }
    const earlier = intent.recordar && !options.force ? App.game.previousQuestion(it.base) : null;
    // An axis that the text did not say (and that the pack marks with `preguntar`, e.g. the likelihood): it is asked before rolling.
    // The choice stays in the tag, so «Roll again» does not ask again.
    if (!earlier) {
      for (const [k, def] of Object.entries(intent.parametros || {})) {
        if (!def.eje || !def.preguntar || it.parametros[k]) continue;
        const ops = axisOptions(def.eje);
        if (!ops.length) continue;
        App.busy = true;
        const chosen = await askThePlayer({ texto: def.texto || k, opciones: ops });
        App.busy = false;
        it.parametros[k] = chosen;
      }
    }
    if (it.contexto && !options.reemplaza) {
      addNote(it.contexto, logSuggestions(it.contexto).concat(moveSuggestions(it.contexto)), null, true);
      if (App.sentText) App.sentText = it.texto;   // the context part was already written down: if it is canceled, only the question comes back
    }

    const info = { texto: it.texto, interp: storable(it), sugerencias: suggestions, reemplaza: options.reemplaza, previousFree: options.libres || null,
      aprendizaje: options.didLearn ? { ejemplo: options.didLearn.ejemplo, anterior: options.didLearn.anterior, activo: true } : null };
    if (earlier) {
      App.sentText = null;
      register({ tipo: "jugada", texto: it.texto, interp: info.interp, previa: true, interpretacion: earlier.escena ? T("app.already_answered_in_scene", { scene: earlier.escena }) : T("app.already_answered_before"),
        lineas: [{ tipo: "narrado", texto: earlier.resultado }], sugerencias: suggestions.slice(), aprendizaje: info.aprendizaje || undefined }, options.reemplaza);
      return;
    }
    const entry = Object.assign({ texto: it.base, menciones: it.menciones.map((m) => m.nombre) }, it.parametros);
    // What the tag says rules over «the last one mentioned»: if you chose «No NPC», the roll does not use the last NPC.
    const fixedOnes = {};
    for (const [k, def] of Object.entries(intent.parametros || {})) {
      const list = def.mencion && def.ultimo ? listOfMark(def.mencion) : null;
      if (list) fixedOnes[list] = it.parametros[k] || null;
    }
    if (Object.keys(fixedOnes).length) entry.__latest = fixedOnes;
    // «Roll again»: what the earlier roll marked to keep (`conservar_al_repetir`, e.g. «Find a place» already found).
    if (options.conservados) entry.__kept = options.conservados;
    info.interpretacion = interpretationSummary(it);
    info.recordar = intent.recordar ? it.base : null;
    await runSteps(proc, entry, info);
  }

  async function runSteps(proc, entry, info) {
    // In a generated dungeon, «Behind a door», «Corridor»… do not roll: they reveal what was already there (requested by the player).
    const av = !info.reemplaza && generatedProgress(proc);
    if (av && revealGroup(av.mapa, av.grupo.id, info)) { App.sentText = null; renderInterpretation(); return; }
    App.busy = true;
    let lines, suggestions = (info.sugerencias || []).slice(), error = null, mapChange = null, helpNotices = [], trace = null, buttons = null, keptOnes = null, offers = [];
    // When a roll is replaced, what it drew on the dungeon map is removed before rolling again (so it is not duplicated).
    if (info.reemplaza) App.game.discard(info.reemplaza);
    const mapMark = N.dungeon ? N.dungeon.mark(App.game.datos) : null;
    App.mapMark = mapMark;   // what the map draws when it grows in the middle does not belong to this roll (see drawDungeonEntry)
    // If this roll closes the open scene, which one is noted (the journal offers «Reopen scene» in that message).
    const sceneBefore = App.game.currentScene(), wasOpen = !!(sceneBefore && sceneBefore.abierta);
    App.running = info;   // the roll in progress (used by «Other…» of the open question)
    info.libres = [];       // what is written in the free text prompts, in order (to fill it in on «Roll again»)
    const barsBefore = info.texto ? barsSnapshot() : null;   // so as not to offer «Move…?» for what the roll already moved
    let didMove = [];
    try {
      const r = await App.engine.execute(proc, entry);
      if (mapMark) mapChange = N.dungeon.difference(mapMark, App.game.datos);
      lines = r.lineas;
      helpNotices = r.avisos || [];
      trace = { tiradas: r.tiradas || [], elegidos: r.elegidos || [] };   // what came up, for the «Hints»
      buttons = r.botones && r.botones.length ? r.botones : null;          // `botones` step: they are shown below the result
      keptOnes = r.conservados || null;                                   // what «Roll again» keeps (`conservar_al_repetir`)
      offers = r.ofertas || [];                                             // `ofrecer` step: rolls to choose from, below the result
      // If the procedure already proposes writing down in a list, what the interpreter deduced from the phrase for that list is discarded
      // (e.g. «Entro a la Mazmorra» → «Mazmorra», when the procedure proposes the type of dungeon).
      const propLists = new Set(r.sugerencias.map((s) => s.lista));
      suggestions = suggestions.filter((x) => !(x.deFrase && propLists.has(x.lista)));
      for (const s of r.sugerencias) {
        const same = s.nombre ? suggestions.find((x) => x.lista === s.lista && U.normalizeText(x.nombre) === U.normalizeText(s.nombre)) : null;
        if (!same) suggestions.push(s);
        else if (s.campos) same.campos = Object.assign({}, same.campos, s.campos); // e.g. the relationship chosen in the tag
      }
      // What the player wrote naming a tracker with «!» offers to move it with the roll (unless it already moved it).
      if (barsBefore) {
        const after = barsSnapshot();
        didMove = [...after.keys()].filter((id) => barsBefore.get(id) !== after.get(id));
        suggestions = suggestions.concat(moveSuggestions(info.texto, suggestions, didMove));
      }
    } catch (e) {
      error = e;
      lines = [{ tipo: "aviso", texto: T("app.error", { message: e.message }) }];
    }
    App.busy = false;
    App.question = null;
    App.running = null;
    App.mapMark = null;
    App.sentText = null;
    const closesScene = wasOpen && !error && !sceneBefore.abierta ? sceneBefore.numero : undefined;
    // With offered rolls (`ofrecer` step, e.g. «Does anything happen?»), the result is held: first it is chosen and then everything is seen together.
    const held = !error && offers.length ? { ofertas: offers } : undefined;
    if (held) releaseEarlierHeld();
    const reg = register({ retenida: held, tipo: "jugada", cierraEscena: closesScene, texto: info.texto || "", interpretacion: info.interpretacion || "", interp: info.interp || null, lineas: lines, sugerencias: suggestions, movio: didMove.length ? didMove : undefined, aprendizaje: info.aprendizaje || App.learnedInQuestion || undefined, mazmorra: mapChange || undefined, libres: info.libres.some(Boolean) ? info.libres.slice() : undefined, rastro: trace && (trace.tiradas.length || trace.elegidos.length) ? trace : undefined, botones: buttons || undefined, conservados: keptOnes || undefined }, info.reemplaza);
    App.learnedInQuestion = null;
    if (info.recordar && !error) {
      const narrated = lines.find((l) => l.tipo === "narrado");
      const mechanical = lines.find((l) => l.tipo === "mecanico");
      App.game.rememberQuestion(info.recordar, (mechanical ? mechanical.texto.split("→").pop().trim() : "") + (narrated ? " — " + narrated.texto : ""), reg.id);
    }
    renderInterpretation();
    $("#entry-text").focus();
    if (!error) {
      N.help.event("jugada", { procedimiento: proc && proc.id, intencion: info.interp && info.interp.intencion });
      for (const a of helpNotices) N.help.event(a);   // tips asked for by the procedure itself (`ayuda_evento` step)
    }
  }

  // Correcting the tag of a journal roll: the earlier one is left crossed out and it is rolled again.
  function reinterpret(id, field, value) {
    // If there was an unanswered question (e.g. an open question), changing the tag cancels it and goes on with the new one.
    if (App.question) cancelQuestion();
    if (App.busy) return;
    const e = App.game.journalEntry(id);
    if (!e || !e.interp || e.descartada) return;
    const old = e.interp;
    let fresh;
    if (field === "intencion") fresh = interpWithIntent(old, value);
    else { fresh = U.clone(old); fresh.parametros[field] = value; }
    fresh.aprendido = false;
    const didLearn = old.texto ? learnCorrection(old, fresh) : null; // what was launched with a button has no phrase to learn from
    runInterp(fresh, { reemplaza: id, force: true, didLearn });
  }

  // The same phrase, understood with another intent (`value` as in the correction dropdown: «id» or «id::topic»).
  function interpWithIntent(old, value) {
    const fresh = U.clone(old);
    const chosen = splitIntent(value);
    fresh.soloGrupo = chosen.grupo;
    const axes = Object.assign({}, old.ejes);
    const previous = intentOf(old.intencion);
    for (const [k, def] of Object.entries((previous && previous.parametros) || {})) {
      if (def.eje && old.parametros[k]) axes[def.eje] = old.parametros[k];
    }
    fresh.intencion = chosen.id;
    fresh.ejes = axes;
    fresh.parametros = N.interpreter.params(intentOf(chosen.id), old.base, undefined, undefined, old.menciones, App.content, { ejes: axes, partida: App.game });
    dropOtherGroupTable(intentOf(chosen.id), fresh.parametros, chosen.grupo);
    fresh.aprendido = false;
    return fresh;
  }

  // «Other…» of the open question: how to resolve the phrase is chosen from the correction list. It is like correcting the
  // tag: the question is canceled, the phrase is rolled with what was chosen and it is remembered for similar phrases.
  function resolveWithIntent(value) {
    const info = App.running;
    if (!value || !info || !info.interp) return;
    cancelQuestion();
    const old = info.interp;
    const fresh = interpWithIntent(old, value);
    fresh.sugerencias = info.sugerencias || [];
    const didLearn = old.texto ? learnCorrection(old, fresh) : null;
    runInterp(fresh, { force: true, didLearn });
  }

  function useEarlier() {
    const it = App.interp;
    const earlier = App.game.previousQuestion(it.base);
    if (it.contexto) addNote(it.contexto, [], null, true);
    clearInput(it);
    register({ tipo: "jugada", texto: it.texto, interp: storable(it), previa: true, interpretacion: earlier.escena ? T("app.already_answered_in_scene", { scene: earlier.escena }) : T("app.already_answered_before"),
      lineas: [{ tipo: "narrado", texto: earlier.resultado }], sugerencias: it.sugerencias || [] });
  }

  // A procedure asks the player for something: it is shown in the interpretation box.
  // With `direct` (and `other`) the list of all the tables opens right away, without buttons before it.
  function askThePlayer({ texto: text, opciones: options, libre: free, omitir: omit, proponer: propose, otra: another, direct }) {
    return new Promise((resolve) => {
      const q = App.question = { resolve, texto: text, libre: free, omitir: omit, otra: another, proponer: propose, direct: !!(direct && another), aprender: {}, opciones: [] };
      // Free text prompt: on «Roll again», it brings what was written in the same prompt the time before.
      const inProgress = free && App.running && App.running.libres;
      if (inProgress) {
        q.freeN = App.running.libres.length;
        App.running.libres.push("");
        q.valor = (App.running.previousFree || [])[q.freeN] || "";
      }
      q.opciones = propose ? suggestedOptions(options, propose) : options;
      for (const o of q.opciones) if (o.aprender) q.aprender[o.id] = o.aprender;
      renderQuestion(q.direct);
    });
  }

  // The `cantidad` options nearest to the phrase: first what the player already corrected in similar
  // phrases, then the tables whose topics match and, if there are not enough, the pack's fixed options.
  function suggestedOptions(pinnedKeys, propose) {
    const c = App.content, tables = propose.tablas;
    const n = propose.cantidad || 3;
    const out = [], seenOnes = new Set();
    const put = (o) => { if (o && !seenOnes.has(o.id) && out.length < n) { seenOnes.add(o.id); out.push(o); } };
    const fromTable = (id) => {
      const t = c.tablas[id];
      return t ? { id, texto: T("app.table_3", { name: t.nombre }), aprender: { intencion: tables.intencion, parametros: { [tables.parametro]: id } } } : null;
    };
    for (const e of N.learning.similarOnes(N.interpreter.key(propose.texto, c, App.game), c)) {
      const co = e.corregida;
      const fixedOne = pinnedKeys.find((o) => o.aprender && o.aprender.intencion === co.intencion);
      if (fixedOne) put(fixedOne);
      else if (tables && co.intencion === tables.intencion) put(fromTable((co.parametros || {})[tables.parametro]));
    }
    if (tables) for (const id of N.interpreter.nearTables(propose.texto, c, App.game)) put(fromTable(id));
    for (const o of pinnedKeys) put(o);
    return out;
  }

  // The question in the interpretation box. With «other», it is chosen among all the tables.
  function renderQuestion(otherMode) {
    const q = App.question;
    if (!q) return;
    const box = $("#interpretation");
    let h = '<div class="row question"><span>' + esc(q.texto) + "</span></div><div class=\"row\">";
    // With `intenciones`, the list is the same as that for correcting the tag (without the intent being rolled).
    const inProgress = q.otra && q.otra.intenciones && App.running && App.running.interp;
    if (otherMode) {
      h += '<span class="tag">' + esc(q.otra.ayuda || T("app.choose_from_the_list_the_table_you")) + '</span>' +
        (inProgress
          ? '<select data-other-intent><option value="">' + T("app.choose_how_to_resolve_it") + "</option>" + intentOptions(null, null, inProgress.intencion) + "</select>"
          : '<select data-other><option value="">' + T("app.choose_a_table") + "</option>" + optionsHtml(paramOptions({ catalogo: true }, ""), "", withoutTable) + "</select>") +
        (q.direct ? "" : '<button type="button" data-back-to-options>' + T("app.back") + "</button>");
    } else {
      if (q.libre) h += '<input id="free-answer" class="wide" placeholder="' + T("app.type_here") + '" value="' + esc(q.valor || "") + '"><button type="button" class="primary" data-answer-free>' + T("app.ok") + '</button><button type="button" data-answer="">' + esc(q.omitir || T("app.skip")) + "</button>";
      for (const o of q.opciones) h += '<button type="button" data-answer="' + esc(o.id) + '">' + esc(o.texto) + "</button>";
      if (q.otra) h += '<button type="button" data-other-table title="' + (q.otra.intenciones ? T("app.choose_from_the_correction_list") : T("app.choose_from_all_the_tables")) + '">' + esc(q.otra.texto || T("app.another_2")) + "</button>";
    }
    h += '<button type="button" class="cancel" data-cancel-question title="' + T("app.leave_it_undone_nothing_is_written") + '">' + T("app.cancel") + "</button>";
    box.innerHTML = h + "</div>";
    box.hidden = false;
    const field = otherMode ? box.querySelector("select[data-other], select[data-other-intent]") : $("#free-answer");
    if (field) { field.focus(); if (!otherMode && q.valor) field.select(); } // filled in: Enter repeats it, typing replaces it
  }

  // What is chosen in a question with suggestions is remembered as a correction of that phrase.
  function learnChoice(q, value) {
    const ap = q.proponer && q.aprender[value];
    if (!ap) return;
    const c = App.content;
    const r = N.learning.register({
      texto: q.proponer.texto, clave: N.interpreter.key(q.proponer.texto, c, App.game), propuesta: null,
      corregida: { intencion: ap.intencion, parametros: ap.parametros || {} }, paquetes: App.game.datos.paquetes.slice(),
    });
    // The roll that comes out of this question carries the notice «will be remembered… / Do not learn» (see runSteps).
    App.learnedInQuestion = r ? { ejemplo: r.ejemplo, anterior: r.anterior, activo: true } : null;
  }

  // Cancel: the procedure is left unfinished (its promise is not resolved) and nothing is written down.
  // If the roll came from what was written in the box, the text goes back to the box (if the box is empty), to correct it or send it again.
  function cancelQuestion() {
    if (!App.question) return;
    App.question = null;
    App.learnedInQuestion = null;
    App.busy = false;
    App.running = null;
    $("#interpretation").hidden = true;
    const entry = $("#entry-text");
    if (App.sentText && !entry.value.trim()) entry.value = App.sentText;
    App.sentText = null;
    entry.focus();
  }

  // fromText: the answer came from the free text field (not from a button).
  function answer(value, fromText) {
    if (!App.question) return;
    const q = App.question;
    const r = q.resolve;
    if (q.freeN !== undefined && App.running && App.running.libres) App.running.libres[q.freeN] = fromText ? value : "";
    learnChoice(q, value);
    App.question = null;
    $("#interpretation").hidden = true;
    r(value);
  }

  N.rolling = { launchAction, rollPending, changeLearning, askExample, send, moveSuggestions, confirmIt, resolveNoScene,
    runInterp, runSteps, reinterpret, resolveWithIntent, useEarlier, askThePlayer, renderQuestion, cancelQuestion, answer };
})(Narrador);
