// The shortcuts bar: a menu for each pack, the pinned ones and their filter.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const { savePreferences } = N.appPreferences;
  const { packOf, shortName, titleAttribute, descHtml } = N.textView;
  const { buildHints } = N.hintsView;
  const { intentOf, listOfMark } = N.intentTag;
  const { launchAction } = N.rolling;

  // «Roll more words» from the hints: the main NPC (or whatever it is) is passed as a parameter if the roll allows it.
  function hintsRollMore(shortcutId, entryId) {
    const e = App.game.journalEntry(entryId);
    const a = App.content.interprete.atajos[shortcutId];
    if (!e || !a) return;
    const d = buildHints(e);
    const extra = {};
    const intent = a.intencion ? intentOf(a.intencion) : null;
    if (d.principal && intent) {
      for (const [k, def] of Object.entries(intent.parametros || {})) if (def.mencion && listOfMark(def.mencion) === d.principal.lista) extra[k] = d.principal.nombre;
    }
    launchShortcut(shortcutId, extra);
  }

  // ---------- Shortcuts: one menu per pack, plus those pinned to the bar ----------

  function shortcutKey(a) {
    return a.paquete + ":" + a.texto;
  }

  function shortcutDescription(a) {
    const it = a.intencion ? intentOf(a.intencion) : null;
    return a.descripcion || (it && (it.descripcion || it.texto)) || "";
  }

  // What a shortcut rolls (it comes from the procedure, see N.rollsOf): the tables and the procedures it uses, in order.
  function shortcutRolls(a) {
    const it = a.intencion ? intentOf(a.intencion) : null;
    const proc = a.procedimiento || (it && it.procedimiento);
    if (!proc) return [];
    try { return N.rollsOf(App.content, proc, App.game ? App.game.datos.opciones : null); } catch (e) { return []; }
  }

  // Unfoldable (closed) below the shortcut; it goes outside its button so that opening it does not launch it.
  function rollsHtml(a) {
    const l = shortcutRolls(a);
    if (!l.length) return "";
    return '<details class="strip"><summary>' + T("app.what_it_rolls", { nL: l.length }) + "</summary><div>" + l.map(sheetRolls).join(" ") + "</div></details>";
  }
  // A chip of «What it rolls»: the tables open in the Tables window; the procedures (dotted border) unfold
  // below what they do and what they roll themselves (see toggleProcRolls).
  function sheetRolls(x) {
    return '<span class="ref-sheet' + (x.tipo === "procedimiento" ? " ref-proc" : " ref-table") + '"' +
      (x.tipo === "procedimiento" ? ' data-see-proc="' + esc(x.id) + '" title="' + T("app.another_procedure_tap_to_see_what_it") + '"' : ' data-open-table="' + esc(x.id) + '" title="' + T("app.see_the_table_2") + '"') + ">" + esc(x.nombre) +
      (x.siempre ? "" : " <em>" + T("app.sometimes") + "</em>") + "</span>";
  }
  function toggleProcRolls(sheet) {
    const id = sheet.dataset.seeProc, box = sheet.parentElement;
    const ya = [...box.children].find((e) => e.classList.contains("strip-sub") && e.dataset.from === id);
    if (ya) { ya.remove(); sheet.classList.remove("open"); return; }
    const p = App.content.procedimientos[id];
    if (!p) return;
    let l = [];
    try { l = N.rollsOf(App.content, id, App.game ? App.game.datos.opciones : null); } catch (e) { l = []; }
    const div = document.createElement("div");
    div.className = "strip-sub";
    div.dataset.from = id;
    div.innerHTML = "<b>" + esc(p.nombre || id) + "</b>" + (p.descripcion ? ": " + descHtml(p.descripcion) : "") +
      "<div>" + (l.length ? l.map(sheetRolls).join(" ") : '<span class="muted">' + T("app.it_doesnt_roll_on_any_table") + "</span>") + "</div>";
    // Below the row of chips (or of the last one unfolded), so several levels can be opened.
    box.appendChild(div);
    sheet.classList.add("open");
  }

  function rollsText(a) {
    const l = shortcutRolls(a);
    return l.length ? T("app.rolls_2") + " " + l.map((x) => x.nombre + (x.siempre ? "" : " " + T("app.sometimes_2"))).join(" · ") : "";
  }

  // Tooltip when hovering over a button of the bar: the description and what it rolls.
  function shortcutTitle(a) {
    return [shortcutDescription(a), rollsText(a)].filter(Boolean).join("\n\n");
  }

  // Keys of the pinned shortcuts. As long as the player has not chosen any, those the pack marks as featured.
  function fixedKeys() {
    if (Array.isArray(App.prefs.favoritos)) return App.prefs.favoritos;
    return App.content.interprete.atajos.filter((a) => a.destacado).map(shortcutKey);
  }

  function closeMenus(except) {
    for (const m of document.querySelectorAll(".menu-shortcuts[open]")) if (m !== except) m.open = false;
  }

  // Group of a shortcut in the «View by group»: the one the player chose (preference of this browser; "" = Others)
  // or, if they did not choose, the `grupo` declared by the pack. Without any: "" (shown as «Others»).
  const OTHERS_NAME = T("app.others");

  function shortcutGroup(a) {
    const m = App.prefs.gruposAtajos;
    const k = shortcutKey(a);
    if (m && Object.prototype.hasOwnProperty.call(m, k)) return m[k];
    return a.grupo || "";
  }

  function shortcutsView() {
    return App.prefs.vistaAtajos === "grupos" ? "grupos" : "fuente";
  }

  // A shortcut inside a menu. `origin`: in the view by group, which pack it comes from.
  function shortcutItem(a, i, fixedValue, origin) {
    const move = App.moving === i;
    return '<div class="item"><button type="button" data-shortcut="' + i + '"><span>' + esc(a.texto) +
      (origin ? ' <em class="origin">' + esc(shortName(a.paquete)) + "</em>" : "") + "</span><small>" + descHtml(shortcutDescription(a)) + "</small></button>" +
      '<button type="button" class="pin' + (fixedValue ? " active" : "") + '" data-pin="' + i + '" aria-pressed="' + fixedValue + '" title="' +
      (fixedValue ? T("app.remove_from_the_bar") : T("app.pin_to_the_bar_one_click_away")) + '">' + (fixedValue ? "★" : "☆") + "</button>" +
      '<button type="button" class="pin' + (move ? " active" : "") + '" data-move="' + i + '" aria-pressed="' + move + '" title="' + T("app.change_group") + '">⇄</button></div>' + rollsHtml(a) +
      (move ? groupSelector(a, i) : "");
  }

  // Dropdown to move a shortcut to another group (an existing one, «Others», a new one or the pack's original one).
  function groupSelector(a, i) {
    const shortcuts = App.content.interprete.atajos;
    const names = [];
    for (const x of shortcuts) { const g = shortcutGroup(x); if (g && !names.includes(g)) names.push(g); }
    if (a.grupo && !names.includes(a.grupo)) names.push(a.grupo);
    const current = shortcutGroup(a);
    const m = App.prefs.gruposAtajos;
    const changed = !!m && Object.prototype.hasOwnProperty.call(m, shortcutKey(a));
    const op = (v, t, sel) => '<option value="' + esc(v) + '"' + (sel ? " selected" : "") + ">" + esc(t) + "</option>";
    let h = names.map((g) => op("g:" + g, g, g === current)).join("") + op("otros", T("app.no_group", { OTHERS_NAME: OTHERS_NAME }), !current) + op("nuevo", T("app.new_group"), false);
    if (changed) h += op("orig", T("app.back_to_the_original", { group: (a.grupo || OTHERS_NAME) }), false);
    return '<div class="move"><label>' + T("app.group") + ' <select data-move-sel="' + i + '" aria-label="' + T("app.group_of", { text: esc(a.texto) }) + '">' + h + "</select></label></div>";
  }

  function renderShortcuts(isOpen) {
    if (isOpen === undefined) isOpen = App.menuOpen;
    const shortcuts = App.content.interprete.atajos;
    const pinnedKeys = fixedKeys();
    const fixedOnes = pinnedKeys.map((k) => shortcuts.findIndex((a) => shortcutKey(a) === k)).filter((i) => i >= 0);
    const view = shortcutsView();
    let h = fixedOnes.map((i) => '<button type="button" data-shortcut="' + i + '"' + titleAttribute(shortcutTitle(shortcuts[i])) + ">" + esc(shortcuts[i].texto) + "</button>").join("");
    const menus = new Map(); // key of the menu → { title, tip, indices }
    const putIn = (key, title, tip, i) => {
      if (!menus.has(key)) menus.set(key, { titulo: title, tip, indices: [] });
      menus.get(key).indices.push(i);
    };
    shortcuts.forEach((a, i) => {
      if (view === "grupos") { const g = shortcutGroup(a); putIn("g:" + g, g || OTHERS_NAME, g ? T("app.group_2", { g }) : T("app.shortcuts_without_a_group"), i); }
      else { const d = packOf(a.paquete); putIn("f:" + a.paquete, shortName(a.paquete), (d && d.nombre) || a.paquete, i); }
    });
    // By group, «Others» goes at the end.
    const keys = [...menus.keys()];
    if (view === "grupos" && menus.has("g:")) { keys.splice(keys.indexOf("g:"), 1); keys.push("g:"); }
    if (fixedOnes.length && menus.size) h += '<span class="separator" aria-hidden="true"></span>';
    for (const key of keys) {
      const m = menus.get(key);
      h += '<details class="menu-shortcuts" data-menu="' + esc(key) + '"' + (key === isOpen ? " open" : "") + '><summary title="' + esc(m.tip) + '">' + esc(m.titulo) + '</summary><div class="menu">';
      // Filter of the menu: it leaves only the options with those words (in the name, the group, the description or what it rolls).
      h += '<input type="search" class="menu-filter" data-menu-filter placeholder="' + T("app.filter_e_g_place", { title: esc(m.titulo) }) + '" aria-label="' + T("app.filter_the_options_of", { title: esc(m.titulo) }) +
        '" autocomplete="off" value="' + esc((App.menuFilters || {})[key] || "") + '">';
      // In the view by source, the guide and the tutorials of the pack are one click away, above its options.
      if (view === "fuente" && key.indexOf("f:") === 0 && N.help.hasHelp(key.slice(2))) {
        h += '<div class="item-guide"><button type="button" data-help-op="guia" data-help-v="' + esc(key.slice(2)) + '" title="' + T("app.how_to_use_this_tool_examples_to") + '">' + T("app.guide_and_tutorials_of", { title: esc(m.titulo) }) + "</button></div>";
      }
      let group = null;
      // By source, the options of the same group go together even if the pack declares them apart
      // (otherwise, a group appeared twice, e.g. «Settlement» in Exploration). The order of the first one of each group is respected.
      let indices = m.indices;
      if (view === "fuente") {
        const order = [];
        for (const i of m.indices) { const g = shortcuts[i].grupo || ""; if (!order.includes(g)) order.push(g); }
        indices = m.indices.slice().sort((x, y) => order.indexOf(shortcuts[x].grupo || "") - order.indexOf(shortcuts[y].grupo || "") || m.indices.indexOf(x) - m.indices.indexOf(y));
      }
      for (const i of indices) {
        // By source, the pack's `grupo` separates the options inside the menu; by group, the menu is already the group.
        if (view === "fuente") {
          if (shortcuts[i].grupo && shortcuts[i].grupo !== group) h += '<div class="group">' + esc(shortcuts[i].grupo) + "</div>";
          group = shortcuts[i].grupo || null;
        }
        h += '<div class="op" data-filter="' + esc(shortcutFilterText(shortcuts[i])) + '">' + shortcutItem(shortcuts[i], i, fixedOnes.includes(i), view === "grupos") + "</div>";
      }
      h += '<p class="empty empty-filter" data-empty-filter hidden>' + T("app.no_option_in_this_menu_matches_try") + "</p>";
      h += "</div></details>";
    }
    if (shortcuts.length) {
      h += '<span class="shortcuts-view" role="group" aria-label="' + T("app.how_the_menus_are_organized") + '"><span>' + T("app.view_by") + "</span>" +
        [["fuente", T("app.source"), T("app.one_menu_per_pack")], ["grupos", T("app.groups"), T("app.one_menu_per_group_bringing_together")]].map(([v, t, tip]) =>
          '<button type="button" data-shortcuts-view="' + v + '" class="' + (v === view ? "active" : "") + '" aria-pressed="' + (v === view) + '" title="' + tip + '">' + t + "</button>").join("") + "</span>";
      // Lens: it opens a box to search for an option of the menus or a table by name.
      const bm = App.menuSearch || {};
      h += '<span class="search-menu"><button type="button" data-search-menu class="lens' + (bm.abierto ? " active" : "") + '" aria-pressed="' +  !!bm.abierto +
        '" title="' + T("app.search_for_a_menu_option_or_a") + '" aria-label="' + T("app.search_for_an_option_or_table") + '">🔍</button>' +
        (bm.abierto ? '<input type="search" data-search-menu-field placeholder="' + T("app.search_option_or_table") + '" aria-label="' + T("app.search_option_or_table_2") + '" autocomplete="off" value="' + esc(bm.q || "") + '">' +
          '<div class="menu-found" data-menu-found' + (bm.q && bm.q.trim() ? "" : " hidden") + ">" + foundInMenuHtml(bm.q || "") + "</div>" : "") + "</span>";
    }
    $("#shortcuts").innerHTML = h;
    for (const c of document.querySelectorAll("#shortcuts [data-menu-filter]")) if (c.value) applyMenuFilter(c);
    if (App.menuSearch && App.menuSearch.focusOn) { App.menuSearch.focusOn = false; const c = $("#shortcuts [data-search-menu-field]"); if (c) c.focus(); }
  }

  // Text searched by the filter of a menu: name, group (that of the player and that of the pack), description
  // (without the marks [[ ]]) and the names of what it rolls. Already normalized.
  function shortcutFilterText(a) {
    const parts = [a.texto, shortcutGroup(a), a.grupo || "", shortcutDescription(a).replace(/\[\[|\]\]/g, "")];
    for (const x of shortcutRolls(a)) parts.push(x.nombre);
    return U.normalizeText(parts.join(" "));
  }

  // Do all the words of `q` start some word of `text`? (like the lens: «lug» finds «lugar» and «lugares»).
  function matchesFilter(q, text) {
    const words = U.normalizeText(q || "").split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const ws = U.normalizeText(text || "").split(/[^a-z0-9ñ]+/).filter(Boolean);
    return words.every((p) => ws.some((w) => w.startsWith(p)));
  }

  // Hides the options of the menu that do not match what is written in its filter, and the group titles left empty.
  function applyMenuFilter(field) {
    const menu = field.closest(".menu"), det = field.closest(".menu-shortcuts");
    if (!menu) return;
    const q = field.value;
    const filters = App.menuFilters || (App.menuFilters = {});
    if (det && det.dataset.menu) { if (q.trim()) filters[det.dataset.menu] = q; else delete filters[det.dataset.menu]; }
    let anyOne = false, group = null, inGroup = false;
    const closeGroup = () => { if (group) group.hidden = !inGroup; };
    for (const el of menu.children) {
      if (el.classList.contains("group")) { closeGroup(); group = el; inGroup = false; }
      else if (el.classList.contains("op")) {
        const ve = matchesFilter(q, el.dataset.filter);
        el.hidden = !ve;
        if (ve) { anyOne = true; inGroup = true; }
      }
    }
    closeGroup();
    const isEmpty = menu.querySelector("[data-empty-filter]");
    if (isEmpty) isEmpty.hidden = anyOne;
  }

  // Results of the lens: options of the menus (name, group or description) and tables (name, topic or synonyms),
  // with the words written at the start of some word of the text.
  function foundInMenuHtml(q) {
    const words = U.normalizeText(q).split(/\s+/).filter(Boolean);
    if (!words.length) return "";
    const matches = (text) => { const ws = U.normalizeText(text).split(/[^a-z0-9ñ]+/).filter(Boolean); return words.every((p) => ws.some((w) => w.startsWith(p))); };
    const shortcuts = App.content.interprete.atajos;
    const ops = [];
    shortcuts.forEach((a, i) => { if (matches([a.texto, shortcutGroup(a) || ""].join(" "))) ops.push('<li><button type="button" data-shortcut="' + i + '">' + esc(a.texto) + ' <small class="muted">' + T("app.menu", { shortName: esc(shortName(a.paquete)) }) + "</small></button></li>"); });
    const tabs = Object.values(App.content.tablas).filter((t) => matches([t.nombre, t.grupo || "", ...(t.sinonimos || [])].join(" ")))
      .map((t) => '<li><button type="button" data-roll-table-menu="' + esc(t.id) + '">' + esc(t.nombre) + (t.grupo ? ' <small class="muted">' + T("app.table", { group: esc(t.grupo) }) + "</small>" : ' <small class="muted">' + T("app.table_2") + "</small>") + "</button></li>");
    const everyone = ops.concat(tabs);
    if (!everyone.length) return '<p class="empty">' + T("app.nothing_matches_2") + "</p>";
    return "<ul>" + everyone.slice(0, 30).join("") + "</ul>" + (everyone.length > 30 ? '<p class="muted"><small>' + T("app.and_more_type_something_more_precise", { x: (everyone.length - 30) }) + "</small></p>" : "");
  }

  function toggleMenuSearch() {
    const bm = App.menuSearch || (App.menuSearch = { abierto: false, q: "" });
    bm.abierto = !bm.abierto;
    if (!bm.abierto) bm.q = "";
    bm.focusOn = bm.abierto;
    closeMenus();
    renderShortcuts();
  }

  // Launches a shortcut as if its button had been tapped. `extra`: values of parameters added to those of the shortcut
  // (e.g. the NPC about whom more words are rolled from the «Hints»).
  function launchShortcut(i, extra) {
    launchAction(App.content.interprete.atajos[i], extra);
  }

  function togglePinned(i) {
    const a = App.content.interprete.atajos[i];
    const key = shortcutKey(a);
    const pinnedKeys = fixedKeys().slice();
    const j = pinnedKeys.indexOf(key);
    if (j >= 0) pinnedKeys.splice(j, 1); else pinnedKeys.push(key);
    App.prefs.favoritos = pinnedKeys;
    savePreferences();
    renderShortcuts();
  }

  function changeShortcutsView(v) {
    App.prefs.vistaAtajos = v === "grupos" ? "grupos" : "fuente";
    App.moving = null;
    App.menuOpen = null;
    savePreferences();
    renderShortcuts();
  }

  // Moves a shortcut to another group. `v`: value of the dropdown (g:<name> | otros | nuevo | orig).
  function moveShortcut(i, v) {
    const a = App.content.interprete.atajos[i];
    if (!a) return;
    const k = shortcutKey(a);
    const m = Object.assign({}, App.prefs.gruposAtajos);
    if (v === "orig") delete m[k];
    else if (v === "otros") m[k] = "";
    else if (v === "nuevo") {
      const n = (prompt(T("app.name_of_the_new_group")) || "").trim();
      if (!n) { renderShortcuts(); return; }
      m[k] = n;
    } else if (v.startsWith("g:")) m[k] = v.slice(2);
    // Same as that of the pack: there is no need to save it.
    if (Object.prototype.hasOwnProperty.call(m, k) && m[k] === (a.grupo || "")) delete m[k];
    App.prefs.gruposAtajos = m;
    App.moving = null;
    savePreferences();
    renderShortcuts();
  }

  function chipsAxis() {
    const ref = App.content.interprete.fichas;
    if (!ref) return null;
    const [t, e] = ref.split(".");
    const table = App.content.tablas[t];
    return table && table.ejes ? table.ejes.find((x) => x.id === e) || null : null;
  }

  // Help button with the shortcuts of the axis declared by the pack (e.g. the likelihood).
  function renderChips() {
    const box = $("#sheets");
    if (!chipsAxis()) { box.hidden = true; box.innerHTML = ""; return; }
    box.innerHTML = '<button type="button" data-action="ayuda" title="' + T("app.shortcuts_and_conventions") + '">?</button>';
    box.hidden = false;
  }

  function renderInputHelp() {
    $("#entry-text").placeholder = T("app.question_or_action_tap_to_see_the");
  }

  N.shortcutsView = { hintsRollMore, toggleProcRolls, closeMenus, renderShortcuts, applyMenuFilter, foundInMenuHtml,
    toggleMenuSearch, launchShortcut, togglePinned, changeShortcutsView, moveShortcut, renderChips, renderInputHelp };
})(Narrador);
