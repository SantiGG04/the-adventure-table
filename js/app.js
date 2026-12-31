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
    menuAbierto: null,  // key of the open shortcuts menu (f:<pack> or g:<group>)
    moviendo: null,     // index of the shortcut whose group is being changed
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
    if (field.name === "iaActiva" && !field.checked) aiQuery.discard();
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
    clearTimeout(notice.espera);
    notice.espera = setTimeout(() => { notice.textContent = ""; }, 2000);
  }

  function connectPreferences() {
    const fieldOf = (ev) => (ev.target.matches && ev.target.matches("#preferences-form input") ? ev.target : null);
    // Checkboxes, when they are tapped. The others, on leaving them: their «change» also fires with each tap on the little arrows of a number.
    document.addEventListener("change", (ev) => { const c = fieldOf(ev); if (c && c.type === "checkbox") savePreferenceField(c); });
    document.addEventListener("change", (ev) => { if (ev.target.id === "choose-language") chooseLanguage(ev.target.value); });
    document.addEventListener("focusout", (ev) => { const c = fieldOf(ev); if (c && c.type !== "checkbox") savePreferenceField(c); });
    // Closing the window is also leaving the field. What could not be saved is reported here, because the reason is no longer seen.
    $("#dialog").addEventListener("close", () => {
      const fail = Array.from(document.querySelectorAll("#preferences-form input")).map((c) => [c, savePreferenceField(c)]).filter(([, error]) => error);
      if (fail.length) alert(fail.map(([c, error]) => T("app.was_not_saved", { closest: c.closest(".option").querySelector("label").textContent, error })).join("\n\n") + "\n\n" + T("app.the_previous_value_stays"));
    });
  }

  // ---------- Startup ----------

  async function start() {
    document.documentElement.lang = N.language.actual;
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
    aiQuery.discard();
    p.onChange = () => { try { syncPlans(); } catch (e) { console.error(e); } renderPanel(); refreshSidePanel(); refreshAiSend(); };
    p.onSave = () => saveNotice();
    saveNotice();
    // What was open next to the journal belonged to the earlier game.
    if (App.side) { App.side.pila.length = 0; if ($("#side")) showSidePanel(false); }
    p.save();
    rebuild();
    App.autoCopy = { id: p.datos.id, desde: Date.now(), actualizada: p.datos.actualizada };
    setTimeout(() => { if (App.game === p) askLanguages(p); }, 60);   // after the notices of `rebuild`, and with the Games window already closed
  }

  // A game with packs in two languages: which one to go on with (see `languagesToChoose` in js/game.js). It cannot be closed without
  // answering, so it is asked only once: going on with both is one more answer.
  function askLanguages(p) {
    const languages = p.languagesToChoose(), d = $("#dialog");
    if (!languages.length) return;
    const name = (id) => new Intl.DisplayNames([N.language.actual], { type: "language" }).of(id);   // «inglés», said in the interface language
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
  //  - `tipo: "lista"` + `lista`: an item of another list is chosen (or of the same one: «inside of»). Its id is saved.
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
    return '<details class="what-it-does"' + (App.queHaceAbierto ? " open" : "") + "><summary>" + T("app.what_each_one_does") + "</summary><ul>" +
      vals.map((v) => "<li><b>" + esc(v.texto || v.id) + ":</b> " + esc(v.descripcion) + "</li>").join("") + "</ul></details>";
  }

  // Name with what the pack asks to show before it (fields with `antes_del_nombre`, e.g. the code «1307 · Greenhaven»).
  function visibleName(list, it) {
    const def = App.content.estado.listas[list];
    const before = Object.entries((def && def.campos) || {}).filter(([, d]) => d.antes_del_nombre).map(([k]) => String((it.campos || {})[k] || "").trim()).filter(Boolean);
    return (before.length ? before.join(" ") + " · " : "") + it.nombre;
  }

  // Field of the list that points to the same list (e.g. «inside of»): it builds the tree.
  function parentField(list) {
    const e = selectableFields(list).find(([, d]) => d.tipo === "lista" && d.lista === list);
    return e ? e[0] : null;
  }

  // The item and everything inside it (so as not to offer them as its own «inside of»).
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
  // "agregar", "editar" or "interpretar"). Ctrl+Enter saves, Esc cancels.
  function renderNoteForm(e, mode) {
    const newOne = mode === "agregar", interprets = mode === "interpretar";
    return '<form class="journal-note-form" data-entry="' + esc(e.id) + '" data-mode="' + mode + '">' +
      '<textarea name="texto" rows="2" placeholder="' + (interprets ? T("app.what_does_it_mean_in_your_story") : newOne ? T("app.note_about_this") : T("app.note")) + '" aria-label="' + (interprets ? T("app.interpretation") : T("app.text_of_the_note")) + '">' +
      esc(newOne ? "" : interprets ? e.significado || "" : e.texto) + "</textarea>" +
      '<button class="primary">' + (newOne ? T("app.add_note") : T("app.save")) + '</button><button type="button" data-cancel-note>' + T("app.cancel") + "</button>" + (interprets ? renderAi(e.id) + renderAiSend(e.id) : "") + "</form>";
  }

  // ---- Interpret with AI (optional; see js/query.js) ----
  // Only if js/interpretation.js is there and the player turned it on in Options.
  const aiOptions = () => Object.assign({}, N.query.DEFAULTS, App.prefs.ia);
  const aiOn = () => N.query.hasAny() && !!aiOptions().activa;
  const aiQuery = N.query.create((id) => {
    // Only this part of the box is changed: what the player is writing next to it is not touched.
    const node = document.querySelector('.journal-note-form [data-ai-of="' + CSS.escape(id) + '"]');
    if (!node) return;
    const focused = node.contains(document.activeElement);
    node.outerHTML = renderAi(id);
    if (!focused) return;
    // If the player is still here, the wait or the proposal should stay in view.
    const fresh = document.querySelector('[data-ai-of="' + CSS.escape(id) + '"]'), button = fresh && fresh.querySelector("button");
    if (button) button.focus({ preventScroll: true });
    if (fresh) fresh.scrollIntoView({ block: "nearest" });
  });

  // The AI part in the «Interpretation» box: the button, the wait, the proposal or the error.
  function renderAi(id) {
    if (!aiOn()) return "";
    const s = aiQuery.of(id);
    const button = (op, text, title) => '<button type="button" data-ai="' + op + '" data-id="' + esc(id) + '" title="' + esc(title) + '">' + text + "</button>";
    const ask = button("pedir", T("app.interpret_with_ai"), T("app.ask_the_ai_for_an_idea_nothing"));
    let h = "";
    if (s.waiting) h = '<p class="ai-waiting">' + T("app.waiting_for_the_ai") + " " + button("cancelar", T("app.cancel_the_request"), T("app.stop_waiting_for_the_answer")) + "</p>";
    else {
      if (s.error) h += '<p class="ai-error" role="alert">' + esc(s.error) + "</p>";
      if (s.propuesta) {
        h += '<div class="ai-proposal"><small>' + T("app.proposal_from_the_ai_not_saved") + '</small><div class="note-text">' + highlightMentions(s.propuesta) + "</div>" +
          button("usar", T("app.use"), T("app.save_it_as_your_interpretation_you_can")) + button("pedir", T("app.another"), T("app.ask_for_another_proposal")) + button("descartar", T("app.discard"), T("app.remove_it_without_saving_anything")) + "</div>";
      } else h += ask;
    }
    return '<div class="ai' + (s.waiting || s.error || s.propuesta ? " ai-wide" : "") + '" data-ai-of="' + esc(id) + '" aria-live="polite">' + h + "</div>";
  }

  // What is sent to the AI for that entry: the same for the request and for «See what is sent».
  const aiData = (e) => N.query.data(App.game, App.content, e, App.prefs.pistas);

  // «See what is sent», folded: it is built only when opened and it is updated with each change of the game.
  function renderAiSend(id) {
    if (!aiOn()) return "";
    const isOpen = App.envioIA === id;
    return '<details class="ai-request" data-ai-request="' + esc(id) + '"' + (isOpen ? " open" : "") + "><summary>" + T("app.see_what_is_sent") + "</summary><div>" + (isOpen ? aiSendHtml(id) : "") + "</div></details>";
  }
  function aiSendHtml(id) {
    const e = App.game.journalEntry(id);
    if (!e) return "";
    const d = aiData(e);
    const value = (v) => (v === undefined ? "<i>" + T("app.not_sent") + "</i>" : !v.length ? "<i>" + T("app.empty") + "</i>" : Array.isArray(v) ? "<ul>" + v.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : esc(v));
    return "<dl>" + [[T("app.type_2"), d.tipo], [T("app.game_language"), d.idioma], [T("app.context"), d.contexto], [T("app.facts"), d.hechos], [T("app.question"), d.pregunta], [T("app.words"), d.palabras]]
      .map(([name, v]) => "<dt>" + name + "</dt><dd>" + value(v) + "</dd>").join("") + "</dl>";
  }
  function refreshAiSend() {
    const node = document.querySelector(".ai-request[open]");
    if (node) node.lastElementChild.innerHTML = aiSendHtml(node.dataset.aiRequest);
  }
  document.addEventListener("toggle", (ev) => {
    const t = ev.target;
    if (!t.classList || !t.classList.contains("ai-request") || !t.isConnected) return;
    App.envioIA = t.open ? t.dataset.aiRequest : null;
    if (t.open) refreshAiSend();
  }, true);

  function aiAction(op, id) {
    if (op === "cancelar") aiQuery.cancel();
    else if (op === "descartar") aiQuery.discard();
    else if (op === "pedir") {
      const e = App.game.journalEntry(id);
      if (!e) return;
      refreshAiSend();
      aiQuery.ask(id, aiData(e), aiOptions());
    } else if (op === "usar") {
      const field = document.querySelector('.journal-note-form[data-entry="' + CSS.escape(id) + '"] textarea');
      if (field && field.value.trim() && !confirm(T("app.replace_what_is_written_in_the_box"))) return;
      App.game.saveMeaning(id, aiQuery.takeToken(id));
      openNoteEditor(null);
    }
  }

  // What the player wrote with «Interpretation», below the result: with ✓ and a green line at the side (or the box
  // to write it). In a discarded roll it is seen, but not changed.
  function renderMeaning(e) {
    if (!e.descartada && App.editorNota && App.editorNota.id === e.id && App.editorNota.modo === "interpretar") return renderNoteForm(e, "interpretar");
    return meaningHtml(e.significado, e.descartada ? "" : '<div class="meaning-actions"><button type="button" class="hints-button" data-interpret="' + esc(e.id) + '" title="' + T("app.correct_the_interpretation") + '">' + T("app.edit") + "</button>" +
      '<button type="button" class="hints-button" data-delete-meaning="' + esc(e.id) + '" title="' + T("app.delete_the_interpretation_the_roll") + '">' + T("app.delete") + "</button></div>");
  }
  function meaningHtml(text, actions) {
    return text ? '<div class="meaning"><span class="tick" title="' + T("app.your_interpretation") + '" aria-label="' + T("app.interpretation") + '">✓</span><div class="note-text">' + highlightMentions(text) + "</div>" + (actions || "") + "</div>" : "";
  }

  // The «Interpretation» button: only if the roll gives something to interpret (see `isInterpreted` in js/hints.js) and
  // nothing is written yet (afterwards it is changed with «Edit»).
  function interpretButton(e) {
    if (e.significado || (App.editorNota && App.editorNota.id === e.id && App.editorNota.modo === "interpretar") || !N.hints.isInterpreted(App.content, e)) return "";
    return '<button type="button" class="hints-button" data-interpret="' + esc(e.id) + '" title="' + T("app.write_what_this_means_in_your_story") + '">' + T("app.interpretation") + "</button>";
  }

  function renderJournalEntry(e) {
    const remove = '<button class="delete" title="' + T("app.delete_from_the_journal") + '" data-delete="' + esc(e.id) + '">×</button>';
    const ed = App.editorNota && App.editorNota.id === e.id ? App.editorNota.modo : null;
    // Buttons on hover: edit the text (only notes) and add a note to the entry.
    const acc = e.descartada ? "" :
      (e.tipo === "nota" ? '<button class="acc-entry acc-2" title="' + T("app.edit_this_note") + '" data-edit-note="' + esc(e.id) + '">✎</button>' : "") +
      (e.tipo === "jugada" || e.tipo === "nota" || e.tipo === "escena" ? '<button class="acc-entry acc-1" title="' + T("app.add_a_note_about_this") + '" data-note-about="' + esc(e.id) + '">' + T("app.note_2") + "</button>" : "");
    const adding = ed === "agregar" ? renderNoteForm(e, "agregar") : "";
    if (e.tipo === "escena") {
      // The name opens the scene's note in Context (premise and «>» notes).
      const note = App.game.sceneNote(e.escena);
      return '<div class="d-scene">' + remove + acc + (note ? '<button type="button" class="link" data-ctx-open="' + esc(note.id) + '" title="' + T("app.open_the_scene_note_in_context") + '"><strong>' + esc(e.texto) + "</strong></button>" : "<strong>" + esc(e.texto) + "</strong>") +
        (e.expectativa ? '<div class="expectation">' + esc(e.expectativa) + "</div>" : "") + adding + "</div>";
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
    if (e.texto) h += '<div class="player">' + highlightMentions(e.texto) + "</div>";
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
    const key = e.id + ":" + gi, value = (App.textosBotones || {})[key] || "";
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
    const res = { botones: "", cuerpos: "" };
    if (!e.botones || !e.botones.length || e.descartada) return res;
    e.botones.forEach((g, gi) => {
      if (!g.plegado || !visibleGroup(e, g)) return;
      res.botones += '<button type="button" class="hints-button" data-fold="' + esc(e.id) + '" data-g="' + gi + '" aria-expanded="' +  !!g.abierto + '">' +
        (g.abierto ? "▾ " : "▸ ") + esc(g.titulo || T("app.more")) + "</button>";
      if (g.abierto) res.cuerpos += '<div class="hints-body fold-body">' + explanationHtml(g.explicacion) +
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
    return '<div class="hints"><div class="hints-row">' + button + pl.botones + "</div>" + body + pl.cuerpos + "</div>";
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
    App.editorNota = id ? { id, modo: mode } : null;
    App.envioIA = null;
    aiQuery.discard();   // the request to the AI belongs to the box that was open
    repaintJournalStill();
    const t = id && document.querySelector('.journal-note-form[data-entry="' + CSS.escape(id) + '"] textarea');
    if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); t.scrollIntoView({ block: "nearest" }); }
  }

  function saveJournalNote(f) {
    const text = f.texto.value.trim();
    const id = f.dataset.entry;
    if (!text) return;
    App.editorNota = null;
    aiQuery.discard();
    if (f.dataset.mode === "interpretar") {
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
      return '<div class="dg-inline"><div class="dg-picture" data-dg-open="' + esc(id) + '" role="button" tabindex="0" title="' + T("app.open_the_plan") + '">' + dungeonSvg(map, null, { compacto: true, desde: (e.mazmorra.desde || {})[id], grupo: e.mazmorra.grupo }) + "</div>" +
        '<p class="dg-foot">' + T("app.tap_the_picture_to_open_the_map", { name: esc(map.nombre) }) + "</p></div>";
    }
    return '<p class="dg-foot"><button type="button" data-dg="plano" data-id="' + esc(id) + '">' + T("app.see_the_plan_of", { name: esc(map.nombre) }) + "</button></p>";
  }

  // Renders the journal again without jumping to the end (for when a plan changes from its window).
  function repaintJournalStill() {
    const d = $("#journal"), y = d.scrollTop;
    renderJournal();
    d.scrollTop = y;
    App.ubicarUltima = false;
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
    if (App.ultimaVista !== id) { App.ultimaVista = id; usePanel(false); }
    if (u) showLast(d, u); else d.scrollTop = 0;   // the welcome is read from the top
    // As soon as this ends, the text boxes of the other entries take their height (see fitHeight) and shift the
    // last one: on a phone it is measured and placed again.
    App.ubicarUltima = !!u && onPhone();
    if (App.ubicarUltima) queueMicrotask(() => {
      if (App.ubicarUltima && u.isConnected) { measureLast(d); showLast(d, u); }
      App.ubicarUltima = false;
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
    if (App.vigiaUltima) App.vigiaUltima.disconnect();
    App.vigiaUltima = u && window.ResizeObserver ? new ResizeObserver(measureIt) : null;
    if (App.vigiaUltima) App.vigiaUltima.observe(u);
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
      if (!g || initialValue(c) !== g.inicial) return;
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
    App.ubicarUltima = false;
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
    return U.normalizeText(App.busqueda || "").split(/\s+/).map((p) => p.replace(/^[@#!%]+/, "")).filter(Boolean);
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
    const collapsedOne = !op.forzada && (key in collapsedOnes ? collapsedOnes[key] : !!op.plegada);
    // Each section can be opened next to the journal (⤢), more comfortable with long lists.
    (App.sections = App.sections || {})[key] = { titulo: title, content: content };
    const color = App.coloresPanel && App.coloresPanel[key];
    return '<details class="section ' + (op.cls || "") + '" data-section="' + esc(key) + '" data-folded="' +  !!op.plegada + '"' + (color ? ' style="--sec:' + color + '"' : "") + (op.forzada ? ' data-forced="1"' : "") + (collapsedOne ? "" : " open") + ">" +
      "<summary" + titleAttribute(op.titulo) + "><h2>" + title + "</h2>" + (op.resumen ? '<span class="summary">' + op.resumen + "</span>" : "") +
      (op.mapa ? '<button type="button" class="map-head" data-map="' + esc(op.mapa.lista) + '" data-map-head="1" title="' + T("app.see_the_hexes_on_a_map", { text: esc(op.mapa.texto) }) + '" aria-label="' + esc(op.mapa.texto) + '">🗺</button>' : "") +
      (op.tachados ? (() => {
        const t = op.tachados, howMany = t.n === 1 ? T("app.the_crossed_out_one") : T("app.the_crossed_out", { n: t.n });
        const txt = (t.ocultos ? T("app.show") + " " : T("app.hide") + " ") + howMany;
        // An eye (open: they are seen; crossed out: they are hidden), drawn in the color of the text like the + and the ⤢.
        const eye = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + (t.ocultos ? '<line x1="3" y1="3" x2="21" y2="21"/>' : "") + "</svg>";
        return '<button type="button" class="crossed-btn' + (t.ocultos ? " hidden" : "") + '" data-crossed-list="' + esc(t.lista) + '" title="' + esc(txt) + '" aria-label="' + esc(txt) + '" aria-pressed="' + t.ocultos + '">' + eye + "</button>";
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
    if (words.length) App.coincidenciasPanel = (App.coincidenciasPanel || 0) + noteList.length;
    let cont = noteList.length
      ? "<ul>" + noteList.map((n) => '<li><button type="button" class="link" data-ctx-open="' + esc(n.id) + '" title="' + T("app.open_in_context_next_to_the_journal") + '">' + esc(noteName(n)) + "</button>" +
        sceneLabel(n) +
        ((noteExcerpt(n) || premiseOf(n)) && n.titulo ? '<span class="notes">' + esc(noteExcerpt(n) || premiseOf(n)) + "</span>" : "") + "</li>").join("") + "</ul>"
      : '<p class="empty">' + T("app.no_notes_write_down_the_starting") + "</p>";
    if (!words.length) cont += '<form class="ctx-new" autocomplete="off"><div class="row"><input name="titulo" placeholder="' + T("app.new_note_title") + '" aria-label="' + T("app.title_of_the_new_note") + '"><button title="' + T("app.create_the_note_and_open_it_for") + '">+</button></div></form>';
    return panelSection("contexto", T("app.context"), cont, { cls: "context", forzada: !!words.length, titulo: T("app.notes_about_the_game_starting"),
      resumen: words.length ? noteList.length + "/" + all.length : noteList.length ? String(noteList.length) : "" });
  }

  // «Auto tag» in a Context note: names that already exist in the lists and are written without their symbol.
  function contextMarks(note, st) {
    if (!note.texto || (st.ignoradas || {})[note.id] === note.texto) return "";
    const r = N.interpreter.suggestMarks(note.texto, App.content, App.game);
    if (!r) return "";
    return '<div class="suggestion ctx-mark">' + T("app.mark_in_the_text", { marks: esc(r.marcas.map((m) => m.marca + m.nombre).join(", ")) }) + " " +
      '<button type="button" class="primary" data-ctx-mark="' + esc(note.id) + '">' + T("app.mark") + "</button>" +
      '<button type="button" data-ctx-mark-no="' + esc(note.id) + '" title="' + T("app.dont_mark") + '">×</button></div>';
  }

  // Context (next to the journal): the chosen note, for writing. Without an index: the notes are chosen in the
  // Context section of the panel (requested by the player, 2026-12-02); «↑ ↓» move the open note in that list.
  function contextDialog(op) {
    const st = App.ctx = Object.assign({ sel: null, borrando: null, msg: "" }, App.ctx, op || {});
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
        (sceneSel ? ' <small class="muted">' + T("app.the_note_of_a_scene_is_deleted") + "</small>" : st.borrando === sel.id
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
      if (t && st.enfocar) { t.focus(); st.enfocar = false; }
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
      items.push({ cuadro: a, significado: meaning, orden: e ? pos.get(e.id) : Infinity });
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
      if (x.cuadro) return '<li class="with-box">' + journalBox(x.cuadro, "anot-", "data-remove-added", x.cuadro.de ? T("app.text_corrected_on_the_sheet", { of: textOf(x.cuadro.de) }) : T("app.added_to_the_sheet"), annotNotice(x.cuadro), x.significado) + "</li>";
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
      if (x.cuadro) return !x.cuadro.de || mark(x.cuadro.texto) || mark(x.significado);   // a corrected copy of a roll follows the rule of its text
      if (x.otra) return mark(x.otra.a.texto);
      return mark(x.m.tipo === "jugada" ? [x.m.texto, x.m.respuesta, x.m.significado].filter(Boolean).join(" → ") : [x.m.titulo, x.m.texto].filter(Boolean).join(" "));
    };
    const over = items.filter(isOver), naming = items.filter((x) => !isOver(x));
    const VISIBLE = 8;
    const cut = Math.max(0, over.length - VISIBLE);
    const rest = over.slice(0, cut), otherBoxes = rest.filter((x) => x.cuadro).length;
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
      const end = (r) => { if (isDone) return; isDone = true; d.removeEventListener("close", onClose); App.pedirCtx = null; resolve(r); };
      const onClose = () => end(null);
      const help = T("app.this_draft_gathers_what_was_written");
      openDialog('<div class="dlg-ctx-ask"><h2>' + T("app.save_in_context") + '</h2><p class="help">' + help + "</p>" +
        '<form id="ctx-ask-form"><label>' + T("app.title") + '<input name="titulo" value="' + esc(title) + '"></label>' +
        "<label>" + T("app.text") + '<textarea name="texto" rows="12">' + esc(text) + '</textarea></label>' +
        '<div class="row"><button class="primary">' + T("app.save_in_context") + '</button> <button type="button" data-ctx-skip>' + T("app.skip") + "</button></div></form></div>",
      () => { const t = $("#ctx-ask-form textarea"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } });
      d.addEventListener("close", onClose);
      App.pedirCtx = { end: end };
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
    App.coloresPanel = assignPanelColors(c);
    App.sections = {};
    App.coincidenciasPanel = 0;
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
      h += panelSection("valores:" + pid, esc(shortName(pid)), cont, { cls: "values", titulo: d && d.nombre, plegada: defs.every((x) => x.plegado) });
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
        App.coincidenciasPanel += visibleOnes.size;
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
        { cls: "list", forzada: !!visibleOnes, mapa: def.mapa && def.mapa.texto && def.mapa.campo ? { lista: k, texto: def.mapa.texto || T("app.map") } : null, agregar: visibleOnes ? "" : k, titulo: def.descripcion || (def.mencion ? T("app.type_name_in_a_message_to_name", { mention: def.mencion }) : ""),
          resumen: visibleOnes ? inList.length + "/" + items.length : openItems ? String(openItems) : "",
          tachados: nCrossed && !visibleOnes ? { lista: k, n: nCrossed, ocultos: hiddenOnes } : null });
    }
    if (words.length && !App.coincidenciasPanel) h += '<p class="empty">' + T("app.nothing_matches", { search: esc(App.busqueda.trim()) }) + "</p>";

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
    const move = App.moviendo === i;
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
    if (isOpen === undefined) isOpen = App.menuAbierto;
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
        '" autocomplete="off" value="' + esc((App.filtrosMenu || {})[key] || "") + '">';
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
      const bm = App.buscaMenu || {};
      h += '<span class="search-menu"><button type="button" data-search-menu class="lens' + (bm.abierto ? " active" : "") + '" aria-pressed="' +  !!bm.abierto +
        '" title="' + T("app.search_for_a_menu_option_or_a") + '" aria-label="' + T("app.search_for_an_option_or_table") + '">🔍</button>' +
        (bm.abierto ? '<input type="search" data-search-menu-field placeholder="' + T("app.search_option_or_table") + '" aria-label="' + T("app.search_option_or_table_2") + '" autocomplete="off" value="' + esc(bm.q || "") + '">' +
          '<div class="menu-found" data-menu-found' + (bm.q && bm.q.trim() ? "" : " hidden") + ">" + foundInMenuHtml(bm.q || "") + "</div>" : "") + "</span>";
    }
    $("#shortcuts").innerHTML = h;
    for (const c of document.querySelectorAll("#shortcuts [data-menu-filter]")) if (c.value) applyMenuFilter(c);
    if (App.buscaMenu && App.buscaMenu.enfocar) { App.buscaMenu.enfocar = false; const c = $("#shortcuts [data-search-menu-field]"); if (c) c.focus(); }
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
    const filters = App.filtrosMenu || (App.filtrosMenu = {});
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
    const bm = App.buscaMenu || (App.buscaMenu = { abierto: false, q: "" });
    bm.abierto = !bm.abierto;
    if (!bm.abierto) bm.q = "";
    bm.enfocar = bm.abierto;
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
    App.moviendo = null;
    App.menuAbierto = null;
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
    App.moviendo = null;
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
    runInterp(fresh, { forzar: true });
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
    App.textoEnviado = rawText;   // if a question of the roll is canceled, it goes back to the box (see cancelQuestion)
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
    App.textoEnviado = it.textoCompleto || it.texto;
    runInterp(it, { aprendio: didLearn });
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
    App.sinEscena = body;
    openDialog("<h2>" + T("app.there_is_no_open_scene") + "</h2><p>" + T("app.gt_text_is_a_note_of_the") + "</p>" +
      '<blockquote>' + esc(body) + '</blockquote>' +
      '<div class="row"><button class="primary" data-no-scene="escena">' + T("app.start_a_scene") + "</button> " +
      '<button data-no-scene="contexto">' + T("app.turn_it_into_a_new_context_note") + "</button> " +
      '<button data-no-scene="nota">' + T("app.write_it_down_as_a_note") + "</button> " +
      "<button data-close-dialog>" + T("app.cancel") + "</button></div>");
  }

  async function resolveNoScene(mode, title) {
    const body = App.sinEscena;
    if (body == null) return;
    App.sinEscena = null;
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
        const chosen = await askThePlayer({ texto: T("app.which_table_do_i_roll_on"), opciones: [], otra: { ayuda: T("app.choose_the_table"), intencion: intent.id, parametro: k }, directo: true });
        App.busy = false;
        it.parametros[k] = chosen;
      }
    }
    const proc = N.interpreter.procedure(intent, it.parametros);
    if (!proc) {
      App.textoEnviado = null;
      const text = options.reemplaza ? it.texto : it.textoCompleto || it.texto;
      const regs = logSuggestions(text);
      // Without a note mark: it offers to add to the log and, if it does, the phrase stays loose (a statement is not a comment on the earlier roll).
      addNote(text, suggestions.concat(regs, moveSuggestions(text, suggestions)), options.reemplaza, regs.length > 0, options.aprendio, it.desdeAtajo ? null : storable(it));
      return;
    }
    const earlier = intent.recordar && !options.forzar ? App.game.previousQuestion(it.base) : null;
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
      if (App.textoEnviado) App.textoEnviado = it.texto;   // the context part was already written down: if it is canceled, only the question comes back
    }

    const info = { texto: it.texto, interp: storable(it), sugerencias: suggestions, reemplaza: options.reemplaza, libresPrevios: options.libres || null,
      aprendizaje: options.aprendio ? { ejemplo: options.aprendio.ejemplo, anterior: options.aprendio.anterior, activo: true } : null };
    if (earlier) {
      App.textoEnviado = null;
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
    if (av && revealGroup(av.mapa, av.grupo.id, info)) { App.textoEnviado = null; renderInterpretation(); return; }
    App.busy = true;
    let lines, suggestions = (info.sugerencias || []).slice(), error = null, mapChange = null, helpNotices = [], trace = null, buttons = null, keptOnes = null, offers = [];
    // When a roll is replaced, what it drew on the dungeon map is removed before rolling again (so it is not duplicated).
    if (info.reemplaza) App.game.discard(info.reemplaza);
    const mapMark = N.dungeon ? N.dungeon.mark(App.game.datos) : null;
    App.marcaMapa = mapMark;   // what the map draws when it grows in the middle does not belong to this roll (see drawDungeonEntry)
    // If this roll closes the open scene, which one is noted (the journal offers «Reopen scene» in that message).
    const sceneBefore = App.game.currentScene(), wasOpen = !!(sceneBefore && sceneBefore.abierta);
    App.corriendo = info;   // the roll in progress (used by «Other…» of the open question)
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
    App.corriendo = null;
    App.marcaMapa = null;
    App.textoEnviado = null;
    const closesScene = wasOpen && !error && !sceneBefore.abierta ? sceneBefore.numero : undefined;
    // With offered rolls (`ofrecer` step, e.g. «Does anything happen?»), the result is held: first it is chosen and then everything is seen together.
    const held = !error && offers.length ? { ofertas: offers } : undefined;
    if (held) releaseEarlierHeld();
    const reg = register({ retenida: held, tipo: "jugada", cierraEscena: closesScene, texto: info.texto || "", interpretacion: info.interpretacion || "", interp: info.interp || null, lineas: lines, sugerencias: suggestions, movio: didMove.length ? didMove : undefined, aprendizaje: info.aprendizaje || App.aprendioEnPregunta || undefined, mazmorra: mapChange || undefined, libres: info.libres.some(Boolean) ? info.libres.slice() : undefined, rastro: trace && (trace.tiradas.length || trace.elegidos.length) ? trace : undefined, botones: buttons || undefined, conservados: keptOnes || undefined }, info.reemplaza);
    App.aprendioEnPregunta = null;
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
    runInterp(fresh, { reemplaza: id, forzar: true, aprendio: didLearn });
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
    const info = App.corriendo;
    if (!value || !info || !info.interp) return;
    cancelQuestion();
    const old = info.interp;
    const fresh = interpWithIntent(old, value);
    fresh.sugerencias = info.sugerencias || [];
    const didLearn = old.texto ? learnCorrection(old, fresh) : null;
    runInterp(fresh, { forzar: true, aprendio: didLearn });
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
  function askThePlayer({ texto: text, opciones: options, libre: free, omitir: omit, proponer: propose, otra: another, directo: direct }) {
    return new Promise((resolve) => {
      const q = App.question = { resolver: resolve, texto: text, libre: free, omitir: omit, otra: another, proponer: propose, directo: !!(direct && another), aprender: {}, opciones: [] };
      // Free text prompt: on «Roll again», it brings what was written in the same prompt the time before.
      const inProgress = free && App.corriendo && App.corriendo.libres;
      if (inProgress) {
        q.libreN = App.corriendo.libres.length;
        App.corriendo.libres.push("");
        q.valor = (App.corriendo.libresPrevios || [])[q.libreN] || "";
      }
      q.opciones = propose ? suggestedOptions(options, propose) : options;
      for (const o of q.opciones) if (o.aprender) q.aprender[o.id] = o.aprender;
      renderQuestion(q.directo);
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
    const inProgress = q.otra && q.otra.intenciones && App.corriendo && App.corriendo.interp;
    if (otherMode) {
      h += '<span class="tag">' + esc(q.otra.ayuda || T("app.choose_from_the_list_the_table_you")) + '</span>' +
        (inProgress
          ? '<select data-other-intent><option value="">' + T("app.choose_how_to_resolve_it") + "</option>" + intentOptions(null, null, inProgress.intencion) + "</select>"
          : '<select data-other><option value="">' + T("app.choose_a_table") + "</option>" + optionsHtml(paramOptions({ catalogo: true }, ""), "", withoutTable) + "</select>") +
        (q.directo ? "" : '<button type="button" data-back-to-options>' + T("app.back") + "</button>");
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
    App.aprendioEnPregunta = r ? { ejemplo: r.ejemplo, anterior: r.anterior, activo: true } : null;
  }

  // Cancel: the procedure is left unfinished (its promise is not resolved) and nothing is written down.
  // If the roll came from what was written in the box, the text goes back to the box (if the box is empty), to correct it or send it again.
  function cancelQuestion() {
    if (!App.question) return;
    App.question = null;
    App.aprendioEnPregunta = null;
    App.busy = false;
    App.corriendo = null;
    $("#interpretation").hidden = true;
    const entry = $("#entry-text");
    if (App.textoEnviado && !entry.value.trim()) entry.value = App.textoEnviado;
    App.textoEnviado = null;
    entry.focus();
  }

  // fromText: the answer came from the free text field (not from a button).
  function answer(value, fromText) {
    if (!App.question) return;
    const q = App.question;
    const r = q.resolver;
    if (q.libreN !== undefined && App.corriendo && App.corriendo.libres) App.corriendo.libres[q.libreN] = fromText ? value : "";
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

  // Cierra la ventana y pone el texto en el cuadro de entrada (en el cursor); deja marcada la primera palabra a completar.
  function insertarEnEntrada(texto) {
    closeDialog();
    const e = $("#entry-text");
    const ini = e.selectionStart == null ? e.value.length : e.selectionStart, fin = e.selectionEnd == null ? ini : e.selectionEnd;
    const sep = ini > 0 && !/\s/.test(e.value[ini - 1]) ? " " : "";
    e.value = e.value.slice(0, ini) + sep + texto + e.value.slice(fin);
    const m = new RegExp(T("app.name_title_text_question")).exec(texto);
    const base = ini + sep.length;
    e.focus();
    if (m) e.setSelectionRange(base + m.index, base + m.index + m[0].length);
    else e.setSelectionRange(base + texto.length, base + texto.length);
    e.dispatchEvent(new Event("input", { bubbles: true }));
  }

  // ---------- Ficha al lado del registro ----------
  // Las fichas (y Contexto, el Mapa de relaciones y las secciones ⤢) se abren al lado del registro, no en una ventana:
  // quedan abiertas hasta que el jugador las cierra con ×. «← Atrás» vuelve a la vista anterior.
  // Cada vista de la pila: { clave, titulo, reabrir }. `reabrir()` la vuelve a pintar (devuelve false si ya no existe).
  App.side = { pila: [], refrescando: false };

  function lateralAbierto() { return !$("#side").hidden; }
  function vistaLateral() { const p = App.side.pila; return lateralAbierto() ? p[p.length - 1] || null : null; }

  // Formularios con cambios sin guardar: si se cambia de vista, se pregunta antes de perderlos.
  function lateralSucio() {
    return !!$("#side-content").querySelector("form[data-dirty]:is(#edit-form, #context-form, .add-sheet)");
  }
  function puedeDejarLateral() {
    return !lateralSucio() || confirm(T("app.the_sheet_has_unsaved_changes_leave_it"));
  }

  function openSidePanel(clave, titulo, html, reabrir, alPintar) {
    const pila = App.side.pila, top = vistaLateral();
    const misma = !!top && top.clave === clave;
    if (!misma && !App.side.refrescando && top && !puedeDejarLateral()) return;
    if (!lateralAbierto()) pila.length = 0;   // al reabrir después de cerrar, el historial empieza de nuevo
    const c = $("#side-content");
    const arriba = misma ? c.scrollTop : App.side.refrescando && top ? top.scroll || 0 : 0;
    if (top && !misma && !App.side.refrescando) top.scroll = c.scrollTop;   // para volver atrás al mismo lugar
    // Al repintar (o volver atrás), la vista reemplaza a la de arriba aunque haya cambiado (ej. la nota elegida ya no se ve).
    if (misma || (App.side.refrescando && top)) Object.assign(top, { clave, titulo, reabrir });
    else { pila.push({ clave, titulo, reabrir }); if (pila.length > 60) pila.shift(); }
    // Una ventana abierta (ej. el mapa, desde donde se pidió la ficha) se cierra, como antes al reemplazarla por la ficha.
    if (!App.side.refrescando) closeDialog();
    // Si se repinta la misma vista, lo escrito y no guardado se conserva (y el foco, si estaba en un campo).
    const foco = misma && document.activeElement && c.contains(document.activeElement) && document.activeElement.form ? document.activeElement : null;
    const focoClave = foco && foco.name ? [claveForm(foco.form, c), foco.name] : null;
    const guardados = misma ? Array.from(c.querySelectorAll("form[data-dirty]")).map((f) => ({ clave: claveForm(f, c), valores: valoresForm(f) })) : [];
    // Lo plegable con nombre propio (ej. «Lo nombran» de la ficha) sigue abierto si lo estaba.
    const abiertas = misma ? Array.from(c.querySelectorAll("details[class][open]")).map((x) => x.className) : [];
    c.innerHTML = html;
    for (const k of abiertas) { const x = Array.from(c.querySelectorAll("details[class]")).find((y) => y.className === k); if (x) x.open = true; }
    for (const g of guardados) {
      const f = Array.from(c.querySelectorAll("form")).find((x) => claveForm(x, c) === g.clave);
      if (f) { ponerValoresForm(f, g.valores); f.dataset.dirty = "1"; applyShow(f); }
    }
    c.scrollTop = arriba;
    showSidePanel(true);
    const atras = $("[data-side-back]"), prev = pila[pila.length - 2];
    atras.disabled = !prev;
    atras.title = prev ? T("app.back_to", { title: prev.titulo }) : T("app.there_is_no_previous_sheet");
    $("#side-extra").innerHTML = "";   // botones propios de una vista (ej. el mapa): los vuelve a poner `alPintar`
    if (alPintar) alPintar(c);
    if (focoClave && !c.contains(document.activeElement)) {
      const f = Array.from(c.querySelectorAll("form")).find((x) => claveForm(x, c) === focoClave[0]);
      const campo = f && f.elements[focoClave[1]];
      if (campo && campo.focus) campo.focus();
    }
  }

  function showSidePanel(si) {
    $("#side").hidden = !si;
    $("#divider").hidden = !si;
    $(".main").classList.toggle("with-side", si);
    const ancho = Number(App.prefs && App.prefs.anchoLateral);
    if (ancho) $(".main").style.setProperty("--side-width", ancho + "px");
  }

  function ponerAnchoPanel() {
    const ancho = Number(App.prefs && App.prefs.anchoPanel);
    if (ancho) $(".main").style.setProperty("--panel-width", ancho + "px");
  }

  function cerrarLateral() {
    if (!lateralAbierto() || !puedeDejarLateral()) return;
    showSidePanel(false);
    App.side.pila.length = 0;
    $("#side-content").innerHTML = "";
    $("#side-extra").innerHTML = "";
  }

  // Vuelve a la vista anterior; las que ya no existen (ej. un elemento borrado) se saltean.
  function atrasLateral(sinPreguntar) {
    const p = App.side.pila;
    if (p.length < 2 || (!sinPreguntar && !puedeDejarLateral())) return;
    p.pop();
    while (p.length) {
      App.side.refrescando = true;   // la vista anterior queda arriba de la pila: se repinta, no se agrega
      App.side.volviendo = true;
      let ok;
      try { ok = p[p.length - 1].reabrir(); } finally { App.side.refrescando = false; App.side.volviendo = false; }
      if (ok !== false) return;
      p.pop();
    }
    showSidePanel(false);
  }

  // Pinta otra vista en lugar de la de arriba de la pila (sin sumarla al historial).
  function reemplazarLateral(pintar) {
    App.side.refrescando = true;
    try { pintar(); } finally { App.side.refrescando = false; }
  }

  // Cuando cambia la partida, la vista abierta se repinta (lo escrito y no guardado se conserva).
  function refreshSidePanel() {
    const v = vistaLateral();
    if (!v) return;
    App.side.refrescando = true;
    let ok;
    try { ok = v.reabrir(); } finally { App.side.refrescando = false; }
    if (ok === false) {
      // Lo que mostraba ya no existe (ej. se borró): se vuelve a la anterior o se cierra.
      if (App.side.pila.length > 1) atrasLateral(true); else { showSidePanel(false); App.side.pila.length = 0; }
    }
  }

  function claveForm(f, c) { return f.id || "form#" + Array.from(c.querySelectorAll("form")).indexOf(f); }

  function valoresForm(f) {
    return Array.from(f.elements).filter((x) => x.name).map((x) => x.type === "checkbox" || x.type === "radio" ? [x.name, x.value, x.checked] : [x.name, null, x.value]);
  }

  function ponerValoresForm(f, valores) {
    const usados = new Map();
    for (const [nombre, valor, dato] of valores) {
      if (valor !== null) {
        const x = Array.from(f.elements).find((e) => e.name === nombre && e.value === valor);
        if (x) x.checked = dato;
      } else {
        const i = usados.get(nombre) || 0;
        usados.set(nombre, i + 1);
        const x = Array.from(f.elements).filter((e) => e.name === nombre)[i];
        if (x) x.value = dato;
      }
    }
  }

  // Arrastrar la línea entre el registro y la ficha, o entre la ficha (o el registro) y el panel, cambia su ancho
  // (se recuerda en este navegador). La columna crece hacia la izquierda: arrastrar a la izquierda la ensancha.
  // El registro conserva al menos 260 px; la ficha, 240 px; el panel, 224 px.
  function conectarDivisores() {
    const ancho = (sel) => { const e = $(sel); return e && !e.hidden ? e.getBoundingClientRect().width : 0; };
    const div = (sel, col, variable, pref, minimo, otros) => {
      const d = $(sel);
      let arrastre = null;
      d.addEventListener("pointerdown", (ev) => {
        arrastre = { x: ev.clientX, ancho: $(col).getBoundingClientRect().width, otros: otros() };
        d.setPointerCapture(ev.pointerId);
        d.classList.add("dragging");
        ev.preventDefault();
      });
      d.addEventListener("pointermove", (ev) => {
        if (!arrastre) return;
        const total = $(".main").getBoundingClientRect().width;
        const a = Math.round(Math.max(minimo, Math.min(total - arrastre.otros - 260, arrastre.ancho + arrastre.x - ev.clientX)));
        $(".main").style.setProperty(variable, a + "px");
        App.prefs[pref] = a;
      });
      const soltar = () => {
        if (!arrastre) return;
        arrastre = null;
        d.classList.remove("dragging");
        savePreferences();
      };
      d.addEventListener("pointerup", soltar);
      d.addEventListener("pointercancel", soltar);
    };
    // Lo que ocupan las otras columnas (y las líneas) mientras se arrastra una.
    div("#divider", "#side", "--side-width", "anchoLateral", 280, () => ancho("#panel") + 12);
    div("#panel-divider", "#panel", "--panel-width", "anchoPanel", 224, () => (ancho("#side") ? Math.max(240, ancho("#side")) + 12 : 6));
  }

  // Ventana para agregar un elemento a una lista (el «+» junto al título de su sección del panel).
  function dialogoAgregar(lista) {
    const def = App.content.estado.listas[lista];
    if (!def) return false;
    // Misma ficha que «Editar», pero vacía: nombre, campos, aliados/enemigos y notas en un solo paso.
    openSidePanel("agregar:" + lista, T("app.add_to", { text: (def.texto || lista) }), "<h2>" + T("app.add_to", { text: esc(def.texto || lista) }) + '</h2><form class="add add-sheet" data-list="' + esc(lista) + '" data-close="1" autocomplete="off">' +
      "<label>" + T("app.name") + '<input name="nombre" required></label>' +
      selectableFields(lista).map(([k, d]) => d.tipo === "varios" || d.tipo === "relaciones" ? fieldSelect(k, d, undefined, "", false) : "<label" + (visibleField(lista, k, {}) ? "" : " hidden") + ">" + esc(d.texto || k) + fieldSelect(k, d, effectiveValue(lista, {}, k), showAttr(lista, k, {}), false) + "</label>" + whatValuesDo(d)).join("") +
      "<label>" + T("app.notes") + '<textarea name="notas" rows="3"></textarea></label><button class="primary">' + T("app.add") + "</button></form>",
      () => dialogoAgregar(lista),
      (c) => { const i = c.querySelector("input[name=nombre]"); if (i && !App.side.refrescando) i.focus(); });
  }

  function dialogoAyuda() {
    let h = "<h2>" + T("app.shortcuts_and_conventions") + "</h2><table class=\"table\"><tbody>";
    // Con `ins`, tocar la fila cierra la ventana y deja ese texto en el cuadro de entrada.
    const fila = (a, b, ins = true) => { h += "<tr" + (ins ? ' class="insertable" data-insert="' + esc(typeof ins === "string" ? ins : a) + '" title="' + T("app.tap_to_put_it_in_the_text") + '"' : "") + "><td><code>" + esc(a) + "</code></td><td>" + b + "</td></tr>"; };
    fila(T("app.enter_2"), T("app.sends_the_adventure_table_understands"), false);
    fila(T("app.shift_enter"), T("app.line_break"), false);
    fila(T("app.title_text"), T("app.context_note_nothing_is_rolled_if"));
    fila(T("app.title_text_2"), T("app.adds_the_text_at_the_end_of"));
    fila(T("app.text_2"), T("app.scene_note_scene_n_text_also_works"));
    if (App.prefs.marcaNota) fila(T("app.text_3", { noteMark: App.prefs.marcaNota }), T("app.personal_note_nothing_is_rolled_it"));
    fila(T("app.ctrl_enter"), T("app.same_as_the_note_button_saves_the"), false);
    fila(T("app.statement_question"), T("app.if_the_message_has_something_before"));
    fila(T("app.tablename"), T("app.rolls_on_a_table_or_uses_a"));
    // Convenciones que declaran las intenciones de los paquetes (`convencion: { escribir, descripcion, ejemplo }`), ej. las tiradas de dados.
    for (const it of N.interpreter.intents(App.content)) {
      if (it.shadow || !it.convencion || !it.convencion.escribir) continue;
      fila(it.convencion.escribir, it.convencion.descripcion || "", it.convencion.ejemplo || true);
    }
    // Por cada lista con marca: nombrar, sumar notas a uno que existe y anotar uno nuevo (ver `enviar`).
    for (const [k, def] of Object.entries(App.content.estado.listas)) {
      if (!def.mencion) continue;
      const m = def.mencion, r = esc(def.texto || k), ej = def.ejemplo || T("app.name");
      fila(m + ej + "", T("app.names_something_from_inside_a_question", { r, x: esc(m + ej), m: esc(m) }));
      fila(T("app.notes_2", { x: m + ej }), T("app.adds_notes_to_something_that_already", { r, x: esc(m + m) }));
      fila(T("app.notes_2", { x: m + m + ej }), T("app.writes_down_a_new_one_in_what", { r }));
    }
    h += "</tbody></table>";
    h += "<h3>" + T("app.tool_buttons") + "</h3><p>" + T("app.each_pack_has_its_menu_above_the") + "</p>";
    const atajos = N.interpreter.availableShortcuts(App.content);
    const claves = Object.keys(atajos);
    if (claves.length) {
      h += "<h3>" + T("app.probability_and_other_axes") + "</h3><p>" + T("app.type_them_as_a_separate_word_anywhere") + "</p><table class=\"table\"><tbody>";
      for (const a of claves) h += "<tr class=\"insertable\" data-insert=\"" + esc(a) + "\" title=\"" + T("app.tap_to_put_it_in_the_text") + "\"><td><code>" + esc(a) + "</code></td><td>" + esc(atajos[a].texto) + "</td></tr>";
      h += "</tbody></table>";
    }
    openDialog(h);
  }

  function dialogoPartidas() {
    const lista = N.Game.listSaved();
    let h = '<div class="dlg-games"><h2>' + T("app.games") + "</h2>";
    const c = N.storage.folder(), conCarpeta = !!(c && c.lista);
    const lugarAbierta = N.storage.placeOf(App.game.datos.id);
    h += '<form id="new-form" class="new-game"><input name="nombre" placeholder="' + T("app.name_of_the_new_game") + '" required>' +
      (conCarpeta ? '<select name="lugar" aria-label="' + T("app.where_the_new_game_is_saved") + '" title="' + T("app.where_the_new_game_is_saved") + '"><option value="chrome"' + (lugarAbierta === "chrome" ? " selected" : "") + ">" + T("app.in_chrome") + '</option><option value="carpeta"' + (lugarAbierta === "carpeta" ? " selected" : "") + ">" + T("app.in_the_folder") + "</option></select>" : "") +
      '<button class="primary">' + T("app.new_game") + "</button></form>";
    h += pintarCarpeta(c);
    h += '<ul class="games">';
    for (const p of lista) {
      const actual = p.id === App.game.datos.id;
      const fecha = new Date(p.actualizada);
      const cuando = isNaN(fecha) ? "" : " · " + fecha.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
      // Cada partida es una tarjeta de dos renglones: a la izquierda el nombre (entero, o el cuadro para renombrar la
      // abierta) y debajo los datos, con «mover» como enlace chico al lado de dónde está; a la derecha, los botones.
      // La copia de antes del cambio no va acá: se baja o se borra en «Espacio usado» (decidido por el jugador).
      h += '<li class="game' + (actual ? " open" : "") + '"><div class="game-head">';
      if (actual) {
        h += '<form id="rename-form" class="rename"><input name="nombre" value="' + esc(p.nombre) + '" aria-label="' + T("app.name_of_the_open_game") + '" required><button title="' + T("app.save_the_new_name") + '">' + T("app.rename") + "</button></form>";
      } else {
        h += '<b class="game-name" title="' + esc(p.nombre) + '">' + esc(p.nombre) + "</b>";
      }
      const enCarpeta = p.lugar === "carpeta", archivo = enCarpeta ? N.storage.fileOf(p.id) : null;
      const mover = conCarpeta ? ' <button type="button" class="link" data-move-game="' + esc(p.id) + '" data-to="' + (enCarpeta ? "chrome" : "carpeta") + '" title="' + (enCarpeta ? T("app.save_it_in_chrome_and_take_it") : T("app.save_it_as_a_file_in_the", { name: esc(c.nombre) })) + '">' + (enCarpeta ? T("app.move_to_chrome") : T("app.move_to_the_folder")) + "</button>" : "";
      const copias = enCarpeta && conCarpeta ? ' · <button type="button" class="link" data-game-copies="' + esc(p.id) + '" title="' + T("app.see_the_automatic_copies_of_this_game") + '">' + T("app.copies") + (p.copiasAutomaticas ? "" : " " + T("app.off")) + "</button>" : "";
      const donde = c ? '<span class="game-place" title="' + (enCarpeta ? esc(T("app.file_in_the_folder", { file: (archivo || ""), name: c.nombre })) : T("app.saved_in_chrome")) + '">' + (enCarpeta ? T("app.in_the_folder_2") : T("app.in_chrome_2")) + "</span>" + (mover ? " ·" + mover : "") + copias : "";
      h += '</div><small class="game-data">' + T("app.scene_s", { scenes: esc(p.escenas), when: esc(cuando) }) + (donde ? " · " + donde : "") + "</small>";
      h += '<div class="game-actions">' + (actual ? '<span class="badge">' + T("app.open_2") + "</span>"
        : '<button class="primary" data-open-game="' + esc(p.id) + '">' + T("app.open_3") + '</button><button class="danger" data-delete-game="' + esc(p.id) + '" title="' + T("app.delete_this_game") + '">' + T("app.delete") + "</button>") + "</div>";
      h += "</li>";
    }
    if (!lista.length) h += '<li class="blank"><small>' + T("app.there_are_no_saved_games_yet") + "</small></li>";
    h += "</ul>" + pintarPapelera(c) + pintarEspacio(lista) + "</div>";
    openDialog(h);
    rellenarCuota();
  }

  // ---- Papelera (ventana Partidas) ----
  // Borrar una partida la manda acá (pedido del jugador); queda hasta que se restaura o se borra para siempre.
  function pintarPapelera(c) {
    const lista = N.Game.listTrash();
    if (!lista.length) return "";
    let h = '<details id="trash" class="trash"><summary>' + T("app.trash", { nList: lista.length }) + '</summary><p class="muted">' + T("app.the_games_you_deleted_stay_here_until") + '</p><ul class="games">';
    for (const p of lista) {
      const f = new Date(p.enPapelera), cuando = isNaN(f) ? "" : " · " + T("app.deleted_on") + " " + f.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
      const donde = c ? " · " + (p.lugar === "carpeta" ? T("app.in_the_folder_2") : T("app.in_chrome_2")) : "";
      h += '<li class="game"><div class="game-head"><b class="game-name" title="' + esc(p.nombre) + '">' + esc(p.nombre) + '</b></div><small class="game-data">' + T("app.scene_s_2", { scenes: esc(p.escenas), x: esc(cuando + donde) }) + "</small>" +
        '<div class="game-actions"><button type="button" class="primary" data-restore-trash="' + esc(p.id) + '" title="' + T("app.put_it_back_in_the_list_of") + '">' + T("app.restore") + '</button><button type="button" class="danger" data-delete-trash="' + esc(p.id) + '">' + T("app.delete_forever") + "</button></div></li>";
    }
    return h + '</ul><button type="button" class="danger" data-empty-trash>' + T("app.empty_trash") + "</button></details>";
  }

  // Borra para siempre (con sus copias automáticas, si estaba en la carpeta).
  async function borrarDePapelera(ids) {
    for (const id of ids) {
      if (N.storage.placeOf(id) === "carpeta") { try { await N.storage.deleteAutoCopies(id); } catch (e) { console.warn(e); } }
      N.Game.deleteForever(id);
    }
    liberado();
  }

  // ---- Copias automáticas de una partida (ventana aparte, desde Partidas) ----
  const fechaCopia = (f) => f.slice(8, 10) + "/" + f.slice(5, 7) + "/" + f.slice(0, 4) + " " + f.slice(11).replace(".", ":");

  async function dialogoCopiasAuto(id) {
    const p = N.Game.listSaved().find((x) => x.id === id);
    if (!p) { dialogoPartidas(); return; }
    let copias = [], error = "";
    try { copias = await N.storage.autoCopies(id); } catch (e) { error = (e && e.message) || String(e); }
    let h = '<div class="dlg-games"><h2>' + T("app.automatic_copies_of", { name: esc(p.nombre) }) + "</h2>";
    h += "<p>" + T("app.while_they_are_on_a_copy_of", { AUTO_COPY_MINUTES: AUTO_COPY_MINUTES }) + "</p>";
    h += '<div class="save-folder"><span>' + (p.copiasAutomaticas ? T("app.on_in_this_game") : T("app.off_in_this_game")) + '</span><button type="button" data-auto-copies="' + esc(id) + '" data-yes="' + (p.copiasAutomaticas ? "no" : "si") + '">' + (p.copiasAutomaticas ? T("app.turn_off") : T("app.turn_on")) + "</button></div>";
    if (error) h += '<p class="space-notice">' + T("app.could_not_read_the_copies", { error: esc(error) }) + "</p>";
    else if (!copias.length) h += '<p class="muted">' + T("app.there_are_no_copies_of_this_game") + "</p>";
    else {
      h += '<p class="muted">' + T("app.restoring_a_copy_adds_it_as_another") + '</p><ul class="games">';
      for (const k of copias) {
        h += '<li class="game"><div class="game-head"><b class="game-name">' + (k.tipo === "abrir" ? T("app.on_opening") : T("app.during_the_session")) + '</b></div><small class="game-data">' + T("app.last_change", { copyDate: esc(fechaCopia(k.fecha)) }) + '</small><div class="game-actions">' +
          '<button type="button" class="link" data-download-copy="' + esc(k.file) + '" title="' + T("app.download_it_as_a_file_it_is") + '">' + T("app.download") + "</button>" +
          '<button type="button" class="primary" data-restore-copy="' + esc(id) + '" data-file="' + esc(k.file) + '" data-date="' + esc(k.fecha) + '">' + T("app.restore_as_a_new_game") + "</button></div></li>";
      }
      h += "</ul>";
    }
    h += '<p><button type="button" data-back-to-games>' + T("app.back_to_games") + "</button></p></div>";
    openDialog(h);
  }

  function ponerCopiasAuto(id, si) {
    if (id === App.game.datos.id) {
      if (si) delete App.game.datos.copiasAutomaticas; else App.game.datos.copiasAutomaticas = false;
      App.game.save();
    } else N.Game.setAutoCopies(id, si);
    dialogoCopiasAuto(id);
  }

  async function restaurarCopiaAuto(archivo, fecha) {
    let t = null;
    try { t = await N.storage.readAutoCopy(archivo); } catch (e) { /* abajo */ }
    if (!t) { alert(T("app.could_not_read_that_copy")); return; }
    let nombre = "";
    try { nombre = JSON.parse(t).nombre; } catch (e) { /* sin nombre */ }
    // Con «-» y «.» (no «/» ni «:», que no van en los nombres de archivo: la partida va a la carpeta).
    nombre = T("app.copy_from", { name: (nombre || T("app.game")), date: fecha.slice(8, 10), date2: fecha.slice(5, 7), date3: fecha.slice(0, 4), date4: fecha.slice(11) });
    const id = U.newId();
    try {
      await N.storage.setPlace(id, "carpeta");
      N.Game.saveAsNew(t, nombre, id);
      await N.storage.ready();
    } catch (e) { alert(T("app.could_not_restore_the_copy", { x: (e && e.message) })); return; }
    dialogoPartidas();
    alert(T("app.done_the_copy_is_now_another_game", { name: nombre }));
  }

  async function descargarCopiaAuto(archivo) {
    let t = null;
    try { t = await N.storage.readAutoCopy(archivo); } catch (e) { /* abajo */ }
    if (t) descargar(archivo, JSON.stringify(JSON.parse(t), null, 2)); else alert(T("app.could_not_read_that_copy"));
  }

  // ---- Carpeta para guardar partidas (ventana Partidas) ----
  // Cada partida se guarda en Chrome (su base de datos) o, si el jugador eligió una carpeta, puede ir ahí como archivo.
  // Solo en los navegadores que dejan usar carpetas (Chrome, Edge en la compu; no en el celular).
  function pintarCarpeta(c) {
    if (!N.storage.folderAvailable()) return "";
    let h = '<div class="save-folder">';
    if (!c) h += "<span>" + T("app.games_are_saved_in_chrome_if_you") + '</span><button type="button" data-choose-folder>' + T("app.choose_folder") + "</button>";
    else if (!c.lista) h += "<span>" + T("app.folder_chrome_needs_your_permission_to", { name: esc(c.nombre) }) + '</span><button type="button" class="primary" data-folder-permission>' + T("app.give_permission") + '</button><button type="button" data-choose-folder>' + T("app.choose_another") + "</button>";
    else {
      const enCarpeta = (p) => p.lugar === "carpeta", vacia = !N.Game.listSaved().some(enCarpeta) && !N.Game.listTrash().some(enCarpeta);
      h += "<span>" + T("app.folder_each_game_can_be_in_chrome", { name: esc(c.nombre) }) + '</span><button type="button" data-choose-folder>' + T("app.change") + "</button>" +
        (vacia ? '<button type="button" data-forget-folder title="' + T("app.the_games_stay_in_chrome_any_files") + '">' + T("app.stop_using_it") + "</button>" : "");
    }
    return h + "</div>";
  }

  async function elegirCarpeta() {
    const c = N.storage.folder();
    if (c && c.lista && N.Game.listSaved().some((p) => p.lugar === "carpeta") &&
      !confirm(T("app.the_games_in_the_folder_will_no", { name: c.nombre }))) return;
    App.game.save();
    try { await N.storage.chooseFolder(); }
    catch (e) { if (!e || e.name !== "AbortError") alert(T("app.could_not_use_that_folder", { x: (e && e.message) })); return; }
    // Con la carpeta nueva pueden cambiar las partidas y los datos compartidos: se vuelve a abrir todo.
    await N.storage.ready();
    location.reload();
  }

  async function darPermisoCarpeta() {
    let r;
    try { r = await N.storage.grantPermission(); } catch (e) { alert(T("app.could_not_open_the_folder", { x: (e && e.message) })); return; }
    if (r === "conectada") { App.game.save(); await N.storage.ready(); location.reload(); }
    else saveNotice();
  }

  async function moverPartida(id, a) {
    const c = N.storage.folder();
    if (!c) return;
    if (!confirm(a === "carpeta"
      ? T("app.move_this_game_to_the_folder_it", { name: c.nombre })
      : T("app.move_this_game_to_chrome_it_is", { name: c.nombre }))) return;
    if (id === App.game.datos.id) App.game.save();
    try { await N.storage.move(id, a); }
    catch (e) { alert(T("app.could_not_move_it_the_game_is", { x: (e && e.message) })); }
    liberado();
  }

  // Al abrir el Narrador, si la última partida está en la carpeta y Chrome no recuerda el permiso.
  function askFolderPermission() {
    return new Promise((fin) => {
      const c = N.storage.folder();
      let hecho = false;
      const d = $("#dialog");
      let alEscape = null; // qué hace la tecla Esc en el cartel que se está viendo
      let saliendo = false;
      // Chrome deja frenar Esc una vez; si se aprieta de nuevo sin hacer clic en el medio, cierra la ventana igual:
      // entonces se vuelve a abrir (en `alCerrar`) con lo mismo que haría Esc.
      const enEscape = (ev) => { ev.preventDefault(); if (ev.cancelable && alEscape) alEscape(); };
      const alCerrar = () => { if (saliendo) terminar(); else if (alEscape) alEscape(); };
      const terminar = () => { if (!hecho) { hecho = true; d.removeEventListener("cancel", enEscape); d.removeEventListener("close", alCerrar); fin(); } };
      const salir = () => { saliendo = true; closeDialog(); terminar(); };
      // Primer cartel: pedir el permiso. Cerrarlo sin darlo (×, Esc o «Seguir sin la carpeta») pide confirmación.
      const preguntar = () => {
        alEscape = confirmarSalida;
        openDialog("<h2>" + T("app.your_game_is_in_a_folder") + "</h2><p>" + T("app.the_last_game_you_used_is_saved", { name: esc(c.nombre) }) +
          "</p>" +
          '<div class="save-folder"><button type="button" class="primary" data-x="si">' + T("app.open_the_folder") + '</button><button type="button" data-x="no">' + T("app.continue_without_the_folder") + "</button></div>", (cont) => {
          cont.querySelector('[data-x="si"]').addEventListener("click", async () => { try { await N.storage.grantPermission(); } catch (e) { /* sigue sin carpeta */ } salir(); });
          cont.querySelector('[data-x="no"]').addEventListener("click", confirmarSalida);
          cont.querySelector("[data-close-dialog]").addEventListener("click", confirmarSalida);
          cont.querySelector('[data-x="si"]').focus();
        });
      };
      // Segundo cartel: qué pasa si sigue sin la carpeta y cómo volver atrás. Cancelar (o × o Esc) vuelve al primero.
      const confirmarSalida = () => {
        alEscape = preguntar;
        openDialog("<h2>" + T("app.continue_without_the_folder_2") + "</h2><p>" + T("app.if_you_continue_without_the_folder_you", { name: esc(c.nombre) }) +
          "</p>" +
          "<p>" + T("app.to_see_them_later_tap_games_at") + "</p>" +
          '<div class="save-folder"><button type="button" class="primary" data-x="aceptar">' + T("app.ok") + '</button><button type="button" data-x="cancelar">' + T("app.cancel") + "</button></div>", (cont) => {
          cont.querySelector('[data-x="aceptar"]').addEventListener("click", salir);
          cont.querySelector('[data-x="cancelar"]').addEventListener("click", preguntar);
          cont.querySelector("[data-close-dialog]").addEventListener("click", preguntar);
          cont.querySelector('[data-x="cancelar"]').focus();
        });
      };
      d.addEventListener("cancel", enEscape);
      d.addEventListener("close", alCerrar);
      preguntar();
    });
  }

  // ---- Espacio usado (ventana Partidas) ----
  // El navegador da unos 5 MB para todo lo guardado (se cuenta en caracteres). Si se llena, la partida no se puede guardar.
  const LIMITE_ESPACIO = 5 * 1024 * 1024;
  const tamTexto = (n) => n >= 1024 * 1024 * 1024 ? N.language.decimal((n / 1024 / 1024 / 1024).toFixed(1)) + " GB" : n >= 1024 * 1024 ? N.language.decimal((n / 1024 / 1024).toFixed(1)) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

  // Lo guardado en el navegador agrupado por qué es, de lo más grande a lo más chico, con botones para liberar lugar.
  function filasEspacio(lista) {
    const nombres = new Map(lista.map((p) => [p.id, p.nombre])), enPapelera = new Map(N.Game.listTrash().map((p) => [p.id, p.nombre]));
    const filas = [];
    let propios = 0, otros = 0;
    const otrasClaves = [];
    for (const it of N.Game.space()) {
      const k = it.clave;
      if (k.startsWith("narrador.partida.")) {
        const id = k.slice("narrador.partida.".length), abierta = id === App.game.datos.id;
        filas.push({ tam: it.tam, texto: T("app.game_2", { x: (nombres.get(id) || id) }) + (abierta ? " " + T("app.the_open_one") : ""), nota: abierta ? "" : T("app.it_is_deleted_further_up_with_its") });
      } else if (k.startsWith("narrador.papelera.")) {
        const id = k.slice("narrador.papelera.".length);
        filas.push({ tam: it.tam, texto: T("app.in_the_trash", { x: (enPapelera.get(id) || id) }), nota: T("app.it_is_restored_or_deleted_forever_in") });
      } else if (k.startsWith("narrador.respaldo.")) {
        const id = k.slice("narrador.respaldo.".length);
        filas.push({ tam: it.tam, texto: nombres.has(id) ? T("app.copy_of_from_before_the_change", { get: nombres.get(id) }) : T("app.copy_from_before_the_change_of_a"),
          botones: '<button type="button" class="link" data-game-backup="' + esc(id) + '" title="' + T("app.download_it_as_a_file_it_can") + '">' + T("app.download") + '</button> · <button type="button" class="link danger" data-delete-backup="' + esc(id) + '">' + T("app.delete_2") + "</button>" });
      } else if (k === "narrador.paquetes.importados" || k === "narrador.paquetes.editados") {
        let d = {};
        try { d = JSON.parse(N.storage.read(k)) || {}; } catch (e) { /* dañado: cuenta entero abajo */ }
        let suma = 0;
        for (const [id, v] of Object.entries(d)) {
          const t = JSON.stringify(v).length; suma += t;
          filas.push({ tam: t, texto: (k.endsWith("importados") ? T("app.imported_or_created_pack") : T("app.your_version_of_the_pack")) + " " + N.language.quotes((v && v.nombre) || id), nota: T("app.it_is_managed_in_the_packs_window") });
        }
        propios += Math.max(0, it.tam - suma);
      } else if (Object.values(N.learning.KEYS).includes(k)) {
        const id = Object.keys(N.learning.KEYS).find((x) => N.learning.KEYS[x] === k);
        filas.push({ tam: it.tam, texto: T("app.what_was_learned_from_your_corrections") + (id === "es" ? "" : " (" + N.language.AVAILABLE.find((x) => x.id === id).texto + ")"), nota: T("app.used_in_every_game_in_that_language"),
          botones: '<button type="button" class="link danger" data-delete-learning="' + k + '">' + T("app.delete_2") + "</button>" });
      } else if (k.startsWith("narrador.")) propios += it.tam;
      else { otros += it.tam; otrasClaves.push(it); }
    }
    if (propios) filas.push({ tam: propios, texto: T("app.preferences_and_other_data_of_the") });
    if (otros) {
      // Los nombres con que las otras páginas guardaron sus datos, de lo más grande a lo más chico: suelen decir de qué página son.
      const claves = otrasClaves.sort((a, b) => b.tam - a.tam), max = 15;
      const detalle = '<details class="space-others"><summary>' + T("app.see_what_it_is_item", { nKeys: claves.length }) + "</summary>" +
        '<p class="muted">' + T("app.pages_you_open_with_a_double_click") + "</p><ul>" +
        claves.slice(0, max).map((c) => "<li><span>" + esc(c.clave.length > 60 ? c.clave.slice(0, 57) + "…" : c.clave) + "</span><b>" + tamTexto(c.tam) + "</b></li>").join("") +
        (claves.length > max ? '<li class="muted">' + T("app.and_more_smaller", { x: (claves.length - max) }) + "</li>" : "") + "</ul></details>";
      filas.push({ tam: otros, texto: T("app.from_other_pages"), nota: T("app.data_from_other_pages_opened_from"), detalle });
    }
    return filas.sort((a, b) => b.tam - a.tam);
  }

  // Un renglón parejo por cosa: nombre, tamaño y enlaces chicos; la aclaración va en el cartel al pasar el cursor
  // (decidido por el jugador: sin las aclaraciones repetidas debajo de cada una).
  function filaEspacio(f) {
    return '<li' + (f.nota ? ' title="' + esc(f.nota) + '"' : "") + '><span class="space-name">' + esc(f.texto) + "</span><b>" + tamTexto(f.tam) + '</b><span class="space-buttons">' + (f.botones || "") + "</span>" + (f.detalle || "") + "</li>";
  }

  function pintarEspacio(lista) {
    const filas = filasEspacio(lista), total = filas.reduce((s, f) => s + f.tam, 0);
    // En la base de datos de Chrome el lugar sobra: se muestra lo que ocupa, sin barra.
    if (N.storage.modo === "chrome") {
      const e = N.storage.error(), mal = !!(e && e.lugar === "chrome");
      let h = '<details id="space-used" class="space-used' + (mal ? " filled" : "") + '"' + (mal ? " open" : "") + "><summary>" + T("app.space_used_in_chrome", { sizeText: tamTexto(total) }) + "</summary>";
      h += '<p class="muted" id="space-quota"></p>';
      if (mal) h += '<p class="space-notice">' + T("app.chrome_could_not_save_the_last_thing") + "</p>";
      h += '<ul class="space-list">';
      for (const f of filas) h += filaEspacio(f);
      return h + "</ul></details>";
    }
    const pct = Math.min(100, Math.round(100 * total / LIMITE_ESPACIO)), lleno = App.game.withoutPlace || pct >= 90;
    let h = '<details id="space-used" class="space-used' + (lleno ? " filled" : "") + '"' + (lleno ? " open" : "") + "><summary>" + T("app.space_used_of_about_5_mb", { sizeText: tamTexto(total), pct }) + "</summary>";
    h += '<div class="space-bar"><span style="width:' + pct + '%"></span></div>';
    if (App.game.withoutPlace) h += '<p class="space-notice">' + T("app.the_browser_ran_out_of_room_the") + "</p>";
    h += '<ul class="space-list">';
    for (const f of filas) h += filaEspacio(f);
    return h + "</ul></details>";
  }

  // Cuánto deja guardar Chrome (lo dice el navegador, aproximado).
  function rellenarCuota() {
    const p = $("#space-quota");
    if (!p || !navigator.storage || !navigator.storage.estimate) return;
    navigator.storage.estimate().then((e) => { if (e && e.quota) p.textContent = T("app.chrome_lets_you_store_up_to_about", { sizeText: tamTexto(e.quota) }); }).catch(() => {});
  }

  // Después de borrar algo en la ventana Partidas: si la partida no se había podido guardar, lo intenta de nuevo, y
  // vuelve a pintar la ventana (con «Espacio usado» abierto si lo estaba).
  function liberado() {
    const abiertos = ["#space-used", "#trash"].filter((s) => { const e = $(s); return !!(e && e.open); });
    if (App.game.withoutPlace) App.game.save();
    N.storage.retry();
    dialogoPartidas();
    for (const s of abiertos) { const e = $(s); if (e) e.open = true; }
  }

  // Arriba de todo mientras no se esté guardando: sin lugar en la cajita chica del navegador (modo de antes), o
  // un error al escribir en la base de datos de Chrome o en la carpeta.
  function saveNotice() {
    const e = N.storage.error(), sinLugar = !!(App.game && App.game.withoutPlace);
    let a = $("#no-room-notice");
    if (!e && !sinLugar) { if (a) a.remove(); return; }
    let h;
    if (sinLugar) h = T("app.not_saving_the_browser_ran_out_of") + ' <button type="button" data-see-space>' + T("app.free_up_some_space") + "</button>.";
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
      const barra = $("header.bar");
      if (barra) barra.after(a); else document.body.prepend(a);
    }
    a.innerHTML = h;
  }

  function dialogoPaquetes() {
    const activos = App.game.datos.paquetes;
    const todos = Array.from(N.packs.available.values());
    let h = "<h2>" + T("app.content_packs") + "</h2><p>" + T("app.they_are_combined_in_this_order_if") + "</p><ul class=\"packs\">";
    const nombreDe = (id) => { const x = N.packs.available.get(id); return x ? x.datos.nombre_corto || x.datos.nombre || id : id; };
    // Avisos de dependencias, a la vista junto a cada paquete: qué le falta, y a quiénes rompería si se lo apaga.
    const notaDependencias = (id, on) => {
      if (!on) return "";
      const d = N.packs.available.get(id).datos;
      const faltan = (d.requiere || []).filter((q) => !activos.includes(q) && !activos.some((x) => (N.packs.available.get(x) || { datos: {} }).datos.reemplaza === q));
      const lo_usan = activos.filter((x) => x !== id && ((N.packs.available.get(x) || { datos: {} }).datos.requiere || []).includes(id));
      let n = "";
      if (faltan.length) n += '<div class="pack-dep pack-dep-missing">' + T("app.it_needs_which_is_not_active_it", { missing: faltan.map((q) => esc(nombreDe(q))).join(", ") }) + "</div>";
      if (lo_usan.length) n += '<div class="pack-dep">' + T("app.needed_by_if_you_turn_it_off", { used_by: lo_usan.map((q) => esc(nombreDe(q))).join(", ") }) + "</div>";
      return n;
    };
    // Se muestra al revés de como se guarda: arriba el que gana (el último de la lista).
    const ordenados = activos.filter((id) => N.packs.available.has(id)).reverse().concat(
      todos.filter((r) => !activos.includes(r.datos.id)).sort((a, b) => N.packs.ofOtherLanguage(a.datos, App.content.idioma) - N.packs.ofOtherLanguage(b.datos, App.content.idioma)).map((r) => r.datos.id));
    const idiomaDe = (d) => (N.language.AVAILABLE.find((x) => x.id === N.language.recognize(d.idioma)) || { texto: d.idioma || "" }).texto;
    for (const id of ordenados) {
      const r = N.packs.available.get(id), d = r.datos, on = activos.includes(id);
      const origen = r.edited ? T("app.from_the_app_modified_by_you") : r.origen === "importado" ? T("app.your_own_imported") : T("app.from_the_app");
      h += '<li><label><input type="checkbox" data-pack="' + esc(id) + '"' + (on ? " checked" : "") + "> <b>" + esc(d.nombre || id) + "</b></label> <small>" + esc(id) + " v" + esc(d.version || "?") + (d.idioma ? " · " + esc(idiomaDe(d)) : "") + " · " + origen + (d.licencia ? " · " + esc(d.licencia) : "") + "</small>" +
        (on ? ' <button data-up="' + esc(id) + '" title="' + T("app.move_up") + '">↑</button><button data-down="' + esc(id) + '" title="' + T("app.move_down") + '">↓</button>' : "") +
        ' <button data-edit-pack="' + esc(id) + '" title="' + T("app.change_tables_procedures_options_texts") + '">' + T("app.edit") + "</button>" +
        '<button data-export-pack="' + esc(id) + '" title="' + T("app.download_the_pack_as_a_js_file") + '">' + T("app.export") + "</button>" +
        (r.edited ? '<button data-restore-pack="' + esc(id) + '" title="' + T("app.discard_your_version_and_go_back_to") + '">' + T("app.restore_original") + "</button>" : "") +
        (r.origen === "importado" ? ' <button data-delete-pack="' + esc(id) + '">' + T("app.remove") + "</button>" : "") + notaDependencias(id, on) + "</li>";
    }
    if (!ordenados.length) h += '<li class="empty">' + T("app.no_packs_loaded") + "</li>";
    h += '</ul><p><button data-action="importar-paquete">' + T("app.import_pack_json_or_js") + "</button></p>";
    // Crear uno vacío, o una copia propia de cualquiera (para modificarlo sin tocar el original).
    h += "<h3>" + T("app.create_a_pack") + '</h3><form id="new-pack-form"><label>' + T("app.start_from") + '<select name="desde"><option value="">' + T("app.an_empty_pack") + "</option>" +
      todos.map((x) => '<option value="' + esc(x.datos.id) + '">' + T("app.copy_of", { name: esc(x.datos.nombre || x.datos.id) }) + "</option>").join("") + "</select></label>" +
      "<label>" + T("app.id_lowercase_without_accents_or_spaces") + '<input name="idpaquete" required pattern="[a-z0-9][a-z0-9_\\-]*" placeholder="' + T("app.my_tables_2") + '"></label>' +
      "<label>" + T("app.name") + '<input name="nombre" placeholder="' + T("app.my_tables") + '"></label><button class="primary">' + T("app.create_and_edit") + "</button></form>" +
      "<p><small>" + T("app.in_this_game_a_copy_replaces_the") + "</small></p>";
    const avisos = App.content.avisos.concat(N.packs.errors);
    if (avisos.length) h += "<h3>" + T("app.warnings") + '</h3><ul class="notice-list">' + avisos.map((a) => "<li>" + esc(a) + "</li>").join("") + "</ul>";
    openDialog(h);
  }

  // El editor trabaja con una copia y escribe en el navegador al guardar; después se rearma el motor de la partida.
  function abrirEditorPaquete(id) {
    N.editor.open(id, { activeItems: App.game.datos.paquetes.slice(), onSave: () => { rebuild(); dialogoPaquetes(); } });
  }

  function dialogoOpciones() {
    const ops = Object.values(App.content.opciones);
    const valores = App.engine.options();
    let h = "<h2>" + T("app.game_options") + "</h2>";
    if (!ops.length) h += '<p class="empty">' + T("app.the_active_packs_have_no_options") + "</p>";
    h += '<form id="options-form">';
    for (const o of ops) {
      const v = valores[o.id];
      h += '<div class="option"><label>' + esc(o.texto || o.id) + "</label>";
      if (o.tipo === "si_no") {
        h += '<input type="checkbox" name="' + esc(o.id) + '"' + (v ? " checked" : "") + ">";
      } else if (o.tipo === "procedimiento" || o.tipo === "tabla" || o.tipo === "eleccion") {
        const lista = o.tipo === "procedimiento" ? Object.values(App.content.procedimientos).map((p) => ({ id: p.id, texto: p.nombre || p.id }))
          : o.tipo === "tabla" ? Object.values(App.content.tablas).map((t) => ({ id: t.id, texto: t.nombre }))
          : (o.valores || []).map((x) => (U.isObject(x) ? x : { id: x, texto: x }));
        h += '<select name="' + esc(o.id) + '">' + lista.map((x) => '<option value="' + esc(x.id) + '"' + (String(x.id) === String(v) ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") + "</select>";
      } else if (o.tipo === "pesos") {
        // Un número por cada entrada de la tabla (ej. cuánto pesa cada Tema).
        h += '<span class="weights">' + entradasPesos(o).map((e) => {
          const peso = U.isObject(v) && v[e.id] !== undefined ? v[e.id] : e.peso;
          return "<label>" + esc(e.texto) + ' <input type="number" min="0" step="1" name="' + esc(o.id + "." + e.id) + '" value="' + esc(peso) + '"></label>';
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
      htmlIdioma() +
      filaPreferencia(T("app.confirm_the_interpretation_before"), '<input type="checkbox" name="confirmar"' + (App.prefs.confirmar ? " checked" : "") + ">") +
      filaPreferencia(T("app.note_mark_at_the_beginning_of_the"), '<input name="marcaNota" maxlength="3" size="4" value="' + esc(App.prefs.marcaNota) + '">') +
      htmlOpcionesIA() +
      "<h3>" + T("app.hints_for_interpreting_what_weighs") + "</h3><p><small>" + T("app.each_fact_scores_points_from_these") + "</small></p>" +
      Object.keys(N.hints.WEIGHTS).map((k) => filaPreferencia(N.hints.WEIGHT_TEXTS[k], '<input type="number" min="0" step="' + (k === "decaimiento" ? "0.05" : "1") + '" name="pp-' + k + '" placeholder="' + N.hints.WEIGHTS[k] + '" value="' + esc(((App.prefs.pistas || {})[k] === undefined) ? "" : App.prefs.pistas[k]) + '">')).join("") + "</form>";

    const ejemplos = N.learning.data().ejemplos;
    h += "<h2>" + T("app.learned_corrections", { nExamples: ejemplos.length }) + "</h2><p><small>" + T("app.when_you_correct_which_type_of") + "</small></p>";
    if (ejemplos.length) {
      h += '<ul class="packs">' + ejemplos.slice().reverse().slice(0, 50).map((e) => {
        const it = intentOf(e.corregida.intencion);
        const tabla = Object.values(e.corregida.parametros || {}).map((v) => { const t = App.content.tablas[v]; return t ? t.nombre : v; }).join(", ");
        return "<li><span>" + N.language.quotes(esc(e.texto)) + " → <b>" + esc(it ? it.texto : e.corregida.intencion) + "</b>" + (tabla ? " · " + esc(tabla) : "") + '</span><button data-forget="' + esc(e.clave) + '" title="' + T("app.forget") + '">×</button></li>';
      }).join("") + "</ul>";
      h += '<p><button data-action="exportar-aprendizaje">' + T("app.export_json") + '</button> <button data-action="olvidar-todo">' + T("app.forget_all") + "</button></p>";
    }
    openDialog(h);
  }

  // Un renglón de las preferencias, con lugar para el «Guardado ✓» y para el motivo si el valor no sirve.
  function filaPreferencia(texto, campo) {
    return '<div class="option"><label>' + esc(texto) + '</label><span class="pref-field">' + campo + '<span class="pref-saved" role="status"></span></span><small class="pref-error" role="alert"></small></div>';
  }

  // El idioma de la app. El rótulo va en los dos, para encontrarlo aunque haya quedado en uno que no se entiende.
  function htmlIdioma() {
    const rotulo = Array.from(new Set(N.language.everyone("app.app_language"))).join(" · ");
    return '<div class="option"><label for="choose-language">' + esc(rotulo) + '</label><select id="choose-language">' +
      N.language.AVAILABLE.map((x) => '<option value="' + x.id + '"' + (x.id === N.language.actual ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") +
      "</select><small>" + T("app.changes_the_texts_of_the_app_which") + "</small></div>";
  }

  // Los textos se leen al abrir la página: para cambiarlos todos hay que recargarla, cuando ya quedó escrito lo pendiente.
  async function chooseLanguage(id) {
    if (!puedeDejarLateral()) { $("#choose-language").value = N.language.actual; return; }
    if (!N.language.save(id)) { alert(T("app.could_not_save_the_language_in_this")); return; }
    await N.storage.ready();
    location.reload();
  }

  // Las opciones de la IA, con la guía para preparar LM Studio. Sin js/interpretacion.js no hay nada que elegir.
  function htmlOpcionesIA() {
    if (!N.query.hasAny()) return "";
    const o = aiOptions(), D = N.query.DEFAULTS;
    return "<h3>" + T("app.interpret_with_ai") + "</h3><p><small>" + T("app.adds_a_button_to_the_interpretation") +
      "</small></p>" +
      filaPreferencia(T("app.interpret_with_ai_experimental"), '<input type="checkbox" name="iaActiva"' + (o.activa ? " checked" : "") + ">") +
      filaPreferencia(T("app.address"), '<input name="iaDireccion" size="26" spellcheck="false" placeholder="' + esc(D.direccion) + '" value="' + esc(o.direccion) + '">') +
      filaPreferencia(T("app.model"), '<input name="iaModelo" size="26" spellcheck="false" placeholder="' + esc(D.modelo) + '" value="' + esc(o.modelo) + '">') +
      '<details class="help-guide"><summary>' + T("app.how_to_set_up_lm_studio") + "</summary><ol>" +
      "<li>" + T("app.load_the_model_in_lm_studio_download") + "</li>" +
      "<li>" + T("app.turn_on_the_server_in_the_developer") + "</li>" +
      "<li>" + T("app.turn_on_cors_enable_cors_in_the") + "</li>" +
      "<li>" + T("app.when_you_finish_turn_cors_off_and") + "</li>" +
      "</ol><p>" + T("app.the_first_answer_may_take_longer_if") + "</p></details>";
  }

  // Entradas de la tabla que pesa una opción de tipo `pesos`.
  function entradasPesos(o) {
    const t = App.content.tablas[o.tabla];
    return t && t.entradas ? t.entradas : [];
  }

  function pintarTabla(t) {
    let h = "<h3>" + esc(t.nombre) + " <small>(" + esc(t.id) + " · " + esc(t.dado) + " · " + esc(t.paquete) + ")</small></h3>";
    if (t.nota) h += "<p>" + esc(t.nota) + "</p>";
    const filaEntradas = (es) => es.map((e) => "<tr><td>" + (e.rango ? (e.rango[0] === e.rango[1] ? e.rango[0] : e.rango[0] + "–" + e.rango[1]) : e.peso !== undefined ? T("app.weight", { weight: esc(e.peso) }) : "") + "</td><td>" + esc(e.texto) + (e.nota ? '<br><small>' + esc(e.nota) + "</small>" : "") + "</td></tr>").join("");
    // Listas largas de un número por entrada: en columnas, como suelen estar impresas.
    if (t.tipo === "simple" && t.entradas.length > 24 && t.entradas.every((e) => e.rango && e.rango[0] === e.rango[1])) {
      return h + '<ol class="columns">' + t.entradas.map((e) => "<li><b>" + e.rango[0] + ":</b> " + esc(e.texto) + "</li>").join("") + "</ol>";
    }
    if (t.tipo === "simple") return h + '<table class="table"><tbody>' + filaEntradas(t.entradas) + "</tbody></table>";
    // Celdas «por condición» (ej. el oráculo): qué números del dado dan cada resultado (ver N.rangosCelda).
    const ops = App.engine ? App.engine.options() : {};
    const rangosTexto = (rs) => rs.map((r) => r[0] === r[1] ? r[0] : r[0] + "–" + r[1]).join(", ");
    const rangosDe = (c) => c && c.modo === "condicion" ? N.cellRanges(t, c.valores, ops) : null;
    // El `detalle` (ej. «15% sí») solo si sale de la celda: sin tirada no hay nada que mostrar.
    const detalleDe = (c) => { try { return t.detalle && !/\btirada\b/.test(t.detalle) ? N.expressions.interpolate(t.detalle, Object.assign(Object.create(null), { celda: c.valores })) : ""; } catch (e) { return ""; } };
    if (t.ejes.length === 1 && t.resultados.length) {
      const filas = t.ejes[0].valores.map((v) => ({ v, c: t.cellsN[v.id], rs: rangosDe(t.cellsN[v.id]) }));
      if (filas.every((f) => f.rs)) {
        const celdaHtml = (r) => "<td>" + (r.rangos.length ? esc(rangosTexto(r.rangos)) : '<span class="muted">—</span>') + "</td>";
        const ejeHtml = (f) => { const det = detalleDe(f.c); return esc(f.v.texto) + (det ? ' <small class="muted">' + esc(det) + "</small>" : ""); };
        // Resultados cortos (ej. «Sí, pero») van de columnas; si alguno es una frase larga, el cuadro se da vuelta
        // (un resultado por fila) para que no quede demasiado ancho.
        if (t.resultados.every((r) => String(r.texto || "").length <= 20)) {
          h += '<table class="table crossed ranges"><thead><tr><th>' + esc(t.ejes[0].texto) + " \\ " + esc(t.dado) + "</th>" +
            t.resultados.map((r) => "<th>" + esc(r.texto) + "</th>").join("") + "</tr></thead><tbody>";
          for (const f of filas) h += "<tr><th>" + ejeHtml(f) + "</th>" + f.rs.map(celdaHtml).join("") + "</tr>";
        } else {
          h += '<table class="table crossed ranges rotated"><thead><tr><th>' + esc(t.dado) + " \\ " + esc(t.ejes[0].texto) + "</th>" +
            filas.map((f) => "<th>" + ejeHtml(f) + "</th>").join("") + "</tr></thead><tbody>";
          t.resultados.forEach((r, i) => { h += "<tr><th>" + esc(r.texto) + "</th>" + filas.map((f) => celdaHtml(f.rs[i])).join("") + "</tr>"; });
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
          // Al pasar el mouse, los rangos de cada resultado (la celda muestra los números como en el libro).
          const rs = rangosDe(c);
          const tit = rs ? rs.filter((r) => r.rangos.length).map((r) => r.texto + ": " + rangosTexto(r.rangos)).join(" · ") : "";
          h += "<td" + (tit ? ' title="' + esc(tit) + '"' : "") + ">" + (!c ? "?" : c.modo === "condicion" ? c.valores.map(esc).join(" / ") : T("app.entries", { nEntries: c.entradas.length })) + "</td>";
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
      h += c && c.modo === "rangos" ? '<table class="table"><tbody>' + filaEntradas(c.entradas) + "</tbody></table>" : "<p>" + esc(c ? c.valores.join(" / ") : "?") + "</p>";
    }
    return h;
  }

  function dialogoTablas(idElegida) {
    const tablas = Object.values(App.content.tablas);
    if (!tablas.length) return openDialog("<h2>" + T("app.tables") + '</h2><p class="empty">' + T("app.there_are_no_tables_in_the_active") + "</p>");
    const t = App.content.tablas[idElegida] || tablas[0];
    let h = "<h2>" + T("app.tables") + '</h2><p class="search-table"><input type="search" data-search-table placeholder="' + T("app.search_table_by_name_or_topic") + '" aria-label="' + T("app.search_table") + '" autocomplete="off"></p><div class="tables-found" hidden></div>' +
      '<p><select data-see-table>' + optionsHtml(tablas.map((x) => ({ id: x.id, texto: x.nombre, grupo: x.grupo, paquete: x.paquete })), t.id) + "</select> ";
    h += (t.tipo === "simple" ? '<button data-roll-table="' + esc(t.id) + '">' + T("app.roll_on_this_table") + "</button>" : "") + "</p>";
    openDialog(h + pintarTabla(t));
  }

  // Tiradas sugeridas en la ficha (`acciones` de la lista, pedido del jugador): botones que corren una intención o un
  // procedimiento con este elemento ya elegido. `si` (expresión con `el`, el elemento con sus campos) decide en qué fichas aparece.
  // También ven `aqui` (es dónde estás en el mapa) y `ultimo` (es el último mencionado de su lista, ej. el conflicto en curso).
  // Las mazmorras (según `mapa.mazmorra` de la lista) que hay dentro de un elemento (ej. una casilla), sin las tachadas.
  function mazmorrasEn(lista, el) {
    const def = App.content.estado.listas[lista], cond = def && def.mapa && def.mapa.mazmorra;
    if (!cond || !el) return [];
    const ids = withDescendants(lista, el.id);
    return App.game.list(lista).filter((x) => x.id !== el.id && ids.has(x.id) && !x.cerrado && (cond.valores || []).includes(String((x.campos || {})[cond.campo] || "")));
  }
  // `mazmorra` en las expresiones `si` de las acciones: el nombre de la mazmorra que hay dentro («» si no hay), para cambiar «Agregar» por «Cambiar».
  const nombreMazmorraEn = (lista, el) => { const m = mazmorrasEn(lista, el)[0]; return m ? App.game.uniqueName(lista, m) : ""; };

  function accionesFicha(lista, el) {
    const def = App.content.estado.listas[lista];
    const esUltimo = !!el && (App.game.last(lista) || {}).id === el.id;
    const ctx = { el: withEffectiveFields(lista, el), aqui: App.game.location(lista) === el, ultimo: esUltimo, mazmorra: nombreMazmorraEn(lista, el) };
    return ((def && def.acciones) || []).map((a, i) => [a, i]).filter(([a]) => {
      if (!a.si) return true;
      try { return !!N.expressions.evaluate(a.si, ctx); } catch (e) { return false; }
    }).map(([a, i]) => [a, i, esPrincipal(a, ctx)]);
  }
  // ¿El botón de una acción va en naranja (recomendado ahora)? `principal` es true/false o una condición, con el mismo
  // contexto que `si` (ej. «Explorar» solo si la casilla todavía no tiene rasgo). Pueden ir varios en naranja, o ninguno.
  function esPrincipal(a, ctx) {
    if (a.secundaria) return false;
    if (typeof a.principal === "string") { try { return !!N.expressions.evaluate(a.principal, ctx); } catch (e) { return false; } }
    return a.principal === true;
  }
  function pintarAccionesFicha(lista, el) {
    const l = accionesFicha(lista, el);
    if (!l.length) return "";
    // `con_nota` en alguna acción (ej. «Avanzar +1» de un hilo): un cuadro de texto debajo de los botones; lo escrito le
    // llega a esas acciones como `entrada.nota` (el texto de `con_nota` es lo que se ve en el cuadro vacío).
    const conNota = l.map(([a]) => a.con_nota).find(Boolean);
    // El título lo pone la lista (`acciones_titulo`, ej. «Tiradas sugeridas»); si no, «Acciones» (no todos los botones tiran algo).
    const def = App.content.estado.listas[lista];
    return '<h3>' + esc((def && def.acciones_titulo) || T("app.actions")) + '</h3><div class="sheet-actions-box"><p class="sheet-actions">' + l.map(([a, i, pr]) =>
      '<button type="button"' + (pr ? ' class="primary"' : "") + ' data-sheet-action="' + i + '" data-list="' + esc(lista) + '" data-id="' + esc(el.id) + '" title="' + esc(plainDesc(a.descripcion)) + '">' + esc(a.texto) + "</button>").join(" ") + "</p>" +
      (conNota ? '<textarea class="action-note" rows="2" data-action-note placeholder="' + esc(typeof conNota === "string" ? conNota : T("app.note_optional")) + '" aria-label="' + T("app.note_for_the_button") + '"></textarea>' : "") + "</div>" +
      queHaceCadaUno(l.map(([a]) => a));
  }
  // Debajo de los botones de una ficha, un «? Qué hace cada uno» que despliega el `texto` y la `descripcion` de cada uno
  // (pedido del jugador: el cartelito al pasar el mouse no se nota, y en pantalla táctil no sale). Abierto o cerrado,
  // queda igual en todas las fichas mientras la app esté abierta.
  function queHaceCadaUno(botones) {
    const l = botones.filter((b) => b && b.descripcion);
    if (!l.length) return "";
    return '<details class="what-it-does"' + (App.queHaceAbierto ? " open" : "") + "><summary>" + T("app.what_each_one_does") + "</summary><ul>" +
      l.map((b) => "<li><b>" + esc(b.texto || b.procedimiento || "") + "</b>: " + descHtml(b.descripcion) + "</li>").join("") + "</ul></details>";
  }
  document.addEventListener("toggle", (e) => {
    if (e.target && e.target.classList && e.target.classList.contains("what-it-does")) App.queHaceAbierto = e.target.open;
  }, true);
  // El elemento pasa a ser «el último mencionado» de su lista y, si la intención tiene un parámetro de esa lista, va ahí
  // (así la etiqueta lo muestra); a un procedimiento le llega como `entrada.<como>` (si la acción declara `como`).
  // `nota`: lo escrito en el cuadro de debajo de los botones (solo llega a las acciones con `con_nota`).
  function lanzarAccionFicha(lista, el, a, nota) {
    const nombre = App.game.uniqueName(lista, el);
    App.game.mention(lista, nombre, el.id);
    // `ficha_lista` y `ficha_id`: de qué ficha se lanzó (ej. un PNJ creado desde un lugar puede quedar anotado ahí).
    const extra = { ficha_lista: lista, ficha_id: el.id };
    if (a.con_nota && nota && nota.trim()) extra.nota = nota.trim();
    const mz = nombreMazmorraEn(lista, el);
    if (mz) extra.mazmorra = mz;   // el procedimiento sabe cuál es (ej. «Cambiar mazmorra»)
    const intencion = a.intencion && !a.procedimiento ? intentOf(a.intencion, a.paquete) : null;
    if (intencion) {
      for (const [k, def] of Object.entries(intencion.parametros || {})) if (def.mencion && listOfMark(def.mencion) === lista) extra[k] = nombre;
    } else if (a.como) { extra[a.como] = nombre; extra[a.como + "_id"] = el.id; }   // el id sirve si hay dos con el mismo nombre
    launchAction(Object.assign({}, a, { parametros: Object.assign({}, a.entrada || {}, a.parametros || {}) }), extra);
  }

  // `al_agregar` de una lista ({ procedimiento, si, como }): al agregar un elemento a mano («Agregar a…» o el campo del panel),
  // si cumple `si` (expresión con `el`), queda como el último mencionado y corre ese procedimiento, que deja su mensaje en el
  // diario (ej. un conflicto creado a mano muestra sus botones de intercambio). Le llegan `lista`, `id` y `nombre`
  // (y, con `como`, también `entrada.<como>` y `entrada.<como>_id`, como en las acciones de la ficha).
  function alAgregar(lista, el) {
    const aa = (App.content.estado.listas[lista] || {}).al_agregar;
    if (!el || !U.isObject(aa) || !App.content.procedimientos[aa.procedimiento]) return;
    if (aa.si) { try { if (!N.expressions.evaluate(aa.si, { el: withEffectiveFields(lista, el) })) return; } catch (e) { return; } }
    const nombre = App.game.uniqueName(lista, el);
    App.game.mention(lista, nombre, el.id);
    const entrada = { texto: "", lista, id: el.id, nombre };
    if (aa.como) { entrada[aa.como] = nombre; entrada[aa.como + "_id"] = el.id; }
    runSteps(aa.procedimiento, entrada, { texto: "", interpretacion: "" });
  }

  // Buscador de la ventana Tablas: las tablas cuyo nombre, tema (grupo) o sinónimos tienen una palabra que empieza así.
  function buscarTablas(q) {
    const palabras = U.normalizeText(q).split(/\s+/).filter(Boolean);
    if (!palabras.length) return [];
    return Object.values(App.content.tablas).filter((t) => {
      const texto = U.normalizeText([t.nombre, t.grupo || "", ...(t.sinonimos || [])].join(" "));
      const ws = texto.split(/[^a-z0-9ñ]+/).filter(Boolean);
      return palabras.every((p) => ws.some((w) => w.startsWith(p)));
    });
  }
  function pintarTablasHalladas(campo) {
    const caja = campo.closest(".dialog, dialog, body").querySelector(".tables-found");
    if (!caja) return;
    const l = buscarTablas(campo.value);
    caja.hidden = !campo.value.trim();
    caja.innerHTML = !l.length ? '<p class="empty">' + T("app.no_table_matches") + "</p>" :
      "<ul>" + l.slice(0, 30).map((t) => '<li><a href="#" data-open-table="' + esc(t.id) + '">' + esc(t.nombre) + "</a>" + (t.grupo ? ' <small class="muted">' + esc(t.grupo) + "</small>" : "") + "</li>").join("") + "</ul>" +
      (l.length > 30 ? '<p class="muted"><small>' + T("app.and_more_type_something_more_precise", { x: (l.length - 30) }) + "</small></p>" : "");
  }

  // En la ficha de una mazmorra (según `mapa.mazmorra` del paquete): su plano de salas y pasillos.
  function pintarPlanoFicha(lista, el) {
    return pintarSalaFicha(lista, el) + pintarPlanoAsentamientoFicha(lista, el) + pintarInteriorFicha(lista, el) + pintarPlanoMazmorraFicha(lista, el);
  }

  // ---- Plano de un asentamiento (opcional; el motor está en js/asentamiento.js, el paquete dice cuánto de cada cosa en
  // `mapa.asentamiento` de la lista: campo del tamaño, campo del terreno, tamaños, terrenos y colores).
  // Devuelve { cfg, def, tamano, terreno } si el elemento puede tener plano (su tamaño está entre los del paquete), si no null.
  function infoAsentamiento(lista, el) {
    const def = App.content.estado.listas[lista], cfg = def && def.mapa && def.mapa.asentamiento;
    if (!cfg || !N.settlement || !el) return null;
    const campos = withEffectiveFields(lista, el).campos;
    const tamano = String(campos[cfg.campo || "tamano"] || "");
    if (!tamano || !(cfg.tamanos || {})[tamano]) return null;
    return { cfg, def, tamano, terreno: String(campos[cfg.terreno || "terreno"] || "") };
  }

  // Los puntos de interés de un asentamiento: los lugares de su misma lista cuyo campo «dentro» (el de `capacidad.dentro`) lo nombra.
  function puntosDeAsentamiento(lista, el, inf) {
    const dentro = (inf.def.capacidad && inf.def.capacidad.dentro) || "dentro";
    const todos = App.game.list(lista).filter((x) => x.id !== el.id && String((x.campos || {})[dentro] || "") === el.id);
    return { dentro, vivos: todos.filter((x) => !x.cerrado), tachados: todos.filter((x) => x.cerrado) };
  }

  // Pone al día los espacios del plano de un asentamiento (a cada punto de interés que no tenía le da un espacio libre al azar;
  // los borrados, tachados o que se fueron a otro lado liberan el suyo) y devuelve { inf, plano, pt, sinLugar }, o null si no tiene plano.
  function espaciosDeAsentamiento(lista, el) {
    const inf = infoAsentamiento(lista, el), plano = inf && N.settlement.ofPlace(App.game.datos, el.id);
    if (!plano) return null;
    const pt = puntosDeAsentamiento(lista, el, inf);
    const r = N.settlement.sync(plano, pt.vivos.map((x) => x.id), pt.tachados.map((x) => x.id));
    if (r.cambio) App.game.save();
    return { inf, plano, pt, withoutPlace: r.withoutPlace };
  }

  // Después de cada cambio de la partida: los puntos de interés nuevos toman su espacio y los que ya no están lo dejan.
  function syncPlans() {
    // Los planos interiores de los lugares que se borraron (los tachados lo conservan).
    const mz = App.game && App.game.datos.mazmorras;
    if (mz && N.interior && App.content) {
      const ids = new Set(Object.keys(App.content.estado.listas).flatMap((lk) => App.game.list(lk).map((x) => x.id)));
      for (const m of mz.mapas.filter((x) => x.interior && !x.base && x.lugar && !ids.has(x.lugar))) N.interior.remove(App.game.datos, m.lugar);
      // Los puntos de interés que se borraron dejan su sala.
      if (N.dungeon.forgetPoints(App.game.datos, (id) => ids.has(id))) App.game.save();
    }
    const st = App.game && App.game.datos.asentamientos;
    if (!st || !Array.isArray(st.planos) || !st.planos.length || !App.content) return;
    for (const pl of st.planos.slice()) {
      for (const [lk, def] of Object.entries(App.content.estado.listas)) {
        if (!def.mapa || !def.mapa.asentamiento) continue;
        const el = App.game.list(lk).find((x) => x.id === pl.lugar);
        if (el) { espaciosDeAsentamiento(lk, el); break; }
      }
    }
  }

  // Si el plano quedó de otro tamaño o con otra cantidad de espacios que lo que admite el asentamiento ahora: un aviso (si no, "").
  function avisoPlanoAsentamiento(lista, el, inf, plano) {
    const cap = inf.def.capacidad ? App.game.capacity(lista, el, inf.def) : null;
    const nEsp = N.settlement.spaceNumbers(plano).length;
    const otroTam = plano.tamano && plano.tamano !== inf.tamano, otraCant = cap && cap.max !== nEsp;
    if (!otroTam && !otraCant) return "";
    return T("app.the_plan_was_made_when_it_was", { fieldValueText: textoValorCampo(inf.def, inf.cfg.campo || "tamano", plano.tamano || inf.tamano).toLowerCase(), nSpaces: nEsp, x: (cap ? " " + T("app.and_it_now_holds_points_of_interest", { max: cap.max }) : "") });
  }

  // En la ficha de un punto de interés (un lugar «dentro» de un asentamiento con plano): en qué espacio del plano está, y para cambiarlo.
  function pintarEspacioFicha(lista, el) {
    const def = App.content.estado.listas[lista], cap = def && def.capacidad;
    if (!cap || !N.settlement || !el) return "";
    const padreId = String((el.campos || {})[cap.dentro || "dentro"] || ""), padre = padreId && App.game.list(lista).find((x) => x.id === padreId);
    const es = padre && espaciosDeAsentamiento(lista, padre);
    if (!es) return "";
    const AS = N.settlement, titulo = "<h3>" + T("app.space_on_the_plan_of", { visibleName: esc(visibleName(lista, padre)) }) + "</h3>";
    if (el.cerrado) return titulo + '<p class="muted"><small>' + T("app.crossed_out_it_takes_up_no_space") + "</small></p>";
    const mio = AS.spaceOf(es.plano, el.id), ocupa = {};
    for (const x of es.pt.vivos) { const n = AS.spaceOf(es.plano, x.id); if (n) ocupa[n] = x; }
    const opciones = (mio ? "" : '<option value="" selected>' + T("app.no_space_the_plan_is_full") + "</option>") + AS.spaceNumbers(es.plano).map((n) => {
      const o = ocupa[n];
      const txt = T("app.space", { n }) + (!o ? " " + T("app.free") : o.id === el.id ? " " + T("app.here") : " " + T("app.they_swap", { visibleName: visibleName(lista, o) }));
      return '<option value="' + n + '"' + (n === mio ? " selected" : "") + ">" + esc(txt) + "</option>";
    }).join("");
    return titulo + '<p class="muted"><small>' + T("app.it_takes_up_a_space_on_the") + '</small></p><p><select data-st-space-of="' + esc(el.id) + '" data-list="' + esc(lista) + '" data-parent="' + esc(padre.id) + '" aria-label="' + T("app.space_on_the_plan") + '">' + opciones + "</select> " +
      '<button type="button" data-st="abrir" data-list="' + esc(lista) + '" data-id="' + esc(padre.id) + '" data-space="' + mio + '">' + T("app.see_on_the_plan") + "</button></p>";
  }

  function pintarPlanoAsentamientoFicha(lista, el) {
    const inf = infoAsentamiento(lista, el);
    if (!inf) return pintarEspacioFicha(lista, el);
    const es = espaciosDeAsentamiento(lista, el), plano = es && es.plano;
    const titulo = inf.cfg.texto || T("app.settlement_plan");
    let estado = T("app.it_has_no_plan_yet_it_is");
    if (plano) {
      const nEsp = N.settlement.spaceNumbers(plano).length, nOcup = es.pt.vivos.length - es.withoutPlace.length, aviso = avisoPlanoAsentamiento(lista, el, inf, plano);
      estado = T("app.it_already_has_a_plan_of_space", { nTaken: nOcup, nSpaces: nEsp }) +
        (es.withoutPlace.length ? " " + T("app.left_out_for_lack_of_room", { withoutPlace: es.withoutPlace.map((id) => { const x = es.pt.vivos.find((v) => v.id === id); return esc(x ? visibleName(lista, x) : id); }).join(", ") }) : "") +
        (aviso ? '</p><p class="notice">' + esc(aviso) : "");
    }
    return pintarEspacioFicha(lista, el) + "<h3>" + esc(titulo) + "</h3><p>" + estado + "</p>" +
      '<p><button type="button" data-st="' + (plano ? "abrir" : "generar") + '" data-list="' + esc(lista) + '" data-id="' + esc(el.id) + '"' +
      titleAttribute(plano ? T("app.opens_the_drawing_of_the_settlement") : T("app.draws_the_settlement_according_to_its")) + ">" +
      (plano ? T("app.open_the_plan_2") : T("app.generate_plan")) + "</button></p>";
  }

  function generarPlanoAsentamiento(lista, el) {
    const inf = infoAsentamiento(lista, el);
    if (!inf) return null;
    const AS = N.settlement;
    const cap = inf.def.capacidad ? App.game.capacity(lista, el, inf.def) : null;
    const plano = AS.generate(AS.params(inf.cfg, inf.tamano, inf.terreno), cap ? cap.max : 0);
    plano.tamano = inf.tamano;
    plano.terreno = inf.terreno;
    // Las fichas del jugador pasan al plano nuevo (si el plano es más chico, las que quedaban afuera van al borde).
    const viejo = AS.ofPlace(App.game.datos, el.id);
    if (viejo && (viejo.fichas || []).length) {
      const den = (v) => Math.min(plano.lado - 0.5, Math.max(0.5, v));
      plano.fichas = viejo.fichas.map((q) => Object.assign({}, q, { x: den(q.x), y: den(q.y) }));
      plano.fsig = viejo.fsig;
    }
    AS.save(App.game.datos, el.id, plano);
    espaciosDeAsentamiento(lista, el);   // los puntos de interés que ya estaban anotados se ubican en los espacios nuevos
    App.game.save();
    return plano;
  }

  // ---- Plano interior de un punto de interés (parte 3 de los planos de asentamientos; el motor está en js/interior.js, el paquete
  // dice qué habitaciones tiene cada tipo en `mapa.asentamiento.interiores` de la lista). Se guarda y se ve como un plano de mazmorra.
  // Devuelve { lista, def, cfg } (de la lista `lista`, o de la primera que lo tenga) o null.
  function configInteriores(lista) {
    for (const [lk, def] of Object.entries(App.content.estado.listas || {})) {
      if (lista && lk !== lista) continue;
      const cfg = def.mapa && def.mapa.asentamiento && def.mapa.asentamiento.interiores;
      if (cfg && cfg.tipos) return { lista: lk, def, cfg };
    }
    return null;
  }
  // ¿Puede tener plano interior? Los elementos en los que se ve el campo del tipo (ej. el tipo de punto de interés, solo en los
  // puntos de interés), salvo los que están dentro de una mazmorra o de otro interior (esos son una sala de ese plano).
  function puedeTenerInterior(lista, el) {
    const ci = configInteriores(lista);
    return !!(ci && N.interior && el && !padreConPlano(lista, el) && ci.def.campos && ci.def.campos[ci.cfg.campo] && visibleField(lista, ci.cfg.campo, withEffectiveFields(lista, el).campos));
  }
  // El asentamiento donde está un punto de interés (subiendo por «dentro de» hasta uno con tamaño), su plano y el edificio que ocupa.
  function edificioDe(lista, el) {
    const def = App.content.estado.listas[lista], dentro = (def.capacidad && def.capacidad.dentro) || "dentro";
    let padre = el, info = null;
    for (let i = 0; i < 6 && padre; i++) {
      const pid = String((padre.campos || {})[dentro] || "");
      padre = pid ? App.game.list(lista).find((x) => x.id === pid) : null;
      if (padre && (info = infoAsentamiento(lista, padre))) break;
    }
    if (!info) return { tamano: "" };
    const plano = N.settlement.ofPlace(App.game.datos, padre.id), n = plano && N.settlement.spaceOf(plano, el.id);
    const e = n && (plano.edificios || []).find((x) => x.destacado && x.espacio === n);
    return { tamano: info.tamano, plano, edificio: e || null };
  }

  function pintarInteriorFicha(lista, el) {
    if (!puedeTenerInterior(lista, el)) return "";
    const r = N.interior.ofPlace(App.game.datos, el.id);
    if (!r) return "<h3>" + T("app.floor_plan") + "</h3><p>" + T("app.it_has_none_yet_it_is_optional") + '</p><p><button type="button" data-int="generar" data-list="' + esc(lista) + '" data-id="' + esc(el.id) + '"' +
      titleAttribute(T("app.divides_the_building_into_rooms")) + ">" + T("app.generate_floor_plan") + "</button></p>";
    return "<h3>" + T("app.floor_plan") + "</h3><p>" + esc(r.resumen || "") + '</p><p><button type="button" data-int="abrir" data-list="' + esc(lista) + '" data-id="' + esc(el.id) + '">' + T("app.open_the_floor_plan") + "</button> " +
      '<button type="button" data-int="otro" data-list="' + esc(lista) + '" data-id="' + esc(el.id) + '"' + titleAttribute(T("app.rolls_another_interior_the_current_one")) + ">" + T("app.another_interior") + "</button></p>";
  }

  // Genera el interior (oculto, salvo la habitación de entrada) y anota en el diario lo de la entrada. Para cada habitación se corre
  // el procedimiento del paquete (nombre, cómo es, quién hay): lo de las demás va al diario al revelarlas.
  async function generarInterior(lista, el) {
    const ci = configInteriores(lista), I = N.interior, datos = App.game.datos;
    if (!ci || !I || App.busy) return null;
    const campos = withEffectiveFields(lista, el).campos;
    const tipo = String(campos[ci.cfg.campo] || "") || N.packs.valueFromNotes(ci.def, ci.cfg.campo, el.notas);
    const ed = edificioDe(lista, el), e = ed.edificio;
    I.remove(datos, el.id);
    const res = I.generate(datos, { nombre: visibleName(lista, el), lugar: el.id, cfg: ci.cfg, tipo, tamano: ed.tamano, w: e ? e.w : 1, h: e ? e.h : 1, front: e ? I.front(ed.plano, e) : 2 });
    if (!res) return null;
    const raiz = res.raiz, gen = raiz.gen, ui = App.engine.ui;
    const nHab = res.rooms.length;
    raiz.resumen = (tipo ? textoValorCampo(ci.def, ci.cfg.campo, tipo) + " · " : "") + nHab + (nHab === 1 ? " " + T("app.room") : " " + T("app.rooms")) + (res.pisos > 1 ? " " + T("app.on_floors", { floors: res.pisos }) : "");
    let entrada = null;
    App.busy = true;
    App.engine.ui = Object.assign({}, ui, { question: async () => null, context: async () => null });
    try {
      for (const h of res.rooms) {
        if (!ci.cfg.procedimiento || !App.content.procedimientos[ci.cfg.procedimiento]) break;
        const r = await App.engine.execute(ci.cfg.procedimiento, { habitacion: h.nombre, medidas: h.medidas, entrada: h.entrada, lugar: visibleName(lista, el), ficha_lista: lista, ficha_id: el.id });
        const x = { lineas: (r.lineas || []).filter((l) => l.tipo !== "ayuda"), rastro: { tiradas: r.tiradas || [], elegidos: r.elegidos || [] }, sugerencias: r.sugerencias || [] };
        if (h.g) Object.assign(gen.grupos[h.g - 1], x); else entrada = x;
      }
    } finally { App.engine.ui = ui; App.busy = false; }
    const lineas = [{ tipo: "mecanico", texto: T("app.floor_plan_of_you_come_in_through", { visibleName: visibleName(lista, el), summary: raiz.resumen }) }]
      .concat(entrada ? entrada.lineas : []);
    register({ tipo: "jugada", texto: "", interpretacion: T("app.enter_3", { visibleName: visibleName(lista, el) }), lineas, sugerencias: entrada ? entrada.sugerencias : [], rastro: entrada ? entrada.rastro : undefined, revelado: true,
      mazmorra: { actualAntes: raiz.id, creados: [], pasos: {}, despues: { [raiz.id]: raiz.cambios || 0 }, desde: {} } });
    App.game.save();
    return raiz;
  }

  function abrirInterior(lista, el) {
    const r = N.interior.ofPlace(App.game.datos, el.id);
    if (!r) return false;
    N.dungeon.state(App.game.datos).actual = r.id;
    App.dg = Object.assign(App.dg || {}, { zoomManual: false });
    dialogoMazmorra({ sel: null });
    return true;
  }

  // Clic en un punto de interés del plano del asentamiento: abre su interior; si no tiene, pregunta si generarlo (si no, abre su
  // ficha, y no vuelve a preguntar por ese lugar: queda en el plano del asentamiento, `noPreguntar`).
  async function clicPuntoDeInteres(lista, el, planoAs) {
    if (!puedeTenerInterior(lista, el)) { dialogoEditar(lista, el.id); return; }
    if (abrirInterior(lista, el)) return;
    const np = planoAs.noPreguntar = planoAs.noPreguntar || {};
    if (np[el.id] || !confirm(T("app.generate_the_floor_plan_of_ok_it", { visibleName: visibleName(lista, el) }))) {
      if (!np[el.id]) { np[el.id] = true; App.game.save(); }
      dialogoEditar(lista, el.id);
      return;
    }
    if (await generarInterior(lista, el)) abrirInterior(lista, el);
  }

  const AYUDA_FICHAS = T("app.tokens_can_always_be_dragged_to_delete");

  function dialogoAsentamiento(lista, id, op) {
    const el = App.game.list(lista).find((x) => x.id === id), inf = infoAsentamiento(lista, el);
    const st = App.st = Object.assign({ zoom: null }, App.st && App.st.id === id ? App.st : {}, { id, lista, msg: "" }, op || {});
    const plano = inf && N.settlement.ofPlace(App.game.datos, id);
    const reabrir = () => { if (App.game.list(lista).some((x) => x.id === id)) dialogoAsentamiento(lista, id); else return false; };
    if (!inf || !plano) { openSidePanel("asentamiento:" + id, T("app.plan"), '<div class="dlg-settlement"><h2>' + T("app.settlement_plan") + '</h2><p class="empty">' + T("app.this_place_has_no_plan") + "</p></div>", reabrir); return; }
    const nombre = visibleName(lista, el);
    const tamTxt = textoValorCampo(inf.def, inf.cfg.campo || "tamano", inf.tamano);
    const es = espaciosDeAsentamiento(lista, el), AS = N.settlement;
    const ocupan = {};
    for (const x of es.pt.vivos) { const n = AS.spaceOf(plano, x.id); if (n) ocupan[n] = visibleName(lista, x); }
    const nEsp = AS.spaceNumbers(plano).length, nOcup = Object.keys(ocupan).length;
    const sub = T("app.of_space_taken_by_points_of_interest", { sizeTxt: tamTxt, nTaken: nOcup, nSpaces: nEsp });
    const aviso = avisoPlanoAsentamiento(lista, el, inf, plano);
    const colores = Object.assign({}, inf.cfg.colores || {}, ((inf.cfg.terrenos || {})[plano.terreno] || {}).colores || {});
    const W = plano.lado * N.settlement.C, z = st.zoom || 1;
    const P = st.paneles = st.paneles || {};
    const h = '<div class="dlg-settlement with-canvas"><div class="map-head"><h2>' + esc(nombre) + '</h2><span class="muted">' + esc(sub) + "</span>" +
      '<span class="dg-group"><button type="button" data-st="otro" data-list="' + esc(lista) + '" data-id="' + esc(id) + '" title="' + T("app.rolls_a_new_plan_for_this_settlement") + '">' + T("app.another_plan") + "</button></span>" +
      '<span class="dg-group map-zoom"><button type="button" data-st="zoom" data-step="menos" title="' + T("app.zoom_out") + '" aria-label="' + T("app.zoom_out") + '">−</button> <span class="dg-zoom-txt">' + Math.round(z * 100) + '%</span> <button type="button" data-st="zoom" data-step="mas" title="' + T("app.zoom_in") + '" aria-label="' + T("app.zoom_in") + '">+</button> <button type="button" data-st="zoom" data-step="ajustar" title="' + T("app.show_the_whole_plan") + '">' + T("app.fit") + "</button></span></div>" +
      '<div class="map-panel" data-st-box="fichas"' + (P.fichas ? "" : " hidden") + ">" + panelFichasHtml('data-st="ficha-nueva"', T("app.in_the_square")) + "</div>" +
      '<div class="map-panel" data-st-box="piezas"' + (P.piezas ? "" : " hidden") + ">" + panelPiezasAsHtml() + "</div>" +
      '<div class="map-panel" data-st-box="ayuda"' + (P.ayuda ? "" : " hidden") + '><p class="help">' + esc(((inf.cfg.ayuda || "") + " " + AYUDA_FICHAS).trim()) + "</p></div>" +
      '<div class="map-panel" data-st-box="notas"' + (P.notas ? "" : " hidden") + ">" + (es.pt.vivos.length
        ? es.pt.vivos.map((x) => '<p class="st-pt-note"><b>' + esc(visibleName(lista, x)) + '</b><textarea class="dg-player-note" rows="2" data-st-note="' + esc(x.id) + '" data-list="' + esc(lista) + '" aria-label="' + T("app.notes_on", { visibleName: esc(visibleName(lista, x)) }) + '" placeholder="' + T("app.notes_on_2", { visibleName: esc(visibleName(lista, x)) }) + '">' + esc(x.notas || "") + "</textarea></p>").join("")
        : '<p class="empty">' + T("app.there_are_no_points_of_interest_yet") + "</p>") + "</div>" +
      (aviso ? '<p class="notice">' + esc(aviso) + "</p>" : "") +
      (st.pieza ? '<p class="dg-msg dg-place" role="status">' + (st.pieza.p.tipo === "terreno" ? T("app.tap_or_drag_on_the_plan_to") + " " : st.pieza.p.tipo === "elegir" ? T("app.tap_a_building_to_select_it") + " " : st.pieza.p.tipo === "quitar" ? T("app.tap_the_building_you_want_to_remove") + " " : T("app.tap_the_plan_where_this_goes") + " ") + "<b>" + esc(st.pieza.nombre) + '</b>. <button type="button" data-st="pieza-no">' + (st.pieza.p.tipo === "terreno" || st.pieza.p.tipo === "quitar" || st.pieza.p.tipo === "elegir" ? T("app.done") : T("app.cancel")) + "</button></p>" : "") +
      (st.msg ? '<p class="dg-msg" role="status">' + esc(st.msg) + "</p>" : "") +
      controlesObjetoAs(plano, st) +
      // Las fichas del jugador van encima del dibujo (dentro del mismo svg, para que se muevan y escalen con él).
      '<div class="st-canvas' + (st.pieza ? " st-placing" + (st.pieza.p.tipo === "terreno" ? " st-painting" : "") : "") + '">' + AS.svg(plano, { colores, titulo: nombre, subtitle: tamTxt, ancho: W * z, espacios: ocupan, highlight: st.highlight || 0 }).replace(/<\/svg>$/, marcoObjetoAs(plano, st.osel) + svgFichas(plano.fichas, AS.C, st.fsel) + "</svg>") + "</div></div>";
    const previo = $(".st-canvas"), pos = previo ? [previo.scrollLeft, previo.scrollTop] : null;
    openSidePanel("asentamiento:" + id, T("app.plan_2", { name: nombre }), h, reabrir, () => {
      $("#side-extra").innerHTML = [["fichas", T("app.tokens"), T("app.add_and_delete_player_tokens")], ["piezas", T("app.pieces"), T("app.paint_the_terrain_and_place_houses")], ["notas", T("app.notes"), T("app.notes_on_each_point_of_interest")], ["ayuda", T("app.help"), T("app.how_to_use_the_plan")]]
        .map(([c, t, tt]) => '<button type="button" data-st-panel="' + c + '" aria-pressed="' + (P[c] ? "true" : "false") + '" title="' + tt + '">' + t + "</button>").join("");
    });
    const nuevo = $(".st-canvas");
    if (nuevo && pos) { nuevo.scrollLeft = pos[0]; nuevo.scrollTop = pos[1]; }
    if (!st.zoom) ajustarAsentamiento();
  }

  // Piezas para el plano del asentamiento (pedido del jugador, 2026-12-13): el terreno se pinta; las construcciones se ponen y
  // después se eligen para moverlas o cambiarles el tamaño. Los nombres del terreno son los tipos de cuadrado que sabe dibujar el plano.
  function piezasAsentamiento() {
    return [
      [T("app.terrain"), [[".", T("app.grass")], ["=", T("app.street")], ["o", T("app.square")], ["~", T("app.water")], ["T", T("app.woods")], ["t", T("app.tree")], ["r", T("app.rock")], ["c", T("app.pond")]].map(([letra, n]) => ({ nombre: n, boton: n, p: { tipo: "terreno", letra } }))],
      [T("app.buildings"), [["casa", T("app.house")], ["carpa", T("app.tent")], ["espacio", T("app.point_of_interest")], ["cultivo", T("app.crops")], ["muelle", T("app.dock")]].map(([tipo, n]) => ({ nombre: n, boton: n, p: { tipo } }))],
      [T("app.tools"), [{ nombre: T("app.select"), boton: T("app.select_move_or_resize"), p: { tipo: "elegir" } }, { nombre: T("app.remove"), boton: T("app.remove"), p: { tipo: "quitar" } }]],
    ];
  }
  function panelPiezasAsHtml() {
    const arm = App.st && App.st.pieza, hist = App.asHist && App.st && App.asHist[App.st.id];
    return '<div class="dg-pieces">' + piezasAsentamiento().map(([grupo, ps], g) => '<p class="dg-bar"><b>' + esc(grupo) + "</b> " +
      ps.map((pz, i) => '<button type="button" data-st="pieza" data-g="' + g + '" data-i="' + i + '" aria-pressed="' + (arm && arm.nombre === pz.nombre ? "true" : "false") + '">' + esc(pz.boton) + "</button>").join(" ") + "</p>").join("") +
      '<p class="dg-bar"><button type="button" data-st="deshacer" title="' + T("app.undoes_the_last_thing_you_placed") + '"' + (hist && hist.length ? "" : " disabled") + ">" + T("app.undo") + "</button></p>" +
      '<details class="what-it-does"><summary>' + T("app.how_it_works") + '</summary><p class="help">' + T("app.terrain_is_painted_choose_it_and_tap") + "</p></details></div>";
  }
  const nombreObjetoAs = (ref, o) => ref.tipo === "cultivos" ? T("app.crops") : ref.tipo === "muelles" ? T("app.dock") : o.destacado ? T("app.space_point_of_interest", { space: o.espacio }) : o.forma === "carpa" ? T("app.tent") : T("app.house");
  // La construcción elegida: un marco en el dibujo y, arriba, los botones para moverla, cambiarle el tamaño o quitarla.
  function marcoObjetoAs(plano, ref) {
    const AS = N.settlement, o = ref && AS.object(plano, ref), C = AS.C;
    if (!o) return "";
    let x0 = o.x, y0 = o.y, x1 = o.x + (o.w || 1), y1 = o.y + (o.h || 1);
    if (ref.tipo === "muelles") { const v = AS.DIR[o.d], fx = o.x + v[0] * (o.largo || 1), fy = o.y + v[1] * (o.largo || 1); x0 = Math.min(o.x, fx); y0 = Math.min(o.y, fy); x1 = Math.max(o.x, fx) + 1; y1 = Math.max(o.y, fy) + 1; }
    return '<rect class="st-sel" x="' + (x0 * C - 2) + '" y="' + (y0 * C - 2) + '" width="' + ((x1 - x0) * C + 4) + '" height="' + ((y1 - y0) * C + 4) + '" fill="none" stroke="#c2362b" stroke-width="2.5" stroke-dasharray="6 4"/>';
  }
  function controlesObjetoAs(plano, st) {
    const AS = N.settlement, ref = st.osel, o = ref && AS.object(plano, ref);
    if (!o) return "";
    const ejeX = ref.tipo === "muelles" ? AS.DIR[o.d][0] !== 0 : null;
    return '<p class="dg-move st-chosen">' + T("app.move_2", { objectName: esc(nombreObjetoAs(ref, o)) }) + " " + [["◀", -1, 0, T("app.to_the_left")], ["▲", 0, -1, T("app.up")], ["▼", 0, 1, T("app.down")], ["▶", 1, 0, T("app.to_the_right")]].map(([t, dx, dy, tt]) => '<button type="button" data-st="omover" data-dx="' + dx + '" data-dy="' + dy + '" title="' + T("app.one_square", { tt }) + '" aria-label="' + T("app.move_3", { tt }) + '">' + t + "</button>").join("") +
      ' <span class="dg-size">' + T("app.size") + " " + [["+x", "x", 1], ["−x", "x", -1], ["+y", "y", 1], ["−y", "y", -1]].map(([t, eje, k]) => {
        const no = ejeX !== null && (eje === "x") !== ejeX;
        return '<button type="button" data-st="otamano" data-axis="' + eje + '" data-change="' + k + '"' + (no ? ' disabled title="' + T("app.this_dock_runs_along_the", { x: (ejeX ? T("app.width") : T("app.height")) }) + '"' : ' title="' + (ref.tipo === "muelles" ? (k > 0 ? T("app.one_square_longer") : T("app.one_square_shorter")) : k > 0 ? (eje === "x" ? T("app.one_square_wider_grows_to_the_right") : T("app.one_square_taller_grows_downwards")) : (eje === "x" ? T("app.one_square_narrower") : T("app.one_square_shorter_2"))) + '"') + ">" + t + "</button>";
      }).join("") + '</span> <button type="button" data-st="oquitar">' + T("app.remove") + '</button> <button type="button" data-st="olisto" title="' + T("app.deselects_it") + '">' + T("app.done") + "</button></p>";
  }
  // Un toque en el plano del asentamiento con una pieza elegida. El terreno se pinta en pintarAsentamiento (también arrastrando).
  function celdaAsentamiento(ev) {
    const svg = $(".st-canvas svg");
    if (!svg || !svg.getScreenCTM()) return null;
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [Math.floor(q.x / N.settlement.C), Math.floor(q.y / N.settlement.C)];
  }
  function pasoAsentamiento(plano) {
    const h = (App.asHist = App.asHist || {}), pila = (h[App.st.id] = h[App.st.id] || []);
    pila.push(N.settlement.snapshot(plano));
    if (pila.length > 30) pila.shift();
  }
  function usarPiezaAs(ev) {
    const AS = N.settlement, st = App.st, pl = st && AS.ofPlace(App.game.datos, st.id), pz = st && st.pieza, c = celdaAsentamiento(ev);
    if (!pl || !pz || !c) return;
    const [x, y] = c, repintar = (op) => dialogoAsentamiento(st.lista, st.id, op);
    if (pz.p.tipo === "elegir") { const ref = AS.objectAt(pl, x, y); repintar({ osel: ref, msg: ref ? "" : T("app.there_is_no_building_there") }); return; }
    if (pz.p.tipo === "quitar") {
      const ref = AS.objectAt(pl, x, y);
      if (!ref) { repintar({ msg: T("app.there_is_no_building_there") }); return; }
      const nom = nombreObjetoAs(ref, AS.object(pl, ref));
      pasoAsentamiento(pl); AS.removeObject(pl, ref); App.game.save();
      repintar({ osel: null, msg: T("app.removed", { nm2: nom.toLowerCase() }) });
      return;
    }
    pasoAsentamiento(pl);
    const r = AS.place(pl, pz.p, x, y);
    if (r.error) { App.asHist[st.id].pop(); repintar({ msg: r.error }); return; }
    App.game.save();
    repintar({ pieza: null, osel: r.ref, msg: T("app.done_use_the_buttons_above_the_plan", { name: pz.nombre.toLowerCase() }) });
  }

  // El texto de un valor de un campo con opciones (ej. «pueblo» → «Pueblo»); si no está entre las opciones, el valor tal cual.
  function textoValorCampo(def, campo, valor) {
    const d = def && def.campos && def.campos[campo];
    const v = d && (d.valores || []).find((x) => U.isObject(x) && String(x.id) === String(valor));
    return v ? String(v.texto || valor) : String(valor || "");
  }

  function ajustarAsentamiento() {
    const l = $(".st-canvas"), sv = l && l.querySelector("svg");
    if (!sv || !App.st) return;
    const vb = sv.viewBox.baseVal;
    const z = Math.min(2, Math.max(0.2, Math.min((l.clientWidth - 4) / vb.width, (l.clientHeight - 4) / vb.height)));
    dialogoAsentamiento(App.st.lista, App.st.id, { zoom: z });
  }

  function pintarPlanoMazmorraFicha(lista, el) {
    const def = App.content.estado.listas[lista], cond = def && def.mapa && def.mapa.mazmorra;
    if (!cond || !N.dungeon || !(cond.valores || []).includes(String((el.campos || {})[cond.campo] || ""))) return "";
    const m = N.dungeon.ofPlace(App.game.datos, el, false);
    const n = m ? m.elementos.length : 0;
    return "<h3>" + T("app.dungeon_plan") + "</h3><p>" + (n ? T("app.room_s_corridor_s_or_staircase_s", { n }) : T("app.nothing_has_been_drawn_yet")) + " " + T("app.room_and_corridor_rolls_are_drawn_here") + "</p>" +
      '<p><button type="button" data-dg="ficha" data-list="' + esc(lista) + '" data-id="' + esc(el.id) + '">' + T("app.open_the_plan_3") + "</button></p>";
  }

  // ---- Puntos de interés en una mazmorra (pedido del jugador, 2026-12-16): un lugar «dentro» de una mazmorra (o de un punto de
  // interés con plano interior) se liga a una de sus salas, pasillos o escaleras (el motor lo guarda en el elemento, ver
  // N.mazmorra.ligarPunto). El paquete dice qué datos lleva el lugar en `mapa.mazmorra.puntos` de la lista: `campos` (ej. el
  // tipo de lugar) y `dentro` (el campo que nombra el lugar de afuera).
  function configPuntosMz(lista) {
    const def = App.content.estado.listas[lista], p = def && def.mapa && def.mapa.mazmorra && def.mapa.mazmorra.puntos;
    return p ? { campos: p.campos || {}, dentro: p.dentro || (def.capacidad && def.capacidad.dentro) || "dentro" } : null;
  }
  // El plano de entrada de un lugar de afuera: el de su mazmorra (según `mapa.mazmorra`) o su plano interior. null si no tiene.
  function planoDePadre(lista, padre) {
    if (!padre || !N.dungeon) return null;
    const datos = App.game.datos, def = App.content.estado.listas[lista], cond = def && def.mapa && def.mapa.mazmorra;
    const esMz = cond && (cond.valores || []).includes(String(withEffectiveFields(lista, padre).campos[cond.campo] || ""));
    return N.dungeon.planOfPlace(datos, padre.id) || (esMz ? N.dungeon.ofPlace(datos, padre, false) : null);
  }
  // El lugar de afuera (el de «dentro») de un elemento, y su plano, si lo tiene: { padre, plano } o null.
  function padreConPlano(lista, el) {
    const cfg = configPuntosMz(lista);
    const pid = cfg && el ? String((el.campos || {})[cfg.dentro] || "") : "", padre = pid && App.game.list(lista).find((x) => x.id === pid);
    const plano = padre && planoDePadre(lista, padre);
    return plano ? { parentItem: padre, plano } : null;
  }
  // Un lugar recién anotado mientras estás en una mazmorra (el último lugar mencionado, `antes`, es la mazmorra o algo ligado a
  // ella): queda dentro de la mazmorra, con los datos de `mapa.mazmorra.puntos`, y ligado a donde «Estás acá». Si ya trae
  // otro tipo u otro «dentro», no se toca. Devuelve «S2 de «Cueva»» (para el aviso) o "".
  function linkIfInDungeon(lista, el, antes) {
    const cfg = configPuntosMz(lista), MZ = N.dungeon, datos = App.game.datos;
    if (!cfg || !el || !antes || antes.id === el.id) return "";
    const ligado = MZ.pointOf(datos, antes.id);
    const raiz = MZ.root(datos, planoDePadre(lista, antes) || (ligado && ligado.mapa));
    const a = raiz && raiz.aqui, mapa = a && MZ.find(datos, a.mapa), aquiId = mapa && MZ.here(datos, mapa);
    if (!aquiId || !raiz.lugar) return "";
    const campos = el.campos || {}, libre = (k, v) => !String(campos[k] || "") || String(campos[k]) === String(v);
    if (!Object.entries(cfg.campos).every(([k, v]) => libre(k, v)) || !libre(cfg.dentro, raiz.lugar)) return "";
    App.game.edit(lista, el.id, { campos: Object.assign({}, campos, cfg.campos, { [cfg.dentro]: raiz.lugar }) });
    MZ.linkPoint(datos, el.id, mapa.id, aquiId);
    const e = mapa.elementos.find((x) => x.id === aquiId);
    return (e ? e.etiqueta : "") + " " + T("app.of_3", { name: raiz.nombre.replace(/ · .*$/, "") });
  }
  // Los lugares (vivos) ligados a un elemento del plano: [{ lista, el }].
  function puntosDelElemento(e) {
    const ids = (e && e.puntos) || [], r = [];
    if (!ids.length) return r;
    for (const lk of Object.keys(App.content.estado.listas)) for (const x of App.game.list(lk)) if (ids.includes(x.id) && !x.cerrado) r.push({ lista: lk, el: x });
    return r;
  }
  // En la ficha de un punto de interés dentro de una mazmorra: en qué sala está, y para cambiarla.
  function pintarSalaFicha(lista, el) {
    const pp = padreConPlano(lista, el);
    if (!pp) return "";
    const MZ = N.dungeon, datos = App.game.datos, raiz = MZ.root(datos, pp.plano), interior = !!raiz.interior;
    const titulo = "<h3>" + (interior ? T("app.room_2") : T("app.room_3")) + " " + T("app.on_the_plan_of", { visibleName: esc(visibleName(lista, pp.parentItem)) }) + "</h3>";
    const p = MZ.pointOf(datos, el.id), mio = p && MZ.root(datos, p.mapa) === raiz ? p.mapa.id + "|" + p.el.id : "";
    const niveles = MZ.levels(datos, raiz), varios = niveles.length > 1;
    const nombreNivel = (n) => interior ? N.interior.floorName(n) : MZ.levelName(n);
    const tipo = { sala: interior ? T("app.room") : T("app.room_4"), pasillo: T("app.corridor"), escalera: T("app.stairs") };
    let opciones = '<option value=""' + (mio ? "" : " selected") + ">" + T("app.none_2") + "</option>";
    for (const m of niveles) {
      const vis = MZ.view(datos, m), els = vis.elementos.filter((e) => !e.off && !e.sigue);
      if (mio && mio.startsWith(m.id + "|") && !els.some((e) => m.id + "|" + e.id === mio)) els.push(p.el);
      if (!els.length) continue;
      const ops = els.map((e) => '<option value="' + esc(m.id + "|" + e.id) + '"' + (m.id + "|" + e.id === mio ? " selected" : "") + ">" + esc(e.etiqueta + " (" + tipo[e.tipo] + ")") + "</option>").join("");
      opciones += varios ? '<optgroup label="' + esc(nombreNivel(m.nivel || 0).replace(/^./, (c) => c.toUpperCase())) + '">' + ops + "</optgroup>" : ops;
    }
    return titulo + '<p class="muted"><small>' + (el.cerrado ? T("app.crossed_out_it_is_no_longer_shown") + " " : "") + T("app.shown_in_gold_on_the_plan_choose") + "</small></p>" +
      '<p><select data-dg-point-of="' + esc(el.id) + '" aria-label="' + T("app.room_on_the_plan") + '">' + opciones + "</select> " +
      (mio ? '<button type="button" data-dg="ver-punto" data-id="' + esc(el.id) + '">' + T("app.see_on_the_plan_2") + "</button>" : "") + "</p>";
  }

  // En la ficha de un elemento: lo que está «dentro» de él, o sea todo elemento de cualquier lista cuyo campo
  // apunta a este (Lugares → «Dentro de», PNJs → «Lugar», etc.). Cada uno es un link a su ficha.
  function pintarContenidoFicha(lista, el) {
    const defLista = App.content.estado.listas[lista];
    const cap = defLista && defLista.capacidad ? App.game.capacity(lista, el, defLista) : null;
    const capHtml = cap ? "<h3>" + T("app.of_4", { text: esc(defLista.capacidad.texto || T("app.capacity")), used: cap.usados, max: cap.max }) + "</h3><p class=\"muted\"><small>" +
      (cap.llena ? T("app.it_is_full_to_add_another_first") : T("app.left_the_ones_you_cross_out_no", { free: cap.libres })) + "</small></p>" : "";
    const grupos = [];
    for (const [lk, def] of Object.entries(App.content.estado.listas)) {
      for (const [campo, d] of Object.entries(def.campos || {})) {
        if (d.lista !== lista) continue;
        const items = App.game.list(lk).filter((x) => {
          if (lk === lista && x.id === el.id) return false;
          const v = (x.campos || {})[campo];
          return Array.isArray(v) ? v.includes(el.id) : v === el.id;
        });
        if (items.length) grupos.push({ lk, campo, texto: d.texto || campo, items });
      }
    }
    if (!grupos.length) return capHtml;
    return capHtml + "<h3>" + T("app.inside", { visibleName: esc(visibleName(lista, el)) }) + "</h3>" + grupos.map((g) =>
      '<p class="muted"><small>' + esc(textoLista(g.lk)) + " · " + esc(g.texto) + "</small></p><ul>" +
      g.items.map((x) => '<li><a href="#" class="mention tag" data-see-tag="' + esc(g.lk) + '" data-id="' + esc(x.id) + '" title="' + T("app.open_the_sheet") + '">' + esc(visibleName(g.lk, x)) + "</a></li>").join("") + "</ul>").join("");
  }

  function dialogoEditar(lista, id) {
    const el = App.game.list(lista).find((x) => x.id === id);
    if (!el) return false;
    const def = App.content.estado.listas[lista];
    if (!def) return false;
    const reg0 = def.registro;
    const reg = reg0 && reg0.texto ? reg0 : null;
    const nombre = visibleName(lista, el);
    const msg = App.side.msgFicha === lista + ":" + id ? '<p class="sheet-msg" role="status">' + T("app.saved") + "</p>" : "";
    App.side.msgFicha = null;
    openSidePanel("ficha:" + lista + ":" + id, nombre, '<h2 class="sheet-title' + (el.cerrado ? " closed" : "") + '"><span class="name">' + esc(nombre) + '</span> <small class="muted">' + esc(def.texto || lista) + (el.cerrado ? " · " + T("app.crossed_out_3") : "") + "</small></h2>" + msg + (el.escena || el.diario ? '<p class="muted"><small>' + T("app.appeared_in_scene", { scene: esc(el.escena || "?"), journalLink: journalLink(el.diario, el.escena) }) + "</small></p>" : "") + '<form id="edit-form" data-list="' + esc(lista) + '" data-id="' + esc(id) + '">' +
      "<label>" + T("app.name") + '<input name="nombre" value="' + esc(el.nombre) + '" required></label>' +
      selectableFields(lista).map(([k, d]) => d.tipo === "varios" || d.tipo === "relaciones" ? fieldSelect(k, d, (el.campos || {})[k], "", false, { lista, id }) : "<label" + (visibleField(lista, k, el.campos) ? "" : " hidden") + ">" + esc(d.texto || k) + fieldSelect(k, d, effectiveValue(lista, el.campos, k), showAttr(lista, k, el.campos), false, { lista, id }) + "</label>" + whatValuesDo(d)).join("") +
      "<label>" + T("app.notes") + '<textarea name="notas" rows="3">' + esc(el.notas) + "</textarea></label>" +
      renderInJournal(lista, el) +
      '<button class="primary">' + T("app.save") + '</button> <button type="button" data-remove-item>' + T("app.delete_for_good") + "</button></form>" +
      pintarAccionesFicha(lista, el) + (reg ? pintarRegistro(lista, el, reg) : "") + pintarContenidoFicha(lista, el) + pintarPlanoFicha(lista, el) + pintarConexionesFicha(lista, el) + renderNamingNotes(lista, el),
      () => dialogoEditar(lista, id));
  }

  // Al tildar a alguien en un campo «varios» (aliados, enemigos…), ofrece tildar también al revés: en la ficha del otro,
  // el campo equivalente (mismo nombre, o mismo tipo de conexión) para el elemento que se está editando.
  // En un campo «relaciones» (un nivel con cada uno), ofrece el mismo nivel del otro lado (accion "fijar"); volver al nivel
  // por defecto solo se ofrece si del otro lado estaba igual que acá. Con `soloUnLado` (revisar toda la partida), solo lo
  // que del otro lado está sin dato: las relaciones distintas de cada lado pueden ser a propósito.
  function reciprocosRelaciones(lista, id, k, d, antes, despues, soloUnLado) {
    const defs = App.content.estado.listas, res = [];
    const pre = U.isObject(antes[k]) ? antes[k] : {}, act = U.isObject(despues[k]) ? despues[k] : {};
    const def0 = String(d.defecto || "");
    const ids = Array.from(new Set(Object.keys(pre).concat(Object.keys(act))));
    const yo = App.game.list(lista).find((x) => x.id === id) || {};
    for (const l of d.listas || []) {
      const dl = (defs[l] && defs[l].campos) || {};
      const ck = dl[k] && dl[k].tipo === "relaciones" && (dl[k].listas || []).includes(lista) ? k
        : Object.keys(dl).find((x) => dl[x].tipo === "relaciones" && (dl[x].listas || []).includes(lista)) || null;
      if (!ck) continue;
      const d0 = String(dl[ck].defecto || "");
      for (const nid of ids) {
        const viejo = relationLevel(d, pre, nid), nuevo = relationLevel(d, act, nid);
        if (viejo === nuevo) continue;
        const t = App.game.list(l).find((x) => x.id === nid);
        if (!t || (l === lista && nid === id) || (nuevo !== def0 && t.cerrado)) continue;
        const actual = relationLevel(dl[ck], (t.campos || {})[ck], id);
        if (actual === nuevo || (nuevo === def0 && actual !== viejo) || (soloUnLado && actual !== d0)) continue;
        res.push({ lista: l, id: nid, campo: ck, accion: "fijar", valor: nuevo, nivel: levelText(dl[ck], nuevo), texto: dl[ck].texto || ck, nombre: visibleName(l, t), origen: id, nombreOrigen: visibleName(lista, yo) });
      }
    }
    return res;
  }

  function reciprocosPosibles(lista, id, antes, despues, soloUnLado) {
    const defs = App.content.estado.listas;
    const res = [];
    for (const [k, d] of Object.entries((defs[lista] && defs[lista].campos) || {})) {
      if (d.tipo === "relaciones") { res.push(...reciprocosRelaciones(lista, id, k, d, antes, despues, soloUnLado)); continue; }
      if (d.tipo !== "varios") continue;
      const previos = Array.isArray(antes[k]) ? antes[k] : [];
      const actuales = Array.isArray(despues[k]) ? despues[k] : [];
      const cambios = actuales.filter((x) => previos.indexOf(x) < 0).map((x) => [x, "agregar"])
        .concat(previos.filter((x) => actuales.indexOf(x) < 0).map((x) => [x, "quitar"]));
      for (const l of d.listas || []) {
        const dl = (defs[l] && defs[l].campos) || {};
        let ck = dl[k] && dl[k].tipo === "varios" && (dl[k].listas || []).includes(lista) ? k : null;
        if (!ck && d.conexion) ck = Object.keys(dl).find((x) => dl[x].tipo === "varios" && (dl[x].listas || []).includes(lista) && dl[x].conexion && dl[x].conexion.tipo === d.conexion.tipo) || null;
        if (!ck) continue;
        for (const [nid, accion] of cambios) {
          const t = App.game.list(l).find((x) => x.id === nid);
          if (!t || (accion === "agregar" && t.cerrado) || (l === lista && nid === id)) continue;
          const ya = (t.campos || {})[ck];
          const esta = Array.isArray(ya) && ya.includes(id);
          if ((accion === "agregar") === esta) continue;   // del otro lado ya coincide
          res.push({ lista: l, id: nid, campo: ck, accion, texto: dl[ck].texto || ck, nombre: visibleName(l, t), origen: id, nombreOrigen: visibleName(lista, App.game.list(lista).find((x) => x.id === id) || {}) });
        }
      }
    }
    return res;
  }

  // Revisa toda la partida: lo que está tildado de un lado y falta del otro (como si cada ficha se guardara de nuevo).
  function desparejados() {
    const res = [];
    for (const lk of Object.keys(App.content.estado.listas)) {
      for (const e of App.game.list(lk)) {
        if (e.cerrado) continue;
        res.push(...reciprocosPosibles(lk, e.id, {}, e.campos || {}, true));
      }
    }
    return res;
  }

  function dialogoRevisarEmparejados() {
    const recip = desparejados();
    if (!recip.length) { openDialog("<h2>" + T("app.check_matching_relationships") + '</h2><p class="help">' + T("app.everything_matches_there_are_no_one") + '</p><button type="button" data-close-dialog>' + T("app.close") + "</button>"); return; }
    openDialog("<h2>" + T("app.check_matching_relationships") + '</h2><form id="reciprocal-form" data-list="" data-id="">' +
      '<p class="help">' + T("app.these_relationships_are_only_on_one") + "</p>" +
      recip.map((r) => '<label class="several-op"><input type="checkbox" name="recip" checked value="' + esc(JSON.stringify([r.lista, r.id, r.campo, r.accion, r.origen, r.valor])) + '"> ' +
        T("app.on_the_sheet_of", { name: esc(r.nombre) }) + " " + (r.accion === "fijar" ? T("app.mark_as_in", { originName: esc(r.nombreOrigen), level: esc(r.nivel), text: esc(r.texto) })
          : T("app.add_to_2", { originName: esc(r.nombreOrigen), text: esc(r.texto) })) + "</label>").join("") +
      '<div class="row"><button class="primary">' + T("app.update") + '</button> <button type="button" data-close-dialog>' + T("app.leave_it_as_it_is") + "</button></div></form>");
  }

  function dialogoReciprocos(lista, id, recip) {
    const el = App.game.list(lista).find((x) => x.id === id);
    const yo = el ? visibleName(lista, el) : T("app.this_element");
    openDialog("<h2>" + T("app.apply_the_change_to_the_other_sheet") + '</h2><form id="reciprocal-form" data-list="' + esc(lista) + '" data-id="' + esc(id) + '">' +
      '<p class="help">' + T("app.you_changed_the_relationships_or", { self: esc(yo) }) + "</p>" +
      recip.map((r) => '<label class="several-op"><input type="checkbox" name="recip" checked value="' + esc(JSON.stringify([r.lista, r.id, r.campo, r.accion, null, r.valor])) + '"> ' +
        T("app.on_the_sheet_of", { name: esc(r.nombre) }) + " " + (r.accion === "fijar" ? T("app.mark_as_in_2", { self: esc(yo), level: esc(r.nivel), text: esc(r.texto) }) : r.accion === "agregar" ? T("app.add_to_3", { self: esc(yo), text: esc(r.texto) }) : T("app.remove_from", { self: esc(yo), text: esc(r.texto) })) + "</label>").join("") +
      '<div class="row"><button class="primary">' + T("app.update") + '</button> <button type="button" data-close-dialog>' + T("app.leave_it_as_it_is") + "</button></div></form>");
  }

  // ---------- Conexiones: el mapa mental de la partida ----------
  // Une elementos de las listas (PNJs, lugares, hilos, PJs…) con una intensidad de 1 a 5 y un tipo. La lógica está en
  // js/conexiones.js; acá solo se dibuja y se editan. Sirve, por ejemplo, para pensar «el PNJ más lógico» para algo:
  // se ven los vecinos de un elemento ordenados por intensidad, y «Elegir uno» tira un dado ponderado por esa intensidad.

  const CX = N.connections;
  const COLORES_LISTA = ["#d08a5a", "#7fc4e4", "#9ad07f", "#d9c35f", "#c79be0", "#e08f9c", "#8fd1c4"];

  function claveRef(r) { return r.lista + ":" + r.id; }
  function leerRef(t) { const i = String(t || "").indexOf(":"); return i < 0 ? null : { lista: t.slice(0, i), id: t.slice(i + 1) }; }
  function nombreRef(r) {
    const el = CX.item(App.game, r);
    return el ? visibleName(r.lista, el) : T("app.deleted");
  }
  function textoLista(l) { const d = App.content.estado.listas[l]; return (d && d.texto) || l; }
  function colorLista(l) { return COLORES_LISTA[Math.max(0, Object.keys(App.content.estado.listas).indexOf(l)) % COLORES_LISTA.length]; }
  function points(f) { return "●".repeat(f) + "○".repeat(CX.MAX_STRENGTH - f); }

  function todasConexiones() { return CX.all(App.game, App.content); }

  // Todos los elementos que se pueden conectar, agrupados por lista, como <option value="lista:id">.
  function opcionesElementos(seleccionado, excluir) {
    let h = "";
    for (const [lk, def] of Object.entries(App.content.estado.listas)) {
      const items = App.game.list(lk).filter((e) => !e.cerrado && !(excluir && excluir.lista === lk && excluir.id === e.id));
      if (!items.length) continue;
      h += '<optgroup label="' + esc(def.texto || lk) + '">' + items.map((e) => '<option value="' + esc(lk + ":" + e.id) + '"' + (lk + ":" + e.id === seleccionado ? " selected" : "") + ">" + esc(visibleName(lk, e)) + "</option>").join("") + "</optgroup>";
    }
    return h;
  }

  function renderConnectionsSection() {
    if (searchWords().length) return "";
    const todas = todasConexiones();
    const cont = '<p class="help">' + (todas.length ? T("app.connection_s_between_elements", { nAll: todas.length }) : T("app.there_are_no_connections_yet")) + " " + T("app.they_are_made_on_the_map_or") + "</p>" +
      '<button type="button" data-cn="abrir" title="' + T("app.see_the_mind_map_connect_elements_and") + '">' + T("app.open_the_relationship_map") + "</button> " +
      '<button type="button" data-cn="emparejar" title="' + T("app.looks_for_one_sided_relationships") + '">' + T("app.check_matching_relationships") + "</button>";
    return panelSection("conexiones", T("app.connections"), cont, { cls: "conexiones", plegada: true, resumen: todas.length ? String(todas.length) : "",
      titulo: T("app.mind_map_which_elements_are_related") });
  }

  // En la ficha de un elemento: sus conexiones más fuertes y un acceso al mapa.
  function pintarConexionesFicha(lista, el) {
    const nodo = { lista, id: el.id };
    const vec = CX.neighbors(todasConexiones(), nodo, nombreRef);
    return "<h3>" + T("app.connections") + "</h3>" + (vec.length
      ? '<ul class="cn-sheet">' + vec.slice(0, 8).map((v) => '<li><span class="cn-points" title="' + esc(CX.STRENGTH_NAMES[v.conexion.fuerza]) + '">' + points(v.conexion.fuerza) + "</span> " + esc(nombreRef(v.con)) +
        (v.conexion.tipo ? ' <small class="muted">' + esc(v.conexion.tipo) + "</small>" : "") + "</li>").join("") + (vec.length > 8 ? '<li class="muted">' + T("app.and_more", { x: (vec.length - 8) }) + "</li>" : "") + "</ul>"
      : '<p class="empty">' + T("app.no_connections_yet") + "</p>") +
      '<p><button type="button" data-cn="abrir" data-list="' + esc(lista) + '" data-id="' + esc(el.id) + '">' + T("app.open_the_relationship_map") + "</button></p>";
  }

  // Posiciones del mapa centrado: el elemento al medio, sus vecinos en un óvalo y, con dos saltos, los vecinos de los vecinos.
  function disponerCentro(centro, todas, prof) {
    const W = 760, H = 560, cx = W / 2, cy = H / 2;
    const pos = new Map();
    pos.set(claveRef(centro), { ref: centro, x: cx, y: cy, centro: true });
    const v1 = CX.neighbors(todas, centro, nombreRef).slice(0, 18);
    const n = v1.length;
    v1.forEach((v, i) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, n);
      pos.set(claveRef(v.con), { ref: v.con, x: cx + 190 * Math.cos(ang), y: cy + 130 * Math.sin(ang), ang });
    });
    if (prof >= 2) {
      let total = 0;
      for (const p of Array.from(pos.values()).filter((q) => !q.centro)) {
        const hijos = CX.neighbors(todas, p.ref, nombreRef).filter((v) => !pos.has(claveRef(v.con))).slice(0, 5);
        hijos.forEach((v, j) => {
          if (total >= 24 || pos.has(claveRef(v.con))) return;
          total++;
          const ang = p.ang + (j - (hijos.length - 1) / 2) * (0.5 / Math.max(1, Math.sqrt(n / 3)));
          pos.set(claveRef(v.con), { ref: v.con, x: cx + 320 * Math.cos(ang), y: cy + 225 * Math.sin(ang), ang });
        });
      }
    }
    for (const p of pos.values()) { p.x = Math.min(W - 70, Math.max(70, p.x)); p.y = Math.min(H - 25, Math.max(25, p.y)); }
    return { W, H, pos };
  }

  // Todo el mapa: un reparto simple por fuerzas (se atraen los conectados, se rechazan todos). Determinista: sin azar.
  function disponerTodo(todas) {
    const W = 760, H = 560;
    const nodos = new Map();
    for (const c of todas) for (const r of [c.a, c.b]) if (!nodos.has(claveRef(r))) nodos.set(claveRef(r), { ref: r });
    const lista = Array.from(nodos.values());
    lista.forEach((p, i) => { const ang = (2 * Math.PI * i) / lista.length; p.x = W / 2 + 230 * Math.cos(ang); p.y = H / 2 + 170 * Math.sin(ang); });
    for (let it = 0; it < 220; it++) {
      for (const p of lista) { p.fx = 0; p.fy = 0; }
      for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
        const a = lista[i], b = lista[j];
        let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < 1) { dx = 1; dy = 0; d2 = 1; }
        const d = Math.sqrt(d2), f = 5200 / d2;
        a.fx += (dx / d) * f; a.fy += (dy / d) * f; b.fx -= (dx / d) * f; b.fy -= (dy / d) * f;
      }
      for (const c of todas) {
        const a = nodos.get(claveRef(c.a)), b = nodos.get(claveRef(c.b));
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = (d - 110) * 0.012 * c.fuerza;
        a.fx += (dx / d) * f; a.fy += (dy / d) * f; b.fx -= (dx / d) * f; b.fy -= (dy / d) * f;
      }
      for (const p of lista) {
        p.fx += (W / 2 - p.x) * 0.004; p.fy += (H / 2 - p.y) * 0.004;
        p.x = Math.min(W - 70, Math.max(70, p.x + Math.max(-12, Math.min(12, p.fx))));
        p.y = Math.min(H - 25, Math.max(25, p.y + Math.max(-12, Math.min(12, p.fy))));
      }
    }
    return { W, H, pos: nodos };
  }

  function recorte(t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1) + "…" : t; }

  function svgConexiones(dis, todas, centro) {
    // Se encuadra a lo que hay (con un mínimo), para que pocos elementos no queden chicos en el lienzo.
    const ps = Array.from(dis.pos.values());
    const x0 = Math.min(...ps.map((p) => p.x)) - 90, x1 = Math.max(...ps.map((p) => p.x)) + 90;
    const y0 = Math.min(...ps.map((p) => p.y)) - 40, y1 = Math.max(...ps.map((p) => p.y)) + 40;
    const vw = Math.max(420, x1 - x0), vh = Math.max(300, y1 - y0);
    let s = '<svg class="cn-map" viewBox="' + ((x0 + x1) / 2 - vw / 2).toFixed(0) + " " + ((y0 + y1) / 2 - vh / 2).toFixed(0) + " " + vw.toFixed(0) + " " + vh.toFixed(0) + '" role="img" aria-label="' + T("app.relationship_map") + '">';
    for (const c of todas) {
      const a = dis.pos.get(claveRef(c.a)), b = dis.pos.get(claveRef(c.b));
      if (!a || !b) continue;
      const color = CX.colorOfType(c.tipo), grosor = 1 + c.fuerza * 1.6;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      s += '<g class="cn-line"><title>' + esc(T("app.intensity", { refName: nombreRef(c.a), refName2: nombreRef(c.b), type: (c.tipo || T("app.no_type")), strength: c.fuerza, x: CX.STRENGTH_NAMES[c.fuerza] })) + "</title>" +
        '<line x1="' + a.x.toFixed(1) + '" y1="' + a.y.toFixed(1) + '" x2="' + b.x.toFixed(1) + '" y2="' + b.y.toFixed(1) + '" stroke="' + color + '" stroke-width="' + grosor.toFixed(1) + '" stroke-linecap="round" opacity=".8"/>' +
        '<text x="' + mx.toFixed(1) + '" y="' + (my + 4).toFixed(1) + '" class="cn-strength" text-anchor="middle">' + c.fuerza + "</text></g>";
    }
    for (const p of dis.pos.values()) {
      const t = recorte(nombreRef(p.ref), 20), w = Math.max(60, t.length * 7.4 + 18);
      const es = centro && claveRef(centro) === claveRef(p.ref);
      s += '<g class="cn-node' + (es ? " center" : "") + '" data-cn-node="' + esc(claveRef(p.ref)) + '" tabindex="0"><title>' + esc(T("app.click_to_center", { listCaption: textoLista(p.ref.lista), refName: nombreRef(p.ref) })) + "</title>" +
        '<rect x="' + (p.x - w / 2).toFixed(1) + '" y="' + (p.y - 13).toFixed(1) + '" width="' + w.toFixed(1) + '" height="26" rx="13" stroke="' + colorLista(p.ref.lista) + '" stroke-width="' + (es ? 3 : 1.8) + '"/>' +
        '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 4.5).toFixed(1) + '" text-anchor="middle">' + esc(t) + "</text></g>";
    }
    return s + "</svg>";
  }

  function elementoPorDefecto(todas) {
    const cuenta = new Map();
    for (const c of todas) for (const r of [c.a, c.b]) cuenta.set(claveRef(r), (cuenta.get(claveRef(r)) || 0) + 1);
    let mejor = null;
    for (const [k, n] of cuenta) if (!mejor || n > mejor.n) mejor = { k, n };
    if (mejor) return leerRef(mejor.k);
    for (const lk of Object.keys(App.content.estado.listas)) { const e = App.game.list(lk).find((x) => !x.cerrado); if (e) return { lista: lk, id: e.id }; }
    return null;
  }

  // ---- Mapa de mazmorra ----
  // El dibujo y las reglas de colocación están en js/mazmorra.js; acá solo se pinta el plano y se atienden los clics.
  const MZ_C = 32;   // lado de un cuadrado en el dibujo

  // Estilo del dibujo del plano: «piedra» (paredes de bloques) o «cueva» (borde irregular, rayado por fuera). Lo dice el paquete en
  // `mapa.mazmorra.estilos: { campo, valores: { valor del campo: estilo }, defecto }`, según la ficha del lugar del plano; sin eso, piedra.
  function estiloMazmorra(mapa) {
    if (N.interior && N.interior.is(App.game.datos, mapa)) return "interior";   // el plano interior de un punto de interés
    const l = lugarDeMazmorra(mapa), def = l && App.content.estado.listas[l.lista];
    const cfg = def && def.mapa && def.mapa.mazmorra && def.mapa.mazmorra.estilos;
    if (!cfg) return "piedra";
    const v = l.el ? String(withEffectiveFields(l.lista, l.el).campos[cfg.campo] || "") : "";
    return ((cfg.valores || {})[v] || cfg.defecto) === "cueva" ? "cueva" : "piedra";
  }

  // Metros por cuadrado: 3 en las mazmorras; en el plano interior de un punto de interés, lo que dice el paquete (ej. 1,5).
  function escalaMazmorra(mapa) {
    const r = mapa && N.dungeon.root(App.game.datos, mapa);
    return (r && r.interior && Number(r.interior.escala)) || 3;
  }
  const metrosMz = (n, esc) => N.language.decimal(Math.round(n * esc * 10) / 10);

  // `op.compacto`: versión chica para el diario (sin clics ni zoom); `op.desde`: los elementos con id desde ahí se resaltan (lo que puso la tirada).
  let mzSeq = 0;
  // Fichas del jugador sobre un plano (el de la mazmorra o el del asentamiento): `C`, lado de un cuadrado en el dibujo (el tamaño
  // de la ficha va en proporción al cuadrado de la mazmorra); `fsel`, la elegida; `compacto`, sin poder tocarlas (miniaturas).
  // Si hay más de una del mismo color, llevan su número.
  function svgFichas(fichas, C, fsel, compacto) {
    const MZ = N.dungeon, f = (n) => n.toFixed(1), k = C / MZ_C;
    let s = "";
    for (const fi of fichas || []) {
      const col = MZ.COLORS.find((c) => c.id === fi.color) || MZ.COLORS[0], tam = MZ.SIZES.find((t) => t.id === fi.tam) || MZ.SIZES[1], r = tam.r * k;
      const varias = fichas.filter((q) => q.color === fi.color).length > 1, nom = col.nombre + (varias ? " " + (fi.n || 1) : "");
      const claro = col.id === "blanco" || col.id === "amarillo";
      s += '<g class="dg-token-g' + (fsel === fi.id && !compacto ? " dg-token-sel" : "") + '"' + (compacto ? "" : ' data-dg-token="' + fi.id + '" tabindex="0"') + '><title>' + esc(T("app.token", { nm2: nom.toLowerCase(), name: tam.nombre.toLowerCase() })) + '</title>' +
        '<circle cx="' + f(fi.x * C) + '" cy="' + f(fi.y * C) + '" r="' + f(r) + '" fill="' + col.hex + '"/>' +
        (varias ? '<text class="dg-token-n' + (claro ? " dg-token-dark" : "") + '" x="' + f(fi.x * C) + '" y="' + f(fi.y * C) + '" text-anchor="middle" dominant-baseline="central" style="font-size:' + f(Math.max(8 * k, r * 1.1)) + 'px">' + (fi.n || 1) + "</text>" : "") + "</g>";
    }
    return s;
  }

  // El plano con fichas que se está viendo (o el de la ficha `t`): el del asentamiento o el de la mazmorra (también el interior).
  // Devuelve { mapa (donde están `fichas`), C (lado del cuadrado en el dibujo), st (donde se guarda la elegida, `fsel`), repintar(op) }.
  function tableroFichas(t) {
    const enAs = t ? !!t.closest(".st-canvas") : !!$(".st-canvas");
    if (enAs) {
      const pl = App.st && N.settlement.ofPlace(App.game.datos, App.st.id);
      return pl ? { mapa: pl, C: N.settlement.C, st: App.st, repintar: (op) => dialogoAsentamiento(App.st.lista, App.st.id, op) } : null;
    }
    if (t ? !t.closest(".dg-canvas") : !$(".dg-canvas")) return null;
    const mp = N.dungeon.current(App.game.datos);
    return mp ? { mapa: mp, C: MZ_C, st: App.dg = App.dg || {}, repintar: (op) => dialogoMazmorra(op) } : null;
  }

  // Piezas que el jugador coloca a mano en el plano de la mazmorra (pedido del jugador, 2026-12-13): lo mismo que puede salir en las
  // tiradas. Las formas de sala son las que sabe dibujar el plano (N.mazmorra.silueta); en un plano interior, solo habitaciones.
  function piezasMazmorra(interior) {
    const salas = interior ? [["rectangular", T("app.room_2")]]
      : [["rectangular", T("app.rectangular")], ["circular", T("app.circular")], ["triangular", T("app.triangular")], ["trapezoidal", T("app.trapezoidal")], ["pentagonal", T("app.pentagonal")], ["hexagonal", T("app.hexagonal")], ["octogonal", T("app.octagonal")], ["irregular", T("app.irregular_cave")]];
    return [
      [T("app.rooms_2"), salas.map(([forma, nombre]) => ({ nombre: interior ? nombre : T("app.room_5", { name: nombre.toLowerCase() }), boton: nombre, p: { tipo: "sala", forma } }))],
      [T("app.corridors"), [["recto", T("app.straight")], ["izq", T("app.turns_left")], ["der", T("app.turns_right")], ["T", T("app.t_junction")], ["4", T("app.crossroads")], ["ciego", T("app.dead_end")]].map(([forma, nombre]) => ({ nombre: T("app.corridor_2", { name: nombre.toLowerCase() }), boton: nombre, p: { tipo: "pasillo", forma } }))],
      [T("app.stairs_2"), [["", T("app.stairs_2"), T("app.stairs_2")], ["baja", T("app.going_down"), T("app.stairs_going_down")], ["sube", T("app.going_up"), T("app.stairs_going_up")]].map(([sentido, boton, nombre]) => ({ nombre, boton, p: { tipo: "escalera", sentido, suelta: !!interior } }))],
      [T("app.doors_and_exits"), [{ nombre: T("app.door"), boton: T("app.door"), p: { tipo: "puerta" } }, { nombre: T("app.unexplored_exit"), boton: T("app.unexplored_exit"), p: { tipo: "salida" } }, { nombre: T("app.secret_passage"), boton: T("app.secret_passage"), p: { tipo: "salida", secreta: true } }]],
    ];
  }
  function panelPiezasMzHtml(interior) {
    const arm = App.dg && App.dg.pieza;
    return '<div class="dg-pieces">' + piezasMazmorra(interior).map(([grupo, ps], g) => '<p class="dg-bar"><b>' + esc(grupo) + "</b> " +
      ps.map((pz, i) => '<button type="button" data-dg="pieza" data-g="' + g + '" data-i="' + i + '" aria-pressed="' + (arm && arm.nombre === pz.nombre ? "true" : "false") + '">' + esc(pz.boton) + "</button>").join(" ") + "</p>").join("") +
      '<details class="what-it-does"><summary>' + T("app.how_it_works") + '</summary><p class="help">' + T("app.choose_a_piece_and_tap_the_plan") + "</p></details></div>";
  }

  // Tocar el plano con una pieza elegida: la pone en el cuadrado tocado; `lado` es el borde de ese cuadrado más cerca del toque.
  function colocarPiezaMz(ev, svg) {
    const MZ = N.dungeon, datos = App.game.datos, mp = MZ.current(datos), pz = App.dg.pieza;
    if (!mp || !pz || !svg.getScreenCTM()) return;
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse()), gx = q.x / MZ_C, gy = q.y / MZ_C, fx = gx - Math.floor(gx), fy = gy - Math.floor(gy);
    let x = Math.floor(gx), y = Math.floor(gy);
    const dist = [fy, 1 - fx, 1 - fy, fx], lado = dist.indexOf(Math.min(...dist));
    // El círculo de una salida está sobre el borde: tocarlo es salir de ahí (para una sala, un pasillo o unas escaleras).
    const ts = ev.target.closest("[data-dg-exit]"), sal = ts && pz.p.tipo !== "puerta" && pz.p.tipo !== "salida" && mp.salidas.find((z) => String(z.id) === ts.dataset.dgExit);
    if (sal) { x = sal.x; y = sal.y; }
    const r = MZ.placePiece(datos, mp, pz.p, x, y, lado);
    if (r.error) { dialogoMazmorra({ msg: r.error }); return; }
    App.game.save();
    App.dg.ajusteMapa = mp.id; App.dg.ajusteCant = MZ.view(datos, mp).elementos.length;   // sin reajustar el zoom: la vista queda donde estaba
    if (r.el) dialogoMazmorra({ pieza: null, sel: r.el.id, libre: true, msg: T("app.done_use_the_buttons_below_to_move", { name: pz.nombre.toLowerCase(), label: r.el.etiqueta }) + (r.el.aviso ? " " + T("app.it", { notice: r.el.aviso.replace(/^se /, "") }) : "") });
    else dialogoMazmorra({ pieza: null, msg: T("app.done_it_can_be_undone", { name: pz.nombre.toLowerCase(), x: (r.exit ? T("app.the_next_roll_starts_from_there") : "") }) });
    repaintJournalStill();
  }

  // El panel «Fichas» de un plano: color y tamaño de la ficha nueva, el botón para agregarla (`boton`: sus atributos data-) y el tacho.
  function panelFichasHtml(boton, donde) {
    const MZ = N.dungeon, z = App.dg || {};
    return '<p class="dg-bar dg-tokens"><label>' + T("app.color") + ' <select data-dg-token-color aria-label="' + T("app.color_of_the_new_token") + '">' + MZ.COLORS.map((c) => '<option value="' + c.id + '"' + (c.id === (z.fcolor || "rojo") ? " selected" : "") + ">" + c.nombre + "</option>").join("") + "</select></label> " +
      "<label>" + T("app.size_2") + ' <select data-dg-token-size aria-label="' + T("app.size_of_the_new_token") + '">' + MZ.SIZES.map((t) => '<option value="' + t.id + '"' + (t.id === (Number(z.ftam) || 2) ? " selected" : "") + ">" + t.nombre + "</option>").join("") + "</select></label> " +
      '<button type="button" ' + boton + ' title="' + T("app.places_a_token_then_drag_it_wherever", { where: donde }) + '">' + T("app.add_token") + "</button> " +
      '<span class="dg-bin" title="' + T("app.drag_a_token_here_to_delete_it") + '">' + T("app.trash_2") + "</span></p>";
  }

  function dungeonSvg(mapa, sel, op) {
    op = op || {};
    const MZ = N.dungeon, DIR = MZ.DIR, C = MZ_C, idGrilla = "dg-grid" + (++mzSeq);
    const estilo = estiloMazmorra(mapa);   // «piedra», «cueva» (según el tipo de la ficha, lo dice el paquete) o «interior»
    const escM = escalaMazmorra(mapa);
    const aqui = op.compacto ? null : MZ.here(App.game.datos, mapa);   // dónde está el jugador (solo en el plano grande)
    mapa = MZ.view(App.game.datos, mapa);   // en una mazmorra generada, sin lo que todavía no exploraste (o apagado, con «Revelar»)
    const nuevo = (el) => (op.desde && el.id >= op.desde) || (op.grupo && el.g === op.grupo) ? " dg-new" : "";
    const apagado = (el) => (el.off ? " dg-dimmed" : "");
    // Con una pieza elegida para colocar (panel «Piezas»), más margen alrededor: lugar libre donde tocar.
    const lim = MZ.limits(mapa), m = op.compacto ? 1 : App.dg && App.dg.pieza ? 6 : 2;
    const atEl = (id) => (op.compacto ? "" : ' data-dg-el="' + id + '" tabindex="0"');
    const x0 = (lim.x0 - m) * C, y0 = (lim.y0 - m) * C, w = (lim.x1 - lim.x0 + 1 + 2 * m) * C, h = (lim.y1 - lim.y0 + 1 + 2 * m) * C;
    const zoom = (App.dg && App.dg.zoom) || 1;
    const f = (n) => n.toFixed(1);
    // Convierte coordenadas locales de una sala (u a lo ancho, v hacia el fondo) a puntos del dibujo.
    const local = (el, bx, by, bw, bh) => (u, v) => {
      switch (el.d) {
        case 0: return [bx + u * bw, by + (1 - v) * bh];
        case 1: return [bx + v * bw, by + u * bh];
        case 2: return [bx + (1 - u) * bw, by + v * bh];
        default: return [bx + (1 - v) * bw, by + (1 - u) * bh];
      }
    };
    // Dos estilos de dibujo (el paquete dice cuál según el tipo de la ficha, ver estiloMazmorra): «piedra», paredes gruesas de
    // bloques; «cueva», borde irregular con rayado por fuera. En los dos, el piso lleva la grilla y los pasillos tienen su ancho real.
    const cueva = estilo === "cueva", WV = cueva ? 4 : estilo === "interior" ? 2 : 3, HV = 13, idRayado = idGrilla + "r";   // WV: mitad del grosor de la pared (en piedra va centrada en el borde del cuadrado);  HV: del rayado
    const sw = (n) => ' stroke-width="' + f(n) + '"';
    const P = (ps) => ps.map((p) => f(p[0]) + "," + f(p[1])).join(" ");
    const ext = (p, v, n) => [p[0] + v[0] * n, p[1] + v[1] * n];
    // Ruido fijo según el lugar (el mismo punto siempre se corre igual, así el plano no cambia al redibujarlo), entre -1 y 1.
    const ruido = (x, y) => {
      let h = Math.imul(Math.round(x * 4) ^ 0x2c1b3c6d, 0x85ebca6b) ^ Math.imul(Math.round(y * 4) + 0x297a2d39, 0xc2b2ae35);
      h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2d); h ^= h >>> 15;
      return ((h >>> 0) % 20001) / 10000 - 1;
    };
    // Curva suave que pasa por los puntos (abierta o cerrada).
    const curva = (ps, cerrada) => {
      const n = ps.length, Q = (i) => (cerrada ? ps[(i + n) % n] : ps[Math.max(0, Math.min(n - 1, i))]);
      let d = "M" + f(ps[0][0]) + " " + f(ps[0][1]);
      for (let i = 0; i < (cerrada ? n : n - 1); i++) {
        const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2);
        d += " C" + f(p1[0] + (p2[0] - p0[0]) / 6) + " " + f(p1[1] + (p2[1] - p0[1]) / 6) + " " + f(p2[0] - (p3[0] - p1[0]) / 6) + " " + f(p2[1] - (p3[1] - p1[1]) / 6) + " " + f(p2[0]) + " " + f(p2[1]);
      }
      return d + (cerrada ? " Z" : "");
    };
    // Parte cada lado en tramos de medio cuadrado; `mover(x, y, nx, ny)` corre cada punto intermedio (nx, ny: hacia afuera del lado).
    const partir = (ps, cerrada, mover) => {
      const out = [];
      for (let i = 0; i < (cerrada ? ps.length : ps.length - 1); i++) {
        const a = ps[i], b = ps[(i + 1) % ps.length], lg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(1, Math.round(lg / (C * 0.5)));
        for (let k = 0; k < n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n;
          out.push(cerrada || i > 0 || k > 0 ? mover(x, y, (b[1] - a[1]) / lg, -(b[0] - a[0]) / lg) : [x, y]);
        }
      }
      if (!cerrada) out.push(ps[ps.length - 1]);
      return out;
    };
    let s = '<svg class="dg-map dg-' + estilo + (op.compacto ? " dg-small" : "") + '" viewBox="' + [x0, y0, w, h].map(f).join(" ") + '"' + (op.compacto ? "" : ' width="' + Math.round(w * zoom) + '" height="' + Math.round(h * zoom) + '"') + ' role="img" aria-label="' + T("app.plan_of_the_dungeon", { name: esc(mapa.nombre) }) + '">';
    s += '<defs><pattern id="' + idGrilla + '" width="' + C + '" height="' + C + '" patternUnits="userSpaceOnUse"><rect width="' + C + '" height="' + C + '" class="dg-tile"/><path d="M ' + C + " 0 L 0 0 0 " + C + '" class="dg-line"/></pattern>' +
      (cueva ? '<pattern id="' + idRayado + '" width="24" height="24" patternUnits="userSpaceOnUse"><path class="dg-stripe" d="M1 8 L8 2 M3 11 L11 4 M6 13 L12 8 M15 1 L17 10 M18 1 L20 9 M21 2 L23 10 M2 17 L11 15 M3 20 L12 18 M4 23 L13 21 M15 14 L22 21 M14 18 L19 23 M18 13 L23 18"/></pattern>' : "") + "</defs>";
    s += '<rect class="dg-bg" x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(w) + '" height="' + f(h) + '"/>';
    const ocupado = {}, salaEn = {}, dentroDe = {};   // qué elemento ocupa cada cuadrado (y qué sala); por sala: ¿este punto cae dentro de su silueta?
    for (const el of mapa.elementos) for (const [cx, cy] of el.celdas) { ocupado[cx + "," + cy] = el.id; if (el.tipo === "sala") salaEn[cx + "," + cy] = el.id; }
    const lleno = (px, py) => ocupado[Math.floor(px / C) + "," + Math.floor(py / C)] !== undefined;
    // Puntos del borde de un cuadrado con una salida o una puerta: ahí un pasillo no se cierra con pared.
    const abiertos = new Set(), borde = (x, y, d) => { const v = DIR[d]; return [(x + 0.5) * C - (v[0] * C) / 2, (y + 0.5) * C - (v[1] * C) / 2]; };
    for (const q of mapa.salidas) abiertos.add(P([borde(q.x, q.y, q.d)]));
    for (const q of mapa.puertas) abiertos.add(P([borde(q.x, q.y, (q.d + 2) % 4)]));
    // Los puntos de interés ligados (un pasillo de varios tramos los guarda en el primero): en dorado, con sus nombres al pasar el mouse.
    const puntosCache = new Map(), puntos = (el) => {
      if (op.compacto) return [];
      const r = MZ.firstSegment(mapa, el);
      if (!puntosCache.has(r.id)) puntosCache.set(r.id, puntosDelElemento(r).map((p) => visibleName(p.lista, p.el)));
      return puntosCache.get(r.id);
    };
    const tituloPuntos = (el) => { const n = puntos(el); return n.length ? " · " + T("app.point_of_interest_2", { x: (n.length > 1 ? "s" : ""), n: n.join(", ") }) : ""; };
    const estados = (el) => (el.superpone ? " dg-clash" : "") + (sel === el.id ? " dg-sel" : "") + nuevo(el) + apagado(el) + (aqui === el.id ? " dg-here" : "") + (puntos(el).length ? " dg-point" : "");
    // Capas: con piedra, cada elemento entero (pared y piso) en orden, así la pared del que se dibuja después separa los que se tocan;
    // con cueva, todo el rayado, después toda la roca y después todo el piso, así lo que se toca se une en una sola cueva. Lo no
    // explorado (con «Revelar») va en sus propias capas, que se apagan juntas (si no, cada pieza se aclararía por separado y se verían encimadas).
    const capas = { "": { r: "", o: "", p: "", t: "" }, " dg-dimmed": { r: "", o: "", p: "", t: "" } };
    // Los nombres van arriba de todo (si no, el piso de lo que se dibuja después los tapa); `data-mz-txt`: para moverlos al arrastrar.
    // `sinNombre`: un tramo de un pasillo que lleva el nombre en otro tramo (solo va «Estás acá», si es ahí).
    const rotulo = (el, x, y, chico, flecha, sinNombre) => { piso(el).t += (sinNombre ? "" : '<text class="dg-txt' + (chico ? " dg-txt-small" : "") + apagado(el) + '" data-dg-txt="' + el.id + '" x="' + f(x) + '" y="' + f(y) + '" text-anchor="middle" dominant-baseline="middle">' + esc(el.etiqueta) + (flecha || "") + "</text>") +
      (aqui === el.id ? '<text class="dg-here-txt" data-dg-txt="' + el.id + '" x="' + f(x) + '" y="' + f(y + (chico ? 12 : 16)) + '" text-anchor="middle" dominant-baseline="middle">' + T("app.you_are_here") + "</text>" : ""); return ""; };
    const piso = (el) => capas[apagado(el)];   // dónde va el piso (y el grupo que se toca) de un elemento
    // Una forma cerrada (sala): `sh(clase, extra)` la dibuja.
    const area = (sh, ap) => {
      if (cueva) { capas[ap].r += sh("dg-hatch", sw(2 * (WV + HV)) + ' stroke="url(#' + idRayado + ')"'); capas[ap].o += sh("dg-rock", sw(2 * WV)); return sh("dg-floor", "") + sh("dg-grid", ' fill="url(#' + idGrilla + ')"'); }
      // Piedra: la pared (fina) va después del piso y centrada en el borde del cuadrado: la mitad queda adentro de la sala, así no tapa a las vecinas.
      return sh("dg-floor", "") + sh("dg-grid", ' fill="url(#' + idGrilla + ')"') + sh("dg-wall-edge", sw(2 * WV + 2)) + sh("dg-wall", sw(2 * WV)) + sh("dg-joint", sw(2 * WV));
    };
    // Un tramo de ancho `an` por los puntos `pts` (pasillo, escalera, unión con una sala), con las puntas en el borde de un cuadrado;
    // `v0` / `v1`: hacia afuera en cada punta. Si del otro lado de una punta hay algo, el piso se estira para tapar su pared (quedan
    // unidos); si no hay nada ni una salida, la pared la cierra. `cierra`: [inicio, fin], la punta da contra algo pero no está unida
    // a eso (ver unidos): va con pared. Unida, el piso se estira un poco más que lo que sobresale el borde de la pared (WV + 1,5): si
    // no, en un pasillo que dobla justo después de otro tramo asomaba una raya de pared sobre el piso. Devuelve el piso; con
    // `marca`, también la marca de selección.
    const tramo = (pts, v0, v1, an, ap, marca, cierra) => {
      const punta = (p, v, k) => (lleno(p[0] + (v[0] * C) / 2, p[1] + (v[1] * C) / 2) ? (k && !abiertos.has(P([p])) ? "cerrada" : "unida") : abiertos.has(P([p])) ? "abierta" : "cerrada");
      const a = punta(pts[0], v0, cierra && cierra[0]), z = punta(pts[pts.length - 1], v1, cierra && cierra[1]), largo = (k) => (k === "unida" ? (cueva ? C * 0.3 : WV + 2.5) : 0);
      const pp = pts.slice(), n = pts.length - 1;
      pp[0] = ext(pts[0], v0, largo(a)); pp[n] = ext(pts[n], v1, largo(z));
      if (cueva) {
        // Línea del centro un poco corrida y, en cada punto, un ensanche de tamaño variable: un pasillo de cueva, de ancho desparejo.
        const ps = partir(pp, false, (x, y, nx, ny) => { const r = ruido(x, y) * C * 0.13; return [x + nx * r, y + ny * r]; });
        const d = curva(ps, false), bultos = ps.slice(1, -1).map(([x, y]) => [x, y, an / 2 + ruido(y + 3, x + 5) * C * 0.1]);
        const linea = (cls, ancho, extra) => '<path class="' + cls + '" d="' + d + '"' + sw(ancho) + (extra || "") + "/>";
        const bulto = (cls, mas, extra) => bultos.map(([x, y, r]) => '<circle class="' + cls + '" cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r + mas) + '"' + (extra || "") + "/>").join("");
        capas[ap].r += linea("dg-hatch", an + 2 * (WV + HV), ' stroke="url(#' + idRayado + ')"') + bulto("dg-hatch-c", WV + HV, ' fill="url(#' + idRayado + ')"');
        capas[ap].o += linea("dg-rock", an + 2 * WV) + bulto("dg-rock-c", WV);
        return linea("dg-floor-l", an) + bulto("dg-floor", 0) + linea("dg-grid-l", an, ' stroke="url(#' + idGrilla + ')"') + bulto("dg-grid", 0, ' fill="url(#' + idGrilla + ')"') + (marca ? linea("dg-mark dg-mark-line", an - 4) : "");
      }
      // Pared centrada en el borde del piso: el piso es más angosto (2 * WV) y, donde la punta se cierra, más corto (WV).
      const ps = pts.slice(), ang = Math.max(2, an - 2 * WV);
      if (a === "cerrada") { ps[0] = ext(pts[0], v0, WV); pp[0] = ext(pts[0], v0, -WV); }
      if (z === "cerrada") { ps[n] = ext(pts[n], v1, WV); pp[n] = ext(pts[n], v1, -WV); }
      const lin = (q, cls, extra) => '<polyline class="' + cls + '" points="' + P(q) + '"' + extra + "/>";
      return lin(ps, "dg-wall-edge", sw(an + 2 * WV + 2)) + lin(ps, "dg-wall", sw(an + 2 * WV)) + lin(ps, "dg-joint", sw(an + 2 * WV)) +
        lin(pp, "dg-floor-l", sw(ang)) + lin(pp, "dg-grid-l", sw(ang) + ' stroke="url(#' + idGrilla + ')"') + (marca ? lin(pts, "dg-mark dg-mark-line", sw(an - 4)) : "");
    };
    // Las puertas de una sala: en cada borde de sus cuadrados que da afuera, si ahí hay una puerta o una salida, o si de ahí sale un
    // pasillo o unas escaleras. Para cada una: el punto del medio del borde y hacia dónde corre la pared ([x, y, px, py]).
    const puertasDe = (el) => {
      const suyas = new Set(el.celdas.map(([x, y]) => x + "," + y)), out = [];
      for (const [x, y] of el.celdas) for (let d = 0; d < 4; d++) {
        const v = DIR[d], nx = x + v[0], ny = y + v[1];
        if (suyas.has(nx + "," + ny)) continue;
        const pt = [(x + 0.5) * C + (v[0] * C) / 2, (y + 0.5) * C + (v[1] * C) / 2];
        const sale = mapa.elementos.some((o) => o.celdas[0][0] === nx && o.celdas[0][1] === ny && ((o.tipo === "pasillo" && o.d0 === d) || (o.tipo === "escalera" && !o.llegada && o.d === d)));
        if (abiertos.has(P([pt])) || sale) out.push([pt[0], pt[1], -v[1], v[0]]);
      }
      return out;
    };
    // Una sala irregular (cueva) es más chica que su caja: su silueta se estira hasta cada puerta (el punto más cercano pasa a ser
    // el borde entero de la puerta). Si no, desde la puerta salía un tramo largo que unía, y se veía como un pasillo más (al lado
    // de otros pasillos, como si corriera pegado a ellos).
    const hastaLasPuertas = (poly, puertas) => {
      const tomado = new Map();
      for (const [x, y, px, py] of puertas) {
        let mejor = -1, dm = Infinity;
        poly.forEach(([a, b], i) => { const dd = (a - x) ** 2 + (b - y) ** 2; if (!tomado.has(i) && dd < dm) { dm = dd; mejor = i; } });
        if (mejor < 0) break;
        const h = C / 2, p1 = [x - px * h, y - py * h], p2 = [x + px * h, y + py * h], ant = poly[(mejor + poly.length - 1) % poly.length];
        const d1 = (p1[0] - ant[0]) ** 2 + (p1[1] - ant[1]) ** 2, d2 = (p2[0] - ant[0]) ** 2 + (p2[1] - ant[1]) ** 2;
        tomado.set(mejor, d1 <= d2 ? [p1, p2] : [p2, p1]);
      }
      return poly.flatMap((q, i) => tomado.get(i) || [q]);
    };
    // Salas
    for (const el of mapa.elementos.filter((e) => e.tipo === "sala")) {
      const b = MZ.box(el), bx = b.x * C, by = b.y * C, bw = b.w * C, bh = b.h * C, L = local(el, bx, by, bw, bh), sil = MZ.silhouette(el.forma, el.id);
      const ecx = bx + bw / 2, ecy = by + bh / 2;
      const poly = sil.ellipse ? null : sil.irregular ? hastaLasPuertas(sil.puntos.map(([u, v]) => L(u, v)), puertasDe(el)) : sil.puntos.map(([u, v]) => L(u, v));
      if (sil.ellipse) dentroDe[el.id] = (px, py) => ((px - ecx) / (bw / 2)) ** 2 + ((py - ecy) / (bh / 2)) ** 2 <= 1;
      else {
        dentroDe[el.id] = (px, py) => {
          let d = false;
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const [xi, yi] = poly[i], [xj, yj] = poly[j];
            if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) d = !d;
          }
          return d;
        };
      }
      let sh;
      if (cueva) {
        const pc = sil.ellipse ? Array.from({ length: 20 }, (_, i) => [ecx + (bw / 2) * Math.cos((i * Math.PI) / 10), ecy + (bh / 2) * Math.sin((i * Math.PI) / 10)]) : poly;
        const d = curva(partir(pc, true, (x, y, nx, ny) => { const r = ruido(x, y) * C * 0.15; return [x + nx * r, y + ny * r]; }), true);
        sh = (cls, extra) => '<path class="' + cls + '" d="' + d + '"' + extra + "/>";
      } else if (sil.ellipse) sh = (cls, extra) => '<ellipse class="' + cls + '" cx="' + f(ecx) + '" cy="' + f(ecy) + '" rx="' + f(bw / 2) + '" ry="' + f(bh / 2) + '"' + extra + "/>";
      else { const pts = P(poly); sh = (cls, extra) => '<polygon class="' + cls + '" points="' + pts + '"' + extra + "/>"; }
      const medida = (el.ancho === el.alto ? metrosMz(el.ancho, escM) + " m" : metrosMz(el.ancho, escM) + "×" + metrosMz(el.alto, escM) + " m");
      piso(el).p += '<g class="dg-el dg-room' + estados(el) + '"' + atEl(el.id) + '><title>' + esc(el.etiqueta + ": " + el.forma + ", " + medida + (el.superpone ? " " + T("app.overlaps") : "") + tituloPuntos(el)) + "</title>" +
        area(sh, apagado(el)) + sh("dg-mark dg-mark-area", "") + rotulo(el, ecx, ecy) + "</g>";
    }
    // Si la silueta de una sala (triángulo, pentágono, cueva…) no llega hasta donde está la puerta, se dibuja un tramo corto de pasillo
    // que las une. `px, py`: punto en el borde del cuadrado; `v`: hacia dónde se entra a la sala.
    const conector = (px, py, v, ap) => {
      const id = salaEn[Math.floor((px + (v[0] * C) / 2) / C) + "," + Math.floor((py + (v[1] * C) / 2) / C)], dentro = dentroDe[id];
      if (!dentro) return;
      for (let t = 0; t <= C * 8; t += 1) {
        if (!dentro(px + v[0] * (t + 0.5), py + v[1] * (t + 0.5))) continue;
        if (t < 2) return;
        const pz = tramo([[px, py], ext([px, py], v, t)], [-v[0], -v[1]], v, C * (cueva ? 0.55 : 0.6), ap);
        capas[ap].p += cueva ? pz : '<g class="dg-connector">' + pz + "</g>";
        return;
      }
    };
    for (const q of mapa.salidas) { const v = DIR[q.d]; conector((q.x + 0.5) * C - (v[0] * C) / 2, (q.y + 0.5) * C - (v[1] * C) / 2, [-v[0], -v[1]], ""); }
    for (const q of mapa.puertas) {
      const v = DIR[(q.d + 2) % 4], px = (q.x + 0.5) * C - (v[0] * C) / 2, py = (q.y + 0.5) * C - (v[1] * C) / 2;
      conector(px, py, [-v[0], -v[1]], apagado(q));
      conector(px, py, v, apagado(q));
    }
    // ¿Están unidos de verdad el elemento `el` (en su cuadrado `[x, y]`) y lo que hay del otro lado de su borde hacia `d`? Sí si lo de
    // allá se colocó saliendo por ese borde (un pasillo o unas escaleras que empiezan ahí), si uno de los dos es un pasillo que se cortó
    // justo contra el otro, o si alguno se acomodó a mano. Una puerta o una salida en ese borde también los une (eso lo mira `tramo`).
    // Si no, solo se tocan: un pasillo sin salida que termina contra una sala no se dibuja como si entrara en ella.
    const porId = new Map(mapa.elementos.map((e) => [e.id, e]));
    const unidos = (el, [x, y], d, choca) => {
      const v = DIR[d], gx = x + v[0], gy = y + v[1], o = porId.get(ocupado[gx + "," + gy]);
      if (!o || choca || el.movido || o.movido) return true;
      const empieza = o.celdas[0][0] === gx && o.celdas[0][1] === gy;
      if (empieza && ((o.tipo === "pasillo" && o.d0 === d) || (o.tipo === "escalera" && !o.llegada && o.d === d))) return true;
      const u = o.celdas[o.celdas.length - 1];
      return !!o.choca && o.tipo === "pasillo" && u[0] === gx && u[1] === gy && o.d1 === (d + 2) % 4;
    };
    // Los tramos de un mismo pasillo (ver N.mazmorra.primerTramo) llevan el nombre una sola vez, en el cuadrado del medio de lo
    // que se ve de todo el pasillo, y su largo es el de todo el pasillo.
    const tramos = new Map();
    for (const el of mapa.elementos.filter((e) => e.tipo === "pasillo")) {
      const r = MZ.firstSegment(mapa, el).id;
      if (!tramos.has(r)) tramos.set(r, []);
      tramos.get(r).push(el);
    }
    const nombreEn = new Map(), largoDe = new Map();
    for (const els of tramos.values()) {
      const todas = els.flatMap((e) => e.celdas.map((c) => [e, c])), [dueno, celda] = todas[Math.floor((todas.length - 1) / 2)];
      nombreEn.set(dueno.id, celda);
      for (const e of els) largoDe.set(e.id, todas.length);
    }
    // Pasillos: de borde a borde por los centros de sus cuadrados
    for (const el of mapa.elementos.filter((e) => e.tipo === "pasillo")) {
      const cs = el.celdas.map(([x, y]) => [(x + 0.5) * C, (y + 0.5) * C]), a = DIR[el.d0], z = DIR[el.d1];
      const m = nombreEn.get(el.id) || el.celdas[Math.floor((el.celdas.length - 1) / 2)];
      const pts = [ext(cs[0], a, -C / 2), ...cs, ext(cs[cs.length - 1], z, C / 2)];   // con los centros, así un pasillo de un cuadrado que dobla no sale en diagonal
      const cierra = [false, !unidos(el, el.celdas[el.celdas.length - 1], el.d1, el.choca || /acort|shorten/.test(el.aviso || ""))];
      piso(el).p += '<g class="dg-el dg-corridor' + estados(el) + '"' + atEl(el.id) + '><title>' + esc(T("app.m_corridor", { label: el.etiqueta, x: (largoDe.get(el.id) || el.celdas.length) * 3, x2: (el.superpone ? " " + T("app.overlaps") : ""), pointsTitle: tituloPuntos(el) })) + "</title>" +
        tramo(pts, [-a[0], -a[1]], z, C * (cueva ? 0.78 : 1), apagado(el), true, cierra) + rotulo(el, (m[0] + 0.5) * C, (m[1] + 0.5) * C, true, "", !nombreEn.has(el.id)) + "</g>";
    }
    // Escaleras: un tramo derecho con peldaños de lado a lado
    // ↑ si sube de nivel, ↓ si baja (la de llegada, al revés de la que se cruzó); sin flecha si no cambia de nivel.
    const flechaEscalera = (el) => {
      const s = el.sentido || (el.conecta && (() => { const o = MZ.find(App.game.datos, el.conecta.mapa); return o ? ((o.nivel || 0) < (mapa.nivel || 0) ? "baja" : "sube") : null; })());
      return s === "sube" ? " ↑" : s === "baja" ? " ↓" : "";
    };
    for (const el of mapa.elementos.filter((e) => e.tipo === "escalera")) {
      const [x, y] = el.celdas[0], cx = (x + 0.5) * C, cy = (y + 0.5) * C, v = DIR[el.d], p = DIR[(el.d + 1) % 4], an = C * (cueva ? 0.78 : 1);
      let peldanos = "";
      for (let k = -3; k <= 3; k++) { const ox = cx + (v[0] * k * C) / 7, oy = cy + (v[1] * k * C) / 7; peldanos += '<line class="dg-tread" x1="' + f(ox - p[0] * an * 0.46) + '" y1="' + f(oy - p[1] * an * 0.46) + '" x2="' + f(ox + p[0] * an * 0.46) + '" y2="' + f(oy + p[1] * an * 0.46) + '"/>'; }
      piso(el).p += '<g class="dg-el dg-stairs' + estados(el) + '"' + atEl(el.id) + '><title>' + esc(T("app.stairs_3", { label: el.etiqueta, pointsTitle: tituloPuntos(el) })) + "</title>" +
        // `suelta` (en un plano interior): en el rincón de una habitación, sin paredes; solo el fondo y los peldaños.
        (el.suelta ? '<rect class="dg-step-bg" x="' + f(x * C + 2) + '" y="' + f(y * C + 2) + '" width="' + f(C - 4) + '" height="' + f(C - 4) + '" rx="2"/><rect class="dg-mark" x="' + f(x * C) + '" y="' + f(y * C) + '" width="' + f(C) + '" height="' + f(C) + '"/>'
          : tramo([ext([cx, cy], v, -C / 2), ext([cx, cy], v, C / 2)], [-v[0], -v[1]], v, an, apagado(el), true, [!!el.llegada && !unidos(el, el.celdas[0], (el.d + 2) % 4), !unidos(el, el.celdas[0], el.d)])) + peldanos + rotulo(el, cx, cy, true, flechaEscalera(el)) + "</g>";
    }
    const V = capas[""], A = capas[" dg-dimmed"];
    s += V.r + V.o + V.p + (A.p ? '<g class="dg-dimmed">' + A.r + A.o + A.p + A.t + "</g>" : "") + V.t;
    // Puertas: una hoja atravesada en el borde por donde se entra al cuadrado
    const marca = (x, y, d, clase) => {
      const [cx, cy] = borde(x, y, d), lg = C * (cueva ? 0.4 : 0.5), gr = C * 0.2, horiz = DIR[d][1] !== 0;
      const ww = horiz ? lg : gr, hh = horiz ? gr : lg;
      return '<rect class="' + clase + '" x="' + f(cx - ww / 2) + '" y="' + f(cy - hh / 2) + '" width="' + f(ww) + '" height="' + f(hh) + '" rx="1.5"/>';
    };
    // Cada puerta se puede elegir (pedido del jugador, 2026-12-13): un recuadro invisible más grande que la hoja, para tocarla fácil.
    const psel = !op.compacto && App.dg && App.dg.psel;
    for (const q of mapa.puertas) {
      if (q.abertura) continue;   // (una abertura es un paso sin puerta)
      const hoja = marca(q.x, q.y, (q.d + 2) % 4, "dg-door" + (q.secreta ? " dg-secret" : "") + apagado(q));
      if (op.compacto) { s += hoja; continue; }
      const k = q.x + "," + q.y + "," + q.d, [bx, by] = borde(q.x, q.y, (q.d + 2) % 4), horiz = DIR[q.d][1] !== 0, tw = horiz ? C * 0.8 : C * 0.5, th = horiz ? C * 0.5 : C * 0.8;
      s += '<g data-dg-door="' + k + '" tabindex="0" class="dg-door-g' + (psel === k ? " dg-sel" : "") + '"><title>' + (q.secreta ? T("app.secret_door") : T("app.door")) + " " + T("app.tap_to_select_it") + "</title>" + hoja +
        '<rect class="dg-door-touch" x="' + f(bx - tw / 2) + '" y="' + f(by - th / 2) + '" width="' + f(tw) + '" height="' + f(th) + '"/></g>';
    }
    // Salidas sin usar (clic = la próxima tirada sale de ahí); la elegida lleva un círculo más grande
    for (const q of mapa.salidas) {
      const actual = q.x === mapa.cursor.x && q.y === mapa.cursor.y;
      const v = DIR[q.d], cx = (q.x + 0.5) * C - v[0] * C / 2, cy = (q.y + 0.5) * C - v[1] * C / 2;
      const tt = (q.secreta ? T("app.secret_passage_2") + " " : "") + (q.grupo ? T("app.unexplored_tap_to_see_what_is_there") + (actual ? " " + T("app.the_next_one_the_buttons_will_use") : "") : actual ? T("app.the_next_roll_carries_on_through_here") : T("app.unexplored_exit_click_so_that_the_next"));
      s += '<g' + (op.compacto ? "" : ' data-dg-exit="' + q.id + '" tabindex="0"') + ' class="dg-exit' + (actual ? " dg-current" : "") + (q.secreta ? " dg-secret" : "") + '"><title>' + esc(tt) + "</title>" +
        '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + (actual ? 10 : 8) + '"/>' +
        '<text x="' + f(cx) + '" y="' + f(cy) + '" text-anchor="middle" dominant-baseline="central">' + ["▲", "▶", "▼", "◀"][q.d] + "</text></g>";
    }
    // Fichas del jugador (encima de todo).
    s += svgFichas(mapa.fichas, C, App.dg && App.dg.fsel, op.compacto);
    const calle = estilo === "interior" && mapa.puertas.find((q) => q.calle);   // en un plano interior, la entrada es la puerta de la calle
    if (calle) { const v = DIR[calle.d], [ex, ey] = borde(calle.x, calle.y, (calle.d + 2) % 4); s += '<text class="dg-entry" x="' + f(ex + v[0] * C * 0.9) + '" y="' + f(ey + v[1] * C * 0.7 + 4) + '" text-anchor="middle">' + T("app.entrance") + "</text>"; }
    else if (!mapa.base && estilo !== "interior") s += '<text class="dg-entry" x="' + f(0.5 * C) + '" y="' + f(-0.12 * C - WV - (cueva ? HV : 0) - 3) + '" text-anchor="middle">' + T("app.entrance") + "</text>";
    return s + "</svg>";
  }

  // Ajusta el zoom para que se vea todo el plano en la ventana (sin pasar de 1,5 veces el tamaño normal).
  function ajustarMazmorra() {
    const l = $(".dg-canvas"), sv = l && l.querySelector("svg");
    if (!sv) return;
    const vb = sv.viewBox.baseVal, z = (App.dg && App.dg.zoom) || 1;
    const ajustado = Math.min(1.5, Math.max(0.3, Math.min((l.clientWidth - 4) / vb.width, (l.clientHeight - 4) / vb.height)));
    if (Math.abs(ajustado - z) > 0.01) dialogoMazmorra({ zoom: ajustado });
  }

  // El lugar de una lista con `mapa.mazmorra` al que pertenece este plano (sin atarlo: solo mira). Si el plano no está atado
  // a ninguno (ej. «Mapa nuevo»), `el` es null y las condiciones de los botones ven un lugar de mentira de ese tipo.
  function lugarDeMazmorra(mapa) {
    mapa = N.dungeon.root(App.game.datos, mapa);   // los otros niveles usan el lugar del plano de entrada
    for (const [lista, def] of Object.entries(App.content.estado.listas)) {
      const cond = def.mapa && def.mapa.mazmorra;
      if (!cond || !(cond.valores || []).length) continue;
      const esMz = (x) => (cond.valores || []).includes(String(withEffectiveFields(lista, x).campos[cond.campo] || ""));
      const els = App.game.list(lista);
      const el = mapa.lugar ? els.find((x) => x.id === mapa.lugar) : els.find((x) => esMz(x) && U.normalizeText(x.nombre) === U.normalizeText(mapa.nombre));
      return { lista, el: el || null, filtro: el || { id: "", nombre: mapa.nombre, campos: { [cond.campo]: cond.valores[0] } } };
    }
    return null;
  }
  // Línea bajo el nombre del plano: tipo y tamaño de la mazmorra, de la ficha de su lugar (campo del tipo y notas «Mazmorra: tipo. Tamaño»).
  function resumenMazmorra(mapa) {
    const raiz = N.dungeon.root(App.game.datos, mapa);
    if (raiz && raiz.resumen) return '<p class="dg-summary muted">' + esc(raiz.resumen) + "</p>";
    const l = lugarDeMazmorra(mapa), el = l && l.el;
    if (!el) return "";
    const def = App.content.estado.listas[l.lista], campos = withEffectiveFields(l.lista, el).campos || {};
    const cd = def && def.campos && def.campos.mz_tipo, id = String(campos.mz_tipo || "");
    const v = cd && (cd.valores || []).find((x) => x.id === id);
    const tipo = id && v ? v.texto : "";
    const m = /^(?:Mazmorra|Dungeon): [^.]*\.\s*(.+)$/s.exec(String(el.notas || ""));
    const tam = m ? m[1].trim().split("\n")[0] : "";
    const partes = [tipo && T("app.type_3", { type: tipo }), tam && T("app.size_3", { size: tam })].filter(Boolean);
    return partes.length ? '<p class="dg-summary muted">' + esc(partes.join(" · ")) + "</p>" : "";
  }
  // ---- Mazmorra generada entera (ver N.mazmorra.generar) ----
  // Qué dice el paquete para generar la mazmorra de este plano (`mapa.mazmorra.generar` de su lista), o null.
  function configGenerar(mapa) {
    if (N.interior && N.interior.is(App.game.datos, mapa)) return null;   // un plano interior ya nace generado
    const l = mapa && lugarDeMazmorra(mapa), def = l && App.content.estado.listas[l.lista];
    const g = def && def.mapa && def.mapa.mazmorra && def.mapa.mazmorra.generar;
    return g && g.procedimiento && App.content.procedimientos[g.procedimiento] ? g : null;
  }

  // «Generar»: corre el procedimiento del paquete (el tamaño: cuántas salas) y arma todo lo que falta, oculto. Desde cada salida
  // se corre el procedimiento que dice `desde` según de qué sale (sala, pasillo, escalera). Al diario va solo el tamaño.
  async function generarMazmorra(mapa) {
    const MZ = N.dungeon, datos = App.game.datos, cfg = configGenerar(mapa), st = MZ.state(datos);
    if (!cfg || App.busy || MZ.generatedOne(datos, mapa)) return;
    const raiz = MZ.root(datos, mapa), estabaEn = st.actual, ui = App.engine.ui;
    App.busy = true;
    App.engine.currentPlan = true;
    // Mientras se genera no se le pregunta nada al jugador (las tiradas de mazmorra no preguntan; si alguna lo hiciera, no sale).
    App.engine.ui = Object.assign({}, ui, { question: async () => null, context: async () => null });
    dialogoMazmorra({ msg: T("app.generating_the_dungeon") });
    let ini = null, res = null, error = null;
    try {
      st.actual = raiz.id;
      ini = await App.engine.execute(cfg.procedimiento, {});
      const r0 = ini.resultado || {}, tipo = r0.mz_tipo || "";
      const desde = cfg.desde || {}, porDefecto = desde.sala || Object.values(desde)[0];
      res = await MZ.generate(datos, raiz, {
        salas: Number(r0.salas) || 0, tope: cfg.tope,
        snapshot: () => JSON.stringify(datos.valores || {}),
        restore: (f) => { datos.valores = JSON.parse(f); },
        run: async (m, salida) => {
          const de = m.elementos.find((e) => e.id === salida.de);
          const r = await App.engine.execute((de && desde[de.tipo]) || porDefecto, tipo ? { mz_tipo: tipo } : {});
          return { lineas: r.lineas, rastro: { tiradas: r.tiradas || [], elegidos: r.elegidos || [] }, sugerencias: r.sugerencias || [], ofertas: r.ofertas || [] };
        },
      });
    } catch (e) { error = e; }
    finally { App.engine.currentPlan = false; App.engine.ui = ui; App.busy = false; }
    if (MZ.find(datos, estabaEn) && MZ.root(datos, MZ.find(datos, estabaEn)) === MZ.root(datos, MZ.find(datos, raiz.id))) st.actual = estabaEn;
    const lineas = (ini ? ini.lineas : []).slice();
    if (error) lineas.push({ tipo: "aviso", texto: T("app.error", { message: error.message }) });
    else if (res) lineas.push({ tipo: "mecanico", texto: T("app.dungeon_generated") + " " + (res.grupos ? res.salas + (res.salas === 1 ? " " + T("app.new_room") : " " + T("app.new_rooms")) + (res.niveles > 1 ? " " + T("app.on_levels", { levels: res.niveles }) : "") + T("app.hidden_until_you_explore_them_tap_an") : T("app.there_were_no_unexplored_exits_left")) });
    register({ tipo: "jugada", texto: "", interpretacion: T("app.generate", { name: raiz.nombre }), lineas, revelado: true });
    App.game.save();
    dialogoMazmorra({ sel: null, msg: error ? T("app.could_not_generate", { message: error.message }) : "" });
    ajustarMazmorra();
  }

  // Avanzar en una mazmorra generada: se revela lo que había en esa salida y al diario va lo que hubiera dado la tirada
  // (con el plano chico, lo revelado resaltado). `info`: la jugada que lo pidió (texto, interpretación), si la hay.
  function revealGroup(mapa, gid, info) {
    const MZ = N.dungeon, datos = App.game.datos, actualAntes = MZ.state(datos).actual;
    const r = MZ.reveal(datos, mapa, gid);
    if (!r) return false;
    const despues = {};
    for (const m of MZ.levels(datos, mapa)) if (m.elementos.some((e) => e.g === gid)) despues[m.id] = m.cambios || 0;
    const els = MZ.levels(datos, mapa).flatMap((m) => m.elementos.filter((e) => e.g === gid && !e.auto));
    const nombres = els.some((e) => e.tipo !== "escalera") ? els.filter((e) => e.tipo !== "escalera").map((e) => e.etiqueta) : [T("app.stairs")];
    // Lo que la tirada hubiera dejado para elegir (ej. «¿Pasa algo?» al entrar): se elige ahora, al llegar, y recién ahí se ve todo.
    const ofertas = r.grupo.ofertas && r.grupo.ofertas.length ? r.grupo.ofertas : null;
    if (ofertas) releaseEarlierHeld();
    register({ tipo: "jugada", revelado: true, retenida: ofertas ? { ofertas } : undefined, texto: (info && info.texto) || "", interp: (info && info.interp) || null,
      interpretacion: (info && info.interpretacion) || T("app.explore", { x: (nombres.join(", ") || T("app.what_comes_next")) }),
      lineas: (r.grupo.lineas || []).slice(), sugerencias: (r.grupo.sugerencias || []).slice(), rastro: r.grupo.rastro || undefined,
      mazmorra: { actualAntes, creados: [], pasos: {}, despues, desde: {}, grupo: gid } });
    App.game.save();
    if (App.side && $(".dlg-dungeon")) dialogoMazmorra({ sel: null });
    return true;
  }

  // ¿Esta tirada avanza en una mazmorra generada? (los procedimientos de `generar.desde`, más los de `generar.avanzar`).
  // Devuelve el plano y el grupo que hay que revelar en vez de tirar, o null.
  function generatedProgress(proc) {
    const MZ = N.dungeon;
    if (!MZ || !proc || !App.engine) return null;
    const mp = App.engine.dungeonMap(false), cfg = mp && configGenerar(mp);
    if (!cfg || !MZ.generatedOne(App.game.datos, mp)) return null;
    const procs = Object.values(cfg.desde || {}).concat(cfg.avanzar || []);
    if (!procs.includes(proc)) return null;
    const gr = MZ.groupToAdvance(App.game.datos, mp);
    return gr ? { mapa: mp, grupo: gr } : null;
  }

  // En la ventana del plano, las mismas tiradas sugeridas que la ficha de la mazmorra (Sala, Pasillo, Puerta…).
  function pintarAccionesMazmorra(mapa) {
    const l = lugarDeMazmorra(mapa), acc = l ? accionesFicha(l.lista, l.filtro) : [];
    if (!acc.length) return "";
    return '<div class="dg-actions"><p class="map-actions">' + acc.map(([a, i, pr]) =>
      '<button type="button"' + (pr ? ' class="primary"' : "") + ' data-dg-action="' + i + '"' + titleAttribute(a.descripcion || "") + ">" + esc(a.texto) + "</button>").join(" ") + "</p>" +
      queHaceCadaUno(acc.map(([a]) => a)) + "</div>";
  }

  function dialogoMazmorra(op) {
    const MZ = N.dungeon, datos = App.game.datos, st = MZ.state(datos);
    App.dg = Object.assign({ sel: null, msg: "", zoom: 1 }, App.dg, { msg: "" }, op || {});
    const mapa = MZ.current(datos);
    if (!mapa) {
      openSidePanel("mazmorra:", T("app.dungeon_map"), '<div class="dlg-dungeon"><h2>' + T("app.dungeon_map") + '</h2><p class="empty">' + T("app.no_dungeon_has_been_drawn_yet_roll") + "</p></div>", () => dialogoMazmorra({}));
      return;
    }
    // Al lado del registro. Al repintarse muestra el plano actual (una tirada puede dibujar en otro); con «Atrás», vuelve a este.
    const mapaId = mapa.id;
    const reabrir = () => {
      if (App.side.volviendo) { if (!MZ.find(datos, mapaId)) return false; MZ.state(datos).actual = mapaId; }
      dialogoMazmorra({});
    };
    const vis = MZ.view(datos, mapa), gen = MZ.generatedOne(datos, mapa), cfgGen = !gen && configGenerar(mapa);
    const sel = vis.elementos.some((e) => e.id === App.dg.sel) ? App.dg.sel : null;
    const aquiId = MZ.here(datos, mapa);
    const el = sel ? vis.elementos.find((e) => e.id === sel) : null;
    // Una puerta elegida en el plano (App.mz.psel = "x,y,d"): qué une y, con el candado abierto, correrla, hacerla secreta o quitarla.
    const pq = !el && App.dg.psel ? (() => { const [x, y, d] = App.dg.psel.split(",").map(Number); return vis.puertas.find((q) => !q.abertura && q.x === x && q.y === y && q.d === d) || null; })() : null;
    const fichaPuerta = () => {
      const lados = MZ.doorSides(vis, pq).filter(Boolean), k = 'data-pos="' + App.dg.psel + '"';
      const une = lados.length === 2 ? " " + T("app.between_and", { x: lados[0].etiqueta, x2: lados[1].etiqueta }) : lados.length ? " " + T("app.of_5", { x: lados[0].etiqueta }) + (pq.calle ? T("app.to_the_street") : T("app.to_the_outside")) : "";
      const flechas = MZ.DIR[pq.d][0] !== 0 ? [["▲", 0, -1, T("app.up")], ["▼", 0, 1, T("app.down")]] : [["◀", -1, 0, T("app.to_the_left")], ["▶", 1, 0, T("app.to_the_right")]];
      return '<div class="dg-token"><b>' + (pq.secreta ? T("app.secret_door") : T("app.door")) + "</b>" + esc(une) + "." +
        (!App.dg.libre ? ' <small class="muted">' + T("app.open_the_padlock_to_slide_it_change") + "</small>"
          : '<p class="dg-move">' + T("app.slide") + " " + flechas.map(([t, dx, dy, tt]) => '<button type="button" data-dg="puerta-mover" ' + k + ' data-dx="' + dx + '" data-dy="' + dy + '" title="' + T("app.one_square_along_the_same_wall", { tt }) + '" aria-label="' + T("app.slide_the_door", { tt }) + '">' + t + "</button>").join("") +
            ' <button type="button" data-dg="puerta-secreta" ' + k + ' data-yes="' + (pq.secreta ? "" : "1") + '">' + (pq.secreta ? T("app.stop_it_being_secret") : T("app.make_it_secret")) + "</button>" +
            (lados.length === 2 ? ' <button type="button" data-dg="puerta-quitar" ' + k + ' data-open="1" title="' + T("app.leaves_an_open_passage_without_a_door") + '">' + T("app.no_door_open_passage") + "</button>" : "") +
            (pq.calle ? "" : ' <button type="button" data-dg="puerta-quitar" ' + k + ' title="' + T("app.a_wall_is_left_where_it_was") + '">' + T("app.remove_from_the_map") + "</button>") + "</p>") + "</div>";
    };
    const nombreTipo ={ sala: T("app.room_3"), pasillo: T("app.corridor_3"), escalera: T("app.stairs_2") };
    // Un pasillo hecho de varios tramos (ver N.mazmorra.primerTramo) sale una vez en la lista, con el largo de lo que se ve de todo él.
    const primero = (e) => e.tipo === "pasillo" ? MZ.firstSegment(vis, e) : e;
    const aquiRaiz = (() => { const a = vis.elementos.find((x) => x.id === aquiId); return a ? primero(a) : null; })();
    const largoPasillo = (e) => { const r = primero(e); return vis.elementos.filter((x) => x.tipo === "pasillo" && primero(x) === r).reduce((n, x) => n + x.celdas.length, 0); };
    const escM = escalaMazmorra(mapa), mt = (n) => metrosMz(n, escM), interior = N.interior && N.interior.is(datos, mapa);
    const detalle = (e) => e.tipo === "sala" ? (interior ? "" : e.forma + ", ") + (e.ancho === e.alto ? mt(e.ancho) + " m" : mt(e.ancho) + " × " + mt(e.alto) + " m") + (e.salidas ? T("app.exit_s", { exits: e.salidas }) : "")
      : e.tipo === "pasillo" ? mt(largoPasillo(e)) + " m"
      : e.tipo === "escalera" && e.conecta ? (() => { const o = MZ.find(datos, e.conecta.mapa), oe = o && o.elementos.find((x) => x.id === e.conecta.el); return o ? (e.llegada ? T("app.they_come_from", { name: o.nombre }) : T("app.they_lead_to", { name: o.nombre })) + (oe ? " (" + oe.etiqueta + ")" : "") : ""; })() : "";
    // Lo que salió al dibujarlo (contenido de la sala, detalles…); un pasillo de varios tramos lo guarda en alguno de ellos.
    const notasDe = (e) => {
      const grupo = e.tipo === "pasillo" ? vis.elementos.filter((x) => x.tipo === "pasillo" && primero(x) === primero(e)) : [e];
      const g = grupo.find((x) => x.notas && x.notas.length);
      const propias = g ? g.notas : [];
      // Lo de «Entrada de la mazmorra» va con lo primero que se dibujó (lo que está en la entrada), en el plano de entrada.
      const primeroMapa = !mapa.base && mapa.elementos[0], enEntrada = primeroMapa && (e === primeroMapa || (e.tipo === "pasillo" && primero(e) === primero(primeroMapa)));
      const ent = enEntrada && mapa.notas && mapa.notas.length ? [T("app.entrance_2", { notes: mapa.notas.join(" ") })] : [];
      return ent.concat(propias).map((t) => " · " + esc(t)).join("");
    };
    // Los puntos de interés de esa sala, pasillo o escalera, con su ficha.
    const puntosHtml = (e) => {
      const ps = puntosDelElemento(mapa.elementos.find((x) => x.id === primero(e).id) || primero(e));
      return ps.length ? '<p class="dg-points">' + (ps.length > 1 ? T("app.points_of_interest") + " " : T("app.point_of_interest_3") + " ") + ps.map((p) => "<b>" + esc(visibleName(p.lista, p.el)) + '</b> <button type="button" data-edit="' + esc(p.lista) + '" data-id="' + esc(p.el.id) + '">' + T("app.open_sheet") + "</button>").join(" · ") + "</p>" : "";
    };
    // Un espacio para las notas del jugador en cada sala, pasillo o escalera (un pasillo de varios tramos tiene una sola).
    const cajaNota = (e) => {
      const r = primero(e), real = mapa.elementos.find((x) => x.id === r.id) || r;
      return '<textarea class="dg-player-note" rows="2" data-dg-note="' + esc(real.id) + '" data-map="' + esc(mapa.id) + '" aria-label="' + T("app.your_notes_on", { label: esc(e.etiqueta) }) + '" placeholder="' + T("app.your_notes_on_2", { label: esc(e.etiqueta) }) + '">' + esc(real.nota || "") + "</textarea>";
    };
    // Con el candado abierto: agrandar o achicar lo elegido de a un cuadrado (pedido del jugador, 2026-12-13). Una sala crece por la
    // derecha (x) o por abajo (y); un pasillo, por su punta, solo en el eje en el que va. Las escaleras no cambian de tamaño.
    const botonesTamano = (e) => {
      if (e.tipo === "escalera") return "";
      const ejeX = e.tipo === "pasillo" ? N.dungeon.DIR[e.d0][0] !== 0 : null;
      return ' <span class="dg-size">' + T("app.size") + " " + [["+x", "x", 1, T("app.one_square_wider_grows_to_the_right")], ["−x", "x", -1, T("app.one_square_narrower_shrinks_from_the")], ["+y", "y", 1, T("app.one_square_taller_grows_downwards")], ["−y", "y", -1, T("app.one_square_shorter_shrinks_from_the")]]
        .map(([t, eje, k, tt]) => {
          const no = ejeX !== null && (eje === "x") !== ejeX;
          return '<button type="button" data-dg="tamano" data-id="' + e.id + '" data-axis="' + eje + '" data-change="' + k + '"' + (no ? ' disabled title="' + T("app.this_corridor_runs_along_the_make_it", { x: (ejeX ? T("app.width") : T("app.height")) }) + " " + (ejeX ? "+x / −x" : "+y / −y") + '"' : ' title="' + (e.tipo === "pasillo" ? (k > 0 ? T("app.one_square_longer_at_the_end") : T("app.one_square_shorter_at_the_end")) : tt) + '"') + ">" + t + "</button>";
        }).join("") + "</span>";
    };
    const lista = vis.elementos.length
      ? '<ul class="dg-list">' + vis.elementos.filter((e) => primero(e) === e || e.id === sel).map((e) => '<li><button type="button" class="link' + (e.id === sel ? " selected" : "") + '" data-dg-el="' + e.id + '">' + esc(e.etiqueta) + "</button> " + esc(nombreTipo[e.tipo] + (detalle(e) ? ": " + detalle(e) : "")) + (e.id === aquiId || e === aquiRaiz ? ' <span class="dg-here-list">· ' + T("app.you_are_here_2") + "</span>" : "") + (e.superpone ? ' <span class="dg-notice">' + T("app.overlaps_2") + "</span>" : "") + "</li>").join("") + "</ul>"
      : '<p class="empty">' + T("app.nothing_has_been_drawn_yet_roll_a") + "</p>";
    const niveles = MZ.levels(datos, mapa).filter((x) => x === mapa || MZ.view(datos, x).elementos.length), hayNivel = (dir) => niveles.some((x) => (x.nivel || 0) === (mapa.nivel || 0) + dir);
    const P = App.dg.paneles = App.dg.paneles || {};
    const panel = (cual, html) => '<div class="map-panel" data-dg-box="' + cual + '"' + (P[cual] ? "" : " hidden") + ">" + html + "</div>";
    const nombreNivel = (n) => interior ? N.interior.floorName(n) : MZ.levelName(n);
    const cfgInt = interior ? configInteriores() : null;
    const h = '<div class="dlg-dungeon with-canvas"><div class="map-head"><h2>' + (interior ? T("app.floor_plan") : T("app.dungeon_map")) + '</h2>' +
      '<label class="dg-sel-map">' + T("app.dungeon") + ' <select data-dg-map aria-label="' + T("app.which_dungeon_to_see") + '">' + st.mapas.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === mapa.id ? " selected" : "") + ">" + esc(x.nombre) + "</option>").join("") + "</select></label>" +
      (niveles.length > 1 ? '<span class="dg-group dg-level" title="' + T("app.levels_of_this_dungeon_already") + '"><button type="button" data-dg="nivel" data-dir="1" title="' + T("app.go_up_to_the_level_above") + '" aria-label="' + T("app.go_up_a_level") + '"' + (hayNivel(1) ? "" : " disabled") + '>＋</button> <span class="dg-level-txt">' + esc(nombreNivel(mapa.nivel || 0).replace(/^./, (c) => c.toUpperCase())) + '</span> <button type="button" data-dg="nivel" data-dir="-1" title="' + T("app.go_down_to_the_level_below") + '" aria-label="' + T("app.go_down_a_level") + '"' + (hayNivel(-1) ? "" : " disabled") + '>－</button></span>' : "") +
      (gen ? '<span class="dg-group"><button type="button" data-dg="ver" aria-pressed="' + (gen.ver ? "true" : "false") + '" title="' + (gen.ver ? T("app.hides_again_what_you_havent_explored") : T("app.shows_the_whole_dungeon_even_what_you")) + '">' + (gen.ver ? T("app.hide") : T("app.reveal")) + "</button></span>"
        : cfgGen ? '<span class="dg-group"><button type="button" data-dg="generar" title="' + T("app.builds_the_whole_dungeon_at_once") + '">' + T("app.generate_2") + "</button></span>" : "") +
      '<span class="dg-group"><button type="button" data-dg="deshacer" title="' + T("app.removes_the_last_thing_placed_and") + '"' + (mapa.historial.length ? "" : " disabled") + ">" + T("app.undo") + "</button> " +
      '<button type="button" data-dg="candado" aria-pressed="' + (App.dg.libre ? "true" : "false") + '" title="' + (App.dg.libre ? T("app.rooms_and_doors_can_be_dragged_tap") : T("app.rooms_and_doors_are_locked_dragging")) + '">' + (App.dg.libre ? T("app.move_4") : T("app.locked")) + "</button></span>" +
      '<span class="dg-group map-zoom"><button type="button" data-dg="zoom" data-step="menos" title="' + T("app.zoom_out") + '" aria-label="' + T("app.zoom_out") + '">−</button> <button type="button" class="dg-zoom-txt" data-dg="zoom" data-step="uno" title="' + T("app.normal_size_100_centered_on_where_you") + '" aria-label="' + T("app.normal_size_centered_on_where_you_are") + '">' + Math.round(((App.dg.zoom) || 1) * 100) + '%</button> <button type="button" data-dg="zoom" data-step="mas" title="' + T("app.zoom_in") + '" aria-label="' + T("app.zoom_in") + '">+</button> <button type="button" data-dg="zoom" data-step="ajustar" title="' + T("app.show_the_whole_plan") + '">' + T("app.fit") + "</button></span></div>" +
      panel("fichas", panelFichasHtml('data-dg="ficha-nueva"', T("app.at_the_starting_point"))) +
      panel("piezas", panelPiezasMzHtml(interior)) +
      panel("elementos", lista) +
      panel("opciones", '<p><button type="button" data-dg="nuevo" title="' + T("app.starts_an_empty_map_for_example_for") + '">' + T("app.new_map") + '</button> <small class="muted">' + T("app.starts_an_empty_plan_for_another") + "</small></p>") +
      panel("ayuda", interior ? '<p class="help">' + esc((cfgInt && cfgInt.cfg.ayuda) || T("app.each_square_is_m", { mt: mt(1) })) + "</p>" : '<p class="help">' + T("app.each_square_is_3_m_generate_builds", { SHEETS_HELP: AYUDA_FICHAS }) + '</p>') +
      (App.dg.pieza ? '<p class="dg-msg dg-place" role="status">' + T("app.tap_the_plan_where_this_goes_2", { name: esc(App.dg.pieza.nombre) }) + ' <button type="button" data-dg="pieza-no">' + T("app.cancel") + "</button></p>" : "") +
      (App.dg.msg ? '<p class="dg-msg" role="status">' + esc(App.dg.msg) + "</p>" : "") +
      '<div class="dg-canvas' + (App.dg.libre ? " dg-free" : "") + (App.dg.pieza ? " dg-placing" : "") + '">' + dungeonSvg(mapa, sel) + '</div><div class="dg-side map-info"><h3>' + esc(mapa.nombre) + "</h3>" + resumenMazmorra(mapa) + pintarAccionesMazmorra(mapa) +
      // Sin nada elegido se muestra lo de donde estás (así se ve el contenido apenas entrás a una sala o un pasillo).
      (pq ? fichaPuerta() : "") +
      (!el && !pq && aquiRaiz ? '<div class="dg-token"><b>' + esc(aquiRaiz.etiqueta) + "</b> " + esc(nombreTipo[aquiRaiz.tipo] + (detalle(aquiRaiz) ? ": " + detalle(aquiRaiz) : "")) + notasDe(aquiRaiz) + puntosHtml(aquiRaiz) + cajaNota(aquiRaiz) + "</div>" : "") +
      (el ? '<div class="dg-token"><b>' + esc(el.etiqueta) + "</b> " + esc(nombreTipo[el.tipo] + (detalle(el) ? ": " + detalle(el) : "")) + notasDe(el) + puntosHtml(el) + cajaNota(el) + (!App.dg.libre ? "" : '<p class="dg-move">' + T("app.move_5") + " " + [["◀", -1, 0, T("app.to_the_left")], ["▲", 0, -1, T("app.up")], ["▼", 0, 1, T("app.down")], ["▶", 1, 0, T("app.to_the_right")]].map(([t, dx, dy, tt]) => '<button type="button" data-dg="mover" data-id="' + el.id + '" data-dx="' + dx + '" data-dy="' + dy + '" title="' + T("app.one_square_with_its_exits", { tt }) + '" aria-label="' + T("app.move_3", { tt }) + '">' + t + "</button>").join("") + ' <button type="button" data-dg="girar" data-id="' + el.id + '" title="' + T("app.turn_90_to_the_right") + '">' + T("app.turn") + "</button>" + botonesTamano(el) + ' <button type="button" data-dg="borrar" data-id="' + el.id + '">' + T("app.remove_from_the_map") + "</button></p>") +
"</div>" : "") +
      "</div></div>";
    // Al redibujar, lo que se veía queda en el mismo lugar aunque el dibujo crezca hacia arriba o a la izquierda (otro margen, algo nuevo).
    const previo = $(".dg-canvas"), svA = previo && previo.querySelector("svg"), vbA = svA && svA.viewBox.baseVal;
    const pos = previo ? [previo.scrollLeft, previo.scrollTop, vbA ? vbA.x : null, vbA ? vbA.y : null, Number(previo.dataset.zoom) || null, previo.dataset.map] : null;
    openSidePanel("mazmorra:" + mapa.id, T("app.plan_2", { name: mapa.nombre }), h, reabrir, () => {
      // En la barra de «Atrás»: los botones que abren cada panel (como en el mapa de casillas).
      $("#side-extra").innerHTML = [["fichas", T("app.tokens"), T("app.add_and_delete_player_tokens")], ["piezas", T("app.pieces"), T("app.place_rooms_corridors_stairs_doors_and")], ["elementos", T("app.elements", { nItems: vis.elementos.length }), T("app.list_of_rooms_corridors_and_stairs")], ["opciones", T("app.options"), T("app.new_map")], ["ayuda", T("app.help"), T("app.how_to_use_the_plan")]]
        .map(([c, t, tt]) => '<button type="button" data-dg-panel="' + c + '" aria-pressed="' + (P[c] ? "true" : "false") + '" title="' + tt + '">' + t + "</button>").join("");
    });
    const nuevo = $(".dg-canvas"), svN = nuevo && nuevo.querySelector("svg"), vbN = svN && svN.viewBox.baseVal, zN = App.dg.zoom || 1;
    if (nuevo) { nuevo.dataset.zoom = zN; nuevo.dataset.map = mapa.id; }
    if (nuevo && pos) {
      const corre = vbN && pos[2] !== null && pos[4] === zN && pos[5] === mapa.id;
      nuevo.scrollLeft = pos[0] + (corre ? (pos[2] - vbN.x) * zN : 0);
      nuevo.scrollTop = pos[1] + (corre ? (pos[3] - vbN.y) * zN : 0);
    }
    // Al abrir un plano (o cuando le salen más salas) se ajusta solo para que se vea entero, salvo que hayas puesto el zoom a mano.
    const cant = vis.elementos.length;
    if (!App.dg.zoomManual && (App.dg.ajusteMapa !== mapa.id || App.dg.ajusteCant !== cant)) { App.dg.ajusteMapa = mapa.id; App.dg.ajusteCant = cant; ajustarMazmorra(); }
  }

  function connectionsDialog(op) {
    const st = App.cx = Object.assign({ centro: null, modo: "centro", depth: 1, filtroLista: "", filtroTipo: "", resultado: null, msg: "" }, App.cx, op || {});
    const todas = todasConexiones();
    if (!st.centro || !CX.item(App.game, st.centro)) st.centro = elementoPorDefecto(todas);
    if (!st.centro) {
      openSidePanel("relaciones:", T("app.relationship_map"), '<div class="dlg-connections"><h2>' + T("app.relationship_map") + '</h2><p class="empty">' + T("app.there_are_no_npcs_places_threads_or") + "</p></div>", () => connectionsDialog());
      return;
    }
    const centro = st.centro;
    const vec = CX.neighbors(todas, centro, nombreRef);
    const dis = st.modo === "todo" && todas.length ? disponerTodo(todas) : disponerCentro(centro, todas, st.depth);
    const tiposUsados = Array.from(new Set(vec.map((v) => v.conexion.tipo).filter(Boolean)));
    const listasUsadas = Array.from(new Set(vec.map((v) => v.con.lista)));
    if (st.filtroLista && !listasUsadas.includes(st.filtroLista)) st.filtroLista = "";
    if (st.filtroTipo && !tiposUsados.includes(st.filtroTipo)) st.filtroTipo = "";
    const filtrados = vec.filter((v) => (!st.filtroLista || v.con.lista === st.filtroLista) && (!st.filtroTipo || v.conexion.tipo === st.filtroTipo));
    const sel = (valor, actual) => (valor === actual ? " selected" : "");
    const opcionesFuerza = (f) => [1, 2, 3, 4, 5].map((x) => '<option value="' + x + '"' + (x === f ? " selected" : "") + ">" + x + " · " + CX.STRENGTH_NAMES[x] + "</option>").join("");

    let h = '<div class="dlg-connections"><h2>' + T("app.relationship_map") + "</h2>" +
      '<p class="cn-bar"><label>' + T("app.element") + ' <select data-cn-center aria-label="' + T("app.element_in_the_center") + '">' + opcionesElementos(claveRef(centro)) + "</select></label> " +
      "<label>" + T("app.see") + ' <select data-cn-mode aria-label="' + T("app.what_to_show") + '"><option value="centro"' + sel("centro", st.modo) + ">" + T("app.around_this_element") + '</option><option value="todo"' + sel("todo", st.modo) + ">" + T("app.the_whole_map") + "</option></select></label> " +
      (st.modo === "centro" ? "<label>" + T("app.up_to") + ' <select data-cn-depth aria-label="' + T("app.up_to_how_many_steps_away") + '"><option value="1"' + (st.depth === 1 ? " selected" : "") + ">" + T("app.its_direct_connections") + '</option><option value="2"' + (st.depth === 2 ? " selected" : "") + ">" + T("app.two_steps") + "</option></select></label> " : "") +
      '<button type="button" data-cn="ficha" title="' + T("app.open_the_sheet_of_the_element") + '">' + T("app.open_sheet") + "</button></p>" +
      '<div class="cn-body"><div class="cn-canvas">' + (todas.length ? svgConexiones(dis, todas, centro) : '<p class="empty">' + T("app.there_are_no_connections_yet_use") + "</p>") +
      '<p class="cn-legend"><small class="muted">' + T("app.the_thicker_the_line_and_the_higher", { TYPES: CX.TYPES.map((t) => '<span class="cn-type" style="--c:' + t.color + '">' + esc(t.texto) + "</span>").join(" ") }) +
      "</small></p></div>" +
      '<div class="cn-side"><h3>' + esc(nombreRef(centro)) + ' <small class="muted">' + esc(textoLista(centro.lista)) + "</small></h3>";

    // Vecinos ordenados por intensidad.
    if (vec.length) {
      h += '<p class="cn-filters"><label>' + T("app.list") + ' <select data-cn-filter-list><option value="">' + T("app.all") + "</option>" + listasUsadas.map((l) => '<option value="' + esc(l) + '"' + sel(l, st.filtroLista) + ">" + esc(textoLista(l)) + "</option>").join("") + "</select></label> " +
        "<label>" + T("app.type_2") + ' <select data-cn-filter-type><option value="">' + T("app.all_2") + "</option>" + tiposUsados.map((t) => '<option value="' + esc(t) + '"' + sel(t, st.filtroTipo) + ">" + esc(t) + "</option>").join("") + "</select></label></p>";
      h += '<ul class="cn-neighbors">' + filtrados.map((v) => {
        const c = v.conexion;
        const par = ' data-to="' + esc(claveRef(c.a)) + '" data-b="' + esc(claveRef(c.b)) + '"';
        return '<li><button type="button" class="link" data-cn="centrar" data-list="' + esc(v.con.lista) + '" data-id="' + esc(v.con.id) + '" title="' + T("app.center_the_map_on_this_element") + '">' + esc(nombreRef(v.con)) + "</button> " +
          '<small class="muted">' + esc(textoLista(v.con.lista)) + "</small><br>" +
          '<select class="cn-strength-sel" data-cn-strength' + par + ' aria-label="' + T("app.intensity_2") + '">' + opcionesFuerza(c.fuerza) + "</select> " +
          '<input class="cn-type-in" list="cn-types" data-cn-type' + par + ' value="' + esc(c.tipo || "") + '" placeholder="tipo" aria-label="' + T("app.type_of_connection") + '"> ' +
          (c.derived
            ? '<small class="muted" title="' + T("app.it_comes_from_a_field_on_the") + '">' + T("app.from_the_sheet", { of: esc(c.de) }) + "</small>"
            : '<button type="button" data-cn="borrar" data-id="' + esc(c.id) + '" title="' + T("app.remove_this_connection") + '" aria-label="' + T("app.remove_connection") + '">×</button>') + "</li>";
      }).join("") + (filtrados.length ? "" : '<li class="empty">' + T("app.none_with_that_filter") + "</li>") + "</ul>";
    } else h += '<p class="empty">' + T("app.this_element_has_no_connections_yet") + "</p>";

    // Conectar con otro.
    h += '<form id="connection-form" class="cn-new"><h4>' + T("app.connect_with") + "</h4><label>" + T("app.with_2") + ' <select name="con" required><option value="">' + T("app.choose") + "</option>" + opcionesElementos("", centro) + "</select></label> " +
      "<label>" + T("app.intensity_2") + ' <select name="fuerza">' + opcionesFuerza(CX.DEFAULT_STRENGTH) + "</select></label> " +
      "<label>" + T("app.type_2") + ' <input name="tipo" list="cn-types" placeholder="' + T("app.ally_enemy_family") + '"></label> <button class="primary">' + T("app.connect") + "</button></form>" +
      '<datalist id="cn-types">' + CX.TYPES.map((t) => '<option value="' + esc(t.id) + '">').join("") + "</datalist>";

    // Elegir uno con un dado ponderado por la intensidad.
    h += '<div class="cn-choose"><h4>' + T("app.pick_one") + '</h4><p class="help">' + T("app.rolls_a_die_among_the_ones_above") + "</p>" +
      '<button type="button" class="primary" data-cn="elegir"' + (filtrados.length ? "" : " disabled") + ">" + T("app.pick_one_of", { nFiltered: filtrados.length }) + "</button>";
    if (st.resultado) {
      const r = st.resultado;
      h += '<div class="cn-result"><p><b>' + esc(r.nombre) + '</b> <small class="muted">' + T("app.roll_of", { roll: r.tirada, total: r.total }) + '</small></p><table class="table"><tbody>' +
        r.candidates.map((c) => "<tr" + (c.elegido ? ' class="chosen"' : "") + "><td>" + esc(c.nombre) + "</td><td>" + (c.desde === c.hasta ? c.desde : c.desde + "-" + c.hasta) + "</td><td>" + Math.round(c.prob * 100) + " %</td></tr>").join("") + "</tbody></table></div>";
    }
    h += "</div>" + (st.msg ? '<p class="learned">' + esc(st.msg) + "</p>" : "") + "</div></div></div>";
    st.msg = "";
    const centroVista = Object.assign({}, centro);
    openSidePanel("relaciones:" + claveRef(centro), T("app.relationships", { refName: nombreRef(centro) }), h, () => connectionsDialog({ centro: centroVista }));
  }

  function elegirPorConexion() {
    const st = App.cx;
    const vec = CX.neighbors(todasConexiones(), st.centro, nombreRef).filter((v) => (!st.filtroLista || v.con.lista === st.filtroLista) && (!st.filtroTipo || v.conexion.tipo === st.filtroTipo));
    const r = CX.choose(vec);
    if (!r) return;
    const nombre = nombreRef(r.elegido.con);
    st.resultado = { nombre, tirada: r.tirada, total: r.total, candidates: r.candidates.map((c) => ({ nombre: nombreRef(c.neighbor.con), desde: c.desde, hasta: c.hasta, prob: c.probabilidad, elegido: c === r.candidates.find((x) => x.neighbor === r.elegido) })) };
    App.game.annotate({ tipo: "sistema", texto: T("app.connections_of_was_picked_roll_of_by", { refName: nombreRef(st.centro), name: nombre, roll: r.tirada, total: r.total }) });
  }

  // Cambia la intensidad o el tipo de una conexión (la deriva de una ficha queda fijada a mano).
  function cambiarConexion(a, b, cambios) {
    const ra = leerRef(a), rb = leerRef(b);
    if (!ra || !rb) return;
    const actual = todasConexiones().find((c) => CX.pairKey(c.a, c.b) === CX.pairKey(ra, rb));
    if (!actual) return;
    CX.save(App.game, Object.assign({ a: ra, b: rb, fuerza: actual.fuerza, tipo: actual.tipo }, cambios));
  }

  // ---------- Mapa de hexágonos ----------
  // Una lista con `mapa: { campo, color_por }` dibuja sus elementos en una grilla de hexágonos según el código del campo
  // (columna + fila, ej. 1307 = columna 13, fila 07). No guarda nada aparte: sale de los códigos.

  const HEX = 30;

  // Códigos de casilla (en utiles.js): admiten negativos, ej. -01-05 (el mapa crece más allá del 00).
  const leerCodigo = U.readCode, codigoCasilla = U.hexCode, cifras = U.digits;
  // Columnas o filas que bajan medio hexágono (también con números negativos: −1 es impar).
  function bajaHex(n, cfg) { const impar = Math.abs(n % 2) === 1; return cfg.desplazadas === "pares" ? !impar : impar; }

  function configMapa(lista) {
    const todos = App.game.datos.mapas = App.game.datos.mapas || {};
    // Siempre el mismo objeto: quien lo guardó (ej. al generar, que espera y mientras tanto el mapa se repinta) sigue escribiendo en el de la partida.
    const cfg = todos[lista] = todos[lista] || {};
    if (!cfg.orientacion) cfg.orientacion = "plano";
    if (!cfg.desplazadas) cfg.desplazadas = "impares";
    return cfg;
  }

  // Centro de un hexágono. `col` y `fila` son los números reales del código (de ellos depende cuáles bajan);
  // `o` ({ c0, f0 }) es la esquina visible, para no dejar espacio vacío a la izquierda y arriba.
  function centroHex(col, fila, cfg, o) {
    o = o || { c0: 0, f0: 0 };
    const alto = Math.sqrt(3) * HEX;
    const baja = (n) => bajaHex(n, cfg);
    const dc = col - o.c0, df = fila - o.f0;
    if (cfg.orientacion === "punta") return { x: alto / 2 + dc * alto + (baja(fila) ? alto / 2 : 0), y: HEX + df * 1.5 * HEX };
    return { x: HEX + dc * 1.5 * HEX, y: alto / 2 + df * alto + (baja(col) ? alto / 2 : 0) };
  }

  function puntosHex(cx, cy, punta, radio) {
    const p = [], r = radio || HEX;
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 180) * (60 * k + (punta ? 30 : 0));
      p.push((cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1));
    }
    return p.join(" ");
  }

  // Lugares con código: Map "col,fila" → { col, fila, ancho, items }. `sinLeer` = los que tienen un código que no se entiende.
  function celdasMapa(lista) {
    const campo = App.content.estado.listas[lista].mapa.campo;
    const celdas = new Map(), sinLeer = [];
    for (const it of App.game.list(lista)) {
      const bruto = (it.campos || {})[campo];
      if (it.cerrado || !bruto) continue;
      const cod = leerCodigo(bruto);
      if (!cod) { sinLeer.push(it); continue; }
      const k = cod.col + "," + cod.row;
      if (!celdas.has(k)) celdas.set(k, Object.assign(cod, { items: [] }));
      celdas.get(k).items.push(it);
    }
    return { celdas, sinLeer };
  }

  // ¿Se sabe algo de esta casilla? Con «lo que sé» (color_por) vacío hay niebla: la casilla se ve gris y sin título.
  function seSabe(def, it) {
    const k = def.mapa.color_por;
    return !k || !!String((it.campos || {})[k] || "");
  }

  // Color según el rasgo principal (paleta del paquete).
  function colorCasilla(def, it) {
    const col = def.mapa.colores;
    if (!col) return "var(--accent)";
    return col.paleta[String((it.campos || {})[col.campo] || "")] || col.defecto || "var(--accent)";
  }

  // Descubrir al recorrer (`mapa.descubrir`): qué se sabe de cada casilla se guarda en el mapa de la partida
  // (`datos.mapas.<lista>.conocidas`), no en la ficha. "todo" = se ve como siempre; "terreno" = solo su terreno; nada = niebla.
  const NIVELES_VISTO = ["", "terreno", "todo"];
  function hayNieblaMapa(def, cfg) { return !!cfg.niebla && !!(def.mapa.color_por || def.mapa.descubrir); }
  function campoTerrenoMapa(def) { return (def.mapa.descubrir || {}).campo_terreno || (def.mapa.generador || {}).campo_terreno || ""; }
  function nivelVisto(def, cfg, k, it) {
    if (def.mapa.descubrir) return cfg.aqui === k ? "todo" : String((cfg.conocidas || {})[k] || "");
    return seSabe(def, it) ? "todo" : "";
  }
  function subirVisto(cfg, k, nivel) {
    if (NIVELES_VISTO.indexOf(nivel) < 1) return;
    cfg.conocidas = cfg.conocidas || {};
    if (NIVELES_VISTO.indexOf(nivel) > NIVELES_VISTO.indexOf(String(cfg.conocidas[k] || ""))) cfg.conocidas[k] = nivel;
  }
  function terrenoDe(def, it) {
    const campo = campoTerrenoMapa(def), id = String(((it && it.campos) || {})[campo] || "");
    const v = ((def.campos[campo] || {}).valores || []).find((x) => x.id === id);
    return { id, texto: v ? v.texto : id, color: (def.mapa.colores && def.mapa.colores.paleta[id]) || "var(--muted)" };
  }

  // Dónde está el jugador: lo que guardó o, por defecto, el centro del mapa.
  function posicionActual(cfg, c0, c1, f0, f1) {
    if (cfg.aqui) { const [c, f] = cfg.aqui.split(",").map(Number); return { c, f }; }
    return { c: Math.round((c0 + c1) / 2), f: Math.round((f0 + f1) / 2) };
  }

  const ZOOM_MIN = 0.1, ZOOM_MAX = 3;

  function aplicarZoom(lista, z, punto) {
    const l = $(".map-canvas"), s = l && l.querySelector("svg");
    if (!s) return;
    z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
    const W = Number(s.dataset.w), H = Number(s.dataset.h);
    // El zoom se centra en la vista, o en el punto (px dentro del lienzo) donde está el puntero.
    const mx = punto ? punto.x : l.clientWidth / 2, my = punto ? punto.y : l.clientHeight / 2;
    const cx = (l.scrollLeft + mx) / (s.clientWidth || 1), cy = (l.scrollTop + my) / (s.clientHeight || 1);
    s.setAttribute("width", Math.ceil(W * z)); s.setAttribute("height", Math.ceil(H * z));
    l.scrollLeft = cx * W * z - mx; l.scrollTop = cy * H * z - my;
    $("#zoom-txt").textContent = Math.round(z * 100) + "%";
    configMapa(lista).zoom = z;
    App.game.save();
  }

  function zoomDelMapa(lista) { return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, configMapa(lista).zoom || 1)); }

  function cambiarZoom(lista, orden) {
    const l = $(".map-canvas"), s = l && l.querySelector("svg");
    if (!s) return;
    const z = zoomDelMapa(lista);
    if (orden === "+") aplicarZoom(lista, z * 1.25);
    else if (orden === "-") aplicarZoom(lista, z / 1.25);
    else if (orden === "ajustar") aplicarZoom(lista, Math.min(l.clientWidth / Number(s.dataset.w), l.clientHeight / Number(s.dataset.h)) * 0.98);
    else aplicarZoom(lista, Number(orden) || 1);
  }

  function centrarEnAqui(lista) {
    const l = $(".map-canvas"), s = l && l.querySelector("svg");
    if (!s) return;
    const z = zoomDelMapa(lista);
    l.scrollLeft = Number(s.dataset.ax) * z - l.clientWidth / 2;
    l.scrollTop = Number(s.dataset.ay) * z - l.clientHeight / 2;
  }

  // Paneles del mapa que se abren desde la barra (opciones, leyenda): se recuerdan al repintar.
  function pintarPanelesMapa(m, paneles) {
    if (!m) return;
    for (const p of m.querySelectorAll(".map-panel")) p.hidden = !paneles[p.dataset.panel];
    for (const b of document.querySelectorAll("#side-extra [data-map-panel]")) b.setAttribute("aria-pressed", paneles[b.dataset.mapPanel] ? "true" : "false");
  }

  function alternarPanelMapa(cual) {
    const m = $("#side-content .dlg-map");
    if (!m) return;
    const recuerdo = (App.side.mapas || {})[m.dataset.list];
    if (!recuerdo) return;
    const paneles = recuerdo.paneles = recuerdo.paneles || {};
    paneles[cual] = !paneles[cual];
    pintarPanelesMapa(m, paneles);
  }

  function dialogoMapa(lista, sel, mensaje) {
    const def = App.content.estado.listas[lista];
    if (!def || !def.mapa || !def.mapa.campo) return false;
    // Al lado del registro: al repintarse (cambió la partida, o «Atrás») conserva la casilla elegida y el desplazamiento.
    const claveVista = "mapa:" + lista, tituloVista = def.mapa.texto || T("app.map");
    // (Si se vuelve con «Atrás» desde otra vista, lo recuerda `App.lat.mapas`.)
    App.side.mapas = App.side.mapas || {};
    const recuerdo = App.side.mapas[lista] = App.side.mapas[lista] || {};
    const previo = $("#side-content .dlg-map[data-list='" + CSS.escape(lista) + "']");
    if (sel === undefined && App.side.refrescando) sel = (previo && previo.dataset.sel) || recuerdo.sel;
    const lienzoPrevio = App.side.refrescando && previo && previo.querySelector(".map-canvas");
    const scrollPrevio = lienzoPrevio ? [lienzoPrevio.scrollLeft, lienzoPrevio.scrollTop] : App.side.refrescando ? recuerdo.scroll : null;
    const reabrir = () => dialogoMapa(lista);
    const cfg = configMapa(lista), punta = cfg.orientacion === "punta";
    const { celdas, sinLeer } = celdasMapa(lista);
    const niebla = hayNieblaMapa(def, cfg), zoom = zoomDelMapa(lista);
    const guia = def.mapa.guia_rapida;
    const titulo = '<h2>' + esc(def.mapa.texto || T("app.map")) + N.help.button("mapa:" + lista) +
      (guia && guia.texto ? ' <button type="button" class="map-guide" data-help-op="nota" data-help-v="mapa-guia:' + esc(lista) + '" title="' + T("app.opens_or_closes_a_summary_of_how") + '">' + esc(guia.boton || T("app.how_it_works_2")) + "</button>" : "") + "</h2>";
    // Cómo se numera, generar y deshacer: con el mapa ya dibujado van en un panel que se abre desde la barra de arriba.
    const opciones = '<p class="map-config">' + T("app.hexes") + ' <select data-map-cfg="orientacion" aria-label="' + T("app.orientation") + '"><option value="plano"' + (punta ? "" : " selected") + ">" + T("app.flat_side_up") + '</option><option value="punta"' + (punta ? " selected" : "") + ">" + T("app.point_up") + "</option></select> " +
      "<select data-map-cfg=\"desplazadas\" aria-label=\"" + T("app.which_ones_sit_half_a_hex_lower") + "\"><option value=\"impares\"" + (cfg.desplazadas === "impares" ? " selected" : "") + ">" + (punta ? T("app.odd_rows") : T("app.odd_columns")) + " " + T("app.sit_lower") + "</option><option value=\"pares\"" + (cfg.desplazadas === "pares" ? " selected" : "") + ">" + (punta ? T("app.even_rows") : T("app.even_columns")) + " " + T("app.sit_lower") + "</option></select> " +
      "<small>" + T("app.as_your_map_numbers_them_remembered_in") + "</small> " +
      (def.mapa.generador ? '<button type="button" class="primary" data-generate-map="' + esc(lista) + '" title="' + T("app.create_a_new_map_with_random_terrain") + '">' + T("app.generate_a_map") + "</button>" : "") + "</p>" +
      pintarLote(lista, cfg);
    const barraZoom = '<p class="map-config"><span class="map-zoom"><button type="button" data-zoom="-" title="' + T("app.zoom_out_the_mouse_wheel_works_too") + '" aria-label="' + T("app.zoom_out") + '">−</button> <span id="zoom-txt">' + Math.round(zoom * 100) + '%</span> ' +
      '<button type="button" data-zoom="+" title="' + T("app.zoom_in_the_mouse_wheel_works_too") + '" aria-label="' + T("app.zoom_in") + '">+</button> <button type="button" data-zoom="ajustar" title="' + T("app.fit_the_whole_map_in_the_window") + '">' + T("app.fit") + '</button> <button type="button" data-zoom="1" title="' + T("app.normal_size") + '">100 %</button> ' +
      '<button type="button" data-go-here title="' + T("app.center_the_map_on_your_location") + '">' + T("app.my_location") + "</button></span> " +
      (def.mapa.color_por || def.mapa.descubrir ? '<label class="map-view" title="' + (def.mapa.descubrir ? T("app.hexes_you_havent_visited_yet_look_grey") : T("app.hexes_you_know_nothing_about_yet_what")) + " " + T("app.fog_hide_what_i_dont_know") + '"><input type="checkbox" data-map-cfg="niebla"' + (cfg.niebla ? " checked" : "") + "> " + T("app.fog") + "</label>" : "") + "</p>";
    const tam = cfg.tam;
    if (!celdas.size && !tam) {
      openSidePanel(claveVista, tituloVista, '<div class="dlg-map" data-list="' + esc(lista) + '">' + titulo + opciones + '<p class="empty">' + T("app.there_are_no_places_yet_with_a") + "</p>" +
        (sinLeer.length ? "<p><small>" + T("app.not_understood", { unread: sinLeer.map((x) => esc(x.nombre)).join(", ") }) + "</small></p>" : "") + "</div>", reabrir);
      return;
    }
    let c0 = Infinity, c1 = -Infinity, f0 = Infinity, f1 = -Infinity, ancho = 2;
    for (const c of celdas.values()) { c0 = Math.min(c0, c.col); c1 = Math.max(c1, c.col); f0 = Math.min(f0, c.row); f1 = Math.max(f1, c.row); ancho = Math.max(ancho, c.ancho); }
    // Sin mapa generado se deja una casilla de margen (sin pasar del 00 si tus códigos no son negativos: un mapa de papel empieza en 00 o 01).
    if (celdas.size && !tam) { c0 = c0 === 0 ? 0 : c0 - 1; f0 = f0 === 0 ? 0 : f0 - 1; c1 += 1; f1 += 1; }
    if (tam) { c0 = Math.min(c0, tam.c0); f0 = Math.min(f0, tam.f0); c1 = Math.max(c1, tam.c0 + tam.cols - 1); f1 = Math.max(f1, tam.f0 + tam.filas - 1); ancho = Math.max(ancho, cifras(c0, c1, f0, f1)); }
    c1 = Math.min(c1, c0 + 79); f1 = Math.min(f1, f0 + 79);
    const aqui = posicionActual(cfg, c0, c1, f0, f1), aquiK = aqui.c + "," + aqui.f;
    // La intensidad dice cuánto se sabe (campo `color_por`): del más tenue al más fuerte.
    const cc = def.campos && def.campos[def.mapa.color_por];
    const estados = ((cc && cc.valores) || []).filter((v) => v.id !== "");
    const intensidad = (it) => {
      if (!estados.length) return 0.85;
      const i = estados.findIndex((v) => v.id === String(((it.campos || {})[def.mapa.color_por]) || ""));
      return i < 0 ? 0.6 : 0.45 + 0.55 * (estados.length > 1 ? i / (estados.length - 1) : 1);
    };
    const colores = def.mapa.colores, presentes = new Map();
    // Marcas (`mapa.marcas`, ej. 💀 en las casillas con una mazmorra): lo que hay en la casilla o dentro de ella (no tachado)
    // con ese valor en ese campo. Se ven solo en las casillas que conocés del todo.
    const marcas = Array.isArray(def.mapa.marcas) ? def.mapa.marcas : [], marcasVistas = new Map();
    const marcasDe = (celda) => {
      if (!marcas.length || !celda) return [];
      const todos = new Set();
      for (const it of celda.items) for (const id of withDescendants(lista, it.id)) todos.add(id);
      const els = App.game.list(lista).filter((x) => todos.has(x.id) && !x.cerrado);
      return marcas.map((m) => ({ m, els: els.filter((x) => (m.valores || []).includes(String((x.campos || {})[m.campo] || ""))) })).filter((x) => x.els.length);
    };
    // Dibujo de una marca (`marca.svg`: lista de { d, c } = trazo en una grilla de 24×24 y su color), con contorno oscuro para que se lea.
    const trazosMarca = (m) => Array.isArray(m.svg) ? m.svg.filter((p) => p && typeof p.d === "string").map((p) =>
      '<path d="' + esc(p.d) + '" fill="' + esc(String(p.c || "#ccc")) + '" stroke="#15151a" stroke-width="1.3" stroke-linejoin="round"/>').join("") : "";
    let svg = "", pin = "", anchoSvg = 0, altoSvg = 0, ax = 0, ay = 0, hayNiebla = false;
    for (let f = f0; f <= f1; f++) {
      for (let c = c0; c <= c1; c++) {
        const { x, y } = centroHex(c, f, cfg, { c0, f0 });
        anchoSvg = Math.max(anchoSvg, x + HEX); altoSvg = Math.max(altoSvg, y + HEX);
        const k = c + "," + f, celda = celdas.get(k);
        const codigo = codigoCasilla(c, f, ancho);
        const it = celda && celda.items[0];
        const visto = !celda ? "" : niebla ? nivelVisto(def, cfg, k, it) : "todo";
        const sabe = visto === "todo", soloTerreno = visto === "terreno";
        const terr = soloTerreno ? terrenoDe(def, it) : null;
        let estilo = "", interior = "", terreno2 = "";
        if (celda && sabe) {
          // Borde (el anillo de afuera): el color del terreno. Interior: el del rasgo principal. Si son el mismo, se ve
          // de un solo color. Sin terreno anotado, todo del color del rasgo.
          const tc = terrenoDe(def, it), op = intensidad(it).toFixed(2), rasgo = String((it.campos || {})[colores ? colores.campo : ""] || "");
          estilo = "fill:" + (tc.id ? tc.color : colorCasilla(def, it)) + ";fill-opacity:" + op;
          interior = "fill:" + colorCasilla(def, it) + ";fill-opacity:" + op;
          if (colores) presentes.set(rasgo, colorCasilla(def, it));
          if (colores && tc.id) presentes.set(tc.id, tc.color);
          if (tc.id && rasgo && rasgo !== tc.id) terreno2 = tc.texto.split(" / ")[0];   // «Bosque / jungla» → «Bosque»
        } else if (soloTerreno) {
          estilo = "fill:" + terr.color + ";fill-opacity:.5";
          if (colores && terr.id) presentes.set(terr.id, terr.color);
        } else if (celda) { estilo = "fill:var(--muted);fill-opacity:.22"; hayNiebla = true; }
        const nombre = sabe ? it.nombre : soloTerreno ? terr.texto : "";
        const esAqui = k === aquiK;
        if (esAqui) { ax = x; ay = y; }
        const mc = sabe ? marcasDe(celda) : [];
        for (const { m } of mc) marcasVistas.set(m.icono, { t: m.texto || "", c: m.color || "", m });
        svg += '<g class="hx' + (celda ? " filled" : "") + (celda && !sabe && !soloTerreno ? " fog" : "") + (soloTerreno ? " terrain-only" : "") + (esAqui ? " here" : "") + (k === sel ? " sel" : "") + '" data-hx="' + k + '"><title>' +
          esc(codigo + (sabe ? " · " + celda.items.map((z) => z.nombre).join(" / ") : soloTerreno ? " · " + T("app.you_only_know_the_terrain", { text: terr.texto }) : celda ? " · " + T("app.unknown") : " " + T("app.not_written_down")) + (esAqui ? " · " + T("app.you_are_here_2") : "") + mc.map(({ m, els }) => " · " + (m.texto || m.icono) + ": " + els.map((z) => z.nombre).join(", ")).join("")) + "</title>" +
          '<polygon points="' + puntosHex(x, y, punta) + '"' + (estilo ? ' style="' + estilo + '"' : "") + "/>" +
          (interior ? '<polygon class="hx-interior" points="' + puntosHex(x, y, punta, HEX - 6) + '" style="' + interior + '"/>' : "") +
          '<text x="' + x.toFixed(1) + '" y="' + (y + (mc.length ? 3 : 0) - (terreno2 ? 9 : nombre ? 5 : 0)).toFixed(1) + '" class="hx-code">' + codigo + "</text>" +
          (nombre ? '<text x="' + x.toFixed(1) + '" y="' + (y + (mc.length ? 3 : 0) + (terreno2 ? 2 : 8)).toFixed(1) + '" class="hx-name">' + esc(nombre.length > 11 ? nombre.slice(0, 10) + "…" : nombre) + (sabe && celda.items.length > 1 ? " +" + (celda.items.length - 1) : "") + "</text>" : "") +
          // Si el rasgo no es el terreno, debajo va el terreno: «<Ártico>».
          (terreno2 ? '<text x="' + x.toFixed(1) + '" y="' + (y + (mc.length ? 3 : 0) + 11).toFixed(1) + '" class="hx-ter">' + esc("<" + (terreno2.length > 10 ? terreno2.slice(0, 9) + "…" : terreno2) + ">") + "</text>" : "") +
          // Cada marca va en una insignia redonda oscura con borde claro, para que se lea sobre cualquier color de casilla.
          mc.map(({ m }, i) => {
            const bx = x + (i - (mc.length - 1) / 2) * 21, by = y - (terreno2 ? 21 : 19);
            // Con dibujo propio (`svg` en la marca): ícono a color, sin insignia.
            if (trazosMarca(m)) return '<g transform="translate(' + (bx - 11).toFixed(1) + " " + (by - 11).toFixed(1) + ') scale(.9167)" pointer-events="none">' + trazosMarca(m) + "</g>";
            return '<circle class="hx-mark-bg"' + (m.color ? ' style="fill:' + esc(m.color) + ';fill-opacity:1"' : "") + ' cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="9"/><text x="' + bx.toFixed(1) + '" y="' + (by + 4.2).toFixed(1) + '" class="hx-mark">' + esc(m.icono) + "</text>";
          }).join("") +
          "</g>";
        // «Estás acá»: el 📍 pegado a la derecha del número de la casilla, un poco inclinado, para que no se confunda con la de abajo.
        // Se dibuja al final (arriba de todo): si no, las casillas que se dibujan después le tapan la cabeza.
        if (esAqui) {
          const px = x + codigo.length * 2.4 + 1.5, py = y + (mc.length ? 3 : 0) - (terreno2 ? 9 : nombre ? 5 : 0) - 1;
          pin = '<g class="hx" pointer-events="none"><text x="' + px.toFixed(1) + '" y="' + py.toFixed(1) + '" transform="rotate(20 ' + px.toFixed(1) + " " + py.toFixed(1) + ')" class="hx-here">📍</text></g>';
        }
      }
    }
    svg += pin;
    // Leyenda: los colores que hay en pantalla y qué significa la intensidad.
    const campoColor = colores && def.campos[colores.campo];
    const nombreTipo = (id) => { const v = campoColor && (campoColor.valores || []).find((x) => x.id === id); return v ? v.texto : id || T("app.no_feature"); };
    const leyenda = '<p class="map-legend">' + Array.from(presentes).map(([id, color]) => '<span><i style="background:' + color + '"></i>' + esc(nombreTipo(id)) + "</span>").join("") +
      (hayNiebla ? '<span><i style="background:var(--muted);opacity:.4"></i>' + T("app.unknown_2") + "</span>" : "") +
      Array.from(marcasVistas).map(([ic, v]) => (trazosMarca(v.m) ? '<span><svg viewBox="0 0 24 24" width="20" height="20" style="vertical-align:middle">' + trazosMarca(v.m) + "</svg> " + esc(v.t) + "</span>" : '<span><b class="hx-legend-mark"' + (v.c ? ' style="background:' + esc(v.c) + '"' : "") + ">" + esc(ic) + "</b> " + esc(v.t) + "</span>")).join("") +
      (estados.length ? "<span><small>" + T("app.stronger_color_you_know_more_about_the") + "</small></span>" : "") + "</p>";
    const paneles = recuerdo.paneles = recuerdo.paneles || {};
    const panel = (cual, html) => '<div class="map-panel" data-panel="' + cual + '"' + (paneles[cual] ? "" : " hidden") + ">" + html + "</div>";
    // `con-lienzo`: el mapa se estira para ocupar el alto que dejan libre el título y la ficha de la casilla.
    openSidePanel(claveVista, tituloVista, '<div class="dlg-map with-canvas" data-list="' + esc(lista) + '" data-width="' + ancho + '" data-here="' + aquiK + '">' +
      '<div class="map-head">' + titulo + barraZoom + "</div>" + panel("opciones", opciones) + panel("leyenda", leyenda) +
      '<div class="map-canvas"><svg data-w="' + Math.ceil(anchoSvg) + '" data-h="' + Math.ceil(altoSvg) + '" data-ax="' + ax.toFixed(1) + '" data-ay="' + ay.toFixed(1) + '" width="' + Math.ceil(anchoSvg * zoom) + '" height="' + Math.ceil(altoSvg * zoom) +
      '" viewBox="0 0 ' + Math.ceil(anchoSvg) + " " + Math.ceil(altoSvg) + '" role="img" aria-label="' + T("app.hex_map") + '">' + svg + "</svg></div>" +
      '<div id="map-info" class="map-info"></div>' +
      (sinLeer.length ? "<p><small>" + T("app.codes_that_are_not_understood", { unread: sinLeer.map((x) => esc(x.nombre)).join(", ") }) + "</small></p>" : "") + "</div>",
    reabrir,
    (c) => {
      // En la barra de «Atrás»: los botones que abren las opciones y la leyenda (se vacía sola al cambiar de vista).
      $("#side-extra").innerHTML =
        '<button type="button" data-map-panel="opciones" title="' + T("app.how_the_hexes_are_numbered_generate_a") + '">' + T("app.map_options") + "</button>" +
        '<button type="button" data-map-panel="leyenda" title="' + T("app.what_each_color_and_icon_means") + '">' + T("app.key") + "</button>";
      pintarPanelesMapa(c.querySelector(".dlg-map"), paneles);
      if (sel) {
        pintarInfoHex(lista, sel, ancho);
        if (mensaje) $("#map-info").insertAdjacentHTML("afterbegin", '<p class="map-msg">' + esc(mensaje) + "</p>");
      } else $("#map-info").innerHTML = (mensaje ? '<p class="map-msg">' + esc(mensaje) + "</p>" : "") + '<p class="empty">' + T("app.tap_a_hex_if_it_is_already") + "</p>";
      const lienzo = $(".map-canvas");
      lienzo.addEventListener("wheel", (ev) => {
        ev.preventDefault();
        const r = lienzo.getBoundingClientRect();
        aplicarZoom(lista, zoomDelMapa(lista) * (ev.deltaY < 0 ? 1.15 : 1 / 1.15), { x: ev.clientX - r.left, y: ev.clientY - r.top });
      }, { passive: false });
      if (scrollPrevio) { lienzo.scrollLeft = scrollPrevio[0]; lienzo.scrollTop = scrollPrevio[1]; }
      else centrarEnAqui(lista);
      recuerdo.sel = sel || null;
      recuerdo.scroll = [lienzo.scrollLeft, lienzo.scrollTop];
      lienzo.addEventListener("scroll", () => { recuerdo.scroll = [lienzo.scrollLeft, lienzo.scrollTop]; }, { passive: true });
    });
  }

  // ---------- Generar un mapa ----------
  // El paquete declara `mapa.generador`: un procedimiento (recibe `entrada.terreno` y `entrada.nivel`, devuelve
  // { notable, titulo, detalle }), el campo del terreno y los niveles que se ofrecen. El motor reparte el terreno por
  // regiones y llama al procedimiento por casilla; no conoce ninguna tabla.

  function pintarLote(lista, cfg) {
    const l = cfg.ultimoLote;
    if (!l) return "";
    const n = App.game.list(lista).filter((x) => x.generado === l.id).length;
    // La confirmación es propia (no un aviso del navegador, que se puede bloquear sin que se note).
    if (l.confirmando) {
      return '<p class="map-batch map-confirm"><b>' + T("app.delete_3", { x: (n ? T("app.the_hexes_from_the_last_generation", { n }) : T("app.the_generated_map")) }) + "</b> " +
        (n ? T("app.those_that_already_have_a_log_are") + " " : "") + '<button type="button" class="danger" data-undo-ok="' + esc(l.id) + '">' + T("app.yes_delete") + '</button> <button type="button" data-undo-no>' + T("app.cancel") + "</button></p>";
    }
    return '<p class="map-batch">' + T("app.last_generation") + " " + (n ? T("app.hex_es", { n }) + " " : T("app.empty_map") + " ") +
      '<button type="button" data-undo-batch="' + esc(l.id) + '" title="' + T("app.deletes_what_was_generated_and_removes") + '">' + T("app.undo_2") + "</button></p>";
  }

  function dialogoGenerarMapa(lista) {
    const def = App.content.estado.listas[lista], g = def.mapa.generador;
    // El mar (si el paquete lo tiene como terreno) no se ofrece como región de tierra: sale con la opción del mar.
    // La costa tampoco: es la tierra pegada al mar, sale sola.
    const costa = g.mar && g.mar.costa;
    const terr = ((def.campos[g.campo_terreno] || {}).valores || []).filter((v) => v.id !== "" && v.id !== terrenoMar(def) && v.id !== costa);
    const cEstado = def.campos[def.mapa.color_por];
    const estados = ((cEstado && cEstado.valores) || []);
    const niveles = g.niveles || [];
    const num = (n, texto, valor, min, max) => '<label class="gen-num">' + texto + '<input type="number" name="' + n + '" value="' + valor + '" min="' + min + '" max="' + max + '" required></label>';
    openDialog('<div class="dlg-map" data-list="' + esc(lista) + '"><h2>' + T("app.generate_a_map_2", { button: N.help.button("generador:" + lista) }) + "</h2>" +
      '<form id="map-generate-form" data-list="' + esc(lista) + '">' +
      '<p class="gen-help">' + T("app.this_creates_hexes_with_a_column_row") +
      "</p>" +
      '<div class="gen-row">' + num("cols", T("app.columns"), 15, 1, 60) + num("filas", T("app.rows"), 15, 1, 60) + num("cc", T("app.center_column"), 0, -99, 99) + num("fc", T("app.center_row"), 0, -99, 99) + "</div>" +
      "<fieldset><legend>" + T("app.how_much_of_each_hex_is_filled") + "</legend>" +
      niveles.map((n) => '<label class="gen-option"><input type="radio" name="nivel" value="' + esc(n.id) + '"' + (n.defecto ? " checked" : "") + "><span><b>" + esc(n.texto) + "</b>" + (n.descripcion ? "<br><small>" + esc(n.descripcion) + "</small>" : "") + "</span></label>").join("") + "</fieldset>" +
      '<div class="gen-row"><label class="gen-num">' + T("app.terrain_regions") + '<select name="regiones"><option value="chicas">' + T("app.small") + '</option><option value="medianas" selected>' + T("app.medium") + '</option><option value="grandes">' + T("app.large") + '</option><option value="mezcladas">' + T("app.all_mixed_each_hex_at_random") + "</option></select></label>" +
      '<label class="gen-num">' + T("app.notable_features") + '<select name="frecuencia"><option value="1">' + T("app.all_those_that_come_up_on_the") + '</option><option value="0.5">' + T("app.half_1_in_4_hexes") + '</option><option value="0.25" selected>' + T("app.a_few_1_in_8_hexes") + "</option></select></label>" +
      (g.asentamiento && (g.asentamiento.opciones || []).length ? '<label class="gen-num">' + esc(g.asentamiento.texto_opciones || T("app.settlements")) + '<select name="asentamientos">' +
        g.asentamiento.opciones.map((x) => '<option value="' + esc(String(x.prob)) + '"' + (x.defecto ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") + "</select></label>" : "") +
      (g.mazmorras && (g.mazmorras.opciones || []).length ? '<label class="gen-num">' + esc(g.mazmorras.texto || T("app.dungeons")) + '<select name="mazmorras">' +
        g.mazmorras.opciones.map((x) => '<option value="' + esc(String(x.prob)) + '"' + (x.defecto ? " selected" : "") + ">" + esc(x.texto) + "</option>").join("") + "</select></label>" : "") +
      (estados.length ? '<label class="gen-num">' + T("app.what_i_know_about_what_is_generated") + '<select name="estado">' + estados.map((v) => '<option value="' + esc(v.id) + '">' + esc(v.id === "" ? T("app.nothing_no_data") : v.texto) + "</option>").join("") + "</select></label>" : "") + "</div>" +
      (g.mar || g.rio ? '<div class="gen-row">' +
        (g.mar ? '<label class="gen-num">' + esc(g.mar.texto || T("app.sea")) + '<select name="mar"><option value="no" selected>' + T("app.no", { x: esc((g.mar.texto || T("app.sea")).toLowerCase()) }) + '</option><option value="arriba">' + T("app.top_north") + '</option><option value="abajo">' + T("app.bottom_south") + '</option><option value="izquierda">' + T("app.left_west") + '</option><option value="derecha">' + T("app.right_east") + '</option><option value="azar">' + T("app.a_random_side") + "</option></select></label>" +
          '<label class="gen-num">' + T("app.size_of_the_sea") + '<select name="tamMar"><option value="0.12">' + T("app.small_2") + '</option><option value="0.2" selected>' + T("app.medium_2") + '</option><option value="0.35">' + T("app.large_2") + "</option></select></label>" : "") +
        (g.rio ? '<label class="gen-num">' + T("app.rivers") + '<select name="rios"><option value="0">' + T("app.none_3") + '</option><option value="0.005" selected>' + T("app.a_few_1_per_200_hexes") + '</option><option value="0.01">' + T("app.several_1_per_100") + '</option><option value="0.02">' + T("app.many_1_per_50") + "</option></select></label>" : "") + "</div>" : "") +
      (g.mar || g.rio ? '<p class="gen-help">' + (g.mar ? T("app.land_next_to_the_sea_becomes_coast") + " " : "") + (g.rio ? T("app.rivers_rise_in_high_terrain_and_run", { x: (g.mar ? T("app.sea_or_the_edge_of_the_map") : T("app.edge_of_the_map")) }) : "") + "</p>" : "") +
      "<fieldset><legend>" + T("app.terrains_that_can_come_up") + '</legend><div class="gen-terrains">' + terr.map((v) => '<label class="gen-option"><input type="checkbox" name="terreno" value="' + esc(v.id) + '" checked> ' + esc(v.texto) + "</label>").join("") + "</div></fieldset>" +
      '<div class="gen-buttons"><button class="primary">' + T("app.generate_2") + '</button> <button type="button" data-map="' + esc(lista) + '">' + T("app.back_to_the_map") + "</button></div></form></div>");
  }

  async function generarMapa(lista, o) {
    const def = App.content.estado.listas[lista], g = def.mapa.generador, cfg = configMapa(lista);
    const valoresTerreno = (def.campos[g.campo_terreno] || {}).valores || [];
    const textoTerreno = (id) => (valoresTerreno.find((v) => v.id === id) || { texto: id }).texto;
    const tamAntes = cfg.tam || null, generacionAntes = cfg.generacion ? JSON.parse(JSON.stringify(cfg.generacion)) : null;
    // La costa no es una región de tierra: sale sola junto al mar (abajo).
    if (g.mar && g.mar.costa && Array.isArray(o.terrenos) && o.terrenos.some((t) => t !== g.mar.costa)) o.terrenos = o.terrenos.filter((t) => t !== g.mar.costa);
    cfg.tam = { c0: o.c0, f0: o.f0, cols: o.cols, filas: o.filas };
    if (o.nivel === "nada") { cfg.ultimoLote = { id: U.newId(), tamAntes, generacionAntes }; cfg.generacion = { nivel: "nada", area: { c0: o.c0, f0: o.f0, cols: o.cols, filas: o.filas }, extendidas: [] }; App.game.change(); return { creadas: 0, notables: 0, conservadas: 0, mar: 0, rios: 0 }; }
    const ancho = Math.max(2, cifras(o.c0, o.c0 + o.cols - 1, o.f0, o.f0 + o.filas - 1));
    const existentes = celdasMapa(lista).celdas, esquina = { c0: o.c0, f0: o.f0 };
    const alto = Math.sqrt(3) * HEX;

    // La grilla completa, con el centro de cada hexágono.
    const grilla = new Map();
    for (let f = o.f0; f < o.f0 + o.filas; f++) {
      for (let c = o.c0; c < o.c0 + o.cols; c++) {
        const k = c + "," + f, p = centroHex(c, f, cfg, esquina);
        grilla.set(k, { k, c, f, x: p.x, y: p.y, exists: existentes.has(k), terreno: null, mar: false, rio: 0 });
      }
    }
    const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const vecinos = (h) => {
      const res = [];
      for (let dc = -2; dc <= 2; dc++) for (let df = -2; df <= 2; df++) {
        const v = grilla.get((h.c + dc) + "," + (h.f + df));
        if (v && v !== h && distancia(v, h) < alto * 1.1) res.push(v);
      }
      return res;
    };

    // Terreno por regiones: semillas al azar; cada casilla toma el terreno de la más cercana (con ruido para que no queden rectas).
    const tamRegion = { chicas: 5, medianas: 12, grandes: 30 }[o.regiones];
    const semillas = [];
    if (tamRegion) {
      for (let i = 0, n = Math.max(1, Math.round((o.cols * o.filas) / tamRegion)); i < n; i++) {
        const s = { col: o.c0 + U.random(o.cols) - 1, row: o.f0 + U.random(o.filas) - 1, terreno: o.terrenos[U.random(o.terrenos.length) - 1] };
        semillas.push(Object.assign(s, centroHex(s.col, s.row, cfg, esquina)));
      }
    }
    for (const h of grilla.values()) {
      if (!semillas.length) { h.terreno = o.terrenos[U.random(o.terrenos.length) - 1]; continue; }
      let mejor = null, md = Infinity;
      for (const s of semillas) {
        const d = distancia(s, h) * (0.75 + (0.5 * U.random(1000)) / 1000);
        if (d < md) { md = d; mejor = s; }
      }
      h.terreno = mejor.terreno;
    }

    // Mar: una franja irregular pegada a un lado; la tierra que la toca pasa a ser costa.
    let nMar = 0;
    if (g.mar && o.mar && o.mar !== "no") {
      const lado = o.mar === "azar" ? ["arriba", "abajo", "izquierda", "derecha"][U.random(4) - 1] : o.mar;
      const horizontal = lado === "arriba" || lado === "abajo";   // la costa recorre las columnas
      const largo = horizontal ? o.cols : o.filas, fondo = horizontal ? o.filas : o.cols;
      const base = Math.max(1, Math.round(fondo * o.tamMar)), minimo = Math.max(1, Math.ceil(base * 0.5)), maximo = Math.max(1, Math.ceil(base * 1.5));
      let prof = base;
      for (let i = 0; i < largo; i++) {
        prof = Math.min(Math.max(prof + U.random(3) - 2, minimo), maximo);
        for (let j = 0; j < prof && j < fondo; j++) {
          const c = horizontal ? o.c0 + i : lado === "izquierda" ? o.c0 + j : o.c0 + o.cols - 1 - j;
          const f = horizontal ? (lado === "arriba" ? o.f0 + j : o.f0 + o.filas - 1 - j) : o.f0 + i;
          const h = grilla.get(c + "," + f);
          if (h) h.mar = true;
        }
      }
      for (const h of grilla.values()) if (!h.mar && g.mar.costa && vecinos(h).some((v) => v.mar)) h.terreno = g.mar.costa;
      nMar = Array.from(grilla.values()).filter((h) => h.mar && !h.exists).length;
    }

    // Ríos: nacen en el terreno que diga el paquete (montañas, colinas…) y bajan hacia el mar (o hacia un punto del borde);
    // si se topan con otro río, se le unen.
    const rios = [], riosAbiertos = [];
    if (g.rio && o.rios > 0 && o.nivel !== "terreno") {
      const todas = Array.from(grilla.values());
      const tierra = todas.filter((h) => !h.mar && !h.exists);
      const altos = tierra.filter((h) => (g.rio.nacimiento || []).includes(h.terreno));
      const fuentes = altos.length ? altos : tierra;
      const mares = todas.filter((h) => h.mar);
      const borde = todas.filter((h) => h.c === o.c0 || h.c === o.c0 + o.cols - 1 || h.f === o.f0 || h.f === o.f0 + o.filas - 1);
      const cuantos = Math.max(1, Math.round(o.cols * o.filas * o.rios));
      for (let i = 0; i < cuantos && fuentes.length; i++) {
        const origen = fuentes[U.random(fuentes.length) - 1];
        if (origen.rio) continue;
        const meta = mares.length ? mares.reduce((m, h) => (distancia(h, origen) < distancia(m, origen) ? h : m)) : borde[U.random(borde.length) - 1];
        const n = rios.length + 1, camino = [origen], visto = new Set([origen.k]);
        origen.rio = n;
        let actual = origen;
        for (let paso = 0; paso < 400 && actual !== meta; paso++) {
          const vec = vecinos(actual).filter((v) => !visto.has(v.k));
          if (!vec.length || vec.some((v) => v.mar || v.rio)) break;   // llegó al mar o se une a otro río
          vec.sort((a, b) => distancia(a, meta) - distancia(b, meta));
          const t = U.random(10);
          const sig = vec[t <= 6 ? 0 : t <= 9 ? Math.min(1, vec.length - 1) : Math.min(2, vec.length - 1)];
          sig.rio = n; visto.add(sig.k); camino.push(sig); actual = sig;
        }
        if (camino.length < 2) { origen.rio = 0; continue; }   // un «río» de una casilla no sirve
        const rio = { n, camino, detalle: "" };
        // Sin mar, el río que llegó al borde queda «abierto»: cuando el mapa crezca por ahí, sigue en la misma dirección.
        if (!mares.length && actual === meta) {
          const d = Math.hypot(meta.x - origen.x, meta.y - origen.y) || 1;
          riosAbiertos.push({ n, punta: actual.c + "," + actual.f, dx: (meta.x - origen.x) / d, dy: (meta.y - origen.y) / d });
        }
        if (g.rio.procedimiento && o.nivel === "completo") rio.detalle = detalleDe(await App.engine.execute(g.rio.procedimiento, { nivel: o.nivel }));
        rios.push(rio);
      }
    }

    // Las casillas.
    const lote = U.newId(), nuevos = [];
    let notables = 0, conservadas = 0, mazmorras = 0;
    for (const h of grilla.values()) {
      if (h.exists) { conservadas++; continue; }
      const r = await nuevaCasilla(def, o, h, ancho, lote, rios, lista);
      if (r.notable) notables++;
      if (r.item) nuevos.push(r.item);
      if (r.dentro) { nuevos.push(...r.dentro); mazmorras += r.dentro.length; }
    }
    App.game.addMany(lista, nuevos);
    cfg.ultimoLote = { id: lote, tamAntes, generacionAntes };
    // Cómo se generó, para seguir igual cuando el mapa crece al moverte al borde.
    cfg.generacion = { nivel: o.nivel, regiones: o.regiones, frecuencia: o.frecuencia, estado: o.estado || "", terrenos: o.terrenos.slice(), mazmorras: o.mazmorras || 0,
      rios: o.rios || 0, riosAbiertos, proximoRio: rios.length + 1,
      area: { c0: o.c0, f0: o.f0, cols: o.cols, filas: o.filas }, extendidas: [] };
    if (typeof o.asentamientos === "number") cfg.generacion.asentamientos = o.asentamientos;
    App.game.change();
    return { creadas: nuevos.length - mazmorras, notables, conservadas, mar: nMar, rios: rios.length, mazmorras };
  }

  // Una casilla del generador: `h` = { c, f, terreno, mar, rio }. Devuelve { item, notable } (item null si no se anota).
  async function nuevaCasilla(def, o, h, ancho, lote, rios, lista) {
    const g = def.mapa.generador;
    const valoresTerreno = (def.campos[g.campo_terreno] || {}).valores || [];
    const textoTerreno = (id) => (valoresTerreno.find((v) => v.id === id) || { texto: id }).texto;
    const campos = { [def.mapa.campo]: codigoCasilla(h.c, h.f, ancho) };
    if (o.estado) campos[def.mapa.color_por] = o.estado;
    if (h.mar) {
      if (g.campo_principal) campos[g.campo_principal] = g.mar.tipo || "";
      if (terrenoMar(def)) campos[g.campo_terreno] = terrenoMar(def);
      return { item: o.nivel !== "notable" ? { nombre: g.mar.texto || T("app.sea"), notas: "", campos, extra: { generado: lote } } : null, notable: false };
    }
    campos[g.campo_terreno] = h.terreno;
    let titulo = textoTerreno(h.terreno), notas = "", notable = false, principal = h.terreno;
    if (o.nivel !== "terreno") {
      const r = await App.engine.execute(g.procedimiento, { terreno: h.terreno, nivel: o.nivel });
      const res = r.resultado || {};
      notable = !!res.notable && (o.frecuencia >= 1 || U.random(1000) / 1000 <= o.frecuencia);
      // Asentamientos con cantidad propia (`asentamiento.opciones` y una probabilidad elegida): los que da la tabla no
      // cuentan (la casilla queda como su terreno) y cada casilla de tierra tiene esa probabilidad de tener uno.
      const ga = g.asentamiento, propios = !!(ga && Array.isArray(ga.opciones) && typeof o.asentamientos === "number");
      if (notable && propios && rasgoPrincipal(g, res.titulo || "") === ga.tipo) notable = false;
      if (notable) {
        titulo = res.titulo || titulo;
        principal = rasgoPrincipal(g, titulo) || h.terreno;
        if (o.nivel === "completo") notas = detalleDe(r);
      }
      if (propios && o.asentamientos > 0 && (o.asentamientos >= 1 || U.random(1000) / 1000 <= o.asentamientos)) {
        notable = true; titulo = ga.texto || T("app.settlement"); principal = ga.tipo; notas = "";
        if (o.nivel === "completo" && g.detalle) notas = detalleDe(await App.engine.execute(g.detalle, { terreno: h.terreno, tipo: ga.tipo }));
      }
      const rio = h.rio ? (rios || []).find((x) => x.n === h.rio) : null;
      if (rio) {
        const nombreRio = (g.rio.texto || T("app.river")) + " " + rio.n;
        if (notable) notas = (notas ? notas + " · " : "") + T("app.crossed_by", { riverName: nombreRio });
        else { titulo = nombreRio; notable = true; principal = g.rio.tipo || principal; notas = rio.camino[0] === h ? rio.detalle : ""; }
      }
    }
    if (o.nivel === "notable" && !notable) return { item: null, notable: false };
    if (g.campo_principal) campos[g.campo_principal] = principal;
    campos[g.campo_terreno] = featureTerrain(def, campos) || h.terreno;
    if (g.asentamiento && principal === g.asentamiento.tipo) campos[g.asentamiento.campo_tamano] = tamanoAsentamiento(g, titulo + " " + notas);
    const item = { nombre: titulo, notas, campos, extra: { generado: lote } };
    // Mazmorras (`generador.mazmorras`): en las casillas que la soportan (`si`, con `el` = la casilla nueva), con la
    // probabilidad elegida, se corre `procedimiento` (devuelve { nombre, notas }) y queda anotada «dentro de» la casilla con los `campos` fijos que declara (ej. tipo = mazmorra).
    const gm = g.mazmorras, padre = parentField(lista);
    let dentro = null;
    if (gm && gm.procedimiento && padre && o.mazmorras > 0 && (o.mazmorras >= 1 || U.random(1000) / 1000 <= o.mazmorras)) {
      let sirve = true;
      if (gm.si) { try { sirve = !!N.expressions.evaluate(gm.si, { el: withEffectiveFields(lista, { nombre: titulo, notas, campos }) }); } catch (e) { sirve = false; } }
      if (sirve) {
        const res = ((await App.engine.execute(gm.procedimiento, { terreno: h.terreno })).resultado) || {};
        item.extra.id = U.newId();
        const idMz = U.newId();
        // Lo demás que devuelve el procedimiento, si es un campo de la lista (ej. el tipo de mazmorra), también se anota.
        const defL = App.content.estado.listas[lista], extra = {};
        for (const [k, v] of Object.entries(res)) if (k !== "nombre" && k !== "notas" && defL && defL.campos && defL.campos[k] && v !== null && v !== undefined && v !== "") extra[k] = v;
        dentro = [{ nombre: res.nombre || T("app.dungeon"), notas: res.notas || "", campos: Object.assign({}, gm.campos || {}, extra, { [padre]: item.extra.id }), extra: { generado: lote, id: idMz } }];
        // Como en «Agregar mazmorra»: el plano ya tiene su primera zona (la entrada), atado a esta mazmorra.
        if (gm.entrada && N.dungeon) await drawDungeonEntry(gm.entrada, res.nombre || T("app.dungeon"), idMz, lote, h.terreno, extra);
      }
    }
    return { item, notable, dentro };
  }

  // Arma el plano de una mazmorra que acaba de generar el mapa: abre su mapa (atado a la mazmorra) y corre el procedimiento
  // de entrada del paquete (`generador.mazmorras.entrada`), que dibuja la primera zona. No cambia el plano que el jugador tenía abierto.
  // Si pasa en medio de una tirada (el mapa crece al entrar en una casilla), ese plano no es de la tirada: no sale en su mensaje.
  // `campos` (opcional): los campos que devolvió el procedimiento de la mazmorra (ej. su tipo); llegan como parte de `entrada`.
  async function drawDungeonEntry(proc, nombre, lugarId, lote, terreno, campos) {
    const MZ = N.dungeon, datos = App.game.datos, st = MZ.state(datos), antes = { actual: st.actual, visto: st.visto };
    const marcaAntes = MZ.mark(datos);
    const mapa = MZ.createNew(datos, nombre, lugarId);
    mapa.generado = lote;
    App.engine.fixedMap = mapa;
    try { await App.engine.execute(proc, Object.assign({}, campos || {}, { terreno })); }
    catch (e) { console.warn("No se pudo dibujar la entrada de la mazmorra:", e); }
    finally { App.engine.fixedMap = null; st.actual = antes.actual; st.visto = antes.visto; MZ.absorb(App.marcaMapa, marcaAntes, datos); }
  }

  // El mapa crece (pedido del jugador: seguir explorando al llegar al límite): al moverte a una casilla cuyas vecinas
  // quedan fuera del mapa generado, se generan esas vecinas con la misma configuración. El terreno sigue al de las
  // casillas de al lado (3 de cada 4 veces) o sale al azar entre los terrenos elegidos; el mar, según `generador.mar.sigue`.
  // Devuelve cuántas se anotaron.
  async function extenderMapa(lista, k) {
    const def = App.content.estado.listas[lista], g = def.mapa.generador, cfg = configMapa(lista);
    if (!g || !cfg.tam) return 0;
    const { celdas } = celdasMapa(lista);
    const ids = ((def.campos[g.campo_terreno] || {}).valores || []).map((v) => v.id).filter(Boolean);
    const terrenoDeCelda = (cel) => String(((cel.items[0] || {}).campos || {})[g.campo_terreno] || "");
    const esMar = (cel) => !!g.mar && String(((cel.items[0] || {}).campos || {})[g.campo_principal] || "") === (g.mar.tipo || "");
    // Mapas generados antes de que se guardara la configuración: terrenos los que ya hay; lo principal y pocos rasgos.
    // El mar no se cuenta: sale por su cuenta (copiando una vecina de mar), no como terreno de tierra al azar.
    // La costa tampoco: sale sola en la tierra pegada al mar, nunca como región ni copiada tierra adentro.
    const costa = g.mar && g.mar.costa ? g.mar.costa : null, deTierra = (t) => t !== terrenoMar(def) && t !== costa;
    const vistos = [...new Set([...celdas.values()].map(terrenoDeCelda).filter((t) => ids.includes(t) && deTierra(t)))];
    const o = Object.assign({ nivel: "principal", frecuencia: 0.25, estado: "", terrenos: vistos.length ? vistos : ids }, cfg.generacion || {});
    if (!o.terrenos || !o.terrenos.length) o.terrenos = ids;
    o.terrenos = o.terrenos.filter(deTierra);
    if (!o.terrenos.length) o.terrenos = ids.filter(deTierra);
    // Con «solo lo notable», lo que generó el generador (`area`) no se toca: ahí las casillas vacías son a propósito, y
    // afuera cada casilla se tira una sola vez (`extendidas`), aunque no haya salido nada.
    const gen = cfg.generacion = Object.assign({}, cfg.generacion);
    // Mazmorras y asentamientos: si el mapa no guardó cuántos (mapas viejos) o guardó un valor que el paquete ya no ofrece
    // (cambió sus opciones), se usa la opción por defecto del paquete, y queda guardada.
    for (const [clave, grupo] of [["mazmorras", g.mazmorras], ["asentamientos", g.asentamiento]]) {
      const ops = (grupo && Array.isArray(grupo.opciones) && grupo.opciones) || [], def0 = ops.find((x) => x.defecto);
      if (def0 && !ops.some((x) => x.prob === o[clave])) o[clave] = gen[clave] = def0.prob;
      else if (!ops.length && typeof o[clave] !== "number" && clave === "mazmorras") o[clave] = 0;
    }
    if (!gen.area) gen.area = Object.assign({}, cfg.tam);
    const hechas = new Set(gen.extendidas || []);
    const t = cfg.tam, a = gen.area, dentro = (c, f) => c >= a.c0 && c < a.c0 + a.cols && f >= a.f0 && f < a.f0 + a.filas;
    const [c, f] = k.split(",").map(Number);
    // Salvo con «solo lo notable», el generador anota todas las casillas: una vacía es una que el jugador borró (ej. para
    // volver a explorarla), y se vuelve a generar como si fuera nueva, también dentro de `area`.
    const todoAnotado = o.nivel !== "notable";
    const faltan = vecinasHex(c, f, cfg).concat([[c, f]]).filter(([vc, vf]) => Math.abs(vc) <= 99 && Math.abs(vf) <= 99 && !celdas.has(vc + "," + vf) &&
      (todoAnotado || (!dentro(vc, vf) && !hechas.has(vc + "," + vf))));
    if (!faltan.length) return 0;
    let ancho = 2;
    for (const cel of celdas.values()) ancho = Math.max(ancho, cel.ancho);
    // Primero se agranda la grilla (también con «nada», que solo dibuja la grilla).
    let c0 = t.c0, f0 = t.f0, c1 = t.c0 + t.cols - 1, f1 = t.f0 + t.filas - 1;
    for (const [vc, vf] of faltan) { c0 = Math.min(c0, vc); f0 = Math.min(f0, vf); c1 = Math.max(c1, vc); f1 = Math.max(f1, vf); }
    cfg.tam = { c0, f0, cols: c1 - c0 + 1, filas: f1 - f0 + 1 };
    if (o.nivel === "nada") { App.game.change(); return 0; }
    const lote = U.newId(), nuevos = [];
    // Regiones: cuanto más grandes las elegidas, más seguido una casilla nueva copia el terreno de una de al lado.
    const pCopia = { chicas: 2 / 3, medianas: 0.8, grandes: 0.9, mezcladas: 0 }[o.regiones];
    const copiar = () => U.random(1000) / 1000 <= (pCopia === undefined ? 0.75 : pCopia);
    const nuevas = new Map();
    for (const [vc, vf] of faltan) {
      hechas.add(vc + "," + vf);
      const lado = vecinasHex(vc, vf, cfg).map(([a, b]) => celdas.get(a + "," + b)).filter(Boolean);
      // Mar: con `generador.mar.sigue` (ej. 0.9), una casilla con todas sus vecinas de mar sigue siendo mar con esa chance;
      // con algunas, en proporción (la mitad de vecinas de mar, la mitad de chance). Sin `sigue`, copia una vecina de mar
      // y la mitad de las veces aparece costa.
      const sigue = g.mar && typeof g.mar.sigue === "number" ? g.mar.sigue : null, nMar = lado.filter(esMar).length;
      let mar = false;
      if (sigue !== null) mar = nMar > 0 && U.random(1000) / 1000 <= sigue * nMar / lado.length;
      else if (g.mar && lado.length && copiar()) mar = esMar(lado[U.random(lado.length) - 1]) && (!costa || U.random(2) === 1);
      // El terreno copia el de una vecina de tierra (nunca la costa: esa depende de tener el mar al lado) o sale al azar.
      const fuentes = lado.filter((cel) => !esMar(cel) && ids.includes(terrenoDeCelda(cel)) && deTierra(terrenoDeCelda(cel)));
      const copia = fuentes.length && copiar() ? fuentes[U.random(fuentes.length) - 1] : null;
      const h = { k: vc + "," + vf, c: vc, f: vf, mar, rio: 0, terreno: copia ? terrenoDeCelda(copia) : o.terrenos[U.random(o.terrenos.length) - 1] };
      Object.assign(h, centroHex(vc, vf, cfg));
      nuevas.set(h.k, h);
    }
    // La tierra pegada al mar (el que ya estaba o el que acaba de salir) es costa.
    if (costa) {
      for (const h of nuevas.values()) {
        if (h.mar) continue;
        const alMar = vecinasHex(h.c, h.f, cfg).some(([a, b]) => { const kv = a + "," + b, n = nuevas.get(kv); return n ? n.mar : celdas.has(kv) && esMar(celdas.get(kv)); });
        if (alMar) h.terreno = costa;
      }
    }
    const rios = g.rio && o.nivel !== "terreno" ? await extenderRios(lista, def, o, gen, cfg, celdas, nuevas, esMar) : [];
    for (const h of nuevas.values()) {
      const r = await nuevaCasilla(def, o, h, ancho, lote, rios, lista);
      if (r.item) nuevos.push(r.item);
      if (r.dentro) nuevos.push(...r.dentro);
    }
    gen.extendidas = [...hechas];
    if (nuevos.length) App.game.addMany(lista, nuevos);
    else App.game.change();
    return nuevos.length;
  }

  // Ríos cuando el mapa crece. Los abiertos (`generacion.riosAbiertos`: { n, punta, dx, dy }) avanzan por las casillas
  // nuevas (`nuevas`: clave → { k, c, f, x, y, terreno, mar, rio }) siguiendo su dirección; en las de terreno alto pueden
  // nacer ríos nuevos con la frecuencia elegida (`generacion.rios`, por casilla), que van hacia el mar conocido más cercano
  // o, si no hay, alejándose del centro del mapa. Un río termina al tocar el mar o al unirse a otro; si no tiene casillas
  // nuevas hacia adelante, queda abierto para la próxima vez. Marca `h.rio` y devuelve los ríos para `nuevaCasilla`.
  async function extenderRios(lista, def, o, gen, cfg, celdas, nuevas, esMar) {
    const g = def.mapa.generador;
    const abiertos = (gen.riosAbiertos || []).map((r) => Object.assign({}, r));
    const usados = new Map();
    const usar = (n, origen, detalle) => { if (!usados.has(n)) usados.set(n, { n, camino: [origen || null], detalle: detalle || "" }); };
    const esAgua = (key) => { const h = nuevas.get(key); if (h) return h.mar; const cel = celdas.get(key); return !!(cel && esMar(cel)); };
    const avanzar = (rio) => {
      for (let paso = 0; paso < 200 && !rio.fin; paso++) {
        const [pc, pf] = rio.punta.split(",").map(Number);
        const vec = vecinasHex(pc, pf, cfg).map(([a, b]) => a + "," + b);
        if (vec.some(esAgua)) { rio.fin = true; return; }   // llegó al mar
        const p = centroHex(pc, pf, cfg), avance = (h) => (h.x - p.x) * rio.dx + (h.y - p.y) * rio.dy;
        const adelante = vec.map((key) => nuevas.get(key)).filter((h) => h && avance(h) > 0);
        if (adelante.some((h) => h.rio && h.rio !== rio.n)) { rio.fin = true; return; }   // se une a otro río
        const libres = adelante.filter((h) => !h.rio).sort((a, b) => avance(b) - avance(a));
        if (!libres.length) return;   // sigue abierto: crece cuando explores por ahí
        const t = U.random(10);
        const sig = libres[t <= 6 ? 0 : t <= 9 ? Math.min(1, libres.length - 1) : Math.min(2, libres.length - 1)];
        sig.rio = rio.n; rio.punta = sig.k; usar(rio.n);
      }
    };
    for (const rio of abiertos) avanzar(rio);
    if (o.rios > 0) {
      const nac = g.rio.nacimiento || [];
      const altos = (o.terrenos || []).filter((t) => nac.includes(t)).length;
      // La frecuencia es por casilla del mapa; como solo nacen en terreno alto, en esas casillas es proporcionalmente mayor.
      const p = Math.min(1, o.rios / (altos ? altos / o.terrenos.length : 1));
      const mares = [...celdas.keys()].filter((key) => esMar(celdas.get(key))).map((key) => { const [a, b] = key.split(",").map(Number); return centroHex(a, b, cfg); })
        .concat([...nuevas.values()].filter((h) => h.mar));
      const a = gen.area || cfg.tam, e1 = centroHex(a.c0, a.f0, cfg), e2 = centroHex(a.c0 + a.cols - 1, a.f0 + a.filas - 1, cfg);
      const centro = { x: (e1.x + e2.x) / 2, y: (e1.y + e2.y) / 2 };
      let prox = gen.proximoRio;
      if (!prox) {   // mapas viejos: el siguiente número después de los ríos que ya tienen nombre
        const re = new RegExp("^" + (g.rio.texto || T("app.river")).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " (\\d+)$");
        prox = 1 + App.game.list(lista).reduce((m, x) => { const r = re.exec(x.nombre || ""); return r ? Math.max(m, Number(r[1])) : m; }, 0);
      }
      for (const h of nuevas.values()) {
        if (h.mar || h.rio || (altos && !nac.includes(h.terreno)) || U.random(1000) / 1000 > p) continue;
        const mar = mares.length ? mares.reduce((m, x) => (Math.hypot(x.x - h.x, x.y - h.y) < Math.hypot(m.x - h.x, m.y - h.y) ? x : m)) : null;
        let dx = mar ? mar.x - h.x : h.x - centro.x, dy = mar ? mar.y - h.y : h.y - centro.y;
        if (!dx && !dy) { const ang = (U.random(360) * Math.PI) / 180; dx = Math.cos(ang); dy = Math.sin(ang); }
        const d = Math.hypot(dx, dy), n = prox++;
        h.rio = n;
        usar(n, h, g.rio.procedimiento && o.nivel === "completo" ? detalleDe(await App.engine.execute(g.rio.procedimiento, { nivel: o.nivel })) : "");
        const rio = { n, punta: h.k, dx: dx / d, dy: dy / d };
        abiertos.push(rio);
        avanzar(rio);
      }
      gen.proximoRio = prox;
    }
    gen.riosAbiertos = abiertos.filter((r) => !r.fin).map(({ n, punta, dx, dy }) => ({ n, punta, dx, dy }));
    return [...usados.values()];
  }

  // Te ubica en una casilla del mapa (📍): el mapa crece si llegaste al borde, la casilla queda conocida y sus vecinas
  // reveladas (según `mapa.descubrir`), y lo que hay en ella pasa a ser dónde estás y «el último mencionado».
  // `k` = "columna,fila". Devuelve cuántas casillas nuevas se generaron.
  async function moverseA(lista, k) {
    const def = App.content.estado.listas[lista];
    const nuevas = await extenderMapa(lista, k);
    const cfg = configMapa(lista);   // después de extender: configMapa arma el objeto de nuevo en cada llamada
    cfg.aqui = k;
    const { celdas } = celdasMapa(lista), celda = celdas.get(k);
    const desc = def.mapa.descubrir;
    if (desc) {
      subirVisto(cfg, k, desc.al_llegar || "todo");
      const [mc, mf] = k.split(",").map(Number);
      if (desc.vecinas) for (const [vc, vf] of vecinasHex(mc, mf, cfg)) if (celdas.has(vc + "," + vf)) subirVisto(cfg, vc + "," + vf, desc.vecinas);
    }
    cfg.aquiId = celda ? celda.items[0].id : null;
    if (celda) {
      // El lugar de llegada pasa a ser «el último mencionado» (así «Exploro» usa su terreno) y, si el paquete lo pide, queda al menos como visitado.
      // Si otra casilla se llama igual (ej. varias «Asentamiento» sin nombre), se menciona por su código para no confundirlas.
      App.game.mention(lista, App.game.uniqueName(lista, celda.items[0]), celda.items[0].id);
      const ck = def.mapa.color_por, llegar = def.mapa.al_llegar, vs = ((def.campos[ck] || {}).valores || []).map((v) => v.id);
      for (const it of celda.items) {
        if (ck && llegar && vs.indexOf(String((it.campos || {})[ck] || "")) < vs.indexOf(llegar)) it.campos = Object.assign({}, it.campos, { [ck]: llegar });
      }
    }
    App.game.change();
    return nuevas;
  }

  // Cambiar a mano el terreno o el rasgo principal de una casilla (ficha o panel). Mientras la casilla sea solo terreno,
  // los dos van juntos y el nombre los sigue si era el de por defecto («Pantano», «Ártico»…):
  //  · rasgo cambiado: si el rasgo nuevo es un terreno, el terreno pasa a ese; el nombre, al del rasgo nuevo.
  //  · terreno cambiado: si el rasgo era ese terreno (o no había), el rasgo pasa al nuevo; el nombre, al del terreno nuevo.
  // Una casilla con otro rasgo (un río que la cruza) conserva su terreno. Si se cambiaron los dos a la vez, mandan los dos.
  // Devuelve { nombre, campos }.
  function seguirTerreno(lista, el, antes, campos, nombre) {
    const def = App.content.estado.listas[lista], g = def && def.mapa && def.mapa.generador;
    if (!g || !g.campo_terreno || !g.campo_principal || !el) return { nombre, campos };
    const ct = g.campo_terreno, cp = g.campo_principal;
    const t0 = String(antes[ct] || ""), t1 = String(campos[ct] || ""), p0 = String(antes[cp] || ""), p1 = String(campos[cp] || "");
    const valores = (k) => ((def.campos[k] || {}).valores || []);
    const texto = (k, id) => (valores(k).find((v) => v.id === id) || { texto: id }).texto;
    const esTerreno = (id) => !!id && valores(ct).some((v) => v.id === id);
    const nombrePorDefecto = [t0 && texto(ct, t0), p0 && texto(cp, p0)].filter(Boolean).map((x) => U.normalizeText(x)).includes(U.normalizeText(nombre));
    campos = Object.assign({}, campos);
    if (p1 !== p0 && p1) {
      if (t1 === t0 && esTerreno(p1)) campos[ct] = p1;
      if (nombrePorDefecto) nombre = texto(cp, p1);
    } else if (t1 !== t0 && t1) {
      if (!p0 || p0 === t0) campos[cp] = t1;
      if (nombrePorDefecto && (!p0 || p0 === t0)) nombre = texto(ct, t1);
    }
    return { nombre, campos };
  }

  // El paso «ubicar» de un procedimiento (ej. «Entrar en la casilla #0304»): te mueve a la casilla de ese elemento.
  // Un elemento sin código (una posada) te ubica en la casilla donde está («dentro de»).
  async function locateFromEngine(lista, el) {
    const def = App.content.estado.listas[lista];
    if (!def || !def.mapa) return;
    const padre = parentField(lista);
    let x = el;
    const vistos = new Set();
    while (x && !vistos.has(x.id)) {
      const cod = leerCodigo((x.campos || {})[def.mapa.campo]);
      if (cod) {
        const k = cod.col + "," + cod.row;
        if (configMapa(lista).aqui !== k) await moverseA(lista, k);
        return;
      }
      vistos.add(x.id);
      const id = padre ? (x.campos || {})[padre] : null;
      x = id ? App.game.list(lista).find((e) => e.id === id) : null;
    }
  }

  // Tamaño de un asentamiento a partir de su descripción (patrones `asentamiento.tamanos` del paquete; si no encaja, el `defecto`).
  function tamanoAsentamiento(g, texto) {
    const a = g.asentamiento;
    if (!a) return null;
    const n = U.normalizeText(texto);
    for (const t of a.tamanos || []) {
      try { if (new RegExp(t.patron).test(n)) return t.tamano; } catch (e) { /* patrón mal escrito: se ignora */ }
    }
    return a.defecto || null;
  }

  // Las seis casillas vecinas de (c, f) según cómo está dibujado el mapa.
  function vecinasHex(c, f, cfg) {
    const baja = (n) => bajaHex(n, cfg);
    if (cfg.orientacion === "punta") {
      const lados = baja(f) ? [[c, f - 1], [c + 1, f - 1], [c, f + 1], [c + 1, f + 1]] : [[c - 1, f - 1], [c, f - 1], [c - 1, f + 1], [c, f + 1]];
      return lados.concat([[c - 1, f], [c + 1, f]]);
    }
    const lados = baja(c) ? [[c - 1, f], [c - 1, f + 1], [c + 1, f], [c + 1, f + 1]] : [[c - 1, f - 1], [c - 1, f], [c + 1, f - 1], [c + 1, f]];
    return lados.concat([[c, f - 1], [c, f + 1]]);
  }

  // «Completar esta casilla»: en una casilla vacía tira su rasgo; en una con terreno corriente, también; en una que ya tiene un
  // rasgo (asentamiento, río…) tira el detalle de ese rasgo. Los asentamientos quedan con su tamaño. Devuelve un mensaje.
  async function completarCasilla(lista, k, itemId, terrenoElegido) {
    const def = App.content.estado.listas[lista], g = def.mapa.generador;
    const celda = celdasMapa(lista).celdas.get(k);
    const it = celda ? celda.items.find((x) => x.id === itemId) || celda.items[0] : null;
    const campos = Object.assign({}, it ? it.campos : {});
    const terreno = terrenoElegido || campos[g.campo_terreno];
    if (!terreno) return T("app.first_choose_the_terrain_of_the_hex");
    const valoresTerreno = (def.campos[g.campo_terreno] || {}).valores || [];
    const textoTerreno = (id) => (valoresTerreno.find((v) => v.id === id) || { texto: id }).texto;
    campos[g.campo_terreno] = terreno;
    let principal = (g.campo_principal && campos[g.campo_principal]) || terreno;
    let titulo = it ? it.nombre : textoTerreno(terreno), notas = it ? it.notas || "" : "", msg = "";
    if (principal === terreno && terreno === terrenoMar(def)) {
      // Mar: como en el generador, no se tira rasgo (la tabla de rasgos es de tierra); queda anotada como mar.
      if (!it) titulo = g.mar.texto || titulo;
      msg = T("app.at_sea_no_feature_is_rolled_it", { terrainText: textoTerreno(terreno).toLowerCase() });
    } else if (principal === terreno) {
      const r = await App.engine.execute(g.procedimiento, { terreno, nivel: "completo" });
      const res = r.resultado || {};
      if (res.notable) {
        titulo = res.titulo || titulo;
        principal = rasgoPrincipal(g, titulo) || terreno;
        notas = [notas, detalleDe(r)].filter(Boolean).join(" · ");
        msg = T("app.rolled", { title: titulo });
      } else msg = T("app.nothing_notable_came_up_in_this_hex", { terrainText: textoTerreno(terreno).toLowerCase() });
    } else if (g.detalle) {
      const d = detalleDe(await App.engine.execute(g.detalle, { terreno, tipo: principal }));
      if (d) { notas = [notas, d].filter(Boolean).join(" · "); msg = T("app.the_details_of_were_rolled", { title: titulo }); }
      else msg = T("app.has_no_detail_tables", { title: titulo });
    }
    if (g.campo_principal) campos[g.campo_principal] = principal;
    campos[g.campo_terreno] = featureTerrain(def, campos) || terreno;
    const a = g.asentamiento;
    if (a && principal === a.tipo && (!campos[a.campo_tamano] || campos[a.campo_tamano] === a.defecto)) campos[a.campo_tamano] = tamanoAsentamiento(g, titulo + " " + notas);
    if (it) App.game.edit(lista, it.id, { nombre: titulo, notas, campos });
    else {
      const [c, f] = k.split(",").map(Number), ancho = Number(($(".dlg-map") || { dataset: {} }).dataset.width) || 2;
      campos[def.mapa.campo] = codigoCasilla(c, f, ancho);
      App.game.add(lista, { nombre: titulo, notas, campos });
    }
    if (a && principal === a.tipo && campos[a.campo_tamano]) msg += " " + T("app.size_4", { x: (((def.campos[a.campo_tamano] || {}).valores || []).find((v) => v.id === campos[a.campo_tamano]) || { texto: campos[a.campo_tamano] }).texto.toLowerCase() });
    return msg;
  }

  // A qué clase de rasgo corresponde un título (según los patrones `rasgos` del paquete; el primero que encaje).
  function rasgoPrincipal(g, titulo) {
    const n = U.normalizeText(titulo);
    for (const r of g.rasgos || []) {
      try { if (new RegExp(r.patron).test(n)) return r.tipo; } catch (e) { /* patrón mal escrito: se ignora */ }
    }
    return null;
  }

  // Un solo terreno por casilla: si el rasgo principal es también uno de los terrenos (un pantano, unas colinas…), ese pasa a
  // ser el terreno de la casilla. Devuelve ese terreno, o null si el rasgo no es un terreno (un río, un asentamiento…).
  function featureTerrain(def, campos) {
    const g = def && def.mapa && def.mapa.generador;
    if (!g || !g.campo_terreno || !g.campo_principal) return null;
    const p = (campos || {})[g.campo_principal];
    return p && (((def.campos || {})[g.campo_terreno] || {}).valores || []).some((v) => v.id === p) ? p : null;
  }

  // El terreno de las casillas de mar del generador: el `tipo` de `generador.mar`, si el paquete también lo tiene como
  // valor del terreno (entonces el mar cuenta como terreno: tiempo de viaje, exploración…). Si no, null (sin terreno).
  function terrenoMar(def) {
    const g = def && def.mapa && def.mapa.generador, t = g && g.mar && g.mar.tipo;
    return t && (((def.campos || {})[g.campo_terreno] || {}).valores || []).some((v) => v.id === t) ? t : null;
  }

  // Partidas anteriores a esa regla: el generador titulaba la casilla con el rasgo («Pantano») pero le dejaba el terreno de
  // fondo («Pradera»). Al abrir la partida se corrigen esas casillas (solo las generadas cuyo título es ese rasgo).
  function alignMapTerrains() {
    let n = 0;
    for (const [lista, def] of Object.entries(App.content.estado.listas || {})) {
      const g = def.mapa && def.mapa.generador;
      if (!g || !g.campo_terreno || !App.game.datos.listas[lista]) continue;
      n += reclasificarRasgosMapa(lista, def, g);
      n += quitarCostaTierraAdentro(lista, def, g);
      for (const it of App.game.list(lista)) {
        const t = it.generado && featureTerrain(def, it.campos);
        if (t && it.campos[g.campo_terreno] !== t && rasgoPrincipal(g, it.nombre) === t) { it.campos[g.campo_terreno] = t; n++; }
        // Casillas sin terreno cuyo rasgo sí es un terreno (ej. las de mar, de antes de que el mar fuera un terreno):
        // toman ese terreno.
        const tv = !String((it.campos || {})[g.campo_terreno] || "") && featureTerrain(def, it.campos);
        if (tv) { it.campos[g.campo_terreno] = tv; n++; }
      }
    }
    if (n) App.game.save();
    return n;
  }

  // Cuando el paquete cambia sus patrones `rasgos` (ej. «Bosquecillo» antes se guardaba como el terreno Bosque y ahora es un
  // rasgo propio), las casillas generadas con el patrón viejo se reclasifican una sola vez por versión de los patrones
  // (la firma queda en el mapa de la partida, así un cambio hecho a mano después no se vuelve a pisar). Solo se tocan las
  // casillas generadas que eran «solo terreno» (rasgo = terreno) y cuyo título ahora da otro rasgo. Si el rasgo nuevo no es
  // un terreno, el terreno de fondo se perdió con la regla vieja: queda el que estaba si alguna vecina lo comparte; si no,
  // pasa al que más se repite entre las 6 vecinas (si ninguna tiene, queda el que estaba). Devuelve cuántas casillas cambió.
  function reclasificarRasgosMapa(lista, def, g) {
    const cfg = configMapa(lista), firma = JSON.stringify(g.rasgos || []);
    if (cfg.firma_rasgos === firma || !g.campo_principal) { cfg.firma_rasgos = firma; return 0; }
    const ct = g.campo_terreno, cp = g.campo_principal;
    const terrenos = ((def.campos[ct] || {}).valores || []).map((v) => v.id).filter(Boolean);
    const { celdas } = celdasMapa(lista);
    const cambiar = [];
    for (const [k, cel] of celdas) {
      for (const it of cel.items) {
        const c = it.campos || {}, p = String(c[cp] || ""), nuevo = it.generado ? rasgoPrincipal(g, it.nombre) : null;
        if (nuevo && nuevo !== p && terrenos.includes(p) && c[ct] === p) cambiar.push({ k, cel, it, nuevo });
      }
    }
    const dudosas = new Set(cambiar.map((x) => x.k));
    for (const { cel, it, nuevo } of cambiar) {
      const campos = Object.assign({}, it.campos, { [cp]: nuevo });
      if (terrenos.includes(nuevo)) campos[ct] = nuevo;
      else {
        const cuenta = {};
        for (const [c, f] of vecinasHex(cel.col, cel.row, cfg)) {
          const kv = c + "," + f, vec = celdas.get(kv);
          if (!vec || dudosas.has(kv)) continue;
          const t = String(((vec.items[0] || {}).campos || {})[ct] || "");
          if (terrenos.includes(t) && t !== terrenoMar(def)) cuenta[t] = (cuenta[t] || 0) + 1;   // el mar no es fondo de tierra
        }
        // Si alguna vecina comparte el terreno que tiene, se queda (un claro sigue en el bosque aunque esté en el borde).
        const max = Math.max(0, ...Object.values(cuenta));
        if (max && !cuenta[campos[ct]]) campos[ct] = Object.keys(cuenta).find((t) => cuenta[t] === max);
      }
      it.campos = campos;
    }
    cfg.firma_rasgos = firma;
    return cambiar.length;
  }

  // Antes la costa se podía elegir como terreno de tierra: formaba regiones y, al crecer el mapa, se copiaba tierra adentro.
  // Una sola vez por mapa (`cfg.costa_revisada`), las casillas generadas de costa sin mar al lado que el jugador todavía no
  // pisó (las que pisó ya las jugó así) pasan al terreno que más se repite entre sus vecinas de tierra (sin contar la costa);
  // las que solo tienen costa alrededor, en otra vuelta, cuando sus vecinas ya cambiaron; si no queda ninguna, uno al azar
  // de los terrenos del generador. Si la casilla era «solo terreno», cambia también su título. En la misma revisión, el mapa
  // toma las cantidades por defecto de asentamientos y mazmorras del paquete para cuando crezca. Devuelve cuántas casillas cambió.
  function quitarCostaTierraAdentro(lista, def, g) {
    const cfg = configMapa(lista), costa = g.mar && g.mar.costa;
    if (cfg.costa_revisada) return 0;
    cfg.costa_revisada = true;
    App.game.save();   // la marca queda guardada aunque no cambie nada (así no se pisa una costa puesta a mano después)
    if (!costa || !g.campo_terreno) return 0;
    const ct = g.campo_terreno, cp = g.campo_principal, mar = terrenoMar(def);
    const valores = (def.campos[ct] || {}).valores || [], ids = valores.map((v) => v.id).filter(Boolean);
    const texto = (id) => (valores.find((v) => v.id === id) || { texto: id }).texto;
    const { celdas } = celdasMapa(lista);
    const terr = (cel) => String(((cel.items[0] || {}).campos || {})[ct] || "");
    const esMar = (cel) => { const c = (cel.items[0] || {}).campos || {}; return (!!mar && c[ct] === mar) || (!!cp && !!g.mar.tipo && c[cp] === g.mar.tipo); };
    const pisada = (k) => cfg.aqui === k || String((cfg.conocidas || {})[k] || "") === "todo";
    let pendientes = [...celdas].filter(([k, cel]) => {
      const it = cel.items[0];
      if (!it || !it.generado || terr(cel) !== costa || pisada(k)) return false;
      return !vecinasHex(cel.col, cel.row, cfg).some(([c, f]) => { const v = celdas.get(c + "," + f); return v && esMar(v); });
    });
    const nuevo = new Map();
    const cambiar = (k, cel, t) => {
      const it = cel.items[0], campos = Object.assign({}, it.campos, { [ct]: t });
      if (cp && campos[cp] === costa) { campos[cp] = t; if (it.nombre === texto(costa)) it.nombre = texto(t); }
      it.campos = campos;
      nuevo.set(k, t);
    };
    const deTierra = (t) => ids.includes(t) && t !== costa && t !== mar;
    while (pendientes.length) {
      const resto = [];
      for (const [k, cel] of pendientes) {
        const cuenta = {};
        for (const [c, f] of vecinasHex(cel.col, cel.row, cfg)) {
          const kv = c + "," + f, v = celdas.get(kv), t = nuevo.get(kv) || (v ? terr(v) : "");
          if (deTierra(t)) cuenta[t] = (cuenta[t] || 0) + 1;
        }
        const max = Math.max(0, ...Object.values(cuenta));
        if (max) cambiar(k, cel, Object.keys(cuenta).find((t) => cuenta[t] === max));
        else resto.push([k, cel]);
      }
      if (resto.length === pendientes.length) {   // ninguna vecina de tierra: al azar entre los terrenos del generador
        const opciones = ((cfg.generacion || {}).terrenos || []).filter(deTierra);
        const lista0 = opciones.length ? opciones : ids.filter(deTierra);
        for (const [k, cel] of resto) if (lista0.length) cambiar(k, cel, lista0[U.random(lista0.length) - 1]);
        break;
      }
      pendientes = resto;
    }
    if (cfg.generacion) {
      // El generador ya no la elige como región: se saca de los terrenos guardados.
      if (Array.isArray(cfg.generacion.terrenos) && cfg.generacion.terrenos.some((t) => t !== costa))
        cfg.generacion.terrenos = cfg.generacion.terrenos.filter((t) => t !== costa);
      // En la misma revisión (pedido del jugador: asentamientos y mazmorras igual de seguido), el mapa que ya crecía toma
      // las cantidades por defecto del paquete para lo que genere de acá en adelante.
      for (const [clave, grupo] of [["mazmorras", g.mazmorras], ["asentamientos", g.asentamiento]]) {
        const d0 = ((grupo && grupo.opciones) || []).find((x) => x.defecto);
        if (d0 && cfg.generacion.nivel !== "nada") cfg.generacion[clave] = d0.prob;
      }
    }
    return nuevo.size;
  }

  // Lo que dejó un procedimiento del generador: su `detalle` y lo que salió de las tablas encadenadas (lo que va después de la flecha).
  function detalleDe(r) {
    const res = r.resultado || {};
    return [res.detalle].concat(r.lineas.map((l) => String(l.texto).split(" → ").pop())).filter(Boolean).join(" · ");
  }

  // Qué botones de la casilla van en naranja. Si el paquete pone `principal` (true o una condición) en alguna acción,
  // manda eso (pueden ser varias o ninguna); si no lo pone en ninguna, la primera (como antes). `secundaria` nunca.
  function destacadasCasilla(acciones, ctx) {
    if (acciones.some((a) => a.principal !== undefined)) return acciones.map((a) => esPrincipal(a, ctx));
    return acciones.map((a, n) => n === 0 && !a.secundaria);
  }

  function pintarInfoHex(lista, k, ancho) {
    const def = App.content.estado.listas[lista], cfg = configMapa(lista), cont = $(".dlg-map");
    const { celdas } = celdasMapa(lista);
    const celda = celdas.get(k);
    const [c, f] = k.split(",").map(Number);
    const cod = codigoCasilla(c, f, ancho);
    const niebla = hayNieblaMapa(def, cfg);
    cont.dataset.sel = k;
    if (App.side.mapas && App.side.mapas[lista]) App.side.mapas[lista].sel = k;   // para volver con «Atrás» a la misma casilla
    for (const g of document.querySelectorAll(".dlg-map .hx")) g.classList.toggle("sel", g.dataset.hx === k);
    const aqui = cont.dataset.here === k;
    const botonAqui = aqui ? '<span class="map-here">' + T("app.you_are_here_3") + "</span>" : '<button type="button" data-move-me="' + k + '" title="' + T("app.set_your_location_to_this_hex") + '">' + T("app.move_here") + "</button>";
    const cc = def.campos && def.campos[def.mapa.color_por];
    // «Tirar esta casilla» (casilla vacía): se elige el terreno (por defecto el que más se repite entre sus vecinas).
    const gen = def.mapa.generador;
    const valsTerreno = gen ? ((def.campos[gen.campo_terreno] || {}).valores || []).filter((v) => v.id !== "") : [];
    const selTerreno = () => {
      const cuenta = {};
      for (const [vc, vf] of vecinasHex(c, f, cfg)) { const v = celdas.get(vc + "," + vf); const t = v && (v.items[0].campos || {})[gen.campo_terreno]; if (t) cuenta[t] = (cuenta[t] || 0) + 1; }
      const mejor = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a])[0] || (valsTerreno[0] && valsTerreno[0].id);
      return mejor;
    };
    let h = "";
    const terrenoVecinas = !celda && gen && valsTerreno.length ? selTerreno() : "";
    // Todos los botones de la casilla van en una sola fila: las acciones del paquete primero (las recomendadas, en naranja).
    const fila = (botones) => '<p class="map-actions">' + botones.filter(Boolean).join(" ") + "</p>";
    if (!celda) {
      h = '<h3>' + T("app.not_written_down_2", { code: esc(cod) }) + "</h3>";
      const otros = [gen && valsTerreno.length ? '<button type="button" data-complete="' + k + '" data-terrain="' + esc(terrenoVecinas) + '" title="' + T("app.rolls_the_feature_of_this_hex_taking") + '">' + T("app.roll_this_hex") + "</button>" : "", botonAqui];
      // Acciones del paquete que valen en cualquier casilla (ej. «Entrar en la casilla»): se ven igual que en una casilla anotada,
      // pero antes se tira y anota la casilla (con el terreno elegido) y después se corre la acción.
      // Las condiciones se evalúan como si la casilla ya existiera (con su código y el terreno de las vecinas, y lo demás por defecto).
      const ctxVacia = gen && valsTerreno.length ? { el: withEffectiveFields(lista, { campos: { [def.mapa.campo]: cod, [gen.campo_terreno]: terrenoVecinas } }), aqui, conocida: true, mazmorra: "" } : null;
      let accionesVacia = ctxVacia ? (Array.isArray(def.mapa.al_llegar_acciones) ? def.mapa.al_llegar_acciones : []).map((a, i) => [a, i]).filter(([a]) => a.donde === "todas" && (!a.si || (() => {
          try { return !!N.expressions.evaluate(a.si, ctxVacia); } catch (e) { return false; }
        })())) : [];
      // Solo van las que el paquete marca con `sin_anotar: true`; si ninguna lo marca, solo la primera (la principal).
      if (accionesVacia.some(([a]) => a.sin_anotar)) accionesVacia = accionesVacia.filter(([a]) => a.sin_anotar);
      else accionesVacia = accionesVacia.slice(0, 1);
      const nota = " " + T("app.on_a_hex_that_is_not_written");
      const naranjaVacia = destacadasCasilla(accionesVacia.map(([a]) => a), ctxVacia);
      h += fila(accionesVacia.map(([a, i], n) => '<button type="button"' + (naranjaVacia[n] ? ' class="primary"' : "") + ' data-complete-action="' + i + '" data-terrain="' + esc(terrenoVecinas) + '"' + titleAttribute((a.descripcion || "") + nota) + ">" + esc(a.texto || a.procedimiento) + "</button>").concat(otros));
      if (accionesVacia.length) h += queHaceCadaUno([{ texto: T("app.roll_this_hex"), descripcion: T("app.rolls_what_is_in_the_hex_taking") }]
          .concat(accionesVacia.map(([a]) => Object.assign({}, a, { descripcion: (a.descripcion || "") + nota }))));
    } else {
      // Con `descubrir`, lo que se sabe es de la casilla (no de cada lugar) y se cambia acá mismo.
      const visto = niebla ? nivelVisto(def, cfg, k, celda.items[0]) : "todo";
      const selVisto = def.mapa.descubrir && niebla && !aqui ? '<label class="map-known">' + T("app.what_you_know") + ' <select data-map-seen="' + k + '">' +
        [["", T("app.nothing_unknown")], ["terreno", T("app.only_the_terrain")], ["todo", T("app.everything")]].map(([id, t]) => '<option value="' + id + '"' + (id === visto ? " selected" : "") + ">" + t + "</option>").join("") + "</select></label> " : "";
      // Lo que va al final de la fila de botones (después de las acciones del paquete).
      let extras = [];
      const varios = celda.items.length > 1;
      for (const it of celda.items) {
        const actual = String((it.campos || {})[def.mapa.color_por] || "");
        const selector = def.mapa.descubrir ? selVisto : cc ? '<label class="map-known">' + esc(cc.texto || T("app.what_i_know")) + ' <select data-map-known="' + esc(it.id) + '">' +
          (cc.valores || []).map((v) => '<option value="' + esc(v.id) + '"' + (v.id === actual ? " selected" : "") + ">" + esc(v.id === "" ? T("app.nothing_unknown") : v.texto) + "</option>").join("") + "</select></label>" : "";
        if (visto === "") {
          h += "<h3>" + T("app.unknown_3", { code: esc(cod) }) + "</h3><p class=\"empty\">" + T("app.you_know_nothing_about_this_hex_yet") + "</p>";
          extras = [selector, botonAqui];
          break;
        }
        if (visto === "terreno") {
          h += "<h3>" + esc(cod) + " · " + esc(terrenoDe(def, it).texto) + "</h3><p class=\"empty\">" + T("app.you_only_know_its_terrain_you_find") + "</p>";
          extras = [selector, botonAqui];
          break;
        }
        const estado = cc && (cc.valores || []).find((v) => v.id === actual);
        const dentro = Array.from(withDescendants(lista, it.id)).filter((id) => id !== it.id).map((id) => App.game.list(lista).find((x) => x.id === id)).filter(Boolean);
        const abrir = '<button type="button" data-edit="' + esc(lista) + '" data-id="' + esc(it.id) + '">' + T("app.open_sheet") + "</button>";
        // Título, «Dentro: …» y (si hay varios lugares en la casilla) su «Abrir ficha», en la misma línea.
        h += '<div class="map-info-head"><h3>' + esc(visibleName(lista, it)) + (estado && estado.id ? " <small>· " + esc(estado.texto) + "</small>" : "") + "</h3>" +
          (dentro.length ? '<small class="map-inside">' + T("app.inside_2", { inside: dentro.map((x) => esc(x.nombre)).join(", ") }) + "</small>" : "") +
          (varios ? (def.mapa.descubrir ? "" : selector) + abrir : "") + "</div>" +
          (N.Game.notesText(it) ? "<p>" + esc(N.Game.notesText(it)) + "</p>" : "") +
          // Los campos de texto que se ven en la ficha (ej. «Cómo es»), salvo el código, que ya va en el título.
          Object.entries(def.campos || {}).filter(([ck, cd]) => cd.tipo === "texto" && !cd.antes_del_nombre && String((it.campos || {})[ck] || "").trim() && visibleField(lista, ck, it.campos))
            .map(([ck, cd]) => "<p><small><b>" + esc(cd.texto || ck) + ":</b> " + esc(String(it.campos[ck])) + "</small></p>").join("") +
          ((it.registro || []).length ? '<ul class="log">' + it.registro.slice(-4).map((r) => "<li>" + esc(r.texto) + "</li>").join("") + "</ul>" : "");
        // «📍 Moverme acá / Estás acá» siempre al final de la fila.
        extras = varios ? [def.mapa.descubrir ? selector : "", botonAqui] : [selector, abrir, botonAqui];
      }
      // Lo que el paquete propone hacer en una casilla (`mapa.al_llegar_acciones`): por defecto solo donde estás; con
      // `donde: "todas"`, en cualquier casilla elegida. `si` filtra con `el` (lo que hay en la casilla), `aqui` (¿estás acá?)
      // y `conocida` (¿sabés qué hay?, con niebla).
      const ctxA = { el: withEffectiveFields(lista, celda.items[0]), aqui, conocida: !niebla || nivelVisto(def, cfg, k, celda.items[0]) === "todo", mazmorra: nombreMazmorraEn(lista, celda.items[0]) };
      // «Entrar en la mazmorra»: abre la ficha de la mazmorra de esta casilla y su plano (solo en casillas que conocés del todo).
      // Va en naranja según `mapa.mazmorra.principal` (true/false o condición); si el paquete no lo dice, cuando estás en la casilla.
      const pmz = def.mapa.mazmorra && def.mapa.mazmorra.principal !== undefined ? def.mapa.mazmorra.principal : "aqui";
      const mzNaranja = esPrincipal({ principal: pmz }, ctxA);
      const entrarMz = ctxA.conocida ? celda.items.flatMap((it) => mazmorrasEn(lista, it)).map((x, _i, todas) =>
        '<button type="button"' + (mzNaranja ? ' class="primary"' : "") + ' data-enter-dg="' + esc(lista) + '" data-id="' + esc(x.id) + '" title="' + T("app.opens_the_sheet_of_the_dungeon_and") + '">' + T("app.enter_4") + " " + (todas.length > 1 ? N.language.quotes(esc(visibleName(lista, x))) : T("app.the_dungeon")) + "</button>") : [];
      const acciones = (Array.isArray(def.mapa.al_llegar_acciones) ? def.mapa.al_llegar_acciones : []).map((a, i) => [a, i])
        .filter(([a]) => (aqui || a.donde === "todas") && (!a.si || (() => { try { return !!N.expressions.evaluate(a.si, ctxA); } catch (e) { return false; } })()));
      const naranja = destacadasCasilla(acciones.map(([a]) => a), ctxA);
      h += fila(acciones.map(([a, i], n) => '<button type="button"' + (naranja[n] ? ' class="primary"' : "") + ' data-map-action="' + i + '"' + titleAttribute(a.descripcion || "") + ">" + esc(a.texto || a.procedimiento) + "</button>").concat(entrarMz, extras));
      if (acciones.length) h +=
        // «Moverme acá» es del motor, pero se confunde con las acciones del paquete: va primero en la explicación.
        queHaceCadaUno((aqui ? [] : [{ texto: T("app.move_here"), descripcion: T("app.puts_your_on_this_hex_without_rolling") }]).concat(acciones.map(([a]) => a)));
    }
    $("#map-info").innerHTML = h;
  }

  // Registro de lo que se va sabiendo de un elemento (ej. un lugar): una línea por dato, con la escena y de dónde salió.
  function pintarRegistro(lista, el, reg) {
    const origenes = (reg.origenes || []).map((o) => (typeof o === "string" ? { id: o, texto: o } : o));
    const textoOrigen = (id) => { const o = origenes.find((x) => x.id === id); return o ? o.texto : ""; };
    // Cada línea es un cuadro editable, como lo sumado a la ficha: va con el formulario de la ficha (atributo `form`) y se
    // guarda con su «Guardar». Si es de una escena, también está en la nota de esa escena (cartel al cambiarla).
    const p = App.game;
    const lineas = (el.registro || []).map((r) => {
      const aviso = r.escena && p.sceneNote(r.escena) ? ' data-notice="' + esc(T("app.it_is_also_in_the_note_of", { scene: r.escena })) + '"' : "";
      return '<li class="with-box"><div class="scene-note"><textarea form="edit-form" name="reg-' + esc(r.id) + '" rows="2" aria-label="' + T("app.log_line") + '"' + aviso + ">" + esc(r.texto) + "</textarea>" +
        '<small class="scene-note-foot">' + [r.escena ? T("app.scene", { scene: esc(r.escena) }) : "", esc(textoOrigen(r.origen))].filter(Boolean).join(" · ") + (r.escena || r.origen ? " · " : "") + journalLink(r.diario, r.escena) +
        ' <button type="button" class="delete" data-remove-log="' + esc(r.id) + '" title="' + T("app.delete_this_line") + '">×</button></small></div></li>';
    }).join("");
    return '<h3>' + esc(reg.texto || T("app.log")) + "</h3>" +
      '<ul class="log in-journal">' + (lineas || '<li class="empty">' + T("app.you_havent_written_anything_down_yet") + "</li>") + "</ul>" +
      (lineas ? '<button form="edit-form" class="primary" title="' + T("app.saves_the_corrections_to_the_log_and") + '">' + T("app.save") + "</button>" : "") +
      '<form id="log-form" data-list="' + esc(lista) + '" data-id="' + esc(el.id) + '">' +
      '<input name="texto" class="with-mentions" placeholder="' + T("app.something_you_found_out") + '" aria-label="' + T("app.new_fact") + '" required>' +
      (origenes.length ? '<select name="origen" aria-label="' + T("app.where_it_came_from") + '">' + origenes.map((o) => '<option value="' + esc(o.id) + '">' + esc(o.texto) + "</option>").join("") + "</select>" : "") +
      '<button class="primary">' + T("app.write_down") + "</button></form>";
  }

  // ---------- Archivos ----------

  const descargar = U.download;

  let alElegirArchivo = null;
  function elegirArchivo(fn) {
    alElegirArchivo = fn;
    const f = $("#file");
    f.value = "";
    f.click();
  }

  function importarPartida(texto) {
    const p = N.Game.fromJson(texto);
    const existe = N.Game.open(p.datos.id);
    if (existe && !confirm(T("app.you_already_have_a_game_with_this", { name: existe.datos.nombre }))) {
      p.datos.id = U.newId();
      p.datos.nombre += " " + T("app.copy");
    }
    useGame(p);
  }

  // ---------- Comando $ (tablas y opciones de los menús por nombre) ----------

  // Lo que se puede pedir con «$Nombre»: las opciones de los menús (atajos) y las tablas (por nombre y sinónimos).
  // Si dos opciones se llaman igual (ej. «Nueva escena» en dos paquetes), queda la del último paquete, como con las intenciones.
  function comandosDisponibles() {
    const res = new Map();
    const poner = (texto, item) => { const k = U.normalizeText(texto); if (k) res.set(k, Object.assign({ texto }, item)); };
    for (const t of Object.values(App.content.tablas)) {
      poner(t.nombre, { id: t.id, tipo: "tabla" });
      for (const s of t.sinonimos || []) if (!res.has(U.normalizeText(s))) res.set(U.normalizeText(s), { texto: t.nombre, id: t.id, tipo: "tabla", alias: s });
    }
    for (const a of App.content.interprete.atajos) poner(a.texto, { atajo: a, tipo: T("app.menu_2") });
    return res;
  }
  // El comando escrito: igual (sin mayúsculas ni tildes) a una opción o tabla; si no, la única que empieza así.
  function findCommand(q) {
    const n = U.normalizeText(String(q || "").trim()).replace(/_/g, " ");
    if (!n) return null;
    const todos = comandosDisponibles();
    if (todos.has(n)) return todos.get(n);
    const empiezan = [...new Map([...todos.values()].filter((x) => U.normalizeText(x.texto).startsWith(n)).map((x) => [x.atajo ? "a:" + x.texto : "t:" + x.id, x])).values()];
    return empiezan.length === 1 ? empiezan[0] : null;
  }
  // Para el autocompletado: los nombres que empiezan así (o tienen una palabra que empieza así), sin repetir.
  function comandosQueEmpiezan(q) {
    const n = U.normalizeText(q).replace(/_/g, " ");
    const vistos = new Set(), res = [];
    for (const x of comandosDisponibles().values()) {
      const t = U.normalizeText(x.texto);
      if (vistos.has(t)) continue;
      const orden = t.startsWith(n) ? 0 : t.split(/\s+/).some((p) => p.startsWith(n)) ? 1 : -1;
      if (orden < 0) continue;
      vistos.add(t);
      res.push({ nombre: x.texto, orden, tipo: x.tipo });
    }
    return res.sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre)).slice(0, 15);
  }

  // ---------- Autocompletar menciones (@PNJ, #lugar, !hilo) ----------

  const AC = { el: null, campo: null, desde: 0, items: [], idx: 0, tipos: null };
  // Todos los cuadros de texto de la partida (no los del editor de paquetes), el cuadro de los botones (`con_texto`)
  // y los renglones de registro: en todos se puede escribir @PNJ, #lugar, !hilo…
  const AC_CAMPOS = "textarea, input[data-text-buttons], input.with-mentions";
  const esCampoAC = (el) => !!(el && el.matches && el.matches(AC_CAMPOS) && !el.closest("#pack-editor"));

  function acCerrar() {
    if (AC.el) AC.el.hidden = true;
    AC.campo = null;
    AC.items = [];
    AC.soloTab = false;
  }

  // «>> Título» y «> Título»: ofrece los títulos de las notas de Contexto. Con «>» solo se elige con Tab o clic
  // (Enter sigue enviando: «> texto» es una nota de escena y no hay que pisarla).
  function acContextos(campo, texto, pos) {
    if (campo.id !== "entry-text" || !texto.startsWith(">")) return false;
    const m = /^(>>?)(\s?)([^:\n]*)$/.exec(texto.slice(0, pos));
    if (!m) return false;
    const q = U.normalizeText(m[3].trim());
    if (m[1] === ">" && m[2] && !q) return false; // «> » a secas: ya eligió la escena, no reabrir la lista
    const hallados = [];
    for (const n of App.game.contextNotes()) {
      const t = String(n.titulo || "").trim();
      if (!t) continue;
      const nt = U.normalizeText(t);
      const orden = nt.startsWith(q) ? 0 : nt.split(/\s+/).some((p) => p.startsWith(q)) ? 1 : -1;
      if (orden >= 0) hallados.push({ t, orden });
    }
    // «>» solo: además de los Contextos, la escena abierta («> Escena N: texto» = «> texto»).
    const esc0 = m[1] === ">" ? App.game.currentScene() : null;
    const tEsc = esc0 && esc0.abierta ? T("app.scene_2", { number: esc0.numero }) : "";
    if (tEsc) {
      const nt = U.normalizeText(tEsc);
      const orden = nt.startsWith(q) ? 0 : nt.split(/\s+/).some((p) => p.startsWith(q)) ? 1 : -1;
      if (orden >= 0) hallados.push({ t: tEsc, orden: -1, escena: true });
    }
    if (!hallados.length || (hallados.length === 1 && U.normalizeText(hallados[0].t) === q)) return false;
    hallados.sort((a, b) => a.orden - b.orden);
    AC.campo = campo; AC.desde = 0; AC.items = hallados.map((h) => h.t); AC.tipos = hallados.map((h) => h.escena ? T("app.scene_note_2") : "contexto"); AC.idx = 0;
    AC.valores = null;
    AC.ini = m[1].length + m[2].length; AC.suf = ": "; AC.marca = m[1]; AC.soloTab = m[1] === ">";
    acPintar();
    return true;
  }

  // Atajos de los ejes (++, --…): se escriben como palabra suelta; se ofrecen al empezar una palabra con un símbolo.
  function acAtajos(campo, texto, pos) {
    if (campo.id !== "entry-text" || !N.interpreter.availableShortcuts) return false;
    const m = /(^|\s)(\S+)$/.exec(texto.slice(0, pos));
    if (!m || !/^[^\p{L}\p{N}]/u.test(m[2]) || /^[>$]/.test(m[2]) || m[2].startsWith(App.prefs.marcaNota || "\u0000")) return false;
    const w = m[2], atajos = N.interpreter.availableShortcuts(App.content);
    const claves = Object.keys(atajos).filter((k) => k.startsWith(w)).sort((a, b) => a.length - b.length || a.localeCompare(b)).slice(0, 15);
    if (!claves.length || (claves.length === 1 && claves[0] === w)) return false;
    AC.campo = campo; AC.desde = pos - w.length; AC.items = claves; AC.tipos = claves.map((k) => atajos[k].texto); AC.idx = 0;
    AC.ini = pos - w.length; AC.suf = " "; AC.marca = ""; AC.soloTab = true;
    acPintar();
    return true;
  }

  // Mira el texto antes del cursor: si hay una marca (@, #…) sin cerrar, propone los nombres que empiezan así.
  function acActualizar(campo) {
    if (!App.content || !App.game || campo.selectionStart !== campo.selectionEnd) return acCerrar();
    const marcas = {};
    for (const [k, d] of Object.entries(App.content.estado.listas)) if (d.mencion) marcas[d.mencion] = k;
    const pos = campo.selectionStart, texto = campo.value;
    AC.ini = AC.suf = AC.marca = undefined; AC.soloTab = false; AC.valores = null; AC.cerrados = null;
    if (acContextos(campo, texto, pos)) return;
    // «$Nombre» al principio del mensaje: tablas y opciones de los menús (el nombre puede tener espacios).
    if (campo.id === "entry-text" && texto.startsWith("$") && pos >= 1 && !texto.slice(0, pos).includes("\n")) {
      const consulta = texto.slice(1, pos);
      const hallados = comandosQueEmpiezan(consulta);
      if (!hallados.length || (hallados.length === 1 && U.normalizeText(hallados[0].nombre) === U.normalizeText(consulta.trim()))) return acCerrar();
      AC.campo = campo; AC.desde = 0; AC.items = hallados.map((h) => h.nombre); AC.tipos = hallados.map((h) => h.tipo); AC.idx = 0;
      return acPintar();
    }
    AC.tipos = null;
    let i = pos - 1;
    while (i >= 0 && pos - i <= 41 && texto[i] !== "\n" && !marcas[texto[i]]) i--;
    if (i < 0 || !marcas[texto[i]] || (i > 0 && /[\p{L}\p{N}]/u.test(texto[i - 1]))) {
      if (!acAtajos(campo, texto, pos)) acCerrar();
      return;
    }
    const consulta = texto.slice(i + 1, pos);
    if (/^\s/.test(consulta)) return acCerrar();
    const lista = marcas[texto[i]], q = U.normalizeText(consulta);
    const hallados = [];
    for (const el of App.game.list(lista)) {
      const nombres = [el.nombre].concat(App.game.aliasesOf ? App.game.aliasesOf(lista, el) : []).map((n) => U.normalizeText(String(n)));
      const empieza = nombres.some((n) => n.startsWith(q));
      const contiene = !empieza && nombres.some((n) => n.split(/\s+/).some((p) => p.startsWith(q)));
      if (empieza || contiene) hallados.push({ nombre: el.nombre, orden: (el.cerrado ? 2 : 0) + (empieza ? 0 : 1), cerrado: !!el.cerrado });
    }
    // Si ya está escrito completo (y es lo único), no hace falta seguir ofreciéndolo.
    if (!hallados.length || (hallados.length === 1 && U.normalizeText(hallados[0].nombre) === q)) return acCerrar();
    hallados.sort((a, b) => a.orden - b.orden);
    AC.campo = campo; AC.desde = i; AC.items = hallados.map((h) => h.nombre); AC.idx = 0;
    AC.cerrados = hallados.map((h) => h.cerrado);
    acPintar();
  }

  function acPintar() {
    if (!AC.el) {
      AC.el = document.createElement("div");
      AC.el.className = "autocomplete";
      AC.el.setAttribute("role", "listbox");
      // mousedown (y no click) para que el campo no pierda el foco.
      AC.el.addEventListener("mousedown", (ev) => {
        const b = ev.target.closest("[data-i]");
        if (!b) return;
        ev.preventDefault();
        AC.idx = Number(b.dataset.i);
        acElegir();
      });
    }
    // Dentro de una ventana (diálogo modal) la lista va en la ventana: si no, quedaría detrás.
    const casa = AC.campo.closest("dialog[open]") || document.body;
    if (AC.el.parentNode !== casa) casa.appendChild(AC.el);
    const marca = AC.marca !== undefined ? AC.marca : AC.campo.value[AC.desde];
    AC.el.innerHTML = AC.items.map((n, k) => '<div role="option" data-i="' + k + '" class="' + (k === AC.idx ? "selected" : "") + (AC.cerrados && AC.cerrados[k] ? ' closed" title="' + T("app.crossed_out") : "") + '"><span class="mark">' + esc(marca) + "</span>" + esc(n) + (AC.tipos && AC.tipos[k] ? ' <small class="muted">' + esc(AC.tipos[k]) + "</small>" : "") + "</div>").join("");
    AC.el.hidden = false;
    const r = AC.campo.getBoundingClientRect();
    AC.el.style.left = Math.max(4, r.left) + "px";
    AC.el.style.minWidth = Math.min(r.width, 260) + "px";
    if (r.top > 200) { AC.el.style.top = ""; AC.el.style.bottom = (window.innerHeight - r.top + 2) + "px"; }
    else { AC.el.style.bottom = ""; AC.el.style.top = (r.bottom + 2) + "px"; }
    const act = AC.el.querySelector(".selected");
    if (act) act.scrollIntoView({ block: "nearest" });
  }

  function acElegir() {
    const campo = AC.campo, nombre = AC.items[AC.idx];
    if (!campo || nombre === undefined) return acCerrar();
    const pos = campo.selectionStart;
    const ini = AC.ini !== undefined ? AC.ini : AC.desde + 1;
    let suf = AC.suf !== undefined ? AC.suf : " ";
    let ins = AC.valores ? AC.valores[AC.idx] : nombre;
    if (ins === "") { ins = " "; suf = ""; } // «Escena N»: queda «> » (nota de la escena)
    campo.value = campo.value.slice(0, ini) + ins + suf + campo.value.slice(pos);
    const nueva = ini + ins.length + suf.length;
    campo.setSelectionRange(nueva, nueva);
    acCerrar();
    campo.focus();
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function conectarAutocompletar() {
    // Captura: se adelanta al Enter que envía y al Escape que cierra menús.
    document.addEventListener("keydown", (ev) => {
      if (!AC.items.length || ev.target !== AC.campo) return;
      const k = ev.key;
      if (AC.soloTab && k === "Enter") return; // «> texto» y los atajos de ejes: Enter envía igual
      if (k === "ArrowDown" || k === "ArrowUp") AC.idx = (AC.idx + (k === "ArrowDown" ? 1 : AC.items.length - 1)) % AC.items.length;
      else if (k === "Enter" || k === "Tab") { acElegir(); }
      else if (k === "Escape") acCerrar();
      else return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (AC.items.length) acPintar();
    }, true);
    document.addEventListener("input", (ev) => {
      if (!ev.target.matches) return;
      if (esCampoAC(ev.target)) acActualizar(ev.target);
      else if (ev.target.matches("[data-search-table]")) pintarTablasHalladas(ev.target);
      else if (ev.target.matches("[data-menu-filter]")) applyMenuFilter(ev.target);
      else if (ev.target.matches("[data-search-menu-field]")) {
        App.buscaMenu.q = ev.target.value;
        const caja = $("#shortcuts [data-menu-found]");
        if (caja) { caja.hidden = !ev.target.value.trim(); caja.innerHTML = foundInMenuHtml(ev.target.value); }
      }
    });
    // Escape en el cuadro de la lupa lo cierra.
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && ev.target.matches && ev.target.matches("[data-search-menu-field]")) toggleMenuSearch();
    });
    document.addEventListener("click", (ev) => { if (esCampoAC(ev.target)) acActualizar(ev.target); else if (!AC.el || !AC.el.contains(ev.target)) acCerrar(); });
    document.addEventListener("keyup", (ev) => {
      if (esCampoAC(ev.target) && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(ev.key)) acActualizar(ev.target);
    });
    document.addEventListener("focusout", (ev) => { if (ev.target === AC.campo) acCerrar(); });
  }

  // ---------- Buscar en el diario (la lupa junto al título) ----------
  // Como el Ctrl+F del navegador, pero solo en el diario: pinta cada coincidencia y salta de una a otra (Enter o ↑ va a la
  // de más arriba, más vieja; Mayús + Enter o ↓, a la de más abajo). Arranca por la más nueva (la de abajo de todo).
  // Sin distinguir mayúsculas ni tildes («valdura» encuentra «Valdura»), pero la ñ cuenta. Busca en lo que dice el diario,
  // no en sus botones, menús, sugerencias («¿Marcar…?»), cuadros de texto ni Pistas; sí en las tiradas plegadas (al
  // llegar a una, se despliega). Si el diario se vuelve a dibujar, la búsqueda se vuelve a pintar sola.
  const BUSQ = { texto: "", marcas: [], actual: -1 };
  const NO_BUSCAR = "button:not(.table-link), select, textarea, input, summary, .suggestion, .hints";
  function plegarTexto(t) {
    let r = "";
    for (const c of String(t)) {
      if (c === "ñ" || c === "Ñ") { r += "ñ"; continue; }
      if (/\s/.test(c)) { r += " ".repeat(c.length); continue; }
      const n = c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
      r += n.length === c.length ? n : c;   // la misma cantidad de letras, para que las posiciones sigan valiendo
    }
    return r;
  }
  function limpiarBusqueda() {
    const padres = new Set();
    for (const m of $("#journal").querySelectorAll("mark.find")) { padres.add(m.parentNode); m.replaceWith(document.createTextNode(m.textContent)); }
    for (const p of padres) p.normalize();
    BUSQ.marcas = [];
  }
  // Pinta las coincidencias de BUSQ.texto. Devuelve [[marks de la 1.ª], [marks de la 2.ª], …] (una coincidencia puede
  // cruzar de un texto a otro, ej. «aldea de #Valdura»: cada pedazo va en su propia marca).
  function pintarBusqueda() {
    limpiarBusqueda();
    const q = plegarTexto(BUSQ.texto.trim()).replace(/ +/g, " ");
    if (q.length < 2) return;
    for (const ent of $("#journal").querySelectorAll(":scope > [data-eid]")) {
      const nodos = [];
      let total = 0, texto = "";
      const w = document.createTreeWalker(ent, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest(NO_BUSCAR) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
      for (let n = w.nextNode(); n; n = w.nextNode()) { const t = plegarTexto(n.nodeValue); nodos.push({ n, desde: total, hasta: total + t.length }); texto += t; total += t.length; }
      const rangos = [];
      for (let i = texto.indexOf(q); i !== -1; i = texto.indexOf(q, i + q.length)) rangos.push([i, i + q.length]);
      const deEsta = [];
      // De atrás para adelante: al partir un texto, lo de antes queda en el mismo nodo y sus posiciones siguen valiendo.
      for (let r = rangos.length - 1; r >= 0; r--) {
        const [a, b] = rangos[r], piezas = [];
        for (let k = nodos.length - 1; k >= 0; k--) {
          const { n, desde, hasta } = nodos[k];
          if (hasta <= a || desde >= b) continue;
          const ini = Math.max(a, desde) - desde, fin = Math.min(b, hasta) - desde;
          const medio = n.splitText(ini);
          medio.splitText(fin - ini);
          const m = document.createElement("mark");
          m.className = "find";
          medio.replaceWith(m);
          m.appendChild(medio);
          piezas.unshift(m);
        }
        deEsta.unshift(piezas);
      }
      BUSQ.marcas.push(...deEsta);
    }
  }
  function contarBusqueda() {
    const n = BUSQ.marcas.length, q = BUSQ.texto.trim();
    $("#search-journal-count").textContent = !q ? "" : plegarTexto(q).replace(/ +/g, " ").length < 2 ? T("app.type_2_letters_or_more") : !n ? T("app.not_in_the_journal") : T("app.of_6", { x: BUSQ.actual + 1, n });
    for (const b of document.querySelectorAll("[data-find='ant'], [data-find='sig']")) b.disabled = n < 2;
  }
  // Marca la coincidencia i como la actual y la muestra (desplegando las tiradas que la tengan adentro).
  function irABusqueda(i, mostrar) {
    for (const m of $("#journal").querySelectorAll("mark.find.current")) m.classList.remove("current");
    const n = BUSQ.marcas.length;
    BUSQ.actual = n ? ((i % n) + n) % n : -1;
    contarBusqueda();
    if (!n) return;
    const piezas = BUSQ.marcas[BUSQ.actual];
    for (const m of piezas) m.classList.add("current");
    if (!mostrar) return;
    for (let d = piezas[0].closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
    piezas[0].scrollIntoView({ block: "center" });
  }
  // Después de que el diario se vuelve a dibujar: la misma búsqueda, en la misma coincidencia, sin mover la lectura.
  function refreshSearch() {
    if (!BUSQ.texto.trim()) return;
    pintarBusqueda();
    irABusqueda(Math.min(BUSQ.actual, BUSQ.marcas.length - 1), false);
  }
  function buscarEnDiario(texto) {
    BUSQ.texto = texto;
    pintarBusqueda();
    irABusqueda(BUSQ.marcas.length - 1, true);   // la más nueva
  }
  function abrirBusqueda(abrir) {
    const caja = $("#search-journal"), campo = $("#search-journal-text");
    caja.hidden = !abrir;
    $("#journal-lens").setAttribute("aria-expanded", String(abrir));
    if (abrir) { campo.focus(); campo.select(); if (campo.value.trim()) buscarEnDiario(campo.value); return; }
    BUSQ.texto = "";
    BUSQ.actual = -1;
    limpiarBusqueda();
  }
  function conectarBusqueda() {
    const campo = $("#search-journal-text");
    let espera = null;
    $("#journal-lens").addEventListener("click", () => abrirBusqueda($("#search-journal").hidden));
    campo.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(() => { espera = null; buscarEnDiario(campo.value); }, 200); });
    campo.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") { ev.preventDefault(); abrirBusqueda(false); $("#journal-lens").focus(); }
      else if (ev.key === "Enter") {
        ev.preventDefault();
        if (espera || BUSQ.texto !== campo.value) { clearTimeout(espera); espera = null; buscarEnDiario(campo.value); return; }
        irABusqueda(BUSQ.actual + (ev.shiftKey ? 1 : -1), true);
      }
    });
    $("#search-journal").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-find]");
      if (!b) return;
      if (b.dataset.find === "cerrar") abrirBusqueda(false);
      else irABusqueda(BUSQ.actual + (b.dataset.find === "sig" ? 1 : -1), true);
    });
  }

  // ---------- Eventos ----------

  function connectEvents() {
    conectarBusqueda();
    conectarAutocompletar();
    conectarDivisores();
    connectPreferences();
    ponerAnchoPanel();
    const entrada = $("#entry-text");

    // Lo que se escribe en la ficha abierta al lado queda marcado «sin guardar» (para no perderlo al repintarla).
    const marcarSucio = (ev) => {
      const f = ev.target && ev.target.form;
      if (f && f.closest("#side-content")) f.dataset.dirty = "1";
    };
    document.addEventListener("input", marcarSucio);
    document.addEventListener("change", marcarSucio);
    // Un cuadro con una nota que también está en otro lado (ficha, nota de la escena, diario): al cambiar su texto, un
    // cartel debajo avisa dónde más cambia al guardar. Si se vuelve al texto de antes, se va.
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

    // Cuadros de texto sin barra de desplazamiento: crecen con el texto (las filas de `rows` quedan como alto mínimo).
    // Quedan afuera el cuadro de entrada y el editor de paquetes (sus tablas largas sí conviene verlas con barra).
    const AUTO_ALTO_FUERA = "#entry-text, .ed-field textarea, #ed-paste, #ed-adv-text";
    const anchoVisto = new WeakMap();
    const ajustarAlto = (t) => {
      if (!t.isConnected || t.matches(AUTO_ALTO_FUERA) || !t.offsetParent) return;
      // Al achicarlo un instante para medir, lo que lo contiene puede saltar de lugar: se guarda dónde estaba.
      const desplazados = [];
      for (let p = t.parentElement; p; p = p.parentElement) if (p.scrollTop) desplazados.push([p, p.scrollTop]);
      const cs = getComputedStyle(t);
      const bordes = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
      t.style.height = "auto";
      t.style.height = t.scrollHeight + bordes + "px";
      desplazados.forEach(([p, y]) => { p.scrollTop = y; });
      anchoVisto.set(t, t.clientWidth);
    };
    // Si cambia el ancho (ventana, panel) o el cuadro aparece (estaba oculto), el texto se acomoda distinto: volver a medir.
    const vigilaAncho = typeof ResizeObserver === "function" ? new ResizeObserver((obs) => {
      obs.forEach((o) => { if (anchoVisto.get(o.target) !== o.target.clientWidth) ajustarAlto(o.target); });
    }) : null;
    const prepararAutoAlto = (t) => {
      if (t.matches(AUTO_ALTO_FUERA) || t.classList.contains("auto-height")) return;
      t.classList.add("auto-height");
      if (vigilaAncho) vigilaAncho.observe(t);
      ajustarAlto(t);
    };
    const buscarCuadros = (raiz) => {
      if (raiz.nodeType !== 1) return;
      if (raiz.tagName === "TEXTAREA") prepararAutoAlto(raiz);
      else raiz.querySelectorAll("textarea").forEach(prepararAutoAlto);
    };
    buscarCuadros(document.body);
    new MutationObserver((cambios) => cambios.forEach((c) => c.addedNodes.forEach(buscarCuadros)))
      .observe(document.body, { childList: true, subtree: true });
    document.addEventListener("input", (ev) => { if (ev.target.tagName === "TEXTAREA") ajustarAlto(ev.target); });
    // Si el texto se cambió desde el programa (sin «input»), al tocarlo se acomoda.
    document.addEventListener("focusin", (ev) => { if (ev.target.tagName === "TEXTAREA") ajustarAlto(ev.target); });

    // «Otro (a mano)…» en un campo `libre`: en un formulario muestra el cuadro de al lado; en el panel lo pide con un cartel
    // (va antes que los demás avisos de cambio, así el panel guarda lo escrito y no «__otro__»).
    document.addEventListener("change", (ev) => {
      const s = ev.target;
      if (!s || s.tagName !== "SELECT" || !s.dataset.free) return;
      const caja = s.parentElement && s.parentElement.querySelector('input[name="' + s.name + '-libre"]');
      if (s.value !== "__otro__") { if (caja) caja.hidden = true; s.dataset.before = s.value; return; }
      if (caja) { caja.hidden = false; caja.focus(); return; }
      const lista = s.dataset.listField, d = lista && (((App.content.estado.listas[lista] || {}).campos || {})[s.dataset.field]);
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

    entrada.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); send(true); }
      else if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); send(false); }
      if (ev.key === "Escape" && App.interp) { App.interp = null; renderInterpretation(); }
    });
    entrada.addEventListener("input", () => {
      if (App.interp && App.interp.textoCompleto !== entrada.value.trim()) { App.interp = null; renderInterpretation(); }
    });

    const caja = $("#interpretation");
    caja.addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.otherIntent !== undefined) { resolveWithIntent(t.value); return; } // «Otra…» de la pregunta abierta
      if (t.dataset.other !== undefined) { // «Otra»: la tabla elegida de la lista completa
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
    caja.addEventListener("input", (ev) => {
      const t = ev.target;
      if (App.interp && t.dataset.param && t.tagName === "INPUT") App.interp.parametros[t.dataset.param] = t.value;
    });
    caja.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target.id === "free-answer") { ev.preventDefault(); answer(ev.target.value.trim(), true); }
    });

    // Etiquetas editables del diario.
    $("#journal").addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.pend) rollPending(t.dataset.pend, true);
      else if (t.dataset.reinterpret) reinterpret(t.dataset.reinterpret, t.dataset.field === "intencion" ? "intencion" : t.dataset.param, t.value);
    });
    // El cuadro de texto de un grupo de botones (`con_texto`): se recuerda lo escrito por si el diario se repinta.
    // Enter no hace nada (falta elegir el botón: ej. la probabilidad del intercambio).
    $("#journal").addEventListener("input", (ev) => {
      const k = ev.target.dataset && ev.target.dataset.textButtons;
      if (k !== undefined) (App.textosBotones = App.textosBotones || {})[k] = ev.target.value;
    });
    $("#journal").addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target.dataset && ev.target.dataset.textButtons !== undefined) ev.preventDefault();
    });

    // Menús de atajos: uno abierto a la vez; se cierran con un clic afuera o Escape.
    $("#shortcuts").addEventListener("toggle", (ev) => {
      // Solo los menús: los desplegables de adentro («Qué tira») no cierran nada.
      if (!ev.target.classList || !ev.target.classList.contains("menu-shortcuts")) return;
      const k = ev.target.dataset && ev.target.dataset.menu;
      const filtro = ev.target.querySelector("[data-menu-filter]");
      if (ev.target.open) {
        App.menuAbierto = k || null; closeMenus(ev.target);
        // Con mouse, el filtro queda listo para escribir (en pantallas táctiles no, para no abrir el teclado).
        if (filtro && window.matchMedia && window.matchMedia("(pointer: fine)").matches) filtro.focus({ preventScroll: true });
      } else {
        if (k && App.menuAbierto === k) { App.menuAbierto = null; App.moviendo = null; }
        // Al cerrarse, el filtro se vacía: al volver a abrirlo se ven todas las opciones.
        if (filtro && filtro.value) { filtro.value = ""; applyMenuFilter(filtro); }
      }
    }, true);
    $("#shortcuts").addEventListener("change", (ev) => {
      if (ev.target.dataset && ev.target.dataset.moveSel !== undefined) moveShortcut(Number(ev.target.dataset.moveSel), ev.target.value);
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape") return;
      // Escape en el filtro de un menú con algo escrito: primero lo borra; otro Escape cierra el menú.
      if (ev.target.matches && ev.target.matches("[data-menu-filter]") && ev.target.value) { ev.preventDefault(); ev.target.value = ""; applyMenuFilter(ev.target); return; }
      closeMenus();
    });

    // Buscador del panel (con una pequeña espera para no redibujar en cada letra).
    const buscar = $("#search-panel");
    let esperaBusqueda = null;
    buscar.addEventListener("input", () => {
      clearTimeout(esperaBusqueda);
      esperaBusqueda = setTimeout(() => { App.busqueda = buscar.value; renderPanel(); }, 120);
    });

    // Secciones del panel: recordar solo las que el jugador dejó distinto de como vienen.
    for (const [zona, si] of [["#panel", true], [".play", false]]) for (const ev of ["click", "touchmove"]) $(zona).addEventListener(ev, () => usePanel(si), { passive: true });
    $("#panel").addEventListener("toggle", (ev) => {
      const s = ev.target.dataset || {};
      if (!s.section || s.forced) return; // las abiertas por la búsqueda no cuentan como una elección del jugador
      const plegadas = Object.assign({}, App.prefs.plegadas);
      const plegada = !ev.target.open;
      if (plegada === (s.folded === "true")) delete plegadas[s.section]; else plegadas[s.section] = plegada;
      App.prefs.plegadas = plegadas;
      savePreferences();
    }, true);

    // Completa las opciones de un desplegable «perezoso» (ver selectCampo) justo antes de usarlo.
    const llenarPerezoso = (ev) => {
      const s = ev.target;
      if (!s || !s.dataset || !s.dataset.lazy) return;
      const lista = s.dataset.listField, def = App.content.estado.listas[lista], cd = def && def.campos[s.dataset.field];
      const el = cd && App.game.list(lista).find((x) => x.id === s.dataset.id);
      if (!el) return;
      const tmp = document.createElement("div");
      tmp.innerHTML = fieldSelect(s.dataset.field, cd, (el.campos || {})[s.dataset.field], "", true, { lista, id: el.id }, false);
      s.innerHTML = tmp.querySelector("select").innerHTML;
      delete s.dataset.lazy;
    };
    document.addEventListener("change", (ev) => {
      const t = ev.target;
      // Cualquier campo del formulario puede ser del que otros dependen (ej. «Tipo»), tenga o no condición propio.
      if (t && t.name && t.name.indexOf("campo-") === 0) {
        if (t.dataset && t.dataset.infer) t.dataset.touched = "1"; // elegido a mano: ya no sigue a los otros campos
        const f = t.closest("form"); if (f) applyShow(f);
      }
    });
    document.addEventListener("mousedown", llenarPerezoso, true);
    document.addEventListener("focusin", llenarPerezoso, true);

    // Arrastrar con el mouse (o el dedo) las salas, pasillos y escaleras del plano de la mazmorra, y correr las puertas sin usar
    // a lo largo de su pared. Se mueve de a cuadrados enteros; las puertas solo quedan sobre la pared de la que salen.
    // Mover cualquier mapa (plano de mazmorra y mapa de casillas) haciendo clic y arrastrando el fondo. Con el dedo ya se desplaza solo.
    // Si se arrastró, el clic que sigue a soltar no abre nada (ej. una casilla).
    let pan = null;
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 || ev.pointerType === "touch") return;
      const l = ev.target.closest && ev.target.closest(".dg-canvas, .map-canvas, .st-canvas");
      if (!l || (l.classList.contains("st-painting")) || ev.target.closest(".dg-canvas [data-dg-token], .st-canvas [data-dg-token]") || (App.dg && App.dg.libre && ev.target.closest(".dg-canvas [data-dg-el], .dg-canvas [data-dg-exit], .dg-canvas [data-dg-door]"))) return;
      pan = { l, x: ev.clientX, y: ev.clientY, sl: l.scrollLeft, st: l.scrollTop, mov: false };
    });
    document.addEventListener("pointermove", (ev) => {
      if (!pan) return;
      const dx = ev.clientX - pan.x, dy = ev.clientY - pan.y;
      if (!pan.mov && Math.hypot(dx, dy) < 6) return;
      pan.mov = true;
      pan.l.classList.add("dragging");
      pan.l.scrollLeft = pan.sl - dx;
      pan.l.scrollTop = pan.st - dy;
      ev.preventDefault();
    });
    const soltarPan = () => {
      if (!pan) return;
      pan.l.classList.remove("dragging");
      if (pan.mov) { App.panArrastro = true; setTimeout(() => { App.panArrastro = false; }, 50); }
      pan = null;
    };
    document.addEventListener("pointerup", soltarPan);
    document.addEventListener("pointercancel", soltarPan);

    // Zoom con la rueda del mouse (o el pellizco del touchpad), centrado en donde está el puntero.
    document.addEventListener("wheel", (ev) => {
      const la = ev.target.closest && ev.target.closest(".st-canvas");
      if (la && App.st) {
        ev.preventDefault();
        const z = App.st.zoom || 1, nz = Math.min(3, Math.max(0.2, z * (ev.deltaY < 0 ? 1.15 : 1 / 1.15)));
        if (nz === z) return;
        const r = la.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, px = mx + la.scrollLeft, py = my + la.scrollTop;
        dialogoAsentamiento(App.st.lista, App.st.id, { zoom: nz });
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
      dialogoMazmorra({ zoom: nz, zoomManual: true });
      const n = $(".dg-canvas");
      if (n) { n.scrollLeft = px * (nz / z) - mx; n.scrollTop = py * (nz / z) - my; }
    }, { passive: false });

    // Pintar el terreno del asentamiento (panel «Piezas»): tocando o arrastrando sobre los cuadrados (con el dedo también).
    let asPinta = null;
    const pintarAs = (ev) => {
      const AS = N.settlement, pl = App.st && AS.ofPlace(App.game.datos, App.st.id), c = celdaAsentamiento(ev);
      if (!pl || !c || c.join() === asPinta.ultima) return;
      asPinta.ultima = c.join();
      if (!AS.render(pl, c[0], c[1], App.st.pieza.p.letra)) return;
      asPinta.cambio = true;
      dialogoAsentamiento(App.st.lista, App.st.id, {});
    };
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 || !(App.st && App.st.pieza && App.st.pieza.p.tipo === "terreno") || !ev.target.closest || !ev.target.closest(".st-canvas") || ev.target.closest("[data-dg-token]")) return;
      const pl = N.settlement.ofPlace(App.game.datos, App.st.id);
      if (!pl) return;
      pasoAsentamiento(pl);
      asPinta = { ultima: "", cambio: false };
      ev.preventDefault();
      pintarAs(ev);
    });
    document.addEventListener("pointermove", (ev) => { if (asPinta) { ev.preventDefault(); pintarAs(ev); } });
    const soltarPinta = () => {
      if (!asPinta) return;
      if (asPinta.cambio) App.game.save(); else if (App.asHist && App.asHist[App.st.id]) App.asHist[App.st.id].pop();
      asPinta = null;
      if (App.st) dialogoAsentamiento(App.st.lista, App.st.id, {});   // (repinta el botón «Deshacer» del panel)
    };
    document.addEventListener("pointerup", soltarPinta);
    document.addEventListener("pointercancel", soltarPinta);

    let mzArr = null;
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 || !(App.dg && App.dg.libre)) return;
      const t = ev.target.closest(".dg-canvas [data-dg-el], .dg-canvas [data-dg-exit], .dg-canvas [data-dg-door]");
      const svg = t && t.closest("svg");
      if (!svg || !svg.getScreenCTM()) return;
      const aSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      mzArr = { t, aSvg, ini: aSvg(ev), mov: false, dx: 0, dy: 0 };
    });
    document.addEventListener("pointermove", (ev) => {
      if (!mzArr) return;
      const p = mzArr.aSvg(ev), dx = p.x - mzArr.ini.x, dy = p.y - mzArr.ini.y;
      if (!mzArr.mov && Math.hypot(dx, dy) < 8) return;
      mzArr.mov = true; mzArr.dx = dx; mzArr.dy = dy;
      mzArr.t.setAttribute("transform", "translate(" + dx.toFixed(1) + "," + dy.toFixed(1) + ")");
      if (mzArr.t.dataset.dgEl !== undefined) for (const tx of mzArr.t.closest("svg").querySelectorAll('[data-dg-txt="' + mzArr.t.dataset.dgEl + '"]')) tx.setAttribute("transform", mzArr.t.getAttribute("transform"));
      ev.preventDefault();
    });
    const soltarMz = () => {
      if (!mzArr) return;
      const a = mzArr;
      mzArr = null;
      if (!a.mov) return;
      App.mzArrastro = true;
      setTimeout(() => { App.mzArrastro = false; }, 50);   // el clic que sigue a soltar no debe seleccionar
      const MZ = N.dungeon, mp = MZ.current(App.game.datos);
      const cx = Math.round(a.dx / MZ_C), cy = Math.round(a.dy / MZ_C);
      let msg = "", sel = null;
      if (mp && (cx || cy)) {
        if (a.t.dataset.dgEl !== undefined) { sel = Number(a.t.dataset.dgEl); MZ.move(mp, sel, cx, cy); msg = T("app.moved_it_can_be_undone"); }
        else if (a.t.dataset.dgDoor !== undefined) {   // una puerta se corre solo a lo largo de su pared
          const [px, py, pd] = a.t.dataset.dgDoor.split(",").map(Number), vert = MZ.DIR[pd][0] !== 0;
          const q = MZ.moveDoor(mp, px, py, pd, vert ? 0 : cx, vert ? cy : 0);
          msg = q ? T("app.door_moved_it_can_be_undone") : T("app.the_door_has_to_stay_on_the");
          App.game.save();
          dialogoMazmorra({ msg, sel: null, psel: q ? q.x + "," + q.y + "," + q.d : a.t.dataset.dgDoor });
          repaintJournalStill();
          return;
        }
        else {
          const q = mp.salidas.find((z) => z.id === Number(a.t.dataset.dgExit));
          msg = q && MZ.moveExit(mp, q.id, q.x + cx, q.y + cy) ? T("app.door_moved") : T("app.the_door_has_to_stay_on_its");
        }
        App.game.save();
      }
      dialogoMazmorra({ msg, sel });
      repaintJournalStill();
    };
    document.addEventListener("pointerup", soltarMz);
    document.addEventListener("pointercancel", soltarMz);

    // Fichas: se arrastran siempre (sin importar el candado); soltarlas sobre el tacho las borra. Un clic sin arrastrar la elige (Supr la borra).
    // Van en el plano de la mazmorra (y el interior) y en el del asentamiento: `tableroFichas` dice de cuál se trata.
    let fiArr = null;
    document.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      const t = ev.target.closest && ev.target.closest(".dg-canvas [data-dg-token], .st-canvas [data-dg-token]");
      const svg = t && t.closest("svg");
      if (!svg || !svg.getScreenCTM()) return;
      const aSvg = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      fiArr = { t, aSvg, ini: aSvg(ev), mov: false, dx: 0, dy: 0 };
    });
    const sobreTacho = (ev) => { const e = document.elementFromPoint(ev.clientX, ev.clientY); return !!(e && e.closest && e.closest(".dg-bin")); };
    document.addEventListener("pointermove", (ev) => {
      if (!fiArr) return;
      const p = fiArr.aSvg(ev), dx = p.x - fiArr.ini.x, dy = p.y - fiArr.ini.y;
      if (!fiArr.mov && Math.hypot(dx, dy) < 5) return;
      fiArr.mov = true; fiArr.dx = dx; fiArr.dy = dy;
      fiArr.t.setAttribute("transform", "translate(" + dx.toFixed(1) + "," + dy.toFixed(1) + ")");
      const tacho = $(".dg-bin");
      if (tacho) tacho.classList.toggle("dg-bin-over", sobreTacho(ev));
      ev.preventDefault();
    });
    const soltarFicha = (ev) => {
      if (!fiArr) return;
      const a = fiArr;
      fiArr = null;
      const tacho = $(".dg-bin");
      if (tacho) tacho.classList.remove("dg-bin-over");
      if (!a.mov) return;
      App.mzArrastro = true;
      setTimeout(() => { App.mzArrastro = false; }, 50);
      const MZ = N.dungeon, tb = tableroFichas(a.t), mp = tb && tb.mapa, id = Number(a.t.dataset.dgToken), f = mp && (mp.fichas || []).find((q) => q.id === id);
      if (!tb) return;
      let msg = "", fsel = tb.st.fsel;
      if (f) {
        if (ev.type === "pointerup" && sobreTacho(ev)) { MZ.removeSheet(mp, id); if (fsel === id) fsel = null; msg = T("app.token_deleted"); }
        else { MZ.moveSheet(mp, id, f.x + a.dx / tb.C, f.y + a.dy / tb.C); fsel = id; }
        App.game.save();
      }
      tb.repintar({ msg, fsel });
      repaintJournalStill();
    };
    document.addEventListener("pointerup", soltarFicha);
    document.addEventListener("pointercancel", soltarFicha);
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Delete") return;
      const tb = tableroFichas();
      if (!tb || tb.st.fsel == null) return;
      if (ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) return;
      if (N.dungeon.removeSheet(tb.mapa, tb.st.fsel)) { ev.preventDefault(); App.game.save(); tb.repintar({ fsel: null, msg: T("app.token_deleted") }); repaintJournalStill(); }
    });
    // Flechas del teclado: mueven la ficha elegida un cuadrado (con Mayús, medio).
    document.addEventListener("keydown", (ev) => {
      const flecha = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (!flecha || ev.ctrlKey || ev.altKey || ev.metaKey) return;
      const tb = tableroFichas();
      if (!tb || tb.st.fsel == null) return;
      if (ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) return;
      const MZ = N.dungeon, f = (tb.mapa.fichas || []).find((q) => q.id === tb.st.fsel);
      if (!f) return;
      ev.preventDefault();
      const paso = ev.shiftKey ? 0.5 : 1;
      MZ.moveSheet(tb.mapa, f.id, f.x + flecha[0] * paso, f.y + flecha[1] * paso);
      App.game.save();
      tb.repintar({});
      repaintJournalStill();
    });
    // Atajos del teclado en los planos (mazmorra y asentamiento): Ctrl+Z deshace; Supr quita lo elegido y las flechas lo
    // mueven. Hacen lo mismo que tocar el botón que se ve: si no está (nada elegido, o el candado cerrado), no hacen nada.
    // Van después de los de las fichas: con una ficha elegida, Supr y las flechas son para ella.
    document.addEventListener("keydown", (ev) => {
      if (ev.defaultPrevented || ev.altKey || !lateralAbierto()) return;
      const c = $("#side-content");
      if (!c || !c.querySelector(".dg-canvas, .st-canvas")) return;
      if (ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) return;
      const mod = ev.ctrlKey || ev.metaKey, k = ev.key;
      let b = null;
      if (mod && !ev.shiftKey && (k === "z" || k === "Z")) b = c.querySelector('[data-dg="deshacer"], [data-st="deshacer"]');
      else if (mod) return;
      else {
        const tb = tableroFichas();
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
      if (t.matches("[data-st-space-of]")) {   // mover un punto de interés a otro espacio del plano
        const padre = App.game.list(t.dataset.list).find((x) => x.id === t.dataset.parent), n = Number(t.value);
        const es = padre && n && espaciosDeAsentamiento(t.dataset.list, padre);
        if (es && N.settlement.move(es.plano, t.dataset.stSpaceOf, n, es.pt.vivos.map((x) => x.id))) { App.st = Object.assign(App.st || {}, { highlight: n }); App.game.change(); }
        return;
      }
      if (t.matches("[data-dg-point-of]")) {   // ligar un punto de interés a otra sala del plano de su mazmorra
        const [m, e] = t.value ? t.value.split("|") : [null, null];
        if (N.dungeon.linkPoint(App.game.datos, t.dataset.dgPointOf, m, e)) App.game.change();
        return;
      }
      if (t.matches("[data-dg-note]")) {   // notas del jugador en una sala o pasillo del plano
        const mp = N.dungeon.find(App.game.datos, t.dataset.map), ne = mp && mp.elementos.find((x) => String(x.id) === t.dataset.dgNote);
        if (ne) { if (t.value.trim()) ne.nota = t.value; else delete ne.nota; App.game.change(); }
        return;
      }
      if (t.matches("[data-st-note]")) {   // notas de un punto de interés, desde el plano del asentamiento
        App.game.edit(t.dataset.list, t.dataset.stNote, { notas: t.value.trim() });
        return;
      }
      if (t.matches("[data-dg-token-color]")) (App.dg = App.dg || {}).fcolor = t.value;
      else if (t.matches("[data-dg-token-size]")) (App.dg = App.dg || {}).ftam = Number(t.value);
    });

    document.addEventListener("click", (ev) => {
      if (App.panArrastro) return;
      if (!ev.target.closest(".menu-shortcuts")) closeMenus();
      const hx = ev.target.closest("[data-hx]");
      if (hx) {
        const m = hx.closest(".dlg-map");
        if (m) pintarInfoHex(m.dataset.list, hx.dataset.hx, Number(m.dataset.width) || 2);
        return;
      }
      const mzFoto = ev.target.closest("[data-dg-open]");
      if (mzFoto) {
        const st = N.dungeon.state(App.game.datos);
        if (N.dungeon.find(App.game.datos, mzFoto.dataset.dgOpen)) { st.actual = mzFoto.dataset.dgOpen; dialogoMazmorra({ sel: null, libre: false }); ajustarMazmorra(); }
        return;
      }
      const mzFi = ev.target.closest(".dg-canvas [data-dg-token], .st-canvas [data-dg-token]");
      if (mzFi) { const tb = tableroFichas(mzFi); if (tb && !App.mzArrastro) tb.repintar({ fsel: Number(mzFi.dataset.dgToken) }); return; }
      const mzPon = App.dg && App.dg.pieza && !App.mzArrastro && ev.target.closest(".dg-canvas"), mzPonSvg = mzPon && mzPon.querySelector("svg");
      if (mzPonSvg) { colocarPiezaMz(ev, mzPonSvg); return; }
      if (App.st && App.st.pieza && ev.target.closest(".st-canvas")) { if (App.st.pieza.p.tipo !== "terreno") usarPiezaAs(ev); return; }   // (el terreno se pinta al apretar)
      const mzPu = ev.target.closest(".dg-canvas [data-dg-door]");
      if (mzPu) { if (!App.mzArrastro) dialogoMazmorra({ sel: null, psel: App.dg && App.dg.psel === mzPu.dataset.dgDoor ? null : mzPu.dataset.dgDoor }); return; }
      const mzSvg = ev.target.closest("[data-dg-el], [data-dg-exit]");
      if (mzSvg && App.mzArrastro) return;
      if (mzSvg) {
        if (mzSvg.dataset.dgExit !== undefined) {
          const mp = N.dungeon.current(App.game.datos), sid = mzSvg.dataset.dgExit;
          if (mp && /^g\d+$/.test(sid)) { if (!App.busy) revealGroup(mp, Number(sid.slice(1)), null); }
          else if (mp && N.dungeon.chooseOrigin(mp, Number(sid))) { App.game.save(); dialogoMazmorra({ msg: T("app.the_next_roll_will_start_from_that") }); }
        }
        else {
          // En el dibujo (con el candado cerrado), tocar algo ya visto también dice que estás ahí; en la lista, solo lo elige.
          const MZ = N.dungeon, mp = MZ.current(App.game.datos), id = Number(mzSvg.dataset.dgEl), el = mp && mp.elementos.find((e) => e.id === id);
          let msg = "";
          if (el && mzSvg.closest(".dg-canvas") && !(App.dg && App.dg.libre) && MZ.here(App.game.datos, mp) !== id && MZ.setHere(App.game.datos, mp, id)) { App.game.save(); msg = T("app.you_are_in", { label: el.etiqueta }); }
          dialogoMazmorra(msg ? { sel: id, psel: null, msg } : { sel: id, psel: null });
        }
        return;
      }
      const nodoCx = ev.target.closest("[data-cn-node]");
      if (nodoCx) { connectionsDialog({ centro: leerRef(nodoCx.dataset.cnNode), resultado: null }); return; }
      const et = ev.target.closest("[data-see-tag]");
      if (et) { ev.preventDefault(); dialogoEditar(et.dataset.seeTag, et.dataset.id); return; }
      const esp = ev.target.closest && ev.target.closest(".st-taken[data-st-space]");
      if (esp && App.st) {   // un punto de interés en el plano: abre su ficha
        const pl = N.settlement.ofPlace(App.game.datos, App.st.id), pid = pl && pl.espacios && pl.espacios[esp.dataset.stSpace];
        const pel = pid && App.game.list(App.st.lista).find((x) => x.id === pid);
        if (pel) { ev.preventDefault(); clicPuntoDeInteres(App.st.lista, pel, pl); return; }
      }
      const ab = ev.target.closest("[data-open-table]");
      if (ab) { ev.preventDefault(); closeMenus(); dialogoTablas(ab.dataset.openTable); return; }
      const vp = ev.target.closest("[data-see-proc]");
      if (vp) { ev.preventDefault(); toggleProcRolls(vp); return; }
      const vd = ev.target.closest("[data-go-journal]");
      if (vd) { ev.preventDefault(); goToJournal(vd.dataset.goJournal, vd.dataset.scene); return; }
      const ins = ev.target.closest("tr[data-insert]");
      if (ins && !ev.target.closest("a, button")) { insertarEnEntrada(ins.dataset.insert); return; }
      const b = ev.target.closest("button, [data-edit]");
      if (!b) return;
      const d = b.dataset;
      if (d.stPanel !== undefined) {
        ev.preventDefault();
        const P = (App.st = App.st || {}).paneles = (App.st.paneles || {});
        P[d.stPanel] = !P[d.stPanel];
        b.setAttribute("aria-pressed", P[d.stPanel] ? "true" : "false");
        const caja = document.querySelector('[data-st-box="' + d.stPanel + '"]');
        if (caja) caja.hidden = !P[d.stPanel];
        return;
      }
      if (d.int !== undefined) {   // plano interior de un punto de interés (botones de su ficha)
        ev.preventDefault();
        const el = App.game.list(d.list).find((x) => x.id === d.id);
        if (!el || App.busy) return;
        if (d.int === "otro" && !confirm(T("app.roll_another_interior_for_the_current", { visibleName: visibleName(d.list, el) }))) return;
        if (d.int === "abrir") { abrirInterior(d.list, el); return; }
        (async () => { if (!puedeDejarLateral()) return; if (await generarInterior(d.list, el)) abrirInterior(d.list, el); })();
        return;
      }
      if (d.st !== undefined) {
        ev.preventDefault();
        if (d.st === "zoom") {
          if (!App.st) return;
          if (d.step === "ajustar") { ajustarAsentamiento(); return; }
          const z = App.st.zoom || 1;
          dialogoAsentamiento(App.st.lista, App.st.id, { zoom: Math.min(3, Math.max(0.2, d.step === "mas" ? z * 1.25 : z / 1.25)) });
          return;
        }
        if (d.st === "ficha-nueva") {
          const pl = App.st && N.settlement.ofPlace(App.game.datos, App.st.id);
          if (!pl) return;
          const pz = pl.plaza || [Math.floor(pl.lado / 2), Math.floor(pl.lado / 2)];
          const fi = N.dungeon.addSheet(pl, (App.dg && App.dg.fcolor) || "rojo", (App.dg && App.dg.ftam) || 2, { x: pz[0], y: pz[1] });
          App.game.save();
          dialogoAsentamiento(App.st.lista, App.st.id, { fsel: fi.id, msg: T("app.token_added_in_the_square_drag_it") });
          return;
        }
        // Piezas puestas a mano (panel «Piezas»).
        const asPl = App.st && N.settlement.ofPlace(App.game.datos, App.st.id), AS = N.settlement, asRe = (op) => dialogoAsentamiento(App.st.lista, App.st.id, op);
        if (d.st === "pieza") {
          const pz = (piezasAsentamiento()[Number(d.g)] || [])[1][Number(d.i)];
          asRe({ pieza: pz && !(App.st.pieza && App.st.pieza.nombre === pz.nombre) ? pz : null });
          return;
        }
        if (d.st === "pieza-no") { asRe({ pieza: null }); return; }
        if (d.st === "olisto") { asRe({ osel: null }); return; }
        if (d.st === "deshacer") {
          const pila = App.asHist && App.asHist[App.st.id];
          if (asPl && pila && pila.length) { AS.returnTo(asPl, pila.pop()); App.game.save(); asRe({ osel: null, msg: T("app.the_last_change_was_undone") }); }
          return;
        }
        if (d.st === "omover" || d.st === "otamano" || d.st === "oquitar") {
          const ref = App.st.osel;
          if (!asPl || !AS.object(asPl, ref)) return;
          pasoAsentamiento(asPl);
          const ok = d.st === "omover" ? AS.moveObject(asPl, ref, Number(d.dx), Number(d.dy)) : d.st === "otamano" ? AS.resizeObject(asPl, ref, d.axis, Number(d.change)) : AS.removeObject(asPl, ref);
          if (!ok) { App.asHist[App.st.id].pop(); asRe({ msg: d.st === "omover" ? T("app.it_cant_go_off_the_plan") : T("app.not_possible_it_cant_be_smaller_than") }); return; }
          App.game.save();
          asRe(d.st === "oquitar" ? { osel: null, msg: T("app.removed_it_can_be_undone_from_pieces") } : {});
          return;
        }
        const el = App.game.list(d.list).find((x) => x.id === d.id);
        if (!el) return;
        if (d.st === "otro" && !confirm(T("app.roll_another_plan_for_the_current_one", { visibleName: visibleName(d.list, el) }))) return;
        if (d.st === "generar" || d.st === "otro") generarPlanoAsentamiento(d.list, el);
        dialogoAsentamiento(d.list, d.id, d.st === "otro" ? { highlight: 0 } : { zoom: null, highlight: Number(d.space) || 0 });
        return;
      }
      if (d.dgPanel !== undefined) {
        ev.preventDefault();
        const P = App.dg.paneles = App.dg.paneles || {};
        P[d.dgPanel] = !P[d.dgPanel];
        b.setAttribute("aria-pressed", P[d.dgPanel] ? "true" : "false");
        const caja = document.querySelector('[data-dg-box="' + d.dgPanel + '"]');
        if (caja) caja.hidden = !P[d.dgPanel];
        return;
      }
      if (d.dg !== undefined) {
        ev.preventDefault();
        const MZ = N.dungeon, datos = App.game.datos, mp = MZ.current(datos);
        if (d.dg === "abrir") { dialogoMazmorra({ libre: false }); ajustarMazmorra(); }
        else if (d.dg === "plano") { const st = MZ.state(datos); if (MZ.find(datos, d.id)) { st.actual = d.id; dialogoMazmorra({ sel: null, libre: false }); ajustarMazmorra(); } }
        else if (d.dg === "ver-punto") {   // desde la ficha de un punto de interés: el plano con su sala elegida
          const p = MZ.pointOf(datos, d.id);
          if (p) { MZ.state(datos).actual = p.mapa.id; App.game.save(); dialogoMazmorra({ sel: p.el.id, libre: false }); }
        }
        else if (d.dg === "ficha") {
          const el = App.game.list(d.list).find((x) => x.id === d.id);
          if (el) { const m = MZ.ofPlace(datos, el, true); const st = MZ.state(datos); st.actual = m.id; st.visto = el.id; App.game.save(); dialogoMazmorra({ sel: null, libre: false }); ajustarMazmorra(); }
        }
        else if (d.dg === "nivel") {
          const dest = mp && MZ.levels(datos, mp).find((x) => (x.nivel || 0) === (mp.nivel || 0) + Number(d.dir));
          // Cambiar de nivel no toca el zoom: se marca el nivel como ya ajustado para que no se reajuste solo.
          if (dest) { MZ.state(datos).actual = dest.id; App.game.save(); dialogoMazmorra({ sel: null, ajusteMapa: dest.id, ajusteCant: MZ.view(datos, dest).elementos.length }); }
        }
        else if (d.dg === "deshacer") { const ok = mp && MZ.undo(mp); App.game.save(); dialogoMazmorra({ sel: null, msg: ok ? T("app.the_last_placement_was_undone") : T("app.there_is_nothing_to_undo") }); repaintJournalStill(); }
        else if (d.dg === "puerta-mover" || d.dg === "puerta-secreta" || d.dg === "puerta-quitar") {
          const [px, py, pd] = String(d.pos).split(",").map(Number);
          if (d.dg === "puerta-mover") {
            const q = mp && MZ.moveDoor(mp, px, py, pd, Number(d.dx), Number(d.dy));
            if (q) App.game.save();
            dialogoMazmorra(q ? { psel: q.x + "," + q.y + "," + q.d } : { msg: T("app.the_door_has_to_stay_on_the") });
          } else if (d.dg === "puerta-secreta") { if (mp && MZ.secretDoor(mp, px, py, pd, !!d.yes)) App.game.save(); dialogoMazmorra({}); }
          else { if (mp && MZ.removeDoor(mp, px, py, pd, !!d.open)) App.game.save(); dialogoMazmorra({ psel: null, msg: d.open ? T("app.an_open_passage_was_left_without_a") : T("app.door_removed_it_can_be_undone") }); }
          repaintJournalStill();
        }
        else if (d.dg === "borrar") { if (mp && MZ.remove(mp, Number(d.id))) App.game.save(); dialogoMazmorra({ sel: null, msg: T("app.removed_from_the_map_it_can_be") }); repaintJournalStill(); }
        else if (d.dg === "mover") { if (mp && MZ.move(mp, Number(d.id), Number(d.dx), Number(d.dy))) App.game.save(); dialogoMazmorra({}); repaintJournalStill(); }
        else if (d.dg === "girar") { if (mp && MZ.rotate(mp, Number(d.id))) App.game.save(); dialogoMazmorra({}); repaintJournalStill(); }
        else if (d.dg === "tamano") {
          const ok = mp && MZ.resize(mp, Number(d.id), d.axis, Number(d.change));
          if (ok) App.game.save();
          dialogoMazmorra({ msg: ok ? "" : T("app.it_cant_be_made_any_smaller") });
          repaintJournalStill();
        }
        else if (d.dg === "pieza") {
          const pz = ((piezasMazmorra(mp && N.interior && N.interior.is(datos, mp))[Number(d.g)] || [])[1] || [])[Number(d.i)];
          dialogoMazmorra({ pieza: pz && !(App.dg.pieza && App.dg.pieza.nombre === pz.nombre) ? pz : null });
        }
        else if (d.dg === "pieza-no") dialogoMazmorra({ pieza: null });
        else if (d.dg === "ficha-nueva") { if (mp) { const fi = MZ.addSheet(mp, App.dg.fcolor || "rojo", App.dg.ftam || 2); App.game.save(); dialogoMazmorra({ fsel: fi.id, msg: T("app.token_added_drag_it_wherever_you_like") }); repaintJournalStill(); } }
        else if (d.dg === "nuevo") { MZ.createNew(datos, ""); App.game.save(); dialogoMazmorra({ sel: null, msg: T("app.new_empty_map_the_next_room_or") }); }
        else if (d.dg === "zoom" && d.step === "uno") {
          // 100 % y centrado en «Estás acá» (si este nivel no lo tiene, en el medio del plano).
          dialogoMazmorra({ zoom: 1, zoomManual: true });
          const n = $(".dg-canvas"), sv = n && n.querySelector("svg");
          const obj = n && (n.querySelector(".dg-here") || sv);
          if (obj) { const r = obj.getBoundingClientRect(), rn = n.getBoundingClientRect(); n.scrollLeft = n.scrollLeft + (r.left + r.width / 2 - rn.left) - n.clientWidth / 2; n.scrollTop = n.scrollTop + (r.top + r.height / 2 - rn.top) - n.clientHeight / 2; }
        }
        else if (d.dg === "zoom" && d.step === "ajustar") { App.dg.zoomManual = false; ajustarMazmorra(); }
        else if (d.dg === "candado") dialogoMazmorra({ libre: !App.dg.libre });
        else if (d.dg === "generar") { if (mp) generarMazmorra(mp); }
        else if (d.dg === "ver") { const gen = mp && MZ.generatedOne(datos, mp); if (gen) { gen.ver = !gen.ver; App.game.save(); dialogoMazmorra({ sel: null, msg: gen.ver ? T("app.the_whole_dungeon_is_shown_what_you") : T("app.what_you_havent_explored_is_hidden") }); repaintJournalStill(); } }
        else if (d.dg === "zoom") { const z = (App.dg && App.dg.zoom) || 1; dialogoMazmorra({ zoomManual: true, zoom: Math.min(3, Math.max(0.3, d.step === "mas" ? z * 1.25 : z / 1.25)) }); }
        return;
      }
      if (d.cn !== undefined) {
        ev.preventDefault();
        if (d.cn === "emparejar") dialogoRevisarEmparejados();
        else if (d.cn === "abrir") connectionsDialog(d.list ? { centro: { lista: d.list, id: d.id }, resultado: null } : { resultado: null });
        else if (d.cn === "centrar") connectionsDialog({ centro: { lista: d.list, id: d.id }, resultado: null });
        else if (d.cn === "ficha") { if (App.cx && App.cx.centro) dialogoEditar(App.cx.centro.lista, App.cx.centro.id); }
        else if (d.cn === "borrar") { CX.remove(App.game, d.id); connectionsDialog({ resultado: null, msg: T("app.connection_removed") }); }
        else if (d.cn === "elegir") { elegirPorConexion(); connectionsDialog(); }
        return;
      }
      if (d.sideBack !== undefined) atrasLateral();
      else if (d.sideClose !== undefined) cerrarLateral();
      else if (d.addList !== undefined) { ev.preventDefault(); dialogoAgregar(d.addList); } // dentro de un <summary>: que no pliegue
      else if (d.crossedList !== undefined) { // dentro de un <summary>: que no pliegue
        ev.preventDefault();
        const o = Object.assign({}, App.prefs.ocultarTachados);
        if (o[d.crossedList]) delete o[d.crossedList]; else o[d.crossedList] = true;
        App.prefs.ocultarTachados = o;
        savePreferences();
        renderPanel();
      }
      else if (d.expand !== undefined) { ev.preventDefault(); expandSection(d.expand); } // dentro de un <summary>: que no pliegue
      else if (d.ctxOpen !== undefined) contextDialog({ sel: d.ctxOpen, borrando: null });
      else if (d.ctxNew !== undefined) { const n = App.game.addContext({ titulo: "", texto: "" }); contextDialog({ sel: n.id, borrando: null, enfocar: true }); }
      else if (d.ctxMove !== undefined) { App.game.moveContext(d.ctxMove, Number(d.delta)); contextDialog(); }
      else if (d.ctxDelete !== undefined) contextDialog({ borrando: d.ctxDelete });
      else if (d.ctxDeleteNo !== undefined) contextDialog({ borrando: null });
      else if (d.ctxDeleteOk !== undefined) { App.game.deleteContext(d.ctxDeleteOk); contextDialog({ sel: null, borrando: null }); }
      else if (d.ctxMark !== undefined) {
        const n = App.game.contextNotes().find((x) => x.id === d.ctxMark);
        const r = n ? N.interpreter.suggestMarks(n.texto, App.content, App.game) : null;
        if (r) {
          const antes = n.texto;
          App.game.editContext(n.id, { texto: r.texto });
          for (const m of r.marcas) App.game.mention(m.lista, m.nombre);
          // Si el registro tiene esa misma nota, también queda con los símbolos.
          const ent = App.game.datos.diario.slice().reverse().find((x) => x.tipo === "contexto" && x.notaId === n.id && x.texto === antes);
          if (ent) { ent.texto = r.texto; App.game.change(); renderJournal(); }
        }
        contextDialog({ msg: T("app.symbols_added_2") });
      }
      else if (d.ctxMarkNo !== undefined) { const n = App.game.contextNotes().find((x) => x.id === d.ctxMarkNo); App.ctx.ignoradas = Object.assign({}, App.ctx.ignoradas, { [d.ctxMarkNo]: n ? n.texto : "" }); contextDialog(); }
      else if (d.ctxNote !== undefined) { App.game.add(d.ctxNote, { nombre: d.name }); contextDialog(); }
      else if (d.ctxSkip !== undefined) { if (App.pedirCtx) App.pedirCtx.end(null); closeDialog(); }
      else if (d.confirm !== undefined) confirmIt();
      else if (d.cancel !== undefined) { App.interp = null; renderInterpretation(); entrada.focus(); }
      else if (d.usePrevious !== undefined) useEarlier();
      else if (d.cancelQuestion !== undefined) cancelQuestion();
      else if (d.otherTable !== undefined) renderQuestion(true);
      else if (d.backToOptions !== undefined) renderQuestion(false);
      else if (d.answer !== undefined) answer(d.answer);
      else if (d.answerFree !== undefined) answer(($("#free-answer").value || "").trim(), true);
      else if (b.id === "send-note") send(true);
      else if (d.pin !== undefined) togglePinned(Number(d.pin));
      else if (d.move !== undefined) { App.moviendo = App.moviendo === Number(d.move) ? null : Number(d.move); renderShortcuts(); }
      else if (d.shortcutsView !== undefined) changeShortcutsView(d.shortcutsView);
      else if (d.withdraw !== undefined) {
        const e = App.game.journalEntry(d.withdraw);
        if (e && e.interp && !App.busy) runInterp(U.clone(e.interp), { reemplaza: e.id, forzar: true });
      }
      else if (d.learn !== undefined) changeLearning(d.learn, d.value === "1");
      else if (d.editNote !== undefined) openNoteEditor(d.editNote, "editar");
      else if (d.noteAbout !== undefined) openNoteEditor(d.noteAbout, "agregar");
      else if (d.interpret !== undefined) openNoteEditor(d.interpret, "interpretar");
      else if (d.ai !== undefined) aiAction(d.ai, d.id);
      else if (d.deleteMeaning !== undefined) {
        if (confirm(T("app.delete_this_interpretation_the_roll"))) { App.game.deleteMeaning(d.deleteMeaning); repaintJournalStill(); }
      }
      else if (d.reopenScene !== undefined) { App.game.reopenScene(Number(d.reopenScene)); renderJournal(); }
      else if (d.entryButton !== undefined) {
        const e = App.game.journalEntry(d.entryButton);
        const g = e && e.botones ? e.botones[Number(d.g)] : null;
        const bt = g && g.botones ? g.botones[Number(d.b)] : null;
        if (bt) {
          // Con el nombre de hoy de cada elemento nombrado (por si se renombró después de dejar el botón).
          const parametros = Object.assign({}, bt.parametros);
          for (const [k, r] of Object.entries(bt.refs || {})) {
            const el = App.game.list(r.lista).find((x) => x.id === r.id);
            if (el) parametros[k] = App.game.uniqueName(r.lista, el);
          }
          // Lo escrito en el cuadro del grupo (`con_texto`), si hay: va arriba del resultado, como lo que hace el jugador.
          const clave = d.entryButton + ":" + d.g;
          const campo = g.con_texto ? b.closest(".result-buttons").querySelector("[data-text-buttons]") : null;
          const textoJugador = ((campo ? campo.value : (App.textosBotones || {})[clave]) || "").trim();
          if (App.textosBotones) delete App.textosBotones[clave];
          launchAction(Object.assign({}, bt, { parametros, texto_jugador: textoJugador || undefined }));
        }
      }
      else if (d.hints !== undefined) toggleHints(d.hints);
      else if (d.fold !== undefined) toggleCollapsed(d.fold, Number(d.g));
      else if (d.hintsCopy !== undefined) {
        copyText(hintsText(d.hintsCopy), (ok) => { b.textContent = ok ? T("app.copied") : T("app.could_not_copy"); setTimeout(() => { b.textContent = T("app.copy_as_text"); }, 1800); });
      }
      else if (d.hintsMore !== undefined) hintsRollMore(Number(d.hintsMore), d.entry);
      else if (d.cancelNote !== undefined) openNoteEditor(null);
      else if (d.roll !== undefined) rollPending(d.roll, false);
      else if (d.drop !== undefined) releaseHeld(d.drop);
      else if (d.reroll !== undefined) {
        // Otra tirada en la misma tabla, debajo; la anterior queda en el diario.
        // Pedido del jugador (2026-12-16): si la tirada dibujó en el plano de una mazmorra (una sala, un pasillo…), no se tira
        // otra desde lo nuevo (era abrir la puerta siguiente): se saca lo que dibujó y se vuelve a tirar desde el mismo lugar;
        // la anterior queda tachada, como al corregir la etiqueta.
        const e = App.game.journalEntry(d.reroll);
        if (e && e.interp && !App.busy) {
          const it = U.clone(e.interp);
          it.contexto = null; // la nota previa ya está en el diario: no repetirla
          const enPlano = !!(e.mazmorra && N.dungeon && N.dungeon.undoable(App.game.datos, e.mazmorra));
          // Lo escrito en los carteles de texto vuelve precargado, y lo que la tirada marcó para mantener se mantiene.
          runInterp(it, { forzar: true, libres: e.libres || null, conservados: e.conservados || null, reemplaza: enPlano ? e.id : undefined });
        }
      }
      else if (d.discardSuggestion !== undefined) discardSuggestion(b.closest("form"));
      else if (d.moveSug !== undefined) acceptSuggestion(b.closest("form"), b);
      else if (d.searchMenu !== undefined) toggleMenuSearch();
      else if (d.rollTableMenu !== undefined) {
        const t = App.content.tablas[d.rollTableMenu];
        if (t && !App.busy) {
          if (App.buscaMenu) { App.buscaMenu.abierto = false; App.buscaMenu.q = ""; renderShortcuts(); }
          runSteps(t.id, { texto: "" }, { texto: "$" + t.nombre, interpretacion: T("app.table_3", { name: t.nombre }) });
        }
      }
      else if (d.shortcut !== undefined) {
        closeMenus();
        if (App.buscaMenu && App.buscaMenu.abierto) { App.buscaMenu.abierto = false; App.buscaMenu.q = ""; renderShortcuts(); }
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
      else if (d.edit !== undefined) dialogoEditar(d.edit, d.id);
      else if (d.delete !== undefined) { if (confirm(askDeleteJournal(d.delete))) { App.game.deleteFromJournal(d.delete); renderJournal(); } }
      else if (d.noScene !== undefined) {
        if (d.noScene === "contexto") openDialog("<h2>" + T("app.new_context_note") + '</h2><form class="no-scene-ctx"><label>' + T("app.title_of_the_context_note") + '<input name="titulo" required autocomplete="off"></label><blockquote>' + esc(App.sinEscena) + '</blockquote><div class="row"><button class="primary">' + T("app.create") + '</button> <button type="button" data-close-dialog>' + T("app.cancel") + "</button></div></form>", (c) => c.querySelector("input").focus());
        else resolveNoScene(d.noScene);
      }
      else if (d.closeDialog !== undefined) closeDialog();
      else if (d.welcome !== undefined) askExample(N.help.welcome.preguntas[Number(d.welcome)]);
      else if (d.action === "partidas") dialogoPartidas();
      else if (d.action === "paquetes") dialogoPaquetes();
      else if (d.action === "opciones") dialogoOpciones();
      else if (d.action === "tablas") dialogoTablas();
      else if (d.action === "ayuda") dialogoAyuda();
      else if (d.action === "guias") N.help.dialog();
      else if (d.action === "exportar") {
        const n = App.game.datos.nombre.replace(/[^\p{L}\p{N}_-]+/gu, "-");
        descargar("the-adventure-table-" + n + "-" + new Date().toISOString().slice(0, 10) + ".json", App.game.exportGame());
      }
      else if (d.action === "exportar-aprendizaje") descargar("the-adventure-table-correcciones-" + (N.language.partida === "es" ? "" : N.language.partida + "-") + new Date().toISOString().slice(0, 10) + ".json", N.learning.exportGame());
      else if (d.action === "olvidar-todo") { if (confirm(T("app.forget_all_the_learned_corrections"))) { N.learning.deleteAll(); dialogoOpciones(); } }
      else if (d.forget) { N.learning.remove(d.forget); dialogoOpciones(); }
      else if (d.action === "importar-partida") elegirArchivo((t) => importarPartida(t));
      else if (d.action === "importar-paquete") elegirArchivo((t) => {
        const p = N.packs.importPack(t);
        if (!App.game.datos.paquetes.includes(p.id)) App.game.datos.paquetes.push(p.id);
        App.game.save();
        rebuild();
        dialogoPaquetes();
      });
      else if (d.openGame) { useGame(N.Game.open(d.openGame)); closeDialog(); }
      else if (d.gameBackup) { const t = N.storage.read("narrador.respaldo." + d.gameBackup); if (t) descargar("narrador-copia-de-antes-" + d.gameBackup + ".json", t); }
      else if (d.deleteGame) {
        if (confirm(T("app.send_this_game_to_the_trash_you"))) { N.Game.remove(d.deleteGame); liberado(); }
      }
      else if (d.restoreTrash) {
        if (!N.Game.restore(d.restoreTrash)) alert(T("app.could_not_restore_there_is_already_a"));
        liberado();
      }
      else if (d.deleteTrash) {
        const p = N.Game.listTrash().find((x) => x.id === d.deleteTrash);
        if (p && confirm(T("app.delete_forever_it_cant_be_undone", { name: p.nombre }) + (p.lugar === "carpeta" ? "\n\n" + T("app.its_file_in_the_folders_trash_and") : ""))) borrarDePapelera([p.id]);
      }
      else if (d.emptyTrash !== undefined) {
        const ps = N.Game.listTrash();
        if (ps.length && confirm(T("app.empty_the_trash_will_be_deleted", { x: (ps.length === 1 ? T("app.1_game") : T("app.games_2", { nPs: ps.length })) }))) borrarDePapelera(ps.map((p) => p.id));
      }
      else if (d.gameCopies) dialogoCopiasAuto(d.gameCopies);
      else if (d.autoCopies) ponerCopiasAuto(d.autoCopies, d.yes === "si");
      else if (d.restoreCopy) restaurarCopiaAuto(d.file, d.date);
      else if (d.downloadCopy) descargarCopiaAuto(d.downloadCopy);
      else if (d.backToGames !== undefined) dialogoPartidas();
      else if (d.moveGame) moverPartida(d.moveGame, d.to);
      else if (d.chooseFolder !== undefined) elegirCarpeta();
      else if (d.folderPermission !== undefined) darPermisoCarpeta();
      else if (d.retrySaving !== undefined) N.storage.retry();
      else if (d.forgetFolder !== undefined) N.storage.forgetFolder().then(() => dialogoPartidas(), (e) => alert(e.message));
      else if (d.deleteBackup !== undefined) {
        if (confirm(T("app.delete_the_copy_from_before_the_change"))) { N.storage.drop("narrador.respaldo." + d.deleteBackup); liberado(); }
      }
      else if (d.deleteLearning !== undefined) {
        if (confirm(T("app.delete_what_was_learned_from_your"))) { N.storage.drop(d.deleteLearning); liberado(); }
      }
      else if (d.seeSpace !== undefined) { dialogoPartidas(); const e = $("#space-used"); if (e) { e.open = true; e.scrollIntoView({ block: "start" }); } }
      else if (d.editPack) abrirEditorPaquete(d.editPack);
      else if (d.exportPack) descargar(d.exportPack + ".js", N.packs.exportGame(d.exportPack), "text/javascript");
      else if (d.restorePack) {
        if (confirm(T("app.discard_your_version_of_and_go_back", { restorePack: d.restorePack }))) {
          N.packs.restore(d.restorePack);
          rebuild();
          dialogoPaquetes();
        }
      }
      else if (d.up || d.down) {
        const l = App.game.datos.paquetes, id = d.up || d.down, i = l.indexOf(id), j = d.up ? i + 1 : i - 1; // la lista guardada va al revés de lo que se ve
        if (i >= 0 && j >= 0 && j < l.length) { [l[i], l[j]] = [l[j], l[i]]; App.game.save(); rebuild(); dialogoPaquetes(); }
      }
      else if (d.deletePack) {
        if (confirm(T("app.remove_the_pack_from_this_browser", { deletePack: d.deletePack }))) {
          const reemplazaba = (N.packs.available.get(d.deletePack) || { datos: {} }).datos.reemplaza;
          N.packs.deleteImported(d.deletePack);
          // Que la partida no quede apuntando a un paquete que ya no está: vuelve al que la copia reemplazaba.
          const l = App.game.datos.paquetes, i = l.indexOf(d.deletePack);
          if (i >= 0) {
            if (reemplazaba && N.packs.available.has(reemplazaba) && !l.includes(reemplazaba)) l[i] = reemplazaba; else l.splice(i, 1);
            App.game.save();
          }
          rebuild();
          dialogoPaquetes();
        }
      }
      else if (d.reset !== undefined) { App.game.datos.opciones = {}; App.game.save(); dialogoOpciones(); }
      else if (d.rollTable) { closeDialog(); runSteps(d.rollTable, { texto: "" }, { texto: "", interpretacion: T("app.table_roll") }); }
      else if (d.map !== undefined) {
        if (d.mapHead) ev.preventDefault();   // en el título de la sección: que no la pliegue
        const cfgM = configMapa(d.map);
        if (cfgM.ultimoLote) delete cfgM.ultimoLote.confirmando;   // una confirmación que quedó a medias no se arrastra
        dialogoMapa(d.map);
        N.help.event("mapa-abierto", { lista: d.map });
      }
      else if (d.generateMap !== undefined) dialogoGenerarMapa(d.generateMap);
      else if (d.complete !== undefined) {
        const m = b.closest(".dlg-map");
        if (!m || App.busy) return;
        const terr = $("#map-info select[data-map-terrain]"), lista = m.dataset.list;
        App.busy = true;
        completarCasilla(lista, d.complete, d.item, terr ? terr.value : d.terrain || null)
          .then((msg) => { App.busy = false; dialogoMapa(lista, d.complete, msg); })
          .catch((e) => { App.busy = false; alert(T("app.could_not_complete_the_hex", { message: e.message })); });
      }
      else if (d.completeAction !== undefined) {
        // «Tirar y entrar» en una casilla sin anotar: se completa la casilla y se corre la acción del paquete sobre ella.
        const m = b.closest(".dlg-map");
        if (!m || App.busy) return;
        const lista = m.dataset.list, k = m.dataset.sel, def = App.content.estado.listas[lista];
        const a = (def.mapa.al_llegar_acciones || [])[Number(d.completeAction)];
        const terr = $("#map-info select[data-map-terrain]");
        if (!a || !a.procedimiento) return;
        App.busy = true;
        completarCasilla(lista, k, null, terr ? terr.value : d.terrain || null)
          .then((msg) => {
            App.busy = false;
            const celda = celdasMapa(lista).celdas.get(k);
            if (!celda) { dialogoMapa(lista, k, msg); return; }
            App.game.mention(lista, App.game.uniqueName(lista, celda.items[0]), celda.items[0].id);
            closeDialog();
            runSteps(a.procedimiento, Object.assign({ texto: "" }, a.entrada || {}), { texto: "", interpretacion: a.texto || "" });
          })
          .catch((e) => { App.busy = false; alert(T("app.could_not_complete_the_hex", { message: e.message })); });
      }
      else if (d.zoom !== undefined) { const m = b.closest(".dlg-map"); if (m) cambiarZoom(m.dataset.list, d.zoom); }
      else if (d.mapPanel !== undefined) alternarPanelMapa(d.mapPanel);
      else if (d.goHere !== undefined) { const m = b.closest(".dlg-map"); if (m) centrarEnAqui(m.dataset.list); }
      else if (d.moveMe !== undefined) {
        const m = b.closest(".dlg-map");
        if (m && !App.busy) {
          const lista = m.dataset.list;
          App.busy = true;
          moverseA(lista, d.moveMe)
            .then((n) => { App.busy = false; dialogoMapa(lista, d.moveMe, n ? T("app.the_map_grew_new_hex_es_around", { n }) : undefined); N.help.event("ubicacion-cambiada", { lista }); })
            .catch((e) => { App.busy = false; alert(T("app.could_not_move", { message: e.message })); });
        }
      }
      else if (d.sheetAction !== undefined) {
        const def = App.content.estado.listas[d.list], el = App.game.list(d.list).find((x) => x.id === d.id);
        const a = def && (def.acciones || [])[Number(d.sheetAction)];
        const caja = b.closest(".sheet-actions-box"), nota = caja && caja.querySelector("[data-action-note]");
        if (a && el && !App.busy) { closeDialog(); lanzarAccionFicha(d.list, el, a, nota ? nota.value : ""); }
      }
      else if (d.dgAction !== undefined) {
        // Desde el plano de una mazmorra: el plano queda abierto al lado y se repinta; el resultado sale en el diario (con el plano chico).
        const mapa = N.dungeon.current(App.game.datos), l = mapa && lugarDeMazmorra(mapa);
        const a = l && (App.content.estado.listas[l.lista].acciones || [])[Number(d.dgAction)];
        if (a && !App.busy) {
          closeDialog();
          if (l.el) lanzarAccionFicha(l.lista, l.el, a);
          else launchAction(Object.assign({}, a, { parametros: Object.assign({}, a.entrada || {}, a.parametros || {}) }));
        }
      }
      else if (d.enterDg !== undefined) {
        // «Entrar en la mazmorra» (desde la casilla del mapa): la ficha de la mazmorra y, encima, su plano.
        const el = App.game.list(d.enterDg).find((x) => x.id === d.id);
        if (el) {
          dialogoEditar(d.enterDg, el.id);
          const m = N.dungeon.ofPlace(App.game.datos, el, true), st = N.dungeon.state(App.game.datos);
          st.actual = m.id; st.visto = el.id;
          // Al entrar por primera vez, el jugador queda en lo primero que se ve del plano de entrada (la entrada).
          const raiz = N.dungeon.root(App.game.datos, m);
          if (!raiz.aqui) {
            const pri = raiz.elementos.find((e) => !N.dungeon.isHidden(App.game.datos, raiz, e, true));
            if (pri) N.dungeon.setHere(App.game.datos, raiz, pri.id);
          }
          App.game.save();
          dialogoMazmorra({ sel: null, libre: false }); ajustarMazmorra();
        }
      }
      else if (d.mapAction !== undefined) {
        // Una acción al llegar (ej. «Entrar en la casilla»): el mapa queda abierto al lado; el resultado sale en el diario.
        const m = b.closest(".dlg-map"), def = m && App.content.estado.listas[m.dataset.list];
        const a = def && (def.mapa.al_llegar_acciones || [])[Number(d.mapAction)];
        if (a && (a.procedimiento || a.intencion) && !App.busy) {
          // Lo que hay en la casilla elegida pasa a ser el último mencionado (puede no ser donde estás, ej. «Entrar en la casilla»).
          const celda = celdasMapa(m.dataset.list).celdas.get(m.dataset.sel);
          // Con `intencion` (ej. «Buscar lugar») corre como el botón de la ficha: la casilla es el lugar y se eligen los parámetros que falten.
          if (!a.procedimiento && celda) { closeDialog(); lanzarAccionFicha(m.dataset.list, celda.items[0], a); return; }
          if (celda) App.game.mention(m.dataset.list, App.game.uniqueName(m.dataset.list, celda.items[0]), celda.items[0].id);
          const mzCasilla = celda ? nombreMazmorraEn(m.dataset.list, celda.items[0]) : "";   // para «Cambiar mazmorra»
          closeDialog();
          if (!a.procedimiento) return;
          runSteps(a.procedimiento, Object.assign({ texto: "" }, mzCasilla ? { mazmorra: mzCasilla } : {}, a.entrada || {}), { texto: "", interpretacion: a.texto || "" });
        }
      }
      else if (d.undoBatch !== undefined || d.undoNo !== undefined) {
        // Primer clic: pide confirmación en el mismo diálogo; «Cancelar» la quita.
        const m = b.closest(".dlg-map"), cfg = m && configMapa(m.dataset.list);
        if (cfg && cfg.ultimoLote) { cfg.ultimoLote.confirmando = d.undoBatch !== undefined; dialogoMapa(m.dataset.list, m.dataset.sel); }
      }
      else if (d.undoOk !== undefined) {
        const m = b.closest(".dlg-map");
        if (m) {
          const lista = m.dataset.list, cfg = configMapa(lista), l = cfg.ultimoLote;
          const n = App.game.removeBatch(lista, d.undoOk);
          if (N.dungeon) N.dungeon.removeGenerated(App.game.datos, d.undoOk, (id) => App.game.list(lista).some((x) => x.id === id));
          // Se vuelve al tamaño de mapa y a la configuración de generación que había antes (o a ninguno). La ubicación (📍)
          // vuelve a la de por defecto solo si su casilla era de lo deshecho.
          if (l && l.tamAntes) cfg.tam = l.tamAntes; else delete cfg.tam;
          if (l && l.generacionAntes) cfg.generacion = l.generacionAntes; else delete cfg.generacion;
          delete cfg.ultimoLote;
          if (!cfg.aqui || !celdasMapa(lista).celdas.has(cfg.aqui)) { delete cfg.aqui; delete cfg.aquiId; }
          App.game.change();
          dialogoMapa(lista, null, n ? T("app.hex_es_and_the_generated_map_were", { n }) : T("app.the_generated_map_was_removed"));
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
          dialogoEditar(f.dataset.list, f.dataset.id);
        }
      }
      else if (d.removeLog !== undefined) {
        const f = $("#log-form");
        if (f) { App.game.removeLog(f.dataset.list, f.dataset.id, d.removeLog); dialogoEditar(f.dataset.list, f.dataset.id); }
      }
      else if (d.removeItem !== undefined) {
        const f = $("#edit-form");
        // Al borrarlo, la ficha vuelve sola a la anterior (o se cierra): ver refrescarLateral.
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
        dialogoPaquetes();
      } else if (t.dataset.dgMap !== undefined) {
        N.dungeon.state(App.game.datos).actual = t.value;
        App.game.save();
        dialogoMazmorra({ sel: null });
      } else if (t.dataset.cnCenter !== undefined) {
        connectionsDialog({ centro: leerRef(t.value), resultado: null });
      } else if (t.dataset.cnMode !== undefined) {
        connectionsDialog({ modo: t.value });
      } else if (t.dataset.cnDepth !== undefined) {
        connectionsDialog({ depth: Number(t.value) === 2 ? 2 : 1 });
      } else if (t.dataset.cnFilterList !== undefined) {
        connectionsDialog({ filtroLista: t.value, resultado: null });
      } else if (t.dataset.cnFilterType !== undefined) {
        connectionsDialog({ filtroTipo: t.value, resultado: null });
      } else if (t.dataset.cnStrength !== undefined) {
        cambiarConexion(t.dataset.to, t.dataset.b, { fuerza: Number(t.value) });
        connectionsDialog({ resultado: null });
      } else if (t.dataset.cnType !== undefined) {
        cambiarConexion(t.dataset.to, t.dataset.b, { tipo: t.value });
        connectionsDialog({ resultado: null });
      } else if (t.dataset.seeTable !== undefined) {
        dialogoTablas(t.value);
      } else if (t.dataset.mapCfg) {
        const m = t.closest(".dlg-map");
        if (m) { configMapa(m.dataset.list)[t.dataset.mapCfg] = t.type === "checkbox" ? t.checked : t.value; App.game.change(); dialogoMapa(m.dataset.list, m.dataset.sel); }
      } else if (t.dataset.mapSeen) {
        // Descubrir al recorrer: cambiar a mano qué se sabe de una casilla.
        const m = t.closest(".dlg-map");
        if (m) {
          const cfg = configMapa(m.dataset.list);
          cfg.conocidas = cfg.conocidas || {};
          if (t.value) cfg.conocidas[t.dataset.mapSeen] = t.value; else delete cfg.conocidas[t.dataset.mapSeen];
          App.game.change();
          dialogoMapa(m.dataset.list, m.dataset.sel);
        }
      } else if (t.dataset.mapKnown) {
        // Cambiar qué se sabe de una casilla desde el mapa.
        const m = t.closest(".dlg-map");
        const def = m && App.content.estado.listas[m.dataset.list];
        const el = def && App.game.list(m.dataset.list).find((x) => x.id === t.dataset.mapKnown);
        if (el) {
          App.game.edit(m.dataset.list, el.id, { campos: Object.assign({}, el.campos, { [def.mapa.color_por]: t.value }) });
          dialogoMapa(m.dataset.list, m.dataset.sel);
        }
      } else if (t.dataset.relList) {
        // Relación cambiada desde el panel (ej. la de un PNJ con el único PJ): ofrece lo mismo en la otra ficha.
        const lista = t.dataset.relList, el = App.game.list(lista).find((x) => x.id === t.dataset.id);
        const cd = el && ((App.content.estado.listas[lista] || {}).campos || {})[t.dataset.field];
        if (el && cd) {
          const antes = Object.assign({}, el.campos || {});
          const rel = Object.assign({}, U.isObject(antes[t.dataset.field]) ? antes[t.dataset.field] : {});
          if (t.value === String(cd.defecto || "")) delete rel[t.dataset.with]; else rel[t.dataset.with] = t.value;
          const campos = Object.assign({}, el.campos, { [t.dataset.field]: rel });
          App.game.edit(lista, el.id, { nombre: el.nombre, campos });
          const recip = reciprocosPosibles(lista, el.id, antes, campos);
          if (recip.length) dialogoReciprocos(lista, el.id, recip);
        }
      } else if (t.dataset.listField) {
        // Campo editado desde el panel (ej. el tipo de un lugar).
        const el = App.game.list(t.dataset.listField).find((x) => x.id === t.dataset.id);
        if (el) {
          const sinc = seguirTerreno(t.dataset.listField, el, el.campos || {}, Object.assign({}, el.campos, { [t.dataset.field]: t.value }), el.nombre);
          App.game.edit(t.dataset.listField, el.id, { nombre: sinc.nombre, campos: sinc.campos });
        }
      }
    });

    // Ctrl+Enter guarda la nota que se está escribiendo en el diario; Escape la cancela.
    document.addEventListener("keydown", (ev) => {
      const f = ev.target && ev.target.closest && ev.target.closest(".journal-note-form");
      if (!f) return;
      if (ev.key === "Escape") { ev.preventDefault(); openNoteEditor(null); }
      else if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); saveJournalNote(f); }
    });

    document.addEventListener("submit", (ev) => {
      const f = ev.target;
      if (f.closest("#side-content")) delete f.dataset.dirty;   // lo que se envía ya no está «sin guardar»
      if (f.classList.contains("journal-note-form")) { ev.preventDefault(); saveJournalNote(f); return; }
      if (f.classList.contains("add")) {
        ev.preventDefault();
        const nombre = f.nombre.value.trim();
        const enLateral = !!f.closest("#side"); // el formulario del panel y el de su sección abierta al lado (⤢) son el mismo
        let nuevoEl = null;
        if (nombre) {
          const antes = App.game.last(f.dataset.list);
          nuevoEl = App.game.add(f.dataset.list, { nombre, notas: f.notas ? f.notas.value : "", campos: readFields(f, f.dataset.list) });
          linkIfInDungeon(f.dataset.list, nuevoEl, antes);   // si estás en una mazmorra, queda en la sala donde estás
          renderJournal(); // los selectores de PNJ de las etiquetas ofrecen el nuevo
          alAgregar(f.dataset.list, nuevoEl);
        }
        if (f.dataset.close) {
          // «Agregar a…» deja en su lugar la ficha del nuevo (así «Atrás» no vuelve al formulario vacío).
          if (nuevoEl) reemplazarLateral(() => dialogoEditar(f.dataset.list, nuevoEl.id)); else f.nombre.focus();
          return;
        }
        const sel = "form.add[data-list='" + f.dataset.list + "'] input";
        const nuevo = $(sel, enLateral ? $("#side") : $("#panel"));
        if (nuevo) nuevo.focus();
      } else if (f.classList.contains("no-scene-ctx")) {
        ev.preventDefault();
        resolveNoScene("contexto", f.titulo.value);
      } else if (f.classList.contains("ctx-new")) {
        ev.preventDefault();
        const n = App.game.addContext({ titulo: f.titulo.value, texto: "" });
        contextDialog({ sel: n.id, borrando: null, enfocar: !f.titulo.value.trim() });
        const t = $("#context-form textarea");
        if (t && f.titulo.value.trim()) t.focus();
      } else if (f.id === "context-form") {
        ev.preventDefault();
        const previa = App.game.contextNotes().find((x) => x.id === f.dataset.id);
        // La nota de una escena puede no tener el campo Texto: entonces el texto no cambia.
        const textoForm = f.elements.texto ? f.elements.texto.value : previa ? previa.texto || "" : "";
        const cambio = !previa || previa.texto !== textoForm || previa.titulo !== f.titulo.value.trim();
        // Los cuadros de «En el diario» se leen todos antes de guardar (guardar repinta). Uno vaciado no se borra (para eso, ×).
        const cuadros = (previa ? previa.anotaciones || [] : []).map((a) => [a.id, f.elements["actx-" + a.id] ? f.elements["actx-" + a.id].value : ""]);
        let corregido = false;
        for (const [aid, t] of cuadros) if (App.game.editContextAnnotation(f.dataset.id, aid, t)) corregido = true;
        // La nota de una escena: su premisa (se guarda en la escena) y sus notas «> texto» (son entradas del diario).
        if (f.dataset.scene) {
          const p = App.game, num = Number(f.dataset.scene), s = p.datos.escenas.find((x) => x.numero === num);
          if (s && f.premisa && f.premisa.value.trim() !== (s.expectativa || "")) { s.expectativa = f.premisa.value.trim(); corregido = true; }
          for (const n of p.sceneNotes(num)) if (correctJournalNote(n, f.elements["nesc-" + n.id])) corregido = true;
          // Lo sumado a fichas durante la escena: se corrige en la ficha (es la misma nota).
          f.querySelectorAll('textarea[name^="fanot-"]').forEach((c) => {
            if (p.editAnnotation(c.dataset.list, c.dataset.el, c.name.slice(6), c.value)) corregido = true;
          });
          f.querySelectorAll('textarea[name^="freg-"]').forEach((c) => {
            if (p.editLog(c.dataset.list, c.dataset.el, c.name.slice(5), c.value)) corregido = true;
          });
          // Una tirada de la ficha de otro (ej. un intercambio de un conflicto): si cambió, esa ficha se queda con el
          // texto corregido (como al corregirla en la ficha); el diario no cambia.
          f.querySelectorAll('textarea[name^="ecopia-"]').forEach((c) => {
            const t = c.value.trim();
            if (t && t !== c.defaultValue.trim()) p.annotateIn(c.dataset.list, c.dataset.el, { texto: t, diario: c.name.slice(7), escena: num, de: "tirada" });
          });
        }
        const nota = App.game.editContext(f.dataset.id, { titulo: f.titulo.value, texto: textoForm, siempre: f.elements.siempre ? f.elements.siempre.checked : undefined });
        if (corregido) renderJournal(); // el diario muestra el texto corregido de cada cuadro
        // Lo que se guarda en Contexto queda también en el registro (con su propio formato).
        if (nota && cambio && nota.texto.trim()) App.game.annotate({ tipo: "contexto", titulo: noteName(nota), texto: nota.texto, notaId: nota.id });
        renderJournal();
        contextDialog({ sel: f.dataset.id, msg: T("app.saved_2") });
      } else if (f.id === "connection-form") {
        ev.preventDefault();
        const con = leerRef(f.con.value);
        if (!con || !App.cx || !App.cx.centro) return;
        CX.save(App.game, { a: App.cx.centro, b: con, fuerza: Number(f.fuerza.value), tipo: f.tipo.value });
        connectionsDialog({ resultado: null, msg: T("app.connected_with", { refName: nombreRef(con) }) });
      } else if (f.id === "ctx-ask-form") {
        ev.preventDefault();
        if (App.pedirCtx) App.pedirCtx.end({ titulo: f.titulo.value, texto: f.texto.value });
        closeDialog();
      } else if (f.classList.contains("suggestion")) {
        ev.preventDefault();
        acceptSuggestion(f, ev.submitter);
      } else if (f.id === "new-form") {
        ev.preventDefault();
        const nombre = f.nombre.value.trim(), lugar = f.elements.lugar ? f.elements.lugar.value : "chrome";
        newGameIn(nombre, lugar).then((p) => { useGame(p); closeDialog(); N.help.event("partida-nueva"); });
      } else if (f.id === "rename-form") {
        ev.preventDefault();
        App.game.datos.nombre = f.nombre.value.trim() || App.game.datos.nombre;
        App.game.save();
        renderAll();
        dialogoPartidas();
      } else if (f.id === "new-pack-form") {
        ev.preventDefault();
        const idNuevo = f.elements.idpaquete.value.trim(), nombre = f.elements.nombre.value.trim(), desde = f.elements.desde.value;
        try {
          if (desde) N.packs.duplicate(desde, idNuevo, nombre || undefined); else N.packs.createNew(idNuevo, nombre || undefined);
        } catch (e) { alert(e.message); return; }
        // La copia ocupa el lugar del original en esta partida; uno nuevo se agrega al final.
        const l = App.game.datos.paquetes, i = desde ? l.indexOf(desde) : -1;
        if (i >= 0) l[i] = idNuevo; else l.push(idNuevo);
        App.game.save();
        rebuild();
        dialogoPaquetes();
        abrirEditorPaquete(idNuevo);
      } else if (f.id === "options-form") {
        ev.preventDefault();
        for (const o of Object.values(App.content.opciones)) {
          if (o.tipo === "pesos") {
            const pesos = {};
            for (const e of entradasPesos(o)) {
              const c = f.elements[o.id + "." + e.id];
              if (c) pesos[e.id] = Math.max(0, Number(c.value) || 0);
            }
            App.game.datos.opciones[o.id] = pesos;
            continue;
          }
          const campo = f.elements[o.id];
          if (!campo) continue;
          App.game.datos.opciones[o.id] = o.tipo === "si_no" ? campo.checked : o.tipo === "numero" ? Number(campo.value) : campo.value;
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
        // La esquina sale del centro elegido (por defecto 0000), sin pasarse de −99 / 99.
        const esquina = (centro, n) => Math.min(99 - n + 1, Math.max(-99, (Math.floor(Number(centro)) || 0) - Math.floor(n / 2)));
        o.c0 = esquina(f.elements.cc.value, o.cols); o.f0 = esquina(f.elements.fc.value, o.filas);
        if (!o.nivel) { alert(T("app.choose_how_much_of_each_hex_is")); return; }
        if (!o.terrenos.length && o.nivel !== "nada") { alert(T("app.choose_at_least_one_terrain")); return; }
        const lista = f.dataset.list;
        generarMapa(lista, o).then((r) => {
          dialogoMapa(lista, null, o.nivel === "nada" ? T("app.map_ready_with_nothing_written_down", { cols: o.cols, rows: o.filas }) :
            T("app.hex_es_written_down_to_undo_it", { created: r.creadas, x: (o.nivel === "terreno" ? "" : " " + T("app.with_something_notable", { notable: r.notables })), x2: (r.mar ? T("app.of_sea", { sea: r.mar }) : ""), x3: (r.rios ? T("app.river_s", { rivers: r.rios }) : ""), x4: (r.mazmorras ? T("app.dungeon_s", { dungeons: r.mazmorras }) : ""), x5: (r.conservadas ? T("app.were_already_written_down_and_were_not", { kept: r.conservadas }) : "") }));
          N.help.event("mapa-generado", { lista });
        }).catch((e) => alert(T("app.could_not_generate_the_map", { message: e.message })));
      } else if (f.id === "map-new-form") {
        ev.preventDefault();
        const lista = f.dataset.list, nombre = f.nombre.value.trim();
        if (nombre) {
          App.game.add(lista, { nombre, campos: { [App.content.estado.listas[lista].mapa.campo]: f.dataset.code } });
          const cod = leerCodigo(f.dataset.code);
          dialogoMapa(lista, cod.col + "," + cod.row);
        }
      } else if (f.id === "log-form") {
        ev.preventDefault();
        App.game.addLog(f.dataset.list, f.dataset.id, { texto: f.texto.value, origen: f.origen ? f.origen.value : "" });
        dialogoEditar(f.dataset.list, f.dataset.id);
        const campoNuevo = $("#log-form input");
        if (campoNuevo) campoNuevo.focus();
      } else if (f.id === "edit-form") {
        ev.preventDefault();
        const el = App.game.list(f.dataset.list).find((x) => x.id === f.dataset.id);
        const antes = el ? el.campos || {} : {};
        const sinc = seguirTerreno(f.dataset.list, el, antes, Object.assign({}, antes, readFields(f, f.dataset.list)), f.nombre.value.trim());
        const campos = sinc.campos;
        // La ficha queda abierta: se repinta sola con lo guardado (y un «Guardado ✓»).
        // Los cuadros de «En el diario»: se leen todos antes de guardar (guardar repinta la ficha). Uno vaciado no se borra (para eso, ×).
        const anots = (el ? el.anotaciones || [] : []).map((a) => [a.id, f.elements["anot-" + a.id] ? f.elements["anot-" + a.id].value : ""]);
        // Los mensajes del diario de donde salieron las notas corregidas muestran la nota: se redibujan con el texto nuevo.
        const corregidas = (el ? el.anotaciones || [] : []).filter((a) => anots.some(([aid, t]) => aid === a.id && t.trim() && t.trim() !== a.texto)).map((a) => a.diario);
        for (const [aid, t] of anots) App.game.editAnnotation(f.dataset.list, f.dataset.id, aid, t);
        corregidas.forEach(repaintEntry);
        // Las líneas del Registro (cuadros «reg-», fuera del formulario pero asociados a él con `form`).
        const regs = (el ? el.registro || [] : []).map((r) => [r, f.elements["reg-" + r.id] ? f.elements["reg-" + r.id].value : ""]);
        for (const [r, t] of regs) if (App.game.editLog(f.dataset.list, f.dataset.id, r.id, t) && r.diario) repaintEntry(r.diario);
        // Las notas del diario que lo nombran (cuadros «ndia-»): se corrigen en el diario mismo.
        let notasCorregidas = false;
        f.querySelectorAll('textarea[name^="ndia-"]').forEach((campo) => {
          const n = App.game.datos.diario.find((x) => x.id === campo.name.slice(5));
          if (n && correctJournalNote(n, campo)) notasCorregidas = true;
        });
        if (notasCorregidas) renderJournal();
        // Las tiradas y demás mensajes que lo nombran (cuadros «copia-»): si se cambió el texto, la ficha se queda con
        // una copia corregida, enlazada al mensaje (el diario no cambia; con × se vuelve al original).
        f.querySelectorAll('textarea[name^="copia-"]').forEach((c) => {
          const t = c.value.trim();
          if (!t || t === c.defaultValue.trim()) return;
          const escena = c.dataset.scene ? Number(c.dataset.scene) : null;
          App.game.annotateIn(f.dataset.list, f.dataset.id, { texto: t, diario: c.name.slice(6), escena, de: c.dataset.from });
        });
        // Lo sumado a la ficha de otro que lo nombra (cuadros «fanot-» y «freg-»): se corrige en esa ficha.
        f.querySelectorAll('textarea[name^="fanot-"]').forEach((c) => {
          const otro = App.game.list(c.dataset.list).find((x) => x.id === c.dataset.el);
          const a = otro && (otro.anotaciones || []).find((x) => x.id === c.name.slice(6));
          if (App.game.editAnnotation(c.dataset.list, c.dataset.el, c.name.slice(6), c.value) && a && a.diario) repaintEntry(a.diario);
        });
        f.querySelectorAll('textarea[name^="freg-"]').forEach((c) => {
          const otro = App.game.list(c.dataset.list).find((x) => x.id === c.dataset.el);
          const r = otro && (otro.registro || []).find((x) => x.id === c.name.slice(5));
          if (App.game.editLog(c.dataset.list, c.dataset.el, c.name.slice(5), c.value) && r && r.diario) repaintEntry(r.diario);
        });
        App.side.msgFicha = f.dataset.list + ":" + f.dataset.id;
        App.game.edit(f.dataset.list, f.dataset.id, { nombre: sinc.nombre, notas: f.notas.value.trim(), campos });
        if (App.side.msgFicha) dialogoEditar(f.dataset.list, f.dataset.id);
        const recip = reciprocosPosibles(f.dataset.list, f.dataset.id, antes, campos);
        if (recip.length) dialogoReciprocos(f.dataset.list, f.dataset.id, recip);
      } else if (f.id === "reciprocal-form") {
        ev.preventDefault();
        const origen = { lista: f.dataset.list, id: f.dataset.id };
        f.querySelectorAll('input[name="recip"]:checked').forEach((c) => {
          const [lt, idt, campo, accion, oid, valor] = JSON.parse(c.value);
          const t = App.game.list(lt).find((x) => x.id === idt);
          if (!t) return;
          const cs = Object.assign({}, t.campos || {});
          if (accion === "fijar") {
            const cd = ((App.content.estado.listas[lt] || {}).campos || {})[campo] || {};
            const rel = Object.assign({}, U.isObject(cs[campo]) ? cs[campo] : {});
            if (String(valor) === String(cd.defecto || "")) delete rel[oid || origen.id]; else rel[oid || origen.id] = String(valor);
            cs[campo] = rel;
            App.game.edit(lt, idt, { nombre: t.nombre, notas: t.notas, campos: cs });
            return;
          }
          let actual = Array.isArray(cs[campo]) ? cs[campo].slice() : [];
          if (accion === "quitar") actual = actual.filter((x) => x !== (oid || origen.id));
          else if (actual.indexOf(oid || origen.id) < 0) actual.push(oid || origen.id);
          cs[campo] = actual;
          App.game.edit(lt, idt, { nombre: t.nombre, notas: t.notas, campos: cs });
        });
        closeDialog();
      }
    });

    $("#file").addEventListener("change", async (ev) => {
      const archivo = ev.target.files[0];
      if (!archivo || !alElegirArchivo) return;
      try { alElegirArchivo(await archivo.text()); }
      catch (e) { alert(T("app.could_not_import", { message: e.message })); }
    });

    N.help.start();   // al final: sus clics se procesan después de los de la app
    entrada.focus();
  }

  // Lo que la ayuda (js/ayuda.js) necesita de la app.
  App.openDialog = openDialog;
  App.closeDialog = closeDialog;
  App.savePreferences = savePreferences;
  // Abre una vista por nombre: mapa:<lista>, generar-mapa:<lista>, tablas, paquetes, opciones, ayuda, guias, partidas, mazmorra, conexiones o cerrar.
  App.openView = function (que) {
    const [tipo, ...r] = String(que).split(":");
    const id = r.join(":");
    switch (tipo) {
      case "mapa": dialogoMapa(id); break;
      case "generar-mapa": dialogoGenerarMapa(id); break;
      case "tablas": dialogoTablas(); break;
      case "paquetes": dialogoPaquetes(); break;
      case "opciones": dialogoOpciones(); break;
      case "ayuda": dialogoAyuda(); break;
      case "guias": N.help.dialog(); break;
      case "partidas": dialogoPartidas(); break;
      case "mazmorra": dialogoMazmorra({}); break;
      case "conexiones": connectionsDialog({}); break;
      case "cerrar": {
        // Cierra la ventana abierta y, si al lado del registro quedó un mapa o un plano (los abre un tutorial), vuelve a lo anterior.
        closeDialog();
        const v = vistaLateral();
        if (v && /^(mapa|mazmorra):/.test(v.clave)) { if (App.side.pila.length > 1) atrasLateral(true); else { showSidePanel(false); App.side.pila.length = 0; } }
        break;
      }
      default: break;
    }
  };
  App.sidePanelOpen = () => !!vistaLateral();

  // Para los botones «[[tirar:procedimiento|Texto]]» de las guías y notas (js/ayuda.js).
  App.launchProcedure = (procedimiento, texto) => launchAction({ texto: texto || procedimiento, procedimiento });
  N.app = App;
  document.addEventListener("DOMContentLoaded", start);
})(Narrador);
