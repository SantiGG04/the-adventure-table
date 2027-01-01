// The windows of options, packs and help, and saving each preference as soon as it is changed.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const { savePreferences } = N.appPreferences;
  const { aiOptions, aiOn, prepareNotes, notesOptionsHtml, excludeNotes } = N.aiView;
  const { intentOf } = N.intentTag;
  const { openDialog, canLeaveSidePanel } = N.sidePanel;
  const { aiQuery, repaintJournalStill } = N.journalView;
  const { rebuild } = N.gameSession;

  // A field of «Preferences of this browser» (in Options): it is saved on its own, without touching the rest of the window.
  // If the value is not valid, the earlier one stays and the reason is shown. Returns that reason, or "".
  function savePreferenceField(field) {
    const isCheckbox = field.type === "checkbox", unreadable = !!(field.validity && field.validity.badInput);
    const same = isCheckbox ? field.checked === field.defaultChecked : !unreadable && field.value === field.defaultValue;
    const r = same ? {} : N.preferences.change(App.prefs, field.name, isCheckbox ? field.checked : field.value, unreadable);
    const row = field.closest(".option"), error = r.error || "";
    row.querySelector(".pref-error").textContent = error ? T("app.it_was_not_saved", { error }) : "";
    if (error) field.setAttribute("aria-invalid", "true"); else field.removeAttribute("aria-invalid");
    if (error) row.querySelector(".pref-saved").textContent = "";
    if (same || error) return error;
    App.prefs = r.prefs;
    if (isCheckbox) field.defaultChecked = r.valor; else field.value = field.defaultValue = r.valor;
    if (field.name === "iaActiva") { if (!field.checked) aiQuery.cancelAll(); prepareNotes(); }
    notifyPreference(row, savePreferences());
    repaintJournalStill();   // the open hints are built with the new weights, and the AI button appears or goes away
    return "";
  }

  // «Saved ✓» next to the field, for a moment and only once it was written.
  async function notifyPreference(row, could) {
    await N.storage.ready();
    if (!could || N.storage.error()) {
      row.querySelector(".pref-error").textContent = T("app.could_not_save_in_this_browser_the");
      return;
    }
    const notice = row.querySelector(".pref-saved");
    notice.textContent = T("app.saved");
    clearTimeout(notice.waitTime);
    notice.waitTime = setTimeout(() => { notice.textContent = ""; }, 2000);
  }

  function connectPreferences() {
    const fieldOf = (ev) => (ev.target.matches && ev.target.matches("#preferences-form input[name]") ? ev.target : null);
    // Checkboxes, when they are tapped. The others, on leaving them: their «change» also fires with each tap on the little arrows of a number.
    document.addEventListener("change", (ev) => { const c = fieldOf(ev); if (c && c.type === "checkbox") savePreferenceField(c); });
    document.addEventListener("change", (ev) => { if (ev.target.id === "choose-language") chooseLanguage(ev.target.value); });
    document.addEventListener("change", (ev) => { if (ev.target.dataset && ev.target.dataset.notesFolder !== undefined) excludeNotes(ev.target); });
    document.addEventListener("focusout", (ev) => { const c = fieldOf(ev); if (c && c.type !== "checkbox") savePreferenceField(c); });
    // Closing the window is also leaving the field. What could not be saved is reported here, because the reason is no longer seen.
    $("#dialog").addEventListener("close", () => {
      const fail = Array.from(document.querySelectorAll("#preferences-form input[name]")).map((c) => [c, savePreferenceField(c)]).filter(([, error]) => error);
      if (fail.length) alert(fail.map(([c, error]) => T("app.was_not_saved", { closest: c.closest(".option").querySelector("label").textContent, error })).join("\n\n") + "\n\n" + T("app.the_previous_value_stays"));
    });
  }

  function helpDialog() {
    let h = "<h2>" + T("app.shortcuts_and_conventions") + "</h2><table class=\"table\"><tbody>";
    // With `ins`, tapping the row closes the window and leaves that text in the entry box.
    const row = (a, b, ins = true) => { h += "<tr" + (ins ? ' class="insertable" data-insert="' + esc(typeof ins === "string" ? ins : a) + '" title="' + T("app.tap_to_put_it_in_the_text") + '"' : "") + "><td><code>" + esc(a) + "</code></td><td>" + b + "</td></tr>"; };
    row(T("app.enter_2"), T("app.sends_the_adventure_table_understands"), false);
    row(T("app.shift_enter"), T("app.line_break"), false);
    row(T("app.title_text"), T("app.context_note_nothing_is_rolled_if"));
    row(T("app.title_text_2"), T("app.adds_the_text_at_the_end_of"));
    row(T("app.text_2"), T("app.scene_note_scene_n_text_also_works"));
    if (App.prefs.marcaNota) row(T("app.text_3", { noteMark: App.prefs.marcaNota }), T("app.personal_note_nothing_is_rolled_it"));
    row(T("app.ctrl_enter"), T("app.same_as_the_note_button_saves_the"), false);
    row(T("app.statement_question"), T("app.if_the_message_has_something_before"));
    row(T("app.tablename"), T("app.rolls_on_a_table_or_uses_a"));
    // Conventions declared by the intents of the packs (`convencion: { escribir, descripcion, ejemplo }`), e.g. dice rolls.
    for (const it of N.interpreter.intents(App.content)) {
      if (it.shadow || !it.convencion || !it.convencion.escribir) continue;
      row(it.convencion.escribir, it.convencion.descripcion || "", it.convencion.ejemplo || true);
    }
    // For each list with a mark: naming, adding notes to one that exists and writing down a new one (see `send`).
    for (const [k, def] of Object.entries(App.content.estado.listas)) {
      if (!def.mencion) continue;
      const m = def.mencion, r = esc(def.texto || k), eg = def.ejemplo || T("app.name");
      row(m + eg + "", T("app.names_something_from_inside_a_question", { r, x: esc(m + eg), m: esc(m) }));
      row(T("app.notes_2", { x: m + eg }), T("app.adds_notes_to_something_that_already", { r, x: esc(m + m) }));
      row(T("app.notes_2", { x: m + m + eg }), T("app.writes_down_a_new_one_in_what", { r }));
    }
    h += "</tbody></table>";
    h += "<h3>" + T("app.tool_buttons") + "</h3><p>" + T("app.each_pack_has_its_menu_above_the") + "</p>";
    const shortcuts = N.interpreter.availableShortcuts(App.content);
    const keys = Object.keys(shortcuts);
    if (keys.length) {
      h += "<h3>" + T("app.probability_and_other_axes") + "</h3><p>" + T("app.type_them_as_a_separate_word_anywhere") + "</p><table class=\"table\"><tbody>";
      for (const a of keys) h += "<tr class=\"insertable\" data-insert=\"" + esc(a) + "\" title=\"" + T("app.tap_to_put_it_in_the_text") + "\"><td><code>" + esc(a) + "</code></td><td>" + esc(shortcuts[a].texto) + "</td></tr>";
      h += "</tbody></table>";
    }
    openDialog(h);
  }

  function packsDialog() {
    const activeItems = App.game.datos.paquetes;
    const everyone = Array.from(N.packs.available.values());
    let h = "<h2>" + T("app.content_packs") + "</h2><p>" + T("app.they_are_combined_in_this_order_if") + "</p><ul class=\"packs\">";
    const nameFor = (id) => { const x = N.packs.available.get(id); return x ? x.datos.nombre_corto || x.datos.nombre || id : id; };
    // Dependency notices, in view next to each pack: what it is missing, and which ones it would break if it is turned off.
    const dependenciesNote = (id, on) => {
      if (!on) return "";
      const d = N.packs.available.get(id).datos;
      const missingOnes = (d.requiere || []).filter((q) => !activeItems.includes(q) && !activeItems.some((x) => (N.packs.available.get(x) || { datos: {} }).datos.reemplaza === q));
      const usedBy = activeItems.filter((x) => x !== id && ((N.packs.available.get(x) || { datos: {} }).datos.requiere || []).includes(id));
      let n = "";
      if (missingOnes.length) n += '<div class="pack-dep pack-dep-missing">' + T("app.it_needs_which_is_not_active_it", { missing: missingOnes.map((q) => esc(nameFor(q))).join(", ") }) + "</div>";
      if (usedBy.length) n += '<div class="pack-dep">' + T("app.needed_by_if_you_turn_it_off", { used_by: usedBy.map((q) => esc(nameFor(q))).join(", ") }) + "</div>";
      return n;
    };
    // It is shown in the opposite order to how it is saved: the one that wins (the last of the list) at the top.
    const sorted = activeItems.filter((id) => N.packs.available.has(id)).reverse().concat(
      everyone.filter((r) => !activeItems.includes(r.datos.id)).sort((a, b) => N.packs.ofOtherLanguage(a.datos, App.content.idioma) - N.packs.ofOtherLanguage(b.datos, App.content.idioma)).map((r) => r.datos.id));
    const languageOf = (d) => (N.language.AVAILABLE.find((x) => x.id === N.language.recognize(d.idioma)) || { texto: d.idioma || "" }).texto;
    for (const id of sorted) {
      const r = N.packs.available.get(id), d = r.datos, on = activeItems.includes(id);
      const origin = r.edited ? T("app.from_the_app_modified_by_you") : r.origen === "importado" ? T("app.your_own_imported") : T("app.from_the_app");
      h += '<li><label><input type="checkbox" data-pack="' + esc(id) + '"' + (on ? " checked" : "") + "> <b>" + esc(d.nombre || id) + "</b></label> <small>" + esc(id) + " v" + esc(d.version || "?") + (d.idioma ? " · " + esc(languageOf(d)) : "") + " · " + origin + (d.licencia ? " · " + esc(d.licencia) : "") + "</small>" +
        (on ? ' <button data-up="' + esc(id) + '" title="' + T("app.move_up") + '">↑</button><button data-down="' + esc(id) + '" title="' + T("app.move_down") + '">↓</button>' : "") +
        ' <button data-edit-pack="' + esc(id) + '" title="' + T("app.change_tables_procedures_options_texts") + '">' + T("app.edit") + "</button>" +
        '<button data-export-pack="' + esc(id) + '" title="' + T("app.download_the_pack_as_a_js_file") + '">' + T("app.export") + "</button>" +
        (r.edited ? '<button data-restore-pack="' + esc(id) + '" title="' + T("app.discard_your_version_and_go_back_to") + '">' + T("app.restore_original") + "</button>" : "") +
        (r.origen === "importado" ? ' <button data-delete-pack="' + esc(id) + '">' + T("app.remove") + "</button>" : "") + dependenciesNote(id, on) + "</li>";
    }
    if (!sorted.length) h += '<li class="empty">' + T("app.no_packs_loaded") + "</li>";
    h += '</ul><p><button data-action="importar-paquete">' + T("app.import_pack_json_or_js") + "</button></p>";
    // Create an empty one, or your own copy of any of them (to modify it without touching the original).
    h += "<h3>" + T("app.create_a_pack") + '</h3><form id="new-pack-form"><label>' + T("app.start_from") + '<select name="desde"><option value="">' + T("app.an_empty_pack") + "</option>" +
      everyone.map((x) => '<option value="' + esc(x.datos.id) + '">' + T("app.copy_of", { name: esc(x.datos.nombre || x.datos.id) }) + "</option>").join("") + "</select></label>" +
      "<label>" + T("app.id_lowercase_without_accents_or_spaces") + '<input name="idpaquete" required pattern="[a-z0-9][a-z0-9_\\-]*" placeholder="' + T("app.my_tables_2") + '"></label>' +
      "<label>" + T("app.name") + '<input name="nombre" placeholder="' + T("app.my_tables") + '"></label><button class="primary">' + T("app.create_and_edit") + "</button></form>" +
      "<p><small>" + T("app.in_this_game_a_copy_replaces_the") + "</small></p>";
    const notices = App.content.avisos.concat(N.packs.errors);
    if (notices.length) h += "<h3>" + T("app.warnings") + '</h3><ul class="notice-list">' + notices.map((a) => "<li>" + esc(a) + "</li>").join("") + "</ul>";
    openDialog(h);
  }

  // The editor works with a copy and writes to the browser on saving; then the game's engine is built again.
  function openPackEditor(id) {
    N.editor.open(id, { activeItems: App.game.datos.paquetes.slice(), onSave: () => { rebuild(); packsDialog(); } });
  }

  function optionsDialog() {
    const ops = Object.values(App.content.opciones);
    const values = App.engine.options();
    let h = "<h2>" + T("app.game_options") + "</h2>";
    if (!ops.length) h += '<p class="empty">' + T("app.the_active_packs_have_no_options") + "</p>";
    h += '<form id="options-form">';
    for (const o of ops) {
      const v = values[o.id];
      h += '<div class="option"><label>' + esc(o.texto || o.id) + "</label>";
      if (o.tipo === "si_no") {
        h += '<input type="checkbox" name="' + esc(o.id) + '"' + (v ? " checked" : "") + ">";
      } else if (o.tipo === "procedimiento" || o.tipo === "tabla" || o.tipo === "eleccion") {
        const list = o.tipo === "procedimiento" ? Object.values(App.content.procedimientos).map((p) => ({ id: p.id, texto: p.nombre || p.id }))
          : o.tipo === "tabla" ? Object.values(App.content.tablas).map((t) => ({ id: t.id, texto: t.nombre }))
          : (o.valores || []).map((x) => (U.isObject(x) ? x : { id: x, texto: x }));
        h += '<select name="' + esc(o.id) + '">' + list.map((x) => '<option value="' + esc(x.id) + '"' + (String(x.id) === String(v) ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") + "</select>";
      } else if (o.tipo === "pesos") {
        // A number for each entry of the table (e.g. how much each Theme weighs).
        h += '<span class="weights">' + weightEntries(o).map((e) => {
          const weight = U.isObject(v) && v[e.id] !== undefined ? v[e.id] : e.peso;
          return "<label>" + esc(e.texto) + ' <input type="number" min="0" step="1" name="' + esc(o.id + "." + e.id) + '" value="' + esc(weight) + '"></label>';
        }).join("") + "</span>";
      } else {
        h += '<input name="' + esc(o.id) + '" type="' + (o.tipo === "numero" ? "number" : "text") + '" value="' + esc(v) + '">';
      }
      if (o.nota) h += "<small>" + esc(o.nota) + "</small>";
      h += "</div>";
    }
    if (ops.length) h += '<button class="primary">' + T("app.save") + '</button> <button type="button" data-reset>' + T("app.back_to_the_packs_values") + "</button>";
    h += "</form>";

    h += "<h2>" + T("app.preferences_for_this_browser") + "</h2><p><small>" + T("app.they_are_saved_as_you_change_them") + '</small></p><form id="preferences-form">' +
      languageHtml() +
      preferenceRow(T("app.confirm_the_interpretation_before"), '<input type="checkbox" name="confirmar"' + (App.prefs.confirmar ? " checked" : "") + ">") +
      preferenceRow(T("app.note_mark_at_the_beginning_of_the"), '<input name="marcaNota" maxlength="3" size="4" value="' + esc(App.prefs.marcaNota) + '">') +
      aiOptionsHtml() +
      "<h3>" + T("app.hints_for_interpreting_what_weighs") + "</h3><p><small>" + T("app.each_fact_scores_points_from_these") + "</small></p>" +
      Object.keys(N.hints.WEIGHTS).map((k) => preferenceRow(N.hints.WEIGHT_TEXTS[k], '<input type="number" min="0" step="' + (k === "decaimiento" ? "0.05" : "1") + '" name="pp-' + k + '" placeholder="' + N.hints.WEIGHTS[k] + '" value="' + esc(((App.prefs.pistas || {})[k] === undefined) ? "" : App.prefs.pistas[k]) + '">')).join("") + "</form>";

    const examples = N.learning.data().ejemplos;
    h += "<h2>" + T("app.learned_corrections", { nExamples: examples.length }) + "</h2><p><small>" + T("app.when_you_correct_which_type_of") + "</small></p>";
    if (examples.length) {
      h += '<ul class="packs">' + examples.slice().reverse().slice(0, 50).map((e) => {
        const it = intentOf(e.corregida.intencion);
        const table = Object.values(e.corregida.parametros || {}).map((v) => { const t = App.content.tablas[v]; return t ? t.nombre : v; }).join(", ");
        return "<li><span>" + N.language.quotes(esc(e.texto)) + " → <b>" + esc(it ? it.texto : e.corregida.intencion) + "</b>" + (table ? " · " + esc(table) : "") + '</span><button data-forget="' + esc(e.clave) + '" title="' + T("app.forget") + '">×</button></li>';
      }).join("") + "</ul>";
      h += '<p><button data-action="exportar-aprendizaje">' + T("app.export_json") + '</button> <button data-action="olvidar-todo">' + T("app.forget_all") + "</button></p>";
    }
    openDialog(h);
    if (aiOn()) prepareNotes();
  }

  // A line of the preferences, with room for «Saved ✓» and for the reason if the value is not valid.
  function preferenceRow(text, field) {
    return '<div class="option"><label>' + esc(text) + '</label><span class="pref-field">' + field + '<span class="pref-saved" role="status"></span></span><small class="pref-error" role="alert"></small></div>';
  }

  // The language of the app. The label goes in both, so it can be found even if it was left in one that is not understood.
  function languageHtml() {
    const caption = Array.from(new Set(N.language.everyone("app.app_language"))).join(" · ");
    return '<div class="option"><label for="choose-language">' + esc(caption) + '</label><select id="choose-language">' +
      N.language.AVAILABLE.map((x) => '<option value="' + x.id + '"' + (x.id === N.language.current ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") +
      "</select><small>" + T("app.changes_the_texts_of_the_app_which") + "</small></div>";
  }

  // The texts are read when the page opens: to change them all it has to be reloaded, once what was pending is written.
  async function chooseLanguage(id) {
    if (!canLeaveSidePanel()) { $("#choose-language").value = N.language.current; return; }
    if (!N.language.save(id)) { alert(T("app.could_not_save_the_language_in_this")); return; }
    await N.storage.ready();
    location.reload();
  }

  // The AI options, with the guide to prepare LM Studio. Without js/interpretation.js there is nothing to choose.
  function aiOptionsHtml() {
    if (!N.query.hasAny()) return "";
    const o = aiOptions(), D = N.query.DEFAULTS;
    return "<h3>" + T("app.interpret_with_ai") + "</h3><p><small>" + T("app.adds_a_button_to_the_interpretation") +
      "</small></p>" +
      preferenceRow(T("app.interpret_with_ai_experimental"), '<input type="checkbox" name="iaActiva"' + (o.activa ? " checked" : "") + ">") +
      preferenceRow(T("app.address"), '<input name="iaDireccion" size="26" spellcheck="false" placeholder="' + esc(D.direccion) + '" value="' + esc(o.direccion) + '">') +
      preferenceRow(T("app.model"), '<input name="iaModelo" size="26" spellcheck="false" placeholder="' + esc(D.modelo) + '" value="' + esc(o.modelo) + '">') +
      '<details class="help-guide"><summary>' + T("app.how_to_set_up_lm_studio") + "</summary><ol>" +
      "<li>" + T("app.load_the_model_in_lm_studio_download") + "</li>" +
      "<li>" + T("app.turn_on_the_server_in_the_developer") + "</li>" +
      "<li>" + T("app.turn_on_cors_enable_cors_in_the") + "</li>" +
      "<li>" + T("app.when_you_finish_turn_cors_off_and") + "</li>" +
      "</ol><p>" + T("app.the_first_answer_may_take_longer_if") + '</p></details><div id="notes-options" class="notes-options">' + notesOptionsHtml() + "</div>";
  }

  // Entries of the table weighed by an option of type `pesos`.
  function weightEntries(o) {
    const t = App.content.tablas[o.tabla];
    return t && t.entradas ? t.entradas : [];
  }

  N.optionsView = { connectPreferences, helpDialog, packsDialog, openPackEditor, optionsDialog, weightEntries };
})(Narrador);
