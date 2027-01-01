// What can be asked for with $: the tables and the options of the menus, by name.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const App = N.app;

  // ---------- $ command (tables and options of the menus by name) ----------

  // What can be asked for with «$Name»: the options of the menus (shortcuts) and the tables (by name and synonyms).
  // If two options have the same name (e.g. «New scene» in two packs), that of the last pack stays, as with the intents.
  function availableCommands() {
    const res = new Map();
    const put = (text, item) => { const k = U.normalizeText(text); if (k) res.set(k, Object.assign({ texto: text }, item)); };
    for (const t of Object.values(App.content.tablas)) {
      put(t.nombre, { id: t.id, tipo: "tabla" });
      for (const s of t.sinonimos || []) if (!res.has(U.normalizeText(s))) res.set(U.normalizeText(s), { texto: t.nombre, id: t.id, tipo: "tabla", alias: s });
    }
    for (const a of App.content.interprete.atajos) put(a.texto, { atajo: a, tipo: T("app.menu_2") });
    return res;
  }
  // The command written: the same (ignoring capitals and accents) as an option or table; otherwise, the only one that starts like that.
  function findCommand(q) {
    const n = U.normalizeText(String(q || "").trim()).replace(/_/g, " ");
    if (!n) return null;
    const everyone = availableCommands();
    if (everyone.has(n)) return everyone.get(n);
    const starting = [...new Map([...everyone.values()].filter((x) => U.normalizeText(x.texto).startsWith(n)).map((x) => [x.atajo ? "a:" + x.texto : "t:" + x.id, x])).values()];
    return starting.length === 1 ? starting[0] : null;
  }
  // For the autocomplete: the names that start like that (or have a word that starts like that), without repeating.
  function commandsStartingWith(q) {
    const n = U.normalizeText(q).replace(/_/g, " ");
    const seenSoFar = new Set(), res = [];
    for (const x of availableCommands().values()) {
      const t = U.normalizeText(x.texto);
      if (seenSoFar.has(t)) continue;
      const order = t.startsWith(n) ? 0 : t.split(/\s+/).some((p) => p.startsWith(n)) ? 1 : -1;
      if (order < 0) continue;
      seenSoFar.add(t);
      res.push({ nombre: x.texto, orden: order, tipo: x.tipo });
    }
    return res.sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre)).slice(0, 15);
  }

  N.commands = { findCommand, commandsStartingWith };
})(Narrador);
