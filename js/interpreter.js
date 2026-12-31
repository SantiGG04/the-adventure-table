// Pattern-based interpreter: turns free text into an intent with parameters.
// The rules (patterns, synonyms, shortcuts, suggestions) come from the packs; the result
// is shown as an editable tag so the player can correct it.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;

  // Intent that is always available: write in the journal without rolling anything.
  const NOTE = { id: "nota", texto: T("interprete.nota_sin_tirar"), procedimiento: null, patrones: [], repetible: false };

  // Characters that separate a shortcut from the rest of the text.
  const EDGE = "\\s¿?¡!.,;:()";

  function intents(c) {
    const list = c.interprete.intenciones.slice();
    if (!list.some((i) => i.id === NOTE.id)) list.push(NOTE);
    return list;
  }

  // Looks for `phrase` as a whole word inside `text` (both normalized).
  function containsWords(text, phrase) {
    if (!phrase) return false;
    const f = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^a-z0-9ñ])" + f + "([^a-z0-9ñ]|$)").test(text);
  }

  // From a list of candidates { id, phrases[] }, the one with the longest phrase present in the text.
  function bestMatch(text, candidates) {
    let best = null, len = 0;
    for (const c of candidates) {
      for (const f of c.phrases) {
        const n = U.normalizeText(f);
        if (n.length > len && containsWords(text, n)) { best = c.id; len = n.length; }
      }
    }
    return best;
  }

  // Patterns of an intent; with `temas: true` also the `temas` of every table.
  function patternsOf(it, c) {
    const list = (it.patrones || []).slice();
    if (it.temas) for (const t of Object.values(c.tablas)) list.push(...(t.temas || []));
    return list;
  }

  // The table whose `temas` matches the text (normalized). The topic that appears first in the
  // phrase wins (the first group in parentheses of the pattern, if it has one); on a tie, the longest.
  // So "¿Cómo es el animal del bosque?" → animal, and "¿Cómo es la casa noble?" → casa noble (not casa).
  function tableByTopics(norm, c) {
    return tablesByTopics(norm, c)[0] || null;
  }

  // All the tables whose `temas` matches, from the best fit to the worst (same criterion as tableByTopics).
  function tablesByTopics(norm, c) {
    const res = [];
    // If two tables tie, the one from the pack with the highest priority wins (the last in the list, as in everything else):
    // so the table of one's own pack beats that of another one further down.
    const order = (c.paquetes || []).map((p) => p.id);
    for (const t of Object.values(c.tablas)) {
      let startPos = Infinity, len = 0;
      for (const p of t.temas || []) {
        let re;
        try { re = new RegExp(p, "d"); } catch (e) { continue; }
        const m = re.exec(norm);
        if (!m) continue;
        const [a, b] = m.indices[1] || m.indices[0];
        if (a < startPos || (a === startPos && b - a > len)) { startPos = a; len = b - a; }
      }
      if (startPos !== Infinity) res.push({ id: t.id, inicio: startPos, largo: len, priority: order.indexOf(t.paquete) });
    }
    res.sort((x, y) => x.inicio - y.inicio || y.largo - x.largo || y.priority - x.priority); // stable: the other ties stay as they were
    return res.map((x) => x.id);
  }

  function findAxis(c, ref) {
    const [tableId, axisId] = String(ref || "").split(".");
    const table = c.tablas[tableId];
    return table && table.ejes ? table.ejes.find((e) => e.id === axisId) || null : null;
  }

  // Finds @NPC, #place, etc. Prefers names that already exist (they can have spaces).
  function findMentions(text, c, game) {
    const marks = {};
    for (const [k, def] of Object.entries(c.estado.listas)) if (def.mencion) marks[def.mencion] = k;
    const res = [];
    for (let i = 0; i < text.length; i++) {
      const list = marks[text[i]];
      if (!list) continue;
      if (i > 0 && /[\p{L}\p{N}]/u.test(text[i - 1])) continue; // e.g. an email
      const rest = text.slice(i + 1);
      let name = null, exists = null;
      for (const el of game.list(list)) {
        // The name, or an alias (e.g. the code of a hex: #1307).
        for (const n of [el.nombre].concat(game.aliasesOf ? game.aliasesOf(list, el) : [])) {
          if (n.length > (name ? name.length : 0) && U.normalizeText(rest.slice(0, n.length)) === U.normalizeText(n) && !/[\p{L}\p{N}]/u.test(rest[n.length] || "")) {
            name = rest.slice(0, n.length);
            exists = el;
          }
        }
      }
      if (!name) {
        const m = /^[\p{L}\p{N}_'-]+/u.exec(rest);
        if (!m) continue;
        name = m[0];
        exists = game.find(list, name.replace(/_/g, " "));
      }
      res.push({ marca: text[i], lista: list, nombre: exists ? exists.nombre : name.replace(/_/g, " "), exists: exists || null, desde: i, hasta: i + 1 + name.length });
      i += name.length;
    }
    return res;
  }

  // Text without markers or opening punctuation (`base`), normalized (`norm`, same length)
  // and with each mention replaced by its mark (`plantilla`, to compare similar phrases).
  function baseText(text, c, game) {
    const mentions = findMentions(text, c, game);
    let base = "", template = "", lastOne = 0;
    for (const m of mentions) {
      base += text.slice(lastOne, m.desde) + m.nombre;
      template += text.slice(lastOne, m.desde) + m.marca;
      lastOne = m.hasta;
    }
    base += text.slice(lastOne);
    template += text.slice(lastOne);
    base = base.replace(/[¿¡]/g, "").replace(/\s+/g, " ").trim();
    return { base, norm: U.normalizeText(base), plantilla: template, menciones: mentions };
  }

  // What the pack's suggestion patterns recognize: [{ lista, nombre }] (with the player's capitalization).
  function suggestionCaptures(base, norm, c) {
    const res = [];
    for (const s of c.interprete.sugerencias) {
      if (!c.estado.listas[s.lista]) continue;
      let re;
      try { re = new RegExp(s.patron, "gdu"); } catch (e) { continue; }
      let m;
      while ((m = re.exec(norm))) {
        if (m[0] === "") { re.lastIndex++; continue; }
        const [a, b] = m.indices[1] || m.indices[0];
        res.push({ lista: s.lista, nombre: base.slice(a, b) });
      }
    }
    return res;
  }

  function listOfMark(mark, c) {
    return Object.keys(c.estado.listas).find((k) => c.estado.listas[k].mencion === mark) || null;
  }

  // The last name mentioned from the list of that mark (e.g. the last NPC talked to).
  // It is used when nothing was named. With `aqui`, first where you are on the map (the 📍); otherwise, the last
  // one mentioned. With `subir` and `hasta` (e.g. "dentro" and "tamano"), it goes up from an inn to the town it is in.
  function lastMentioned(mark, c, game, def) {
    const list = listOfMark(mark, c);
    if (!list) return null;
    const d = def || {};
    let el = d.aqui && game.location ? game.location(list) : null;
    const name = el ? null : game.datos.ultimos ? game.datos.ultimos[list] || null : null;
    if (!el && name) el = game.find(list, name);
    if (el && d.subir && d.hasta) el = game.raise(list, el, d.subir, d.hasta);
    // With `filter` ({ campo, valores }, e.g. only the trackers of subtype «conflicto»): if the last one mentioned does not
    // meet it, the newest one not crossed out that does is used (or nothing).
    if (d.filtro && d.filtro.campo) {
      const ldef = (c.estado.listas || {})[list];
      const meets = (x) => (d.filtro.valores || []).map(String).includes(N.paquetes.fieldValue(ldef, x.campos, d.filtro.campo));
      if (!el || !meets(el)) el = game.activeItems(list).filter(meets).pop() || null;
      return el ? game.uniqueName(list, el) : null;
    }
    return el ? game.uniqueName(list, el) : name;
  }

  // Someone named without a mark ("hablo con Brakk", "hablo con el herrero"): a name from the list
  // that appears in the text (the longest) or, otherwise, what a suggestion pattern of that list captures.
  function unmarkedName(mark, base, norm, c, game) {
    const list = listOfMark(mark, c);
    if (!list) return null;
    const names = game.list(list).map((e) => e.nombre).sort((a, b) => b.length - a.length);
    const known = names.find((n) => containsWords(norm, U.normalizeText(n)));
    if (known) return known;
    const captured = suggestionCaptures(base, norm, c).find((x) => x.lista === list);
    return captured ? captured.nombre : null;
  }

  const I = {};

  I.intents = intents;

  // Finds an intent by id. With `pack` (that of the button asking for it), if two packs have one with that id, it uses
  // the pack's own or, if it has none, that of the packs it requires (the one with the highest priority); otherwise, the winning one.
  // So the Basic pack's «Yes or no question» button uses the Basic one even if another pack, higher up, has another.
  // An id «x@pack» (a saved roll) whose pack is no longer active goes back to the winning intent `x`.
  I.find = function (c, id, pack) {
    if (!id) return null;
    const all = intents(c);
    const base = (i) => i.base || i.id;
    if (pack) {
      const ownOne = all.find((i) => base(i) === id && i.paquete === pack);
      if (ownOne) return ownOne;
      const pk = (c.paquetes || []).find((p) => p.id === pack);
      const req = (pk && pk.requiere) || [];
      const order = (i) => (c.paquetes || []).findIndex((p) => p.id === i.paquete);
      const fromRequired = all.filter((i) => base(i) === id && req.includes(i.paquete)).sort((a, b) => order(b) - order(a));
      if (fromRequired.length) return fromRequired[0];
    }
    const exact = all.find((i) => i.id === id);
    if (exact) return exact;
    const k = String(id).indexOf("@");
    return k > 0 ? all.find((i) => i.id === id.slice(0, k)) || null : null;
  };
  // The id without the «@pack» of a shadow intent (to compare with what the packs say).
  I.baseId = (id) => { const s = String(id || ""), k = s.indexOf("@"); return k > 0 ? s.slice(0, k) : s; };
  I.mentions = findMentions;

  // Items named with their symbol (e.g. «!El pasado de Ilvar») that have a bar that can be moved with a note:
  // a «barra» field with `al_mover` whose procedure exists and declares `nota_como`. Without the crossed-out ones, without repeats.
  // Returns [{ lista, id, nombre }]: the app offers to move those bars using the note as the text of the progress.
  I.movableTrackers = function (text, c, game) {
    const res = [];
    for (const m of findMentions(String(text || ""), c, game)) {
      const el = m.exists, def = c.estado.listas[m.lista];
      if (!el || el.cerrado || !def || res.some((x) => x.lista === m.lista && x.id === el.id)) continue;
      const movable = Object.values(def.campos || {}).some((cd) => cd && cd.tipo === "barra" && cd.al_mover && cd.al_mover.nota_como && c.procedimientos[cd.al_mover.procedimiento]);
      if (movable) res.push({ lista: m.lista, id: el.id, nombre: el.nombre });
    }
    return res;
  };
  I.tableByTopics = tableByTopics;

  // To suggest options from an already interpreted phrase: the key it is learned with
  // and the tables whose topics match (from the nearest to the least).
  I.key = function (text, c, game) {
    return U.questionKey(baseText(text, c, game).plantilla);
  };
  I.tablesByTopics = function (text, c, game) {
    return tablesByTopics(baseText(text, c, game).norm, c);
  };

  // The tables nearest to the phrase, from the most to the least (only those with something in common), to suggest them
  // when there is no equal corrected phrase. It decides nothing: the player chooses. What counts, from more to less:
  //  · that the `temas` of the table match (the best fit, 10; the others, 5);
  //  · each of its `pistas` (words that start the same as one in the phrase), 3;
  //  · each word of the phrase that starts like one in the name, synonyms or group of the table, 1.
  const LOOSE = {
    es: new Set("como cual cuales donde cuando cuanto cuantos cuantas quien quienes porque para esta este esto esos esas puedo puede podria hace hago hacen tiene tienen hay tipo clase algo algun alguna".split(" ")),
    en: new Set("what which where when whose does this that these those there here have has with from into about like kind sort type some something anything could would should will your their they them".split(" ")),
  };
  I.nearTables = function (text, c, game) {
    const norm = baseText(text, c, game).norm;
    const topics = tablesByTopics(norm, c);
    const looseOnes = LOOSE[c.idioma] || LOOSE.es;
    const words = norm.split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 4 && !looseOnes.has(w));
    const starts = (phrase) => new RegExp("(^|[^a-z0-9ñ])" + phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(norm);
    const res = [];
    for (const t of Object.values(c.tablas)) {
      let points = 0;
      const i = topics.indexOf(t.id);
      if (i >= 0) points += i === 0 ? 10 : 5;
      for (const p of t.pistas || []) if (starts(U.normalizeText(p))) points += 3;
      const theirs = U.normalizeText([t.nombre, t.grupo || ""].concat(t.sinonimos || []).join(" ")).split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 4);
      for (const w of words) if (theirs.some((s) => s.startsWith(w.slice(0, 5)) && w.startsWith(s.slice(0, 5)))) points += 1;
      if (points > 0) res.push({ id: t.id, puntos: points });
    }
    res.sort((a, b) => b.puntos - a.puntos); // stable: with equal score, the order of the pack
    return res.map((x) => x.id);
  };

  // Shortcuts of the axes (e.g. "++" = Very likely). Returns { shortcut: { eje, valor, texto, others } }.
  // If the same shortcut is in several axes (e.g. the probability of two oracles), the first one
  // gives the text and the rest go in `others` ([{ eje, valor }]): when written, it applies to all of them.
  I.availableShortcuts = function (c) {
    const res = {};
    const axes = new Set();
    for (const it of c.interprete.intenciones) for (const def of Object.values(it.parametros || {})) if (def.eje) axes.add(def.eje);
    if (c.interprete.fichas) axes.add(c.interprete.fichas);
    for (const ref of axes) {
      const axis = findAxis(c, ref);
      for (const v of axis ? axis.valores : []) {
        for (const a of [].concat(v.atajo || [])) {
          if (!a) continue;
          if (!res[a]) res[a] = { eje: ref, valor: v.id, texto: v.texto, otros: [] };
          else if (res[a].eje !== ref && !res[a].otros.some((o) => o.eje === ref)) res[a].otros.push({ eje: ref, valor: v.id });
        }
      }
    }
    return res;
  };

  // Removes the shortcuts written as a separate word. Returns { texto, ejes: { "tabla.eje": value } }.
  I.extractShortcuts = function (text, c) {
    const shortcuts = I.availableShortcuts(c);
    const list = Object.keys(shortcuts).sort((a, b) => b.length - a.length);
    const axes = {};
    if (!list.length) return { texto: text, ejes: axes };
    const alt = list.map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const re = new RegExp("(^|[" + EDGE + "])(" + alt + ")(?=$|[" + EDGE + "])", "gu");
    const cleaned = text.replace(re, (everything, before, a) => {
      const at = shortcuts[a];
      for (const x of [at].concat(at.otros || [])) if (!(x.eje in axes)) axes[x.eje] = x.valor; // if there are two on the same axis, the first one wins
      return before;
    });
    return { texto: cleaned.replace(/\s+([?.,;:]|!(?![\p{L}\p{N}_]))/gu, "$1").replace(/\s+/g, " ").trim(), ejes: axes };
  };

  // If the message starts with the note mark, returns the rest; otherwise, null.
  // If the mark is that of a mention (# or @), it has to be followed by a space:
  // so "# El guardia miente" is a note and "#taberna" is still a place.
  I.noteMark = function (text, mark) {
    if (!mark) return null;
    const t = String(text).trimStart();
    if (!t.startsWith(mark)) return null;
    const rest = t.slice(mark.length);
    if (/^\s/.test(rest)) return rest.trim() || null;
    return /^[#@!%]/.test(mark) ? null : (rest.trim() || null);
  };

  // Separates an earlier statement from the question: "Ok, estoy en un coliseo, ¿soy un peleador?"
  // → { contexto: "Ok, estoy en un coliseo", pregunta: "¿soy un peleador?" }.
  // Without «¿», the question is the last sentence. In English, also what follows a comma if it starts like a question
  // ("I'm at the harbor, are there any guards?"). `language`: the game's.
  const QUESTION_OPENERS = { en: "(?:am|is|are|was|were|do|does|did|can|could|will|would|should|has|have|had|(?:is|are|do|does|did|ca|wo)n['’]t|who|what|where|when|why|how|which|whose)\\b" };
  const NOT_CUT = { en: "(?:if|while|once|after|before|since|because)\\b" };   // «If I climb, will they see me?» is a single thing
  I.separate = function (text, language) {
    const t = String(text).trim();
    let cut = t.indexOf("¿");
    if (cut < 0) {
      const q = t.indexOf("?");
      if (q < 0) return { contexto: "", pregunta: t };
      const before = t.slice(0, q);
      const end = Math.max(before.lastIndexOf(". "), before.lastIndexOf("! "));
      cut = end < 0 ? -1 : end + 2;
      const opens = QUESTION_OPENERS[language], sentence = t.slice(Math.max(cut, 0), q);
      const m = opens && !new RegExp("^(?:" + opens + "|" + NOT_CUT[language] + ")", "i").test(sentence) && new RegExp(", (?:(?:and|but|so|then) )?(?=" + opens + ")", "i").exec(sentence);
      if (m) cut = Math.max(cut, 0) + m.index + m[0].length;
    }
    if (cut <= 0) return { contexto: "", pregunta: t };
    const context = t.slice(0, cut).replace(/[\s,;:.\-–—]+$/u, "").trim();
    if (!/[\p{L}\p{N}]/u.test(context)) return { contexto: "", pregunta: t };
    return { contexto: context, pregunta: t.slice(cut).trim() };
  };

  // Returns { texto, base, clave, intencion, parametros, menciones, ejes, aprendido, propuesta }.
  // options: { aprendizaje: object with find(key, c) }.
  I.interpret = function (originalText, c, game, options) {
    const op = options || {};
    const all = intents(c);
    // A `literal` intent (e.g. the dice rolls with `"1d10+3`) is recognized by its pattern on the text as is:
    // the axis shortcuts are not removed from it (a `+` or a `-` are part of what was written) and no other intent competes.
    const literalText = U.normalizeText(String(originalText).trim());
    const literal = all.find((it) => it.literal && !it.shadow && patternsOf(it, c).some((p) => { try { return new RegExp(p).test(literalText); } catch (e) { return false; } }));
    const shortcuts = literal ? { texto: String(originalText).trim(), ejes: {} } : I.extractShortcuts(originalText, c);
    const { base, norm, plantilla: template, menciones: mentions } = baseText(shortcuts.texto, c, game);
    const key = U.questionKey(template);

    // Choose the intent by score.
    let chosen = literal || null, best = 0;
    for (const it of literal ? [] : all) {
      if (it.shadow) continue;   // what is written goes to the winning intent; those of other packs are only for their buttons
      let points = 0;
      for (const p of patternsOf(it, c)) {
        let re;
        try { re = new RegExp(p); } catch (e) { continue; }
        if (re.test(norm)) points += Number(it.peso) || 1;
      }
      if (points > best) { best = points; chosen = it; }
    }
    if (!chosen) chosen = all.find((i) => i.id === c.interprete.por_defecto) || NOTE;

    // An earlier correction by the player with a similar phrase overrides the patterns (not a literal intent).
    const learned = !literal && op.aprendizaje ? op.aprendizaje.find(key, c) : null;
    if (learned) chosen = all.find((i) => i.id === learned.intencion) || chosen;

    const axes = {};
    Object.assign(axes, shortcuts.ejes);
    // If the phrase is not like any corrected one but names something already corrected ("el cofre"), that guides
    // the table only when the patterns do not decide it.
    const byWords = !learned && op.aprendizaje && op.aprendizaje.searchByWords ? op.aprendizaje.searchByWords(key, c, chosen.id) : null;
    const params = I.params(chosen, base, norm, undefined, mentions, c, { ejes: axes, fixedOnes: learned ? learned.parametros : null, palabras: byWords ? byWords.parametros : null, partida: game });
    const usedWords = !!byWords && Object.entries(byWords.parametros).some(([k, v]) => params[k] === v);
    const res = { texto: originalText, base, clave: key, intencion: chosen.id, parametros: params, menciones: mentions, ejes: axes, aprendido: !!learned || usedWords };
    res.propuesta = I.learnableSummary(res, c);
    return res;
  };

  // Computes the parameters of an intent (also used when it is corrected by hand).
  // extra: { ejes: { "tabla.eje": value } chosen with a shortcut, fixedOnes: { parameter: value } learned,
  //          partida: for the `sin_marca` mentions }.
  I.params = function (intent, base, norm, pattern, mentions, c, extra) {
    if (norm === undefined) norm = U.normalizeText(base);
    if (pattern === undefined) {
      pattern = null;
      for (const p of intent.patrones || []) {
        let re;
        try { re = new RegExp(p); } catch (e) { continue; }
        if (re.test(norm)) { pattern = re; break; }
      }
    }
    const ex = extra || {};
    const res = {};
    for (const [k, def] of Object.entries(intent.parametros || {})) {
      if (def.eje) {
        const axis = findAxis(c, def.eje);
        const chosenOne = ex.ejes && ex.ejes[def.eje];
        if (chosenOne && axis && axis.valores.some((v) => v.id === chosenOne)) { res[k] = chosenOne; continue; }
        // If a value declares synonyms, only those count (the bare name can give false positives).
        const candidates = axis ? axis.valores.map((v) => ({ id: v.id, phrases: v.sinonimos || [v.texto] })) : [];
        res[k] = bestMatch(norm, candidates) || def.defecto || null;
      } else if (def.resto) {
        let r = base;
        if (pattern) {
          const m = pattern.exec(norm);
          if (m && m.index === 0) r = base.slice(m[0].length);
        }
        res[k] = r.replace(/^[\s:,.-]+/, "").trim();
      } else if (def.mencion) {
        const m = mentions.find((x) => x.marca === def.mencion);
        const withoutMark = !m && def.sin_marca && ex.partida ? unmarkedName(def.mencion, base, norm, c, ex.partida) : null;
        const lastOne = !m && !withoutMark && def.ultimo && ex.partida ? lastMentioned(def.mencion, c, ex.partida, def) : null;
        res[k] = m ? m.nombre : withoutMark || lastOne || def.defecto || null;
      } else if (def.catalogo) {
        const fixedValue = ex.fixedOnes && ex.fixedOnes[k];
        if (fixedValue && (c.tablas[fixedValue] || c.procedimientos[fixedValue])) { res[k] = fixedValue; continue; }
        const byWord = ex.palabras && ex.palabras[k] && (c.tablas[ex.palabras[k]] || c.procedimientos[ex.palabras[k]]) ? ex.palabras[k] : null;
        if (def.temas) { res[k] = tableByTopics(norm, c) || byWord || def.defecto || null; continue; }
        const candidates = [];
        for (const t of Object.values(c.tablas)) candidates.push({ id: t.id, phrases: [t.nombre].concat(t.sinonimos || []) });
        for (const p of Object.values(c.procedimientos)) if (p.sinonimos) candidates.push({ id: p.id, phrases: (p.nombre ? [p.nombre] : []).concat(p.sinonimos) });
        res[k] = bestMatch(norm, candidates) || byWord || def.defecto || null;
      } else if (def.defecto !== undefined) {
        res[k] = def.defecto;
      }
    }
    return res;
  };

  // What is learned from a correction: the intent and the catalog parameters (which table).
  // Not the probability, because it depends on the situation.
  I.learnableSummary = function (interp, c) {
    const it = intents(c).find((i) => i.id === interp.intencion);
    const params = {};
    for (const [k, def] of Object.entries((it && it.parametros) || {})) {
      if (def.catalogo && interp.parametros[k]) params[k] = interp.parametros[k];
    }
    return { intencion: interp.intencion, parametros: params };
  };

  // The procedure to run for an intent with its parameters (it can be "{catalogo}").
  I.procedure = function (intent, params) {
    if (!intent || !intent.procedimiento) return null;
    return N.expressions.interpolate(intent.procedimiento, Object.assign(Object.create(null), params));
  };

  // What is worth writing down in the lists: unknown mentions (@Brakk, #coliseo) and whatever the
  // pack's suggestion patterns recognize ("estoy en un coliseo" → Places: coliseo).
  // Returns [{ lista, nombre }].
  I.suggestions = function (text, c, game) {
    const { base, norm, menciones: mentions } = baseText(I.extractShortcuts(text, c).texto, c, game);
    const res = [];
    const add = (list, name) => {
      name = String(name || "").trim();
      if (!name || game.find(list, name)) return;
      if (res.some((s) => s.lista === list && U.normalizeText(s.nombre) === U.normalizeText(name))) return;
      res.push({ lista: list, nombre: name });
    };
    for (const m of mentions) if (!m.exists) add(m.lista, m.nombre);
    for (const s of suggestionCaptures(base, norm, c)) {
      if (!mentions.some((x) => U.normalizeText(x.nombre) === U.normalizeText(s.nombre))) {
        const before = res.length;
        add(s.lista, s.nombre);
        if (res.length > before) res[res.length - 1].deFrase = true; // it comes from a pattern of the phrase, not from an explicit mention
      }
    }
    return res;
  };

  // Names that already exist in the lists with a mark (NPCs, places, threads, PCs…) and appear in the text WITHOUT their mark:
  // returns the text with the mark placed in front and what was marked: { texto, marcas: [{ marca, lista, nombre }] }, or null if there is nothing.
  // It decides nothing: it only proposes. It skips names shorter than 3 letters and those in more than one list (ambiguous).
  I.suggestMarks = function (text, c, game) {
    text = String(text || "");
    const isLetter = (ch) => /[\p{L}\p{N}]/u.test(ch || "");
    const norm = Array.from(text).map((ch) => (ch.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase() || ch)[0]).join("");
    if (norm.length !== text.length) return null; // letters outside the basic plane: it does not risk misaligning
    const busy = findMentions(text, c, game).map((m) => [m.desde, m.hasta]);
    const candidates = [];
    for (const [list, def] of Object.entries(c.estado.listas)) {
      if (!def.mencion) continue;
      for (const el of game.list(list)) {
        const n = U.normalizeText(el.nombre);
        if (n.length >= 3 && n.length === String(el.nombre).length) candidates.push({ lista: list, marca: def.mencion, nombre: el.nombre, n });
      }
    }
    const listsOf = new Map();
    for (const x of candidates) listsOf.set(x.n, new Set(listsOf.get(x.n) || []).add(x.lista));
    candidates.sort((a, b) => b.n.length - a.n.length);
    const placedOnes = [];
    for (const x of candidates) {
      if (listsOf.get(x.n).size > 1) continue;
      let from = norm.indexOf(x.n);
      while (from >= 0) {
        const to = from + x.n.length;
        if (!isLetter(text[from - 1]) && !isLetter(text[to]) && !/[@#!%]/.test(text[from - 1] || "") &&
            !busy.some(([a, b]) => from < b && to > a)) {
          busy.push([from, to]);
          placedOnes.push({ desde: from, marca: x.marca, lista: x.lista, nombre: x.nombre });
        }
        from = norm.indexOf(x.n, from + 1);
      }
    }
    if (!placedOnes.length) return null;
    placedOnes.sort((a, b) => b.desde - a.desde);
    let fresh = text;
    for (const p of placedOnes) fresh = fresh.slice(0, p.desde) + p.marca + fresh.slice(p.desde);
    const marks = [];
    for (const p of placedOnes.reverse()) if (!marks.some((m) => m.lista === p.lista && m.nombre === p.nombre)) marks.push({ marca: p.marca, lista: p.lista, nombre: p.nombre });
    return { texto: fresh, marcas: marks };
  };

  N.interpreter = I;
})(Narrador);
