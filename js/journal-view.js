// The journal: how each entry is drawn and what is done on it (notes, interpretation and its AI proposal, hints, held rolls).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const { withoutTable, highlightMentions, lineWithTable, plainDesc } = N.textView;
  const { simpleFields, effectiveValue, visibleField, showAttr, visibleName, fieldSelect } = N.sheetFields;
  const { refreshSearch } = N.journalSearch;
  const { aiOptions, aiOn, aiRequest, addNotes, renderAiSend, refreshAiSend, notesReason, prepareNotes,
    renderNotesLine } = N.aiView;
  const { buildHints, renderHintsBody } = N.hintsView;
  const { intentOf, paramOptions, optionsHtml, emptyOption, currentGroup, filterByGroup, intentOptions, selectorsOf,
    rollsOnChoose, interpretationSummary, interpret, storable, renderLearning, marksSuggestion } = N.intentTag;
  const { writtenFields, restoreTyped, closeDialog } = N.sidePanel;
  const { dungeonSvg } = N.planDrawing;

  // The interpretation of a roll, as an editable tag: changing it rolls again.
  function renderTag(e) {
    const it = e.interp;
    if (e.descartada) return '<div class="interpreted">' + T("app.discarded", { interpretation: esc(e.interpretacion || "") }) + "</div>";
    // Roll launched with a shortcut: the type of roll is not changed. First what is missing is chosen (and «Roll» is pressed);
    // once rolled, everything stays as text and it can only be rolled again with the same data.
    if (it.desdeAtajo) {
      const current = intentOf(it.intencion);
      const title = it.soloGrupo || (current && (current.texto || current.id)) || it.intencion;
      const earlier = e.previa ? ' <span class="learned">' + esc(e.interpretacion || "") + "</span>" : "";
      if (!it.pendiente) return '<div class="interpreted editable-tag"><span>' + esc(interpretationSummary(it, title)) + "</span>" + earlier + "</div>";
      const selectors = selectorsOf(current);
      let h = '<div class="interpreted editable-tag" data-pending="' + esc(e.id) + '"><span>' + esc(title) + "</span>";
      for (const [k, def] of selectors) {
        const v = it.parametros[k];
        let ops = paramOptions(def, v);
        if (it.soloGrupo && def.catalogo) ops = ops.filter((o) => o.grupo === it.soloGrupo).map((o) => ({ id: o.id, texto: o.texto }));
        h += '<select data-pend="' + esc(e.id) + '" data-param="' + esc(k) + '" title="' + esc(def.texto || k) + '">' + emptyOption(def, v) +
          optionsHtml(ops, v, withoutTable) + "</select>";
      }
      if (!rollsOnChoose(selectors)) h += '<button type="button" class="primary" data-roll="' + esc(e.id) + '">' + T("app.roll") + "</button>";
      return h + "</div>";
    }
    const current = intentOf(it.intencion);
    let h = '<div class="interpreted editable-tag"><select data-reinterpret="' + esc(e.id) + '" data-field="intencion" title="' + T("app.what_i_understood_change_it_to_roll") + '">' +
      intentOptions(it.intencion, currentGroup(it)) + "</select>";
    for (const [k, def] of Object.entries((current && current.parametros) || {})) {
      const v = it.parametros[k];
      const ops0 = paramOptions(def, v);
      if (!ops0) continue;
      const ops = filterByGroup(ops0, def, currentGroup(it));
      h += '<select data-reinterpret="' + esc(e.id) + '" data-param="' + esc(k) + '" title="' + esc(def.texto || k) + '">' + emptyOption(def, v) +
        optionsHtml(ops, v, withoutTable) + "</select>";
    }
    if (it.aprendido) h += '<span class="learned" title="' + T("app.interpreted_from_an_earlier_correction") + '">' + T("app.learned") + "</span>";
    if (e.previa) h += '<span class="learned">' + esc(e.interpretacion || "") + "</span>";
    h += renderLearning(e);
    return h + "</div>";
  }

  // «Roll again», in orange (it used to go small in the tag above and was not seen). It goes next to the buttons of
  // the last suggestion waiting for an answer (e.g. «Write down ×», «Mark ×»), so as not to take up another line; without any, on
  // a line of its own at the foot. With `previa` (the answer already given was offered) it rolls for the first time; otherwise, it repeats with the
  // same data. It does not go in what is discarded, in a shortcut roll that still waits for data nor in the intents that cannot be repeated.
  function rollAgainButton(e) {
    const it = e.interp;
    if (!it || e.descartada || e.revelado || (it.desdeAtajo && it.pendiente)) return "";
    if (e.previa) return '<button type="button" class="primary roll-again" data-withdraw="' + esc(e.id) + '">' + T("app.roll_again") + "</button>";
    const current = intentOf(it.intencion);
    if (current && current.repetible === false) return "";
    // A roll that drew on the plan of a dungeon is redone in place (see the click on `data-reroll`); if later
    // something else was placed on that plan, its part can no longer be removed without breaking what came after: it is not offered.
    if (e.mazmorra && N.dungeon && !N.dungeon.undoable(App.game.datos, e.mazmorra)) return "";
    // If the roll keeps a part (`conservar_al_repetir`), the pack can say what the button does (e.g. «Roll other details of the place»).
    const c = Object.values(e.conservados || {}).find((x) => x && x.boton);
    return '<button type="button" class="primary roll-again" data-reroll="' + esc(e.id) + '" title="' + esc(c ? c.ayuda || c.boton : T("app.roll_again_with_the_same_data")) + '">' + esc(c ? c.boton : T("app.roll_again")) + "</button>";
  }

  function suggestionsAndRollAgain(e) {
    const sugg = renderSuggestions(e), b = rollAgainButton(e);
    if (!b) return sugg;
    const i = sugg.lastIndexOf("</form>");
    if (i >= 0 && i === sugg.length - 7) return sugg.slice(0, i) + b + sugg.slice(i);
    return sugg + '<div class="result-buttons">' + b + "</div>";
  }

  function renderSuggestions(e) {
    let h = "";
    (e.sugerencias || []).forEach((s, i) => {
      const def = App.content.estado.listas[s.lista];
      const list = esc(def ? def.texto : s.lista);
      if (s.tipo === "marcar") {
        if (s.estado === "anotada") h += '<div class="suggestion done">' + T("app.symbols_added") + " " + esc(s.marcas.map((m) => m.marca + m.nombre).join(", ")) + "</div>";
        else if (!s.estado) {
          h += '<form class="suggestion" data-entry="' + esc(e.id) + '" data-i="' + i + '">' + T("app.mark_in_the_text", { marks: esc(s.marcas.map((m) => m.marca + m.nombre).join(", ")) }) + " " +
            '<button class="primary">' + T("app.mark") + '</button><button type="button" data-discard-suggestion title="' + T("app.dont_mark") + '">×</button></form>';
        }
        return;
      }
      if (s.tipo === "mover") {
        // «Move !Thread with this note?» with −1 / +1 for each bar seen in the panel (a conflict: Win and Lose).
        const it = App.game.list(s.lista).find((x) => x.id === s.id);
        const sheet = it ? ' <button type="button" data-edit="' + esc(s.lista) + '" data-id="' + esc(it.id) + '">' + T("app.open_sheet") + "</button>" : "";
        const withThis = e.tipo === "jugada" ? T("app.with_this_roll") : T("app.with_this_note");
        if (s.estado === "anotada") h += '<div class="suggestion done">✓ ' + esc(it ? visibleName(s.lista, it) : s.nombre) + ": " + esc(s.hecho || "") + ", " + withThis + sheet + "</div>";
        else if (!s.estado && it && !it.cerrado && def) {
          const bars = Object.entries(def.campos || {}).filter(([ck, cd]) => cd.tipo === "barra" && cd.al_mover && cd.panel !== false && visibleField(s.lista, ck, it.campos));
          if (!bars.length) return;
          const control = (ck, delta, name, no) => '<button type="button" data-move-sug data-move-field="' + esc(ck) + '" data-delta="' + delta + '" aria-label="' + esc((delta > 0 ? T("app.raise_2") + " " : T("app.lower_2") + " ") + name) + '"' + (no ? " disabled" : "") + ">" + (delta > 0 ? "+1" : "−1") + "</button>";
          h += '<form class="suggestion sug-move" data-entry="' + esc(e.id) + '" data-i="' + i + '">' + T("app.move", { x: esc((def.mencion || "") + visibleName(s.lista, it)), withThis: withThis }) + " " +
            bars.map(([ck, cd]) => {
              const b = N.bar(App.content, s.lista, it, ck), name = N.barLabel(App.content, s.lista, it, ck) || cd.texto || ck;
              return '<span class="move-bar" title="' + esc(T("app.of", { name: name, value: b.valor, max: b.max })) + '">' + esc(name) + " <small>" + b.valor + "/" + b.max + "</small> " + control(ck, -1, name, b.valor <= 0) + control(ck, 1, name, b.valor >= b.max) + "</span>";
            }).join(" ") +
            '<button type="button" data-discard-suggestion title="' + T("app.dont_move") + '">×</button></form>';
        }
        return;
      }
      if (s.tipo === "registro") {
        if (s.estado === "anotada") h += '<div class="suggestion done">' + T("app.added_to_the_log_of", { name: esc(s.nombre) }) + "</div>";
        else if (!s.estado && def && def.registro) {
          const origins = (def.registro.origenes || []).map((o) => (typeof o === "string" ? { id: o, texto: o } : o));
          h += '<form class="suggestion" data-entry="' + esc(e.id) + '" data-i="' + i + '">' + T("app.add_to_the_log_of", { name: esc(s.nombre) }) + " " +
            '<input name="texto" class="with-mentions" value="' + esc(s.texto) + '" aria-label="' + T("app.text_for_the_log") + '">' +
            (origins.length ? '<select name="origen" aria-label="' + T("app.where_it_came_from") + '">' + origins.map((o) => '<option value="' + esc(o.id) + '"' + (o.id === "nota" ? " selected" : "") + ">" + esc(o.texto) + "</option>").join("") + "</select>" : "") +
            '<button class="primary">' + T("app.add") + '</button><button type="button" data-discard-suggestion title="' + T("app.dont_add") + '">×</button></form>';
        }
        return;
      }
      if (s.tipo === "nombre") {
        if (s.estado === "anotada") h += '<div class="suggestion done">' + T("app.is_now_called", { name: esc(s.nombre), text: esc(s.texto) }) + "</div>";
        else if (!s.estado && def) {
          h += '<form class="suggestion" data-entry="' + esc(e.id) + '" data-i="' + i + '">' + T("app.give_this_name", { name: esc(s.nombre) }) + " " +
            '<input name="texto" value="' + esc(s.texto) + '" aria-label="' + T("app.new_name") + '">' +
            '<button class="primary">' + T("app.rename") + '</button><button type="button" data-discard-suggestion title="' + T("app.dont_rename") + '">×</button></form>';
        }
        return;
      }
      if (s.tipo === "campos") {
        if (s.estado === "anotada") h += '<div class="suggestion done">' + T("app.marked_as", { name: esc(s.nombre), text: esc(s.texto) }) + "</div>";
        else if (!s.estado && def) {
          h += '<form class="suggestion" data-entry="' + esc(e.id) + '" data-i="' + i + '">' + T("app.mark_as", { name: esc(s.nombre), text: esc(s.texto) }) + " " +
            '<button class="primary">' + T("app.mark") + '</button><button type="button" data-discard-suggestion title="' + T("app.dont_mark") + '">×</button></form>';
        }
        return;
      }
      if (s.tipo === "nota-en") {
        const it = App.game.list(s.lista).find((x) => x.id === s.id);
        const sheet = it ? ' <button type="button" data-edit="' + esc(s.lista) + '" data-id="' + esc(it.id) + '">' + T("app.open_sheet") + "</button>" : "";
        if (s.estado === "anotada") {
          // The note itself is shown in a box (like the scene notes). If it was later corrected on the sheet, the sheet's text
          // goes (the notes box or the log line linked to this message); if it is gone, the one that was written down.
          const inSheet = it ? (it.anotaciones || []).concat(it.registro || []).filter((a) => a.diario === e.id) : [];
          const a = inSheet.find((x) => x.texto === s.texto) || (inSheet.length === 1 ? inSheet[0] : null);
          const text = a ? a.texto : s.texto;
          // With a button that takes the note along (e.g. «Write down and advance»), the note stayed in that button's message (further down).
          if (!a && s.boton && text) h += '<div class="suggestion done">' + T("app.written_down_in_with_the_note_is", { x: esc(it ? visibleName(s.lista, it) : s.nombre), button: esc(s.boton), sheet: sheet }) + "</div>";
          else h += text
            ? '<div class="note-in-journal"><div class="ctx-caption">' + T("app.note_on", { x: esc(it ? visibleName(s.lista, it) : s.nombre), sheet: sheet }) + "</div>" +
              '<div class="note-text">' + highlightMentions(text) + "</div></div>"
            : '<div class="suggestion done">' + T("app.no_note", { name: esc(s.nombre), sheet: sheet }) + "</div>";
        }
        else if (!s.estado && it) {
          h += '<form class="suggestion" data-entry="' + esc(e.id) + '" data-i="' + i + '">' + T("app.write_it_down_in", { visibleName: esc(visibleName(s.lista, it)), list: list }) + " " +
            '<textarea name="notas" rows="1" class="note-sug" placeholder="' + T("app.note_optional") + '" aria-label="' + T("app.note") + '">' + esc(s.texto || "") + "</textarea>" +
            '<button class="primary">' + T("app.write_down") + "</button>" +
            (s.botones || []).map((b, j) => '<button data-sug-button="' + j + '">' + esc(b.texto) + "</button>").join("") +
            '<button type="button" data-discard-suggestion title="' + T("app.dont_write_down") + '">×</button></form>';
        }
        return;
      }
      if (s.estado === "anotada") {
        const it = s.nombre ? App.game.find(s.lista, s.nombre) : null;
        h += '<div class="suggestion done">' + T("app.written_down_in", { list: list, name: esc(s.nombre) }) + (s.enSala ? T("app.in", { inRoom: esc(s.enSala) }) : "") +
          (it ? ' <button type="button" data-edit="' + esc(s.lista) + '" data-id="' + esc(it.id) + '">' + T("app.open_sheet") + "</button>" : "") + "</div>";
      }
      else if (!s.estado && def) {
        // With `s.id` (suggestion «about» something that already exists) that item is completed: the fields start from its own.
        const over = s.id ? App.game.list(s.lista).find((x) => x.id === s.id) : null;
        const vals = over ? Object.assign({}, over.campos, s.campos) : s.campos;
        if (over) for (const k of s.vaciar || []) vals[k] = "";
        h += '<form class="suggestion" data-entry="' + esc(e.id) + '" data-i="' + i + '">' +
          (s.pregunta ? '<span class="sug-question">' + esc(s.pregunta) + "</span>" : over ? T("app.complete", { visibleName: esc(visibleName(s.lista, over)), list: list }) + " " : T("app.write_it_down_in_2", { list: list }) + " ") +
          '<input name="nombre" value="' + esc(s.nombre) + '" placeholder="' + T("app.name") + '" aria-label="' + T("app.name") + '">' +
          simpleFields(s.lista).map(([k, d]) => fieldSelect(k, d, effectiveValue(s.lista, vals, k), showAttr(s.lista, k, vals))).join("") +
          '<textarea name="notas" rows="1" class="note-sug" placeholder="' + T("app.note_optional") + '" aria-label="' + T("app.note") + '">' + esc(s.notas || "") + "</textarea>" +
          '<button class="primary">' + T("app.write_down") + "</button>" +
          '<button type="button" data-discard-suggestion title="' + T("app.dont_write_down") + '">×</button>' +
          (s.aviso ? '<span class="sug-notice">' + esc(s.aviso) + "</span>" : "") + "</form>";
      }
    });
    return h;
  }

  // Inline form to write (or correct) a journal note or the interpretation of a roll (`mode`:
  // "agregar", "editar" or "interpretar"). Ctrl+Enter saves, Esc cancels. What is written in the one of an interpretation is
  // kept until it is saved or canceled (see js/proposals.js).
  function renderNoteForm(e, mode) {
    const newOne = mode === "agregar", interprets = mode === "interpretar";
    return '<form class="journal-note-form" data-entry="' + esc(e.id) + '" data-mode="' + mode + '">' +
      '<textarea name="texto" rows="2" placeholder="' + (interprets ? T("app.what_does_it_mean_in_your_story") : newOne ? T("app.note_about_this") : T("app.note")) + '" aria-label="' + (interprets ? T("app.interpretation") : T("app.text_of_the_note")) + '">' +
      esc(newOne ? "" : interprets ? undecided(e.id).borrador || e.significado || "" : e.texto) + "</textarea>" +
      '<button class="primary">' + (newOne ? T("app.add_note") : T("app.save")) + '</button><button type="button" data-cancel-note>' + T("app.cancel") + "</button>" + (interprets ? renderAi(e.id) + renderNotesLine() + renderAiSend(e.id) : "") + "</form>";
  }
  const aiQuery = N.query.create(N.proposals, (game, id) => {
    if (game !== App.game.datos.id) return;   // it is seen on going back to that game
    // Only this part is changed: what the player is writing next to it is not touched.
    const find = () => document.querySelector('[data-ai-of="' + CSS.escape(id) + '"]'), node = find();
    if (!node) { repaintEntry(id); return; }
    const focused = node.contains(document.activeElement);
    node.outerHTML = renderAi(id);
    if (!focused) return;
    // If the player is still here, the wait or the proposal should stay in view.
    const fresh = find(), button = fresh ? fresh.querySelector("button") : document.querySelector('[data-interpret="' + CSS.escape(id) + '"]');
    if (button) button.focus({ preventScroll: true });
    if (fresh) fresh.scrollIntoView({ block: "nearest" });
  });
  // What is still undecided about a roll of the open game: { propuesta, borrador }.
  const undecided = (id) => N.proposals.of(App.game.datos.id, id);
  const interpreting = (id) => !!App.noteEditor && App.noteEditor.id === id && App.noteEditor.modo === "interpretar";

  // The AI part of a roll: the button, the wait, the proposal or the error. With the «Interpretation» box closed, the button to
  // ask is not there. A proposal is seen until it is decided, even if the AI is turned off afterwards (only «Another» goes away).
  function renderAi(id) {
    const s = aiQuery.of(App.game.datos.id, id), on = aiOn();
    if (!N.query.hasAny() || !(on ? interpreting(id) || s.waiting || s.error || s.propuesta : s.propuesta)) return "";
    const button = (op, text, title) => '<button type="button" data-ai="' + op + '" data-id="' + esc(id) + '" title="' + esc(title) + '">' + text + "</button>";
    const ask = button("pedir", T("app.interpret_with_ai"), T("app.ask_the_ai_for_an_idea_nothing"));
    let h = "";
    if (s.waiting) h = '<p class="ai-waiting">' + T("app.waiting_for_the_ai") + " " + button("cancelar", T("app.cancel_the_request"), T("app.stop_waiting_for_the_answer")) + "</p>";
    else {
      if (s.error) h += '<p class="ai-error" role="alert">' + esc(s.error) + "</p>";
      if (s.notice) h += '<p class="ai-notice">' + T("app.your_notes_were_not_used", { reason: notesReason(s.notice) }) + "</p>";
      if (s.propuesta) {
        h += '<div class="ai-proposal" role="group" aria-label="' + T("app.proposal_from_the_ai") + '"><small>' + T("app.not_accepted_not_part_of_the_story_yet") + '</small><div class="note-text">' + highlightMentions(s.propuesta) + "</div>" +
          button("usar", T("app.use"), T("app.save_it_as_your_interpretation_you_can")) + (on ? button("pedir", T("app.another"), T("app.ask_for_another_proposal")) : "") + button("descartar", T("app.discard"), T("app.remove_it_without_saving_anything")) + "</div>";
      } else h += ask;
    }
    return '<div class="ai' + (s.waiting || s.error || s.propuesta ? " ai-wide" : "") + '" data-ai-of="' + esc(id) + '" aria-live="polite">' + h + "</div>";
  }

  function aiAction(op, id) {
    const game = App.game.datos.id;
    if (op === "cancelar") aiQuery.cancel(game, id);
    else if (op === "descartar") aiQuery.discard(game, id);
    else if (op === "pedir") {
      const e = App.game.journalEntry(id);
      if (!e) return;
      const request = aiRequest(e);
      refreshAiSend();
      aiQuery.ask(game, id, () => addNotes(game, request), aiOptions());
    } else if (op === "usar") {
      const e = App.game.journalEntry(id), kept = undecided(id);
      const field = document.querySelector('.journal-note-form[data-mode="interpretar"][data-entry="' + CSS.escape(id) + '"] textarea');
      if (field ? field.value.trim() && !confirm(T("app.replace_what_is_written_in_the_box")) : (kept.borrador || (e && e.significado)) && !confirm(T("app.replace_what_you_wrote_for_this_roll"))) return;
      if (!App.game.saveMeaning(id, kept.propuesta)) return;
      N.proposals.save(game, id, "borrador", "");
      aiQuery.discard(game, id);
      if (interpreting(id)) App.noteEditor = null;   // a box open on another roll stays
      repaintJournalStill();
    }
  }

  // What the player wrote with «Interpretation», below the result: with ✓ and a green line at the side (or the box
  // to write it), and then what the AI proposes. In a discarded roll it is seen, but not changed; only what was left undecided
  // (a proposal, or a text without saving) can be finished.
  function renderMeaning(e) {
    const unsaved = !!undecided(e.id).borrador;
    if (interpreting(e.id) && (!e.descartada || unsaved)) return renderNoteForm(e, "interpretar");
    return meaningHtml(e.significado, e.descartada ? "" : '<div class="meaning-actions"><button type="button" class="hints-button" data-interpret="' + esc(e.id) + '" title="' + T("app.correct_the_interpretation") + '">' + withUnsaved(T("app.edit"), e.id) + "</button>" +
      '<button type="button" class="hints-button" data-delete-meaning="' + esc(e.id) + '" title="' + T("app.delete_the_interpretation_the_roll") + '">' + T("app.delete") + "</button></div>") +
      (e.descartada && unsaved ? openInterpretation(e.id) : "") + renderAi(e.id);
  }
  // The text of the button that opens the box, saying whether something was left there without saving.
  const withUnsaved = (text, id) => (undecided(id).borrador ? T("app.with_unsaved_text", { text }) : text);
  const openInterpretation = (id) => '<button type="button" class="hints-button" data-interpret="' + esc(id) + '" title="' + T("app.write_what_this_means_in_your_story") + '">' + withUnsaved(T("app.interpretation"), id) + "</button>";
  function meaningHtml(text, actions) {
    return text ? '<div class="meaning"><span class="tick" title="' + T("app.your_interpretation") + '" aria-label="' + T("app.interpretation") + '">✓</span><div class="note-text">' + highlightMentions(text) + "</div>" + (actions || "") + "</div>" : "";
  }

  // The «Interpretation» button: only if the roll gives something to interpret (see `isInterpreted` in js/hints.js) and
  // nothing is written yet (afterwards it is changed with «Edit»).
  function interpretButton(e) {
    return e.significado || interpreting(e.id) || !N.hints.isInterpreted(App.content, e) ? "" : openInterpretation(e.id);
  }

  function renderJournalEntry(e) {
    const remove = '<button class="delete" title="' + T("app.delete_from_the_journal") + '" data-delete="' + esc(e.id) + '">×</button>';
    const ed = App.noteEditor && App.noteEditor.id === e.id ? App.noteEditor.modo : null;
    // Buttons on hover: edit the text (only notes) and add a note to the entry.
    const acc = e.descartada ? "" :
      (e.tipo === "nota" ? '<button class="acc-entry acc-2" title="' + T("app.edit_this_note") + '" data-edit-note="' + esc(e.id) + '">✎</button>' : "") +
      (e.tipo === "jugada" || e.tipo === "nota" || e.tipo === "escena" ? '<button class="acc-entry acc-1" title="' + T("app.add_a_note_about_this") + '" data-note-about="' + esc(e.id) + '">' + T("app.note_2") + "</button>" : "");
    const adding = ed === "agregar" ? renderNoteForm(e, "agregar") : "";
    if (e.tipo === "escena") {
      // The name opens the scene's note in Context (premise and «>» notes).
      const note = App.game.sceneNote(e.escena), premise = App.game.scenePremise(e);
      return '<div class="d-scene">' + remove + acc + (note ? '<button type="button" class="link" data-ctx-open="' + esc(note.id) + '" title="' + T("app.open_the_scene_note_in_context") + '"><strong>' + esc(e.texto) + "</strong></button>" : "<strong>" + esc(e.texto) + "</strong>") +
        (premise ? '<div class="expectation">' + esc(premise) + "</div>" : "") + adding + "</div>";
    }
    if (e.tipo === "sistema") return '<div class="d-system">' + remove + esc(e.texto) + "</div>";
    if (e.tipo === "contexto") {
      // If what was written stayed in a box of the note and was later corrected there, the corrected text is seen.
      const note = App.game.contextNotes().find((n) => n.id === e.notaId);
      const box = note && (note.anotaciones || []).find((a) => a.diario === e.id);
      return '<div class="d-context">' + remove + '<div class="ctx-caption">' + T("app.context") + (e.titulo ? " · " + esc(e.titulo) : "") + "</div>" +
        '<div class="note-text">' + highlightMentions(box ? box.texto : e.texto) + "</div></div>";
    }
    if (e.tipo === "nota") {
      // A note that came from interpreting the text (not from the note mark) shows the tag: it can be corrected to something else and it rolls.
      const tag = e.interp && !e.descartada ? renderTag(e) :
        (e.aprendizaje && !e.descartada ? '<div class="interpreted editable-tag">' + renderLearning(e) + "</div>" : "");
      return '<div class="d-note' + (e.sobre ? " hanging" : "") + (e.deEscena ? " of-scene" : "") + (e.descartada ? " discarded" : "") + '">' + remove + acc +
        (e.deEscena ? '<div class="ctx-caption" title="' + T("app.shown_as_a_box_in_the_scene") + '">' + T("app.scene_note") + "</div>" : "") +
        (ed === "editar" ? renderNoteForm(e, "editar") : '<div class="note-text">' + highlightMentions(e.texto) + (e.editada ? ' <span class="edited" title="' + T("app.the_text_was_corrected") + '">' + T("app.edited") + "</span>" : "") + "</div>") +
        tag + suggestionsAndRollAgain(e) + adding + "</div>";
    }
    let h = '<div class="d-roll' + (e.descartada ? " discarded" : "") + '">' + remove + acc;
    if (e.texto) h += '<div class="player">' + highlightMentions(App.game.rollText(e)) + "</div>";
    if (e.interp) h += renderTag(e);
    else if (e.interpretacion) h += '<div class="interpreted">' + esc(e.interpretacion) + "</div>";
    // Held result (`ofrecer` step, e.g. «Does anything happen?» on entering a room): first it is chosen and, on rolling, everything is seen together.
    if (e.retenida && !e.descartada) return h + renderHeld(e) + adding + "</div>";
    h += '<div class="lines">';
    const lines = e.lineas || [];
    const line = (l) => '<div class="l-' + esc(l.tipo) + '">' + lineWithTable(l) + "</div>";
    // The rolls are folded (only the result is seen); if the roll has nothing else to show, they stay in view.
    const collapse = lines.some((l) => l.tipo !== "mecanico");
    for (let i = 0; i < lines.length; i++) {
      if (!collapse || lines[i].tipo !== "mecanico") { h += line(lines[i]); continue; }
      let j = i;
      while (j < lines.length && lines[j].tipo === "mecanico") j++;
      const group = lines.slice(i, j);
      h += '<details class="rolls"><summary>' + (group.length === 1 ? T("app.1_roll") : T("app.rolls", { nGroup: group.length })) + "</summary>" + group.map(line).join("") + "</details>";
      i = j - 1;
    }
    // Scene closing message: as long as it is still the last one and is closed, it can be reopened.
    // The closings made before the mark existed are recognized by the «End of scene» intent or that text (the last one of that scene).
    const latest = App.game.currentScene();
    const isClosing = (x) => x.tipo === "jugada" && !x.descartada && (x.cierraEscena || (latest && x.escena === latest.numero && (U.normalizeText(x.texto || "") === "fin de escena" || U.normalizeText(x.interpretacion || "") === "fin de escena" || (x.interp && x.interp.intencion === "fin_escena"))));
    if (e.tipo === "jugada" && isClosing(e) && latest && !latest.abierta && latest.numero === e.escena &&
        App.game.datos.diario.filter(isClosing).pop() === e) {
      h += '<button type="button" class="reopen-scene" data-reopen-scene="' + esc(latest.numero) + '" title="' + T("app.undoes_the_closing_the_scene_is_open") + '">' + T("app.reopen_scene") + "</button>";
    }
    return h + "</div>" + renderMeaning(e) + (e.descartada ? "" : renderEntryButtons(e) + renderHints(e) + renderPlanInEntry(e) + suggestionsAndRollAgain(e)) + adding + "</div>";
  }

  // Value of the option that the card of a held result adds to each dropdown: do not make that roll.
  const NO_ROLL = "__no_tirar";

  // The card of a held result: each roll offered with its dropdowns (what is suggested already chosen, plus «Do not make
  // this roll»), «Roll» and the pack's notices. What came up in the roll stays hidden until «Roll» is pressed.
  function renderHeld(e) {
    let h = "";
    const notices = [];
    (e.retenida.ofertas || []).forEach((o, i) => {
      const it = intentOf(o.intencion, o.paquete);
      const title = it ? it.texto || it.id : o.intencion;
      h += '<div class="interpreted editable-tag" data-held="' + esc(e.id) + '"><span>' + esc(title) + "</span>";
      for (const [k, def] of selectorsOf(it)) {
        const v = (o.parametros || {})[k];
        h += '<select data-held-offer="' + i + '" data-param="' + esc(k) + '" title="' + esc(def.texto || k) + '">' +
          optionsHtml(paramOptions(def, v), v, withoutTable) +
          '<option value="' + NO_ROLL + '">' + T("app.dont_make_this_roll") + "</option></select>";
      }
      h += "</div>";
      if (o.aviso) notices.push(o.aviso);
    });
    h += '<div class="lines"><div class="l-ayuda">' + T("app.choose_and_press_roll_everything_that") + "</div>" +
      notices.map((a) => '<div class="l-ayuda">' + esc(a) + "</div>").join("") + "</div>";
    return h + '<div class="result-buttons"><button type="button" class="primary" data-drop="' + esc(e.id) + '">' + T("app.roll") + "</button></div>";
  }

  // «Roll» in a held result: it runs the chosen rolls (except «Do not make this roll») and adds what they give to the
  // same entry, after what had already come up. So everything appears together.
  async function releaseHeld(id) {
    if (App.busy) return;
    const e = App.game.journalEntry(id);
    if (!e || !e.retenida) return;
    const chosenOnes = {};
    for (const s of document.querySelectorAll('[data-held="' + CSS.escape(id) + '"] select[data-held-offer]')) {
      (chosenOnes[s.dataset.heldOffer] = chosenOnes[s.dataset.heldOffer] || {})[s.dataset.param] = s.value;
    }
    await resolveHeld(e, chosenOnes);
  }

  // `chosenOnes`: { index of the offer: { parameter: value } }; with nothing for an offer, what is suggested goes. With `withoutRolling`, nothing is rolled.
  async function resolveHeld(e, chosenOnes, withoutRolling) {
    const lines = (e.lineas || []).slice();
    const trace = { tiradas: ((e.rastro && e.rastro.tiradas) || []).slice(), elegidos: ((e.rastro && e.rastro.elegidos) || []).slice() };
    const suggestions = (e.sugerencias || []).slice();
    if (!withoutRolling) {
      App.busy = true;
      try {
        for (const [i, o] of (e.retenida.ofertas || []).entries()) {
          const params = Object.assign({}, o.parametros || {}, (chosenOnes || {})[i] || {});
          if (Object.values(params).includes(NO_ROLL)) continue;
          const proc = N.interpreter.procedure(intentOf(o.intencion, o.paquete), params);
          if (!proc) continue;
          const r = await App.engine.execute(proc, Object.assign({ texto: "" }, params));
          lines.push(...r.lineas);
          trace.tiradas.push(...(r.tiradas || []));
          trace.elegidos.push(...(r.elegidos || []));
          suggestions.push(...(r.sugerencias || []));
        }
      } catch (err) {
        lines.push({ tipo: "aviso", texto: T("app.error", { message: err.message }) });
      }
      App.busy = false;
    }
    e.lineas = lines;
    e.rastro = trace.tiradas.length || trace.elegidos.length ? trace : undefined;
    e.sugerencias = suggestions;
    delete e.retenida;
    App.game.save();
    renderJournal();
  }

  // When a new result is held, the earlier ones left without «Roll» are shown as they are (without those rolls).
  function releaseEarlierHeld() {
    for (const x of App.game.datos.diario) if (x.retenida && !x.descartada) delete x.retenida;
  }

  // Buttons left by the `botones` step of a procedure (e.g. «Exchange: Almost impossible … Almost certain»).
  // A group with `clave` is only shown in the last journal entry that has that key (the earlier ones are left without buttons).
  function renderEntryButtons(e) {
    if (!e.botones || !e.botones.length) return "";
    const journal = App.game.datos.diario;
    let h = "";
    e.botones.forEach((g, gi) => {
      if (g.plegado || !visibleGroup(e, g, journal)) return;
      h += '<div class="result-buttons">' + (g.titulo ? '<span class="buttons-caption">' + esc(g.titulo) + "</span>" : "") + groupButtons(e, g, gi) + groupBox(e, g, gi) + "</div>";
    });
    return h;
  }

  // `con_texto` of a group: an optional text box (e.g. «What are you trying to do?») below its buttons. What is written is
  // kept meanwhile in `App.buttonTexts` (so it is not lost if the journal is repainted) and, when a button is pressed,
  // it stays as the player's text for that roll.
  function groupBox(e, g, gi) {
    if (!g.con_texto) return "";
    const key = e.id + ":" + gi, value = (App.buttonTexts || {})[key] || "";
    return '<input type="text" class="text-buttons" data-text-buttons="' + esc(key) + '" placeholder="' + esc(g.con_texto) + '" aria-label="' + esc(g.con_texto) + '" value="' + esc(value) + '">';
  }

  function groupButtons(e, g, gi) {
    return g.botones.map((b, bi) => '<button type="button" data-entry-button="' + esc(e.id) + '" data-g="' + gi + '" data-b="' + bi + '"' +
      (b.descripcion || b.atajo ? ' title="' + esc(plainDesc(b.descripcion) || T("app.typed_shortcut", { shortcut: b.atajo })) + '"' : "") + ">" + esc(b.texto) + "</button>").join("");
  }

  // A group of buttons is seen if it has buttons (or, folded, an explanation) and, with `clave`, if this is the last entry that uses it.
  function visibleGroup(e, g, journal) {
    if (!(g.botones && g.botones.length) && !(g.plegado && g.explicacion)) return false;
    if (g.clave === null || g.clave === undefined) return true;
    const last = (journal || App.game.datos.diario).filter((x) => !x.descartada && (x.botones || []).some((y) => y.clave === g.clave)).pop();
    return last === e;
  }

  // Text of a folded group: paragraphs separated by an empty line, **bold** and line breaks.
  function explanationHtml(t) {
    return String(t || "").split(/\n{2,}/).map((p) => "<p>" + esc(p.trim()).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>") + "</p>").join("");
  }

  // Folded groups (`botones` step with `plegado`): a button next to «Hints» that opens the explanation and its buttons.
  function renderCollapsed(e) {
    const res = { botones: "", bodies: "" };
    if (!e.botones || !e.botones.length || e.descartada) return res;
    e.botones.forEach((g, gi) => {
      if (!g.plegado || !visibleGroup(e, g)) return;
      res.botones += '<button type="button" class="hints-button" data-fold="' + esc(e.id) + '" data-g="' + gi + '" aria-expanded="' +  !!g.abierto + '">' +
        (g.abierto ? "▾ " : "▸ ") + esc(g.titulo || T("app.more")) + "</button>";
      if (g.abierto) res.bodies += '<div class="hints-body fold-body">' + explanationHtml(g.explicacion) +
        (g.botones && g.botones.length ? '<div class="result-buttons">' + groupButtons(e, g, gi) + "</div>" : "") + "</div>";
    });
    return res;
  }

  function toggleCollapsed(id, gi) {
    const e = App.game.journalEntry(id);
    const g = e && e.botones ? e.botones[gi] : null;
    if (!g) return;
    g.abierto = !g.abierto;
    App.game.change();
    repaintJournalStill();
  }

  function renderHints(e) {
    const pl = renderCollapsed(e);
    let button = "", body = "";
    if (e.tipo === "jugada" && !e.descartada && !e.previa && !(e.interp && e.interp.pendiente) && (e.lineas || []).some((l) => l.tipo !== "aviso")) {
      const openOne = !!e.pistas;
      if (openOne) {
        try { body = renderHintsBody(buildHints(e)); }
        catch (err) { body = '<p class="empty">' + T("app.could_not_put_the_hints_together", { message: esc(err.message) }) + "</p>"; }
      }
      button = '<button type="button" class="hints-button" data-hints="' + esc(e.id) + '" aria-expanded="' + openOne + '" title="' + T("app.material_for_interpreting_this_who_is") + '">' +
        (openOne ? "▾" : "▸") + " " + T("app.hints") + "</button>";
    }
    button = interpretButton(e) + button;
    if (!button && !pl.botones) return "";
    return '<div class="hints"><div class="hints-row">' + button + pl.botones + "</div>" + body + pl.bodies + "</div>";
  }

  function toggleHints(id) {
    const e = App.game.journalEntry(id);
    if (!e) return;
    e.pistas = !e.pistas;
    App.game.change();
    repaintJournalStill();
  }

  // Opens (or closes) the note form of an entry; it repaints without jumping to the end and leaves the cursor there.
  function openNoteEditor(id, mode) {
    App.noteEditor = id ? { id, modo: mode } : null;
    App.aiSend = null;
    repaintJournalStill();
    if (id && mode === "interpretar" && aiOn()) prepareNotes();
    const t = id && document.querySelector('.journal-note-form[data-entry="' + CSS.escape(id) + '"] textarea');
    if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); t.scrollIntoView({ block: "nearest" }); }
  }

  // Canceling the box: what was written without saving is dropped. The AI's proposal stays; if it had not arrived yet, it is no
  // longer waited for (also on saving an interpretation written by hand).
  function cancelNote() {
    if (App.noteEditor && App.noteEditor.modo === "interpretar") leaveInterpretation(App.noteEditor.id);
    openNoteEditor(null);
  }
  function leaveInterpretation(id) {
    N.proposals.save(App.game.datos.id, id, "borrador", "");
    aiQuery.cancel(App.game.datos.id, id);
  }

  // Each change in the box of an interpretation is kept, unless it is what is already saved.
  function keepWritten(field) {
    const f = field.closest('.journal-note-form[data-mode="interpretar"]'), e = f && App.game.journalEntry(f.dataset.entry);
    if (e) N.proposals.save(App.game.datos.id, e.id, "borrador", !field.value.trim() || field.value === e.significado ? "" : field.value);
  }

  function saveJournalNote(f) {
    const text = f.texto.value.trim();
    const id = f.dataset.entry;
    if (!text) return;
    App.noteEditor = null;
    if (f.dataset.mode === "interpretar") {
      leaveInterpretation(id);
      App.game.saveMeaning(id, text);
      repaintJournalStill();
      return;
    }
    if (f.dataset.mode === "agregar") {
      // It hangs from that entry, right below (and behind the notes it already has).
      for (const m of N.interpreter.mentions(text, App.content, App.game)) App.game.mention(m.lista, m.nombre);
      App.game.annotate({ tipo: "nota", texto: text, sobre: id, sugerencias: N.interpreter.suggestions(text, App.content, App.game).concat(marksSuggestion(text)) }, id);
      repaintJournalStill();
      return;
    }
    const e = App.game.journalEntry(id);
    if (e && e.tipo === "nota" && text !== e.texto) {
      for (const m of N.interpreter.mentions(text, App.content, App.game)) App.game.mention(m.lista, m.nombre);
      App.game.editNote(id, text, N.interpreter.suggestions(text, App.content, App.game).concat(marksSuggestion(text)));
      // The tag is rebuilt with the new text (it is still a note, but now it can be corrected with the corrected phrase).
      if (e.interp) {
        const it = interpret(text);
        it.intencion = "nota"; it.parametros = {}; it.aprendido = false;
        e.interp = storable(it);
        App.game.change();
      }
    }
    repaintJournalStill();
  }

  // If the roll drew something on a dungeon plan, it is shown right there (the most recent of each plan, with the new part highlighted);
  // the earlier ones leave only a button to open it.
  function renderPlanInEntry(e) {
    if (!e.mazmorra || !N.dungeon) return "";
    return Object.keys(e.mazmorra.despues || {}).map((id) => renderEntryPlan(e, id)).join("");
  }
  function renderEntryPlan(e, id) {
    const map = N.dungeon.find(App.game.datos, id);
    if (!map) return "";
    const last = [...App.game.datos.diario].reverse().find((x) => !x.descartada && x.mazmorra && x.mazmorra.despues && id in x.mazmorra.despues);
    if (last && last.id === e.id) {
      return '<div class="dg-inline"><div class="dg-picture" data-dg-open="' + esc(id) + '" role="button" tabindex="0" title="' + T("app.open_the_plan") + '">' + dungeonSvg(map, null, { compact: true, desde: (e.mazmorra.desde || {})[id], grupo: e.mazmorra.grupo }) + "</div>" +
        '<p class="dg-foot">' + T("app.tap_the_picture_to_open_the_map", { name: esc(map.nombre) }) + "</p></div>";
    }
    return '<p class="dg-foot"><button type="button" data-dg="plano" data-id="' + esc(id) + '">' + T("app.see_the_plan_of", { name: esc(map.nombre) }) + "</button></p>";
  }

  // Renders the journal again without jumping to the end (for when a plan changes from its window).
  function repaintJournalStill() {
    const d = $("#journal"), y = d.scrollTop;
    renderJournal();
    d.scrollTop = y;
    App.locateLast = false;
  }

  function renderJournal() {
    const d = $("#journal");
    const written = writtenFields(d);
    const entries = App.game.datos.diario;
    d.innerHTML = entries.length ? entries.map(journalEntryHtml).join("") : N.help.welcomeHtml(App.content.paquetes.length > 0);
    $(".main").classList.toggle("with-welcome", !entries.length);   // on a phone, taller while it is seen (see style.css)
    if (!App.content.paquetes.length) {
      d.innerHTML += '<div class="d-system notice">' + T("app.there_are_no_active_content_packs_open") + "</div>";
    }
    restoreTyped(d, written);
    refreshSearch();
    const u = measureLast(d), id = u ? u.dataset.eid : "";
    if (App.lastView !== id) { App.lastView = id; usePanel(false); }
    if (u) showLast(d, u); else d.scrollTop = 0;   // the welcome is read from the top
    // As soon as this ends, the text boxes of the other entries take their height (see fitHeight) and shift the
    // last one: on a phone it is measured and placed again.
    App.locateLast = !!u && onPhone();
    if (App.locateLast) queueMicrotask(() => {
      if (App.locateLast && u.isConnected) { measureLast(d); showLast(d, u); }
      App.locateLast = false;
    });
  }

  // The same width used by the phone styles.
  function onPhone() { return window.matchMedia("(max-width: 760px)").matches; }

  // Takes the journal to the end. On a phone, if the last entry does not fit whole, it is seen from its start.
  function showLast(d, u) {
    d.scrollTop = d.scrollHeight;
    if (onPhone() && u.offsetHeight > d.clientHeight) d.scrollTop += u.getBoundingClientRect().top - d.getBoundingClientRect().top;
  }

  // On a phone, the journal is at least as tall as its last entry (`--last-height`, see style.css): so the result of a
  // roll is seen whole. It is measured again if its size changes (e.g. when «2 rolls» is unfolded or the phone is rotated).
  function measureLast(d) {
    const u = Array.from(d.querySelectorAll(":scope > [data-eid]")).pop() || null;
    const measureIt = () => { if (!u || u.isConnected) d.style.setProperty("--last-height", (u ? Math.ceil(u.getBoundingClientRect().height) : 0) + "px"); };
    if (App.lastWatcher) App.lastWatcher.disconnect();
    App.lastWatcher = u && window.ResizeObserver ? new ResizeObserver(measureIt) : null;
    if (App.lastWatcher) App.lastWatcher.observe(u);
    measureIt();
    return u;
  }

  // On a phone the panel can end up very short to leave room for the journal: when touched it gets its height back, and it gives it up when
  // the journal is touched or with the next entry. On a large screen nothing changes (the class is only used in the phone styles).
  function usePanel(si) { $(".main").classList.toggle("using-panel", si); }

  function journalEntryHtml(e) {
    return renderJournalEntry(e).replace(/^<div /, '<div data-eid="' + esc(e.id) + '" ');
  }

  // Draws a single journal message again, without moving the reading position (e.g. a note that came from there was corrected on the sheet).
  function repaintEntry(id) {
    const node = id && $("#journal").querySelector('[data-eid="' + CSS.escape(id) + '"]');
    const e = node && App.game.datos.diario.find((x) => x.id === id);
    if (!e) return;
    const d = $("#journal"), written = writtenFields(d);
    node.outerHTML = journalEntryHtml(e);
    restoreTyped(d, written);
    refreshSearch();
    measureLast(d);
  }

  // The question before deleting from the journal: if notes on sheets or in Context came from that entry, it warns that they go with it.
  function askDeleteJournal(id) {
    const ent = App.game.journalEntry(id);
    if (ent && ent.tipo === "escena") return T("app.delete_this_scene_and_everything");
    const where = Array.from(new Set(App.game.journalNotes(new Set([id])).map((x) => x.el ? T("app.the_sheet_of", { visibleName: visibleName(x.lista, x.el) }) : T("app.the_note", { title: (x.nota.titulo || T("app.untitled")) }))));
    return T("app.delete_this_journal_entry") + (where.length ? "\n" + T("app.the_note_that_came_from_it_in", { where: where.join(", ") }) : "");
  }

  function goToJournal(journalId, scene) {
    const journal = App.game.datos.diario;
    let ent = journalId && journal.find((e) => e.id === journalId);
    let notice = "";
    if (!ent && scene) {
      ent = journal.find((e) => e.tipo === "escena" && String(e.escena) === String(scene));
      notice = ent ? T("app.that_entry_is_no_longer_in_the", { scene: scene }) : "";
    }
    if (!ent) { alert(T("app.that_part_of_the_journal_no_longer")); return; }
    closeDialog();
    const node = $("#journal").querySelector('[data-eid="' + CSS.escape(ent.id) + '"]');
    if (!node) return;
    // Centered; if it does not fit whole (e.g. with suggestions open), its start should be seen.
    App.locateLast = false;
    node.scrollIntoView({ block: node.offsetHeight > $("#journal").clientHeight ? "start" : "center" });
    node.classList.add("highlighted");
    setTimeout(() => node.classList.remove("highlighted"), 2500);
    if (notice) setTimeout(() => alert(notice), 50);
  }

  function register(entry, replaces) {
    if (replaces) App.game.discard(replaces);
    const e = App.game.annotate(entry, replaces);
    renderJournal();
    return e;
  }

  N.journalView = { aiQuery, aiAction, meaningHtml, releaseHeld, releaseEarlierHeld, toggleCollapsed, toggleHints, openNoteEditor,
    cancelNote, keepWritten, saveJournalNote, repaintJournalStill, renderJournal, usePanel, repaintEntry, askDeleteJournal,
    goToJournal, register };
})(Narrador);
