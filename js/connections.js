// Connections between items of the lists (NPCs, places, threads, PCs…): the «mind map» of the game.
// It belongs to the engine, not to a pack. Each connection joins two items (without direction) with a strength from 1 to 5 and a type.
//
// There are two sources:
//  - by hand: they are saved in `game.datos.conexiones` → { id, a: {lista, id}, b: {lista, id}, fuerza, tipo, nota };
//  - derived: they come on their own from the fields that the pack marks with `conexion: { fuerza, tipo }` (e.g. allies, enemies,
//    place). They are not saved separately. If the player sets one by hand between the same two items, it replaces the derived one.
(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const C = {};

  C.MIN_STRENGTH = 1;
  C.MAX_STRENGTH = 5;
  C.DEFAULT_STRENGTH = 3;
  C.STRENGTH_NAMES = { 1: T("connections.very_weak"), 2: T("connections.weak"), 3: T("connections.medium"), 4: T("connections.strong"), 5: T("connections.very_strong") };

  // Types suggested when creating one by hand (the type is free text) and their color on the map.
  C.TYPES = [
    { id: "aliado", texto: T("connections.ally"), color: "#2e8b57" },
    { id: "enemigo", texto: T("connections.enemy"), color: "#c0392b" },
    { id: "familia", texto: T("connections.family"), color: "#8e5bb5" },
    { id: "trabajo", texto: T("connections.work"), color: "#2874a6" },
    { id: "otro", texto: T("connections.other"), color: "#7f8c8d" },
  ];

  C.limitStrength = function (f) {
    const n = Math.round(Number(f));
    if (Number.isNaN(n)) return C.DEFAULT_STRENGTH;
    return Math.min(C.MAX_STRENGTH, Math.max(C.MIN_STRENGTH, n));
  };

  C.colorOfType = function (type) {
    const t = U.normalizeText(type);
    const known = C.TYPES.find((x) => U.normalizeText(x.id) === t || U.normalizeText(x.texto) === t);
    return known ? known.color : "#7f8c8d";
  };

  const ref = (list, id) => ({ lista: list, id });
  const isSame = (x, y) => x.lista === y.lista && x.id === y.id;
  // Key of a pair regardless of the order.
  C.pairKey = function (a, b) {
    const ka = a.lista + ":" + a.id, kb = b.lista + ":" + b.id;
    return ka < kb ? ka + "|" + kb : kb + "|" + ka;
  };

  C.manualOnes = function (game) {
    if (!game.datos.conexiones) game.datos.conexiones = [];
    return game.datos.conexiones;
  };

  // An item exists (and is not crossed out) in its list.
  function exists(game, r) {
    return game.list(r.lista).some((e) => e.id === r.id);
  }

  C.item = function (game, r) {
    return game.list(r.lista).find((e) => e.id === r.id) || null;
  };

  // Connections that come from the pack's fields marked with `conexion`.
  C.derivedOnes = function (game, content) {
    const res = [];
    const lists = (content && content.estado && content.estado.listas) || {};
    for (const [lk, def] of Object.entries(lists)) {
      for (const [ck, cd] of Object.entries(def.campos || {})) {
        // `relaciones` field ({ id → level }): each row whose level declares `conexion` (e.g. Ally, Enemy) is a connection
        // with that strength and that type; the levels without `conexion` (Neutral) do not connect.
        if (cd.tipo === "relaciones") {
          const levels = {};
          for (const n of cd.niveles || []) if (n.conexion && typeof n.conexion === "object") levels[n.id] = n;
          for (const el of game.list(lk)) {
            const v = (el.campos || {})[ck];
            if (!v || typeof v !== "object" || Array.isArray(v)) continue;
            for (const [id, nv] of Object.entries(v)) {
              const n = levels[nv];
              if (!n) continue;
              const l = (cd.listas || []).find((x) => game.list(x).some((y) => y.id === String(id)));
              if (!l) continue;
              const a = ref(lk, el.id), d = ref(l, String(id));
              if (isSame(a, d)) continue;
              res.push({ derived: true, a, b: d, fuerza: C.limitStrength(n.conexion.fuerza === undefined ? C.DEFAULT_STRENGTH : n.conexion.fuerza), tipo: String(n.conexion.tipo || n.texto || nv), campo: ck, de: cd.texto || ck });
            }
          }
          continue;
        }
        if (!cd.conexion || typeof cd.conexion !== "object") continue;
        const strength = C.limitStrength(cd.conexion.fuerza === undefined ? C.DEFAULT_STRENGTH : cd.conexion.fuerza);
        const type = String(cd.conexion.tipo || cd.texto || ck);
        for (const el of game.list(lk)) {
          const v = (el.campos || {})[ck];
          let targets = [];
          if (cd.tipo === "lista" && cd.lista && v) targets = [ref(cd.lista, String(v))];
          else if (cd.tipo === "varios" && Array.isArray(v)) {
            for (const id of v) for (const l of cd.listas || []) if (game.list(l).some((x) => x.id === String(id))) targets.push(ref(l, String(id)));
          }
          for (const d of targets) {
            const a = ref(lk, el.id);
            if (isSame(a, d)) continue;
            res.push({ derived: true, a, b: d, fuerza: strength, tipo: type, campo: ck, de: cd.texto || ck });
          }
        }
      }
    }
    return res;
  };

  // All the current connections: the manual ones and the derived ones that no manual one replaces.
  // Between the same pair, the derived ones are merged into one (the strongest). Those that point to something deleted are discarded.
  C.all = function (game, content) {
    const res = [];
    const seenOnes = new Set();
    for (const c of C.manualOnes(game)) {
      if (!exists(game, c.a) || !exists(game, c.b)) continue;
      res.push(c);
      seenOnes.add(C.pairKey(c.a, c.b));
    }
    const byPair = new Map();
    for (const d of C.derivedOnes(game, content)) {
      const k = C.pairKey(d.a, d.b);
      if (seenOnes.has(k) || !exists(game, d.a) || !exists(game, d.b)) continue;
      const earlier = byPair.get(k);
      if (!earlier || d.fuerza > earlier.fuerza) byPair.set(k, d);
    }
    for (const d of byPair.values()) res.push(d);
    return res;
  };

  // Creates (or updates, if there is already a manual one between the two) a connection by hand. Returns the connection.
  C.save = function (game, { a, b, fuerza: strength, tipo: type, nota: note }) {
    if (!a || !b || isSame(a, b)) return null;
    if (!exists(game, a) || !exists(game, b)) return null;
    const k = C.pairKey(a, b);
    let c = C.manualOnes(game).find((x) => C.pairKey(x.a, x.b) === k);
    if (!c) {
      c = { id: U.newId(), a: ref(a.lista, a.id), b: ref(b.lista, b.id), fuerza: C.DEFAULT_STRENGTH, tipo: "", nota: "" };
      C.manualOnes(game).push(c);
    }
    if (strength !== undefined) c.fuerza = C.limitStrength(strength);
    if (type !== undefined) c.tipo = String(type || "").trim();
    if (note !== undefined) c.nota = String(note || "").trim();
    game.change();
    return c;
  };

  C.remove = function (game, id) {
    game.datos.conexiones = C.manualOnes(game).filter((c) => c.id !== id);
    game.change();
  };

  // When an item is deleted, its manual connections go with it.
  C.removeFrom = function (game, list, id) {
    if (!game.datos.conexiones) return;
    game.datos.conexiones = game.datos.conexiones.filter((c) => !(isSame(c.a, { lista: list, id }) || isSame(c.b, { lista: list, id })));
  };

  // Connections of an item, from the strongest to the weakest: [{ con: {lista,id}, conexion }].
  C.neighbors = function (all, node, nameOf) {
    const res = [];
    for (const c of all) {
      if (isSame(c.a, node)) res.push({ con: c.b, conexion: c });
      else if (isSame(c.b, node)) res.push({ con: c.a, conexion: c });
    }
    return res.sort((x, y) => y.conexion.fuerza - x.conexion.fuerza || (nameOf ? nameOf(x.con).localeCompare(nameOf(y.con)) : 0));
  };

  // Chooses one of the neighbors with a die weighted by the strength (stronger = more chance). The die decides, nothing else.
  // Returns { chosen, tirada, total, candidates: [{ neighbor, desde, hasta, probabilidad }] } or null if there are no candidates.
  C.choose = function (neighbors) {
    const total = neighbors.reduce((s, v) => s + v.conexion.fuerza, 0);
    if (!neighbors.length || total < 1) return null;
    let accum = 0;
    const candidates = neighbors.map((v) => {
      const from = accum + 1;
      accum += v.conexion.fuerza;
      return { neighbor: v, desde: from, hasta: accum, probabilidad: v.conexion.fuerza / total };
    });
    const roll = U.random(total);
    const chosenOne = candidates.find((c) => roll >= c.desde && roll <= c.hasta);
    return { elegido: chosenOne.neighbor, tirada: roll, total, candidates };
  };

  N.connections = C;
})(Narrador);
