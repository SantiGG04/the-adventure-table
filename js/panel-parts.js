// What each part of the panel uses: its foldable section, and whether something matches what is searched for.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const esc = U.escapeHtml;
  const App = N.app;
  const { titleAttribute } = N.textView;
  const { levelText, chosenSeveral, visibleName } = N.sheetFields;

  // ---------- Panel search ----------
  // A single box at the top of the panel: it leaves in view only what matches in all the lists and in the Context notes.
  // Several words = all of them have to be there (ignoring case and accents). The marks @ # ! at the start are ignored.

  function searchWords() {
    return U.normalizeText(App.search || "").split(/\s+/).map((p) => p.replace(/^[@#!%]+/, "")).filter(Boolean);
  }

  function matchesSearch(text, words) {
    const t = U.normalizeText(text);
    return words.every((p) => t.includes(p));
  }

  // All the text of a list item worth searching: name with code, notes, fields (already with the name of
  // what they point to), log and names of the items of other lists that point to it (e.g. the NPCs of a place).
  function itemSearchText(list, it, fields, extra) {
    const parts = [visibleName(list, it), N.Game.notesText(it)];
    for (const [ck, cd] of fields) {
      let v = (it.campos || {})[ck];
      if (cd.tipo === "relaciones") {
        for (const [id, nv] of Object.entries(U.isObject(v) ? v : {})) {
          for (const l of cd.listas || []) { const o = App.game.list(l).find((x) => x.id === id); if (o) { parts.push(o.nombre, levelText(cd, String(nv))); break; } }
        }
        continue;
      }
      if (v === undefined || v === null || v === "") v = cd.defecto;
      if (v === undefined || v === null || v === "") continue;
      if (cd.tipo === "varios") {
        for (const x of chosenSeveral(cd, v)) parts.push(x.el.nombre);
      } else if (cd.tipo === "lista") {
        const o = App.game.list(cd.lista).find((x) => x.id === v);
        if (o) parts.push(visibleName(cd.lista, o));
      } else if (cd.tipo === "texto") parts.push(v);
      else { const o = (cd.valores || []).find((x) => x.id === v); parts.push(o ? o.texto : v); }
    }
    for (const r of it.registro || []) parts.push(r.texto);
    return parts.concat(extra || []).join(" ");
  }

  // Foldable section of the panel. The browser remembers which ones the player folded.
  // With `forced` (active search) it is shown open without touching what is remembered.
  function panelSection(key, title, content, op) {
    const collapsedOnes = App.prefs.plegadas || {};
    const collapsedOne = !op.forced && (key in collapsedOnes ? collapsedOnes[key] : !!op.collapsedOne);
    // Each section can be opened next to the journal (⤢), more comfortable with long lists.
    (App.sections = App.sections || {})[key] = { titulo: title, content: content };
    const color = App.colorsPanel && App.colorsPanel[key];
    return '<details class="section ' + (op.cls || "") + '" data-section="' + esc(key) + '" data-folded="' +  !!op.collapsedOne + '"' + (color ? ' style="--sec:' + color + '"' : "") + (op.forced ? ' data-forced="1"' : "") + (collapsedOne ? "" : " open") + ">" +
      "<summary" + titleAttribute(op.titulo) + "><h2>" + title + "</h2>" + (op.resumen ? '<span class="summary">' + op.resumen + "</span>" : "") +
      (op.mapa ? '<button type="button" class="map-head" data-map="' + esc(op.mapa.lista) + '" data-map-head="1" title="' + T("app.see_the_hexes_on_a_map", { text: esc(op.mapa.texto) }) + '" aria-label="' + esc(op.mapa.texto) + '">🗺</button>' : "") +
      (op.tachados ? (() => {
        const t = op.tachados, howMany = t.n === 1 ? T("app.the_crossed_out_one") : T("app.the_crossed_out", { n: t.n });
        const txt = (t.hiddenOnes ? T("app.show") + " " : T("app.hide") + " ") + howMany;
        // An eye (open: they are seen; crossed out: they are hidden), drawn in the color of the text like the + and the ⤢.
        const eye = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + (t.hiddenOnes ? '<line x1="3" y1="3" x2="21" y2="21"/>' : "") + "</svg>";
        return '<button type="button" class="crossed-btn' + (t.hiddenOnes ? " hidden" : "") + '" data-crossed-list="' + esc(t.lista) + '" title="' + esc(txt) + '" aria-label="' + esc(txt) + '" aria-pressed="' + t.hiddenOnes + '">' + eye + "</button>";
      })() : "") +
      (op.agregar ? '<button type="button" class="add-btn" data-add-list="' + esc(op.agregar) + '" title="' + T("app.add_an_element") + '" aria-label="' + T("app.add_an_element_to", { key: esc(key) }) + '">+</button>' : "") +
      '<button type="button" class="expand" data-expand="' + esc(key) + '" title="' + T("app.open_next_to_the_journal") + '" aria-label="' + T("app.open_next_to_the_journal_2", { key: esc(key) }) + '">⤢</button></summary>' +
      content + "</details>";
  }

  N.panelParts = { searchWords, matchesSearch, itemSearchText, panelSection };
})(Narrador);
