// The dialogs and the panel next to the journal: opening, going back, closing, and not losing what was being written.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const $ = (s, r) => (r || document).querySelector(s);
  const App = N.app;
  const { savePreferences } = N.appPreferences;
  const { applyShow } = N.sheetFields;

  // What the player was writing in the journal and has not saved yet (the note of a «Write down in…?», the name of a
  // suggestion, a half-corrected note) is not lost when the journal is drawn again (e.g. they made a roll in
  // between). Each changed box is saved with a key (message, form, field) and is then given back to its new
  // box, only if that box starts from the same text (if what is underneath changed, the new one wins).
  function initialValue(c) {
    if (c.tagName !== "SELECT") return c.defaultValue;
    const o = Array.from(c.options).find((x) => x.defaultSelected) || c.options[0];
    return o ? o.value : "";
  }
  function fieldKeys(root) {
    const seenOnes = {}, res = [];
    root.querySelectorAll("input, textarea, select").forEach((c) => {
      if (c.type === "button" || c.type === "submit" || c.type === "hidden" || c.type === "file") return;
      const ent = c.closest("[data-eid]"), f = c.closest("form");
      const data = (el) => el ? Array.from(el.attributes).filter((a) => a.name.startsWith("data-")).map((a) => a.name + "=" + a.value).join(",") : "";
      let k = (ent ? ent.dataset.eid : "") + "|" + (f ? f.className + "[" + data(f) + "]" : "") + "|" + c.tagName + ":" + (c.name || "") + "[" + data(c) + "]";
      seenOnes[k] = (seenOnes[k] || 0) + 1;
      res.push([k + "#" + seenOnes[k], c]);
    });
    return res;
  }
  function writtenFields(root) {
    const active = document.activeElement, savedOnes = {};
    fieldKeys(root).forEach(([k, c]) => {
      const initial = initialValue(c);
      if (c.value === initial && c !== active) return;
      savedOnes[k] = { valor: c.value, inicial: initial, foco: c === active,
        sel: c === active && typeof c.selectionStart === "number" ? [c.selectionStart, c.selectionEnd] : null };
    });
    return savedOnes;
  }
  function restoreTyped(root, savedOnes) {
    if (!Object.keys(savedOnes).length) return;
    fieldKeys(root).forEach(([k, c]) => {
      const g = savedOnes[k];
      // (If the box was drawn again with what was already typed, all it lacks is the cursor.)
      if (!g || (initialValue(c) !== g.inicial && c.value !== g.valor)) return;
      if (c.tagName === "SELECT" && !Array.from(c.options).some((o) => o.value === g.valor)) return;
      c.value = g.valor;
      if (g.foco) {
        c.focus({ preventScroll: true });
        if (g.sel) try { c.setSelectionRange(g.sel[0], g.sel[1]); } catch (err) { /* field without a selection */ }
      }
    });
  }

  // ---------- Dialogs ----------

  function openDialog(html, onRender) {
    $("#dialog-content").innerHTML = '<button class="close-dialog" data-close-dialog aria-label="' + T("app.close") + '">×</button>' + html;
    const d = $("#dialog");
    if (!d.open) d.showModal();
    if (onRender) onRender($("#dialog-content"));
  }

  function closeDialog() { $("#dialog").close(); }

  // Closes the window and puts the text in the entry box (at the cursor); it leaves selected the first word to complete.
  function insertInInput(text) {
    closeDialog();
    const e = $("#entry-text");
    const startAt = e.selectionStart == null ? e.value.length : e.selectionStart, end = e.selectionEnd == null ? startAt : e.selectionEnd;
    const sep = startAt > 0 && !/\s/.test(e.value[startAt - 1]) ? " " : "";
    e.value = e.value.slice(0, startAt) + sep + text + e.value.slice(end);
    const m = new RegExp(T("app.name_title_text_question")).exec(text);
    const base = startAt + sep.length;
    e.focus();
    if (m) e.setSelectionRange(base + m.index, base + m.index + m[0].length);
    else e.setSelectionRange(base + text.length, base + text.length);
    e.dispatchEvent(new Event("input", { bubbles: true }));
  }

  // ---------- Sheet next to the journal ----------
  // The sheets (and Context, the Connections map and the ⤢ sections) open next to the journal, not in a window:
  // they stay open until the player closes them with ×. «← Back» returns to the earlier view.
  // Each view of the stack: { clave, titulo, reopen }. `reopen()` renders it again (it returns false if it no longer exists).

  function sidePanelOpen() { return !$("#side").hidden; }
  function sidePanelView() { const p = App.side.stack; return sidePanelOpen() ? p[p.length - 1] || null : null; }

  // Forms with unsaved changes: if the view is changed, it asks before losing them.
  function sidePanelDirty() {
    return !!$("#side-content").querySelector("form[data-dirty]:is(#edit-form, #context-form, .add-sheet)");
  }
  function canLeaveSidePanel() {
    return !sidePanelDirty() || confirm(T("app.the_sheet_has_unsaved_changes_leave_it"));
  }

  function openSidePanel(key, title, html, reopen, onRender) {
    const stack = App.side.stack, top = sidePanelView();
    const sameOne = !!top && top.clave === key;
    if (!sameOne && !App.side.refreshing && top && !canLeaveSidePanel()) return;
    if (!sidePanelOpen()) stack.length = 0;   // when it is opened again after closing, the history starts again
    const c = $("#side-content");
    const above = sameOne ? c.scrollTop : App.side.refreshing && top ? top.scroll || 0 : 0;
    if (top && !sameOne && !App.side.refreshing) top.scroll = c.scrollTop;   // to go back to the same place
    // On repainting (or going back), the view replaces the one on top even if it changed (e.g. the chosen note is no longer seen).
    if (sameOne || (App.side.refreshing && top)) Object.assign(top, { clave: key, titulo: title, reopen });
    else { stack.push({ clave: key, titulo: title, reopen }); if (stack.length > 60) stack.shift(); }
    // An open window (e.g. the map, from where the sheet was asked for) is closed, as before when it was replaced by the sheet.
    if (!App.side.refreshing) closeDialog();
    // If the same view is repainted, what was written and not saved is kept (and the focus, if it was in a field).
    const focusState = sameOne && document.activeElement && c.contains(document.activeElement) && document.activeElement.form ? document.activeElement : null;
    const focusKey = focusState && focusState.name ? [formKey(focusState.form, c), focusState.name] : null;
    const savedOnes = sameOne ? Array.from(c.querySelectorAll("form[data-dirty]")).map((f) => ({ clave: formKey(f, c), valores: formValues(f) })) : [];
    // What can be folded and has a name of its own (e.g. the sheet's «Named in») stays open if it was.
    const openOnes = sameOne ? Array.from(c.querySelectorAll("details[class][open]")).map((x) => x.className) : [];
    c.innerHTML = html;
    for (const k of openOnes) { const x = Array.from(c.querySelectorAll("details[class]")).find((y) => y.className === k); if (x) x.open = true; }
    for (const g of savedOnes) {
      const f = Array.from(c.querySelectorAll("form")).find((x) => formKey(x, c) === g.clave);
      if (f) { setFormValues(f, g.valores); f.dataset.dirty = "1"; applyShow(f); }
    }
    c.scrollTop = above;
    showSidePanel(true);
    const back = $("[data-side-back]"), prev = stack[stack.length - 2];
    back.disabled = !prev;
    back.title = prev ? T("app.back_to", { title: prev.titulo }) : T("app.there_is_no_previous_sheet");
    $("#side-extra").innerHTML = "";   // a view's own buttons (e.g. the map): `onRender` puts them back
    if (onRender) onRender(c);
    if (focusKey && !c.contains(document.activeElement)) {
      const f = Array.from(c.querySelectorAll("form")).find((x) => formKey(x, c) === focusKey[0]);
      const field = f && f.elements[focusKey[1]];
      if (field && field.focus) field.focus();
    }
  }

  function showSidePanel(si) {
    $("#side").hidden = !si;
    $("#divider").hidden = !si;
    $(".main").classList.toggle("with-side", si);
    const width = Number(App.prefs && App.prefs.anchoLateral);
    if (width) $(".main").style.setProperty("--side-width", width + "px");
  }

  function setPanelWidth() {
    const width = Number(App.prefs && App.prefs.anchoPanel);
    if (width) $(".main").style.setProperty("--panel-width", width + "px");
  }

  function closeSidePanel() {
    if (!sidePanelOpen() || !canLeaveSidePanel()) return;
    showSidePanel(false);
    App.side.stack.length = 0;
    $("#side-content").innerHTML = "";
    $("#side-extra").innerHTML = "";
  }

  // Goes back to the earlier view; those that no longer exist (e.g. a deleted item) are skipped.
  function sidePanelBack(withoutAsking) {
    const p = App.side.stack;
    if (p.length < 2 || (!withoutAsking && !canLeaveSidePanel())) return;
    p.pop();
    while (p.length) {
      App.side.refreshing = true;   // the earlier view ends up on top of the stack: it is repainted, not added
      App.side.returning = true;
      let ok;
      try { ok = p[p.length - 1].reopen(); } finally { App.side.refreshing = false; App.side.returning = false; }
      if (ok !== false) return;
      p.pop();
    }
    showSidePanel(false);
  }

  // Renders another view in place of the one on top of the stack (without adding it to the history).
  function replaceSidePanel(render) {
    App.side.refreshing = true;
    try { render(); } finally { App.side.refreshing = false; }
  }

  // When the game changes, the open view is repainted (what was written and not saved is kept).
  function refreshSidePanel() {
    const v = sidePanelView();
    if (!v) return;
    App.side.refreshing = true;
    let ok;
    try { ok = v.reopen(); } finally { App.side.refreshing = false; }
    if (ok === false) {
      // What it showed no longer exists (e.g. it was deleted): it goes back to the earlier one or it is closed.
      if (App.side.stack.length > 1) sidePanelBack(true); else { showSidePanel(false); App.side.stack.length = 0; }
    }
  }

  function formKey(f, c) { return f.id || "form#" + Array.from(c.querySelectorAll("form")).indexOf(f); }

  function formValues(f) {
    return Array.from(f.elements).filter((x) => x.name).map((x) => x.type === "checkbox" || x.type === "radio" ? [x.name, x.value, x.checked] : [x.name, null, x.value]);
  }

  function setFormValues(f, values) {
    const usedSoFar = new Map();
    for (const [name, value, datum] of values) {
      if (value !== null) {
        const x = Array.from(f.elements).find((e) => e.name === name && e.value === value);
        if (x) x.checked = datum;
      } else {
        const i = usedSoFar.get(name) || 0;
        usedSoFar.set(name, i + 1);
        const x = Array.from(f.elements).filter((e) => e.name === name)[i];
        if (x) x.value = datum;
      }
    }
  }

  // Dragging the line between the journal and the sheet, or between the sheet (or the journal) and the panel, changes its width
  // (it is remembered in this browser). The column grows to the left: dragging to the left widens it.
  // The journal keeps at least 260 px; the sheet, 240 px; the panel, 224 px.
  function connectDividers() {
    const width = (sel) => { const e = $(sel); return e && !e.hidden ? e.getBoundingClientRect().width : 0; };
    const div = (sel, col, variable, pref, minimum, otherOnes) => {
      const d = $(sel);
      let drag = null;
      d.addEventListener("pointerdown", (ev) => {
        drag = { x: ev.clientX, ancho: $(col).getBoundingClientRect().width, otros: otherOnes() };
        d.setPointerCapture(ev.pointerId);
        d.classList.add("dragging");
        ev.preventDefault();
      });
      d.addEventListener("pointermove", (ev) => {
        if (!drag) return;
        const total = $(".main").getBoundingClientRect().width;
        const a = Math.round(Math.max(minimum, Math.min(total - drag.otros - 260, drag.ancho + drag.x - ev.clientX)));
        $(".main").style.setProperty(variable, a + "px");
        App.prefs[pref] = a;
      });
      const release = () => {
        if (!drag) return;
        drag = null;
        d.classList.remove("dragging");
        savePreferences();
      };
      d.addEventListener("pointerup", release);
      d.addEventListener("pointercancel", release);
    };
    // What the other columns (and the lines) take up while one is dragged.
    div("#divider", "#side", "--side-width", "anchoLateral", 280, () => width("#panel") + 12);
    div("#panel-divider", "#panel", "--panel-width", "anchoPanel", 224, () => (width("#side") ? Math.max(240, width("#side")) + 12 : 6));
  }

  N.sidePanel = { writtenFields, restoreTyped, openDialog, closeDialog, insertInInput, sidePanelOpen, sidePanelView,
    canLeaveSidePanel, openSidePanel, showSidePanel, setPanelWidth, closeSidePanel, sidePanelBack, replaceSidePanel,
    refreshSidePanel, connectDividers };
})(Narrador);
