// The window of games: list, trash, copies, folder and space used. Also importing and exporting.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const download = U.download;
  const { openDialog, closeDialog } = N.sidePanel;
  const { useGame, AUTO_COPY_MINUTES, saveNotice } = N.gameSession;

  function gamesDialog() {
    const list = N.Game.listSaved();
    let h = '<div class="dlg-games"><h2>' + T("app.games") + "</h2>";
    const c = N.storage.folder(), withFolder = !!(c && c.lista);
    const openPlace = N.storage.placeOf(App.game.datos.id);
    h += '<form id="new-form" class="new-game"><input name="nombre" placeholder="' + T("app.name_of_the_new_game") + '" required>' +
      (withFolder ? '<select name="lugar" aria-label="' + T("app.where_the_new_game_is_saved") + '" title="' + T("app.where_the_new_game_is_saved") + '"><option value="chrome"' + (openPlace === "chrome" ? " selected" : "") + ">" + T("app.in_chrome") + '</option><option value="carpeta"' + (openPlace === "carpeta" ? " selected" : "") + ">" + T("app.in_the_folder") + "</option></select>" : "") +
      '<button class="primary">' + T("app.new_game") + "</button></form>";
    h += renderFolder(c);
    h += '<ul class="games">';
    for (const p of list) {
      const current = p.id === App.game.datos.id;
      const date = new Date(p.actualizada);
      const when = isNaN(date) ? "" : " · " + date.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
      // Each game is a card of two lines: on the left the name (whole, or the box to rename the
      // open one) and below it the data, with «move» as a small link next to where it is; on the right, the buttons.
      // The copy from before the change does not go here: it is downloaded or deleted in «Space used» (decided by the player).
      h += '<li class="game' + (current ? " open" : "") + '"><div class="game-head">';
      if (current) {
        h += '<form id="rename-form" class="rename"><input name="nombre" value="' + esc(p.nombre) + '" aria-label="' + T("app.name_of_the_open_game") + '" required><button title="' + T("app.save_the_new_name") + '">' + T("app.rename") + "</button></form>";
      } else {
        h += '<b class="game-name" title="' + esc(p.nombre) + '">' + esc(p.nombre) + "</b>";
      }
      const inFolder = p.lugar === "carpeta", file = inFolder ? N.storage.fileOf(p.id) : null;
      const move = withFolder ? ' <button type="button" class="link" data-move-game="' + esc(p.id) + '" data-to="' + (inFolder ? "chrome" : "carpeta") + '" title="' + (inFolder ? T("app.save_it_in_chrome_and_take_it") : T("app.save_it_as_a_file_in_the", { name: esc(c.nombre) })) + '">' + (inFolder ? T("app.move_to_chrome") : T("app.move_to_the_folder")) + "</button>" : "";
      const copies = inFolder && withFolder ? ' · <button type="button" class="link" data-game-copies="' + esc(p.id) + '" title="' + T("app.see_the_automatic_copies_of_this_game") + '">' + T("app.copies") + (p.copiasAutomaticas ? "" : " " + T("app.off")) + "</button>" : "";
      const where = c ? '<span class="game-place" title="' + (inFolder ? esc(T("app.file_in_the_folder", { file: (file || ""), name: c.nombre })) : T("app.saved_in_chrome")) + '">' + (inFolder ? T("app.in_the_folder_2") : T("app.in_chrome_2")) + "</span>" + (move ? " ·" + move : "") + copies : "";
      h += '</div><small class="game-data">' + T("app.scene_s", { scenes: esc(p.escenas), when: esc(when) }) + (where ? " · " + where : "") + "</small>";
      h += '<div class="game-actions">' + (current ? '<span class="badge">' + T("app.open_2") + "</span>"
        : '<button class="primary" data-open-game="' + esc(p.id) + '">' + T("app.open_3") + '</button><button class="danger" data-delete-game="' + esc(p.id) + '" title="' + T("app.delete_this_game") + '">' + T("app.delete") + "</button>") + "</div>";
      h += "</li>";
    }
    if (!list.length) h += '<li class="blank"><small>' + T("app.there_are_no_saved_games_yet") + "</small></li>";
    h += "</ul>" + renderTrash(c) + renderSpace(list) + "</div>";
    openDialog(h);
    fillQuota();
  }

  // ---- Trash (Games window) ----
  // Deleting a game sends it here (requested by the player); it stays until it is restored or deleted for good.
  function renderTrash(c) {
    const list = N.Game.listTrash();
    if (!list.length) return "";
    let h = '<details id="trash" class="trash"><summary>' + T("app.trash", { nList: list.length }) + '</summary><p class="muted">' + T("app.the_games_you_deleted_stay_here_until") + '</p><ul class="games">';
    for (const p of list) {
      const f = new Date(p.enPapelera), when = isNaN(f) ? "" : " · " + T("app.deleted_on") + " " + f.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
      const where = c ? " · " + (p.lugar === "carpeta" ? T("app.in_the_folder_2") : T("app.in_chrome_2")) : "";
      h += '<li class="game"><div class="game-head"><b class="game-name" title="' + esc(p.nombre) + '">' + esc(p.nombre) + '</b></div><small class="game-data">' + T("app.scene_s_2", { scenes: esc(p.escenas), x: esc(when + where) }) + "</small>" +
        '<div class="game-actions"><button type="button" class="primary" data-restore-trash="' + esc(p.id) + '" title="' + T("app.put_it_back_in_the_list_of") + '">' + T("app.restore") + '</button><button type="button" class="danger" data-delete-trash="' + esc(p.id) + '">' + T("app.delete_forever") + "</button></div></li>";
    }
    return h + '</ul><button type="button" class="danger" data-empty-trash>' + T("app.empty_trash") + "</button></details>";
  }

  // Deletes for good (with its automatic copies, if it was in the folder).
  async function deleteFromTrash(ids) {
    for (const id of ids) {
      if (N.storage.placeOf(id) === "carpeta") { try { await N.storage.deleteAutoCopies(id); } catch (e) { console.warn(e); } }
      N.Game.deleteForever(id);
    }
    released();
  }

  // ---- Automatic copies of a game (separate window, from Games) ----
  const copyDate = (f) => f.slice(8, 10) + "/" + f.slice(5, 7) + "/" + f.slice(0, 4) + " " + f.slice(11).replace(".", ":");

  async function autoCopiesDialog(id) {
    const p = N.Game.listSaved().find((x) => x.id === id);
    if (!p) { gamesDialog(); return; }
    let copies = [], error = "";
    try { copies = await N.storage.autoCopies(id); } catch (e) { error = (e && e.message) || String(e); }
    let h = '<div class="dlg-games"><h2>' + T("app.automatic_copies_of", { name: esc(p.nombre) }) + "</h2>";
    h += "<p>" + T("app.while_they_are_on_a_copy_of", { AUTO_COPY_MINUTES: AUTO_COPY_MINUTES }) + "</p>";
    h += '<div class="save-folder"><span>' + (p.copiasAutomaticas ? T("app.on_in_this_game") : T("app.off_in_this_game")) + '</span><button type="button" data-auto-copies="' + esc(id) + '" data-yes="' + (p.copiasAutomaticas ? "no" : "si") + '">' + (p.copiasAutomaticas ? T("app.turn_off") : T("app.turn_on")) + "</button></div>";
    if (error) h += '<p class="space-notice">' + T("app.could_not_read_the_copies", { error: esc(error) }) + "</p>";
    else if (!copies.length) h += '<p class="muted">' + T("app.there_are_no_copies_of_this_game") + "</p>";
    else {
      h += '<p class="muted">' + T("app.restoring_a_copy_adds_it_as_another") + '</p><ul class="games">';
      for (const k of copies) {
        h += '<li class="game"><div class="game-head"><b class="game-name">' + (k.tipo === "abrir" ? T("app.on_opening") : T("app.during_the_session")) + '</b></div><small class="game-data">' + T("app.last_change", { copyDate: esc(copyDate(k.fecha)) }) + '</small><div class="game-actions">' +
          '<button type="button" class="link" data-download-copy="' + esc(k.file) + '" title="' + T("app.download_it_as_a_file_it_is") + '">' + T("app.download") + "</button>" +
          '<button type="button" class="primary" data-restore-copy="' + esc(id) + '" data-file="' + esc(k.file) + '" data-date="' + esc(k.fecha) + '">' + T("app.restore_as_a_new_game") + "</button></div></li>";
      }
      h += "</ul>";
    }
    h += '<p><button type="button" data-back-to-games>' + T("app.back_to_games") + "</button></p></div>";
    openDialog(h);
  }

  function setAutoCopies(id, si) {
    if (id === App.game.datos.id) {
      if (si) delete App.game.datos.copiasAutomaticas; else App.game.datos.copiasAutomaticas = false;
      App.game.save();
    } else N.Game.setAutoCopies(id, si);
    autoCopiesDialog(id);
  }

  async function restoreAutoCopy(file, date) {
    let t = null;
    try { t = await N.storage.readAutoCopy(file); } catch (e) { /* below */ }
    if (!t) { alert(T("app.could_not_read_that_copy")); return; }
    let name = "";
    try { name = JSON.parse(t).nombre; } catch (e) { /* without a name */ }
    // With «-» and «.» (not «/» or «:», which cannot go in file names: the game goes to the folder).
    name = T("app.copy_from", { name: (name || T("app.game")), date: date.slice(8, 10), date2: date.slice(5, 7), date3: date.slice(0, 4), date4: date.slice(11) });
    const id = U.newId();
    try {
      await N.storage.setPlace(id, "carpeta");
      N.Game.saveAsNew(t, name, id);
      await N.storage.ready();
    } catch (e) { alert(T("app.could_not_restore_the_copy", { x: (e && e.message) })); return; }
    gamesDialog();
    alert(T("app.done_the_copy_is_now_another_game", { name: name }));
  }

  async function downloadAutoCopy(file) {
    let t = null;
    try { t = await N.storage.readAutoCopy(file); } catch (e) { /* below */ }
    if (t) download(file, JSON.stringify(JSON.parse(t), null, 2)); else alert(T("app.could_not_read_that_copy"));
  }

  // ---- Folder to save games in (Games window) ----
  // Each game is saved in Chrome (its database) or, if the player chose a folder, it can go there as a file.
  // Only in the browsers that allow folders to be used (Chrome, Edge on the computer; not on the phone).
  function renderFolder(c) {
    if (!N.storage.folderAvailable()) return "";
    let h = '<div class="save-folder">';
    if (!c) h += "<span>" + T("app.games_are_saved_in_chrome_if_you") + '</span><button type="button" data-choose-folder>' + T("app.choose_folder") + "</button>";
    else if (!c.lista) h += "<span>" + T("app.folder_chrome_needs_your_permission_to", { name: esc(c.nombre) }) + '</span><button type="button" class="primary" data-folder-permission>' + T("app.give_permission") + '</button><button type="button" data-choose-folder>' + T("app.choose_another") + "</button>";
    else {
      const inFolder = (p) => p.lugar === "carpeta", emptyOne = !N.Game.listSaved().some(inFolder) && !N.Game.listTrash().some(inFolder);
      h += "<span>" + T("app.folder_each_game_can_be_in_chrome", { name: esc(c.nombre) }) + '</span><button type="button" data-choose-folder>' + T("app.change") + "</button>" +
        (emptyOne ? '<button type="button" data-forget-folder title="' + T("app.the_games_stay_in_chrome_any_files") + '">' + T("app.stop_using_it") + "</button>" : "");
    }
    return h + "</div>";
  }

  async function chooseFolder() {
    const c = N.storage.folder();
    if (c && c.lista && N.Game.listSaved().some((p) => p.lugar === "carpeta") &&
      !confirm(T("app.the_games_in_the_folder_will_no", { name: c.nombre }))) return;
    App.game.save();
    try { await N.storage.chooseFolder(); }
    catch (e) { if (!e || e.name !== "AbortError") alert(T("app.could_not_use_that_folder", { x: (e && e.message) })); return; }
    // With the new folder the games and the shared data can change: everything is opened again.
    await N.storage.ready();
    location.reload();
  }

  async function grantFolderPermission() {
    let r;
    try { r = await N.storage.grantPermission(); } catch (e) { alert(T("app.could_not_open_the_folder", { x: (e && e.message) })); return; }
    if (r === "conectada") { App.game.save(); await N.storage.ready(); location.reload(); }
    else saveNotice();
  }

  async function moveGame(id, a) {
    const c = N.storage.folder();
    if (!c) return;
    if (!confirm(a === "carpeta"
      ? T("app.move_this_game_to_the_folder_it", { name: c.nombre })
      : T("app.move_this_game_to_chrome_it_is", { name: c.nombre }))) return;
    if (id === App.game.datos.id) App.game.save();
    try { await N.storage.move(id, a); }
    catch (e) { alert(T("app.could_not_move_it_the_game_is", { x: (e && e.message) })); }
    released();
  }

  // When the Narrador is opened, if the last game is in the folder and Chrome does not remember the permission.
  function askFolderPermission() {
    return new Promise((end) => {
      const c = N.storage.folder();
      let isDone = false;
      const d = $("#dialog");
      let onEscape = null; // what the Esc key does in the prompt being seen
      let leaving = false;
      // Chrome lets Esc be stopped once; if it is pressed again without clicking in between, it closes the window anyway:
      // then it is opened again (in `onClose`) with the same thing Esc would do.
      const onEsc = (ev) => { ev.preventDefault(); if (ev.cancelable && onEscape) onEscape(); };
      const onClose = () => { if (leaving) finish(); else if (onEscape) onEscape(); };
      const finish = () => { if (!isDone) { isDone = true; d.removeEventListener("cancel", onEsc); d.removeEventListener("close", onClose); end(); } };
      const leave = () => { leaving = true; closeDialog(); finish(); };
      // First prompt: ask for the permission. Closing it without giving it (×, Esc or «Go on without the folder») asks for confirmation.
      const askPlayer = () => {
        onEscape = confirmLeave;
        openDialog("<h2>" + T("app.your_game_is_in_a_folder") + "</h2><p>" + T("app.the_last_game_you_used_is_saved", { name: esc(c.nombre) }) +
          "</p>" +
          '<div class="save-folder"><button type="button" class="primary" data-x="si">' + T("app.open_the_folder") + '</button><button type="button" data-x="no">' + T("app.continue_without_the_folder") + "</button></div>", (cont) => {
          cont.querySelector('[data-x="si"]').addEventListener("click", async () => { try { await N.storage.grantPermission(); } catch (e) { /* it goes on without a folder */ } leave(); });
          cont.querySelector('[data-x="no"]').addEventListener("click", confirmLeave);
          cont.querySelector("[data-close-dialog]").addEventListener("click", confirmLeave);
          cont.querySelector('[data-x="si"]').focus();
        });
      };
      // Second prompt: what happens if it goes on without the folder and how to go back. Canceling (or × or Esc) returns to the first one.
      const confirmLeave = () => {
        onEscape = askPlayer;
        openDialog("<h2>" + T("app.continue_without_the_folder_2") + "</h2><p>" + T("app.if_you_continue_without_the_folder_you", { name: esc(c.nombre) }) +
          "</p>" +
          "<p>" + T("app.to_see_them_later_tap_games_at") + "</p>" +
          '<div class="save-folder"><button type="button" class="primary" data-x="aceptar">' + T("app.ok") + '</button><button type="button" data-x="cancelar">' + T("app.cancel") + "</button></div>", (cont) => {
          cont.querySelector('[data-x="aceptar"]').addEventListener("click", leave);
          cont.querySelector('[data-x="cancelar"]').addEventListener("click", askPlayer);
          cont.querySelector("[data-close-dialog]").addEventListener("click", askPlayer);
          cont.querySelector('[data-x="cancelar"]').focus();
        });
      };
      d.addEventListener("cancel", onEsc);
      d.addEventListener("close", onClose);
      askPlayer();
    });
  }

  // ---- Space used (Games window) ----
  // The browser gives about 5 MB for everything saved (counted in characters). If it fills up, the game cannot be saved.
  const SPACE_LIMIT = 5 * 1024 * 1024;
  const textSize = (n) => n >= 1024 * 1024 * 1024 ? N.language.decimal((n / 1024 / 1024 / 1024).toFixed(1)) + " GB" : n >= 1024 * 1024 ? N.language.decimal((n / 1024 / 1024).toFixed(1)) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

  // What is saved in the browser grouped by what it is, from the largest to the smallest, with buttons to free up space.
  function spaceRows(list) {
    const names = new Map(list.map((p) => [p.id, p.nombre])), inTrash = new Map(N.Game.listTrash().map((p) => [p.id, p.nombre]));
    const rows = [];
    let owned = 0, otherOnes = 0;
    const otherKeys = [];
    for (const it of N.Game.space()) {
      const k = it.clave;
      if (k.startsWith("narrador.partida.")) {
        const id = k.slice("narrador.partida.".length), openOne = id === App.game.datos.id;
        rows.push({ tam: it.tam, texto: T("app.game_2", { x: (names.get(id) || id) }) + (openOne ? " " + T("app.the_open_one") : ""), nota: openOne ? "" : T("app.it_is_deleted_further_up_with_its") });
      } else if (k.startsWith("narrador.papelera.")) {
        const id = k.slice("narrador.papelera.".length);
        rows.push({ tam: it.tam, texto: T("app.in_the_trash", { x: (inTrash.get(id) || id) }), nota: T("app.it_is_restored_or_deleted_forever_in") });
      } else if (k.startsWith("narrador.respaldo.")) {
        const id = k.slice("narrador.respaldo.".length);
        rows.push({ tam: it.tam, texto: names.has(id) ? T("app.copy_of_from_before_the_change", { get: names.get(id) }) : T("app.copy_from_before_the_change_of_a"),
          botones: '<button type="button" class="link" data-game-backup="' + esc(id) + '" title="' + T("app.download_it_as_a_file_it_can") + '">' + T("app.download") + '</button> · <button type="button" class="link danger" data-delete-backup="' + esc(id) + '">' + T("app.delete_2") + "</button>" });
      } else if (k === "narrador.paquetes.importados" || k === "narrador.paquetes.editados") {
        let d = {};
        try { d = JSON.parse(N.storage.read(k)) || {}; } catch (e) { /* damaged: it counts whole below */ }
        let sum = 0;
        for (const [id, v] of Object.entries(d)) {
          const t = JSON.stringify(v).length; sum += t;
          rows.push({ tam: t, texto: (k.endsWith("importados") ? T("app.imported_or_created_pack") : T("app.your_version_of_the_pack")) + " " + N.language.quotes((v && v.nombre) || id), nota: T("app.it_is_managed_in_the_packs_window") });
        }
        owned += Math.max(0, it.tam - sum);
      } else if (Object.values(N.learning.KEYS).includes(k)) {
        const id = Object.keys(N.learning.KEYS).find((x) => N.learning.KEYS[x] === k);
        rows.push({ tam: it.tam, texto: T("app.what_was_learned_from_your_corrections") + (id === "es" ? "" : " (" + N.language.AVAILABLE.find((x) => x.id === id).texto + ")"), nota: T("app.used_in_every_game_in_that_language"),
          botones: '<button type="button" class="link danger" data-delete-learning="' + k + '">' + T("app.delete_2") + "</button>" });
      } else if (k.startsWith("narrador.")) owned += it.tam;
      else { otherOnes += it.tam; otherKeys.push(it); }
    }
    if (owned) rows.push({ tam: owned, texto: T("app.preferences_and_other_data_of_the") });
    if (otherOnes) {
      // The names under which the other pages saved their data, from the largest to the smallest: they usually tell which page they belong to.
      const keys = otherKeys.sort((a, b) => b.tam - a.tam), max = 15;
      const detail = '<details class="space-others"><summary>' + T("app.see_what_it_is_item", { nKeys: keys.length }) + "</summary>" +
        '<p class="muted">' + T("app.pages_you_open_with_a_double_click") + "</p><ul>" +
        keys.slice(0, max).map((c) => "<li><span>" + esc(c.clave.length > 60 ? c.clave.slice(0, 57) + "…" : c.clave) + "</span><b>" + textSize(c.tam) + "</b></li>").join("") +
        (keys.length > max ? '<li class="muted">' + T("app.and_more_smaller", { x: (keys.length - max) }) + "</li>" : "") + "</ul></details>";
      rows.push({ tam: otherOnes, texto: T("app.from_other_pages"), nota: T("app.data_from_other_pages_opened_from"), detalle: detail });
    }
    return rows.sort((a, b) => b.tam - a.tam);
  }

  // An even line per thing: name, size and small links; the explanation goes in the tooltip on hover
  // (decided by the player: without the explanations repeated below each one).
  function spaceRow(f) {
    return '<li' + (f.nota ? ' title="' + esc(f.nota) + '"' : "") + '><span class="space-name">' + esc(f.texto) + "</span><b>" + textSize(f.tam) + '</b><span class="space-buttons">' + (f.botones || "") + "</span>" + (f.detalle || "") + "</li>";
  }

  function renderSpace(list) {
    const rows = spaceRows(list), total = rows.reduce((s, f) => s + f.tam, 0);
    // In Chrome's database there is space to spare: what it takes up is shown, without a bar.
    if (N.storage.modo === "chrome") {
      const e = N.storage.error(), fail = !!(e && e.lugar === "chrome");
      let h = '<details id="space-used" class="space-used' + (fail ? " filled" : "") + '"' + (fail ? " open" : "") + "><summary>" + T("app.space_used_in_chrome", { sizeText: textSize(total) }) + "</summary>";
      h += '<p class="muted" id="space-quota"></p>';
      if (fail) h += '<p class="space-notice">' + T("app.chrome_could_not_save_the_last_thing") + "</p>";
      h += '<ul class="space-list">';
      for (const f of rows) h += spaceRow(f);
      return h + "</ul></details>";
    }
    const pct = Math.min(100, Math.round(100 * total / SPACE_LIMIT)), full = App.game.withoutPlace || pct >= 90;
    let h = '<details id="space-used" class="space-used' + (full ? " filled" : "") + '"' + (full ? " open" : "") + "><summary>" + T("app.space_used_of_about_5_mb", { sizeText: textSize(total), pct }) + "</summary>";
    h += '<div class="space-bar"><span style="width:' + pct + '%"></span></div>';
    if (App.game.withoutPlace) h += '<p class="space-notice">' + T("app.the_browser_ran_out_of_room_the") + "</p>";
    h += '<ul class="space-list">';
    for (const f of rows) h += spaceRow(f);
    return h + "</ul></details>";
  }

  // How much Chrome allows to be saved (the browser says it, approximate).
  function fillQuota() {
    const p = $("#space-quota");
    if (!p || !navigator.storage || !navigator.storage.estimate) return;
    navigator.storage.estimate().then((e) => { if (e && e.quota) p.textContent = T("app.chrome_lets_you_store_up_to_about", { sizeText: textSize(e.quota) }); }).catch(() => {});
  }

  // After deleting something in the Games window: if the game could not be saved, it tries again, and
  // it renders the window again (with «Space used» open if it was).
  function released() {
    const openItems = ["#space-used", "#trash"].filter((s) => { const e = $(s); return !!(e && e.open); });
    if (App.game.withoutPlace) App.game.save();
    N.storage.retry();
    gamesDialog();
    for (const s of openItems) { const e = $(s); if (e) e.open = true; }
  }

  // ---------- Files ----------

  function chooseFile(fn) {
    App.onFileChosen = fn;
    const f = $("#file");
    f.value = "";
    f.click();
  }

  function importGame(text) {
    const p = N.Game.fromJson(text);
    const exists = N.Game.open(p.datos.id);
    if (exists && !confirm(T("app.you_already_have_a_game_with_this", { name: exists.datos.nombre }))) {
      p.datos.id = U.newId();
      p.datos.nombre += " " + T("app.copy");
    } else if (exists) {
      // It takes the place of the one there was: the rolls it does not bring are gone for good.
      const brought = new Set(p.datos.diario.map((e) => e.id));
      N.proposals.forget(p.datos.id, exists.datos.diario.map((e) => e.id).filter((id) => !brought.has(id)));
    }
    useGame(p);
  }

  N.gamesView = { gamesDialog, deleteFromTrash, autoCopiesDialog, setAutoCopies, restoreAutoCopy, downloadAutoCopy, chooseFolder,
    grantFolderPermission, moveGame, askFolderPermission, released, chooseFile, importGame };
})(Narrador);
