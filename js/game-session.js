// The open game: starting one, opening it, putting its packs together, its automatic copies and drawing everything again.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const { shortName } = N.textView;
  const { syncPlans } = N.placePlans;
  const { refreshAiSend, prepareNotes } = N.aiView;
  const { renderInterpretation } = N.intentTag;
  const { openDialog, closeDialog, showSidePanel, refreshSidePanel } = N.sidePanel;
  const { drawDungeonEntry, locateFromEngine, alignMapTerrains } = N.mapGeneration;
  const { renderJournal } = N.journalView;
  const { askContext } = N.contextView;
  const { askThePlayer } = N.rolling;
  const { renderShortcuts, renderChips, renderInputHelp } = N.shortcutsView;
  const { renderPanel } = N.panelView;

  async function newGameIn(name, place) {
    const p = N.Game.createNew(name, N.packs.defaultOrder());
    if (place === "carpeta") await N.storage.setPlace(p.datos.id, "carpeta");
    return newGame(name, p);
  }

  function newGame(name, p) {
    return p || N.Game.createNew(name, N.packs.defaultOrder());   // the journal starts empty: the welcome is seen
  }

  function useGame(p) {
    copyOnOpen(p);
    App.game = p;
    App.noteEditor = null;   // the box that was open belongs to the earlier game (what was typed in it is kept)
    p.onChange = () => { try { syncPlans(); } catch (e) { console.error(e); } renderPanel(); refreshSidePanel(); refreshAiSend(); };
    p.onSave = () => saveNotice();
    saveNotice();
    // What was open next to the journal belonged to the earlier game.
    if (App.side) { App.side.stack.length = 0; if ($("#side")) showSidePanel(false); }
    p.save();
    rebuild();
    App.autoCopy = { id: p.datos.id, desde: Date.now(), actualizada: p.datos.actualizada };
    prepareNotes();
    setTimeout(() => { if (App.game === p) askLanguages(p); }, 60);   // after the notices of `rebuild`, and with the Games window already closed
  }

  // A game with packs in two languages: which one to go on with (see `languagesToChoose` in js/game.js). It cannot be closed without
  // answering, so it is asked only once: going on with both is one more answer.
  function askLanguages(p) {
    const languages = p.languagesToChoose(), d = $("#dialog");
    if (!languages.length) return;
    const name = (id) => new Intl.DisplayNames([N.language.current], { type: "language" }).of(id);   // «inglés», said in the interface language
    const names = (ids) => ids.map(shortName).join(", ");
    const option = (id, text, note) => '<div class="option"><button type="button" data-game-language="' + id + '">' + text + "</button><small>" + note + "</small></div>";
    const html = "<h2>" + T("app.this_game_has_packs_in_two_languages") + "</h2><p>" + T("app.it_is_now_played_in_which_ones", { language: name(App.content.idioma) }) + "</p>" +
      '<div class="choose-languages">' + languages.map((id) => option(id, T("app.keep_only_the_packs_in", { language: name(id) }), T("app.these_get_deactivated", { packs: esc(names(p.packsInOtherLanguage(id))) }))).join("") +
      option("todos", T("app.go_on_with_both"), T("app.nothing_changes")) + "</div>" +
      "<p><small>" + T("app.nothing_gets_deleted_what_you_already") + "</small></p>";
    let answered = false;
    const choose = (language) => {
      answered = true;
      closeDialog();
      const outOnes = p.chooseLanguage(language);
      if (!outOnes) { alert(T("app.nothing_was_changed_the_copy_of_how")); return; }
      if (!outOnes.length) return;
      const offOnes = names(outOnes);   // before `rebuild`: afterwards they are no longer in the content
      rebuild();
      alert(T("app.the_game_goes_on_with_only_the", { language: name(language), packs: offOnes }) + "\n\n" + T("app.a_copy_of_the_game_as_it_2"));
    };
    const show = () => openDialog(html, (cont) => {
      cont.querySelector("[data-close-dialog]").remove();
      cont.querySelectorAll("[data-game-language]").forEach((b) => b.addEventListener("click", () => choose(b.dataset.gameLanguage)));
    });
    // Chrome lets Esc be stopped once; if it is pressed again, it closes anyway: then it is opened again.
    const onEsc = (ev) => ev.preventDefault();
    const onClose = () => { if (!answered) { show(); return; } d.removeEventListener("cancel", onEsc); d.removeEventListener("close", onClose); };
    d.addEventListener("cancel", onEsc);
    d.addEventListener("close", onClose);
    show();
  }

  // ---- Automatic copies (requested by the player, in case they delete or break something by accident) ----
  // Only of the games in the folder, if they were not turned off in that game (they come turned on): one when it is opened and another every
  // 30 minutes of play, if anything changed. They go to «_copias automáticas», in the folder; the last 3 of each type are kept.
  const AUTO_COPY_MINUTES = 30;
  function autoCopiesOn(p) {
    const c = N.storage.folder();
    return !!(p && c && c.lista) && p.datos.copiasAutomaticas !== false && N.storage.placeOf(p.datos.id) === "carpeta";
  }
  function makeAutoCopy(p, type, text) {
    N.storage.autoCopy(p.datos.id, type, text).catch((e) => console.warn("No se pudo hacer la copia automática:", e));
  }
  // How it was saved before opening it (opening it saves it again and may convert it to the new format).
  function copyOnOpen(p) {
    if (!autoCopiesOn(p)) return;
    const t = N.storage.read("narrador.partida." + p.datos.id);
    if (t) makeAutoCopy(p, "abrir", t);
  }
  function copyDuringIfDue() {
    const p = App.game, c = App.autoCopy;
    if (!c || !p || c.id !== p.datos.id || !autoCopiesOn(p)) return;
    if (Date.now() - c.desde < AUTO_COPY_MINUTES * 60 * 1000 || p.datos.actualizada === c.actualizada) return;
    c.desde = Date.now(); c.actualizada = p.datos.actualizada;
    makeAutoCopy(p, "sesion", JSON.stringify(p.datos));
  }

  // Combines the packs of the game and builds the engine.
  function rebuild() {
    const list = App.game.datos.paquetes;
    // My tables was split up among Exploration, Basic and NPC (2026-12-10): the game lets go of it, only once (even if
    // the player's own version is still saved in the browser, which can be checked again), and keeps Exploration.
    const retired = App.game.datos.paquetes_retirados || [];
    if (!retired.includes("exploracion-variantes")) {
      const i = list.indexOf("exploracion-variantes");
      if (i >= 0) {
        if (list.includes("exploracion")) list.splice(i, 1); else list[i] = "exploracion";
        setTimeout(() => alert(T("app.my_tables_no_longer_exists_its_content")), 60);
      }
      App.game.datos.paquetes_retirados = retired.concat("exploracion-variantes");
      App.game.save();
    }
    // New packs that ask to be added to existing games (e.g. «Exploration», when it replaced third-party tables).
    const alreadySeen = App.game.datos.paquetes_sumados || [];
    const before = alreadySeen.length, addedSoFar = N.packs.addNew(list, alreadySeen);
    if (alreadySeen.length !== before) { App.game.datos.paquetes_sumados = alreadySeen; App.game.save(); }
    if (addedSoFar.length) setTimeout(() => alert(T("app.a_new_pack_was_activated_in_this", { added: addedSoFar.map((id) => N.packs.available.get(id).datos.nombre_corto || id).join(", ") })), 50);
    App.content = N.packs.combine(App.game.datos.paquetes);
    N.language.playGame(App.content.idioma);
    alignMapTerrains();
    // Lists that a pack merged into another one (e.g. Clocks and Conflicts → Progress trackers): they are moved once, with a copy.
    const abs = App.game.absorbLists(App.content);
    if (abs.movedOnes) {
      App.game.save();
      setTimeout(() => alert(T("app.this_game_was_moved_to_the_new", { moved: abs.movedOnes }) +
        "\n\n" +
        (abs.respaldo ? T("app.a_copy_of_the_game_as_it")
          : T("app.could_not_save_a_copy_of_how"))), 50);
    }
    // Field values that a pack replaced (e.g. the 7 relationships from before → the 5 of now): they are moved once, with a copy.
    const conv = App.game.convertValues(App.content);
    if (conv.changedOnes) {
      App.game.save();
      setTimeout(() => alert(T("app.this_game_was_moved_to_the_new_2", { changed: conv.changedOnes }) +
        "\n\n" +
        (conv.respaldo ? T("app.a_copy_of_the_game_as_it")
          : T("app.could_not_save_a_copy_of_how_2"))), 50);
    }
    // Fields merged by a «relaciones» field (e.g. Relationship with the PC, Friends / allies and Enemies → Relationships): once, with a copy.
    const rels = App.game.convertRelations(App.content);
    if (rels.changedOnes) {
      App.game.save();
      setTimeout(() => alert(T("app.this_game_was_moved_to_the_new_3", { changed: rels.changedOnes, texts: rels.textos.map((t) => N.language.quotes(t)).join(", ") }) +
        "\n\n" +
        (rels.respaldo ? T("app.a_copy_of_the_game_as_it")
          : T("app.could_not_save_a_copy_of_how_2"))), 50);
    }
    App.engine = new N.Engine(App.content, App.game, { question: askThePlayer, context: askContext, locate: locateFromEngine });
    App.interp = null;
    // A question in progress belonged to the earlier engine: it is discarded (its promise stays unresolved, so it writes nothing down in the new game).
    App.question = null;
    App.busy = false;
    $("#interpretation").hidden = true;
    completeFromNotes();
    renderAll();
    remakeDungeons().catch((e) => console.warn("No se pudieron rehacer las mazmorras:", e));
  }

  // Fields with `desde_notas` (e.g. the type of location, which did not exist before): when the game is opened, the empty ones are
  // completed with what the start of the notes says (see N.packs.valueFromNotes). It only fills what is empty.
  function completeFromNotes() {
    const p = App.game;
    let change = false;
    for (const [list, def] of Object.entries(App.content.estado.listas || {})) {
      const ks = Object.keys(def.campos || {}).filter((k) => def.campos[k].desde_notas);
      if (!ks.length) continue;
      for (const el of p.list(list)) for (const k of ks) {
        const v = (el.campos || {})[k];
        if (v !== undefined && v !== null && v !== "") continue;
        const x = N.packs.valueFromNotes(def, k, el.notas);
        if (x) { el.campos = Object.assign({}, el.campos, { [k]: x }); change = true; }
      }
    }
    if (change) p.save();
  }

  // Dungeons that the pack asks to redo in the games that already exist (`generador.mazmorras.rehacer`: a mark, e.g. the
  // date when its tables changed): only once per game and per mark, when it is opened, with a copy from before (see
  // N.dungeon.redo). New games only save the mark (they have no dungeons).
  async function remakeDungeons() {
    const p = App.game, data = p.datos;
    const done = data.mazmorras_rehechas || [];
    const pendingOnes = Object.entries(App.content.estado.listas || {}).filter(([k, def]) => {
      const gm = def.mapa && def.mapa.generador && def.mapa.generador.mazmorras;
      return gm && gm.rehacer && !done.includes(k + ":" + gm.rehacer);
    });
    if (!pendingOnes.length || !N.dungeon) return;
    data.mazmorras_rehechas = done.concat(pendingOnes.map(([k, def]) => k + ":" + def.mapa.generador.mazmorras.rehacer));
    let n = 0, backup = null;
    for (const [list, def] of pendingOnes) {
      const gm = def.mapa.generador.mazmorras;
      const hasAny = p.list(list).some((it) => Object.entries(gm.campos || {}).every(([ck, v]) => String(((it.campos || {})[ck]) ?? "") === String(v))) ||
        !!(data.mazmorras && data.mazmorras.mapas.length);
      if (!hasAny) continue;
      if (backup === null) backup = p.saveBackup(true);   // it replaces that of an earlier change (requested by the player)
      n += await N.dungeon.redo(p, list, def, {
        execute: async (proc, entry) => (await App.engine.execute(proc, entry)).resultado,
        draw: (name, id, batch, terrain, fields) => drawDungeonEntry(gm.entrada, name, id, batch, terrain, fields),
        newId: U.newId,
      });
    }
    p.save();
    if (!n || App.game !== p) return;
    renderAll();
    alert(T("app.the_dungeons_in_this_game_were_rebuilt", { n }) +
      "\n\n" +
      (backup ? T("app.a_copy_of_the_game_as_it_2")
        : T("app.could_not_save_a_copy_of_how_2")));
  }

  // ---------- Rendering ----------

  function renderAll() {
    $("#game-title").textContent = App.game.datos.nombre;
    document.title = T("app.the_adventure_table", { name: App.game.datos.nombre });
    renderJournal();
    renderPanel();
    renderShortcuts();
    renderChips();
    renderInterpretation();
    renderInputHelp();
    refreshSidePanel();   // with other packs, the open sheet can change (or no longer exist)
  }

  // At the very top as long as it is not being saved: no space in the browser's small box (the earlier way), or
  // an error when writing to Chrome's database or to the folder.
  function saveNotice() {
    const e = N.storage.error(), withoutPlace = !!(App.game && App.game.withoutPlace);
    let a = $("#no-room-notice");
    if (!e && !withoutPlace) { if (a) a.remove(); return; }
    let h;
    if (withoutPlace) h = T("app.not_saving_the_browser_ran_out_of") + ' <button type="button" data-see-space>' + T("app.free_up_some_space") + "</button>.";
    else if (e.lugar === "carpeta") {
      const c = N.storage.folder();
      h = T("app.not_saving_in_the_folder_and_whatever", { x: (c ? " " + N.language.quotes(esc(c.nombre)) : ""), x2: (e.nombre === "NotAllowedError" ? T("app.permission_to_use_it_is_missing") : T("app.it_could_not_be_written_was_it")) }) +
        ' <button type="button" data-folder-permission>' + T("app.try_again") + "</button> · " + T("app.just_in_case_export_the_game");
    } else h = T("app.not_saving_and_whatever_you_do_will", { x: (e.nombre === "QuotaExceededError" ? T("app.chrome_ran_out_of_room") : T("app.chrome_could_not_save", { message: esc(e.message) })) }) +
      ' <button type="button" data-retry-saving>' + T("app.try_again") + "</button> · " + T("app.just_in_case_export_the_game");
    if (!a) {
      a = document.createElement("div");
      a.id = "no-room-notice";
      a.className = "no-room-notice";
      const bar = $("header.bar");
      if (bar) bar.after(a); else document.body.prepend(a);
    }
    a.innerHTML = h;
  }

  N.gameSession = { newGameIn, newGame, useGame, AUTO_COPY_MINUTES, copyDuringIfDue, rebuild, renderAll, saveNotice };
})(Narrador);
