// Generating the hex map and making it grow: terrains, rivers, coasts and what there is in each hex.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const readCode = U.readCode, hexCode = U.hexCode, digits = U.digits;
  const { withEffectiveFields, parentField } = N.sheetFields;
  const { openDialog } = N.sidePanel;
  const { HEX, mapConfig, hexCenter, mapCells, raiseSeen, hexNeighbors, detailOf } = N.mapView;

  // ---------- Generating a map ----------
  // The pack declares `mapa.generador`: a procedure (it receives `entrada.terreno` and `entrada.nivel`, it returns
  // { notable, titulo, detalle }), the field of the terrain and the levels offered. The engine deals out the terrain by
  // regions and calls the procedure for each hex; it knows no table.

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

  N.mapGeneration = { generateMapDialog, generateMap, drawDungeonEntry, moveTo, followTerrain, locateFromEngine, completeHex,
    featureTerrain, alignMapTerrains };
})(Narrador);
