// Map of a dungeon: a grid of squares (in the book's dungeon, 1 square = 3 m) where rooms, corridors and
// stairs grow as they are rolled. It belongs to the engine, not to a pack: the pack says WHAT is placed (shape, measures, exits,
// turns) with the `colocar` step; here squares are only laid out. Nothing here decides results: it rolls no dice.
//
// It is saved in `game.datos.mazmorras` → { actual: id, mapas: [map] }. Each map:
//   { id, nombre, cursor: {x, y, d}, elementos: [...], salidas: [...], puertas: [...], sig, historial }
//  - `d` is the direction: 0 = up, 1 = right, 2 = down, 3 = left (and it grows downwards).
//  - the `cursor` is the square where the next thing will start (and which way it faces): it comes from the last exit used.
//  - `salidas` are the unused doors: the square outside the wall (x, y) and which way they lead out (d).
//  - `elementos`: sala { forma, ancho, alto, d, celdas }, pasillo { celdas, d0, d1 } or escalera { celdas, d, conecta }.
//  - Levels: each level of a dungeon is a separate map. The one of the entrance level has no `base`; the others have
//    `base` (the id of the entrance map) and `nivel` (−1 = one level down, +1 = one up). Stairs that change level
//    carry `conecta: { mapa, el }` (the plan and the stairs on the other side), and the arrival ones, the same in reverse.
(function (N) {
  "use strict";

  const T = N.language.t;
  const M = {};
  M.DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const DIR = M.DIR;
  const MAX_SIDE = 30, MAX_HISTORY = 25;
  const mod4 = (n) => ((n % 4) + 4) % 4;
  const whole = (v, min, max) => { const n = Math.round(Number(v)); return Math.min(max, Math.max(min, Number.isFinite(n) ? n : min)); };
  const key = (x, y) => x + "," + y;

  M.state = function (data) {
    if (!data.mazmorras) data.mazmorras = { actual: null, mapas: [] };
    return data.mazmorras;
  };

  // A new map (it becomes the current one). The entrance is at (0, 0) and you enter facing down.
  M.createNew = function (data, name, placeId) {
    const st = M.state(data);
    const id = "mz" + (st.mapas.reduce((m, x) => Math.max(m, Number(String(x.id).slice(2)) || 0), 0) + 1);
    const map = { id, nombre: String(name || "").trim() || T("dungeon.dungeon", { x: (st.mapas.length + 1) }), cursor: { x: 0, y: 0, d: 2 }, elementos: [], salidas: [], puertas: [], sig: 1, historial: [], tramos: 1 };
    if (placeId) map.lugar = placeId;
    st.mapas.push(map);
    st.actual = id;
    return map;
  };

  const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

  // The map of a place (the sheet of a dungeon). If no map is tied to that place but there is one without a place with the same
  // name (the one opened by «New dungeon» before the place was written down), it is tied to it. Without `create`, it returns null if there is none.
  M.ofPlace = function (data, el, create) {
    const st = M.state(data);
    // (The interior plan of a point of interest, see js/interior.js, is not the plan of its place as a dungeon.)
    let m = st.mapas.find((x) => x.lugar === el.id && !x.interior);
    if (!m) { m = st.mapas.find((x) => !x.lugar && !x.interior && norm(x.nombre) === norm(el.nombre)); if (m) m.lugar = el.id; }
    if (!m && create) m = M.createNew(data, el.nombre, el.id);
    return m || null;
  };

  // When the last thing mentioned changes to a place that has its map, the rolls move to that map (so, with several dungeons,
  // each one gets its own). `mentionedItems` are the list items that are «the last one» of each; `isDungeon(el)` says which are dungeons (those open their map if they do not have it yet).
  M.sync = function (data, mentionedItems, isDungeon) {
    const st = M.state(data);
    for (const el of mentionedItems) {
      const m = el && M.ofPlace(data, el, !!(isDungeon && isDungeon(el)));
      if (!m) continue;
      if (st.visto !== el.id) {
        st.visto = el.id;
        const cur = M.find(data, st.actual);
        if (!(cur && cur.base === m.id)) st.actual = m.id;   // if you are already on another level of that dungeon, you stay there
      }
      return m;
    }
    return null;
  };

  // When undoing a generated map: it removes the plans born in that batch (and their levels), except those of a dungeon that was kept.
  M.removeGenerated = function (data, batch, placeExists) {
    const st = M.state(data);
    const outOnes = new Set(st.mapas.filter((m) => m.generado === batch && !(m.lugar && placeExists(m.lugar))).map((m) => m.id));
    if (!outOnes.size) return 0;
    st.mapas = st.mapas.filter((m) => !outOnes.has(m.id) && !outOnes.has(m.base));
    if (!M.find(data, st.actual)) st.actual = st.mapas.length ? st.mapas[st.mapas.length - 1].id : null;
    return outOnes.size;
  };

  M.find = function (data, id) { return M.state(data).mapas.find((m) => m.id === id) || null; };

  // The map of the entrance level of the dungeon `map` belongs to, and all its levels (the entrance one first).
  M.root = function (data, map) { return (map && map.base && M.find(data, map.base)) || map; };
  M.levels = function (data, map) {
    const r = M.root(data, map);
    return r ? [r, ...M.state(data).mapas.filter((m) => m.base === r.id)] : [];
  };
  // How many rooms the dungeon of this plan has, on all its levels. With `seen`, without those not explored yet.
  M.countRooms = function (data, map, seenOnes) {
    return M.levels(data, map).reduce((n, m) => n + m.elementos.filter((e) => e.tipo === "sala" && !(seenOnes && M.isHidden(data, m, e, true))).length, 0);
  };
  M.levelName = function (n) { return n === 0 ? T("dungeon.entrance_level") : T("dungeon.level") + " " + (n > 0 ? "+" + n : "−" + -n); };

  // Some stairs (or whatever changes level) lead `change` levels up (+) or down (−) from `map`. What
  // follows is drawn on the plan of that level (it is opened if it does not exist; it becomes the current one), starting with
  // arrival stairs with their exit ahead. The levels share the grid (requested by the player, 2026-12-11): the arrival falls
  // right below (or above) the stairs that were crossed, facing the way you were going, and has the same name (E3 above, E3
  // below); if something is already drawn there, it goes to the nearest free square. Without stairs, it falls where the plan was going to continue.
  // The stairs just placed on `map`, if any, are joined to the arrival ones. Returns { mapa, nuevo } or null if `change` is 0.
  M.changeLevel = function (data, map, change) {
    const n = Math.round(Number(change)) || 0;
    if (!n || !map) return null;
    const st = M.state(data), root = M.root(data, map), level = (map.nivel || 0) + n;
    const latest = map.elementos[map.elementos.length - 1];
    const from = latest && latest.tipo === "escalera" && !latest.conecta ? latest : null;
    const ref = from ? { x: from.celdas[0][0], y: from.celdas[0][1], d: from.d } : Object.assign({}, map.cursor);
    let target = level === 0 ? root : st.mapas.find((m) => m.base === root.id && m.nivel === level);
    const fresh = !target;
    if (fresh) {
      target = M.createNew(data, root.nombre + " · " + M.levelName(level));
      target.base = root.id;
      target.nivel = level;
    } else {
      st.actual = target.id;
      saveStep(target);
    }
    const c = target.cursor = arrivalPlace(target, ref), v = DIR[c.d];
    const name = from && from.etiqueta ? from.etiqueta : stairsLabel(data, target, null);
    const arrival = close(target, { tipo: "escalera", celdas: [[c.x, c.y]], d: c.d, etiqueta: name, superpone: false, llegada: true }, [{ x: c.x + v[0], y: c.y + v[1], d: c.d }], null);
    if (from) { from.conecta = { mapa: target.id, el: arrival.id }; arrival.conecta = { mapa: map.id, el: from.id }; }
    return { mapa: target, nuevo: fresh };
  };

  // The aligned arrival on `map`: the square of `ref` (x, y, d), if it is free and is not a pending exit (it would use it up),
  // with the exit ahead or, if there is something there, to one side or backwards. null if it cannot fall right there.
  function alignedArrival(map, ref, occup) {
    occup = occup || occupiedOnes(map);
    const x = Math.round(Number(ref.x)) || 0, y = Math.round(Number(ref.y)) || 0, d = Number.isInteger(ref.d) ? mod4(ref.d) : 2;
    if (occup.has(key(x, y)) || map.salidas.some((s) => s.x === x && s.y === y)) return null;
    for (const g of [0, 1, 3, 2]) {
      const dd = mod4(d + g), v = DIR[dd];
      if (!occup.has(key(x + v[0], y + v[1]))) return { x, y, d: dd };
    }
    return null;
  }

  // The plan of the level that stairs going `direction` ("baja" / "sube") from `map` lead to (null if it does not exist yet).
  function levelPlan(data, map, direction) {
    const root = M.root(data, map), level = (map.nivel || 0) + (direction === "sube" ? 1 : -1);
    return level === 0 ? root : M.state(data).mapas.find((m) => m.base === root.id && m.nivel === level) || null;
  }

  // Does the next thing come right out of arrival stairs? (some stairs were just crossed). A square can have two
  // exits (that of the arrival and that of something else that leads there): it is enough for one to be from the arrival.
  M.beyondStairs = function (map) {
    const c = map && map.cursor;
    return !!c && map.salidas.some((q) => {
      if (q.x !== c.x || q.y !== c.y) return false;
      const de = map.elementos.find((e) => e.id === q.de);
      return !!(de && de.tipo === "escalera" && de.llegada);
    });
  };

  // Why stairs going `direction` do not fit at the cursor of `map` («» if they do), to reroll (requested by the player,
  // 2026-12-11): right after crossing other stairs, or if on the other level the arrival cannot fall right below (or above).
  // With `length` (> 0), the stairs are at the end of a corridor of that length that leaves from the cursor (on the side "izq"/"der", if
  // given): the corridor also has to fit whole.
  M.stairsDoNotFit = function (data, map, direction, len, side) {
    if (!map || (direction !== "baja" && direction !== "sube")) return "";
    const c = map.cursor, occup = occupiedOnes(map), v = DIR[c.d], n = Math.max(0, Math.round(Number(len)) || 0);
    let x = c.x, y = c.y, d = c.d;
    if (n > 0) {
      for (let i = 0; i < n; i++) if (occup.has(key(c.x + i * v[0], c.y + i * v[1]))) return T("dungeon.the_corridor_runs_into_something");
      const fx = c.x + (n - 1) * v[0], fy = c.y + (n - 1) * v[1];
      d = side === "izq" ? mod4(c.d + 3) : side === "der" ? mod4(c.d + 1) : c.d;
      x = fx + DIR[d][0]; y = fy + DIR[d][1];
    } else if (M.beyondStairs(map)) return T("dungeon.it_would_come_right_after_another");
    if (occup.has(key(x, y))) return T("dungeon.something_is_already_drawn_there");
    // Nor right in front of arrival stairs (e.g. a corridor from elsewhere that ends with stairs there).
    if (map.elementos.some((e) => e.tipo === "escalera" && e.llegada && e.celdas[0][0] + DIR[e.d][0] === x && e.celdas[0][1] + DIR[e.d][1] === y))
      return T("dungeon.it_would_be_right_against_another");
    // Requested by the player (2026-12-11): stairs that go down, up and down again within a few steps make no sense. They do not fit
    // if there are other stairs (outgoing or arrival) at STAIRS_NEAR squares or less, neither here nor on the level they lead to.
    const other = data ? levelPlan(data, map, direction) : null;
    if (stairsNearby(map, x, y) || (other && stairsNearby(other, x, y))) return T("dungeon.there_is_another_staircase_very_close");
    if (other && !alignedArrival(other, { x, y, d })) return T("dungeon.on_the_level_there_is_already", { x: (direction === "sube" ? T("dungeon.above") : T("dungeon.below")) });
    return "";
  };

  // Are there stairs (outgoing or arrival) at STAIRS_NEAR squares or less from (x, y) on `map`? (distance in squares, without diagonals)
  const STAIRS_NEAR = 3;
  function stairsNearby(map, x, y) {
    return map.elementos.some((e) => e.tipo === "escalera" && Math.abs(e.celdas[0][0] - x) + Math.abs(e.celdas[0][1] - y) <= STAIRS_NEAR);
  }

  // The square for arrival stairs on `map`: that of `ref` (x, y, d) if possible (see alignedArrival); otherwise, the nearest
  // free one. Never on a pending exit (it would use it up).
  const MAX_ARRIVAL_SEARCH = 30;
  function arrivalPlace(map, ref) {
    const aligned = alignedArrival(map, ref);
    if (aligned) return aligned;
    const occup = occupiedOnes(map), wayOut = new Set(map.salidas.map((s) => key(s.x, s.y)));
    const d = Number.isInteger(ref.d) ? mod4(ref.d) : 2, v = DIR[d];
    const x0 = Math.round(Number(ref.x)) || 0, y0 = Math.round(Number(ref.y)) || 0;
    const works = (x, y) => !occup.has(key(x, y)) && !wayOut.has(key(x, y)) && !occup.has(key(x + v[0], y + v[1]));
    for (let r = 0; r <= MAX_ARRIVAL_SEARCH; r++) {
      let best = null, dm = Infinity;
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !works(x0 + dx, y0 + dy)) continue;
        if (dx * dx + dy * dy < dm) { dm = dx * dx + dy * dy; best = { x: x0 + dx, y: y0 + dy, d }; }
      }
      if (best) return best;
    }
    const b = M.limits(map);
    return { x: b.x1 + 3, y: b.y0, d };
  }

  // Stairs given by a roll (they say whether they go up or down) are drawn but not crossed until the next roll («Behind a
  // door», «Corridor», «Room»): that is where the level changes. They are the last ones placed, not joined yet and with `sentido`.
  M.pendingStairs = function (map) {
    const latest = map && map.elementos[map.elementos.length - 1];
    return latest && latest.tipo === "escalera" && !latest.conecta && latest.sentido ? latest : null;
  };
  M.crossStairs = function (data, map) {
    const e = M.pendingStairs(map);
    return e ? M.changeLevel(data, map, e.sentido === "sube" ? 1 : -1) : null;
  };

  // The map where things are being placed; if there is none and `create`, it opens one.
  M.current = function (data, create) {
    const st = M.state(data);
    return M.find(data, st.actual) || st.mapas[st.mapas.length - 1] || (create ? M.createNew(data, "") : null);
  };

  // Where the player is (requested by the player, 2026-12-10): a room, corridor or stairs already seen. It is saved on the entrance
  // level (`aqui: { mapa, el }`), so there is only one per dungeon even if it has several levels. It moves on its own with the last thing
  // placed or explored, and the player changes it by tapping something already seen.
  M.here = function (data, map) {
    const r = map && M.root(data, map), a = r && r.aqui;
    if (!a || a.mapa !== map.id) return null;
    const m = M.find(data, map.id) || map, el = m.elementos.find((e) => e.id === a.el);
    return el && !M.isHidden(data, m, el, true) ? el.id : null;
  };
  // Puts the player in the element `id` of the plan. It does not put them in something unexplored, nor while a whole dungeon is generated.
  M.setHere = function (data, map, id) {
    const m = map && M.find(data, map.id), r = m && M.root(data, m), el = m && m.elementos.find((e) => e.id === id);
    if (withoutHistory || !r || !el || M.isHidden(data, m, el, true)) return false;
    r.aqui = { mapa: m.id, el: id };
    return true;
  };
  const hereSnapshot = (st) => Object.fromEntries(st.mapas.filter((m) => !m.base).map((m) => [m.id, m.aqui ? Object.assign({}, m.aqui) : null]));

  let withoutHistory = false;   // while a whole dungeon is generated, the placements are not saved for «Undo»
  function saveStep(map) {
    map.cambios = (map.cambios || 0) + 1;
    if (withoutHistory) return;
    map.historial.push(JSON.stringify({ cursor: map.cursor, elementos: map.elementos, salidas: map.salidas, puertas: map.puertas, sig: map.sig }));
    if (map.historial.length > MAX_HISTORY) map.historial.shift();
  }

  // Goes back to the state before the last placement. Returns false if there is nothing to undo.
  M.undo = function (map) {
    const s = map.historial.pop();
    if (!s) return false;
    map.cambios = (map.cambios || 0) + 1;
    // The points of interest (see M.linkPoint) are not part of the placement: what is still on the plan keeps the current ones.
    const before = new Map(map.elementos.map((e) => [e.id, e.puntos]));
    Object.assign(map, JSON.parse(s));
    for (const e of map.elementos) {
      if (!before.has(e.id)) continue;
      const p = before.get(e.id);
      if (p && p.length) e.puntos = p; else delete e.puntos;
    }
    return true;
  };

  // To undo what a roll did if it is later corrected or replaced («Roll again» on the same roll):
  // `mark` before running, `difference` afterwards (null if it did not touch the maps) and `undoChange` when it is replaced.
  // It undoes nothing if the map has since changed some other way (another roll, a move, an «Undo»).
  M.mark = function (data) {
    const st = M.state(data);
    return { actual: st.actual, mapas: Object.fromEntries(st.mapas.map((m) => [m.id, m.cambios || 0])), sigs: Object.fromEntries(st.mapas.map((m) => [m.id, m.sig])), aqui: hereSnapshot(st) };
  };

  M.difference = function (before, data) {
    const st = M.state(data), change = { actualAntes: before.actual, creados: [], pasos: {}, despues: {}, desde: {} };
    if (before.aqui) change.aquiAntes = before.aqui;   // when the roll is undone, the player goes back to where they were
    for (const m of st.mapas) {
      if (!(m.id in before.mapas)) { change.creados.push(m.id); change.despues[m.id] = m.cambios || 0; }
      const n = (m.cambios || 0) - (before.mapas[m.id] || 0);
      if (n > 0) { change.pasos[m.id] = n; change.despues[m.id] = m.cambios || 0; }
      if (change.despues[m.id] !== undefined) change.desde[m.id] = (before.sigs || {})[m.id] || 1;   // what this roll placed has an id from here on
    }
    return change.creados.length || Object.keys(change.pasos).length ? change : null;
  };

  // What changed in the maps since `before` (another mark) does not belong to the roll that took `mark`: it is added to `mark` as if it had
  // already been there (e.g. the plan of a dungeon generated by the map when it grew while «Enter the hex» was running).
  M.absorb = function (mark, before, data) {
    if (!mark || !before) return;
    for (const m of M.state(data).mapas) {
      if (m.id in before.mapas && (m.cambios || 0) === before.mapas[m.id]) continue;
      mark.mapas[m.id] = m.cambios || 0;
      mark.sigs[m.id] = m.sig;
    }
  };

  // Games from before the fix: a roll that made the map grow (e.g. «Enter the hex») kept the plans
  // of the dungeons that the map generated (it showed their pictures and, when rolled again, deleted them). They are removed from it: they are the
  // plans whose dungeon (the entrance level) was born with the generator in that same roll. Returns how many rolls it fixed.
  M.dropGeneratedFromRolls = function (data) {
    let n = 0;
    if (!data.mazmorras) return 0;   // (without maps there is nothing to remove, and the empty state is not added to it)
    for (const e of data.diario || []) {
      const c = e.mazmorra;
      if (!c || !c.despues) continue;
      const outOnes = Object.keys(c.despues).filter((id) => {
        const r = M.root(data, M.find(data, id));
        return !!(r && r.generado && (c.creados || []).includes(r.id));
      });
      if (!outOnes.length) continue;
      for (const id of outOnes) { delete c.despues[id]; delete (c.pasos || {})[id]; delete (c.desde || {})[id]; }
      c.creados = (c.creados || []).filter((id) => !outOnes.includes(id));
      if (!c.creados.length && !Object.keys(c.pasos || {}).length) delete e.mazmorra;
      n++;
    }
    return n;
  };

  // Plans from before the segments of a corridor carried its name (2026-12-11): a corridor that starts right at the front of
  // another, facing the way it ended, came out of it: it becomes a segment of that one (its name and `sigue`). The numbers are not shifted
  // (the journal names them), so there may be gaps (P1, P4…). It is done once per plan (`tramos`). Returns how many it joined.
  M.joinOldSegments = function (data) {
    let n = 0;
    for (const m of (data.mazmorras && data.mazmorras.mapas) || []) {
      if (m.tramos) continue;
      m.tramos = 1;
      const pas = m.elementos.filter((e) => e.tipo === "pasillo");
      for (const b of pas) {
        if (b.sigue || b.etiqueta === undefined) continue;
        const a = pas.find((e) => e.id < b.id && e.d1 === b.d0 && e.celdas[e.celdas.length - 1][0] + DIR[e.d1][0] === b.celdas[0][0] && e.celdas[e.celdas.length - 1][1] + DIR[e.d1][1] === b.celdas[0][1]);
        if (!a) continue;
        const r = M.firstSegment(m, a);
        b.sigue = r.id; b.etiqueta = r.etiqueta;
        n++;
      }
    }
    return n;
  };

  // Whether what a roll drew can still be removed: the maps it touched have not changed since then.
  M.undoable = function (data, change) {
    if (!change) return false;
    for (const id of Object.keys(change.despues || {})) {
      const m = M.find(data, id);
      if (!m || (m.cambios || 0) !== change.despues[id]) return false;
    }
    return true;
  };

  M.undoChange = function (data, change) {
    const st = M.state(data);
    if (!M.undoable(data, change)) return false;
    for (const [id, n] of Object.entries(change.pasos)) {
      const m = M.find(data, id);
      for (let i = 0; i < n; i++) if (!M.undo(m)) break;
    }
    st.mapas = st.mapas.filter((m) => !change.creados.includes(m.id));
    st.actual = st.mapas.some((m) => m.id === change.actualAntes) ? change.actualAntes : (st.mapas[st.mapas.length - 1] || {}).id || null;
    for (const [id, a] of Object.entries(change.aquiAntes || {})) {
      const r = M.find(data, id);
      if (r) { if (a) r.aqui = Object.assign({}, a); else delete r.aqui; }
    }
    return true;
  };

  function occupiedOnes(map) {
    const s = new Set();
    for (const e of map.elementos) for (const [x, y] of e.celdas) s.add(key(x, y));
    return s;
  }

  // The letter of each type (S1, P2, E3) depends on the language. A dungeon already started keeps the ones it has.
  const WITH_LETTER = ["sala", "pasillo", "escalera"];
  function letterOf(maps, type) {
    const uses = (letters) => maps.some((m) => m.elementos.some((e) => { const i = WITH_LETTER.indexOf(e.tipo); return i >= 0 && new RegExp("^" + letters[i] + "\\d+$").test(String(e.etiqueta || "")); }));
    return (N.language.everyone("dungeon.rcs").find(uses) || T("dungeon.rcs"))[WITH_LETTER.indexOf(type)];
  }

  // The number after the highest of that type (not the count: the segments of a corridor share a name and in the old plans that
  // were joined there are gaps, see joinOldSegments).
  function tag(map, type, given) {
    if (given) return String(given);
    const isLetter = letterOf([map], type);
    let max = 0;
    for (const e of map.elementos) { const k = e.tipo === type && new RegExp("^" + isLetter + "(\\d+)$").exec(String(e.etiqueta || "")); if (k) max = Math.max(max, Number(k[1])); }
    return isLetter + (max + 1);
  }

  // Requested by the player (2026-12-11): each «Corridor» roll says how the corridor goes on (3 m more, it turns, a door on the side…),
  // so what comes out of the front of a corridor is the SAME corridor, not another: one more segment, with its name (P1, P1, P1 instead of
  // P1, P2, P3 of one square each). What comes out of a side (a crossing, a T, another one leaving to one side) is another corridor.
  // Returns the corridor (the first segment) that what is placed at the cursor continues, or null.
  function nextCorridor(map) {
    const c = map.cursor, s = map.salidas.find((q) => q.x === c.x && q.y === c.y && q.d === c.d);
    const p = s && map.elementos.find((e) => e.id === s.de);
    if (!p || p.tipo !== "pasillo" || p.d1 !== c.d) return null;
    const f = p.celdas[p.celdas.length - 1];
    if (f[0] + DIR[c.d][0] !== c.x || f[1] + DIR[c.d][1] !== c.y) return null;
    return M.firstSegment(map, p);
  }
  // The first segment of the corridor the segment `el` belongs to (if the first was deleted, the oldest one left).
  M.firstSegment = function (map, el) {
    for (let i = 0; el && el.sigue && i < 500; i++) { const p = map.elementos.find((e) => e.id === el.sigue); if (!p) break; el = p; }
    return el;
  };
  // A new corridor segment: if it continues another one, it carries its name and `sigue` (the id of the first segment).
  function corridorSegment(map, el, given) {
    const p = !given && nextCorridor(map);
    if (p) { el.sigue = p.id; el.etiqueta = p.etiqueta; } else el.etiqueta = tag(map, "pasillo", given);
    return el;
  }

  // Stairs are numbered across the whole dungeon, not per level: the arrival carries the name of the stairs it comes from, and
  // a new one takes the number after the highest of all the levels (without `data`, only those of `map`).
  function stairsLabel(data, map, given) {
    if (given) return String(given);
    const maps = data ? M.levels(data, map) : [map], isLetter = letterOf(maps, "escalera"), re = new RegExp("^" + isLetter + "(\\d+)$");
    let max = 0;
    for (const m of maps) {
      for (const e of m.elementos) {
        const k = e.tipo === "escalera" && re.exec(String(e.etiqueta || ""));
        if (k) max = Math.max(max, Number(k[1]));
      }
    }
    return isLetter + (max + 1);
  }

  // An exit `s` (x, y, d) that leads right into something already drawn is joined to it: with a door if it is a room and with an opening
  // (`abertura`: a passage without a door leaf) if it is a corridor. Not into stairs (you would enter from one side): there,
  // a wall. `extra`: more data for the door (e.g. `de`, `g`). Returns true if they were joined (or already were).
  function joinWith(map, s, extra, occup) {
    if (!(occup || occupiedOnes(map)).has(key(s.x, s.y))) return false;
    const o = map.elementos.find((e) => e.celdas.some(([x, y]) => x === s.x && y === s.y)), d = mod4(s.d + 2);
    if (!o || o.tipo === "escalera") return false;
    if (map.puertas.some((q) => q.x === s.x && q.y === s.y && q.d === d)) return true;
    // (A secret passage has a door even if it leads to a corridor: that way its color can be seen.)
    map.puertas.push(Object.assign({ x: s.x, y: s.y, d }, o.tipo === "pasillo" && !(extra && extra.secreta) ? { abertura: true } : {}, extra || {}));
    return true;
  }

  // Adds the element, uses up the exit that originated it and leaves the cursor at the first new exit.
  // If that exit was a secret passage, its door (the one on the edge where you enter) stays secret.
  function close(map, el, newOnes, after) {
    const c = map.cursor;
    const usedOne = map.salidas.find((s) => s.x === c.x && s.y === c.y);
    map.salidas = map.salidas.filter((s) => !(s.x === c.x && s.y === c.y));
    el.id = map.sig++;
    el.superpone = !!el.superpone;
    map.elementos.push(el);
    if (usedOne && usedOne.secreta) {
      const d = mod4(c.d + 2), q = map.puertas.find((p) => p.x === c.x && p.y === c.y && p.d === d);
      if (q) { q.secreta = true; delete q.abertura; } else map.puertas.push({ x: c.x, y: c.y, d, de: el.id, secreta: true });
    }
    for (const s of newOnes) map.salidas.push({ id: map.sig++, x: s.x, y: s.y, d: s.d, de: el.id });
    const prim = newOnes[0] ? { x: newOnes[0].x, y: newOnes[0].y, d: newOnes[0].d } : null;
    const rest = map.salidas[map.salidas.length - 1];
    map.cursor = prim || (rest ? { x: rest.x, y: rest.y, d: rest.d } : after);
    return el;
  }

  // Where a room of across × depth fits with its door at `c`: { k, j0 } or null. `k` = corridor squares before the room;
  // `j0` = in which square of its entrance wall the door is. First, as close as possible to the door; at equal distance, as centered as possible.
  const MAX_AUTO_CORRIDOR = 6;
  function siteForRoom(occup, c, across, depth) {
    const dv = DIR[c.d], pv = DIR[mod4(c.d + 1)], center = Math.floor((across - 1) / 2);
    const free = (x, y) => !occup.has(key(x, y));
    const order = Array.from({ length: across }, (_, j) => j).sort((a, b) => Math.abs(a - center) - Math.abs(b - center) || a - b);
    for (let k = 0; k <= MAX_AUTO_CORRIDOR; k++) {
      let ok = true;
      for (let i = 0; i < k; i++) if (!free(c.x + i * dv[0], c.y + i * dv[1])) { ok = false; break; }
      if (!ok) continue;
      for (const j0 of order) {
        let fits = true;
        for (let i = 0; i < depth && fits; i++) for (let j = 0; j < across; j++) if (!free(c.x + (k + i) * dv[0] + (j - j0) * pv[0], c.y + (k + i) * dv[1] + (j - j0) * pv[1])) { fits = false; break; }
        if (fits) return { k, j0 };
      }
    }
    return null;
  }

  // Room: `ancho` squares wide and `alto` ahead (if missing, it is ancho × ancho), and `salidas` in total
  // (counting the one you entered by; 0 = unknown: one more is assumed). If it collides with something in the usual place, it looks for a free one
  // without letting go of the door (sliding along the wall and, if needed, moving away with a short corridor). Only if there is
  // no possible place does it stay where it belonged, marked as overlapping (the chosen door is always respected).
  // The exits are spread over the walls that have room outside (back, left and right, in turns), leaving out those that
  // would lead into something already drawn or into a corner without space.
  M.placeRoom = function (map, o) {
    const across = whole(o.ancho, 1, MAX_SIDE), depth = o.alto ? whole(o.alto, 1, MAX_SIDE) : across;
    const center = Math.floor((across - 1) / 2);
    const occup = occupiedOnes(map);
    const free = (x, y) => !occup.has(key(x, y));
    const c = map.cursor, site = siteForRoom(occup, c, across, depth);
    const notices = [];
    const overlaps = !site;
    const { k, j0 } = site || { k: 0, j0: center };
    saveStep(map);
    const d = c.d, dv = DIR[d], pv = DIR[mod4(d + 1)];
    const pos = (i, j) => [c.x + (k + i) * dv[0] + (j - j0) * pv[0], c.y + (k + i) * dv[1] + (j - j0) * pv[1]];
    const cells = [];
    for (let i = 0; i < depth; i++) for (let j = 0; j < across; j++) cells.push(pos(i, j));
    if (k > 0) {
      map.elementos.push(corridorSegment(map, { id: map.sig++, tipo: "pasillo", celdas: Array.from({ length: k }, (_, i) => [c.x + i * dv[0], c.y + i * dv[1]]), d0: d, d1: d, superpone: false, auto: true }, null));
      notices.push(T("dungeon.was_moved_m_away_from_the_door", { x: k * 3 }));
    } else if (!overlaps && j0 !== center) notices.push(T("dungeon.was_shifted_along_the_wall_because"));
    const total = Number(o.salidas) > 0 ? Math.round(Number(o.salidas)) : 0;
    const pending = total > 0 ? total - 1 : 1;
    const ownOnes = new Set(cells.map(([x, y]) => key(x, y)));
    // Walls: back, left, right. A place for an exit is valid if the square outside and the next one are free.
    const walls = [
      { largo: across, pos: (a) => pos(depth, a), dir: d },
      { largo: depth, pos: (a) => pos(a, -1), dir: mod4(d + 3) },
      { largo: depth, pos: (a) => pos(a, across), dir: mod4(d + 1) },
    ];
    for (const w of walls) {
      w.cand = [];
      for (let a = 0; a < w.largo; a++) {
        const p = w.pos(a), v = DIR[w.dir], nextId = [p[0] + v[0], p[1] + v[1]];
        if (free(p[0], p[1]) && !ownOnes.has(key(p[0], p[1])) && free(nextId[0], nextId[1])) w.cand.push(a);
      }
      w.n = 0;
    }
    for (let q = 0, l = 0; q < pending; q++) {
      let isDone = false;
      for (let t = 0; t < 3 && !isDone; t++) { const w = walls[(l + t) % 3]; if (w.n < w.cand.length) { w.n++; l = (l + t + 1) % 3; isDone = true; } }
      if (!isDone) break;
    }
    const newOnes = [];
    for (const w of walls) {
      for (let m = 0; m < w.n; m++) {
        const a = w.n >= w.cand.length ? w.cand[m] : w.cand[Math.floor(((m + 0.5) * w.cand.length) / w.n)];
        const p = w.pos(a);
        newOnes.push({ x: p[0], y: p[1], d: w.dir });
      }
    }
    const entry = pos(0, j0), entryDist = mod4(d + 2);
    const newDoor = !map.puertas.some((q) => q.x === entry[0] && q.y === entry[1] && q.d === entryDist);
    if (newDoor) map.puertas.push({ x: entry[0], y: entry[1], d: entryDist });
    const end = pos(depth, j0);
    const door = newDoor ? map.puertas[map.puertas.length - 1] : null;
    const el = close(map, { tipo: "sala", forma: String(o.forma || "rectangular"), ancho: across, alto: depth, d, celdas: cells, etiqueta: tag(map, "sala", o.etiqueta), superpone: overlaps, salidas: total }, newOnes, { x: end[0], y: end[1], d });
    if (door) door.de = el.id;
    if (notices.length) el.aviso = notices.join("; ");
    return el;
  };

  // Corridor of `largo` squares (minimum 1) that can turn at the end (`giro`: "izq" or "der"), end without an exit (`ciego`),
  // have a side door or corridor (`lado`: "izq" or "der"; with `por_lado`, the next thing comes out of there) or reach a crossing
