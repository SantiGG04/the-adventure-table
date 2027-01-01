// The interface. It connects the screen with the engine, the game and the interpreter.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const App = N.app;
  const CX = N.connections;
  const readCode = U.readCode;
  const { readPreferences, savePreferences } = N.appPreferences;
  const { noteName } = N.textView;
  const { readFields } = N.sheetFields;
  const { linkIfInDungeon } = N.placePlans;
  const { connectSearch } = N.journalSearch;
  const { openDialog, closeDialog, sidePanelView, showSidePanel, setPanelWidth, sidePanelBack, replaceSidePanel,
    connectDividers } = N.sidePanel;
  const { tablesDialog } = N.tablesView;
  const { mapConfig, mapDialog } = N.mapView;
  const { generateMapDialog, generateMap, followTerrain } = N.mapGeneration;
  const { cancelNote, saveJournalNote, renderJournal, repaintEntry } = N.journalView;
  const { contextDialog, correctJournalNote } = N.contextView;
  const { dungeonDialog } = N.dungeonView;
  const { readRef, refName, connectionsDialog, changeConnection } = N.connectionsView;
  const { launchAction, resolveNoScene } = N.rolling;
  const { acceptSuggestion } = N.suggestions;
  const { connectAutocomplete } = N.autocomplete;
  const { onAdd, editDialog, possibleReciprocals, reciprocalsDialog } = N.sheetView;
  const { newGameIn, newGame, useGame, copyDuringIfDue, rebuild, renderAll, saveNotice } = N.gameSession;
  const { gamesDialog, askFolderPermission } = N.gamesView;
  const { connectPreferences, helpDialog, packsDialog, openPackEditor, optionsDialog, weightEntries } = N.optionsView;
  const { connectTyping } = N.typingEvents;
  const { connectDrawings } = N.drawingEvents;
  const { connectClicks } = N.clickEvents;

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

  // ---------- Events ----------

  function connectEvents() {
    connectSearch();
    connectAutocomplete();
    connectDividers();
    connectPreferences();
    setPanelWidth();
    const entry = $("#entry-text");

    connectTyping();

    connectDrawings();

    connectClicks();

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
      if (!file || !App.onFileChosen) return;
      try { App.onFileChosen(await file.text()); }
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
