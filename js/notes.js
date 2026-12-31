// The player's Obsidian notes, as text: which ones are secret, what they are called, which ones are named in a roll and which part
// of them is worth sending to the AI. Nothing is read from the disk here (see js/vault.js) nor sent (see js/query.js).
//
// The search is only by name: the title of the note, its `aliases` and its headings, whole words, whatever the case and accents.
// When in doubt about whether a note is secret, it is.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const U = N.utils;
  const O = {};

  // In characters. `total`: everything the notes add to the context, on top of its own limit, so they never take the place of
  // what the game sends. `note`: the text of each one. `title`: its name.
  O.LIMITS = { total: 1500, note: 600, title: 80 };

  // A heading that is in more notes than this is that of a template («Appearance»), not the name of something.
  const REPEATED_HEADING = 3;

  // ---------- Words ----------

  const wordsOf = (text) => U.normalizeText(text).match(/[\p{L}\p{N}]+/gu) || [];
  // With a space at each side, to look for whole words inside.
  const keyOf = (text) => " " + wordsOf(text).join(" ") + " ";

  const setOf = (text) => new Set(text.trim().split(/\s+/));
  const ARTICLES = setOf("el la los las un una unos unas the a an");
  // Words that are not the name of anything by themselves: those that join others, and what the parts of a note are usually called.
  const COMMON = setOf(`
    a al algo alguien alguna alguno ante antes aqui asi aun aunque bajo bien cada casi como con contra cosa cosas cual cuando cuanto
    de del desde despues dia dias dice donde dos durante el ella ellas ellos en entre era eran es esa ese eso esta estaba estan estar
    este esto fue gente ha hace hacer hacia han hasta hay hoy la las le les lo los mas me mi mientras mismo mucho muy nada nadie ni no
    nos nosotros nunca o otra otras otro otros para parte pasa pero poco por porque puede pues que quien quienes quiere se sea ser si
    siempre sin sobre solo son su sus tal tambien tan tanto te tener tiene todo todos tres tu un una uno unos usted va vamos van ver
    vez y ya yo ahora
    about after again all also always an and any are as at be because been before being but by can could day did do does down each for
    from get had has have he her here him his how i if in into is it its just like more most much my never not nothing now of off old
    on one only or other our out over people she so some something still than that the their them then there these they thing things
    this those three time to too two under up us very was way we were what when where which while who why will with would yes you your
    acciones ambiente apariencia aspecto aventura campana capitulo clase contexto criatura criaturas dato datos descripcion detalle
    detalles ejemplo ejemplos enemigos equipo escena escenas evento eventos faccion facciones ficha gancho ganchos general grupo
    habilidades historia idea ideas indice informacion introduccion inventario jugador jugadores lista lugar lugares mapa mapas mision
    misiones monstruos motivacion nivel nombre nombres nota notas objetivo objetivos objeto objetos partida pendiente pendientes
    personaje personajes personalidad pista pistas pj pjs pnj pnjs pregunta preguntas recompensa recompensas referencias registro
    reglas relaciones respuesta respuestas resultado resumen rumor rumores secreto secretos sesion sesiones tabla tablas tema temas
    tesoro tesoros titulo tono trama trasfondo
    actions adventure appearance background campaign chapter character characters clues context creature creatures data description
    detail details enemies equipment event events example examples faction factions goal goals group hook hooks index info information
    introduction inventory item items level list location locations log lore map maps mission missions monsters motivation name names
    note notes npc npcs objective objectives object objects overview party pc pcs personality place places player players plot question
    questions quest quests reference references relationships result results rewards rule rules rumors scene scenes secret secrets
    session sessions stats story summary table tables theme title tone traits treasure`);
  const isCommon = (w) => COMMON.has(w) || /^\d+$/.test(w);

  // The words by which a name is looked for, or null if it is too short or says nothing. Without what is in parentheses («Mara
  // (innkeeper)») nor the article at the start («The Blue Deer» is also found in «at the inn of the Blue Deer»).
  // `atLeast`: letters it needs if it is a single word.
  function searchable(name, atLeast) {
    const bare = String(name || "").replace(/\([^)]*\)/g, " ");
    const words = wordsOf(bare).length ? wordsOf(bare) : wordsOf(name);
    const good = (list, letters) => list.some((w) => !isCommon(w)) && list.join("").length >= (list.length > 1 ? 3 : letters);
    const rest = ARTICLES.has(words[0]) ? words.slice(1) : words;
    if (good(rest, rest === words ? atLeast : 4)) return rest;
    return rest !== words && good(words, atLeast) ? words : null;
  }

  // ---------- The parts of a note ----------

  const tidy = (raw) => String(raw || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");

  // { front, body, open }: what is between the two «---» at the start, and the rest. `open`: it starts but never ends.
  function split(raw) {
    const text = tidy(raw), start = /^---[ \t]*\n/.exec(text);
    if (!start) return { front: "", body: text, open: false };
    const end = /^(?:---|\.\.\.)[ \t]*$/m.exec(text.slice(start[0].length));
    if (!end) return { front: "", body: text, open: true };
    const from = start[0].length + end.index;
    return { front: text.slice(start[0].length, from), body: text.slice(from + end[0].length), open: false };
  }

  // The values of a property of the front matter, written in any of the usual ways: `k: a`, `k: a, b`, `k: [a, "b, c"]`, one per
  // line with «-», or JSON.
  function valuesOf(front, key) {
    if (/^\s*\{/.test(front)) {
      try { return Object.entries(JSON.parse(front)).filter(([k]) => key.test(k)).flatMap(([, v]) => v).filter((v) => v != null).map(String); }
      catch (e) { return []; }
    }
    const res = [], lines = front.split("\n");
    const bare = (t) => t.trim().replace(/^(["'])(.*)\1$/, "$2").trim();
    for (let i = 0; i < lines.length; i++) {
      const m = /^["']?([^\s:"'][^:"']*)["']?\s*:(.*)$/.exec(lines[i]);
      if (!m || !key.test(m[1].trim())) continue;
      let inline = m[2].trim();
      const items = [];
      for (let j = i + 1; j < lines.length && !/^[^\s\-\]#]/.test(lines[j]); j++) {
        const item = /^\s*-\s+(.*)$/.exec(lines[j]);
        if (item) items.push(bare(item[1])); else inline += " " + lines[j].trim();
      }
      inline = inline.trim().replace(/^\[/, "").replace(/\]$/, "");
      for (const x of inline.match(/"[^"]*"|'[^']*'|[^,]+/g) || []) items.push(bare(x));
      res.push(...items.filter(Boolean));
    }
    return res;
  }

  // ---------- Secrets ----------

  // «secreto», «secret» and what is written almost the same («secretos», «secreta», «secreto-dm», «secreto/villano»): if it is not
  // clear, it is taken as one. Not «secretario» nor «secretary».
  const soundsSecret = (tag) => wordsOf(tag).some((w) => /^secret(?!ar)/.test(w));
  const TAGS = /^(?:tags?|etiquetas?)$/i;

  // Does the note have the tag anywhere: in the front matter or in the text, even inside a comment, a section or a piece of code?
  O.isSecret = function (raw) {
    const text = tidy(raw).normalize("NFKC").replace(/[\u200B-\u200F\u2060\uFEFF]/g, "");
    const { front, body, open } = split(text);
    if (/^\s*\{/.test(front) && soundsSecret(front)) return true;
    // With a front matter that never ends, there is no way to know where the properties finish: all of it is looked at.
    const properties = open ? body : front;
    if (valuesOf(properties, TAGS).some(soundsSecret)) return true;
    if (valuesOf(properties, /^(?:secret[oa]?)$/i).some((v) => !/^(?:false|no|0|off|null|~)$/i.test(v))) return true;
    // «[[Mara#Secret]]» is a link to a heading of another note, not a tag.
    const loose = text.replace(/\[\[[^\]\n#|]+#[^\]\n|]*/g, "[[");
    for (const m of loose.matchAll(/#([\p{L}\p{M}\p{N}_/-]+)/gu)) if (soundsSecret(m[1])) return true;
    // «Tags: secret» or «tags:: secret» written in the text.
    for (const m of body.matchAll(/^[\s>*_\-[(]*(?:tags?|etiquetas?)[*_]*\s*::?(.*)$/gim)) if (soundsSecret(m[1])) return true;
    return false;
  };

  // ---------- Cleaning ----------

  // What takes up several lines: code and comments. One that never ends goes on to the end of the note, as Obsidian shows it.
  const BLOCKS = /^[ \t>]*(`{3,}(?![^\n]*`)|~{3,})[\s\S]*?(?:^[ \t>]*\1[`~]*[ \t]*$|(?![\s\S]))|%%[\s\S]*?(?:%%|(?![\s\S]))|<!--[\s\S]*?(?:-->|(?![\s\S]))|<%[\s\S]*?(?:%>|(?![\s\S]))/gm;

  const fileName = (target) => target.split("#")[0].split("/").pop().replace(/\.md$/i, "").trim();
  function decoded(url) { try { return decodeURIComponent(url); } catch (e) { return url; } }

  // The text of a line without the marks of the format. `hidden`: the keys of the titles that cannot be told; a link that shows one
  // leaves OUT in its place, and the phrase it is in is not used.
  const OUT = "\uE000";
  function cleanLine(line, hidden) {
    const link = (target, shown) => {
      const title = keyOf(fileName(target));
      return title.trim() && hidden.has(title) && keyOf(shown).includes(title) ? OUT : shown;
    };
    const text = line.replace(/\uE000/g, "")
      .replace(/!\[\[[^\]]*\]\]/g, " ")
      .replace(/!\[[^\]]*\](?:\((?:[^()]|\([^()]*\))*\)|\[[^\]]*\])/g, " ")
      .replace(/\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/g, (m, target, alias) => {
        const [, part] = target.split("#"), name = fileName(target);
        return link(target, (alias || "").trim() || [name, part && part.replace(/^\^.*/, "")].filter(Boolean).join(", "));
      })
      .replace(/\[([^\]]*)\]\(((?:[^()]|\([^()]*\))*)\)/g, (m, shown, url) => link(decoded(url), shown))
      .replace(/\[\^[^\]]*\]:?/g, "")
      .replace(/`+[^`]*`+/g, " ")
      .replace(/<?\bhttps?:\/\/[^\s>)]+>?/gi, " ")
      .replace(/<\/?[a-z][^>]*>/gi, " ")
      .replace(/^(?:\s*>)+\s?(?:\[![^\]]*\][+-]?)?/, "")
      .replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[.\]\s+)?/, "")
      .replace(/(^|[^\p{L}\p{N}&])#[\p{L}\p{M}\p{N}_/-]+/gu, "$1")
      .replace(/\s\^[\w-]+\s*$/, "")
      .replace(/\*|~~|==|__/g, "")
      .replace(/(^|[^\p{L}\p{N}])_([^_]+)_(?![\p{L}\p{N}])/gu, "$1$2")
      .replace(/::/g, ":")
      .replace(/\\([^\p{L}\p{N}\s])/gu, "$1");
    const cells = /^\s*\|/.test(text) ? text.split("|").map((c) => c.trim()).filter(Boolean).join(", ") : text;
    const res = cells.replace(/\s+/g, " ").replace(/ ([,.;:!?])/g, "$1").trim();
    return /[\p{L}\p{N}\uE000]/u.test(res) ? res : "";
  }

  // Does the text link to a hidden note, or write its title in full? The latter only counts with two words or more: one alone
  // («Elena») can be anything.
  function saysHidden(text, hidden) {
    if (text.includes(OUT)) return true;
    if (!hidden.size) return false;
    const words = wordsOf(text);
    for (let i = 0; i < words.length; i++) {
      let t = " " + words[i] + " ";
      for (let j = i + 1; j < Math.min(words.length, i + 12); j++) { t += words[j] + " "; if (hidden.has(t)) return true; }
    }
    return false;
  }

  // The note already clean: [{ title, level, phrases }], a section for each heading (the first one, without it). Each phrase keeps
  // its order, so that the ones that go together are known.
  O.sections = function (raw, hidden) {
    const secrets = hidden || new Set();
    const res = [{ title: "", level: 0, phrases: [] }];
    for (const line of split(raw).body.replace(BLOCKS, "\n").split("\n")) {
      const h = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
      const text = cleanLine(h ? h[2] : line, secrets);
      if (h) res.push({ title: saysHidden(text, secrets) ? "" : text, level: h[1].length, phrases: [] });
      else if (text) res[res.length - 1].phrases.push(...text.split(/(?<=[.!?…])\s+/).filter((f) => !saysHidden(f, secrets)));
    }
    return res;
  };

  // ---------- The index ----------

  const unnumbered = (heading) => heading.replace(/^\d+[.)]?\s+/, "");   // «1. The forge»

  O.titleOf = (path) => String(path || "").split("/").pop().replace(/\.md$/i, "").trim();
  O.titleKey = (path) => keyOf(O.titleOf(path));

  // What the search needs to know of a note, without its text: { path, title, names: [{ words, kind, key }], hidden }.
  // `kind`: "title" (the title or an alias) or "heading".
  O.entry = function (path, raw) {
    const title = O.titleOf(path);
    if (O.isSecret(raw)) return { path, title, names: [], hidden: true };
    const names = [], seen = new Set();
    const add = (name, kind, atLeast) => {
      const words = searchable(name, atLeast), key = words && " " + words.join(" ") + " ";
      if (!words || seen.has(key)) return;
      seen.add(key);
      names.push({ words, kind, key });
    };
    for (const n of [title].concat(valuesOf(split(raw).front, /^alias(?:es)?$/i))) add(n, "title", 3);
    for (const s of O.sections(raw)) add(unnumbered(s.title), "heading", 4);
    return { path, title, names, hidden: false };
  };

  // Which notes are named in the texts: [{ entry, keys, own, weight }], from the most to the least useful. `keys`: the
  // names it was found by; `own`: those of them that are its title or an alias, not a heading.
  // `sources`: [{ text, weight }]; what weighs more goes first. In a text, the longest name wins: «Ana Torres» does not bring «Ana».
  O.search = function (entries, sources) {
    const times = new Map(), byFirst = new Map();
    for (const e of entries) for (const n of e.names) if (n.kind === "heading") times.set(n.key, (times.get(n.key) || 0) + 1);
    for (const e of entries) {
      if (e.hidden) continue;
      for (const n of e.names) {
        if (n.kind === "heading" && times.get(n.key) > REPEATED_HEADING) continue;
        if (!byFirst.has(n.words[0])) byFirst.set(n.words[0], []);
        byFirst.get(n.words[0]).push({ e, n });
      }
    }
    const found = new Map();
    for (const { text, weight } of sources) {
      const words = wordsOf(text);
      for (let i = 0; i < words.length; i++) {
        const here = (byFirst.get(words[i]) || []).filter(({ n }) => n.words.every((w, k) => words[i + k] === w));
        const longest = Math.max(0, ...here.map(({ n }) => n.words.length));
        for (const { e, n } of here) {
          if (n.words.length !== longest) continue;
          if (!found.has(e)) found.set(e, { entry: e, keys: new Set(), own: new Set(), weight: 0 });
          const f = found.get(e);
          f.keys.add(n.key);
          if (n.kind === "title") f.own.add(n.key);
          f.weight = Math.max(f.weight, weight);
        }
        if (longest) i += longest - 1;
      }
    }
    return Array.from(found.values()).sort((a, b) => b.weight - a.weight || !!b.own.size - !!a.own.size || b.keys.size - a.keys.size || a.entry.path.localeCompare(b.entry.path));
  };

  // ---------- Which part goes ----------

  const crop = (t, n) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t);
  const stem = (w) => w.replace(/(?:es|s)$/, "");
  const usefulWords = (text) => new Set(wordsOf(text).filter((w) => w.length > 3 && !isCommon(w)).map(stem));

  // The phrases of the note that can go: all of them if it is about what was named, or only those of the section that is.
  function candidates(sections, found) {
    const res = [];
    let within = 0;   // level of the named heading, while still inside it
    sections.forEach((s, i) => {
      const words = searchable(unnumbered(s.title), 4);
      if (within && s.level <= within) within = 0;
      if (!within && words && found.keys.has(" " + words.join(" ") + " ")) within = s.level;
      if (found.own.size || within) s.phrases.forEach((text) => res.push({ text, section: i, title: s.title }));
    });
    return res;
  }

  // The text of a note, up to `room` characters: whole if it fits; if not, the phrase that says the most about what is asked and
  // those around it. Only if nothing guides it, the start. "" if there is nothing new to tell.
  // `said`: key of everything that already goes, so as not to repeat it.
  function excerpt(sections, found, names, sources, said, room) {
    const own = keyOf(found.entry.title);
    const seen = new Set();
    const isNew = (text) => { const k = keyOf(text), again = seen.has(k); seen.add(k); return !again && (k.split(" ").length < 6 || !said.includes(k)); };
    const all = candidates(sections, found).filter((f) => isNew(f.text));
    const written = (list) => {
      let text = "", last = null;
      for (const i of list) {
        const f = all[i], gap = last !== null && i !== last + 1;
        const heading = f.title && (last === null || all[last].section !== f.section) && keyOf(f.title) !== own ? f.title + ": " : "";
        text += (last === null ? "" : gap ? " … " : " ") + heading + f.text;
        last = i;
      }
      return text;
    };
    const everything = written(all.map((f, i) => i));
    if (everything.length <= room) return everything;

    // The name of the note itself guides very little: all of it is about that.
    const itself = new Set(Array.from(found.own).flatMap(wordsOf).map(stem));
    const wanted = sources.map((s) => ({ words: Array.from(usefulWords(s.text)).filter((w) => !itself.has(w)), weight: s.weight }));
    const points = all.map((f) => {
      const text = keyOf(f.text), title = keyOf(f.title), words = usefulWords(f.text + " " + f.title);
      let p = 0;
      for (const k of names) p += found.own.has(k) ? (text.includes(k) ? 1 : 0) : text.includes(k) || title.includes(k) ? 6 : 0;
      for (const w of wanted) for (const x of w.words) if (words.has(x)) p += w.weight;
      return p;
    });
    const best = points.indexOf(Math.max(...points));
    const chosen = new Set([best]);
    const tryIt = (i) => {
      if (chosen.has(i)) return true;
      const more = Array.from(chosen).concat(i).sort((a, b) => a - b);
      if (written(more).length > room) return false;
      chosen.add(i);
      return true;
    };
    const same = (i) => all[i] && all[i].section === all[best].section;
    for (const i of [best + 1, best - 1]) if (same(i)) tryIt(i);
    for (const i of points.map((p, k) => k).filter((k) => points[k] > 0).sort((a, b) => points[b] - points[a] || a - b)) tryIt(i);
    for (let i = best + 1; same(i) && tryIt(i); i++);
    for (let i = best - 1; same(i) && tryIt(i); i--);
    return crop(written(Array.from(chosen).sort((a, b) => a - b)), room);
  }

  // What is added to the context: { text, used: [{ path, title, text }] }, with everything within the limit.
  // `found`: what `search` returned, each with the text of the note just read (`raw`). `already`: what is already being sent.
  // `T`: the texts of the game's language.
  O.block = function (found, sources, already, hidden, T) {
    const used = [], names = new Set(found.flatMap((f) => Array.from(f.keys)));
    let text = T("notes.prior_information"), said = already.map(keyOf).join("|");
    for (const f of found) {
      const start = "\n" + T("query.note_2", { name: crop(f.entry.title, O.LIMITS.title), excerpt: "" });
      const room = Math.min(O.LIMITS.note, O.LIMITS.total - text.length - start.length);
      if (room < 60) break;
      const part = excerpt(O.sections(f.raw, hidden), f, names, sources, said, room);
      if (!part) continue;
      text += start + part;
      said += "|" + keyOf(part);
      used.push({ path: f.entry.path, title: f.entry.title, text: part });
    }
    return used.length ? { text, used } : { text: "", used: [] };
  };

  N.notes = O;
})(Narrador);
