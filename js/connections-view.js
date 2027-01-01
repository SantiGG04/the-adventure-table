// Connections between sheets: the mind map, and the part of them that is seen in the panel and on each sheet.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const esc = U.escapeHtml;
  const App = N.app;
  const CX = N.connections;
  const { listText, points } = N.textView;
  const { visibleName } = N.sheetFields;
  const { searchWords, panelSection } = N.panelParts;
  const { openSidePanel } = N.sidePanel;

  // ---------- Connections: the mind map of the game ----------
  // It joins items of the lists (NPCs, places, threads, PCs…) with a strength from 1 to 5 and a type. The logic is in
  // js/connections.js; here they are only drawn and edited. It is useful, for example, to think of «the most logical NPC» for something:
  // the neighbors of an item are seen ordered by strength, and «Choose one» rolls a die weighted by that strength.

  const LIST_COLORS = ["#d08a5a", "#7fc4e4", "#9ad07f", "#d9c35f", "#c79be0", "#e08f9c", "#8fd1c4"];

  function refKey(r) { return r.lista + ":" + r.id; }
  function readRef(t) { const i = String(t || "").indexOf(":"); return i < 0 ? null : { lista: t.slice(0, i), id: t.slice(i + 1) }; }
  function refName(r) {
    const el = CX.item(App.game, r);
    return el ? visibleName(r.lista, el) : T("app.deleted");
  }
  function listColor(l) { return LIST_COLORS[Math.max(0, Object.keys(App.content.estado.listas).indexOf(l)) % LIST_COLORS.length]; }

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

  N.connectionsView = { readRef, refName, renderConnectionsSection, renderSheetConnections, connectionsDialog, chooseByConnection,
    changeConnection };
})(Narrador);
