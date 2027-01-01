// Context: the notes of the game and of its scenes, and what the journal says about each sheet.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const { messageTables, journalLink, tagsOf, noteExcerpt, noteName } = N.textView;
  const { withEffectiveFields, visibleName } = N.sheetFields;
  const { searchWords, matchesSearch, panelSection } = N.panelParts;
  const { aiOn } = N.aiView;
  const { marksSuggestion } = N.intentTag;
  const { openDialog, openSidePanel } = N.sidePanel;
  const { meaningHtml } = N.journalView;

  // ---------- Context: notes of the game ----------
  // Notes with a title and free text (starting situation, plot, how everything is going, scene summaries). They belong to the engine, not to a
  // pack. The @/# marks of the lists of the active packs work as tags inside the text.

  // Tags of a note (title and text), without repeating: Map key → { marca, lista, nombre, existe }.
  function noteTags(n) {
    const res = new Map();
    for (const m of tagsOf(n.titulo).concat(tagsOf(App.game.noteText(n)))) {
      const k = m.lista + "|" + U.normalizeText(m.nombre);
      if (!res.has(k)) res.set(k, m);
    }
    return res;
  }

  function noteMatches(n, words) {
    return !words.length || matchesSearch((n.titulo || "") + " " + App.game.noteText(n), words);
  }

  function renderContextSection() {
    const all = App.game.contextNotes();
    const words = searchWords();
    const noteList = all.filter((n) => noteMatches(n, words));
    if (words.length && !noteList.length) return "";
    if (words.length) App.panelMatches = (App.panelMatches || 0) + noteList.length;
    let cont = noteList.length
      ? "<ul>" + noteList.map((n) => '<li><button type="button" class="link" data-ctx-open="' + esc(n.id) + '" title="' + T("app.open_in_context_next_to_the_journal") + '">' + esc(noteName(n)) + "</button>" +
        sceneLabel(n) +
        ((noteExcerpt(n) || premiseOf(n)) && n.titulo ? '<span class="notes">' + esc(noteExcerpt(n) || premiseOf(n)) + "</span>" : "") + "</li>").join("") + "</ul>"
      : '<p class="empty">' + T("app.no_notes_write_down_the_starting") + "</p>";
    if (!words.length) cont += '<form class="ctx-new" autocomplete="off"><div class="row"><input name="titulo" placeholder="' + T("app.new_note_title") + '" aria-label="' + T("app.title_of_the_new_note") + '"><button title="' + T("app.create_the_note_and_open_it_for") + '">+</button></div></form>';
    return panelSection("contexto", T("app.context"), cont, { cls: "context", forced: !!words.length, titulo: T("app.notes_about_the_game_starting"),
      resumen: words.length ? noteList.length + "/" + all.length : noteList.length ? String(noteList.length) : "" });
  }

  // «Auto tag» in a Context note: names that already exist in the lists and are written without their symbol.
  function contextMarks(note, st) {
    if (!note.texto || (st.ignoredOnes || {})[note.id] === note.texto) return "";
    const r = N.interpreter.suggestMarks(note.texto, App.content, App.game);
    if (!r) return "";
    return '<div class="suggestion ctx-mark">' + T("app.mark_in_the_text", { marks: esc(r.marcas.map((m) => m.marca + m.nombre).join(", ")) }) + " " +
      '<button type="button" class="primary" data-ctx-mark="' + esc(note.id) + '">' + T("app.mark") + "</button>" +
      '<button type="button" data-ctx-mark-no="' + esc(note.id) + '" title="' + T("app.dont_mark") + '">×</button></div>';
  }

  // Context (next to the journal): the chosen note, for writing. Without an index: the notes are chosen in the
  // Context section of the panel (requested by the player, 2026-12-02); «↑ ↓» move the open note in that list.
  function contextDialog(op) {
    const st = App.ctx = Object.assign({ sel: null, deleting: null, msg: "" }, App.ctx, op || {});
    const noteList = App.game.contextNotes();
    const sel = noteList.find((n) => n.id === st.sel) || noteList[0] || null;
    st.sel = sel ? sel.id : null;
    const i = sel ? noteList.indexOf(sel) : -1;
    let h = '<div class="dlg-context"><h2>' + T("app.context") + "</h2>" +
      '<p class="ctx-bar"><button type="button" class="primary" data-ctx-new>' + T("app.new_note") + "</button>" +
      (sel && noteList.length > 1 ? '<span class="ctx-move"><small class="muted">' + T("app.place_in_the_list") + '</small> <button type="button" data-ctx-move="' + esc(sel.id) + '" data-delta="-1" title="' + T("app.move_this_note_up_in_the_context") + '"' + (i === 0 ? " disabled" : "") + ' aria-label="' + T("app.move_up") + '">↑</button>' +
        '<button type="button" data-ctx-move="' + esc(sel.id) + '" data-delta="1" title="' + T("app.move_this_note_down_in_the_context") + '"' + (i === noteList.length - 1 ? " disabled" : "") + ' aria-label="' + T("app.move_down") + '">↓</button></span>' : "") +
      '</p><div class="ctx-body"><div class="ctx-editor">';
    if (sel) {
      const tags = Array.from(noteTags(sel).values());
      const sceneSel = noteScene(sel);
      const withBoxes = (sel.anotaciones || []).length || (sceneSel && App.game.sceneNotes(sceneSel.numero).length);
      h += '<form id="context-form" data-id="' + esc(sel.id) + '"' + (sceneSel ? ' data-scene="' + sceneSel.numero + '"' : "") + ">" + (sceneSel ? renderSceneHeader(sceneSel) : "") +
        "<label>" + T("app.title") + '<input name="titulo" value="' + esc(sel.titulo) + '" placeholder="' + T("app.e_g_starting_situation") + '"></label>' +
        (sceneSel ? "<label>" + T("app.premise") + ' <small class="muted">' + T("app.what_was_expected_when_the_scene_began") + '</small><textarea name="premisa" rows="3" placeholder="' + T("app.what_you_expected_or_what_this_scene") + '">' + esc(sceneSel.expectativa || "") + "</textarea></label>" : "") +
        // The note of a scene has no Text (it is written with «> text», which adds boxes). The one it had before (the
        // summary made when closing it) stays saved in the game, but it is neither shown nor used.
        (!sceneSel ? "<label>" + T("app.text") + '<textarea name="texto" rows="' + (withBoxes ? 6 : 14) + '" placeholder="' + T("app.write_freely_use_npc_place_thread_and") + '">' + esc(sel.texto) + "</textarea></label>" : "") +
        // It only changes what is sent to the AI: turned off, it is not shown.
        (aiOn() ? '<label class="several-op" title="' + T("app.if_you_dont_tick_any_the_first") + '"><input type="checkbox" name="siempre"' + (sel.siempre ? " checked" : "") +
          "><span>" + T("app.always_present") + ' <small class="muted">' + T("app.sent_whole_to_the_ai_with_every") + "</small></span></label>" : "") +
        renderContextBoxes(sel, sceneSel) +
        '<div class="row"><button class="primary">' + T("app.save") + "</button>" +
        (sceneSel ? ' <small class="muted">' + T("app.the_note_of_a_scene_is_deleted") + "</small>" : st.deleting === sel.id
          ? " <b>" + T("app.delete_this_note") + '</b> <button type="button" class="danger" data-ctx-delete-ok="' + esc(sel.id) + '">' + T("app.yes_delete") + '</button> <button type="button" data-ctx-delete-no>' + T("app.cancel") + "</button>"
          : ' <button type="button" data-ctx-delete="' + esc(sel.id) + '">' + T("app.delete") + "</button>") +
        (st.msg ? ' <span class="learned">' + esc(st.msg) + "</span>" : "") + "</div></form>" + contextMarks(sel, st) +
        '<p class="ctx-tags"><small class="muted">' + T("app.tags_read_when_you_save") + "</small> " +
        (tags.length ? tags.map((m) => m.exists
          ? '<a href="#" class="mention tag" data-see-tag="' + esc(m.lista) + '" data-id="' + esc(m.exists.id) + '" title="' + T("app.open_the_sheet") + '">' + esc(m.marca + m.nombre) + "</a>"
          : '<span class="mention not-noted">' + esc(m.marca + m.nombre) + '</span> <button type="button" data-ctx-note="' + esc(m.lista) + '" data-name="' + esc(m.nombre) + '" title="' + T("app.add_it_to_the_list") + '">' + T("app.write_down_2") + "</button>").join(" · ")
          : "<small class=\"muted\">" + T("app.none") + "</small>") + "</p>";
    } else {
      h += '<p class="empty">' + T("app.create_a_note_with_new_note_for") + "</p>";
    }
    st.msg = "";
    const selId = st.sel;
    openSidePanel("contexto:" + (selId || ""), sel ? T("app.context_2", { noteName: noteName(sel) }) : T("app.context"), h + "</div></div></div>", () => contextDialog({ sel: selId }), () => {
      const t = $("#context-form input[name=titulo]");
      if (t && st.focusOn) { t.focus(); st.focusOn = false; }
    });
  }

  // «In the journal» of a Context note: what was added to it from the text window («>> Title: text»,
  // «> Title: text»), one editable box each time, from the oldest to the newest (read from top to bottom). If it is the note of a scene (`scene`),
  // also its «> text» notes (they are journal entries: they are corrected here, and deleted from the journal). It is saved with «Save».
  function renderContextBoxes(note, scene) {
    const pos = new Map(App.game.datos.diario.map((e, i) => [e.id, i]));
    const items = (note.anotaciones || []).map((a) => ({ html: journalBox(a, "actx-", "data-remove-ctx-added", T("app.added_to_this_note")), orden: pos.has(a.diario) ? pos.get(a.diario) : Infinity }));
    if (scene) {
      const sceneNumberNotice = T("app.this_is_a_journal_note_when_you");
      for (const e of App.game.sceneNotes(scene.numero)) {
        items.push({ orden: pos.get(e.id), html: '<div class="scene-note"><textarea name="nesc-' + esc(e.id) + '" rows="3" aria-label="' + T("app.scene_note") + '" data-notice="' + esc(sceneNumberNotice) + '">' + esc(e.texto) + "</textarea>" +
          '<small class="scene-note-foot">' + T("app.scene_note_gt_text", { journalLink: journalLink(e.id, e.escena) }) + "</small></div>" });
      }
      // What was added to a sheet during the scene (e.g. «Note about Dorvan») and the lines of the Log (e.g. of a place): it is the
      // same note as on the sheet (it is corrected in both places). Without ×: it is deleted from the sheet.
      for (const { lista: list, el, a, registro: log } of App.game.sceneAnnotations(scene.numero)) {
        const name = visibleName(list, el), what = log ? T("app.log_of") + " " : T("app.of_2", { of: textOf(a.de) }) + " ";
        items.push({ orden: pos.has(a.diario) ? pos.get(a.diario) : Infinity, html: '<div class="scene-note"><textarea name="' + (log ? "freg-" : "fanot-") + esc(a.id) + '" data-list="' + esc(list) + '" data-el="' + esc(el.id) +
          '" rows="3" aria-label="' + esc(what + name) + '" data-notice="' + esc(T("app.it_is_also_on_the_sheet_of", { name: name })) + '">' + esc(a.texto) + "</textarea>" +
          '<small class="scene-note-foot">' + T("app.on_its_sheet", { x: esc(what + name), messageTables: messageTables(a.diario), journalLink: journalLink(a.diario, a.escena) }) + "</small></div>" });
      }
      // The rolls that appear in «In the journal» of a sheet whose list asks for it (`diario_en_escena`, e.g. the exchanges
      // of a conflict). They are corrected as on the sheet: the journal does not change and the sheet keeps the corrected text
      // (from there it appears as what was added, above).
      for (const { lista: list, el, m } of N.hints.journalInScene(App.game, App.content, scene.numero, withEffectiveFields)) {
        const name = visibleName(list, el), what = T("app.roll_on", { name: name });
        items.push({ orden: pos.get(m.id), html: '<div class="scene-note"><textarea name="ecopia-' + esc(m.id) + '" data-list="' + esc(list) + '" data-el="' + esc(el.id) +
          '" rows="3" aria-label="' + esc(what) + '" data-notice="' + esc(T("app.it_is_also_on_the_sheet_of_2", { name: name })) + '">' +
          esc([m.texto, m.respuesta].filter(Boolean).join(" → ")) + "</textarea>" +
          '<small class="scene-note-foot">' + T("app.on_its_sheet_2", { what: esc(what), messageTables: messageTables(m.id), journalLink: journalLink(m.id, m.escena) }) + "</small></div>" });
      }
    }
    if (!items.length) return "";
    items.sort((x, y) => x.orden - y.orden);
    return '<h3 class="added-title">' + T("app.in_the_journal") + "</h3>" +
      '<ul class="log in-journal">' + items.map((x) => '<li class="with-box">' + x.html + "</li>").join("") + "</ul>";
  }

  // If the note is that of a scene, that scene (otherwise, null).
  // Where a text written down on a sheet came from: `de` is "tirada" or is missing (a note).
  const textOf = (de) => (de === "tirada" ? T("app.roll_2") : de || T("app.note_4"));

  function noteScene(n) {
    if (!n || !n.escena || App.game.sceneNote(n.escena) !== n) return null;
    return App.game.datos.escenas.find((s) => s.numero === n.escena) || null;
  }

  function premiseOf(n) {
    const s = noteScene(n), t = s ? String(s.expectativa || "").replace(/\s+/g, " ").trim() : "";
    return t.length > 90 ? t.slice(0, 89) + "…" : t;
  }

  // Next to the name of a note: «scene 2 · open» if it is the note of a scene (only «open» if it is already called
  // «Scene 2»); «scene 2» if it only belongs to that scene.
  function sceneLabel(n, shortOne) {
    if (!n.escena) return "";
    const s = noteScene(n), state = s ? (s.abierta ? T("app.open") : T("app.closed")) : "";
    const alreadySays = N.language.everyone("app.scene", { scene: n.escena }).some((t) => U.normalizeText(n.titulo || "") === U.normalizeText(t));
    return ' <small class="muted">' + (alreadySays && state ? state : (shortOne ? T("app.sc", { scene: esc(n.escena) }) : T("app.scene_3", { scene: esc(n.escena) })) + (state ? " · " + state : "")) + "</small>";
  }

  // Above the note of a scene: how it started, whether it is open, when, and «↩ see in the journal» to its start.
  function renderSceneHeader(s) {
    const date = (iso) => { try { return new Date(iso).toLocaleString(N.language.region(), { dateStyle: "short", timeStyle: "short" }); } catch (_) { return ""; } };
    const opening = App.game.datos.diario.find((x) => x.tipo === "escena" && x.escena === s.numero);
    return '<p class="ctx-scene"><small class="muted">' + T("app.scene_2", { number: esc(s.numero) }) + (s.tipo ? " · " + esc(s.tipo) : "") + " · " + (s.abierta ? T("app.open") : T("app.closed")) +
      (s.inicio ? " · " + T("app.began", { date: esc(date(s.inicio)) }) : "") + (s.fin ? " · " + T("app.ended", { date: esc(date(s.fin)) }) : "") + "</small>" +
      (opening ? " " + journalLink(opening.id, s.numero, T("app.see_in_the_journal")) : "") + "</p>";
  }

  // Corrects a journal note («> text») with what is written in its box (in Context or on a sheet). Empty or without
  // changes, it does nothing (to delete it, from the journal). Returns whether it changed.
  function correctJournalNote(n, field) {
    const p = App.game, text = field ? field.value.trim() : "";
    if (!n || n.tipo !== "nota" || !text || text === n.texto) return false;
    for (const m of N.interpreter.mentions(text, App.content, p)) p.mention(m.lista, m.nombre);
    p.editNote(n.id, text, N.interpreter.suggestions(text, App.content, p).concat(marksSuggestion(text)));
    return true;
  }

  // An editable box with something added from the journal (to a sheet or to a Context note): the text, the scene,
  // «↩ see in the journal» and a × to delete it. `prefix`: start of the box's name (it is read when saving);
  // `take`: the attribute of the × button; `mark`: what it is, at the foot (e.g. «added to the sheet»); `notice`: the notice that appears when
  // the text changes, if the note is also somewhere else; `meaning`: the interpretation of the roll it came from,
  // if it has to be shown (below the box, only for reading).
  function journalBox(a, prefix, take, mark, notice, meaning) {
    return '<div class="scene-note"><textarea name="' + prefix + esc(a.id) + '" rows="3" aria-label="' + T("app.note_3", { mark: esc(mark) }) + '"' + (notice ? ' data-notice="' + esc(notice) + '"' : "") + ">" + esc(a.texto) + "</textarea>" + meaningHtml(meaning) +
      '<small class="scene-note-foot">' + (a.escena ? T("app.scene", { scene: esc(a.escena) }) + " · " : "") + esc(mark) + " · " + messageTables(a.diario) + journalLink(a.diario, a.escena) +
      ' <button type="button" class="delete" ' + take + '="' + esc(a.id) + '" title="' + T("app.delete_this_note_the_journal_message") + '">×</button></small></div>';
  }

  // «In the journal» of a sheet: everything in the journal that has to do with the item, from the oldest to the newest (as
  // in Context: read from top to bottom). The oldest ones stay folded above, in «See N earlier ones».
  // What was added to it on purpose («@NPC: text», «Write down in…?», an event) is an editable box (it goes inside the
  // sheet's form: it is saved with «Save»); the other messages that name it, the same kind of box but without ×
  // (the notes are corrected there; the rolls and the rest, read-only).
  // The interpretation of a roll is seen below its box, outside it: so, when the box is corrected, it is not copied to the
  // sheet. It lives only in the journal entry, and it is changed there.
  function renderInJournal(list, el) {
    const p = App.game, journal = p.datos.diario;
    const pos = new Map(journal.map((e, i) => [e.id, i])), byId = new Map(journal.map((e) => [e.id, e]));
    const appearances = N.hints.appearances(p, App.content, list, el.id);
    const items = [], seenSoFar = new Set();
    // A box that came from a roll also shows its interpretation if that names the item (or if the box is the corrected
    // roll). Only once, even if several boxes came from that roll.
    const inMeaning = new Set(appearances.filter((m) => m.inMeaning).map((m) => m.id));
    for (const a of el.anotaciones || []) {
      const e = byId.get(a.diario);
      const meaning = e && !e.descartada && !seenSoFar.has(e.id) && (a.de === "tirada" || inMeaning.has(e.id)) ? e.significado : "";
      items.push({ box: a, significado: meaning, orden: e ? pos.get(e.id) : Infinity });
      if (a.diario) seenSoFar.add(a.diario);
    }
    // What was added before the boxes existed and could not be separated from the notes (e.g. because it was edited).
    for (const e of journal) {
      if (e.notaDe && e.notaDe.lista === list && e.notaDe.id === el.id && !e.descartada && !seenSoFar.has(e.id)) { items.push({ viejo: e, orden: pos.get(e.id) }); seenSoFar.add(e.id); }
    }
    // A message that proposes «Write down in…?» this item (e.g. an event that affects the thread) does not appear just for naming it:
    // it comes in only when it is written down (as an added box). If it is discarded with ×, neither. If the interpretation names it, it does
    // appear: the player wrote that.
    // A note that moved this tracker («Move !Thread with this note?») is already in the progress note: it is not repeated.
    const proposes = (id) => { const e = journal[pos.get(id)]; return !!(e && (e.sugerencias || []).some((s) => s.lista === list && s.id === el.id && (s.tipo === "nota-en" || (s.tipo === "mover" && s.estado === "anotada")))); };
    for (const m of appearances) if (!seenSoFar.has(m.id) && (m.inMeaning || !proposes(m.id))) items.push({ m, orden: pos.get(m.id) });
    // What was added to someone else's sheet (e.g. a note about Dorvan that says «@Ilvar») or to its Log: it is not in the journal.
    for (const o of N.hints.annotationsNaming(p, App.content, list, el.id)) items.push({ otra: o, orden: pos.has(o.a.diario) ? pos.get(o.a.diario) : Infinity });
    if (!items.length) return "";
    items.sort((x, y) => x.orden - y.orden);
    // Everything looks like the box of what was added: the whole text and, at the foot, the scene, what it is and «↩ see in the journal».
    // The player's notes that name it are corrected here (the journal message changes, like the scene notes in
    // Context); the rest (rolls, notices, Context, what was added before the boxes) is read-only. Without ×:
    // they appear because the message names it.
    const footer = (scene, mark, id) => '<small class="scene-note-foot">' + (scene ? T("app.scene", { scene: esc(scene) }) + " · " : "") + esc(mark) + " · " + messageTables(id) + journalLink(id, scene) + "</small>";
    // What is not a note by the player (a roll, a start, Context) is also corrected here, but the journal
    // does not change: on saving, the sheet keeps a corrected copy (an «added» box, with its ×; see «copia-»).
    const copyNotice = T("app.the_journal_doesnt_change_when_you");
    const reading = (text, scene, mark, id, meaning) => '<div class="scene-note"><textarea name="copia-' + esc(id) + '" data-scene="' + esc(scene || "") + '" data-from="' + esc(mark) +
      '" rows="3" aria-label="' + esc(mark) + '" data-notice="' + esc(copyNotice) + '">' + esc(text) + "</textarea>" + meaningHtml(meaning) + footer(scene, mark, id) + "</div>";
    const typeText = (m) => (m.tipo === "nota" ? T("app.note_that_names_it") : m.tipo === "jugada" ? T("app.roll_2") : m.tipo === "escena" ? T("app.beginning") : T("app.context_3", { title: m.titulo }));
    // The notice of the boxes that are also somewhere else (it appears when the text changes).
    const inScene = (n) => (n && p.sceneNote(n) ? T("app.the_note_of_scene_context", { n }) : "");
    const annotNotice = (a) => (inScene(a.escena) ? T("app.it_is_also_in_when_you_save", { inScene: inScene(a.escena) }) : "");
    const noteNotice = (e) => (e.deEscena && inScene(e.escena) ? T("app.it_is_also_in_the_journal_and", { inScene: inScene(e.escena) }) : T("app.this_is_a_journal_note_when_you_2"));
    const li = (x) => {
      if (x.box) return '<li class="with-box">' + journalBox(x.box, "anot-", "data-remove-added", x.box.de ? T("app.text_corrected_on_the_sheet", { of: textOf(x.box.de) }) : T("app.added_to_the_sheet"), annotNotice(x.box), x.significado) + "</li>";
      if (x.viejo) return '<li class="with-box">' + reading(x.viejo.agregado, x.viejo.escena, T("app.added_note"), x.viejo.id) + "</li>";
      if (x.otra) {
        // It is the same note as on the other sheet (and in its scene's note): it is corrected here and changes everywhere.
        const { lista: lo, el: eo, a, registro: log } = x.otra, name = visibleName(lo, eo), what = (log ? T("app.log_of") + " " : T("app.note_of") + " ") + name;
        const notice = T("app.it_is_also_on_the_sheet_of_3", { name: name, x: (inScene(a.escena) ? " " + T("app.and_in", { inScene: inScene(a.escena) }) : "") });
        return '<li class="with-box"><div class="scene-note"><textarea name="' + (log ? "freg-" : "fanot-") + esc(a.id) + '" data-list="' + esc(lo) + '" data-el="' + esc(eo.id) +
          '" rows="3" aria-label="' + esc(what) + '" data-notice="' + esc(notice) + '">' + esc(a.texto) + "</textarea>" + footer(a.escena, T("app.on_its_sheet_3", { what: what }), a.diario) + "</div></li>";
      }
      const m = x.m, e = byId.get(m.id);
      if (m.tipo === "nota" && e && e.tipo === "nota" && !e.aviso) {
        return '<li class="with-box"><div class="scene-note"><textarea name="ndia-' + esc(m.id) + '" rows="3" aria-label="' + T("app.journal_note_that_names_it") + '" data-notice="' + esc(noteNotice(e)) + '">' + esc(e.texto) + "</textarea>" +
          footer(m.escena, typeText(m), m.id) + "</div></li>";
      }
      return '<li class="with-box">' + reading(m.tipo === "jugada" ? [m.texto, m.respuesta].filter(Boolean).join(" → ") : m.texto, m.escena, typeText(m), m.id, m.significado) + "</li>";
    };
    // Two groups: «About…» is what was added to the sheet and what names it with its symbol («@Ilvar», «#Valdura»: the player
    // marked it because it talks about it); «Named in» is what only says the name, folded (it is usually filler for this sheet).
    const mark = (t) => N.hints.marksIt(p, App.content, t, list, el.id);
    const isOver = (x) => {
      if (x.viejo) return true;
      if (x.box) return !x.box.de || mark(x.box.texto) || mark(x.significado);   // a corrected copy of a roll follows the rule of its text
      if (x.otra) return mark(x.otra.a.texto);
      return mark(x.m.tipo === "jugada" ? [x.m.texto, x.m.respuesta, x.m.significado].filter(Boolean).join(" → ") : [x.m.titulo, x.m.texto].filter(Boolean).join(" "));
    };
    const over = items.filter(isOver), naming = items.filter((x) => !isOver(x));
    const VISIBLE = 8;
    const cut = Math.max(0, over.length - VISIBLE);
    const rest = over.slice(0, cut), otherBoxes = rest.filter((x) => x.box).length;
    return '<h3 class="added-title">' + T("app.about", { visibleName: esc(visibleName(list, el)) }) + "</h3>" +
      (over.length ? "" : '<p class="added-empty muted"><small>' + T("app.nothing_yet_this_is_where_whatever") + "</small></p>") +
      (rest.length ? "<details><summary>" + T("app.see_earlier_one", { nRest: rest.length }) + (otherBoxes ? " (" + otherBoxes + (otherBoxes === 1 ? " " + T("app.added_note") : " " + T("app.added_notes")) + ")" : "") +
        '</summary><ul class="log in-journal">' + rest.map(li).join("") + "</ul></details>" : "") +
      (over.length ? '<ul class="log in-journal">' + over.slice(cut).map(li).join("") + "</ul>" : "") +
      (naming.length ? '<details class="named-in"><summary title="' + T("app.messages_that_say_the_name_without_its") + '">' + T("app.named_by", { nNaming: naming.length }) + "</summary>" +
        '<ul class="log in-journal">' + naming.map(li).join("") + "</ul></details>" : "");
  }

  // The context notes that name an item of a list (for its sheet).
  function renderNamingNotes(list, el) {
    const noteList = App.game.contextNotes().filter((n) => Array.from(noteTags(n).values()).some((m) => m.lista === list && m.exists && m.exists.id === el.id));
    if (!noteList.length) return "";
    return "<h3>" + T("app.in_context") + '</h3><ul class="ctx-named">' + noteList.map((n) => '<li><button type="button" class="link" data-ctx-open="' + esc(n.id) + '">' + esc(noteName(n)) + "</button></li>").join("") + "</ul>";
  }

  // The `contexto` step of a procedure: window with a draft to correct and save (or skip).
  function askContext({ titulo: title, texto: text }) {
    return new Promise((resolve) => {
      const d = $("#dialog");
      let isDone = false;
      const end = (r) => { if (isDone) return; isDone = true; d.removeEventListener("close", onClose); App.askCtx = null; resolve(r); };
      const onClose = () => end(null);
      const help = T("app.this_draft_gathers_what_was_written");
      openDialog('<div class="dlg-ctx-ask"><h2>' + T("app.save_in_context") + '</h2><p class="help">' + help + "</p>" +
        '<form id="ctx-ask-form"><label>' + T("app.title") + '<input name="titulo" value="' + esc(title) + '"></label>' +
        "<label>" + T("app.text") + '<textarea name="texto" rows="12">' + esc(text) + '</textarea></label>' +
        '<div class="row"><button class="primary">' + T("app.save_in_context") + '</button> <button type="button" data-ctx-skip>' + T("app.skip") + "</button></div></form></div>",
      () => { const t = $("#ctx-ask-form textarea"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } });
      d.addEventListener("close", onClose);
      App.askCtx = { end: end };
    });
  }

  N.contextView = { renderContextSection, contextDialog, correctJournalNote, renderInJournal, renderNamingNotes, askContext };
})(Narrador);
