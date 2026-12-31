// Engine: rolls tables, runs procedures and builds texts. It knows no tool:
// everything it does is stated by the packs (see docs/pack-format.md).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const E = N.expressions;
  const MAX_STEPS = 2000;
  const MAX_DEPTH = 20;
  const MAX_REROLL = 30;
  const MAX_REPEAT = 50;

  class Engine {
    // content: result of N.packs.combine
    // game:    instance of N.Game
    // ui:      { question(options) → Promise<value> }
    constructor(content, game, ui) {
      this.c = content;
      this.partida = game;
      this.ui = ui || { question: async () => null };
      if (game && game.useContent) { game.planOfValues = () => this.planOfValues(); game.useContent(content); }
    }

    // ---- Expression context ----

    options() {
      const o = {};
      for (const [k, def] of Object.entries(this.c.opciones)) {
        const own = this.partida.datos.opciones[k];
        o[k] = own !== undefined ? own : def.valor;
      }
      return o;
    }

    stateView() {
      const e = {};
      for (const k of Object.keys(this.c.estado.valores)) e[k] = this.partida.value(k, this.c.estado.valores[k]);
      for (const k of Object.keys(this.c.estado.listas)) e[k] = this.partida.activeItems(k);
      return e;
    }

    newContext(entry) {
      const engine = this;
      const ctx = { entrada: entry || {} };
      Object.defineProperty(ctx, "estado", { get: () => engine.stateView(), enumerable: true });
      Object.defineProperty(ctx, "opciones", { get: () => engine.options(), enumerable: true });
      Object.defineProperty(ctx, "escena", { get: () => engine.partida.currentScene() || { numero: 0, abierta: false }, enumerable: true });
      // The dungeon plan where the next thing will be placed (null if there is none): `plano.otras_salidas` = unexplored exits,
      // not counting the one being used now. It is not enumerable so that looking at the variables does not change maps.
      Object.defineProperty(ctx, "plano", { get: () => engine.planView(), enumerable: false });
      // Is a whole dungeon being generated? (the player is asked nothing there: the stairs are followed on their own). Not enumerable.
      Object.defineProperty(ctx, "generando", { get: () => !!engine.currentPlan, enumerable: false });
      // Functions that look at the game (besides those in js/expressions.js). Not enumerable.
      // escalera_no_entra(direction, length, side): why stairs going up or down do not fit there («» if they do; see
      // MZ.stairsDoNotFit). It is used to reroll a result with stairs (`repetir_si`).
      Object.defineProperty(ctx, "__functions", { enumerable: false, value: {
        escalera_no_entra: (direction, len, side) => {
          const data = engine.partida && engine.partida.datos, map = N.dungeon && data ? engine.dungeonMap(false) : null;
          return map ? N.dungeon.stairsDoNotFit(data, map, String(direction || ""), len, String(side || "")) : "";
        },
      } });
      // Last name mentioned from each list (e.g. ultimo.lugares). A roll that comes from an intent brings in
      // `entrada.__latest` what its tag says (e.g. «No NPC» = null): that rules as long as the roll does not name another one.
      const fixedOnes = (entry && entry.__latest) || null;
      const base = Object.assign({}, engine.partida.datos.ultimos || {});
      Object.defineProperty(ctx, "ultimo", { get: () => {
        const now = engine.partida.datos.ultimos || {};
        if (!fixedOnes) return now;
        const r = Object.assign({}, now);
        for (const [k, v] of Object.entries(fixedOnes)) if (now[k] === base[k]) r[k] = v;
        return r;
      }, enumerable: true });
      // Where you are on the map of each list (the 📍), with a name that is not confused with an identical one (e.g. aqui.lugares).
      Object.defineProperty(ctx, "aqui", { get: () => {
        const r = {};
        for (const k of Object.keys(engine.c.estado.listas)) { const el = engine.partida.location(k); if (el) r[k] = engine.partida.uniqueName(k, el); }
        return r;
      }, enumerable: true });
      return ctx;
    }

    // The dungeon map where things are placed: if the last thing mentioned is a dungeon with its map, that one (see js/dungeon.js).
    // The dungeon plan where its values are saved (e.g. how many rooms it has): the same one where the next thing will be
    // placed, but it only looks: it opens none and does not change the current one. Null if there is none (or if the last one named has no plan).
    planOfValues() {
      const DG = N.dungeon, data = this.partida && this.partida.datos;
      if (!DG || !data || !data.mazmorras) return null;
      if (this.fixedMap) return this.fixedMap;
      const st = data.mazmorras, act = st.mapas.length ? DG.current(data) : null;
      if (this.currentPlan) return act;
      for (const [list, name] of Object.entries(data.ultimos || {})) {
        const el = this.partida.find(list, name);
        if (!el) continue;
        const m = DG.ofPlace(data, el, false);
        if (!m && !this.isDungeon(list, el)) continue;
        return st.visto === el.id || (m && act && act.base === m.id) ? act : m;
      }
      return act;
    }

    isDungeon(list, el) {
      const def = this.c.estado.listas[list], cond = def && def.mapa && def.mapa.mazmorra;
      return !!cond && (cond.valores || []).includes(String((el.campos || {})[cond.campo] || ""));
    }

    dungeonMap(create) {
      const DG = N.dungeon, data = this.partida && this.partida.datos;
      if (!DG || !data) return null;
      if (this.fixedMap) return this.fixedMap;   // when generating the map: it is drawn on the plan of the newly created dungeon
      if (this.currentPlan) return DG.current(data, !!create);   // when generating a whole dungeon: the current plan (it follows the stairs)
      const listOf = new Map();
      const mentionedItems = Object.entries(data.ultimos || {}).map(([list, name]) => { const el = this.partida.find(list, name); if (el) listOf.set(el, list); return el; });
      DG.sync(data, mentionedItems, (el) => this.isDungeon(listOf.get(el), el));
      return DG.current(data, !!create);
    }

    planView() {
      const DG = N.dungeon, map = this.dungeonMap(false);
      if (!map) return null;
      const c = map.cursor, root = DG.root(this.partida.datos, map) || map;
      return {
        nombre: map.nombre,
        // Which dungeon it belongs to (the other levels are separate maps, with another name): the name of the entrance map and the id
        // of the place it is tied to («» if it has not been written down yet). It is used to read data from the sheet (e.g. the dungeon type).
        raiz: root.nombre,
        lugar: root.lugar || "",
        // What the `colocar: nuevo` step saved when opening the dungeon (`resumen`, and `datos`: e.g. how many rooms it has).
        resumen: root.resumen || "",
        datos: Object.assign({}, root.datos || {}),
        salidas: map.salidas.length,
        // those of every level of the dungeon (stairs can lead to another plan with unexplored doors)
        otras_salidas: DG.levels(this.partida.datos, map).reduce((n, m) => n + m.salidas.filter((s) => !(m === map && s.x === c.x && s.y === c.y)).length, 0),
        salas: map.elementos.filter((e) => e.tipo === "sala").length,
        del_mapa: !!this.fixedMap,   // is the map generator drawing it? (it is not a roll by the player)
        salas_total: DG.countRooms(this.partida.datos, map),   // on every level
        // Are there uncrossed stairs (from the previous roll)? The next roll crosses them.
        escalera_pendiente: !!DG.pendingStairs(map),
      };
    }

    // A list item with its `campos` complete: the ones it lacks take the `defecto` declared by the pack.
    withFields(list, el) {
      const def = this.c.estado.listas[list];
      const fields = {};
      // (A `relaciones` field stores { id → level }: without data it is {}, and its `defecto` is that of each row.)
      for (const [k, d] of Object.entries((def && def.campos) || {})) if (d.tipo === "relaciones") fields[k] = {}; else if (d.defecto !== undefined) fields[k] = d.defecto;
      // What is deduced with `inferir` (e.g. the length of a tracker by its subtype) wins over the `defecto`.
      for (const k of Object.keys((def && def.inferir) || {})) {
        const v = (el.campos || {})[k];
        if (v === undefined || v === null || v === "") { const x = N.packs.fieldValue(def, el.campos, k); if (x !== "") fields[k] = x; }
      }
      return Object.assign({}, el, { campos: Object.assign(fields, el.campos || {}) });
    }

    // What the steps leave when they run (lines, suggestions, buttons…), shared with a procedure called from another one.
    subSession(session) {
      return { lineas: session.lineas, pasos: session.pasos, resultado: null, sugerencias: session.sugerencias, avisos: session.avisos, tiradas: session.tiradas,
        elegidos: session.elegidos, botones: session.botones, ofertas: session.ofertas, paquete: session.paquete, closingScene: session.closingScene, tipo: session.tipo };
    }

    // Runs another procedure inside this session, with its own `entrada` (used by the «barra» field when it fills up and by the end of a scene).
    async runApart(id, entry, session, depth, extra) {
      const sub = this.newContext(entry);
      const ss = Object.assign(this.subSession(session), extra || {});
      await this.runId(id, sub, ss, depth + 1);
      session.pasos = ss.pasos;
      return ss.resultado;
    }

    // ---- Rewordings (rewriting the player's text with the pack's rules) ----

    // Applies a set of rules. Returns null if the set is `requerida` and no rule matches.
    reword(text, id) {
      const ruleSet = this.c.reformulaciones[id];
      if (!ruleSet) throw new Error(T("engine.there_is_no_rewording_rule", { id }));
      let t = String(text);
      const rules = ruleSet.reglas || [];
      if (ruleSet.modo === "todas") {
        for (const r of rules) t = t.replace(ruleRegex(r, "g"), r.a || "");
      } else {
        const r = rules.find((x) => ruleRegex(x, "").test(t));
        if (r) t = t.replace(ruleRegex(r, ""), r.a || "");
        else if (ruleSet.requerida) return null;
      }
      t = t.replace(/\s+/g, " ").trim();
      if (ruleSet.inicial === "minuscula" && !this.startsWithName(t)) t = t.charAt(0).toLowerCase() + t.slice(1);
      return t || null;
    }

    // Does the text start with the name of something in the lists? (Then it is not lowercased.)
    startsWithName(t) {
      for (const list of Object.values(this.partida.datos.listas)) {
        for (const el of list) {
          if (el.nombre && t.startsWith(el.nombre) && !/[\p{L}\p{N}]/u.test(t.charAt(el.nombre.length))) return true;
        }
      }
      return false;
    }

    // ---- Texts ----

    text(keyOrTemplate, ctx, depth) {
      depth = depth || 0;
      if (depth > 10) return "";
      const key = E.interpolate(keyOrTemplate, ctx);
      const variants = this.c.textos[key];
      const template = variants ? variants[U.random(variants.length) - 1] : keyOrTemplate;
      return E.interpolate(template, ctx, (k) => this.text(k, ctx, depth + 1));
    }

    // ---- Tables ----

    // Rolls on a table. `axes` maps axis id → value (id). Returns
    // { tabla, tirada, tiradas, entrada, celda, ejes: [{eje, valor}], line }.
    // `keepWhich` ("menor" or "mayor"): the die is rolled twice and the lower (or the higher) counts; the line shows both.
    rollTable(id, axes, ctx, keepWhich) {
      const t = this.c.tablas[id];
      if (!t) throw new Error(T("engine.there_is_no_table", { id }));
      ctx = ctx || this.newContext();
      const rolls = [];
      let res;
      for (let attempt = 0; attempt < MAX_REROLL; attempt++) {
        res = t.tipo === "cruzada" ? this.rollCrossed(t, axes || {}, ctx, keepWhich) : this.rollSimple(t, keepWhich);
        rolls.push({ tirada: res.tirada, texto: res.entrada ? res.entrada.texto : "?", todas: res.todas, quedarse: keepWhich });
        const e = res.entrada;
        const reroll = e && e.relanzar_si !== undefined && E.evaluate(e.relanzar_si, Object.assign(Object.create(null), { entrada: e, opciones: this.options() }));
        if (!reroll) break;
      }
      res.tabla = t;
      res.tiradas = rolls;
      res.line = this.rollLine(res);
      return res;
    }

    // Rolls the table's die; with `quedarse` it rolls it twice and keeps the lower or the higher.
    dieOfTable(rollDice, keepWhich) {
      if (keepWhich !== "menor" && keepWhich !== "mayor") return { tirada: rollDice() };
      const all = [rollDice(), rollDice()];
      return { tirada: keepWhich === "menor" ? Math.min(...all) : Math.max(...all), todas: all };
    }

    rollSimple(t, keepWhich) {
      if (t.dado === "pesos") {
        let weights = t.entradas.map((e) => Number(e.peso) || 0);
        if (t.pesos_opcion) {
          const owned = this.options()[t.pesos_opcion];
          if (U.isObject(owned)) {
            const p2 = t.entradas.map((e, i) => (owned[e.id] !== undefined ? Math.max(0, Number(owned[e.id]) || 0) : weights[i]));
            // If the option leaves everything at 0, the pack's weights apply.
            if (p2.some((x) => x > 0)) weights = p2;
          }
        }
        const total = weights.reduce((a, b) => a + b, 0);
        const { tirada: roll, todas: all } = this.dieOfTable(() => U.random(total), keepWhich);
        let accum = 0;
        for (let i = 0; i < t.entradas.length; i++) {
          accum += weights[i];
          if (roll <= accum) return { tirada: roll, todas: all, entrada: t.entradas[i], diceText: "d" + total };
        }
        return { tirada: roll, todas: all, entrada: null };
      }
      const { tirada: roll, todas: all } = this.dieOfTable(() => U.rollDie(t.dado), keepWhich);
      return { tirada: roll, todas: all, entrada: findRange(t.entradas, roll) };
    }

    // The cell of a crossed table according to the axes (or its `de` / `defecto`): { elegidos, celda }.
    crossedCell(t, axes, ctx) {
      const chosenOnes = [];
      for (const axis of t.ejes) {
        let v = axes[axis.id];
        if ((v === undefined || v === null || v === "") && axis.de) v = E.evaluate(axis.de, ctx);
        if ((v === undefined || v === null || v === "") && axis.defecto !== undefined) v = axis.defecto;
        const value = axis.valores.find((x) => x.id === String(v));
        if (!value) throw new Error(T("engine.table_needs_a_valid_value_for_got", { name: t.nombre, text: axis.texto, v }));
        chosenOnes.push({ eje: axis, valor: value });
      }
      const cell = t.cellsN[chosenOnes.map((x) => x.valor.id).join("|")];
      if (!cell) throw new Error(T("engine.table_has_no_such_cell", { name: t.nombre }));
      return { elegidos: chosenOnes, celda: cell };
    }

    // The entry of a table (in the cell the axes say, if it is crossed) whose text is that one, without rolling: { entrada, ejes,
    // tabla, tiradas, line }, or null if there is none like that (or the table has no entries with fixed text).
    // With `last`, the last entry (the one with the highest number) instead of the one with that text.
    entryWithText(id, axes, ctx, text, last) {
      const t = this.c.tablas[id], k = U.normalizeText(text === undefined || text === null ? "" : String(text));
      if (!t || (!k && !last)) return null;
      let list = t.entradas, chosenOnes = null;
      if (t.tipo === "cruzada") { const c = this.crossedCell(t, axes || {}, ctx || this.newContext()); chosenOnes = c.elegidos; list = c.celda.modo === "rangos" ? c.celda.entradas : null; }
      const entry = last ? (list || [])[(list || []).length - 1] : (list || []).find((e) => e && U.normalizeText(String(e.texto || "")) === k);
      if (!entry) return null;
      let s = t.nombre;
      if (chosenOnes && chosenOnes.length) s += " (" + chosenOnes.map((x) => (x.valor.numeric ? x.eje.texto + " " + x.valor.texto : x.valor.texto)).join(" · ") + ")";
      return { entrada: entry, ejes: chosenOnes, tabla: t, tiradas: [], celda: null, line: s + " → " + entry.texto + (last ? " " + T("engine.the_top_of_the_table_no_roll") : " " + T("engine.it_was_already_there_no_roll")) };
    }

    rollCrossed(t, axes, ctx, keepWhich) {
      const { elegidos: chosenOnes, celda: cell } = this.crossedCell(t, axes, ctx);
      const { tirada: roll, todas: all } = this.dieOfTable(() => U.rollDie(t.dado), keepWhich);
      let entry = null;
      if (cell.modo === "rangos") {
        entry = findRange(cell.entradas, roll);
      } else {
        const c2 = Object.assign(Object.create(null), { tirada: roll, celda: cell.valores, opciones: this.options() });
        entry = t.resultados.find((r) => r.si === undefined || E.evaluate(r.si, c2)) || null;
      }
      const res = { tirada: roll, todas: all, entrada: entry, ejes: chosenOnes, celda: cell.valores || null };
      if (t.detalle) res.detalle = E.interpolate(t.detalle, Object.assign(Object.create(null), { tirada: roll, celda: cell.valores }));
      return res;
    }

    rollLine(r) {
      const t = r.tabla;
      let s = t.nombre;
      if (r.ejes && r.ejes.length) {
        s += " (" + r.ejes.map((x) => (x.valor.numeric ? x.eje.texto + " " + x.valor.texto : x.valor.texto)).join(" · ") + ")";
      }
      const die = r.diceText || t.dado;
      // With two rolls («quedarse»): «7 and 15, the lower: 7».
      const num = (x) => (x.todas ? x.todas.join(" " + T("engine.and") + " ") + ", " + (x.quedarse === "mayor" ? T("engine.the_higher") : T("engine.the_lower")) + ": " + x.tirada : String(x.tirada));
      const rolls = r.tiradas.map((x, i) => (i < r.tiradas.length - 1 ? T("engine.rolled_again", { num: num(x), text: x.texto, x: (x.motivo ? ": " + x.motivo : "") }) : num(x))).join(" → ");
      s += " · " + die + ": " + rolls;
      if (r.detalle) s += " (" + r.detalle + ")";
      s += " → " + (r.entrada ? r.entrada.texto : T("engine.no_result"));
      return s;
    }

    // ---- Procedures ----

    // Runs a procedure or, if `id` is a table, a roll on it (or the table's own
    // `procedimiento`, with the variable `tabla`). Returns { lineas, resultado, vars, sugerencias }.
    async execute(id, entry) {
      const ctx = this.newContext(entry);
      // `entrada.__kept`: what the previous time left saved with `conservar_al_repetir` («Roll again» keeps it).
      const session = { lineas: [], pasos: 0, resultado: null, sugerencias: [], avisos: [], tiradas: [], elegidos: [], botones: [], ofertas: [],
        previos: (entry && entry.__kept) || null, conservados: {}, vistos: {} };
      this.closeNote();
      try { await this.runId(id, ctx, session, 0); }
      finally { this.closeNote(); }
      // `tiradas` and `elegidos`: the trace of what came up (which table, which result, which list item). The journal's «Hints» use it.
      return { lineas: session.lineas, resultado: session.resultado, vars: ctx, sugerencias: session.sugerencias, avisos: session.avisos, tiradas: session.tiradas, elegidos: session.elegidos, botones: session.botones, ofertas: session.ofertas,
        conservados: Object.keys(session.conservados).length ? session.conservados : null };
    }

    // What is narrated after drawing something on the dungeon plan (room contents, details, entrance…) stays
    // as `notas` of that element (or of the plan, for the entrance), so the plan shows it when it is selected. `markNote` records
    // where it starts; `closeNote` joins the lines narrated from there (it closes when something else is drawn or the roll ends).
    // There is a stack: something drawn further in (a room that comes from the `luego` of a corridor) does not keep what the corridor
    // tells afterwards, back in its own steps (e.g. its contents): on returning to that level, the corridor's note is resumed.
    markNote(object, lines, depth) {
      const stack = this._notes = this._notes || [];
      while (stack.length && stack[stack.length - 1].depth >= depth) this.closeOne(stack.pop());
      const above = stack[stack.length - 1];
      if (above) { this.gatherNote(above, lines.length); above.desde = null; }
      stack.push({ objeto: object, lineas: lines, desde: lines.length, depth, textos: [] });
    }
    gatherNote(n, to) {
      if (n.desde === null) return;
      for (const l of n.lineas.slice(n.desde, to)) if (l.tipo === "narrado" && l.texto && !(this._own && this._own.has(l))) n.textos.push(String(l.texto).trim());
    }
    closeOne(n) {
      this.gatherNote(n, n.lineas.length);
      if (n.textos.length) n.objeto.notas = n.textos; else delete n.objeto.notas;
    }
    // When a step starts at a lower depth, whatever was drawn further in has already ended.
    raiseNote(depth, lines) {
      const stack = this._notes;
      if (!stack || !stack.length) return;
      while (stack.length && stack[stack.length - 1].depth > depth) this.closeOne(stack.pop());
      const above = stack[stack.length - 1];
      if (above && above.desde === null) above.desde = lines.length;
    }
    closeNote() { const stack = this._notes || []; while (stack.length) this.closeOne(stack.pop()); }

    // Runs something that can declare `tipo_interpretacion` (a procedure or a step). While it runs, the rolls it makes carry that
    // type in the trace (`tipo`), instead of that of their tables (see js/query.js). The innermost one that declares it rules.
    async withType(declares, session, run) {
      const type = declares.tipo_interpretacion, before = session.tipo;
      if (N.packs.isInterpretationType(type)) session.tipo = type;
      try { await run(); }
      finally { session.tipo = before; }
    }

    async runId(id, ctx, session, depth) {
      if (this.c.procedimientos[id]) {
        // Which pack the running thing belongs to: the buttons it leaves with an `intencion` use that pack's.
        const before = session.paquete, proc = this.c.procedimientos[id];
        session.paquete = proc.paquete;
        try { await this.withType(proc, session, () => this.runSteps(proc.pasos || [], ctx, session, depth)); }
        finally { session.paquete = before; }
      } else if (this.c.tablas[id]) {
        const own = this.c.procedimientos[this.c.tablas[id].procedimiento];
        if (own) {
          // E.g. the Words by theme tables: asking for them by name rolls twice.
          ctx.tabla = id;
          await this.withType(own, session, () => this.runSteps(own.pasos || [], ctx, session, depth));
        } else {
          await this.runSteps([{ tirar: id, guardar: "resultado" }], ctx, session, depth);
          session.resultado = ctx.resultado;
        }
      } else {
        throw new Error(T("engine.there_is_no_procedure_or_table", { id }));
      }
    }

    async runSteps(steps, ctx, session, depth) {
      if (depth > MAX_DEPTH) throw new Error(T("engine.too_many_nested_procedures"));
      for (const p of steps) {
        if (++session.pasos > MAX_STEPS) throw new Error(T("engine.the_procedure_never_ends_too_many"));
        await this.withType(p, session, () => this.runStep(p, ctx, session, depth));
      }
    }

    async runStep(p, ctx, session, depth) {
      // `extra`: additional data for the line (e.g. `tabla`, the id of the table rolled on, to open it from the journal).
      const line = (type, text, extra) => { if (text) session.lineas.push(Object.assign({ tipo: type, texto: text }, extra || {})); };
      const save = (v) => { if (p.guardar) ctx[p.guardar] = v; };
      this.raiseNote(depth, session.lineas);

      if (p.si !== undefined) {
        const branch = E.evaluate(p.si, ctx) ? p.entonces : p.sino;
        await this.runSteps(branch || [], ctx, session, depth);
        return;
      }

      // Repeats the steps n times; `vuelta` (1, 2, …) says which one it is.
      if (p.repetir !== undefined) {
        const n = Math.min(MAX_REPEAT, Math.max(0, Math.floor(Number(E.evaluate(p.repetir, ctx)) || 0)));
        for (let i = 1; i <= n; i++) {
          ctx[p.variable || "vuelta"] = i;
          await this.runSteps(p.pasos || [], ctx, session, depth + 1);
        }
        return;
      }

      if (p.tirar !== undefined) {
        const id = E.interpolate(p.tirar, ctx);
        const axes = {};
        for (const [k, ex] of Object.entries(p.ejes || {})) axes[k] = E.evaluate(ex, ctx);
        // `conservar_al_repetir`: if the condition (which sees what came up) is met, «Roll again» does not reroll on this table:
        // it uses the same (e.g. «Find a place»: if you already found it, only its data is rerolled). Each time the step runs
        // it has its key (table, name it is saved with and how many times it ran), so a repeated step is not mixed up.
        // `boton_repetir` / `ayuda_repetir`: the text of the button (and what it says on hover) when something is kept.
        let key = null;
        const withButton = (x) => Object.assign({}, x, { boton: p.boton_repetir ? E.interpolate(p.boton_repetir, ctx) : undefined, ayuda: p.ayuda_repetir ? E.interpolate(p.ayuda_repetir, ctx) : undefined });
        if (p.conservar_al_repetir) {
          const base = id + "|" + (p.guardar || "");
          session.vistos[base] = (session.vistos[base] || 0) + 1;
          key = base + "|" + session.vistos[base];
          const prior = session.previos && session.previos[key];
          if (prior && prior.valor) {
            save(prior.valor);
            session.conservados[key] = withButton(prior);
            if (!p.silencioso) line("mecanico", T("engine.stays_the_same", { line: prior.line }), { tabla: id });
            if (prior.rastro) session.tiradas.push(prior.rastro);
            if (p.narrar) {
              const caption = this.c.tablas[id] && this.c.tablas[id].rotulo;
              line("narrado", (p.narrar === true ? (caption ? caption + ": " : "") + prior.valor.texto : this.text(p.narrar, ctx)).trim());
            }
            if (prior.valor.luego && !p.sin_luego) await this.runSteps(prior.valor.luego, ctx, session, depth + 1);
            return;
          }
        }
        // `usar`: a text (expression) of a table entry that already came up before (e.g. the size of the dungeon, rolled when
        // creating it): if the table (in that cell) has an entry with that text, that one is used without rolling (it is left with `usado: true`);
        // otherwise (empty or no match), it is rolled as usual.
        // `repetir_si`: it is rerolled while the condition (which already sees the saved result) is true.
        let r, value, rolls = [];
        // `usar_ultima` (expression): if true, it uses the last entry (the highest) without rolling.
        const last = p.usar_ultima !== undefined && !!E.evaluate(String(p.usar_ultima), ctx);
        const fixedValue = last ? this.entryWithText(id, axes, ctx, "", true) : p.usar !== undefined ? this.entryWithText(id, axes, ctx, E.evaluate(String(p.usar), ctx)) : null;
        // `solo_usar`: if there is none like that, it does not roll (it saves null) and the procedure goes on.
        if (p.solo_usar && !fixedValue) { save(null); return; }
        if (fixedValue) {
          r = fixedValue;
          value = Object.assign({}, r.entrada, { tabla: id, celda: null, detalle: null, usado: true });
          if (r.ejes) value.ejes = Object.fromEntries(r.ejes.map((x) => [x.eje.id, x.valor.texto]));
          save(value);
        }
        else for (let attempt = 0; attempt < MAX_REROLL; attempt++) {
          r = this.rollTable(id, axes, ctx, p.quedarse);
          value = Object.assign({}, r.entrada || {}, { tirada: r.tirada, tabla: id, celda: r.celda, detalle: r.detalle || null });
          if (r.ejes) value.ejes = Object.fromEntries(r.ejes.map((x) => [x.eje.id, x.valor.texto]));
          save(value);
          if (!p.repetir_si || !E.evaluate(p.repetir_si, ctx)) break;
          if (p.motivo && r.tiradas.length) r.tiradas[r.tiradas.length - 1].motivo = E.interpolate(p.motivo, ctx);
          rolls = rolls.concat(r.tiradas);
        }
        if (rolls.length) { r.tiradas = rolls.concat(r.tiradas); r.line = this.rollLine(r); }
        if (!p.silencioso) line("mecanico", r.line, { tabla: id });
        if (r.entrada) {
          const td = this.c.tablas[id] || {};
          const rolled = { tabla: id, tablaNombre: td.nombre || id, cruzada: td.tipo === "cruzada", palabras: !!td.palabras,
            id: String(r.entrada.id === undefined ? "" : r.entrada.id), texto: String(r.entrada.texto === undefined ? "" : r.entrada.texto), nota: String(r.entrada.nota || "") };
          if (session.tipo) rolled.tipo = session.tipo;   // only if an action declares it: without one, the trace stays as always
          session.tiradas.push(rolled);
        }
        if (key && r.entrada && E.evaluate(p.conservar_al_repetir, ctx))
          session.conservados[key] = withButton({ valor: U.clone(value), line: r.line, rastro: session.tiradas[session.tiradas.length - 1] });
        // `narrar`: besides the roll, it says what came up (true = the text of the result, with the table's `rotulo` if it has one;
        // or a template / text key that sees what was saved).
        if (p.narrar && r.entrada) {
          const caption = this.c.tablas[id] && this.c.tablas[id].rotulo;
          line("narrado", (p.narrar === true ? (caption ? caption + ": " : "") + r.entrada.texto : this.text(p.narrar, ctx)).trim());
        }
        // `sin_luego`: it does not chain yet what the result says; it is run later with the `seguir` step.
        if (r.entrada && r.entrada.luego && !p.sin_luego) await this.runSteps(r.entrada.luego, ctx, session, depth + 1);
        return;
      }

      // Runs what a result saved with `sin_luego` chains (e.g. after having told what is already known about it).
      if (p.seguir !== undefined) {
        const v = ctx[p.seguir];
        if (v && v.luego) await this.runSteps(v.luego, ctx, session, depth + 1);
        return;
      }

      if (p.dado !== undefined) {
        // `repetir_si`: it is rerolled while the condition (which already sees what was saved) is true; `motivo` says why.
        const die = E.interpolate(p.dado, ctx);
        const discarded = [];
        // The die can be an expression («1d7+2d4+3»). With `detalle`, or if it is not a single die, the line shows each roll.
        let t, r, title = die;
        const look = (x) => (p.detalle || !x.simple ? x.detalle + (x.detalle === String(x.total) ? "" : " = " + x.total) : String(x.total));
        for (let attempt = 0; attempt < MAX_REROLL; attempt++) {
          r = U.rollExpression(die);
          t = r.total;
          if (p.detalle || !r.simple) title = r.texto;
          save(t);
          if (!p.repetir_si || !E.evaluate(p.repetir_si, ctx)) break;
          discarded.push(T("engine.rolled_again_2", { ver: look(r), x: (p.motivo ? ": " + E.interpolate(p.motivo, ctx) : "") }));
        }
        if (!p.silencioso) line("mecanico", (p.texto ? E.interpolate(p.texto, ctx) + " · " : "") + title + ": " + discarded.concat([look(r)]).join(" → "));
        return;
      }

      if (p.elegir !== undefined) {
        const list = E.interpolate(p.elegir, ctx);
        // With `"tachados": true` the crossed-out ones also count (e.g. «Someone returns» in Adventures, with `"filtro": "el.cerrado"`).
        let activeItems = p.tachados ? this.partida.list(list) : this.partida.activeItems(list);
        // With `filtro` (expression with `el`, the item with its complete fields) only those that meet it count
        // (e.g. of the Progress trackers, only the Threads).
        if (p.filtro !== undefined) {
          const before = ctx.el;
          activeItems = activeItems.filter((it) => { ctx.el = this.withFields(list, it); try { return !!E.evaluate(p.filtro, ctx); } catch (e) { return false; } });
          ctx.el = before;
        }
        const def = this.c.estado.listas[list] || { texto: list };
        if (!activeItems.length) {
          save(null);
          await this.runSteps(p.si_vacia || [], ctx, session, depth + 1);
          return;
        }
        const n = U.random(activeItems.length);
        const chosenOne = activeItems[n - 1];
        if (!p.silencioso) line("mecanico", T("engine.at_random_d", { x: (p.texto ? E.interpolate(p.texto, ctx) : def.texto), nActive: activeItems.length, n, name: chosenOne.nombre }));
        session.elegidos.push({ lista: list, id: chosenOne.id, nombre: chosenOne.nombre });
        save(this.withFields(list, chosenOne));
        return;
      }

      // Finds by name in a list (e.g. to read the saved relationship of an NPC). It saves null if it is not there.
      // With `id` (an expression that gives the id of an item, e.g. what a question with `opciones_de` returned) it finds by id.
      if (p.buscar !== undefined) {
        const list = E.interpolate(p.buscar, ctx);
        let el = null;
        if (p.id !== undefined) {
          const id = String(E.evaluate(p.id, ctx) || "");
          el = id ? this.partida.list(list).find((x) => x.id === id) || null : null;
        } else {
          const name = E.interpolate(p.nombre || "", ctx).trim();
          el = name ? this.partida.find(list, name) : null;
        }
        // With `subir` and `hasta` (e.g. "dentro" and "tamano"): from an inn, it goes up to the town it is in.
        if (el && p.subir && p.hasta) el = this.partida.raise(list, el, p.subir, p.hasta);
        save(el ? this.withFields(list, el) : null);
        return;
      }

      // Places you at an item of a list with a map (the 📍, like «Move here»): `de` is an expression that gives the
      // item (from a `buscar`). The interface does it (it reveals the neighboring hexes, enlarges the map); without an interface, it is only remembered.
      if (p.ubicar !== undefined) {
        const list = E.interpolate(p.ubicar, ctx);
        const ref = E.evaluate(p.de, ctx);
        const real = ref && ref.id ? this.partida.list(list).find((x) => x.id === ref.id) : null;
        if (real) {
          if (this.ui.locate) await this.ui.locate(list, real);
          else { const m = (this.partida.datos.mapas = this.partida.datos.mapas || {}); m[list] = Object.assign({}, m[list], { aquiId: real.id }); }
        }
        return;
      }

      // How much fits in an item (e.g. the points of interest of a settlement): the list's `def.capacidad` declares which
      // field gives the maximum. `de` is an expression that gives the item (from a `buscar`). It saves { max, usados, libres, llena,
      // ocupados } (the taken ones, with their fields), or null if the item does not exist or does not yet have the data the maximum comes from.
      if (p.capacidad !== undefined) {
        const list = E.interpolate(p.capacidad, ctx);
        const ref = E.evaluate(p.de, ctx);
        const real = ref && ref.id ? this.partida.list(list).find((x) => x.id === ref.id) : null;
        const cap = real ? this.partida.capacity(list, real, this.c.estado.listas[list]) : null;
        save(cap ? { max: cap.max, usados: cap.usados, libres: cap.libres, llena: cap.llena, ocupados: cap.ocupados.map((x) => this.withFields(list, x)) } : null);
        return;
      }

      // Changes an existing item: `nombre` (if not empty), `campos` (expressions; those that give null are left alone),
      // `notas` (they are added in a separate box of the sheet, with «↩ see in the journal») and `cerrado` (expression; true crosses it out, false reopens it). It does nothing if the item is not there.
      if (p.actualizar !== undefined) {
        const list = E.interpolate(p.actualizar, ctx);
        const ref = E.evaluate(p.elemento, ctx);
        const real = ref && ref.id ? this.partida.list(list).find((x) => x.id === ref.id) : null;
        if (!real) return;
        const changes = {};
        const name = p.nombre !== undefined ? E.interpolate(p.nombre, ctx).trim() : "";
        if (name && name !== real.nombre) changes.nombre = name;
        if (p.campos) {
          const fields = Object.assign({}, real.campos);
          for (const [k, ex] of Object.entries(p.campos)) { const v = E.evaluate(ex, ctx); if (v !== null && v !== undefined) fields[k] = v; }
          changes.campos = fields;
        }
        // `reemplazar_notas`: { de, por } (templates): changes that exact text of the sheet's notes, if it is there.
        if (p.reemplazar_notas) {
          const de = E.interpolate(p.reemplazar_notas.de, ctx), nn = String(real.notas || ""), i = de ? nn.indexOf(de) : -1;
          if (i >= 0) changes.notas = nn.slice(0, i) + E.interpolate(p.reemplazar_notas.por, ctx) + nn.slice(i + de.length);
        }
        const noteList = p.notas !== undefined ? E.interpolate(p.notas, ctx).trim() : "";
        // The added notes go in a separate box of the sheet, linked to the roll that wrote them.
        // With `en_diario: true`, the note is also seen in the journal message («Note about …», like an already accepted suggested note).
        if (noteList && this.partida.annotateIn(list, real.id, { texto: noteList, diario: "proximo" }) && p.en_diario) {
          session.sugerencias.push({ tipo: "nota-en", lista: list, id: real.id, nombre: real.nombre, texto: noteList, estado: "anotada" });
        }
        if (p.cerrado !== undefined) changes.cerrado = !!E.evaluate(p.cerrado, ctx);
        const def = this.c.estado.listas[list] || { texto: list };
        // If it was the last one named of its list (where you are), it still is with the new name.
        const wasTheLast = changes.nombre && (this.partida.last(list) || {}).id === real.id;
        const old = real.nombre;
        this.partida.edit(list, real.id, changes);
        if (wasTheLast) this.partida.mention(list, changes.nombre, real.id);
        if (!p.silencioso) line("mecanico", def.texto + ": " + (changes.nombre ? old + " → " + changes.nombre : real.nombre) + (changes.cerrado === true ? " " + T("engine.released") : changes.cerrado === false ? " " + T("engine.reopened") : " " + T("engine.updated")));
        save(this.withFields(list, real));
        return;
      }

      // Moves a «barra» field (e.g. the progress of a thread, a clock): `cuanto` adds (or subtracts) and `valor` sets it; it always stays
      // between 0 and the maximum of the bar. If it reaches the maximum and the field declares `al_llenarse`, it runs that procedure with
      // `entrada.lista`, `entrada.id`, `entrada.nombre`, `entrada.antes`, `entrada.ahora` and `entrada.max`.
      // It saves { antes, ahora, max, lleno }, or null if the item does not exist.
      if (p.avanzar !== undefined) {
        const list = E.interpolate(p.avanzar, ctx);
        const ref = E.evaluate(p.elemento, ctx);
        const real = ref && ref.id ? this.partida.list(list).find((x) => x.id === ref.id) : null;
        // `campo` (optional, with {…}): which bar to move if the list has more than one; empty = the first.
        const ck = (p.campo ? E.interpolate(p.campo, ctx).trim() : "") || N.barField(this.c, list);
        const cd = ck && ((this.c.estado.listas[list] || {}).campos || {})[ck];
        if (!real || !cd || cd.tipo !== "barra") { save(null); return; }
        const b = N.bar(this.c, list, real, ck);
        const request = p.valor !== undefined ? Number(E.evaluate(p.valor, ctx)) : b.valor + Number(E.evaluate(p.cuanto === undefined ? "1" : p.cuanto, ctx));
        const now = Math.max(0, Math.min(b.max, Math.round(Number.isFinite(request) ? request : b.valor)));
        this.partida.edit(list, real.id, { campos: Object.assign({}, real.campos, { [ck]: now }) });
        const def = this.c.estado.listas[list] || { texto: list };
        // In a list with `agrupar` (e.g. Progress trackers) the line says the item's group («Clock · …»).
        const group = def.agrupar ? ((((def.campos || {})[def.agrupar] || {}).valores) || []).find((v) => v && typeof v === "object" && String(v.id) === N.packs.fieldValue(def, real.campos, def.agrupar)) : null;
        if (!p.silencioso) line("mecanico", T("engine.of", { x: (group ? group.texto || group.id : def.texto || list), name: real.nombre, x2: (N.barLabel(this.c, list, real, ck) || cd.texto || ck), value: b.valor, now, max: b.max }));
        const r = { antes: b.valor, ahora: now, max: b.max, lleno: now >= b.max };
        save(r);
        if (r.lleno && b.valor < b.max && cd.al_llenarse && this.c.procedimientos[cd.al_llenarse]) {
          await this.runApart(cd.al_llenarse, { lista: list, id: real.id, nombre: real.nombre, campo: ck, antes: r.antes, ahora: now, max: b.max }, session, depth);
        }
        return;
      }

      // Runs the steps once for each item of a list that is not crossed out (with its complete fields, in `el` or in `variable`),
      // if it meets `filtro`. E.g. to roll whether each clock advances when a scene ends.
      if (p.para_cada !== undefined) {
        const list = E.interpolate(p.para_cada, ctx);
        const v = p.variable || "el", before = ctx[v];
        for (const it of this.partida.activeItems(list).slice(0, 200)) {
          ctx[v] = this.withFields(list, it);
          if (p.filtro !== undefined && !E.evaluate(p.filtro, ctx)) continue;
          await this.runSteps(p.pasos || [], ctx, session, depth + 1);
        }
        ctx[v] = before;
        return;
      }

      if (p.fijar !== undefined) {
        const v = E.evaluate(p.valor, ctx);
        if (p.fijar.startsWith("estado.")) {
          const k = p.fijar.slice(7);
          const def = this.c.estado.valores[k];
          if (!def) throw new Error(T("engine.there_is_no_state_value", { k }));
          const before = this.partida.value(k, def);
          const now = this.partida.setValue(k, v, def);
          if (!p.silencioso && before !== now) line("mecanico", (def.texto || k) + ": " + before + " → " + now);
        } else {
          ctx[p.fijar] = v;
        }
        return;
      }

      if (p.agregar !== undefined) {
        const list = E.interpolate(p.agregar, ctx);
        const name = E.interpolate(p.nombre || "", ctx).trim();
        if (!name) return;
        // `campos`: expressions, as in `sugerir`. `mencionar: true`: it becomes the last one mentioned of its list.
        const fields = {};
        for (const [k, ex] of Object.entries(p.campos || {})) { const v = E.evaluate(ex, ctx); if (v !== null && v !== undefined && v !== "") fields[k] = v; }
        const el = this.partida.add(list, { nombre: name, notas: E.interpolate(p.notas || "", ctx), campos: fields, diario: "proximo" });
        if (p.mencionar) this.partida.mention(list, this.partida.uniqueName(list, el), el.id);
        const def = this.c.estado.listas[list] || { texto: list };
        if (!p.silencioso) line("mecanico", T("engine.added_to", { text: def.texto, name }));
        save(el);
        return;
      }

      // Asks to show a help tip of the pack (ayuda.sugerencias with `cuando.evento` equal to this name). It leaves no line in the log.
      if (p.ayuda_evento !== undefined) {
        const name = E.interpolate(p.ayuda_evento, ctx).trim();
        if (name) session.avisos.push(name);
        return;
      }

      // Buttons under the result in the journal: each one launches an intent or a procedure with those parameters
      // (expressions, evaluated now). `por_eje: "tabla.eje"` + `parametro` builds one button for each value of that axis.
      // With `clave` (expression), only the last journal entry with that key shows its buttons; an empty list turns them off.
      if (p.botones !== undefined) {
        const buttons = [];
        // `para_cada` in a button: one for each item of that list that is not crossed out (in `el`, or in `variable`), with its `si`.
        const list0 = [];
        for (const b of [].concat(p.botones || [])) {
          if (!b || b.para_cada === undefined) { list0.push({ b }); continue; }
          const l = E.interpolate(b.para_cada, ctx);
          for (const it of this.partida.activeItems(l).slice(0, 100)) list0.push({ b, v: b.variable || "el", el: this.withFields(l, it) });
        }
        for (const { b, v: vc, el: eachItem } of list0) {
          const prior = vc ? ctx[vc] : undefined;
          if (vc) ctx[vc] = eachItem;
          try {
            if (b.si !== undefined && !E.evaluate(b.si, ctx)) continue;
            const params = {};
            for (const [k, ex] of Object.entries(b.parametros || {})) params[k] = E.evaluate(ex, ctx);
            // The mention parameters (e.g. the conflict, the NPC) also store the id of the item: when the button is pressed,
            // the interface uses its name at that moment (so a renamed item is still found).
            const refs = {};
            const intent = b.intencion ? N.interpreter.find(this.c, b.intencion, session.paquete) : null;
            for (const [k, def] of Object.entries((intent && intent.parametros) || {})) {
              if (!def.mencion || !params[k]) continue;
              const list = Object.keys(this.c.estado.listas).find((l) => this.c.estado.listas[l].mencion === def.mencion);
              const el = list ? this.partida.find(list, String(params[k])) : null;
              if (el) refs[k] = { lista: list, id: el.id };
            }
            const base = { intencion: b.intencion || undefined, paquete: b.intencion ? session.paquete : undefined, procedimiento: b.procedimiento || undefined, descripcion: b.descripcion ? E.interpolate(b.descripcion, ctx) : undefined,
              refs: Object.keys(refs).length ? refs : undefined };
            if (b.por_eje) {
              const [t, axisId] = String(b.por_eje).split(".");
              const axis = this.c.tablas[t] && this.c.tablas[t].ejes ? this.c.tablas[t].ejes.find((x) => x.id === axisId) : null;
              if (!axis) throw new Error(T("engine.botones_step_there_is_no_axis", { by_axis: b.por_eje }));
              for (const v of axis.valores) {
                buttons.push(Object.assign({}, base, { texto: v.texto, atajo: [].concat(v.atajo || [])[0] || undefined,
                  parametros: Object.assign({}, params, { [b.parametro || axisId]: v.id }) }));
              }
            } else buttons.push(Object.assign({}, base, { texto: E.interpolate(b.texto || "", ctx), parametros: params }));
          } finally { if (vc) ctx[vc] = prior; }
        }
        const group = { titulo: p.titulo ? E.interpolate(p.titulo, ctx) : "", clave: p.clave !== undefined ? String(E.evaluate(p.clave, ctx)) : null, botones: buttons };
        // `plegado: true`: the interface shows it closed, as a button with the `titulo` next to «Hints»; when opened, it shows
        // `explicacion` (text key or template) and the buttons. It is meant for aids that are not always needed (e.g. an optional rule).
        if (p.plegado) { group.plegado = true; group.explicacion = p.explicacion ? this.text(p.explicacion, ctx).trim() : ""; }
        // `con_texto`: an optional text box next to the buttons (the value is what it says inside, e.g. «What are you trying to do?»).
        // What is written becomes the player's text of the roll launched by the button, above the result.
        if (p.con_texto) group.con_texto = E.interpolate(String(p.con_texto), ctx);
        session.botones.push(group);
        return;
      }

      // Adds another roll that the player chooses before seeing the result (the interface holds it back until «Roll» is pressed): e.g. «Does anything happen?»
      // with the suggested probability already chosen, which they change if needed (or do not make the roll). `parametros`: expressions, evaluated now.
      // `aviso`: text key or template that goes with the choice. If the same intent is offered twice in the same roll
      // (e.g. a corridor that leads to a room), the last one stays.
      if (p.ofrecer !== undefined) {
        const intent = E.interpolate(p.ofrecer, ctx);
        const params = {};
        for (const [k, ex] of Object.entries(p.parametros || {})) {
          const v = E.evaluate(ex, ctx);
          if (v !== undefined && v !== null && v !== "") params[k] = v;
        }
        const offer = { intencion: intent, paquete: session.paquete, parametros: params, aviso: p.aviso ? this.text(p.aviso, ctx).trim() : "" };
        const i = session.ofertas.findIndex((o) => o.intencion === intent);
        if (i >= 0) session.ofertas.splice(i, 1);
        session.ofertas.push(offer);
        return;
      }

      // Proposes writing something down in a list; the player accepts it (and names it) with a click.
      if (p.sugerir !== undefined) {
        const list = E.interpolate(p.sugerir, ctx);
        const name = E.interpolate(p.nombre || "", ctx).trim();
        // `sobre`: an item that already exists (e.g. the hex where you are). «Write down» does not create a new one: it gives that name,
        // those fields and those notes to the item (so a terrain hex becomes a village with a name).
        const over = p.sobre ? E.evaluate(p.sobre, ctx) : null;
        const overId = over && typeof over === "object" && over.id && this.partida.list(list).some((x) => x.id === over.id) ? over.id : null;
        if (!overId && name && this.partida.find(list, name)) return;
        const s = { lista: list, nombre: name, notas: E.interpolate(p.notas || "", ctx).trim() };
        if (overId) {
          s.id = overId;
          // `vaciar`: fields of the item that «Write down» leaves blank (e.g. the detail of the previous feature, if the feature is replaced).
          const emptyDiv = [].concat(p.vaciar || []).join(",").split(",").map((x) => x.trim()).filter(Boolean);
          if (emptyDiv.length) s.vaciar = emptyDiv;
        }
        // `aviso`: a remark shown next to «Write down» (e.g. «if you don't write it down, it won't appear on the map»).
        if (p.aviso) s.aviso = E.interpolate(p.aviso, ctx).trim();
        // `pregunta`: what the proposal says instead of the usual question (e.g. «Write down the feature "Swamp" in hex -0101?»).
        if (p.pregunta) s.pregunta = E.interpolate(p.pregunta, ctx).trim();
        if (p.campos) {
          s.campos = {};
          for (const [k, ex] of Object.entries(p.campos)) { const v = E.evaluate(ex, ctx); if (v !== null && v !== undefined && v !== "") s.campos[k] = v; }
        }
        session.sugerencias.push(s);
        return;
      }

      // Proposes adding a note to an item that already exists in a list (e.g. «this thread got complicated»); the player
      // reviews it, adds whatever they want and accepts it with a click. If the item does not exist, it proposes nothing.
      if (p.sugerir_nota !== undefined) {
        const list = E.interpolate(p.sugerir_nota, ctx);
        const name = E.interpolate(p.nombre || "", ctx).trim();
        const el = name ? this.partida.find(list, name) : null;
        if (!el) return;
        const s = { tipo: "nota-en", lista: list, id: el.id, nombre: el.nombre, texto: E.interpolate(p.texto || "", ctx).trim() };
        // `acciones`: other buttons next to «Write down» that, besides writing it down, run a procedure on that item
        // (it receives `entrada.lista` and `entrada.id`, plus its `entrada`). E.g. «Write down and advance» for a thread. `si`: expression
        // with `el` (the item with its fields); if it is not met, the button does not appear.
        const buttons = [];
        if (Array.isArray(p.acciones)) {
          const before = ctx.el;
          ctx.el = this.withFields(list, el);
          for (const b of p.acciones) {
            if (!b || !b.procedimiento || !this.c.procedimientos[b.procedimiento]) continue;   // without its pack, it does not appear
            if (b.si !== undefined) { let ok = false; try { ok = !!E.evaluate(b.si, ctx); } catch (e) { ok = false; } if (!ok) continue; }
            const bt = { texto: E.interpolate(b.texto || b.procedimiento, ctx).trim(), procedimiento: b.procedimiento, entrada: Object.assign({}, b.entrada || {}) };
            // `nota_como`: the text of the note is not written down separately; it reaches the procedure as `entrada.<nota_como>` (e.g. so
            // that it stays inside the progress note: a single note). If the procedure writes nothing down, it is written down anyway, separately.
            if (b.nota_como) bt.nota_como = String(b.nota_como);
            buttons.push(bt);
          }
          ctx.el = before;
        }
        if (buttons.length) s.botones = buttons;
        session.sugerencias.push(s);
        return;
      }

      // Places something on the map of the current dungeon (see js/dungeon.js). `colocar`: "nuevo" (opens a map; `nombre`), "sala"
      // (`forma`, `ancho`, `alto`, `salidas`), "pasillo" (`largo`, `giro`, `lado`, `por_lado`, `cruce`, `ciego`), "escalera", "puerta",
      // "secreta" (one more secret exit in a wall of the last room or corridor: a hidden passage)
      // or "nivel" (`cambio`: how many levels it goes up (+) or down (−); what follows is drawn on the plan of that level; with `pendiente: true`, it crosses the stairs left by the previous roll, if any: they go up or down according to their `sentido`).
      // All the other fields are expressions. It rolls nothing: it only lays out what the pack already resolved.
      if (p.colocar !== undefined) {
        const DG = N.dungeon, data = this.partida && this.partida.datos;
        if (!DG || !data) return;
        const v = (k) => (p[k] === undefined ? undefined : E.evaluate(String(p[k]), ctx));
        const type = p.colocar;
        if (type === "nuevo") { const m = DG.createNew(data, E.interpolate(p.nombre || "", ctx).trim()); if (p.resumen) m.resumen = E.interpolate(String(p.resumen), ctx).trim(); if (U.isObject(p.datos)) m.datos = Object.fromEntries(Object.entries(p.datos).map(([k, x]) => [k, E.evaluate(String(x), ctx)])); if (!p.silencioso) line("mecanico", T("engine.dungeon_map_begins", { name: m.nombre })); this.markNote(m, session.lineas, depth); return; }
        const map = this.dungeonMap(true);
        let el = null;
        // "datos": adds data (expressions) to that of the current dungeon and, with `resumen`, changes the line under its name.
        if (type === "datos") {
          const rz = DG.root(data, map);
          rz.datos = Object.assign({}, rz.datos, Object.fromEntries(Object.entries(p.datos || {}).map(([k, x]) => [k, E.evaluate(String(x), ctx)])));
          if (p.resumen) rz.resumen = E.interpolate(String(p.resumen), ctx).trim();
          return;
        }
        if (type === "sala") el = DG.placeRoom(map, { forma: v("forma"), ancho: v("ancho"), alto: v("alto"), salidas: v("salidas"), etiqueta: v("etiqueta") });
        else if (type === "pasillo") el = DG.placeCorridor(map, { largo: v("largo"), giro: v("giro"), lado: v("lado"), por_lado: v("por_lado"), cruce: v("cruce"), ciego: v("ciego"), etiqueta: v("etiqueta") });
        else if (type === "escalera") el = DG.placeStairs(map, { etiqueta: v("etiqueta"), sentido: v("sentido") }, data);
        else if (type === "puerta") { DG.placeDoor(map); return; }
        else if (type === "secreta") { if (!DG.placeSecret(map)) line("ayuda", T("engine.the_plan_has_no_wall_with_room")); return; }
        else if (type === "nivel") {
          const r = p.pendiente ? DG.crossStairs(data, map) : DG.changeLevel(data, map, v("cambio"));
          // The player reaches the arrival stairs of the other level (not while the whole dungeon is generated: setHere prevents it).
          if (r) { const ll = r.mapa.elementos.filter((e) => e.llegada).pop(); if (ll) DG.setHere(data, r.mapa, ll.id); }
          if (r && !p.silencioso) line("mecanico", T("engine.plan_what_follows_is_drawn_on", { name: r.mapa.nombre, x: (r.nuevo ? " " + T("engine.new_plan") : "") }));
          return;
        }
        else throw new Error(T("engine.i_dont_know_how_to_place_on", { type }));
        // Placing leaves no line (it only warns if something was moved or did not fit): the plan is viewed from its sheet.
        if (!el) { line("ayuda", T("engine.on_the_plan_this_runs_into_something")); return; }
        // The sentence that describes this element (the `decir` right before drawing it) is not part of what came before.
        const latest = session.lineas[session.lineas.length - 1];
        if (latest && latest === this._lastSay) (this._own = this._own || new WeakSet()).add(latest);
        this.markNote(el, session.lineas, depth);   // what is narrated from here on (contents, details) stays on the sheet of this element
        DG.setHere(data, map, el.id);   // the player stays at the last thing drawn (not while the whole dungeon is generated)
        if (el.aviso) line("ayuda", T("engine.on_the_plan", { label: el.etiqueta, notice: el.aviso }));
        if (el.superpone) line("ayuda", T("engine.on_the_map_overlaps_something_already", { label: el.etiqueta }));
        return;
      }

      if (p.reformular !== undefined) {
        let t = E.evaluate(p.reformular, ctx);
        for (const id of p.reglas || []) {
          if (t === null || t === undefined || t === "") break;
          t = this.reword(t, id);
        }
        save(t === undefined || t === "" ? null : t);
        return;
      }

      if (p.llamar !== undefined) {
        const id = E.interpolate(p.llamar, ctx);
        const sub = this.newContext(ctx.entrada);
        for (const [k, ex] of Object.entries(p.con || {})) sub[k] = E.evaluate(ex, ctx);
        // (It also shares the buttons: before, a `botones` step inside a called procedure failed.)
        const subSession = this.subSession(session);
        await this.runId(id, sub, subSession, depth + 1);
        session.pasos = subSession.pasos;
        save(subSession.resultado);
        return;
      }

      if (p.preguntar !== undefined) {
        // `opciones_de`: an expression that gives a list of items (e.g. the `ocupados` of a `capacidad` step); each one is a button
        // (its `texto` or its `nombre`) and the answer is its `id`. They go after the fixed `opciones`.
        const dynamics = p.opciones_de !== undefined ? E.evaluate(p.opciones_de, ctx) : null;
        const r = await this.ui.question({
          texto: this.text(p.preguntar, ctx),
          opciones: (p.opciones || []).map((o) => ({ id: o.id, texto: this.text(o.texto, ctx), aprender: o.aprender || null }))
            .concat(Array.isArray(dynamics) ? dynamics.filter((o) => o && o.id).map((o) => ({ id: o.id, texto: String(o.texto || o.nombre || o.id), aprender: null })) : []),
          libre: !!p.libre,
          // `omitir` (optional, with `libre`): the text of the button that answers empty (by default, «Skip»).
          omitir: p.omitir !== undefined ? this.text(p.omitir, ctx) : "",
          // Optional: that the interface suggests the options nearest to the phrase and offers «Another» (see docs/pack-format.md).
          proponer: p.proponer ? Object.assign({}, p.proponer, { texto: String(E.evaluate(p.proponer.texto || "texto", ctx) || "") }) : null,
          otra: p.otra ? Object.assign({}, p.otra, { texto: this.text(p.otra.texto, ctx), ayuda: p.otra.ayuda ? this.text(p.otra.ayuda, ctx) : "" }) : null,
        });
        save(r === undefined ? null : r);
        return;
      }

      if (p.decir !== undefined) {
        const before = session.lineas.length;
        line(p.tipo || "narrado", this.text(p.decir, ctx).trim());
        this._lastSay = session.lineas.length > before ? session.lineas[session.lineas.length - 1] : null;
        return;
      }

      if (p.escena !== undefined) {
        if (p.escena === "abrir") {
          this.partida.openScene({
            expectativa: E.interpolate(p.expectativa || "", ctx),
            tipo: E.interpolate(p.tipo || "", ctx),
          });
        } else if (p.escena === "cerrar") {
          const openOne = (this.partida.currentScene() || {}).abierta;
          this.partida.closeScene();
          // What the packs ask to do when a scene ends (`al_cerrar_escena`, e.g. asking which threads advanced),
          // whichever procedure it comes from (the Basic pack's scene end, another pack's…). Only once per closing.
          if (openOne && !session.closingScene) {
            for (const id of this.c.al_cerrar_escena || []) {
              if (this.c.procedimientos[id]) await this.runApart(id, ctx.entrada, session, depth, { closingScene: true });
            }
          }
        }
        return;
      }

      // Offers to write down a context note (see «Context» in the panel). `contexto` is the title; `borrador` is the initial
      // text (a text with {expressions}). The interface lets the player edit it and returns { titulo, texto }, or null if the player
      // skips it. Without an interface that supports it, it does nothing. (Before, `borrador: "escena"` built a summary of the scene
      // for its note; it was removed on 2026-12-02: the scene's note already has its boxes.)
      if (p.contexto !== undefined) {
        if (!this.ui.context) return;
        const r = await this.ui.context({ titulo: E.interpolate(p.contexto, ctx), texto: E.interpolate(p.borrador || "", ctx) });
        if (r && (r.titulo || r.texto)) {
          this.partida.addContext({ titulo: r.titulo, texto: r.texto, escena: null });
          if (p.avisar !== undefined) line("ayuda", this.text(p.avisar, ctx).trim());
        }
        return;
      }

      if (p.devolver !== undefined) {
        if (U.isObject(p.devolver)) {
          const o = {};
          for (const [k, ex] of Object.entries(p.devolver)) o[k] = E.evaluate(ex, ctx);
          session.resultado = o;
        } else {
          session.resultado = E.evaluate(p.devolver, ctx);
        }
        return;
      }

      throw new Error(T("engine.unknown_step", { stringify: JSON.stringify(p) }));
    }
  }

  // A rule is { de: "regex", a } or { palabra: "puedo", a } (whole word). Case-insensitive.
  const rulesCache = new Map();
  function ruleRegex(r, flags) {
    const key = (r.de !== undefined ? "de:" + r.de : "palabra:" + r.palabra) + "/" + flags;
    let re = rulesCache.get(key);
    if (!re) {
      const source = r.de !== undefined ? r.de
        : "(?<![\\p{L}\\p{N}])" + String(r.palabra).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}])";
      re = new RegExp(source, "iu" + flags);
      rulesCache.set(key, re);
    }
    re.lastIndex = 0;
    return re;
  }

  function findRange(entries, n) {
    return entries.find((e) => e.rango && n >= e.rango[0] && n <= e.rango[1]) || null;
  }

  // What a procedure (or a table) rolls, to show it in the menu without running anything or rolling dice: the tables it
  // rolls and the procedures it calls (these, by name, without opening them), in order and without repeats. `siempre: false`
  // if it is inside a condition (`si`, `si_vacia`) or in the `luego` of an entry (it depends on what comes up).
  // Ids with `{opciones.x}` are resolved with `options` (the game's) or the default value; other `{…}` are skipped.
  N.rollsOf = function (c, id, options) {
    const exit = [];
    const resolve = (s) => {
      const t = String(s === undefined || s === null ? "" : s).replace(/\{opciones\.([\w]+)\}/g, (m, k) => {
        const v = options && options[k] !== undefined ? options[k] : c.opciones && c.opciones[k] ? c.opciones[k].valor : "";
        return v === undefined || v === null ? "" : String(v);
      });
      return t && !t.includes("{") ? t : null;
    };
    const annotate = (type, ref, name, always) => {
      const ya = exit.find((x) => x.tipo === type && x.id === ref);
      if (ya) ya.siempre = ya.siempre || always;
      else exit.push({ tipo: type, id: ref, nombre: name, siempre: always });
    };
    const seenTables = new Set();
    const table = (tid, always, depth) => {
      const t = c.tablas[tid];
      annotate("tabla", tid, t.nombre || tid, always);
      if (seenTables.has(tid) || depth > 8) return;
      seenTables.add(tid);
      for (const e of [].concat(t.entradas || [], t.resultados || [])) if (e && e.luego) steps(e.luego, false, depth + 1);
    };
    const steps = (list, always, depth) => {
      for (const p of [].concat(list || [])) {
        if (!p || typeof p !== "object") continue;
        if (p.tirar !== undefined) { const r = resolve(p.tirar); if (r && c.tablas[r]) table(r, always, depth); }
        if (p.llamar !== undefined) {
          const r = resolve(p.llamar);
          if (r && c.procedimientos[r]) annotate("procedimiento", r, c.procedimientos[r].nombre || r, always);
          else if (r && c.tablas[r]) table(r, always, depth);
        }
        if (p.si !== undefined && (p.entonces || p.sino)) { steps(p.entonces, false, depth); steps(p.sino, false, depth); }
        if (p.repetir !== undefined) steps(p.pasos, always, depth);
        if (p.para_cada !== undefined) steps(p.pasos, false, depth);
        if (p.si_vacia) steps(p.si_vacia, false, depth);
      }
    };
    if (c.procedimientos[id]) steps(c.procedimientos[id].pasos, true, 0);
    else if (c.tablas[id]) table(id, true, 0);
    return exit;
  };

  // To show a crossed table cell «by condition» (e.g. the oracle: [98, 90, 86, 65, 18]) as readable ranges:
  // it tries every possible number of the die with the `si` conditions of the `resultados`, the same as when rolling.
  // Returns [{ id, texto, rangos: [[desde, hasta], …] }] (in the order of `resultados`; without ranges if it never comes up),
  // or null if the die cannot be gone through (more than 1000 values) or a condition fails.
  N.cellRanges = function (t, values, options) {
    const ext = U.diceBounds(t.dado);
    if (!ext || ext[1] - ext[0] > 1000 || !(t.resultados || []).length) return null;
    const exit = t.resultados.map((r) => ({ id: r.id, texto: r.texto, rangos: [] }));
    try {
      for (let n = ext[0]; n <= ext[1]; n++) {
        const ctx = Object.assign(Object.create(null), { tirada: n, celda: values, opciones: options || {} });
        const i = t.resultados.findIndex((r) => r.si === undefined || E.evaluate(r.si, ctx));
        if (i < 0) continue;
        const rs = exit[i].rangos, latest = rs[rs.length - 1];
        if (latest && latest[1] === n - 1) latest[1] = n; else rs.push([n, n]);
      }
    } catch (e) { return null; }
    return exit;
  };

  // «barra» field (e.g. the progress of a thread, the segments of a clock): `{ "tipo": "barra", "max": 10 }` or
  // `"max_campo": "largo"` (the maximum comes from another field of the item, or from its `defecto`). Returns { valor, max }.
  N.bar = function (c, list, el, ck) {
    const def = (c.estado.listas[list] || {});
    const cd = (def.campos || {})[ck] || {};
    const fields = (el && el.campos) || {};
    let max = Number(cd.max);
    if (cd.max_campo) {
      const v = N.packs.fieldValue(def, fields, cd.max_campo); // with `inferir` (e.g. the length by subtype) or the `defecto`
      if (Number(v) > 0) max = Number(v);
    }
    if (!(max > 0)) max = 10;
    max = Math.min(100, Math.round(max));
    const value = Math.max(0, Math.min(max, Math.round(Number(fields[ck]) || 0)));
    return { valor: value, max };
  };

  // The visible label of a bar: the value of the item's `rotulo_campo` field (e.g. the name of one side of an opposed
  // clock) or, if it is empty, `rotulo`. Without either, "" (the bar goes without a label).
  N.barLabel = function (c, list, el, ck) {
    const cd = ((c.estado.listas[list] || {}).campos || {})[ck] || {};
    const v = cd.rotulo_campo ? String(((el && el.campos) || {})[cd.rotulo_campo] || "").trim() : "";
    return v || cd.rotulo || "";
  };

  // The first «barra» field of a list (or null).
  N.barField = function (c, list) {
    const e = Object.entries(((c.estado.listas[list] || {}).campos) || {}).find(([, d]) => d.tipo === "barra");
    return e ? e[0] : null;
  };

  N.Engine = Engine;
})(Narrador);
