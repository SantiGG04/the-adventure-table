// The panel with the lists of the game.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = U.escapeHtml;
  const App = N.app;
  const { packOf, shortName, titleAttribute } = N.textView;
  const { selectableFields, panelRelation, effectiveValue, visibleField, visibleName, parentField, fieldSelect,
    barHtml } = N.sheetFields;
  const { searchWords, matchesSearch, itemSearchText, panelSection } = N.panelParts;
  const { openSidePanel } = N.sidePanel;
  const { renderContextSection, contextDialog } = N.contextView;
  const { renderConnectionsSection, connectionsDialog } = N.connectionsView;
  const { runSteps } = N.rolling;

  // − / + of a bar in the panel. If it fills up and the field declares `al_llenarse`, that procedure is run (it leaves its message in the journal).
  // With `al_mover` in the field ({ procedimiento, entrada }), it is not moved here: that procedure is run (it moves it with `avanzar`)
  // with `entrada.lista`, `entrada.id`, `entrada.campo` and `entrada.cuanto` (+1 or −1), plus whatever its `entrada` says.
  function moveBar(list, id, ck, delta) {
    if (App.busy) return;
    const el = App.game.list(list).find((x) => x.id === id);
    const cd = el && ((App.content.estado.listas[list] || {}).campos || {})[ck];
    if (!cd) return;
    const b = N.bar(App.content, list, el, ck);
    const now = Math.max(0, Math.min(b.max, b.valor + delta));
    if (now === b.valor) return;
    const am = cd.al_mover && App.content.procedimientos[cd.al_mover.procedimiento] ? cd.al_mover : null;
    if (am) {
      const name = N.barLabel(App.content, list, el, ck) || cd.texto || ck;
      runSteps(am.procedimiento, Object.assign({ texto: "" }, am.entrada || {}, { lista: list, id, campo: ck, cuanto: delta }), { texto: "", interpretacion: name + (delta > 0 ? " +1" : " −1") });
      return;
    }
    App.game.edit(list, id, { campos: Object.assign({}, el.campos, { [ck]: now }) });
    if (now >= b.max && cd.al_llenarse && App.content.procedimientos[cd.al_llenarse]) {
      runSteps(cd.al_llenarse, { texto: "", lista: list, id, nombre: el.nombre, campo: ck, antes: b.valor, ahora: now, max: b.max }, { texto: "", interpretacion: "" });
    }
  }

  // A section of the panel open next to the journal (⤢). It is updated on its own when the game changes.
  function expandSection(key) {
    if (key === "contexto") { contextDialog(); return; }
    if (key === "conexiones") { connectionsDialog(); return; }
    const s = (App.sections || {})[key];
    if (!s) return false;
    const tmp = document.createElement("div");
    tmp.innerHTML = s.titulo;
    tmp.querySelectorAll(".mark, button").forEach((x) => x.remove());   // without the mark (@) or the «?» button
    openSidePanel("seccion:" + key, (tmp.textContent || key).trim(), '<div class="dlg-section" data-key="' + esc(key) + '"><h2>' + s.titulo + "</h2>" + s.content + "</div>", () => expandSection(key));
  }

  // Colors of the panels of the packs. If the pack declares `color` (#rrggbb) in the list, or in the pack for its values, it is used.
  // Otherwise, the palette is dealt out in order and, when it runs out, it starts again. It is worked out over all the panels (not only the
  // visible ones), so the search does not change the colors.
  const PANEL_PALETTE = ["#7fc4e4", "#f0a060", "#9ed36a", "#e68ac0", "#e0b25a", "#b9a5e8", "#6fd0c0", "#e08a8a"];
  function assignPanelColors(c) {
    const keys = [];
    const pids = new Set(Object.values(c.estado.valores).map((d) => d.paquete));
    for (const pid of pids) { const d = packOf(pid); keys.push(["valores:" + pid, d && d.color]); }
    for (const [k, def] of Object.entries(c.estado.listas)) keys.push(["lista:" + k, def.color]);
    const valid = (x) => typeof x === "string" && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(x);
    const res = {};
    let i = 0;
    for (const [key, declared] of keys) res[key] = valid(declared) ? declared : PANEL_PALETTE[i++ % PANEL_PALETTE.length];
    return res;
  }

  // List with `agrupar` (e.g. the Progress trackers by subtype): the items go in the order of the values of that
  // field, with a thin line with the name of the group (the value's `grupo`, or its `texto`) before each one.
  function renderGrouped(list, def, items, render) {
    const cd = (def.campos || {})[def.agrupar] || {};
    const vals = (cd.valores || []).map((v) => U.isObject(v) ? v : { id: String(v), texto: String(v) });
    const pos = (it) => { const i = vals.findIndex((v) => String(v.id) === effectiveValue(list, it.campos, def.agrupar)); return i < 0 ? vals.length : i; };
    const order = items.map((it, i) => ({ it, i, g: pos(it) })).sort((a, b) => a.g - b.g || a.i - b.i);
    let h = "", prev = null;
    for (const x of order) {
      if (x.g !== prev) {
        const v = vals[x.g];
        h += '<li class="group-separator" aria-hidden="true"><span>' + esc(v ? v.grupo || v.texto || v.id : T("app.others")) + "</span></li>";
        prev = x.g;
      }
      h += render(x.it);
    }
    return h;
  }

  function renderPanel() {
    const c = App.content, p = App.game;
    App.colorsPanel = assignPanelColors(c);
    App.sections = {};
    App.panelMatches = 0;
    const words = searchWords(); // with an active search only the sections with matches are seen
    let h = "";
    h += renderContextSection();
    h += renderConnectionsSection();

    // The values, grouped by the pack that declares them.
    const groups = new Map();
    for (const def of words.length ? [] : Object.values(c.estado.valores)) {
      if (!groups.has(def.paquete)) groups.set(def.paquete, []);
      groups.get(def.paquete).push(def);
    }
    for (const [pid, defs] of groups) {
      let cont = "";
      for (const def of defs) {
        const k = def.id, name = def.texto || k;
        // A value of the dungeon where you are, if there is none or nothing was rolled yet: there is nothing to raise or lower.
        const without = p.withoutValue(k), no = without ? " disabled" : "";
        cont += '<div class="value"><span class="name-value"' + titleAttribute(def.descripcion) + ">" + esc(name) + '</span><div class="counter">' +
          '<button data-value="' + esc(k) + '" data-delta="-1" title="' + T("app.lower_2") + '" aria-label="' + T("app.lower", { name: esc(name) }) + '"' + no + '>−</button>' +
          '<span class="number">' + esc(without ? "—" : p.value(k, def)) + "</span>" +
          '<button data-value="' + esc(k) + '" data-delta="1" title="' + T("app.raise_2") + '" aria-label="' + T("app.raise", { name: esc(name) }) + '"' + no + '>+</button></div></div>';
      }
      const d = packOf(pid);
      h += panelSection("valores:" + pid, esc(shortName(pid)), cont, { cls: "values", titulo: d && d.nombre, collapsedOne: defs.every((x) => x.plegado) });
    }

    for (const [k, def] of Object.entries(c.estado.listas)) {
      // The crossed-out ones go at the end (in each group and among the children), without changing the order of the others.
      const everyone = p.list(k).slice().sort((a, b) => (a.cerrado ? 1 : 0) - (b.cerrado ? 1 : 0));
      // The player can hide the crossed-out ones of each list (button in the header, it is remembered). When searching they are seen anyway.
      const nCrossed = everyone.filter((x) => x.cerrado).length;
      const hiddenOnes = !!nCrossed && !words.length && !!(App.prefs.ocultarTachados || {})[k];
      const items = hiddenOnes ? everyone.filter((x) => !x.cerrado) : everyone;
      const fields = selectableFields(k);
      const parentCk = parentField(k);
      // Other lists that point to this one (e.g. the NPCs that have a place as «Place»): they are shown in each item.
      const pointing = [];
      for (const [k2, def2] of Object.entries(c.estado.listas)) {
        for (const [ck2, cd2] of Object.entries(def2.campos || {})) {
          if (cd2.tipo === "lista" && cd2.lista === k && k2 !== k) pointing.push({ lista: k2, campo: ck2, texto: def2.texto || k2 });
        }
      }
      const pointingNames = (a, it) => p.list(a.lista).filter((x) => !x.cerrado && (x.campos || {})[a.campo] === it.id).map((x) => x.nombre);
      // Search: those that match, plus the places that contain them (so that it is seen where they are).
      let visibleOnes = null;
      if (words.length) {
        visibleOnes = new Set(items.filter((it) => matchesSearch(itemSearchText(k, it, fields, pointing.flatMap((a) => pointingNames(a, it))), words)).map((it) => it.id));
        if (!visibleOnes.size) continue;
        App.panelMatches += visibleOnes.size;
        if (parentCk) {
          for (const id of Array.from(visibleOnes)) {
            let el = items.find((x) => x.id === id);
            const seen = new Set();
            while (el && !seen.has(el.id)) {
              seen.add(el.id);
              el = items.find((x) => x.id === (el.campos || {})[parentCk]);
              if (el) visibleOnes.add(el.id);
            }
          }
        }
      }
      // (The free text fields —e.g. «What it is like»— are not seen in the panel: they are edited on the sheet.)
      const renderItem = (it, visited) => {
        const relPanel = fields.filter(([, cd]) => cd.tipo === "relaciones" && cd.panel_con && cd.panel !== false && !it.cerrado).map(([ck, cd]) => panelRelation(k, it, ck, cd));
        let li = '<li class="' + (it.cerrado ? "closed" : "") + '"><span class="name" data-edit="' + esc(k) + '" data-id="' + esc(it.id) + '" title="' + T("app.edit") + '">' + esc(visibleName(k, it)) + "</span>" +
          fields.filter(([ck, cd]) => cd.tipo === "barra" && cd.panel !== false && !it.cerrado && visibleField(k, ck, it.campos)).map(([ck, cd]) => barHtml(k, it, ck, cd)).join("") +
          relPanel.map((r) => r.sel).join("") +
          fields.filter(([ck, cd]) => cd.tipo !== "varios" && cd.tipo !== "relaciones" && cd.tipo !== "texto" && cd.tipo !== "barra" && cd.panel !== false && !cd.antes_del_nombre && visibleField(k, ck, it.campos)).map(([ck, cd]) => {
            const v = (it.campos || {})[ck];
            const noDatum = (v === undefined || v === null || v === "") && !cd.defecto;
            return fieldSelect(ck, cd, effectiveValue(k, it.campos, ck),'class="field' + (noDatum ? " no-data" : "") + '" data-list-field="' + esc(k) + '" data-id="' + esc(it.id) + '" data-field="' + esc(ck) + '"', true, { lista: k, id: it.id }, items.length > 40);
          }).join("") +
          (def.registro && def.registro.texto ? '<button class="item-log' + ((it.registro || []).length ? "" : " no-data") + '" data-edit="' + esc(k) + '" data-id="' + esc(it.id) + '" title="' + esc(def.registro.texto || T("app.log")) + '">' + ((it.registro || []).length || "+") + " 📖</button>" : "") +
          '<span class="actions"><button data-close="' + esc(k) + '" data-id="' + esc(it.id) + '" title="' + (it.cerrado ? T("app.reopen") : T("app.cross_out_leaves_the_list")) + '">' + (it.cerrado ? "↺" : "✓") + "</button></span>";
        // The notes and the connections (friends, enemies, etc.) of each item are not shown in the panel: they are seen and edited on its sheet.
        // Only the lines of «who is here» (e.g. the NPCs of a place) and the relationship with several PCs remain.
        for (const r of relPanel) li += r.line;
        for (const a of pointing) {
          const names = pointingNames(a, it);
          if (names.length) li += '<span class="notes rel" title="' + esc(a.texto) + ": " + esc(names.join(", ")) + '">' + esc(a.texto) + ": " + esc(names.join(", ")) + "</span>";
        }
        // Capacity declared by the pack (e.g. «Points of interest: 3/12» in a settlement with a size).
        const cap = def.capacidad && !it.cerrado ? App.game.capacity(k, it, def) : null;
        if (cap) li += '<span class="notes rel' + (cap.llena ? " full" : "") + '" title="' + esc((def.capacidad.texto || T("app.capacity")) + (cap.llena ? T("app.full_cross_out_a_place_inside_to") : T("app.left", { free: cap.libres }))) + '">' + esc(def.capacidad.texto || T("app.capacity")) + ": " + cap.usados + "/" + cap.max + (cap.llena ? " · llena" : "") + "</span>";
        const children =parentCk ? items.filter((x) => (x.campos || {})[parentCk] === it.id && !visited.has(x.id) && (!visibleOnes || visibleOnes.has(x.id))) : [];
        if (children.length) {
          const v2 = new Set(visited).add(it.id);
          li += '<ul class="children">' + children.map((x) => renderItem(x, v2)).join("") + "</ul>";
        }
        return li + "</li>";
      };
      // With hierarchy, at the top go those that are not inside another one that exists (or that were orphaned).
      const inList = visibleOnes ? items.filter((x) => visibleOnes.has(x.id)) : items;
      const roots = parentCk ? inList.filter((x) => !inList.some((y) => y.id !== x.id && y.id === (x.campos || {})[parentCk])) : inList;
      // The map button goes at the top: with a long list, at the bottom it would take a lot of scrolling.
      let cont = (def.mapa && def.mapa.texto && def.mapa.campo ? '<button type="button" class="map-btn" data-map="' + esc(k) + '" title="' + T("app.see_the_places_that_have_a_hex") + '">🗺 ' + esc(def.mapa.texto || T("app.map")) + "</button>" : "") +
        "<ul>" + (def.agrupar && !parentCk ? renderGrouped(k, def, roots, (it) => renderItem(it, new Set([it.id]))) : roots.map((it) => renderItem(it, new Set([it.id]))).join(""));
      // With the crossed-out ones hidden no notice is added: the crossed-out eye of the header already says it (requested by the player).
      if (!everyone.length) cont += '<li class="empty">' + T("app.empty_2") + "</li>";
      cont += "</ul>";
      const openItems = items.filter((it) => !it.cerrado).length;
      h += panelSection("lista:" + k, esc(def.texto || k) + (def.mencion ? ' <span class="mark">' + esc(def.mencion) + "</span>" : "") + N.help.button("lista:" + k), cont,
        { cls: "list", forced: !!visibleOnes, mapa: def.mapa && def.mapa.texto && def.mapa.campo ? { lista: k, texto: def.mapa.texto || T("app.map") } : null, agregar: visibleOnes ? "" : k, titulo: def.descripcion || (def.mencion ? T("app.type_name_in_a_message_to_name", { mention: def.mencion }) : ""),
          resumen: visibleOnes ? inList.length + "/" + items.length : openItems ? String(openItems) : "",
          tachados: nCrossed && !visibleOnes ? { lista: k, n: nCrossed, hiddenOnes } : null });
    }
    if (words.length && !App.panelMatches) h += '<p class="empty">' + T("app.nothing_matches", { search: esc(App.search.trim()) }) + "</p>";

    if (c.avisos.length && !words.length) {
      h += '<section class="notices"><h2>' + T("app.pack_warnings") + "</h2><p>" + T("app.warning_s", { nNotices: c.avisos.length }) + ' <button data-action="paquetes">' + T("app.see") + "</button></p></section>";
    }
    $("#panel-body").innerHTML = h;
    // A section open next to the journal (⤢) is kept up to date with the changes (also with the panel search).
    const ex = document.querySelector("#side:not([hidden]) .dlg-section");
    if (ex && App.sections[ex.dataset.key] && !ex.closest("#side-content").querySelector("form[data-dirty]")) ex.innerHTML = "<h2>" + App.sections[ex.dataset.key].titulo + "</h2>" + App.sections[ex.dataset.key].content;
  }

  N.panelView = { moveBar, expandSection, renderPanel };
})(Narrador);
