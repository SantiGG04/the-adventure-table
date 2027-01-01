// The action buttons of a sheet, and what each one does. They are also used by the map and the plans.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const esc = U.escapeHtml;
  const App = N.app;
  const { plainDesc, descHtml } = N.textView;
  const { withEffectiveFields } = N.sheetFields;
  const { dungeonNameIn } = N.placePlans;

  // Rolls suggested on the sheet (the list's `acciones`, requested by the player): buttons that run an intent or a
  // procedure with this item already chosen. `si` (expression with `el`, the item with its fields) decides on which sheets it appears.
  // They also see `aqui` (it is where you are on the map) and `ultimo` (it is the last one mentioned of its list, e.g. the conflict in progress).
  function sheetActions(list, el) {
    const def = App.content.estado.listas[list];
    const isLast = !!el && (App.game.last(list) || {}).id === el.id;
    const ctx = { el: withEffectiveFields(list, el), aqui: App.game.location(list) === el, ultimo: isLast, mazmorra: dungeonNameIn(list, el) };
    return ((def && def.acciones) || []).map((a, i) => [a, i]).filter(([a]) => {
      if (!a.si) return true;
      try { return !!N.expressions.evaluate(a.si, ctx); } catch (e) { return false; }
    }).map(([a, i]) => [a, i, isMain(a, ctx)]);
  }
  // Does the button of an action go in orange (recommended now)? `principal` is true/false or a condition, with the same
  // context as `si` (e.g. «Explore» only if the hex has no feature yet). Several can go in orange, or none.
  function isMain(a, ctx) {
    if (a.secundaria) return false;
    if (typeof a.principal === "string") { try { return !!N.expressions.evaluate(a.principal, ctx); } catch (e) { return false; } }
    return a.principal === true;
  }
  function renderSheetActions(list, el) {
    const l = sheetActions(list, el);
    if (!l.length) return "";
    // `con_nota` in some action (e.g. «Advance +1» of a thread): a text box below the buttons; what is written
    // reaches those actions as `entrada.nota` (the text of `con_nota` is what is seen in the empty box).
    const withNote = l.map(([a]) => a.con_nota).find(Boolean);
    // The title is given by the list (`acciones_titulo`, e.g. «Suggested rolls»); otherwise, «Actions» (not all the buttons roll something).
    const def = App.content.estado.listas[list];
    return '<h3>' + esc((def && def.acciones_titulo) || T("app.actions")) + '</h3><div class="sheet-actions-box"><p class="sheet-actions">' + l.map(([a, i, pr]) =>
      '<button type="button"' + (pr ? ' class="primary"' : "") + ' data-sheet-action="' + i + '" data-list="' + esc(list) + '" data-id="' + esc(el.id) + '" title="' + esc(plainDesc(a.descripcion)) + '">' + esc(a.texto) + "</button>").join(" ") + "</p>" +
      (withNote ? '<textarea class="action-note" rows="2" data-action-note placeholder="' + esc(typeof withNote === "string" ? withNote : T("app.note_optional")) + '" aria-label="' + T("app.note_for_the_button") + '"></textarea>' : "") + "</div>" +
      whatEachDoes(l.map(([a]) => a));
  }
  // Below the buttons of a sheet, a «? What each one does» that unfolds the `texto` and the `descripcion` of each one
  // (requested by the player: the little tooltip on hover goes unnoticed, and on a touch screen it does not appear). Open or closed,
  // it stays the same on all the sheets while the app is open.
  function whatEachDoes(buttons) {
    const l = buttons.filter((b) => b && b.descripcion);
    if (!l.length) return "";
    return '<details class="what-it-does"' + (App.whatItDoesOpen ? " open" : "") + "><summary>" + T("app.what_each_one_does") + "</summary><ul>" +
      l.map((b) => "<li><b>" + esc(b.texto || b.procedimiento || "") + "</b>: " + descHtml(b.descripcion) + "</li>").join("") + "</ul></details>";
  }
  document.addEventListener("toggle", (e) => {
    if (e.target && e.target.classList && e.target.classList.contains("what-it-does")) App.whatItDoesOpen = e.target.open;
  }, true);

  N.sheetActions = { sheetActions, isMain, renderSheetActions, whatEachDoes };
})(Narrador);
