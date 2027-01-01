// The plan of a settlement and the interiors of its buildings: on the sheet and in their window.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const { titleAttribute } = N.textView;
  const { withEffectiveFields, visibleName } = N.sheetFields;
  const { settlementInfo, settlementSpaces, interiorsConfig, canHaveInterior, buildingOf } = N.placePlans;
  const { openSidePanel } = N.sidePanel;
  const { SHEET_HELP, DG_C, tokensSvg, tokensPanelHtml } = N.planDrawing;
  const { register } = N.journalView;
  const { dungeonDialog } = N.dungeonView;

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

  N.settlementView = { renderSheetSettlementPlan, generateSettlementPlan, renderSheetInterior, generateInterior, openInterior,
    settlementDialog, settlementPieces, settlementCell, settlementStep, useSettlementPiece, fitSettlement, tokensBoard };
})(Narrador);
