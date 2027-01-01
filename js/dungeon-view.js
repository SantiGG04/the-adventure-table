// The window of a dungeon: its plan, its buttons, and generating it whole and revealing it.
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
  const { interiorsConfig, itemPoints, dungeonPlace } = N.placePlans;
  const { openSidePanel } = N.sidePanel;
  const { SHEET_HELP, DG_C, dungeonScale, dungeonMeters, dungeonPiecesPanelHtml, tokensPanelHtml, dungeonSvg } = N.planDrawing;
  const { sheetActions, whatEachDoes } = N.sheetActions;
  const { releaseEarlierHeld, repaintJournalStill, register } = N.journalView;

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

  // Adjusts the zoom so that the whole plan is seen in the window (without going over 1.5 times the normal size).
  function fitDungeon() {
    const l = $(".dg-canvas"), sv = l && l.querySelector("svg");
    if (!sv) return;
    const vb = sv.viewBox.baseVal, z = (App.dg && App.dg.zoom) || 1;
    const adjusted = Math.min(1.5, Math.max(0.3, Math.min((l.clientWidth - 4) / vb.width, (l.clientHeight - 4) / vb.height)));
    if (Math.abs(adjusted - z) > 0.01) dungeonDialog({ zoom: adjusted });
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

  N.dungeonView = { placeDungeonPiece, fitDungeon, generateDungeon, revealGroup, generatedProgress, dungeonDialog };
})(Narrador);
