// Events of writing and of the shortcuts bar and the panel: text boxes, tags, menus and dropdowns.
// The order in which these files connect their events (see `connectEvents`, in js/app.js) matters: do not change it.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const $ = (s, r) => (r || document).querySelector(s);
  const App = N.app;
  const { savePreferences } = N.appPreferences;
  const { applyShow, fieldSelect, freeValue } = N.sheetFields;
  const { renderInterpretation, changeIntent } = N.intentTag;
  const { keepWritten, usePanel } = N.journalView;
  const { rollPending, send, reinterpret, resolveWithIntent, answer } = N.rolling;
  const { closeMenus, applyMenuFilter, moveShortcut } = N.shortcutsView;
  const { renderPanel } = N.panelView;

  function connectTyping() {
    const entry = $("#entry-text");
    // What is written on the sheet open at the side is marked «unsaved» (so as not to lose it on repainting).
    const markDirty = (ev) => {
      const f = ev.target && ev.target.form;
      if (f && f.closest("#side-content")) f.dataset.dirty = "1";
    };
    document.addEventListener("input", markDirty);
    document.addEventListener("change", markDirty);
    // A box with a note that is also somewhere else (sheet, scene note, journal): when its text changes, a
    // notice below says where else it changes on saving. If it goes back to the text from before, it goes away.
    document.addEventListener("input", (ev) => {
      const t = ev.target;
      if (!t || !t.matches || !t.matches("textarea[data-notice]")) return;
      let c = t.nextElementSibling && t.nextElementSibling.classList.contains("shared-notice") ? t.nextElementSibling : null;
      if (!c) {
        c = document.createElement("small");
        c.className = "shared-notice";
        c.setAttribute("role", "status");
        t.insertAdjacentElement("afterend", c);
      }
      c.textContent = "⚠ " + t.dataset.notice;
      c.hidden = t.value === t.defaultValue;
    });

    // Text boxes without a scroll bar: they grow with the text (the rows of `rows` are left as the minimum height).
    // The entry box and the pack editor are left out (its long tables are better seen with a bar).
    const AUTO_HEIGHT_EXCLUDED = "#entry-text, .ed-field textarea, #ed-paste, #ed-adv-text";
    const seenWidth = new WeakMap();
    const fitHeight = (t) => {
      if (!t.isConnected || t.matches(AUTO_HEIGHT_EXCLUDED) || !t.offsetParent) return;
      // When it is shrunk for an instant to measure it, what contains it can jump: where it was is kept.
      const shifted = [];
      for (let p = t.parentElement; p; p = p.parentElement) if (p.scrollTop) shifted.push([p, p.scrollTop]);
      const cs = getComputedStyle(t);
      const edges = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
      t.style.height = "auto";
      t.style.height = t.scrollHeight + edges + "px";
      shifted.forEach(([p, y]) => { p.scrollTop = y; });
      seenWidth.set(t, t.clientWidth);
    };
    // If the width changes (window, panel) or the box appears (it was hidden), the text is laid out differently: measure again.
    const widthWatcher = typeof ResizeObserver === "function" ? new ResizeObserver((obs) => {
      obs.forEach((o) => { if (seenWidth.get(o.target) !== o.target.clientWidth) fitHeight(o.target); });
    }) : null;
    const setUpAutoHeight = (t) => {
      if (t.matches(AUTO_HEIGHT_EXCLUDED) || t.classList.contains("auto-height")) return;
      t.classList.add("auto-height");
      if (widthWatcher) widthWatcher.observe(t);
      fitHeight(t);
    };
    const findBoxes = (root) => {
      if (root.nodeType !== 1) return;
      if (root.tagName === "TEXTAREA") setUpAutoHeight(root);
      else root.querySelectorAll("textarea").forEach(setUpAutoHeight);
    };
    findBoxes(document.body);
    new MutationObserver((changes) => changes.forEach((c) => c.addedNodes.forEach(findBoxes)))
      .observe(document.body, { childList: true, subtree: true });
    document.addEventListener("input", (ev) => { if (ev.target.tagName === "TEXTAREA") { fitHeight(ev.target); keepWritten(ev.target); } });
    // If the text was changed by the program (without «input»), it is adjusted when touched.
    document.addEventListener("focusin", (ev) => { if (ev.target.tagName === "TEXTAREA") fitHeight(ev.target); });

    // «Other (by hand)…» in a `libre` field: in a form it shows the box next to it; in the panel it asks for it with a prompt
    // (it goes before the other change notices, so the panel saves what was written and not «__otro__»).
    document.addEventListener("change", (ev) => {
      const s = ev.target;
      if (!s || s.tagName !== "SELECT" || !s.dataset.free) return;
      const box = s.parentElement && s.parentElement.querySelector('input[name="' + s.name + '-libre"]');
      if (s.value !== "__otro__") { if (box) box.hidden = true; s.dataset.before = s.value; return; }
      if (box) { box.hidden = false; box.focus(); return; }
      const list = s.dataset.listField, d = list && (((App.content.estado.listas[list] || {}).campos || {})[s.dataset.field]);
      const v = d ? freeValue(d, prompt((d.texto || T("app.value")) + (d.libre === "numero" ? " " + T("app.a_number_greater_than_0", { x: (Number(d.max) > 0 ? T("app.up_to_2", { Number: Number(d.max) }) : "") }) : ":"), "")) : null;
      if (v === null) { s.value = s.dataset.before || ""; ev.stopImmediatePropagation(); return; }
      if (![...s.options].some((o) => o.value === v)) s.add(new Option(v, v), s.options[s.options.length - 1]);
      s.value = v;
      s.dataset.before = v;
    }, true);

    $("#entry-form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      send(false);
    });

    entry.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); send(true); }
      else if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); send(false); }
      if (ev.key === "Escape" && App.interp) { App.interp = null; renderInterpretation(); }
    });
    entry.addEventListener("input", () => {
      if (App.interp && App.interp.textoCompleto !== entry.value.trim()) { App.interp = null; renderInterpretation(); }
    });

    const box = $("#interpretation");
    box.addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.otherIntent !== undefined) { resolveWithIntent(t.value); return; } // «Other…» of the open question
      if (t.dataset.other !== undefined) { // «Other»: the table chosen from the full list
        const q = App.question;
        if (q && t.value) {
          q.aprender[t.value] = { intencion: q.otra.intencion, parametros: { [q.otra.parametro]: t.value } };
          answer(t.value);
        }
        return;
      }
      if (!App.interp) return;
      if (t.dataset.field === "intencion") changeIntent(t.value);
      else if (t.dataset.param) App.interp.parametros[t.dataset.param] = t.value;
    });
    box.addEventListener("input", (ev) => {
      const t = ev.target;
      if (App.interp && t.dataset.param && t.tagName === "INPUT") App.interp.parametros[t.dataset.param] = t.value;
    });
    box.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target.id === "free-answer") { ev.preventDefault(); answer(ev.target.value.trim(), true); }
    });

    // Editable tags of the journal.
    $("#journal").addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.dataset.pend) rollPending(t.dataset.pend, true);
      else if (t.dataset.reinterpret) reinterpret(t.dataset.reinterpret, t.dataset.field === "intencion" ? "intencion" : t.dataset.param, t.value);
    });
    // The text box of a group of buttons (`con_texto`): what was written is remembered in case the journal is repainted.
    // Enter does nothing (the button is still to be chosen: e.g. the likelihood of the exchange).
    $("#journal").addEventListener("input", (ev) => {
      const k = ev.target.dataset && ev.target.dataset.textButtons;
      if (k !== undefined) (App.buttonTexts = App.buttonTexts || {})[k] = ev.target.value;
    });
    $("#journal").addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && ev.target.dataset && ev.target.dataset.textButtons !== undefined) ev.preventDefault();
    });

    // Shortcut menus: one open at a time; they are closed with a click outside or Escape.
    $("#shortcuts").addEventListener("toggle", (ev) => {
      // Only the menus: the unfoldables inside («What it rolls») close nothing.
      if (!ev.target.classList || !ev.target.classList.contains("menu-shortcuts")) return;
      const k = ev.target.dataset && ev.target.dataset.menu;
      const filter = ev.target.querySelector("[data-menu-filter]");
      if (ev.target.open) {
        App.menuOpen = k || null; closeMenus(ev.target);
        // With a mouse, the filter is left ready for typing (on touch screens it is not, so as not to open the keyboard).
        if (filter && window.matchMedia && window.matchMedia("(pointer: fine)").matches) filter.focus({ preventScroll: true });
      } else {
        if (k && App.menuOpen === k) { App.menuOpen = null; App.moving = null; }
        // When it closes, the filter is emptied: when it is opened again all the options are seen.
        if (filter && filter.value) { filter.value = ""; applyMenuFilter(filter); }
      }
    }, true);
    $("#shortcuts").addEventListener("change", (ev) => {
      if (ev.target.dataset && ev.target.dataset.moveSel !== undefined) moveShortcut(Number(ev.target.dataset.moveSel), ev.target.value);
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape") return;
      // Escape in the filter of a menu with something written: first it clears it; another Escape closes the menu.
      if (ev.target.matches && ev.target.matches("[data-menu-filter]") && ev.target.value) { ev.preventDefault(); ev.target.value = ""; applyMenuFilter(ev.target); return; }
      closeMenus();
    });

    // Panel search (with a short wait so as not to redraw on each letter).
    const find = $("#search-panel");
    let searchWait = null;
    find.addEventListener("input", () => {
      clearTimeout(searchWait);
      searchWait = setTimeout(() => { App.search = find.value; renderPanel(); }, 120);
    });

    // Sections of the panel: remember only those the player left different from how they come.
    for (const [zone, si] of [["#panel", true], [".play", false]]) for (const ev of ["click", "touchmove"]) $(zone).addEventListener(ev, () => usePanel(si), { passive: true });
    $("#panel").addEventListener("toggle", (ev) => {
      const s = ev.target.dataset || {};
      if (!s.section || s.forced) return; // those opened by the search do not count as a choice by the player
      const collapsedOnes = Object.assign({}, App.prefs.plegadas);
      const collapsedOne = !ev.target.open;
      if (collapsedOne === (s.folded === "true")) delete collapsedOnes[s.section]; else collapsedOnes[s.section] = collapsedOne;
      App.prefs.plegadas = collapsedOnes;
      savePreferences();
    }, true);

    // Fills in the options of a «lazy» dropdown (see fieldSelect) right before using it.
    const fillLazy = (ev) => {
      const s = ev.target;
      if (!s || !s.dataset || !s.dataset.lazy) return;
      const list = s.dataset.listField, def = App.content.estado.listas[list], cd = def && def.campos[s.dataset.field];
      const el = cd && App.game.list(list).find((x) => x.id === s.dataset.id);
      if (!el) return;
      const tmp = document.createElement("div");
      tmp.innerHTML = fieldSelect(s.dataset.field, cd, (el.campos || {})[s.dataset.field], "", true, { lista: list, id: el.id }, false);
      s.innerHTML = tmp.querySelector("select").innerHTML;
      delete s.dataset.lazy;
    };
    document.addEventListener("change", (ev) => {
      const t = ev.target;
      // Any field of the form can be the one others depend on (e.g. «Type»), whether or not it has a condition of its own.
      if (t && t.name && t.name.indexOf("campo-") === 0) {
        if (t.dataset && t.dataset.infer) t.dataset.touched = "1"; // chosen by hand: it no longer follows the other fields
        const f = t.closest("form"); if (f) applyShow(f);
      }
    });
    document.addEventListener("mousedown", fillLazy, true);
    document.addEventListener("focusin", fillLazy, true);
  }

  N.typingEvents = { connectTyping };
})(Narrador);
