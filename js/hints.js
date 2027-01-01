// «Hints» to interpret a roll, without AI: it gathers raw what is already in the game (the scene, the sheets of those
// involved, their connections, the Context) and points out where it could connect with what came up.
// It decides nothing and invents nothing: it only sorts what there is and marks matching words.
//
// It belongs to the engine, not to a pack. What the pack does provide (in `interpretacion`, see docs/pack-format.md) is the
// guiding questions and which extra rolls are offered. The plain text built by `toText` is meant to be used, later on,
// as input for the AI layer.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const E = N.expressions;
  const P = {};

  const MAX_CROSSINGS = 14;      // matches shown (the best ones)
  const MAX_LOG = 6;     // lines of a sheet's log
  const MAX_QUESTIONS = 10;

  // Words that do not count when looking for similarities (without accents), in the game's language.
  const STOPS = {};   // language → Set
  const stops = (id) => STOPS[id] || (STOPS[id] = new Set(N.language.at(id, "hints.the_and_for_with_from_into_onto").split(" ")));

  // ---------- Words and similarities ----------

  // Content words of a text: lower case, without accents, 4 letters or more and without the filler ones.
  // Each one carries its position in the original text (the normalization keeps the length with `lower`).
  function sheets(text) {
    text = String(text || "");
    const res = [], common = stops(N.language.game);
    const re = /[\p{L}\p{N}]+/gu;
    let m;
    while ((m = re.exec(text))) {
      const n = U.normalizeText(m[0]).replace(/[^a-z0-9ñ]/g, "");
      if (n.length < 4 || common.has(n)) continue;
      res.push({ n, desde: m.index, hasta: m.index + m[0].length });
    }
    return res;
  }
  P.wordsOf = (text) => sheets(text).map((f) => f.n);

  // «enfermo» ~ «enfermedad», «ayuda» ~ «ayudar», «herir» ~ «herida». Without a dictionary: equality or a long common root
  // (at least 5 equal letters and 70 % of the shortest; or, in short words, all but the last one).
  P.similarOnes = function (a, b) {
    if (a === b) return true;
    const shortOne = Math.min(a.length, b.length);
    let p = 0;
    while (p < shortOne && a[p] === b[p]) p++;
    if (p >= 5 && p >= Math.ceil(shortOne * 0.7)) return true;
    return p >= 4 && p >= shortOne - 1;
  };

  // ---------- Names of list items inside a text ----------

  function activeItems(game, content) {
    const res = [];
    for (const k of Object.keys(content.estado.listas)) for (const el of game.list(k)) res.push({ lista: k, el });
    return res;
  }

  // List items whose name (or alias) appears in the text, in order of appearance. Case-insensitive;
  // the underscore of «@Capitana_Roja» counts as a space.
  P.namedIn = function (game, content, text) {
    const t = String(text || "").replace(/_/g, " ").toLowerCase();
    const found = [];
    for (const { lista: list, el } of activeItems(game, content)) {
      for (const n0 of [el.nombre].concat(game.aliasesOf ? game.aliasesOf(list, el) : [])) {
        const n = String(n0 || "").replace(/_/g, " ").toLowerCase();
        if (n.length < 3) continue;
        let from = t.indexOf(n);
        while (from !== -1) {
          const to = from + n.length;
          if (!/[\p{L}\p{N}]/u.test(t.charAt(from - 1) || "") && !/[\p{L}\p{N}]/u.test(t.charAt(to) || "")) found.push({ desde: from, hasta: to, lista: list, el });
          from = t.indexOf(n, to);
        }
      }
    }
    // If two names overlap, the longest wins (e.g. «Capitana Roja» over «Roja»).
    found.sort((a, b) => (b.hasta - b.desde) - (a.hasta - a.desde) || a.desde - b.desde);
    const usedSoFar = [];
    for (const h of found) if (!usedSoFar.some((u) => h.desde < u.hasta && u.desde < h.hasta)) usedSoFar.push(h);
    usedSoFar.sort((a, b) => a.desde - b.desde);
    const seenSoFar = new Set(), res = [];
    for (const u of usedSoFar) {
      const k = u.lista + ":" + u.el.id;
      if (!seenSoFar.has(k)) { seenSoFar.add(k); res.push({ lista: u.lista, el: u.el }); }
    }
    return res;
  };

  // ---------- What came up ----------

  function lineText(l) { return String(l.texto || "").trim(); }

  // The words to interpret: the results of the tables the pack marks with `palabras: true`; if none is,
  // those of all the tables except the crossed ones (which give yes/no, not words).
  function wordsFromResult(trace) {
    const rolls = (trace && trace.tiradas) || [];
    let use = rolls.filter((t) => t.palabras);
    if (!use.length) use = rolls.filter((t) => !t.cruzada);
    const keys = [];
    for (const t of use) {
      for (const f of sheets(t.texto)) if (!keys.some((c) => c.n === f.n)) keys.push({ n: f.n, texto: t.texto.slice(f.desde, f.hasta) });
    }
    return { tiradas: use, keys: keys };
  }

  // ---------- Weights (the player adjusts them in Options) ----------

  // How much each signal adds to the relevance score. `decaimiento`: which part is kept for each message since
  // something was named (0.8 = the previous one weighs 80 %, the one before 64 %…). `cantidad`: how many pieces of data are shown as «most relevant».
  P.WEIGHTS = { principal: 100, involucrado: 60, conexion: 6, escena: 20, decaimiento: 0.8, palabra: 0, nota: 10, cantidad: 6, ganchos: 4 };
  P.WEIGHT_TEXTS = {
    principal: T("hints.main_one_involved_the_one_that_caused"),
    involucrado: T("hints.another_one_involved"),
    conexion: T("hints.for_each_point_of_intensity_1_to"),
    escena: T("hints.named_in_the_last_message_of_the"),
    decaimiento: T("hints.how_much_is_kept_for_each_message"),
    palabra: T("hints.for_each_word_of_the_roll_that"),
    nota: T("hints.context_note_that_names_someone"),
    cantidad: T("hints.how_many_facts_to_show_as_the"),
    ganchos: T("hints.how_many_hooks_to_show_0_none"),
  };

  function weightsOf(o) {
    const r = Object.assign({}, P.WEIGHTS);
    for (const k of Object.keys(r)) {
      if (!o || o[k] === undefined || o[k] === "" || o[k] === null) continue;
      const v = Number(o[k]);
      if (!Number.isNaN(v) && v >= 0) r[k] = v;
    }
    r.decaimiento = Math.min(1, r.decaimiento);
    r.cantidad = Math.max(1, Math.round(r.cantidad));
    r.ganchos = Math.max(0, Math.round(r.ganchos));
    return r;
  }

  // ---------- Short texts ----------

  function cropText(t, n) { return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; }

  // From a long text, only the sentences that name something from `find` (names or words, ignoring case and accents).
  // Up to 3 sentences, each one shortened. If the text is already short, it is returned whole.
  function excerptsOf(text, find) {
    text = String(text || "").trim();
    if (text.length <= 260) return text;
    const fs = text.split(/(?<=[.!?…])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
    const keys = find.map((b) => U.normalizeText(String(b).replace(/_/g, " "))).filter((b) => b.length >= 3);
    const found = fs.filter((f) => { const n = U.normalizeText(f); return keys.some((k) => n.includes(k) || sheets(f).some((w) => P.similarOnes(w.n, k))); });
    if (!found.length) return cropText(text, 200);
    return found.slice(0, 3).map((f) => cropText(f, 240)).join(" … ");
  }

  // ---------- Trace of what came up ----------

  // New entries carry `rastro` (saved by the engine). Earlier ones are rebuilt by reading the roll lines of the
  // journal («Name of the table · d40: 10 → Result»), which is enough to know which tables came up and with what result.
  function traceOf(content, e) {
    if (e.rastro) return e.rastro;
    const res = { tiradas: [], elegidos: [], rebuilt: true };
    const tables = Object.values(content.tablas).sort((a, b) => b.nombre.length - a.nombre.length);
    for (const l of e.lineas || []) {
      if (l.tipo !== "mecanico") continue;
      const txt = lineText(l);
      const i = txt.lastIndexOf(" → ");
      if (i < 0) continue;
      const exit = txt.slice(i + 3).trim();
      const table = tables.find((t) => txt.startsWith(t.nombre) && /^( · | \()/.test(txt.slice(t.nombre.length)));
      if (table) {
        const entries = table.entradas || table.resultados || [];
        const x = entries.find((y) => y.texto === exit);
        res.tiradas.push({ tabla: table.id, tablaNombre: table.nombre, cruzada: table.tipo === "cruzada", palabras: !!table.palabras, id: x ? String(x.id) : "", texto: exit, nota: x && x.nota ? String(x.nota) : "" });
        continue;
      }
      for (const [k, def] of Object.entries(content.estado.listas)) {
        if (def.texto && N.language.everyone("hints.at_random", { text: def.texto }).some((x) => txt.startsWith(x))) res.elegidos.push({ lista: k, id: null, nombre: exit });
      }
    }
    return res;
  }

  // Does the «Interpretation» button go in this entry? Yes, if it rolled on at least one table that gives something to interpret: all of them,
  // except those its pack marks with `respuesta: true` (what comes up already says what it is: the weather, the measures of a room…). What
  // does not come from a table (loose dice, notices, something chosen at random from a list) does not count either. For a table that is gone
  // it is only known whether it gave words (the trace stores it).
  P.isInterpreted = function (content, e) {
    if (!e || e.tipo !== "jugada" || e.descartada || e.retenida) return false;
    return (traceOf(content, e).tiradas || []).some((t) => {
      const table = content.tablas[t.tabla];
      return table ? !table.respuesta : !!t.palabras;
    });
  };

  // ---------- Scene ----------

  // What happened in this entry's scene up to this point (discarded rolls do not count), as short lines. `T`, here and in the
  // functions below that receive it: the texts of the language they are built in, which may not be the interface's (see P.build).
  function sceneMessages(game, e, T) {
    const journal = game.datos.diario;
    const i = journal.findIndex((x) => x.id === e.id);
    const res = [];
    for (let j = 0; j < i; j++) {
      const x = journal[j];
      if (x.escena !== e.escena || x.descartada) continue;
      const m = messageOf(game, x, T);
      if (m) res.push(m);
    }
    return res;
  }

  // A journal entry as a short message (start of a scene, note or roll with its answer); null if it is none of them.
  // `withContext`: also what was added to a Context note with «>» or «>>».
  function messageOf(game, x, T, withContext) {
    if (x.tipo === "escena") {
      const esc = game.datos.escenas.find((s) => s.numero === x.escena), premise = game.scenePremise(x);
      return { id: x.id, tipo: "escena", texto: T("hints.scene", { scene: x.escena }) + (esc && esc.tipo ? " (" + esc.tipo + ")" : "") + (premise ? ": " + premise : "") };
    }
    // A system notice («Written down in…»): only what the player wrote, if they wrote something. Those from before the
    // `aviso` mark are recognized by how they start.
    const notice = x.aviso || (x.tipo === "nota" && !x.sobre && /^(Anotado en|Ya existe en) [^:]+: /.test(x.texto || ""));
    if (x.tipo === "nota" && notice) return withContext && x.agregado ? { id: x.id, tipo: "nota", texto: x.agregado } : null;
    if (x.tipo === "nota" && x.texto) return { id: x.id, tipo: "nota", texto: x.texto };
    if (withContext && x.tipo === "contexto" && x.texto) return { id: x.id, tipo: "contexto", texto: x.texto, titulo: x.titulo || "" };
    if (x.tipo === "jugada") {
      const ls = x.lineas || [];
      const narratedOnes = ls.filter((l) => l.tipo === "narrado").map(lineText).filter(Boolean);
      const resp = narratedOnes.length ? narratedOnes : ls.filter((l) => l.tipo === "mecanico").map(lineText).filter(Boolean).slice(0, 1);
      const question = (game.rollText(x) || x.interpretacion || "").trim();
      // `significado`: what the player wrote with «Interpretation». The Hints and the sheets' «In the journal» read it.
      if (question || resp.length) return Object.assign({ id: x.id, tipo: "jugada", texto: question, respuesta: resp.join(" ") }, x.significado ? { significado: x.significado } : {});
    }
    return null;
  }

  // A message in one line. A roll: «question → result → interpretation» (whatever there is).
  const messageText = (m, T) => (m.tipo === "nota" ? T("hints.note", { text: m.texto }) : m.tipo === "jugada" ? [m.texto, m.respuesta, m.significado].filter(Boolean).join(" → ") : m.texto);

  // The text of a journal entry as a note: a note, its text; a roll, «question → answer». "" if there is none.
  // For «Move !X with this note / roll?».
  P.entryText = function (game, x) {
    const m = x ? messageOf(game, x, T) : null;
    if (!m) return "";
    return m.tipo === "jugada" ? [m.texto, m.respuesta].filter(Boolean).join(" → ") : m.texto;
  };

  // The messages of the whole journal that name an item (with its mark or without it, or by an alias), from the oldest to the
  // newest: { id, escena, tipo, texto, respuesta?, significado?, titulo?, inText, inMeaning }. Without the discarded
  // rolls. For the sheet's «In the journal». `inText`: the message names it (the question or the result);
  // `inMeaning`: the interpretation written by the player names it. It can be either of them, or both.
  P.appearances = function (game, content, list, id) {
    const el = game.list(list).find((y) => y.id === id);
    if (!el) return [];
    const names = [el.nombre].concat(game.aliasesOf ? game.aliasesOf(list, el) : []).map((n) => String(n || "").replace(/_/g, " ").toLowerCase()).filter((n) => n.length >= 3);
    const namesIt = (text) => {
      // Shortcut: if the name does not even appear, there is no need to check the text against all the lists.
      const t = text.replace(/_/g, " ").toLowerCase();
      return names.some((n) => t.includes(n)) && P.namedIn(game, content, text).some((n) => n.lista === list && n.el.id === id);
    };
    const res = [];
    for (const x of game.datos.diario) {
      if (x.descartada) continue;
      const m = messageOf(game, x, T, true);
      if (!m) continue;
      const inText = namesIt(m.tipo === "jugada" ? [m.texto, m.respuesta].filter(Boolean).join(" → ") : m.texto);
      const inMeaning = !!m.significado && namesIt(m.significado);
      if (inText || inMeaning) res.push(Object.assign({ escena: x.escena, inText, inMeaning }, m));
    }
    return res;
  };

  // The rolls of a scene that also go in that scene's note because they name an item of a list with
  // `diario_en_escena` (true, or an expression with `el`; e.g. the Basic pack's conflicts: their exchanges). It is the same as what
  // appears in its sheet's «In the journal», but only the rolls: the «> text» notes are already in the scene and the personal ones
  // do not go, nor those that only name it in the player's interpretation (that is seen on the sheet). Without those that already have a box added in that scene (e.g. the copy corrected on the sheet, which appears as
  // added) nor those that propose «Write it down in…?» for that item (they come in when written down). Each roll only once (with the
  // first item that names it). `fieldsOf(list, el)`: the item with its effective fields, for the expression (without
  // data, the item as is). Returns [{ lista, el, m }] (m as in `appearances`), from the oldest to the newest.
  P.journalInScene = function (game, content, number, fields) {
    const journal = game.datos.diario, byId = new Map(journal.map((x) => [x.id, x]));
    const seenSoFar = new Set(game.sceneAnnotations(number).map((x) => x.a.diario).filter(Boolean));
    const res = [];
    for (const [k, def] of Object.entries((content.estado && content.estado.listas) || {})) {
      const cond = def && def.diario_en_escena;
      if (!cond) continue;
      for (const el of game.list(k)) {
        if (cond !== true) { try { if (!E.evaluate(String(cond), { el: fields ? fields(k, el) : el })) continue; } catch (e) { continue; } }
        for (const m of P.appearances(game, content, k, el.id)) {
          if (m.escena !== number || m.tipo !== "jugada" || !m.inText || seenSoFar.has(m.id)) continue;
          const x = byId.get(m.id);
          // Nor those that moved the item with «Move…?»: they are already inside the progress note.
          if (x && (x.sugerencias || []).some((s) => s.lista === k && s.id === el.id && (s.tipo === "nota-en" || (s.tipo === "mover" && s.estado === "anotada")))) continue;
          seenSoFar.add(m.id);
          res.push({ lista: k, el, m });
        }
      }
    }
    const pos = new Map(journal.map((x, i) => [x.id, i]));
    return res.sort((a, b) => pos.get(a.m.id) - pos.get(b.m.id));
  };

  // What was added to the sheet of ANOTHER item (its «added to the sheet» boxes and the lines of its Log) that names
  // this one: { lista, el, a, registro? }. That text is not in the journal (it lives on the other sheet), so `appearances` does
  // not see it. E.g.: a note about Dorvan that comes from an event and says «@Ilvar» also goes in Ilvar's «In the journal».
  P.annotationsNaming = function (game, content, list, id) {
    const el = game.list(list).find((y) => y.id === id);
    if (!el) return [];
    const names = [el.nombre].concat(game.aliasesOf ? game.aliasesOf(list, el) : []).map((n) => String(n || "").replace(/_/g, " ").toLowerCase()).filter((n) => n.length >= 3);
    const namesIt = (text) => {
      const t = String(text || "").replace(/_/g, " ").toLowerCase();
      return names.some((n) => t.includes(n)) && P.namedIn(game, content, text).some((n) => n.lista === list && n.el.id === id);
    };
    const res = [];
    for (const [k, els] of Object.entries(game.datos.listas || {})) {
      for (const other of els || []) {
        if (k === list && other.id === id) continue;
        for (const a of other.anotaciones || []) if (namesIt(a.texto)) res.push({ lista: k, el: other, a });
        for (const a of other.registro || []) if (namesIt(a.texto)) res.push({ lista: k, el: other, a, registro: true });
      }
    }
    return res;
  };

  // Whether a text names this item with its symbol («@Ilvar», «#Valdura»), not only by name. That is how the sheet separates what
  // is «about» the item (the player marked it) from what barely names it (folded in «Named in»).
  P.marksIt = function (game, content, text, list, id) {
    if (!N.interpreter || !text) return false;
    return N.interpreter.mentions(String(text), content, game).some((m) => m.lista === list && m.exists && m.exists.id === id);
  };

  // ---------- Sheets ----------

  function fieldText(content, game, list, k, value, el, T) {
    const def = ((content.estado.listas[list] || {}).campos || {})[k];
    if (!def || value === undefined || value === null || value === "") return "";
    if (Array.isArray(def.valores)) {
      const v = def.valores.find((x) => x.id === String(value));
      return v ? v.texto : String(value);
    }
    const nameFor = (l, id) => { const x = game.list(l).find((y) => y.id === String(id)); return x ? x.nombre : ""; };
    if (def.tipo === "lista" && def.lista) return nameFor(def.lista, value);
    if (def.tipo === "barra" && N.bar) { const b = N.bar(content, list, el || { campos: { [k]: value } }, k); return T("hints.of", { value: b.valor, max: b.max }); }
    if (def.tipo === "varios" && Array.isArray(value)) {
      const names = [];
      for (const id of value) for (const l of def.listas || []) { const n = nameFor(l, id); if (n) { names.push(n); break; } }
      return names.join(", ");
    }
    return String(value);
  }

  // «relaciones» field ({ id → level }) as text and levels. With `panel_con` (e.g. the PCs), the relationship with them: with only
  // one, its level («Ally»); with several, «Ally with Ana, Neutral with Beto». Otherwise, what is not the default level
  // («Ally: Brakk · Enemy: Rhan»). Returns { texto, ids } (ids: the levels that appear) or null.
  function relationsOf(game, list, d, value, el, T) {
    const rel = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const def0 = String(d.defecto || "");
    const level = (id) => (rel[id] !== undefined && rel[id] !== null && rel[id] !== "" ? String(rel[id]) : def0);
    const text = (n) => { const x = (d.niveles || []).find((y) => y.id === n); return x ? x.texto : n; };
    if (d.panel_con) {
      const otherOnes = game.activeItems(d.panel_con).filter((x) => !(d.panel_con === list && x.id === el.id));
      if (otherOnes.length === 1) { const n = level(otherOnes[0].id); return { texto: text(n), ids: [n] }; }
      if (otherOnes.length > 1) return { texto: otherOnes.map((o) => T("hints.with", { text: text(level(o.id)), name: o.nombre })).join(", "), ids: otherOnes.map((o) => level(o.id)) };
    }
    const groups = new Map();
    for (const [id, n] of Object.entries(rel)) {
      if (String(n) === def0) continue;
      for (const l of d.listas || []) {
        const o = game.list(l).find((x) => x.id === id);
        if (o) { if (!groups.has(String(n))) groups.set(String(n), []); groups.get(String(n)).push(o.nombre); break; }
      }
    }
    if (!groups.size) return null;
    return { texto: Array.from(groups).map(([n, ns]) => text(n) + ": " + ns.join(", ")).join(" · "), ids: Array.from(groups.keys()) };
  }

  // Fields of an item with the pack's default values: { id → { id, texto, valor, valueId } } (a «relaciones»
  // field also brings `valueIds`: all its levels, for the conditions of the guides).
  function fieldsOf(content, game, list, el, T) {
    const def = content.estado.listas[list] || {};
    const res = {};
    for (const [k, d] of Object.entries(def.campos || {})) {
      if (d.tipo === "relaciones") {
        const r = relationsOf(game, list, d, (el.campos || {})[k], el, T);
        if (r) res[k] = { id: k, texto: d.texto || k, valor: r.texto, valueId: r.ids[0] || "", valueIds: r.ids };
        continue;
      }
      let v = (el.campos || {})[k];
      if ((v === undefined || v === "") && d.defecto !== undefined) v = d.defecto;
      const t = fieldText(content, game, list, k, v, el, T);
      if (t) res[k] = { id: k, texto: d.texto || k, valor: t, valueId: Array.isArray(v) ? v.join(",") : String(v) };
    }
    return res;
  }

  function sheetOf(game, content, list, el, allCx, T) {
    const CX = N.connections;
    const def = content.estado.listas[list] || {};
    const f = { lista: list, textList: def.texto || list, id: el.id, nombre: el.nombre, cerrado: !!el.cerrado,
      campos: fieldsOf(content, game, list, el, T), notas: N.Game.notesText(el),
      registro: (el.registro || []).slice(-MAX_LOG).map((r) => r.texto), logTotal: (el.registro || []).length, conexiones: [] };
    if (CX && allCx) {
      for (const v of CX.neighbors(allCx, { lista: list, id: el.id })) {
        const other = CX.item(game, v.con);
        if (!other) continue;
        const dl = content.estado.listas[v.con.lista] || {};
        f.conexiones.push({ lista: v.con.lista, textList: dl.texto || v.con.lista, id: other.id, nombre: other.nombre, cerrado: !!other.cerrado,
          tipo: v.conexion.tipo || v.conexion.de || "", fuerza: v.conexion.fuerza, nota: v.conexion.nota || "" });
      }
    }
    return f;
  }

  // ---------- Crossings ----------

  // Excerpt of the text around a position, with the finding between «».
  function excerpt(text, from, to) {
    const t = String(text);
    const a = Math.max(0, from - 45), b = Math.min(t.length, to + 45);
    return (a > 0 ? "…" : "") + t.slice(a, from).replace(/\s+/g, " ") + "«" + t.slice(from, to) + "»" + t.slice(to, b).replace(/\s+/g, " ") + (b < t.length ? "…" : "");
  }

  // Looks for each keyword in a text; returns [{ clave, found, excerpt }] (one per keyword, the first appearance).
  function findKeys(keys, text) {
    const fs = sheets(text);
    const res = [];
    for (const c of keys) {
      const f = fs.find((x) => P.similarOnes(c.n, x.n));
      if (f) res.push({ clave: c.texto, found: text.slice(f.desde, f.hasta), exact: f.n === c.n, excerpt: excerpt(text, f.desde, f.hasta) });
    }
    return res;
  }

  // Everything that can be checked: { orden, etiqueta, texto, ref? }. A lower `orden` = closer to what came up.
  function corpus(game, content, e, involved, messages, T) {
    const cp = [];
    const inInvolved = new Set(involved.map((f) => f.lista + ":" + f.id));
    for (const { lista: list, el } of activeItems(game, content)) {
      if (el.cerrado) continue;
      const def = content.estado.listas[list] || {};
      const o = inInvolved.has(list + ":" + el.id) ? 0 : 3;
      const ref = { lista: list, id: el.id, nombre: el.nombre };
      cp.push({ orden: o, etiqueta: T("hints.name_of", { name: el.nombre, text: (def.texto || list) }), texto: el.nombre, ref, isName: true });
      const itemNotes = N.Game.notesText(el);
      if (itemNotes) cp.push({ orden: o, etiqueta: T("hints.notes_of", { name: el.nombre }), texto: itemNotes, ref });
      for (const r of el.registro || []) cp.push({ orden: o, etiqueta: T("hints.log_of", { name: el.nombre }), texto: r.texto, ref });
    }
    for (const n of game.contextNotes()) {
      cp.push({ orden: 1, etiqueta: T("hints.context", { x: (n.titulo || T("hints.untitled")) }), texto: (n.titulo ? n.titulo + ". " : "") + game.noteText(n), nota: n.id });
    }
    for (const c of (N.connections ? N.connections.manualOnes(game) : [])) {
      if (!c.nota) continue;
      const a = N.connections.item(game, c.a), b = N.connections.item(game, c.b);
      if (a && b) cp.push({ orden: 2, etiqueta: T("hints.connection", { name: a.nombre, name2: b.nombre }), texto: c.nota });
    }
    for (const m of messages) cp.push({ orden: 4, etiqueta: m.tipo === "nota" ? T("hints.scene_note") : T("hints.scene_2"), texto: messageText(m, T), message: m.id });
    return cp;
  }

  // ---------- Guiding questions (the pack provides them) ----------

  function toList(x) { return x === undefined || x === null ? null : [].concat(x).map(String); }

  function meets(when, e, main, trace, words) {
    if (!when) return true;
    if (when.con_palabras && !words.keys.length) return false;
    const rolls = trace.tiradas || [];
    const tables = toList(when.tabla), results = toList(when.resultado);
    if (tables || results) {
      if (!rolls.some((t) => (!tables || tables.includes(t.tabla)) && (!results || results.includes(t.id)))) return false;
    }
    const intents = toList(when.intencion);
    if (intents && !intents.includes(N.interpreter.baseId(e.interp && e.interp.intencion))) return false;   // «pregunta@basico» counts as «pregunta»
    const lists = toList(when.lista);
    if (lists && !(main && lists.includes(main.lista))) return false;
    if (when.sin_involucrados && main) return false;
    for (const [k, vs] of Object.entries(when.campos || {})) {
      const c = main && main.campos[k];
      if (!c || !toList(vs).some((x) => (c.valueIds || [c.valueId]).includes(x))) return false;
    }
    return true;
  }

  // How many conditions a guide sets: the most specific ones go first.
  const specificity = (g) => Object.keys(g.cuando || {}).length + Object.keys((g.cuando || {}).campos || {}).length;

  function guideQuestions(content, e, main, words, trace) {
    const guides = ((content.interpretacion || {}).guias || []).filter((g) => meets(g.cuando, e, main, trace, words));
    guides.sort((a, b) => specificity(b) - specificity(a));
    const textFields = {};
    if (main) for (const [k, c] of Object.entries(main.campos)) textFields[k] = c.valor;
    const ps = words.keys.map((c) => c.texto);
    const firstOne = (trace.tiradas || [])[0];
    const ctx = {
      nombre: main ? main.nombre : "alguien", lista: main ? main.textList : "",
      campos: textFields,
      palabras: words.tiradas.map((t) => t.texto).join(" / "), p1: ps[0] || "", p2: ps[1] || "", resultado: firstOne ? firstOne.texto : "",
    };
    const res = [];
    for (const g of guides) {
      for (const q of g.preguntas || []) {
        let t;
        try { t = String(E.interpolate(q, ctx)).trim(); } catch (err) { t = ""; }
        if (t && !res.includes(t)) res.push(t);
      }
    }
    return res.slice(0, MAX_QUESTIONS);
  }

  // ---------- Hooks ----------

  // Crosses the most relevant things with the words of the roll using the pack's templates (`interpretacion.ganchos`).
  // It does not interpret: it builds concrete questions like «how does «Discover» come into the enmity between A and B?». Without randomness: each relevant
  // piece of data gives a hook, with the words and the templates in rotation (so they do not change on repainting).
  function meetsHook(when, c) {
    if (!when) return true;
    const rels = toList(when.relacion);
    if (rels && !rels.includes(c.rel.tipo)) return false;
    const types = toList(when.conexion_tipo);
    if (types && !(c.rel.tipo === "conexion" && types.map(U.normalizeText).includes(U.normalizeText(c.rel.withType)))) return false;
    const lists = toList(when.lista);
    if (lists && !lists.includes(c.lista)) return false;
    return true;
  }

  function buildHooks(content, relevant, main, units, max) {
    const guides = (content.interpretacion || {}).ganchos || [];
    if (!guides.length || !units.length || max < 1) return [];
    const res = [];
    let j = 0;
    for (const c of relevant) {
      if (c.tipo !== "elemento" || !c.rel || c.cerrado) continue;
      const g = guides.filter((x) => meetsHook(x.cuando, c)).sort((a, b) => specificity(b) - specificity(a))[0];
      if (!g || !Array.isArray(g.plantillas) || !g.plantillas.length) continue;
      const word = units[j % units.length];
      const type = U.normalizeText(c.rel.withType || "");
      const ctx = {
        nombre: main ? main.nombre : "alguien", otro: c.nombre, lista: c.textList, palabra: word, palabras: units.join(" / "),
        p1: units[0] || "", p2: units[1] || "", tipo: type === "otro" ? "" : type, fuerza: c.rel.fuerza || 0,
      };
      let text;
      try { text = String(E.interpolate(g.plantillas[j % g.plantillas.length], ctx)).trim(); } catch (err) { text = ""; }
      if (!text) continue;
      res.push({ texto: text, lista: c.lista, id: c.id, nombre: c.nombre, palabra: word });
      j++;
      if (res.length >= max) break;
    }
    return res;
  }

  // ---------- Building ----------

  const listName = (content, l) => (content.estado.listas[l] || {}).texto || l;
  const itemKey = (list, id) => list + ":" + id;

  // Gathers all the hints of a journal entry (a roll). `weightOptions`: the weights the player adjusted (see WEIGHTS).
  // `language`: the one of the texts that are added here («Scene 2», «3 of 6»…). Without it, the interface's.
  P.build = function (game, content, e, weightOptions, language) {
    const T = N.language.textsIn(language || N.language.current);
    const CX = N.connections;
    const W = weightsOf(weightOptions);
    const trace = traceOf(content, e);
    const lines = (e.lineas || []).filter((l) => l.tipo !== "aviso");
    const words = wordsFromResult(trace);

    // Who is involved: what the draw chose and what the text, the result or the player's interpretation names.
    const written = game.rollText(e);
    const allText = [written].concat((e.lineas || []).map(lineText), e.significado || "").join("\n");
    const allCx = CX ? CX.all(game, content) : [];
    const seenSoFar = new Set(), inv = [];
    const addTo = (list, el) => {
      const k = itemKey(list, el.id);
      if (seenSoFar.has(k)) return;
      seenSoFar.add(k);
      inv.push(sheetOf(game, content, list, el, allCx, T));
    };
    for (const x of trace.elegidos || []) { const el = game.list(x.lista).find((y) => (x.id ? y.id === x.id : y.nombre === x.nombre)); if (el) addTo(x.lista, el); }
    for (const n of P.namedIn(game, content, allText)) addTo(n.lista, n.el);
    const main = inv[0] || null;
    const alreadyInv = new Set(inv.map((f) => itemKey(f.lista, f.id)));

    // The scene, up to this point: what was named and when (the last message is the nearest).
    const messages = sceneMessages(game, e, T);
    const mentions = new Map();   // key → { lista, id, nombre, cerrado, ultimo (distance to the last message), times }
    messages.forEach((m, i) => {
      const distance = messages.length - 1 - i;
      for (const n of P.namedIn(game, content, messageText(m, T))) {
        const k = itemKey(n.lista, n.el.id);
        const x = mentions.get(k) || { lista: n.lista, id: n.el.id, nombre: n.el.nombre, cerrado: !!n.el.cerrado, ultimo: Infinity, times: 0, puntos: 0 };
        x.ultimo = Math.min(x.ultimo, distance);
        x.times++;
        x.puntos += W.escena * Math.pow(W.decaimiento, distance);
        mentions.set(k, x);
      }
    });
    const sceneNamed = Array.from(mentions.values()).filter((x) => !alreadyInv.has(itemKey(x.lista, x.id)))
      .map((x) => ({ lista: x.lista, id: x.id, nombre: x.nombre, textList: listName(content, x.lista), cerrado: x.cerrado }));

    // Crossings by word similarity.
    const crossings = [];
    if (words.keys.length && W.palabra > 0) {
      for (const c of corpus(game, content, e, inv, messages, T)) {
        const findings = findKeys(words.keys, c.texto);
        if (findings.length) crossings.push(Object.assign({}, c, { findings }));
      }
      crossings.sort((a, b) => b.findings.length - a.findings.length || a.orden - b.orden);
    }

    // Related open ones: connected with those involved, named in the scene or with a crossing (without repeating those involved).
    const rel = new Map();
    const addRel = (list, id, name, reason) => {
      const k = itemKey(list, id);
      if (alreadyInv.has(k)) return;
      const el = game.list(list).find((y) => y.id === id);
      if (!el || el.cerrado) return;
      if (!rel.has(k)) rel.set(k, { lista: list, textList: listName(content, list), id, nombre: name, reasons: [] });
      if (!rel.get(k).reasons.includes(reason)) rel.get(k).reasons.push(reason);
    };
    for (const f of inv) for (const c of f.conexiones) addRel(c.lista, c.id, c.nombre, T("hints.connected_to", { name: f.nombre }));
    for (const n of sceneNamed) addRel(n.lista, n.id, n.nombre, T("hints.named_in_the_scene"));
    for (const c of crossings) if (c.ref) addRel(c.ref.lista, c.ref.id, c.ref.nombre, T("hints.matches_the_words"));
    const related = Array.from(rel.values());
    const markedOnes = new Set(related.map((r) => itemKey(r.lista, r.id)));
    const otherOnes = [];
    for (const { lista: list, el } of activeItems(game, content)) {
      const k = itemKey(list, el.id);
      if (el.cerrado || alreadyInv.has(k) || markedOnes.has(k)) continue;
      let g = otherOnes.find((x) => x.lista === list);
      if (!g) otherOnes.push(g = { lista: list, textList: listName(content, list), names: [], ids: [] });
      g.names.push(el.nombre);
      g.ids.push(el.id);
    }

    // ---- What weighs more ----
    // Each item adds points for: being the main one involved or one more, being connected with them (by strength),
    // having been named in the scene (more if it was recently) and matching the words. The Context notes, for naming
    // those involved and matching the words. The weights are adjustable.
    const cand = new Map();
    const REL_PRIORITY = { principal: 4, involucrado: 3, conexion: 2, escena: 1 };
    const setRel = (c, rel) => {
      const a = c.rel, pa = a ? REL_PRIORITY[a.tipo] : 0, pb = REL_PRIORITY[rel.tipo];
      if (!a || pb > pa || (pb === pa && rel.tipo === "conexion" && rel.fuerza > a.fuerza)) c.rel = rel;
    };
    const give = (list, id, name, pts, reason, extra, rel) => {
      const k = itemKey(list, id);
      let c = cand.get(k);
      if (!c) cand.set(k, c = Object.assign({ tipo: "elemento", lista: list, id, nombre: name, textList: listName(content, list), score: 0, reasons: [], excerpt: "" }, extra || {}));
      c.score += pts;
      if (reason && !c.reasons.includes(reason)) c.reasons.push(reason);
      if (rel) setRel(c, rel);
      return c;
    };
    for (const f of inv) {
      const c = give(f.lista, f.id, f.nombre, f === main ? W.principal : W.involucrado, f === main ? T("hints.main_one_involved") : T("hints.another_one_involved_2"), { cerrado: f.cerrado }, { tipo: f === main ? "principal" : "involucrado" });
      c.campos = Object.values(f.campos).map((x) => x.texto + ": " + x.valor);
    }
    for (const f of inv) {
      for (const cx of f.conexiones) {
        if (cx.cerrado) continue;
        give(cx.lista, cx.id, cx.nombre, W.conexion * cx.fuerza, (cx.tipo ? T("hints.of_2", { type: cx.tipo }) + " " : T("hints.connected_to_2") + " ") + f.nombre + " (" + cx.fuerza + "/5)", null, { tipo: "conexion", con: f.nombre, withType: cx.tipo || "", fuerza: cx.fuerza });
      }
    }
    for (const m of mentions.values()) {
      if (m.cerrado) continue;
      const cap = Math.max(W.escena, W.escena * 1.6);
      const wasLeft = m.ultimo === 0 ? T("hints.named_in_the_previous_message") : T("hints.named_messages_ago", { x: (m.ultimo + 1) });
      give(m.lista, m.id, m.nombre, Math.min(m.puntos, cap), wasLeft + (m.times > 1 ? " " + T("hints.times_in_the_scene", { times: m.times }) : ""), null, { tipo: "escena", distance: m.ultimo });
    }
    for (const c of crossings) {
      if (!c.ref) continue;
      const x = give(c.ref.lista, c.ref.id, c.ref.nombre, Math.min(c.findings.length, 2) * W.palabra, T("hints.matches") + " " + c.findings.map((h) => T("language.quoted", { text: h.clave })).join(", "));
      if (!x.excerpt && !c.isName) x.excerpt = c.findings[0].excerpt;
    }
    const now = Array.from(cand.values());
    // An item without a matching excerpt shows the start of its notes or its last log line.
    for (const c of now) {
      if (c.excerpt) continue;
      const el = game.list(c.lista).find((y) => y.id === c.id);
      const base = el && (N.Game.notesText(el) || ((el.registro || []).slice(-1)[0] || {}).texto);
      if (base) c.excerpt = cropText(String(base).replace(/\s+/g, " ").trim(), 170);
    }

    // Context: the notes that name someone involved or something important, or that match the words. What is shown is
    // the excerpts (the sentences that name or match), not the whole note; of the others, only the title.
    const matter = new Set(Array.from(cand.values()).filter((c) => c.score >= W.conexion * 2).map((c) => itemKey(c.lista, c.id)));
    for (const k of alreadyInv) matter.add(k);
    const searchedFor = inv.map((f) => f.nombre).concat(Array.from(cand.values()).sort((a, b) => b.score - a.score).slice(0, W.cantidad).map((c) => c.nombre));
    const withCrossing = new Map(crossings.filter((c) => c.nota).map((c) => [c.nota, c]));
    const ctxRel = [], otherCtx = [];
    for (const n of game.contextNotes()) {
      // An empty note (e.g. that of a scene just started, which only has the title) adds nothing.
      if (!game.noteText(n)) continue;
      const complete = (n.titulo || "") + "\n" + game.noteText(n);
      const named = P.namedIn(game, content, complete).filter((x) => matter.has(itemKey(x.lista, x.el.id)));
      const hit = withCrossing.get(n.id);
      const namesInvolved = named.filter((x) => alreadyInv.has(itemKey(x.lista, x.el.id)));
      if (!named.length && !hit) { otherCtx.push({ id: n.id, titulo: n.titulo || T("hints.untitled") }); continue; }
      const pts = namesInvolved.length * W.nota + named.length * (W.nota / 2) + (hit ? hit.findings.length * W.palabra : 0);
      const reasons = [];
      if (namesInvolved.length) reasons.push(T("hints.names", { namesInvolved: namesInvolved.map((x) => x.el.nombre).join(", ") }));
      else if (named.length) reasons.push(T("hints.names_2", { named: named.map((x) => x.el.nombre).join(", ") }));
      if (hit) reasons.push(T("hints.matches") + " " + hit.findings.map((h) => T("language.quoted", { text: h.clave })).join(", "));
      const frag = excerptsOf(game.noteText(n), searchedFor.concat(words.keys.map((c) => c.texto)));
      ctxRel.push({ id: n.id, titulo: n.titulo || T("hints.untitled"), texto: game.noteText(n), excerpt: frag, motivo: reasons.join(" · "), score: pts });
    }
    ctxRel.sort((a, b) => b.score - a.score);
    for (const n of ctxRel) cand.set("nota:" + n.id, { tipo: "nota", id: n.id, nombre: n.titulo, textList: T("hints.context_2"), score: n.score, reasons: [n.motivo], excerpt: n.excerpt });

    const everyone = Array.from(cand.values()).filter((c) => c.score > 0).sort((a, b) => b.score - a.score);
    const relevant = everyone.slice(0, W.cantidad).map((c) => Object.assign({}, c, { score: Math.round(c.score) }));

    const questions = guideQuestions(content, e, main, words, trace);
    const units = (trace.tiradas || []).filter((t) => t.palabras).map((t) => t.texto);
    const hooks = buildHooks(content, relevant, main, units, W.ganchos);
    const inspiration = [];
    for (const t of ((content.interpretacion || {}).inspiracion || [])) {
      const i = content.interprete.atajos.findIndex((a) => a.texto === t);
      if (i >= 0) inspiration.push({ texto: t, atajo: i });
    }

    return {
      entrada: e.id,
      rolled: {
        player: written.trim(), etiqueta: String(e.interpretacion || "").trim(),
        tiradas: trace.tiradas || [], rebuilt: !!trace.rebuilt,
        lineas: lines.map((l) => ({ tipo: l.tipo, texto: lineText(l) })).filter((l) => l.texto),
        palabras: words.tiradas.map((t) => t.texto),
        tableNotes: Array.from(new Set((trace.tiradas || []).map((t) => t.nota).filter(Boolean))),
        significado: e.significado || "",
      },
      relevant: relevant, relevantTotal: everyone.length, ganchos: hooks,
      involucrados: inv, principal: main ? { lista: main.lista, id: main.id, nombre: main.nombre } : null,
      escena: { numero: e.escena, messages: messages, named: sceneNamed },
      crossings: crossings.slice(0, MAX_CROSSINGS), crossingsTotal: crossings.length, noWords: !words.keys.length,
      related, otros: otherOnes,
      contexto: { relatedOnes: ctxRel, others: otherCtx },
      preguntas: questions, inspiracion: inspiration,
    };
  };

  // ---------- Plain text (to copy; later on, input for the AI) ----------

  P.toText = function (d) {
    const L = [];
    const r = (n, c) => (n ? "" : c);
    L.push(T("hints.hints_for_interpreting"));
    L.push("");
    L.push(T("hints.what_came_up"));
    if (d.rolled.player) L.push(T("hints.player", { player: d.rolled.player }));
    if (d.rolled.etiqueta) L.push(T("hints.roll", { label: d.rolled.etiqueta }));
    for (const l of d.rolled.lineas) L.push((l.tipo === "mecanico" ? "· " + T("hints.dice") + " " : l.tipo === "ayuda" ? "· " + T("hints.note_2") + " " : "· ") + l.texto);
    for (const n of d.rolled.tableNotes) if (!d.rolled.lineas.some((l) => l.texto === n)) L.push("· " + T("hints.note_3", { n }));
    if (d.rolled.palabras.length) L.push(T("hints.words_to_interpret", { words: d.rolled.palabras.join(" / ") }));
    if (d.rolled.significado) L.push(T("hints.players_interpretation", { meaning: d.rolled.significado.replace(/\s+/g, " ") }));
    L.push("");
    L.push(T("hints.most_relevant_from_most_to_least") + r(d.relevant.length, T("hints.nothing_in_particular")));
    d.relevant.forEach((x, i) => {
      L.push((i + 1) + ". " + x.nombre + " (" + x.textList + ") — " + x.reasons.join("; "));
      if (x.excerpt) L.push("    " + x.excerpt.replace(/\s+/g, " "));
    });
    L.push("");
    if (d.ganchos.length) {
      L.push(T("hints.hooks_starting_points_not_answers"));
      for (const g of d.ganchos) L.push("· " + g.texto);
      L.push("");
    }
    L.push(T("hints.involved", { r: r(d.involucrados.length, T("hints.none")) }));
    for (const f of d.involucrados) {
      const cs = Object.values(f.campos).map((c) => c.texto + ": " + c.valor);
      L.push("· " + f.nombre + " (" + f.textList + (f.cerrado ? T("hints.crossed_out") : "") + ")" + (cs.length ? " — " + cs.join("; ") : ""));
      if (f.notas) L.push("    " + T("hints.notes", { notes: f.notas.replace(/\s+/g, " ") }));
      if (f.registro.length) L.push("    " + T("hints.log", { x: (f.logTotal > f.registro.length ? " " + T("hints.last_of", { nLog: f.registro.length, logTotal: f.logTotal }) : "") }) + " " + f.registro.map((x) => x.replace(/\s+/g, " ")).join(" | "));
      for (const c of f.conexiones) L.push("    " + T("hints.connection_intensity_5", { name: c.nombre, listText: c.textList, x: (c.cerrado ? T("hints.crossed_out") : ""), x2: (c.tipo ? " · " + c.tipo : ""), strength: c.fuerza }) + (c.nota ? " · " + c.nota : ""));
    }
    L.push("");
    L.push(T("hints.scene_messages_so_far", { x: (d.escena.numero || T("hints.no_scene")), nMessages: d.escena.messages.length }));
    for (const m of d.escena.messages) L.push("· " + messageText(m, T).replace(/\s+/g, " "));
    L.push("");
    if (d.related.length) {
      L.push(T("hints.related_loose_ends"));
      for (const x of d.related) L.push("· " + x.nombre + " (" + x.textList + ") — " + x.reasons.join(", "));
      L.push("");
    }
    L.push(T("hints.context_3"));
    for (const n of d.contexto.relatedOnes) L.push("· " + n.titulo + " (" + n.motivo + "): " + (n.excerpt || n.texto).replace(/\s+/g, " "));
    if (d.contexto.others.length) L.push(T("hints.other_notes_title_only") + " " + d.contexto.others.map((n) => n.titulo).join(", "));
    if (!d.contexto.relatedOnes.length && !d.contexto.others.length) L.push(T("hints.no_notes"));
    if (d.otros.length) {
      L.push("");
      L.push(T("hints.other_loose_ends"));
      for (const g of d.otros) L.push(g.textList + ": " + g.names.join(", "));
    }
    if (d.preguntas.length) {
      L.push("");
      L.push(T("hints.guiding_questions"));
      for (const q of d.preguntas) L.push("· " + q);
    }
    return L.join("\n");
  };

  N.hints = P;
})(Narrador);
