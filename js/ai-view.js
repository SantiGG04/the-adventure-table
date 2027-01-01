// What the interpretation with AI needs on screen: its options, «See what is sent» and the folder of Obsidian notes.
// The button and the proposal of each roll are drawn with the journal (js/journal-view.js).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;

  // ---- Interpret with AI (optional; see js/query.js) ----
  // Only if js/interpretation.js is there and the player turned it on in Options.
  const aiOptions = () => Object.assign({}, N.query.DEFAULTS, App.prefs.ia);
  const aiOn = () => N.query.hasAny() && !!aiOptions().activa;

  // What is sent to the AI for that entry: the same for the request and for «See what is sent». The game's part is taken at once;
  // that of the player's notes has to be waited for.
  const aiRequest = (e) => N.query.request(App.game, App.content, e, App.prefs.pistas);
  async function addNotes(game, request) {
    const d = request.data, notes = await N.vault.find(game, request.sources, [d.contexto, d.pregunta].concat(d.hechos), N.language.textsIn(d.idioma));
    return { data: N.query.withNotes(d, notes.text), notes, notice: notes.reason };
  }

  // «See what is sent», folded: it is built only when opened and it is updated with each change of the game.
  function renderAiSend(id) {
    if (!aiOn()) return "";
    const isOpen = App.aiSend === id;
    return '<details class="ai-request" data-ai-request="' + esc(id) + '"' + (isOpen ? " open" : "") + "><summary>" + T("app.see_what_is_sent") + "</summary><div></div></details>";
  }
  // `notes`: what was found in the player's notes; undefined while it is being looked for, and null if there is no folder.
  function aiSendHtml(d, notes) {
    const value = (v) => (v === undefined ? "<i>" + T("app.not_sent") + "</i>" : !v.length ? "<i>" + T("app.empty") + "</i>" : Array.isArray(v) ? "<ul>" + v.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : esc(v));
    // Those that were found and did not fit, in one line. `more`: others that were not even read.
    const left = notes && !notes.reason ? notes.left.map((x) => N.language.quotes(esc(x.title))).concat(notes.more ? T("app.x_more_notes", { x: notes.more }) : []) : [];
    const fromNotes = () => (!notes ? "<i>" + T("app.looking_in_your_notes") + "</i>" : notes.reason ? "<i>" + T("app.your_notes_were_not_used", { reason: notesReason(notes.reason) }) + "</i>"
      : !notes.used.length ? "<i>" + T("app.no_note_is_named_here") + "</i>"
      : "<ul>" + notes.used.map((x) => "<li>" + esc(x.title) + " <small>" + esc(x.path) + "</small></li>").join("") + "</ul><small>" + T("app.they_are_at_the_end_of_the_context") + "</small>") + (left.length ? "<br><small>" + T("app.notes_without_room", { names: left.join(", ") }) + "</small>" : "");
    return "<dl>" + [[T("app.type_2"), d.tipo], [T("app.game_language"), d.idioma], [T("app.context"), d.contexto]].concat(notes === null ? [] : [[T("app.obsidian_notes"), null]], [[T("app.facts"), d.hechos], [T("app.question"), d.pregunta], [T("app.words"), d.palabras]])
      .map(([name, v]) => "<dt>" + name + "</dt><dd>" + (v === null ? fromNotes() : value(v)) + "</dd>").join("") + "</dl>";
  }
  let aiSendTurn = 0;
  async function refreshAiSend() {
    const node = document.querySelector(".ai-request[open]"), e = node && App.game.journalEntry(node.dataset.aiRequest);
    if (!e) return;
    const turn = ++aiSendTurn, place = node.lastElementChild, game = App.game.datos.id, request = aiRequest(e), withFolder = !!notesStatus();
    // While the notes are being looked for, what was there stays; the first time, everything else is already seen.
    if (!withFolder || !place.firstChild) place.innerHTML = aiSendHtml(request.data, withFolder ? undefined : null);
    if (!withFolder) return;
    const full = await addNotes(game, request);
    if (turn === aiSendTurn && node.isConnected) place.innerHTML = aiSendHtml(full.data, full.notes);
  }
  document.addEventListener("toggle", (ev) => {
    const t = ev.target;
    if (!t.classList || !t.classList.contains("ai-request") || !t.isConnected) return;
    App.aiSend = t.open ? t.dataset.aiRequest : null;
    if (t.open) refreshAiSend();
  }, true);

  // ---- The player's Obsidian notes (optional; see js/vault.js) ----
  // Only with the AI turned on. `App.notes` is what was last known of the folder of a game, so as to draw without waiting:
  // { game, status, unsaved } (`unsaved`: the browser will not remember it).
  const notesStatus = () => (aiOn() && App.notes && App.notes.game === App.game.datos.id ? App.notes.status : null);

  const notesReason = (reason) => ({
    permission: T("app.notes_the_browser_asks_for_permission_again"), missing: T("app.notes_the_folder_was_not_found"),
    excluded: T("app.notes_an_excluded_folder_is_gone"), reading: T("app.notes_they_were_still_being_read"),
  })[reason] || T("app.notes_they_could_not_be_read");

  async function refreshNotes(unsaved) {
    const game = App.game.datos.id, before = App.notes && App.notes.game === game ? App.notes : {};
    let status = null;
    if (aiOn()) try { status = await N.vault.status(game); } catch (e) { console.warn("No se pudo ver la carpeta de notas:", e); }
    if (App.game.datos.id !== game) return;
    App.notes = { game, status, unsaved: unsaved === undefined ? !!before.unsaved : unsaved };
    drawNotes();
  }
  // On opening a game, its «Interpretation» box or Options: the folder is read ahead of time, so that the request does not wait.
  async function prepareNotes() {
    const game = App.game.datos.id;
    await refreshNotes();
    refreshAiSend();
    if (notesStatus() && App.game.datos.id === game) await N.vault.prepare(game);
  }
  N.vault.onProgress = (game) => { if (App.game && App.game.datos.id === game) drawNotesOptions(); };

  function drawNotes() {
    const line = document.querySelector("[data-notes-line]");
    if (line) line.innerHTML = notesLineHtml();
    drawNotesOptions();
  }

  // In the «Interpretation» box: only if the permission has to be given again.
  const renderNotesLine = () => (aiOn() ? '<div class="notes-line" data-notes-line>' + notesLineHtml() + "</div>" : "");
  function notesLineHtml() {
    const s = notesStatus();
    return !s || s.permission === "granted" ? "" : "<span>" + T("app.your_notes_will_not_be_used", { name: esc(s.name) }) + '</span> <button type="button" class="primary" data-notes="reconnect">' + T("app.reconnect_the_notes") + "</button>";
  }

  // In Options, below those of the AI: the folder of the open game and what is left out of it.
  function notesOptionsHtml() {
    if (!aiOn()) return "";
    const s = notesStatus(), button = (op, text, main) => '<button type="button" data-notes="' + op + '"' + (main ? ' class="primary"' : "") + ">" + text + "</button>";
    let h = "<h3>" + T("app.obsidian_notes_of_this_game", { name: esc(App.game.datos.nombre) }) + "</h3>";
    if (!N.vault.available()) return h + "<p><small>" + T("app.this_browser_does_not_let_folders_be") + "</small></p>";
    h += "<p><small>" + T("app.connect_the_folder_of_your_notes") + "</small></p>";
    if (!s) return h + '<div class="notes-actions">' + button("connect", T("app.connect_a_folder")) + "</div>";
    const others = button("connect", T("app.choose_another")) + button("disconnect", T("app.disconnect"));
    if (s.permission !== "granted") return h + "<p>" + T("app.your_notes_will_not_be_used", { name: esc(s.name) }) + '</p><div class="notes-actions">' + button("reconnect", T("app.reconnect_the_notes"), true) + others + "</div>";
    const p = N.vault.progress(App.game.datos.id), sum = p.summary;
    h += '<p role="status">' + T("app.folder_connected", { name: esc(s.name) }) + " " + (sum ? T("app.notes_to_search", { notes: sum.notes }) +
      (sum.secret ? " " + T("app.secret_notes_left_out", { secret: sum.secret }) : "") + (sum.unread ? " " + T("app.notes_that_could_not_be_read", { unread: sum.unread }) : "") : p.reading && p.total ? T("app.reading_the_notes", { done: p.done, total: p.total }) : T("app.looking_at_the_folder")) + "</p>";
    if (App.notes.unsaved) h += '<p class="notes-warning">' + T("app.this_browser_will_not_remember_the_folder") + "</p>";
    h += '<div class="notes-actions">' + others + "</div>";
    if (!sum) return h;
    // An excluded folder that is not there is still listed: it has to be unticked by the player.
    const inside = (f, x) => f !== x && (f.toLowerCase() + "/").startsWith(x.toLowerCase() + "/"), is = (f, x) => f.toLowerCase() === x.toLowerCase();
    const missing = s.excluded.filter((x) => !sum.folders.some((f) => is(f, x)));
    if (missing.length) h += '<p class="notes-warning">' + T("app.excluded_folders_that_are_gone", { folders: missing.map((x) => N.language.quotes(esc(x))).join(", ") }) + "</p>";
    if (sum.folders.length || missing.length) {
      h += '<details class="help-guide notes-folders"' + (s.excluded.length ? " open" : "") + "><summary>" + T("app.folders_that_are_not_used", { x: s.excluded.length }) + "</summary><div>" + missing.concat(sum.folders).map((f) => {
        const above = s.excluded.some((x) => inside(f, x)), on = above || s.excluded.some((x) => is(f, x)), parts = f.split("/");
        return '<label title="' + esc(f) + '" style="--depth: ' + (missing.includes(f) ? 0 : Math.min(parts.length - 1, 4)) + '"><input type="checkbox" data-notes-folder="' + esc(f) + '"' + (on ? " checked" : "") + (above ? " disabled" : "") + "><span>" + esc(missing.includes(f) ? f : parts[parts.length - 1]) + "</span></label>";
      }).join("") + "</div></details>";
    }
    return h + "<p><small>" + T("app.a_note_with_the_tag_secret") + "</small></p>";
  }
  // Only this part of the window is drawn again: the list stays open, in its place and with the box that was being used.
  function drawNotesOptions() {
    const node = $("#notes-options");
    if (!node) return;
    const list = () => node.querySelector(".notes-folders"), before = list(), body = before && before.lastElementChild;
    const kept = before && { open: before.open, top: body.scrollTop }, focused = node.contains(document.activeElement) ? document.activeElement.dataset : null;
    node.innerHTML = notesOptionsHtml();
    if (kept && list()) { list().open = kept.open; list().lastElementChild.scrollTop = kept.top; }
    const again = focused && Array.from(node.querySelectorAll("[data-notes], [data-notes-folder]")).find((x) => x.dataset.notes === focused.notes && x.dataset.notesFolder === focused.notesFolder);
    if (again) again.focus({ preventScroll: true });
  }

  async function notesAction(op) {
    const game = App.game.datos.id;
    try {
      if (op === "connect") await refreshNotes(!(await N.vault.connect(game)));
      else if (op === "reconnect") { if (!(await N.vault.reconnect(game))) alert(T("app.the_permission_was_not_given")); }
      else if (op === "disconnect") { if (!confirm(T("app.disconnect_the_notes_from_this_game"))) return; await N.vault.disconnect(game); }
    } catch (e) {
      if (e && e.name === "AbortError") return;   // the player closed the browser's window
      alert(T("app.could_not_use_that_folder", { x: e && e.reason ? notesReason(e.reason) : e && e.message }));
    }
    await prepareNotes();
    refreshAiSend();
  }
  async function excludeNotes(field) {
    const game = App.game.datos.id;
    const kept = await N.vault.exclude(game, field.dataset.notesFolder, field.checked);
    await refreshNotes(!kept);
    await prepareNotes();
  }

  N.aiView = { aiOptions, aiOn, aiRequest, addNotes, renderAiSend, refreshAiSend, notesReason, prepareNotes, renderNotesLine,
    notesOptionsHtml, notesAction, excludeNotes };
})(Narrador);
