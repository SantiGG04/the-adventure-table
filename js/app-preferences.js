// Reading and saving the preferences of this browser. Which values they take is in js/preferences.js; the window where they are
// changed, in js/options-view.js.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const U = N.utils;
  const App = N.app;

  const PREFERENCES_KEY = "narrador.preferencias";
  const PREFERENCES = { confirmar: false, marcaNota: "//" };

  // ---------- Preferences of the app (of this browser, not of the game) ----------

  function readPreferences() {
    let savedOnes = null;
    try { savedOnes = JSON.parse(N.storage.read(PREFERENCES_KEY)); } catch (e) { /* no storage */ }
    // "#" was the earlier note mark; it was confused with the #places.
    if (U.isObject(savedOnes) && savedOnes.marcaNota === "#") savedOnes.marcaNota = PREFERENCES.marcaNota;
    if (U.isObject(savedOnes) && migrateMyTablesPrefs(savedOnes)) {
      try { N.storage.write(PREFERENCES_KEY, JSON.stringify(savedOnes)); } catch (e) { /* no storage */ }
    }
    return Object.assign({}, PREFERENCES, U.isObject(savedOnes) ? savedOnes : {});
  }

  // My tables («exploracion-variantes») was split up on 2026-12-10: the encounter went to Basic, «Create an NPC» to the NPC pack
  // and the rest to Exploration. The pinned shortcuts (☆), those moved to another group and the folded sections go to their new pack.
  // Returns whether anything changed.
  const MY_TABLES_PACK = { "Encuentro": "basico", "Dificultad": "basico", "Dinámica del encuentro": "basico", "Crear un PNJ": "pnj" };
  function migrateMyTablesPrefs(p) {
    const old = "exploracion-variantes:";
    const newOne = (k) => {
      // The two buttons of Adventures changed their name on 2026-12-30: that of several twists and that of a single one.
      if (typeof k === "string" && k.indexOf("aventuras:") === 0) return k.indexOf("aventuras:Giro de la trama") === 0 ? "aventuras:Giro de la trama (5 giros)" : "aventuras:Giro";
      if (typeof k !== "string" || k.indexOf(old) !== 0) return k;
      const text = k.slice(old.length);
      return (MY_TABLES_PACK[text] || "exploracion") + ":" + text;
    };
    let change = false;
    if (Array.isArray(p.favoritos) && p.favoritos.some((k) => newOne(k) !== k)) {
      const res = [];
      for (const k of p.favoritos) { const n = newOne(k); if (!res.includes(n)) res.push(n); }
      p.favoritos = res;
      change = true;
    }
    if (U.isObject(p.gruposAtajos) && Object.keys(p.gruposAtajos).some((k) => newOne(k) !== k)) {
      const res = {};
      for (const [k, v] of Object.entries(p.gruposAtajos)) { const n = newOne(k); if (!(n in res) || n === k) res[n] = v; }
      p.gruposAtajos = res;
      change = true;
    }
    if (U.isObject(p.plegadas) && "valores:exploracion-variantes" in p.plegadas) {
      if (!("valores:exploracion" in p.plegadas)) p.plegadas["valores:exploracion"] = p.plegadas["valores:exploracion-variantes"];
      delete p.plegadas["valores:exploracion-variantes"];
      change = true;
    }
    return change;
  }

  // Returns whether it could (in the database it is written an instant later: see N.storage.ready).
  function savePreferences() {
    try { N.storage.write(PREFERENCES_KEY, JSON.stringify(App.prefs)); return true; } catch (e) { return false; /* no storage */ }
  }

  N.appPreferences = { readPreferences, savePreferences };
})(Narrador);
