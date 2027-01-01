// Drawing the plan of a dungeon or an interior, with its tokens. The windows are in js/dungeon-view.js and js/settlement-view.js.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const esc = U.escapeHtml;
  const App = N.app;
  const { withEffectiveFields, visibleName } = N.sheetFields;
  const { itemPoints, dungeonPlace } = N.placePlans;

  const SHEET_HELP = T("app.tokens_can_always_be_dragged_to_delete");

  // ---- Dungeon map ----
  // The drawing and the placing rules are in js/dungeon.js; here the plan is only rendered and the clicks are handled.
  const DG_C = 32;   // side of a square in the drawing

  // Drawing style of the plan: «piedra» (walls of blocks) or «cueva» (irregular edge, hatched on the outside). The pack says it in
  // `mapa.mazmorra.estilos: { campo, valores: { value of the field: style }, defecto }`, according to the sheet of the plan's place; without that, piedra.
  function dungeonStyle(map) {
    if (N.interior && N.interior.is(App.game.datos, map)) return "interior";   // the interior plan of a point of interest
    const l = dungeonPlace(map), def = l && App.content.estado.listas[l.lista];
    const cfg = def && def.mapa && def.mapa.mazmorra && def.mapa.mazmorra.estilos;
    if (!cfg) return "piedra";
    const v = l.el ? String(withEffectiveFields(l.lista, l.el).campos[cfg.campo] || "") : "";
    return ((cfg.valores || {})[v] || cfg.defecto) === "cueva" ? "cueva" : "piedra";
  }

  // Meters per square: 3 in dungeons; in the interior plan of a point of interest, what the pack says (e.g. 1.5).
  function dungeonScale(map) {
    const r = map && N.dungeon.root(App.game.datos, map);
    return (r && r.interior && Number(r.interior.escala)) || 3;
  }
  const dungeonMeters = (n, esc) => N.language.decimal(Math.round(n * esc * 10) / 10);

  // `op.compact`: small version for the journal (without clicks or zoom); `op.from`: the elements with an id from there on are highlighted (what the roll placed).
  let dgSeq = 0;
  // The player's tokens on a plan (that of the dungeon or that of the settlement): `C`, side of a square in the drawing (the size
  // of the token is in proportion to the dungeon's square); `fsel`, the chosen one; `compact`, without being able to tap them (thumbnails).
  // If there is more than one of the same color, they carry their number.
  function tokensSvg(sheets, C, fsel, compact) {
    const DG = N.dungeon, f = (n) => n.toFixed(1), k = C / DG_C;
    let s = "";
    for (const fi of sheets || []) {
      const col = DG.COLORS.find((c) => c.id === fi.color) || DG.COLORS[0], size = DG.SIZES.find((t) => t.id === fi.tam) || DG.SIZES[1], r = size.r * k;
      const several = sheets.filter((q) => q.color === fi.color).length > 1, nm = col.nombre + (several ? " " + (fi.n || 1) : "");
      const bright = col.id === "blanco" || col.id === "amarillo";
      s += '<g class="dg-token-g' + (fsel === fi.id && !compact ? " dg-token-sel" : "") + '"' + (compact ? "" : ' data-dg-token="' + fi.id + '" tabindex="0"') + '><title>' + esc(T("app.token", { nm2: nm.toLowerCase(), name: size.nombre.toLowerCase() })) + '</title>' +
        '<circle cx="' + f(fi.x * C) + '" cy="' + f(fi.y * C) + '" r="' + f(r) + '" fill="' + col.hex + '"/>' +
        (several ? '<text class="dg-token-n' + (bright ? " dg-token-dark" : "") + '" x="' + f(fi.x * C) + '" y="' + f(fi.y * C) + '" text-anchor="middle" dominant-baseline="central" style="font-size:' + f(Math.max(8 * k, r * 1.1)) + 'px">' + (fi.n || 1) + "</text>" : "") + "</g>";
    }
    return s;
  }

  // Pieces the player places by hand on the dungeon's plan (requested by the player, 2026-12-13): the same that can come up in the
  // rolls. The room shapes are those the plan can draw (N.dungeon.outline); in an interior plan, only rooms.
  function dungeonPieces(interior) {
    const rooms = interior ? [["rectangular", T("app.room_2")]]
      : [["rectangular", T("app.rectangular")], ["circular", T("app.circular")], ["triangular", T("app.triangular")], ["trapezoidal", T("app.trapezoidal")], ["pentagonal", T("app.pentagonal")], ["hexagonal", T("app.hexagonal")], ["octogonal", T("app.octagonal")], ["irregular", T("app.irregular_cave")]];
    return [
      [T("app.rooms_2"), rooms.map(([shape, name]) => ({ nombre: interior ? name : T("app.room_5", { name: name.toLowerCase() }), boton: name, p: { tipo: "sala", forma: shape } }))],
      [T("app.corridors"), [["recto", T("app.straight")], ["izq", T("app.turns_left")], ["der", T("app.turns_right")], ["T", T("app.t_junction")], ["4", T("app.crossroads")], ["ciego", T("app.dead_end")]].map(([shape, name]) => ({ nombre: T("app.corridor_2", { name: name.toLowerCase() }), boton: name, p: { tipo: "pasillo", forma: shape } }))],
      [T("app.stairs_2"), [["", T("app.stairs_2"), T("app.stairs_2")], ["baja", T("app.going_down"), T("app.stairs_going_down")], ["sube", T("app.going_up"), T("app.stairs_going_up")]].map(([direction, button, name]) => ({ nombre: name, boton: button, p: { tipo: "escalera", sentido: direction, suelta: !!interior } }))],
      [T("app.doors_and_exits"), [{ nombre: T("app.door"), boton: T("app.door"), p: { tipo: "puerta" } }, { nombre: T("app.unexplored_exit"), boton: T("app.unexplored_exit"), p: { tipo: "salida" } }, { nombre: T("app.secret_passage"), boton: T("app.secret_passage"), p: { tipo: "salida", secreta: true } }]],
    ];
  }
  function dungeonPiecesPanelHtml(interior) {
    const armed = App.dg && App.dg.piece;
    return '<div class="dg-pieces">' + dungeonPieces(interior).map(([group, ps], g) => '<p class="dg-bar"><b>' + esc(group) + "</b> " +
      ps.map((pz, i) => '<button type="button" data-dg="pieza" data-g="' + g + '" data-i="' + i + '" aria-pressed="' + (armed && armed.nombre === pz.nombre ? "true" : "false") + '">' + esc(pz.boton) + "</button>").join(" ") + "</p>").join("") +
      '<details class="what-it-does"><summary>' + T("app.how_it_works") + '</summary><p class="help">' + T("app.choose_a_piece_and_tap_the_plan") + "</p></details></div>";
  }

  // The «Tokens» panel of a plan: color and size of the new token, the button to add it (`button`: its data- attributes) and the bin.
  function tokensPanelHtml(button, where) {
    const DG = N.dungeon, z = App.dg || {};
    return '<p class="dg-bar dg-tokens"><label>' + T("app.color") + ' <select data-dg-token-color aria-label="' + T("app.color_of_the_new_token") + '">' + DG.COLORS.map((c) => '<option value="' + c.id + '"' + (c.id === (z.fcolor || "rojo") ? " selected" : "") + ">" + c.nombre + "</option>").join("") + "</select></label> " +
      "<label>" + T("app.size_2") + ' <select data-dg-token-size aria-label="' + T("app.size_of_the_new_token") + '">' + DG.SIZES.map((t) => '<option value="' + t.id + '"' + (t.id === (Number(z.ftam) || 2) ? " selected" : "") + ">" + t.nombre + "</option>").join("") + "</select></label> " +
      '<button type="button" ' + button + ' title="' + T("app.places_a_token_then_drag_it_wherever", { where: where }) + '">' + T("app.add_token") + "</button> " +
      '<span class="dg-bin" title="' + T("app.drag_a_token_here_to_delete_it") + '">' + T("app.trash_2") + "</span></p>";
  }

  function dungeonSvg(map, sel, op) {
    op = op || {};
    const DG = N.dungeon, DIR = DG.DIR, C = DG_C, gridId = "dg-grid" + (++dgSeq);
    const style = dungeonStyle(map);   // «piedra», «cueva» (according to the type of the sheet, the pack says it) or «interior»
    const escM = dungeonScale(map);
    const here = op.compact ? null : DG.here(App.game.datos, map);   // where the player is (only in the large plan)
    map = DG.view(App.game.datos, map);   // in a generated dungeon, without what you have not explored yet (or dimmed, with «Reveal»)
    const fresh = (el) => (op.desde && el.id >= op.desde) || (op.grupo && el.g === op.grupo) ? " dg-new" : "";
    const off = (el) => (el.off ? " dg-dimmed" : "");
    // With a piece chosen to be placed («Pieces» panel), more margin around: free space to tap on.
    const lim = DG.limits(map), m = op.compact ? 1 : App.dg && App.dg.piece ? 6 : 2;
    const atEl = (id) => (op.compact ? "" : ' data-dg-el="' + id + '" tabindex="0"');
    const x0 = (lim.x0 - m) * C, y0 = (lim.y0 - m) * C, w = (lim.x1 - lim.x0 + 1 + 2 * m) * C, h = (lim.y1 - lim.y0 + 1 + 2 * m) * C;
    const zoom = (App.dg && App.dg.zoom) || 1;
    const f = (n) => n.toFixed(1);
    // Converts local coordinates of a room (u across, v toward the back) into points of the drawing.
    const local = (el, bx, by, bw, bh) => (u, v) => {
      switch (el.d) {
        case 0: return [bx + u * bw, by + (1 - v) * bh];
        case 1: return [bx + v * bw, by + u * bh];
        case 2: return [bx + (1 - u) * bw, by + v * bh];
        default: return [bx + (1 - v) * bw, by + (1 - u) * bh];
      }
    };
    // Two drawing styles (the pack says which according to the type of the sheet, see dungeonStyle): «piedra», thick walls of
    // blocks; «cueva», irregular edge with hatching on the outside. In both, the floor carries the grid and the corridors have their real width.
    const cave = style === "cueva", WV = cave ? 4 : style === "interior" ? 2 : 3, HV = 13, hatchId = gridId + "r";   // WV: half the thickness of the wall (in stone it goes centered on the edge of the square);  HV: that of the hatching
    const sw = (n) => ' stroke-width="' + f(n) + '"';
    const P = (ps) => ps.map((p) => f(p[0]) + "," + f(p[1])).join(" ");
    const ext = (p, v, n) => [p[0] + v[0] * n, p[1] + v[1] * n];
    // Fixed noise according to the place (the same point always shifts the same, so the plan does not change when redrawn), between -1 and 1.
    const noise = (x, y) => {
      let h = Math.imul(Math.round(x * 4) ^ 0x2c1b3c6d, 0x85ebca6b) ^ Math.imul(Math.round(y * 4) + 0x297a2d39, 0xc2b2ae35);
      h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2d); h ^= h >>> 15;
      return ((h >>> 0) % 20001) / 10000 - 1;
    };
    // Smooth curve that goes through the points (open or closed).
    const curve = (ps, closedOne) => {
      const n = ps.length, Q = (i) => (closedOne ? ps[(i + n) % n] : ps[Math.max(0, Math.min(n - 1, i))]);
      let d = "M" + f(ps[0][0]) + " " + f(ps[0][1]);
      for (let i = 0; i < (closedOne ? n : n - 1); i++) {
        const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2);
        d += " C" + f(p1[0] + (p2[0] - p0[0]) / 6) + " " + f(p1[1] + (p2[1] - p0[1]) / 6) + " " + f(p2[0] - (p3[0] - p1[0]) / 6) + " " + f(p2[1] - (p3[1] - p1[1]) / 6) + " " + f(p2[0]) + " " + f(p2[1]);
      }
      return d + (closedOne ? " Z" : "");
    };
    // Splits each side into stretches of half a square; `move(x, y, nx, ny)` shifts each point in between (nx, ny: outward from the side).
    const splitText = (ps, closedOne, move) => {
      const out = [];
      for (let i = 0; i < (closedOne ? ps.length : ps.length - 1); i++) {
        const a = ps[i], b = ps[(i + 1) % ps.length], lg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(1, Math.round(lg / (C * 0.5)));
        for (let k = 0; k < n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n;
          out.push(closedOne || i > 0 || k > 0 ? move(x, y, (b[1] - a[1]) / lg, -(b[0] - a[0]) / lg) : [x, y]);
        }
      }
      if (!closedOne) out.push(ps[ps.length - 1]);
      return out;
    };
    let s = '<svg class="dg-map dg-' + style + (op.compact ? " dg-small" : "") + '" viewBox="' + [x0, y0, w, h].map(f).join(" ") + '"' + (op.compact ? "" : ' width="' + Math.round(w * zoom) + '" height="' + Math.round(h * zoom) + '"') + ' role="img" aria-label="' + T("app.plan_of_the_dungeon", { name: esc(map.nombre) }) + '">';
    s += '<defs><pattern id="' + gridId + '" width="' + C + '" height="' + C + '" patternUnits="userSpaceOnUse"><rect width="' + C + '" height="' + C + '" class="dg-tile"/><path d="M ' + C + " 0 L 0 0 0 " + C + '" class="dg-line"/></pattern>' +
      (cave ? '<pattern id="' + hatchId + '" width="24" height="24" patternUnits="userSpaceOnUse"><path class="dg-stripe" d="M1 8 L8 2 M3 11 L11 4 M6 13 L12 8 M15 1 L17 10 M18 1 L20 9 M21 2 L23 10 M2 17 L11 15 M3 20 L12 18 M4 23 L13 21 M15 14 L22 21 M14 18 L19 23 M18 13 L23 18"/></pattern>' : "") + "</defs>";
    s += '<rect class="dg-bg" x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(w) + '" height="' + f(h) + '"/>';
    const busy = {}, roomAt = {}, insideOf = {};   // which element takes up each square (and which room); per room: does this point fall inside its outline?
    for (const el of map.elementos) for (const [cx, cy] of el.celdas) { busy[cx + "," + cy] = el.id; if (el.tipo === "sala") roomAt[cx + "," + cy] = el.id; }
    const full = (px, py) => busy[Math.floor(px / C) + "," + Math.floor(py / C)] !== undefined;
    // Points of the edge of a square with an exit or a door: there a corridor is not closed with a wall.
    const openItems = new Set(), edge = (x, y, d) => { const v = DIR[d]; return [(x + 0.5) * C - (v[0] * C) / 2, (y + 0.5) * C - (v[1] * C) / 2]; };
    for (const q of map.salidas) openItems.add(P([edge(q.x, q.y, q.d)]));
    for (const q of map.puertas) openItems.add(P([edge(q.x, q.y, (q.d + 2) % 4)]));
    // The linked points of interest (a corridor of several segments keeps them in the first one): in gold, with their names on hover.
    const pointsCache = new Map(), points = (el) => {
      if (op.compact) return [];
      const r = DG.firstSegment(map, el);
      if (!pointsCache.has(r.id)) pointsCache.set(r.id, itemPoints(r).map((p) => visibleName(p.lista, p.el)));
      return pointsCache.get(r.id);
    };
    const pointsTitle = (el) => { const n = points(el); return n.length ? " · " + T("app.point_of_interest_2", { x: (n.length > 1 ? "s" : ""), n: n.join(", ") }) : ""; };
    const states = (el) => (el.superpone ? " dg-clash" : "") + (sel === el.id ? " dg-sel" : "") + fresh(el) + off(el) + (here === el.id ? " dg-here" : "") + (points(el).length ? " dg-point" : "");
    // Layers: with stone, each element whole (wall and floor) in order, so the wall of the one drawn later separates those that touch;
    // with cave, all the hatching, then all the rock and then all the floor, so what touches is joined into a single cave. What is not
    // explored (with «Reveal») goes in its own layers, which are dimmed together (otherwise, each piece would be lightened separately and they would be seen overlapping).
    const layers = { "": { r: "", o: "", p: "", t: "" }, " dg-dimmed": { r: "", o: "", p: "", t: "" } };
    // The names go at the very top (otherwise, the floor of what is drawn later covers them); `data-dg-txt`: to move them when dragging.
    // `withoutName`: a segment of a corridor that carries the name in another segment (only «You are here» goes, if it is there).
    const caption = (el, x, y, small, arrow, withoutName) => { floor(el).t += (withoutName ? "" : '<text class="dg-txt' + (small ? " dg-txt-small" : "") + off(el) + '" data-dg-txt="' + el.id + '" x="' + f(x) + '" y="' + f(y) + '" text-anchor="middle" dominant-baseline="middle">' + esc(el.etiqueta) + (arrow || "") + "</text>") +
      (here === el.id ? '<text class="dg-here-txt" data-dg-txt="' + el.id + '" x="' + f(x) + '" y="' + f(y + (small ? 12 : 16)) + '" text-anchor="middle" dominant-baseline="middle">' + T("app.you_are_here") + "</text>" : ""); return ""; };
    const floor = (el) => layers[off(el)];   // where the floor of an element goes (and the group that is tapped)
    // A closed shape (room): `sh(cls, extra)` draws it.
    const area = (sh, ap) => {
      if (cave) { layers[ap].r += sh("dg-hatch", sw(2 * (WV + HV)) + ' stroke="url(#' + hatchId + ')"'); layers[ap].o += sh("dg-rock", sw(2 * WV)); return sh("dg-floor", "") + sh("dg-grid", ' fill="url(#' + gridId + ')"'); }
      // Stone: the wall (thin) goes after the floor and centered on the edge of the square: half of it is left inside the room, so it does not cover the neighboring ones.
      return sh("dg-floor", "") + sh("dg-grid", ' fill="url(#' + gridId + ')"') + sh("dg-wall-edge", sw(2 * WV + 2)) + sh("dg-wall", sw(2 * WV)) + sh("dg-joint", sw(2 * WV));
    };
    // A stretch of width `an` through the points `pts` (corridor, stairs, joint with a room), with the ends on the edge of a square;
    // `v0` / `v1`: outward at each end. If there is something on the other side of an end, the floor is stretched to cover its wall (they are left
    // joined); if there is nothing and no exit, the wall closes it. `closes`: [start, end], the end runs into something but is not joined
    // to it (see joined): it goes with a wall. Joined, the floor is stretched a little more than the edge of the wall sticks out (WV + 1.5):
    // otherwise, in a corridor that turns right after another segment a line of wall showed over the floor. Returns the floor; with
    // `mark`, also the selection mark.
    const segment = (pts, v0, v1, an, ap, mark, closes) => {
      const tip = (p, v, k) => (full(p[0] + (v[0] * C) / 2, p[1] + (v[1] * C) / 2) ? (k && !openItems.has(P([p])) ? "cerrada" : "unida") : openItems.has(P([p])) ? "abierta" : "cerrada");
      const a = tip(pts[0], v0, closes && closes[0]), z = tip(pts[pts.length - 1], v1, closes && closes[1]), len = (k) => (k === "unida" ? (cave ? C * 0.3 : WV + 2.5) : 0);
      const pp = pts.slice(), n = pts.length - 1;
      pp[0] = ext(pts[0], v0, len(a)); pp[n] = ext(pts[n], v1, len(z));
      if (cave) {
        // Center line slightly shifted and, at each point, a widening of variable size: a cave corridor, of uneven width.
        const ps = splitText(pp, false, (x, y, nx, ny) => { const r = noise(x, y) * C * 0.13; return [x + nx * r, y + ny * r]; });
        const d = curve(ps, false), bulks = ps.slice(1, -1).map(([x, y]) => [x, y, an / 2 + noise(y + 3, x + 5) * C * 0.1]);
        const line = (cls, width, extra) => '<path class="' + cls + '" d="' + d + '"' + sw(width) + (extra || "") + "/>";
        const bulk = (cls, more, extra) => bulks.map(([x, y, r]) => '<circle class="' + cls + '" cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r + more) + '"' + (extra || "") + "/>").join("");
        layers[ap].r += line("dg-hatch", an + 2 * (WV + HV), ' stroke="url(#' + hatchId + ')"') + bulk("dg-hatch-c", WV + HV, ' fill="url(#' + hatchId + ')"');
        layers[ap].o += line("dg-rock", an + 2 * WV) + bulk("dg-rock-c", WV);
        return line("dg-floor-l", an) + bulk("dg-floor", 0) + line("dg-grid-l", an, ' stroke="url(#' + gridId + ')"') + bulk("dg-grid", 0, ' fill="url(#' + gridId + ')"') + (mark ? line("dg-mark dg-mark-line", an - 4) : "");
      }
      // Wall centered on the edge of the floor: the floor is narrower (2 * WV) and, where the end is closed, shorter (WV).
      const ps = pts.slice(), ang = Math.max(2, an - 2 * WV);
      if (a === "cerrada") { ps[0] = ext(pts[0], v0, WV); pp[0] = ext(pts[0], v0, -WV); }
      if (z === "cerrada") { ps[n] = ext(pts[n], v1, WV); pp[n] = ext(pts[n], v1, -WV); }
      const lin = (q, cls, extra) => '<polyline class="' + cls + '" points="' + P(q) + '"' + extra + "/>";
      return lin(ps, "dg-wall-edge", sw(an + 2 * WV + 2)) + lin(ps, "dg-wall", sw(an + 2 * WV)) + lin(ps, "dg-joint", sw(an + 2 * WV)) +
        lin(pp, "dg-floor-l", sw(ang)) + lin(pp, "dg-grid-l", sw(ang) + ' stroke="url(#' + gridId + ')"') + (mark ? lin(pts, "dg-mark dg-mark-line", sw(an - 4)) : "");
    };
    // The doors of a room: on each edge of its squares that faces outside, if there is a door or an exit there, or if a
    // corridor or stairs go out from there. For each one: the middle point of the edge and which way the wall runs ([x, y, px, py]).
    const doorsOf = (el) => {
      const theirs = new Set(el.celdas.map(([x, y]) => x + "," + y)), out = [];
      for (const [x, y] of el.celdas) for (let d = 0; d < 4; d++) {
        const v = DIR[d], nx = x + v[0], ny = y + v[1];
        if (theirs.has(nx + "," + ny)) continue;
        const pt = [(x + 0.5) * C + (v[0] * C) / 2, (y + 0.5) * C + (v[1] * C) / 2];
        const comesOut = map.elementos.some((o) => o.celdas[0][0] === nx && o.celdas[0][1] === ny && ((o.tipo === "pasillo" && o.d0 === d) || (o.tipo === "escalera" && !o.llegada && o.d === d)));
        if (openItems.has(P([pt])) || comesOut) out.push([pt[0], pt[1], -v[1], v[0]]);
      }
      return out;
    };
    // An irregular room (cave) is smaller than its box: its outline is stretched to each door (the nearest point becomes
    // the whole edge of the door). Otherwise, a long joining stretch came out of the door, and it looked like one more corridor (next
    // to other corridors, as if it ran right along them).
    const upToDoors = (poly, doors) => {
      const taken = new Map();
      for (const [x, y, px, py] of doors) {
        let best = -1, dm = Infinity;
        poly.forEach(([a, b], i) => { const dd = (a - x) ** 2 + (b - y) ** 2; if (!taken.has(i) && dd < dm) { dm = dd; best = i; } });
        if (best < 0) break;
        const h = C / 2, p1 = [x - px * h, y - py * h], p2 = [x + px * h, y + py * h], prev = poly[(best + poly.length - 1) % poly.length];
        const d1 = (p1[0] - prev[0]) ** 2 + (p1[1] - prev[1]) ** 2, d2 = (p2[0] - prev[0]) ** 2 + (p2[1] - prev[1]) ** 2;
        taken.set(best, d1 <= d2 ? [p1, p2] : [p2, p1]);
      }
      return poly.flatMap((q, i) => taken.get(i) || [q]);
    };
    // Rooms
    for (const el of map.elementos.filter((e) => e.tipo === "sala")) {
      const b = DG.box(el), bx = b.x * C, by = b.y * C, bw = b.w * C, bh = b.h * C, L = local(el, bx, by, bw, bh), outline = DG.silhouette(el.forma, el.id);
      const ecx = bx + bw / 2, ecy = by + bh / 2;
      const poly = outline.ellipse ? null : outline.irregular ? upToDoors(outline.puntos.map(([u, v]) => L(u, v)), doorsOf(el)) : outline.puntos.map(([u, v]) => L(u, v));
      if (outline.ellipse) insideOf[el.id] = (px, py) => ((px - ecx) / (bw / 2)) ** 2 + ((py - ecy) / (bh / 2)) ** 2 <= 1;
      else {
        insideOf[el.id] = (px, py) => {
          let d = false;
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const [xi, yi] = poly[i], [xj, yj] = poly[j];
            if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) d = !d;
          }
          return d;
        };
      }
      let sh;
      if (cave) {
        const pc = outline.ellipse ? Array.from({ length: 20 }, (_, i) => [ecx + (bw / 2) * Math.cos((i * Math.PI) / 10), ecy + (bh / 2) * Math.sin((i * Math.PI) / 10)]) : poly;
        const d = curve(splitText(pc, true, (x, y, nx, ny) => { const r = noise(x, y) * C * 0.15; return [x + nx * r, y + ny * r]; }), true);
        sh = (cls, extra) => '<path class="' + cls + '" d="' + d + '"' + extra + "/>";
      } else if (outline.ellipse) sh = (cls, extra) => '<ellipse class="' + cls + '" cx="' + f(ecx) + '" cy="' + f(ecy) + '" rx="' + f(bw / 2) + '" ry="' + f(bh / 2) + '"' + extra + "/>";
      else { const pts = P(poly); sh = (cls, extra) => '<polygon class="' + cls + '" points="' + pts + '"' + extra + "/>"; }
      const measure = (el.ancho === el.alto ? dungeonMeters(el.ancho, escM) + " m" : dungeonMeters(el.ancho, escM) + "×" + dungeonMeters(el.alto, escM) + " m");
      floor(el).p += '<g class="dg-el dg-room' + states(el) + '"' + atEl(el.id) + '><title>' + esc(el.etiqueta + ": " + el.forma + ", " + measure + (el.superpone ? " " + T("app.overlaps") : "") + pointsTitle(el)) + "</title>" +
        area(sh, off(el)) + sh("dg-mark dg-mark-area", "") + caption(el, ecx, ecy) + "</g>";
    }
    // If the outline of a room (triangle, pentagon, cave…) does not reach where the door is, a short stretch of corridor is drawn
    // to join them. `px, py`: point on the edge of the square; `v`: which way the room is entered.
    const connector = (px, py, v, ap) => {
      const id = roomAt[Math.floor((px + (v[0] * C) / 2) / C) + "," + Math.floor((py + (v[1] * C) / 2) / C)], inner = insideOf[id];
      if (!inner) return;
      for (let t = 0; t <= C * 8; t += 1) {
        if (!inner(px + v[0] * (t + 0.5), py + v[1] * (t + 0.5))) continue;
        if (t < 2) return;
        const pz = segment([[px, py], ext([px, py], v, t)], [-v[0], -v[1]], v, C * (cave ? 0.55 : 0.6), ap);
        layers[ap].p += cave ? pz : '<g class="dg-connector">' + pz + "</g>";
        return;
      }
    };
    for (const q of map.salidas) { const v = DIR[q.d]; connector((q.x + 0.5) * C - (v[0] * C) / 2, (q.y + 0.5) * C - (v[1] * C) / 2, [-v[0], -v[1]], ""); }
    for (const q of map.puertas) {
      const v = DIR[(q.d + 2) % 4], px = (q.x + 0.5) * C - (v[0] * C) / 2, py = (q.y + 0.5) * C - (v[1] * C) / 2;
      connector(px, py, [-v[0], -v[1]], off(q));
      connector(px, py, v, off(q));
    }
    // Are the element `el` (in its square `[x, y]`) and what is on the other side of its edge toward `d` really joined? Yes if what is
    // there was placed going out through that edge (a corridor or stairs that start there), if one of the two is a corridor that was cut
    // right against the other, or if either was arranged by hand. A door or an exit on that edge also joins them (`segment` looks at that).
    // Otherwise, they only touch: a dead-end corridor that ends against a room is not drawn as if it went into it.
    const byId = new Map(map.elementos.map((e) => [e.id, e]));
    const joined = (el, [x, y], d, collides) => {
      const v = DIR[d], gx = x + v[0], gy = y + v[1], o = byId.get(busy[gx + "," + gy]);
      if (!o || collides || el.movido || o.movido) return true;
      const starts = o.celdas[0][0] === gx && o.celdas[0][1] === gy;
      if (starts && ((o.tipo === "pasillo" && o.d0 === d) || (o.tipo === "escalera" && !o.llegada && o.d === d))) return true;
      const u = o.celdas[o.celdas.length - 1];
      return !!o.choca && o.tipo === "pasillo" && u[0] === gx && u[1] === gy && o.d1 === (d + 2) % 4;
    };
    // The segments of the same corridor (see N.dungeon.firstSegment) carry the name only once, in the middle square of what
    // is seen of the whole corridor, and its length is that of the whole corridor.
    const segments = new Map();
    for (const el of map.elementos.filter((e) => e.tipo === "pasillo")) {
      const r = DG.firstSegment(map, el).id;
      if (!segments.has(r)) segments.set(r, []);
      segments.get(r).push(el);
    }
    const nameIn = new Map(), lengthOf = new Map();
    for (const els of segments.values()) {
      const all = els.flatMap((e) => e.celdas.map((c) => [e, c])), [owner, cell] = all[Math.floor((all.length - 1) / 2)];
      nameIn.set(owner.id, cell);
      for (const e of els) lengthOf.set(e.id, all.length);
    }
    // Corridors: from edge to edge through the centers of their squares
    for (const el of map.elementos.filter((e) => e.tipo === "pasillo")) {
      const cs = el.celdas.map(([x, y]) => [(x + 0.5) * C, (y + 0.5) * C]), a = DIR[el.d0], z = DIR[el.d1];
      const m = nameIn.get(el.id) || el.celdas[Math.floor((el.celdas.length - 1) / 2)];
      const pts = [ext(cs[0], a, -C / 2), ...cs, ext(cs[cs.length - 1], z, C / 2)];   // with the centers, so a one-square corridor that turns does not come out diagonal
      const closes = [false, !joined(el, el.celdas[el.celdas.length - 1], el.d1, el.choca || /acort|shorten/.test(el.aviso || ""))];
      floor(el).p += '<g class="dg-el dg-corridor' + states(el) + '"' + atEl(el.id) + '><title>' + esc(T("app.m_corridor", { label: el.etiqueta, x: (lengthOf.get(el.id) || el.celdas.length) * 3, x2: (el.superpone ? " " + T("app.overlaps") : ""), pointsTitle: pointsTitle(el) })) + "</title>" +
        segment(pts, [-a[0], -a[1]], z, C * (cave ? 0.78 : 1), off(el), true, closes) + caption(el, (m[0] + 0.5) * C, (m[1] + 0.5) * C, true, "", !nameIn.has(el.id)) + "</g>";
    }
    // Stairs: a straight stretch with steps from side to side
    // ↑ if it goes up a level, ↓ if it goes down (the arrival one, the reverse of the one that was crossed); without an arrow if the level does not change.
    const stairsArrow = (el) => {
      const s = el.sentido || (el.conecta && (() => { const o = DG.find(App.game.datos, el.conecta.mapa); return o ? ((o.nivel || 0) < (map.nivel || 0) ? "baja" : "sube") : null; })());
      return s === "sube" ? " ↑" : s === "baja" ? " ↓" : "";
    };
    for (const el of map.elementos.filter((e) => e.tipo === "escalera")) {
      const [x, y] = el.celdas[0], cx = (x + 0.5) * C, cy = (y + 0.5) * C, v = DIR[el.d], p = DIR[(el.d + 1) % 4], an = C * (cave ? 0.78 : 1);
      let treads = "";
      for (let k = -3; k <= 3; k++) { const ox = cx + (v[0] * k * C) / 7, oy = cy + (v[1] * k * C) / 7; treads += '<line class="dg-tread" x1="' + f(ox - p[0] * an * 0.46) + '" y1="' + f(oy - p[1] * an * 0.46) + '" x2="' + f(ox + p[0] * an * 0.46) + '" y2="' + f(oy + p[1] * an * 0.46) + '"/>'; }
      floor(el).p += '<g class="dg-el dg-stairs' + states(el) + '"' + atEl(el.id) + '><title>' + esc(T("app.stairs_3", { label: el.etiqueta, pointsTitle: pointsTitle(el) })) + "</title>" +
        // `suelta` (in an interior plan): in the corner of a room, without walls; only the background and the steps.
        (el.suelta ? '<rect class="dg-step-bg" x="' + f(x * C + 2) + '" y="' + f(y * C + 2) + '" width="' + f(C - 4) + '" height="' + f(C - 4) + '" rx="2"/><rect class="dg-mark" x="' + f(x * C) + '" y="' + f(y * C) + '" width="' + f(C) + '" height="' + f(C) + '"/>'
          : segment([ext([cx, cy], v, -C / 2), ext([cx, cy], v, C / 2)], [-v[0], -v[1]], v, an, off(el), true, [!!el.llegada && !joined(el, el.celdas[0], (el.d + 2) % 4), !joined(el, el.celdas[0], el.d)])) + treads + caption(el, cx, cy, true, stairsArrow(el)) + "</g>";
    }
    const V = layers[""], A = layers[" dg-dimmed"];
    s += V.r + V.o + V.p + (A.p ? '<g class="dg-dimmed">' + A.r + A.o + A.p + A.t + "</g>" : "") + V.t;
    // Doors: a leaf across the edge through which the square is entered
    const mark = (x, y, d, className) => {
      const [cx, cy] = edge(x, y, d), lg = C * (cave ? 0.4 : 0.5), gr = C * 0.2, horiz = DIR[d][1] !== 0;
      const ww = horiz ? lg : gr, hh = horiz ? gr : lg;
      return '<rect class="' + className + '" x="' + f(cx - ww / 2) + '" y="' + f(cy - hh / 2) + '" width="' + f(ww) + '" height="' + f(hh) + '" rx="1.5"/>';
    };
    // Each door can be chosen (requested by the player, 2026-12-13): an invisible box larger than the leaf, so it is easy to tap.
    const psel = !op.compact && App.dg && App.dg.psel;
    for (const q of map.puertas) {
      if (q.abertura) continue;   // (an opening is a way through without a door)
      const leaf = mark(q.x, q.y, (q.d + 2) % 4, "dg-door" + (q.secreta ? " dg-secret" : "") + off(q));
      if (op.compact) { s += leaf; continue; }
      const k = q.x + "," + q.y + "," + q.d, [bx, by] = edge(q.x, q.y, (q.d + 2) % 4), horiz = DIR[q.d][1] !== 0, tw = horiz ? C * 0.8 : C * 0.5, th = horiz ? C * 0.5 : C * 0.8;
      s += '<g data-dg-door="' + k + '" tabindex="0" class="dg-door-g' + (psel === k ? " dg-sel" : "") + '"><title>' + (q.secreta ? T("app.secret_door") : T("app.door")) + " " + T("app.tap_to_select_it") + "</title>" + leaf +
        '<rect class="dg-door-touch" x="' + f(bx - tw / 2) + '" y="' + f(by - th / 2) + '" width="' + f(tw) + '" height="' + f(th) + '"/></g>';
    }
    // Unused exits (click = the next roll goes out from there); the chosen one carries a larger circle
    for (const q of map.salidas) {
      const current = q.x === map.cursor.x && q.y === map.cursor.y;
      const v = DIR[q.d], cx = (q.x + 0.5) * C - v[0] * C / 2, cy = (q.y + 0.5) * C - v[1] * C / 2;
      const tt = (q.secreta ? T("app.secret_passage_2") + " " : "") + (q.grupo ? T("app.unexplored_tap_to_see_what_is_there") + (current ? " " + T("app.the_next_one_the_buttons_will_use") : "") : current ? T("app.the_next_roll_carries_on_through_here") : T("app.unexplored_exit_click_so_that_the_next"));
      s += '<g' + (op.compact ? "" : ' data-dg-exit="' + q.id + '" tabindex="0"') + ' class="dg-exit' + (current ? " dg-current" : "") + (q.secreta ? " dg-secret" : "") + '"><title>' + esc(tt) + "</title>" +
        '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + (current ? 10 : 8) + '"/>' +
        '<text x="' + f(cx) + '" y="' + f(cy) + '" text-anchor="middle" dominant-baseline="central">' + ["▲", "▶", "▼", "◀"][q.d] + "</text></g>";
    }
    // The player's tokens (on top of everything).
    s += tokensSvg(map.fichas, C, App.dg && App.dg.fsel, op.compact);
    const street = style === "interior" && map.puertas.find((q) => q.calle);   // in an interior plan, the entrance is the street door
    if (street) { const v = DIR[street.d], [ex, ey] = edge(street.x, street.y, (street.d + 2) % 4); s += '<text class="dg-entry" x="' + f(ex + v[0] * C * 0.9) + '" y="' + f(ey + v[1] * C * 0.7 + 4) + '" text-anchor="middle">' + T("app.entrance") + "</text>"; }
    else if (!map.base && style !== "interior") s += '<text class="dg-entry" x="' + f(0.5 * C) + '" y="' + f(-0.12 * C - WV - (cave ? HV : 0) - 3) + '" text-anchor="middle">' + T("app.entrance") + "</text>";
    return s + "</svg>";
  }

  N.planDrawing = { SHEET_HELP, DG_C, dungeonScale, dungeonMeters, tokensSvg, dungeonPieces, dungeonPiecesPanelHtml,
    tokensPanelHtml, dungeonSvg };
})(Narrador);
