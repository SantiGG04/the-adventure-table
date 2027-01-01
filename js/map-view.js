// The hex map: drawing it, moving around it, and what is known about each hex.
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
  const { titleAttribute } = N.textView;
  const { withEffectiveFields, visibleField, visibleName, withDescendants } = N.sheetFields;
  const { dungeonsIn, dungeonNameIn } = N.placePlans;
  const { openSidePanel } = N.sidePanel;
  const { isMain, whatEachDoes } = N.sheetActions;

  // ---------- Hex map ----------
  // A list with `mapa: { campo, color_por }` draws its items on a hex grid according to the code of the field
  // (column + row, e.g. 1307 = column 13, row 07). It saves nothing separately: it comes from the codes.

  const HEX = 30;

  // Hex codes (in utils.js): they allow negatives, e.g. -01-05 (the map grows beyond 00).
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

  N.mapView = { HEX, mapConfig, hexCenter, mapCells, raiseSeen, changeZoom, centerOnHere, toggleMapPanel, mapDialog, hexNeighbors,
    detailOf, renderHexInfo };
})(Narrador);
