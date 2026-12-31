// The player's corrections: "phrase → corrected interpretation". They are reused with similar phrases
// and can be exported as training data for the layer 2 classifier.
// They are saved in the browser, shared between games (they are about how the player writes, not about the game).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  // Each language keeps its own: the phrases of one do not help to guess what was meant in another. The Spanish one is the original key.
  const KEYS = { es: "narrador.aprendizaje", en: "narrador.aprendizaje.en" };
  const key = () => KEYS[N.language.partida] || KEYS.es;
  const FORMAT = 1;
  const MAXIMUM = 2000;

  // Filler words: they do not say what is being asked about ("cómo es el lugar" and "cómo es el guardián" share everything but the topic).
  const FILLER = {
    es: new Set("como es son el la los las un una unos unas lo al del de en y a e o u que cual cuales mi tu su sus mis tus me te se nos".split(" ")),
    en: new Set("how is are was were am the a an some it its this that these those to of in on at and or what whats which my your his her their our me you him them us i we he she they im do does did like about for from with".split(" ")),
  };

  // Verbs and question words that do not say what it is about.
  const GENERIC = {
    es: new Set("hay describi describime describir contame tipo clase algo tiene tienen hace hacen".split(" ")),
    en: new Set("there theres describe tell kind sort type something anything have has look looks make makes".split(" ")),
  };
  const filler = () => FILLER[N.language.partida] || FILLER.es, generic = () => GENERIC[N.language.partida] || GENERIC.es;

  // The words of a key that do say what is being asked about (no filler, no mentions, 4 letters or more).
  function keyWords(key) {
    const r = filler(), g = generic();
    return String(key).split(" ").filter((w) => w.length >= 4 && !r.has(w) && !g.has(w) && !/^[@#!%]/.test(w));
  }

  // Similarity between two keys (normalized text, mentions as @ or #). 0 = they are not alike.
  // What counts is the words in common and, above all, that they start the same ("qué hay en el cofre" ≈ "qué hay en la caja").
  // But if both phrases have content words and share none, they are not alike
  // ("cómo es el lugar" ≠ "cómo es el mercader", even though they start the same).
  function similarity(a, b) {
    if (a === b) return 2;
    const x = a.split(" ").filter(Boolean), y = b.split(" ").filter(Boolean);
    if (!x.length || !y.length) return 0;
    const r = filler(), cx = x.filter((w) => !r.has(w)), cy = y.filter((w) => !r.has(w));
    if (cx.length && cy.length && !cx.some((w) => cy.includes(w))) return 0;
    let prefix = 0;
    while (prefix < 3 && prefix < x.length && prefix < y.length && x[prefix] === y[prefix]) prefix++;
    const sx = new Set(x), sy = new Set(y);
    let common = 0;
    for (const w of sx) if (sy.has(w)) common++;
    const says = (2 * common) / (sx.size + sy.size);
    if (prefix >= 2 && says >= 0.5) return says + 0.1 * prefix;
    return says >= 0.8 ? says : 0;
  }

  const A = {
    KEYS,
    similarity,

    // Where it is saved (the tests replace it with memory).
    storage: {
      read() { try { return N.storage.read(key()); } catch (e) { return null; } },
      write(t) { try { N.storage.write(key(), t); } catch (e) { /* no storage: it is lost on closing */ } },
    },

    data() {
      try {
        const d = JSON.parse(A.storage.read());
        if (d && d.formato === FORMAT && Array.isArray(d.ejemplos)) return d;
      } catch (e) { /* empty or damaged */ }
      return { formato: FORMAT, ejemplos: [] };
    },

    save(d) { A.storage.write(JSON.stringify(d)); },

    // example: { texto, clave, propuesta: { intencion, parametros }, corregida: { intencion, parametros }, paquetes }
    // Returns { ejemplo, anterior }: what was saved and the earlier correction of the same phrase (to be able to undo).
    register(example) {
      if (!example.clave) return null;
      const d = A.data();
      const previous = d.ejemplos.find((e) => e.clave === example.clave) || null;
      d.ejemplos = d.ejemplos.filter((e) => e.clave !== example.clave);
      const fresh = Object.assign({ fecha: new Date().toISOString() }, example);
      d.ejemplos.push(fresh);
      if (d.ejemplos.length > MAXIMUM) d.ejemplos = d.ejemplos.slice(-MAXIMUM);
      A.save(d);
      return { ejemplo: fresh, anterior: previous };
    },

    // Undoes a register(): removes the correction and puts back the one there was (if any).
    forget(r) {
      if (!r || !r.ejemplo) return;
      A.remove(r.ejemplo.clave);
      if (r.anterior) A.register(r.anterior);
    },

    // The correction most similar to `key` that still makes sense with the active content.
    // Returns { intencion, parametros, ejemplo } or null.
    find(key, c) {
      if (!key) return null;
      const ids = new Set(N.interpreter.intents(c).map((i) => i.id));
      let best = null, score = 0;
      const examples = A.data().ejemplos;
      for (let i = examples.length - 1; i >= 0; i--) { // the newest ones win ties
        const e = examples[i];
        if (!e.corregida || !ids.has(e.corregida.intencion)) continue;
        const s = similarity(key, e.clave);
        if (s > score) { score = s; best = e; }
      }
      return best ? { intencion: best.corregida.intencion, parametros: best.corregida.parametros || {}, ejemplo: best } : null;
    },

    // For a new phrase that is not like any corrected one: the table (or other catalog parameter) of the
    // most recent correction of the SAME intent that shares a content word
    // ("describime el cofre" ← corrected before in "cómo es el cofre"). Returns { parametros, ejemplo } or null.
    searchByWords(key, c, intent) {
      const mine = keyWords(key);
      if (!mine.length) return null;
      const examples = A.data().ejemplos;
      for (let i = examples.length - 1; i >= 0; i--) {
        const e = examples[i];
        if (!e.corregida || e.corregida.intencion !== intent) continue;
        const theirs = keyWords(e.clave);
        if (mine.some((w) => theirs.includes(w))) return { parametros: e.corregida.parametros || {}, ejemplo: e };
      }
      return null;
    },

    // The corrections related to `key`, from the most similar to the least: the phrases that are alike
    // or that share a content word. To suggest options when there is no equal phrase.
    similarOnes(key, c) {
      if (!key) return [];
      const ids = new Set(N.interpreter.intents(c).map((i) => i.id));
      const mine = keyWords(key);
      const res = [];
      const examples = A.data().ejemplos;
      for (let i = examples.length - 1; i >= 0; i--) { // the newest first
        const e = examples[i];
        if (!e.corregida || !ids.has(e.corregida.intencion)) continue;
        let s = similarity(key, e.clave);
        if (!s && mine.some((w) => keyWords(e.clave).includes(w))) s = 0.05;
        if (s > 0) res.push({ s, e });
      }
      res.sort((a, b) => b.s - a.s); // the order is stable: with equal similarity, the newest goes first
      return res.map((x) => x.e);
    },

    remove(key) {
      const d = A.data();
      d.ejemplos = d.ejemplos.filter((e) => e.clave !== key);
      A.save(d);
    },

    deleteAll() { A.save({ formato: FORMAT, ejemplos: [] }); },

    exportGame() { return JSON.stringify(A.data(), null, 2); },
  };

  N.learning = A;
})(Narrador);
