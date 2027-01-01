// The interface. It connects the screen with the engine, the game and the interpreter.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  // «Tabla: Clima» → «Clima», for the lists where it is already known that they are tables.
  const withoutTable = (t) => { const p = T("app.table_3", { name: "" }); return t.startsWith(p) ? t.slice(p.length) : t; };

  const PREFERENCES_KEY = "narrador.preferencias";
  const PREFERENCES = { confirmar: false, marcaNota: "//" };

  const App = {
    content: null,
    game: null,
    engine: null,
    interp: null,       // interpretation waiting to be confirmed (only in the mode with confirmation)
    busy: false,     // there is a procedure running
    question: null,     // { resolve } if a procedure waits for an answer
    prefs: null,
    menuOpen: null,  // key of the open shortcuts menu (f:<pack> or g:<group>)
    moving: null,     // index of the shortcut whose group is being changed
  };

  // ---------- Preferences of the app (of this browser, not of the game) ----------

  function readPreferences() {
    let savedOnes = null;
    try { savedOnes = JSON.parse(N.storage.read(PREFERENCES_KEY)); } catch (e) { /* no storage */ }
    // "#" was the earlier note mark; it was confused with the #places.
    if (U.isObject(savedOnes) && savedOnes.marcaNota === "#") savedOnes.marcaNota = PREFERENCES.marcaNota;
    if (U.isObject(savedOnes) && migrateMyTablesPrefs(savedOnes)) {
      try { N.storage.write(PREFERENCES_KEY, JSON.stringify(savedOnes)); } catch (e) { /* no storage */ }
    }
    return Object.assign({}, PREFERENCES, U.isObject(savedOnes) ? savedOnes : {});
  }

  // My tables («exploracion-variantes») was split up on 2026-12-10: the encounter went to Basic, «Create an NPC» to the NPC pack
  // and the rest to Exploration. The pinned shortcuts (☆), those moved to another group and the folded sections go to their new pack.
  // Returns whether anything changed.
  const MY_TABLES_PACK = { "Encuentro": "basico", "Dificultad": "basico", "Dinámica del encuentro": "basico", "Crear un PNJ": "pnj" };
  function migrateMyTablesPrefs(p) {
    const old = "exploracion-variantes:";
    const newOne = (k) => {
      // The two buttons of Adventures changed their name on 2026-12-30: that of several twists and that of a single one.
      if (typeof k === "string" && k.indexOf("aventuras:") === 0) return k.indexOf("aventuras:Giro de la trama") === 0 ? "aventuras:Giro de la trama (5 giros)" : "aventuras:Giro";
      if (typeof k !== "string" || k.indexOf(old) !== 0) return k;
      const text = k.slice(old.length);
      return (MY_TABLES_PACK[text] || "exploracion") + ":" + text;
    };
    let change = false;
    if (Array.isArray(p.favoritos) && p.favoritos.some((k) => newOne(k) !== k)) {
      const res = [];
      for (const k of p.favoritos) { const n = newOne(k); if (!res.includes(n)) res.push(n); }
      p.favoritos = res;
      change = true;
    }
    if (U.isObject(p.gruposAtajos) && Object.keys(p.gruposAtajos).some((k) => newOne(k) !== k)) {
      const res = {};
      for (const [k, v] of Object.entries(p.gruposAtajos)) { const n = newOne(k); if (!(n in res) || n === k) res[n] = v; }
      p.gruposAtajos = res;
      change = true;
    }
    if (U.isObject(p.plegadas) && "valores:exploracion-variantes" in p.plegadas) {
      if (!("valores:exploracion" in p.plegadas)) p.plegadas["valores:exploracion"] = p.plegadas["valores:exploracion-variantes"];
      delete p.plegadas["valores:exploracion-variantes"];
      change = true;
    }
    return change;
  }

  // Returns whether it could (in the database it is written an instant later: see N.storage.ready).
  function savePreferences() {
    try { N.storage.write(PREFERENCES_KEY, JSON.stringify(App.prefs)); return true; } catch (e) { return false; /* no storage */ }
  }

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

  // ---------- Startup ----------

  async function start() {
    N.language.apply(document);
    // First, where everything is: the browser's database (and the folder, if one was chosen).
    await N.storage.start();
    N.storage.onStatusChange = () => saveNotice();
    window.addEventListener("beforeunload", (ev) => { if (N.storage.hasPending()) { ev.preventDefault(); ev.returnValue = ""; } });
    if (N.storage.folder() && !N.storage.folder().lista && N.storage.lastInFolder()) await askFolderPermission();
    App.prefs = readPreferences();
    await N.packs.loadAll(["paquetes/indice.js"]);
    const last = N.Game.lastId();
    let p = last ? N.Game.open(last) : null;
    // If the last one is not there (for example, in a folder without permission), the most recent of those there are.
    if (!p) { const another = N.Game.listSaved()[0]; if (another) p = N.Game.open(another.id); }
    useGame(p || newGame(T("app.my_game")));
    setInterval(copyDuringIfDue, 60 * 1000);
    connectEvents();
    N.help.onStart();
  }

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

  function highlightMentions(text) {
    // The mentions of items that exist in their list are links that open the sheet (same as in the Context notes).
    if (App.content && App.game) return noteHtml(text).replace(/<br>/g, "\n");
    return esc(text).replace(/(^|[^\p{L}\p{N}])([@#!%][\p{L}\p{N}_'-]+)/gu, '$1<span class="mention">$2</span>');
  }

  // A roll line of the journal (requested by the player): the name of the table at the start («Type of event · d12: 9 → …»)
  // is a link that opens that table in the Tables window. The line stores the id of the table (`tabla`); for old rolls,
  // which do not have it, an active table with that name is looked for (the longest one that fits). If the table is gone, plain text.
  function lineTable(l) {
    const tables = App.content.tablas || {};
    const text = String(l.texto || "");
    const goesOn = (n) => text.startsWith(n) && (text.length === n.length || /^ [·(]/.test(text.slice(n.length)));
    let t = l.tabla && tables[l.tabla];
    if (t && !goesOn(t.nombre)) t = null;
    if (!t && !l.tabla && l.tipo === "mecanico") {
      for (const x of Object.values(tables)) if (x.nombre && goesOn(x.nombre) && (!t || x.nombre.length > t.nombre.length)) t = x;
    }
    return t || null;
  }
  const tableLink = (t) => '<button type="button" class="link table-link" data-open-table="' + esc(t.id) + '" title="' + T("app.see_the_table", { name: esc(t.nombre) }) + '">' + esc(t.nombre) + "</button>";
  function lineWithTable(l) {
    const t = lineTable(l), text = String(l.texto || "");
    return t ? tableLink(t) + linkNames(text.slice(t.nombre.length)) : linkNames(text);
  }
  // For the foot of a box in the sheets and in the scene note (requested by the player): the tables that were rolled on
  // in that journal message, as links that open them (the box is for correcting text: there cannot be links inside).
  // "" if the message is not a roll or has no active tables.
  function messageTables(id) {
    const e = id && App.game.datos.diario.find((x) => x.id === id);
    if (!e || e.tipo !== "jugada") return "";
    const seenOnes = new Map();
    for (const l of e.lineas || []) { if (l.tipo !== "mecanico") continue; const t = lineTable(l); if (t && !seenOnes.has(t.id)) seenOnes.set(t.id, t); }
    if (!seenOnes.size) return "";
    return (seenOnes.size === 1 ? "tabla " : "tablas ") + Array.from(seenOnes.values()).map(tableLink).join(", ") + " · ";
  }

  // What the system writes (results of rolls): the names of items that exist in some list (e.g. a thread
  // «AlgúnLugarDesconocido») become links that open their sheet. The name is looked for as is, whole and with the same capitals.
  function linkNames(text) {
    text = String(text || "");
    if (!App.game || !text) return esc(text);
    const found = [];
    for (const k of Object.keys(App.content.estado.listas)) {
      for (const it of App.game.list(k)) {
        const n = String(it.nombre || "");
        if (n.length < 3) continue;
        let from = text.indexOf(n);
        while (from !== -1) {
          const to = from + n.length;
          if (!/[\p{L}\p{N}]/u.test(text.charAt(from - 1) + "") && !/[\p{L}\p{N}]/u.test(text.charAt(to) + "")) found.push({ desde: from, hasta: to, k, id: it.id });
          from = text.indexOf(n, to);
        }
      }
    }
    // The longest first; if two overlap, the longest wins.
    found.sort((a, b) => (b.hasta - b.desde) - (a.hasta - a.desde) || a.desde - b.desde);
    const usedSoFar = [];
    for (const m of found) if (!usedSoFar.some((u) => m.desde < u.hasta && u.desde < m.hasta)) usedSoFar.push(m);
    usedSoFar.sort((a, b) => a.desde - b.desde);
    let h = "", latest = 0;
    for (const m of usedSoFar) {
      h += esc(text.slice(latest, m.desde)) + '<a href="#" class="mention tag" data-see-tag="' + esc(m.k) + '" data-id="' + esc(m.id) + '" title="' + T("app.open_the_sheet") + '">' + esc(text.slice(m.desde, m.hasta)) + "</a>";
      latest = m.hasta;
    }
    return h + esc(text.slice(latest));
  }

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

  // Editable fields of a list. Several kinds:
  //  - with `valores`: chosen from a fixed list (e.g. an NPC's relationship);
  //  - `tipo: "texto"`: a short text (e.g. the code of a hex);
  //  - `tipo: "lista"` + `lista`: an item of another list is chosen (or of the same one: «inside»). Its id is saved.
  //  - `tipo: "barra"`: a number from 0 to the maximum (e.g. the progress of a thread); in the panel it is seen as a bar with − and +.
  // The order is given by the list's `orden` (field ids); those not in it go afterwards, in their usual order.
  function selectableFields(list) {
    const def = App.content.estado.listas[list];
    const res = Object.entries((def && def.campos) || {}).filter(([, d]) => d.tipo === "texto" || (d.tipo === "lista" && d.lista) || ((d.tipo === "varios" || d.tipo === "relaciones") && Array.isArray(d.listas) && d.listas.length) || d.tipo === "barra" || (Array.isArray(d.valores) && d.valores.length));
    const order = (def && Array.isArray(def.orden)) ? def.orden : [];
    if (!order.length) return res;
    const pos = (k) => { const i = order.indexOf(k); return i < 0 ? order.length : i; };
    return res.map((e, i) => ({ e, i })).sort((a, b) => pos(a.e[0]) - pos(b.e[0]) || a.i - b.i).map((x) => x.e);
  }

  // The «varios» fields (checking several items of other lists) and «relaciones» (a level with each one) are only edited
  // on the sheet and when adding; in the panel and the suggestions they are left out (those that choose one go there).
  function simpleFields(list) {
    return selectableFields(list).filter(([, d]) => d.tipo !== "varios" && d.tipo !== "relaciones" && d.tipo !== "barra");
  }

  // Level of a «relaciones» field with an item (the saved one or, if there is none, the field's `defecto`) and its text.
  function relationLevel(cd, value, id) {
    const rel = U.isObject(value) ? value : {};
    return rel[id] !== undefined && rel[id] !== null && rel[id] !== "" ? String(rel[id]) : String(cd.defecto || "");
  }
  function levelText(cd, level) {
    const n = (cd.niveles || []).find((x) => x.id === level);
    return n ? n.texto : level;
  }

  // In the panel, a «relaciones» field with `panel_con` (e.g. the relationship of an NPC with the PCs): with a single item in that
  // list, a dropdown next to the name; with several, a line below («%Ana: Ally · %Beto: Neutral»).
  function panelRelation(list, it, ck, cd) {
    const con = cd.panel_con;
    const otherOnes = App.game.activeItems(con).filter((x) => !(con === list && x.id === it.id));
    if (!otherOnes.length) return { sel: "", line: "" };
    const value = (it.campos || {})[ck];
    if (otherOnes.length === 1) {
      const o = otherOnes[0], v = relationLevel(cd, value, o.id);
      const t = T("app.with", { text: (cd.texto || ck), visibleName: visibleName(con, o) });
      return { line: "", sel: '<select class="field" data-rel-list="' + esc(list) + '" data-id="' + esc(it.id) + '" data-field="' + esc(ck) + '" data-with="' + esc(o.id) + '" title="' + esc(t) + '" aria-label="' + esc(t) + '">' +
        (cd.niveles || []).map((n) => '<option value="' + esc(n.id) + '"' + (n.id === v ? " selected" : "") + ">" + esc(n.texto) + "</option>").join("") + "</select>" };
    }
    const mark = (App.content.estado.listas[con] || {}).mencion || "";
    const parts = otherOnes.map((o) => mark + visibleName(con, o) + ": " + levelText(cd, relationLevel(cd, value, o.id)));
    return { sel: "", line: '<span class="notes rel" title="' + esc((cd.texto || ck) + ": " + parts.join(" · ")) + '">' + esc(parts.join(" · ")) + "</span>" };
  }

  // Items of the lists of a «varios» field that are chosen, as [{lista, el}] (it ignores those that no longer exist).
  function chosenSeveral(cd, value) {
    const ids = Array.isArray(value) ? value.map(String) : [];
    const res = [];
    for (const l of cd.listas || []) for (const el of App.game.list(l)) if (ids.indexOf(el.id) >= 0) res.push({ lista: l, el });
    return res;
  }

  // Fields that depend on others (e.g. «Type of place» decides what is asked; «Size» only if the main feature is a settlement).
  // In the list: `mostrar: { campo: {campo, valores} | [ …all of them have to be met ] }` and `inferir: { campo: [{campo, valor}] }`
  // (if the field is empty, it is deduced from another one that already has data: so the old items, without a type, look right).
  function effectiveValue(list, fields, k) {
    return N.packs.fieldValue(App.content.estado.listas[list], fields, k);
  }

  // The item with its fields as the sheet shows them: what is missing takes what is deduced (`inferir`) or the `defecto`
  // (e.g. a generated hex without «Type» counts as «casilla» because it has a code). The `si` conditions of the buttons use it.
  function withEffectiveFields(list, el) {
    const def = App.content.estado.listas[list];
    const fields = Object.assign({}, el.campos || {});
    for (const k of Object.keys((def && def.campos) || {})) fields[k] = effectiveValue(list, el.campos, k);
    for (const [k, v] of Object.entries(el.campos || {})) if (v !== undefined && v !== null && v !== "") fields[k] = v;
    return Object.assign({}, el, { campos: fields });
  }

  function visibleField(list, k, fields) {
    const def = App.content.estado.listas[list];
    const m = def && def.mostrar && def.mostrar[k];
    if (!m) return true;
    // All the conditions have to be met; a `{ "alguna": [ … ] }` is met with any of those inside.
    const meets = (c) => c && Array.isArray(c.alguna) ? c.alguna.some(meets) : (((c || {}).valores) || []).map(String).indexOf(effectiveValue(list, fields, (c || {}).campo)) >= 0;
    return [].concat(m).every(meets);
  }

  // Attributes for the controls of a form: they say which list and field they belong to and they start hidden if they do not apply yet.
  function showAttr(list, k, fields) {
    const def = App.content.estado.listas[list];
    const inf = !!(def && def.inferir && def.inferir[k]);
    if (!def || ((!def.mostrar || !def.mostrar[k]) && !inf)) return "";
    // A field with `inferir` carries `data-infer`: as long as it is not touched (and has no data of its own), it follows the others
    // (e.g. the length of a tracker changes when another subtype is chosen).
    const v = (fields || {})[k], own = v !== undefined && v !== null && v !== "";
    return 'data-lk="' + esc(list) + '" data-ck="' + esc(k) + '"' + (inf ? ' data-infer="1"' + (own ? ' data-touched="1"' : "") : "") + (visibleField(list, k, fields) ? "" : " hidden") + " ";
  }

  // When a field changes in a form, it shows or hides those that depend on it (the values of the hidden ones are not lost),
  // and the fields with `inferir` that have not been touched yet take what is deduced from the others.
  function applyShow(form) {
    const byList = new Map();
    form.querySelectorAll("[data-lk]").forEach((c) => {
      const l = c.dataset.lk;
      if (!byList.has(l)) byList.set(l, readFields(form, l));
      const vis = visibleField(l, c.dataset.ck, byList.get(l));
      c.hidden = !vis;
      const lb = c.closest("label");
      if (lb) lb.hidden = !vis;
      if (c.dataset.infer && !c.dataset.touched && (c.tagName === "SELECT" || c.tagName === "INPUT")) {
        const without = Object.assign({}, byList.get(l), { [c.dataset.ck]: "" });
        const v = effectiveValue(l, without, c.dataset.ck);
        if (c.tagName === "INPUT" || Array.prototype.some.call(c.options, (o) => o.value === v)) c.value = v;
      }
    });
  }

  // Below the dropdown of a field whose values have a `descripcion` (e.g. the subtype of a tracker): an unfoldable
  // «? What each one does» with the text and the description of each value (like that of the sheet's buttons).
  function whatValuesDo(d) {
    const vals = (d.valores || []).filter((v) => U.isObject(v) && v.descripcion);
    if (!vals.length) return "";
    return '<details class="what-it-does"' + (App.whatItDoesOpen ? " open" : "") + "><summary>" + T("app.what_each_one_does") + "</summary><ul>" +
      vals.map((v) => "<li><b>" + esc(v.texto || v.id) + ":</b> " + esc(v.descripcion) + "</li>").join("") + "</ul></details>";
  }

  // Name with what the pack asks to show before it (fields with `antes_del_nombre`, e.g. the code «1307 · Greenhaven»).
  function visibleName(list, it) {
    const def = App.content.estado.listas[list];
    const before = Object.entries((def && def.campos) || {}).filter(([, d]) => d.antes_del_nombre).map(([k]) => String((it.campos || {})[k] || "").trim()).filter(Boolean);
    return (before.length ? before.join(" ") + " · " : "") + it.nombre;
  }

  // Field of the list that points to the same list (e.g. «inside»): it builds the tree.
  function parentField(list) {
    const e = selectableFields(list).find(([, d]) => d.tipo === "lista" && d.lista === list);
    return e ? e[0] : null;
  }

  // The item and everything inside it (so as not to offer them as its own «inside»).
  function withDescendants(list, id) {
    const ck = parentField(list), res = new Set([id]);
    if (!ck) return res;
    let grew = true;
    while (grew) {
      grew = false;
      for (const it of App.game.list(list)) if (!res.has(it.id) && res.has((it.campos || {})[ck])) { res.add(it.id); grew = true; }
    }
    return res;
  }

  // With nameIfEmpty, the «no data» option shows the name of the field (so it is known what each dropdown is).
  // `own` ({lista, id}) prevents an item from being offered as its own parent.
  // With `lazy`, a field that points to another list brings only the chosen option; the others are loaded when it is touched
  // (with hundreds of places, a full dropdown for each one would make the panel slow).
  function fieldSelect(k, d, value, attributes, nameIfEmpty, own, lazy) {
    const name = esc(d.texto || k);
    if (d.tipo === "relaciones") {
      // A box: one row per item of the field's lists and one column per level (e.g. Ally … Enemy); a single
      // mark per row. Without data, the row marks the `defecto`. The crossed-out ones only appear if they have another level.
      const levels = d.niveles || [], def0 = String(d.defecto || "");
      let rows = "";
      for (const l of d.listas || []) {
        const ldef = App.content.estado.listas[l] || {};
        for (const it of App.game.list(l)) {
          const v = relationLevel(d, value, it.id);
          if ((own && own.lista === l && own.id === it.id) || (it.cerrado && v === def0)) continue;
          const who = visibleName(l, it);
          rows += "<tr" + (it.cerrado ? ' class="closed" title="' + T("app.crossed_out") + '"' : "") + '><th scope="row">' + (ldef.mencion ? '<span class="mark">' + esc(ldef.mencion) + "</span>" : "") + esc(who) + "</th>" +
            levels.map((n) => '<td><input type="radio" name="campo-' + esc(k) + "-" + esc(it.id) + '" data-rel="' + esc(k) + '" data-id="' + esc(it.id) + '" value="' + esc(n.id) + '"' +
              (n.id === v ? " checked" : "") + ' title="' + esc(who + ": " + n.texto) + '" aria-label="' + esc(who + ": " + n.texto) + '"></td>').join("") + "</tr>";
        }
      }
      return '<fieldset class="several relations"><legend>' + name + "</legend>" + (rows
        ? '<table class="rel-table"><thead><tr><th></th>' + levels.map((n) => '<th scope="col">' + esc(n.texto) + "</th>").join("") + "</tr></thead><tbody>" + rows + "</tbody></table>"
        : '<span class="empty">' + T("app.there_is_nobody_to_relate_to_yet") + "</span>") + "</fieldset>";
    }
    if (d.tipo === "varios") {
      const chosenOnes = Array.isArray(value) ? value.map(String) : [];
      let ops = "";
      for (const l of d.listas || []) {
        const ldef = App.content.estado.listas[l] || {};
        for (const it of App.game.list(l)) {
          if ((own && own.lista === l && own.id === it.id) || (it.cerrado && chosenOnes.indexOf(it.id) < 0)) continue;
          ops += '<label class="several-op' + (it.cerrado ? ' closed" title="' + T("app.crossed_out") : "") + '"><input type="checkbox" name="campo-' + esc(k) + '" value="' + esc(it.id) + '"' + (chosenOnes.indexOf(it.id) >= 0 ? " checked" : "") + "> " +
            (ldef.mencion ? '<span class="mark">' + esc(ldef.mencion) + "</span>" : "") + esc(visibleName(l, it)) + "</label>";
        }
      }
      return '<fieldset class="several"><legend>' + name + "</legend>" + (ops || '<span class="empty">' + T("app.there_is_nobody_to_choose_yet") + "</span>") + "</fieldset>";
    }
    if (d.tipo === "barra") {
      // On the sheet and when adding: a number (in the panel, the bar with − and +; see barHtml).
      return '<input type="number" min="0" max="100" step="1" name="campo-' + esc(k) + '" ' + (attributes || "") + ' value="' + esc(value === undefined || value === null || value === "" ? "0" : value) + '" title="' + name + '" aria-label="' + name + '">';
    }
    if (d.tipo === "texto") {
      return '<input type="text" name="campo-' + esc(k) + '" ' + (attributes || "") + ' value="' + esc(value === undefined || value === null ? "" : value) + '" placeholder="' + name + '" title="' + name + '" aria-label="' + name + '">';
    }
    if (d.tipo === "lista") {
      const v = value !== undefined && value !== null ? String(value) : "";
      const outOnes = own && own.lista === d.lista ? withDescendants(d.lista, own.id) : new Set();
      const ops = App.game.list(d.lista).filter((it) => !outOnes.has(it.id) && (!it.cerrado || it.id === v) && (!lazy || it.id === v));
      return '<select name="campo-' + esc(k) + '" ' + (attributes || "") + (lazy ? ' data-lazy="1"' : "") + ' title="' + name + '" aria-label="' + name + '">' +
        '<option value="">' + (nameIfEmpty ? name + "…" : T("app.no_data")) + "</option>" +
        ops.map((it) => '<option value="' + esc(it.id) + '"' + (it.id === v ? " selected" : "") + ">" + esc(visibleName(d.lista, it)) + (it.cerrado ? " " + T("app.crossed_out_2") : "") + "</option>").join("") + "</select>";
    }
    const v = value !== undefined && value !== null && value !== "" ? String(value) : d.defecto;
    // `libre`: besides the values, «Other (by hand)…» lets one be typed (`"libre": "numero"`: only numbers greater than 0).
    // In the forms the typed value goes in a box next to it; in the panel (without room for the box), it is asked for with a prompt.
    const free = !!d.libre, ownV = free && v !== undefined && v !== null && v !== "" && !d.valores.some((o) => o.id === v);
    const inPanel = /data-list-field/.test(attributes || "");
    let sel = '<select name="campo-' + esc(k) + '" ' + (attributes || "") + (free ? ' data-free="' + esc(String(d.libre)) + '" data-before="' + esc(v || "") + '"' : "") + ' title="' + name + '" aria-label="' + name + '">' +
      d.valores.map((o) => '<option value="' + esc(o.id) + '"' + (o.id === v ? " selected" : "") + ">" +
        esc(nameIfEmpty && o.id === "" ? (d.texto || k) + "…" : o.texto) + "</option>").join("") +
      (ownV && inPanel ? '<option value="' + esc(v) + '" selected>' + esc(v) + "</option>" : "") +
      (free ? '<option value="__otro__"' + (ownV && !inPanel ? " selected" : "") + ">" + T("app.other_by_hand") + "</option>" : "") + "</select>";
    if (free && !inPanel) {
      sel += '<input class="free-field-num" name="campo-' + esc(k) + '-libre" ' + (d.libre === "numero" ? 'type="number" min="1" step="1"' + (Number(d.max) > 0 ? ' max="' + Number(d.max) + '"' : "") : 'type="text"') +
        ' value="' + esc(ownV ? v : "") + '" aria-label="' + esc(T("app.by_hand", { text: (d.texto || k) })) + '" placeholder="' + T("app.type") + '"' + (ownV ? "" : " hidden") + ">";
    }
    return sel;
  }

  // Value typed by hand in a `libre` field: with "numero", a whole number greater than 0 (otherwise, null).
  function freeValue(d, text) {
    const t = String(text === undefined || text === null ? "" : text).trim();
    if (!t) return null;
    if (d.libre === "numero") { const n = Math.round(Number(t.replace(",", "."))); return n > 0 ? String(Number(d.max) > 0 ? Math.min(n, Number(d.max)) : n) : null; }
    return t;
  }

  // «barra» field in the panel: full and empty boxes, with − and + (see N.bar in js/engine.js).
  function barHtml(list, it, ck, cd) {
    const b = N.bar(App.content, list, it, ck);
    const caption = N.barLabel(App.content, list, it, ck);
    const name = caption || cd.texto || ck;
    const data = ' data-bar="' + esc(list) + '" data-id="' + esc(it.id) + '" data-field="' + esc(ck) + '"';
    // Up to 30 boxes are drawn one by one (stretched to fill the row); with more, a continuous bar that fills up.
    let segs = "", continues = b.max > 30;
    if (continues) segs = '<i class="filled" style="width:' + (Math.round((b.valor / b.max) * 1000) / 10) + '%"></i>';
    else for (let i = 1; i <= b.max; i++) segs += '<i class="' + (i <= b.valor ? "filled" : "") + '"></i>';
    // `color` in the field: that of the full boxes of that bar (e.g. the side against in an opposed clock).
    const color = /^#[0-9a-f]{3,8}$/i.test(String(cd.color || "")) ? ' style="--sec:' + cd.color + '"' : "";
    return '<span class="bar' + (b.valor >= b.max ? " complete" : "") + '"' + color + ' title="' + esc(T("app.of", { name: name, value: b.valor, max: b.max }) + (cd.descripcion ? " — " + cd.descripcion : "")) + '">' +
      (caption ? '<span class="caption">' + esc(caption) + "</span>" : "") +
      '<button type="button"' + data + ' data-delta="-1" aria-label="' + esc(T("app.lower", { name: name })) + '"' + (b.valor <= 0 ? " disabled" : "") + ">−</button>" +
      '<span class="segs' + (continues ? " solid" : "") + '">' + segs + "</span>" +
      '<span class="num">' + b.valor + "/" + b.max + "</span>" +
      '<button type="button"' + data + ' data-delta="1" aria-label="' + esc(T("app.raise", { name: name })) + '"' + (b.valor >= b.max ? " disabled" : "") + ">+</button></span>";
  }

  // − / + of a bar in the panel. If it fills up and the field declares `al_llenarse`, that procedure is run (it leaves its message in the journal).
  // With `al_mover` in the field ({ procedimiento, entrada }), it is not moved here: that procedure is run (it moves it with `avanzar`)
  // with `entrada.lista`, `entrada.id`, `entrada.campo` and `entrada.cuanto` (+1 or −1), plus whatever its `entrada` says.
  function moveBar(list, id, ck, delta) {
    if (App.busy) return;
    const el = App.game.list(list).find((x) => x.id === id);
    const cd = el && ((App.content.estado.listas[list] || {}).campos || {})[ck];
    if (!cd) return;
    const b = N.bar(App.content, list, el, ck);
    const now = Math.max(0, Math.min(b.max, b.valor + delta));
    if (now === b.valor) return;
    const am = cd.al_mover && App.content.procedimientos[cd.al_mover.procedimiento] ? cd.al_mover : null;
    if (am) {
      const name = N.barLabel(App.content, list, el, ck) || cd.texto || ck;
      runSteps(am.procedimiento, Object.assign({ texto: "" }, am.entrada || {}, { lista: list, id, campo: ck, cuanto: delta }), { texto: "", interpretacion: name + (delta > 0 ? " +1" : " −1") });
      return;
    }
    App.game.edit(list, id, { campos: Object.assign({}, el.campos, { [ck]: now }) });
    if (now >= b.max && cd.al_llenarse && App.content.procedimientos[cd.al_llenarse]) {
      runSteps(cd.al_llenarse, { texto: "", lista: list, id, nombre: el.nombre, campo: ck, antes: b.valor, ahora: now, max: b.max }, { texto: "", interpretacion: "" });
    }
  }

  function readFields(form, list) {
    const fields = {};
    for (const [k, d] of selectableFields(list)) {
      if (d.tipo === "relaciones") {
        // Only what is not the default level is saved: { id → level }.
        const rs = form.querySelectorAll('input[data-rel="' + k + '"]');
        if (!rs.length) continue;
        const rel = {};
        Array.prototype.forEach.call(rs, (r) => { if (r.checked && r.value !== String(d.defecto || "")) rel[r.dataset.id] = r.value; });
        fields[k] = rel;
        continue;
      }
      if (d.tipo === "varios") {
        const cs = form.querySelectorAll('input[name="campo-' + k + '"]');
        if (cs.length) fields[k] = Array.prototype.filter.call(cs, (c) => c.checked).map((c) => c.value);
        continue;
      }
      const c = form.elements["campo-" + k];
      if (c && c.value === "__otro__") {
        // «Other (by hand)…»: the value comes from the box next to it; if it was left empty or is not valid, the field stays without data (the default counts).
        const v = freeValue(d, (form.elements["campo-" + k + "-libre"] || {}).value);
        fields[k] = v === null ? "" : v;
      } else if (c) fields[k] = d.tipo === "barra" ? Math.max(0, Math.round(Number(c.value) || 0)) : c.value;
    }
    return fields;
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

  // ---- Interpret with AI (optional; see js/query.js) ----
  // Only if js/interpretation.js is there and the player turned it on in Options.
  const aiOptions = () => Object.assign({}, N.query.DEFAULTS, App.prefs.ia);
  const aiOn = () => N.query.hasAny() && !!aiOptions().activa;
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

  // ---------- Hints to interpret a roll (without AI) ----------
  // An unfoldable below the result: it gathers what is already in the game and points out where to connect it (see js/hints.js).
  // It is built when opened, with what there is at that moment; it stays open or closed in the journal.

  function itemLink(list, id, name) {
    return '<a href="#" class="mention tag" data-see-tag="' + esc(list) + '" data-id="' + esc(id) + '" title="' + T("app.open_the_sheet") + '">' + esc(name) + "</a>";
  }

  function hintsSection(title, body, openOne, className) {
    return '<details class="hints-sec ' + (className || "") + '"' + (openOne ? " open" : "") + "><summary>" + title + "</summary>" + body + "</details>";
  }

  // Builds the hints with the weights the player adjusted (preference of this browser).
  function buildHints(e) {
    return N.hints.build(App.game, App.content, e, App.prefs.pistas);
  }

  function renderHintsBody(d) {
    const L = (arr) => "<ul>" + arr.map((x) => "<li>" + x + "</li>").join("") + "</ul>";
    let h = "";

    // The most relevant, from most to least
    if (d.relevant.length) {
      h += hintsSection(T("app.most_relevant"), '<p class="muted"><small>' + T("app.sorted_by_a_score_who_is_involved") + "</small></p>" +
        '<ol class="hints-relevant">' + d.relevant.map((x) => {
          const name = x.tipo === "nota"
            ? '<button type="button" class="link" data-ctx-open="' + esc(x.id) + '">' + esc(x.nombre) + "</button>"
            : itemLink(x.lista, x.id, x.nombre);
          return "<li>" + name + ' <small class="muted">' + esc(x.textList) + (x.cerrado ? " · " + T("app.crossed_out_3") : "") + '</small> <span class="hints-score" title="' + T("app.relevance_score") + '">' + x.score + "</span>" +
            '<div class="hints-reasons">' + esc(x.reasons.join(" · ")) + "</div>" +
            (x.campos && x.campos.length ? '<div class="hints-fields">' + esc(x.campos.join(" · ")) + "</div>" : "") +
            (x.excerpt ? '<div class="hints-excerpt">' + esc(x.excerpt).replace(/«([^»]*)»/g, "<mark>$1</mark>") + "</div>" : "") + "</li>";
        }).join("") + "</ol>" +
        (d.relevantTotal > d.relevant.length ? '<p class="muted"><small>' + T("app.and_more_with_a_lower_score_they", { x: (d.relevantTotal - d.relevant.length) }) + "</small></p>" : ""), true, "pistas-top");
    }

    // Hooks: the most relevant crossed with the words of the roll (templates of the pack)
    if (d.ganchos.length) {
      h += hintsSection(T("app.hooks", { nHooks: d.ganchos.length }), '<p class="muted"><small>' + T("app.crossings_between_what_is_most") + "</small></p>" +
        L(d.ganchos.map((g) => esc(g.texto).replace(/«[^»]*»|“[^”]*”/g, "<b>$&</b>"))), true, "pistas-ganchos");
    }

    // Guiding questions
    if (d.preguntas.length) h += hintsSection(T("app.questions_to_think_it_over"), L(d.preguntas.map(esc)), true, "hints-questions");

    // Everything else, folded
    let rest = "";
    if (d.involucrados.length) {
      rest += hintsSection(T("app.involved", { nInvolved: d.involucrados.length }), d.involucrados.map((f) => {
        const cs = Object.values(f.campos).map((c) => esc(c.texto) + ": <b>" + esc(c.valor) + "</b>");
        let x = '<div class="hints-sheet"><div>' + itemLink(f.lista, f.id, f.nombre) + ' <small class="muted">' + esc(f.textList) + (f.cerrado ? " · " + T("app.crossed_out_3") : "") + "</small></div>";
        if (cs.length) x += '<div class="hints-fields">' + cs.join(" · ") + "</div>";
        if (f.notas) x += '<div class="hints-text">' + esc(f.notas).replace(/\n/g, "<br>") + "</div>";
        if (f.registro.length) x += '<div class="hints-text"><small class="muted">' + T("app.log") + (f.logTotal > f.registro.length ? " " + T("app.last_of", { nLog: f.registro.length, logTotal: f.logTotal }) : "") + "</small>" + L(f.registro.map(esc)) + "</div>";
        if (f.conexiones.length) {
          x += '<div class="hints-text"><small class="muted">' + T("app.connections") + "</small>" + L(f.conexiones.map((c) =>
            itemLink(c.lista, c.id, c.nombre) + ' <small class="muted">' + esc(c.textList) + (c.cerrado ? " · " + T("app.crossed_out_3") : "") + "</small>" +
            (c.tipo ? " · " + esc(c.tipo) : "") + ' <span class="cn-points" title="' + T("app.intensity_of_5", { strength: c.fuerza }) + '">' + points(c.fuerza) + "</span>" + (c.nota ? " · " + esc(c.nota) : ""))) + "</div>";
        }
        return x + "</div>";
      }).join(""), false);
    } else {
      rest += hintsSection(T("app.involved_2"), '<p class="empty">' + T("app.this_roll_doesnt_name_anyone_from_your") + "</p>", false);
    }
    const nm = d.escena.messages.length;
    let esc2 = nm ? '<ol class="hints-scene">' + d.escena.messages.map((m) => '<li class="m-' + esc(m.tipo) + '">' + (m.tipo === "nota" ? "<small class=\"muted\">" + T("app.note") + "</small> " : "") +
      (m.tipo === "jugada" ? [m.texto && "<b>" + esc(m.texto) + "</b>", esc(m.respuesta || ""), m.significado && '<span class="hints-meaning">' + esc(m.significado) + "</span>"].filter(Boolean).join(" → ") : esc(m.texto)) + "</li>").join("") + "</ol>"
      : '<p class="empty">' + T("app.nothing_has_happened_yet_before_this") + "</p>";
    if (d.escena.named.length) esc2 += '<p><small class="muted">' + T("app.named_in_the_scene") + "</small> " + d.escena.named.map((n) => itemLink(n.lista, n.id, n.nombre) + ' <small class="muted">(' + esc(n.textList) + ")</small>").join(" · ") + "</p>";
    rest += hintsSection(T("app.scene_message_so_far", { x: (d.escena.numero || T("app.no_scene")), nm }), esc2, false);
    if (d.related.length) {
      rest += hintsSection(T("app.related", { nRelatedM: d.related.length }), L(d.related.map((x) => itemLink(x.lista, x.id, x.nombre) + ' <small class="muted">' + esc(x.textList) + " · " + esc(x.reasons.join(", ")) + "</small>")), false);
    }
    const cx = d.contexto;
    if (cx.relatedOnes.length || cx.others.length) {
      let c = cx.relatedOnes.map((n) => '<div class="hints-sheet"><button type="button" class="link" data-ctx-open="' + esc(n.id) + '" title="' + T("app.open_the_whole_note") + '">' + esc(n.titulo) + '</button> <small class="muted">' + esc(n.motivo) + '</small><div class="hints-text">' + noteHtml(n.excerpt || n.texto) + "</div></div>").join("");
      if (cx.others.length) c += '<p><small class="muted">' + T("app.other_notes_title_only") + "</small> " + cx.others.map((n) => '<button type="button" class="link" data-ctx-open="' + esc(n.id) + '">' + esc(n.titulo) + "</button>").join(" · ") + "</p>";
      rest += hintsSection(T("app.context_of_related_notes", { nRelatedF: cx.relatedOnes.length, x: (cx.relatedOnes.length + cx.others.length) }), c, false);
    }
    if (d.otros.length) rest += hintsSection(T("app.other_loose_ends"), d.otros.map((g) => "<p><small class=\"muted\">" + esc(g.textList) + ":</small> " + esc(g.names.join(", ")) + "</p>").join(""), false);
    h += '<details class="hints-sec hints-rest"><summary>' + T("app.everything_else") + "</summary>" + rest + "</details>";

    // Foot: more words (a roll that goes to the journal) and copy
    h += '<div class="hints-foot">';
    for (const i of d.inspiracion) h += '<button type="button" data-hints-more="' + i.atajo + '" data-entry="' + esc(d.entrada) + '" title="' + T("app.roll_more_words") + '" >' + T("app.roll_more", { text: esc(i.texto) }) + "</button>";
    h += '<button type="button" data-hints-copy="' + esc(d.entrada) + '" title="' + T("app.copies_all_of_this_as_plain_text") + '">' + T("app.copy_as_text") + "</button></div>";
    return '<div class="hints-body">' + h + "</div>";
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

  function hintsText(id) {
    const e = App.game.journalEntry(id);
    return e ? N.hints.toText(buildHints(e)) : "";
  }

  function copyText(text, onFinish) {
    const manual = () => {
      const t = document.createElement("textarea");
      t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { /* no permission */ }
      t.remove();
      onFinish(ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => onFinish(true), manual);
    else manual();
  }

  // «Roll more words» from the hints: the main NPC (or whatever it is) is passed as a parameter if the roll allows it.
  function hintsRollMore(shortcutId, entryId) {
    const e = App.game.journalEntry(entryId);
    const a = App.content.interprete.atajos[shortcutId];
    if (!e || !a) return;
    const d = buildHints(e);
    const extra = {};
    const intent = a.intencion ? intentOf(a.intencion) : null;
    if (d.principal && intent) {
      for (const [k, def] of Object.entries(intent.parametros || {})) if (def.mencion && listOfMark(def.mencion) === d.principal.lista) extra[k] = d.principal.nombre;
    }
    launchShortcut(shortcutId, extra);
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

  // What the player was writing in the journal and has not saved yet (the note of a «Write down in…?», the name of a
  // suggestion, a half-corrected note) is not lost when the journal is drawn again (e.g. they made a roll in
  // between). Each changed box is saved with a key (message, form, field) and is then given back to its new
  // box, only if that box starts from the same text (if what is underneath changed, the new one wins).
  function initialValue(c) {
    if (c.tagName !== "SELECT") return c.defaultValue;
    const o = Array.from(c.options).find((x) => x.defaultSelected) || c.options[0];
    return o ? o.value : "";
  }
  function fieldKeys(root) {
    const seenOnes = {}, res = [];
    root.querySelectorAll("input, textarea, select").forEach((c) => {
      if (c.type === "button" || c.type === "submit" || c.type === "hidden" || c.type === "file") return;
      const ent = c.closest("[data-eid]"), f = c.closest("form");
      const data = (el) => el ? Array.from(el.attributes).filter((a) => a.name.startsWith("data-")).map((a) => a.name + "=" + a.value).join(",") : "";
      let k = (ent ? ent.dataset.eid : "") + "|" + (f ? f.className + "[" + data(f) + "]" : "") + "|" + c.tagName + ":" + (c.name || "") + "[" + data(c) + "]";
      seenOnes[k] = (seenOnes[k] || 0) + 1;
      res.push([k + "#" + seenOnes[k], c]);
    });
    return res;
  }
  function writtenFields(root) {
    const active = document.activeElement, savedOnes = {};
    fieldKeys(root).forEach(([k, c]) => {
      const initial = initialValue(c);
      if (c.value === initial && c !== active) return;
      savedOnes[k] = { valor: c.value, inicial: initial, foco: c === active,
        sel: c === active && typeof c.selectionStart === "number" ? [c.selectionStart, c.selectionEnd] : null };
    });
    return savedOnes;
  }
  function restoreTyped(root, savedOnes) {
    if (!Object.keys(savedOnes).length) return;
    fieldKeys(root).forEach(([k, c]) => {
      const g = savedOnes[k];
      // (If the box was drawn again with what was already typed, all it lacks is the cursor.)
      if (!g || (initialValue(c) !== g.inicial && c.value !== g.valor)) return;
      if (c.tagName === "SELECT" && !Array.from(c.options).some((o) => o.value === g.valor)) return;
      c.value = g.valor;
      if (g.foco) {
        c.focus({ preventScroll: true });
        if (g.sel) try { c.setSelectionRange(g.sel[0], g.sel[1]); } catch (err) { /* field without a selection */ }
      }
    });
  }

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

  // Link to the part of the journal where something happened. If that entry is gone, it takes you to the scene (or says so).
  function journalLink(journalId, scene, text) {
    if (!journalId && !scene) return "";
    return '<a href="#" class="see-journal" data-go-journal="' + esc(journalId || "") + '" data-scene="' + esc(scene || "") + '" title="' + T("app.go_back_to_that_moment_in_the") + '">' + (text || T("app.see_in_the_journal")) + "</a>";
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

  function packOf(id) {
    return App.content.paquetes.find((d) => d.id === id) || null;
  }

  // Name for menus and sections: nombre_corto, or the name up to the first parenthesis.
  function shortName(id) {
    const d = packOf(id);
    if (!d) return id;
    return d.nombre_corto || String(d.nombre || d.id).replace(/\s*\(.*$/, "");
  }

  function titleAttribute(text) {
    return text ? ' title="' + esc(plainDesc(text)) + '"' : "";
  }

  // In the descriptions, `[[Name]]` marks the name of another table, button or roll: it is shown in color (descHtml)
  // and, where there is only text (the tooltips on hover), without the marks (plainDesc).
  function plainDesc(text) {
    return String(text || "").replace(/\[\[([^\]]+)\]\]/g, "$1");
  }
  function descHtml(text) {
    return esc(String(text || "")).replace(/\[\[([^\]]+)\]\]/g, '<span class="ref-name">$1</span>');
  }

  // ---------- Panel search ----------
  // A single box at the top of the panel: it leaves in view only what matches in all the lists and in the Context notes.
  // Several words = all of them have to be there (ignoring case and accents). The marks @ # ! at the start are ignored.

  function searchWords() {
    return U.normalizeText(App.search || "").split(/\s+/).map((p) => p.replace(/^[@#!%]+/, "")).filter(Boolean);
  }

  function matchesSearch(text, words) {
    const t = U.normalizeText(text);
    return words.every((p) => t.includes(p));
  }

  // All the text of a list item worth searching: name with code, notes, fields (already with the name of
  // what they point to), log and names of the items of other lists that point to it (e.g. the NPCs of a place).
  function itemSearchText(list, it, fields, extra) {
    const parts = [visibleName(list, it), N.Game.notesText(it)];
    for (const [ck, cd] of fields) {
      let v = (it.campos || {})[ck];
      if (cd.tipo === "relaciones") {
        for (const [id, nv] of Object.entries(U.isObject(v) ? v : {})) {
          for (const l of cd.listas || []) { const o = App.game.list(l).find((x) => x.id === id); if (o) { parts.push(o.nombre, levelText(cd, String(nv))); break; } }
        }
        continue;
      }
      if (v === undefined || v === null || v === "") v = cd.defecto;
      if (v === undefined || v === null || v === "") continue;
      if (cd.tipo === "varios") {
        for (const x of chosenSeveral(cd, v)) parts.push(x.el.nombre);
      } else if (cd.tipo === "lista") {
        const o = App.game.list(cd.lista).find((x) => x.id === v);
        if (o) parts.push(visibleName(cd.lista, o));
      } else if (cd.tipo === "texto") parts.push(v);
      else { const o = (cd.valores || []).find((x) => x.id === v); parts.push(o ? o.texto : v); }
    }
    for (const r of it.registro || []) parts.push(r.texto);
    return parts.concat(extra || []).join(" ");
  }

  // Foldable section of the panel. The browser remembers which ones the player folded.
  // With `forced` (active search) it is shown open without touching what is remembered.
  function panelSection(key, title, content, op) {
    const collapsedOnes = App.prefs.plegadas || {};
    const collapsedOne = !op.forced && (key in collapsedOnes ? collapsedOnes[key] : !!op.collapsedOne);
    // Each section can be opened next to the journal (⤢), more comfortable with long lists.
    (App.sections = App.sections || {})[key] = { titulo: title, content: content };
    const color = App.colorsPanel && App.colorsPanel[key];
    return '<details class="section ' + (op.cls || "") + '" data-section="' + esc(key) + '" data-folded="' +  !!op.collapsedOne + '"' + (color ? ' style="--sec:' + color + '"' : "") + (op.forced ? ' data-forced="1"' : "") + (collapsedOne ? "" : " open") + ">" +
      "<summary" + titleAttribute(op.titulo) + "><h2>" + title + "</h2>" + (op.resumen ? '<span class="summary">' + op.resumen + "</span>" : "") +
      (op.mapa ? '<button type="button" class="map-head" data-map="' + esc(op.mapa.lista) + '" data-map-head="1" title="' + T("app.see_the_hexes_on_a_map", { text: esc(op.mapa.texto) }) + '" aria-label="' + esc(op.mapa.texto) + '">🗺</button>' : "") +
      (op.tachados ? (() => {
        const t = op.tachados, howMany = t.n === 1 ? T("app.the_crossed_out_one") : T("app.the_crossed_out", { n: t.n });
        const txt = (t.hiddenOnes ? T("app.show") + " " : T("app.hide") + " ") + howMany;
        // An eye (open: they are seen; crossed out: they are hidden), drawn in the color of the text like the + and the ⤢.
        const eye = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + (t.hiddenOnes ? '<line x1="3" y1="3" x2="21" y2="21"/>' : "") + "</svg>";
        return '<button type="button" class="crossed-btn' + (t.hiddenOnes ? " hidden" : "") + '" data-crossed-list="' + esc(t.lista) + '" title="' + esc(txt) + '" aria-label="' + esc(txt) + '" aria-pressed="' + t.hiddenOnes + '">' + eye + "</button>";
      })() : "") +
      (op.agregar ? '<button type="button" class="add-btn" data-add-list="' + esc(op.agregar) + '" title="' + T("app.add_an_element") + '" aria-label="' + T("app.add_an_element_to", { key: esc(key) }) + '">+</button>' : "") +
      '<button type="button" class="expand" data-expand="' + esc(key) + '" title="' + T("app.open_next_to_the_journal") + '" aria-label="' + T("app.open_next_to_the_journal_2", { key: esc(key) }) + '">⤢</button></summary>' +
      content + "</details>";
  }

  // ---------- Context: notes of the game ----------
  // Notes with a title and free text (starting situation, plot, how everything is going, scene summaries). They belong to the engine, not to a
  // pack. The @/# marks of the lists of the active packs work as tags inside the text.

  function tagsOf(text) {
    return N.interpreter.mentions(String(text || ""), App.content, App.game);
  }

  // Tags of a note (title and text), without repeating: Map key → { marca, lista, nombre, existe }.
  function noteTags(n) {
    const res = new Map();
    for (const m of tagsOf(n.titulo).concat(tagsOf(App.game.noteText(n)))) {
      const k = m.lista + "|" + U.normalizeText(m.nombre);
      if (!res.has(k)) res.set(k, m);
    }
    return res;
  }

  // The text of a note with the tags highlighted; those that exist in a list can be opened.
  function noteHtml(text) {
    text = String(text || "");
    let h = "", latest = 0;
    for (const m of tagsOf(text)) {
      h += esc(text.slice(latest, m.desde));
      const t = esc(text.slice(m.desde, m.hasta));
      h += m.exists
        ? '<a href="#" class="mention tag" data-see-tag="' + esc(m.lista) + '" data-id="' + esc(m.exists.id) + '" title="' + T("app.open_the_sheet") + '">' + t + "</a>"
        : '<span class="mention not-noted" title="' + T("app.not_written_down_in_its_list_yet") + '">' + t + "</span>";
      latest = m.hasta;
    }
    return (h + esc(text.slice(latest))).replace(/\n/g, "<br>");
  }

  function noteExcerpt(n) {
    const t = App.game.noteText(n).replace(/\s+/g, " ").trim();
    return t.length > 90 ? t.slice(0, 89) + "…" : t;
  }

  function noteName(n) {
    return n.titulo || noteExcerpt(n).slice(0, 40) || T("app.untitled_2");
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

  // A section of the panel open next to the journal (⤢). It is updated on its own when the game changes.
  function expandSection(key) {
    if (key === "contexto") { contextDialog(); return; }
    if (key === "conexiones") { connectionsDialog(); return; }
    const s = (App.sections || {})[key];
    if (!s) return false;
    const tmp = document.createElement("div");
    tmp.innerHTML = s.titulo;
    tmp.querySelectorAll(".mark, button").forEach((x) => x.remove());   // without the mark (@) or the «?» button
    openSidePanel("seccion:" + key, (tmp.textContent || key).trim(), '<div class="dlg-section" data-key="' + esc(key) + '"><h2>' + s.titulo + "</h2>" + s.content + "</div>", () => expandSection(key));
  }

  // Colors of the panels of the packs. If the pack declares `color` (#rrggbb) in the list, or in the pack for its values, it is used.
  // Otherwise, the palette is dealt out in order and, when it runs out, it starts again. It is worked out over all the panels (not only the
  // visible ones), so the search does not change the colors.
  const PANEL_PALETTE = ["#7fc4e4", "#f0a060", "#9ed36a", "#e68ac0", "#e0b25a", "#b9a5e8", "#6fd0c0", "#e08a8a"];
  function assignPanelColors(c) {
    const keys = [];
    const pids = new Set(Object.values(c.estado.valores).map((d) => d.paquete));
    for (const pid of pids) { const d = packOf(pid); keys.push(["valores:" + pid, d && d.color]); }
    for (const [k, def] of Object.entries(c.estado.listas)) keys.push(["lista:" + k, def.color]);
    const valid = (x) => typeof x === "string" && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(x);
    const res = {};
    let i = 0;
    for (const [key, declared] of keys) res[key] = valid(declared) ? declared : PANEL_PALETTE[i++ % PANEL_PALETTE.length];
    return res;
  }

  // List with `agrupar` (e.g. the Progress trackers by subtype): the items go in the order of the values of that
  // field, with a thin line with the name of the group (the value's `grupo`, or its `texto`) before each one.
  function renderGrouped(list, def, items, render) {
    const cd = (def.campos || {})[def.agrupar] || {};
    const vals = (cd.valores || []).map((v) => U.isObject(v) ? v : { id: String(v), texto: String(v) });
    const pos = (it) => { const i = vals.findIndex((v) => String(v.id) === effectiveValue(list, it.campos, def.agrupar)); return i < 0 ? vals.length : i; };
    const order = items.map((it, i) => ({ it, i, g: pos(it) })).sort((a, b) => a.g - b.g || a.i - b.i);
    let h = "", prev = null;
    for (const x of order) {
      if (x.g !== prev) {
        const v = vals[x.g];
        h += '<li class="group-separator" aria-hidden="true"><span>' + esc(v ? v.grupo || v.texto || v.id : T("app.others")) + "</span></li>";
        prev = x.g;
      }
      h += render(x.it);
    }
    return h;
  }

  function renderPanel() {
    const c = App.content, p = App.game;
    App.colorsPanel = assignPanelColors(c);
    App.sections = {};
    App.panelMatches = 0;
    const words = searchWords(); // with an active search only the sections with matches are seen
    let h = "";
    h += renderContextSection();
    h += renderConnectionsSection();

    // The values, grouped by the pack that declares them.
    const groups = new Map();
    for (const def of words.length ? [] : Object.values(c.estado.valores)) {
      if (!groups.has(def.paquete)) groups.set(def.paquete, []);
      groups.get(def.paquete).push(def);
    }
    for (const [pid, defs] of groups) {
      let cont = "";
      for (const def of defs) {
        const k = def.id, name = def.texto || k;
        // A value of the dungeon where you are, if there is none or nothing was rolled yet: there is nothing to raise or lower.
        const without = p.withoutValue(k), no = without ? " disabled" : "";
        cont += '<div class="value"><span class="name-value"' + titleAttribute(def.descripcion) + ">" + esc(name) + '</span><div class="counter">' +
          '<button data-value="' + esc(k) + '" data-delta="-1" title="' + T("app.lower_2") + '" aria-label="' + T("app.lower", { name: esc(name) }) + '"' + no + '>−</button>' +
          '<span class="number">' + esc(without ? "—" : p.value(k, def)) + "</span>" +
          '<button data-value="' + esc(k) + '" data-delta="1" title="' + T("app.raise_2") + '" aria-label="' + T("app.raise", { name: esc(name) }) + '"' + no + '>+</button></div></div>';
      }
      const d = packOf(pid);
      h += panelSection("valores:" + pid, esc(shortName(pid)), cont, { cls: "values", titulo: d && d.nombre, collapsedOne: defs.every((x) => x.plegado) });
    }

    for (const [k, def] of Object.entries(c.estado.listas)) {
      // The crossed-out ones go at the end (in each group and among the children), without changing the order of the others.
      const everyone = p.list(k).slice().sort((a, b) => (a.cerrado ? 1 : 0) - (b.cerrado ? 1 : 0));
      // The player can hide the crossed-out ones of each list (button in the header, it is remembered). When searching they are seen anyway.
      const nCrossed = everyone.filter((x) => x.cerrado).length;
      const hiddenOnes = !!nCrossed && !words.length && !!(App.prefs.ocultarTachados || {})[k];
      const items = hiddenOnes ? everyone.filter((x) => !x.cerrado) : everyone;
      const fields = selectableFields(k);
      const parentCk = parentField(k);
      // Other lists that point to this one (e.g. the NPCs that have a place as «Place»): they are shown in each item.
      const pointing = [];
      for (const [k2, def2] of Object.entries(c.estado.listas)) {
        for (const [ck2, cd2] of Object.entries(def2.campos || {})) {
          if (cd2.tipo === "lista" && cd2.lista === k && k2 !== k) pointing.push({ lista: k2, campo: ck2, texto: def2.texto || k2 });
        }
      }
      const pointingNames = (a, it) => p.list(a.lista).filter((x) => !x.cerrado && (x.campos || {})[a.campo] === it.id).map((x) => x.nombre);
      // Search: those that match, plus the places that contain them (so that it is seen where they are).
      let visibleOnes = null;
      if (words.length) {
        visibleOnes = new Set(items.filter((it) => matchesSearch(itemSearchText(k, it, fields, pointing.flatMap((a) => pointingNames(a, it))), words)).map((it) => it.id));
        if (!visibleOnes.size) continue;
        App.panelMatches += visibleOnes.size;
        if (parentCk) {
          for (const id of Array.from(visibleOnes)) {
            let el = items.find((x) => x.id === id);
            const seen = new Set();
            while (el && !seen.has(el.id)) {
              seen.add(el.id);
              el = items.find((x) => x.id === (el.campos || {})[parentCk]);
              if (el) visibleOnes.add(el.id);
            }
          }
        }
      }
      // (The free text fields —e.g. «What it is like»— are not seen in the panel: they are edited on the sheet.)
      const renderItem = (it, visited) => {
        const relPanel = fields.filter(([, cd]) => cd.tipo === "relaciones" && cd.panel_con && cd.panel !== false && !it.cerrado).map(([ck, cd]) => panelRelation(k, it, ck, cd));
        let li = '<li class="' + (it.cerrado ? "closed" : "") + '"><span class="name" data-edit="' + esc(k) + '" data-id="' + esc(it.id) + '" title="' + T("app.edit") + '">' + esc(visibleName(k, it)) + "</span>" +
          fields.filter(([ck, cd]) => cd.tipo === "barra" && cd.panel !== false && !it.cerrado && visibleField(k, ck, it.campos)).map(([ck, cd]) => barHtml(k, it, ck, cd)).join("") +
          relPanel.map((r) => r.sel).join("") +
          fields.filter(([ck, cd]) => cd.tipo !== "varios" && cd.tipo !== "relaciones" && cd.tipo !== "texto" && cd.tipo !== "barra" && cd.panel !== false && !cd.antes_del_nombre && visibleField(k, ck, it.campos)).map(([ck, cd]) => {
            const v = (it.campos || {})[ck];
            const noDatum = (v === undefined || v === null || v === "") && !cd.defecto;
            return fieldSelect(ck, cd, effectiveValue(k, it.campos, ck),'class="field' + (noDatum ? " no-data" : "") + '" data-list-field="' + esc(k) + '" data-id="' + esc(it.id) + '" data-field="' + esc(ck) + '"', true, { lista: k, id: it.id }, items.length > 40);
          }).join("") +
          (def.registro && def.registro.texto ? '<button class="item-log' + ((it.registro || []).length ? "" : " no-data") + '" data-edit="' + esc(k) + '" data-id="' + esc(it.id) + '" title="' + esc(def.registro.texto || T("app.log")) + '">' + ((it.registro || []).length || "+") + " 📖</button>" : "") +
          '<span class="actions"><button data-close="' + esc(k) + '" data-id="' + esc(it.id) + '" title="' + (it.cerrado ? T("app.reopen") : T("app.cross_out_leaves_the_list")) + '">' + (it.cerrado ? "↺" : "✓") + "</button></span>";
        // The notes and the connections (friends, enemies, etc.) of each item are not shown in the panel: they are seen and edited on its sheet.
        // Only the lines of «who is here» (e.g. the NPCs of a place) and the relationship with several PCs remain.
        for (const r of relPanel) li += r.line;
        for (const a of pointing) {
          const names = pointingNames(a, it);
          if (names.length) li += '<span class="notes rel" title="' + esc(a.texto) + ": " + esc(names.join(", ")) + '">' + esc(a.texto) + ": " + esc(names.join(", ")) + "</span>";
        }
        // Capacity declared by the pack (e.g. «Points of interest: 3/12» in a settlement with a size).
        const cap = def.capacidad && !it.cerrado ? App.game.capacity(k, it, def) : null;
        if (cap) li += '<span class="notes rel' + (cap.llena ? " full" : "") + '" title="' + esc((def.capacidad.texto || T("app.capacity")) + (cap.llena ? T("app.full_cross_out_a_place_inside_to") : T("app.left", { free: cap.libres }))) + '">' + esc(def.capacidad.texto || T("app.capacity")) + ": " + cap.usados + "/" + cap.max + (cap.llena ? " · llena" : "") + "</span>";
        const children =parentCk ? items.filter((x) => (x.campos || {})[parentCk] === it.id && !visited.has(x.id) && (!visibleOnes || visibleOnes.has(x.id))) : [];
        if (children.length) {
          const v2 = new Set(visited).add(it.id);
          li += '<ul class="children">' + children.map((x) => renderItem(x, v2)).join("") + "</ul>";
        }
        return li + "</li>";
      };
      // With hierarchy, at the top go those that are not inside another one that exists (or that were orphaned).
      const inList = visibleOnes ? items.filter((x) => visibleOnes.has(x.id)) : items;
      const roots = parentCk ? inList.filter((x) => !inList.some((y) => y.id !== x.id && y.id === (x.campos || {})[parentCk])) : inList;
      // The map button goes at the top: with a long list, at the bottom it would take a lot of scrolling.
      let cont = (def.mapa && def.mapa.texto && def.mapa.campo ? '<button type="button" class="map-btn" data-map="' + esc(k) + '" title="' + T("app.see_the_places_that_have_a_hex") + '">🗺 ' + esc(def.mapa.texto || T("app.map")) + "</button>" : "") +
        "<ul>" + (def.agrupar && !parentCk ? renderGrouped(k, def, roots, (it) => renderItem(it, new Set([it.id]))) : roots.map((it) => renderItem(it, new Set([it.id]))).join(""));
      // With the crossed-out ones hidden no notice is added: the crossed-out eye of the header already says it (requested by the player).
      if (!everyone.length) cont += '<li class="empty">' + T("app.empty_2") + "</li>";
      cont += "</ul>";
      const openItems = items.filter((it) => !it.cerrado).length;
      h += panelSection("lista:" + k, esc(def.texto || k) + (def.mencion ? ' <span class="mark">' + esc(def.mencion) + "</span>" : "") + N.help.button("lista:" + k), cont,
        { cls: "list", forced: !!visibleOnes, mapa: def.mapa && def.mapa.texto && def.mapa.campo ? { lista: k, texto: def.mapa.texto || T("app.map") } : null, agregar: visibleOnes ? "" : k, titulo: def.descripcion || (def.mencion ? T("app.type_name_in_a_message_to_name", { mention: def.mencion }) : ""),
          resumen: visibleOnes ? inList.length + "/" + items.length : openItems ? String(openItems) : "",
          tachados: nCrossed && !visibleOnes ? { lista: k, n: nCrossed, hiddenOnes } : null });
    }
    if (words.length && !App.panelMatches) h += '<p class="empty">' + T("app.nothing_matches", { search: esc(App.search.trim()) }) + "</p>";

    if (c.avisos.length && !words.length) {
      h += '<section class="notices"><h2>' + T("app.pack_warnings") + "</h2><p>" + T("app.warning_s", { nNotices: c.avisos.length }) + ' <button data-action="paquetes">' + T("app.see") + "</button></p></section>";
    }
    $("#panel-body").innerHTML = h;
    // A section open next to the journal (⤢) is kept up to date with the changes (also with the panel search).
    const ex = document.querySelector("#side:not([hidden]) .dlg-section");
    if (ex && App.sections[ex.dataset.key] && !ex.closest("#side-content").querySelector("form[data-dirty]")) ex.innerHTML = "<h2>" + App.sections[ex.dataset.key].titulo + "</h2>" + App.sections[ex.dataset.key].content;
  }

  // ---------- Shortcuts: one menu per pack, plus those pinned to the bar ----------

  function shortcutKey(a) {
    return a.paquete + ":" + a.texto;
  }

  function shortcutDescription(a) {
    const it = a.intencion ? intentOf(a.intencion) : null;
    return a.descripcion || (it && (it.descripcion || it.texto)) || "";
  }

  // What a shortcut rolls (it comes from the procedure, see N.rollsOf): the tables and the procedures it uses, in order.
  function shortcutRolls(a) {
    const it = a.intencion ? intentOf(a.intencion) : null;
    const proc = a.procedimiento || (it && it.procedimiento);
    if (!proc) return [];
    try { return N.rollsOf(App.content, proc, App.game ? App.game.datos.opciones : null); } catch (e) { return []; }
  }

  // Unfoldable (closed) below the shortcut; it goes outside its button so that opening it does not launch it.
  function rollsHtml(a) {
    const l = shortcutRolls(a);
    if (!l.length) return "";
    return '<details class="strip"><summary>' + T("app.what_it_rolls", { nL: l.length }) + "</summary><div>" + l.map(sheetRolls).join(" ") + "</div></details>";
  }
  // A chip of «What it rolls»: the tables open in the Tables window; the procedures (dotted border) unfold
  // below what they do and what they roll themselves (see toggleProcRolls).
  function sheetRolls(x) {
    return '<span class="ref-sheet' + (x.tipo === "procedimiento" ? " ref-proc" : " ref-table") + '"' +
      (x.tipo === "procedimiento" ? ' data-see-proc="' + esc(x.id) + '" title="' + T("app.another_procedure_tap_to_see_what_it") + '"' : ' data-open-table="' + esc(x.id) + '" title="' + T("app.see_the_table_2") + '"') + ">" + esc(x.nombre) +
      (x.siempre ? "" : " <em>" + T("app.sometimes") + "</em>") + "</span>";
  }
  function toggleProcRolls(sheet) {
    const id = sheet.dataset.seeProc, box = sheet.parentElement;
    const ya = [...box.children].find((e) => e.classList.contains("strip-sub") && e.dataset.from === id);
    if (ya) { ya.remove(); sheet.classList.remove("open"); return; }
    const p = App.content.procedimientos[id];
    if (!p) return;
    let l = [];
    try { l = N.rollsOf(App.content, id, App.game ? App.game.datos.opciones : null); } catch (e) { l = []; }
    const div = document.createElement("div");
    div.className = "strip-sub";
    div.dataset.from = id;
    div.innerHTML = "<b>" + esc(p.nombre || id) + "</b>" + (p.descripcion ? ": " + descHtml(p.descripcion) : "") +
      "<div>" + (l.length ? l.map(sheetRolls).join(" ") : '<span class="muted">' + T("app.it_doesnt_roll_on_any_table") + "</span>") + "</div>";
    // Below the row of chips (or of the last one unfolded), so several levels can be opened.
    box.appendChild(div);
    sheet.classList.add("open");
  }

  function rollsText(a) {
    const l = shortcutRolls(a);
    return l.length ? T("app.rolls_2") + " " + l.map((x) => x.nombre + (x.siempre ? "" : " " + T("app.sometimes_2"))).join(" · ") : "";
  }

  // Tooltip when hovering over a button of the bar: the description and what it rolls.
  function shortcutTitle(a) {
    return [shortcutDescription(a), rollsText(a)].filter(Boolean).join("\n\n");
  }

  // Keys of the pinned shortcuts. As long as the player has not chosen any, those the pack marks as featured.
  function fixedKeys() {
    if (Array.isArray(App.prefs.favoritos)) return App.prefs.favoritos;
    return App.content.interprete.atajos.filter((a) => a.destacado).map(shortcutKey);
  }

  function closeMenus(except) {
    for (const m of document.querySelectorAll(".menu-shortcuts[open]")) if (m !== except) m.open = false;
  }

  // Group of a shortcut in the «View by group»: the one the player chose (preference of this browser; "" = Others)
  // or, if they did not choose, the `grupo` declared by the pack. Without any: "" (shown as «Others»).
  const OTHERS_NAME = T("app.others");

  function shortcutGroup(a) {
    const m = App.prefs.gruposAtajos;
    const k = shortcutKey(a);
    if (m && Object.prototype.hasOwnProperty.call(m, k)) return m[k];
    return a.grupo || "";
  }

  function shortcutsView() {
    return App.prefs.vistaAtajos === "grupos" ? "grupos" : "fuente";
  }

  // A shortcut inside a menu. `origin`: in the view by group, which pack it comes from.
  function shortcutItem(a, i, fixedValue, origin) {
    const move = App.moving === i;
    return '<div class="item"><button type="button" data-shortcut="' + i + '"><span>' + esc(a.texto) +
      (origin ? ' <em class="origin">' + esc(shortName(a.paquete)) + "</em>" : "") + "</span><small>" + descHtml(shortcutDescription(a)) + "</small></button>" +
      '<button type="button" class="pin' + (fixedValue ? " active" : "") + '" data-pin="' + i + '" aria-pressed="' + fixedValue + '" title="' +
      (fixedValue ? T("app.remove_from_the_bar") : T("app.pin_to_the_bar_one_click_away")) + '">' + (fixedValue ? "★" : "☆") + "</button>" +
      '<button type="button" class="pin' + (move ? " active" : "") + '" data-move="' + i + '" aria-pressed="' + move + '" title="' + T("app.change_group") + '">⇄</button></div>' + rollsHtml(a) +
      (move ? groupSelector(a, i) : "");
  }

  // Dropdown to move a shortcut to another group (an existing one, «Others», a new one or the pack's original one).
  function groupSelector(a, i) {
    const shortcuts = App.content.interprete.atajos;
    const names = [];
    for (const x of shortcuts) { const g = shortcutGroup(x); if (g && !names.includes(g)) names.push(g); }
    if (a.grupo && !names.includes(a.grupo)) names.push(a.grupo);
    const current = shortcutGroup(a);
    const m = App.prefs.gruposAtajos;
    const changed = !!m && Object.prototype.hasOwnProperty.call(m, shortcutKey(a));
    const op = (v, t, sel) => '<option value="' + esc(v) + '"' + (sel ? " selected" : "") + ">" + esc(t) + "</option>";
    let h = names.map((g) => op("g:" + g, g, g === current)).join("") + op("otros", T("app.no_group", { OTHERS_NAME: OTHERS_NAME }), !current) + op("nuevo", T("app.new_group"), false);
    if (changed) h += op("orig", T("app.back_to_the_original", { group: (a.grupo || OTHERS_NAME) }), false);
    return '<div class="move"><label>' + T("app.group") + ' <select data-move-sel="' + i + '" aria-label="' + T("app.group_of", { text: esc(a.texto) }) + '">' + h + "</select></label></div>";
  }

  function renderShortcuts(isOpen) {
    if (isOpen === undefined) isOpen = App.menuOpen;
    const shortcuts = App.content.interprete.atajos;
    const pinnedKeys = fixedKeys();
    const fixedOnes = pinnedKeys.map((k) => shortcuts.findIndex((a) => shortcutKey(a) === k)).filter((i) => i >= 0);
    const view = shortcutsView();
    let h = fixedOnes.map((i) => '<button type="button" data-shortcut="' + i + '"' + titleAttribute(shortcutTitle(shortcuts[i])) + ">" + esc(shortcuts[i].texto) + "</button>").join("");
    const menus = new Map(); // key of the menu → { title, tip, indices }
    const putIn = (key, title, tip, i) => {
      if (!menus.has(key)) menus.set(key, { titulo: title, tip, indices: [] });
      menus.get(key).indices.push(i);
    };
    shortcuts.forEach((a, i) => {
      if (view === "grupos") { const g = shortcutGroup(a); putIn("g:" + g, g || OTHERS_NAME, g ? T("app.group_2", { g }) : T("app.shortcuts_without_a_group"), i); }
      else { const d = packOf(a.paquete); putIn("f:" + a.paquete, shortName(a.paquete), (d && d.nombre) || a.paquete, i); }
    });
    // By group, «Others» goes at the end.
    const keys = [...menus.keys()];
    if (view === "grupos" && menus.has("g:")) { keys.splice(keys.indexOf("g:"), 1); keys.push("g:"); }
    if (fixedOnes.length && menus.size) h += '<span class="separator" aria-hidden="true"></span>';
    for (const key of keys) {
      const m = menus.get(key);
      h += '<details class="menu-shortcuts" data-menu="' + esc(key) + '"' + (key === isOpen ? " open" : "") + '><summary title="' + esc(m.tip) + '">' + esc(m.titulo) + '</summary><div class="menu">';
      // Filter of the menu: it leaves only the options with those words (in the name, the group, the description or what it rolls).
      h += '<input type="search" class="menu-filter" data-menu-filter placeholder="' + T("app.filter_e_g_place", { title: esc(m.titulo) }) + '" aria-label="' + T("app.filter_the_options_of", { title: esc(m.titulo) }) +
        '" autocomplete="off" value="' + esc((App.menuFilters || {})[key] || "") + '">';
      // In the view by source, the guide and the tutorials of the pack are one click away, above its options.
      if (view === "fuente" && key.indexOf("f:") === 0 && N.help.hasHelp(key.slice(2))) {
        h += '<div class="item-guide"><button type="button" data-help-op="guia" data-help-v="' + esc(key.slice(2)) + '" title="' + T("app.how_to_use_this_tool_examples_to") + '">' + T("app.guide_and_tutorials_of", { title: esc(m.titulo) }) + "</button></div>";
      }
      let group = null;
      // By source, the options of the same group go together even if the pack declares them apart
      // (otherwise, a group appeared twice, e.g. «Settlement» in Exploration). The order of the first one of each group is respected.
      let indices = m.indices;
      if (view === "fuente") {
        const order = [];
        for (const i of m.indices) { const g = shortcuts[i].grupo || ""; if (!order.includes(g)) order.push(g); }
        indices = m.indices.slice().sort((x, y) => order.indexOf(shortcuts[x].grupo || "") - order.indexOf(shortcuts[y].grupo || "") || m.indices.indexOf(x) - m.indices.indexOf(y));
      }
      for (const i of indices) {
        // By source, the pack's `grupo` separates the options inside the menu; by group, the menu is already the group.
        if (view === "fuente") {
          if (shortcuts[i].grupo && shortcuts[i].grupo !== group) h += '<div class="group">' + esc(shortcuts[i].grupo) + "</div>";
          group = shortcuts[i].grupo || null;
        }
        h += '<div class="op" data-filter="' + esc(shortcutFilterText(shortcuts[i])) + '">' + shortcutItem(shortcuts[i], i, fixedOnes.includes(i), view === "grupos") + "</div>";
      }
      h += '<p class="empty empty-filter" data-empty-filter hidden>' + T("app.no_option_in_this_menu_matches_try") + "</p>";
      h += "</div></details>";
    }
    if (shortcuts.length) {
      h += '<span class="shortcuts-view" role="group" aria-label="' + T("app.how_the_menus_are_organized") + '"><span>' + T("app.view_by") + "</span>" +
        [["fuente", T("app.source"), T("app.one_menu_per_pack")], ["grupos", T("app.groups"), T("app.one_menu_per_group_bringing_together")]].map(([v, t, tip]) =>
          '<button type="button" data-shortcuts-view="' + v + '" class="' + (v === view ? "active" : "") + '" aria-pressed="' + (v === view) + '" title="' + tip + '">' + t + "</button>").join("") + "</span>";
      // Lens: it opens a box to search for an option of the menus or a table by name.
      const bm = App.menuSearch || {};
      h += '<span class="search-menu"><button type="button" data-search-menu class="lens' + (bm.abierto ? " active" : "") + '" aria-pressed="' +  !!bm.abierto +
        '" title="' + T("app.search_for_a_menu_option_or_a") + '" aria-label="' + T("app.search_for_an_option_or_table") + '">🔍</button>' +
        (bm.abierto ? '<input type="search" data-search-menu-field placeholder="' + T("app.search_option_or_table") + '" aria-label="' + T("app.search_option_or_table_2") + '" autocomplete="off" value="' + esc(bm.q || "") + '">' +
          '<div class="menu-found" data-menu-found' + (bm.q && bm.q.trim() ? "" : " hidden") + ">" + foundInMenuHtml(bm.q || "") + "</div>" : "") + "</span>";
    }
    $("#shortcuts").innerHTML = h;
    for (const c of document.querySelectorAll("#shortcuts [data-menu-filter]")) if (c.value) applyMenuFilter(c);
    if (App.menuSearch && App.menuSearch.focusOn) { App.menuSearch.focusOn = false; const c = $("#shortcuts [data-search-menu-field]"); if (c) c.focus(); }
  }

  // Text searched by the filter of a menu: name, group (that of the player and that of the pack), description
  // (without the marks [[ ]]) and the names of what it rolls. Already normalized.
  function shortcutFilterText(a) {
    const parts = [a.texto, shortcutGroup(a), a.grupo || "", shortcutDescription(a).replace(/\[\[|\]\]/g, "")];
    for (const x of shortcutRolls(a)) parts.push(x.nombre);
    return U.normalizeText(parts.join(" "));
  }

  // Do all the words of `q` start some word of `text`? (like the lens: «lug» finds «lugar» and «lugares»).
  function matchesFilter(q, text) {
    const words = U.normalizeText(q || "").split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const ws = U.normalizeText(text || "").split(/[^a-z0-9ñ]+/).filter(Boolean);
    return words.every((p) => ws.some((w) => w.startsWith(p)));
  }

  // Hides the options of the menu that do not match what is written in its filter, and the group titles left empty.
  function applyMenuFilter(field) {
    const menu = field.closest(".menu"), det = field.closest(".menu-shortcuts");
    if (!menu) return;
    const q = field.value;
    const filters = App.menuFilters || (App.menuFilters = {});
    if (det && det.dataset.menu) { if (q.trim()) filters[det.dataset.menu] = q; else delete filters[det.dataset.menu]; }
    let anyOne = false, group = null, inGroup = false;
    const closeGroup = () => { if (group) group.hidden = !inGroup; };
    for (const el of menu.children) {
      if (el.classList.contains("group")) { closeGroup(); group = el; inGroup = false; }
      else if (el.classList.contains("op")) {
        const ve = matchesFilter(q, el.dataset.filter);
        el.hidden = !ve;
        if (ve) { anyOne = true; inGroup = true; }
      }
    }
    closeGroup();
    const isEmpty = menu.querySelector("[data-empty-filter]");
    if (isEmpty) isEmpty.hidden = anyOne;
  }

  // Results of the lens: options of the menus (name, group or description) and tables (name, topic or synonyms),
  // with the words written at the start of some word of the text.
  function foundInMenuHtml(q) {
    const words = U.normalizeText(q).split(/\s+/).filter(Boolean);
    if (!words.length) return "";
    const matches = (text) => { const ws = U.normalizeText(text).split(/[^a-z0-9ñ]+/).filter(Boolean); return words.every((p) => ws.some((w) => w.startsWith(p))); };
    const shortcuts = App.content.interprete.atajos;
    const ops = [];
    shortcuts.forEach((a, i) => { if (matches([a.texto, shortcutGroup(a) || ""].join(" "))) ops.push('<li><button type="button" data-shortcut="' + i + '">' + esc(a.texto) + ' <small class="muted">' + T("app.menu", { shortName: esc(shortName(a.paquete)) }) + "</small></button></li>"); });
    const tabs = Object.values(App.content.tablas).filter((t) => matches([t.nombre, t.grupo || "", ...(t.sinonimos || [])].join(" ")))
      .map((t) => '<li><button type="button" data-roll-table-menu="' + esc(t.id) + '">' + esc(t.nombre) + (t.grupo ? ' <small class="muted">' + T("app.table", { group: esc(t.grupo) }) + "</small>" : ' <small class="muted">' + T("app.table_2") + "</small>") + "</button></li>");
    const everyone = ops.concat(tabs);
    if (!everyone.length) return '<p class="empty">' + T("app.nothing_matches_2") + "</p>";
    return "<ul>" + everyone.slice(0, 30).join("") + "</ul>" + (everyone.length > 30 ? '<p class="muted"><small>' + T("app.and_more_type_something_more_precise", { x: (everyone.length - 30) }) + "</small></p>" : "");
  }

  function toggleMenuSearch() {
    const bm = App.menuSearch || (App.menuSearch = { abierto: false, q: "" });
    bm.abierto = !bm.abierto;
    if (!bm.abierto) bm.q = "";
    bm.focusOn = bm.abierto;
    closeMenus();
    renderShortcuts();
  }

  // Launches a shortcut as if its button had been tapped. `extra`: values of parameters added to those of the shortcut
  // (e.g. the NPC about whom more words are rolled from the «Hints»).
  function launchShortcut(i, extra) {
    launchAction(App.content.interprete.atajos[i], extra);
  }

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

  function togglePinned(i) {
    const a = App.content.interprete.atajos[i];
    const key = shortcutKey(a);
    const pinnedKeys = fixedKeys().slice();
    const j = pinnedKeys.indexOf(key);
    if (j >= 0) pinnedKeys.splice(j, 1); else pinnedKeys.push(key);
    App.prefs.favoritos = pinnedKeys;
    savePreferences();
    renderShortcuts();
  }

  function changeShortcutsView(v) {
    App.prefs.vistaAtajos = v === "grupos" ? "grupos" : "fuente";
    App.moving = null;
    App.menuOpen = null;
    savePreferences();
    renderShortcuts();
  }

  // Moves a shortcut to another group. `v`: value of the dropdown (g:<name> | otros | nuevo | orig).
  function moveShortcut(i, v) {
    const a = App.content.interprete.atajos[i];
    if (!a) return;
    const k = shortcutKey(a);
    const m = Object.assign({}, App.prefs.gruposAtajos);
    if (v === "orig") delete m[k];
    else if (v === "otros") m[k] = "";
    else if (v === "nuevo") {
      const n = (prompt(T("app.name_of_the_new_group")) || "").trim();
      if (!n) { renderShortcuts(); return; }
      m[k] = n;
    } else if (v.startsWith("g:")) m[k] = v.slice(2);
    // Same as that of the pack: there is no need to save it.
    if (Object.prototype.hasOwnProperty.call(m, k) && m[k] === (a.grupo || "")) delete m[k];
    App.prefs.gruposAtajos = m;
    App.moving = null;
    savePreferences();
    renderShortcuts();
  }

  function chipsAxis() {
    const ref = App.content.interprete.fichas;
    if (!ref) return null;
    const [t, e] = ref.split(".");
    const table = App.content.tablas[t];
    return table && table.ejes ? table.ejes.find((x) => x.id === e) || null : null;
  }

  // Help button with the shortcuts of the axis declared by the pack (e.g. the likelihood).
  function renderChips() {
    const box = $("#sheets");
    if (!chipsAxis()) { box.hidden = true; box.innerHTML = ""; return; }
    box.innerHTML = '<button type="button" data-action="ayuda" title="' + T("app.shortcuts_and_conventions") + '">?</button>';
    box.hidden = false;
  }

  // The options of an axis, to ask for them with buttons (with their shortcut, if they have one).
  function axisOptions(ref) {
    const [t, e] = String(ref).split(".");
    const table = App.content.tablas[t];
    const axis = table && table.ejes ? table.ejes.find((x) => x.id === e) : null;
    return axis ? axis.valores.map((v) => { const a = [].concat(v.atajo || [])[0]; return { id: v.id, texto: v.texto + (a ? " (" + a + ")" : "") }; }) : [];
  }

  function renderInputHelp() {
    $("#entry-text").placeholder = T("app.question_or_action_tap_to_see_the");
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

  // «Auto tag»: if the text names something that is already in the lists without its symbol (@ # ! %), it proposes adding it.
  function marksSuggestion(text) {
    const r = N.interpreter.suggestMarks(text, App.content, App.game);
    return r ? [{ tipo: "marcar", texto: r.texto, marcas: r.marcas }] : [];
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

  function register(entry, replaces) {
    if (replaces) App.game.discard(replaces);
    const e = App.game.annotate(entry, replaces);
    renderJournal();
    return e;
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

  // ---------- Suggestions to write down ----------

  // `button`: the button the form was sent with (for the extra buttons of a note suggestion).
  async function acceptSuggestion(form, button) {
    const e = App.game.journalEntry(form.dataset.entry);
    const s = e && e.sugerencias ? e.sugerencias[Number(form.dataset.i)] : null;
    if (!s) return;
    if (s.tipo === "nombre") {
      const fresh = form.texto.value.trim();
      if (!fresh) { form.texto.focus(); return; }
      const el = App.game.list(s.lista).find((x) => x.id === s.id);
      if (el) { s.nombre = el.nombre; s.texto = fresh; App.game.edit(s.lista, el.id, { nombre: fresh }); App.game.mention(s.lista, fresh, el.id); }
      s.estado = "anotada";
      App.game.change();
      renderJournal();
      return;
    }
    if (s.tipo === "marcar") {
      e.texto = s.texto;
      for (const m of s.marcas) App.game.mention(m.lista, m.nombre);
      s.estado = "anotada";
      // In a note or roll, a tracker just marked («!Thread») offers to move it with that message (if the roll did not already move it).
      if ((e.tipo === "nota" && !e.aviso) || e.tipo === "jugada") e.sugerencias = e.sugerencias.concat(moveSuggestions(e.texto, e.sugerencias, e.movio));
      App.game.change();
      renderJournal();
      return;
    }
    if (s.tipo === "mover") {
      // Moves a bar of the tracker with its `al_mover` (like the − / + of the panel), with the text of the message (today's, in case
      // it was corrected; a roll, «question → answer») as `entrada.<nota_como>`: it does not ask «What happened?». It is done;
      // to move more, the panel or the sheet.
      const el = App.game.list(s.lista).find((x) => x.id === s.id);
      const ck = button && button.dataset.moveField, delta = button ? Number(button.dataset.delta) : 0;
      const cd = el && ck && ((App.content.estado.listas[s.lista] || {}).campos || {})[ck];
      const am = cd && cd.al_mover && App.content.procedimientos[cd.al_mover.procedimiento] ? cd.al_mover : null;
      if (!am || !delta || App.busy) return;
      const name = N.barLabel(App.content, s.lista, el, ck) || cd.texto || ck;
      s.estado = "anotada";
      s.hecho = name + (delta > 0 ? " +1" : " −1");
      App.game.change();
      renderJournal();
      const entry = Object.assign({ texto: "" }, am.entrada || {}, { lista: s.lista, id: el.id, campo: ck, cuanto: delta });
      // (From the question of a roll the shortcuts written by the player are removed, e.g. the «+» of the likelihood.)
      const msg = e.tipo === "jugada" && e.texto ? Object.assign({}, e, { texto: N.interpreter.extractShortcuts(e.texto, App.content).texto.trim() }) : e;
      if (am.nota_como) entry[am.nota_como] = N.hints.entryText(App.game, msg);
      await runSteps(am.procedimiento, entry, { texto: "", interpretacion: visibleName(s.lista, el) + ": " + s.hecho });
      return;
    }
    if (s.tipo === "campos") {
      const el = App.game.list(s.lista).find((x) => x.id === s.id);
      if (el) App.game.edit(s.lista, el.id, { campos: Object.assign({}, el.campos, s.campos) });
      s.estado = "anotada";
      App.game.change();
      renderJournal();
      return;
    }
    if (s.tipo === "nota-en") {
      const text = form.notas.value.trim();
      const el = App.game.list(s.lista).find((x) => x.id === s.id);
      const def = App.content.estado.listas[s.lista];
      // If the list has a log, the note goes there; otherwise, in a separate box of the sheet (with «↩ see in the journal»).
      const annotate = () => {
        if (!el || !text) return;
        if (def && def.registro && def.registro.texto) App.game.addLog(s.lista, s.id, { texto: text, origen: "nota", diario: form.dataset.entry });
        else App.game.annotateIn(s.lista, el.id, { texto: text, diario: form.dataset.entry });
      };
      // An extra button of the suggestion (e.g. «Write down and advance»): besides writing down, it runs its procedure on the item.
      // With `nota_como`, the text goes inside what the procedure writes down (a single note, e.g. that of the advance).
      const b = button && button.dataset.sugButton !== undefined && s.botones ? s.botones[Number(button.dataset.sugButton)] : null;
      const runs = b && el && !App.busy;
      const inside = runs && b.nota_como && text;
      if (!inside) annotate();
      s.texto = text;
      s.estado = "anotada";
      if (b) s.boton = b.texto;
      App.game.change();
      renderJournal();
      if (!runs) return;
      const howMany = () => { const x = App.game.list(s.lista).find((y) => y.id === s.id) || {}; return (x.anotaciones || []).length + (x.registro || []).length; };
      const before = howMany();
      const entry = Object.assign({ texto: "" }, b.entrada || {}, { lista: s.lista, id: el.id });
      if (inside) entry[b.nota_como] = text;
      await runSteps(b.procedimiento, entry, { texto: "", interpretacion: b.texto });
      // If the procedure wrote nothing down (e.g. the thread was already full), what was written is not lost: it is written down separately.
      if (inside && howMany() === before) { annotate(); App.game.change(); renderJournal(); }
      return;
    }
    if (s.tipo === "registro") {
      const text = form.texto.value.trim();
      if (!text) { form.texto.focus(); return; }
      App.game.addLog(s.lista, s.id, { texto: text, origen: form.origen ? form.origen.value : "", diario: form.dataset.entry });
      s.estado = "anotada";
      App.game.change();
      renderJournal();
      return;
    }
    const name = form.nombre.value.trim();
    if (!name) { form.nombre.focus(); return; }
    const fields = readFields(form, s.lista);
    const noteList = form.notas ? form.notas.value.trim() : (s.notas || "");
    const over = s.id ? App.game.list(s.lista).find((x) => x.id === s.id) : null;
    const prior = over || App.game.find(s.lista, name);
    if (over) {
      // Completes the item that already existed (e.g. the hex): new name, fields and notes; what is not touched is kept.
      const oldNote = String(over.notas || "");
      const freshOnes = Object.assign({}, over.campos, fields);
      for (const k of s.vaciar || []) if (!(k in fields)) freshOnes[k] = "";
      // A single terrain per hex: if the new feature is also a terrain (hills, swamp…), that one becomes the terrain.
      const defL = App.content.estado.listas[s.lista], gen = defL && defL.mapa && defL.mapa.generador, tr = featureTerrain(defL, freshOnes);
      if (gen && tr) freshOnes[gen.campo_terreno] = tr;
      // If the feature changed, the old notes talked about the earlier one: they are replaced by the new ones.
      const featureChange = gen && gen.campo_principal && String(over.campos[gen.campo_principal] || "") !== String(freshOnes[gen.campo_principal] || "");
      const baseNote = featureChange ? "" : oldNote;
      App.game.edit(s.lista, over.id, { nombre: name, campos: freshOnes, notas: noteList && !baseNote.includes(noteList) ? (baseNote ? baseNote + "\n" + noteList : noteList) : baseNote });
    }
    const before = App.game.last(s.lista);
    const fresh = !over && !prior ? App.game.add(s.lista, { nombre: name, notas: noteList, campos: fields, diario: form.dataset.entry }) : null;
    // If you are in a dungeon, the new place stays inside, in the room where you are.
    if (fresh) { const en = linkIfInDungeon(s.lista, fresh, before); if (en) s.enSala = en; }
    if (!over && prior && noteList && !N.Game.notesText(prior).includes(noteList)) App.game.annotateIn(s.lista, prior.id, { texto: noteList, diario: form.dataset.entry });
    s.notas = noteList;
    // A hex is mentioned by its name or, if another one has the same name (e.g. two «Lake»), by its code.
    App.game.mention(s.lista, over ? App.game.uniqueName(s.lista, App.game.list(s.lista).find((x) => x.id === over.id) || over) : name, (over || fresh || prior).id);
    s.nombre = name;
    s.campos = fields;
    s.estado = "anotada";
    App.game.change();
    renderJournal();
  }

  function discardSuggestion(form) {
    const e = App.game.journalEntry(form.dataset.entry);
    const s = e && e.sugerencias ? e.sugerencias[Number(form.dataset.i)] : null;
    if (!s) return;
    s.estado = "descartada";
    App.game.change();
    renderJournal();
  }

  // ---------- Dialogs ----------

  function openDialog(html, onRender) {
    $("#dialog-content").innerHTML = '<button class="close-dialog" data-close-dialog aria-label="' + T("app.close") + '">×</button>' + html;
    const d = $("#dialog");
    if (!d.open) d.showModal();
    if (onRender) onRender($("#dialog-content"));
  }

  function closeDialog() { $("#dialog").close(); }

  // Closes the window and puts the text in the entry box (at the cursor); it leaves selected the first word to complete.
  function insertInInput(text) {
    closeDialog();
    const e = $("#entry-text");
    const startAt = e.selectionStart == null ? e.value.length : e.selectionStart, end = e.selectionEnd == null ? startAt : e.selectionEnd;
    const sep = startAt > 0 && !/\s/.test(e.value[startAt - 1]) ? " " : "";
    e.value = e.value.slice(0, startAt) + sep + text + e.value.slice(end);
    const m = new RegExp(T("app.name_title_text_question")).exec(text);
    const base = startAt + sep.length;
    e.focus();
    if (m) e.setSelectionRange(base + m.index, base + m.index + m[0].length);
    else e.setSelectionRange(base + text.length, base + text.length);
    e.dispatchEvent(new Event("input", { bubbles: true }));
  }

  // ---------- Sheet next to the journal ----------
  // The sheets (and Context, the Connections map and the ⤢ sections) open next to the journal, not in a window:
  // they stay open until the player closes them with ×. «← Back» returns to the earlier view.
  // Each view of the stack: { clave, titulo, reopen }. `reopen()` renders it again (it returns false if it no longer exists).
  App.side = { stack: [], refreshing: false };

  function sidePanelOpen() { return !$("#side").hidden; }
  function sidePanelView() { const p = App.side.stack; return sidePanelOpen() ? p[p.length - 1] || null : null; }

  // Forms with unsaved changes: if the view is changed, it asks before losing them.
  function sidePanelDirty() {
    return !!$("#side-content").querySelector("form[data-dirty]:is(#edit-form, #context-form, .add-sheet)");
  }
  function canLeaveSidePanel() {
    return !sidePanelDirty() || confirm(T("app.the_sheet_has_unsaved_changes_leave_it"));
  }

  function openSidePanel(key, title, html, reopen, onRender) {
    const stack = App.side.stack, top = sidePanelView();
    const sameOne = !!top && top.clave === key;
    if (!sameOne && !App.side.refreshing && top && !canLeaveSidePanel()) return;
    if (!sidePanelOpen()) stack.length = 0;   // when it is opened again after closing, the history starts again
    const c = $("#side-content");
    const above = sameOne ? c.scrollTop : App.side.refreshing && top ? top.scroll || 0 : 0;
    if (top && !sameOne && !App.side.refreshing) top.scroll = c.scrollTop;   // to go back to the same place
    // On repainting (or going back), the view replaces the one on top even if it changed (e.g. the chosen note is no longer seen).
    if (sameOne || (App.side.refreshing && top)) Object.assign(top, { clave: key, titulo: title, reopen });
    else { stack.push({ clave: key, titulo: title, reopen }); if (stack.length > 60) stack.shift(); }
    // An open window (e.g. the map, from where the sheet was asked for) is closed, as before when it was replaced by the sheet.
    if (!App.side.refreshing) closeDialog();
    // If the same view is repainted, what was written and not saved is kept (and the focus, if it was in a field).
    const focusState = sameOne && document.activeElement && c.contains(document.activeElement) && document.activeElement.form ? document.activeElement : null;
    const focusKey = focusState && focusState.name ? [formKey(focusState.form, c), focusState.name] : null;
    const savedOnes = sameOne ? Array.from(c.querySelectorAll("form[data-dirty]")).map((f) => ({ clave: formKey(f, c), valores: formValues(f) })) : [];
    // What can be folded and has a name of its own (e.g. the sheet's «Named in») stays open if it was.
    const openOnes = sameOne ? Array.from(c.querySelectorAll("details[class][open]")).map((x) => x.className) : [];
    c.innerHTML = html;
    for (const k of openOnes) { const x = Array.from(c.querySelectorAll("details[class]")).find((y) => y.className === k); if (x) x.open = true; }
    for (const g of savedOnes) {
      const f = Array.from(c.querySelectorAll("form")).find((x) => formKey(x, c) === g.clave);
      if (f) { setFormValues(f, g.valores); f.dataset.dirty = "1"; applyShow(f); }
    }
    c.scrollTop = above;
    showSidePanel(true);
    const back = $("[data-side-back]"), prev = stack[stack.length - 2];
    back.disabled = !prev;
    back.title = prev ? T("app.back_to", { title: prev.titulo }) : T("app.there_is_no_previous_sheet");
    $("#side-extra").innerHTML = "";   // a view's own buttons (e.g. the map): `onRender` puts them back
    if (onRender) onRender(c);
    if (focusKey && !c.contains(document.activeElement)) {
      const f = Array.from(c.querySelectorAll("form")).find((x) => formKey(x, c) === focusKey[0]);
      const field = f && f.elements[focusKey[1]];
      if (field && field.focus) field.focus();
    }
  }

  function showSidePanel(si) {
    $("#side").hidden = !si;
    $("#divider").hidden = !si;
    $(".main").classList.toggle("with-side", si);
    const width = Number(App.prefs && App.prefs.anchoLateral);
    if (width) $(".main").style.setProperty("--side-width", width + "px");
  }

  function setPanelWidth() {
    const width = Number(App.prefs && App.prefs.anchoPanel);
    if (width) $(".main").style.setProperty("--panel-width", width + "px");
  }

  function closeSidePanel() {
    if (!sidePanelOpen() || !canLeaveSidePanel()) return;
    showSidePanel(false);
    App.side.stack.length = 0;
    $("#side-content").innerHTML = "";
    $("#side-extra").innerHTML = "";
  }

  // Goes back to the earlier view; those that no longer exist (e.g. a deleted item) are skipped.
  function sidePanelBack(withoutAsking) {
    const p = App.side.stack;
    if (p.length < 2 || (!withoutAsking && !canLeaveSidePanel())) return;
    p.pop();
    while (p.length) {
      App.side.refreshing = true;   // the earlier view ends up on top of the stack: it is repainted, not added
      App.side.returning = true;
      let ok;
      try { ok = p[p.length - 1].reopen(); } finally { App.side.refreshing = false; App.side.returning = false; }
      if (ok !== false) return;
      p.pop();
    }
    showSidePanel(false);
  }

  // Renders another view in place of the one on top of the stack (without adding it to the history).
  function replaceSidePanel(render) {
    App.side.refreshing = true;
    try { render(); } finally { App.side.refreshing = false; }
  }

  // When the game changes, the open view is repainted (what was written and not saved is kept).
  function refreshSidePanel() {
    const v = sidePanelView();
    if (!v) return;
    App.side.refreshing = true;
    let ok;
    try { ok = v.reopen(); } finally { App.side.refreshing = false; }
    if (ok === false) {
      // What it showed no longer exists (e.g. it was deleted): it goes back to the earlier one or it is closed.
      if (App.side.stack.length > 1) sidePanelBack(true); else { showSidePanel(false); App.side.stack.length = 0; }
    }
  }

  function formKey(f, c) { return f.id || "form#" + Array.from(c.querySelectorAll("form")).indexOf(f); }

  function formValues(f) {
    return Array.from(f.elements).filter((x) => x.name).map((x) => x.type === "checkbox" || x.type === "radio" ? [x.name, x.value, x.checked] : [x.name, null, x.value]);
  }

  function setFormValues(f, values) {
    const usedSoFar = new Map();
    for (const [name, value, datum] of values) {
      if (value !== null) {
        const x = Array.from(f.elements).find((e) => e.name === name && e.value === value);
        if (x) x.checked = datum;
      } else {
        const i = usedSoFar.get(name) || 0;
        usedSoFar.set(name, i + 1);
        const x = Array.from(f.elements).filter((e) => e.name === name)[i];
        if (x) x.value = datum;
      }
    }
  }

  // Dragging the line between the journal and the sheet, or between the sheet (or the journal) and the panel, changes its width
  // (it is remembered in this browser). The column grows to the left: dragging to the left widens it.
  // The journal keeps at least 260 px; the sheet, 240 px; the panel, 224 px.
  function connectDividers() {
    const width = (sel) => { const e = $(sel); return e && !e.hidden ? e.getBoundingClientRect().width : 0; };
    const div = (sel, col, variable, pref, minimum, otherOnes) => {
      const d = $(sel);
      let drag = null;
      d.addEventListener("pointerdown", (ev) => {
        drag = { x: ev.clientX, ancho: $(col).getBoundingClientRect().width, otros: otherOnes() };
        d.setPointerCapture(ev.pointerId);
        d.classList.add("dragging");
        ev.preventDefault();
      });
      d.addEventListener("pointermove", (ev) => {
        if (!drag) return;
        const total = $(".main").getBoundingClientRect().width;
        const a = Math.round(Math.max(minimum, Math.min(total - drag.otros - 260, drag.ancho + drag.x - ev.clientX)));
        $(".main").style.setProperty(variable, a + "px");
        App.prefs[pref] = a;
      });
      const release = () => {
        if (!drag) return;
        drag = null;
        d.classList.remove("dragging");
        savePreferences();
      };
      d.addEventListener("pointerup", release);
      d.addEventListener("pointercancel", release);
    };
    // What the other columns (and the lines) take up while one is dragged.
    div("#divider", "#side", "--side-width", "anchoLateral", 280, () => width("#panel") + 12);
    div("#panel-divider", "#panel", "--panel-width", "anchoPanel", 224, () => (width("#side") ? Math.max(240, width("#side")) + 12 : 6));
  }

  // Window to add an item to a list (the «+» next to the title of its section in the panel).
  function addDialog(list) {
    const def = App.content.estado.listas[list];
    if (!def) return false;
    // Same sheet as «Edit», but empty: name, fields, allies/enemies and notes in a single step.
    openSidePanel("agregar:" + list, T("app.add_to", { text: (def.texto || list) }), "<h2>" + T("app.add_to", { text: esc(def.texto || list) }) + '</h2><form class="add add-sheet" data-list="' + esc(list) + '" data-close="1" autocomplete="off">' +
      "<label>" + T("app.name") + '<input name="nombre" required></label>' +
      selectableFields(list).map(([k, d]) => d.tipo === "varios" || d.tipo === "relaciones" ? fieldSelect(k, d, undefined, "", false) : "<label" + (visibleField(list, k, {}) ? "" : " hidden") + ">" + esc(d.texto || k) + fieldSelect(k, d, effectiveValue(list, {}, k), showAttr(list, k, {}), false) + "</label>" + whatValuesDo(d)).join("") +
      "<label>" + T("app.notes") + '<textarea name="notas" rows="3"></textarea></label><button class="primary">' + T("app.add") + "</button></form>",
      () => addDialog(list),
      (c) => { const i = c.querySelector("input[name=nombre]"); if (i && !App.side.refreshing) i.focus(); });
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

  function renderTable(t) {
    let h = "<h3>" + esc(t.nombre) + " <small>(" + esc(t.id) + " · " + esc(t.dado) + " · " + esc(t.paquete) + ")</small></h3>";
    if (t.nota) h += "<p>" + esc(t.nota) + "</p>";
    const entriesRow = (entries) => entries.map((e) => "<tr><td>" + (e.rango ? (e.rango[0] === e.rango[1] ? e.rango[0] : e.rango[0] + "–" + e.rango[1]) : e.peso !== undefined ? T("app.weight", { weight: esc(e.peso) }) : "") + "</td><td>" + esc(e.texto) + (e.nota ? '<br><small>' + esc(e.nota) + "</small>" : "") + "</td></tr>").join("");
    // Long lists of one number per entry: in columns, as they are usually printed.
    if (t.tipo === "simple" && t.entradas.length > 24 && t.entradas.every((e) => e.rango && e.rango[0] === e.rango[1])) {
      return h + '<ol class="columns">' + t.entradas.map((e) => "<li><b>" + e.rango[0] + ":</b> " + esc(e.texto) + "</li>").join("") + "</ol>";
    }
    if (t.tipo === "simple") return h + '<table class="table"><tbody>' + entriesRow(t.entradas) + "</tbody></table>";
    // «By condition» cells (e.g. the oracle): which numbers of the die give each result (see N.cellRanges).
    const ops = App.engine ? App.engine.options() : {};
    const rangesText = (rs) => rs.map((r) => r[0] === r[1] ? r[0] : r[0] + "–" + r[1]).join(", ");
    const rangesOf = (c) => c && c.modo === "condicion" ? N.cellRanges(t, c.valores, ops) : null;
    // The `detalle` (e.g. «15% yes») only if it comes from the cell: without a roll there is nothing to show.
    const detailOf = (c) => { try { return t.detalle && !/\btirada\b/.test(t.detalle) ? N.expressions.interpolate(t.detalle, Object.assign(Object.create(null), { celda: c.valores })) : ""; } catch (e) { return ""; } };
    if (t.ejes.length === 1 && t.resultados.length) {
      const rows = t.ejes[0].valores.map((v) => ({ v, c: t.cellsN[v.id], rs: rangesOf(t.cellsN[v.id]) }));
      if (rows.every((f) => f.rs)) {
        const cellHtml = (r) => "<td>" + (r.rangos.length ? esc(rangesText(r.rangos)) : '<span class="muted">—</span>') + "</td>";
        const axisHtml = (f) => { const det = detailOf(f.c); return esc(f.v.texto) + (det ? ' <small class="muted">' + esc(det) + "</small>" : ""); };
        // Short results (e.g. «Yes, but») go as columns; if any is a long phrase, the grid is turned around
        // (one result per row) so that it does not end up too wide.
        if (t.resultados.every((r) => String(r.texto || "").length <= 20)) {
          h += '<table class="table crossed ranges"><thead><tr><th>' + esc(t.ejes[0].texto) + " \\ " + esc(t.dado) + "</th>" +
            t.resultados.map((r) => "<th>" + esc(r.texto) + "</th>").join("") + "</tr></thead><tbody>";
          for (const f of rows) h += "<tr><th>" + axisHtml(f) + "</th>" + f.rs.map(cellHtml).join("") + "</tr>";
        } else {
          h += '<table class="table crossed ranges rotated"><thead><tr><th>' + esc(t.dado) + " \\ " + esc(t.ejes[0].texto) + "</th>" +
            rows.map((f) => "<th>" + axisHtml(f) + "</th>").join("") + "</tr></thead><tbody>";
          t.resultados.forEach((r, i) => { h += "<tr><th>" + esc(r.texto) + "</th>" + rows.map((f) => cellHtml(f.rs[i])).join("") + "</tr>"; });
        }
        return h + "</tbody></table>";
      }
    }
    if (t.ejes.length === 2) {
      const [a, b] = t.ejes;
      h += '<table class="table crossed"><thead><tr><th>' + esc(a.texto) + " \\ " + esc(b.texto) + "</th>" + b.valores.map((v) => "<th>" + esc(v.texto) + "</th>").join("") + "</tr></thead><tbody>";
      for (const va of a.valores) {
        h += "<tr><th>" + esc(va.texto) + "</th>";
        for (const vb of b.valores) {
          const c = t.cellsN[va.id + "|" + vb.id];
          // On hover, the ranges of each result (the cell shows the numbers as in the book).
          const rs = rangesOf(c);
          const ttl = rs ? rs.filter((r) => r.rangos.length).map((r) => r.texto + ": " + rangesText(r.rangos)).join(" · ") : "";
          h += "<td" + (ttl ? ' title="' + esc(ttl) + '"' : "") + ">" + (!c ? "?" : c.modo === "condicion" ? c.valores.map(esc).join(" / ") : T("app.entries", { nEntries: c.entradas.length })) + "</td>";
        }
        h += "</tr>";
      }
      h += "</tbody></table>";
      if (t.resultados.length) h += "<p><small>" + T("app.results") + " " + t.resultados.map((r) => esc(r.texto) + (r.si ? " " + T("app.if", { yes: esc(r.si) }) : " " + T("app.else"))).join(" · ") + "</small></p>";
      return h;
    }
    for (const v of t.ejes[0].valores) {
      const c = t.cellsN[v.id];
      h += "<h4>" + esc(t.ejes[0].texto) + ": " + esc(v.texto) + "</h4>";
      h += c && c.modo === "rangos" ? '<table class="table"><tbody>' + entriesRow(c.entradas) + "</tbody></table>" : "<p>" + esc(c ? c.valores.join(" / ") : "?") + "</p>";
    }
    return h;
  }

  function tablesDialog(chosenId) {
    const tables = Object.values(App.content.tablas);
    if (!tables.length) return openDialog("<h2>" + T("app.tables") + '</h2><p class="empty">' + T("app.there_are_no_tables_in_the_active") + "</p>");
    const t = App.content.tablas[chosenId] || tables[0];
    let h = "<h2>" + T("app.tables") + '</h2><p class="search-table"><input type="search" data-search-table placeholder="' + T("app.search_table_by_name_or_topic") + '" aria-label="' + T("app.search_table") + '" autocomplete="off"></p><div class="tables-found" hidden></div>' +
      '<p><select data-see-table>' + optionsHtml(tables.map((x) => ({ id: x.id, texto: x.nombre, grupo: x.grupo, paquete: x.paquete })), t.id) + "</select> ";
    h += (t.tipo === "simple" ? '<button data-roll-table="' + esc(t.id) + '">' + T("app.roll_on_this_table") + "</button>" : "") + "</p>";
    openDialog(h + renderTable(t));
  }

  // Rolls suggested on the sheet (the list's `acciones`, requested by the player): buttons that run an intent or a
  // procedure with this item already chosen. `si` (expression with `el`, the item with its fields) decides on which sheets it appears.
  // They also see `aqui` (it is where you are on the map) and `ultimo` (it is the last one mentioned of its list, e.g. the conflict in progress).
  // The dungeons (according to the list's `mapa.mazmorra`) that are inside an item (e.g. a hex), without the crossed-out ones.
  function dungeonsIn(list, el) {
    const def = App.content.estado.listas[list], cond = def && def.mapa && def.mapa.mazmorra;
    if (!cond || !el) return [];
    const ids = withDescendants(list, el.id);
    return App.game.list(list).filter((x) => x.id !== el.id && ids.has(x.id) && !x.cerrado && (cond.valores || []).includes(String((x.campos || {})[cond.campo] || "")));
  }
  // `mazmorra` in the `si` expressions of the actions: the name of the dungeon that is inside ("" if there is none), to change «Add» to «Change».
  const dungeonNameIn = (list, el) => { const m = dungeonsIn(list, el)[0]; return m ? App.game.uniqueName(list, m) : ""; };

  function sheetActions(list, el) {
    const def = App.content.estado.listas[list];
    const isLast = !!el && (App.game.last(list) || {}).id === el.id;
    const ctx = { el: withEffectiveFields(list, el), aqui: App.game.location(list) === el, ultimo: isLast, mazmorra: dungeonNameIn(list, el) };
    return ((def && def.acciones) || []).map((a, i) => [a, i]).filter(([a]) => {
      if (!a.si) return true;
      try { return !!N.expressions.evaluate(a.si, ctx); } catch (e) { return false; }
    }).map(([a, i]) => [a, i, isMain(a, ctx)]);
  }
  // Does the button of an action go in orange (recommended now)? `principal` is true/false or a condition, with the same
  // context as `si` (e.g. «Explore» only if the hex has no feature yet). Several can go in orange, or none.
  function isMain(a, ctx) {
    if (a.secundaria) return false;
    if (typeof a.principal === "string") { try { return !!N.expressions.evaluate(a.principal, ctx); } catch (e) { return false; } }
    return a.principal === true;
  }
  function renderSheetActions(list, el) {
    const l = sheetActions(list, el);
    if (!l.length) return "";
    // `con_nota` in some action (e.g. «Advance +1» of a thread): a text box below the buttons; what is written
    // reaches those actions as `entrada.nota` (the text of `con_nota` is what is seen in the empty box).
    const withNote = l.map(([a]) => a.con_nota).find(Boolean);
    // The title is given by the list (`acciones_titulo`, e.g. «Suggested rolls»); otherwise, «Actions» (not all the buttons roll something).
    const def = App.content.estado.listas[list];
    return '<h3>' + esc((def && def.acciones_titulo) || T("app.actions")) + '</h3><div class="sheet-actions-box"><p class="sheet-actions">' + l.map(([a, i, pr]) =>
      '<button type="button"' + (pr ? ' class="primary"' : "") + ' data-sheet-action="' + i + '" data-list="' + esc(list) + '" data-id="' + esc(el.id) + '" title="' + esc(plainDesc(a.descripcion)) + '">' + esc(a.texto) + "</button>").join(" ") + "</p>" +
      (withNote ? '<textarea class="action-note" rows="2" data-action-note placeholder="' + esc(typeof withNote === "string" ? withNote : T("app.note_optional")) + '" aria-label="' + T("app.note_for_the_button") + '"></textarea>' : "") + "</div>" +
      whatEachDoes(l.map(([a]) => a));
  }
  // Below the buttons of a sheet, a «? What each one does» that unfolds the `texto` and the `descripcion` of each one
  // (requested by the player: the little tooltip on hover goes unnoticed, and on a touch screen it does not appear). Open or closed,
  // it stays the same on all the sheets while the app is open.
  function whatEachDoes(buttons) {
    const l = buttons.filter((b) => b && b.descripcion);
    if (!l.length) return "";
    return '<details class="what-it-does"' + (App.whatItDoesOpen ? " open" : "") + "><summary>" + T("app.what_each_one_does") + "</summary><ul>" +
      l.map((b) => "<li><b>" + esc(b.texto || b.procedimiento || "") + "</b>: " + descHtml(b.descripcion) + "</li>").join("") + "</ul></details>";
  }
  document.addEventListener("toggle", (e) => {
    if (e.target && e.target.classList && e.target.classList.contains("what-it-does")) App.whatItDoesOpen = e.target.open;
  }, true);
  // The item becomes «the last one mentioned» of its list and, if the intent has a parameter of that list, it goes there
  // (so the tag shows it); a procedure receives it as `entrada.<como>` (if the action declares `como`).
  // `note`: what was written in the box below the buttons (it only reaches the actions with `con_nota`).
  function launchSheetAction(list, el, a, note) {
    const name = App.game.uniqueName(list, el);
    App.game.mention(list, name, el.id);
    // `ficha_lista` and `ficha_id`: which sheet it was launched from (e.g. an NPC created from a place can be written down there).
    const extra = { ficha_lista: list, ficha_id: el.id };
    if (a.con_nota && note && note.trim()) extra.nota = note.trim();
    const dg = dungeonNameIn(list, el);
    if (dg) extra.mazmorra = dg;   // the procedure knows which one it is (e.g. «Change dungeon»)
    const intent = a.intencion && !a.procedimiento ? intentOf(a.intencion, a.paquete) : null;
    if (intent) {
      for (const [k, def] of Object.entries(intent.parametros || {})) if (def.mencion && listOfMark(def.mencion) === list) extra[k] = name;
    } else if (a.como) { extra[a.como] = name; extra[a.como + "_id"] = el.id; }   // the id helps if there are two with the same name
    launchAction(Object.assign({}, a, { parametros: Object.assign({}, a.entrada || {}, a.parametros || {}) }), extra);
  }

  // `al_agregar` of a list ({ procedimiento, si, como }): when an item is added by hand («Add to…» or the panel's field),
  // if it meets `si` (expression with `el`), it becomes the last one mentioned and that procedure is run, which leaves its message in the
  // journal (e.g. a conflict created by hand shows its exchange buttons). It receives `lista`, `id` and `nombre`
  // (and, with `como`, also `entrada.<como>` and `entrada.<como>_id`, as in the actions of the sheet).
  function onAdd(list, el) {
    const aa = (App.content.estado.listas[list] || {}).al_agregar;
    if (!el || !U.isObject(aa) || !App.content.procedimientos[aa.procedimiento]) return;
    if (aa.si) { try { if (!N.expressions.evaluate(aa.si, { el: withEffectiveFields(list, el) })) return; } catch (e) { return; } }
    const name = App.game.uniqueName(list, el);
    App.game.mention(list, name, el.id);
    const entry = { texto: "", lista: list, id: el.id, nombre: name };
    if (aa.como) { entry[aa.como] = name; entry[aa.como + "_id"] = el.id; }
    runSteps(aa.procedimiento, entry, { texto: "", interpretacion: "" });
  }

  // Search of the Tables window: the tables whose name, topic (group) or synonyms have a word that starts like that.
  function findTables(q) {
    const words = U.normalizeText(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return Object.values(App.content.tablas).filter((t) => {
      const text = U.normalizeText([t.nombre, t.grupo || "", ...(t.sinonimos || [])].join(" "));
      const ws = text.split(/[^a-z0-9ñ]+/).filter(Boolean);
      return words.every((p) => ws.some((w) => w.startsWith(p)));
    });
  }
  function renderFoundTables(field) {
    const box = field.closest(".dialog, dialog, body").querySelector(".tables-found");
    if (!box) return;
    const l = findTables(field.value);
    box.hidden = !field.value.trim();
    box.innerHTML = !l.length ? '<p class="empty">' + T("app.no_table_matches") + "</p>" :
      "<ul>" + l.slice(0, 30).map((t) => '<li><a href="#" data-open-table="' + esc(t.id) + '">' + esc(t.nombre) + "</a>" + (t.grupo ? ' <small class="muted">' + esc(t.grupo) + "</small>" : "") + "</li>").join("") + "</ul>" +
      (l.length > 30 ? '<p class="muted"><small>' + T("app.and_more_type_something_more_precise", { x: (l.length - 30) }) + "</small></p>" : "");
  }

  // On the sheet of a dungeon (according to the pack's `mapa.mazmorra`): its plan of rooms and corridors.
  function renderSheetPlan(list, el) {
    return renderSheetRoom(list, el) + renderSheetSettlementPlan(list, el) + renderSheetInterior(list, el) + renderSheetDungeonPlan(list, el);
  }

  // ---- Plan of a settlement (optional; the engine is in js/settlement.js, the pack says how much of each thing in
  // `mapa.asentamiento` of the list: field of the size, field of the terrain, sizes, terrains and colors).
  // Returns { cfg, def, tamano, terreno } if the item can have a plan (its size is among those of the pack), otherwise null.
  function settlementInfo(list, el) {
    const def = App.content.estado.listas[list], cfg = def && def.mapa && def.mapa.asentamiento;
    if (!cfg || !N.settlement || !el) return null;
    const fields = withEffectiveFields(list, el).campos;
    const sizeId = String(fields[cfg.campo || "tamano"] || "");
    if (!sizeId || !(cfg.tamanos || {})[sizeId]) return null;
    return { cfg, def, tamano: sizeId, terreno: String(fields[cfg.terreno || "terreno"] || "") };
  }

  // The points of interest of a settlement: the places of its same list whose «inside» field (that of `capacidad.dentro`) names it.
  function settlementPoints(list, el, inf) {
    const inner = (inf.def.capacidad && inf.def.capacidad.dentro) || "dentro";
    const everyone = App.game.list(list).filter((x) => x.id !== el.id && String((x.campos || {})[inner] || "") === el.id);
    return { dentro: inner, liveOnes: everyone.filter((x) => !x.cerrado), tachados: everyone.filter((x) => x.cerrado) };
  }

  // Brings up to date the spaces of a settlement's plan (each point of interest that had none is given a free space at random;
  // those deleted, crossed out or moved elsewhere free theirs) and returns { inf, plano, pt, withoutPlace }, or null if it has no plan.
  function settlementSpaces(list, el) {
    const inf = settlementInfo(list, el), plan = inf && N.settlement.ofPlace(App.game.datos, el.id);
    if (!plan) return null;
    const pt = settlementPoints(list, el, inf);
    const r = N.settlement.sync(plan, pt.liveOnes.map((x) => x.id), pt.tachados.map((x) => x.id));
    if (r.cambio) App.game.save();
    return { inf, plano: plan, pt, withoutPlace: r.withoutPlace };
  }

  // After each change of the game: the new points of interest take their space and those that are gone leave it.
  function syncPlans() {
    // The interior plans of the places that were deleted (the crossed-out ones keep it).
    const dg = App.game && App.game.datos.mazmorras;
    if (dg && N.interior && App.content) {
      const ids = new Set(Object.keys(App.content.estado.listas).flatMap((lk) => App.game.list(lk).map((x) => x.id)));
      for (const m of dg.mapas.filter((x) => x.interior && !x.base && x.lugar && !ids.has(x.lugar))) N.interior.remove(App.game.datos, m.lugar);
      // The points of interest that were deleted leave their room.
      if (N.dungeon.forgetPoints(App.game.datos, (id) => ids.has(id))) App.game.save();
    }
    const st = App.game && App.game.datos.asentamientos;
    if (!st || !Array.isArray(st.planos) || !st.planos.length || !App.content) return;
    for (const pl of st.planos.slice()) {
      for (const [lk, def] of Object.entries(App.content.estado.listas)) {
        if (!def.mapa || !def.mapa.asentamiento) continue;
        const el = App.game.list(lk).find((x) => x.id === pl.lugar);
        if (el) { settlementSpaces(lk, el); break; }
      }
    }
  }

  // If the plan was left with another size or with a different number of spaces than the settlement allows now: a notice (otherwise, "").
  function settlementPlanNotice(list, el, inf, plan) {
    const cap = inf.def.capacidad ? App.game.capacity(list, el, inf.def) : null;
    const nSpaces = N.settlement.spaceNumbers(plan).length;
    const otherSize = plan.tamano && plan.tamano !== inf.tamano, otherCount = cap && cap.max !== nSpaces;
    if (!otherSize && !otherCount) return "";
    return T("app.the_plan_was_made_when_it_was", { fieldValueText: fieldValueText(inf.def, inf.cfg.campo || "tamano", plan.tamano || inf.tamano).toLowerCase(), nSpaces: nSpaces, x: (cap ? " " + T("app.and_it_now_holds_points_of_interest", { max: cap.max }) : "") });
  }

  // On the sheet of a point of interest (a place «inside» a settlement with a plan): which space of the plan it is in, and to change it.
  function renderSheetSpace(list, el) {
    const def = App.content.estado.listas[list], cap = def && def.capacidad;
    if (!cap || !N.settlement || !el) return "";
    const parentId = String((el.campos || {})[cap.dentro || "dentro"] || ""), parentItem = parentId && App.game.list(list).find((x) => x.id === parentId);
    const spaces = parentItem && settlementSpaces(list, parentItem);
    if (!spaces) return "";
    const AS = N.settlement, title = "<h3>" + T("app.space_on_the_plan_of", { visibleName: esc(visibleName(list, parentItem)) }) + "</h3>";
    if (el.cerrado) return title + '<p class="muted"><small>' + T("app.crossed_out_it_takes_up_no_space") + "</small></p>";
    const myTurn = AS.spaceOf(spaces.plano, el.id), occupies = {};
    for (const x of spaces.pt.liveOnes) { const n = AS.spaceOf(spaces.plano, x.id); if (n) occupies[n] = x; }
    const options = (myTurn ? "" : '<option value="" selected>' + T("app.no_space_the_plan_is_full") + "</option>") + AS.spaceNumbers(spaces.plano).map((n) => {
      const o = occupies[n];
      const txt = T("app.space", { n }) + (!o ? " " + T("app.free") : o.id === el.id ? " " + T("app.here") : " " + T("app.they_swap", { visibleName: visibleName(list, o) }));
      return '<option value="' + n + '"' + (n === myTurn ? " selected" : "") + ">" + esc(txt) + "</option>";
    }).join("");
    return title + '<p class="muted"><small>' + T("app.it_takes_up_a_space_on_the") + '</small></p><p><select data-st-space-of="' + esc(el.id) + '" data-list="' + esc(list) + '" data-parent="' + esc(parentItem.id) + '" aria-label="' + T("app.space_on_the_plan") + '">' + options + "</select> " +
      '<button type="button" data-st="abrir" data-list="' + esc(list) + '" data-id="' + esc(parentItem.id) + '" data-space="' + myTurn + '">' + T("app.see_on_the_plan") + "</button></p>";
  }

  function renderSheetSettlementPlan(list, el) {
    const inf = settlementInfo(list, el);
    if (!inf) return renderSheetSpace(list, el);
    const spaces = settlementSpaces(list, el), plan = spaces && spaces.plano;
    const title = inf.cfg.texto || T("app.settlement_plan");
    let state = T("app.it_has_no_plan_yet_it_is");
    if (plan) {
      const nSpaces = N.settlement.spaceNumbers(plan).length, nOccupied = spaces.pt.liveOnes.length - spaces.withoutPlace.length, notice = settlementPlanNotice(list, el, inf, plan);
      state = T("app.it_already_has_a_plan_of_space", { nTaken: nOccupied, nSpaces: nSpaces }) +
        (spaces.withoutPlace.length ? " " + T("app.left_out_for_lack_of_room", { withoutPlace: spaces.withoutPlace.map((id) => { const x = spaces.pt.liveOnes.find((v) => v.id === id); return esc(x ? visibleName(list, x) : id); }).join(", ") }) : "") +
        (notice ? '</p><p class="notice">' + esc(notice) : "");
    }
    return renderSheetSpace(list, el) + "<h3>" + esc(title) + "</h3><p>" + state + "</p>" +
      '<p><button type="button" data-st="' + (plan ? "abrir" : "generar") + '" data-list="' + esc(list) + '" data-id="' + esc(el.id) + '"' +
      titleAttribute(plan ? T("app.opens_the_drawing_of_the_settlement") : T("app.draws_the_settlement_according_to_its")) + ">" +
      (plan ? T("app.open_the_plan_2") : T("app.generate_plan")) + "</button></p>";
  }

  function generateSettlementPlan(list, el) {
    const inf = settlementInfo(list, el);
    if (!inf) return null;
    const AS = N.settlement;
    const cap = inf.def.capacidad ? App.game.capacity(list, el, inf.def) : null;
    const plan = AS.generate(AS.params(inf.cfg, inf.tamano, inf.terreno), cap ? cap.max : 0);
    plan.tamano = inf.tamano;
    plan.terreno = inf.terreno;
    // The player's tokens move to the new plan (if the plan is smaller, those that would be left outside go to the edge).
    const old = AS.ofPlace(App.game.datos, el.id);
    if (old && (old.fichas || []).length) {
      const den = (v) => Math.min(plan.lado - 0.5, Math.max(0.5, v));
      plan.fichas = old.fichas.map((q) => Object.assign({}, q, { x: den(q.x), y: den(q.y) }));
      plan.fsig = old.fsig;
    }
    AS.save(App.game.datos, el.id, plan);
    settlementSpaces(list, el);   // the points of interest already written down are placed in the new spaces
    App.game.save();
    return plan;
  }

  // ---- Interior plan of a point of interest (part 3 of the settlement plans; the engine is in js/interior.js, the pack
  // says which rooms each type has in `mapa.asentamiento.interiores` of the list). It is saved and seen like a dungeon plan.
  // Returns { lista, def, cfg } (of the list `list`, or of the first one that has it) or null.
  function interiorsConfig(list) {
    for (const [lk, def] of Object.entries(App.content.estado.listas || {})) {
      if (list && lk !== list) continue;
      const cfg = def.mapa && def.mapa.asentamiento && def.mapa.asentamiento.interiores;
      if (cfg && cfg.tipos) return { lista: lk, def, cfg };
    }
    return null;
  }
  // Can it have an interior plan? The items where the field of the type is seen (e.g. the type of point of interest, only in the
  // points of interest), except those inside a dungeon or another interior (those are a room of that plan).
  function canHaveInterior(list, el) {
    const ci = interiorsConfig(list);
    return !!(ci && N.interior && el && !parentWithPlan(list, el) && ci.def.campos && ci.def.campos[ci.cfg.campo] && visibleField(list, ci.cfg.campo, withEffectiveFields(list, el).campos));
  }
  // The settlement where a point of interest is (going up through «inside» until one with a size), its plan and the building it takes up.
  function buildingOf(list, el) {
    const def = App.content.estado.listas[list], inner = (def.capacidad && def.capacidad.dentro) || "dentro";
    let parentItem = el, info = null;
    for (let i = 0; i < 6 && parentItem; i++) {
      const pid = String((parentItem.campos || {})[inner] || "");
      parentItem = pid ? App.game.list(list).find((x) => x.id === pid) : null;
      if (parentItem && (info = settlementInfo(list, parentItem))) break;
    }
    if (!info) return { tamano: "" };
    const plan = N.settlement.ofPlace(App.game.datos, parentItem.id), n = plan && N.settlement.spaceOf(plan, el.id);
    const e = n && (plan.edificios || []).find((x) => x.destacado && x.espacio === n);
    return { tamano: info.tamano, plano: plan, building: e || null };
  }

  function renderSheetInterior(list, el) {
    if (!canHaveInterior(list, el)) return "";
    const r = N.interior.ofPlace(App.game.datos, el.id);
    if (!r) return "<h3>" + T("app.floor_plan") + "</h3><p>" + T("app.it_has_none_yet_it_is_optional") + '</p><p><button type="button" data-int="generar" data-list="' + esc(list) + '" data-id="' + esc(el.id) + '"' +
      titleAttribute(T("app.divides_the_building_into_rooms")) + ">" + T("app.generate_floor_plan") + "</button></p>";
    return "<h3>" + T("app.floor_plan") + "</h3><p>" + esc(r.resumen || "") + '</p><p><button type="button" data-int="abrir" data-list="' + esc(list) + '" data-id="' + esc(el.id) + '">' + T("app.open_the_floor_plan") + "</button> " +
      '<button type="button" data-int="otro" data-list="' + esc(list) + '" data-id="' + esc(el.id) + '"' + titleAttribute(T("app.rolls_another_interior_the_current_one")) + ">" + T("app.another_interior") + "</button></p>";
  }

  // Generates the interior (hidden, except the entrance room) and writes down in the journal what is at the entrance. For each room the
  // pack's procedure is run (name, what it is like, who is there): that of the others goes to the journal when they are revealed.
  async function generateInterior(list, el) {
    const ci = interiorsConfig(list), I = N.interior, data = App.game.datos;
    if (!ci || !I || App.busy) return null;
    const fields = withEffectiveFields(list, el).campos;
    const type = String(fields[ci.cfg.campo] || "") || N.packs.valueFromNotes(ci.def, ci.cfg.campo, el.notas);
    const ed = buildingOf(list, el), e = ed.building;
    I.remove(data, el.id);
    const res = I.generate(data, { nombre: visibleName(list, el), lugar: el.id, cfg: ci.cfg, tipo: type, tamano: ed.tamano, w: e ? e.w : 1, h: e ? e.h : 1, front: e ? I.front(ed.plano, e) : 2 });
    if (!res) return null;
    const root = res.raiz, gen = root.gen, ui = App.engine.ui;
    const nRooms = res.rooms.length;
    root.resumen = (type ? fieldValueText(ci.def, ci.cfg.campo, type) + " · " : "") + nRooms + (nRooms === 1 ? " " + T("app.room") : " " + T("app.rooms")) + (res.pisos > 1 ? " " + T("app.on_floors", { floors: res.pisos }) : "");
    let entry = null;
    App.busy = true;
    App.engine.ui = Object.assign({}, ui, { question: async () => null, context: async () => null });
    try {
      for (const h of res.rooms) {
        if (!ci.cfg.procedimiento || !App.content.procedimientos[ci.cfg.procedimiento]) break;
        const r = await App.engine.execute(ci.cfg.procedimiento, { habitacion: h.nombre, medidas: h.medidas, entrada: h.entrada, lugar: visibleName(list, el), ficha_lista: list, ficha_id: el.id });
        const x = { lineas: (r.lineas || []).filter((l) => l.tipo !== "ayuda"), rastro: { tiradas: r.tiradas || [], elegidos: r.elegidos || [] }, sugerencias: r.sugerencias || [] };
        if (h.g) Object.assign(gen.grupos[h.g - 1], x); else entry = x;
      }
    } finally { App.engine.ui = ui; App.busy = false; }
    const lines = [{ tipo: "mecanico", texto: T("app.floor_plan_of_you_come_in_through", { visibleName: visibleName(list, el), summary: root.resumen }) }]
      .concat(entry ? entry.lineas : []);
    register({ tipo: "jugada", texto: "", interpretacion: T("app.enter_3", { visibleName: visibleName(list, el) }), lineas: lines, sugerencias: entry ? entry.sugerencias : [], rastro: entry ? entry.rastro : undefined, revelado: true,
      mazmorra: { actualAntes: root.id, creados: [], pasos: {}, despues: { [root.id]: root.cambios || 0 }, desde: {} } });
    App.game.save();
    return root;
  }

  function openInterior(list, el) {
    const r = N.interior.ofPlace(App.game.datos, el.id);
    if (!r) return false;
    N.dungeon.state(App.game.datos).actual = r.id;
    App.dg = Object.assign(App.dg || {}, { manualZoom: false });
    dungeonDialog({ sel: null });
    return true;
  }

  // Click on a point of interest of the settlement's plan: it opens its interior; if it has none, it asks whether to generate it (if not, it opens its
  // sheet, and does not ask again about that place: it stays in the settlement's plan, `noPreguntar`).
  async function clickPointOfInterest(list, el, settlementPlan) {
    if (!canHaveInterior(list, el)) { editDialog(list, el.id); return; }
    if (openInterior(list, el)) return;
    const np = settlementPlan.noPreguntar = settlementPlan.noPreguntar || {};
    if (np[el.id] || !confirm(T("app.generate_the_floor_plan_of_ok_it", { visibleName: visibleName(list, el) }))) {
      if (!np[el.id]) { np[el.id] = true; App.game.save(); }
      editDialog(list, el.id);
      return;
    }
    if (await generateInterior(list, el)) openInterior(list, el);
  }

  const SHEET_HELP = T("app.tokens_can_always_be_dragged_to_delete");

  function settlementDialog(list, id, op) {
    const el = App.game.list(list).find((x) => x.id === id), inf = settlementInfo(list, el);
    const st = App.st = Object.assign({ zoom: null }, App.st && App.st.id === id ? App.st : {}, { id, lista: list, msg: "" }, op || {});
    const plan = inf && N.settlement.ofPlace(App.game.datos, id);
    const reopen = () => { if (App.game.list(list).some((x) => x.id === id)) settlementDialog(list, id); else return false; };
    if (!inf || !plan) { openSidePanel("asentamiento:" + id, T("app.plan"), '<div class="dlg-settlement"><h2>' + T("app.settlement_plan") + '</h2><p class="empty">' + T("app.this_place_has_no_plan") + "</p></div>", reopen); return; }
    const name = visibleName(list, el);
    const sizeText = fieldValueText(inf.def, inf.cfg.campo || "tamano", inf.tamano);
    const spaces = settlementSpaces(list, el), AS = N.settlement;
    const occupying = {};
    for (const x of spaces.pt.liveOnes) { const n = AS.spaceOf(plan, x.id); if (n) occupying[n] = visibleName(list, x); }
    const nSpaces = AS.spaceNumbers(plan).length, nOccupied = Object.keys(occupying).length;
    const sub = T("app.of_space_taken_by_points_of_interest", { sizeTxt: sizeText, nTaken: nOccupied, nSpaces: nSpaces });
    const notice = settlementPlanNotice(list, el, inf, plan);
    const colors = Object.assign({}, inf.cfg.colores || {}, ((inf.cfg.terrenos || {})[plan.terreno] || {}).colores || {});
    const W = plan.lado * N.settlement.C, z = st.zoom || 1;
    const P = st.panels = st.panels || {};
    const h = '<div class="dlg-settlement with-canvas"><div class="map-head"><h2>' + esc(name) + '</h2><span class="muted">' + esc(sub) + "</span>" +
      '<span class="dg-group"><button type="button" data-st="otro" data-list="' + esc(list) + '" data-id="' + esc(id) + '" title="' + T("app.rolls_a_new_plan_for_this_settlement") + '">' + T("app.another_plan") + "</button></span>" +
      '<span class="dg-group map-zoom"><button type="button" data-st="zoom" data-step="menos" title="' + T("app.zoom_out") + '" aria-label="' + T("app.zoom_out") + '">−</button> <span class="dg-zoom-txt">' + Math.round(z * 100) + '%</span> <button type="button" data-st="zoom" data-step="mas" title="' + T("app.zoom_in") + '" aria-label="' + T("app.zoom_in") + '">+</button> <button type="button" data-st="zoom" data-step="ajustar" title="' + T("app.show_the_whole_plan") + '">' + T("app.fit") + "</button></span></div>" +
      '<div class="map-panel" data-st-box="fichas"' + (P.fichas ? "" : " hidden") + ">" + tokensPanelHtml('data-st="ficha-nueva"', T("app.in_the_square")) + "</div>" +
      '<div class="map-panel" data-st-box="piezas"' + (P.pieces ? "" : " hidden") + ">" + settlementPiecesPanelHtml() + "</div>" +
      '<div class="map-panel" data-st-box="ayuda"' + (P.ayuda ? "" : " hidden") + '><p class="help">' + esc(((inf.cfg.ayuda || "") + " " + SHEET_HELP).trim()) + "</p></div>" +
      '<div class="map-panel" data-st-box="notas"' + (P.notas ? "" : " hidden") + ">" + (spaces.pt.liveOnes.length
        ? spaces.pt.liveOnes.map((x) => '<p class="st-pt-note"><b>' + esc(visibleName(list, x)) + '</b><textarea class="dg-player-note" rows="2" data-st-note="' + esc(x.id) + '" data-list="' + esc(list) + '" aria-label="' + T("app.notes_on", { visibleName: esc(visibleName(list, x)) }) + '" placeholder="' + T("app.notes_on_2", { visibleName: esc(visibleName(list, x)) }) + '">' + esc(x.notas || "") + "</textarea></p>").join("")
        : '<p class="empty">' + T("app.there_are_no_points_of_interest_yet") + "</p>") + "</div>" +
      (notice ? '<p class="notice">' + esc(notice) + "</p>" : "") +
      (st.piece ? '<p class="dg-msg dg-place" role="status">' + (st.piece.p.tipo === "terreno" ? T("app.tap_or_drag_on_the_plan_to") + " " : st.piece.p.tipo === "elegir" ? T("app.tap_a_building_to_select_it") + " " : st.piece.p.tipo === "quitar" ? T("app.tap_the_building_you_want_to_remove") + " " : T("app.tap_the_plan_where_this_goes") + " ") + "<b>" + esc(st.piece.nombre) + '</b>. <button type="button" data-st="pieza-no">' + (st.piece.p.tipo === "terreno" || st.piece.p.tipo === "quitar" || st.piece.p.tipo === "elegir" ? T("app.done") : T("app.cancel")) + "</button></p>" : "") +
      (st.msg ? '<p class="dg-msg" role="status">' + esc(st.msg) + "</p>" : "") +
      objectControls(plan, st) +
      // The player's tokens go on top of the drawing (inside the same svg, so that they move and scale with it).
      '<div class="st-canvas' + (st.piece ? " st-placing" + (st.piece.p.tipo === "terreno" ? " st-painting" : "") : "") + '">' + AS.svg(plan, { colores: colors, titulo: name, subtitle: sizeText, ancho: W * z, espacios: occupying, highlight: st.highlight || 0 }).replace(/<\/svg>$/, objectFrame(plan, st.osel) + tokensSvg(plan.fichas, AS.C, st.fsel) + "</svg>") + "</div></div>";
    const prior = $(".st-canvas"), pos = prior ? [prior.scrollLeft, prior.scrollTop] : null;
    openSidePanel("asentamiento:" + id, T("app.plan_2", { name: name }), h, reopen, () => {
      $("#side-extra").innerHTML = [["fichas", T("app.tokens"), T("app.add_and_delete_player_tokens")], ["piezas", T("app.pieces"), T("app.paint_the_terrain_and_place_houses")], ["notas", T("app.notes"), T("app.notes_on_each_point_of_interest")], ["ayuda", T("app.help"), T("app.how_to_use_the_plan")]]
        .map(([c, t, tt]) => '<button type="button" data-st-panel="' + c + '" aria-pressed="' + (P[c] ? "true" : "false") + '" title="' + tt + '">' + t + "</button>").join("");
    });
    const fresh = $(".st-canvas");
    if (fresh && pos) { fresh.scrollLeft = pos[0]; fresh.scrollTop = pos[1]; }
    if (!st.zoom) fitSettlement();
  }

  // Pieces for the settlement's plan (requested by the player, 2026-12-13): the terrain is painted; the buildings are placed and
  // then chosen to move them or change their size. The names of the terrain are the types of square the plan can draw.
  function settlementPieces() {
    return [
      [T("app.terrain"), [[".", T("app.grass")], ["=", T("app.street")], ["o", T("app.square")], ["~", T("app.water")], ["T", T("app.woods")], ["t", T("app.tree")], ["r", T("app.rock")], ["c", T("app.pond")]].map(([isLetter, n]) => ({ nombre: n, boton: n, p: { tipo: "terreno", isLetter } }))],
      [T("app.buildings"), [["casa", T("app.house")], ["carpa", T("app.tent")], ["espacio", T("app.point_of_interest")], ["cultivo", T("app.crops")], ["muelle", T("app.dock")]].map(([type, n]) => ({ nombre: n, boton: n, p: { tipo: type } }))],
      [T("app.tools"), [{ nombre: T("app.select"), boton: T("app.select_move_or_resize"), p: { tipo: "elegir" } }, { nombre: T("app.remove"), boton: T("app.remove"), p: { tipo: "quitar" } }]],
    ];
  }
  function settlementPiecesPanelHtml() {
    const armed = App.st && App.st.piece, hist = App.settlementHistory && App.st && App.settlementHistory[App.st.id];
    return '<div class="dg-pieces">' + settlementPieces().map(([group, ps], g) => '<p class="dg-bar"><b>' + esc(group) + "</b> " +
      ps.map((pz, i) => '<button type="button" data-st="pieza" data-g="' + g + '" data-i="' + i + '" aria-pressed="' + (armed && armed.nombre === pz.nombre ? "true" : "false") + '">' + esc(pz.boton) + "</button>").join(" ") + "</p>").join("") +
      '<p class="dg-bar"><button type="button" data-st="deshacer" title="' + T("app.undoes_the_last_thing_you_placed") + '"' + (hist && hist.length ? "" : " disabled") + ">" + T("app.undo") + "</button></p>" +
      '<details class="what-it-does"><summary>' + T("app.how_it_works") + '</summary><p class="help">' + T("app.terrain_is_painted_choose_it_and_tap") + "</p></details></div>";
  }
  const objectName = (ref, o) => ref.tipo === "cultivos" ? T("app.crops") : ref.tipo === "muelles" ? T("app.dock") : o.destacado ? T("app.space_point_of_interest", { space: o.espacio }) : o.forma === "carpa" ? T("app.tent") : T("app.house");
  // The chosen building: a frame in the drawing and, above, the buttons to move it, change its size or remove it.
  function objectFrame(plan, ref) {
    const AS = N.settlement, o = ref && AS.object(plan, ref), C = AS.C;
    if (!o) return "";
    let x0 = o.x, y0 = o.y, x1 = o.x + (o.w || 1), y1 = o.y + (o.h || 1);
    if (ref.tipo === "muelles") { const v = AS.DIR[o.d], fx = o.x + v[0] * (o.largo || 1), fy = o.y + v[1] * (o.largo || 1); x0 = Math.min(o.x, fx); y0 = Math.min(o.y, fy); x1 = Math.max(o.x, fx) + 1; y1 = Math.max(o.y, fy) + 1; }
    return '<rect class="st-sel" x="' + (x0 * C - 2) + '" y="' + (y0 * C - 2) + '" width="' + ((x1 - x0) * C + 4) + '" height="' + ((y1 - y0) * C + 4) + '" fill="none" stroke="#c2362b" stroke-width="2.5" stroke-dasharray="6 4"/>';
  }
  function objectControls(plan, st) {
    const AS = N.settlement, ref = st.osel, o = ref && AS.object(plan, ref);
    if (!o) return "";
    const axisX = ref.tipo === "muelles" ? AS.DIR[o.d][0] !== 0 : null;
    return '<p class="dg-move st-chosen">' + T("app.move_2", { objectName: esc(objectName(ref, o)) }) + " " + [["◀", -1, 0, T("app.to_the_left")], ["▲", 0, -1, T("app.up")], ["▼", 0, 1, T("app.down")], ["▶", 1, 0, T("app.to_the_right")]].map(([t, dx, dy, tt]) => '<button type="button" data-st="omover" data-dx="' + dx + '" data-dy="' + dy + '" title="' + T("app.one_square", { tt }) + '" aria-label="' + T("app.move_3", { tt }) + '">' + t + "</button>").join("") +
      ' <span class="dg-size">' + T("app.size") + " " + [["+x", "x", 1], ["−x", "x", -1], ["+y", "y", 1], ["−y", "y", -1]].map(([t, axis, k]) => {
        const no = axisX !== null && (axis === "x") !== axisX;
        return '<button type="button" data-st="otamano" data-axis="' + axis + '" data-change="' + k + '"' + (no ? ' disabled title="' + T("app.this_dock_runs_along_the", { x: (axisX ? T("app.width") : T("app.height")) }) + '"' : ' title="' + (ref.tipo === "muelles" ? (k > 0 ? T("app.one_square_longer") : T("app.one_square_shorter")) : k > 0 ? (axis === "x" ? T("app.one_square_wider_grows_to_the_right") : T("app.one_square_taller_grows_downwards")) : (axis === "x" ? T("app.one_square_narrower") : T("app.one_square_shorter_2"))) + '"') + ">" + t + "</button>";
      }).join("") + '</span> <button type="button" data-st="oquitar">' + T("app.remove") + '</button> <button type="button" data-st="olisto" title="' + T("app.deselects_it") + '">' + T("app.done") + "</button></p>";
  }
  // A tap on the settlement's plan with a chosen piece. The terrain is painted on pressing, see asPaint (also by dragging).
  function settlementCell(ev) {
    const svg = $(".st-canvas svg");
    if (!svg || !svg.getScreenCTM()) return null;
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [Math.floor(q.x / N.settlement.C), Math.floor(q.y / N.settlement.C)];
  }
  function settlementStep(plan) {
    const h = (App.settlementHistory = App.settlementHistory || {}), stack = (h[App.st.id] = h[App.st.id] || []);
    stack.push(N.settlement.snapshot(plan));
    if (stack.length > 30) stack.shift();
  }
  function useSettlementPiece(ev) {
    const AS = N.settlement, st = App.st, pl = st && AS.ofPlace(App.game.datos, st.id), pz = st && st.piece, c = settlementCell(ev);
    if (!pl || !pz || !c) return;
    const [x, y] = c, repaint = (op) => settlementDialog(st.lista, st.id, op);
    if (pz.p.tipo === "elegir") { const ref = AS.objectAt(pl, x, y); repaint({ osel: ref, msg: ref ? "" : T("app.there_is_no_building_there") }); return; }
    if (pz.p.tipo === "quitar") {
      const ref = AS.objectAt(pl, x, y);
      if (!ref) { repaint({ msg: T("app.there_is_no_building_there") }); return; }
      const nm = objectName(ref, AS.object(pl, ref));
      settlementStep(pl); AS.removeObject(pl, ref); App.game.save();
      repaint({ osel: null, msg: T("app.removed", { nm2: nm.toLowerCase() }) });
      return;
    }
    settlementStep(pl);
    const r = AS.place(pl, pz.p, x, y);
    if (r.error) { App.settlementHistory[st.id].pop(); repaint({ msg: r.error }); return; }
    App.game.save();
    repaint({ piece: null, osel: r.ref, msg: T("app.done_use_the_buttons_above_the_plan", { name: pz.nombre.toLowerCase() }) });
  }

  // The text of a value of a field with options (e.g. «pueblo» → «Pueblo»); if it is not among the options, the value as is.
  function fieldValueText(def, field, value) {
    const d = def && def.campos && def.campos[field];
    const v = d && (d.valores || []).find((x) => U.isObject(x) && String(x.id) === String(value));
    return v ? String(v.texto || value) : String(value || "");
  }

  function fitSettlement() {
    const l = $(".st-canvas"), sv = l && l.querySelector("svg");
    if (!sv || !App.st) return;
    const vb = sv.viewBox.baseVal;
    const z = Math.min(2, Math.max(0.2, Math.min((l.clientWidth - 4) / vb.width, (l.clientHeight - 4) / vb.height)));
    settlementDialog(App.st.lista, App.st.id, { zoom: z });
  }

  function renderSheetDungeonPlan(list, el) {
    const def = App.content.estado.listas[list], cond = def && def.mapa && def.mapa.mazmorra;
    if (!cond || !N.dungeon || !(cond.valores || []).includes(String((el.campos || {})[cond.campo] || ""))) return "";
    const m = N.dungeon.ofPlace(App.game.datos, el, false);
    const n = m ? m.elementos.length : 0;
    return "<h3>" + T("app.dungeon_plan") + "</h3><p>" + (n ? T("app.room_s_corridor_s_or_staircase_s", { n }) : T("app.nothing_has_been_drawn_yet")) + " " + T("app.room_and_corridor_rolls_are_drawn_here") + "</p>" +
      '<p><button type="button" data-dg="ficha" data-list="' + esc(list) + '" data-id="' + esc(el.id) + '">' + T("app.open_the_plan_3") + "</button></p>";
  }

  // ---- Points of interest in a dungeon (requested by the player, 2026-12-16): a place «inside» a dungeon (or a point of
  // interest with an interior plan) is linked to one of its rooms, corridors or stairs (the engine saves it in the item, see
  // N.dungeon.linkPoint). The pack says which data the place carries in `mapa.mazmorra.puntos` of the list: `campos` (e.g. the
  // type of place) and `dentro` (the field that names the place outside).
  function dungeonPointsConfig(list) {
    const def = App.content.estado.listas[list], p = def && def.mapa && def.mapa.mazmorra && def.mapa.mazmorra.puntos;
    return p ? { campos: p.campos || {}, dentro: p.dentro || (def.capacidad && def.capacidad.dentro) || "dentro" } : null;
  }
  // The entrance plan of a place outside: that of its dungeon (according to `mapa.mazmorra`) or its interior plan. null if it has none.
  function parentPlan(list, parentItem) {
    if (!parentItem || !N.dungeon) return null;
    const data = App.game.datos, def = App.content.estado.listas[list], cond = def && def.mapa && def.mapa.mazmorra;
    const isDungeonItem = cond && (cond.valores || []).includes(String(withEffectiveFields(list, parentItem).campos[cond.campo] || ""));
    return N.dungeon.planOfPlace(data, parentItem.id) || (isDungeonItem ? N.dungeon.ofPlace(data, parentItem, false) : null);
  }
  // The place outside (that of «inside») of an item, and its plan, if it has one: { padre, plano } or null.
  function parentWithPlan(list, el) {
    const cfg = dungeonPointsConfig(list);
    const pid = cfg && el ? String((el.campos || {})[cfg.dentro] || "") : "", parentItem = pid && App.game.list(list).find((x) => x.id === pid);
    const plan = parentItem && parentPlan(list, parentItem);
    return plan ? { parentItem: parentItem, plano: plan } : null;
  }
  // A place just written down while you are in a dungeon (the last place mentioned, `before`, is the dungeon or something linked to
  // it): it is left inside the dungeon, with the data of `mapa.mazmorra.puntos`, and linked to where «You are here». If it already brings
  // another type or another «inside», it is not touched. Returns «S2 of «Cave»» (for the notice) or "".
  function linkIfInDungeon(list, el, before) {
    const cfg = dungeonPointsConfig(list), DG = N.dungeon, data = App.game.datos;
    if (!cfg || !el || !before || before.id === el.id) return "";
    const linked = DG.pointOf(data, before.id);
    const root = DG.root(data, parentPlan(list, before) || (linked && linked.mapa));
    const a = root && root.aqui, map = a && DG.find(data, a.mapa), hereId = map && DG.here(data, map);
    if (!hereId || !root.lugar) return "";
    const fields = el.campos || {}, free = (k, v) => !String(fields[k] || "") || String(fields[k]) === String(v);
    if (!Object.entries(cfg.campos).every(([k, v]) => free(k, v)) || !free(cfg.dentro, root.lugar)) return "";
    App.game.edit(list, el.id, { campos: Object.assign({}, fields, cfg.campos, { [cfg.dentro]: root.lugar }) });
    DG.linkPoint(data, el.id, map.id, hereId);
    const e = map.elementos.find((x) => x.id === hereId);
    return (e ? e.etiqueta : "") + " " + T("app.of_3", { name: root.nombre.replace(/ · .*$/, "") });
  }
  // The (living) places linked to an element of the plan: [{ lista, el }].
  function itemPoints(e) {
    const ids = (e && e.puntos) || [], r = [];
    if (!ids.length) return r;
    for (const lk of Object.keys(App.content.estado.listas)) for (const x of App.game.list(lk)) if (ids.includes(x.id) && !x.cerrado) r.push({ lista: lk, el: x });
    return r;
  }
  // On the sheet of a point of interest inside a dungeon: which room it is in, and to change it.
  function renderSheetRoom(list, el) {
    const pp = parentWithPlan(list, el);
    if (!pp) return "";
    const DG = N.dungeon, data = App.game.datos, root = DG.root(data, pp.plano), interior = !!root.interior;
    const title = "<h3>" + (interior ? T("app.room_2") : T("app.room_3")) + " " + T("app.on_the_plan_of", { visibleName: esc(visibleName(list, pp.parentItem)) }) + "</h3>";
    const p = DG.pointOf(data, el.id), myTurn = p && DG.root(data, p.mapa) === root ? p.mapa.id + "|" + p.el.id : "";
    const levels = DG.levels(data, root), severalOnes = levels.length > 1;
    const levelName = (n) => interior ? N.interior.floorName(n) : DG.levelName(n);
    const type = { sala: interior ? T("app.room") : T("app.room_4"), pasillo: T("app.corridor"), escalera: T("app.stairs") };
    let options = '<option value=""' + (myTurn ? "" : " selected") + ">" + T("app.none_2") + "</option>";
    for (const m of levels) {
      const vis = DG.view(data, m), els = vis.elementos.filter((e) => !e.off && !e.sigue);
      if (myTurn && myTurn.startsWith(m.id + "|") && !els.some((e) => m.id + "|" + e.id === myTurn)) els.push(p.el);
      if (!els.length) continue;
      const ops = els.map((e) => '<option value="' + esc(m.id + "|" + e.id) + '"' + (m.id + "|" + e.id === myTurn ? " selected" : "") + ">" + esc(e.etiqueta + " (" + type[e.tipo] + ")") + "</option>").join("");
      options += severalOnes ? '<optgroup label="' + esc(levelName(m.nivel || 0).replace(/^./, (c) => c.toUpperCase())) + '">' + ops + "</optgroup>" : ops;
    }
    return title + '<p class="muted"><small>' + (el.cerrado ? T("app.crossed_out_it_is_no_longer_shown") + " " : "") + T("app.shown_in_gold_on_the_plan_choose") + "</small></p>" +
      '<p><select data-dg-point-of="' + esc(el.id) + '" aria-label="' + T("app.room_on_the_plan") + '">' + options + "</select> " +
      (myTurn ? '<button type="button" data-dg="ver-punto" data-id="' + esc(el.id) + '">' + T("app.see_on_the_plan_2") + "</button>" : "") + "</p>";
  }

  // On the sheet of an item: what is «inside» it, that is, every item of any list whose field
  // points to this one (Places → «Inside of», NPCs → «Place», etc.). Each one is a link to its sheet.
  function renderSheetContent(list, el) {
    const listDef = App.content.estado.listas[list];
    const cap = listDef && listDef.capacidad ? App.game.capacity(list, el, listDef) : null;
    const capacityHtml = cap ? "<h3>" + T("app.of_4", { text: esc(listDef.capacidad.texto || T("app.capacity")), used: cap.usados, max: cap.max }) + "</h3><p class=\"muted\"><small>" +
      (cap.llena ? T("app.it_is_full_to_add_another_first") : T("app.left_the_ones_you_cross_out_no", { free: cap.libres })) + "</small></p>" : "";
    const groups = [];
    for (const [lk, def] of Object.entries(App.content.estado.listas)) {
      for (const [field, d] of Object.entries(def.campos || {})) {
        if (d.lista !== list) continue;
        const items = App.game.list(lk).filter((x) => {
          if (lk === list && x.id === el.id) return false;
          const v = (x.campos || {})[field];
          return Array.isArray(v) ? v.includes(el.id) : v === el.id;
        });
        if (items.length) groups.push({ lk, campo: field, texto: d.texto || field, items });
      }
    }
    if (!groups.length) return capacityHtml;
    return capacityHtml + "<h3>" + T("app.inside", { visibleName: esc(visibleName(list, el)) }) + "</h3>" + groups.map((g) =>
      '<p class="muted"><small>' + esc(listText(g.lk)) + " · " + esc(g.texto) + "</small></p><ul>" +
      g.items.map((x) => '<li><a href="#" class="mention tag" data-see-tag="' + esc(g.lk) + '" data-id="' + esc(x.id) + '" title="' + T("app.open_the_sheet") + '">' + esc(visibleName(g.lk, x)) + "</a></li>").join("") + "</ul>").join("");
  }

  function editDialog(list, id) {
    const el = App.game.list(list).find((x) => x.id === id);
    if (!el) return false;
    const def = App.content.estado.listas[list];
    if (!def) return false;
    const reg0 = def.registro;
    const reg = reg0 && reg0.texto ? reg0 : null;
    const name = visibleName(list, el);
    const msg = App.side.sheetMsg === list + ":" + id ? '<p class="sheet-msg" role="status">' + T("app.saved") + "</p>" : "";
    App.side.sheetMsg = null;
    openSidePanel("ficha:" + list + ":" + id, name, '<h2 class="sheet-title' + (el.cerrado ? " closed" : "") + '"><span class="name">' + esc(name) + '</span> <small class="muted">' + esc(def.texto || list) + (el.cerrado ? " · " + T("app.crossed_out_3") : "") + "</small></h2>" + msg + (el.escena || el.diario ? '<p class="muted"><small>' + T("app.appeared_in_scene", { scene: esc(el.escena || "?"), journalLink: journalLink(el.diario, el.escena) }) + "</small></p>" : "") + '<form id="edit-form" data-list="' + esc(list) + '" data-id="' + esc(id) + '">' +
      "<label>" + T("app.name") + '<input name="nombre" value="' + esc(el.nombre) + '" required></label>' +
      selectableFields(list).map(([k, d]) => d.tipo === "varios" || d.tipo === "relaciones" ? fieldSelect(k, d, (el.campos || {})[k], "", false, { lista: list, id }) : "<label" + (visibleField(list, k, el.campos) ? "" : " hidden") + ">" + esc(d.texto || k) + fieldSelect(k, d, effectiveValue(list, el.campos, k), showAttr(list, k, el.campos), false, { lista: list, id }) + "</label>" + whatValuesDo(d)).join("") +
      "<label>" + T("app.notes") + '<textarea name="notas" rows="3">' + esc(el.notas) + "</textarea></label>" +
      renderInJournal(list, el) +
      '<button class="primary">' + T("app.save") + '</button> <button type="button" data-remove-item>' + T("app.delete_for_good") + "</button></form>" +
      renderSheetActions(list, el) + (reg ? renderLog(list, el, reg) : "") + renderSheetContent(list, el) + renderSheetPlan(list, el) + renderSheetConnections(list, el) + renderNamingNotes(list, el),
      () => editDialog(list, id));
  }

  // When someone is checked in a «varios» field (allies, enemies…), it offers to check the reverse too: on the other's sheet,
  // the equivalent field (same name, or same type of connection) for the item being edited.
  // In a «relaciones» field (a level with each one), it offers the same level on the other side (accion "fijar"); going back to the default
  // level is only offered if the other side was the same as here. With `onlyOneSide` (checking the whole game), only what
  // has no data on the other side: relationships that differ on each side may be on purpose.
  function relationReciprocals(list, id, k, d, before, after, onlyOneSide) {
    const defs = App.content.estado.listas, res = [];
    const pre = U.isObject(before[k]) ? before[k] : {}, act = U.isObject(after[k]) ? after[k] : {};
    const def0 = String(d.defecto || "");
    const ids = Array.from(new Set(Object.keys(pre).concat(Object.keys(act))));
    const yo = App.game.list(list).find((x) => x.id === id) || {};
    for (const l of d.listas || []) {
      const dl = (defs[l] && defs[l].campos) || {};
      const ck = dl[k] && dl[k].tipo === "relaciones" && (dl[k].listas || []).includes(list) ? k
        : Object.keys(dl).find((x) => dl[x].tipo === "relaciones" && (dl[x].listas || []).includes(list)) || null;
      if (!ck) continue;
      const d0 = String(dl[ck].defecto || "");
      for (const nid of ids) {
        const old = relationLevel(d, pre, nid), fresh = relationLevel(d, act, nid);
        if (old === fresh) continue;
        const t = App.game.list(l).find((x) => x.id === nid);
        if (!t || (l === list && nid === id) || (fresh !== def0 && t.cerrado)) continue;
        const current = relationLevel(dl[ck], (t.campos || {})[ck], id);
        if (current === fresh || (fresh === def0 && current !== old) || (onlyOneSide && current !== d0)) continue;
        res.push({ lista: l, id: nid, campo: ck, accion: "fijar", valor: fresh, nivel: levelText(dl[ck], fresh), texto: dl[ck].texto || ck, nombre: visibleName(l, t), origen: id, originName: visibleName(list, yo) });
      }
    }
    return res;
  }

  function possibleReciprocals(list, id, before, after, onlyOneSide) {
    const defs = App.content.estado.listas;
    const res = [];
    for (const [k, d] of Object.entries((defs[list] && defs[list].campos) || {})) {
      if (d.tipo === "relaciones") { res.push(...relationReciprocals(list, id, k, d, before, after, onlyOneSide)); continue; }
      if (d.tipo !== "varios") continue;
      const priors = Array.isArray(before[k]) ? before[k] : [];
      const currentOnes = Array.isArray(after[k]) ? after[k] : [];
      const changes = currentOnes.filter((x) => priors.indexOf(x) < 0).map((x) => [x, "agregar"])
        .concat(priors.filter((x) => currentOnes.indexOf(x) < 0).map((x) => [x, "quitar"]));
      for (const l of d.listas || []) {
        const dl = (defs[l] && defs[l].campos) || {};
        let ck = dl[k] && dl[k].tipo === "varios" && (dl[k].listas || []).includes(list) ? k : null;
        if (!ck && d.conexion) ck = Object.keys(dl).find((x) => dl[x].tipo === "varios" && (dl[x].listas || []).includes(list) && dl[x].conexion && dl[x].conexion.tipo === d.conexion.tipo) || null;
        if (!ck) continue;
        for (const [nid, action] of changes) {
          const t = App.game.list(l).find((x) => x.id === nid);
          if (!t || (action === "agregar" && t.cerrado) || (l === list && nid === id)) continue;
          const ya = (t.campos || {})[ck];
          const thisOne = Array.isArray(ya) && ya.includes(id);
          if ((action === "agregar") === thisOne) continue;   // on the other side it already matches
          res.push({ lista: l, id: nid, campo: ck, accion: action, texto: dl[ck].texto || ck, nombre: visibleName(l, t), origen: id, originName: visibleName(list, App.game.list(list).find((x) => x.id === id) || {}) });
        }
      }
    }
    return res;
  }

  // Checks the whole game: what is checked on one side and missing on the other (as if each sheet were saved again).
  function unpaired() {
    const res = [];
    for (const lk of Object.keys(App.content.estado.listas)) {
      for (const e of App.game.list(lk)) {
        if (e.cerrado) continue;
        res.push(...possibleReciprocals(lk, e.id, {}, e.campos || {}, true));
      }
    }
    return res;
  }

  function reviewMatchedDialog() {
    const recip = unpaired();
    if (!recip.length) { openDialog("<h2>" + T("app.check_matching_relationships") + '</h2><p class="help">' + T("app.everything_matches_there_are_no_one") + '</p><button type="button" data-close-dialog>' + T("app.close") + "</button>"); return; }
    openDialog("<h2>" + T("app.check_matching_relationships") + '</h2><form id="reciprocal-form" data-list="" data-id="">' +
      '<p class="help">' + T("app.these_relationships_are_only_on_one") + "</p>" +
      recip.map((r) => '<label class="several-op"><input type="checkbox" name="recip" checked value="' + esc(JSON.stringify([r.lista, r.id, r.campo, r.accion, r.origen, r.valor])) + '"> ' +
        T("app.on_the_sheet_of", { name: esc(r.nombre) }) + " " + (r.accion === "fijar" ? T("app.mark_as_in", { originName: esc(r.originName), level: esc(r.nivel), text: esc(r.texto) })
          : T("app.add_to_2", { originName: esc(r.originName), text: esc(r.texto) })) + "</label>").join("") +
      '<div class="row"><button class="primary">' + T("app.update") + '</button> <button type="button" data-close-dialog>' + T("app.leave_it_as_it_is") + "</button></div></form>");
  }

  function reciprocalsDialog(list, id, recip) {
    const el = App.game.list(list).find((x) => x.id === id);
    const yo = el ? visibleName(list, el) : T("app.this_element");
    openDialog("<h2>" + T("app.apply_the_change_to_the_other_sheet") + '</h2><form id="reciprocal-form" data-list="' + esc(list) + '" data-id="' + esc(id) + '">' +
      '<p class="help">' + T("app.you_changed_the_relationships_or", { self: esc(yo) }) + "</p>" +
      recip.map((r) => '<label class="several-op"><input type="checkbox" name="recip" checked value="' + esc(JSON.stringify([r.lista, r.id, r.campo, r.accion, null, r.valor])) + '"> ' +
        T("app.on_the_sheet_of", { name: esc(r.nombre) }) + " " + (r.accion === "fijar" ? T("app.mark_as_in_2", { self: esc(yo), level: esc(r.nivel), text: esc(r.texto) }) : r.accion === "agregar" ? T("app.add_to_3", { self: esc(yo), text: esc(r.texto) }) : T("app.remove_from", { self: esc(yo), text: esc(r.texto) })) + "</label>").join("") +
      '<div class="row"><button class="primary">' + T("app.update") + '</button> <button type="button" data-close-dialog>' + T("app.leave_it_as_it_is") + "</button></div></form>");
  }

  // ---------- Connections: the mind map of the game ----------
  // It joins items of the lists (NPCs, places, threads, PCs…) with a strength from 1 to 5 and a type. The logic is in
  // js/connections.js; here they are only drawn and edited. It is useful, for example, to think of «the most logical NPC» for something:
  // the neighbors of an item are seen ordered by strength, and «Choose one» rolls a die weighted by that strength.

  const CX = N.connections;
  const LIST_COLORS = ["#d08a5a", "#7fc4e4", "#9ad07f", "#d9c35f", "#c79be0", "#e08f9c", "#8fd1c4"];

  function refKey(r) { return r.lista + ":" + r.id; }
  function readRef(t) { const i = String(t || "").indexOf(":"); return i < 0 ? null : { lista: t.slice(0, i), id: t.slice(i + 1) }; }
  function refName(r) {
    const el = CX.item(App.game, r);
    return el ? visibleName(r.lista, el) : T("app.deleted");
  }
  function listText(l) { const d = App.content.estado.listas[l]; return (d && d.texto) || l; }
  function listColor(l) { return LIST_COLORS[Math.max(0, Object.keys(App.content.estado.listas).indexOf(l)) % LIST_COLORS.length]; }
  function points(f) { return "●".repeat(f) + "○".repeat(CX.MAX_STRENGTH - f); }

  function allConnections() { return CX.all(App.game, App.content); }

  // All the items that can be connected, grouped by list, as <option value="lista:id">.
  function itemOptions(selected, exclude) {
    let h = "";
    for (const [lk, def] of Object.entries(App.content.estado.listas)) {
      const items = App.game.list(lk).filter((e) => !e.cerrado && !(exclude && exclude.lista === lk && exclude.id === e.id));
      if (!items.length) continue;
      h += '<optgroup label="' + esc(def.texto || lk) + '">' + items.map((e) => '<option value="' + esc(lk + ":" + e.id) + '"' + (lk + ":" + e.id === selected ? " selected" : "") + ">" + esc(visibleName(lk, e)) + "</option>").join("") + "</optgroup>";
    }
    return h;
  }

  function renderConnectionsSection() {
    if (searchWords().length) return "";
    const all = allConnections();
    const cont = '<p class="help">' + (all.length ? T("app.connection_s_between_elements", { nAll: all.length }) : T("app.there_are_no_connections_yet")) + " " + T("app.they_are_made_on_the_map_or") + "</p>" +
      '<button type="button" data-cn="abrir" title="' + T("app.see_the_mind_map_connect_elements_and") + '">' + T("app.open_the_relationship_map") + "</button> " +
      '<button type="button" data-cn="emparejar" title="' + T("app.looks_for_one_sided_relationships") + '">' + T("app.check_matching_relationships") + "</button>";
    return panelSection("conexiones", T("app.connections"), cont, { cls: "conexiones", collapsedOne: true, resumen: all.length ? String(all.length) : "",
      titulo: T("app.mind_map_which_elements_are_related") });
  }

  // On the sheet of an item: its strongest connections and a way into the map.
  function renderSheetConnections(list, el) {
    const node = { lista: list, id: el.id };
    const neighb = CX.neighbors(allConnections(), node, refName);
    return "<h3>" + T("app.connections") + "</h3>" + (neighb.length
      ? '<ul class="cn-sheet">' + neighb.slice(0, 8).map((v) => '<li><span class="cn-points" title="' + esc(CX.STRENGTH_NAMES[v.conexion.fuerza]) + '">' + points(v.conexion.fuerza) + "</span> " + esc(refName(v.con)) +
        (v.conexion.tipo ? ' <small class="muted">' + esc(v.conexion.tipo) + "</small>" : "") + "</li>").join("") + (neighb.length > 8 ? '<li class="muted">' + T("app.and_more", { x: (neighb.length - 8) }) + "</li>" : "") + "</ul>"
      : '<p class="empty">' + T("app.no_connections_yet") + "</p>") +
      '<p><button type="button" data-cn="abrir" data-list="' + esc(list) + '" data-id="' + esc(el.id) + '">' + T("app.open_the_relationship_map") + "</button></p>";
  }

  // Positions of the centered map: the item in the middle, its neighbors in an oval and, with two hops, the neighbors of the neighbors.
  function arrangeCenter(center, all, depth) {
    const W = 760, H = 560, cx = W / 2, cy = H / 2;
    const pos = new Map();
    pos.set(refKey(center), { ref: center, x: cx, y: cy, center: true });
    const v1 = CX.neighbors(all, center, refName).slice(0, 18);
    const n = v1.length;
    v1.forEach((v, i) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, n);
      pos.set(refKey(v.con), { ref: v.con, x: cx + 190 * Math.cos(ang), y: cy + 130 * Math.sin(ang), ang });
    });
    if (depth >= 2) {
      let total = 0;
      for (const p of Array.from(pos.values()).filter((q) => !q.center)) {
        const children = CX.neighbors(all, p.ref, refName).filter((v) => !pos.has(refKey(v.con))).slice(0, 5);
        children.forEach((v, j) => {
          if (total >= 24 || pos.has(refKey(v.con))) return;
          total++;
          const ang = p.ang + (j - (children.length - 1) / 2) * (0.5 / Math.max(1, Math.sqrt(n / 3)));
          pos.set(refKey(v.con), { ref: v.con, x: cx + 320 * Math.cos(ang), y: cy + 225 * Math.sin(ang), ang });
        });
      }
    }
    for (const p of pos.values()) { p.x = Math.min(W - 70, Math.max(70, p.x)); p.y = Math.min(H - 25, Math.max(25, p.y)); }
    return { W, H, pos };
  }

  // The whole map: a simple layout by forces (the connected ones attract each other, all of them repel each other). Deterministic: without randomness.
  function arrangeAll(all) {
    const W = 760, H = 560;
    const nodes = new Map();
    for (const c of all) for (const r of [c.a, c.b]) if (!nodes.has(refKey(r))) nodes.set(refKey(r), { ref: r });
    const list = Array.from(nodes.values());
    list.forEach((p, i) => { const ang = (2 * Math.PI * i) / list.length; p.x = W / 2 + 230 * Math.cos(ang); p.y = H / 2 + 170 * Math.sin(ang); });
    for (let it = 0; it < 220; it++) {
      for (const p of list) { p.fx = 0; p.fy = 0; }
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < 1) { dx = 1; dy = 0; d2 = 1; }
        const d = Math.sqrt(d2), f = 5200 / d2;
        a.fx += (dx / d) * f; a.fy += (dy / d) * f; b.fx -= (dx / d) * f; b.fy -= (dy / d) * f;
      }
      for (const c of all) {
        const a = nodes.get(refKey(c.a)), b = nodes.get(refKey(c.b));
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = (d - 110) * 0.012 * c.fuerza;
        a.fx += (dx / d) * f; a.fy += (dy / d) * f; b.fx -= (dx / d) * f; b.fy -= (dy / d) * f;
      }
      for (const p of list) {
        p.fx += (W / 2 - p.x) * 0.004; p.fy += (H / 2 - p.y) * 0.004;
        p.x = Math.min(W - 70, Math.max(70, p.x + Math.max(-12, Math.min(12, p.fx))));
        p.y = Math.min(H - 25, Math.max(25, p.y + Math.max(-12, Math.min(12, p.fy))));
      }
    }
    return { W, H, pos: nodes };
  }

  function crop(t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1) + "…" : t; }

  function connectionsSvg(dis, all, center) {
    // It is framed to what there is (with a minimum), so that few items do not end up small on the canvas.
    const ps = Array.from(dis.pos.values());
    const x0 = Math.min(...ps.map((p) => p.x)) - 90, x1 = Math.max(...ps.map((p) => p.x)) + 90;
    const y0 = Math.min(...ps.map((p) => p.y)) - 40, y1 = Math.max(...ps.map((p) => p.y)) + 40;
    const vw = Math.max(420, x1 - x0), vh = Math.max(300, y1 - y0);
    let s = '<svg class="cn-map" viewBox="' + ((x0 + x1) / 2 - vw / 2).toFixed(0) + " " + ((y0 + y1) / 2 - vh / 2).toFixed(0) + " " + vw.toFixed(0) + " " + vh.toFixed(0) + '" role="img" aria-label="' + T("app.relationship_map") + '">';
    for (const c of all) {
      const a = dis.pos.get(refKey(c.a)), b = dis.pos.get(refKey(c.b));
      if (!a || !b) continue;
      const color = CX.colorOfType(c.tipo), thickness = 1 + c.fuerza * 1.6;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      s += '<g class="cn-line"><title>' + esc(T("app.intensity", { refName: refName(c.a), refName2: refName(c.b), type: (c.tipo || T("app.no_type")), strength: c.fuerza, x: CX.STRENGTH_NAMES[c.fuerza] })) + "</title>" +
        '<line x1="' + a.x.toFixed(1) + '" y1="' + a.y.toFixed(1) + '" x2="' + b.x.toFixed(1) + '" y2="' + b.y.toFixed(1) + '" stroke="' + color + '" stroke-width="' + thickness.toFixed(1) + '" stroke-linecap="round" opacity=".8"/>' +
        '<text x="' + mx.toFixed(1) + '" y="' + (my + 4).toFixed(1) + '" class="cn-strength" text-anchor="middle">' + c.fuerza + "</text></g>";
    }
    for (const p of dis.pos.values()) {
      const t = crop(refName(p.ref), 20), w = Math.max(60, t.length * 7.4 + 18);
      const isCenter = center && refKey(center) === refKey(p.ref);
      s += '<g class="cn-node' + (isCenter ? " center" : "") + '" data-cn-node="' + esc(refKey(p.ref)) + '" tabindex="0"><title>' + esc(T("app.click_to_center", { listCaption: listText(p.ref.lista), refName: refName(p.ref) })) + "</title>" +
        '<rect x="' + (p.x - w / 2).toFixed(1) + '" y="' + (p.y - 13).toFixed(1) + '" width="' + w.toFixed(1) + '" height="26" rx="13" stroke="' + listColor(p.ref.lista) + '" stroke-width="' + (isCenter ? 3 : 1.8) + '"/>' +
        '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 4.5).toFixed(1) + '" text-anchor="middle">' + esc(t) + "</text></g>";
    }
    return s + "</svg>";
  }

  function defaultItem(all) {
    const tally = new Map();
    for (const c of all) for (const r of [c.a, c.b]) tally.set(refKey(r), (tally.get(refKey(r)) || 0) + 1);
    let best = null;
    for (const [k, n] of tally) if (!best || n > best.n) best = { k, n };
    if (best) return readRef(best.k);
    for (const lk of Object.keys(App.content.estado.listas)) { const e = App.game.list(lk).find((x) => !x.cerrado); if (e) return { lista: lk, id: e.id }; }
    return null;
  }

  // ---- Dungeon map ----
  // The drawing and the placing rules are in js/dungeon.js; here the plan is only rendered and the clicks are handled.
  const DG_C = 32;   // side of a square in the drawing

  // Drawing style of the plan: «piedra» (walls of blocks) or «cueva» (irregular edge, hatched on the outside). The pack says it in
  // `mapa.mazmorra.estilos: { campo, valores: { value of the field: style }, defecto }`, according to the sheet of the plan's place; without that, piedra.
  function dungeonStyle(map) {
    if (N.interior && N.interior.is(App.game.datos, map)) return "interior";   // the interior plan of a point of interest
    const l = dungeonPlace(map), def = l && App.content.estado.listas[l.lista];
    const cfg = def && def.mapa && def.mapa.mazmorra && def.mapa.mazmorra.estilos;
    if (!cfg) return "piedra";
    const v = l.el ? String(withEffectiveFields(l.lista, l.el).campos[cfg.campo] || "") : "";
    return ((cfg.valores || {})[v] || cfg.defecto) === "cueva" ? "cueva" : "piedra";
  }

  // Meters per square: 3 in dungeons; in the interior plan of a point of interest, what the pack says (e.g. 1.5).
  function dungeonScale(map) {
    const r = map && N.dungeon.root(App.game.datos, map);
    return (r && r.interior && Number(r.interior.escala)) || 3;
  }
  const dungeonMeters = (n, esc) => N.language.decimal(Math.round(n * esc * 10) / 10);

  // `op.compact`: small version for the journal (without clicks or zoom); `op.from`: the elements with an id from there on are highlighted (what the roll placed).
  let dgSeq = 0;
  // The player's tokens on a plan (that of the dungeon or that of the settlement): `C`, side of a square in the drawing (the size
  // of the token is in proportion to the dungeon's square); `fsel`, the chosen one; `compact`, without being able to tap them (thumbnails).
  // If there is more than one of the same color, they carry their number.
  function tokensSvg(sheets, C, fsel, compact) {
    const DG = N.dungeon, f = (n) => n.toFixed(1), k = C / DG_C;
    let s = "";
    for (const fi of sheets || []) {
      const col = DG.COLORS.find((c) => c.id === fi.color) || DG.COLORS[0], size = DG.SIZES.find((t) => t.id === fi.tam) || DG.SIZES[1], r = size.r * k;
      const several = sheets.filter((q) => q.color === fi.color).length > 1, nm = col.nombre + (several ? " " + (fi.n || 1) : "");
      const bright = col.id === "blanco" || col.id === "amarillo";
      s += '<g class="dg-token-g' + (fsel === fi.id && !compact ? " dg-token-sel" : "") + '"' + (compact ? "" : ' data-dg-token="' + fi.id + '" tabindex="0"') + '><title>' + esc(T("app.token", { nm2: nm.toLowerCase(), name: size.nombre.toLowerCase() })) + '</title>' +
        '<circle cx="' + f(fi.x * C) + '" cy="' + f(fi.y * C) + '" r="' + f(r) + '" fill="' + col.hex + '"/>' +
        (several ? '<text class="dg-token-n' + (bright ? " dg-token-dark" : "") + '" x="' + f(fi.x * C) + '" y="' + f(fi.y * C) + '" text-anchor="middle" dominant-baseline="central" style="font-size:' + f(Math.max(8 * k, r * 1.1)) + 'px">' + (fi.n || 1) + "</text>" : "") + "</g>";
    }
    return s;
  }

  // The plan with tokens being seen (or that of the token `t`): that of the settlement or that of the dungeon (also the interior).
  // Returns { mapa (where `fichas` are), C (side of the square in the drawing), st (where the chosen one is saved, `fsel`), repaint(op) }.
  function tokensBoard(t) {
    const inSettlement = t ? !!t.closest(".st-canvas") : !!$(".st-canvas");
    if (inSettlement) {
      const pl = App.st && N.settlement.ofPlace(App.game.datos, App.st.id);
      return pl ? { mapa: pl, C: N.settlement.C, st: App.st, repaint: (op) => settlementDialog(App.st.lista, App.st.id, op) } : null;
    }
    if (t ? !t.closest(".dg-canvas") : !$(".dg-canvas")) return null;
    const mp = N.dungeon.current(App.game.datos);
    return mp ? { mapa: mp, C: DG_C, st: App.dg = App.dg || {}, repaint: (op) => dungeonDialog(op) } : null;
  }

  // Pieces the player places by hand on the dungeon's plan (requested by the player, 2026-12-13): the same that can come up in the
  // rolls. The room shapes are those the plan can draw (N.dungeon.outline); in an interior plan, only rooms.
  function dungeonPieces(interior) {
    const rooms = interior ? [["rectangular", T("app.room_2")]]
      : [["rectangular", T("app.rectangular")], ["circular", T("app.circular")], ["triangular", T("app.triangular")], ["trapezoidal", T("app.trapezoidal")], ["pentagonal", T("app.pentagonal")], ["hexagonal", T("app.hexagonal")], ["octogonal", T("app.octagonal")], ["irregular", T("app.irregular_cave")]];
    return [
      [T("app.rooms_2"), rooms.map(([shape, name]) => ({ nombre: interior ? name : T("app.room_5", { name: name.toLowerCase() }), boton: name, p: { tipo: "sala", forma: shape } }))],
      [T("app.corridors"), [["recto", T("app.straight")], ["izq", T("app.turns_left")], ["der", T("app.turns_right")], ["T", T("app.t_junction")], ["4", T("app.crossroads")], ["ciego", T("app.dead_end")]].map(([shape, name]) => ({ nombre: T("app.corridor_2", { name: name.toLowerCase() }), boton: name, p: { tipo: "pasillo", forma: shape } }))],
      [T("app.stairs_2"), [["", T("app.stairs_2"), T("app.stairs_2")], ["baja", T("app.going_down"), T("app.stairs_going_down")], ["sube", T("app.going_up"), T("app.stairs_going_up")]].map(([direction, button, name]) => ({ nombre: name, boton: button, p: { tipo: "escalera", sentido: direction, suelta: !!interior } }))],
      [T("app.doors_and_exits"), [{ nombre: T("app.door"), boton: T("app.door"), p: { tipo: "puerta" } }, { nombre: T("app.unexplored_exit"), boton: T("app.unexplored_exit"), p: { tipo: "salida" } }, { nombre: T("app.secret_passage"), boton: T("app.secret_passage"), p: { tipo: "salida", secreta: true } }]],
    ];
  }
  function dungeonPiecesPanelHtml(interior) {
    const armed = App.dg && App.dg.piece;
    return '<div class="dg-pieces">' + dungeonPieces(interior).map(([group, ps], g) => '<p class="dg-bar"><b>' + esc(group) + "</b> " +
      ps.map((pz, i) => '<button type="button" data-dg="pieza" data-g="' + g + '" data-i="' + i + '" aria-pressed="' + (armed && armed.nombre === pz.nombre ? "true" : "false") + '">' + esc(pz.boton) + "</button>").join(" ") + "</p>").join("") +
      '<details class="what-it-does"><summary>' + T("app.how_it_works") + '</summary><p class="help">' + T("app.choose_a_piece_and_tap_the_plan") + "</p></details></div>";
  }

  // Tapping the plan with a chosen piece: it places it in the tapped square; `side` is the edge of that square nearest to the tap.
  function placeDungeonPiece(ev, svg) {
    const DG = N.dungeon, data = App.game.datos, mp = DG.current(data), pz = App.dg.piece;
    if (!mp || !pz || !svg.getScreenCTM()) return;
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse()), gx = q.x / DG_C, gy = q.y / DG_C, fx = gx - Math.floor(gx), fy = gy - Math.floor(gy);
    let x = Math.floor(gx), y = Math.floor(gy);
    const dist = [fy, 1 - fx, 1 - fy, fx], side = dist.indexOf(Math.min(...dist));
    // The circle of an exit is over the edge: tapping it is going out from there (for a room, a corridor or stairs).
    const ts = ev.target.closest("[data-dg-exit]"), wayOut = ts && pz.p.tipo !== "puerta" && pz.p.tipo !== "salida" && mp.salidas.find((z) => String(z.id) === ts.dataset.dgExit);
    if (wayOut) { x = wayOut.x; y = wayOut.y; }
    const r = DG.placePiece(data, mp, pz.p, x, y, side);
    if (r.error) { dungeonDialog({ msg: r.error }); return; }
    App.game.save();
    App.dg.mapAdjust = mp.id; App.dg.countAdjust = DG.view(data, mp).elementos.length;   // without adjusting the zoom again: the view stays where it was
    if (r.el) dungeonDialog({ piece: null, sel: r.el.id, libre: true, msg: T("app.done_use_the_buttons_below_to_move", { name: pz.nombre.toLowerCase(), label: r.el.etiqueta }) + (r.el.aviso ? " " + T("app.it", { notice: r.el.aviso.replace(/^se /, "") }) : "") });
    else dungeonDialog({ piece: null, msg: T("app.done_it_can_be_undone", { name: pz.nombre.toLowerCase(), x: (r.exit ? T("app.the_next_roll_starts_from_there") : "") }) });
    repaintJournalStill();
  }

  // The «Tokens» panel of a plan: color and size of the new token, the button to add it (`button`: its data- attributes) and the bin.
  function tokensPanelHtml(button, where) {
    const DG = N.dungeon, z = App.dg || {};
    return '<p class="dg-bar dg-tokens"><label>' + T("app.color") + ' <select data-dg-token-color aria-label="' + T("app.color_of_the_new_token") + '">' + DG.COLORS.map((c) => '<option value="' + c.id + '"' + (c.id === (z.fcolor || "rojo") ? " selected" : "") + ">" + c.nombre + "</option>").join("") + "</select></label> " +
      "<label>" + T("app.size_2") + ' <select data-dg-token-size aria-label="' + T("app.size_of_the_new_token") + '">' + DG.SIZES.map((t) => '<option value="' + t.id + '"' + (t.id === (Number(z.ftam) || 2) ? " selected" : "") + ">" + t.nombre + "</option>").join("") + "</select></label> " +
      '<button type="button" ' + button + ' title="' + T("app.places_a_token_then_drag_it_wherever", { where: where }) + '">' + T("app.add_token") + "</button> " +
      '<span class="dg-bin" title="' + T("app.drag_a_token_here_to_delete_it") + '">' + T("app.trash_2") + "</span></p>";
  }

  function dungeonSvg(map, sel, op) {
    op = op || {};
    const DG = N.dungeon, DIR = DG.DIR, C = DG_C, gridId = "dg-grid" + (++dgSeq);
    const style = dungeonStyle(map);   // «piedra», «cueva» (according to the type of the sheet, the pack says it) or «interior»
    const escM = dungeonScale(map);
    const here = op.compact ? null : DG.here(App.game.datos, map);   // where the player is (only in the large plan)
    map = DG.view(App.game.datos, map);   // in a generated dungeon, without what you have not explored yet (or dimmed, with «Reveal»)
    const fresh = (el) => (op.desde && el.id >= op.desde) || (op.grupo && el.g === op.grupo) ? " dg-new" : "";
    const off = (el) => (el.off ? " dg-dimmed" : "");
    // With a piece chosen to be placed («Pieces» panel), more margin around: free space to tap on.
    const lim = DG.limits(map), m = op.compact ? 1 : App.dg && App.dg.piece ? 6 : 2;
    const atEl = (id) => (op.compact ? "" : ' data-dg-el="' + id + '" tabindex="0"');
    const x0 = (lim.x0 - m) * C, y0 = (lim.y0 - m) * C, w = (lim.x1 - lim.x0 + 1 + 2 * m) * C, h = (lim.y1 - lim.y0 + 1 + 2 * m) * C;
    const zoom = (App.dg && App.dg.zoom) || 1;
    const f = (n) => n.toFixed(1);
    // Converts local coordinates of a room (u across, v toward the back) into points of the drawing.
    const local = (el, bx, by, bw, bh) => (u, v) => {
      switch (el.d) {
        case 0: return [bx + u * bw, by + (1 - v) * bh];
        case 1: return [bx + v * bw, by + u * bh];
        case 2: return [bx + (1 - u) * bw, by + v * bh];
        default: return [bx + (1 - v) * bw, by + (1 - u) * bh];
      }
    };
    // Two drawing styles (the pack says which according to the type of the sheet, see dungeonStyle): «piedra», thick walls of
    // blocks; «cueva», irregular edge with hatching on the outside. In both, the floor carries the grid and the corridors have their real width.
    const cave = style === "cueva", WV = cave ? 4 : style === "interior" ? 2 : 3, HV = 13, hatchId = gridId + "r";   // WV: half the thickness of the wall (in stone it goes centered on the edge of the square);  HV: that of the hatching
    const sw = (n) => ' stroke-width="' + f(n) + '"';
    const P = (ps) => ps.map((p) => f(p[0]) + "," + f(p[1])).join(" ");
    const ext = (p, v, n) => [p[0] + v[0] * n, p[1] + v[1] * n];
    // Fixed noise according to the place (the same point always shifts the same, so the plan does not change when redrawn), between -1 and 1.
    const noise = (x, y) => {
      let h = Math.imul(Math.round(x * 4) ^ 0x2c1b3c6d, 0x85ebca6b) ^ Math.imul(Math.round(y * 4) + 0x297a2d39, 0xc2b2ae35);
      h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2d); h ^= h >>> 15;
      return ((h >>> 0) % 20001) / 10000 - 1;
    };
    // Smooth curve that goes through the points (open or closed).
    const curve = (ps, closedOne) => {
      const n = ps.length, Q = (i) => (closedOne ? ps[(i + n) % n] : ps[Math.max(0, Math.min(n - 1, i))]);
      let d = "M" + f(ps[0][0]) + " " + f(ps[0][1]);
      for (let i = 0; i < (closedOne ? n : n - 1); i++) {
        const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2);
        d += " C" + f(p1[0] + (p2[0] - p0[0]) / 6) + " " + f(p1[1] + (p2[1] - p0[1]) / 6) + " " + f(p2[0] - (p3[0] - p1[0]) / 6) + " " + f(p2[1] - (p3[1] - p1[1]) / 6) + " " + f(p2[0]) + " " + f(p2[1]);
      }
      return d + (closedOne ? " Z" : "");
    };
    // Splits each side into stretches of half a square; `move(x, y, nx, ny)` shifts each point in between (nx, ny: outward from the side).
    const splitText = (ps, closedOne, move) => {
      const out = [];
      for (let i = 0; i < (closedOne ? ps.length : ps.length - 1); i++) {
        const a = ps[i], b = ps[(i + 1) % ps.length], lg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(1, Math.round(lg / (C * 0.5)));
        for (let k = 0; k < n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n;
          out.push(closedOne || i > 0 || k > 0 ? move(x, y, (b[1] - a[1]) / lg, -(b[0] - a[0]) / lg) : [x, y]);
        }
      }
      if (!closedOne) out.push(ps[ps.length - 1]);
      return out;
    };
    let s = '<svg class="dg-map dg-' + style + (op.compact ? " dg-small" : "") + '" viewBox="' + [x0, y0, w, h].map(f).join(" ") + '"' + (op.compact ? "" : ' width="' + Math.round(w * zoom) + '" height="' + Math.round(h * zoom) + '"') + ' role="img" aria-label="' + T("app.plan_of_the_dungeon", { name: esc(map.nombre) }) + '">';
    s += '<defs><pattern id="' + gridId + '" width="' + C + '" height="' + C + '" patternUnits="userSpaceOnUse"><rect width="' + C + '" height="' + C + '" class="dg-tile"/><path d="M ' + C + " 0 L 0 0 0 " + C + '" class="dg-line"/></pattern>' +
      (cave ? '<pattern id="' + hatchId + '" width="24" height="24" patternUnits="userSpaceOnUse"><path class="dg-stripe" d="M1 8 L8 2 M3 11 L11 4 M6 13 L12 8 M15 1 L17 10 M18 1 L20 9 M21 2 L23 10 M2 17 L11 15 M3 20 L12 18 M4 23 L13 21 M15 14 L22 21 M14 18 L19 23 M18 13 L23 18"/></pattern>' : "") + "</defs>";
    s += '<rect class="dg-bg" x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(w) + '" height="' + f(h) + '"/>';
    const busy = {}, roomAt = {}, insideOf = {};   // which element takes up each square (and which room); per room: does this point fall inside its outline?
    for (const el of map.elementos) for (const [cx, cy] of el.celdas) { busy[cx + "," + cy] = el.id; if (el.tipo === "sala") roomAt[cx + "," + cy] = el.id; }
    const full = (px, py) => busy[Math.floor(px / C) + "," + Math.floor(py / C)] !== undefined;
    // Points of the edge of a square with an exit or a door: there a corridor is not closed with a wall.
    const openItems = new Set(), edge = (x, y, d) => { const v = DIR[d]; return [(x + 0.5) * C - (v[0] * C) / 2, (y + 0.5) * C - (v[1] * C) / 2]; };
    for (const q of map.salidas) openItems.add(P([edge(q.x, q.y, q.d)]));
    for (const q of map.puertas) openItems.add(P([edge(q.x, q.y, (q.d + 2) % 4)]));
    // The linked points of interest (a corridor of several segments keeps them in the first one): in gold, with their names on hover.
    const pointsCache = new Map(), points = (el) => {
      if (op.compact) return [];
      const r = DG.firstSegment(map, el);
      if (!pointsCache.has(r.id)) pointsCache.set(r.id, itemPoints(r).map((p) => visibleName(p.lista, p.el)));
      return pointsCache.get(r.id);
    };
    const pointsTitle = (el) => { const n = points(el); return n.length ? " · " + T("app.point_of_interest_2", { x: (n.length > 1 ? "s" : ""), n: n.join(", ") }) : ""; };
    const states = (el) => (el.superpone ? " dg-clash" : "") + (sel === el.id ? " dg-sel" : "") + fresh(el) + off(el) + (here === el.id ? " dg-here" : "") + (points(el).length ? " dg-point" : "");
    // Layers: with stone, each element whole (wall and floor) in order, so the wall of the one drawn later separates those that touch;
    // with cave, all the hatching, then all the rock and then all the floor, so what touches is joined into a single cave. What is not
    // explored (with «Reveal») goes in its own layers, which are dimmed together (otherwise, each piece would be lightened separately and they would be seen overlapping).
    const layers = { "": { r: "", o: "", p: "", t: "" }, " dg-dimmed": { r: "", o: "", p: "", t: "" } };
    // The names go at the very top (otherwise, the floor of what is drawn later covers them); `data-dg-txt`: to move them when dragging.
    // `withoutName`: a segment of a corridor that carries the name in another segment (only «You are here» goes, if it is there).
    const caption = (el, x, y, small, arrow, withoutName) => { floor(el).t += (withoutName ? "" : '<text class="dg-txt' + (small ? " dg-txt-small" : "") + off(el) + '" data-dg-txt="' + el.id + '" x="' + f(x) + '" y="' + f(y) + '" text-anchor="middle" dominant-baseline="middle">' + esc(el.etiqueta) + (arrow || "") + "</text>") +
      (here === el.id ? '<text class="dg-here-txt" data-dg-txt="' + el.id + '" x="' + f(x) + '" y="' + f(y + (small ? 12 : 16)) + '" text-anchor="middle" dominant-baseline="middle">' + T("app.you_are_here") + "</text>" : ""); return ""; };
    const floor = (el) => layers[off(el)];   // where the floor of an element goes (and the group that is tapped)
    // A closed shape (room): `sh(cls, extra)` draws it.
    const area = (sh, ap) => {
      if (cave) { layers[ap].r += sh("dg-hatch", sw(2 * (WV + HV)) + ' stroke="url(#' + hatchId + ')"'); layers[ap].o += sh("dg-rock", sw(2 * WV)); return sh("dg-floor", "") + sh("dg-grid", ' fill="url(#' + gridId + ')"'); }
      // Stone: the wall (thin) goes after the floor and centered on the edge of the square: half of it is left inside the room, so it does not cover the neighboring ones.
      return sh("dg-floor", "") + sh("dg-grid", ' fill="url(#' + gridId + ')"') + sh("dg-wall-edge", sw(2 * WV + 2)) + sh("dg-wall", sw(2 * WV)) + sh("dg-joint", sw(2 * WV));
    };
    // A stretch of width `an` through the points `pts` (corridor, stairs, joint with a room), with the ends on the edge of a square;
    // `v0` / `v1`: outward at each end. If there is something on the other side of an end, the floor is stretched to cover its wall (they are left
    // joined); if there is nothing and no exit, the wall closes it. `closes`: [start, end], the end runs into something but is not joined
    // to it (see joined): it goes with a wall. Joined, the floor is stretched a little more than the edge of the wall sticks out (WV + 1.5):
    // otherwise, in a corridor that turns right after another segment a line of wall showed over the floor. Returns the floor; with
    // `mark`, also the selection mark.
    const segment = (pts, v0, v1, an, ap, mark, closes) => {
      const tip = (p, v, k) => (full(p[0] + (v[0] * C) / 2, p[1] + (v[1] * C) / 2) ? (k && !openItems.has(P([p])) ? "cerrada" : "unida") : openItems.has(P([p])) ? "abierta" : "cerrada");
      const a = tip(pts[0], v0, closes && closes[0]), z = tip(pts[pts.length - 1], v1, closes && closes[1]), len = (k) => (k === "unida" ? (cave ? C * 0.3 : WV + 2.5) : 0);
      const pp = pts.slice(), n = pts.length - 1;
      pp[0] = ext(pts[0], v0, len(a)); pp[n] = ext(pts[n], v1, len(z));
      if (cave) {
        // Center line slightly shifted and, at each point, a widening of variable size: a cave corridor, of uneven width.
        const ps = splitText(pp, false, (x, y, nx, ny) => { const r = noise(x, y) * C * 0.13; return [x + nx * r, y + ny * r]; });
        const d = curve(ps, false), bulks = ps.slice(1, -1).map(([x, y]) => [x, y, an / 2 + noise(y + 3, x + 5) * C * 0.1]);
        const line = (cls, width, extra) => '<path class="' + cls + '" d="' + d + '"' + sw(width) + (extra || "") + "/>";
        const bulk = (cls, more, extra) => bulks.map(([x, y, r]) => '<circle class="' + cls + '" cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r + more) + '"' + (extra || "") + "/>").join("");
        layers[ap].r += line("dg-hatch", an + 2 * (WV + HV), ' stroke="url(#' + hatchId + ')"') + bulk("dg-hatch-c", WV + HV, ' fill="url(#' + hatchId + ')"');
        layers[ap].o += line("dg-rock", an + 2 * WV) + bulk("dg-rock-c", WV);
        return line("dg-floor-l", an) + bulk("dg-floor", 0) + line("dg-grid-l", an, ' stroke="url(#' + gridId + ')"') + bulk("dg-grid", 0, ' fill="url(#' + gridId + ')"') + (mark ? line("dg-mark dg-mark-line", an - 4) : "");
      }
      // Wall centered on the edge of the floor: the floor is narrower (2 * WV) and, where the end is closed, shorter (WV).
      const ps = pts.slice(), ang = Math.max(2, an - 2 * WV);
      if (a === "cerrada") { ps[0] = ext(pts[0], v0, WV); pp[0] = ext(pts[0], v0, -WV); }
      if (z === "cerrada") { ps[n] = ext(pts[n], v1, WV); pp[n] = ext(pts[n], v1, -WV); }
      const lin = (q, cls, extra) => '<polyline class="' + cls + '" points="' + P(q) + '"' + extra + "/>";
      return lin(ps, "dg-wall-edge", sw(an + 2 * WV + 2)) + lin(ps, "dg-wall", sw(an + 2 * WV)) + lin(ps, "dg-joint", sw(an + 2 * WV)) +
        lin(pp, "dg-floor-l", sw(ang)) + lin(pp, "dg-grid-l", sw(ang) + ' stroke="url(#' + gridId + ')"') + (mark ? lin(pts, "dg-mark dg-mark-line", sw(an - 4)) : "");
    };
    // The doors of a room: on each edge of its squares that faces outside, if there is a door or an exit there, or if a
    // corridor or stairs go out from there. For each one: the middle point of the edge and which way the wall runs ([x, y, px, py]).
    const doorsOf = (el) => {
      const theirs = new Set(el.celdas.map(([x, y]) => x + "," + y)), out = [];
      for (const [x, y] of el.celdas) for (let d = 0; d < 4; d++) {
        const v = DIR[d], nx = x + v[0], ny = y + v[1];
        if (theirs.has(nx + "," + ny)) continue;
        const pt = [(x + 0.5) * C + (v[0] * C) / 2, (y + 0.5) * C + (v[1] * C) / 2];
        const comesOut = map.elementos.some((o) => o.celdas[0][0] === nx && o.celdas[0][1] === ny && ((o.tipo === "pasillo" && o.d0 === d) || (o.tipo === "escalera" && !o.llegada && o.d === d)));
        if (openItems.has(P([pt])) || comesOut) out.push([pt[0], pt[1], -v[1], v[0]]);
      }
      return out;
    };
    // An irregular room (cave) is smaller than its box: its outline is stretched to each door (the nearest point becomes
    // the whole edge of the door). Otherwise, a long joining stretch came out of the door, and it looked like one more corridor (next
    // to other corridors, as if it ran right along them).
    const upToDoors = (poly, doors) => {
      const taken = new Map();
      for (const [x, y, px, py] of doors) {
        let best = -1, dm = Infinity;
        poly.forEach(([a, b], i) => { const dd = (a - x) ** 2 + (b - y) ** 2; if (!taken.has(i) && dd < dm) { dm = dd; best = i; } });
        if (best < 0) break;
        const h = C / 2, p1 = [x - px * h, y - py * h], p2 = [x + px * h, y + py * h], prev = poly[(best + poly.length - 1) % poly.length];
        const d1 = (p1[0] - prev[0]) ** 2 + (p1[1] - prev[1]) ** 2, d2 = (p2[0] - prev[0]) ** 2 + (p2[1] - prev[1]) ** 2;
        taken.set(best, d1 <= d2 ? [p1, p2] : [p2, p1]);
      }
      return poly.flatMap((q, i) => taken.get(i) || [q]);
    };
    // Rooms
    for (const el of map.elementos.filter((e) => e.tipo === "sala")) {
      const b = DG.box(el), bx = b.x * C, by = b.y * C, bw = b.w * C, bh = b.h * C, L = local(el, bx, by, bw, bh), outline = DG.silhouette(el.forma, el.id);
      const ecx = bx + bw / 2, ecy = by + bh / 2;
      const poly = outline.ellipse ? null : outline.irregular ? upToDoors(outline.puntos.map(([u, v]) => L(u, v)), doorsOf(el)) : outline.puntos.map(([u, v]) => L(u, v));
      if (outline.ellipse) insideOf[el.id] = (px, py) => ((px - ecx) / (bw / 2)) ** 2 + ((py - ecy) / (bh / 2)) ** 2 <= 1;
      else {
        insideOf[el.id] = (px, py) => {
          let d = false;
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const [xi, yi] = poly[i], [xj, yj] = poly[j];
            if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) d = !d;
          }
          return d;
        };
      }
      let sh;
      if (cave) {
        const pc = outline.ellipse ? Array.from({ length: 20 }, (_, i) => [ecx + (bw / 2) * Math.cos((i * Math.PI) / 10), ecy + (bh / 2) * Math.sin((i * Math.PI) / 10)]) : poly;
        const d = curve(splitText(pc, true, (x, y, nx, ny) => { const r = noise(x, y) * C * 0.15; return [x + nx * r, y + ny * r]; }), true);
        sh = (cls, extra) => '<path class="' + cls + '" d="' + d + '"' + extra + "/>";
      } else if (outline.ellipse) sh = (cls, extra) => '<ellipse class="' + cls + '" cx="' + f(ecx) + '" cy="' + f(ecy) + '" rx="' + f(bw / 2) + '" ry="' + f(bh / 2) + '"' + extra + "/>";
      else { const pts = P(poly); sh = (cls, extra) => '<polygon class="' + cls + '" points="' + pts + '"' + extra + "/>"; }
      const measure = (el.ancho === el.alto ? dungeonMeters(el.ancho, escM) + " m" : dungeonMeters(el.ancho, escM) + "×" + dungeonMeters(el.alto, escM) + " m");
      floor(el).p += '<g class="dg-el dg-room' + states(el) + '"' + atEl(el.id) + '><title>' + esc(el.etiqueta + ": " + el.forma + ", " + measure + (el.superpone ? " " + T("app.overlaps") : "") + pointsTitle(el)) + "</title>" +
        area(sh, off(el)) + sh("dg-mark dg-mark-area", "") + caption(el, ecx, ecy) + "</g>";
    }
    // If the outline of a room (triangle, pentagon, cave…) does not reach where the door is, a short stretch of corridor is drawn
    // to join them. `px, py`: point on the edge of the square; `v`: which way the room is entered.
    const connector = (px, py, v, ap) => {
      const id = roomAt[Math.floor((px + (v[0] * C) / 2) / C) + "," + Math.floor((py + (v[1] * C) / 2) / C)], inner = insideOf[id];
      if (!inner) return;
      for (let t = 0; t <= C * 8; t += 1) {
        if (!inner(px + v[0] * (t + 0.5), py + v[1] * (t + 0.5))) continue;
        if (t < 2) return;
        const pz = segment([[px, py], ext([px, py], v, t)], [-v[0], -v[1]], v, C * (cave ? 0.55 : 0.6), ap);
        layers[ap].p += cave ? pz : '<g class="dg-connector">' + pz + "</g>";
        return;
      }
    };
    for (const q of map.salidas) { const v = DIR[q.d]; connector((q.x + 0.5) * C - (v[0] * C) / 2, (q.y + 0.5) * C - (v[1] * C) / 2, [-v[0], -v[1]], ""); }
    for (const q of map.puertas) {
      const v = DIR[(q.d + 2) % 4], px = (q.x + 0.5) * C - (v[0] * C) / 2, py = (q.y + 0.5) * C - (v[1] * C) / 2;
      connector(px, py, [-v[0], -v[1]], off(q));
      connector(px, py, v, off(q));
    }
    // Are the element `el` (in its square `[x, y]`) and what is on the other side of its edge toward `d` really joined? Yes if what is
    // there was placed going out through that edge (a corridor or stairs that start there), if one of the two is a corridor that was cut
    // right against the other, or if either was arranged by hand. A door or an exit on that edge also joins them (`segment` looks at that).
    // Otherwise, they only touch: a dead-end corridor that ends against a room is not drawn as if it went into it.
    const byId = new Map(map.elementos.map((e) => [e.id, e]));
    const joined = (el, [x, y], d, collides) => {
      const v = DIR[d], gx = x + v[0], gy = y + v[1], o = byId.get(busy[gx + "," + gy]);
      if (!o || collides || el.movido || o.movido) return true;
      const starts = o.celdas[0][0] === gx && o.celdas[0][1] === gy;
      if (starts && ((o.tipo === "pasillo" && o.d0 === d) || (o.tipo === "escalera" && !o.llegada && o.d === d))) return true;
      const u = o.celdas[o.celdas.length - 1];
      return !!o.choca && o.tipo === "pasillo" && u[0] === gx && u[1] === gy && o.d1 === (d + 2) % 4;
    };
    // The segments of the same corridor (see N.dungeon.firstSegment) carry the name only once, in the middle square of what
    // is seen of the whole corridor, and its length is that of the whole corridor.
    const segments = new Map();
    for (const el of map.elementos.filter((e) => e.tipo === "pasillo")) {
      const r = DG.firstSegment(map, el).id;
      if (!segments.has(r)) segments.set(r, []);
      segments.get(r).push(el);
    }
    const nameIn = new Map(), lengthOf = new Map();
    for (const els of segments.values()) {
      const all = els.flatMap((e) => e.celdas.map((c) => [e, c])), [owner, cell] = all[Math.floor((all.length - 1) / 2)];
      nameIn.set(owner.id, cell);
      for (const e of els) lengthOf.set(e.id, all.length);
    }
    // Corridors: from edge to edge through the centers of their squares
    for (const el of map.elementos.filter((e) => e.tipo === "pasillo")) {
      const cs = el.celdas.map(([x, y]) => [(x + 0.5) * C, (y + 0.5) * C]), a = DIR[el.d0], z = DIR[el.d1];
      const m = nameIn.get(el.id) || el.celdas[Math.floor((el.celdas.length - 1) / 2)];
      const pts = [ext(cs[0], a, -C / 2), ...cs, ext(cs[cs.length - 1], z, C / 2)];   // with the centers, so a one-square corridor that turns does not come out diagonal
      const closes = [false, !joined(el, el.celdas[el.celdas.length - 1], el.d1, el.choca || /acort|shorten/.test(el.aviso || ""))];
      floor(el).p += '<g class="dg-el dg-corridor' + states(el) + '"' + atEl(el.id) + '><title>' + esc(T("app.m_corridor", { label: el.etiqueta, x: (lengthOf.get(el.id) || el.celdas.length) * 3, x2: (el.superpone ? " " + T("app.overlaps") : ""), pointsTitle: pointsTitle(el) })) + "</title>" +
        segment(pts, [-a[0], -a[1]], z, C * (cave ? 0.78 : 1), off(el), true, closes) + caption(el, (m[0] + 0.5) * C, (m[1] + 0.5) * C, true, "", !nameIn.has(el.id)) + "</g>";
    }
    // Stairs: a straight stretch with steps from side to side
    // ↑ if it goes up a level, ↓ if it goes down (the arrival one, the reverse of the one that was crossed); without an arrow if the level does not change.
    const stairsArrow = (el) => {
      const s = el.sentido || (el.conecta && (() => { const o = DG.find(App.game.datos, el.conecta.mapa); return o ? ((o.nivel || 0) < (map.nivel || 0) ? "baja" : "sube") : null; })());
      return s === "sube" ? " ↑" : s === "baja" ? " ↓" : "";
    };
    for (const el of map.elementos.filter((e) => e.tipo === "escalera")) {
      const [x, y] = el.celdas[0], cx = (x + 0.5) * C, cy = (y + 0.5) * C, v = DIR[el.d], p = DIR[(el.d + 1) % 4], an = C * (cave ? 0.78 : 1);
      let treads = "";
      for (let k = -3; k <= 3; k++) { const ox = cx + (v[0] * k * C) / 7, oy = cy + (v[1] * k * C) / 7; treads += '<line class="dg-tread" x1="' + f(ox - p[0] * an * 0.46) + '" y1="' + f(oy - p[1] * an * 0.46) + '" x2="' + f(ox + p[0] * an * 0.46) + '" y2="' + f(oy + p[1] * an * 0.46) + '"/>'; }
      floor(el).p += '<g class="dg-el dg-stairs' + states(el) + '"' + atEl(el.id) + '><title>' + esc(T("app.stairs_3", { label: el.etiqueta, pointsTitle: pointsTitle(el) })) + "</title>" +
        // `suelta` (in an interior plan): in the corner of a room, without walls; only the background and the steps.
        (el.suelta ? '<rect class="dg-step-bg" x="' + f(x * C + 2) + '" y="' + f(y * C + 2) + '" width="' + f(C - 4) + '" height="' + f(C - 4) + '" rx="2"/><rect class="dg-mark" x="' + f(x * C) + '" y="' + f(y * C) + '" width="' + f(C) + '" height="' + f(C) + '"/>'
          : segment([ext([cx, cy], v, -C / 2), ext([cx, cy], v, C / 2)], [-v[0], -v[1]], v, an, off(el), true, [!!el.llegada && !joined(el, el.celdas[0], (el.d + 2) % 4), !joined(el, el.celdas[0], el.d)])) + treads + caption(el, cx, cy, true, stairsArrow(el)) + "</g>";
    }
    const V = layers[""], A = layers[" dg-dimmed"];
    s += V.r + V.o + V.p + (A.p ? '<g class="dg-dimmed">' + A.r + A.o + A.p + A.t + "</g>" : "") + V.t;
    // Doors: a leaf across the edge through which the square is entered
    const mark = (x, y, d, className) => {
      const [cx, cy] = edge(x, y, d), lg = C * (cave ? 0.4 : 0.5), gr = C * 0.2, horiz = DIR[d][1] !== 0;
      const ww = horiz ? lg : gr, hh = horiz ? gr : lg;
      return '<rect class="' + className + '" x="' + f(cx - ww / 2) + '" y="' + f(cy - hh / 2) + '" width="' + f(ww) + '" height="' + f(hh) + '" rx="1.5"/>';
    };
    // Each door can be chosen (requested by the player, 2026-12-13): an invisible box larger than the leaf, so it is easy to tap.
    const psel = !op.compact && App.dg && App.dg.psel;
    for (const q of map.puertas) {
      if (q.abertura) continue;   // (an opening is a way through without a door)
      const leaf = mark(q.x, q.y, (q.d + 2) % 4, "dg-door" + (q.secreta ? " dg-secret" : "") + off(q));
      if (op.compact) { s += leaf; continue; }
      const k = q.x + "," + q.y + "," + q.d, [bx, by] = edge(q.x, q.y, (q.d + 2) % 4), horiz = DIR[q.d][1] !== 0, tw = horiz ? C * 0.8 : C * 0.5, th = horiz ? C * 0.5 : C * 0.8;
      s += '<g data-dg-door="' + k + '" tabindex="0" class="dg-door-g' + (psel === k ? " dg-sel" : "") + '"><title>' + (q.secreta ? T("app.secret_door") : T("app.door")) + " " + T("app.tap_to_select_it") + "</title>" + leaf +
        '<rect class="dg-door-touch" x="' + f(bx - tw / 2) + '" y="' + f(by - th / 2) + '" width="' + f(tw) + '" height="' + f(th) + '"/></g>';
    }
    // Unused exits (click = the next roll goes out from there); the chosen one carries a larger circle
    for (const q of map.salidas) {
      const current = q.x === map.cursor.x && q.y === map.cursor.y;
      const v = DIR[q.d], cx = (q.x + 0.5) * C - v[0] * C / 2, cy = (q.y + 0.5) * C - v[1] * C / 2;
      const tt = (q.secreta ? T("app.secret_passage_2") + " " : "") + (q.grupo ? T("app.unexplored_tap_to_see_what_is_there") + (current ? " " + T("app.the_next_one_the_buttons_will_use") : "") : current ? T("app.the_next_roll_carries_on_through_here") : T("app.unexplored_exit_click_so_that_the_next"));
      s += '<g' + (op.compact ? "" : ' data-dg-exit="' + q.id + '" tabindex="0"') + ' class="dg-exit' + (current ? " dg-current" : "") + (q.secreta ? " dg-secret" : "") + '"><title>' + esc(tt) + "</title>" +
        '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + (current ? 10 : 8) + '"/>' +
        '<text x="' + f(cx) + '" y="' + f(cy) + '" text-anchor="middle" dominant-baseline="central">' + ["▲", "▶", "▼", "◀"][q.d] + "</text></g>";
    }
    // The player's tokens (on top of everything).
    s += tokensSvg(map.fichas, C, App.dg && App.dg.fsel, op.compact);
    const street = style === "interior" && map.puertas.find((q) => q.calle);   // in an interior plan, the entrance is the street door
    if (street) { const v = DIR[street.d], [ex, ey] = edge(street.x, street.y, (street.d + 2) % 4); s += '<text class="dg-entry" x="' + f(ex + v[0] * C * 0.9) + '" y="' + f(ey + v[1] * C * 0.7 + 4) + '" text-anchor="middle">' + T("app.entrance") + "</text>"; }
    else if (!map.base && style !== "interior") s += '<text class="dg-entry" x="' + f(0.5 * C) + '" y="' + f(-0.12 * C - WV - (cave ? HV : 0) - 3) + '" text-anchor="middle">' + T("app.entrance") + "</text>";
    return s + "</svg>";
  }

  // Adjusts the zoom so that the whole plan is seen in the window (without going over 1.5 times the normal size).
  function fitDungeon() {
    const l = $(".dg-canvas"), sv = l && l.querySelector("svg");
    if (!sv) return;
    const vb = sv.viewBox.baseVal, z = (App.dg && App.dg.zoom) || 1;
    const adjusted = Math.min(1.5, Math.max(0.3, Math.min((l.clientWidth - 4) / vb.width, (l.clientHeight - 4) / vb.height)));
    if (Math.abs(adjusted - z) > 0.01) dungeonDialog({ zoom: adjusted });
  }

  // The place of a list with `mapa.mazmorra` that this plan belongs to (without tying it: it only looks). If the plan is not tied
  // to any (e.g. «New map»), `el` is null and the conditions of the buttons see a pretend place of that type.
  function dungeonPlace(map) {
    map = N.dungeon.root(App.game.datos, map);   // the other levels use the place of the entrance plan
    for (const [list, def] of Object.entries(App.content.estado.listas)) {
      const cond = def.mapa && def.mapa.mazmorra;
      if (!cond || !(cond.valores || []).length) continue;
      const isDungeonItem = (x) => (cond.valores || []).includes(String(withEffectiveFields(list, x).campos[cond.campo] || ""));
      const els = App.game.list(list);
      const el = map.lugar ? els.find((x) => x.id === map.lugar) : els.find((x) => isDungeonItem(x) && U.normalizeText(x.nombre) === U.normalizeText(map.nombre));
      return { lista: list, el: el || null, filtro: el || { id: "", nombre: map.nombre, campos: { [cond.campo]: cond.valores[0] } } };
    }
    return null;
  }
  // Line below the name of the plan: type and size of the dungeon, from the sheet of its place (field of the type and notes «Mazmorra: type. Size»).
  function dungeonSummary(map) {
    const root = N.dungeon.root(App.game.datos, map);
    if (root && root.resumen) return '<p class="dg-summary muted">' + esc(root.resumen) + "</p>";
    const l = dungeonPlace(map), el = l && l.el;
    if (!el) return "";
    const def = App.content.estado.listas[l.lista], fields = withEffectiveFields(l.lista, el).campos || {};
    const cd = def && def.campos && def.campos.mz_tipo, id = String(fields.mz_tipo || "");
    const v = cd && (cd.valores || []).find((x) => x.id === id);
    const type = id && v ? v.texto : "";
    const m = /^(?:Mazmorra|Dungeon): [^.]*\.\s*(.+)$/s.exec(String(el.notas || ""));
    const size = m ? m[1].trim().split("\n")[0] : "";
    const parts = [type && T("app.type_3", { type: type }), size && T("app.size_3", { size: size })].filter(Boolean);
    return parts.length ? '<p class="dg-summary muted">' + esc(parts.join(" · ")) + "</p>" : "";
  }
  // ---- Dungeon generated whole (see N.dungeon.generate) ----
  // What the pack says to generate the dungeon of this plan (`mapa.mazmorra.generar` of its list), or null.
  function generateConfig(map) {
    if (N.interior && N.interior.is(App.game.datos, map)) return null;   // an interior plan is already born generated
    const l = map && dungeonPlace(map), def = l && App.content.estado.listas[l.lista];
    const g = def && def.mapa && def.mapa.mazmorra && def.mapa.mazmorra.generar;
    return g && g.procedimiento && App.content.procedimientos[g.procedimiento] ? g : null;
  }

  // «Generate»: it runs the pack's procedure (the size: how many rooms) and builds everything that is missing, hidden. From each exit
  // the procedure given by `desde` is run according to what it goes out from (room, corridor, stairs). Only the size goes to the journal.
  async function generateDungeon(map) {
    const DG = N.dungeon, data = App.game.datos, cfg = generateConfig(map), st = DG.state(data);
    if (!cfg || App.busy || DG.generatedOne(data, map)) return;
    const root = DG.root(data, map), wasIn = st.actual, ui = App.engine.ui;
    App.busy = true;
    App.engine.currentPlan = true;
    // While it is being generated the player is asked nothing (the dungeon rolls do not ask; if one did, it does not come up).
    App.engine.ui = Object.assign({}, ui, { question: async () => null, context: async () => null });
    dungeonDialog({ msg: T("app.generating_the_dungeon") });
    let startAt = null, res = null, error = null;
    try {
      st.actual = root.id;
      startAt = await App.engine.execute(cfg.procedimiento, {});
      const r0 = startAt.resultado || {}, type = r0.mz_tipo || "";
      const from = cfg.desde || {}, byDefault = from.sala || Object.values(from)[0];
      res = await DG.generate(data, root, {
        salas: Number(r0.salas) || 0, tope: cfg.tope,
        snapshot: () => JSON.stringify(data.valores || {}),
        restore: (f) => { data.valores = JSON.parse(f); },
        run: async (m, exit) => {
          const de = m.elementos.find((e) => e.id === exit.de);
          const r = await App.engine.execute((de && from[de.tipo]) || byDefault, type ? { mz_tipo: type } : {});
          return { lineas: r.lineas, rastro: { tiradas: r.tiradas || [], elegidos: r.elegidos || [] }, sugerencias: r.sugerencias || [], ofertas: r.ofertas || [] };
        },
      });
    } catch (e) { error = e; }
    finally { App.engine.currentPlan = false; App.engine.ui = ui; App.busy = false; }
    if (DG.find(data, wasIn) && DG.root(data, DG.find(data, wasIn)) === DG.root(data, DG.find(data, root.id))) st.actual = wasIn;
    const lines = (startAt ? startAt.lineas : []).slice();
    if (error) lines.push({ tipo: "aviso", texto: T("app.error", { message: error.message }) });
    else if (res) lines.push({ tipo: "mecanico", texto: T("app.dungeon_generated") + " " + (res.grupos ? res.salas + (res.salas === 1 ? " " + T("app.new_room") : " " + T("app.new_rooms")) + (res.niveles > 1 ? " " + T("app.on_levels", { levels: res.niveles }) : "") + T("app.hidden_until_you_explore_them_tap_an") : T("app.there_were_no_unexplored_exits_left")) });
    register({ tipo: "jugada", texto: "", interpretacion: T("app.generate", { name: root.nombre }), lineas: lines, revelado: true });
    App.game.save();
    dungeonDialog({ sel: null, msg: error ? T("app.could_not_generate", { message: error.message }) : "" });
    fitDungeon();
  }

  // Advancing in a generated dungeon: what there was at that exit is revealed and what the roll would have given goes to the journal
  // (with the small plan, what was revealed highlighted). `info`: the move that asked for it (text, interpretation), if there is one.
  function revealGroup(map, gid, info) {
    const DG = N.dungeon, data = App.game.datos, currentBefore = DG.state(data).actual;
    const r = DG.reveal(data, map, gid);
    if (!r) return false;
    const after = {};
    for (const m of DG.levels(data, map)) if (m.elementos.some((e) => e.g === gid)) after[m.id] = m.cambios || 0;
    const els = DG.levels(data, map).flatMap((m) => m.elementos.filter((e) => e.g === gid && !e.auto));
    const names = els.some((e) => e.tipo !== "escalera") ? els.filter((e) => e.tipo !== "escalera").map((e) => e.etiqueta) : [T("app.stairs")];
    // What the roll would have left to choose (e.g. «Does anything happen?» on entering): it is chosen now, on arriving, and only then is everything seen.
    const offers = r.grupo.ofertas && r.grupo.ofertas.length ? r.grupo.ofertas : null;
    if (offers) releaseEarlierHeld();
    register({ tipo: "jugada", revelado: true, retenida: offers ? { ofertas: offers } : undefined, texto: (info && info.texto) || "", interp: (info && info.interp) || null,
      interpretacion: (info && info.interpretacion) || T("app.explore", { x: (names.join(", ") || T("app.what_comes_next")) }),
      lineas: (r.grupo.lineas || []).slice(), sugerencias: (r.grupo.sugerencias || []).slice(), rastro: r.grupo.rastro || undefined,
      mazmorra: { actualAntes: currentBefore, creados: [], pasos: {}, despues: after, desde: {}, grupo: gid } });
    App.game.save();
    if (App.side && $(".dlg-dungeon")) dungeonDialog({ sel: null });
    return true;
  }

  // Does this roll advance in a generated dungeon? (the procedures of `generar.desde`, plus those of `generar.avanzar`).
  // Returns the plan and the group to be revealed instead of rolling, or null.
  function generatedProgress(proc) {
    const DG = N.dungeon;
    if (!DG || !proc || !App.engine) return null;
    const mp = App.engine.dungeonMap(false), cfg = mp && generateConfig(mp);
    if (!cfg || !DG.generatedOne(App.game.datos, mp)) return null;
    const procs = Object.values(cfg.desde || {}).concat(cfg.avanzar || []);
    if (!procs.includes(proc)) return null;
    const gr = DG.groupToAdvance(App.game.datos, mp);
    return gr ? { mapa: mp, grupo: gr } : null;
  }

  // In the plan's window, the same suggested rolls as the dungeon's sheet (Room, Corridor, Door…).
  function renderDungeonActions(map) {
    const l = dungeonPlace(map), acc = l ? sheetActions(l.lista, l.filtro) : [];
    if (!acc.length) return "";
    return '<div class="dg-actions"><p class="map-actions">' + acc.map(([a, i, pr]) =>
      '<button type="button"' + (pr ? ' class="primary"' : "") + ' data-dg-action="' + i + '"' + titleAttribute(a.descripcion || "") + ">" + esc(a.texto) + "</button>").join(" ") + "</p>" +
      whatEachDoes(acc.map(([a]) => a)) + "</div>";
  }

  function dungeonDialog(op) {
    const DG = N.dungeon, data = App.game.datos, st = DG.state(data);
    App.dg = Object.assign({ sel: null, msg: "", zoom: 1 }, App.dg, { msg: "" }, op || {});
    const map = DG.current(data);
    if (!map) {
      openSidePanel("mazmorra:", T("app.dungeon_map"), '<div class="dlg-dungeon"><h2>' + T("app.dungeon_map") + '</h2><p class="empty">' + T("app.no_dungeon_has_been_drawn_yet_roll") + "</p></div>", () => dungeonDialog({}));
      return;
    }
    // Next to the journal. When repainted it shows the current plan (a roll can draw on another one); with «Back», it returns to this one.
    const mapId = map.id;
    const reopen = () => {
      if (App.side.returning) { if (!DG.find(data, mapId)) return false; DG.state(data).actual = mapId; }
      dungeonDialog({});
    };
    const vis = DG.view(data, map), gen = DG.generatedOne(data, map), genCfg = !gen && generateConfig(map);
    const sel = vis.elementos.some((e) => e.id === App.dg.sel) ? App.dg.sel : null;
    const hereId = DG.here(data, map);
    const el = sel ? vis.elementos.find((e) => e.id === sel) : null;
    // A door chosen on the plan (App.dg.psel = "x,y,d"): what it joins and, with the padlock open, shift it, make it secret or remove it.
    const pq = !el && App.dg.psel ? (() => { const [x, y, d] = App.dg.psel.split(",").map(Number); return vis.puertas.find((q) => !q.abertura && q.x === x && q.y === y && q.d === d) || null; })() : null;
    const doorToken = () => {
      const sides = DG.doorSides(vis, pq).filter(Boolean), k = 'data-pos="' + App.dg.psel + '"';
      const joins = sides.length === 2 ? " " + T("app.between_and", { x: sides[0].etiqueta, x2: sides[1].etiqueta }) : sides.length ? " " + T("app.of_5", { x: sides[0].etiqueta }) + (pq.calle ? T("app.to_the_street") : T("app.to_the_outside")) : "";
      const arrows = DG.DIR[pq.d][0] !== 0 ? [["▲", 0, -1, T("app.up")], ["▼", 0, 1, T("app.down")]] : [["◀", -1, 0, T("app.to_the_left")], ["▶", 1, 0, T("app.to_the_right")]];
      return '<div class="dg-token"><b>' + (pq.secreta ? T("app.secret_door") : T("app.door")) + "</b>" + esc(joins) + "." +
        (!App.dg.libre ? ' <small class="muted">' + T("app.open_the_padlock_to_slide_it_change") + "</small>"
          : '<p class="dg-move">' + T("app.slide") + " " + arrows.map(([t, dx, dy, tt]) => '<button type="button" data-dg="puerta-mover" ' + k + ' data-dx="' + dx + '" data-dy="' + dy + '" title="' + T("app.one_square_along_the_same_wall", { tt }) + '" aria-label="' + T("app.slide_the_door", { tt }) + '">' + t + "</button>").join("") +
            ' <button type="button" data-dg="puerta-secreta" ' + k + ' data-yes="' + (pq.secreta ? "" : "1") + '">' + (pq.secreta ? T("app.stop_it_being_secret") : T("app.make_it_secret")) + "</button>" +
            (sides.length === 2 ? ' <button type="button" data-dg="puerta-quitar" ' + k + ' data-open="1" title="' + T("app.leaves_an_open_passage_without_a_door") + '">' + T("app.no_door_open_passage") + "</button>" : "") +
            (pq.calle ? "" : ' <button type="button" data-dg="puerta-quitar" ' + k + ' title="' + T("app.a_wall_is_left_where_it_was") + '">' + T("app.remove_from_the_map") + "</button>") + "</p>") + "</div>";
    };
    const typeName ={ sala: T("app.room_3"), pasillo: T("app.corridor_3"), escalera: T("app.stairs_2") };
    // A corridor made of several segments (see N.dungeon.firstSegment) appears once in the list, with the length of what is seen of all of it.
    const firstItem = (e) => e.tipo === "pasillo" ? DG.firstSegment(vis, e) : e;
    const hereRoot = (() => { const a = vis.elementos.find((x) => x.id === hereId); return a ? firstItem(a) : null; })();
    const corridorLength = (e) => { const r = firstItem(e); return vis.elementos.filter((x) => x.tipo === "pasillo" && firstItem(x) === r).reduce((n, x) => n + x.celdas.length, 0); };
    const escM = dungeonScale(map), mt = (n) => dungeonMeters(n, escM), interior = N.interior && N.interior.is(data, map);
    const detail = (e) => e.tipo === "sala" ? (interior ? "" : e.forma + ", ") + (e.ancho === e.alto ? mt(e.ancho) + " m" : mt(e.ancho) + " × " + mt(e.alto) + " m") + (e.salidas ? T("app.exit_s", { exits: e.salidas }) : "")
      : e.tipo === "pasillo" ? mt(corridorLength(e)) + " m"
      : e.tipo === "escalera" && e.conecta ? (() => { const o = DG.find(data, e.conecta.mapa), oe = o && o.elementos.find((x) => x.id === e.conecta.el); return o ? (e.llegada ? T("app.they_come_from", { name: o.nombre }) : T("app.they_lead_to", { name: o.nombre })) + (oe ? " (" + oe.etiqueta + ")" : "") : ""; })() : "";
    // What came up when it was drawn (contents of the room, details…); a corridor of several segments keeps it in one of them.
    const notesOf = (e) => {
      const group = e.tipo === "pasillo" ? vis.elementos.filter((x) => x.tipo === "pasillo" && firstItem(x) === firstItem(e)) : [e];
      const g = group.find((x) => x.notas && x.notas.length);
      const ownOnes = g ? g.notas : [];
      // That of «Dungeon entrance» goes with the first thing that was drawn (what is at the entrance), on the entrance plan.
      const mapFirst = !map.base && map.elementos[0], inEntry = mapFirst && (e === mapFirst || (e.tipo === "pasillo" && firstItem(e) === firstItem(mapFirst)));
      const ent = inEntry && map.notas && map.notas.length ? [T("app.entrance_2", { notes: map.notas.join(" ") })] : [];
      return ent.concat(ownOnes).map((t) => " · " + esc(t)).join("");
    };
    // The points of interest of that room, corridor or stairs, with their sheet.
    const pointsHtml = (e) => {
      const ps = itemPoints(map.elementos.find((x) => x.id === firstItem(e).id) || firstItem(e));
      return ps.length ? '<p class="dg-points">' + (ps.length > 1 ? T("app.points_of_interest") + " " : T("app.point_of_interest_3") + " ") + ps.map((p) => "<b>" + esc(visibleName(p.lista, p.el)) + '</b> <button type="button" data-edit="' + esc(p.lista) + '" data-id="' + esc(p.el.id) + '">' + T("app.open_sheet") + "</button>").join(" · ") + "</p>" : "";
    };
    // A space for the player's notes in each room, corridor or stairs (a corridor of several segments has only one).
    const noteBox = (e) => {
      const r = firstItem(e), real = map.elementos.find((x) => x.id === r.id) || r;
      return '<textarea class="dg-player-note" rows="2" data-dg-note="' + esc(real.id) + '" data-map="' + esc(map.id) + '" aria-label="' + T("app.your_notes_on", { label: esc(e.etiqueta) }) + '" placeholder="' + T("app.your_notes_on_2", { label: esc(e.etiqueta) }) + '">' + esc(real.nota || "") + "</textarea>";
    };
    // With the padlock open: enlarge or shrink what is chosen one square at a time (requested by the player, 2026-12-13). A room grows to the
    // right (x) or downward (y); a corridor, at its end, only along the axis it runs on. Stairs do not change size.
    const sizeButtons = (e) => {
      if (e.tipo === "escalera") return "";
      const axisX = e.tipo === "pasillo" ? N.dungeon.DIR[e.d0][0] !== 0 : null;
      return ' <span class="dg-size">' + T("app.size") + " " + [["+x", "x", 1, T("app.one_square_wider_grows_to_the_right")], ["−x", "x", -1, T("app.one_square_narrower_shrinks_from_the")], ["+y", "y", 1, T("app.one_square_taller_grows_downwards")], ["−y", "y", -1, T("app.one_square_shorter_shrinks_from_the")]]
        .map(([t, axis, k, tt]) => {
          const no = axisX !== null && (axis === "x") !== axisX;
          return '<button type="button" data-dg="tamano" data-id="' + e.id + '" data-axis="' + axis + '" data-change="' + k + '"' + (no ? ' disabled title="' + T("app.this_corridor_runs_along_the_make_it", { x: (axisX ? T("app.width") : T("app.height")) }) + " " + (axisX ? "+x / −x" : "+y / −y") + '"' : ' title="' + (e.tipo === "pasillo" ? (k > 0 ? T("app.one_square_longer_at_the_end") : T("app.one_square_shorter_at_the_end")) : tt) + '"') + ">" + t + "</button>";
        }).join("") + "</span>";
    };
    const list = vis.elementos.length
      ? '<ul class="dg-list">' + vis.elementos.filter((e) => firstItem(e) === e || e.id === sel).map((e) => '<li><button type="button" class="link' + (e.id === sel ? " selected" : "") + '" data-dg-el="' + e.id + '">' + esc(e.etiqueta) + "</button> " + esc(typeName[e.tipo] + (detail(e) ? ": " + detail(e) : "")) + (e.id === hereId || e === hereRoot ? ' <span class="dg-here-list">· ' + T("app.you_are_here_2") + "</span>" : "") + (e.superpone ? ' <span class="dg-notice">' + T("app.overlaps_2") + "</span>" : "") + "</li>").join("") + "</ul>"
      : '<p class="empty">' + T("app.nothing_has_been_drawn_yet_roll_a") + "</p>";
    const levels = DG.levels(data, map).filter((x) => x === map || DG.view(data, x).elementos.length), hasLevel = (dir) => levels.some((x) => (x.nivel || 0) === (map.nivel || 0) + dir);
    const P = App.dg.panels = App.dg.panels || {};
    const panel = (which, html) => '<div class="map-panel" data-dg-box="' + which + '"' + (P[which] ? "" : " hidden") + ">" + html + "</div>";
    const levelName = (n) => interior ? N.interior.floorName(n) : DG.levelName(n);
    const interiorCfg = interior ? interiorsConfig() : null;
    const h = '<div class="dlg-dungeon with-canvas"><div class="map-head"><h2>' + (interior ? T("app.floor_plan") : T("app.dungeon_map")) + '</h2>' +
      '<label class="dg-sel-map">' + T("app.dungeon") + ' <select data-dg-map aria-label="' + T("app.which_dungeon_to_see") + '">' + st.mapas.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === map.id ? " selected" : "") + ">" + esc(x.nombre) + "</option>").join("") + "</select></label>" +
      (levels.length > 1 ? '<span class="dg-group dg-level" title="' + T("app.levels_of_this_dungeon_already") + '"><button type="button" data-dg="nivel" data-dir="1" title="' + T("app.go_up_to_the_level_above") + '" aria-label="' + T("app.go_up_a_level") + '"' + (hasLevel(1) ? "" : " disabled") + '>＋</button> <span class="dg-level-txt">' + esc(levelName(map.nivel || 0).replace(/^./, (c) => c.toUpperCase())) + '</span> <button type="button" data-dg="nivel" data-dir="-1" title="' + T("app.go_down_to_the_level_below") + '" aria-label="' + T("app.go_down_a_level") + '"' + (hasLevel(-1) ? "" : " disabled") + '>－</button></span>' : "") +
      (gen ? '<span class="dg-group"><button type="button" data-dg="ver" aria-pressed="' + (gen.ver ? "true" : "false") + '" title="' + (gen.ver ? T("app.hides_again_what_you_havent_explored") : T("app.shows_the_whole_dungeon_even_what_you")) + '">' + (gen.ver ? T("app.hide") : T("app.reveal")) + "</button></span>"
        : genCfg ? '<span class="dg-group"><button type="button" data-dg="generar" title="' + T("app.builds_the_whole_dungeon_at_once") + '">' + T("app.generate_2") + "</button></span>" : "") +
      '<span class="dg-group"><button type="button" data-dg="deshacer" title="' + T("app.removes_the_last_thing_placed_and") + '"' + (map.historial.length ? "" : " disabled") + ">" + T("app.undo") + "</button> " +
      '<button type="button" data-dg="candado" aria-pressed="' + (App.dg.libre ? "true" : "false") + '" title="' + (App.dg.libre ? T("app.rooms_and_doors_can_be_dragged_tap") : T("app.rooms_and_doors_are_locked_dragging")) + '">' + (App.dg.libre ? T("app.move_4") : T("app.locked")) + "</button></span>" +
      '<span class="dg-group map-zoom"><button type="button" data-dg="zoom" data-step="menos" title="' + T("app.zoom_out") + '" aria-label="' + T("app.zoom_out") + '">−</button> <button type="button" class="dg-zoom-txt" data-dg="zoom" data-step="uno" title="' + T("app.normal_size_100_centered_on_where_you") + '" aria-label="' + T("app.normal_size_centered_on_where_you_are") + '">' + Math.round(((App.dg.zoom) || 1) * 100) + '%</button> <button type="button" data-dg="zoom" data-step="mas" title="' + T("app.zoom_in") + '" aria-label="' + T("app.zoom_in") + '">+</button> <button type="button" data-dg="zoom" data-step="ajustar" title="' + T("app.show_the_whole_plan") + '">' + T("app.fit") + "</button></span></div>" +
      panel("fichas", tokensPanelHtml('data-dg="ficha-nueva"', T("app.at_the_starting_point"))) +
      panel("piezas", dungeonPiecesPanelHtml(interior)) +
      panel("elementos", list) +
      panel("opciones", '<p><button type="button" data-dg="nuevo" title="' + T("app.starts_an_empty_map_for_example_for") + '">' + T("app.new_map") + '</button> <small class="muted">' + T("app.starts_an_empty_plan_for_another") + "</small></p>") +
      panel("ayuda", interior ? '<p class="help">' + esc((interiorCfg && interiorCfg.cfg.ayuda) || T("app.each_square_is_m", { mt: mt(1) })) + "</p>" : '<p class="help">' + T("app.each_square_is_3_m_generate_builds", { SHEETS_HELP: SHEET_HELP }) + '</p>') +
      (App.dg.piece ? '<p class="dg-msg dg-place" role="status">' + T("app.tap_the_plan_where_this_goes_2", { name: esc(App.dg.piece.nombre) }) + ' <button type="button" data-dg="pieza-no">' + T("app.cancel") + "</button></p>" : "") +
      (App.dg.msg ? '<p class="dg-msg" role="status">' + esc(App.dg.msg) + "</p>" : "") +
      '<div class="dg-canvas' + (App.dg.libre ? " dg-free" : "") + (App.dg.piece ? " dg-placing" : "") + '">' + dungeonSvg(map, sel) + '</div><div class="dg-side map-info"><h3>' + esc(map.nombre) + "</h3>" + dungeonSummary(map) + renderDungeonActions(map) +
      // With nothing chosen, that of where you are is shown (so the contents are seen as soon as you enter a room or a corridor).
      (pq ? doorToken() : "") +
      (!el && !pq && hereRoot ? '<div class="dg-token"><b>' + esc(hereRoot.etiqueta) + "</b> " + esc(typeName[hereRoot.tipo] + (detail(hereRoot) ? ": " + detail(hereRoot) : "")) + notesOf(hereRoot) + pointsHtml(hereRoot) + noteBox(hereRoot) + "</div>" : "") +
      (el ? '<div class="dg-token"><b>' + esc(el.etiqueta) + "</b> " + esc(typeName[el.tipo] + (detail(el) ? ": " + detail(el) : "")) + notesOf(el) + pointsHtml(el) + noteBox(el) + (!App.dg.libre ? "" : '<p class="dg-move">' + T("app.move_5") + " " + [["◀", -1, 0, T("app.to_the_left")], ["▲", 0, -1, T("app.up")], ["▼", 0, 1, T("app.down")], ["▶", 1, 0, T("app.to_the_right")]].map(([t, dx, dy, tt]) => '<button type="button" data-dg="mover" data-id="' + el.id + '" data-dx="' + dx + '" data-dy="' + dy + '" title="' + T("app.one_square_with_its_exits", { tt }) + '" aria-label="' + T("app.move_3", { tt }) + '">' + t + "</button>").join("") + ' <button type="button" data-dg="girar" data-id="' + el.id + '" title="' + T("app.turn_90_to_the_right") + '">' + T("app.turn") + "</button>" + sizeButtons(el) + ' <button type="button" data-dg="borrar" data-id="' + el.id + '">' + T("app.remove_from_the_map") + "</button></p>") +
"</div>" : "") +
      "</div></div>";
    // On redrawing, what was seen stays in the same place even if the drawing grows upward or to the left (another margin, something new).
    const prior = $(".dg-canvas"), svA = prior && prior.querySelector("svg"), vbA = svA && svA.viewBox.baseVal;
    const pos = prior ? [prior.scrollLeft, prior.scrollTop, vbA ? vbA.x : null, vbA ? vbA.y : null, Number(prior.dataset.zoom) || null, prior.dataset.map] : null;
    openSidePanel("mazmorra:" + map.id, T("app.plan_2", { name: map.nombre }), h, reopen, () => {
      // In the «Back» bar: the buttons that open each panel (as on the hex map).
      $("#side-extra").innerHTML = [["fichas", T("app.tokens"), T("app.add_and_delete_player_tokens")], ["piezas", T("app.pieces"), T("app.place_rooms_corridors_stairs_doors_and")], ["elementos", T("app.elements", { nItems: vis.elementos.length }), T("app.list_of_rooms_corridors_and_stairs")], ["opciones", T("app.options"), T("app.new_map")], ["ayuda", T("app.help"), T("app.how_to_use_the_plan")]]
        .map(([c, t, tt]) => '<button type="button" data-dg-panel="' + c + '" aria-pressed="' + (P[c] ? "true" : "false") + '" title="' + tt + '">' + t + "</button>").join("");
    });
    const fresh = $(".dg-canvas"), svN = fresh && fresh.querySelector("svg"), vbN = svN && svN.viewBox.baseVal, zN = App.dg.zoom || 1;
    if (fresh) { fresh.dataset.zoom = zN; fresh.dataset.map = map.id; }
    if (fresh && pos) {
      const runs = vbN && pos[2] !== null && pos[4] === zN && pos[5] === map.id;
      fresh.scrollLeft = pos[0] + (runs ? (pos[2] - vbN.x) * zN : 0);
      fresh.scrollTop = pos[1] + (runs ? (pos[3] - vbN.y) * zN : 0);
    }
    // When a plan is opened (or when it gets more rooms) it is adjusted on its own so that it is seen whole, unless you set the zoom by hand.
    const count = vis.elementos.length;
    if (!App.dg.manualZoom && (App.dg.mapAdjust !== map.id || App.dg.countAdjust !== count)) { App.dg.mapAdjust = map.id; App.dg.countAdjust = count; fitDungeon(); }
  }

  function connectionsDialog(op) {
    const st = App.cx = Object.assign({ center: null, modo: "centro", depth: 1, listFilter: "", typeFilter: "", resultado: null, msg: "" }, App.cx, op || {});
    const all = allConnections();
    if (!st.center || !CX.item(App.game, st.center)) st.center = defaultItem(all);
    if (!st.center) {
      openSidePanel("relaciones:", T("app.relationship_map"), '<div class="dlg-connections"><h2>' + T("app.relationship_map") + '</h2><p class="empty">' + T("app.there_are_no_npcs_places_threads_or") + "</p></div>", () => connectionsDialog());
      return;
    }
    const center = st.center;
    const neighb = CX.neighbors(all, center, refName);
    const dis = st.modo === "todo" && all.length ? arrangeAll(all) : arrangeCenter(center, all, st.depth);
    const usedTypes = Array.from(new Set(neighb.map((v) => v.conexion.tipo).filter(Boolean)));
    const usedLists = Array.from(new Set(neighb.map((v) => v.con.lista)));
    if (st.listFilter && !usedLists.includes(st.listFilter)) st.listFilter = "";
    if (st.typeFilter && !usedTypes.includes(st.typeFilter)) st.typeFilter = "";
    const filtered = neighb.filter((v) => (!st.listFilter || v.con.lista === st.listFilter) && (!st.typeFilter || v.conexion.tipo === st.typeFilter));
    const sel = (value, current) => (value === current ? " selected" : "");
    const strengthOptions = (f) => [1, 2, 3, 4, 5].map((x) => '<option value="' + x + '"' + (x === f ? " selected" : "") + ">" + x + " · " + CX.STRENGTH_NAMES[x] + "</option>").join("");

    let h = '<div class="dlg-connections"><h2>' + T("app.relationship_map") + "</h2>" +
      '<p class="cn-bar"><label>' + T("app.element") + ' <select data-cn-center aria-label="' + T("app.element_in_the_center") + '">' + itemOptions(refKey(center)) + "</select></label> " +
      "<label>" + T("app.see") + ' <select data-cn-mode aria-label="' + T("app.what_to_show") + '"><option value="centro"' + sel("centro", st.modo) + ">" + T("app.around_this_element") + '</option><option value="todo"' + sel("todo", st.modo) + ">" + T("app.the_whole_map") + "</option></select></label> " +
      (st.modo === "centro" ? "<label>" + T("app.up_to") + ' <select data-cn-depth aria-label="' + T("app.up_to_how_many_steps_away") + '"><option value="1"' + (st.depth === 1 ? " selected" : "") + ">" + T("app.its_direct_connections") + '</option><option value="2"' + (st.depth === 2 ? " selected" : "") + ">" + T("app.two_steps") + "</option></select></label> " : "") +
      '<button type="button" data-cn="ficha" title="' + T("app.open_the_sheet_of_the_element") + '">' + T("app.open_sheet") + "</button></p>" +
      '<div class="cn-body"><div class="cn-canvas">' + (all.length ? connectionsSvg(dis, all, center) : '<p class="empty">' + T("app.there_are_no_connections_yet_use") + "</p>") +
      '<p class="cn-legend"><small class="muted">' + T("app.the_thicker_the_line_and_the_higher", { TYPES: CX.TYPES.map((t) => '<span class="cn-type" style="--c:' + t.color + '">' + esc(t.texto) + "</span>").join(" ") }) +
      "</small></p></div>" +
      '<div class="cn-side"><h3>' + esc(refName(center)) + ' <small class="muted">' + esc(listText(center.lista)) + "</small></h3>";

    // Neighbors ordered by strength.
    if (neighb.length) {
      h += '<p class="cn-filters"><label>' + T("app.list") + ' <select data-cn-filter-list><option value="">' + T("app.all") + "</option>" + usedLists.map((l) => '<option value="' + esc(l) + '"' + sel(l, st.listFilter) + ">" + esc(listText(l)) + "</option>").join("") + "</select></label> " +
        "<label>" + T("app.type_2") + ' <select data-cn-filter-type><option value="">' + T("app.all_2") + "</option>" + usedTypes.map((t) => '<option value="' + esc(t) + '"' + sel(t, st.typeFilter) + ">" + esc(t) + "</option>").join("") + "</select></label></p>";
      h += '<ul class="cn-neighbors">' + filtered.map((v) => {
        const c = v.conexion;
        const par = ' data-to="' + esc(refKey(c.a)) + '" data-b="' + esc(refKey(c.b)) + '"';
        return '<li><button type="button" class="link" data-cn="centrar" data-list="' + esc(v.con.lista) + '" data-id="' + esc(v.con.id) + '" title="' + T("app.center_the_map_on_this_element") + '">' + esc(refName(v.con)) + "</button> " +
          '<small class="muted">' + esc(listText(v.con.lista)) + "</small><br>" +
          '<select class="cn-strength-sel" data-cn-strength' + par + ' aria-label="' + T("app.intensity_2") + '">' + strengthOptions(c.fuerza) + "</select> " +
          '<input class="cn-type-in" list="cn-types" data-cn-type' + par + ' value="' + esc(c.tipo || "") + '" placeholder="tipo" aria-label="' + T("app.type_of_connection") + '"> ' +
          (c.derived
            ? '<small class="muted" title="' + T("app.it_comes_from_a_field_on_the") + '">' + T("app.from_the_sheet", { of: esc(c.de) }) + "</small>"
            : '<button type="button" data-cn="borrar" data-id="' + esc(c.id) + '" title="' + T("app.remove_this_connection") + '" aria-label="' + T("app.remove_connection") + '">×</button>') + "</li>";
      }).join("") + (filtered.length ? "" : '<li class="empty">' + T("app.none_with_that_filter") + "</li>") + "</ul>";
    } else h += '<p class="empty">' + T("app.this_element_has_no_connections_yet") + "</p>";

    // Connect with another one.
    h += '<form id="connection-form" class="cn-new"><h4>' + T("app.connect_with") + "</h4><label>" + T("app.with_2") + ' <select name="con" required><option value="">' + T("app.choose") + "</option>" + itemOptions("", center) + "</select></label> " +
      "<label>" + T("app.intensity_2") + ' <select name="fuerza">' + strengthOptions(CX.DEFAULT_STRENGTH) + "</select></label> " +
      "<label>" + T("app.type_2") + ' <input name="tipo" list="cn-types" placeholder="' + T("app.ally_enemy_family") + '"></label> <button class="primary">' + T("app.connect") + "</button></form>" +
      '<datalist id="cn-types">' + CX.TYPES.map((t) => '<option value="' + esc(t.id) + '">').join("") + "</datalist>";

    // Choose one with a die weighted by the strength.
    h += '<div class="cn-choose"><h4>' + T("app.pick_one") + '</h4><p class="help">' + T("app.rolls_a_die_among_the_ones_above") + "</p>" +
      '<button type="button" class="primary" data-cn="elegir"' + (filtered.length ? "" : " disabled") + ">" + T("app.pick_one_of", { nFiltered: filtered.length }) + "</button>";
    if (st.resultado) {
      const r = st.resultado;
      h += '<div class="cn-result"><p><b>' + esc(r.nombre) + '</b> <small class="muted">' + T("app.roll_of", { roll: r.tirada, total: r.total }) + '</small></p><table class="table"><tbody>' +
        r.candidates.map((c) => "<tr" + (c.elegido ? ' class="chosen"' : "") + "><td>" + esc(c.nombre) + "</td><td>" + (c.desde === c.hasta ? c.desde : c.desde + "-" + c.hasta) + "</td><td>" + Math.round(c.prob * 100) + " %</td></tr>").join("") + "</tbody></table></div>";
    }
    h += "</div>" + (st.msg ? '<p class="learned">' + esc(st.msg) + "</p>" : "") + "</div></div></div>";
    st.msg = "";
    const viewCenter = Object.assign({}, center);
    openSidePanel("relaciones:" + refKey(center), T("app.relationships", { refName: refName(center) }), h, () => connectionsDialog({ center: viewCenter }));
  }

  function chooseByConnection() {
    const st = App.cx;
    const neighb = CX.neighbors(allConnections(), st.center, refName).filter((v) => (!st.listFilter || v.con.lista === st.listFilter) && (!st.typeFilter || v.conexion.tipo === st.typeFilter));
    const r = CX.choose(neighb);
    if (!r) return;
    const name = refName(r.elegido.con);
    st.resultado = { nombre: name, tirada: r.tirada, total: r.total, candidates: r.candidates.map((c) => ({ nombre: refName(c.neighbor.con), desde: c.desde, hasta: c.hasta, prob: c.probabilidad, elegido: c === r.candidates.find((x) => x.neighbor === r.elegido) })) };
    App.game.annotate({ tipo: "sistema", texto: T("app.connections_of_was_picked_roll_of_by", { refName: refName(st.center), name: name, roll: r.tirada, total: r.total }) });
  }

  // Changes the strength or the type of a connection (the one derived from a sheet is left set by hand).
  function changeConnection(a, b, changes) {
    const ra = readRef(a), rb = readRef(b);
    if (!ra || !rb) return;
    const current = allConnections().find((c) => CX.pairKey(c.a, c.b) === CX.pairKey(ra, rb));
    if (!current) return;
    CX.save(App.game, Object.assign({ a: ra, b: rb, fuerza: current.fuerza, tipo: current.tipo }, changes));
  }

  // ---------- Hex map ----------
  // A list with `mapa: { campo, color_por }` draws its items on a hex grid according to the code of the field
  // (column + row, e.g. 1307 = column 13, row 07). It saves nothing separately: it comes from the codes.

  const HEX = 30;

  // Hex codes (in utils.js): they allow negatives, e.g. -01-05 (the map grows beyond 00).
  const readCode = U.readCode, hexCode = U.hexCode, digits = U.digits;
  // Columns or rows that drop half a hex (also with negative numbers: −1 is odd).
  function lowerHex(n, cfg) { const odd = Math.abs(n % 2) === 1; return cfg.desplazadas === "pares" ? !odd : odd; }

  function mapConfig(list) {
    const everyone = App.game.datos.mapas = App.game.datos.mapas || {};
    // Always the same object: whoever kept it (e.g. when generating, which waits and meanwhile the map is repainted) goes on writing to that of the game.
    const cfg = everyone[list] = everyone[list] || {};
    if (!cfg.orientacion) cfg.orientacion = "plano";
    if (!cfg.desplazadas) cfg.desplazadas = "impares";
    return cfg;
  }

  // Center of a hex. `col` and `row` are the real numbers of the code (which ones drop depends on them);
  // `o` ({ c0, f0 }) is the visible corner, so as not to leave empty space at the left and at the top.
  function hexCenter(col, row, cfg, o) {
    o = o || { c0: 0, f0: 0 };
    const height = Math.sqrt(3) * HEX;
    const lowered = (n) => lowerHex(n, cfg);
    const dc = col - o.c0, df = row - o.f0;
    if (cfg.orientacion === "punta") return { x: height / 2 + dc * height + (lowered(row) ? height / 2 : 0), y: HEX + df * 1.5 * HEX };
    return { x: HEX + dc * 1.5 * HEX, y: height / 2 + df * height + (lowered(col) ? height / 2 : 0) };
  }

  function hexPoints(cx, cy, tip, radius) {
    const p = [], r = radius || HEX;
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 180) * (60 * k + (tip ? 30 : 0));
      p.push((cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1));
    }
    return p.join(" ");
  }

  // Places with a code: Map "col,row" → { col, fila, ancho, items }. `unread` = those that have a code that is not understood.
  function mapCells(list) {
    const field = App.content.estado.listas[list].mapa.campo;
    const cells = new Map(), unread = [];
    for (const it of App.game.list(list)) {
      const raw = (it.campos || {})[field];
      if (it.cerrado || !raw) continue;
      const code = readCode(raw);
      if (!code) { unread.push(it); continue; }
      const k = code.col + "," + code.row;
      if (!cells.has(k)) cells.set(k, Object.assign(code, { items: [] }));
      cells.get(k).items.push(it);
    }
    return { celdas: cells, unread };
  }

  // Is anything known about this hex? With «what I know» (color_por) empty there is fog: the hex looks gray and without a title.
  function isKnown(def, it) {
    const k = def.mapa.color_por;
    return !k || !!String((it.campos || {})[k] || "");
  }

  // Color according to the main feature (palette of the pack).
  function hexColor(def, it) {
    const col = def.mapa.colores;
    if (!col) return "var(--accent)";
    return col.paleta[String((it.campos || {})[col.campo] || "")] || col.defecto || "var(--accent)";
  }

  // Discovering while traveling (`mapa.descubrir`): what is known of each hex is saved in the game's map
  // (`datos.mapas.<lista>.conocidas`), not on the sheet. "todo" = it looks as always; "terreno" = only its terrain; nothing = fog.
  const SEEN_LEVELS = ["", "terreno", "todo"];
  function hasMapFog(def, cfg) { return !!cfg.niebla && !!(def.mapa.color_por || def.mapa.descubrir); }
  function mapTerrainField(def) { return (def.mapa.descubrir || {}).campo_terreno || (def.mapa.generador || {}).campo_terreno || ""; }
  function seenLevel(def, cfg, k, it) {
    if (def.mapa.descubrir) return cfg.aqui === k ? "todo" : String((cfg.conocidas || {})[k] || "");
    return isKnown(def, it) ? "todo" : "";
  }
  function raiseSeen(cfg, k, level) {
    if (SEEN_LEVELS.indexOf(level) < 1) return;
    cfg.conocidas = cfg.conocidas || {};
    if (SEEN_LEVELS.indexOf(level) > SEEN_LEVELS.indexOf(String(cfg.conocidas[k] || ""))) cfg.conocidas[k] = level;
  }
  function terrainOf(def, it) {
    const field = mapTerrainField(def), id = String(((it && it.campos) || {})[field] || "");
    const v = ((def.campos[field] || {}).valores || []).find((x) => x.id === id);
    return { id, texto: v ? v.texto : id, color: (def.mapa.colores && def.mapa.colores.paleta[id]) || "var(--muted)" };
  }

  // Where the player is: what they saved or, by default, the center of the map.
  function currentPosition(cfg, c0, c1, f0, f1) {
    if (cfg.aqui) { const [c, f] = cfg.aqui.split(",").map(Number); return { c, f }; }
    return { c: Math.round((c0 + c1) / 2), f: Math.round((f0 + f1) / 2) };
  }

  const ZOOM_MIN = 0.1, ZOOM_MAX = 3;

  function applyZoom(list, z, point) {
    const l = $(".map-canvas"), s = l && l.querySelector("svg");
    if (!s) return;
    z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
    const W = Number(s.dataset.w), H = Number(s.dataset.h);
    // The zoom is centered on the view, or on the point (px inside the canvas) where the pointer is.
    const mx = point ? point.x : l.clientWidth / 2, my = point ? point.y : l.clientHeight / 2;
    const cx = (l.scrollLeft + mx) / (s.clientWidth || 1), cy = (l.scrollTop + my) / (s.clientHeight || 1);
    s.setAttribute("width", Math.ceil(W * z)); s.setAttribute("height", Math.ceil(H * z));
    l.scrollLeft = cx * W * z - mx; l.scrollTop = cy * H * z - my;
    $("#zoom-txt").textContent = Math.round(z * 100) + "%";
    mapConfig(list).zoom = z;
    App.game.save();
  }

  function mapZoom(list) { return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, mapConfig(list).zoom || 1)); }

  function changeZoom(list, order) {
    const l = $(".map-canvas"), s = l && l.querySelector("svg");
    if (!s) return;
    const z = mapZoom(list);
    if (order === "+") applyZoom(list, z * 1.25);
    else if (order === "-") applyZoom(list, z / 1.25);
    else if (order === "ajustar") applyZoom(list, Math.min(l.clientWidth / Number(s.dataset.w), l.clientHeight / Number(s.dataset.h)) * 0.98);
    else applyZoom(list, Number(order) || 1);
  }

  function centerOnHere(list) {
    const l = $(".map-canvas"), s = l && l.querySelector("svg");
    if (!s) return;
    const z = mapZoom(list);
    l.scrollLeft = Number(s.dataset.ax) * z - l.clientWidth / 2;
    l.scrollTop = Number(s.dataset.ay) * z - l.clientHeight / 2;
  }

  // Map panels opened from the bar (options, legend): they are remembered on repainting.
  function renderMapPanels(m, panels) {
    if (!m) return;
    for (const p of m.querySelectorAll(".map-panel")) p.hidden = !panels[p.dataset.panel];
    for (const b of document.querySelectorAll("#side-extra [data-map-panel]")) b.setAttribute("aria-pressed", panels[b.dataset.mapPanel] ? "true" : "false");
  }

  function toggleMapPanel(which) {
    const m = $("#side-content .dlg-map");
    if (!m) return;
    const remembered = (App.side.mapas || {})[m.dataset.list];
    if (!remembered) return;
    const panels = remembered.panels = remembered.panels || {};
    panels[which] = !panels[which];
    renderMapPanels(m, panels);
  }

  function mapDialog(list, sel, message) {
    const def = App.content.estado.listas[list];
    if (!def || !def.mapa || !def.mapa.campo) return false;
    // Next to the journal: when repainted (the game changed, or «Back») it keeps the chosen hex and the scroll.
    const viewKey = "mapa:" + list, viewTitle = def.mapa.texto || T("app.map");
    // (If it comes back with «Back» from another view, `App.side.maps` remembers it.)
    App.side.mapas = App.side.mapas || {};
    const remembered = App.side.mapas[list] = App.side.mapas[list] || {};
    const prior = $("#side-content .dlg-map[data-list='" + CSS.escape(list) + "']");
    if (sel === undefined && App.side.refreshing) sel = (prior && prior.dataset.sel) || remembered.sel;
    const previousCanvas = App.side.refreshing && prior && prior.querySelector(".map-canvas");
    const previousScroll = previousCanvas ? [previousCanvas.scrollLeft, previousCanvas.scrollTop] : App.side.refreshing ? remembered.scroll : null;
    const reopen = () => mapDialog(list);
    const cfg = mapConfig(list), tip = cfg.orientacion === "punta";
    const { celdas: cells, unread } = mapCells(list);
    const fog = hasMapFog(def, cfg), zoom = mapZoom(list);
    const guide = def.mapa.guia_rapida;
    const title = '<h2>' + esc(def.mapa.texto || T("app.map")) + N.help.button("mapa:" + list) +
      (guide && guide.texto ? ' <button type="button" class="map-guide" data-help-op="nota" data-help-v="mapa-guia:' + esc(list) + '" title="' + T("app.opens_or_closes_a_summary_of_how") + '">' + esc(guide.boton || T("app.how_it_works_2")) + "</button>" : "") + "</h2>";
    // How it is numbered, generate and undo: with the map already drawn they go in a panel opened from the bar above.
    const options = '<p class="map-config">' + T("app.hexes") + ' <select data-map-cfg="orientacion" aria-label="' + T("app.orientation") + '"><option value="plano"' + (tip ? "" : " selected") + ">" + T("app.flat_side_up") + '</option><option value="punta"' + (tip ? " selected" : "") + ">" + T("app.point_up") + "</option></select> " +
      "<select data-map-cfg=\"desplazadas\" aria-label=\"" + T("app.which_ones_sit_half_a_hex_lower") + "\"><option value=\"impares\"" + (cfg.desplazadas === "impares" ? " selected" : "") + ">" + (tip ? T("app.odd_rows") : T("app.odd_columns")) + " " + T("app.sit_lower") + "</option><option value=\"pares\"" + (cfg.desplazadas === "pares" ? " selected" : "") + ">" + (tip ? T("app.even_rows") : T("app.even_columns")) + " " + T("app.sit_lower") + "</option></select> " +
      "<small>" + T("app.as_your_map_numbers_them_remembered_in") + "</small> " +
      (def.mapa.generador ? '<button type="button" class="primary" data-generate-map="' + esc(list) + '" title="' + T("app.create_a_new_map_with_random_terrain") + '">' + T("app.generate_a_map") + "</button>" : "") + "</p>" +
      renderBatch(list, cfg);
    const zoomBar = '<p class="map-config"><span class="map-zoom"><button type="button" data-zoom="-" title="' + T("app.zoom_out_the_mouse_wheel_works_too") + '" aria-label="' + T("app.zoom_out") + '">−</button> <span id="zoom-txt">' + Math.round(zoom * 100) + '%</span> ' +
      '<button type="button" data-zoom="+" title="' + T("app.zoom_in_the_mouse_wheel_works_too") + '" aria-label="' + T("app.zoom_in") + '">+</button> <button type="button" data-zoom="ajustar" title="' + T("app.fit_the_whole_map_in_the_window") + '">' + T("app.fit") + '</button> <button type="button" data-zoom="1" title="' + T("app.normal_size") + '">100 %</button> ' +
      '<button type="button" data-go-here title="' + T("app.center_the_map_on_your_location") + '">' + T("app.my_location") + "</button></span> " +
      (def.mapa.color_por || def.mapa.descubrir ? '<label class="map-view" title="' + (def.mapa.descubrir ? T("app.hexes_you_havent_visited_yet_look_grey") : T("app.hexes_you_know_nothing_about_yet_what")) + " " + T("app.fog_hide_what_i_dont_know") + '"><input type="checkbox" data-map-cfg="niebla"' + (cfg.niebla ? " checked" : "") + "> " + T("app.fog") + "</label>" : "") + "</p>";
    const size = cfg.tam;
    if (!cells.size && !size) {
      openSidePanel(viewKey, viewTitle, '<div class="dlg-map" data-list="' + esc(list) + '">' + title + options + '<p class="empty">' + T("app.there_are_no_places_yet_with_a") + "</p>" +
        (unread.length ? "<p><small>" + T("app.not_understood", { unread: unread.map((x) => esc(x.nombre)).join(", ") }) + "</small></p>" : "") + "</div>", reopen);
      return;
    }
    let c0 = Infinity, c1 = -Infinity, f0 = Infinity, f1 = -Infinity, width = 2;
    for (const c of cells.values()) { c0 = Math.min(c0, c.col); c1 = Math.max(c1, c.col); f0 = Math.min(f0, c.row); f1 = Math.max(f1, c.row); width = Math.max(width, c.ancho); }
    // Without a generated map a margin of one hex is left (without going past 00 if your codes are not negative: a paper map starts at 00 or 01).
    if (cells.size && !size) { c0 = c0 === 0 ? 0 : c0 - 1; f0 = f0 === 0 ? 0 : f0 - 1; c1 += 1; f1 += 1; }
    if (size) { c0 = Math.min(c0, size.c0); f0 = Math.min(f0, size.f0); c1 = Math.max(c1, size.c0 + size.cols - 1); f1 = Math.max(f1, size.f0 + size.filas - 1); width = Math.max(width, digits(c0, c1, f0, f1)); }
    c1 = Math.min(c1, c0 + 79); f1 = Math.min(f1, f0 + 79);
    const here = currentPosition(cfg, c0, c1, f0, f1), hereK = here.c + "," + here.f;
    // The strength of the color says how much is known (field `color_por`): from the faintest to the strongest.
    const cc = def.campos && def.campos[def.mapa.color_por];
    const states = ((cc && cc.valores) || []).filter((v) => v.id !== "");
    const intensity = (it) => {
      if (!states.length) return 0.85;
      const i = states.findIndex((v) => v.id === String(((it.campos || {})[def.mapa.color_por]) || ""));
      return i < 0 ? 0.6 : 0.45 + 0.55 * (states.length > 1 ? i / (states.length - 1) : 1);
    };
    const colors = def.mapa.colores, present = new Map();
    // Marks (`mapa.marcas`, e.g. 💀 in the hexes with a dungeon): what is in the hex or inside it (not crossed out)
    // with that value in that field. They are seen only in the hexes you know completely.
    const marks = Array.isArray(def.mapa.marcas) ? def.mapa.marcas : [], seenMarks = new Map();
    const marksOf = (cell) => {
      if (!marks.length || !cell) return [];
      const everyone = new Set();
      for (const it of cell.items) for (const id of withDescendants(list, it.id)) everyone.add(id);
      const els = App.game.list(list).filter((x) => everyone.has(x.id) && !x.cerrado);
      return marks.map((m) => ({ m, els: els.filter((x) => (m.valores || []).includes(String((x.campos || {})[m.campo] || ""))) })).filter((x) => x.els.length);
    };
    // Drawing of a mark (`marca.svg`: list of { d, c } = path on a 24×24 grid and its color), with a dark outline so that it can be read.
    const markStrokes = (m) => Array.isArray(m.svg) ? m.svg.filter((p) => p && typeof p.d === "string").map((p) =>
      '<path d="' + esc(p.d) + '" fill="' + esc(String(p.c || "#ccc")) + '" stroke="#15151a" stroke-width="1.3" stroke-linejoin="round"/>').join("") : "";
    let svg = "", pin = "", svgWidth = 0, svgHeight = 0, ax = 0, ay = 0, hasFog = false;
    for (let f = f0; f <= f1; f++) {
      for (let c = c0; c <= c1; c++) {
        const { x, y } = hexCenter(c, f, cfg, { c0, f0 });
        svgWidth = Math.max(svgWidth, x + HEX); svgHeight = Math.max(svgHeight, y + HEX);
        const k = c + "," + f, cell = cells.get(k);
        const code = hexCode(c, f, width);
        const it = cell && cell.items[0];
        const seen = !cell ? "" : fog ? seenLevel(def, cfg, k, it) : "todo";
        const knows = seen === "todo", onlyTerrain = seen === "terreno";
        const terr = onlyTerrain ? terrainOf(def, it) : null;
        let style = "", interior = "", terrain2 = "";
        if (cell && knows) {
          // Edge (the outer ring): the color of the terrain. Inside: that of the main feature. If they are the same, it is seen
          // in a single color. Without a terrain written down, all in the color of the feature.
          const tc = terrainOf(def, it), op = intensity(it).toFixed(2), feature = String((it.campos || {})[colors ? colors.campo : ""] || "");
          style = "fill:" + (tc.id ? tc.color : hexColor(def, it)) + ";fill-opacity:" + op;
          interior = "fill:" + hexColor(def, it) + ";fill-opacity:" + op;
          if (colors) present.set(feature, hexColor(def, it));
          if (colors && tc.id) present.set(tc.id, tc.color);
          if (tc.id && feature && feature !== tc.id) terrain2 = tc.texto.split(" / ")[0];   // «Bosque / jungla» → «Bosque»
        } else if (onlyTerrain) {
          style = "fill:" + terr.color + ";fill-opacity:.5";
          if (colors && terr.id) present.set(terr.id, terr.color);
        } else if (cell) { style = "fill:var(--muted);fill-opacity:.22"; hasFog = true; }
        const name = knows ? it.nombre : onlyTerrain ? terr.texto : "";
        const isHere = k === hereK;
        if (isHere) { ax = x; ay = y; }
        const mc = knows ? marksOf(cell) : [];
        for (const { m } of mc) seenMarks.set(m.icono, { t: m.texto || "", c: m.color || "", m });
        svg += '<g class="hx' + (cell ? " filled" : "") + (cell && !knows && !onlyTerrain ? " fog" : "") + (onlyTerrain ? " terrain-only" : "") + (isHere ? " here" : "") + (k === sel ? " sel" : "") + '" data-hx="' + k + '"><title>' +
          esc(code + (knows ? " · " + cell.items.map((z) => z.nombre).join(" / ") : onlyTerrain ? " · " + T("app.you_only_know_the_terrain", { text: terr.texto }) : cell ? " · " + T("app.unknown") : " " + T("app.not_written_down")) + (isHere ? " · " + T("app.you_are_here_2") : "") + mc.map(({ m, els }) => " · " + (m.texto || m.icono) + ": " + els.map((z) => z.nombre).join(", ")).join("")) + "</title>" +
          '<polygon points="' + hexPoints(x, y, tip) + '"' + (style ? ' style="' + style + '"' : "") + "/>" +
          (interior ? '<polygon class="hx-interior" points="' + hexPoints(x, y, tip, HEX - 6) + '" style="' + interior + '"/>' : "") +
          '<text x="' + x.toFixed(1) + '" y="' + (y + (mc.length ? 3 : 0) - (terrain2 ? 9 : name ? 5 : 0)).toFixed(1) + '" class="hx-code">' + code + "</text>" +
          (name ? '<text x="' + x.toFixed(1) + '" y="' + (y + (mc.length ? 3 : 0) + (terrain2 ? 2 : 8)).toFixed(1) + '" class="hx-name">' + esc(name.length > 11 ? name.slice(0, 10) + "…" : name) + (knows && cell.items.length > 1 ? " +" + (cell.items.length - 1) : "") + "</text>" : "") +
          // If the feature is not the terrain, the terrain goes below: «<Arctic>».
          (terrain2 ? '<text x="' + x.toFixed(1) + '" y="' + (y + (mc.length ? 3 : 0) + 11).toFixed(1) + '" class="hx-ter">' + esc("<" + (terrain2.length > 10 ? terrain2.slice(0, 9) + "…" : terrain2) + ">") + "</text>" : "") +
          // Each mark goes in a dark round badge with a light edge, so that it can be read over any hex color.
          mc.map(({ m }, i) => {
            const bx = x + (i - (mc.length - 1) / 2) * 21, by = y - (terrain2 ? 21 : 19);
            // With its own drawing (`svg` in the mark): color icon, without a badge.
            if (markStrokes(m)) return '<g transform="translate(' + (bx - 11).toFixed(1) + " " + (by - 11).toFixed(1) + ') scale(.9167)" pointer-events="none">' + markStrokes(m) + "</g>";
            return '<circle class="hx-mark-bg"' + (m.color ? ' style="fill:' + esc(m.color) + ';fill-opacity:1"' : "") + ' cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="9"/><text x="' + bx.toFixed(1) + '" y="' + (by + 4.2).toFixed(1) + '" class="hx-mark">' + esc(m.icono) + "</text>";
          }).join("") +
          "</g>";
        // «You are here»: the 📍 right against the right of the hex's number, slightly tilted, so that it is not confused with the one below.
        // It is drawn at the end (on top of everything): otherwise, the hexes drawn later cover its head.
        if (isHere) {
          const px = x + code.length * 2.4 + 1.5, py = y + (mc.length ? 3 : 0) - (terrain2 ? 9 : name ? 5 : 0) - 1;
          pin = '<g class="hx" pointer-events="none"><text x="' + px.toFixed(1) + '" y="' + py.toFixed(1) + '" transform="rotate(20 ' + px.toFixed(1) + " " + py.toFixed(1) + ')" class="hx-here">📍</text></g>';
        }
      }
    }
    svg += pin;
    // Legend: the colors on screen and what the strength of the color means.
    const colorField = colors && def.campos[colors.campo];
    const typeName = (id) => { const v = colorField && (colorField.valores || []).find((x) => x.id === id); return v ? v.texto : id || T("app.no_feature"); };
    const legend = '<p class="map-legend">' + Array.from(present).map(([id, color]) => '<span><i style="background:' + color + '"></i>' + esc(typeName(id)) + "</span>").join("") +
      (hasFog ? '<span><i style="background:var(--muted);opacity:.4"></i>' + T("app.unknown_2") + "</span>" : "") +
      Array.from(seenMarks).map(([ic, v]) => (markStrokes(v.m) ? '<span><svg viewBox="0 0 24 24" width="20" height="20" style="vertical-align:middle">' + markStrokes(v.m) + "</svg> " + esc(v.t) + "</span>" : '<span><b class="hx-legend-mark"' + (v.c ? ' style="background:' + esc(v.c) + '"' : "") + ">" + esc(ic) + "</b> " + esc(v.t) + "</span>")).join("") +
      (states.length ? "<span><small>" + T("app.stronger_color_you_know_more_about_the") + "</small></span>" : "") + "</p>";
    const panels = remembered.panels = remembered.panels || {};
    const panel = (which, html) => '<div class="map-panel" data-panel="' + which + '"' + (panels[which] ? "" : " hidden") + ">" + html + "</div>";
    // `has-canvas`: the map is stretched to take up the height left free by the title and the hex's sheet.
    openSidePanel(viewKey, viewTitle, '<div class="dlg-map with-canvas" data-list="' + esc(list) + '" data-width="' + width + '" data-here="' + hereK + '">' +
      '<div class="map-head">' + title + zoomBar + "</div>" + panel("opciones", options) + panel("leyenda", legend) +
      '<div class="map-canvas"><svg data-w="' + Math.ceil(svgWidth) + '" data-h="' + Math.ceil(svgHeight) + '" data-ax="' + ax.toFixed(1) + '" data-ay="' + ay.toFixed(1) + '" width="' + Math.ceil(svgWidth * zoom) + '" height="' + Math.ceil(svgHeight * zoom) +
      '" viewBox="0 0 ' + Math.ceil(svgWidth) + " " + Math.ceil(svgHeight) + '" role="img" aria-label="' + T("app.hex_map") + '">' + svg + "</svg></div>" +
      '<div id="map-info" class="map-info"></div>' +
      (unread.length ? "<p><small>" + T("app.codes_that_are_not_understood", { unread: unread.map((x) => esc(x.nombre)).join(", ") }) + "</small></p>" : "") + "</div>",
    reopen,
    (c) => {
      // In the «Back» bar: the buttons that open the options and the legend (it empties on its own when the view changes).
      $("#side-extra").innerHTML =
        '<button type="button" data-map-panel="opciones" title="' + T("app.how_the_hexes_are_numbered_generate_a") + '">' + T("app.map_options") + "</button>" +
        '<button type="button" data-map-panel="leyenda" title="' + T("app.what_each_color_and_icon_means") + '">' + T("app.key") + "</button>";
      renderMapPanels(c.querySelector(".dlg-map"), panels);
      if (sel) {
        renderHexInfo(list, sel, width);
        if (message) $("#map-info").insertAdjacentHTML("afterbegin", '<p class="map-msg">' + esc(message) + "</p>");
      } else $("#map-info").innerHTML = (message ? '<p class="map-msg">' + esc(message) + "</p>" : "") + '<p class="empty">' + T("app.tap_a_hex_if_it_is_already") + "</p>";
      const canvas = $(".map-canvas");
      canvas.addEventListener("wheel", (ev) => {
        ev.preventDefault();
        const r = canvas.getBoundingClientRect();
        applyZoom(list, mapZoom(list) * (ev.deltaY < 0 ? 1.15 : 1 / 1.15), { x: ev.clientX - r.left, y: ev.clientY - r.top });
      }, { passive: false });
      if (previousScroll) { canvas.scrollLeft = previousScroll[0]; canvas.scrollTop = previousScroll[1]; }
      else centerOnHere(list);
      remembered.sel = sel || null;
      remembered.scroll = [canvas.scrollLeft, canvas.scrollTop];
      canvas.addEventListener("scroll", () => { remembered.scroll = [canvas.scrollLeft, canvas.scrollTop]; }, { passive: true });
    });
  }

  // ---------- Generating a map ----------
  // The pack declares `mapa.generador`: a procedure (it receives `entrada.terreno` and `entrada.nivel`, it returns
  // { notable, titulo, detalle }), the field of the terrain and the levels offered. The engine deals out the terrain by
  // regions and calls the procedure for each hex; it knows no table.

  function renderBatch(list, cfg) {
    const l = cfg.ultimoLote;
    if (!l) return "";
    const n = App.game.list(list).filter((x) => x.generado === l.id).length;
    // The confirmation is our own (not a browser notice, which can be blocked without anyone noticing).
    if (l.confirmando) {
      return '<p class="map-batch map-confirm"><b>' + T("app.delete_3", { x: (n ? T("app.the_hexes_from_the_last_generation", { n }) : T("app.the_generated_map")) }) + "</b> " +
        (n ? T("app.those_that_already_have_a_log_are") + " " : "") + '<button type="button" class="danger" data-undo-ok="' + esc(l.id) + '">' + T("app.yes_delete") + '</button> <button type="button" data-undo-no>' + T("app.cancel") + "</button></p>";
    }
    return '<p class="map-batch">' + T("app.last_generation") + " " + (n ? T("app.hex_es", { n }) + " " : T("app.empty_map") + " ") +
      '<button type="button" data-undo-batch="' + esc(l.id) + '" title="' + T("app.deletes_what_was_generated_and_removes") + '">' + T("app.undo_2") + "</button></p>";
  }

  function generateMapDialog(list) {
    const def = App.content.estado.listas[list], g = def.mapa.generador;
    // The sea (if the pack has it as a terrain) is not offered as a land region: it comes up with the sea option.
    // Neither is the coast: it is the land right next to the sea, it comes up on its own.
    const coast = g.mar && g.mar.costa;
    const terr = ((def.campos[g.campo_terreno] || {}).valores || []).filter((v) => v.id !== "" && v.id !== seaTerrain(def) && v.id !== coast);
    const stateCell = def.campos[def.mapa.color_por];
    const states = ((stateCell && stateCell.valores) || []);
    const levels = g.niveles || [];
    const num = (n, text, value, min, max) => '<label class="gen-num">' + text + '<input type="number" name="' + n + '" value="' + value + '" min="' + min + '" max="' + max + '" required></label>';
    openDialog('<div class="dlg-map" data-list="' + esc(list) + '"><h2>' + T("app.generate_a_map_2", { button: N.help.button("generador:" + list) }) + "</h2>" +
      '<form id="map-generate-form" data-list="' + esc(list) + '">' +
      '<p class="gen-help">' + T("app.this_creates_hexes_with_a_column_row") +
      "</p>" +
      '<div class="gen-row">' + num("cols", T("app.columns"), 15, 1, 60) + num("filas", T("app.rows"), 15, 1, 60) + num("cc", T("app.center_column"), 0, -99, 99) + num("fc", T("app.center_row"), 0, -99, 99) + "</div>" +
      "<fieldset><legend>" + T("app.how_much_of_each_hex_is_filled") + "</legend>" +
      levels.map((n) => '<label class="gen-option"><input type="radio" name="nivel" value="' + esc(n.id) + '"' + (n.defecto ? " checked" : "") + "><span><b>" + esc(n.texto) + "</b>" + (n.descripcion ? "<br><small>" + esc(n.descripcion) + "</small>" : "") + "</span></label>").join("") + "</fieldset>" +
      '<div class="gen-row"><label class="gen-num">' + T("app.terrain_regions") + '<select name="regiones"><option value="chicas">' + T("app.small") + '</option><option value="medianas" selected>' + T("app.medium") + '</option><option value="grandes">' + T("app.large") + '</option><option value="mezcladas">' + T("app.all_mixed_each_hex_at_random") + "</option></select></label>" +
      '<label class="gen-num">' + T("app.notable_features") + '<select name="frecuencia"><option value="1">' + T("app.all_those_that_come_up_on_the") + '</option><option value="0.5">' + T("app.half_1_in_4_hexes") + '</option><option value="0.25" selected>' + T("app.a_few_1_in_8_hexes") + "</option></select></label>" +
      (g.asentamiento && (g.asentamiento.opciones || []).length ? '<label class="gen-num">' + esc(g.asentamiento.texto_opciones || T("app.settlements")) + '<select name="asentamientos">' +
        g.asentamiento.opciones.map((x) => '<option value="' + esc(String(x.prob)) + '"' + (x.defecto ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") + "</select></label>" : "") +
      (g.mazmorras && (g.mazmorras.opciones || []).length ? '<label class="gen-num">' + esc(g.mazmorras.texto || T("app.dungeons")) + '<select name="mazmorras">' +
        g.mazmorras.opciones.map((x) => '<option value="' + esc(String(x.prob)) + '"' + (x.defecto ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") + "</select></label>" : "") +
      (states.length ? '<label class="gen-num">' + T("app.what_i_know_about_what_is_generated") + '<select name="estado">' + states.map((v) => '<option value="' + esc(v.id) + '">' + esc(v.id === "" ? T("app.nothing_no_data") : v.texto) + "</option>").join("") + "</select></label>" : "") + "</div>" +
      (g.mar || g.rio ? '<div class="gen-row">' +
        (g.mar ? '<label class="gen-num">' + esc(g.mar.texto || T("app.sea")) + '<select name="mar"><option value="no" selected>' + T("app.no", { x: esc((g.mar.texto || T("app.sea")).toLowerCase()) }) + '</option><option value="arriba">' + T("app.top_north") + '</option><option value="abajo">' + T("app.bottom_south") + '</option><option value="izquierda">' + T("app.left_west") + '</option><option value="derecha">' + T("app.right_east") + '</option><option value="azar">' + T("app.a_random_side") + "</option></select></label>" +
          '<label class="gen-num">' + T("app.size_of_the_sea") + '<select name="tamMar"><option value="0.12">' + T("app.small_2") + '</option><option value="0.2" selected>' + T("app.medium_2") + '</option><option value="0.35">' + T("app.large_2") + "</option></select></label>" : "") +
        (g.rio ? '<label class="gen-num">' + T("app.rivers") + '<select name="rios"><option value="0">' + T("app.none_3") + '</option><option value="0.005" selected>' + T("app.a_few_1_per_200_hexes") + '</option><option value="0.01">' + T("app.several_1_per_100") + '</option><option value="0.02">' + T("app.many_1_per_50") + "</option></select></label>" : "") + "</div>" : "") +
      (g.mar || g.rio ? '<p class="gen-help">' + (g.mar ? T("app.land_next_to_the_sea_becomes_coast") + " " : "") + (g.rio ? T("app.rivers_rise_in_high_terrain_and_run", { x: (g.mar ? T("app.sea_or_the_edge_of_the_map") : T("app.edge_of_the_map")) }) : "") + "</p>" : "") +
      "<fieldset><legend>" + T("app.terrains_that_can_come_up") + '</legend><div class="gen-terrains">' + terr.map((v) => '<label class="gen-option"><input type="checkbox" name="terreno" value="' + esc(v.id) + '" checked> ' + esc(v.texto) + "</label>").join("") + "</div></fieldset>" +
      '<div class="gen-buttons"><button class="primary">' + T("app.generate_2") + '</button> <button type="button" data-map="' + esc(list) + '">' + T("app.back_to_the_map") + "</button></div></form></div>");
  }

  async function generateMap(list, o) {
    const def = App.content.estado.listas[list], g = def.mapa.generador, cfg = mapConfig(list);
    const terrainValues = (def.campos[g.campo_terreno] || {}).valores || [];
    const terrainText = (id) => (terrainValues.find((v) => v.id === id) || { texto: id }).texto;
    const sizeBefore = cfg.tam || null, generationBefore = cfg.generacion ? JSON.parse(JSON.stringify(cfg.generacion)) : null;
    // The coast is not a land region: it comes up on its own next to the sea (below).
    if (g.mar && g.mar.costa && Array.isArray(o.terrenos) && o.terrenos.some((t) => t !== g.mar.costa)) o.terrenos = o.terrenos.filter((t) => t !== g.mar.costa);
    cfg.tam = { c0: o.c0, f0: o.f0, cols: o.cols, filas: o.filas };
    if (o.nivel === "nada") { cfg.ultimoLote = { id: U.newId(), tamAntes: sizeBefore, generacionAntes: generationBefore }; cfg.generacion = { nivel: "nada", area: { c0: o.c0, f0: o.f0, cols: o.cols, filas: o.filas }, extendidas: [] }; App.game.change(); return { createdOnes: 0, notables: 0, kept: 0, mar: 0, rios: 0 }; }
    const width = Math.max(2, digits(o.c0, o.c0 + o.cols - 1, o.f0, o.f0 + o.filas - 1));
    const existing = mapCells(list).celdas, cornerAt = { c0: o.c0, f0: o.f0 };
    const height = Math.sqrt(3) * HEX;

    // The whole grid, with the center of each hex.
    const grid = new Map();
    for (let f = o.f0; f < o.f0 + o.filas; f++) {
      for (let c = o.c0; c < o.c0 + o.cols; c++) {
        const k = c + "," + f, p = hexCenter(c, f, cfg, cornerAt);
        grid.set(k, { k, c, f, x: p.x, y: p.y, exists: existing.has(k), terreno: null, mar: false, rio: 0 });
      }
    }
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const neighbors = (h) => {
      const res = [];
      for (let dc = -2; dc <= 2; dc++) for (let df = -2; df <= 2; df++) {
        const v = grid.get((h.c + dc) + "," + (h.f + df));
        if (v && v !== h && distance(v, h) < height * 1.1) res.push(v);
      }
      return res;
    };

    // Terrain by regions: random seeds; each hex takes the terrain of the nearest one (with noise so that no straight lines are left).
    const regionSize = { chicas: 5, medianas: 12, grandes: 30 }[o.regiones];
    const seeds = [];
    if (regionSize) {
      for (let i = 0, n = Math.max(1, Math.round((o.cols * o.filas) / regionSize)); i < n; i++) {
        const s = { col: o.c0 + U.random(o.cols) - 1, row: o.f0 + U.random(o.filas) - 1, terreno: o.terrenos[U.random(o.terrenos.length) - 1] };
        seeds.push(Object.assign(s, hexCenter(s.col, s.row, cfg, cornerAt)));
      }
    }
    for (const h of grid.values()) {
      if (!seeds.length) { h.terreno = o.terrenos[U.random(o.terrenos.length) - 1]; continue; }
      let best = null, md = Infinity;
      for (const s of seeds) {
        const d = distance(s, h) * (0.75 + (0.5 * U.random(1000)) / 1000);
        if (d < md) { md = d; best = s; }
      }
      h.terreno = best.terreno;
    }

    // Sea: an irregular strip right against one side; the land that touches it becomes coast.
    let nSea = 0;
    if (g.mar && o.mar && o.mar !== "no") {
      const side = o.mar === "azar" ? ["arriba", "abajo", "izquierda", "derecha"][U.random(4) - 1] : o.mar;
      const horizontal = side === "arriba" || side === "abajo";   // the coast runs along the columns
      const len = horizontal ? o.cols : o.filas, background = horizontal ? o.filas : o.cols;
      const base = Math.max(1, Math.round(background * o.tamMar)), minimum = Math.max(1, Math.ceil(base * 0.5)), maximum = Math.max(1, Math.ceil(base * 1.5));
      let depth = base;
      for (let i = 0; i < len; i++) {
        depth = Math.min(Math.max(depth + U.random(3) - 2, minimum), maximum);
        for (let j = 0; j < depth && j < background; j++) {
          const c = horizontal ? o.c0 + i : side === "izquierda" ? o.c0 + j : o.c0 + o.cols - 1 - j;
          const f = horizontal ? (side === "arriba" ? o.f0 + j : o.f0 + o.filas - 1 - j) : o.f0 + i;
          const h = grid.get(c + "," + f);
          if (h) h.mar = true;
        }
      }
      for (const h of grid.values()) if (!h.mar && g.mar.costa && neighbors(h).some((v) => v.mar)) h.terreno = g.mar.costa;
      nSea = Array.from(grid.values()).filter((h) => h.mar && !h.exists).length;
    }

    // Rivers: they are born in the terrain the pack says (mountains, hills…) and flow down toward the sea (or toward a point on the edge);
    // if they run into another river, they join it.
    const rivers = [], openRivers = [];
    if (g.rio && o.rios > 0 && o.nivel !== "terreno") {
      const all = Array.from(grid.values());
      const land = all.filter((h) => !h.mar && !h.exists);
      const heights = land.filter((h) => (g.rio.nacimiento || []).includes(h.terreno));
      const sources = heights.length ? heights : land;
      const seas = all.filter((h) => h.mar);
      const edge = all.filter((h) => h.c === o.c0 || h.c === o.c0 + o.cols - 1 || h.f === o.f0 || h.f === o.f0 + o.filas - 1);
      const howMany = Math.max(1, Math.round(o.cols * o.filas * o.rios));
      for (let i = 0; i < howMany && sources.length; i++) {
        const origin = sources[U.random(sources.length) - 1];
        if (origin.rio) continue;
        const meta = seas.length ? seas.reduce((m, h) => (distance(h, origin) < distance(m, origin) ? h : m)) : edge[U.random(edge.length) - 1];
        const n = rivers.length + 1, path = [origin], seen = new Set([origin.k]);
        origin.rio = n;
        let current = origin;
        for (let step = 0; step < 400 && current !== meta; step++) {
          const neighb = neighbors(current).filter((v) => !seen.has(v.k));
          if (!neighb.length || neighb.some((v) => v.mar || v.rio)) break;   // it reached the sea or joins another river
          neighb.sort((a, b) => distance(a, meta) - distance(b, meta));
          const t = U.random(10);
          const nextHex = neighb[t <= 6 ? 0 : t <= 9 ? Math.min(1, neighb.length - 1) : Math.min(2, neighb.length - 1)];
          nextHex.rio = n; seen.add(nextHex.k); path.push(nextHex); current = nextHex;
        }
        if (path.length < 2) { origin.rio = 0; continue; }   // a one-hex «river» is no use
        const river = { n, path, detalle: "" };
        // Without sea, the river that reached the edge is left «open»: when the map grows that way, it goes on in the same direction.
        if (!seas.length && current === meta) {
          const d = Math.hypot(meta.x - origin.x, meta.y - origin.y) || 1;
          openRivers.push({ n, punta: current.c + "," + current.f, dx: (meta.x - origin.x) / d, dy: (meta.y - origin.y) / d });
        }
        if (g.rio.procedimiento && o.nivel === "completo") river.detalle = detailOf(await App.engine.execute(g.rio.procedimiento, { nivel: o.nivel }));
        rivers.push(river);
      }
    }

    // The hexes.
    const batch = U.newId(), freshOnes = [];
    let notables = 0, kept = 0, dungeons = 0;
    for (const h of grid.values()) {
      if (h.exists) { kept++; continue; }
      const r = await newHex(def, o, h, width, batch, rivers, list);
      if (r.notable) notables++;
      if (r.item) freshOnes.push(r.item);
      if (r.dentro) { freshOnes.push(...r.dentro); dungeons += r.dentro.length; }
    }
    App.game.addMany(list, freshOnes);
    cfg.ultimoLote = { id: batch, tamAntes: sizeBefore, generacionAntes: generationBefore };
    // How it was generated, to go on the same way when the map grows as you move to the edge.
    cfg.generacion = { nivel: o.nivel, regiones: o.regiones, frecuencia: o.frecuencia, estado: o.estado || "", terrenos: o.terrenos.slice(), mazmorras: o.mazmorras || 0,
      rios: o.rios || 0, riosAbiertos: openRivers, proximoRio: rivers.length + 1,
      area: { c0: o.c0, f0: o.f0, cols: o.cols, filas: o.filas }, extendidas: [] };
    if (typeof o.asentamientos === "number") cfg.generacion.asentamientos = o.asentamientos;
    App.game.change();
    return { createdOnes: freshOnes.length - dungeons, notables, kept, mar: nSea, rios: rivers.length, mazmorras: dungeons };
  }

  // A hex of the generator: `h` = { c, f, terreno, mar, rio }. Returns { item, notable } (item null if it is not written down).
  async function newHex(def, o, h, width, batch, rivers, list) {
    const g = def.mapa.generador;
    const terrainValues = (def.campos[g.campo_terreno] || {}).valores || [];
    const terrainText = (id) => (terrainValues.find((v) => v.id === id) || { texto: id }).texto;
    const fields = { [def.mapa.campo]: hexCode(h.c, h.f, width) };
    if (o.estado) fields[def.mapa.color_por] = o.estado;
    if (h.mar) {
      if (g.campo_principal) fields[g.campo_principal] = g.mar.tipo || "";
      if (seaTerrain(def)) fields[g.campo_terreno] = seaTerrain(def);
      return { item: o.nivel !== "notable" ? { nombre: g.mar.texto || T("app.sea"), notas: "", campos: fields, extra: { generado: batch } } : null, notable: false };
    }
    fields[g.campo_terreno] = h.terreno;
    let title = terrainText(h.terreno), noteList = "", notable = false, main = h.terreno;
    if (o.nivel !== "terreno") {
      const r = await App.engine.execute(g.procedimiento, { terreno: h.terreno, nivel: o.nivel });
      const res = r.resultado || {};
      notable = !!res.notable && (o.frecuencia >= 1 || U.random(1000) / 1000 <= o.frecuencia);
      // Settlements with an amount of their own (`asentamiento.opciones` and a chosen probability): those given by the table do not
      // count (the hex stays as its terrain) and each land hex has that probability of having one.
      const ga = g.asentamiento, owned = !!(ga && Array.isArray(ga.opciones) && typeof o.asentamientos === "number");
      if (notable && owned && mainFeature(g, res.titulo || "") === ga.tipo) notable = false;
      if (notable) {
        title = res.titulo || title;
        main = mainFeature(g, title) || h.terreno;
        if (o.nivel === "completo") noteList = detailOf(r);
      }
      if (owned && o.asentamientos > 0 && (o.asentamientos >= 1 || U.random(1000) / 1000 <= o.asentamientos)) {
        notable = true; title = ga.texto || T("app.settlement"); main = ga.tipo; noteList = "";
        if (o.nivel === "completo" && g.detalle) noteList = detailOf(await App.engine.execute(g.detalle, { terreno: h.terreno, tipo: ga.tipo }));
      }
      const river = h.rio ? (rivers || []).find((x) => x.n === h.rio) : null;
      if (river) {
        const riverName = (g.rio.texto || T("app.river")) + " " + river.n;
        if (notable) noteList = (noteList ? noteList + " · " : "") + T("app.crossed_by", { riverName: riverName });
        else { title = riverName; notable = true; main = g.rio.tipo || main; noteList = river.path[0] === h ? river.detalle : ""; }
      }
    }
    if (o.nivel === "notable" && !notable) return { item: null, notable: false };
    if (g.campo_principal) fields[g.campo_principal] = main;
    fields[g.campo_terreno] = featureTerrain(def, fields) || h.terreno;
    if (g.asentamiento && main === g.asentamiento.tipo) fields[g.asentamiento.campo_tamano] = settlementSize(g, title + " " + noteList);
    const item = { nombre: title, notas: noteList, campos: fields, extra: { generado: batch } };
    // Dungeons (`generador.mazmorras`): in the hexes that allow it (`si`, with `el` = the new hex), with the
    // chosen probability, `procedimiento` is run (it returns { nombre, notas }) and it is written down «inside» the hex with the fixed `campos` it declares (e.g. type = dungeon).
    const gm = g.mazmorras, parentItem = parentField(list);
    let inner = null;
    if (gm && gm.procedimiento && parentItem && o.mazmorras > 0 && (o.mazmorras >= 1 || U.random(1000) / 1000 <= o.mazmorras)) {
      let works = true;
      if (gm.si) { try { works = !!N.expressions.evaluate(gm.si, { el: withEffectiveFields(list, { nombre: title, notas: noteList, campos: fields }) }); } catch (e) { works = false; } }
      if (works) {
        const res = ((await App.engine.execute(gm.procedimiento, { terreno: h.terreno })).resultado) || {};
        item.extra.id = U.newId();
        const dungeonId = U.newId();
        // Whatever else the procedure returns, if it is a field of the list (e.g. the type of dungeon), is also written down.
        const defL = App.content.estado.listas[list], extra = {};
        for (const [k, v] of Object.entries(res)) if (k !== "nombre" && k !== "notas" && defL && defL.campos && defL.campos[k] && v !== null && v !== undefined && v !== "") extra[k] = v;
        inner = [{ nombre: res.nombre || T("app.dungeon"), notas: res.notas || "", campos: Object.assign({}, gm.campos || {}, extra, { [parentItem]: item.extra.id }), extra: { generado: batch, id: dungeonId } }];
        // As in «Add dungeon»: the plan already has its first area (the entrance), tied to this dungeon.
        if (gm.entrada && N.dungeon) await drawDungeonEntry(gm.entrada, res.nombre || T("app.dungeon"), dungeonId, batch, h.terreno, extra);
      }
    }
    return { item, notable, dentro: inner };
  }

  // Builds the plan of a dungeon the map has just generated: it opens its map (tied to the dungeon) and runs the pack's entrance
  // procedure (`generador.mazmorras.entrada`), which draws the first area. It does not change the plan the player had open.
  // If it happens in the middle of a roll (the map grows on entering a hex), that plan does not belong to the roll: it does not appear in its message.
  // `fields` (optional): the fields returned by the dungeon's procedure (e.g. its type); they arrive as part of `entrada`.
  async function drawDungeonEntry(proc, name, placeId, batch, terrain, fields) {
    const DG = N.dungeon, data = App.game.datos, st = DG.state(data), before = { actual: st.actual, visto: st.visto };
    const markBefore = DG.mark(data);
    const map = DG.createNew(data, name, placeId);
    map.generado = batch;
    App.engine.fixedMap = map;
    try { await App.engine.execute(proc, Object.assign({}, fields || {}, { terreno: terrain })); }
    catch (e) { console.warn("No se pudo dibujar la entrada de la mazmorra:", e); }
    finally { App.engine.fixedMap = null; st.actual = before.actual; st.visto = before.visto; DG.absorb(App.mapMark, markBefore, data); }
  }

  // The map grows (requested by the player: to go on exploring on reaching the limit): when you move to a hex whose neighbors
  // are outside the generated map, those neighbors are generated with the same configuration. The terrain follows that of the
  // hexes next to it (3 out of 4 times) or comes up at random among the chosen terrains; the sea, according to `generador.mar.sigue`.
  // Returns how many were written down.
  async function extendMap(list, k) {
    const def = App.content.estado.listas[list], g = def.mapa.generador, cfg = mapConfig(list);
    if (!g || !cfg.tam) return 0;
    const { celdas: cells } = mapCells(list);
    const ids = ((def.campos[g.campo_terreno] || {}).valores || []).map((v) => v.id).filter(Boolean);
    const cellTerrain = (cel) => String(((cel.items[0] || {}).campos || {})[g.campo_terreno] || "");
    const isSea = (cel) => !!g.mar && String(((cel.items[0] || {}).campos || {})[g.campo_principal] || "") === (g.mar.tipo || "");
    // Maps generated before the configuration was saved: as terrains those there already are; the main things and few features.
    // The sea is not counted: it comes up on its own (copying a neighboring sea hex), not as a random land terrain.
    // Neither is the coast: it comes up on its own on the land right next to the sea, never as a region nor copied inland.
    const coast = g.mar && g.mar.costa ? g.mar.costa : null, ofLand = (t) => t !== seaTerrain(def) && t !== coast;
    const seenSoFar = [...new Set([...cells.values()].map(cellTerrain).filter((t) => ids.includes(t) && ofLand(t)))];
    const o = Object.assign({ nivel: "principal", frecuencia: 0.25, estado: "", terrenos: seenSoFar.length ? seenSoFar : ids }, cfg.generacion || {});
    if (!o.terrenos || !o.terrenos.length) o.terrenos = ids;
    o.terrenos = o.terrenos.filter(ofLand);
    if (!o.terrenos.length) o.terrenos = ids.filter(ofLand);
    // With «only what is notable», what the generator generated (`area`) is not touched: there the empty hexes are on purpose, and
    // outside it each hex is rolled only once (`extendidas`), even if nothing came up.
    const gen = cfg.generacion = Object.assign({}, cfg.generacion);
    // Dungeons and settlements: if the map did not save how many (old maps) or saved a value the pack no longer offers
    // (it changed its options), the pack's default option is used, and it is saved.
    for (const [key, group] of [["mazmorras", g.mazmorras], ["asentamientos", g.asentamiento]]) {
      const ops = (group && Array.isArray(group.opciones) && group.opciones) || [], def0 = ops.find((x) => x.defecto);
      if (def0 && !ops.some((x) => x.prob === o[key])) o[key] = gen[key] = def0.prob;
      else if (!ops.length && typeof o[key] !== "number" && key === "mazmorras") o[key] = 0;
    }
    if (!gen.area) gen.area = Object.assign({}, cfg.tam);
    const done = new Set(gen.extendidas || []);
    const t = cfg.tam, a = gen.area, inner = (c, f) => c >= a.c0 && c < a.c0 + a.cols && f >= a.f0 && f < a.f0 + a.filas;
    const [c, f] = k.split(",").map(Number);
    // Except with «only what is notable», the generator writes down all the hexes: an empty one is one the player deleted (e.g. to
    // explore it again), and it is generated again as if it were new, also inside `area`.
    const allNoted = o.nivel !== "notable";
    const missingOnes = hexNeighbors(c, f, cfg).concat([[c, f]]).filter(([vc, vf]) => Math.abs(vc) <= 99 && Math.abs(vf) <= 99 && !cells.has(vc + "," + vf) &&
      (allNoted || (!inner(vc, vf) && !done.has(vc + "," + vf))));
    if (!missingOnes.length) return 0;
    let width = 2;
    for (const cel of cells.values()) width = Math.max(width, cel.ancho);
    // First the grid is enlarged (also with «nothing», which only draws the grid).
    let c0 = t.c0, f0 = t.f0, c1 = t.c0 + t.cols - 1, f1 = t.f0 + t.filas - 1;
    for (const [vc, vf] of missingOnes) { c0 = Math.min(c0, vc); f0 = Math.min(f0, vf); c1 = Math.max(c1, vc); f1 = Math.max(f1, vf); }
    cfg.tam = { c0, f0, cols: c1 - c0 + 1, filas: f1 - f0 + 1 };
    if (o.nivel === "nada") { App.game.change(); return 0; }
    const batch = U.newId(), freshOnes = [];
    // Regions: the larger the ones chosen, the more often a new hex copies the terrain of one next to it.
    const copyPlan = { chicas: 2 / 3, medianas: 0.8, grandes: 0.9, mezcladas: 0 }[o.regiones];
    const copyItem = () => U.random(1000) / 1000 <= (copyPlan === undefined ? 0.75 : copyPlan);
    const newOnes = new Map();
    for (const [vc, vf] of missingOnes) {
      done.add(vc + "," + vf);
      const side = hexNeighbors(vc, vf, cfg).map(([a, b]) => cells.get(a + "," + b)).filter(Boolean);
      // Sea: with `generador.mar.sigue` (e.g. 0.9), a hex with all its neighbors sea goes on being sea with that chance;
      // with some, in proportion (half the neighbors sea, half the chance). Without `sigue`, it copies a neighboring sea hex
      // and half the time coast appears.
      const goesOn = g.mar && typeof g.mar.sigue === "number" ? g.mar.sigue : null, nSea = side.filter(isSea).length;
      let sea = false;
      if (goesOn !== null) sea = nSea > 0 && U.random(1000) / 1000 <= goesOn * nSea / side.length;
      else if (g.mar && side.length && copyItem()) sea = isSea(side[U.random(side.length) - 1]) && (!coast || U.random(2) === 1);
      // The terrain copies that of a neighboring land hex (never the coast: that depends on having the sea next to it) or comes up at random.
      const sources = side.filter((cel) => !isSea(cel) && ids.includes(cellTerrain(cel)) && ofLand(cellTerrain(cel)));
      const copy = sources.length && copyItem() ? sources[U.random(sources.length) - 1] : null;
      const h = { k: vc + "," + vf, c: vc, f: vf, mar: sea, rio: 0, terreno: copy ? cellTerrain(copy) : o.terrenos[U.random(o.terrenos.length) - 1] };
      Object.assign(h, hexCenter(vc, vf, cfg));
      newOnes.set(h.k, h);
    }
    // The land right next to the sea (the one already there or the one that just came up) is coast.
    if (coast) {
      for (const h of newOnes.values()) {
        if (h.mar) continue;
        const toSea = hexNeighbors(h.c, h.f, cfg).some(([a, b]) => { const kv = a + "," + b, n = newOnes.get(kv); return n ? n.mar : cells.has(kv) && isSea(cells.get(kv)); });
        if (toSea) h.terreno = coast;
      }
    }
    const rivers = g.rio && o.nivel !== "terreno" ? await extendRivers(list, def, o, gen, cfg, cells, newOnes, isSea) : [];
    for (const h of newOnes.values()) {
      const r = await newHex(def, o, h, width, batch, rivers, list);
      if (r.item) freshOnes.push(r.item);
      if (r.dentro) freshOnes.push(...r.dentro);
    }
    gen.extendidas = [...done];
    if (freshOnes.length) App.game.addMany(list, freshOnes);
    else App.game.change();
    return freshOnes.length;
  }

  // Rivers when the map grows. The open ones (`generacion.riosAbiertos`: { n, punta, dx, dy }) advance through the new
  // hexes (`newOnes`: key → { k, c, f, x, y, terreno, mar, rio }) following their direction; in those of high terrain new
  // rivers can be born with the chosen frequency (`generacion.rios`, per hex), which go toward the nearest known sea
  // or, if there is none, away from the center of the map. A river ends when it touches the sea or joins another one; if it has no new
  // hexes ahead, it is left open for the next time. It marks `h.rio` and returns the rivers for `newHex`.
  async function extendRivers(list, def, o, gen, cfg, cells, newOnes, isSea) {
    const g = def.mapa.generador;
    const openItems = (gen.riosAbiertos || []).map((r) => Object.assign({}, r));
    const usedSoFar = new Map();
    const use = (n, origin, detail) => { if (!usedSoFar.has(n)) usedSoFar.set(n, { n, path: [origin || null], detalle: detail || "" }); };
    const isWater = (key) => { const h = newOnes.get(key); if (h) return h.mar; const cel = cells.get(key); return !!(cel && isSea(cel)); };
    const advance = (river) => {
      for (let step = 0; step < 200 && !river.fin; step++) {
        const [pc, pf] = river.punta.split(",").map(Number);
        const neighb = hexNeighbors(pc, pf, cfg).map(([a, b]) => a + "," + b);
        if (neighb.some(isWater)) { river.fin = true; return; }   // it reached the sea
        const p = hexCenter(pc, pf, cfg), progress = (h) => (h.x - p.x) * river.dx + (h.y - p.y) * river.dy;
        const ahead = neighb.map((key) => newOnes.get(key)).filter((h) => h && progress(h) > 0);
        if (ahead.some((h) => h.rio && h.rio !== river.n)) { river.fin = true; return; }   // it joins another river
        const freeOnes = ahead.filter((h) => !h.rio).sort((a, b) => progress(b) - progress(a));
        if (!freeOnes.length) return;   // still open: it grows when you explore that way
        const t = U.random(10);
        const nextHex = freeOnes[t <= 6 ? 0 : t <= 9 ? Math.min(1, freeOnes.length - 1) : Math.min(2, freeOnes.length - 1)];
        nextHex.rio = river.n; river.punta = nextHex.k; use(river.n);
      }
    };
    for (const river of openItems) advance(river);
    if (o.rios > 0) {
      const birth = g.rio.nacimiento || [];
      const heights = (o.terrenos || []).filter((t) => birth.includes(t)).length;
      // The frequency is per hex of the map; as they are only born in high terrain, in those hexes it is proportionally higher.
      const p = Math.min(1, o.rios / (heights ? heights / o.terrenos.length : 1));
      const seas = [...cells.keys()].filter((key) => isSea(cells.get(key))).map((key) => { const [a, b] = key.split(",").map(Number); return hexCenter(a, b, cfg); })
        .concat([...newOnes.values()].filter((h) => h.mar));
      const a = gen.area || cfg.tam, e1 = hexCenter(a.c0, a.f0, cfg), e2 = hexCenter(a.c0 + a.cols - 1, a.f0 + a.filas - 1, cfg);
      const center = { x: (e1.x + e2.x) / 2, y: (e1.y + e2.y) / 2 };
      let nextUp = gen.proximoRio;
      if (!nextUp) {   // old maps: the next number after the rivers that already have a name
        const re = new RegExp("^" + (g.rio.texto || T("app.river")).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " (\\d+)$");
        nextUp = 1 + App.game.list(list).reduce((m, x) => { const r = re.exec(x.nombre || ""); return r ? Math.max(m, Number(r[1])) : m; }, 0);
      }
      for (const h of newOnes.values()) {
        if (h.mar || h.rio || (heights && !birth.includes(h.terreno)) || U.random(1000) / 1000 > p) continue;
        const sea = seas.length ? seas.reduce((m, x) => (Math.hypot(x.x - h.x, x.y - h.y) < Math.hypot(m.x - h.x, m.y - h.y) ? x : m)) : null;
        let dx = sea ? sea.x - h.x : h.x - center.x, dy = sea ? sea.y - h.y : h.y - center.y;
        if (!dx && !dy) { const ang = (U.random(360) * Math.PI) / 180; dx = Math.cos(ang); dy = Math.sin(ang); }
        const d = Math.hypot(dx, dy), n = nextUp++;
        h.rio = n;
        use(n, h, g.rio.procedimiento && o.nivel === "completo" ? detailOf(await App.engine.execute(g.rio.procedimiento, { nivel: o.nivel })) : "");
        const river = { n, punta: h.k, dx: dx / d, dy: dy / d };
        openItems.push(river);
        advance(river);
      }
      gen.proximoRio = nextUp;
    }
    gen.riosAbiertos = openItems.filter((r) => !r.fin).map(({ n, punta: tip, dx, dy }) => ({ n, punta: tip, dx, dy }));
    return [...usedSoFar.values()];
  }

  // Places you in a hex of the map (📍): the map grows if you reached the edge, the hex becomes known and its neighbors
  // revealed (according to `mapa.descubrir`), and what is in it becomes where you are and «the last one mentioned».
  // `k` = "column,row". Returns how many new hexes were generated.
  async function moveTo(list, k) {
    const def = App.content.estado.listas[list];
    const newOnes = await extendMap(list, k);
    const cfg = mapConfig(list);   // after extending: mapConfig builds the object again on each call
    cfg.aqui = k;
    const { celdas: cells } = mapCells(list), cell = cells.get(k);
    const desc = def.mapa.descubrir;
    if (desc) {
      raiseSeen(cfg, k, desc.al_llegar || "todo");
      const [mc, mf] = k.split(",").map(Number);
      if (desc.vecinas) for (const [vc, vf] of hexNeighbors(mc, mf, cfg)) if (cells.has(vc + "," + vf)) raiseSeen(cfg, vc + "," + vf, desc.vecinas);
    }
    cfg.aquiId = cell ? cell.items[0].id : null;
    if (cell) {
      // The place of arrival becomes «the last one mentioned» (so «I explore» uses its terrain) and, if the pack asks for it, it is left at least as visited.
      // If another hex has the same name (e.g. several unnamed «Settlement»), it is mentioned by its code so as not to confuse them.
      App.game.mention(list, App.game.uniqueName(list, cell.items[0]), cell.items[0].id);
      const ck = def.mapa.color_por, arrive = def.mapa.al_llegar, vs = ((def.campos[ck] || {}).valores || []).map((v) => v.id);
      for (const it of cell.items) {
        if (ck && arrive && vs.indexOf(String((it.campos || {})[ck] || "")) < vs.indexOf(arrive)) it.campos = Object.assign({}, it.campos, { [ck]: arrive });
      }
    }
    App.game.change();
    return newOnes;
  }

  // Changing by hand the terrain or the main feature of a hex (sheet or panel). As long as the hex is only terrain,
  // the two go together and the name follows them if it was the default one («Swamp», «Arctic»…):
  //  · feature changed: if the new feature is a terrain, the terrain becomes that one; the name, that of the new feature.
  //  · terrain changed: if the feature was that terrain (or there was none), the feature becomes the new one; the name, that of the new terrain.
  // A hex with another feature (a river that crosses it) keeps its terrain. If both were changed at once, both rule.
  // Returns { nombre, campos }.
  function followTerrain(list, el, before, fields, name) {
    const def = App.content.estado.listas[list], g = def && def.mapa && def.mapa.generador;
    if (!g || !g.campo_terreno || !g.campo_principal || !el) return { nombre: name, campos: fields };
    const ct = g.campo_terreno, cp = g.campo_principal;
    const t0 = String(before[ct] || ""), t1 = String(fields[ct] || ""), p0 = String(before[cp] || ""), p1 = String(fields[cp] || "");
    const values = (k) => ((def.campos[k] || {}).valores || []);
    const text = (k, id) => (values(k).find((v) => v.id === id) || { texto: id }).texto;
    const isTerrain = (id) => !!id && values(ct).some((v) => v.id === id);
    const defaultName = [t0 && text(ct, t0), p0 && text(cp, p0)].filter(Boolean).map((x) => U.normalizeText(x)).includes(U.normalizeText(name));
    fields = Object.assign({}, fields);
    if (p1 !== p0 && p1) {
      if (t1 === t0 && isTerrain(p1)) fields[ct] = p1;
      if (defaultName) name = text(cp, p1);
    } else if (t1 !== t0 && t1) {
      if (!p0 || p0 === t0) fields[cp] = t1;
      if (defaultName && (!p0 || p0 === t0)) name = text(ct, t1);
    }
    return { nombre: name, campos: fields };
  }

  // The «ubicar» step of a procedure (e.g. «Enter the hex #0304»): it moves you to the hex of that item.
  // An item without a code (an inn) places you in the hex where it is («inside»).
  async function locateFromEngine(list, el) {
    const def = App.content.estado.listas[list];
    if (!def || !def.mapa) return;
    const parentItem = parentField(list);
    let x = el;
    const seenSoFar = new Set();
    while (x && !seenSoFar.has(x.id)) {
      const code = readCode((x.campos || {})[def.mapa.campo]);
      if (code) {
        const k = code.col + "," + code.row;
        if (mapConfig(list).aqui !== k) await moveTo(list, k);
        return;
      }
      seenSoFar.add(x.id);
      const id = parentItem ? (x.campos || {})[parentItem] : null;
      x = id ? App.game.list(list).find((e) => e.id === id) : null;
    }
  }

  // Size of a settlement from its description (patterns `asentamiento.tamanos` of the pack; if none fits, the `defecto`).
  function settlementSize(g, text) {
    const a = g.asentamiento;
    if (!a) return null;
    const n = U.normalizeText(text);
    for (const t of a.tamanos || []) {
      try { if (new RegExp(t.patron).test(n)) return t.tamano; } catch (e) { /* badly written pattern: it is ignored */ }
    }
    return a.defecto || null;
  }

  // The six hexes neighboring (c, f) according to how the map is drawn.
  function hexNeighbors(c, f, cfg) {
    const lowered = (n) => lowerHex(n, cfg);
    if (cfg.orientacion === "punta") {
      const sides = lowered(f) ? [[c, f - 1], [c + 1, f - 1], [c, f + 1], [c + 1, f + 1]] : [[c - 1, f - 1], [c, f - 1], [c - 1, f + 1], [c, f + 1]];
      return sides.concat([[c - 1, f], [c + 1, f]]);
    }
    const sides = lowered(c) ? [[c - 1, f], [c - 1, f + 1], [c + 1, f], [c + 1, f + 1]] : [[c - 1, f - 1], [c - 1, f], [c + 1, f - 1], [c + 1, f]];
    return sides.concat([[c, f - 1], [c, f + 1]]);
  }

  // «Complete this hex»: in an empty hex it rolls its feature; in one with ordinary terrain, too; in one that already has a
  // feature (settlement, river…) it rolls the detail of that feature. Settlements are left with their size. Returns a message.
  async function completeHex(list, k, itemId, chosenTerrain) {
    const def = App.content.estado.listas[list], g = def.mapa.generador;
    const cell = mapCells(list).celdas.get(k);
    const it = cell ? cell.items.find((x) => x.id === itemId) || cell.items[0] : null;
    const fields = Object.assign({}, it ? it.campos : {});
    const terrain = chosenTerrain || fields[g.campo_terreno];
    if (!terrain) return T("app.first_choose_the_terrain_of_the_hex");
    const terrainValues = (def.campos[g.campo_terreno] || {}).valores || [];
    const terrainText = (id) => (terrainValues.find((v) => v.id === id) || { texto: id }).texto;
    fields[g.campo_terreno] = terrain;
    let main = (g.campo_principal && fields[g.campo_principal]) || terrain;
    let title = it ? it.nombre : terrainText(terrain), noteList = it ? it.notas || "" : "", msg = "";
    if (main === terrain && terrain === seaTerrain(def)) {
      // Sea: as in the generator, no feature is rolled (the table of features is for land); it is written down as sea.
      if (!it) title = g.mar.texto || title;
      msg = T("app.at_sea_no_feature_is_rolled_it", { terrainText: terrainText(terrain).toLowerCase() });
    } else if (main === terrain) {
      const r = await App.engine.execute(g.procedimiento, { terreno: terrain, nivel: "completo" });
      const res = r.resultado || {};
      if (res.notable) {
        title = res.titulo || title;
        main = mainFeature(g, title) || terrain;
        noteList = [noteList, detailOf(r)].filter(Boolean).join(" · ");
        msg = T("app.rolled", { title: title });
      } else msg = T("app.nothing_notable_came_up_in_this_hex", { terrainText: terrainText(terrain).toLowerCase() });
    } else if (g.detalle) {
      const d = detailOf(await App.engine.execute(g.detalle, { terreno: terrain, tipo: main }));
      if (d) { noteList = [noteList, d].filter(Boolean).join(" · "); msg = T("app.the_details_of_were_rolled", { title: title }); }
      else msg = T("app.has_no_detail_tables", { title: title });
    }
    if (g.campo_principal) fields[g.campo_principal] = main;
    fields[g.campo_terreno] = featureTerrain(def, fields) || terrain;
    const a = g.asentamiento;
    if (a && main === a.tipo && (!fields[a.campo_tamano] || fields[a.campo_tamano] === a.defecto)) fields[a.campo_tamano] = settlementSize(g, title + " " + noteList);
    if (it) App.game.edit(list, it.id, { nombre: title, notas: noteList, campos: fields });
    else {
      const [c, f] = k.split(",").map(Number), width = Number(($(".dlg-map") || { dataset: {} }).dataset.width) || 2;
      fields[def.mapa.campo] = hexCode(c, f, width);
      App.game.add(list, { nombre: title, notas: noteList, campos: fields });
    }
    if (a && main === a.tipo && fields[a.campo_tamano]) msg += " " + T("app.size_4", { x: (((def.campos[a.campo_tamano] || {}).valores || []).find((v) => v.id === fields[a.campo_tamano]) || { texto: fields[a.campo_tamano] }).texto.toLowerCase() });
    return msg;
  }

  // Which kind of feature a title corresponds to (according to the pack's `rasgos` patterns; the first one that fits).
  function mainFeature(g, title) {
    const n = U.normalizeText(title);
    for (const r of g.rasgos || []) {
      try { if (new RegExp(r.patron).test(n)) return r.tipo; } catch (e) { /* badly written pattern: it is ignored */ }
    }
    return null;
  }

  // A single terrain per hex: if the main feature is also one of the terrains (a swamp, some hills…), that one
  // becomes the terrain of the hex. Returns that terrain, or null if the feature is not a terrain (a river, a settlement…).
  function featureTerrain(def, fields) {
    const g = def && def.mapa && def.mapa.generador;
    if (!g || !g.campo_terreno || !g.campo_principal) return null;
    const p = (fields || {})[g.campo_principal];
    return p && (((def.campos || {})[g.campo_terreno] || {}).valores || []).some((v) => v.id === p) ? p : null;
  }

  // The terrain of the generator's sea hexes: the `tipo` of `generador.mar`, if the pack also has it as a
  // value of the terrain (then the sea counts as a terrain: travel time, exploration…). Otherwise, null (without a terrain).
  function seaTerrain(def) {
    const g = def && def.mapa && def.mapa.generador, t = g && g.mar && g.mar.tipo;
    return t && (((def.campos || {})[g.campo_terreno] || {}).valores || []).some((v) => v.id === t) ? t : null;
  }

  // Games from before that rule: the generator titled the hex with the feature («Swamp») but left it the background
  // terrain («Grassland»). When the game is opened those hexes are corrected (only the generated ones whose title is that feature).
  function alignMapTerrains() {
    let n = 0;
    for (const [list, def] of Object.entries(App.content.estado.listas || {})) {
      const g = def.mapa && def.mapa.generador;
      if (!g || !g.campo_terreno || !App.game.datos.listas[list]) continue;
      n += reclassifyMapFeatures(list, def, g);
      n += removeInlandCoast(list, def, g);
      for (const it of App.game.list(list)) {
        const t = it.generado && featureTerrain(def, it.campos);
        if (t && it.campos[g.campo_terreno] !== t && mainFeature(g, it.nombre) === t) { it.campos[g.campo_terreno] = t; n++; }
        // Hexes without a terrain whose feature is a terrain (e.g. the sea ones, from before the sea was a terrain):
        // they take that terrain.
        const tv = !String((it.campos || {})[g.campo_terreno] || "") && featureTerrain(def, it.campos);
        if (tv) { it.campos[g.campo_terreno] = tv; n++; }
      }
    }
    if (n) App.game.save();
    return n;
  }

  // When the pack changes its `rasgos` patterns (e.g. «Bosquecillo» used to be saved as the terrain Forest and is now a
  // feature of its own), the hexes generated with the old pattern are reclassified only once per version of the patterns
  // (the signature is left in the game's map, so a change made by hand later is not overwritten again). Only the
  // generated hexes that were «only terrain» (feature = terrain) and whose title now gives another feature are touched. If the new feature is not
  // a terrain, the background terrain was lost with the old rule: the one there was stays if some neighbor shares it; otherwise,
  // it becomes the most repeated one among the 6 neighbors (if none has one, the one there was stays). Returns how many hexes it changed.
  function reclassifyMapFeatures(list, def, g) {
    const cfg = mapConfig(list), signature = JSON.stringify(g.rasgos || []);
    if (cfg.firma_rasgos === signature || !g.campo_principal) { cfg.firma_rasgos = signature; return 0; }
    const ct = g.campo_terreno, cp = g.campo_principal;
    const terrains = ((def.campos[ct] || {}).valores || []).map((v) => v.id).filter(Boolean);
    const { celdas: cells } = mapCells(list);
    const applyChange = [];
    for (const [k, cel] of cells) {
      for (const it of cel.items) {
        const c = it.campos || {}, p = String(c[cp] || ""), fresh = it.generado ? mainFeature(g, it.nombre) : null;
        if (fresh && fresh !== p && terrains.includes(p) && c[ct] === p) applyChange.push({ k, cel, it, nuevo: fresh });
      }
    }
    const doubtful = new Set(applyChange.map((x) => x.k));
    for (const { cel, it, nuevo: fresh } of applyChange) {
      const fields = Object.assign({}, it.campos, { [cp]: fresh });
      if (terrains.includes(fresh)) fields[ct] = fresh;
      else {
        const tally = {};
        for (const [c, f] of hexNeighbors(cel.col, cel.row, cfg)) {
          const kv = c + "," + f, neighb = cells.get(kv);
          if (!neighb || doubtful.has(kv)) continue;
          const t = String(((neighb.items[0] || {}).campos || {})[ct] || "");
          if (terrains.includes(t) && t !== seaTerrain(def)) tally[t] = (tally[t] || 0) + 1;   // the sea is not a land background
        }
        // If some neighbor shares the terrain it has, it stays (a clearing is still in the forest even if it is on the edge).
        const max = Math.max(0, ...Object.values(tally));
        if (max && !tally[fields[ct]]) fields[ct] = Object.keys(tally).find((t) => tally[t] === max);
      }
      it.campos = fields;
    }
    cfg.firma_rasgos = signature;
    return applyChange.length;
  }

  // The coast could be chosen before as a land terrain: it formed regions and, when the map grew, it was copied inland.
  // Only once per map (`cfg.costa_revisada`), the generated coast hexes without sea next to them that the player has not
  // stepped on yet (those they did were already played like that) take the most repeated terrain among their land neighbors (not counting the coast);
  // those that only have coast around, in another round, when their neighbors have already changed; if none is left, one at random
  // from the generator's terrains. If the hex was «only terrain», its title changes too. In the same review, the map
  // takes the pack's default amounts of settlements and dungeons for when it grows. Returns how many hexes it changed.
  function removeInlandCoast(list, def, g) {
    const cfg = mapConfig(list), coast = g.mar && g.mar.costa;
    if (cfg.costa_revisada) return 0;
    cfg.costa_revisada = true;
    App.game.save();   // the mark is saved even if nothing changes (so a coast set by hand later is not overwritten)
    if (!coast || !g.campo_terreno) return 0;
    const ct = g.campo_terreno, cp = g.campo_principal, sea = seaTerrain(def);
    const values = (def.campos[ct] || {}).valores || [], ids = values.map((v) => v.id).filter(Boolean);
    const text = (id) => (values.find((v) => v.id === id) || { texto: id }).texto;
    const { celdas: cells } = mapCells(list);
    const terr = (cel) => String(((cel.items[0] || {}).campos || {})[ct] || "");
    const isSea = (cel) => { const c = (cel.items[0] || {}).campos || {}; return (!!sea && c[ct] === sea) || (!!cp && !!g.mar.tipo && c[cp] === g.mar.tipo); };
    const stepped = (k) => cfg.aqui === k || String((cfg.conocidas || {})[k] || "") === "todo";
    let pendingOnes = [...cells].filter(([k, cel]) => {
      const it = cel.items[0];
      if (!it || !it.generado || terr(cel) !== coast || stepped(k)) return false;
      return !hexNeighbors(cel.col, cel.row, cfg).some(([c, f]) => { const v = cells.get(c + "," + f); return v && isSea(v); });
    });
    const fresh = new Map();
    const applyChange = (k, cel, t) => {
      const it = cel.items[0], fields = Object.assign({}, it.campos, { [ct]: t });
      if (cp && fields[cp] === coast) { fields[cp] = t; if (it.nombre === text(coast)) it.nombre = text(t); }
      it.campos = fields;
      fresh.set(k, t);
    };
    const ofLand = (t) => ids.includes(t) && t !== coast && t !== sea;
    while (pendingOnes.length) {
      const rest = [];
      for (const [k, cel] of pendingOnes) {
        const tally = {};
        for (const [c, f] of hexNeighbors(cel.col, cel.row, cfg)) {
          const kv = c + "," + f, v = cells.get(kv), t = fresh.get(kv) || (v ? terr(v) : "");
          if (ofLand(t)) tally[t] = (tally[t] || 0) + 1;
        }
        const max = Math.max(0, ...Object.values(tally));
        if (max) applyChange(k, cel, Object.keys(tally).find((t) => tally[t] === max));
        else rest.push([k, cel]);
      }
      if (rest.length === pendingOnes.length) {   // no land neighbor: at random among the generator's terrains
        const options = ((cfg.generacion || {}).terrenos || []).filter(ofLand);
        const list0 = options.length ? options : ids.filter(ofLand);
        for (const [k, cel] of rest) if (list0.length) applyChange(k, cel, list0[U.random(list0.length) - 1]);
        break;
      }
      pendingOnes = rest;
    }
    if (cfg.generacion) {
      // The generator no longer chooses it as a region: it is taken out of the saved terrains.
      if (Array.isArray(cfg.generacion.terrenos) && cfg.generacion.terrenos.some((t) => t !== coast))
        cfg.generacion.terrenos = cfg.generacion.terrenos.filter((t) => t !== coast);
      // In the same review (requested by the player: settlements and dungeons equally often), the map that was already growing takes
      // the pack's default amounts for what it generates from here on.
      for (const [key, group] of [["mazmorras", g.mazmorras], ["asentamientos", g.asentamiento]]) {
        const d0 = ((group && group.opciones) || []).find((x) => x.defecto);
        if (d0 && cfg.generacion.nivel !== "nada") cfg.generacion[key] = d0.prob;
      }
    }
    return fresh.size;
  }

  // What a procedure of the generator left: its `detalle` and what came up on the chained tables (what goes after the arrow).
  function detailOf(r) {
    const res = r.resultado || {};
    return [res.detalle].concat(r.lineas.map((l) => String(l.texto).split(" → ").pop())).filter(Boolean).join(" · ");
  }

  // Which buttons of the hex go in orange. If the pack sets `principal` (true or a condition) in some action,
  // that rules (there can be several or none); if it sets it in none, the first one (as before). `secundaria` never.
  function hexHighlights(actions, ctx) {
    if (actions.some((a) => a.principal !== undefined)) return actions.map((a) => isMain(a, ctx));
    return actions.map((a, n) => n === 0 && !a.secundaria);
  }

  function renderHexInfo(list, k, width) {
    const def = App.content.estado.listas[list], cfg = mapConfig(list), cont = $(".dlg-map");
    const { celdas: cells } = mapCells(list);
    const cell = cells.get(k);
    const [c, f] = k.split(",").map(Number);
    const code = hexCode(c, f, width);
    const fog = hasMapFog(def, cfg);
    cont.dataset.sel = k;
    if (App.side.mapas && App.side.mapas[list]) App.side.mapas[list].sel = k;   // to come back with «Back» to the same hex
    for (const g of document.querySelectorAll(".dlg-map .hx")) g.classList.toggle("sel", g.dataset.hx === k);
    const here = cont.dataset.here === k;
    const hereButton = here ? '<span class="map-here">' + T("app.you_are_here_3") + "</span>" : '<button type="button" data-move-me="' + k + '" title="' + T("app.set_your_location_to_this_hex") + '">' + T("app.move_here") + "</button>";
    const cc = def.campos && def.campos[def.mapa.color_por];
    // «Roll this hex» (empty hex): the terrain is chosen (by default the most repeated one among its neighbors).
    const gen = def.mapa.generador;
    const terrainVals = gen ? ((def.campos[gen.campo_terreno] || {}).valores || []).filter((v) => v.id !== "") : [];
    const terrainSelect = () => {
      const tally = {};
      for (const [vc, vf] of hexNeighbors(c, f, cfg)) { const v = cells.get(vc + "," + vf); const t = v && (v.items[0].campos || {})[gen.campo_terreno]; if (t) tally[t] = (tally[t] || 0) + 1; }
      const best = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0] || (terrainVals[0] && terrainVals[0].id);
      return best;
    };
    let h = "";
    const neighborsTerrain = !cell && gen && terrainVals.length ? terrainSelect() : "";
    // All the buttons of the hex go in a single row: the pack's actions first (the recommended ones, in orange).
    const row = (buttons) => '<p class="map-actions">' + buttons.filter(Boolean).join(" ") + "</p>";
    if (!cell) {
      h = '<h3>' + T("app.not_written_down_2", { code: esc(code) }) + "</h3>";
      const otherOnes = [gen && terrainVals.length ? '<button type="button" data-complete="' + k + '" data-terrain="' + esc(neighborsTerrain) + '" title="' + T("app.rolls_the_feature_of_this_hex_taking") + '">' + T("app.roll_this_hex") + "</button>" : "", hereButton];
      // Actions of the pack that are valid in any hex (e.g. «Enter the hex»): they look the same as in a hex already written down,
      // but first the hex is rolled and written down (with the chosen terrain) and then the action is run.
      // The conditions are evaluated as if the hex already existed (with its code and the terrain of its neighbors, and the rest by default).
      const emptyCtx = gen && terrainVals.length ? { el: withEffectiveFields(list, { campos: { [def.mapa.campo]: code, [gen.campo_terreno]: neighborsTerrain } }), aqui: here, conocida: true, mazmorra: "" } : null;
      let emptyActions = emptyCtx ? (Array.isArray(def.mapa.al_llegar_acciones) ? def.mapa.al_llegar_acciones : []).map((a, i) => [a, i]).filter(([a]) => a.donde === "todas" && (!a.si || (() => {
          try { return !!N.expressions.evaluate(a.si, emptyCtx); } catch (e) { return false; }
        })())) : [];
      // Only those the pack marks with `sin_anotar: true` go; if none marks it, only the first one (the main one).
      if (emptyActions.some(([a]) => a.sin_anotar)) emptyActions = emptyActions.filter(([a]) => a.sin_anotar);
      else emptyActions = emptyActions.slice(0, 1);
      const note = " " + T("app.on_a_hex_that_is_not_written");
      const emptyOrange = hexHighlights(emptyActions.map(([a]) => a), emptyCtx);
      h += row(emptyActions.map(([a, i], n) => '<button type="button"' + (emptyOrange[n] ? ' class="primary"' : "") + ' data-complete-action="' + i + '" data-terrain="' + esc(neighborsTerrain) + '"' + titleAttribute((a.descripcion || "") + note) + ">" + esc(a.texto || a.procedimiento) + "</button>").concat(otherOnes));
      if (emptyActions.length) h += whatEachDoes([{ texto: T("app.roll_this_hex"), descripcion: T("app.rolls_what_is_in_the_hex_taking") }]
          .concat(emptyActions.map(([a]) => Object.assign({}, a, { descripcion: (a.descripcion || "") + note }))));
    } else {
      // With `descubrir`, what is known belongs to the hex (not to each place) and is changed right here.
      const seen = fog ? seenLevel(def, cfg, k, cell.items[0]) : "todo";
      const seenSelect = def.mapa.descubrir && fog && !here ? '<label class="map-known">' + T("app.what_you_know") + ' <select data-map-seen="' + k + '">' +
        [["", T("app.nothing_unknown")], ["terreno", T("app.only_the_terrain")], ["todo", T("app.everything")]].map(([id, t]) => '<option value="' + id + '"' + (id === seen ? " selected" : "") + ">" + t + "</option>").join("") + "</select></label> " : "";
      // What goes at the end of the row of buttons (after the pack's actions).
      let extras = [];
      const severalOnes = cell.items.length > 1;
      for (const it of cell.items) {
        const current = String((it.campos || {})[def.mapa.color_por] || "");
        const selector = def.mapa.descubrir ? seenSelect : cc ? '<label class="map-known">' + esc(cc.texto || T("app.what_i_know")) + ' <select data-map-known="' + esc(it.id) + '">' +
          (cc.valores || []).map((v) => '<option value="' + esc(v.id) + '"' + (v.id === current ? " selected" : "") + ">" + esc(v.id === "" ? T("app.nothing_unknown") : v.texto) + "</option>").join("") + "</select></label>" : "";
        if (seen === "") {
          h += "<h3>" + T("app.unknown_3", { code: esc(code) }) + "</h3><p class=\"empty\">" + T("app.you_know_nothing_about_this_hex_yet") + "</p>";
          extras = [selector, hereButton];
          break;
        }
        if (seen === "terreno") {
          h += "<h3>" + esc(code) + " · " + esc(terrainOf(def, it).texto) + "</h3><p class=\"empty\">" + T("app.you_only_know_its_terrain_you_find") + "</p>";
          extras = [selector, hereButton];
          break;
        }
        const state = cc && (cc.valores || []).find((v) => v.id === current);
        const inner = Array.from(withDescendants(list, it.id)).filter((id) => id !== it.id).map((id) => App.game.list(list).find((x) => x.id === id)).filter(Boolean);
        const open = '<button type="button" data-edit="' + esc(list) + '" data-id="' + esc(it.id) + '">' + T("app.open_sheet") + "</button>";
        // Title, «Inside: …» and (if there are several places in the hex) its «Open sheet», on the same line.
        h += '<div class="map-info-head"><h3>' + esc(visibleName(list, it)) + (state && state.id ? " <small>· " + esc(state.texto) + "</small>" : "") + "</h3>" +
          (inner.length ? '<small class="map-inside">' + T("app.inside_2", { inside: inner.map((x) => esc(x.nombre)).join(", ") }) + "</small>" : "") +
          (severalOnes ? (def.mapa.descubrir ? "" : selector) + open : "") + "</div>" +
          (N.Game.notesText(it) ? "<p>" + esc(N.Game.notesText(it)) + "</p>" : "") +
          // The text fields seen on the sheet (e.g. «What it is like»), except the code, which is already in the title.
          Object.entries(def.campos || {}).filter(([ck, cd]) => cd.tipo === "texto" && !cd.antes_del_nombre && String((it.campos || {})[ck] || "").trim() && visibleField(list, ck, it.campos))
            .map(([ck, cd]) => "<p><small><b>" + esc(cd.texto || ck) + ":</b> " + esc(String(it.campos[ck])) + "</small></p>").join("") +
          ((it.registro || []).length ? '<ul class="log">' + it.registro.slice(-4).map((r) => "<li>" + esc(r.texto) + "</li>").join("") + "</ul>" : "");
        // «📍 Move here / You are here» always at the end of the row.
        extras = severalOnes ? [def.mapa.descubrir ? selector : "", hereButton] : [selector, open, hereButton];
      }
      // What the pack proposes doing in a hex (`mapa.al_llegar_acciones`): by default only where you are; with
      // `donde: "todas"`, in any chosen hex. `si` filters with `el` (what is in the hex), `aqui` (are you here?)
      // and `conocida` (do you know what is there?, with fog).
      const ctxA = { el: withEffectiveFields(list, cell.items[0]), aqui: here, conocida: !fog || seenLevel(def, cfg, k, cell.items[0]) === "todo", mazmorra: dungeonNameIn(list, cell.items[0]) };
      // «Enter the dungeon»: it opens the sheet of this hex's dungeon and its plan (only in hexes you know completely).
      // It goes in orange according to `mapa.mazmorra.principal` (true/false or a condition); if the pack does not say, when you are in the hex.
      const dungeonMain = def.mapa.mazmorra && def.mapa.mazmorra.principal !== undefined ? def.mapa.mazmorra.principal : "aqui";
      const dgOrange = isMain({ principal: dungeonMain }, ctxA);
      const enterDungeon = ctxA.conocida ? cell.items.flatMap((it) => dungeonsIn(list, it)).map((x, _i, all) =>
        '<button type="button"' + (dgOrange ? ' class="primary"' : "") + ' data-enter-dg="' + esc(list) + '" data-id="' + esc(x.id) + '" title="' + T("app.opens_the_sheet_of_the_dungeon_and") + '">' + T("app.enter_4") + " " + (all.length > 1 ? N.language.quotes(esc(visibleName(list, x))) : T("app.the_dungeon")) + "</button>") : [];
      const actions = (Array.isArray(def.mapa.al_llegar_acciones) ? def.mapa.al_llegar_acciones : []).map((a, i) => [a, i])
        .filter(([a]) => (here || a.donde === "todas") && (!a.si || (() => { try { return !!N.expressions.evaluate(a.si, ctxA); } catch (e) { return false; } })()));
      const orange = hexHighlights(actions.map(([a]) => a), ctxA);
      h += row(actions.map(([a, i], n) => '<button type="button"' + (orange[n] ? ' class="primary"' : "") + ' data-map-action="' + i + '"' + titleAttribute(a.descripcion || "") + ">" + esc(a.texto || a.procedimiento) + "</button>").concat(enterDungeon, extras));
      if (actions.length) h +=
        // «Move here» belongs to the engine, but it gets confused with the pack's actions: it goes first in the explanation.
        whatEachDoes((here ? [] : [{ texto: T("app.move_here"), descripcion: T("app.puts_your_on_this_hex_without_rolling") }]).concat(actions.map(([a]) => a)));
    }
    $("#map-info").innerHTML = h;
  }

  // Log of what becomes known about an item (e.g. a place): one line per fact, with the scene and where it came from.
  function renderLog(list, el, reg) {
    const origins = (reg.origenes || []).map((o) => (typeof o === "string" ? { id: o, texto: o } : o));
    const originText = (id) => { const o = origins.find((x) => x.id === id); return o ? o.texto : ""; };
    // Each line is an editable box, like what was added to the sheet: it goes with the sheet's form (`form` attribute) and is
    // saved with its «Save». If it belongs to a scene, it is also in that scene's note (notice when it is changed).
    const p = App.game;
    const lines = (el.registro || []).map((r) => {
      const notice = r.escena && p.sceneNote(r.escena) ? ' data-notice="' + esc(T("app.it_is_also_in_the_note_of", { scene: r.escena })) + '"' : "";
      return '<li class="with-box"><div class="scene-note"><textarea form="edit-form" name="reg-' + esc(r.id) + '" rows="2" aria-label="' + T("app.log_line") + '"' + notice + ">" + esc(r.texto) + "</textarea>" +
        '<small class="scene-note-foot">' + [r.escena ? T("app.scene", { scene: esc(r.escena) }) : "", esc(originText(r.origen))].filter(Boolean).join(" · ") + (r.escena || r.origen ? " · " : "") + journalLink(r.diario, r.escena) +
        ' <button type="button" class="delete" data-remove-log="' + esc(r.id) + '" title="' + T("app.delete_this_line") + '">×</button></small></div></li>';
    }).join("");
    return '<h3>' + esc(reg.texto || T("app.log")) + "</h3>" +
      '<ul class="log in-journal">' + (lines || '<li class="empty">' + T("app.you_havent_written_anything_down_yet") + "</li>") + "</ul>" +
      (lines ? '<button form="edit-form" class="primary" title="' + T("app.saves_the_corrections_to_the_log_and") + '">' + T("app.save") + "</button>" : "") +
      '<form id="log-form" data-list="' + esc(list) + '" data-id="' + esc(el.id) + '">' +
      '<input name="texto" class="with-mentions" placeholder="' + T("app.something_you_found_out") + '" aria-label="' + T("app.new_fact") + '" required>' +
      (origins.length ? '<select name="origen" aria-label="' + T("app.where_it_came_from") + '">' + origins.map((o) => '<option value="' + esc(o.id) + '">' + esc(o.texto) + "</option>").join("") + "</select>" : "") +
      '<button class="primary">' + T("app.write_down") + "</button></form>";
  }

  // ---------- Files ----------

  const download = U.download;

  let onFileChosen = null;
  function chooseFile(fn) {
    onFileChosen = fn;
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

  // ---------- $ command (tables and options of the menus by name) ----------

  // What can be asked for with «$Name»: the options of the menus (shortcuts) and the tables (by name and synonyms).
  // If two options have the same name (e.g. «New scene» in two packs), that of the last pack stays, as with the intents.
  function availableCommands() {
    const res = new Map();
    const put = (text, item) => { const k = U.normalizeText(text); if (k) res.set(k, Object.assign({ texto: text }, item)); };
    for (const t of Object.values(App.content.tablas)) {
      put(t.nombre, { id: t.id, tipo: "tabla" });
      for (const s of t.sinonimos || []) if (!res.has(U.normalizeText(s))) res.set(U.normalizeText(s), { texto: t.nombre, id: t.id, tipo: "tabla", alias: s });
    }
    for (const a of App.content.interprete.atajos) put(a.texto, { atajo: a, tipo: T("app.menu_2") });
    return res;
  }
  // The command written: the same (ignoring capitals and accents) as an option or table; otherwise, the only one that starts like that.
  function findCommand(q) {
    const n = U.normalizeText(String(q || "").trim()).replace(/_/g, " ");
    if (!n) return null;
    const everyone = availableCommands();
    if (everyone.has(n)) return everyone.get(n);
    const starting = [...new Map([...everyone.values()].filter((x) => U.normalizeText(x.texto).startsWith(n)).map((x) => [x.atajo ? "a:" + x.texto : "t:" + x.id, x])).values()];
    return starting.length === 1 ? starting[0] : null;
  }
  // For the autocomplete: the names that start like that (or have a word that starts like that), without repeating.
  function commandsStartingWith(q) {
    const n = U.normalizeText(q).replace(/_/g, " ");
    const seenSoFar = new Set(), res = [];
    for (const x of availableCommands().values()) {
      const t = U.normalizeText(x.texto);
      if (seenSoFar.has(t)) continue;
      const order = t.startsWith(n) ? 0 : t.split(/\s+/).some((p) => p.startsWith(n)) ? 1 : -1;
      if (order < 0) continue;
      seenSoFar.add(t);
      res.push({ nombre: x.texto, orden: order, tipo: x.tipo });
    }
    return res.sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre)).slice(0, 15);
  }

  // ---------- Autocompleting mentions (@NPC, #place, !thread) ----------

  const AC = { el: null, campo: null, desde: 0, items: [], idx: 0, tipos: null };
  // All the text boxes of the game (not those of the pack editor), the box of the buttons (`con_texto`)
  // and the lines of the log: in all of them @NPC, #place, !thread… can be written.
  const AC_FIELDS = "textarea, input[data-text-buttons], input.with-mentions";
  const isAcField = (el) => !!(el && el.matches && el.matches(AC_FIELDS) && !el.closest("#pack-editor"));

  function acClose() {
    if (AC.el) AC.el.hidden = true;
    AC.campo = null;
    AC.items = [];
    AC.onlyTab = false;
  }

  // «>> Title» and «> Title»: it offers the titles of the Context notes. With «>» one is chosen only with Tab or a click
  // (Enter still sends: «> text» is a scene note and must not be overwritten).
  function acContexts(field, text, pos) {
    if (field.id !== "entry-text" || !text.startsWith(">")) return false;
    const m = /^(>>?)(\s?)([^:\n]*)$/.exec(text.slice(0, pos));
    if (!m) return false;
    const q = U.normalizeText(m[3].trim());
    if (m[1] === ">" && m[2] && !q) return false; // just «> »: the scene was already chosen, do not open the list again
    const found = [];
    for (const n of App.game.contextNotes()) {
      const t = String(n.titulo || "").trim();
      if (!t) continue;
      const nt = U.normalizeText(t);
      const order = nt.startsWith(q) ? 0 : nt.split(/\s+/).some((p) => p.startsWith(q)) ? 1 : -1;
      if (order >= 0) found.push({ t, orden: order });
    }
    // Only «>»: besides the Context notes, the open scene («> Scene N: text» = «> text»).
    const esc0 = m[1] === ">" ? App.game.currentScene() : null;
    const sceneText = esc0 && esc0.abierta ? T("app.scene_2", { number: esc0.numero }) : "";
    if (sceneText) {
      const nt = U.normalizeText(sceneText);
      const order = nt.startsWith(q) ? 0 : nt.split(/\s+/).some((p) => p.startsWith(q)) ? 1 : -1;
      if (order >= 0) found.push({ t: sceneText, orden: -1, escena: true });
    }
    if (!found.length || (found.length === 1 && U.normalizeText(found[0].t) === q)) return false;
    found.sort((a, b) => a.orden - b.orden);
    AC.campo = field; AC.desde = 0; AC.items = found.map((h) => h.t); AC.tipos = found.map((h) => h.escena ? T("app.scene_note_2") : "contexto"); AC.idx = 0;
    AC.valores = null;
    AC.startAt = m[1].length + m[2].length; AC.suf = ": "; AC.marca = m[1]; AC.onlyTab = m[1] === ">";
    acRender();
    return true;
  }

  // Shortcuts of the axes (++, --…): they are written as a loose word; they are offered when a word starts with a symbol.
  function acShortcuts(field, text, pos) {
    if (field.id !== "entry-text" || !N.interpreter.availableShortcuts) return false;
    const m = /(^|\s)(\S+)$/.exec(text.slice(0, pos));
    if (!m || !/^[^\p{L}\p{N}]/u.test(m[2]) || /^[>$]/.test(m[2]) || m[2].startsWith(App.prefs.marcaNota || "\u0000")) return false;
    const w = m[2], shortcuts = N.interpreter.availableShortcuts(App.content);
    const keys = Object.keys(shortcuts).filter((k) => k.startsWith(w)).sort((a, b) => a.length - b.length || a.localeCompare(b)).slice(0, 15);
    if (!keys.length || (keys.length === 1 && keys[0] === w)) return false;
    AC.campo = field; AC.desde = pos - w.length; AC.items = keys; AC.tipos = keys.map((k) => shortcuts[k].texto); AC.idx = 0;
    AC.startAt = pos - w.length; AC.suf = " "; AC.marca = ""; AC.onlyTab = true;
    acRender();
    return true;
  }

  // Looks at the text before the cursor: if there is an unclosed mark (@, #…), it proposes the names that start like that.
  function acUpdate(field) {
    if (!App.content || !App.game || field.selectionStart !== field.selectionEnd) return acClose();
    const marks = {};
    for (const [k, d] of Object.entries(App.content.estado.listas)) if (d.mencion) marks[d.mencion] = k;
    const pos = field.selectionStart, text = field.value;
    AC.startAt = AC.suf = AC.marca = undefined; AC.onlyTab = false; AC.valores = null; AC.closedOnes = null;
    if (acContexts(field, text, pos)) return;
    // «$Name» at the start of the message: tables and options of the menus (the name can have spaces).
    if (field.id === "entry-text" && text.startsWith("$") && pos >= 1 && !text.slice(0, pos).includes("\n")) {
      const query = text.slice(1, pos);
      const found = commandsStartingWith(query);
      if (!found.length || (found.length === 1 && U.normalizeText(found[0].nombre) === U.normalizeText(query.trim()))) return acClose();
      AC.campo = field; AC.desde = 0; AC.items = found.map((h) => h.nombre); AC.tipos = found.map((h) => h.tipo); AC.idx = 0;
      return acRender();
    }
    AC.tipos = null;
    let i = pos - 1;
    while (i >= 0 && pos - i <= 41 && text[i] !== "\n" && !marks[text[i]]) i--;
    if (i < 0 || !marks[text[i]] || (i > 0 && /[\p{L}\p{N}]/u.test(text[i - 1]))) {
      if (!acShortcuts(field, text, pos)) acClose();
      return;
    }
    const query = text.slice(i + 1, pos);
    if (/^\s/.test(query)) return acClose();
    const list = marks[text[i]], q = U.normalizeText(query);
    const found = [];
    for (const el of App.game.list(list)) {
      const names = [el.nombre].concat(App.game.aliasesOf ? App.game.aliasesOf(list, el) : []).map((n) => U.normalizeText(String(n)));
      const starts = names.some((n) => n.startsWith(q));
      const contains = !starts && names.some((n) => n.split(/\s+/).some((p) => p.startsWith(q)));
      if (starts || contains) found.push({ nombre: el.nombre, orden: (el.cerrado ? 2 : 0) + (starts ? 0 : 1), cerrado: !!el.cerrado });
    }
    // If it is already written in full (and is the only one), there is no need to keep offering it.
    if (!found.length || (found.length === 1 && U.normalizeText(found[0].nombre) === q)) return acClose();
    found.sort((a, b) => a.orden - b.orden);
    AC.campo = field; AC.desde = i; AC.items = found.map((h) => h.nombre); AC.idx = 0;
    AC.closedOnes = found.map((h) => h.cerrado);
    acRender();
  }

  function acRender() {
    if (!AC.el) {
      AC.el = document.createElement("div");
      AC.el.className = "autocomplete";
      AC.el.setAttribute("role", "listbox");
      // mousedown (and not click) so that the field does not lose the focus.
      AC.el.addEventListener("mousedown", (ev) => {
        const b = ev.target.closest("[data-i]");
        if (!b) return;
        ev.preventDefault();
        AC.idx = Number(b.dataset.i);
        acChoose();
      });
    }
    // Inside a window (modal dialog) the list goes in the window: otherwise, it would be behind it.
    const house = AC.campo.closest("dialog[open]") || document.body;
    if (AC.el.parentNode !== house) house.appendChild(AC.el);
    const mark = AC.marca !== undefined ? AC.marca : AC.campo.value[AC.desde];
    AC.el.innerHTML = AC.items.map((n, k) => '<div role="option" data-i="' + k + '" class="' + (k === AC.idx ? "selected" : "") + (AC.closedOnes && AC.closedOnes[k] ? ' closed" title="' + T("app.crossed_out") : "") + '"><span class="mark">' + esc(mark) + "</span>" + esc(n) + (AC.tipos && AC.tipos[k] ? ' <small class="muted">' + esc(AC.tipos[k]) + "</small>" : "") + "</div>").join("");
    AC.el.hidden = false;
    const r = AC.campo.getBoundingClientRect();
    AC.el.style.left = Math.max(4, r.left) + "px";
    AC.el.style.minWidth = Math.min(r.width, 260) + "px";
    if (r.top > 200) { AC.el.style.top = ""; AC.el.style.bottom = (window.innerHeight - r.top + 2) + "px"; }
    else { AC.el.style.bottom = ""; AC.el.style.top = (r.bottom + 2) + "px"; }
    const act = AC.el.querySelector(".selected");
    if (act) act.scrollIntoView({ block: "nearest" });
  }

  function acChoose() {
    const field = AC.campo, name = AC.items[AC.idx];
    if (!field || name === undefined) return acClose();
    const pos = field.selectionStart;
    const startAt = AC.startAt !== undefined ? AC.startAt : AC.desde + 1;
    let suf = AC.suf !== undefined ? AC.suf : " ";
    let ins = AC.valores ? AC.valores[AC.idx] : name;
    if (ins === "") { ins = " "; suf = ""; } // «Scene N»: «> » is left (scene note)
    field.value = field.value.slice(0, startAt) + ins + suf + field.value.slice(pos);
    const newOne = startAt + ins.length + suf.length;
    field.setSelectionRange(newOne, newOne);
    acClose();
    field.focus();
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function connectAutocomplete() {
    // Capture: it gets ahead of the Enter that sends and the Escape that closes menus.
    document.addEventListener("keydown", (ev) => {
      if (!AC.items.length || ev.target !== AC.campo) return;
      const k = ev.key;
      if (AC.onlyTab && k === "Enter") return; // «> text» and the axis shortcuts: Enter sends anyway
      if (k === "ArrowDown" || k === "ArrowUp") AC.idx = (AC.idx + (k === "ArrowDown" ? 1 : AC.items.length - 1)) % AC.items.length;
      else if (k === "Enter" || k === "Tab") { acChoose(); }
      else if (k === "Escape") acClose();
      else return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (AC.items.length) acRender();
    }, true);
    document.addEventListener("input", (ev) => {
      if (!ev.target.matches) return;
      if (isAcField(ev.target)) acUpdate(ev.target);
      else if (ev.target.matches("[data-search-table]")) renderFoundTables(ev.target);
      else if (ev.target.matches("[data-menu-filter]")) applyMenuFilter(ev.target);
      else if (ev.target.matches("[data-search-menu-field]")) {
        App.menuSearch.q = ev.target.value;
        const box = $("#shortcuts [data-menu-found]");
        if (box) { box.hidden = !ev.target.value.trim(); box.innerHTML = foundInMenuHtml(ev.target.value); }
      }
    });
    // Escape in the lens box closes it.
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && ev.target.matches && ev.target.matches("[data-search-menu-field]")) toggleMenuSearch();
    });
    document.addEventListener("click", (ev) => { if (isAcField(ev.target)) acUpdate(ev.target); else if (!AC.el || !AC.el.contains(ev.target)) acClose(); });
    document.addEventListener("keyup", (ev) => {
      if (isAcField(ev.target) && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(ev.key)) acUpdate(ev.target);
    });
    document.addEventListener("focusout", (ev) => { if (ev.target === AC.campo) acClose(); });
  }

  // ---------- Searching the journal (the lens next to the title) ----------
  // Like the browser's Ctrl+F, but only in the journal: it paints each match and jumps from one to another (Enter or ↑ goes to the
  // one further up, older; Shift + Enter or ↓, to the one further down). It starts at the newest (the one at the very bottom).
  // Ignoring capitals and accents («valdura» finds «Valdura»), but the ñ counts. It searches what the journal says,
  // not its buttons, menus, suggestions («Mark…?»), text boxes or Hints; it does search the folded rolls (on
  // reaching one, it unfolds). If the journal is drawn again, the search is painted again on its own.
  const SEARCH = { texto: "", marcas: [], actual: -1 };
  const NO_SEARCH = "button:not(.table-link), select, textarea, input, summary, .suggestion, .hints";
  function collapseText(t) {
    let r = "";
    for (const c of String(t)) {
      if (c === "ñ" || c === "Ñ") { r += "ñ"; continue; }
      if (/\s/.test(c)) { r += " ".repeat(c.length); continue; }
      const n = c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
      r += n.length === c.length ? n : c;   // the same number of letters, so that the positions are still valid
    }
    return r;
  }
  function clearSearch() {
    const parents = new Set();
    for (const m of $("#journal").querySelectorAll("mark.find")) { parents.add(m.parentNode); m.replaceWith(document.createTextNode(m.textContent)); }
    for (const p of parents) p.normalize();
    SEARCH.marcas = [];
  }
  // Paints the matches of FIND.text. Returns [[marks of the 1st], [marks of the 2nd], …] (a match can
  // cross from one text to another, e.g. «aldea de #Valdura»: each piece goes in its own mark).
  function renderSearch() {
    clearSearch();
    const q = collapseText(SEARCH.texto.trim()).replace(/ +/g, " ");
    if (q.length < 2) return;
    for (const ent of $("#journal").querySelectorAll(":scope > [data-eid]")) {
      const nodes = [];
      let total = 0, text = "";
      const w = document.createTreeWalker(ent, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest(NO_SEARCH) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
      for (let n = w.nextNode(); n; n = w.nextNode()) { const t = collapseText(n.nodeValue); nodes.push({ n, desde: total, hasta: total + t.length }); text += t; total += t.length; }
      const ranges = [];
      for (let i = text.indexOf(q); i !== -1; i = text.indexOf(q, i + q.length)) ranges.push([i, i + q.length]);
      const ofThis = [];
      // From back to front: when a text is split, what comes before stays in the same node and its positions are still valid.
      for (let r = ranges.length - 1; r >= 0; r--) {
        const [a, b] = ranges[r], pieces = [];
        for (let k = nodes.length - 1; k >= 0; k--) {
          const { n, desde: from, hasta: to } = nodes[k];
          if (to <= a || from >= b) continue;
          const startAt = Math.max(a, from) - from, end = Math.min(b, to) - from;
          const middle = n.splitText(startAt);
          middle.splitText(end - startAt);
          const m = document.createElement("mark");
          m.className = "find";
          middle.replaceWith(m);
          m.appendChild(middle);
          pieces.unshift(m);
        }
        ofThis.unshift(pieces);
      }
      SEARCH.marcas.push(...ofThis);
    }
  }
  function countSearch() {
    const n = SEARCH.marcas.length, q = SEARCH.texto.trim();
    $("#search-journal-count").textContent = !q ? "" : collapseText(q).replace(/ +/g, " ").length < 2 ? T("app.type_2_letters_or_more") : !n ? T("app.not_in_the_journal") : T("app.of_6", { x: SEARCH.actual + 1, n });
    for (const b of document.querySelectorAll("[data-find='ant'], [data-find='sig']")) b.disabled = n < 2;
  }
  // Marks match i as the current one and shows it (unfolding the rolls that have it inside).
  function goToMatch(i, show) {
    for (const m of $("#journal").querySelectorAll("mark.find.current")) m.classList.remove("current");
    const n = SEARCH.marcas.length;
    SEARCH.actual = n ? ((i % n) + n) % n : -1;
    countSearch();
    if (!n) return;
    const pieces = SEARCH.marcas[SEARCH.actual];
    for (const m of pieces) m.classList.add("current");
    if (!show) return;
    for (let d = pieces[0].closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
    pieces[0].scrollIntoView({ block: "center" });
  }
  // After the journal is drawn again: the same search, on the same match, without moving the reading position.
  function refreshSearch() {
    if (!SEARCH.texto.trim()) return;
    renderSearch();
    goToMatch(Math.min(SEARCH.actual, SEARCH.marcas.length - 1), false);
  }
  function searchJournal(text) {
    SEARCH.texto = text;
    renderSearch();
    goToMatch(SEARCH.marcas.length - 1, true);   // the newest
  }
  function openSearch(open) {
    const box = $("#search-journal"), field = $("#search-journal-text");
    box.hidden = !open;
    $("#journal-lens").setAttribute("aria-expanded", String(open));
    if (open) { field.focus(); field.select(); if (field.value.trim()) searchJournal(field.value); return; }
    SEARCH.texto = "";
    SEARCH.actual = -1;
    clearSearch();
  }
  function connectSearch() {
    const field = $("#search-journal-text");
    let waitTime = null;
    $("#journal-lens").addEventListener("click", () => openSearch($("#search-journal").hidden));
    field.addEventListener("input", () => { clearTimeout(waitTime); waitTime = setTimeout(() => { waitTime = null; searchJournal(field.value); }, 200); });
    field.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") { ev.preventDefault(); openSearch(false); $("#journal-lens").focus(); }
      else if (ev.key === "Enter") {
        ev.preventDefault();
        if (waitTime || SEARCH.texto !== field.value) { clearTimeout(waitTime); waitTime = null; searchJournal(field.value); return; }
        goToMatch(SEARCH.actual + (ev.shiftKey ? 1 : -1), true);
      }
    });
    $("#search-journal").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-find]");
      if (!b) return;
      if (b.dataset.find === "cerrar") openSearch(false);
      else goToMatch(SEARCH.actual + (b.dataset.find === "sig" ? 1 : -1), true);
    });
  }

  // ---------- Events ----------

  function connectEvents() {
    connectSearch();
    connectAutocomplete();
    connectDividers();
    connectPreferences();
    setPanelWidth();
    const entry = $("#entry-text");

    // What is written on the sheet open at the side is marked «unsaved» (so as not to lose it on repainting).
    const markDirty = (ev) => {
      const f = ev.target && ev.target.form;
      if (f && f.closest("#side-content")) f.dataset.dirty = "1";
    };
    document.addEventListener("input", markDirty);
    document.addEventListener("change", markDirty);
    // A box with a note that is also somewhere else (sheet, scene note, journal): when its text changes, a
    // notice below says where else it changes on saving. If it goes back to the text from before, it goes away.
    document.addEventListener("input", (ev) => {
      const t = ev.target;
      if (!t || !t.matches || !t.matches("textarea[data-notice]")) return;
      let c = t.nextElementSibling && t.nextElementSibling.classList.contains("shared-notice") ? t.nextElementSibling : null;
      if (!c) {
        c = document.createElement("small");
        c.className = "shared-notice";
        c.setAttribute("role", "status");
        t.insertAdjacentElement("afterend", c);
      }
      c.textContent = "⚠ " + t.dataset.notice;
      c.hidden = t.value === t.defaultValue;
    });

    // Text boxes without a scroll bar: they grow with the text (the rows of `rows` are left as the minimum height).
    // The entry box and the pack editor are left out (its long tables are better seen with a bar).
    const AUTO_HEIGHT_EXCLUDED = "#entry-text, .ed-field textarea, #ed-paste, #ed-adv-text";
    const seenWidth = new WeakMap();
    const fitHeight = (t) => {
      if (!t.isConnected || t.matches(AUTO_HEIGHT_EXCLUDED) || !t.offsetParent) return;
      // When it is shrunk for an instant to measure it, what contains it can jump: where it was is kept.
      const shifted = [];
      for (let p = t.parentElement; p; p = p.parentElement) if (p.scrollTop) shifted.push([p, p.scrollTop]);
      const cs = getComputedStyle(t);
      const edges = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
      t.style.height = "auto";
      t.style.height = t.scrollHeight + edges + "px";
      shifted.forEach(([p, y]) => { p.scrollTop = y; });
      seenWidth.set(t, t.clientWidth);
    };
    // If the width changes (window, panel) or the box appears (it was hidden), the text is laid out differently: measure again.
    const widthWatcher = typeof ResizeObserver === "function" ? new ResizeObserver((obs) => {
      obs.forEach((o) => { if (seenWidth.get(o.target) !== o.target.clientWidth) fitHeight(o.target); });
    }) : null;
    const setUpAutoHeight = (t) => {
      if (t.matches(AUTO_HEIGHT_EXCLUDED) || t.classList.contains("auto-height")) return;
      t.classList.add("auto-height");
      if (widthWatcher) widthWatcher.observe(t);
      fitHeight(t);
    };
    const findBoxes = (root) => {
      if (root.nodeType !== 1) return;
      if (root.tagName === "TEXTAREA") setUpAutoHeight(root);
      else root.querySelectorAll("textarea").forEach(setUpAutoHeight);
    };
    findBoxes(document.body);
    new MutationObserver((changes) => changes.forEach((c) => c.addedNodes.forEach(findBoxes)))
      .observe(document.body, { childList: true, subtree: true });
    document.addEventListener("input", (ev) => { if (ev.target.tagName === "TEXTAREA") { fitHeight(ev.target); keepWritten(ev.target); } });
    // If the text was changed by the program (without «input»), it is adjusted when touched.
    document.addEventListener("focusin", (ev) => { if (ev.target.tagName === "TEXTAREA") fitHeight(ev.target); });

    // «Other (by hand)…» in a `libre` field: in a form it shows the box next to it; in the panel it asks for it with a prompt
    // (it goes before the other change notices, so the panel saves what was written and not «__otro__»).
    document.addEventListener("change", (ev) => {
      const s = ev.target;
      if (!s || s.tagName !== "SELECT" || !s.dataset.free) return;
      const box = s.parentElement && s.parentElement.querySelector('input[name="' + s.name + '-libre"]');
      if (s.value !== "__otro__") { if (box) box.hidden = true; s.dataset.before = s.value; return; }
      if (box) { box.hidden = false; box.focus(); return; }
      const list = s.dataset.listField, d = list && (((App.content.estado.listas[list] || {}).campos || {})[s.dataset.field]);
      const v = d ? freeValue(d, prompt((d.texto || T("app.value")) + (d.libre === "numero" ? " " + T("app.a_number_greater_than_0", { x: (Number(d.max) > 0 ? T("app.up_to_2", { Number: Number(d.max) }) : "") }) : ":"), "")) : null;
      if (v === null) { s.value = s.dataset.before || ""; ev.stopImmediatePropagation(); return; }
      if (![...s.options].some((o) => o.value === v)) s.add(new Option(v, v), s.options[s.options.length - 1]);
      s.value = v;
      s.dataset.before = v;
    }, true);

    $("#entry-form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      send(false);
    });

    entry.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); send(true); }
      else if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); send(false); }
      if (ev.key === "Escape" && App.interp) { App.interp = null; renderInterpretation(); }
    });
    entry.addEventListener("input", () => {
      if (App.interp && App.interp.textoCompleto !== entry.value.trim()) { App.interp = null; renderInterpretation(); }
    });

    const box = $("#interpretation");
    box.addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.otherIntent !== undefined) { resolveWithIntent(t.value); return; } // «Other…» of the open question
      if (t.dataset.other !== undefined) { // «Other»: the table chosen from the full list
        const q = App.question;
        if (q && t.value) {
          q.aprender[t.value] = { intencion: q.otra.intencion, parametros: { [q.otra.parametro]: t.value } };
          answer(t.value);
        }
        return;
      }
      if (!App.interp) return;
      if (t.dataset.field === "intencion") changeIntent(t.value);
      else if (t.dataset.param) App.interp.parametros[t.dataset.param] = t.value;
    });
    box.addEventListener("input", (ev) => {
      const t = ev.target;
      if (App.interp && t.dataset.param && t.tagName === "INPUT") App.interp.parametros[t.dataset.param] = t.value;
    });
    box.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target.id === "free-answer") { ev.preventDefault(); answer(ev.target.value.trim(), true); }
    });

    // Editable tags of the journal.
    $("#journal").addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.pend) rollPending(t.dataset.pend, true);
      else if (t.dataset.reinterpret) reinterpret(t.dataset.reinterpret, t.dataset.field === "intencion" ? "intencion" : t.dataset.param, t.value);
    });
    // The text box of a group of buttons (`con_texto`): what was written is remembered in case the journal is repainted.
    // Enter does nothing (the button is still to be chosen: e.g. the likelihood of the exchange).
    $("#journal").addEventListener("input", (ev) => {
      const k = ev.target.dataset && ev.target.dataset.textButtons;
      if (k !== undefined) (App.buttonTexts = App.buttonTexts || {})[k] = ev.target.value;
    });
    $("#journal").addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target.dataset && ev.target.dataset.textButtons !== undefined) ev.preventDefault();
    });

    // Shortcut menus: one open at a time; they are closed with a click outside or Escape.
    $("#shortcuts").addEventListener("toggle", (ev) => {
      // Only the menus: the unfoldables inside («What it rolls») close nothing.
      if (!ev.target.classList || !ev.target.classList.contains("menu-shortcuts")) return;
      const k = ev.target.dataset && ev.target.dataset.menu;
      const filter = ev.target.querySelector("[data-menu-filter]");
      if (ev.target.open) {
        App.menuOpen = k || null; closeMenus(ev.target);
        // With a mouse, the filter is left ready for typing (on touch screens it is not, so as not to open the keyboard).
        if (filter && window.matchMedia && window.matchMedia("(pointer: fine)").matches) filter.focus({ preventScroll: true });
      } else {
        if (k && App.menuOpen === k) { App.menuOpen = null; App.moving = null; }
        // When it closes, the filter is emptied: when it is opened again all the options are seen.
        if (filter && filter.value) { filter.value = ""; applyMenuFilter(filter); }
      }
    }, true);
    $("#shortcuts").addEventListener("change", (ev) => {
      if (ev.target.dataset && ev.target.dataset.moveSel !== undefined) moveShortcut(Number(ev.target.dataset.moveSel), ev.target.value);
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape") return;
      // Escape in the filter of a menu with something written: first it clears it; another Escape closes the menu.
      if (ev.target.matches && ev.target.matches("[data-menu-filter]") && ev.target.value) { ev.preventDefault(); ev.target.value = ""; applyMenuFilter(ev.target); return; }
      closeMenus();
    });

    // Panel search (with a short wait so as not to redraw on each letter).
    const find = $("#search-panel");
    let searchWait = null;
    find.addEventListener("input", () => {
      clearTimeout(searchWait);
      searchWait = setTimeout(() => { App.search = find.value; renderPanel(); }, 120);
    });

    // Sections of the panel: remember only those the player left different from how they come.
    for (const [zone, si] of [["#panel", true], [".play", false]]) for (const ev of ["click", "touchmove"]) $(zone).addEventListener(ev, () => usePanel(si), { passive: true });
    $("#panel").addEventListener("toggle", (ev) => {
      const s = ev.target.dataset || {};
      if (!s.section || s.forced) return; // those opened by the search do not count as a choice by the player
      const collapsedOnes = Object.assign({}, App.prefs.plegadas);
      const collapsedOne = !ev.target.open;
      if (collapsedOne === (s.folded === "true")) delete collapsedOnes[s.section]; else collapsedOnes[s.section] = collapsedOne;
      App.prefs.plegadas = collapsedOnes;
      savePreferences();
    }, true);

    // Fills in the options of a «lazy» dropdown (see fieldSelect) right before using it.
    const fillLazy = (ev) => {
      const s = ev.target;
      if (!s || !s.dataset || !s.dataset.lazy) return;
      const list = s.dataset.listField, def = App.content.estado.listas[list], cd = def && def.campos[s.dataset.field];
      const el = cd && App.game.list(list).find((x) => x.id === s.dataset.id);
      if (!el) return;
      const tmp = document.createElement("div");
      tmp.innerHTML = fieldSelect(s.dataset.field, cd, (el.campos || {})[s.dataset.field], "", true, { lista: list, id: el.id }, false);
      s.innerHTML = tmp.querySelector("select").innerHTML;
      delete s.dataset.lazy;
    };
    document.addEventListener("change", (ev) => {
      const t = ev.target;
      // Any field of the form can be the one others depend on (e.g. «Type»), whether or not it has a condition of its own.
      if (t && t.name && t.name.indexOf("campo-") === 0) {
        if (t.dataset && t.dataset.infer) t.dataset.touched = "1"; // chosen by hand: it no longer follows the other fields
        const f = t.closest("form"); if (f) applyShow(f);
      }
    });
    document.addEventListener("mousedown", fillLazy, true);
    document.addEventListener("focusin", fillLazy, true);

    // Dragging with the mouse (or the finger) the rooms, corridors and stairs of the dungeon's plan, and shifting the unused doors
    // along their wall. It moves by whole squares; doors only stay on the wall they go out from.
    // Moving any map (dungeon plan and hex map) by clicking and dragging the background. With the finger it already scrolls on its own.
    // If it was dragged, the click that follows letting go opens nothing (e.g. a hex).
    let pan = null;
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 || ev.pointerType === "touch") return;
      const l = ev.target.closest && ev.target.closest(".dg-canvas, .map-canvas, .st-canvas");
      if (!l || (l.classList.contains("st-painting")) || ev.target.closest(".dg-canvas [data-dg-token], .st-canvas [data-dg-token]") || (App.dg && App.dg.libre && ev.target.closest(".dg-canvas [data-dg-el], .dg-canvas [data-dg-exit], .dg-canvas [data-dg-door]"))) return;
      pan = { l, x: ev.clientX, y: ev.clientY, sl: l.scrollLeft, st: l.scrollTop, moved: false };
    });
    document.addEventListener("pointermove", (ev) => {
      if (!pan) return;
      const dx = ev.clientX - pan.x, dy = ev.clientY - pan.y;
      if (!pan.moved && Math.hypot(dx, dy) < 6) return;
      pan.moved = true;
      pan.l.classList.add("dragging");
      pan.l.scrollLeft = pan.sl - dx;
      pan.l.scrollTop = pan.st - dy;
      ev.preventDefault();
    });
    const dropPan = () => {
      if (!pan) return;
      pan.l.classList.remove("dragging");
      if (pan.moved) { App.panDragged = true; setTimeout(() => { App.panDragged = false; }, 50); }
      pan = null;
    };
    document.addEventListener("pointerup", dropPan);
    document.addEventListener("pointercancel", dropPan);

    // Zoom with the mouse wheel (or the touchpad pinch), centered where the pointer is.
    document.addEventListener("wheel", (ev) => {
      const la = ev.target.closest && ev.target.closest(".st-canvas");
      if (la && App.st) {
        ev.preventDefault();
        const z = App.st.zoom || 1, nz = Math.min(3, Math.max(0.2, z * (ev.deltaY < 0 ? 1.15 : 1 / 1.15)));
        if (nz === z) return;
        const r = la.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, px = mx + la.scrollLeft, py = my + la.scrollTop;
        settlementDialog(App.st.lista, App.st.id, { zoom: nz });
        const n = $(".st-canvas");
        if (n) { n.scrollLeft = px * (nz / z) - mx; n.scrollTop = py * (nz / z) - my; }
        return;
      }
      const l = ev.target.closest && ev.target.closest(".dg-canvas");
      if (!l) return;
      ev.preventDefault();
      const z = (App.dg && App.dg.zoom) || 1, nz = Math.min(3, Math.max(0.3, z * (ev.deltaY < 0 ? 1.15 : 1 / 1.15)));
      if (nz === z) return;
      const r = l.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
      const px = mx + l.scrollLeft, py = my + l.scrollTop;
      dungeonDialog({ zoom: nz, manualZoom: true });
      const n = $(".dg-canvas");
      if (n) { n.scrollLeft = px * (nz / z) - mx; n.scrollTop = py * (nz / z) - my; }
    }, { passive: false });

    // Painting the terrain of the settlement («Pieces» panel): tapping or dragging over the squares (with the finger too).
    let asPaint = null;
    const renderSettlement = (ev) => {
      const AS = N.settlement, pl = App.st && AS.ofPlace(App.game.datos, App.st.id), c = settlementCell(ev);
      if (!pl || !c || c.join() === asPaint.last) return;
      asPaint.last = c.join();
      if (!AS.render(pl, c[0], c[1], App.st.piece.p.isLetter)) return;
      asPaint.cambio = true;
      settlementDialog(App.st.lista, App.st.id, {});
    };
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 || !(App.st && App.st.piece && App.st.piece.p.tipo === "terreno") || !ev.target.closest || !ev.target.closest(".st-canvas") || ev.target.closest("[data-dg-token]")) return;
      const pl = N.settlement.ofPlace(App.game.datos, App.st.id);
      if (!pl) return;
      settlementStep(pl);
      asPaint = { last: "", cambio: false };
      ev.preventDefault();
      renderSettlement(ev);
    });
    document.addEventListener("pointermove", (ev) => { if (asPaint) { ev.preventDefault(); renderSettlement(ev); } });
    const dropPaint = () => {
      if (!asPaint) return;
      if (asPaint.cambio) App.game.save(); else if (App.settlementHistory && App.settlementHistory[App.st.id]) App.settlementHistory[App.st.id].pop();
      asPaint = null;
      if (App.st) settlementDialog(App.st.lista, App.st.id, {});   // (it repaints the panel's «Undo» button)
    };
    document.addEventListener("pointerup", dropPaint);
    document.addEventListener("pointercancel", dropPaint);

    let dgArr = null;
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 || !(App.dg && App.dg.libre)) return;
      const t = ev.target.closest(".dg-canvas [data-dg-el], .dg-canvas [data-dg-exit], .dg-canvas [data-dg-door]");
      const svg = t && t.closest("svg");
      if (!svg || !svg.getScreenCTM()) return;
      const aSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      dgArr = { t, toSvg: aSvg, startAt: aSvg(ev), moved: false, dx: 0, dy: 0 };
    });
    document.addEventListener("pointermove", (ev) => {
      if (!dgArr) return;
      const p = dgArr.toSvg(ev), dx = p.x - dgArr.startAt.x, dy = p.y - dgArr.startAt.y;
      if (!dgArr.moved && Math.hypot(dx, dy) < 8) return;
      dgArr.moved = true; dgArr.dx = dx; dgArr.dy = dy;
      dgArr.t.setAttribute("transform", "translate(" + dx.toFixed(1) + "," + dy.toFixed(1) + ")");
      if (dgArr.t.dataset.dgEl !== undefined) for (const tx of dgArr.t.closest("svg").querySelectorAll('[data-dg-txt="' + dgArr.t.dataset.dgEl + '"]')) tx.setAttribute("transform", dgArr.t.getAttribute("transform"));
      ev.preventDefault();
    });
    const dropDungeon = () => {
      if (!dgArr) return;
      const a = dgArr;
      dgArr = null;
      if (!a.moved) return;
      App.dgDragged = true;
      setTimeout(() => { App.dgDragged = false; }, 50);   // the click that follows letting go must not select
      const DG = N.dungeon, mp = DG.current(App.game.datos);
      const cx = Math.round(a.dx / DG_C), cy = Math.round(a.dy / DG_C);
      let msg = "", sel = null;
      if (mp && (cx || cy)) {
        if (a.t.dataset.dgEl !== undefined) { sel = Number(a.t.dataset.dgEl); DG.move(mp, sel, cx, cy); msg = T("app.moved_it_can_be_undone"); }
        else if (a.t.dataset.dgDoor !== undefined) {   // a door shifts only along its wall
          const [px, py, pd] = a.t.dataset.dgDoor.split(",").map(Number), vert = DG.DIR[pd][0] !== 0;
          const q = DG.moveDoor(mp, px, py, pd, vert ? 0 : cx, vert ? cy : 0);
          msg = q ? T("app.door_moved_it_can_be_undone") : T("app.the_door_has_to_stay_on_the");
          App.game.save();
          dungeonDialog({ msg, sel: null, psel: q ? q.x + "," + q.y + "," + q.d : a.t.dataset.dgDoor });
          repaintJournalStill();
          return;
        }
        else {
          const q = mp.salidas.find((z) => z.id === Number(a.t.dataset.dgExit));
          msg = q && DG.moveExit(mp, q.id, q.x + cx, q.y + cy) ? T("app.door_moved") : T("app.the_door_has_to_stay_on_its");
        }
        App.game.save();
      }
      dungeonDialog({ msg, sel });
      repaintJournalStill();
    };
    document.addEventListener("pointerup", dropDungeon);
    document.addEventListener("pointercancel", dropDungeon);

    // Tokens: they can always be dragged (regardless of the padlock); dropping them on the bin deletes them. A click without dragging chooses it (Del deletes it).
    // They go on the dungeon's plan (and the interior) and on the settlement's: `tokensBoard` says which one it is.
    let fiArr = null;
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      const t = ev.target.closest && ev.target.closest(".dg-canvas [data-dg-token], .st-canvas [data-dg-token]");
      const svg = t && t.closest("svg");
      if (!svg || !svg.getScreenCTM()) return;
      const aSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      fiArr = { t, toSvg: aSvg, startAt: aSvg(ev), moved: false, dx: 0, dy: 0 };
    });
    const overCrossed = (ev) => { const e = document.elementFromPoint(ev.clientX, ev.clientY); return !!(e && e.closest && e.closest(".dg-bin")); };
    document.addEventListener("pointermove", (ev) => {
      if (!fiArr) return;
      const p = fiArr.toSvg(ev), dx = p.x - fiArr.startAt.x, dy = p.y - fiArr.startAt.y;
      if (!fiArr.moved && Math.hypot(dx, dy) < 5) return;
      fiArr.moved = true; fiArr.dx = dx; fiArr.dy = dy;
      fiArr.t.setAttribute("transform", "translate(" + dx.toFixed(1) + "," + dy.toFixed(1) + ")");
      const bin = $(".dg-bin");
      if (bin) bin.classList.toggle("dg-bin-over", overCrossed(ev));
      ev.preventDefault();
    });
    const dropToken = (ev) => {
      if (!fiArr) return;
      const a = fiArr;
      fiArr = null;
      const didCross = $(".dg-bin");
      if (didCross) didCross.classList.remove("dg-bin-over");
      if (!a.moved) return;
      App.dgDragged = true;
      setTimeout(() => { App.dgDragged = false; }, 50);
      const DG = N.dungeon, tb = tokensBoard(a.t), mp = tb && tb.mapa, id = Number(a.t.dataset.dgToken), f = mp && (mp.fichas || []).find((q) => q.id === id);
      if (!tb) return;
      let msg = "", fsel = tb.st.fsel;
      if (f) {
        if (ev.type === "pointerup" && overCrossed(ev)) { DG.removeSheet(mp, id); if (fsel === id) fsel = null; msg = T("app.token_deleted"); }
        else { DG.moveSheet(mp, id, f.x + a.dx / tb.C, f.y + a.dy / tb.C); fsel = id; }
        App.game.save();
      }
      tb.repaint({ msg, fsel });
      repaintJournalStill();
    };
    document.addEventListener("pointerup", dropToken);
    document.addEventListener("pointercancel", dropToken);
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Delete") return;
      const tb = tokensBoard();
      if (!tb || tb.st.fsel == null) return;
      if (ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) return;
      if (N.dungeon.removeSheet(tb.mapa, tb.st.fsel)) { ev.preventDefault(); App.game.save(); tb.repaint({ fsel: null, msg: T("app.token_deleted") }); repaintJournalStill(); }
    });
    // Arrow keys: they move the chosen token one square (with Shift, half).
    document.addEventListener("keydown", (ev) => {
      const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (!arrow || ev.ctrlKey || ev.altKey || ev.metaKey) return;
      const tb = tokensBoard();
      if (!tb || tb.st.fsel == null) return;
      if (ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) return;
      const DG = N.dungeon, f = (tb.mapa.fichas || []).find((q) => q.id === tb.st.fsel);
      if (!f) return;
      ev.preventDefault();
      const step = ev.shiftKey ? 0.5 : 1;
      DG.moveSheet(tb.mapa, f.id, f.x + arrow[0] * step, f.y + arrow[1] * step);
      App.game.save();
      tb.repaint({});
      repaintJournalStill();
    });
    // Keyboard shortcuts on the plans (dungeon and settlement): Ctrl+Z undoes; Del removes what is chosen and the arrows
    // move it. They do the same as tapping the button that is seen: if it is not there (nothing chosen, or the padlock closed), they do nothing.
    // They go after those of the tokens: with a token chosen, Del and the arrows are for it.
    document.addEventListener("keydown", (ev) => {
      if (ev.defaultPrevented || ev.altKey || !sidePanelOpen()) return;
      const c = $("#side-content");
      if (!c || !c.querySelector(".dg-canvas, .st-canvas")) return;
      if (ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) return;
      const mod = ev.ctrlKey || ev.metaKey, k = ev.key;
      let b = null;
      if (mod && !ev.shiftKey && (k === "z" || k === "Z")) b = c.querySelector('[data-dg="deshacer"], [data-st="deshacer"]');
      else if (mod) return;
      else {
        const tb = tokensBoard();
        if (tb && tb.st.fsel != null) return;
        const fl = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
        if (k === "Delete") b = c.querySelector('[data-dg="borrar"], [data-dg="puerta-quitar"]:not([data-open]), [data-st="oquitar"]');
        else if (fl) { const dd = '[data-dx="' + fl[0] + '"][data-dy="' + fl[1] + '"]'; b = c.querySelector('[data-dg="mover"]' + dd + ', [data-dg="puerta-mover"]' + dd + ', [data-st="omover"]' + dd); }
      }
      if (!b || b.disabled) return;
      ev.preventDefault();
      b.click();
    });
    document.addEventListener("change", (ev) => {
      const t = ev.target;
      if (!t || !t.matches) return;
      if (t.matches("[data-st-space-of]")) {   // move a point of interest to another space of the plan
        const parentItem = App.game.list(t.dataset.list).find((x) => x.id === t.dataset.parent), n = Number(t.value);
        const spaces = parentItem && n && settlementSpaces(t.dataset.list, parentItem);
        if (spaces && N.settlement.move(spaces.plano, t.dataset.stSpaceOf, n, spaces.pt.liveOnes.map((x) => x.id))) { App.st = Object.assign(App.st || {}, { highlight: n }); App.game.change(); }
        return;
      }
      if (t.matches("[data-dg-point-of]")) {   // link a point of interest to another room of its dungeon's plan
        const [m, e] = t.value ? t.value.split("|") : [null, null];
        if (N.dungeon.linkPoint(App.game.datos, t.dataset.dgPointOf, m, e)) App.game.change();
        return;
      }
      if (t.matches("[data-dg-note]")) {   // the player's notes in a room or corridor of the plan
        const mp = N.dungeon.find(App.game.datos, t.dataset.map), ne = mp && mp.elementos.find((x) => String(x.id) === t.dataset.dgNote);
        if (ne) { if (t.value.trim()) ne.nota = t.value; else delete ne.nota; App.game.change(); }
        return;
      }
      if (t.matches("[data-st-note]")) {   // notes of a point of interest, from the settlement's plan
        App.game.edit(t.dataset.list, t.dataset.stNote, { notas: t.value.trim() });
        return;
      }
      if (t.matches("[data-dg-token-color]")) (App.dg = App.dg || {}).fcolor = t.value;
      else if (t.matches("[data-dg-token-size]")) (App.dg = App.dg || {}).ftam = Number(t.value);
    });

    document.addEventListener("click", (ev) => {
      if (App.panDragged) return;
      if (!ev.target.closest(".menu-shortcuts")) closeMenus();
      const hx = ev.target.closest("[data-hx]");
      if (hx) {
        const m = hx.closest(".dlg-map");
        if (m) renderHexInfo(m.dataset.list, hx.dataset.hx, Number(m.dataset.width) || 2);
        return;
      }
      const dgSnapshot = ev.target.closest("[data-dg-open]");
      if (dgSnapshot) {
        const st = N.dungeon.state(App.game.datos);
        if (N.dungeon.find(App.game.datos, dgSnapshot.dataset.dgOpen)) { st.actual = dgSnapshot.dataset.dgOpen; dungeonDialog({ sel: null, libre: false }); fitDungeon(); }
        return;
      }
      const dgToken = ev.target.closest(".dg-canvas [data-dg-token], .st-canvas [data-dg-token]");
      if (dgToken) { const tb = tokensBoard(dgToken); if (tb && !App.dgDragged) tb.repaint({ fsel: Number(dgToken.dataset.dgToken) }); return; }
      const dgPlace = App.dg && App.dg.piece && !App.dgDragged && ev.target.closest(".dg-canvas"), dgPlaceSvg = dgPlace && dgPlace.querySelector("svg");
      if (dgPlaceSvg) { placeDungeonPiece(ev, dgPlaceSvg); return; }
      if (App.st && App.st.piece && ev.target.closest(".st-canvas")) { if (App.st.piece.p.tipo !== "terreno") useSettlementPiece(ev); return; }   // (the terrain is painted on pressing)
      const dgDoor = ev.target.closest(".dg-canvas [data-dg-door]");
      if (dgDoor) { if (!App.dgDragged) dungeonDialog({ sel: null, psel: App.dg && App.dg.psel === dgDoor.dataset.dgDoor ? null : dgDoor.dataset.dgDoor }); return; }
      const dgSvg = ev.target.closest("[data-dg-el], [data-dg-exit]");
      if (dgSvg && App.dgDragged) return;
      if (dgSvg) {
        if (dgSvg.dataset.dgExit !== undefined) {
          const mp = N.dungeon.current(App.game.datos), sid = dgSvg.dataset.dgExit;
          if (mp && /^g\d+$/.test(sid)) { if (!App.busy) revealGroup(mp, Number(sid.slice(1)), null); }
          else if (mp && N.dungeon.chooseOrigin(mp, Number(sid))) { App.game.save(); dungeonDialog({ msg: T("app.the_next_roll_will_start_from_that") }); }
        }
        else {
          // In the drawing (with the padlock closed), tapping something already seen also says that you are there; in the list, it only chooses it.
          const DG = N.dungeon, mp = DG.current(App.game.datos), id = Number(dgSvg.dataset.dgEl), el = mp && mp.elementos.find((e) => e.id === id);
          let msg = "";
          if (el && dgSvg.closest(".dg-canvas") && !(App.dg && App.dg.libre) && DG.here(App.game.datos, mp) !== id && DG.setHere(App.game.datos, mp, id)) { App.game.save(); msg = T("app.you_are_in", { label: el.etiqueta }); }
          dungeonDialog(msg ? { sel: id, psel: null, msg } : { sel: id, psel: null });
        }
        return;
      }
      const nodeCx = ev.target.closest("[data-cn-node]");
      if (nodeCx) { connectionsDialog({ center: readRef(nodeCx.dataset.cnNode), resultado: null }); return; }
      const et = ev.target.closest("[data-see-tag]");
      if (et) { ev.preventDefault(); editDialog(et.dataset.seeTag, et.dataset.id); return; }
      const esp = ev.target.closest && ev.target.closest(".st-taken[data-st-space]");
      if (esp && App.st) {   // a point of interest on the plan: it opens its sheet
        const pl = N.settlement.ofPlace(App.game.datos, App.st.id), pid = pl && pl.espacios && pl.espacios[esp.dataset.stSpace];
        const pel = pid && App.game.list(App.st.lista).find((x) => x.id === pid);
        if (pel) { ev.preventDefault(); clickPointOfInterest(App.st.lista, pel, pl); return; }
      }
      const ab = ev.target.closest("[data-open-table]");
      if (ab) { ev.preventDefault(); closeMenus(); tablesDialog(ab.dataset.openTable); return; }
      const vp = ev.target.closest("[data-see-proc]");
      if (vp) { ev.preventDefault(); toggleProcRolls(vp); return; }
      const vd = ev.target.closest("[data-go-journal]");
      if (vd) { ev.preventDefault(); goToJournal(vd.dataset.goJournal, vd.dataset.scene); return; }
      const ins = ev.target.closest("tr[data-insert]");
      if (ins && !ev.target.closest("a, button")) { insertInInput(ins.dataset.insert); return; }
      const b = ev.target.closest("button, [data-edit]");
      if (!b) return;
      const d = b.dataset;
      if (d.stPanel !== undefined) {
        ev.preventDefault();
        const P = (App.st = App.st || {}).panels = (App.st.panels || {});
        P[d.stPanel] = !P[d.stPanel];
        b.setAttribute("aria-pressed", P[d.stPanel] ? "true" : "false");
        const box = document.querySelector('[data-st-box="' + d.stPanel + '"]');
        if (box) box.hidden = !P[d.stPanel];
        return;
      }
      if (d.int !== undefined) {   // interior plan of a point of interest (buttons of its sheet)
        ev.preventDefault();
        const el = App.game.list(d.list).find((x) => x.id === d.id);
        if (!el || App.busy) return;
        if (d.int === "otro" && !confirm(T("app.roll_another_interior_for_the_current", { visibleName: visibleName(d.list, el) }))) return;
        if (d.int === "abrir") { openInterior(d.list, el); return; }
        (async () => { if (!canLeaveSidePanel()) return; if (await generateInterior(d.list, el)) openInterior(d.list, el); })();
        return;
      }
      if (d.st !== undefined) {
        ev.preventDefault();
        if (d.st === "zoom") {
          if (!App.st) return;
          if (d.step === "ajustar") { fitSettlement(); return; }
          const z = App.st.zoom || 1;
          settlementDialog(App.st.lista, App.st.id, { zoom: Math.min(3, Math.max(0.2, d.step === "mas" ? z * 1.25 : z / 1.25)) });
          return;
        }
        if (d.st === "ficha-nueva") {
          const pl = App.st && N.settlement.ofPlace(App.game.datos, App.st.id);
          if (!pl) return;
          const pz = pl.plaza || [Math.floor(pl.lado / 2), Math.floor(pl.lado / 2)];
          const fi = N.dungeon.addSheet(pl, (App.dg && App.dg.fcolor) || "rojo", (App.dg && App.dg.ftam) || 2, { x: pz[0], y: pz[1] });
          App.game.save();
          settlementDialog(App.st.lista, App.st.id, { fsel: fi.id, msg: T("app.token_added_in_the_square_drag_it") });
          return;
        }
        // Pieces placed by hand («Pieces» panel).
        const asPl = App.st && N.settlement.ofPlace(App.game.datos, App.st.id), AS = N.settlement, asRe = (op) => settlementDialog(App.st.lista, App.st.id, op);
        if (d.st === "pieza") {
          const pz = (settlementPieces()[Number(d.g)] || [])[1][Number(d.i)];
          asRe({ piece: pz && !(App.st.piece && App.st.piece.nombre === pz.nombre) ? pz : null });
          return;
        }
        if (d.st === "pieza-no") { asRe({ piece: null }); return; }
        if (d.st === "olisto") { asRe({ osel: null }); return; }
        if (d.st === "deshacer") {
          const stack = App.settlementHistory && App.settlementHistory[App.st.id];
          if (asPl && stack && stack.length) { AS.returnTo(asPl, stack.pop()); App.game.save(); asRe({ osel: null, msg: T("app.the_last_change_was_undone") }); }
          return;
        }
        if (d.st === "omover" || d.st === "otamano" || d.st === "oquitar") {
          const ref = App.st.osel;
          if (!asPl || !AS.object(asPl, ref)) return;
          settlementStep(asPl);
          const ok = d.st === "omover" ? AS.moveObject(asPl, ref, Number(d.dx), Number(d.dy)) : d.st === "otamano" ? AS.resizeObject(asPl, ref, d.axis, Number(d.change)) : AS.removeObject(asPl, ref);
          if (!ok) { App.settlementHistory[App.st.id].pop(); asRe({ msg: d.st === "omover" ? T("app.it_cant_go_off_the_plan") : T("app.not_possible_it_cant_be_smaller_than") }); return; }
          App.game.save();
          asRe(d.st === "oquitar" ? { osel: null, msg: T("app.removed_it_can_be_undone_from_pieces") } : {});
          return;
        }
        const el = App.game.list(d.list).find((x) => x.id === d.id);
        if (!el) return;
        if (d.st === "otro" && !confirm(T("app.roll_another_plan_for_the_current_one", { visibleName: visibleName(d.list, el) }))) return;
        if (d.st === "generar" || d.st === "otro") generateSettlementPlan(d.list, el);
        settlementDialog(d.list, d.id, d.st === "otro" ? { highlight: 0 } : { zoom: null, highlight: Number(d.space) || 0 });
        return;
      }
      if (d.dgPanel !== undefined) {
        ev.preventDefault();
        const P = App.dg.panels = App.dg.panels || {};
        P[d.dgPanel] = !P[d.dgPanel];
        b.setAttribute("aria-pressed", P[d.dgPanel] ? "true" : "false");
        const box = document.querySelector('[data-dg-box="' + d.dgPanel + '"]');
        if (box) box.hidden = !P[d.dgPanel];
        return;
      }
      if (d.dg !== undefined) {
        ev.preventDefault();
        const DG = N.dungeon, data = App.game.datos, mp = DG.current(data);
        if (d.dg === "abrir") { dungeonDialog({ libre: false }); fitDungeon(); }
        else if (d.dg === "plano") { const st = DG.state(data); if (DG.find(data, d.id)) { st.actual = d.id; dungeonDialog({ sel: null, libre: false }); fitDungeon(); } }
        else if (d.dg === "ver-punto") {   // from the sheet of a point of interest: the plan with its room chosen
          const p = DG.pointOf(data, d.id);
          if (p) { DG.state(data).actual = p.mapa.id; App.game.save(); dungeonDialog({ sel: p.el.id, libre: false }); }
        }
        else if (d.dg === "ficha") {
          const el = App.game.list(d.list).find((x) => x.id === d.id);
          if (el) { const m = DG.ofPlace(data, el, true); const st = DG.state(data); st.actual = m.id; st.visto = el.id; App.game.save(); dungeonDialog({ sel: null, libre: false }); fitDungeon(); }
        }
        else if (d.dg === "nivel") {
          const dest = mp && DG.levels(data, mp).find((x) => (x.nivel || 0) === (mp.nivel || 0) + Number(d.dir));
          // Changing level does not touch the zoom: the level is marked as already adjusted so that it is not adjusted again on its own.
          if (dest) { DG.state(data).actual = dest.id; App.game.save(); dungeonDialog({ sel: null, mapAdjust: dest.id, countAdjust: DG.view(data, dest).elementos.length }); }
        }
        else if (d.dg === "deshacer") { const ok = mp && DG.undo(mp); App.game.save(); dungeonDialog({ sel: null, msg: ok ? T("app.the_last_placement_was_undone") : T("app.there_is_nothing_to_undo") }); repaintJournalStill(); }
        else if (d.dg === "puerta-mover" || d.dg === "puerta-secreta" || d.dg === "puerta-quitar") {
          const [px, py, pd] = String(d.pos).split(",").map(Number);
          if (d.dg === "puerta-mover") {
            const q = mp && DG.moveDoor(mp, px, py, pd, Number(d.dx), Number(d.dy));
            if (q) App.game.save();
            dungeonDialog(q ? { psel: q.x + "," + q.y + "," + q.d } : { msg: T("app.the_door_has_to_stay_on_the") });
          } else if (d.dg === "puerta-secreta") { if (mp && DG.secretDoor(mp, px, py, pd, !!d.yes)) App.game.save(); dungeonDialog({}); }
          else { if (mp && DG.removeDoor(mp, px, py, pd, !!d.open)) App.game.save(); dungeonDialog({ psel: null, msg: d.open ? T("app.an_open_passage_was_left_without_a") : T("app.door_removed_it_can_be_undone") }); }
          repaintJournalStill();
        }
        else if (d.dg === "borrar") { if (mp && DG.remove(mp, Number(d.id))) App.game.save(); dungeonDialog({ sel: null, msg: T("app.removed_from_the_map_it_can_be") }); repaintJournalStill(); }
        else if (d.dg === "mover") { if (mp && DG.move(mp, Number(d.id), Number(d.dx), Number(d.dy))) App.game.save(); dungeonDialog({}); repaintJournalStill(); }
        else if (d.dg === "girar") { if (mp && DG.rotate(mp, Number(d.id))) App.game.save(); dungeonDialog({}); repaintJournalStill(); }
        else if (d.dg === "tamano") {
          const ok = mp && DG.resize(mp, Number(d.id), d.axis, Number(d.change));
          if (ok) App.game.save();
          dungeonDialog({ msg: ok ? "" : T("app.it_cant_be_made_any_smaller") });
          repaintJournalStill();
        }
        else if (d.dg === "pieza") {
          const pz = ((dungeonPieces(mp && N.interior && N.interior.is(data, mp))[Number(d.g)] || [])[1] || [])[Number(d.i)];
          dungeonDialog({ piece: pz && !(App.dg.piece && App.dg.piece.nombre === pz.nombre) ? pz : null });
        }
        else if (d.dg === "pieza-no") dungeonDialog({ piece: null });
        else if (d.dg === "ficha-nueva") { if (mp) { const fi = DG.addSheet(mp, App.dg.fcolor || "rojo", App.dg.ftam || 2); App.game.save(); dungeonDialog({ fsel: fi.id, msg: T("app.token_added_drag_it_wherever_you_like") }); repaintJournalStill(); } }
        else if (d.dg === "nuevo") { DG.createNew(data, ""); App.game.save(); dungeonDialog({ sel: null, msg: T("app.new_empty_map_the_next_room_or") }); }
        else if (d.dg === "zoom" && d.step === "uno") {
          // 100 % and centered on «You are here» (if this level does not have it, in the middle of the plan).
          dungeonDialog({ zoom: 1, manualZoom: true });
          const n = $(".dg-canvas"), sv = n && n.querySelector("svg");
          const obj = n && (n.querySelector(".dg-here") || sv);
          if (obj) { const r = obj.getBoundingClientRect(), rn = n.getBoundingClientRect(); n.scrollLeft = n.scrollLeft + (r.left + r.width / 2 - rn.left) - n.clientWidth / 2; n.scrollTop = n.scrollTop + (r.top + r.height / 2 - rn.top) - n.clientHeight / 2; }
        }
        else if (d.dg === "zoom" && d.step === "ajustar") { App.dg.manualZoom = false; fitDungeon(); }
        else if (d.dg === "candado") dungeonDialog({ libre: !App.dg.libre });
        else if (d.dg === "generar") { if (mp) generateDungeon(mp); }
        else if (d.dg === "ver") { const gen = mp && DG.generatedOne(data, mp); if (gen) { gen.ver = !gen.ver; App.game.save(); dungeonDialog({ sel: null, msg: gen.ver ? T("app.the_whole_dungeon_is_shown_what_you") : T("app.what_you_havent_explored_is_hidden") }); repaintJournalStill(); } }
        else if (d.dg === "zoom") { const z = (App.dg && App.dg.zoom) || 1; dungeonDialog({ manualZoom: true, zoom: Math.min(3, Math.max(0.3, d.step === "mas" ? z * 1.25 : z / 1.25)) }); }
        return;
      }
      if (d.cn !== undefined) {
        ev.preventDefault();
        if (d.cn === "emparejar") reviewMatchedDialog();
        else if (d.cn === "abrir") connectionsDialog(d.list ? { center: { lista: d.list, id: d.id }, resultado: null } : { resultado: null });
        else if (d.cn === "centrar") connectionsDialog({ center: { lista: d.list, id: d.id }, resultado: null });
        else if (d.cn === "ficha") { if (App.cx && App.cx.center) editDialog(App.cx.center.lista, App.cx.center.id); }
        else if (d.cn === "borrar") { CX.remove(App.game, d.id); connectionsDialog({ resultado: null, msg: T("app.connection_removed") }); }
        else if (d.cn === "elegir") { chooseByConnection(); connectionsDialog(); }
        return;
      }
      if (d.sideBack !== undefined) sidePanelBack();
      else if (d.sideClose !== undefined) closeSidePanel();
      else if (d.addList !== undefined) { ev.preventDefault(); addDialog(d.addList); } // inside a <summary>: it must not fold
      else if (d.crossedList !== undefined) { // inside a <summary>: it must not fold
        ev.preventDefault();
        const o = Object.assign({}, App.prefs.ocultarTachados);
        if (o[d.crossedList]) delete o[d.crossedList]; else o[d.crossedList] = true;
        App.prefs.ocultarTachados = o;
        savePreferences();
        renderPanel();
      }
      else if (d.expand !== undefined) { ev.preventDefault(); expandSection(d.expand); } // inside a <summary>: it must not fold
      else if (d.ctxOpen !== undefined) contextDialog({ sel: d.ctxOpen, deleting: null });
      else if (d.ctxNew !== undefined) { const n = App.game.addContext({ titulo: "", texto: "" }); contextDialog({ sel: n.id, deleting: null, focusOn: true }); }
      else if (d.ctxMove !== undefined) { App.game.moveContext(d.ctxMove, Number(d.delta)); contextDialog(); }
      else if (d.ctxDelete !== undefined) contextDialog({ deleting: d.ctxDelete });
      else if (d.ctxDeleteNo !== undefined) contextDialog({ deleting: null });
      else if (d.ctxDeleteOk !== undefined) { App.game.deleteContext(d.ctxDeleteOk); contextDialog({ sel: null, deleting: null }); }
      else if (d.ctxMark !== undefined) {
        const n = App.game.contextNotes().find((x) => x.id === d.ctxMark);
        const r = n ? N.interpreter.suggestMarks(n.texto, App.content, App.game) : null;
        if (r) {
          const before = n.texto;
          App.game.editContext(n.id, { texto: r.texto });
          for (const m of r.marcas) App.game.mention(m.lista, m.nombre);
          // If the log has that same note, it is also left with the symbols.
          const ent = App.game.datos.diario.slice().reverse().find((x) => x.tipo === "contexto" && x.notaId === n.id && x.texto === before);
          if (ent) { ent.texto = r.texto; App.game.change(); renderJournal(); }
        }
        contextDialog({ msg: T("app.symbols_added_2") });
      }
      else if (d.ctxMarkNo !== undefined) { const n = App.game.contextNotes().find((x) => x.id === d.ctxMarkNo); App.ctx.ignoredOnes = Object.assign({}, App.ctx.ignoredOnes, { [d.ctxMarkNo]: n ? n.texto : "" }); contextDialog(); }
      else if (d.ctxNote !== undefined) { App.game.add(d.ctxNote, { nombre: d.name }); contextDialog(); }
      else if (d.ctxSkip !== undefined) { if (App.askCtx) App.askCtx.end(null); closeDialog(); }
      else if (d.confirm !== undefined) confirmIt();
      else if (d.cancel !== undefined) { App.interp = null; renderInterpretation(); entry.focus(); }
      else if (d.usePrevious !== undefined) useEarlier();
      else if (d.cancelQuestion !== undefined) cancelQuestion();
      else if (d.otherTable !== undefined) renderQuestion(true);
      else if (d.backToOptions !== undefined) renderQuestion(false);
      else if (d.answer !== undefined) answer(d.answer);
      else if (d.answerFree !== undefined) answer(($("#free-answer").value || "").trim(), true);
      else if (b.id === "send-note") send(true);
      else if (d.pin !== undefined) togglePinned(Number(d.pin));
      else if (d.move !== undefined) { App.moving = App.moving === Number(d.move) ? null : Number(d.move); renderShortcuts(); }
      else if (d.shortcutsView !== undefined) changeShortcutsView(d.shortcutsView);
      else if (d.withdraw !== undefined) {
        const e = App.game.journalEntry(d.withdraw);
        if (e && e.interp && !App.busy) runInterp(U.clone(e.interp), { reemplaza: e.id, force: true });
      }
      else if (d.learn !== undefined) changeLearning(d.learn, d.value === "1");
      else if (d.editNote !== undefined) openNoteEditor(d.editNote, "editar");
      else if (d.noteAbout !== undefined) openNoteEditor(d.noteAbout, "agregar");
      else if (d.interpret !== undefined) openNoteEditor(d.interpret, "interpretar");
      else if (d.ai !== undefined) aiAction(d.ai, d.id);
      else if (d.notes !== undefined) notesAction(d.notes);
      else if (d.deleteMeaning !== undefined) {
        if (confirm(T("app.delete_this_interpretation_the_roll"))) { App.game.deleteMeaning(d.deleteMeaning); repaintJournalStill(); }
      }
      else if (d.reopenScene !== undefined) { App.game.reopenScene(Number(d.reopenScene)); renderJournal(); }
      else if (d.entryButton !== undefined) {
        const e = App.game.journalEntry(d.entryButton);
        const g = e && e.botones ? e.botones[Number(d.g)] : null;
        const bt = g && g.botones ? g.botones[Number(d.b)] : null;
        if (bt) {
          // With today's name of each named item (in case it was renamed after the button was left).
          const params = Object.assign({}, bt.parametros);
          for (const [k, r] of Object.entries(bt.refs || {})) {
            const el = App.game.list(r.lista).find((x) => x.id === r.id);
            if (el) params[k] = App.game.uniqueName(r.lista, el);
          }
          // What was written in the group's box (`con_texto`), if any: it goes above the result, as what the player does.
          const key = d.entryButton + ":" + d.g;
          const field = g.con_texto ? b.closest(".result-buttons").querySelector("[data-text-buttons]") : null;
          const playerText = ((field ? field.value : (App.buttonTexts || {})[key]) || "").trim();
          if (App.buttonTexts) delete App.buttonTexts[key];
          launchAction(Object.assign({}, bt, { parametros: params, texto_jugador: playerText || undefined }));
        }
      }
      else if (d.hints !== undefined) toggleHints(d.hints);
      else if (d.fold !== undefined) toggleCollapsed(d.fold, Number(d.g));
      else if (d.hintsCopy !== undefined) {
        copyText(hintsText(d.hintsCopy), (ok) => { b.textContent = ok ? T("app.copied") : T("app.could_not_copy"); setTimeout(() => { b.textContent = T("app.copy_as_text"); }, 1800); });
      }
      else if (d.hintsMore !== undefined) hintsRollMore(Number(d.hintsMore), d.entry);
      else if (d.cancelNote !== undefined) cancelNote();
      else if (d.roll !== undefined) rollPending(d.roll, false);
      else if (d.drop !== undefined) releaseHeld(d.drop);
      else if (d.reroll !== undefined) {
        // Another roll on the same table, below; the earlier one stays in the journal.
        // Requested by the player (2026-12-16): if the roll drew on the plan of a dungeon (a room, a corridor…), another one is not
        // rolled from the new part (that was opening the next door): what it drew is removed and it is rolled again from the same place;
        // the earlier one is left crossed out, as when the tag is corrected.
        const e = App.game.journalEntry(d.reroll);
        if (e && e.interp && !App.busy) {
          const it = U.clone(e.interp);
          it.contexto = null; // the note before it is already in the journal: do not repeat it
          const inPlan = !!(e.mazmorra && N.dungeon && N.dungeon.undoable(App.game.datos, e.mazmorra));
          // What was written in the text prompts comes back filled in, and what the roll marked to keep is kept.
          runInterp(it, { force: true, libres: e.libres || null, conservados: e.conservados || null, reemplaza: inPlan ? e.id : undefined });
        }
      }
      else if (d.discardSuggestion !== undefined) discardSuggestion(b.closest("form"));
      else if (d.moveSug !== undefined) acceptSuggestion(b.closest("form"), b);
      else if (d.searchMenu !== undefined) toggleMenuSearch();
      else if (d.rollTableMenu !== undefined) {
        const t = App.content.tablas[d.rollTableMenu];
        if (t && !App.busy) {
          if (App.menuSearch) { App.menuSearch.abierto = false; App.menuSearch.q = ""; renderShortcuts(); }
          runSteps(t.id, { texto: "" }, { texto: "$" + t.nombre, interpretacion: T("app.table_3", { name: t.nombre }) });
        }
      }
      else if (d.shortcut !== undefined) {
        closeMenus();
        if (App.menuSearch && App.menuSearch.abierto) { App.menuSearch.abierto = false; App.menuSearch.q = ""; renderShortcuts(); }
        launchShortcut(Number(d.shortcut));
      }
      else if (d.bar !== undefined) moveBar(d.bar, d.id, d.field, Number(d.delta));
      else if (d.value !== undefined) {
        const def = App.content.estado.valores[d.value];
        App.game.setValue(d.value, App.game.value(d.value, def) + Number(d.delta), def);
      }
      else if (d.close !== undefined) {
        const el = App.game.list(d.close).find((x) => x.id === d.id);
        App.game.edit(d.close, d.id, { cerrado: !el.cerrado });
      }
      else if (d.edit !== undefined) editDialog(d.edit, d.id);
      else if (d.delete !== undefined) { if (confirm(askDeleteJournal(d.delete))) { App.game.deleteFromJournal(d.delete); renderJournal(); } }
      else if (d.noScene !== undefined) {
        if (d.noScene === "contexto") openDialog("<h2>" + T("app.new_context_note") + '</h2><form class="no-scene-ctx"><label>' + T("app.title_of_the_context_note") + '<input name="titulo" required autocomplete="off"></label><blockquote>' + esc(App.noScene) + '</blockquote><div class="row"><button class="primary">' + T("app.create") + '</button> <button type="button" data-close-dialog>' + T("app.cancel") + "</button></div></form>", (c) => c.querySelector("input").focus());
        else resolveNoScene(d.noScene);
      }
      else if (d.closeDialog !== undefined) closeDialog();
      else if (d.welcome !== undefined) askExample(N.help.welcome.preguntas[Number(d.welcome)]);
      else if (d.action === "partidas") gamesDialog();
      else if (d.action === "paquetes") packsDialog();
      else if (d.action === "opciones") optionsDialog();
      else if (d.action === "tablas") tablesDialog();
      else if (d.action === "ayuda") helpDialog();
      else if (d.action === "guias") N.help.dialog();
      else if (d.action === "exportar") {
        const n = App.game.datos.nombre.replace(/[^\p{L}\p{N}_-]+/gu, "-");
        download("the-adventure-table-" + n + "-" + new Date().toISOString().slice(0, 10) + ".json", App.game.exportGame());
      }
      else if (d.action === "exportar-aprendizaje") download("the-adventure-table-correcciones-" + (N.language.game === "es" ? "" : N.language.game + "-") + new Date().toISOString().slice(0, 10) + ".json", N.learning.exportGame());
      else if (d.action === "olvidar-todo") { if (confirm(T("app.forget_all_the_learned_corrections"))) { N.learning.deleteAll(); optionsDialog(); } }
      else if (d.forget) { N.learning.remove(d.forget); optionsDialog(); }
      else if (d.action === "importar-partida") chooseFile((t) => importGame(t));
      else if (d.action === "importar-paquete") chooseFile((t) => {
        const p = N.packs.importPack(t);
        if (!App.game.datos.paquetes.includes(p.id)) App.game.datos.paquetes.push(p.id);
        App.game.save();
        rebuild();
        packsDialog();
      });
      else if (d.openGame) { useGame(N.Game.open(d.openGame)); closeDialog(); }
      else if (d.gameBackup) { const t = N.storage.read("narrador.respaldo." + d.gameBackup); if (t) download("narrador-copia-de-antes-" + d.gameBackup + ".json", t); }
      else if (d.deleteGame) {
        if (confirm(T("app.send_this_game_to_the_trash_you"))) { N.Game.remove(d.deleteGame); released(); }
      }
      else if (d.restoreTrash) {
        if (!N.Game.restore(d.restoreTrash)) alert(T("app.could_not_restore_there_is_already_a"));
        released();
      }
      else if (d.deleteTrash) {
        const p = N.Game.listTrash().find((x) => x.id === d.deleteTrash);
        if (p && confirm(T("app.delete_forever_it_cant_be_undone", { name: p.nombre }) + (p.lugar === "carpeta" ? "\n\n" + T("app.its_file_in_the_folders_trash_and") : ""))) deleteFromTrash([p.id]);
      }
      else if (d.emptyTrash !== undefined) {
        const ps = N.Game.listTrash();
        if (ps.length && confirm(T("app.empty_the_trash_will_be_deleted", { x: (ps.length === 1 ? T("app.1_game") : T("app.games_2", { nPs: ps.length })) }))) deleteFromTrash(ps.map((p) => p.id));
      }
      else if (d.gameCopies) autoCopiesDialog(d.gameCopies);
      else if (d.autoCopies) setAutoCopies(d.autoCopies, d.yes === "si");
      else if (d.restoreCopy) restoreAutoCopy(d.file, d.date);
      else if (d.downloadCopy) downloadAutoCopy(d.downloadCopy);
      else if (d.backToGames !== undefined) gamesDialog();
      else if (d.moveGame) moveGame(d.moveGame, d.to);
      else if (d.chooseFolder !== undefined) chooseFolder();
      else if (d.folderPermission !== undefined) grantFolderPermission();
      else if (d.retrySaving !== undefined) N.storage.retry();
      else if (d.forgetFolder !== undefined) N.storage.forgetFolder().then(() => gamesDialog(), (e) => alert(e.message));
      else if (d.deleteBackup !== undefined) {
        if (confirm(T("app.delete_the_copy_from_before_the_change"))) { N.storage.drop("narrador.respaldo." + d.deleteBackup); released(); }
      }
      else if (d.deleteLearning !== undefined) {
        if (confirm(T("app.delete_what_was_learned_from_your"))) { N.storage.drop(d.deleteLearning); released(); }
      }
      else if (d.seeSpace !== undefined) { gamesDialog(); const e = $("#space-used"); if (e) { e.open = true; e.scrollIntoView({ block: "start" }); } }
      else if (d.editPack) openPackEditor(d.editPack);
      else if (d.exportPack) download(d.exportPack + ".js", N.packs.exportGame(d.exportPack), "text/javascript");
      else if (d.restorePack) {
        if (confirm(T("app.discard_your_version_of_and_go_back", { restorePack: d.restorePack }))) {
          N.packs.restore(d.restorePack);
          rebuild();
          packsDialog();
        }
      }
      else if (d.up || d.down) {
        const l = App.game.datos.paquetes, id = d.up || d.down, i = l.indexOf(id), j = d.up ? i + 1 : i - 1; // the saved list goes in the opposite order to what is seen
        if (i >= 0 && j >= 0 && j < l.length) { [l[i], l[j]] = [l[j], l[i]]; App.game.save(); rebuild(); packsDialog(); }
      }
      else if (d.deletePack) {
        if (confirm(T("app.remove_the_pack_from_this_browser", { deletePack: d.deletePack }))) {
          const replaced = (N.packs.available.get(d.deletePack) || { datos: {} }).datos.reemplaza;
          N.packs.deleteImported(d.deletePack);
          // The game must not be left pointing to a pack that is gone: it goes back to the one the copy replaced.
          const l = App.game.datos.paquetes, i = l.indexOf(d.deletePack);
          if (i >= 0) {
            if (replaced && N.packs.available.has(replaced) && !l.includes(replaced)) l[i] = replaced; else l.splice(i, 1);
            App.game.save();
          }
          rebuild();
          packsDialog();
        }
      }
      else if (d.reset !== undefined) { App.game.datos.opciones = {}; App.game.save(); optionsDialog(); }
      else if (d.rollTable) { closeDialog(); runSteps(d.rollTable, { texto: "" }, { texto: "", interpretacion: T("app.table_roll") }); }
      else if (d.map !== undefined) {
        if (d.mapHead) ev.preventDefault();   // in the title of the section: it must not fold it
        const cfgM = mapConfig(d.map);
        if (cfgM.ultimoLote) delete cfgM.ultimoLote.confirmando;   // a confirmation left halfway is not carried over
        mapDialog(d.map);
        N.help.event("mapa-abierto", { lista: d.map });
      }
      else if (d.generateMap !== undefined) generateMapDialog(d.generateMap);
      else if (d.complete !== undefined) {
        const m = b.closest(".dlg-map");
        if (!m || App.busy) return;
        const terr = $("#map-info select[data-map-terrain]"), list = m.dataset.list;
        App.busy = true;
        completeHex(list, d.complete, d.item, terr ? terr.value : d.terrain || null)
          .then((msg) => { App.busy = false; mapDialog(list, d.complete, msg); })
          .catch((e) => { App.busy = false; alert(T("app.could_not_complete_the_hex", { message: e.message })); });
      }
      else if (d.completeAction !== undefined) {
        // «Roll and enter» in a hex not written down: the hex is completed and the pack's action is run on it.
        const m = b.closest(".dlg-map");
        if (!m || App.busy) return;
        const list = m.dataset.list, k = m.dataset.sel, def = App.content.estado.listas[list];
        const a = (def.mapa.al_llegar_acciones || [])[Number(d.completeAction)];
        const terr = $("#map-info select[data-map-terrain]");
        if (!a || !a.procedimiento) return;
        App.busy = true;
        completeHex(list, k, null, terr ? terr.value : d.terrain || null)
          .then((msg) => {
            App.busy = false;
            const cell = mapCells(list).celdas.get(k);
            if (!cell) { mapDialog(list, k, msg); return; }
            App.game.mention(list, App.game.uniqueName(list, cell.items[0]), cell.items[0].id);
            closeDialog();
            runSteps(a.procedimiento, Object.assign({ texto: "" }, a.entrada || {}), { texto: "", interpretacion: a.texto || "" });
          })
          .catch((e) => { App.busy = false; alert(T("app.could_not_complete_the_hex", { message: e.message })); });
      }
      else if (d.zoom !== undefined) { const m = b.closest(".dlg-map"); if (m) changeZoom(m.dataset.list, d.zoom); }
      else if (d.mapPanel !== undefined) toggleMapPanel(d.mapPanel);
      else if (d.goHere !== undefined) { const m = b.closest(".dlg-map"); if (m) centerOnHere(m.dataset.list); }
      else if (d.moveMe !== undefined) {
        const m = b.closest(".dlg-map");
        if (m && !App.busy) {
          const list = m.dataset.list;
          App.busy = true;
          moveTo(list, d.moveMe)
            .then((n) => { App.busy = false; mapDialog(list, d.moveMe, n ? T("app.the_map_grew_new_hex_es_around", { n }) : undefined); N.help.event("ubicacion-cambiada", { lista: list }); })
            .catch((e) => { App.busy = false; alert(T("app.could_not_move", { message: e.message })); });
        }
      }
      else if (d.sheetAction !== undefined) {
        const def = App.content.estado.listas[d.list], el = App.game.list(d.list).find((x) => x.id === d.id);
        const a = def && (def.acciones || [])[Number(d.sheetAction)];
        const box = b.closest(".sheet-actions-box"), note = box && box.querySelector("[data-action-note]");
        if (a && el && !App.busy) { closeDialog(); launchSheetAction(d.list, el, a, note ? note.value : ""); }
      }
      else if (d.dgAction !== undefined) {
        // From the plan of a dungeon: the plan stays open at the side and is repainted; the result appears in the journal (with the small plan).
        const map = N.dungeon.current(App.game.datos), l = map && dungeonPlace(map);
        const a = l && (App.content.estado.listas[l.lista].acciones || [])[Number(d.dgAction)];
        if (a && !App.busy) {
          closeDialog();
          if (l.el) launchSheetAction(l.lista, l.el, a);
          else launchAction(Object.assign({}, a, { parametros: Object.assign({}, a.entrada || {}, a.parametros || {}) }));
        }
      }
      else if (d.enterDg !== undefined) {
        // «Enter the dungeon» (from the hex on the map): the sheet of the dungeon and, on top, its plan.
        const el = App.game.list(d.enterDg).find((x) => x.id === d.id);
        if (el) {
          editDialog(d.enterDg, el.id);
          const m = N.dungeon.ofPlace(App.game.datos, el, true), st = N.dungeon.state(App.game.datos);
          st.actual = m.id; st.visto = el.id;
          // On entering for the first time, the player is left in the first thing seen of the entrance plan (the entrance).
          const root = N.dungeon.root(App.game.datos, m);
          if (!root.aqui) {
            const pri = root.elementos.find((e) => !N.dungeon.isHidden(App.game.datos, root, e, true));
            if (pri) N.dungeon.setHere(App.game.datos, root, pri.id);
          }
          App.game.save();
          dungeonDialog({ sel: null, libre: false }); fitDungeon();
        }
      }
      else if (d.mapAction !== undefined) {
        // An action on arriving (e.g. «Enter the hex»): the map stays open at the side; the result appears in the journal.
        const m = b.closest(".dlg-map"), def = m && App.content.estado.listas[m.dataset.list];
        const a = def && (def.mapa.al_llegar_acciones || [])[Number(d.mapAction)];
        if (a && (a.procedimiento || a.intencion) && !App.busy) {
          // What is in the chosen hex becomes the last one mentioned (it may not be where you are, e.g. «Enter the hex»).
          const cell = mapCells(m.dataset.list).celdas.get(m.dataset.sel);
          // With `intencion` (e.g. «Find a place») it runs like the button of the sheet: the hex is the place and the missing parameters are chosen.
          if (!a.procedimiento && cell) { closeDialog(); launchSheetAction(m.dataset.list, cell.items[0], a); return; }
          if (cell) App.game.mention(m.dataset.list, App.game.uniqueName(m.dataset.list, cell.items[0]), cell.items[0].id);
          const dgHex = cell ? dungeonNameIn(m.dataset.list, cell.items[0]) : "";   // for «Change dungeon»
          closeDialog();
          if (!a.procedimiento) return;
          runSteps(a.procedimiento, Object.assign({ texto: "" }, dgHex ? { mazmorra: dgHex } : {}, a.entrada || {}), { texto: "", interpretacion: a.texto || "" });
        }
      }
      else if (d.undoBatch !== undefined || d.undoNo !== undefined) {
        // First click: it asks for confirmation in the same dialog; «Cancel» removes it.
        const m = b.closest(".dlg-map"), cfg = m && mapConfig(m.dataset.list);
        if (cfg && cfg.ultimoLote) { cfg.ultimoLote.confirmando = d.undoBatch !== undefined; mapDialog(m.dataset.list, m.dataset.sel); }
      }
      else if (d.undoOk !== undefined) {
        const m = b.closest(".dlg-map");
        if (m) {
          const list = m.dataset.list, cfg = mapConfig(list), l = cfg.ultimoLote;
          const n = App.game.removeBatch(list, d.undoOk);
          if (N.dungeon) N.dungeon.removeGenerated(App.game.datos, d.undoOk, (id) => App.game.list(list).some((x) => x.id === id));
          // It goes back to the map size and the generation configuration there were before (or to none). The location (📍)
          // goes back to the default one only if its hex was part of what was undone.
          if (l && l.tamAntes) cfg.tam = l.tamAntes; else delete cfg.tam;
          if (l && l.generacionAntes) cfg.generacion = l.generacionAntes; else delete cfg.generacion;
          delete cfg.ultimoLote;
          if (!cfg.aqui || !mapCells(list).celdas.has(cfg.aqui)) { delete cfg.aqui; delete cfg.aquiId; }
          App.game.change();
          mapDialog(list, null, n ? T("app.hex_es_and_the_generated_map_were", { n }) : T("app.the_generated_map_was_removed"));
        }
      }
      else if (d.removeCtxAdded !== undefined) {
        const f = $("#context-form");
        if (f && confirm(T("app.delete_this_note_it_cant_be_undone"))) {
          App.game.removeContextAnnotation(f.dataset.id, d.removeCtxAdded);
          renderJournal();
          contextDialog({ sel: f.dataset.id });
        }
      }
      else if (d.removeAdded !== undefined) {
        const f = $("#edit-form");
        if (f && confirm(T("app.delete_this_note_it_cant_be_undone"))) {
          App.game.removeAnnotation(f.dataset.list, f.dataset.id, d.removeAdded);
          editDialog(f.dataset.list, f.dataset.id);
        }
      }
      else if (d.removeLog !== undefined) {
        const f = $("#log-form");
        if (f) { App.game.removeLog(f.dataset.list, f.dataset.id, d.removeLog); editDialog(f.dataset.list, f.dataset.id); }
      }
      else if (d.removeItem !== undefined) {
        const f = $("#edit-form");
        // When it is deleted, the sheet goes back on its own to the earlier one (or closes): see refreshSidePanel.
        if (confirm(T("app.delete_for_good_to_take_it_off"))) { delete f.dataset.dirty; App.game.drop(f.dataset.list, f.dataset.id); }
      }
    });

    document.addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.pack) {
        const l = App.game.datos.paquetes;
        if (t.checked && !l.includes(t.dataset.pack)) l.push(t.dataset.pack);
        if (!t.checked) App.game.datos.paquetes = l.filter((x) => x !== t.dataset.pack);
        App.game.save();
        rebuild();
        packsDialog();
      } else if (t.dataset.dgMap !== undefined) {
        N.dungeon.state(App.game.datos).actual = t.value;
        App.game.save();
        dungeonDialog({ sel: null });
      } else if (t.dataset.cnCenter !== undefined) {
        connectionsDialog({ center: readRef(t.value), resultado: null });
      } else if (t.dataset.cnMode !== undefined) {
        connectionsDialog({ modo: t.value });
      } else if (t.dataset.cnDepth !== undefined) {
        connectionsDialog({ depth: Number(t.value) === 2 ? 2 : 1 });
      } else if (t.dataset.cnFilterList !== undefined) {
        connectionsDialog({ listFilter: t.value, resultado: null });
      } else if (t.dataset.cnFilterType !== undefined) {
        connectionsDialog({ typeFilter: t.value, resultado: null });
      } else if (t.dataset.cnStrength !== undefined) {
        changeConnection(t.dataset.to, t.dataset.b, { fuerza: Number(t.value) });
        connectionsDialog({ resultado: null });
      } else if (t.dataset.cnType !== undefined) {
        changeConnection(t.dataset.to, t.dataset.b, { tipo: t.value });
        connectionsDialog({ resultado: null });
      } else if (t.dataset.seeTable !== undefined) {
        tablesDialog(t.value);
      } else if (t.dataset.mapCfg) {
        const m = t.closest(".dlg-map");
        if (m) { mapConfig(m.dataset.list)[t.dataset.mapCfg] = t.type === "checkbox" ? t.checked : t.value; App.game.change(); mapDialog(m.dataset.list, m.dataset.sel); }
      } else if (t.dataset.mapSeen) {
        // Discovering while traveling: changing by hand what is known of a hex.
        const m = t.closest(".dlg-map");
        if (m) {
          const cfg = mapConfig(m.dataset.list);
          cfg.conocidas = cfg.conocidas || {};
          if (t.value) cfg.conocidas[t.dataset.mapSeen] = t.value; else delete cfg.conocidas[t.dataset.mapSeen];
          App.game.change();
          mapDialog(m.dataset.list, m.dataset.sel);
        }
      } else if (t.dataset.mapKnown) {
        // Changing what is known of a hex from the map.
        const m = t.closest(".dlg-map");
        const def = m && App.content.estado.listas[m.dataset.list];
        const el = def && App.game.list(m.dataset.list).find((x) => x.id === t.dataset.mapKnown);
        if (el) {
          App.game.edit(m.dataset.list, el.id, { campos: Object.assign({}, el.campos, { [def.mapa.color_por]: t.value }) });
          mapDialog(m.dataset.list, m.dataset.sel);
        }
      } else if (t.dataset.relList) {
        // Relationship changed from the panel (e.g. that of an NPC with the only PC): it offers the same on the other sheet.
        const list = t.dataset.relList, el = App.game.list(list).find((x) => x.id === t.dataset.id);
        const cd = el && ((App.content.estado.listas[list] || {}).campos || {})[t.dataset.field];
        if (el && cd) {
          const before = Object.assign({}, el.campos || {});
          const rel = Object.assign({}, U.isObject(before[t.dataset.field]) ? before[t.dataset.field] : {});
          if (t.value === String(cd.defecto || "")) delete rel[t.dataset.with]; else rel[t.dataset.with] = t.value;
          const fields = Object.assign({}, el.campos, { [t.dataset.field]: rel });
          App.game.edit(list, el.id, { nombre: el.nombre, campos: fields });
          const recip = possibleReciprocals(list, el.id, before, fields);
          if (recip.length) reciprocalsDialog(list, el.id, recip);
        }
      } else if (t.dataset.listField) {
        // Field edited from the panel (e.g. the type of a place).
        const el = App.game.list(t.dataset.listField).find((x) => x.id === t.dataset.id);
        if (el) {
          const sync = followTerrain(t.dataset.listField, el, el.campos || {}, Object.assign({}, el.campos, { [t.dataset.field]: t.value }), el.nombre);
          App.game.edit(t.dataset.listField, el.id, { nombre: sync.nombre, campos: sync.campos });
        }
      }
    });

    // Ctrl+Enter saves the note being written in the journal; Escape cancels it.
    document.addEventListener("keydown", (ev) => {
      const f = ev.target && ev.target.closest && ev.target.closest(".journal-note-form");
      if (!f) return;
      if (ev.key === "Escape") { ev.preventDefault(); cancelNote(); }
      else if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); saveJournalNote(f); }
    });

    document.addEventListener("submit", (ev) => {
      const f = ev.target;
      if (f.closest("#side-content")) delete f.dataset.dirty;   // what is sent is no longer «unsaved»
      if (f.classList.contains("journal-note-form")) { ev.preventDefault(); saveJournalNote(f); return; }
      if (f.classList.contains("add")) {
        ev.preventDefault();
        const name = f.nombre.value.trim();
        const inSidePanel = !!f.closest("#side"); // the form of the panel and that of its section open at the side (⤢) are the same
        let newItem = null;
        if (name) {
          const before = App.game.last(f.dataset.list);
          newItem = App.game.add(f.dataset.list, { nombre: name, notas: f.notas ? f.notas.value : "", campos: readFields(f, f.dataset.list) });
          linkIfInDungeon(f.dataset.list, newItem, before);   // if you are in a dungeon, it is left in the room where you are
          renderJournal(); // the NPC dropdowns of the tags offer the new one
          onAdd(f.dataset.list, newItem);
        }
        if (f.dataset.close) {
          // «Add to…» leaves the sheet of the new one in its place (so «Back» does not return to the empty form).
          if (newItem) replaceSidePanel(() => editDialog(f.dataset.list, newItem.id)); else f.nombre.focus();
          return;
        }
        const sel = "form.add[data-list='" + f.dataset.list + "'] input";
        const fresh = $(sel, inSidePanel ? $("#side") : $("#panel"));
        if (fresh) fresh.focus();
      } else if (f.classList.contains("no-scene-ctx")) {
        ev.preventDefault();
        resolveNoScene("contexto", f.titulo.value);
      } else if (f.classList.contains("ctx-new")) {
        ev.preventDefault();
        const n = App.game.addContext({ titulo: f.titulo.value, texto: "" });
        contextDialog({ sel: n.id, deleting: null, focusOn: !f.titulo.value.trim() });
        const t = $("#context-form textarea");
        if (t && f.titulo.value.trim()) t.focus();
      } else if (f.id === "context-form") {
        ev.preventDefault();
        const earlier = App.game.contextNotes().find((x) => x.id === f.dataset.id);
        // The note of a scene may not have the Text field: then the text does not change.
        const formText = f.elements.texto ? f.elements.texto.value : earlier ? earlier.texto || "" : "";
        const change = !earlier || earlier.texto !== formText || earlier.titulo !== f.titulo.value.trim();
        // The «In the journal» boxes are all read before saving (saving repaints). An emptied one is not deleted (for that, ×).
        const boxes = (earlier ? earlier.anotaciones || [] : []).map((a) => [a.id, f.elements["actx-" + a.id] ? f.elements["actx-" + a.id].value : ""]);
        let fixed = false;
        for (const [aid, t] of boxes) if (App.game.editContextAnnotation(f.dataset.id, aid, t)) fixed = true;
        // The note of a scene: its premise (saved in the scene) and its «> text» notes (they are journal entries).
        if (f.dataset.scene) {
          const p = App.game, num = Number(f.dataset.scene), s = p.datos.escenas.find((x) => x.numero === num);
          if (s && f.premisa && f.premisa.value.trim() !== (s.expectativa || "")) { s.expectativa = f.premisa.value.trim(); fixed = true; }
          for (const n of p.sceneNotes(num)) if (correctJournalNote(n, f.elements["nesc-" + n.id])) fixed = true;
          // What was added to sheets during the scene: it is corrected on the sheet (it is the same note).
          f.querySelectorAll('textarea[name^="fanot-"]').forEach((c) => {
            if (p.editAnnotation(c.dataset.list, c.dataset.el, c.name.slice(6), c.value)) fixed = true;
          });
          f.querySelectorAll('textarea[name^="freg-"]').forEach((c) => {
            if (p.editLog(c.dataset.list, c.dataset.el, c.name.slice(5), c.value)) fixed = true;
          });
          // A roll of someone else's sheet (e.g. an exchange of a conflict): if it changed, that sheet keeps the
          // corrected text (as when it is corrected on the sheet); the journal does not change.
          f.querySelectorAll('textarea[name^="ecopia-"]').forEach((c) => {
            const t = c.value.trim();
            if (t && t !== c.defaultValue.trim()) p.annotateIn(c.dataset.list, c.dataset.el, { texto: t, diario: c.name.slice(7), escena: num, de: "tirada" });
          });
        }
        const note = App.game.editContext(f.dataset.id, { titulo: f.titulo.value, texto: formText, siempre: f.elements.siempre ? f.elements.siempre.checked : undefined });
        if (fixed) renderJournal(); // the journal shows the corrected text of each box
        // What is saved in Context is also left in the log (with its own format).
        if (note && change && note.texto.trim()) App.game.annotate({ tipo: "contexto", titulo: noteName(note), texto: note.texto, notaId: note.id });
        renderJournal();
        contextDialog({ sel: f.dataset.id, msg: T("app.saved_2") });
      } else if (f.id === "connection-form") {
        ev.preventDefault();
        const con = readRef(f.con.value);
        if (!con || !App.cx || !App.cx.center) return;
        CX.save(App.game, { a: App.cx.center, b: con, fuerza: Number(f.fuerza.value), tipo: f.tipo.value });
        connectionsDialog({ resultado: null, msg: T("app.connected_with", { refName: refName(con) }) });
      } else if (f.id === "ctx-ask-form") {
        ev.preventDefault();
        if (App.askCtx) App.askCtx.end({ titulo: f.titulo.value, texto: f.texto.value });
        closeDialog();
      } else if (f.classList.contains("suggestion")) {
        ev.preventDefault();
        acceptSuggestion(f, ev.submitter);
      } else if (f.id === "new-form") {
        ev.preventDefault();
        const name = f.nombre.value.trim(), place = f.elements.lugar ? f.elements.lugar.value : "chrome";
        newGameIn(name, place).then((p) => { useGame(p); closeDialog(); N.help.event("partida-nueva"); });
      } else if (f.id === "rename-form") {
        ev.preventDefault();
        App.game.datos.nombre = f.nombre.value.trim() || App.game.datos.nombre;
        App.game.save();
        renderAll();
        gamesDialog();
      } else if (f.id === "new-pack-form") {
        ev.preventDefault();
        const newId = f.elements.idpaquete.value.trim(), name = f.elements.nombre.value.trim(), from = f.elements.desde.value;
        try {
          if (from) N.packs.duplicate(from, newId, name || undefined); else N.packs.createNew(newId, name || undefined);
        } catch (e) { alert(e.message); return; }
        // The copy takes the place of the original in this game; a new one is added at the end.
        const l = App.game.datos.paquetes, i = from ? l.indexOf(from) : -1;
        if (i >= 0) l[i] = newId; else l.push(newId);
        App.game.save();
        rebuild();
        packsDialog();
        openPackEditor(newId);
      } else if (f.id === "options-form") {
        ev.preventDefault();
        for (const o of Object.values(App.content.opciones)) {
          if (o.tipo === "pesos") {
            const weights = {};
            for (const e of weightEntries(o)) {
              const c = f.elements[o.id + "." + e.id];
              if (c) weights[e.id] = Math.max(0, Number(c.value) || 0);
            }
            App.game.datos.opciones[o.id] = weights;
            continue;
          }
          const field = f.elements[o.id];
          if (!field) continue;
          App.game.datos.opciones[o.id] = o.tipo === "si_no" ? field.checked : o.tipo === "numero" ? Number(field.value) : field.value;
        }
        App.game.save();
        closeDialog();
      } else if (f.id === "map-generate-form") {
        ev.preventDefault();
        const num = (n) => Math.floor(Number(f.elements[n].value));
        const o = {
          cols: Math.min(60, Math.max(1, num("cols"))), filas: Math.min(60, Math.max(1, num("filas"))),
          c0: 0, f0: 0,
          nivel: f.elements.nivel.value, regiones: f.elements.regiones.value, frecuencia: Number(f.elements.frecuencia.value),
          estado: f.elements.estado ? f.elements.estado.value : "",
          mar: f.elements.mar ? f.elements.mar.value : "no", tamMar: f.elements.tamMar ? Number(f.elements.tamMar.value) : 0.2,
          rios: f.elements.rios ? Number(f.elements.rios.value) : 0,
          terrenos: Array.from(f.querySelectorAll('input[name="terreno"]:checked')).map((x) => x.value),
          mazmorras: f.elements.mazmorras ? Number(f.elements.mazmorras.value) : 0,
        };
        if (f.elements.asentamientos) o.asentamientos = Number(f.elements.asentamientos.value);
        // The corner comes from the chosen center (by default 0000), without going past −99 / 99.
        const cornerAt = (center, n) => Math.min(99 - n + 1, Math.max(-99, (Math.floor(Number(center)) || 0) - Math.floor(n / 2)));
        o.c0 = cornerAt(f.elements.cc.value, o.cols); o.f0 = cornerAt(f.elements.fc.value, o.filas);
        if (!o.nivel) { alert(T("app.choose_how_much_of_each_hex_is")); return; }
        if (!o.terrenos.length && o.nivel !== "nada") { alert(T("app.choose_at_least_one_terrain")); return; }
        const list = f.dataset.list;
        generateMap(list, o).then((r) => {
          mapDialog(list, null, o.nivel === "nada" ? T("app.map_ready_with_nothing_written_down", { cols: o.cols, rows: o.filas }) :
            T("app.hex_es_written_down_to_undo_it", { created: r.createdOnes, x: (o.nivel === "terreno" ? "" : " " + T("app.with_something_notable", { notable: r.notables })), x2: (r.mar ? T("app.of_sea", { sea: r.mar }) : ""), x3: (r.rios ? T("app.river_s", { rivers: r.rios }) : ""), x4: (r.mazmorras ? T("app.dungeon_s", { dungeons: r.mazmorras }) : ""), x5: (r.kept ? T("app.were_already_written_down_and_were_not", { kept: r.kept }) : "") }));
          N.help.event("mapa-generado", { lista: list });
        }).catch((e) => alert(T("app.could_not_generate_the_map", { message: e.message })));
      } else if (f.id === "map-new-form") {
        ev.preventDefault();
        const list = f.dataset.list, name = f.nombre.value.trim();
        if (name) {
          App.game.add(list, { nombre: name, campos: { [App.content.estado.listas[list].mapa.campo]: f.dataset.code } });
          const code = readCode(f.dataset.code);
          mapDialog(list, code.col + "," + code.row);
        }
      } else if (f.id === "log-form") {
        ev.preventDefault();
        App.game.addLog(f.dataset.list, f.dataset.id, { texto: f.texto.value, origen: f.origen ? f.origen.value : "" });
        editDialog(f.dataset.list, f.dataset.id);
        const newField = $("#log-form input");
        if (newField) newField.focus();
      } else if (f.id === "edit-form") {
        ev.preventDefault();
        const el = App.game.list(f.dataset.list).find((x) => x.id === f.dataset.id);
        const before = el ? el.campos || {} : {};
        const sync = followTerrain(f.dataset.list, el, before, Object.assign({}, before, readFields(f, f.dataset.list)), f.nombre.value.trim());
        const fields = sync.campos;
        // The sheet stays open: it is repainted on its own with what was saved (and a «Saved ✓»).
        // The «In the journal» boxes: they are all read before saving (saving repaints the sheet). An emptied one is not deleted (for that, ×).
        const annots = (el ? el.anotaciones || [] : []).map((a) => [a.id, f.elements["anot-" + a.id] ? f.elements["anot-" + a.id].value : ""]);
        // The journal messages the corrected notes came from show the note: they are redrawn with the new text.
        const correctedOnes = (el ? el.anotaciones || [] : []).filter((a) => annots.some(([aid, t]) => aid === a.id && t.trim() && t.trim() !== a.texto)).map((a) => a.diario);
        for (const [aid, t] of annots) App.game.editAnnotation(f.dataset.list, f.dataset.id, aid, t);
        correctedOnes.forEach(repaintEntry);
        // The lines of the Log («reg-» boxes, outside the form but associated with it through `form`).
        const regs = (el ? el.registro || [] : []).map((r) => [r, f.elements["reg-" + r.id] ? f.elements["reg-" + r.id].value : ""]);
        for (const [r, t] of regs) if (App.game.editLog(f.dataset.list, f.dataset.id, r.id, t) && r.diario) repaintEntry(r.diario);
        // The journal notes that name it («ndia-» boxes): they are corrected in the journal itself.
        let correctedNotes = false;
        f.querySelectorAll('textarea[name^="ndia-"]').forEach((field) => {
          const n = App.game.datos.diario.find((x) => x.id === field.name.slice(5));
          if (n && correctJournalNote(n, field)) correctedNotes = true;
        });
        if (correctedNotes) renderJournal();
        // The rolls and other messages that name it («copia-» boxes): if the text was changed, the sheet keeps
        // a corrected copy, linked to the message (the journal does not change; × goes back to the original).
        f.querySelectorAll('textarea[name^="copia-"]').forEach((c) => {
          const t = c.value.trim();
          if (!t || t === c.defaultValue.trim()) return;
          const scene = c.dataset.scene ? Number(c.dataset.scene) : null;
          App.game.annotateIn(f.dataset.list, f.dataset.id, { texto: t, diario: c.name.slice(6), escena: scene, de: c.dataset.from });
        });
        // What was added to someone else's sheet and names it («fanot-» and «freg-» boxes): it is corrected on that sheet.
        f.querySelectorAll('textarea[name^="fanot-"]').forEach((c) => {
          const other = App.game.list(c.dataset.list).find((x) => x.id === c.dataset.el);
          const a = other && (other.anotaciones || []).find((x) => x.id === c.name.slice(6));
          if (App.game.editAnnotation(c.dataset.list, c.dataset.el, c.name.slice(6), c.value) && a && a.diario) repaintEntry(a.diario);
        });
        f.querySelectorAll('textarea[name^="freg-"]').forEach((c) => {
          const other = App.game.list(c.dataset.list).find((x) => x.id === c.dataset.el);
          const r = other && (other.registro || []).find((x) => x.id === c.name.slice(5));
          if (App.game.editLog(c.dataset.list, c.dataset.el, c.name.slice(5), c.value) && r && r.diario) repaintEntry(r.diario);
        });
        App.side.sheetMsg = f.dataset.list + ":" + f.dataset.id;
        App.game.edit(f.dataset.list, f.dataset.id, { nombre: sync.nombre, notas: f.notas.value.trim(), campos: fields });
        if (App.side.sheetMsg) editDialog(f.dataset.list, f.dataset.id);
        const recip = possibleReciprocals(f.dataset.list, f.dataset.id, before, fields);
        if (recip.length) reciprocalsDialog(f.dataset.list, f.dataset.id, recip);
      } else if (f.id === "reciprocal-form") {
        ev.preventDefault();
        const origin = { lista: f.dataset.list, id: f.dataset.id };
        f.querySelectorAll('input[name="recip"]:checked').forEach((c) => {
          const [lt, idt, field, action, oid, value] = JSON.parse(c.value);
          const t = App.game.list(lt).find((x) => x.id === idt);
          if (!t) return;
          const cs = Object.assign({}, t.campos || {});
          if (action === "fijar") {
            const cd = ((App.content.estado.listas[lt] || {}).campos || {})[field] || {};
            const rel = Object.assign({}, U.isObject(cs[field]) ? cs[field] : {});
            if (String(value) === String(cd.defecto || "")) delete rel[oid || origin.id]; else rel[oid || origin.id] = String(value);
            cs[field] = rel;
            App.game.edit(lt, idt, { nombre: t.nombre, notas: t.notas, campos: cs });
            return;
          }
          let current = Array.isArray(cs[field]) ? cs[field].slice() : [];
          if (action === "quitar") current = current.filter((x) => x !== (oid || origin.id));
          else if (current.indexOf(oid || origin.id) < 0) current.push(oid || origin.id);
          cs[field] = current;
          App.game.edit(lt, idt, { nombre: t.nombre, notas: t.notas, campos: cs });
        });
        closeDialog();
      }
    });

    $("#file").addEventListener("change", async (ev) => {
      const file = ev.target.files[0];
      if (!file || !onFileChosen) return;
      try { onFileChosen(await file.text()); }
      catch (e) { alert(T("app.could_not_import", { message: e.message })); }
    });

    N.help.start();   // at the end: its clicks are processed after those of the app
    entry.focus();
  }

  // What the help (js/help.js) needs from the app.
  App.openDialog = openDialog;
  App.closeDialog = closeDialog;
  App.savePreferences = savePreferences;
  // Opens a view by name: mapa:<list>, generar-mapa:<list>, tablas, paquetes, opciones, ayuda, guias, partidas, mazmorra, conexiones or cerrar.
  App.openView = function (what) {
    const [type, ...r] = String(what).split(":");
    const id = r.join(":");
    switch (type) {
      case "mapa": mapDialog(id); break;
      case "generar-mapa": generateMapDialog(id); break;
      case "tablas": tablesDialog(); break;
      case "paquetes": packsDialog(); break;
      case "opciones": optionsDialog(); break;
      case "ayuda": helpDialog(); break;
      case "guias": N.help.dialog(); break;
      case "partidas": gamesDialog(); break;
      case "mazmorra": dungeonDialog({}); break;
      case "conexiones": connectionsDialog({}); break;
      case "cerrar": {
        // Closes the open window and, if a map or a plan was left next to the journal (a tutorial opens them), goes back to what was there before.
        closeDialog();
        const v = sidePanelView();
        if (v && /^(mapa|mazmorra):/.test(v.clave)) { if (App.side.stack.length > 1) sidePanelBack(true); else { showSidePanel(false); App.side.stack.length = 0; } }
        break;
      }
      default: break;
    }
  };
  App.sidePanelOpen = () => !!sidePanelView();

  // For the «[[tirar:procedimiento|Text]]» buttons of the guides and notes (js/help.js).
  App.launchProcedure = (procedure, text) => launchAction({ texto: text || procedure, procedimiento: procedure });
  N.app = App;
  document.addEventListener("DOMContentLoaded", start);
})(Narrador);
