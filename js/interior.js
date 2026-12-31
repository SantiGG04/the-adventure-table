// Interior plan of a point of interest of a settlement (part 3 of the settlement plans, requested by the player,
// 2026-12-12). It belongs to the engine, not to a pack: the pack says which rooms each type of place has, how many by the size
// of the settlement, how large and whether there are other floors (`mapa.asentamiento.interiores`); here it only chooses among that, divides
// the building into adjoining rooms and places the doors and the stairs.
//
// It is saved as a dungeon plan (see js/dungeon.js), so it uses the same window, «You are here», the levels and
// Reveal / Hide: the ground floor plan carries `interior: { escala, tipo }` and `gen` (like a generated dungeon), with
// one group per room (except the entrance one, which is seen from the start). Each floor is a level (`base`, `nivel`).
//  - The silhouette follows that of the building on the settlement plan (its proportions and which way it faces the street); the size
//    comes from the sum of the rooms (`medidas`: how many squares a large, a medium and a small one have).
//  - The rooms are rectangles that fill the building (it is split in two over and over); the doors join each one with
//    another one already reachable (a tree from the entrance), at a random square of the edge they share.
//  - The stairs stay in a corner of a room (`suelta`: they are drawn without walls), in the same square on both floors.
(function (N) {
  "use strict";

  const T = N.language.t;
  const I = {};
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const chance = (n) => N.utils.random(n);
  const prob = (p) => p > 0 && chance(10000) <= Math.round(p * 10000);
  const between = (a, b) => (b <= a ? a : a + chance(b - a + 1) - 1);
  const shuffle = (xs) => { for (let i = xs.length - 1; i > 0; i--) { const j = chance(i + 1) - 1; [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };
  const MIN = 2;   // minimum side of a room, in squares

  // «3-5» → [3, 5]; «2» → [2, 2].
  I.range = function (t) {
    const m = /^\s*(-?\d+)\s*(?:-\s*(-?\d+))?\s*$/.exec(String(t === undefined || t === null ? "" : t));
    if (!m) return [1, 1];
    const a = Number(m[1]), b = m[2] === undefined ? a : Number(m[2]);
    return [Math.min(a, b), Math.max(a, b)];
  };

  // The recipe of a type of place (or that of `defecto`, if the type has none).
  I.recipe = function (cfg, type) {
    const t = (cfg && cfg.tipos) || {};
    return t[type] || t[cfg && cfg.defecto] || null;
  };

  // Which rooms go on a floor: those of `siempre` (in order) and, until the amount is reached (its range plus the adjustment by
  // settlement size), random ones from `pueden` (those that do not say `varias` come up only once). Returns [{ nombre, tamano }].
  function chooseFloor(p, adjustment) {
    const [a, b] = I.range(p.cantidad === undefined ? (p.siempre || []).length || 1 : p.cantidad);
    const n = Math.max(1, between(a, b) + (adjustment || 0));
    const out = (p.siempre || []).slice(0, n).map((h) => ({ nombre: String(h.nombre || ""), tamano: h.tamano || "mediana" }));
    let rest = (p.pueden || []).slice();
    while (out.length < n && rest.length) {
      const h = rest[chance(rest.length) - 1];
      out.push({ nombre: String(h.nombre || ""), tamano: h.tamano || "mediana" });
      if (!h.varias) rest = rest.filter((x) => x !== h);
    }
    return out;
  }

  // The floors of the building: [{ nivel, rooms }], the ground floor first. `size`: that of the settlement (for `ajuste`).
  I.choose = function (cfg, recipe, sizeId) {
    const aj = Number(((cfg && cfg.ajuste) || {})[sizeId]) || 0;
    const floors = [{ nivel: 0, rooms: chooseFloor(recipe, aj) }];
    for (const p of recipe.pisos || []) {
      const level = Math.round(Number(p.nivel)) || 0;
      if (!level || floors.some((x) => x.nivel === level) || !prob(Number(p.prob) || 0)) continue;
      const hs = chooseFloor(p, aj);
      if (hs.length) floors.push({ nivel: level, rooms: hs });
    }
    return floors;
  };

  // Which way a building of the settlement plan faces the street: the side with the most street or plaza squares next to it (0 up,
  // 1 right, 2 down, 3 left). Without a plan, down.
  I.front = function (plan, e) {
    if (!plan || !e || !Array.isArray(plan.celdas)) return 2;
    const get = (x, y) => (plan.celdas[y] || "").charAt(x);
    const tally = [0, 0, 0, 0];
    for (let i = 0; i < e.w; i++) { if ("=o".includes(get(e.x + i, e.y - 1) || "-")) tally[0]++; if ("=o".includes(get(e.x + i, e.y + e.h) || "-")) tally[2]++; }
    for (let j = 0; j < e.h; j++) { if ("=o".includes(get(e.x - 1, e.y + j) || "-")) tally[3]++; if ("=o".includes(get(e.x + e.w, e.y + j) || "-")) tally[1]++; }
    let best = 2;
    for (const d of [2, 1, 3, 0]) if (tally[d] > tally[best]) best = d;
    return best;
  };

  // Measures of the building (in squares of the interior) for an area `area` with the proportions of `w` × `h`, and room for `n` rooms.
  I.measures = function (area, w, h, n) {
    const r = Math.max(0.34, Math.min(3, (Number(w) || 1) / (Number(h) || 1)));
    let W = Math.max(MIN, Math.round(Math.sqrt(area * r))), H = Math.max(MIN, Math.round(area / W));
    // So that they all fit (each one of at least MIN × MIN).
    while (Math.floor(W / MIN) * Math.floor(H / MIN) < n) { if (W / r <= H) W++; else H++; }
    return { W, H };
  };

  // Divides the rectangle { x, y, w, h } among the `items` (with `peso`), over and over in two, along the longest side.
  // Returns [{ item, x, y, w, h }]; those that do not fit (sides shorter than MIN) are left out.
  I.splitText = function (rect, items) {
    const out = [];
    const rec = (r, xs) => {
      if (!xs.length) return;
      if (xs.length === 1) { out.push(Object.assign({ item: xs[0] }, r)); return; }
      const total = xs.reduce((s, x) => s + x.peso, 0);
      // Two consecutive groups with weights as similar as possible.
      let k = 1, acc = 0, best = Infinity;
      for (let i = 1; i < xs.length; i++) { acc += xs[i - 1].peso; const d = Math.abs(total / 2 - acc); if (d < best) { best = d; k = i; } }
      const a = xs.slice(0, k), b = xs.slice(k), pa = a.reduce((s, x) => s + x.peso, 0) / total;
      const len = r.w >= r.h ? "w" : "h", sides = r.w === r.h ? (prob(0.5) ? ["w", "h"] : ["h", "w"]) : [len, len === "w" ? "h" : "w"];
      for (const side of sides) {
        const L = r[side];
        if (L < 2 * MIN) continue;
        // At random, the first group goes on the top (or left) side or on the other one.
        const [g1, g2, p1] = prob(0.5) ? [a, b, pa] : [b, a, 1 - pa];
        const cut = Math.max(MIN, Math.min(L - MIN, Math.round(L * p1)));
        const [r1, r2] = side === "w"
          ? [{ x: r.x, y: r.y, w: cut, h: r.h }, { x: r.x + cut, y: r.y, w: r.w - cut, h: r.h }]
          : [{ x: r.x, y: r.y, w: r.w, h: cut }, { x: r.x, y: r.y + cut, w: r.w, h: r.h - cut }];
        rec(r1, g1); rec(r2, g2);
        return;
      }
      out.push(Object.assign({ item: xs[0] }, r));   // it cannot be split any more: the others do not fit
    };
    rec(rect, items);
    return out;
  };

  const cellsOf = (r) => { const c = []; for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) c.push([r.x + i, r.y + j]); return c; };
  // The edge two rectangles share: the squares of `b` next to `a` and which way you go from `a` to `b`.
  function sharedEdge(a, b) {
    const res = [];
    if (a.x + a.w === b.x || b.x + b.w === a.x) {
      const d = a.x + a.w === b.x ? 1 : 3, x = d === 1 ? b.x : b.x + b.w - 1;
      for (let y = Math.max(a.y, b.y); y < Math.min(a.y + a.h, b.y + b.h); y++) res.push({ x, y, d });
    } else if (a.y + a.h === b.y || b.y + b.h === a.y) {
      const d = a.y + a.h === b.y ? 2 : 0, y = d === 2 ? b.y : b.y + b.h - 1;
      for (let x = Math.max(a.x, b.x); x < Math.min(a.x + a.w, b.x + b.w); x++) res.push({ x, y, d });
    }
    return res;
  }
  // Prefers a square that is not the end of the edge (doors in the corner look odd), if there is one.
  const oneOnEdge = (bs) => { const middle = bs.length > 2 ? bs.slice(1, -1) : bs; return middle[chance(middle.length) - 1]; };

  // Does the rectangle touch side `d` of the W × H building?
  const touchesSide = (r, d, W, H) => (d === 0 ? r.y === 0 : d === 1 ? r.x + r.w === W : d === 2 ? r.y + r.h === H : r.x === 0);

  // Builds the plans. `op`: { nombre, lugar (id), cfg (the pack's interiors), tipo, tamano (of the settlement), w, h (of the
  // building on the settlement plan), front }. Returns { raiz, pisos, rooms: [{ mapa, el, g, nombre, tamano,
  // medidas, entrada }] } (the rooms in the order of their groups, the entrance one first, without a group) or null if there is no recipe.
  I.generate = function (data, op) {
    const DG = N.dungeon, cfg = op.cfg || {}, recipe = I.recipe(cfg, op.tipo);
    if (!DG || !recipe) return null;
    const sizes = Object.assign({ grande: 20, mediana: 12, chica: 6 }, cfg.medidas || {});
    const weight = (t) => Math.max(MIN * MIN, Number(sizes[t]) || Number(sizes.mediana) || 12);
    const floors = I.choose(cfg, recipe, op.tamano);
    const groundPlan = floors[0].rooms;
    const area = groundPlan.reduce((s, h) => s + weight(h.tamano), 0);
    const { W, H } = I.measures(area, op.w, op.h, Math.max(...floors.map((p) => p.rooms.length)));
    const front = [0, 1, 2, 3].includes(op.front) ? op.front : 2;
    const scale = Number(cfg.escala) || 1.5;
    const root = DG.createNew(data, op.nombre, op.lugar);
    root.interior = { escala: scale, tipo: String(op.tipo || "") };
    const groups = [], rooms = [];
    const maps = { 0: root };
    const stairs = [];   // { x, y, nivel } already used by other stairs

    // One floor: it splits it, chooses the room you arrive at (that of the street on the ground floor; that of the stairs above or
    // below), places the doors and leaves the groups. `arrival`: { x, y } (the stairs from the ground floor), or null.
    const buildFloor = (p, map, arrival, arrivalGroup) => {
      // Depending on how it is split, sometimes one does not fit (sides shorter than 2): it tries again, and keeps the one with the most rooms.
      let rects = null;
      for (let t = 0; t < 60 && !(rects && rects.length === p.rooms.length); t++) {
        const items = shuffle(p.rooms.map((h, i) => ({ h, i, peso: weight(h.tamano) }))).sort((a, b) => b.peso - a.peso + (t > 20 ? chance(9) - 5 : 0));
        const r = I.splitText({ x: 0, y: 0, w: W, h: H }, items);
        if (!rects || r.length > rects.length) rects = r;
      }
      // The first room of the list is the entrance one: it goes in the street (or stairs) rectangle most similar in size.
      const firstItem = rects.find((r) => r.item.i === 0) || rects[0];
      const candidates = rects.filter((r) => (arrival ? arrival.x >= r.x && arrival.x < r.x + r.w && arrival.y >= r.y && arrival.y < r.y + r.h : touchesSide(r, front, W, H)));
      if (candidates.length && !candidates.includes(firstItem)) {
        const other = candidates.slice().sort((a, b) => Math.abs(a.w * a.h - firstItem.item.peso) - Math.abs(b.w * b.h - firstItem.item.peso))[0];
        [other.item, firstItem.item] = [firstItem.item, other.item];
      }
      rects = rects.sort((a, b) => a.item.i - b.item.i);
      const rootRect = rects[0];
      // The elements (rooms), in the order of the list.
      const repeatedOnes = {};
      for (const r of rects) repeatedOnes[r.item.h.nombre] = (repeatedOnes[r.item.h.nombre] || 0) + 1;
      const seenSoFar = {};
      for (const r of rects) {
        const nm = r.item.h.nombre;
        seenSoFar[nm] = (seenSoFar[nm] || 0) + 1;
        r.etiqueta = repeatedOnes[nm] > 1 ? nm + " " + seenSoFar[nm] : nm;
        r.el = { id: map.sig++, tipo: "sala", forma: "rectangular", ancho: r.w, alto: r.h, d: 2, celdas: cellsOf(r), etiqueta: r.etiqueta, superpone: false };
        map.elementos.push(r.el);
      }
      // Tree of doors from the arrival one: each new room is joined to one already reached that it shares an edge with.
      const reached = [rootRect], missingOnes = rects.slice(1), parentItem = new Map();
      while (missingOnes.length) {
        const couples = [];
        for (const b of missingOnes) for (const a of reached) { const bs = sharedEdge(a, b); if (bs.length) couples.push({ a, b, bs }); }
        if (!couples.length) break;   // should not happen: the rectangles fill the building
        const par = couples[chance(couples.length) - 1];
        parentItem.set(par.b, par);
        reached.push(par.b);
        missingOnes.splice(missingOnes.indexOf(par.b), 1);
      }
      // What was not reached (should not happen) is removed.
      for (const r of missingOnes) map.elementos.splice(map.elementos.indexOf(r.el), 1);
      // The groups, in the order they were reached (so they are revealed from the entrance inwards).
      if (arrivalGroup) { rootRect.el.g = arrivalGroup.id; arrivalGroup.els.push(rootRect.el); }
      rooms.push({ mapa: map, el: rootRect.el, g: arrivalGroup ? arrivalGroup.id : 0, nombre: rootRect.etiqueta, tamano: rootRect.item.h.tamano, entrada: !arrivalGroup, nivel: p.nivel });
      for (const r of reached.slice(1)) {
        const { a, bs } = parentItem.get(r), q = oneOnEdge(bs);
        const g = { id: groups.length + 1, mapa: map.id, x: q.x, y: q.y, d: q.d, de: a.el.id, fin: map.id, lineas: [], rastro: null, sugerencias: [], visto: false, els: [] };
        groups.push(g);
        r.el.g = g.id;
        g.els.push(r.el);
        // (As in the dungeons: the door goes in the square of one side and `d` faces the other.)
        map.puertas.push({ x: q.x, y: q.y, d: (q.d + 2) % 4, g: g.id });
        rooms.push({ mapa: map, el: r.el, g: g.id, nombre: r.etiqueta, tamano: r.item.h.tamano, entrada: false, nivel: p.nivel });
      }
      return rects.filter((r) => !missingOnes.includes(r));
    };

    // Ground floor; the street door, in the middle of the street side of the entrance room.
    const rb = buildFloor(floors[0], root, null, null);
    const ent = rb[0], side = [];
    for (let i = 0; i < ent.w; i++) for (let j = 0; j < ent.h; j++) {
      const x = ent.x + i, y = ent.y + j;
      if ((front === 0 && y === 0) || (front === 2 && y === H - 1) || (front === 1 && x === W - 1) || (front === 3 && x === 0)) side.push({ x, y });
    }
    const pc = side.length ? side[Math.floor((side.length - 1) / 2)] : { x: ent.x, y: ent.y + ent.h - 1 };
    root.puertas.push({ x: pc.x, y: pc.y, d: front, calle: true });
    root.cursor = { x: pc.x, y: pc.y, d: (front + 2) % 4 };

    // The other floors: stairs in a corner of a room on the ground floor (not the entrance one, if there is another), in a
    // square free of doors and other stairs; above (or below) they fall in the same square.
    for (const p of floors.slice(1)) {
      const withDoor = (x, y) => root.puertas.some((q) => (q.x === x && q.y === y) || (q.x + DIR[q.d][0] === x && q.y + DIR[q.d][1] === y));
      const corners = [];
      for (const r of rb.length > 1 ? rb.slice(1) : rb) {
        for (const [x, y] of [[r.x, r.y], [r.x + r.w - 1, r.y], [r.x, r.y + r.h - 1], [r.x + r.w - 1, r.y + r.h - 1]]) {
          if (withDoor(x, y) || stairs.some((e) => Math.abs(e.x - x) + Math.abs(e.y - y) < 2)) continue;
          // The stairs face the inside of the room (along the longest side).
          const d = r.w >= r.h ? (x === r.x ? 1 : 3) : (y === r.y ? 2 : 0);
          corners.push({ x, y, d, r });
        }
      }
      if (!corners.length) continue;
      const e = corners[chance(corners.length) - 1];
      stairs.push({ x: e.x, y: e.y });
      const name = String(op.nombre || "").trim() + " · " + I.floorName(p.nivel);
      const mp = DG.createNew(data, name);
      mp.base = root.id;
      mp.nivel = p.nivel;
      maps[p.nivel] = mp;
      const tagText = T("dungeon.rcs")[2] + stairs.length;
      const below = { id: root.sig++, tipo: "escalera", celdas: [[e.x, e.y]], d: e.d, etiqueta: tagText, superpone: false, suelta: true };
      if (e.r.el.g) below.g = e.r.el.g;
      root.elementos.push(below);
      const g = { id: groups.length + 1, mapa: root.id, x: e.x + DIR[e.d][0], y: e.y + DIR[e.d][1], d: e.d, de: below.id, fin: mp.id, lineas: [], rastro: null, sugerencias: [], visto: false, els: [] };
      groups.push(g);
      const above = { id: mp.sig++, tipo: "escalera", celdas: [[e.x, e.y]], d: e.d, etiqueta: tagText, superpone: false, suelta: true, llegada: true, g: g.id };
      mp.elementos.push(above);
      g.els.push(above);
      below.conecta = { mapa: mp.id, el: above.id };
      above.conecta = { mapa: root.id, el: below.id };
      buildFloor(p, mp, { x: e.x, y: e.y }, g);
      // The arrival stairs go before the room (so «You are here» stays in the room).
      mp.elementos.splice(mp.elementos.indexOf(above), 1);
      mp.elementos.unshift(above);
      mp.cursor = { x: e.x, y: e.y, d: e.d };
    }
    for (const m of Object.values(maps)) { m.salidas = []; m.historial = []; m.cambios = (m.cambios || 0) + 1; }
    root.gen = { grupos: groups.map(({ els, ...g }) => g), ver: false };
    DG.state(data).actual = root.id;
    root.aqui = { mapa: root.id, el: rb[0].el.id };
    const meters = (el) => { const f = (n) => N.language.decimal(Math.round(n * scale * 10) / 10); return f(el.ancho) + " × " + f(el.alto) + " m"; };
    // The rooms in the order of their groups (the entrance one first).
    rooms.sort((a, b) => a.g - b.g);
    for (const h of rooms) h.medidas = meters(h.el);
    return { raiz: root, pisos: Object.keys(maps).length, rooms };
  };

  I.floorName = function (n) {
    return n === 0 ? T("interior.ground_floor") : n === 1 ? T("interior.upper_floor") : n > 1 ? T("interior.floor", { n }) : n === -1 ? T("interior.basement") : T("interior.basement_2", { x: -n });
  };

  // Is the plan (or its ground floor) the interior of a place?
  I.is = function (data, map) {
    const r = map && N.dungeon && N.dungeon.root(data, map);
    return !!(r && r.interior);
  };

  // The interior plan of a place (the ground floor), or null.
  I.ofPlace = function (data, placeId) {
    if (!N.dungeon || !placeId) return null;
    return N.dungeon.state(data).mapas.find((m) => m.interior && !m.base && m.lugar === placeId) || null;
  };

  // Deletes the interior plan of a place (with its floors). Returns how many plans were deleted.
  I.remove = function (data, placeId) {
    const r = I.ofPlace(data, placeId);
    if (!r) return 0;
    const st = N.dungeon.state(data), before = st.mapas.length;
    st.mapas = st.mapas.filter((m) => m.id !== r.id && m.base !== r.id);
    if (!st.mapas.some((m) => m.id === st.actual)) st.actual = st.mapas.length ? st.mapas[st.mapas.length - 1].id : null;
    return before - st.mapas.length;
  };

  N.interior = I;
})(window.Narrador = window.Narrador || {});
