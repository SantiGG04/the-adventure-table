// What each place has inside: its dungeon, the plan of its settlement or its interior, and the points of interest of each one.
// It only looks things up and keeps them in step; drawing them is in the files of each plan.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const App = N.app;
  const { withEffectiveFields, visibleField, withDescendants } = N.sheetFields;

  // Rolls suggested on the sheet (the list's `acciones`, requested by the player): buttons that run an intent or a
  // procedure with this item already chosen. `si` (expression with `el`, the item with its fields) decides on which sheets it appears.
  // They also see `aqui` (it is where you are on the map) and `ultimo` (it is the last one mentioned of its list, e.g. the conflict in progress).
  // The dungeons (according to the list's `mapa.mazmorra`) that are inside an item (e.g. a hex), without the crossed-out ones.
  function dungeonsIn(list, el) {
    const def = App.content.estado.listas[list], cond = def && def.mapa && def.mapa.mazmorra;
    if (!cond || !el) return [];
    const ids = withDescendants(list, el.id);
    return App.game.list(list).filter((x) => x.id !== el.id && ids.has(x.id) && !x.cerrado && (cond.valores || []).includes(String((x.campos || {})[cond.campo] || "")));
  }
  // `mazmorra` in the `si` expressions of the actions: the name of the dungeon that is inside ("" if there is none), to change «Add» to «Change».
  const dungeonNameIn = (list, el) => { const m = dungeonsIn(list, el)[0]; return m ? App.game.uniqueName(list, m) : ""; };

  // ---- Plan of a settlement (optional; the engine is in js/settlement.js, the pack says how much of each thing in
  // `mapa.asentamiento` of the list: field of the size, field of the terrain, sizes, terrains and colors).
  // Returns { cfg, def, tamano, terreno } if the item can have a plan (its size is among those of the pack), otherwise null.
  function settlementInfo(list, el) {
    const def = App.content.estado.listas[list], cfg = def && def.mapa && def.mapa.asentamiento;
    if (!cfg || !N.settlement || !el) return null;
    const fields = withEffectiveFields(list, el).campos;
    const sizeId = String(fields[cfg.campo || "tamano"] || "");
    if (!sizeId || !(cfg.tamanos || {})[sizeId]) return null;
    return { cfg, def, tamano: sizeId, terreno: String(fields[cfg.terreno || "terreno"] || "") };
  }

  // The points of interest of a settlement: the places of its same list whose «inside» field (that of `capacidad.dentro`) names it.
  function settlementPoints(list, el, inf) {
    const inner = (inf.def.capacidad && inf.def.capacidad.dentro) || "dentro";
    const everyone = App.game.list(list).filter((x) => x.id !== el.id && String((x.campos || {})[inner] || "") === el.id);
    return { dentro: inner, liveOnes: everyone.filter((x) => !x.cerrado), tachados: everyone.filter((x) => x.cerrado) };
  }

  // Brings up to date the spaces of a settlement's plan (each point of interest that had none is given a free space at random;
  // those deleted, crossed out or moved elsewhere free theirs) and returns { inf, plano, pt, withoutPlace }, or null if it has no plan.
  function settlementSpaces(list, el) {
    const inf = settlementInfo(list, el), plan = inf && N.settlement.ofPlace(App.game.datos, el.id);
    if (!plan) return null;
    const pt = settlementPoints(list, el, inf);
    const r = N.settlement.sync(plan, pt.liveOnes.map((x) => x.id), pt.tachados.map((x) => x.id));
    if (r.cambio) App.game.save();
    return { inf, plano: plan, pt, withoutPlace: r.withoutPlace };
  }

  // After each change of the game: the new points of interest take their space and those that are gone leave it.
  function syncPlans() {
    // The interior plans of the places that were deleted (the crossed-out ones keep it).
    const dg = App.game && App.game.datos.mazmorras;
    if (dg && N.interior && App.content) {
      const ids = new Set(Object.keys(App.content.estado.listas).flatMap((lk) => App.game.list(lk).map((x) => x.id)));
      for (const m of dg.mapas.filter((x) => x.interior && !x.base && x.lugar && !ids.has(x.lugar))) N.interior.remove(App.game.datos, m.lugar);
      // The points of interest that were deleted leave their room.
      if (N.dungeon.forgetPoints(App.game.datos, (id) => ids.has(id))) App.game.save();
    }
    const st = App.game && App.game.datos.asentamientos;
    if (!st || !Array.isArray(st.planos) || !st.planos.length || !App.content) return;
    for (const pl of st.planos.slice()) {
      for (const [lk, def] of Object.entries(App.content.estado.listas)) {
        if (!def.mapa || !def.mapa.asentamiento) continue;
        const el = App.game.list(lk).find((x) => x.id === pl.lugar);
        if (el) { settlementSpaces(lk, el); break; }
      }
    }
  }

  // ---- Interior plan of a point of interest (part 3 of the settlement plans; the engine is in js/interior.js, the pack
  // says which rooms each type has in `mapa.asentamiento.interiores` of the list). It is saved and seen like a dungeon plan.
  // Returns { lista, def, cfg } (of the list `list`, or of the first one that has it) or null.
  function interiorsConfig(list) {
    for (const [lk, def] of Object.entries(App.content.estado.listas || {})) {
      if (list && lk !== list) continue;
      const cfg = def.mapa && def.mapa.asentamiento && def.mapa.asentamiento.interiores;
      if (cfg && cfg.tipos) return { lista: lk, def, cfg };
    }
    return null;
  }
  // Can it have an interior plan? The items where the field of the type is seen (e.g. the type of point of interest, only in the
  // points of interest), except those inside a dungeon or another interior (those are a room of that plan).
  function canHaveInterior(list, el) {
    const ci = interiorsConfig(list);
    return !!(ci && N.interior && el && !parentWithPlan(list, el) && ci.def.campos && ci.def.campos[ci.cfg.campo] && visibleField(list, ci.cfg.campo, withEffectiveFields(list, el).campos));
  }
  // The settlement where a point of interest is (going up through «inside» until one with a size), its plan and the building it takes up.
  function buildingOf(list, el) {
    const def = App.content.estado.listas[list], inner = (def.capacidad && def.capacidad.dentro) || "dentro";
    let parentItem = el, info = null;
    for (let i = 0; i < 6 && parentItem; i++) {
      const pid = String((parentItem.campos || {})[inner] || "");
      parentItem = pid ? App.game.list(list).find((x) => x.id === pid) : null;
      if (parentItem && (info = settlementInfo(list, parentItem))) break;
    }
    if (!info) return { tamano: "" };
    const plan = N.settlement.ofPlace(App.game.datos, parentItem.id), n = plan && N.settlement.spaceOf(plan, el.id);
    const e = n && (plan.edificios || []).find((x) => x.destacado && x.espacio === n);
    return { tamano: info.tamano, plano: plan, building: e || null };
  }

  // ---- Points of interest in a dungeon (requested by the player, 2026-12-16): a place «inside» a dungeon (or a point of
  // interest with an interior plan) is linked to one of its rooms, corridors or stairs (the engine saves it in the item, see
  // N.dungeon.linkPoint). The pack says which data the place carries in `mapa.mazmorra.puntos` of the list: `campos` (e.g. the
  // type of place) and `dentro` (the field that names the place outside).
  function dungeonPointsConfig(list) {
    const def = App.content.estado.listas[list], p = def && def.mapa && def.mapa.mazmorra && def.mapa.mazmorra.puntos;
    return p ? { campos: p.campos || {}, dentro: p.dentro || (def.capacidad && def.capacidad.dentro) || "dentro" } : null;
  }
  // The entrance plan of a place outside: that of its dungeon (according to `mapa.mazmorra`) or its interior plan. null if it has none.
  function parentPlan(list, parentItem) {
    if (!parentItem || !N.dungeon) return null;
    const data = App.game.datos, def = App.content.estado.listas[list], cond = def && def.mapa && def.mapa.mazmorra;
    const isDungeonItem = cond && (cond.valores || []).includes(String(withEffectiveFields(list, parentItem).campos[cond.campo] || ""));
    return N.dungeon.planOfPlace(data, parentItem.id) || (isDungeonItem ? N.dungeon.ofPlace(data, parentItem, false) : null);
  }
  // The place outside (that of «inside») of an item, and its plan, if it has one: { padre, plano } or null.
  function parentWithPlan(list, el) {
    const cfg = dungeonPointsConfig(list);
    const pid = cfg && el ? String((el.campos || {})[cfg.dentro] || "") : "", parentItem = pid && App.game.list(list).find((x) => x.id === pid);
    const plan = parentItem && parentPlan(list, parentItem);
    return plan ? { parentItem: parentItem, plano: plan } : null;
  }
  // A place just written down while you are in a dungeon (the last place mentioned, `before`, is the dungeon or something linked to
  // it): it is left inside the dungeon, with the data of `mapa.mazmorra.puntos`, and linked to where «You are here». If it already brings
  // another type or another «inside», it is not touched. Returns «S2 of «Cave»» (for the notice) or "".
  function linkIfInDungeon(list, el, before) {
    const cfg = dungeonPointsConfig(list), DG = N.dungeon, data = App.game.datos;
    if (!cfg || !el || !before || before.id === el.id) return "";
    const linked = DG.pointOf(data, before.id);
    const root = DG.root(data, parentPlan(list, before) || (linked && linked.mapa));
    const a = root && root.aqui, map = a && DG.find(data, a.mapa), hereId = map && DG.here(data, map);
    if (!hereId || !root.lugar) return "";
    const fields = el.campos || {}, free = (k, v) => !String(fields[k] || "") || String(fields[k]) === String(v);
    if (!Object.entries(cfg.campos).every(([k, v]) => free(k, v)) || !free(cfg.dentro, root.lugar)) return "";
    App.game.edit(list, el.id, { campos: Object.assign({}, fields, cfg.campos, { [cfg.dentro]: root.lugar }) });
    DG.linkPoint(data, el.id, map.id, hereId);
    const e = map.elementos.find((x) => x.id === hereId);
    return (e ? e.etiqueta : "") + " " + T("app.of_3", { name: root.nombre.replace(/ · .*$/, "") });
  }
  // The (living) places linked to an element of the plan: [{ lista, el }].
  function itemPoints(e) {
    const ids = (e && e.puntos) || [], r = [];
    if (!ids.length) return r;
    for (const lk of Object.keys(App.content.estado.listas)) for (const x of App.game.list(lk)) if (ids.includes(x.id) && !x.cerrado) r.push({ lista: lk, el: x });
    return r;
  }

  // The place of a list with `mapa.mazmorra` that this plan belongs to (without tying it: it only looks). If the plan is not tied
  // to any (e.g. «New map»), `el` is null and the conditions of the buttons see a pretend place of that type.
  function dungeonPlace(map) {
    map = N.dungeon.root(App.game.datos, map);   // the other levels use the place of the entrance plan
    for (const [list, def] of Object.entries(App.content.estado.listas)) {
      const cond = def.mapa && def.mapa.mazmorra;
      if (!cond || !(cond.valores || []).length) continue;
      const isDungeonItem = (x) => (cond.valores || []).includes(String(withEffectiveFields(list, x).campos[cond.campo] || ""));
      const els = App.game.list(list);
      const el = map.lugar ? els.find((x) => x.id === map.lugar) : els.find((x) => isDungeonItem(x) && U.normalizeText(x.nombre) === U.normalizeText(map.nombre));
      return { lista: list, el: el || null, filtro: el || { id: "", nombre: map.nombre, campos: { [cond.campo]: cond.valores[0] } } };
    }
    return null;
  }

  N.placePlans = { dungeonsIn, dungeonNameIn, settlementInfo, settlementSpaces, syncPlans, interiorsConfig, canHaveInterior,
    buildingOf, parentWithPlan, linkIfInDungeon, itemPoints, dungeonPlace };
})(Narrador);
