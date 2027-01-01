// What each button and link of the app does.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const CX = N.connections;
  const download = U.download;
  const { savePreferences } = N.appPreferences;
  const { visibleName } = N.sheetFields;
  const { dungeonNameIn, dungeonPlace } = N.placePlans;
  const { notesAction } = N.aiView;
  const { hintsText, copyText } = N.hintsView;
  const { renderInterpretation } = N.intentTag;
  const { openDialog, closeDialog, insertInInput, canLeaveSidePanel, closeSidePanel, sidePanelBack } = N.sidePanel;
  const { dungeonPieces } = N.planDrawing;
  const { tablesDialog } = N.tablesView;
  const { mapConfig, mapCells, changeZoom, centerOnHere, toggleMapPanel, mapDialog, renderHexInfo } = N.mapView;
  const { generateMapDialog, moveTo, completeHex } = N.mapGeneration;
  const { aiAction, releaseHeld, toggleCollapsed, toggleHints, openNoteEditor, cancelNote, repaintJournalStill, renderJournal,
    askDeleteJournal, goToJournal } = N.journalView;
  const { contextDialog } = N.contextView;
  const { placeDungeonPiece, fitDungeon, generateDungeon, revealGroup, dungeonDialog } = N.dungeonView;
  const { generateSettlementPlan, generateInterior, openInterior, settlementDialog, settlementPieces, settlementStep,
    useSettlementPiece, fitSettlement, tokensBoard } = N.settlementView;
  const { readRef, connectionsDialog, chooseByConnection } = N.connectionsView;
  const { launchAction, rollPending, changeLearning, askExample, send, confirmIt, resolveNoScene, runInterp, runSteps, useEarlier,
    renderQuestion, cancelQuestion, answer } = N.rolling;
  const { acceptSuggestion, discardSuggestion } = N.suggestions;
  const { hintsRollMore, toggleProcRolls, closeMenus, renderShortcuts, toggleMenuSearch, launchShortcut, togglePinned,
    changeShortcutsView } = N.shortcutsView;
  const { moveBar, expandSection, renderPanel } = N.panelView;
  const { addDialog, launchSheetAction, clickPointOfInterest, editDialog, reviewMatchedDialog } = N.sheetView;
  const { useGame, rebuild } = N.gameSession;
  const { gamesDialog, deleteFromTrash, autoCopiesDialog, setAutoCopies, restoreAutoCopy, downloadAutoCopy, chooseFolder,
    grantFolderPermission, moveGame, released, chooseFile, importGame } = N.gamesView;
  const { helpDialog, packsDialog, openPackEditor, optionsDialog } = N.optionsView;

  function connectClicks() {
    const entry = $("#entry-text");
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
  }

  N.clickEvents = { connectClicks };
})(Narrador);
