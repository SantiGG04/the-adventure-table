// The interface language. The texts are in js/languages/ (one file per language, with the same keys) and the code
// asks for them by key: T("app.save") or T("app.scene", { scene: 3 }).
//
// Inside a text, {name} is replaced with that value; {n|one|many} puts the first if n is 1 and the second otherwise;
// {{ is a literal brace.
//
// The content (tables, guides, patterns) does not come from here: each pack states its `idioma`, and a game is played in the
// language of its packs.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  // In the browser's «little box» (localStorage), which is read right away: the texts are needed before the database is open.
  // It has a hyphen because anything that starts with «narrador.» is moved to the database (see storage.js).
  const KEY = "narrador-idioma";

  const L = {
    AVAILABLE: [{ id: "es", texto: "Español" }, { id: "en", texto: "English" }],
    textos: {},   // language → { key: text }
    current: "es",
    game: "es",   // the one of the packs in the open game: it is used to understand what the player writes (the app sets it)
  };

  const exists = (id) => L.AVAILABLE.some((x) => x.id === id);

  // "en-US" → "en"; "" if the app does not have it.
  L.recognize = function (code) {
    const id = String(code || "").trim().toLowerCase().split(/[-_]/)[0];
    return exists(id) ? id : "";
  };

  // The first of the browser's languages that the app has. If it has none, English.
  L.fromBrowser = function (codes) {
    for (const c of codes || []) { const id = L.recognize(c); if (id) return id; }
    return "en";
  };

  function savedValue() {
    try { return L.recognize(window.localStorage.getItem(KEY)); } catch (e) { return ""; /* no storage */ }
  }

  // Called by the files in js/languages/.
  L.add = function (id, texts) { L.textos[id] = Object.assign(L.textos[id] || {}, texts); };

  // Changes the language while the page is open. What is already drawn does not change: the app reloads the page (see L.save).
  L.use = function (id) { if (exists(id)) L.current = id; };

  // Which language the open game is played in (see `game`).
  L.playGame = function (id) { L.game = exists(id) ? id : "es"; };

  // Remembers it for the next time the app is opened. Returns whether it could.
  L.save = function (id) {
    if (!exists(id)) return false;
    try { window.localStorage.setItem(KEY, id); return true; } catch (e) { return false; }
  };

  function fillIn(text, data) {
    return text.replace(/\{\{|\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (everything, name, single, severalOnes) => {
      if (everything === "{{") return "{";
      const v = data ? data[name] : undefined;
      return single === undefined ? String(v) : v === 1 ? single : severalOnes;
    });
  }

  // The text of that key in a language. If missing, in Spanish; if that is missing too, the key (the tests check that none is missing).
  L.at = function (id, key, data) {
    const de = (x) => (L.textos[x] || {})[key];
    const t = de(id) !== undefined ? de(id) : de("es");
    return t === undefined ? key : fillIn(t, data);
  };
  L.t = (key, data) => L.at(L.current, key, data);
  // The same function as `L.t`, but for a given language (e.g. the game's, for what is sent to the AI).
  L.textsIn = (id) => (key, data) => L.at(id, key, data);

  // The same text in every language. To recognize something the app wrote in a game while it was used in another one.
  L.everyone = (key, data) => L.AVAILABLE.map((x) => L.at(x.id, key, data));

  // A name or a phrase between the quotes of that language.
  L.quotes = (text) => L.t("language.quoted", { text });

  // How decimals and short dates are written. `region`: undefined is the browser's own.
  L.decimal = (n) => (L.current === "es" ? String(n).replace(".", ",") : String(n));
  L.region = () => (L.current === "es" ? "es-AR" : undefined);

  // Sets the texts of what is written in the HTML: `data-t` (the content) and `data-t-title`, `data-t-placeholder`…
  // (that attribute), each with its key. With the whole page, it also states its language: index.html comes with «en».
  const ATTRIBUTES = ["title", "placeholder", "aria-label"];
  L.apply = function (root) {
    if (root.documentElement) root.documentElement.lang = L.current;
    for (const el of root.querySelectorAll("[data-t]")) el.textContent = L.t(el.getAttribute("data-t"));
    for (const a of ATTRIBUTES) for (const el of root.querySelectorAll("[data-t-" + a + "]")) el.setAttribute(a, L.t(el.getAttribute("data-t-" + a)));
  };

  // `initialLanguage` is set by the test page, which does not depend on the browser's settings.
  L.current = L.recognize(N.initialLanguage) || savedValue() || L.fromBrowser(navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]);

  N.language = L;
})(Narrador);
