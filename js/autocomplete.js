// The list that helps to complete what is written: mentions (@, #, !, %) and $ commands.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const { commandsStartingWith } = N.commands;
  const { renderFoundTables } = N.tablesView;
  const { applyMenuFilter, foundInMenuHtml, toggleMenuSearch } = N.shortcutsView;

  // ---------- Autocompleting mentions (@NPC, #place, !thread) ----------

  const AC = { el: null, campo: null, desde: 0, items: [], idx: 0, tipos: null };
  // All the text boxes of the game (not those of the pack editor), the box of the buttons (`con_texto`)
  // and the lines of the log: in all of them @NPC, #place, !thread… can be written.
  const AC_FIELDS = "textarea, input[data-text-buttons], input.with-mentions";
  const isAcField = (el) => !!(el && el.matches && el.matches(AC_FIELDS) && !el.closest("#pack-editor"));

  function acClose() {
    if (AC.el) AC.el.hidden = true;
    AC.campo = null;
    AC.items = [];
    AC.onlyTab = false;
  }

  // «>> Title» and «> Title»: it offers the titles of the Context notes. With «>» one is chosen only with Tab or a click
  // (Enter still sends: «> text» is a scene note and must not be overwritten).
  function acContexts(field, text, pos) {
    if (field.id !== "entry-text" || !text.startsWith(">")) return false;
    const m = /^(>>?)(\s?)([^:\n]*)$/.exec(text.slice(0, pos));
    if (!m) return false;
    const q = U.normalizeText(m[3].trim());
    if (m[1] === ">" && m[2] && !q) return false; // just «> »: the scene was already chosen, do not open the list again
    const found = [];
    for (const n of App.game.contextNotes()) {
      const t = String(n.titulo || "").trim();
      if (!t) continue;
      const nt = U.normalizeText(t);
      const order = nt.startsWith(q) ? 0 : nt.split(/\s+/).some((p) => p.startsWith(q)) ? 1 : -1;
      if (order >= 0) found.push({ t, orden: order });
    }
    // Only «>»: besides the Context notes, the open scene («> Scene N: text» = «> text»).
    const esc0 = m[1] === ">" ? App.game.currentScene() : null;
    const sceneText = esc0 && esc0.abierta ? T("app.scene_2", { number: esc0.numero }) : "";
    if (sceneText) {
      const nt = U.normalizeText(sceneText);
      const order = nt.startsWith(q) ? 0 : nt.split(/\s+/).some((p) => p.startsWith(q)) ? 1 : -1;
      if (order >= 0) found.push({ t: sceneText, orden: -1, escena: true });
    }
    if (!found.length || (found.length === 1 && U.normalizeText(found[0].t) === q)) return false;
    found.sort((a, b) => a.orden - b.orden);
    AC.campo = field; AC.desde = 0; AC.items = found.map((h) => h.t); AC.tipos = found.map((h) => h.escena ? T("app.scene_note_2") : "contexto"); AC.idx = 0;
    AC.valores = null;
    AC.startAt = m[1].length + m[2].length; AC.suf = ": "; AC.marca = m[1]; AC.onlyTab = m[1] === ">";
    acRender();
    return true;
  }

  // Shortcuts of the axes (++, --…): they are written as a loose word; they are offered when a word starts with a symbol.
  function acShortcuts(field, text, pos) {
    if (field.id !== "entry-text" || !N.interpreter.availableShortcuts) return false;
    const m = /(^|\s)(\S+)$/.exec(text.slice(0, pos));
    if (!m || !/^[^\p{L}\p{N}]/u.test(m[2]) || /^[>$]/.test(m[2]) || m[2].startsWith(App.prefs.marcaNota || "\u0000")) return false;
    const w = m[2], shortcuts = N.interpreter.availableShortcuts(App.content);
    const keys = Object.keys(shortcuts).filter((k) => k.startsWith(w)).sort((a, b) => a.length - b.length || a.localeCompare(b)).slice(0, 15);
    if (!keys.length || (keys.length === 1 && keys[0] === w)) return false;
    AC.campo = field; AC.desde = pos - w.length; AC.items = keys; AC.tipos = keys.map((k) => shortcuts[k].texto); AC.idx = 0;
    AC.startAt = pos - w.length; AC.suf = " "; AC.marca = ""; AC.onlyTab = true;
    acRender();
    return true;
  }

  // Looks at the text before the cursor: if there is an unclosed mark (@, #…), it proposes the names that start like that.
  function acUpdate(field) {
    if (!App.content || !App.game || field.selectionStart !== field.selectionEnd) return acClose();
    const marks = {};
    for (const [k, d] of Object.entries(App.content.estado.listas)) if (d.mencion) marks[d.mencion] = k;
    const pos = field.selectionStart, text = field.value;
    AC.startAt = AC.suf = AC.marca = undefined; AC.onlyTab = false; AC.valores = null; AC.closedOnes = null;
    if (acContexts(field, text, pos)) return;
    // «$Name» at the start of the message: tables and options of the menus (the name can have spaces).
    if (field.id === "entry-text" && text.startsWith("$") && pos >= 1 && !text.slice(0, pos).includes("\n")) {
      const query = text.slice(1, pos);
      const found = commandsStartingWith(query);
      if (!found.length || (found.length === 1 && U.normalizeText(found[0].nombre) === U.normalizeText(query.trim()))) return acClose();
      AC.campo = field; AC.desde = 0; AC.items = found.map((h) => h.nombre); AC.tipos = found.map((h) => h.tipo); AC.idx = 0;
      return acRender();
    }
    AC.tipos = null;
    let i = pos - 1;
    while (i >= 0 && pos - i <= 41 && text[i] !== "\n" && !marks[text[i]]) i--;
    if (i < 0 || !marks[text[i]] || (i > 0 && /[\p{L}\p{N}]/u.test(text[i - 1]))) {
      if (!acShortcuts(field, text, pos)) acClose();
      return;
    }
    const query = text.slice(i + 1, pos);
    if (/^\s/.test(query)) return acClose();
    const list = marks[text[i]], q = U.normalizeText(query);
    const found = [];
    for (const el of App.game.list(list)) {
      const names = [el.nombre].concat(App.game.aliasesOf ? App.game.aliasesOf(list, el) : []).map((n) => U.normalizeText(String(n)));
      const starts = names.some((n) => n.startsWith(q));
      const contains = !starts && names.some((n) => n.split(/\s+/).some((p) => p.startsWith(q)));
      if (starts || contains) found.push({ nombre: el.nombre, orden: (el.cerrado ? 2 : 0) + (starts ? 0 : 1), cerrado: !!el.cerrado });
    }
    // If it is already written in full (and is the only one), there is no need to keep offering it.
    if (!found.length || (found.length === 1 && U.normalizeText(found[0].nombre) === q)) return acClose();
    found.sort((a, b) => a.orden - b.orden);
    AC.campo = field; AC.desde = i; AC.items = found.map((h) => h.nombre); AC.idx = 0;
    AC.closedOnes = found.map((h) => h.cerrado);
    acRender();
  }

  function acRender() {
    if (!AC.el) {
      AC.el = document.createElement("div");
      AC.el.className = "autocomplete";
      AC.el.setAttribute("role", "listbox");
      // mousedown (and not click) so that the field does not lose the focus.
      AC.el.addEventListener("mousedown", (ev) => {
        const b = ev.target.closest("[data-i]");
        if (!b) return;
        ev.preventDefault();
        AC.idx = Number(b.dataset.i);
        acChoose();
      });
    }
    // Inside a window (modal dialog) the list goes in the window: otherwise, it would be behind it.
    const house = AC.campo.closest("dialog[open]") || document.body;
    if (AC.el.parentNode !== house) house.appendChild(AC.el);
    const mark = AC.marca !== undefined ? AC.marca : AC.campo.value[AC.desde];
    AC.el.innerHTML = AC.items.map((n, k) => '<div role="option" data-i="' + k + '" class="' + (k === AC.idx ? "selected" : "") + (AC.closedOnes && AC.closedOnes[k] ? ' closed" title="' + T("app.crossed_out") : "") + '"><span class="mark">' + esc(mark) + "</span>" + esc(n) + (AC.tipos && AC.tipos[k] ? ' <small class="muted">' + esc(AC.tipos[k]) + "</small>" : "") + "</div>").join("");
    AC.el.hidden = false;
    const r = AC.campo.getBoundingClientRect();
    AC.el.style.left = Math.max(4, r.left) + "px";
    AC.el.style.minWidth = Math.min(r.width, 260) + "px";
    if (r.top > 200) { AC.el.style.top = ""; AC.el.style.bottom = (window.innerHeight - r.top + 2) + "px"; }
    else { AC.el.style.bottom = ""; AC.el.style.top = (r.bottom + 2) + "px"; }
    const act = AC.el.querySelector(".selected");
    if (act) act.scrollIntoView({ block: "nearest" });
  }

  function acChoose() {
    const field = AC.campo, name = AC.items[AC.idx];
    if (!field || name === undefined) return acClose();
    const pos = field.selectionStart;
    const startAt = AC.startAt !== undefined ? AC.startAt : AC.desde + 1;
    let suf = AC.suf !== undefined ? AC.suf : " ";
    let ins = AC.valores ? AC.valores[AC.idx] : name;
    if (ins === "") { ins = " "; suf = ""; } // «Scene N»: «> » is left (scene note)
    field.value = field.value.slice(0, startAt) + ins + suf + field.value.slice(pos);
    const newOne = startAt + ins.length + suf.length;
    field.setSelectionRange(newOne, newOne);
    acClose();
    field.focus();
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function connectAutocomplete() {
    // Capture: it gets ahead of the Enter that sends and the Escape that closes menus.
    document.addEventListener("keydown", (ev) => {
      if (!AC.items.length || ev.target !== AC.campo) return;
      const k = ev.key;
      if (AC.onlyTab && k === "Enter") return; // «> text» and the axis shortcuts: Enter sends anyway
      if (k === "ArrowDown" || k === "ArrowUp") AC.idx = (AC.idx + (k === "ArrowDown" ? 1 : AC.items.length - 1)) % AC.items.length;
      else if (k === "Enter" || k === "Tab") { acChoose(); }
      else if (k === "Escape") acClose();
      else return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (AC.items.length) acRender();
    }, true);
    document.addEventListener("input", (ev) => {
      if (!ev.target.matches) return;
      if (isAcField(ev.target)) acUpdate(ev.target);
      else if (ev.target.matches("[data-search-table]")) renderFoundTables(ev.target);
      else if (ev.target.matches("[data-menu-filter]")) applyMenuFilter(ev.target);
      else if (ev.target.matches("[data-search-menu-field]")) {
        App.menuSearch.q = ev.target.value;
        const box = $("#shortcuts [data-menu-found]");
        if (box) { box.hidden = !ev.target.value.trim(); box.innerHTML = foundInMenuHtml(ev.target.value); }
      }
    });
    // Escape in the lens box closes it.
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && ev.target.matches && ev.target.matches("[data-search-menu-field]")) toggleMenuSearch();
    });
    document.addEventListener("click", (ev) => { if (isAcField(ev.target)) acUpdate(ev.target); else if (!AC.el || !AC.el.contains(ev.target)) acClose(); });
    document.addEventListener("keyup", (ev) => {
      if (isAcField(ev.target) && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(ev.key)) acUpdate(ev.target);
    });
    document.addEventListener("focusout", (ev) => { if (ev.target === AC.campo) acClose(); });
  }

  N.autocomplete = { connectAutocomplete };
})(Narrador);