// (`cruce`: "4" ways or "T").
  // If it collides with something already drawn, it is shortened up to there (without a turn or crossing, because it does not reach the end); if the first square is already
  // taken, it is not drawn (returns null).
  function corridorFromCursor(map, o) {
    const c = map.cursor, d0 = c.d;
    const request = whole(o.largo || 1, 1, MAX_SIDE);
    const occup = occupiedOnes(map);
    const cells = [];
    for (let i = 0; i < request; i++) {
      const p = [c.x + i * DIR[d0][0], c.y + i * DIR[d0][1]];
      if (occup.has(key(p[0], p[1]))) break;
      cells.push(p);
    }
    if (!cells.length) return null;
    const shortened = cells.length < request;
    saveStep(map);
    const turn = !shortened && o.giro === "izq" ? 3 : !shortened && o.giro === "der" ? 1 : 0, d1 = mod4(d0 + turn);
    const end = cells[cells.length - 1];
    const newOnes = [];
    const comesOut = (dir) => ({ x: end[0] + DIR[dir][0], y: end[1] + DIR[dir][1], d: dir });
    const crossing = shortened ? null : o.cruce;
    const keepGoing = !shortened && !o.ciego && crossing !== "T";
    if (keepGoing) newOnes.push(comesOut(d1));
    if (crossing === "4" || crossing === "T") { newOnes.push(comesOut(mod4(d1 + 3))); newOnes.push(comesOut(mod4(d1 + 1))); }
    else if (!shortened && o.lado === "izq") newOnes.push(comesOut(mod4(d1 + 3)));
    else if (!shortened && o.lado === "der") newOnes.push(comesOut(mod4(d1 + 1)));
    let freeOnes = newOnes.filter((n) => !occup.has(key(n.x, n.y))), against = newOnes.filter((n) => occup.has(key(n.x, n.y)));
    // `por_lado`: the next thing comes out of the side exit (e.g. a door in the wall) and not the one ahead, which stays pending.
    if (o.por_lado && !crossing && !shortened && (o.lado === "izq" || o.lado === "der")) {
      const dl = mod4(d1 + (o.lado === "izq" ? 3 : 1));
      freeOnes = [...freeOnes.filter((n) => n.d === dl), ...freeOnes.filter((n) => n.d !== dl)];
    }
    const el = close(map, corridorSegment(map, { tipo: "pasillo", celdas: cells, d0, d1, superpone: false }, o.etiqueta), freeOnes, comesOut(d1));
    // `choca`: it was cut against something already drawn; on the plan it stays joined to it (when a whole dungeon is generated, it does not fit: it is rerolled).
    if (shortened) { el.aviso = T("dungeon.was_shortened_to_m_because_it_ran", { x: cells.length * 3 }); el.choca = true; }
    // If it turns or opens a side right against something already drawn, it reaches it: it is joined to it (before, that exit was lost and it was left without an exit).
    for (const n of against) joinWith(map, n, { de: el.id }, occup);
    return el;
  }

  M.placeCorridor = function (map, o) { return corridorFromCursor(map, o); };

  // Stairs: a square with an arrow; it does not go on (it leads to another level). If the square is taken, it is not drawn (null).
  // `data` (optional) is to number it among all the levels of the dungeon.
  M.placeStairs = function (map, o, data) {   // `o.sentido`: "baja" / "sube" (they are crossed later, see crossStairs)
    const c = map.cursor;
    if (occupiedOnes(map).has(key(c.x, c.y))) return null;
    saveStep(map);
    return close(map, { tipo: "escalera", celdas: [[c.x, c.y]], d: c.d, etiqueta: stairsLabel(data, map, o && o.etiqueta), superpone: false, sentido: o && (o.sentido === "sube" || o.sentido === "baja") ? o.sentido : undefined }, [], { x: c.x + DIR[c.d][0], y: c.y + DIR[c.d][1], d: c.d });
  };

  // Moves an unused exit to another square of the same wall (it has to stay next to the element it comes out of and on a free square).
  M.moveExit = function (map, id, x, y) {
    const s = map.salidas.find((q) => q.id === id);
    const el = s && map.elementos.find((e) => e.id === s.de);
    if (!el) return false;
    const v = DIR[s.d];
    if (!el.celdas.some(([cx, cy]) => cx + v[0] === x && cy + v[1] === y)) return false;
    if (occupiedOnes(map).has(key(x, y)) || map.salidas.some((q) => q.id !== id && q.x === x && q.y === y)) return false;
    if (s.x === x && s.y === y) return false;
    saveStep(map);
    const wasOrigin = s.x === map.cursor.x && s.y === map.cursor.y;
    s.x = x; s.y = y;
    if (wasOrigin) map.cursor = { x, y, d: s.d };
    return true;
  };

  // A door on the edge you come from (between the last thing and the square where the next one will start).
  M.placeDoor = function (map) {
    const c = map.cursor, d = mod4(c.d + 2);
    if (map.puertas.some((q) => q.x === c.x && q.y === c.y && q.d === d)) return false;
    saveStep(map);
    map.puertas.push({ x: c.x, y: c.y, d });
    return true;
  };

  // Doors already placed (requested by the player, 2026-12-13: selecting them on the plan). A door is on the edge between (x, y) and the
  // square next to it towards `d`; it is found by that edge, whether named from one side or the other.
  const onEdge = (q, x, y, d) => (q.x === x && q.y === y && q.d === d) || (q.x === x + DIR[d][0] && q.y === y + DIR[d][1] && q.d === mod4(d + 2));
  M.doorAt = function (map, x, y, d) { return map.puertas.find((q) => onEdge(q, x, y, d)) || null; };
  // What is on each side of a door: [element or null, element or null].
  M.doorSides = function (map, q) {
    const en = (x, y) => map.elementos.find((e) => e.celdas.some(([a, b]) => a === x && b === y)) || null;
    return [en(q.x, q.y), en(q.x + DIR[q.d][0], q.y + DIR[q.d][1])];
  };
  // Moves a door (dx, dy) squares along its wall: it has to keep touching something it was touching, separate two different
  // things (or one from the outside) and not fall where there is already another door. Returns the door or null.
  M.moveDoor = function (map, x, y, d, dx, dy) {
    const q = M.doorAt(map, x, y, d);
    if (!q || (!dx && !dy) || (DIR[q.d][0] && dx) || (DIR[q.d][1] && dy)) return null;   // only along the wall
    const before = M.doorSides(map, q).filter(Boolean);
    const n = { x: q.x + dx, y: q.y + dy, d: q.d }, [a, b] = M.doorSides(map, n);
    if ((!a && !b) || a === b || !before.some((e) => e === a || e === b)) return null;
    if (map.puertas.some((o) => o !== q && onEdge(o, n.x, n.y, n.d))) return null;
    saveStep(map);
    q.x = n.x; q.y = n.y;
    if (q.de !== undefined && q.de !== (a && a.id) && q.de !== (b && b.id)) delete q.de;
    return q;
  };
  // Removes a door from the plan: a wall remains (or, with `open`, a passage without a door leaf).
  M.removeDoor = function (map, x, y, d, openOne) {
    const q = M.doorAt(map, x, y, d);
    if (!q || q.abertura) return false;
    saveStep(map);
    if (openOne) { q.abertura = true; delete q.secreta; }
    else map.puertas = map.puertas.filter((o) => o !== q);
    return true;
  };
  // Ordinary door ↔ secret door.
  M.secretDoor = function (map, x, y, d, si) {
    const q = M.doorAt(map, x, y, d);
    if (!q || q.abertura || !!q.secreta === !!si) return false;
    saveStep(map);
    if (si) q.secreta = true; else delete q.secreta;
    return true;
  };

  // Secret passage (requested by the player, 2026-12-12): when the contents of a room or a corridor say there is a hidden
  // passage, one more exit is added, `secreta` (in another color on the plan), in a wall of the last thing placed (the last room
  // or corridor). It goes where there is room outside (the square outside and the next one free, without another exit or door) and, of those, at the
  // farthest from the other exits and doors of that room or corridor (without dice: always the same one). If the next thing had nowhere to
  // come out of (e.g. a corridor without an exit), it comes out of there. When it is used, its door also stays secret (see close). null if there is no room.
  M.placeSecret = function (map) {
    const el = map.elementos.slice().reverse().find((e) => e.tipo === "sala" || e.tipo === "pasillo");
    if (!el) return null;
    const occup = occupiedOnes(map), ownOnes = new Set(el.celdas.map(([x, y]) => key(x, y)));
    const refs = [];
    for (const s of map.salidas) if (s.de === el.id) refs.push([s.x, s.y]);
    for (const q of map.puertas) {
      const v = DIR[q.d], inner = ownOnes.has(key(q.x, q.y)), outside = ownOnes.has(key(q.x + v[0], q.y + v[1]));
      if (inner || outside) refs.push(inner ? [q.x + v[0], q.y + v[1]] : [q.x, q.y]);
    }
    if (el.tipo === "pasillo") { const v = DIR[el.d0]; refs.push([el.celdas[0][0] - v[0], el.celdas[0][1] - v[1]]); }
    // In each wall (up, right, down, left), the free place nearest to its middle (in a round room, the corners
    // of its box are far from the silhouette); of those, the farthest from the rest.
    const xs = el.celdas.map((c) => c[0]), ys = el.celdas.map((c) => c[1]);
    const middle = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    let best = null, far = -1;
    for (let d = 0; d < 4; d++) {
      const v = DIR[d], axis = v[0] === 0 ? 0 : 1;   // along the wall: x if the wall faces up or down
      let wallSide = null, detour = Infinity;
      for (const [x, y] of el.celdas) {
        const ox = x + v[0], oy = y + v[1];
        if (ownOnes.has(key(ox, oy)) || occup.has(key(ox, oy)) || occup.has(key(ox + v[0], oy + v[1]))) continue;
        if (map.salidas.some((s) => s.x === ox && s.y === oy)) continue;
        if (map.puertas.some((q) => (q.x === ox && q.y === oy) || (q.x === x && q.y === y && q.d === d))) continue;
        const dv = Math.abs([ox, oy][axis] - middle[axis]);
        if (dv < detour) { detour = dv; wallSide = { x: ox, y: oy, d }; }
      }
      if (!wallSide) continue;
      const dist = refs.length ? Math.min(...refs.map(([rx, ry]) => Math.abs(rx - wallSide.x) + Math.abs(ry - wallSide.y))) : 0;
      if (dist > far) { far = dist; best = wallSide; }
    }
    if (!best) return null;
    saveStep(map);
    const c = map.cursor, withoutOrigin = !map.salidas.some((s) => s.x === c.x && s.y === c.y);
    const s = { id: map.sig++, x: best.x, y: best.y, d: best.d, de: el.id, secreta: true };
    map.salidas.push(s);
    if (withoutOrigin) map.cursor = { x: s.x, y: s.y, d: s.d };
    return s;
  };

  // «The next thing comes out of this door»: the player chooses another pending exit.
  M.chooseOrigin = function (map, exitId) {
    const s = map.salidas.find((x) => x.id === exitId);
    if (!s) return false;
    map.cursor = { x: s.x, y: s.y, d: s.d };
    return true;
  };

  // Removes an element from the map (and the unused exits it had).
  M.remove = function (map, id) {
    if (!map.elementos.some((e) => e.id === id)) return false;
    saveStep(map);
    const gone = map.elementos.find((e) => e.id === id);
    map.elementos = map.elementos.filter((e) => e.id !== id);
    // If it was the first segment of a corridor, the first one becomes the oldest of those left (with its points of interest).
    const segments = map.elementos.filter((e) => e.sigue === id);
    if (segments.length) { delete segments[0].sigue; for (const e of segments.slice(1)) e.sigue = segments[0].id; if (gone.puntos) segments[0].puntos = gone.puntos; }
    map.salidas = map.salidas.filter((s) => s.de !== id);
    map.puertas = map.puertas.filter((q) => q.de !== id);
    recompute(map);
    if (!map.salidas.some((s) => s.x === map.cursor.x && s.y === map.cursor.y)) {
      const u = map.salidas[map.salidas.length - 1];
      if (u && !map.elementos.length) map.cursor = { x: u.x, y: u.y, d: u.d };
    }
    return true;
  };

  // Marks again which elements share squares with another one.
  function recompute(map) {
    const tally = new Map();
    for (const e of map.elementos) for (const [x, y] of e.celdas) tally.set(key(x, y), (tally.get(key(x, y)) || 0) + 1);
    for (const e of map.elementos) e.superpone = e.celdas.some(([x, y]) => tally.get(key(x, y)) > 1);
  }

  // Applies a transformation of square (x, y → x', y') and direction to an element and to what hangs from it
  // (its unused exits and its entrance door); if the origin was at one of its exits, it goes along.
  function transform(map, el, fp, fd) {
    const moves = (o) => { const [x, y] = fp(o.x, o.y); o.x = x; o.y = y; if (o.d !== undefined) o.d = fd(o.d); };
    const c = map.cursor;
    const wasOrigin = map.salidas.find((s) => s.de === el.id && s.x === c.x && s.y === c.y);
    el.celdas = el.celdas.map(([x, y]) => fp(x, y));
    for (const s of map.salidas) if (s.de === el.id) moves(s);
    for (const q of map.puertas) if (q.de === el.id) moves(q);
    if (wasOrigin) map.cursor = { x: wasOrigin.x, y: wasOrigin.y, d: wasOrigin.d };
    recompute(map);
  }

  // Moves an element (with its exits and its door) dx, dy squares.
  M.move = function (map, id, dx, dy) {
    const el = map.elementos.find((e) => e.id === id);
    if (!el) return false;
    saveStep(map);
    el.movido = true;   // arranged by hand: on the plan it is joined to whatever it touches (see dungeonSvg)
    transform(map, el, (x, y) => [x + dx, y + dy], (d) => d);
    return true;
  };

  // Rotates an element 90° to the right, keeping its top left corner fixed.
  M.rotate = function (map, id) {
    const el = map.elementos.find((e) => e.id === id);
    if (!el) return false;
    saveStep(map);
    const b = M.box(el);
    el.movido = true;
    transform(map, el, (x, y) => [b.x + b.h - 1 - (y - b.y), b.y + (x - b.x)], (d) => mod4(d + 1));
    if (el.tipo === "sala") el.d = mod4(el.d + 1);   // width and height are measured relative to the way it faces: they do not change
    else if (el.tipo === "pasillo") { el.d0 = mod4(el.d0 + 1); el.d1 = mod4(el.d1 + 1); }
    else el.d = mod4(el.d + 1);
    return true;
  };

  // ---- Pieces the player places by hand (requested by the player, 2026-12-13: the plan's «Pieces» button) ----
  // `p`: { tipo: "sala", forma } · { tipo: "pasillo", forma: "recto" | "izq" | "der" | "T" | "4" | "ciego" } ·
  // { tipo: "escalera", sentido: "" | "sube" | "baja", suelta } · { tipo: "puerta" } · { tipo: "salida", secreta }.
  // (x, y): the square tapped; `side`: the edge of that square nearest to where it was tapped (for doors and exits).
  // If there is an unexplored exit in that square, the room, the corridor or the stairs come out of it, joined as in a roll
  // (the next roll goes on from the new thing); otherwise, they stay loose (the room centered on the square, the corridor and the stairs
  // to the right), `movido` so that they join whatever they touch when arranged, and the next roll still comes out of where it did.
  // Stairs that go up or down are crossed right away: they open (or use) the plan of the other level with its arrival, without changing plans.
  // A new exit becomes the origin of the next roll. Returns { el } / { puerta } / { exit } or { error }.
  const PIECE_SIDE = 3, PIECE_LENGTH = 3;
  const CORRIDOR_SHAPES = { recto: {}, izq: { giro: "izq" }, der: { giro: "der" }, T: { cruce: "T" }, 4: { cruce: "4" }, ciego: { ciego: true } };
  M.placePiece = function (data, map, p, x, y, side) {
    p = p || {};
    x = Math.round(Number(x)) || 0; y = Math.round(Number(y)) || 0;
    const occup = occupiedOnes(map), free = (cx, cy) => !occup.has(key(cx, cy));
    const inItem = (cx, cy) => map.elementos.find((e) => e.celdas.some(([a, b]) => a === cx && b === cy)) || null;
    if (p.tipo === "puerta" || p.tipo === "salida") {
      const d = mod4(Math.round(Number(side)) || 0), v = DIR[d], ox = x + v[0], oy = y + v[1];
      const a = inItem(x, y), b = inItem(ox, oy);
      if (p.tipo === "puerta") {
        if (!a && !b) return { error: T("dungeon.tap_the_edge_of_a_room_or") };
        if (a && a === b) return { error: T("dungeon.that_edge_is_inside_a_single_room") };
        const same = (q) => (q.x === x && q.y === y && q.d === d) || (q.x === ox && q.y === oy && q.d === mod4(d + 2));
        const ya = map.puertas.find(same);
        if (ya && !ya.abertura) return { error: T("dungeon.there_is_already_a_door_there") };
        saveStep(map);
        if (ya) { delete ya.abertura; return { puerta: ya }; }
        const q = { x, y, d, manual: true };
        map.puertas.push(q);
        return { puerta: q };
      }
      // Exit: on the inner side, a room or a corridor; on the outer one, a free square.
      let el = a, s = { x: ox, y: oy, d };
      if (!a || b) { el = b; s = { x, y, d: mod4(d + 2) }; }
      if (!el || !free(s.x, s.y) || el.tipo === "escalera") return { error: T("dungeon.tap_the_wall_of_a_room_or") };
      if (map.salidas.some((q) => q.x === s.x && q.y === s.y)) return { error: T("dungeon.there_is_already_an_exit_there") };
      saveStep(map);
      const newOne = Object.assign({ id: map.sig++, x: s.x, y: s.y, d: s.d, de: el.id }, p.secreta ? { secreta: true } : {});
      map.salidas.push(newOne);
      map.cursor = { x: newOne.x, y: newOne.y, d: newOne.d };
      return { exit: newOne };
    }
    if (p.tipo !== "sala" && p.tipo !== "pasillo" && p.tipo !== "escalera") return { error: T("dungeon.i_dont_know_how_to_place_that") };
    const from = map.salidas.find((q) => q.x === x && q.y === y) || null;
    const before = Object.assign({}, map.cursor);
    const exitBefore = map.salidas.find((q) => q.x === before.x && q.y === before.y);
    // Places with the cursor at `c` (as if the roll came out of there); «Undo» brings back the earlier cursor.
    const withCursor = (c, make) => {
      const n = map.cambios || 0;
      map.cursor = c;
      const r = make();
      if (!r) { map.cursor = before; return null; }
      if ((map.cambios || 0) > n && !withoutHistory && map.historial.length) {
        const h = JSON.parse(map.historial[map.historial.length - 1]);
        h.cursor = before;
        map.historial[map.historial.length - 1] = JSON.stringify(h);
      }
      return r;
    };
    // Loose: the next roll goes on from where it did (if that exit is still there).
    const looseOne = (el) => {
      el.movido = true;
      if (exitBefore && map.salidas.includes(exitBefore)) map.cursor = { x: exitBefore.x, y: exitBefore.y, d: exitBefore.d };
      recompute(map);
      return el;
    };
    let el = null;
    if (p.tipo === "sala") {
      if (from) {
        el = withCursor({ x: from.x, y: from.y, d: from.d }, () => M.placeRoom(map, { forma: p.forma, ancho: PIECE_SIDE, salidas: 1 }));
        if (el) el.salidas = 0;
      } else {
        saveStep(map);
        const cells = [];
        for (let j = -1; j < PIECE_SIDE - 1; j++) for (let i = -1; i < PIECE_SIDE - 1; i++) cells.push([x + i, y + j]);
        el = { id: map.sig++, tipo: "sala", forma: String(p.forma || "rectangular"), ancho: PIECE_SIDE, alto: PIECE_SIDE, d: 2, celdas: cells, etiqueta: tag(map, "sala"), superpone: false, salidas: 0 };
        map.elementos.push(el);
        looseOne(el);
      }
    } else if (p.tipo === "pasillo") {
      if (!from && !free(x, y)) return { error: T("dungeon.that_square_is_taken_tap_an_empty") };
      const o = Object.assign({ largo: PIECE_LENGTH }, CORRIDOR_SHAPES[p.forma] || {});
      el = withCursor(from ? { x: from.x, y: from.y, d: from.d } : { x, y, d: 1 }, () => corridorFromCursor(map, o));
      if (el && !from) looseOne(el);
    } else {
      if (!from && !free(x, y)) return { error: T("dungeon.that_square_is_taken_tap_an_empty") };
      const direction = p.sentido === "sube" || p.sentido === "baja" ? p.sentido : undefined;
      el = withCursor(from ? { x: from.x, y: from.y, d: from.d } : { x, y, d: 1 }, () => M.placeStairs(map, { sentido: direction }, data));
      if (el && p.suelta) el.suelta = true;
      if (el && !from) looseOne(el);
      if (el && direction && data) {
        const st = M.state(data), look = st.actual;
        M.changeLevel(data, map, direction === "sube" ? 1 : -1);
        st.actual = look;
      }
    }
    if (!el) return { error: T("dungeon.it_doesnt_fit_there_something_already") };
    el.manual = true;
    return { el };
  };

  // Enlarges or shrinks an element by one square along `axis` ("x": in width, "y": in height; `change` +1 or −1), with what hangs from
  // it (exits, doors). A room grows or shrinks on the right (x) or at the bottom (y); a corridor, at its tip (only along the axis
  // it runs). Stairs do not change size. Returns false if it is not possible.
  M.resize = function (map, id, axis, change) {
    const el = map.elementos.find((e) => e.id === id), k = Number(change) > 0 ? 1 : -1, ex = axis === "x";
    if (!el || el.tipo === "escalera") return false;
    if (el.tipo === "pasillo") {
      const v = DIR[el.d0];
      if ((v[0] !== 0) !== ex || (k < 0 && el.celdas.length < 2) || (k > 0 && el.celdas.length >= MAX_SIDE)) return false;
      saveStep(map);
      const u = el.celdas[el.celdas.length - 1], occup = occupiedOnes(map), back = mod4(el.d0 + 2);
      // What hangs from the tip: the exits outside its last square and the doors in it (except the entrance one) or next to
      // it from outside (if that square does not belong to something else: then the door belongs to that).
      const hangs = (o, isExit) => isExit ? o.x - DIR[o.d][0] === u[0] && o.y - DIR[o.d][1] === u[1]
        : (o.x === u[0] && o.y === u[1] && o.d !== back) || (o.x + DIR[o.d][0] === u[0] && o.y + DIR[o.d][1] === u[1] && !occup.has(key(o.x, o.y)));
      const c = map.cursor, wasOrigin = map.salidas.find((s) => s.de === el.id && s.x === c.x && s.y === c.y && hangs(s, true));
      const moved = [...map.salidas.filter((s) => s.de === el.id && hangs(s, true)), ...map.puertas.filter((q) => hangs(q, false))];
      if (k > 0) el.celdas.push([u[0] + v[0], u[1] + v[1]]); else el.celdas.pop();
      for (const o of moved) { o.x += k * v[0]; o.y += k * v[1]; }
      if (wasOrigin) map.cursor = { x: wasOrigin.x, y: wasOrigin.y, d: wasOrigin.d };
      el.movido = true;
      recompute(map);
      return true;
    }
    const b = M.box(el), w = b.w + (ex ? k : 0), h = b.h + (ex ? 0 : k);
    if (w < 1 || h < 1 || w > MAX_SIDE || h > MAX_SIDE) return false;
    saveStep(map);
    const ownOnes = new Set(el.celdas.map(([x, y]) => key(x, y)));
    // On which side of the room each thing hanging from it is (an exit is outside; a door, inside or outside the wall).
    const side = [];
    for (const s of map.salidas) if (s.de === el.id) side.push([s, s.d]);
    for (const q of map.puertas) {
      const v = DIR[q.d];
      if (ownOnes.has(key(q.x, q.y)) && !ownOnes.has(key(q.x + v[0], q.y + v[1]))) side.push([q, q.d]);
      else if (!ownOnes.has(key(q.x, q.y)) && ownOnes.has(key(q.x + v[0], q.y + v[1]))) side.push([q, mod4(q.d + 2)]);
    }
    const c = map.cursor, wasOrigin = map.salidas.find((s) => s.de === el.id && s.x === c.x && s.y === c.y);
    // The wall that moves: the right one (x) or the bottom one (y); what is in the row or column that goes away stays in the new last one.
    const wallSide = ex ? 1 : 2, lastOne = ex ? b.x + b.w - 1 : b.y + b.h - 1;
    for (const [o, d] of side) {
      if (d === wallSide) { if (ex) o.x += k; else o.y += k; }
      else if (k < 0 && d !== mod4(wallSide + 2) && (ex ? o.x : o.y) === lastOne) { if (ex) o.x -= 1; else o.y -= 1; }
    }
    el.celdas = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) el.celdas.push([b.x + i, b.y + j]);
    if (el.d % 2 === 0) { el.ancho = w; el.alto = h; } else { el.ancho = h; el.alto = w; }
    if (wasOrigin) map.cursor = { x: wasOrigin.x, y: wasOrigin.y, d: wasOrigin.d };
    el.movido = true;
    recompute(map);
    return true;
  };

  // Rectangle taken by everything drawn (in squares), with the exits and the cursor.
  M.limits = function (map) {
    let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    const look = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
    for (const e of map.elementos) for (const [x, y] of e.celdas) look(x, y);
    for (const s of map.salidas) look(s.x, s.y);
    look(map.cursor.x, map.cursor.y);
    for (const f of map.fichas || []) look(Math.floor(f.x), Math.floor(f.y));
    return { x0, y0, x1, y1 };
  };

  // ---- Tokens (the player's markers: characters, enemies, objects…) ----
  // They go on top of the plan; they are not part of what is rolled nor of the «Undo» history. Position `x, y` in squares (the center of
  // square (0, 0) is 0.5 / 0.5), in half-square steps. `n`: number within its color (shown when there is more than one of the same color).
  M.COLORS = [
    { id: "rojo", nombre: T("dungeon.red"), hex: "#d64545" }, { id: "azul", nombre: T("dungeon.blue"), hex: "#3f7fd6" },
    { id: "verde", nombre: T("dungeon.green"), hex: "#3fa65b" }, { id: "amarillo", nombre: T("dungeon.yellow"), hex: "#e0b83a" },
    { id: "naranja", nombre: T("dungeon.orange"), hex: "#e08a3a" }, { id: "violeta", nombre: T("dungeon.violet"), hex: "#8e5bc4" },
    { id: "celeste", nombre: T("dungeon.light_blue"), hex: "#3fb7c4" }, { id: "rosa", nombre: T("dungeon.pink"), hex: "#d65ba0" },
    { id: "blanco", nombre: T("dungeon.white"), hex: "#eeeeee" }, { id: "negro", nombre: T("dungeon.black"), hex: "#2a2a2a" },
  ];
  M.SIZES = [{ id: 1, nombre: T("dungeon.small"), r: 7 }, { id: 2, nombre: T("dungeon.medium"), r: 11 }, { id: 3, nombre: T("dungeon.large"), r: 29 }, { id: 4, nombre: T("dungeon.huge"), r: 45 }];

  // `origin` ({ x, y } in squares): where it falls; if not given, the origin of the next roll (`map.cursor`). It is also used for
  // other plans with tokens (that of the settlement: `origin` = the square).
  M.addSheet = function (map, color, size, origin) {
    if (!M.COLORS.some((c) => c.id === color)) color = "rojo";
    if (!M.SIZES.some((t) => t.id === Number(size))) size = 2;
    map.fichas = map.fichas || [];
    map.fsig = map.fsig || 1;
    // It falls on the square of the origin (or the nearest free one), so as not to cover another token.
    const o = origin || map.cursor || { x: 0, y: 0 }, x0 = o.x + 0.5, y0 = o.y + 0.5;
    let x = x0, y = y0;
    find: for (let r = 0; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (!map.fichas.some((f) => f.x === x0 + dx && f.y === y0 + dy)) { x = x0 + dx; y = y0 + dy; break find; }
    }
    const n = map.fichas.filter((f) => f.color === color).reduce((m, f) => Math.max(m, f.n || 1), 0) + 1;
    const f = { id: map.fsig++, x, y, color, tam: Number(size), n };
    map.fichas.push(f);
    return f;
  };

  // Leaves the token at (x, y) squares (rounded to half a square).
  M.moveSheet = function (map, id, x, y) {
    const f = (map.fichas || []).find((q) => q.id === id);
    if (!f) return false;
    f.x = Math.round(x * 2) / 2;
    f.y = Math.round(y * 2) / 2;
    return true;
  };

  M.removeSheet = function (map, id) {
    const before = (map.fichas || []).length;
    map.fichas = (map.fichas || []).filter((f) => f.id !== id);
    return map.fichas.length < before;
  };

  // Box (in squares) of an element.
  M.box = function (el) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of el.celdas) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };

  // Silhouette of a room in local coordinates (u across, v towards the back, both from 0 to 1). Returns a list of points
  // or { ellipse: true } for the circular one. `seed` fixes the shape of the irregular cave.
  M.silhouette = function (shape, seed) {
    const f = String(shape || "").toLowerCase();
    // Regular polygon with `n` sides and a flat side against the entrance wall (v = 0); it is stretched to fill the box from 0 to 1.
    // So it always has a face next to the grid (the octagon and the hexagon, also on the opposite walls and, the octagon, on the sides).
    const regular = (n) => {
      const startAt = -Math.PI / 2 + Math.PI / n;   // a vertex at each end of the entrance side
      const p = Array.from({ length: n }, (_, i) => { const a = startAt + (i * 2 * Math.PI) / n; return [Math.cos(a), Math.sin(a)]; });
      const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      return p.map(([x, y]) => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]);
    };
    if (f.includes("circular")) return { ellipse: true };
    if (f.includes("triang")) return { puntos: [[0, 0], [1, 0], [0.5, 1]] };
    if (f.includes("pentag")) return { puntos: regular(5) };
    if (f.includes("hexag")) return { puntos: regular(6) };
    if (f.includes("octog") || f.includes("octag")) return { puntos: regular(8) };
    if (f.includes("trapez")) return { puntos: [[0, 0], [1, 0], [0.8, 1], [0.2, 1]] };
    if (f.includes("cueva") || f.includes("cave") || f.includes("irregular")) {
      let s = (Number(seed) || 1) * 9301 + 49297;
      const az = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      return { irregular: true, puntos: Array.from({ length: 14 }, (_, i) => { const a = (i * 2 * Math.PI) / 14, r = 0.36 + 0.14 * az(); return [0.5 + r * Math.cos(a) * 1.05, 0.5 + r * Math.sin(a) * 1.05]; }) };
    }
    return { puntos: [[0, 0], [1, 0], [1, 1], [0, 1]] };
  };

  // ---- Dungeon generated whole (requested by the player, 2026-12-10) ----
  // «Generate» builds everything that is missing at once, hidden, and it is revealed as it is explored. What is generated is saved on the
  // entrance plan: `root.gen = { grupos: [...], ver }`. Each group is what came out of an exit (one roll: what is behind
  // a door, a corridor segment, some stairs and what there is on reaching another level…): { id, mapa, x, y, d (the exit),
  // de (the element it comes out of), lineas, rastro, sugerencias (what the roll would have said), visto }. The elements and the
  // doors of a group carry `g` (its id); `fin`: the plan where it ended (if some stairs led to another level). `ver`: «Reveal» (everything is seen, the unexplored dimmer) / «Hide».
  const exitKey = (e) => e.mapa + ":" + e.x + "," + e.y + "," + e.d;
  M.generatedOne = function (data, map) { const r = map && M.root(data, map); return (r && r.gen) || null; };
  M.group = function (data, map, g) { const gen = M.generatedOne(data, map); return (g && gen && gen.grupos[g - 1]) || null; };
  // Is it hidden (an element or a door of a group not explored yet)? With `all`, «Reveal» does not count.
  M.isHidden = function (data, map, obj, everything) {
    if (!obj || !obj.g) return false;
    const gen = M.generatedOne(data, map), gr = gen && gen.grupos[obj.g - 1];
    return !!gr && !gr.visto && (everything || !gen.ver);
  };
  // The unexplored groups that can already be reached: their exit comes out of something seen (or of what there was before generating).
  M.pendingOnes = function (data, map) {
    const gen = M.generatedOne(data, map);
    if (!gen) return [];
    const st = M.state(data);
    return gen.grupos.filter((gr) => {
      if (gr.visto) return false;
      const m = st.mapas.find((x) => x.id === gr.mapa), de = m && m.elementos.find((e) => e.id === gr.de);
      return !!m && (!de || !M.isHidden(data, m, de, true));
    });
  };
  // What is drawn of a plan: without the hidden part; the unexplored exits of what was generated are those of the pending groups
  // (with id "g<n>"). With «Reveal», everything, and the unexplored carries `off`.
  M.view = function (data, map) {
    const gen = M.generatedOne(data, map);
    if (!gen) return map;
    const look = (o) => !M.isHidden(data, map, o, true) ? o : gen.ver ? Object.assign({}, o, { off: true }) : null;
    const exits = map.salidas.slice();
    for (const gr of M.pendingOnes(data, map)) if (gr.mapa === map.id) exits.push(Object.assign({ id: "g" + gr.id, x: gr.x, y: gr.y, d: gr.d, de: gr.de, grupo: gr.id }, gr.secreta ? { secreta: true } : {}));
    return Object.assign({}, map, { elementos: map.elementos.map(look).filter(Boolean), puertas: map.puertas.map(look).filter(Boolean), salidas: exits });
  };
  // The group revealed when advancing from `map`: that of the chosen exit (the cursor) or, otherwise, the first pending one of that plan
  // (or of another level). null if there is nothing left to explore.
  M.groupToAdvance = function (data, map) {
    const pending = M.pendingOnes(data, map), c = map.cursor;
    return pending.find((g) => g.mapa === map.id && g.x === c.x && g.y === c.y) || pending.find((g) => g.mapa === map.id) || pending[0] || null;
  };
  // Reveals a group: it becomes seen, its plan becomes the current one (that of the last level it reached) and the next thing comes out of its first
  // pending exit. Returns { grupo, mapa } (the plan where it ended) or null.
  M.reveal = function (data, map, g) {
    const gen = M.generatedOne(data, map), gr = gen && gen.grupos[g - 1];
    if (!gr || gr.visto) return null;
    gr.visto = true;
    const st = M.state(data), lvl = M.levels(data, map);
    // Where the roll ended (some stairs may have led to another level, and even back).
    const where = lvl.find((m) => m.id === (gr.fin || gr.mapa)) || lvl.find((m) => m.id === gr.mapa) || map;
    const nextId = M.pendingOnes(data, where).find((x) => x.mapa === where.id && where.elementos.some((e) => e.id === x.de && e.g === g));
    if (nextId) where.cursor = { x: nextId.x, y: nextId.y, d: nextId.d };
    st.actual = where.id;
    // The player stays at the last thing revealed on that plan (without the corridor segments added on their own).
    const theirOwn = where.elementos.filter((e) => e.g === g), latest = theirOwn.filter((e) => !e.auto).pop() || theirOwn.pop();
    if (latest) M.setHere(data, where, latest.id);
    return { grupo: gr, mapa: where };
  };

  // Requested by the player (2026-12-11): when generating, no corridor runs side by side with another (they look like a double one or, in a cave,
  // like a single one). The walls of a corridor square are its edges that are not the path: neither where you enter (behind
  // `d0`) nor where it goes on (`d0`, or `d1` in the last one). Does any of the `newOnes` corridors have a wall against the wall of another
  // corridor, without a door, an opening or an exit on that edge? (A tip against something else does not count: a wall goes there.)
  const wallsOf = (e, i) => [0, 1, 2, 3].filter((d) => d !== mod4(e.d0 + 2) && d !== (i === e.celdas.length - 1 ? e.d1 : e.d0));
  const edgeBetween = (x, y, d) => { const a = key(x, y), b = key(x + DIR[d][0], y + DIR[d][1]); return a < b ? a + "|" + b : b + "|" + a; };
  M.sideBySide = function (map, freshOnes) {
    const en = new Map(), steps = new Set();
    for (const e of map.elementos) if (e.tipo === "pasillo") e.celdas.forEach(([x, y], i) => en.set(key(x, y), { e, i }));
    for (const q of map.puertas) steps.add(edgeBetween(q.x, q.y, q.d));
    for (const s of map.salidas) steps.add(edgeBetween(s.x, s.y, mod4(s.d + 2)));
    for (const e of freshOnes) {
      if (e.tipo !== "pasillo") continue;
      for (let i = 0; i < e.celdas.length; i++) {
        const [x, y] = e.celdas[i];
        for (const d of wallsOf(e, i)) {
          const o = en.get(key(x + DIR[d][0], y + DIR[d][1]));
          if (!o || o.e === e || !wallsOf(o.e, o.i).includes(mod4(d + 2)) || steps.has(edgeBetween(x, y, d))) continue;
          return true;
        }
      }
    }
    return false;
  };

  // Generates everything missing from a dungeon from its unused exits (on all its levels), one at a time, in order (the oldest
  // first). `op.run(map, exit)` runs the roll of that exit on that plan (with the cursor there) and returns
  // { lineas, rastro, sugerencias } (null or an error = it did not work). `op.salas`: how many rooms it has in total (0 = no limit: up to
  // `op.tope`, 60); on reaching it, the remaining exits are closed (wall). `op.snapshot()` / `op.restore(f)`: what a roll changes outside the plan
  // (e.g. the counters), to go back. It rolls no dice: it only decides what is rerolled.
  // Nothing overlaps and no corridor is left side by side with another (see sideBySide): if what came up collides, that exit is rerolled (up to 4 times) and, if there is no way, the roll
  // that opened it is also redone (up to 2 times; with everything that came after; only if it is one of the last ones or it was the only exit); if
  // that fails too, that exit is closed. With a fixed size, whatever would leave the dungeon without any exit too soon does not fit. An exit that leads right
  // into something already drawn is joined to it with a door. Returns { grupos, salas, niveles } or null if it was already generated.
  // Requested by the player (2026-12-11), so that the randomness does not show: (1) some stairs (or whatever changes level) have to
  // lead to some room on the level they reach (otherwise, stray corridors are left in between). What is on the other side is generated
  // first (its exits go at the front of the queue) until a room appears on that level (or it joins something that was there before on that
  // level); if it closes without any, it is undone and the roll of the stairs is rerolled (like any other that does not fit). (2) With a fixed size, no more than one level every LEVEL_EVERY rooms: whatever would open one too many does not
  // fit. The stairs of the entrance (crossed at the start) do not count for either of the two.
  const REDO_UNTIL = 4, LEVEL_EVERY = 10;
  M.generate = async function (data, root, op) {
    root = M.root(data, root);
    if (!root || root.gen) return null;
    op = op || {};
    const st = M.state(data), rid = root.id;
    const lvl = () => st.mapas.filter((m) => m.id === rid || m.base === rid);
    const rooms = () => lvl().reduce((n, m) => n + m.elementos.filter((e) => e.tipo === "sala").length, 0);
    const limit = Number(op.salas) > 0 ? Number(op.salas) : (op.tope || 60), budget = op.budget || 1500;
    const roomsBefore = rooms();
    let groups = [], queue = [];
    // An empty plan (e.g. «New map»): it starts at the entrance, where the origin is.
    if (!lvl().some((m) => m.elementos.length || m.salidas.length)) root.salidas.push({ id: root.sig++, x: root.cursor.x, y: root.cursor.y, d: root.cursor.d });
    // Stairs given by the last roll and not crossed yet (e.g. the entrance «Some stairs go down…») have no exit: the
    // first thing is to cross them (the roll of `run` does it). A fake exit is placed in front of them (`cruce`), which is removed later.
    for (const m of lvl()) {
      const e = M.pendingStairs(m), v = e && DIR[e.d];
      if (e) m.salidas.unshift({ id: m.sig++, x: e.celdas[0][0] + v[0], y: e.celdas[0][1] + v[1], d: e.d, de: e.id, cruce: true });
    }
    for (const m of lvl()) for (const s of m.salidas) queue.push({ mapa: m.id, x: s.x, y: s.y, d: s.d, de: s.de, parentItem: -1, cruce: !!s.cruce, branch: -1, secreta: !!s.secreta });
    const maxLevels = Number(op.salas) > 0 ? Math.max(lvl().length + (queue.some((c) => c.cruce) ? 1 : 0), Math.ceil(Number(op.salas) / LEVEL_EVERY)) : Infinity;
    // `branches`: the levels a roll reached (by some stairs) and where there is still no room on their side:
    // { ci (index of the roll in the list of runs), nivel (the plan), k (its number: ci and something more if the roll reached several) }.
    // The new exits on the level of one of them carry its `k` in `branch` (that of the newest one on that level) and go at the front of
    // the queue, first those of the newest; the others, at the back (branch −1). When the newest has none left, what was on its side
    // closed without reaching a room.
    let branches = [];
    const sortBy = (newOnes) => {
      const aliveOnes = new Set(branches.map((r) => r.k));
      const fromBranch = (mapId) => { for (let i = branches.length - 1; i >= 0; i--) if (branches[i].nivel === mapId) return branches[i].k; return -1; };
      for (const q of newOnes) q.branch = fromBranch(q.mapa);
      for (const q of queue) if (!aliveOnes.has(q.branch)) q.branch = -1;
      // (A secret passage goes before the others: otherwise, on reaching the planned rooms it was closed without leading anywhere.)
      queue = newOnes.filter((q) => q.branch >= 0).concat(newOnes.filter((q) => q.branch < 0 && q.secreta), queue, newOnes.filter((q) => q.branch < 0 && !q.secreta));
      queue.sort((a, b) => (a.branch >= 0 ? -a.branch : Infinity) - (b.branch >= 0 ? -b.branch : Infinity) || 0);
    };
    // Forced ones: exits that were the only one and did not fit: so as not to close the dungeon too soon, the rules
    // about how it looks do not count there (corridors side by side, limit of levels, stairs that lead to a room); overlapping does.
    const runsDone = [], attempts = new Map(), remade = new Map(), forcedOnes = new Set();
    const snapshot = () => JSON.stringify({ mapas: lvl(), queue, grupos: groups, branches, actual: st.actual, ext: op.snapshot ? op.snapshot() : null });
    const restore = (f) => {
      const o = JSON.parse(f), i = Math.max(0, st.mapas.findIndex((m) => m.id === rid));
      st.mapas = st.mapas.filter((m) => !(m.id === rid || m.base === rid));
      st.mapas.splice(i, 0, ...o.mapas);
      queue = o.queue; groups = o.grupos; branches = o.branches; st.actual = o.actual;
      if (op.restore) op.restore(o.ext);
    };
    const groupOf = (mapId, itemId) => { const m = M.find(data, mapId), e = m && m.elementos.find((x) => x.id === itemId); return (e && e.g) || undefined; };
    // Does any door or opening of the group `gid` join something from before the roll `ci` (or from before generating)? A door is
    // in the square of one element and leads (by `d`) to that of another.
    const joinsBefore = (gid, ci, level) => lvl().some((x) => x.id === level && x.puertas.some((q) => {
      if (q.g !== gid) return false;
      const en = (cx, cy) => x.elementos.find((el) => el.celdas.some(([a, b]) => a === cx && b === cy));
      const a = en(q.x, q.y), b = en(q.x + DIR[q.d][0], q.y + DIR[q.d][1]);
      return !!a && !!b && [a, b].some((el) => !el.g || el.g <= ci);
    }));
    // A roll that did not fit: once more from that exit; if there is no way, the roll that opened it is redone; if that fails too, a wall.
    const fail = (e, f) => {
      restore(f);
      const k = exitKey(e), n = (attempts.get(k) || 0) + 1;
      attempts.set(k, n);
      if (n < 4) return;
      // Redoing the roll that opened it also undoes everything that came after: only if it is recent (otherwise, in a large
      // dungeon dozens of rolls were lost over and over and the budget ran out with half of the rooms) or if this
      // exit is the only one left (closing it would leave the dungeon without a path).
      const pa = e.parentItem >= 0 ? runsDone[e.parentItem] : null, pk = pa && exitKey(pa.exit);
      const recent = runsDone.length - e.parentItem <= REDO_UNTIL;
      const onlyOne = lvl().every((x) => x.salidas.every((q) => q.cruce || (x.id === e.mapa && q.x === e.x && q.y === e.y && q.d === e.d)));
      if (pa && (remade.get(pk) || 0) < 2 && (recent || onlyOne)) {
        remade.set(pk, (remade.get(pk) || 0) + 1);
        attempts.delete(k);
        runsDone.length = e.parentItem;
        restore(pa.snapshot);
        return;
      }
      if (onlyOne && !forcedOnes.has(k)) { forcedOnes.add(k); attempts.delete(k); return; }
      queue.shift();
      const mm = M.find(data, e.mapa);
      if (mm) mm.salidas = mm.salidas.filter((q) => !(q.x === e.x && q.y === e.y && q.d === e.d));
    };
    withoutHistory = true;
    let runsCount = 0;
    try {
      while ((queue.length || branches.length) && runsCount < budget && rooms() < limit) {
        // What there was on the other side of some stairs is over (none of its exits is left) without reaching any room:
        // those stairs do not fit (everything since their roll is undone).
        const cap = branches[branches.length - 1];
        if (cap && !(queue.length && queue[0].branch === cap.k)) {
          const c = runsDone[cap.ci];
          runsDone.length = cap.ci;
          fail(c.exit, c.snapshot);
          continue;
        }
        const e = queue[0], m = M.find(data, e.mapa);
        if (!m || !m.salidas.some((q) => q.x === e.x && q.y === e.y && q.d === e.d)) { queue.shift(); continue; }
        // It leads right into something already drawn: it is joined to it with a door or an opening (without rolling; see joinWith).
        if (!e.cruce && occupiedOnes(m).has(key(e.x, e.y))) {
          queue.shift();
          m.salidas = m.salidas.filter((q) => !(q.x === e.x && q.y === e.y && q.d === e.d));
          if (joinWith(m, e, Object.assign({ g: groupOf(m.id, e.de) }, e.secreta ? { secreta: true } : {}))) {
            // If what is behind some stairs joins something from before, it already leads somewhere.
            const o = m.elementos.find((el) => el.celdas.some(([x, y]) => x === e.x && y === e.y));
            if (o) { branches = branches.filter((ra) => !(ra.nivel === m.id && (!o.g || o.g <= ra.ci))); sortBy([]); }
          }
          continue;
        }
        const f = snapshot();
        queue.shift();
        m.cursor = { x: e.x, y: e.y, d: e.d };
        st.actual = m.id;
        const nextIdBefore = {}, doorsBefore = {};
        for (const x of lvl()) { nextIdBefore[x.id] = x.sig; doorsBefore[x.id] = x.puertas.length; }
        let r = null;
        try { r = await op.run(m, e); } catch (err) { r = null; }
        runsCount++;
        const freshOnes = [];
        for (const x of lvl()) for (const el of x.elementos) if (!(x.id in nextIdBefore) || el.id >= nextIdBefore[x.id]) freshOnes.push(el);
        const forced = forcedOnes.has(exitKey(e));
        const touching = () => !forced && lvl().some((x) => M.sideBySide(x, x.elementos.filter((el) => freshOnes.includes(el))));
        // Nor does what closes the dungeon too soon fit: if with a fixed size there are still rooms missing and no exit is left
        // on any level (e.g. a corridor that turned around and joined another, when it was the only path), it is rerolled.
        const closes = () => Number(op.salas) > 0 && rooms() < limit && lvl().every((x) => !x.salidas.some((q) => !q.cruce));
        // Nor what falls on the square outside the entrance (0, −1): the exterior is there (without this, a corridor could reach
        // it and look like the start of the entrance one).
        const outside = () => !!M.find(data, rid) && M.find(data, rid).elementos.some((el) => freshOnes.includes(el) && el.celdas.some(([x, y]) => x === 0 && y === -1));
        // Nor what opens one level too many (see LEVEL_EVERY).
        const tooMany = () => !forced && lvl().length > Math.max(maxLevels, Object.keys(nextIdBefore).length);
        if (r && freshOnes.length && !freshOnes.some((el) => el.superpone || el.choca) && !touching() && !closes() && !outside() && !tooMany()) {
          const gid = groups.length + 1, ci = runsDone.length;
          for (const el of freshOnes) el.g = gid;
          if (e.cruce) m.salidas = m.salidas.filter((q) => !q.cruce);
          for (const x of lvl()) x.puertas.forEach((q, i) => { if (!(x.id in doorsBefore) || i >= doorsBefore[x.id]) q.g = gid; });
          // Pending stairs are fulfilled with a new room on their level, from a roll that came out of that level (not from
          // other stairs that reach another part of it), or with a join to something from before on their level. What changes level without reaching a room there stays pending. (In the roll of
          // the stairs the joins are not looked at: their entrance door already joins something from before.)
          const changes = !e.cruce && (st.actual !== e.mapa || freshOnes.some((el) => el.tipo === "escalera" && el.llegada));
          const withRoom = new Set(lvl().filter((x) => x.elementos.some((el) => el.tipo === "sala" && freshOnes.includes(el))).map((x) => x.id));
          branches = branches.filter((r) => !((withRoom.has(r.nivel) && e.mapa === r.nivel) || (!changes && joinsBefore(gid, r.ci, r.nivel))));
          // Each level it reached (it can be more than one: going down and down again, or up and back) stays pending; first the one
          // where it ended, so one in between (without any exit there) is the first thing that does not fit.
          if (changes && !forced) {
            const arrived = lvl().filter((x) => x.elementos.some((el) => el.llegada && freshOnes.includes(el)) && !withRoom.has(x.id)).map((x) => x.id);
            arrived.sort((a, b) => (b === st.actual) - (a === st.actual));
            arrived.forEach((level, i) => branches.push({ ci, nivel: level, k: ci + i / 100 }));
          }
          const newOnes = [];
          for (const x of lvl()) for (const s of x.salidas) if (!(x.id in nextIdBefore) || s.id >= nextIdBefore[x.id]) newOnes.push({ mapa: x.id, x: s.x, y: s.y, d: s.d, de: s.de, parentItem: ci, branch: -1, secreta: !!s.secreta });
          sortBy(newOnes);
          groups.push({ id: gid, mapa: e.mapa, x: e.x, y: e.y, d: e.d, de: e.de, secreta: e.secreta || undefined, fin: st.actual, lineas: (r.lineas || []).filter((l) => l.tipo !== "ayuda"), rastro: r.rastro || null, sugerencias: r.sugerencias || [], ofertas: r.ofertas && r.ofertas.length ? r.ofertas : undefined, visto: false });
          runsDone.push({ snapshot: f, exit: e });
          continue;
        }
        fail(e, f);
      }
    } finally { withoutHistory = false; }
    // What is left over is closed: no unused exits on any level. One that leads right into something already drawn is joined to it
    // (as in the loop above).
    for (const m of lvl()) {
      const occup = occupiedOnes(m);
      for (const q of m.salidas) if (!q.cruce) joinWith(m, q, Object.assign({ g: groupOf(m.id, q.de) }, q.secreta ? { secreta: true } : {}), occup);
      m.salidas = []; m.historial = []; m.cambios = (m.cambios || 0) + 1;
    }
    const r0 = M.find(data, rid);
    r0.gen = { grupos: groups, ver: false };
    const prim = M.pendingOnes(data, r0).find((g) => g.mapa === rid);
    if (prim) r0.cursor = { x: prim.x, y: prim.y, d: prim.d };
    st.actual = rid;
    return { grupos: groups.length, salas: rooms() - roomsBefore, niveles: lvl().length };
  };

  // Redoes all the dungeons of a list (requested by the player, 2026-12-10: so that current games use the new tables).
  // `def` is the definition of the list; its dungeons are the items with the fixed `campos` of `def.mapa.generador.mazmorras`
  // (e.g. type = dungeon). Each one is deleted with what it has inside (by the field of the list that points to the same list, e.g.
  // «inside of») and, in its place (same position, same «inside of», crossed out if it was, same generator batch), another comes up:
  // `execute(proc, entry)` runs the generator's procedure (returns { nombre, notas, …fields }) and
  // `draw(name, id, batch, terrain, fields)` builds its plan (the entrance). All the plans are deleted (they all belong to some
  // dungeon); those that did not belong to a dungeon of the list are also redone, as a new dungeon (inside the place they
  // were tied to, if it is still there). The journal's rolls stay, but without the deleted plans. Returns how many were redone.
  M.redo = async function (game, list, def, { execute: execute, draw, newId: newId }) {
    const data = game.datos;
    const g = (def && def.mapa && def.mapa.generador) || {}, gm = g.mazmorras || {};
    const fixedOnes = Object.entries(gm.campos || {});
    if (!fixedOnes.length || !gm.procedimiento) return 0;
    const parentItem = (Object.entries(def.campos || {}).find(([, d]) => d.tipo === "lista" && d.lista === list) || [])[0] || null;
    const items = game.list(list);
    const isDungeonItem = (it) => fixedOnes.every(([k, v]) => String(((it.campos || {})[k]) ?? "") === String(v));
    const oldOnes = items.filter(isDungeonItem), ofOld = new Set(oldOnes.map((x) => x.id));
    const plans = data.mazmorras ? data.mazmorras.mapas : [];
    // The interior plans of the points of interest (with their floors) are not dungeons: they are kept.
    const ofInterior = (m) => !!(m.interior || plans.some((r) => r.id === m.base && r.interior));
    const interiors = plans.filter(ofInterior), interiorIds = new Set(interiors.map((m) => m.id));
    const looseOnes = plans.filter((m) => !m.base && !ofInterior(m) && !(m.lugar && ofOld.has(m.lugar)));
    if (!oldOnes.length && !looseOnes.length) return 0;
    // What goes away: the dungeons and everything inside them.
    const outOnes = new Set(ofOld);
    if (parentItem) {
      let grew = true;
      while (grew) {
        grew = false;
        for (const it of items) if (!outOnes.has(it.id) && outOnes.has((it.campos || {})[parentItem])) { outOnes.add(it.id); grew = true; }
      }
    }
    const errands = oldOnes.map((v) => ({ oldOne: v, dentro: parentItem ? String((v.campos || {})[parentItem] || "") : "", cerrado: !!v.cerrado, batch: v.generado }));
    for (const m of looseOnes) {
      const l = parentItem && m.lugar && items.find((x) => x.id === m.lugar && !outOnes.has(x.id));
      errands.push({ dentro: l ? l.id : "", cerrado: false, batch: m.generado });
    }
    // The new dungeons, with the generator's procedure (the terrain is that of the place where it is, if it has one).
    for (const e of errands) {
      const where = e.dentro && items.find((x) => x.id === e.dentro);
      e.terreno = where && g.campo_terreno ? String((where.campos || {})[g.campo_terreno] || "") : "";
      e.res = (await execute(gm.procedimiento, { terreno: e.terreno })) || {};
    }
    const newFrom = new Map(), scene = game.sceneNumber();
    for (const e of errands) {
      e.extra = {};
      for (const [k, v] of Object.entries(e.res)) if (k !== "nombre" && k !== "notas" && def.campos && def.campos[k] && v !== null && v !== undefined && v !== "") e.extra[k] = v;
      e.item = { id: newId(), nombre: String(e.res.nombre || T("dungeon.dungeon_2")).trim(), notas: e.res.notas || "", campos: Object.assign({}, gm.campos, e.extra), cerrado: e.cerrado, escena: scene };
      if (e.batch !== undefined) e.item.generado = e.batch;
      if (e.oldOne) newFrom.set(e.oldOne.id, e.item);
    }
    // A dungeon inside another one that was redone stays inside the new one.
    for (const e of errands) {
      let d = e.dentro;
      if (d && outOnes.has(d)) d = newFrom.has(d) ? newFrom.get(d).id : "";
      if (parentItem && d) e.item.campos[parentItem] = d;
    }
    const newOne = [];
    for (const it of items) { if (newFrom.has(it.id)) newOne.push(newFrom.get(it.id)); else if (!outOnes.has(it.id)) newOne.push(it); }
    for (const e of errands) if (!e.oldOne) newOne.push(e.item);
    data.listas[list] = newOne;
    if (N.connections) for (const id of outOnes) N.connections.removeFrom(game, list, id);
    // The old plans go away (and the journal stops naming them: a new plan can have the same id); then, the new entrances.
    for (const en of data.diario || []) if (en.mazmorra && !Object.keys(en.mazmorra.despues || {}).every((id) => interiorIds.has(id))) delete en.mazmorra;
    data.mazmorras = { actual: null, mapas: interiors };
    for (const e of errands) await draw(e.item.nombre, e.item.id, e.batch, e.terreno, e.extra);
    game.change();
    return errands.length;
  };

  // ---- Points of interest on the plan (requested by the player, 2026-12-16): a place written down inside a dungeon (or an interior
  // plan) is linked to one of its rooms, corridors or stairs. It is saved in the element (`puntos`: ids of places), so
  // «Undo» and «Remove from the map» take it with them. An element can have several; a place is in only one. A corridor of
  // several segments keeps it in its first segment.
  M.pointOf = function (data, placeId) {   // → { mapa, el } or null
    for (const m of M.state(data).mapas) for (const e of m.elementos) if ((e.puntos || []).includes(placeId)) return { mapa: m, el: e };
    return null;
  };
  // Links it to the element `itemId` of the plan `mapId` (without `mapId`, it unlinks it). Returns false if that element does not exist.
  M.linkPoint = function (data, placeId, mapId, itemId) {
    const m = mapId ? M.find(data, mapId) : null, e0 = m && m.elementos.find((e) => e.id === itemId);
    if (mapId && !e0) return false;
    for (const x of M.state(data).mapas) for (const e of x.elementos) {
      if (!(e.puntos || []).includes(placeId)) continue;
      e.puntos = e.puntos.filter((id) => id !== placeId);
      if (!e.puntos.length) delete e.puntos;
    }
    if (!e0) return true;
    const e = e0.tipo === "pasillo" ? M.firstSegment(m, e0) : e0;
    e.puntos = (e.puntos || []).concat(placeId);
    return true;
  };
  // Removes the places that no longer exist (`exists(id)`). Returns how many it removed.
  M.forgetPoints = function (data, exists) {
    let n = 0;
    for (const m of M.state(data).mapas) for (const e of m.elementos) {
      if (!e.puntos) continue;
      const remaining = e.puntos.filter((id) => exists(id));
      n += e.puntos.length - remaining.length;
      if (remaining.length) e.puntos = remaining; else delete e.puntos;
    }
    return n;
  };
  // The entrance plan that belongs to a place (a dungeon or the interior of a point of interest), or null.
  M.planOfPlace = function (data, placeId) {
    return (placeId && M.state(data).mapas.find((x) => x.lugar === placeId && !x.base)) || null;
  };

  N.dungeon = M;
})(Narrador);
