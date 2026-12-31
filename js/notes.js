// The player's Obsidian notes, as text: which ones are secret, what they are called, which ones are named in a roll and which part
// of them is worth sending to the AI. Nothing is read from the disk here (see js/vault.js) nor sent (see js/query.js).
//
// The search is only by name: the title of the note, its `aliases` and its headings, whole words, whatever the case and accents.
// In the question, a single word of a title is also enough, if it is written as a name and only one title has it. And only what the
// question names is also looked for in the text of the other notes.
// When in doubt about whether a note is secret, it is.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const U = N.utils;
  const O = {};

  // In characters. `total`: everything the notes add to the context, on top of its own limit, so they never take the place of
  // what the game sends. `note`: the text of each one of those the question does not name; those it does share everything, with
  // `least` for each. `mention`: the phrases of a note that mentions what was asked, and `mentions`, how many notes of those can go.
  // `title`: its name.
  O.LIMITS = { total: 1500, note: 600, least: 200, mention: 300, mentions: 4, title: 80 };
  // How many of the notes that mention something are worth reading to choose them.
  O.MENTIONS_TO_READ = 8;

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

  // The words of a text with what is needed to know whether they are written as a name: [{ word, asName }]. `asName`: with a capital
  // letter that is not just that of the start of a sentence. If everything is in capitals, they say nothing.
  // `isName`: the text is already known to be a name, so its first word counts too.
  const SHORT_FORMS = setOf("sr sra srta dr dra mr mrs ms st sto sta");
  function namedWords(text, isName) {
    const t = String(text || "").normalize("NFC"), capitals = /\p{Ll}/u.test(t), res = [];
    let end = 0;
    for (const m of t.matchAll(/[\p{L}\p{M}\p{N}]+/gu)) {
      const word = wordsOf(m[0])[0], between = t.slice(end, m.index), before = res[res.length - 1];
      if (!word) continue;
      const starts = !before || (/[.!?…:¿¡"«“—\n]/.test(between) && !(/^\.\s*$/.test(between) && SHORT_FORMS.has(before.word)));
      res.push({ word, asName: capitals && /^\p{Lu}/u.test(m[0]) && (!starts || !!isName), follows: /^ $/.test(between) });
      end = m.index + m[0].length;
    }
    return res;
  }

  // The words of a title that can stand for all of it.
  const shortNames = (title) => Array.from(new Set(wordsOf(title.replace(/\([^)]*\)/g, " ")).filter((w) => w.length > 3 && !isCommon(w))));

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
  // The text of a line without the marks of the format.
  function cleanLine(line) {
    const text = line
      .replace(/!\[\[[^\]]*\]\]/g, " ")
      .replace(/!\[[^\]]*\](?:\((?:[^()]|\([^()]*\))*\)|\[[^\]]*\])/g, " ")
      .replace(/\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/g, (m, target, alias) => {
        const [, part] = target.split("#"), name = fileName(target);
        return (alias || "").trim() || [name, part && part.replace(/^\^.*/, "")].filter(Boolean).join(", ");
      })
      .replace(/\[([^\]]*)\]\((?:[^()]|\([^()]*\))*\)/g, "$1")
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
    return /[\p{L}\p{N}]/u.test(res) ? res : "";
  }

  // The note already clean: [{ title, level, phrases }], a section for each heading (the first one, without it). Each phrase keeps
  // its order, so that the ones that go together are known.
  O.sections = function (raw) {
    const res = [{ title: "", level: 0, phrases: [] }];
    for (const line of split(raw).body.replace(BLOCKS, "\n").split("\n")) {
      const h = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
      const text = cleanLine(h ? h[2] : line);
      if (h) res.push({ title: text, level: h[1].length, phrases: [] });
      else if (text) res[res.length - 1].phrases.push(...text.split(/(?<=[.!?…])\s+/));
    }
    return res;
  };

  // ---------- The index ----------

  const unnumbered = (heading) => heading.replace(/^\d+[.)]?\s+/, "");   // «1. The forge»

  O.titleOf = (path) => String(path || "").split("/").pop().replace(/\.md$/i, "").trim();

  // What the search needs to know of a note: { path, title, names: [{ words, kind, key }], short, text, capitals, hidden }.
  // `kind`: "title" (the title or an alias) or "heading". A secret note (`hidden`) has no names: it is as if it did not exist. What
  // other notes say about it is theirs, and goes like the rest. `short`: the words of the title that can be enough to name it.
  // `text`: the key of each phrase and heading; `capitals`: the words that are somewhere with a capital letter.
  O.entry = function (path, raw) {
    const title = O.titleOf(path);
    if (O.isSecret(raw)) return { path, title, names: [], short: [], text: "", capitals: new Set(), hidden: true };
    const names = [], seen = new Set();
    const add = (name, kind, atLeast) => {
      const words = searchable(name, atLeast), key = words && " " + words.join(" ") + " ";
      if (!words || seen.has(key)) return;
      seen.add(key);
      names.push({ words, kind, key });
    };
    for (const n of [title].concat(valuesOf(split(raw).front, /^alias(?:es)?$/i))) add(n, "title", 3);
    const sections = O.sections(raw), everything = sections.flatMap((s) => [s.title].concat(s.phrases)).filter(Boolean);
    for (const s of sections) add(unnumbered(s.title), "heading", 4);
    const capitals = new Set(everything.flatMap((t) => t.normalize("NFC").match(/(?<![\p{L}\p{M}\p{N}])\p{Lu}[\p{L}\p{M}\p{N}]*/gu) || []).flatMap(wordsOf));
    return { path, title, names, short: shortNames(title), text: everything.map(keyOf).join("|"), capitals, hidden: false };
  };

  // Which notes are named in the texts: [{ entry, keys, own, weight, asked }], from the most to the least useful. `keys`: the
  // names it was found by; `own`: those of them that are its title or an alias, not a heading; `asked`: the question names it.
  // `sources`: [{ text, weight, question?, isName? }]; what weighs more goes first. In a text, the longest name wins: «Ana Torres» does
  // not bring «Ana». `question`: it is what the player asks, where a word of the title is enough («Torres»). `isName`: the text is
  // just a name.
  O.search = function (entries, sources) {
    const times = new Map(), byFirst = new Map(), byShort = new Map();
    for (const e of entries) for (const n of e.names) if (n.kind === "heading") times.set(n.key, (times.get(n.key) || 0) + 1);
    for (const e of entries) {
      if (e.hidden) continue;
      for (const w of e.short) byShort.set(w, (byShort.get(w) || []).concat(e));
      for (const n of e.names) {
        if (n.kind === "heading" && times.get(n.key) > REPEATED_HEADING) continue;
        if (!byFirst.has(n.words[0])) byFirst.set(n.words[0], []);
        byFirst.get(n.words[0]).push({ e, n });
      }
    }
    const found = new Map();
    const add = (e, key, { weight, question }, kind) => {
      if (!found.has(e)) found.set(e, { entry: e, keys: new Set(), own: new Set(), whole: false, weight: 0, asked: false });
      const f = found.get(e);
      f.keys.add(key);
      if (kind !== "heading") f.own.add(key);
      if (kind === "title") f.whole = true;
      if (question) f.asked = true;
      f.weight = Math.max(f.weight, weight);
    };
    for (const source of sources) {
      const { text, question, isName } = source;
      const words = wordsOf(text), taken = new Set();   // words that are already part of a title or an alias
      for (let i = 0; i < words.length; i++) {
        const here = (byFirst.get(words[i]) || []).filter(({ n }) => n.words.every((w, k) => words[i + k] === w));
        const longest = Math.max(0, ...here.map(({ n }) => n.words.length));
        for (const { e, n } of here) {
          if (n.words.length !== longest) continue;
          add(e, n.key, source, n.kind);
          if (n.kind === "title") for (let k = 0; k < longest; k++) taken.add(i + k);
        }
        if (longest) i += longest - 1;
      }
      if (question) namedWords(text, isName).forEach(({ word, asName }, i, all) => {
        const those = (asName && !taken.has(i) && byShort.get(word)) || [], next = all[i + 1];
        // If several titles have it, none: there is no way to know which. Nor if it goes on with a surname that is not that of the note.
        if (those.length !== 1 || (next && next.follows && next.asName && !isCommon(next.word) && !wordsOf(those[0].title).includes(next.word))) return;
        add(those[0], " " + word + " ", source, "short");
      });
    }
    return Array.from(found.values()).sort((a, b) => b.weight - a.weight || !!b.own.size - !!a.own.size || b.whole - a.whole || b.keys.size - a.keys.size || a.entry.path.localeCompare(b.entry.path));
  };

  // ---------- What the question names, in the text of other notes ----------

  // Words that can go in the middle of a name («Torre del Vado», «Lord of the Marsh»).
  const JOINING = setOf("de del la las los el of the");

  // The names of the question to look for: [{ key, word?, title? }]. Of what has a note, all its names; of what does not, the name as
  // it is written. `word`: it is a single word, which only counts with a capital letter; `title`: the words of the title it is from.
  function termsOf(entries, found, sources) {
    const terms = new Map(), titles = new Map(), whole = new Set();
    for (const e of entries) {
      for (const w of e.short) titles.set(w, (titles.get(w) || 0) + 1);
      for (const n of e.names) if (n.kind === "title") whole.add(n.key);
    }
    const add = (words, title) => {
      const key = " " + words.join(" ") + " ";
      if (!terms.has(key)) terms.set(key, Object.assign({ key }, words.length === 1 ? { word: words[0], title } : {}));
    };
    const asked = found.filter((f) => f.asked);
    for (const { entry, keys, own } of asked) {
      const title = wordsOf(entry.title);
      if (own.size) {
        for (const n of entry.names) if (n.kind === "title") add(n.words, n.words.length === 1 && !title.includes(n.words[0]) ? null : title);
        for (const w of entry.short) if (titles.get(w) === 1 && !whole.has(" " + w + " ")) add([w], title);
      } else for (const k of keys) add(k.trim().split(" "), null);
    }
    const known = asked.flatMap((f) => Array.from(f.keys)).map((k) => k.trim().split(" "));
    for (const { text, question, isName } of sources) {
      if (!question) continue;
      const all = namedWords(text, isName), taken = new Set();
      all.forEach((x, i) => { for (const words of known) if (words.every((w, k) => all[i + k] && all[i + k].word === w)) words.forEach((w, k) => taken.add(i + k)); });
      const free = (i) => !!all[i] && !taken.has(i) && (isName || all[i].asName);
      for (let i = 0; i < all.length; i++) {
        if (!free(i)) continue;
        let last = i;
        for (let j = i + 1; all[j] && all[j].follows && !taken.has(j) && (free(j) || JOINING.has(all[j].word)); j++) if (free(j)) last = j;
        const words = searchable(all.slice(i, last + 1).map((x) => x.word).join(" "), 3);
        // A word that is in several titles could be any of them.
        if (words && !(words.length === 1 && titles.get(words[0]) > 1)) add(words, null);
        i = last;
      }
    }
    return Array.from(terms.values());
  }

  // Does the phrase say that name? A single word, only with a capital letter and without a surname that is not that of the note.
  function says(text, term) {
    if (!term.word) return keyOf(text).includes(term.key);
    return namedWords(text, true).some(({ word, asName }, i, all) => {
      const next = all[i + 1];
      return word === term.word && asName && !(term.title && next && next.follows && next.asName && !isCommon(next.word) && !term.title.includes(next.word));
    });
  }

  // The other notes that mention in their text what the question names: first those with the full name, which is the surest, and then
  // the ones that say it the most. With the shape of `search`, plus `mention` (the names it says). There are a few more than those
  // that go: on reading them again, some may not say it.
  O.mentions = function (entries, found, sources) {
    const terms = termsOf(entries, found, sources), res = [];
    const already = new Set(found.filter((f) => f.asked).map((f) => f.entry));
    if (terms.length) for (const e of entries) {
      if (e.hidden || already.has(e)) continue;
      const here = terms.filter((t) => (!t.word || e.capitals.has(t.word)) && e.text.includes(t.key));
      if (here.length) res.push({ entry: e, keys: new Set(here.map((t) => t.key)), own: new Set(), weight: 0, asked: false, mention: here, times: here.reduce((n, t) => n + e.text.split(t.key).length - 1, 0) });
    }
    return res.sort((a, b) => b.mention.length - a.mention.length || b.times - a.times || a.entry.path.localeCompare(b.entry.path)).slice(0, O.MENTIONS_TO_READ);
  };

  // ---------- Which part goes ----------

  // Does it already end in a sign, even inside quotes or parentheses? If not, a period goes before what follows.
  const ENDS_IN_SIGN = /[.!?…:;,—–-]["'»”’)\]]*$/;

  const crop = (t, n) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t);
  const stem = (w) => w.replace(/(?:es|s)$/, "");
  const usefulWords = (text) => new Set(wordsOf(text).filter((w) => w.length > 3 && !isCommon(w)).map(stem));

  // The phrases of the note that can go: all of them if it is about what was named, or only those of the section that is. If it only
  // mentions it, those that say it or are under a heading that does.
  function candidates(sections, found) {
    const res = [];
    if (found.mention) {
      const itSays = (text) => found.mention.some((t) => says(text, t));
      sections.forEach((s, i) => { const all = itSays(s.title); for (const text of s.phrases) if (all || itSays(text)) res.push({ text, section: i, title: s.title }); });
      return res;
    }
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
  // `said`: key of everything that already goes, so as not to repeat it. `gone`: those of the phrases of this same note.
  function excerpt(sections, found, names, sources, said, room, gone) {
    const own = keyOf(found.entry.title);
    const seen = new Set();
    const isNew = (text) => { const k = keyOf(text), again = seen.has(k); seen.add(k); return !again && !gone.has(k) && (k.split(" ").length < 6 || !said.includes(k)); };
    const all = candidates(sections, found).filter((f) => isNew(f.text));
    const written = (list) => {
      let text = "", last = null;
      for (const i of list) {
        const f = all[i], gap = last !== null && i !== last + 1;
        const heading = f.title && (last === null || all[last].section !== f.section) && keyOf(f.title) !== own ? f.title + ": " : "";
        text += (last === null ? "" : gap ? " … " : ENDS_IN_SIGN.test(text) ? " " : ". ") + heading + f.text;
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

  // Shares out `room` among those that need it: the ones that need less than their part leave the rest to the others.
  function shareOut(room, needs) {
    const res = needs.map(() => 0);
    let left = room;
    const waiting = needs.map((n, i) => i).sort((a, b) => needs[a] - needs[b]);
    while (waiting.length) {
      const i = waiting.shift();
      res[i] = Math.min(needs[i], Math.floor(left / (waiting.length + 1)));
      left -= res[i];
    }
    return res;
  }

  // What is added to the context: { text, used: [{ path, title, text }] }, with everything within the limit. First, the notes that the
  // question names, with all the room they need; then, what other notes say about that; the rest use what is left over.
  // `found`: what `search` and `mentions` returned, each with the text of the note just read (`raw`). `already`: what is already being
  // sent. `T`: the texts of the game's language.
  O.block = function (found, sources, already, T) {
    const parts = new Map();   // path → { path, title, text }
    const names = found.filter((f) => !f.mention).flatMap((f) => Array.from(f.keys));
    const head = T("notes.prior_information");
    let length = head.length, said = already.map(keyOf).join("|");
    const startOf = (f) => "\n" + T("query.note_2", { name: crop(f.entry.title, O.LIMITS.title), excerpt: "" });
    const partOf = (f, said, room) => {
      const before = parts.get(f.entry.path);
      return excerpt(O.sections(f.raw), f, new Set(names.concat(Array.from(f.keys))), sources, said, room, new Set(before ? before.text.split(/(?<=[.!?…])\s+|: /).map(keyOf) : []));
    };
    // `most`: what can be used for this note, with its name. If something of it already goes, what is missing is added there.
    const put = (f, most) => {
      const before = parts.get(f.entry.path), start = before ? " … " : startOf(f), room = Math.min(most, O.LIMITS.total - length) - start.length;
      const part = room < 60 ? "" : partOf(f, said, room);
      if (!part) return false;
      if (before) before.text += start + part; else parts.set(f.entry.path, { path: f.entry.path, title: f.entry.title, text: part });
      length += start.length + part.length;
      said += "|" + keyOf(part);
      return true;
    };
    const room = O.LIMITS.total - length, asked = found.filter((f) => f.asked).slice(0, Math.floor(room / O.LIMITS.least));
    // Each one is measured as if it were alone, up to all the room there is.
    const shares = shareOut(room, asked.map((f) => startOf(f).length + Math.max(60, partOf(f, said, room).length)));
    asked.forEach((f, i) => put(f, shares[i]));
    let mentions = 0;
    for (const f of found) if (f.mention && mentions < O.LIMITS.mentions && put(f, O.LIMITS.mention + startOf(f).length)) mentions++;
    for (const f of found) if (!f.asked && !f.mention) put(f, O.LIMITS.note + startOf(f).length);
    const used = Array.from(parts.values());
    return { text: used.length ? head + used.map((x) => startOf({ entry: x }) + x.text).join("") : "", used };
  };

  N.notes = O;
})(Narrador);
