// Plan of a settlement: a grid of squares (grass, water, street, plaza, crop, woods…) with buildings on top.
// It belongs to the engine, not to a pack: the pack says how much of each thing by size and terrain (`mapa.asentamiento`) and
// the colors; here squares are only laid out and drawn. It is optional: a settlement without a plan works the same.
//
// It is saved in `game.datos.asentamientos` → { planos: [plan] }. Each plan:
//   { v, lugar, lado, celdas: ["..~~", …], edificios: [...], cultivos: [...], muelles: [...], muralla, agua, plaza, sem, tamano, terreno }
//  - `celdas`: one string per row, one character per square: «.» grass, «~» water, «=» street, «o» plaza, «h» building,
//    «#» crop, «T» woods, «t» single tree, «r» rock, «c» pond, «m» dock.
//  - `edificios`: { x, y, w, h, destacado, espacio, forma }: the highlighted ones are the spaces for the points of interest
//    (as many as fit in the settlement by its size), numbered from the plaza outwards.
//  - `espacios`: { "space number": id of the place that takes it } (the points of interest; see A.sync and A.move).
//  - `agua`: which side the water is on (0 up, 1 right, 2 down, 3 left) or −1 if there is none.
// Drawing: each type of square joins its neighbors of the same type (autotile): loose corners are rounded,
// inner corners are filled and streets go from center to center, so the cuts between squares do not show.
(function (N) {
  "use strict";

  const T = N.language.t;
  const A = {};
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  A.DIR = DIR;
  const chance = (n) => N.utils.random(n);
  const between = (a, b) => (b <= a ? a : a + chance(b - a + 1) - 1);
  const prob = (p) => p > 0 && chance(10000) <= Math.round(p * 10000);
  const num = (v, d) => (Number.isFinite(Number(v)) && v !== "" && v !== null && v !== undefined ? Number(v) : d);
  const shuffle = (xs) => { for (let i = xs.length - 1; i > 0; i--) { const j = chance(i + 1) - 1; [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };

  A.state = function (data) {
    if (!data.asentamientos) data.asentamientos = { planos: [] };
    if (!Array.isArray(data.asentamientos.planos)) data.asentamientos.planos = [];
    return data.asentamientos;
  };
  A.ofPlace = function (data, placeId) {
    const st = data && data.asentamientos;
    return (st && Array.isArray(st.planos) && st.planos.find((p) => p.lugar === placeId)) || null;
  };
  // Saves the plan of a place (it replaces the one it had).
  A.save = function (data, placeId, plan) {
    const st = A.state(data);
    st.planos = st.planos.filter((p) => p.lugar !== placeId);
    plan.lugar = placeId;
    st.planos.push(plan);
    return plan;
  };
  A.remove = function (data, placeId) {
    const st = A.state(data), n = st.planos.length;
    st.planos = st.planos.filter((p) => p.lugar !== placeId);
    return st.planos.length !== n;
  };

  // ---- Points of interest in the spaces of the plan: `plan.espacios` = { "space number": id of the place }.
  // The engine does not know what a point of interest is: it receives ids. A place that is gone (deleted) or no longer belongs
  // to the settlement loses its space; a crossed-out one does not take it (another one can), but if nobody took it and it is
  // no longer crossed out, it goes back to its space.
  A.spaceNumbers = (plan) => ((plan && plan.edificios) || []).filter((e) => e.destacado).map((e) => e.espacio).sort((p, q) => p - q);
  A.spaceOf = (plan, id) => {
    const esp = (plan && plan.espacios) || {};
    const k = Object.keys(esp).find((x) => esp[x] === id);
    return k ? Number(k) : 0;
  };
  // Brings `plan.espacios` up to date with the places inside (the live ones, in order; the crossed-out ones): it removes what is left over and gives each
  // one that had none a random free space. Returns { cambio, withoutPlace: ids that did not fit }.
  A.sync = function (plan, liveOnes, crossedOnes) {
    const res = { cambio: false, withoutPlace: [] };
    if (!plan) return res;
    if (!isObject(plan.espacios)) { plan.espacios = {}; res.cambio = true; }
    const esp = plan.espacios, nums = A.spaceNumbers(plan), valid = new Set(nums.map(String));
    const live = new Set(liveOnes || []), crossed = new Set(crossedOnes || []), seen = new Set();
    for (const k of Object.keys(esp)) {
      const id = esp[k];
      if (!valid.has(k) || (!live.has(id) && !crossed.has(id)) || seen.has(id)) { delete esp[k]; res.cambio = true; } else seen.add(id);
    }
    for (const id of live) {
      if (A.spaceOf(plan, id)) continue;
      const freeOnes = nums.filter((n) => !esp[n]), reusable = nums.filter((n) => crossed.has(esp[n]));
      const pool = freeOnes.length ? freeOnes : reusable;
      if (!pool.length) { res.withoutPlace.push(id); continue; }
      esp[pool[chance(pool.length) - 1]] = id;
      res.cambio = true;
    }
    return res;
  };
  // Puts `id` in the space `n`. If another live one was taking it, they are swapped (the other one goes to the space `id` left,
  // if it had one). Returns false if there is no such space or it was already there.
  A.move = function (plan, id, n, liveOnes) {
    if (!plan || !A.spaceNumbers(plan).includes(Number(n))) return false;
    const esp = plan.espacios = isObject(plan.espacios) ? plan.espacios : {};
    const k = String(Number(n)), before = A.spaceOf(plan, id), other = esp[k];
    if (other === id) return false;
    if (before) delete esp[before];
    esp[k] = id;
    if (other && before && (liveOnes || []).includes(other)) esp[before] = other;
    return true;
  };
  const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);

  // ---- Pieces the player places by hand (requested by the player, 2026-12-13: the plan's «Pieces» button) ----
  // The terrain is painted one square at a time (`letra`: «.» grass, «=» street, «o» plaza, «~» water, «T» woods, «t» tree, «r» rock,
  // «c» pond). Buildings (houses, tents, spaces for points of interest), crops and docks are placed on the tapped square and
  // then moved, resized or removed; they are named with `ref`: { tipo: "edificios" | "cultivos" | "muelles", i }.
  // They do not touch the letters of the squares (the drawing of those things comes from their lists).
  A.TERRAINS = ".=o~Ttrc";
  const inner = (plan, x, y) => x >= 0 && y >= 0 && x < plan.lado && y < plan.lado;
  A.render = function (plan, x, y, isLetter) {
    if (!inner(plan, x, y) || typeof isLetter !== "string" || isLetter.length !== 1 || !A.TERRAINS.includes(isLetter) || plan.celdas[y][x] === isLetter) return false;
    const r = plan.celdas[y];
    plan.celdas[y] = r.slice(0, x) + isLetter + r.slice(x + 1);
    return true;
  };
  // The squares of a dock: the shore (x, y) and the `largo` ones that follow towards the water.
  const dockCells = (m) => Array.from({ length: (m.largo || 1) + 1 }, (_, k) => [m.x + DIR[m.d][0] * k, m.y + DIR[m.d][1] * k]);
  // What is at (x, y): the topmost thing in the drawing (building, dock, crop) or null.
  A.objectAt = function (plan, x, y) {
    const en = (o) => x >= o.x && y >= o.y && x < o.x + o.w && y < o.y + o.h;
    const ed = plan.edificios || [], mu = plan.muelles || [], cu = plan.cultivos || [];
    for (let i = ed.length - 1; i >= 0; i--) if (en(ed[i])) return { tipo: "edificios", i };
    for (let i = mu.length - 1; i >= 0; i--) if (dockCells(mu[i]).some(([a, b]) => a === x && b === y)) return { tipo: "muelles", i };
    for (let i = cu.length - 1; i >= 0; i--) if (en(cu[i])) return { tipo: "cultivos", i };
    return null;
  };
  A.object = (plan, ref) => (ref && Array.isArray(plan[ref.tipo]) && plan[ref.tipo][ref.i]) || null;
  // `p`: { tipo: "casa" | "carpa" | "espacio" | "cultivo" | "muelle" }. Returns { ref } or { error }.
  A.place = function (plan, p, x, y) {
    if (!inner(plan, x, y)) return { error: T("asentamiento.toca_adentro_del_plano") };
    const L = plan.lado, put = (list, o) => { (plan[list] = plan[list] || []).push(o); return { ref: { tipo: list, i: plan[list].length - 1 } }; };
    const box = (w, h) => ({ x: Math.min(x, L - w), y: Math.min(y, L - h), w, h });
    const type = p && p.tipo;
    if (type === "casa") return put("edificios", box(2, 2));
    if (type === "carpa") return put("edificios", Object.assign(box(1, 1), { forma: "carpa" }));
    if (type === "espacio") {
      const n = A.spaceNumbers(plan).reduce((m, k) => Math.max(m, k), 0) + 1;
      return put("edificios", Object.assign(box(2, 2), { destacado: true, espacio: n }));
    }
    if (type === "cultivo") return put("cultivos", Object.assign(box(3, 2), { d: 0 }));
    if (type === "muelle") {
      // From the shore towards the water: if land was tapped, towards the water next to it; if water was tapped, from the land next to it.
      const water = (a, b) => inner(plan, a, b) && "~m".includes(plan.celdas[b][a]);
      const lengthFrom = (a, b, d) => { let n = 0; while (n < 3 && water(a + DIR[d][0] * (n + 1), b + DIR[d][1] * (n + 1))) n++; return n; };
      let best = null;
      if (!water(x, y)) { for (let d = 0; d < 4; d++) { const n = lengthFrom(x, y, d); if (n && (!best || n > best.largo)) best = { x, y, d, largo: n }; } }
      else for (let d = 0; d < 4; d++) {
        const a = x - DIR[d][0], b = y - DIR[d][1];
        if (inner(plan, a, b) && !water(a, b)) { const n = lengthFrom(a, b, d); if (n && (!best || n > best.largo)) best = { x: a, y: b, d, largo: n }; }
      }
      return best ? put("muelles", best) : { error: T("asentamiento.un_muelle_va_en_la_orilla") };
    }
    return { error: T("asentamiento.no_se_poner_eso") };
  };
  // Moves what `ref` names dx, dy squares (without leaving the plan).
  A.moveObject = function (plan, ref, dx, dy) {
    const o = A.object(plan, ref);
    if (!o) return false;
    const cs = ref.tipo === "muelles" ? dockCells(o) : [[o.x, o.y], [o.x + o.w - 1, o.y + o.h - 1]];
    if (cs.some(([a, b]) => !inner(plan, a + dx, b + dy))) return false;
    o.x += dx; o.y += dy;
    return true;
  };
  // One square more or less in width (`axis` "x") or in height ("y"): it grows on the right or at the bottom. A dock gets longer or
  // shorter towards the water (only along the axis it runs).
  A.resizeObject = function (plan, ref, axis, change) {
    const o = A.object(plan, ref), k = Number(change) > 0 ? 1 : -1, ex = axis === "x";
    if (!o) return false;
    if (ref.tipo === "muelles") {
      if ((DIR[o.d][0] !== 0) !== ex) return false;
      const n = (o.largo || 1) + k, end = [o.x + DIR[o.d][0] * n, o.y + DIR[o.d][1] * n];
      if (n < 1 || n > 12 || !inner(plan, end[0], end[1])) return false;
      o.largo = n;
      return true;
    }
    const w = o.w + (ex ? k : 0), h = o.h + (ex ? 0 : k);
    if (w < 1 || h < 1 || o.x + w > plan.lado || o.y + h > plan.lado) return false;
    o.w = w; o.h = h;
    return true;
  };
  A.removeObject = function (plan, ref) {
    const o = A.object(plan, ref);
    if (!o) return false;
    plan[ref.tipo].splice(ref.i, 1);
    if (o.destacado && isObject(plan.espacios)) delete plan.espacios[String(o.espacio)];   // the point of interest that was there is left without a space
    return true;
  };
  // To «Undo» what was placed by hand: a copy of what the pieces change, and going back to it.
  A.snapshot = (plan) => JSON.stringify({ celdas: plan.celdas, edificios: plan.edificios || [], cultivos: plan.cultivos || [], muelles: plan.muelles || [], espacios: plan.espacios || {} });
  A.returnTo = (plan, snapshot) => { Object.assign(plan, JSON.parse(snapshot)); };

  // What the pack says (`mapa.asentamiento`) for a size and a terrain, joined. What is missing takes a small value.
  A.params = function (cfg, sizeId, terrain) {
    cfg = cfg || {};
    const t = Object.assign({}, (cfg.tamanos || {})[sizeId] || {});
    const te = Object.assign({}, cfg.terreno_defecto || {}, (cfg.terrenos || {})[terrain] || {});
    return {
      lado: Math.max(10, Math.min(80, Math.round(num(t.lado, 20)))),
      casas: Math.max(0, Math.round(num(t.casas, 12))),
      calles: Math.max(1, Math.min(4, Math.round(num(t.calles, 2)))),
      ramales: Math.max(0, Math.round(num(t.ramales, 0))),
      manzanas: Math.max(0, Math.min(1, num(t.manzanas, 0))),
      plaza: Math.max(0, num(t.plaza, 1.5)),
      cultivos: Math.max(0, Math.round(num(t.cultivos, 2) * num(te.cultivos, 1))),
      muelles: te.agua ? Math.max(0, Math.round(num(t.muelles, 1))) : 0,
      muralla: !!t.muralla,
      carpas: !!t.carpas,
      agua: !!te.agua,
      arboles: Math.max(0, Math.min(0.9, num(te.arboles, 0.2))),
      rocas: Math.max(0, Math.min(0.5, num(te.rocas, 0))),
      charcos: Math.max(0, Math.min(0.5, num(te.charcos, 0))),
      colores: Object.assign({}, cfg.colores || {}, te.colores || {}),
    };
  };

  // Builds a new plan with the parameters (see A.params) and as many highlighted spaces for points of interest as asked.
  // It uses the engine's randomness (N.utils.random), so the tests can fix it.
  A.generate = function (par, highlights) {
    const L = par.lado;
    const g = Array.from({ length: L }, () => Array(L).fill("."));
    const inner = (x, y) => x >= 0 && y >= 0 && x < L && y < L;
    const get = (x, y) => (inner(x, y) ? g[y][x] : null);
    const set = (x, y, c) => { if (inner(x, y)) g[y][x] = c; };

    // 1. Water on one side (coast): a shore that comes and goes, smoothed.
    let waterSide = -1, deep = 0;
    const edge = (side, t, k) => (side === 0 ? [t, k] : side === 1 ? [L - 1 - k, t] : side === 2 ? [t, L - 1 - k] : [k, t]);
    if (par.agua) {
      waterSide = chance(4) - 1;
      deep = Math.max(2, Math.round(L * 0.2));
      // The shore: random values every 5 squares, smoothly interpolated (so it comes and goes without steps in a row).
      const P = 5, points = Array.from({ length: Math.ceil(L / P) + 2 }, () => (chance(1000) / 1000) * 4 - 2);
      const depth = (t) => { const i = Math.floor(t / P), u = t / P - i, s = u * u * (3 - 2 * u); return deep + points[i] * (1 - s) + points[i + 1] * s; };
      for (let t = 0; t < L; t++) {
        const k = Math.round(depth(t));
        for (let j = 0; j < k; j++) { const [x, y] = edge(waterSide, t, j); set(x, y, "~"); }
      }
    }

    // 2. Plaza in the middle (shifted away from the water).
    let cx = Math.floor(L / 2) + between(-1, 1), cy = Math.floor(L / 2) + between(-1, 1);
    if (waterSide >= 0) { const s = Math.ceil(deep / 2); cx -= DIR[waterSide][0] * s; cy -= DIR[waterSide][1] * s; }
    const r = par.plaza;
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      if (get(x, y) === "." && ((x - cx) ** 2 + (y - cy) ** 2 <= r * r || (x === cx && y === cy))) set(x, y, "o");
    }
    const centerDist = (x, y) => Math.hypot(x - cx, y - cy);

    // 3. Main streets: from the plaza to the edges (the one that goes to the water, if there are docks, ends at the shore).
    let sides = shuffle([0, 1, 2, 3]);
    if (waterSide >= 0) sides = par.muelles > 0 ? [waterSide].concat(sides.filter((d) => d !== waterSide)) : sides.filter((d) => d !== waterSide);
    const waterEnd = [];
    const markStreet = (x, y) => { if (get(x, y) === ".") set(x, y, "="); };
    for (const d of sides.slice(0, par.calles)) {
      let x = cx, y = cy, n = 0;
      const per = DIR[(d + 1) % 4];
      for (;;) {
        const nx = x + DIR[d][0], ny = y + DIR[d][1];
        if (!inner(nx, ny)) break;
        if (get(nx, ny) === "~") { waterEnd.push([x, y]); break; }
        x = nx; y = ny; n++; markStreet(x, y);
        // Now and then it shifts one square sideways (away from the plaza), so that it is not ruler-straight.
        if (n > 2 && centerDist(x, y) > r + 2 && prob(0.14)) {
          const s = prob(0.5) ? 1 : -1, sx = x + per[0] * s, sy = y + per[1] * s;
          if (get(sx, sy) === ".") { x = sx; y = sy; markStreet(x, y); }
        }
      }
    }

    // 4. Side streets: streets that leave from the side of another one, without running next to another.
    const isStreet = (x, y) => get(x, y) === "=" || get(x, y) === "o";
    for (let i = 0, attempts = 0; i < par.ramales && attempts < par.ramales * 20; attempts++) {
      const streets = [];
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (get(x, y) === "=" && centerDist(x, y) > r + 1.5) streets.push([x, y]);
      if (!streets.length) break;
      const [sx, sy] = [0, 1, 2].map(() => streets[chance(streets.length) - 1]).sort((p, q) => centerDist(p[0], p[1]) - centerDist(q[0], q[1]))[0];
      const horizontal = isStreet(sx - 1, sy) || isStreet(sx + 1, sy);
      const d = horizontal ? (prob(0.5) ? 0 : 2) : (prob(0.5) ? 1 : 3), per = DIR[(d + 1) % 4];
      const len = between(3, Math.max(4, Math.round(L / 3)));
      const freshOnes = [];
      let x = sx, y = sy, ok = true;
      for (let k = 0; k < len; k++) {
        const nx = x + DIR[d][0], ny = y + DIR[d][1];
        if (!inner(nx, ny) || get(nx, ny) === "~") break;
        if (isStreet(nx, ny)) break;   // it reached another street: it joins it and ends
        if (get(nx, ny) !== ".") { ok = k > 1; break; }
        // No streets side by side (except the first square, which comes out of the other one).
        if (k > 0 && (isStreet(nx + per[0], ny + per[1]) || isStreet(nx - per[0], ny - per[1]))) { ok = k > 1; break; }
        freshOnes.push([nx, ny]); x = nx; y = ny;
      }
      if (!ok || freshOnes.length < 2) continue;
      for (const [a, b] of freshOnes) set(a, b, "=");
      i++;
    }

    // 5. Buildings along the streets and the plaza. First the highlighted ones (the spaces for the points of interest), near
    // the plaza; then the houses. Each one touches the street with its front and goes back from it.
    const buildings = [];
    const batches = () => {
      const res = [];
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        if (get(x, y) !== ".") continue;
        for (let d = 0; d < 4; d++) if (isStreet(x + DIR[d][0], y + DIR[d][1])) res.push({ x, y, d });
      }
      return res;
    };
    // Rectangle from the square (x, y) facing `d`: `a` squares along the street, `b` backwards.
    const rect = (l, a, b, side) => {
      const back = DIR[(l.d + 2) % 4], len = DIR[(l.d + (side > 0 ? 1 : 3)) % 4];
      const cells = [];
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) cells.push([l.x + len[0] * i + back[0] * j, l.y + len[1] * i + back[1] * j]);
      return cells;
    };
    const free = (cells) => cells.every(([x, y]) => get(x, y) === ".");
    const put = (cells, highlight, shape) => {
      const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1]);
      const e = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1, forma: shape || "casa" };
      if (highlight) e.destacado = true;
      for (const [x, y] of cells) set(x, y, "h");
      buildings.push(e);
      return e;
    };
    const tryIt = (l, measures, highlight, shape) => {
      for (const [a, b] of measures) for (const side of prob(0.5) ? [1, -1] : [-1, 1]) {
        const c = rect(l, a, b, side);
        if (free(c)) return put(c, highlight, shape);
      }
      return null;
    };
    const shape = par.carpas ? "carpa" : "casa";
    // The highlighted ones: from the lots nearest to the plaza, skipping some so that they are not all together.
    let placed = 0;
    for (let round = 0; round < 3 && placed < highlights; round++) {
      const ls = batches().map((l) => ({ l, k: centerDist(l.x, l.y) + chance(4) })).sort((p, q) => p.k - q.k).map((p) => p.l);
      const measures = par.carpas ? (round === 0 ? [[2, 2]] : [[1, 1]]) : round === 0 ? [[2, 2], [3, 2], [2, 3]] : round === 1 ? [[2, 2], [2, 1], [1, 2]] : [[1, 1]];
      for (const l of ls) {
        if (placed >= highlights) break;
        if (get(l.x, l.y) !== "." || (round === 0 && prob(0.35))) continue;
        if (tryIt(l, measures, true, shape)) placed++;
      }
    }
    // The houses: nearest to the plaza first, with some randomness so that the outskirts are not empty.
    const ls = batches().map((l) => ({ l, k: centerDist(l.x, l.y) + chance(Math.max(2, Math.round(L / 3))) })).sort((p, q) => p.k - q.k).map((p) => p.l);
    let houses = 0;
    for (const l of ls) {
      if (houses >= par.casas) break;
      if (get(l.x, l.y) !== ".") continue;
      const measures = par.carpas ? [[1, 1]] : prob(0.25) ? [[2, 2], [2, 1], [1, 1]] : prob(0.5) ? [[2, 1], [1, 1]] : prob(0.3) ? [[3, 1], [1, 1]] : [[1, 1]];
      if (tryIt(l, measures, false, shape)) houses++;
    }
    // Blocks (large towns and cities): near the center the back is also built up, next to other buildings.
    if (par.manzanas > 0) {
      const center = r + 2 + L * 0.3 * par.manzanas;
      for (let round = 0; round < 3 && houses < par.casas; round++) {
        const background = [];
        for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
          if (g[y][x] !== "." || centerDist(x, y) > center || DIR.some(([dx, dy]) => isStreet(x + dx, y + dy))) continue;
          const d = DIR.findIndex(([dx, dy]) => get(x + dx, y + dy) === "h");
          if (d >= 0) background.push({ x, y, d, k: centerDist(x, y) + chance(3) });
        }
        background.sort((p, q) => p.k - q.k);
        for (const l of background) {
          if (houses >= par.casas) break;
          if (get(l.x, l.y) !== "." || !prob(0.6)) continue;
          if (tryIt(l, prob(0.4) ? [[2, 1], [1, 1]] : [[1, 1]], false, shape)) houses++;
        }
      }
    }
    // The spaces, numbered from the plaza outwards.
    buildings.filter((e) => e.destacado).sort((p, q) => centerDist(p.x + p.w / 2, p.y + p.h / 2) - centerDist(q.x + q.w / 2, q.y + q.h / 2)).forEach((e, i) => { e.espacio = i + 1; });

    // 6. Distance from each square to what is built (streets, plaza, buildings): the crops and the woods go outside.
    const dist = Array.from({ length: L }, () => Array(L).fill(Infinity));
    const queue = [];
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if ("=oh".includes(g[y][x])) { dist[y][x] = 0; queue.push([x, y]); }
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i];
      for (const [dx, dy] of DIR) {
        const nx = x + dx, ny = y + dy;
        if (inner(nx, ny) && dist[ny][nx] === Infinity) { dist[ny][nx] = dist[y][x] + 1; queue.push([nx, ny]); }
      }
    }

    // Wall (cities): an outline around the inner part (the buildings nearest to the plaza; the outermost
    // ones stay outside the walls), slightly larger. No crops or woods go inside.
    let wall = null;
    if (par.muralla && buildings.length) {
      const order = buildings.slice().sort((p, q) => centerDist(p.x + p.w / 2, p.y + p.h / 2) - centerDist(q.x + q.w / 2, q.y + q.h / 2));
      const lastOne = order[Math.max(0, Math.ceil(order.length * 0.7) - 1)];
      const R = centerDist(lastOne.x + lastOne.w / 2, lastOne.y + lastOne.h / 2) + 2, n = 14, turn = chance(100) / 100;
      const ox = cx + 0.5, oy = cy + 0.5;
      wall = Array.from({ length: n }, (_, i) => {
        const a = ((i + turn) / n) * Math.PI * 2, q = R * (0.92 + (chance(100) / 100) * 0.16);
        return [Math.round((ox + Math.cos(a) * q) * 10) / 10, Math.round((oy + Math.sin(a) * q) * 10) / 10];
      });
    }
    const insideWalls = (x, y) => !!wall && inside([x + 0.5, y + 0.5], wall);

    // 7. Crops: plots on the outskirts, which do not touch the buildings.
    const crops = [];
    const far = r + Math.max(3, L * 0.18);
    for (let i = 0; i < par.cultivos; i++) {
      for (let t = 0; t < 80; t++) {
        const w = between(3, Math.max(3, Math.min(8, Math.round(L / 5)))), h = between(3, Math.max(3, Math.min(6, Math.round(L / 6))));
        const x = between(0, L - w), y = between(0, L - h);
        if (centerDist(x + w / 2, y + h / 2) < far) continue;
        let ok = true;
        for (let yy = y; yy < y + h && ok; yy++) for (let xx = x; xx < x + w && ok; xx++) ok = g[yy][xx] === "." && dist[yy][xx] >= 2 && !insideWalls(xx, yy);
        if (!ok) continue;
        for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) g[yy][xx] = "#";
        crops.push({ x, y, w, h, d: chance(2) - 1 });
        break;
      }
    }

    // 8. Docks: from the shore towards the water, near the street that reaches the water.
    const docks = [];
    if (waterSide >= 0 && par.muelles > 0) {
      const dA = DIR[waterSide], shore = [];
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (g[y][x] !== "~" && get(x + dA[0], y + dA[1]) === "~") shore.push([x, y]);
      const ref = waterEnd[0] || [cx, cy];
      shore.sort((p, q) => Math.hypot(p[0] - ref[0], p[1] - ref[1]) - Math.hypot(q[0] - ref[0], q[1] - ref[1]));
      for (const [x, y] of shore) {
        if (docks.length >= par.muelles) break;
        if (docks.some((m) => Math.abs(m.x - x) + Math.abs(m.y - y) < 3)) continue;
        const len = between(3, 5);
        let n = 0;
        while (n < len && get(x + dA[0] * (n + 1), y + dA[1] * (n + 1)) === "~") n++;
        if (n < 2) continue;
        for (let k = 1; k <= n; k++) set(x + dA[0] * k, y + dA[1] * k, "m");
        if (g[y][x] === ".") g[y][x] = "=";
        docks.push({ x, y, d: waterSide, largo: n });
      }
    }

    // 9. Woods, single trees, rocks and ponds, with a smooth noise (so the woods come out in patches).
    const noise = softNoise(L);
    const grass = [];
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (g[y][x] === ".") grass.push([x, y]);
    const cand = grass.filter(([x, y]) => dist[y][x] >= 2 && !insideWalls(x, y)).sort((p, q) => noise(q[0], q[1]) - noise(p[0], p[1]));
    const nTrees = Math.round(par.arboles * grass.length);
    for (const [x, y] of cand.slice(0, nTrees)) g[y][x] = "T";
    const noise2 = softNoise(L);
    const nPuddles = Math.round(par.charcos * grass.length);
    for (const [x, y] of grass.filter(([x, y]) => g[y][x] === "." && dist[y][x] >= 2).sort((p, q) => noise2(q[0], q[1]) - noise2(p[0], p[1])).slice(0, nPuddles)) g[y][x] = "c";
    for (const [x, y] of grass) {
      if (g[y][x] !== ".") continue;
      if (dist[y][x] >= 1 && prob(par.rocas)) g[y][x] = "r";
      else if (dist[y][x] === 1 && prob(0.07)) g[y][x] = "t";
    }

    return { v: 1, lado: L, celdas: g.map((f) => f.join("")), edificios: buildings, cultivos: crops, muelles: docks, muralla: wall, agua: waterSide, plaza: [cx, cy], sem: chance(1000000) };
  };

  // Smooth noise between 0 and 1: random values every 4 squares, interpolated.
  function softNoise(L) {
    const P = 4, n = Math.ceil(L / P) + 2, red = Array.from({ length: n * n }, () => chance(1000) / 1000);
    const v = (i, j) => red[Math.min(n - 1, j) * n + Math.min(n - 1, i)];
    const s = (t) => t * t * (3 - 2 * t);
    return (x, y) => {
      const fx = x / P, fy = y / P, i = Math.floor(fx), j = Math.floor(fy), tx = s(fx - i), ty = s(fy - j);
      return (v(i, j) * (1 - tx) + v(i + 1, j) * tx) * (1 - ty) + (v(i, j + 1) * (1 - tx) + v(i + 1, j + 1) * tx) * ty;
    };
  }

  // Convex hull (monotone chain).
  function hull(ps) {
    const pts = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (pts.length < 3) return pts;
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const ab = [], ar = [];
    for (const p of pts) { while (ab.length >= 2 && cross(ab[ab.length - 2], ab[ab.length - 1], p) <= 0) ab.pop(); ab.push(p); }
    for (const p of pts.slice().reverse()) { while (ar.length >= 2 && cross(ar[ar.length - 2], ar[ar.length - 1], p) <= 0) ar.pop(); ar.push(p); }
    return ab.slice(0, -1).concat(ar.slice(0, -1));
  }
  A.hull = hull;

  // Whether a point (in squares) is inside a polygon.
  function inside(p, poli) {
    let r = false;
    for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
      const [xi, yi] = poli[i], [xj, yj] = poli[j];
      if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) r = !r;
    }
    return r;
  }

  // ---------------------------------------------------------------- Drawing

  // Fallback colors (the pack sets its own in `mapa.asentamiento.colores`, and each terrain can change some).
  const COLORS = {
    fondo: "#a9c48d", agua: "#6fa9b6", agua_media: "#5d97a6", agua_honda: "#4d8596", orilla: "#d9cfa6",
    calle: "#e3d7b9", calle_borde: "#b8a786", cultivo: "#a3896b", cultivo_raya: "#87705a",
    arbol: "#527d57", arbol_borde: "#2f4b36", arbol_luz: "#6f9a6f", techo: "#a9714e", techo_borde: "#5b3b29",
    destacado: "#7b8ea4", destacado_borde: "#3c4a5b", ocupado: "#d1a947", ocupado_borde: "#5f4510", ocupado_texto: "#2b1d05", resalte: "#c2362b", carpa: "#ddcda6", carpa_borde: "#7a6648",
    roca: "#a29d93", roca_borde: "#6d685f", charco: "#7eaaa3", muralla: "#9a9184", muralla_borde: "#5d564d",
    muelle: "#9c7652", muelle_borde: "#5c4330", texto: "#2b2a28",
  };
  A.COLORS = COLORS;

  const C = 20;   // side of a square in the drawing
  A.C = C;
  const f = (n) => (Math.round(n * 10) / 10).toString();
  const escapeText = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // Fixed noise by place (and the plan's seed), between 0 and 1: the same point is always drawn the same.
  const hash = (x, y, s) => {
    let h = Math.imul((x | 0) ^ 0x2c1b3c6d, 0x85ebca6b) ^ Math.imul(((y | 0) + (s | 0) * 7919) ^ 0x297a2d39, 0xc2b2ae35);
    h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2d); h ^= h >>> 15;
    return ((h >>> 0) % 10007) / 10007;
  };

  // Outline of all the squares that meet the condition (x, y) as a single path, joined (autotile): each corner without
  // neighbors of the same type on both sides is rounded, and each inner corner (two neighbors and the diagonal of the same type, the square
  // empty) is filled with a curve. Outside the plan it counts as the nearest square, so it is not rounded at the edge.
  A.outline = function (L, si, radius) {
    const cl = (v) => Math.max(0, Math.min(L - 1, v));
    const isOp = (x, y) => si(cl(x), cl(y));
    const R = (radius === undefined ? 0.5 : radius) * C, RF = Math.min(R, 0.4 * C);
    let d = "";
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const x0 = x * C, y0 = y * C, x1 = x0 + C, y1 = y0 + C;
      if (si(x, y)) {
        const above = isOp(x, y - 1), below = isOp(x, y + 1), left = isOp(x - 1, y), right = isOp(x + 1, y);
        const corner = [
          { k: [x1, y0], a: [x1 - R, y0], b: [x1, y0 + R], r: !above && !right },
          { k: [x1, y1], a: [x1, y1 - R], b: [x1 - R, y1], r: !right && !below },
          { k: [x0, y1], a: [x0 + R, y1], b: [x0, y1 - R], r: !below && !left },
          { k: [x0, y0], a: [x0, y0 + R], b: [x0 + R, y0], r: !left && !above },
        ];
        d += "M" + f(x0 + C / 2) + " " + f(y0);
        for (const e of corner) d += e.r && R > 0 ? "L" + f(e.a[0]) + " " + f(e.a[1]) + "A" + f(R) + " " + f(R) + " 0 0 1 " + f(e.b[0]) + " " + f(e.b[1]) : "L" + f(e.k[0]) + " " + f(e.k[1]);
        d += "Z";
      } else if (RF > 0) {
        // Inner corners: the empty square gets a curved filling in each corner where two neighbors (and their diagonal) meet.
        for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          if (!inner2(L, x + dx, y) && !inner2(L, x, y + dy)) continue;
          if (!(isOp(x + dx, y) && isOp(x, y + dy) && isOp(x + dx, y + dy))) continue;
          const kx = dx < 0 ? x0 : x1, ky = dy < 0 ? y0 : y1, ux = -dx, vy = -dy;
          const p1 = [kx + ux * RF, ky], p2 = [kx, ky + vy * RF];
          const sweep = ux * vy > 0 ? 1 : 0;
          d += "M" + f(p1[0]) + " " + f(p1[1]) + "L" + f(kx) + " " + f(ky) + "L" + f(p2[0]) + " " + f(p2[1]) + "A" + f(RF) + " " + f(RF) + " 0 0 " + sweep + " " + f(p1[0]) + " " + f(p1[1]) + "Z";
        }
      }
    }
    return d;
  };
  const inner2 = (L, x, y) => x >= 0 && y >= 0 && x < L && y < L;

  // The plan as SVG. `op.colores`: the pack's; `op.titulo` / `op.subtitle`: the name at the top left;
  // `op.espacios`: { space number: text } (what is in each space, for the tooltip on hover; the ones with
  // text are drawn as taken, with their number). `op.highlight`: number of a space that gets a ring drawn around it.
  A.svg = function (plan, op) {
    op = op || {};
    const K = Object.assign({}, COLORS, op.colores || {});
    const L = plan.lado, W = L * C, s = plan.sem || 0;
    const row = plan.celdas;
    const at = (x, y) => (x >= 0 && y >= 0 && x < L && y < L ? row[y][x] : null);
    const de = (cs) => (x, y) => cs.includes(at(x, y));
    const id = "as" + (++svgSeq);
    let o = '<svg class="as-mapa" viewBox="0 0 ' + W + " " + W + '"' + (op.ancho ? ' width="' + Math.round(op.ancho) + '" height="' + Math.round(op.ancho) + '"' : "") + ' role="img" aria-label="' + escapeText(T("asentamiento.plano_de", { titulo: (op.titulo || T("asentamiento.el_asentamiento")) })) + '">';
    o += "<defs>" + [0, 1].map((d) => '<pattern id="' + id + "c" + d + '" patternUnits="userSpaceOnUse" width="5" height="5"' + (d ? ' patternTransform="rotate(90)"' : "") + '><rect width="5" height="5" fill="' + K.cultivo + '"/><path d="M0 1.5H5" stroke="' + K.cultivo_raya + '" stroke-width="1.4"/></pattern>').join("") + "</defs>";
    o += '<rect width="' + W + '" height="' + W + '" fill="' + K.fondo + '"/>';
    // Soft patches on the grass.
    let manual = "";
    for (let y = 0; y < L; y += 2) for (let x = 0; x < L; x += 2) if (hash(x, y, s) < 0.18) manual += '<circle cx="' + f((x + hash(y, x, s) * 2) * C) + '" cy="' + f((y + hash(x + 7, y, s) * 2) * C) + '" r="' + f(C * (0.8 + hash(x, y + 3, s))) + '"/>';
    o += '<g fill="#000" opacity="0.035">' + manual + "</g>";
    // Crops: striped plots.
    for (const c of plan.cultivos || []) o += '<rect x="' + f(c.x * C + 2) + '" y="' + f(c.y * C + 2) + '" width="' + f(c.w * C - 4) + '" height="' + f(c.h * C - 4) + '" rx="3" fill="url(#' + id + "c" + (c.d ? 1 : 0) + ')" stroke="' + K.cultivo_raya + '" stroke-width="1.5"/>';
    const wallLine = plan.muralla && plan.muralla.length > 2 ? plan.muralla : null;
    // Water: the shore (sand) on the outside and three shades by how far it is from land.
    if (row.some((r) => r.includes("~") || r.includes("m"))) {
      const dist = waterDistance(plan);
      const water = (x, y) => "~m".includes(at(x, y));
      const waterDist = water;
      const waterCell = A.outline(L, waterDist);
      o += '<path d="' + waterCell + '" fill="' + K.agua + '" stroke="' + K.orilla + '" stroke-width="' + f(C * 0.8) + '" stroke-linejoin="round"/>';
      o += '<path d="' + waterCell + '" fill="' + K.agua + '"/>';
      o += '<path d="' + A.outline(L, (x, y) => dist[y][x] >= 2) + '" fill="' + K.agua_media + '"/>';
      o += '<path d="' + A.outline(L, (x, y) => dist[y][x] >= 4) + '" fill="' + K.agua_honda + '"/>';
    }
    // Ponds.
    if (row.some((r) => r.includes("c"))) {
      const cCh = A.outline(L, de("c"));
      o += '<path d="' + cCh + '" fill="' + K.charco + '" stroke="' + K.arbol_borde + '" stroke-opacity="0.45" stroke-width="2.5"/><path d="' + cCh + '" fill="' + K.charco + '"/>';
    }
    // Streets and plaza: a dark edge, the plaza and then the filling of the streets (in the same color as the plaza).
    const isStreet = de("=o");
    let dc = "";
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      if (!isStreet(x, y)) continue;
      const cxp = (x + 0.5) * C, cyp = (y + 0.5) * C;
      let something = false;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        if (isStreet(x + dx, y + dy) && (at(x, y) === "=" || at(x + dx, y + dy) === "=")) { dc += "M" + f(cxp) + " " + f(cyp) + "L" + f(cxp + dx * C) + " " + f(cyp + dy * C); something = true; }
      }
      // A street that reaches the edge of the plan goes on up to the edge.
      if (at(x, y) === "=") {
        for (const [dx, dy] of DIR) if (at(x + dx, y + dy) === null) { dc += "M" + f(cxp) + " " + f(cyp) + "L" + f(cxp + dx * C) + " " + f(cyp + dy * C); something = true; }
        if (!something && !DIR.some(([dx, dy]) => isStreet(x + dx, y + dy))) dc += "M" + f(cxp) + " " + f(cyp) + "l0 0.1";
      }
    }
    const squareCell = A.outline(L, de("o"), 0.5);
    o += '<path d="' + dc + '" fill="none" stroke="' + K.calle_borde + '" stroke-width="' + f(C * 0.62) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    o += '<path d="' + squareCell + '" fill="' + K.calle + '" stroke="' + K.calle_borde + '" stroke-width="' + f(C * 0.24) + '"/><path d="' + squareCell + '" fill="' + K.calle + '"/>';   // the edge, separately from the filling: otherwise, the lines between squares show
    o += '<path d="' + dc + '" fill="none" stroke="' + K.calle + '" stroke-width="' + f(C * 0.46) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    if (plan.plaza && at(plan.plaza[0], plan.plaza[1]) === "o") {
      const [px, py] = plan.plaza;
      o += '<circle cx="' + f((px + 0.5) * C) + '" cy="' + f((py + 0.5) * C) + '" r="' + f(C * 0.28) + '" fill="' + K.agua_media + '" stroke="' + K.muralla_borde + '" stroke-width="2.5"/>';
    }
    // Docks: planks from the shore.
    for (const m of plan.muelles || []) {
      const [dx, dy] = DIR[m.d], ax = (m.x + 0.5) * C, ay = (m.y + 0.5) * C, bx = ax + dx * (m.largo + 0.4) * C, by = ay + dy * (m.largo + 0.4) * C;
      const an = C * 0.36, x0 = Math.min(ax, bx) - (dx ? 0 : an / 2), y0 = Math.min(ay, by) - (dy ? 0 : an / 2), w = Math.abs(bx - ax) + (dx ? 0 : an), h = Math.abs(by - ay) + (dy ? 0 : an);
      let tables = "";
      const n = Math.floor((m.largo + 0.4) * C / 4);
      for (let k = 1; k < n; k++) tables += dx ? "M" + f(x0 + k * 4) + " " + f(y0) + "v" + f(h) : "M" + f(x0) + " " + f(y0 + k * 4) + "h" + f(w);
      o += '<rect x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(w) + '" height="' + f(h) + '" fill="' + K.muelle + '" stroke="' + K.muelle_borde + '" stroke-width="1.2"/><path d="' + tables + '" stroke="' + K.muelle_borde + '" stroke-width="0.6" opacity="0.6"/>';
    }
    // Trees: round tops; first all of them slightly larger in dark (so a wood has a single edge), then the green and the light.
    const canopies = [];
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const t = at(x, y);
      if (t === "T") {
        const n = 2 + (hash(x, y, s) > 0.6 ? 1 : 0);
        for (let k = 0; k < n; k++) canopies.push([(x + 0.5 + (hash(x * 3 + k, y, s) - 0.5) * 0.7) * C, (y + 0.5 + (hash(x, y * 3 + k, s) - 0.5) * 0.7) * C, C * (0.42 + hash(x + k, y + k, s) * 0.2)]);
      } else if (t === "t") canopies.push([(x + 0.5 + (hash(x, y, s) - 0.5) * 0.4) * C, (y + 0.5 + (hash(y, x, s) - 0.5) * 0.4) * C, C * (0.3 + hash(x, y + 1, s) * 0.12)]);
    }
    if (canopies.length) {
      o += '<g fill="' + K.arbol_borde + '">' + canopies.map(([x, y, r]) => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r + 1.8) + '"/>').join("") + "</g>";
      o += '<g fill="' + K.arbol + '">' + canopies.map(([x, y, r]) => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '"/>').join("") + "</g>";
      o += '<g fill="' + K.arbol_luz + '">' + canopies.map(([x, y, r]) => '<circle cx="' + f(x - r * 0.28) + '" cy="' + f(y - r * 0.28) + '" r="' + f(r * 0.45) + '"/>').join("") + "</g>";
    }
    // Rocks.
    let ro = "";
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (at(x, y) === "r") {
      const cx = (x + 0.5) * C, cy = (y + 0.5) * C, rr = C * (0.22 + hash(x, y, s) * 0.18);
      ro += '<path d="M' + [0, 1, 2, 3, 4, 5].map((k) => { const a = (k / 6) * Math.PI * 2 + hash(x, y + k, s), q = rr * (0.75 + hash(x + k, y, s) * 0.4); return f(cx + Math.cos(a) * q) + " " + f(cy + Math.sin(a) * q * 0.8); }).join("L") + 'Z"/>';
    }
    if (ro) o += '<g fill="' + K.roca + '" stroke="' + K.roca_borde + '" stroke-width="1.2">' + ro + "</g>";
    // Wall (on top of the woods): it is cut where it goes over the water. Where a street crosses it there is a gate (the street goes
    // over it, between two towers); at each vertex, a tower.
    if (wallLine) {
      let dm = "", isOpen = false;
      for (let i = 0; i < wallLine.length; i++) {
        const [ax, ay] = wallLine[i], [bx, by] = wallLine[(i + 1) % wallLine.length], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 4));
        for (let k = 0; k <= n; k++) {
          const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n, water = "~m".includes(at(Math.floor(x), Math.floor(y)) || "");
          if (water) { isOpen = false; continue; }
          dm += (isOpen ? "L" : "M") + f(x * C) + " " + f(y * C);
          isOpen = true;
        }
      }
      let gates = "", tor = wallLine.filter(([x, y]) => !"~m".includes(at(Math.floor(x), Math.floor(y)) || "")).map(([x, y]) => '<circle cx="' + f(x * C) + '" cy="' + f(y * C) + '" r="' + f(C * 0.36) + '"/>').join("");
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        if (at(x, y) !== "=") continue;
        for (const [dx, dy] of DIR) {
          if (!isStreet(x + dx, y + dy) && at(x + dx, y + dy) !== null) continue;
          const a = inside([x + 0.5, y + 0.5], wallLine), b = inside([x + dx + 0.5, y + dy + 0.5], wallLine);
          if (!a || b) continue;
          const ax = (x + 0.5) * C, ay = (y + 0.5) * C, mx = ax + (dx * C) / 2, my = ay + (dy * C) / 2, px = dy * C * 0.42, py = dx * C * 0.42;
          gates += "M" + f(ax) + " " + f(ay) + "L" + f(ax + dx * C) + " " + f(ay + dy * C);
          tor += '<circle cx="' + f(mx + px) + '" cy="' + f(my + py) + '" r="' + f(C * 0.26) + '"/><circle cx="' + f(mx - px) + '" cy="' + f(my - py) + '" r="' + f(C * 0.26) + '"/>';
        }
      }
      o += '<path d="' + dm + '" fill="none" stroke="' + K.muralla_borde + '" stroke-width="' + f(C * 0.5) + '" stroke-linejoin="round" stroke-linecap="round"/><path d="' + dm + '" fill="none" stroke="' + K.muralla + '" stroke-width="' + f(C * 0.32) + '" stroke-linejoin="round" stroke-linecap="round"/>';
      if (gates) o += '<path d="' + gates + '" stroke="' + K.calle_borde + '" stroke-width="' + f(C * 0.62) + '"/><path d="' + gates + '" stroke="' + K.calle + '" stroke-width="' + f(C * 0.46) + '"/>';
      o += '<g fill="' + K.muralla + '" stroke="' + K.muralla_borde + '" stroke-width="1.6">' + tor + "</g>";
    }
    // Buildings: gable roof (ridge along the long side, with boards across), or tents.
    const esp = op.espacios || {};
    for (const e of plan.edificios || []) {
      const ins = C * 0.12, x0 = e.x * C + ins, y0 = e.y * C + ins, w = e.w * C - 2 * ins, h = e.h * C - 2 * ins;
      const occup = !!(e.destacado && esp[e.espacio]);   // a point of interest takes it
      const roof = occup ? K.ocupado : e.destacado ? K.destacado : K.techo, edge = occup ? K.ocupado_borde : e.destacado ? K.destacado_borde : K.techo_borde;
      const title = e.destacado ? "<title>" + escapeText(T("asentamiento.espacio", { espacio: e.espacio, x: (esp[e.espacio] || T("asentamiento.libre")) })) + "</title>" : "";
      const attr = e.destacado ? ' class="as-destacado' + (occup ? " as-ocupado" : "") + '" data-as-espacio="' + e.espacio + '"' : "";
      // The number of the space, on the taken ones; and a red ring around the one to look at (`op.highlight`).
      const mark = (cx, cy, r) => (occup ? '<text x="' + f(cx) + '" y="' + f(cy) + '" font-size="' + f(Math.min(C * 0.8, r * 1.1)) + '" font-family="Georgia, serif" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="' + K.ocupado_texto + '">' + e.espacio + "</text>" : "") +
        (e.destacado && op.highlight === e.espacio ? '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(Math.max(r, C * 0.5) + C * 0.45) + '" fill="none" stroke="' + K.resalte + '" stroke-width="3"/>' : "");
      if (e.forma === "carpa") {
        const cx = x0 + w / 2, cy = y0 + h / 2, rr = Math.min(w, h) / 2;
        let rays = "";
        for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + hash(e.x, e.y, s); rays += "M" + f(cx) + " " + f(cy) + "L" + f(cx + Math.cos(a) * rr) + " " + f(cy + Math.sin(a) * rr); }
        o += "<g" + attr + ">" + title + '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(rr) + '" fill="' + (e.destacado ? roof : K.carpa) + '" stroke="' + (e.destacado ? edge : K.carpa_borde) + '" stroke-width="1.4"/><path d="' + rays + '" stroke="' + (e.destacado ? edge : K.carpa_borde) + '" stroke-width="0.7" opacity="0.7"/>' + (occup ? "" : '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="1.6" fill="' + (e.destacado ? edge : K.carpa_borde) + '"/>') + mark(cx, cy, rr) + "</g>";
        continue;
      }
      const len = w >= h, n = Math.max(2, Math.floor((len ? w : h) / 3.2));
      let lines = "";
      for (let k = 1; k < n; k++) lines += len ? "M" + f(x0 + (w * k) / n) + " " + f(y0) + "v" + f(h) : "M" + f(x0) + " " + f(y0 + (h * k) / n) + "h" + f(w);
      const ridge = len ? "M" + f(x0) + " " + f(y0 + h / 2) + "h" + f(w) : "M" + f(x0 + w / 2) + " " + f(y0) + "v" + f(h);
      const tone = (hash(e.x, e.y, s) - 0.5) * 0.18;
      const shadow = len ? '<rect x="' + f(x0) + '" y="' + f(y0 + h / 2) + '" width="' + f(w) + '" height="' + f(h / 2) + '"' : '<rect x="' + f(x0 + w / 2) + '" y="' + f(y0) + '" width="' + f(w / 2) + '" height="' + f(h) + '"';
      o += "<g" + attr + ">" + title + '<rect x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(w) + '" height="' + f(h) + '" fill="' + roof + '"/>' +
        shadow + ' fill="#000" opacity="' + f(0.16 + tone) + '"/>' +
        '<path d="' + lines + '" stroke="' + edge + '" stroke-width="0.6" opacity="0.45"/><path d="' + ridge + '" stroke="' + edge + '" stroke-width="1.3"/>' +
        '<rect x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(w) + '" height="' + f(h) + '" fill="none" stroke="' + edge + '" stroke-width="1.4"/>' + mark(x0 + w / 2, y0 + h / 2, Math.min(w, h) / 2) + "</g>";
    }
    if (op.titulo) {
      const t = (y, size, txt) => '<text x="' + f(C * 0.8) + '" y="' + f(y) + '" font-size="' + f(size) + '" font-family="Georgia, \'Times New Roman\', serif" font-weight="700" fill="' + K.texto + '" stroke="' + K.fondo + '" stroke-width="' + f(size * 0.18) + '" paint-order="stroke" stroke-linejoin="round">' + escapeText(txt) + "</text>";
      const size = Math.max(12, W / 22);
      o += t(size * 1.25, size, op.titulo) + (op.subtitle ? t(size * 1.25 + size * 0.85, size * 0.55, op.subtitle) : "");
    }
    return o + "</svg>";
  };
  let svgSeq = 0;

  // For each water square, how many squares away from land it is (1 = it touches land). Outside the plan it counts as water.
  function waterDistance(plan) {
    const L = plan.lado, row = plan.celdas;
    const d = Array.from({ length: L }, () => Array(L).fill(0));
    const queue = [];
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      if (!"~m".includes(row[y][x])) continue;
      d[y][x] = Infinity;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < L && ny < L && !"~m".includes(row[ny][nx])) { d[y][x] = 1; break; }
      }
      if (d[y][x] === 1) queue.push([x, y]);
    }
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i];
      for (const [dx, dy] of DIR) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < L && ny < L && d[ny][nx] === Infinity) { d[ny][nx] = d[y][x] + 1; queue.push([nx, ny]); }
      }
    }
    return d;
  }
  A.waterDistance = waterDistance;

  N.settlement = A;
})(Narrador);
