// The sheets: adding, seeing and correcting one, with everything it shows, and the relations that go both ways.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const esc = U.escapeHtml;
  const App = N.app;
  const { journalLink, listText } = N.textView;
  const { selectableFields, relationLevel, levelText, effectiveValue, withEffectiveFields, visibleField, showAttr, whatValuesDo,
    visibleName, fieldSelect } = N.sheetFields;
  const { dungeonNameIn, canHaveInterior, parentWithPlan } = N.placePlans;
  const { intentOf, listOfMark } = N.intentTag;
  const { openDialog, openSidePanel } = N.sidePanel;
  const { renderSheetActions } = N.sheetActions;
  const { renderInJournal, renderNamingNotes } = N.contextView;
  const { renderSheetSettlementPlan, renderSheetInterior, generateInterior, openInterior } = N.settlementView;
  const { renderSheetConnections } = N.connectionsView;
  const { launchAction, runSteps } = N.rolling;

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

  // On the sheet of a dungeon (according to the pack's `mapa.mazmorra`): its plan of rooms and corridors.
  function renderSheetPlan(list, el) {
    return renderSheetRoom(list, el) + renderSheetSettlementPlan(list, el) + renderSheetInterior(list, el) + renderSheetDungeonPlan(list, el);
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

  function renderSheetDungeonPlan(list, el) {
    const def = App.content.estado.listas[list], cond = def && def.mapa && def.mapa.mazmorra;
    if (!cond || !N.dungeon || !(cond.valores || []).includes(String((el.campos || {})[cond.campo] || ""))) return "";
    const m = N.dungeon.ofPlace(App.game.datos, el, false);
    const n = m ? m.elementos.length : 0;
    return "<h3>" + T("app.dungeon_plan") + "</h3><p>" + (n ? T("app.room_s_corridor_s_or_staircase_s", { n }) : T("app.nothing_has_been_drawn_yet")) + " " + T("app.room_and_corridor_rolls_are_drawn_here") + "</p>" +
      '<p><button type="button" data-dg="ficha" data-list="' + esc(list) + '" data-id="' + esc(el.id) + '">' + T("app.open_the_plan_3") + "</button></p>";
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

  N.sheetView = { addDialog, launchSheetAction, onAdd, clickPointOfInterest, editDialog, possibleReciprocals, reviewMatchedDialog,
    reciprocalsDialog };
})(Narrador);
