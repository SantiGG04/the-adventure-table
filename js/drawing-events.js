// Events of the maps and plans: dragging, zoom, painting, tokens and their keys.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const $ = (s, r) => (r || document).querySelector(s);
  const App = N.app;
  const { settlementSpaces } = N.placePlans;
  const { sidePanelOpen } = N.sidePanel;
  const { DG_C } = N.planDrawing;
  const { repaintJournalStill } = N.journalView;
  const { dungeonDialog } = N.dungeonView;
  const { settlementDialog, settlementCell, settlementStep, tokensBoard } = N.settlementView;

  function connectDrawings() {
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
  }

  N.drawingEvents = { connectDrawings };
})(Narrador);
