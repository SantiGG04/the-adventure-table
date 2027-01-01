// The query to the AI to interpret a roll: what is sent and what state the request is in.
// The request is made by `Narrador.interpretation.interpret` (js/interpretation.js). If that file is missing, nothing is queried
// and the app works all the same. The AI only proposes: the text reaches the game only if the player chooses it («Use», in journal-view.js).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const C = {};

  C.DEFAULTS = { activa: false, direccion: "http://localhost:1234", modelo: "google/gemma-4-12b" };

  // Maximum length, in characters. `contexto` and `hechos` are the total of each one; the rest, of each part.
  C.LIMITS = { contexto: 3000, hechos: 3000, resultado: 600, notas: 400, pregunta: 160, respuesta: 240, significado: 400, otros: 300 };

  // How many of the latest facts of the scene are read to look for names of the player's notes.
  const RECENT_FACTS = 4;

  C.hasAny = () => !!(N.interpretation && typeof N.interpretation.interpret === "function");

  // ---------- What is sent ----------
  // Its labels go in the game's language, like the rest of it: the functions that write them receive `T`, the texts of that
  // language. The outer `T`, the interface's, is only for what the player alone sees (the errors).

  // Without mention symbols («@General_Murk» → «General Murk»), the one that asks for a table («$Tone» → «Tone») or line breaks.
  const cleaned = (t) => String(t || "").replace(/(^|[^\p{L}\p{N}])[@#!%$](\p{L}[\p{L}\p{N}_'-]*)/gu, (m, before, name) => before + name.replace(/_/g, " ")).replace(/\s+/g, " ").trim();
  // What the player wrote to roll: a «$» at the start always asks for a table, whatever its name starts with («$20 rumors»).
  const askedText = (t) => cleaned(String(t || "").replace(/^\s*\$/, ""));
  const cropText = (t, n) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t);
  const short = (t, n) => cropText(cleaned(t), n);
  // Several parts as consecutive sentences, without repeating the period.
  const phrases = (parts) => parts.map((p) => (/[.!?…]$/.test(p) ? p : p + ".")).join(" ");

  // The rolls that leave something to interpret: not those of a table that is already an answer (`respuesta: true`).
  const interpretableOnes = (content, rolls) => rolls.filter((t) => !(content.tablas[t.tabla] || {}).respuesta);

  // What the roll is about (`tipo_interpretacion`). The type declared by an action (`tipo`, saved by the engine in each roll it
  // made) rules over that of the tables; if several actions declare one, the last. Without it, the one declared by the tables;
  // if they declare more than one, none. «oraculo» explains a yes or a no: it only goes if nothing else came up to interpret.
  function typeOf(content, rolls) {
    const YES_NO = "oraculo";
    const ofTable = (t) => (content.tablas[t.tabla] || {}).tipo_interpretacion;
    const interpretable = interpretableOnes(content, rolls);
    const declared = interpretable.map((t) => t.tipo).filter((x) => x && x !== YES_NO);
    if (declared.length) return declared[declared.length - 1];
    const types = new Set(rolls.filter((t) => !t.tipo).map(ofTable).filter((x) => x && x !== YES_NO));
    if (types.size) return types.size === 1 ? Array.from(types)[0] : "";
    return interpretable.length && interpretable.every((t) => (t.tipo || ofTable(t)) === YES_NO) ? YES_NO : "";
  }

  // The words that came up. If the roll gives no words (e.g. the oracle), the result that is read.
  function wordsOf(content, rolls, outcome) {
    const interpretable = interpretableOnes(content, rolls);
    let use = interpretable.filter((t) => t.palabras);
    if (!use.length) use = interpretable.filter((t) => !t.cruzada);
    const res = use.map((t) => cleaned(t.texto)).filter(Boolean);
    return res.length || !outcome ? res : [outcome];
  }

  // A roll that answers something and, besides, brings an event with a title of its own (that of the doubles, «Random event!»):
  // { answer, event, notes }, the lines that tell each thing and the explanation of the event. Otherwise, null: an event that is
  // the answer itself («Does anything happen?» with a yes) or that opens a scene (whatever came before belongs to the closing of
  // the previous one). Each table line of the journal is matched, in order, with its roll in the trace.
  function besidesAnEvent(e, rolls) {
    if (e.cierraEscena) return null;
    const answer = [], event = [];
    let next = 0, inEvent = false, answered = false, title = false, besides = false;
    for (const l of e.lineas || []) {
      if (l.tipo === "titulo") { title = true; inEvent = false; }
      else if (l.tipo === "narrado") (inEvent ? event : answer).push(cleaned(l.texto));
      else if (l.tabla) {
        const i = rolls.findIndex((t, n) => n >= next && t.tabla === l.tabla);
        if (i >= 0) next = i + 1;
        inEvent = i >= 0 && rolls[i].tipo === "suceso";
        if (!inEvent) answered = true;
        else if (title && answered && answer.some(Boolean)) besides = true;
        title = false;
      }
    }
    const notes = rolls.filter((t) => t.tipo === "suceso" && !t.palabras).map((t) => cleaned(t.nota));
    return besides ? { answer: answer.filter(Boolean).join(" "), event: event.filter(Boolean).join(" "), notes: Array.from(new Set(notes)).filter(Boolean) } : null;
  }

  // Was an event asked for, without writing anything (the «Random event» button)? The action itself has to be one: not a scene that
  // starts from an event, nor «Does anything happen?».
  function askedForEvent(content, e) {
    const it = !cleaned(e.texto) && e.interp, intent = it && N.interpreter.find(content, it.intencion);
    return (content.procedimientos[N.interpreter.procedure(intent, it && it.parametros)] || {}).tipo_interpretacion === "suceso";
  }

  // Does the result say anything more than the words? (e.g. who an event affects, or which of the twists each one belongs to).
  function saysMore(outcome, words) {
    let rest = outcome;
    for (const p of words) rest = rest.replace(p, " ");
    return /[\p{L}\p{N}]/u.test(rest);
  }

  function sheetText(f, T) {
    const parts = Object.values(f.campos).map((c) => cleaned(c.texto + ": " + c.valor));
    if (f.notas) parts.push(T("query.notes", { short: short(f.notas, C.LIMITS.notas) }));
    if (f.registro.length) parts.push(T("query.latest_log_entries") + " " + short(f.registro.join("; "), C.LIMITS.notas));
    const cx = f.conexiones.filter((c) => !c.cerrado);
    if (cx.length) parts.push(T("query.connections") + " " + cx.map((c) => c.nombre + (c.tipo ? " (" + c.tipo + ")" : "") + (c.nota ? ", " + short(c.nota, C.LIMITS.pregunta) : "")).join("; "));
    return phrases([f.nombre + " (" + f.textList + (f.cerrado ? T("query.crossed_out") : "") + ")"].concat(parts));
  }

  // The whole text of a Context note, with its lines. The one of a scene has no Text: it is its premise and its «> text» notes.
  function wholeText(game, n) {
    const ofScene = n.escena && game.sceneNote(n.escena) === n;
    const s = ofScene && game.datos.escenas.find((x) => x.numero === n.escena);
    const parts = [s ? s.expectativa : ""].concat(ofScene ? game.sceneNotes(n.escena).map((e) => e.texto) : [], game.noteText(n));
    return parts.join("\n").split("\n").map(cleaned).filter(Boolean).join("\n");
  }

  // The title of a Context note. The one the app gave to a scene's («Scene 2») is in the interface's language of that moment.
  function titleOf(n, T) {
    const title = cleaned(n.titulo), number = n.escena;
    return number && N.language.everyone("game.scene", { number }).includes(title) ? T("game.scene", { number }) : title;
  }

  // The Context notes that always go, even if they name nobody: those marked «Always present», in the order of the list.
  // If there are none, the first one the player wrote (by date: the list can be reordered), not counting the scene ones.
  // An empty note does not count. Returns [{ id, texto }].
  function generalNotes(game, T) {
    const noteList = game.contextNotes().map((n) => ({ n, texto: wholeText(game, n) })).filter((x) => x.texto);
    let van = noteList.filter((x) => x.n.siempre);
    if (!van.length) van = noteList.filter((x) => !x.n.escena).sort((a, b) => String(a.n.creada || "").localeCompare(String(b.n.creada || ""))).slice(0, 1);
    return van.map(({ n, texto: text }) => ({ id: n.id, texto: T("query.note", { x: (titleOf(n, T) ? " " + T("language.quoted", { text: titleOf(n, T) }) : ""), text }) }));
  }

  // A map hex that is only terrain: its name is the default one of that terrain («Prairie / plain») and it has no notes.
  // One with another feature (a river, a settlement), a name of its own or something noted down is not.
  function isPlainHex(def, el) {
    const map = (def || {}).mapa, fields = el.campos || {};
    if (!map || !fields[map.campo] || N.Game.notesText(el)) return false;
    const g = map.generador || {}, sea = g.mar || {};
    const terrainField = g.campo_terreno || (map.descubrir || {}).campo_terreno;
    const valueOf = (k, id) => (id && (((def.campos || {})[k] || {}).valores || []).find((v) => v.id === id)) || null;
    const terrain = fields[terrainField], main = fields[g.campo_principal];
    if (main && main !== sea.tipo && !valueOf(terrainField, main)) return false;
    const defaults = [valueOf(terrainField, terrain), valueOf(g.campo_principal, main), main && main === sea.tipo ? sea : null];
    return defaults.some((v) => v && U.normalizeText(v.texto) === U.normalizeText(el.nombre));
  }

  // The names of the rest that is still open, by list: without the hexes that are only terrain and without repeating a name,
  // nor one that already went above.
  function otherNames(game, content, d) {
    const res = [];
    for (const g of d.otros) {
      const byId = new Map(game.list(g.lista).map((el) => [el.id, el]));
      const seen = new Set(d.relevant.filter((x) => x.lista === g.lista).map((x) => U.normalizeText(x.nombre)));
      const names = [];
      for (const el of g.ids.map((id) => byId.get(id))) {
        const key = U.normalizeText(el.nombre);
        if (seen.has(key) || isPlainHex(content.estado.listas[g.lista], el)) continue;
        seen.add(key);
        names.push(el.nombre);
      }
      if (names.length) res.push(g.textList + ": " + names.join(", "));
    }
    return res;
  }

  // From the most important to the least: the general notes and the result, whole; what the Hints place
  // on top (with the full sheet of those involved) and, at the end, the names of the rest that is still open. If it does not fit, the end is cut.
  // `apart`: words of the roll that are not sent as such. If the result does not say them, they are listed below it.
  // `besides`: the event that came with an answer (see `besidesAnEvent`). What it is and its explanation go instead of the result.
  function contextOf(game, content, d, general, outcome, words, apart, besides, T) {
    const blocks = general.map((g) => g.texto), alreadyThere = new Set(general.map((g) => g.id));
    const excerpted = cropText(outcome, C.LIMITS.resultado), said = U.normalizeText(excerpted);
    if (besides) blocks.push(T("query.event", { text: phrases([excerpted].concat(besides.notes).filter(Boolean)) }));
    else if (saysMore(outcome, words)) blocks.push(T("query.full_result", { excerpted }));
    if (!apart.every((w) => said.includes(U.normalizeText(w)))) blocks.push(T("query.also_rolled", { words: apart.join(" / ") }));
    const inv = new Map(d.involucrados.map((f) => [f.lista + ":" + f.id, f]));
    for (const x of d.relevant) {
      if (x.tipo === "nota" && alreadyThere.has(x.id)) continue;
      const f = x.tipo === "elemento" && inv.get(x.lista + ":" + x.id);
      if (f) blocks.push(sheetText(f, T));
      else if (x.tipo === "nota") blocks.push(T("query.note_2", { name: titleOf(game.contextNotes().find((n) => n.id === x.id), T) || cleaned(x.nombre), excerpt: cleaned(x.excerpt) }));
      else blocks.push(phrases([x.nombre + " (" + x.textList + ")"].concat(cleaned(x.excerpt) || [])));
    }
    const others = otherNames(game, content, d);
    if (others.length) blocks.push(cropText(T("query.also_in_the_game") + " " + others.join("; "), C.LIMITS.otros));
    return cropText(blocks.join("\n"), C.LIMITS.contexto);
  }

  function factText(m) {
    const L = C.LIMITS;
    if (m.tipo !== "jugada") return short(m.texto, L.significado);
    return [cropText(askedText(m.texto), L.pregunta), short(m.respuesta, L.respuesta), short(m.significado, L.significado)].filter(Boolean).join(" → ");
  }

  // What makes two rolls of the journal the same question or roll; "" if there is no way to know. With a written question, its
  // text (as in the answers that are remembered: whatever the likelihood is) and who or what it is about, which may come only
  // from the tag («What does he want?»). Without it, what the tag says: the same intent with the same data. The buttons that
  // run a procedure without a tag («+1 Clock») have nothing to compare.
  // What moves the story on (another day of travel, another corridor) is never the same one: each time happened. They are the
  // intents that say so (`acumula`), those that cannot be rolled again and what is still drawn on a plan (rolling it again would
  // have taken it off).
  function rollKey(content, x) {
    const it = x.interp, params = (it && it.parametros) || {}, text = cleaned(x.texto);
    const intent = it && N.interpreter.find(content, it.intencion);
    if (x.mazmorra || (intent && (intent.acumula || intent.repetible === false))) return "";
    if (text) {
      const about = Object.entries((intent && intent.parametros) || {}).filter(([k, def]) => def.mencion && params[k]).map(([k]) => [k, U.normalizeText(params[k])]);
      // In the dice («"1d6+2») the signs count.
      const question = (!(intent && intent.literal) && U.questionKey(text)) || U.normalizeText(text);
      return JSON.stringify(["texto", question, about]);
    }
    if (it) return JSON.stringify(["etiqueta", it.intencion, Object.keys(params).sort().map((k) => [k, params[k]])]);
    const tables = ((x.rastro || {}).tiradas || []).map((t) => t.tabla);
    return tables.length && N.language.everyone("app.table_roll").includes(x.interpretacion) ? JSON.stringify(["tabla", tables]) : "";
  }

  // Without the rolls that were made again later in the scene («Roll again», or the same question asked again): their results
  // would contradict each other. The one being interpreted (`e`) counts as the last one. One with an interpretation stays: the
  // player accepted it.
  function withoutRepeated(game, content, messages, e) {
    const later = new Set([rollKey(content, e)]);
    return messages.slice().reverse().filter((m) => {
      if (m.tipo !== "jugada") return true;
      const key = rollKey(content, game.journalEntry(m.id)), repeated = !!key && later.has(key);
      later.add(key);
      return !repeated || !!m.significado;
    }).reverse();
  }

  // The entry left by «Generate» on the plan of a dungeon: it says how the dungeon was built, not something that happened in the
  // story. It is recognized by its label, which the app wrote in the interface's language of that moment.
  function isGeneration(x) {
    const label = String(x.interpretacion || "");
    return !!x.revelado && !x.texto && !x.interp && N.language.everyone("app.generate", { name: "\n" }).some((t) => {
      const [start, end] = t.split("\n");
      return label.startsWith(start) && label.endsWith(end);
    });
  }

  // The start of a scene without a premise: «Scene 1 (at random)» alone tells nothing.
  const isBareScene = (game, x) => x.tipo === "escena" && !cleaned(game.scenePremise(x));

  // What happened in the scene, in order. If it does not all fit, the start of the scene and the most recent part remain.
  // `last`: a fact that goes at the end, whole, whatever is left out.
  function factsOf(messages, last) {
    const texts = messages.map(factText);
    const startPos = messages.length && messages[0].tipo === "escena" ? texts.splice(0, 1) : [];
    let stays = C.LIMITS.hechos - startPos.join("").length - last.length;
    let from = texts.length;
    while (from > 0 && texts[from - 1].length <= stays) stays -= texts[--from].length;
    return startPos.concat(texts.slice(from), last).filter(Boolean);
  }

  // What `interpret` receives, from what the Hints gather: { tipo?, idioma, contexto, hechos, pregunta, palabras }.
  // `idioma` is the game's ("es" or "en"), not the interface's, and the labels go in that same language.
  // What the player has already written in this same roll is not sent: a new reading of what came up is requested.
  C.data = (game, content, e, weights) => C.request(game, content, e, weights).data;

  // The same, and where to look for names of the player's notes: { data, sources } (see `search` in js/notes.js). First, the question
  // and who it is about; then, the result; last, the scene: the latest fact, the premise (whole, however long ago it started) and the
  // facts before that one, from the most to the least recent.
  C.request = function (game, content, e, weights) {
    const roll = Object.assign({}, e);
    delete roll.significado;
    const T = N.language.textsIn(content.idioma);
    const d = N.hints.build(game, content, roll, weights, content.idioma);
    const lines = (type) => d.rolled.lineas.filter((l) => l.tipo === type).map((l) => cleaned(l.texto));
    const question = askedText(d.rolled.player || d.rolled.etiqueta);
    // An answer that brought an event: the answer is already a fact, and what is asked about is the event.
    const besides = besidesAnEvent(e, d.rolled.tiradas);
    const happened = d.escena.messages.filter((m) => { const x = game.journalEntry(m.id); return !isGeneration(x) && !isBareScene(game, x); });
    const outcome = besides ? besides.event : lines("narrado").join(" ") || lines("mecanico")[0] || "";
    const type = besides ? "suceso" : typeOf(content, d.rolled.tiradas);
    // Of a yes or a no, only the line that says it, if the roll told something else before (e.g. how long it takes to cross a hex).
    const answer = type === "oraculo" && lines("narrado").filter((l) => interpretableOnes(content, d.rolled.tiradas).some((t) => l.includes(cleaned(t.texto)))).pop();
    // If something happens, only the words of what happens: the rest (e.g. what the place is like) go in the context.
    const happens = type === "suceso" ? d.rolled.tiradas.filter((t) => t.tipo === type) : [];
    const apart = happens.length ? interpretableOnes(content, d.rolled.tiradas).filter((t) => t.palabras && t.tipo !== type).map((t) => cleaned(t.texto)) : [];
    const words = wordsOf(content, happens.length ? happens : d.rolled.tiradas, answer || outcome);
    const data = Object.assign(type ? { tipo: type } : {}, {
      idioma: content.idioma,
      contexto: contextOf(game, content, d, generalNotes(game, T), outcome, words, apart, besides, T),
      hechos: factsOf(withoutRepeated(game, content, happened, e), besides ? [question, besides.answer].filter(Boolean).join(" → ") : ""),
      pregunta: besides || askedForEvent(content, e) ? T("query.what_happens_now") : question,
      palabras: words,
    });
    const asked = e.interp && N.interpreter.find(content, e.interp.intencion);
    const about = Object.entries((asked && asked.parametros) || {}).filter(([, def]) => def.mencion).map(([k]) => e.interp.parametros && e.interp.parametros[k]);
    // What the question names with a mark («@Mara») or because it is on a sheet is a name, however it is written.
    const marked = Array.from(String(d.rolled.player || "").matchAll(/(?:^|[^\p{L}\p{N}])[@#!%](\p{L}[\p{L}\p{N}_'-]*)/gu), (m) => m[1].replace(/_/g, " "));
    const names = about.concat(marked, N.hints.namedIn(game, content, question).map((x) => x.el.nombre));
    const start = happened.length && happened[0].tipo === "escena" ? happened[0] : null;
    const premise = start ? game.scenePremise(game.journalEntry(start.id)) : "";
    const recent = data.hechos.slice(start ? 1 : 0).slice(-RECENT_FACTS).reverse();
    const from = (weight, texts, more) => Array.from(new Set(texts.filter(Boolean).map(cleaned))).map((text) => Object.assign({ text, weight }, more));
    return {
      data,
      sources: from(3, [question], { question: true }).concat(from(3, names, { question: true, isName: true }), from(2, lines("narrado").concat(words, d.involucrados.map((f) => f.nombre))),
        from(1, recent.slice(0, 1)), from(0.9, [premise]), ...recent.slice(1).map((t, i) => from(0.8 - i / 10, [t]))),
    };
  };

  // With what was found in the player's notes (see `find` in js/vault.js). It goes at the end of the context and on top of its limit:
  // it never takes the place of anything of the game.
  C.withNotes = (data, text) => (text ? Object.assign({}, data, { contexto: [data.contexto, text].filter(Boolean).join("\n") }) : data);

  // ---------- The request ----------

  // At most one per roll, and it goes on whatever is done meanwhile (another roll, another request, another game). While it waits
  // it lives only in memory; the proposal it brings stays in `store` (see js/proposals.js) until it is used or discarded. Neither
  // touches the game. `onChange(game, id)` tells that this roll has to be drawn again. `interpret` receives in its options
  // { direccion, modelo, abortSignal }: `abortSignal` is an AbortSignal for `fetch`, which cuts the request if the player cancels it.
  // What is sent can also be a function that prepares it (it waits for the player's notes): → { data, notice }. `notice` is shown with
  // the answer.
  C.create = function (store, onChange) {
    const requests = new Map();   // roll → { waiting, error, cut }: the one in progress, or the last one if it failed
    const notices = new Map();    // roll → what has to be said about its last request, as long as its proposal is there
    const keyOf = (game, id) => JSON.stringify([game, id]);
    // Whatever arrives late (an answer or an error) is ignored: its request is no longer the one of that roll.
    const stop = (key) => { const r = requests.get(key); requests.delete(key); if (r && r.waiting) r.cut.abort(); return !!r; };
    const stopThose = (which) => { for (const key of Array.from(requests.keys())) if (which(...JSON.parse(key))) stop(key); };
    store.onForget = (game, ids) => stopThose((g, id) => g === game && (!ids || ids.includes(id)));
    return {
      // What state the request of that roll is in, and its proposal.
      of(game, id) {
        const r = requests.get(keyOf(game, id)) || { waiting: false, error: "" };
        const notice = notices.get(keyOf(game, id));
        return Object.assign({ waiting: r.waiting, propuesta: store.of(game, id).propuesta, error: r.error }, notice ? { notice } : {});
      },
      async ask(game, id, data, options) {
        const key = keyOf(game, id), r = { waiting: true, error: "", cut: new AbortController() };
        stop(key);
        notices.delete(key);
        requests.set(key, r);
        onChange(game, id);
        let text = "", failure = "";
        try {
          if (typeof data === "function") {
            const ready = await data();
            if (requests.get(key) !== r) return;   // canceled while it was being prepared: nothing is sent
            data = ready.data;
            if (ready.notice) notices.set(key, ready.notice);
          }
          const res = await N.interpretation.interpret(data, { direccion: options.direccion, modelo: options.modelo, abortSignal: r.cut.signal });
          text = typeof res === "string" ? res.trim() : "";
          if (!text) failure = T("query.the_ai_returned_no_text_try_again");
        } catch (err) {
          failure = (err && err.message) || T("query.could_not_request_the_interpretation");
        }
        if (requests.get(key) !== r) return;
        r.waiting = false;
        r.error = failure;
        if (text) { requests.delete(key); store.save(game, id, "propuesta", text); }   // if «Another» fails, the previous one stays
        onChange(game, id);
      },
      // Stops waiting (or clears the error). If there was an earlier proposal, it is shown again.
      cancel(game, id) { if (stop(keyOf(game, id))) onChange(game, id); },
      cancelAll() { stopThose(() => true); },
      discard(game, id) { stop(keyOf(game, id)); notices.delete(keyOf(game, id)); store.save(game, id, "propuesta", ""); onChange(game, id); },
    };
  };

  N.query = C;
})(Narrador);
