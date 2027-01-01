// The fields of a sheet: which ones are seen, with what value, and the boxes to change them.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const esc = U.escapeHtml;
  const App = N.app;

  // Editable fields of a list. Several kinds:
  //  - with `valores`: chosen from a fixed list (e.g. an NPC's relationship);
  //  - `tipo: "texto"`: a short text (e.g. the code of a hex);
  //  - `tipo: "lista"` + `lista`: an item of another list is chosen (or of the same one: «inside»). Its id is saved.
  //  - `tipo: "barra"`: a number from 0 to the maximum (e.g. the progress of a thread); in the panel it is seen as a bar with − and +.
  // The order is given by the list's `orden` (field ids); those not in it go afterwards, in their usual order.
  function selectableFields(list) {
    const def = App.content.estado.listas[list];
    const res = Object.entries((def && def.campos) || {}).filter(([, d]) => d.tipo === "texto" || (d.tipo === "lista" && d.lista) || ((d.tipo === "varios" || d.tipo === "relaciones") && Array.isArray(d.listas) && d.listas.length) || d.tipo === "barra" || (Array.isArray(d.valores) && d.valores.length));
    const order = (def && Array.isArray(def.orden)) ? def.orden : [];
    if (!order.length) return res;
    const pos = (k) => { const i = order.indexOf(k); return i < 0 ? order.length : i; };
    return res.map((e, i) => ({ e, i })).sort((a, b) => pos(a.e[0]) - pos(b.e[0]) || a.i - b.i).map((x) => x.e);
  }

  // The «varios» fields (checking several items of other lists) and «relaciones» (a level with each one) are only edited
  // on the sheet and when adding; in the panel and the suggestions they are left out (those that choose one go there).
  function simpleFields(list) {
    return selectableFields(list).filter(([, d]) => d.tipo !== "varios" && d.tipo !== "relaciones" && d.tipo !== "barra");
  }

  // Level of a «relaciones» field with an item (the saved one or, if there is none, the field's `defecto`) and its text.
  function relationLevel(cd, value, id) {
    const rel = U.isObject(value) ? value : {};
    return rel[id] !== undefined && rel[id] !== null && rel[id] !== "" ? String(rel[id]) : String(cd.defecto || "");
  }
  function levelText(cd, level) {
    const n = (cd.niveles || []).find((x) => x.id === level);
    return n ? n.texto : level;
  }

  // In the panel, a «relaciones» field with `panel_con` (e.g. the relationship of an NPC with the PCs): with a single item in that
  // list, a dropdown next to the name; with several, a line below («%Ana: Ally · %Beto: Neutral»).
  function panelRelation(list, it, ck, cd) {
    const con = cd.panel_con;
    const otherOnes = App.game.activeItems(con).filter((x) => !(con === list && x.id === it.id));
    if (!otherOnes.length) return { sel: "", line: "" };
    const value = (it.campos || {})[ck];
    if (otherOnes.length === 1) {
      const o = otherOnes[0], v = relationLevel(cd, value, o.id);
      const t = T("app.with", { text: (cd.texto || ck), visibleName: visibleName(con, o) });
      return { line: "", sel: '<select class="field" data-rel-list="' + esc(list) + '" data-id="' + esc(it.id) + '" data-field="' + esc(ck) + '" data-with="' + esc(o.id) + '" title="' + esc(t) + '" aria-label="' + esc(t) + '">' +
        (cd.niveles || []).map((n) => '<option value="' + esc(n.id) + '"' + (n.id === v ? " selected" : "") + ">" + esc(n.texto) + "</option>").join("") + "</select>" };
    }
    const mark = (App.content.estado.listas[con] || {}).mencion || "";
    const parts = otherOnes.map((o) => mark + visibleName(con, o) + ": " + levelText(cd, relationLevel(cd, value, o.id)));
    return { sel: "", line: '<span class="notes rel" title="' + esc((cd.texto || ck) + ": " + parts.join(" · ")) + '">' + esc(parts.join(" · ")) + "</span>" };
  }

  // Items of the lists of a «varios» field that are chosen, as [{lista, el}] (it ignores those that no longer exist).
  function chosenSeveral(cd, value) {
    const ids = Array.isArray(value) ? value.map(String) : [];
    const res = [];
    for (const l of cd.listas || []) for (const el of App.game.list(l)) if (ids.indexOf(el.id) >= 0) res.push({ lista: l, el });
    return res;
  }

  // Fields that depend on others (e.g. «Type of place» decides what is asked; «Size» only if the main feature is a settlement).
  // In the list: `mostrar: { campo: {campo, valores} | [ …all of them have to be met ] }` and `inferir: { campo: [{campo, valor}] }`
  // (if the field is empty, it is deduced from another one that already has data: so the old items, without a type, look right).
  function effectiveValue(list, fields, k) {
    return N.packs.fieldValue(App.content.estado.listas[list], fields, k);
  }

  // The item with its fields as the sheet shows them: what is missing takes what is deduced (`inferir`) or the `defecto`
  // (e.g. a generated hex without «Type» counts as «casilla» because it has a code). The `si` conditions of the buttons use it.
  function withEffectiveFields(list, el) {
    const def = App.content.estado.listas[list];
    const fields = Object.assign({}, el.campos || {});
    for (const k of Object.keys((def && def.campos) || {})) fields[k] = effectiveValue(list, el.campos, k);
    for (const [k, v] of Object.entries(el.campos || {})) if (v !== undefined && v !== null && v !== "") fields[k] = v;
    return Object.assign({}, el, { campos: fields });
  }

  function visibleField(list, k, fields) {
    const def = App.content.estado.listas[list];
    const m = def && def.mostrar && def.mostrar[k];
    if (!m) return true;
    // All the conditions have to be met; a `{ "alguna": [ … ] }` is met with any of those inside.
    const meets = (c) => c && Array.isArray(c.alguna) ? c.alguna.some(meets) : (((c || {}).valores) || []).map(String).indexOf(effectiveValue(list, fields, (c || {}).campo)) >= 0;
    return [].concat(m).every(meets);
  }

  // Attributes for the controls of a form: they say which list and field they belong to and they start hidden if they do not apply yet.
  function showAttr(list, k, fields) {
    const def = App.content.estado.listas[list];
    const inf = !!(def && def.inferir && def.inferir[k]);
    if (!def || ((!def.mostrar || !def.mostrar[k]) && !inf)) return "";
    // A field with `inferir` carries `data-infer`: as long as it is not touched (and has no data of its own), it follows the others
    // (e.g. the length of a tracker changes when another subtype is chosen).
    const v = (fields || {})[k], own = v !== undefined && v !== null && v !== "";
    return 'data-lk="' + esc(list) + '" data-ck="' + esc(k) + '"' + (inf ? ' data-infer="1"' + (own ? ' data-touched="1"' : "") : "") + (visibleField(list, k, fields) ? "" : " hidden") + " ";
  }

  // When a field changes in a form, it shows or hides those that depend on it (the values of the hidden ones are not lost),
  // and the fields with `inferir` that have not been touched yet take what is deduced from the others.
  function applyShow(form) {
    const byList = new Map();
    form.querySelectorAll("[data-lk]").forEach((c) => {
      const l = c.dataset.lk;
      if (!byList.has(l)) byList.set(l, readFields(form, l));
      const vis = visibleField(l, c.dataset.ck, byList.get(l));
      c.hidden = !vis;
      const lb = c.closest("label");
      if (lb) lb.hidden = !vis;
      if (c.dataset.infer && !c.dataset.touched && (c.tagName === "SELECT" || c.tagName === "INPUT")) {
        const without = Object.assign({}, byList.get(l), { [c.dataset.ck]: "" });
        const v = effectiveValue(l, without, c.dataset.ck);
        if (c.tagName === "INPUT" || Array.prototype.some.call(c.options, (o) => o.value === v)) c.value = v;
      }
    });
  }

  // Below the dropdown of a field whose values have a `descripcion` (e.g. the subtype of a tracker): an unfoldable
  // «? What each one does» with the text and the description of each value (like that of the sheet's buttons).
  function whatValuesDo(d) {
    const vals = (d.valores || []).filter((v) => U.isObject(v) && v.descripcion);
    if (!vals.length) return "";
    return '<details class="what-it-does"' + (App.whatItDoesOpen ? " open" : "") + "><summary>" + T("app.what_each_one_does") + "</summary><ul>" +
      vals.map((v) => "<li><b>" + esc(v.texto || v.id) + ":</b> " + esc(v.descripcion) + "</li>").join("") + "</ul></details>";
  }

  // Name with what the pack asks to show before it (fields with `antes_del_nombre`, e.g. the code «1307 · Greenhaven»).
  function visibleName(list, it) {
    const def = App.content.estado.listas[list];
    const before = Object.entries((def && def.campos) || {}).filter(([, d]) => d.antes_del_nombre).map(([k]) => String((it.campos || {})[k] || "").trim()).filter(Boolean);
    return (before.length ? before.join(" ") + " · " : "") + it.nombre;
  }

  // Field of the list that points to the same list (e.g. «inside»): it builds the tree.
  function parentField(list) {
    const e = selectableFields(list).find(([, d]) => d.tipo === "lista" && d.lista === list);
    return e ? e[0] : null;
  }

  // The item and everything inside it (so as not to offer them as its own «inside»).
  function withDescendants(list, id) {
    const ck = parentField(list), res = new Set([id]);
    if (!ck) return res;
    let grew = true;
    while (grew) {
      grew = false;
      for (const it of App.game.list(list)) if (!res.has(it.id) && res.has((it.campos || {})[ck])) { res.add(it.id); grew = true; }
    }
    return res;
  }

  // With nameIfEmpty, the «no data» option shows the name of the field (so it is known what each dropdown is).
  // `own` ({lista, id}) prevents an item from being offered as its own parent.
  // With `lazy`, a field that points to another list brings only the chosen option; the others are loaded when it is touched
  // (with hundreds of places, a full dropdown for each one would make the panel slow).
  function fieldSelect(k, d, value, attributes, nameIfEmpty, own, lazy) {
    const name = esc(d.texto || k);
    if (d.tipo === "relaciones") {
      // A box: one row per item of the field's lists and one column per level (e.g. Ally … Enemy); a single
      // mark per row. Without data, the row marks the `defecto`. The crossed-out ones only appear if they have another level.
      const levels = d.niveles || [], def0 = String(d.defecto || "");
      let rows = "";
      for (const l of d.listas || []) {
        const ldef = App.content.estado.listas[l] || {};
        for (const it of App.game.list(l)) {
          const v = relationLevel(d, value, it.id);
          if ((own && own.lista === l && own.id === it.id) || (it.cerrado && v === def0)) continue;
          const who = visibleName(l, it);
          rows += "<tr" + (it.cerrado ? ' class="closed" title="' + T("app.crossed_out") + '"' : "") + '><th scope="row">' + (ldef.mencion ? '<span class="mark">' + esc(ldef.mencion) + "</span>" : "") + esc(who) + "</th>" +
            levels.map((n) => '<td><input type="radio" name="campo-' + esc(k) + "-" + esc(it.id) + '" data-rel="' + esc(k) + '" data-id="' + esc(it.id) + '" value="' + esc(n.id) + '"' +
              (n.id === v ? " checked" : "") + ' title="' + esc(who + ": " + n.texto) + '" aria-label="' + esc(who + ": " + n.texto) + '"></td>').join("") + "</tr>";
        }
      }
      return '<fieldset class="several relations"><legend>' + name + "</legend>" + (rows
        ? '<table class="rel-table"><thead><tr><th></th>' + levels.map((n) => '<th scope="col">' + esc(n.texto) + "</th>").join("") + "</tr></thead><tbody>" + rows + "</tbody></table>"
        : '<span class="empty">' + T("app.there_is_nobody_to_relate_to_yet") + "</span>") + "</fieldset>";
    }
    if (d.tipo === "varios") {
      const chosenOnes = Array.isArray(value) ? value.map(String) : [];
      let ops = "";
      for (const l of d.listas || []) {
        const ldef = App.content.estado.listas[l] || {};
        for (const it of App.game.list(l)) {
          if ((own && own.lista === l && own.id === it.id) || (it.cerrado && chosenOnes.indexOf(it.id) < 0)) continue;
          ops += '<label class="several-op' + (it.cerrado ? ' closed" title="' + T("app.crossed_out") : "") + '"><input type="checkbox" name="campo-' + esc(k) + '" value="' + esc(it.id) + '"' + (chosenOnes.indexOf(it.id) >= 0 ? " checked" : "") + "> " +
            (ldef.mencion ? '<span class="mark">' + esc(ldef.mencion) + "</span>" : "") + esc(visibleName(l, it)) + "</label>";
        }
      }
      return '<fieldset class="several"><legend>' + name + "</legend>" + (ops || '<span class="empty">' + T("app.there_is_nobody_to_choose_yet") + "</span>") + "</fieldset>";
    }
    if (d.tipo === "barra") {
      // On the sheet and when adding: a number (in the panel, the bar with − and +; see barHtml).
      return '<input type="number" min="0" max="100" step="1" name="campo-' + esc(k) + '" ' + (attributes || "") + ' value="' + esc(value === undefined || value === null || value === "" ? "0" : value) + '" title="' + name + '" aria-label="' + name + '">';
    }
    if (d.tipo === "texto") {
      return '<input type="text" name="campo-' + esc(k) + '" ' + (attributes || "") + ' value="' + esc(value === undefined || value === null ? "" : value) + '" placeholder="' + name + '" title="' + name + '" aria-label="' + name + '">';
    }
    if (d.tipo === "lista") {
      const v = value !== undefined && value !== null ? String(value) : "";
      const outOnes = own && own.lista === d.lista ? withDescendants(d.lista, own.id) : new Set();
      const ops = App.game.list(d.lista).filter((it) => !outOnes.has(it.id) && (!it.cerrado || it.id === v) && (!lazy || it.id === v));
      return '<select name="campo-' + esc(k) + '" ' + (attributes || "") + (lazy ? ' data-lazy="1"' : "") + ' title="' + name + '" aria-label="' + name + '">' +
        '<option value="">' + (nameIfEmpty ? name + "…" : T("app.no_data")) + "</option>" +
        ops.map((it) => '<option value="' + esc(it.id) + '"' + (it.id === v ? " selected" : "") + ">" + esc(visibleName(d.lista, it)) + (it.cerrado ? " " + T("app.crossed_out_2") : "") + "</option>").join("") + "</select>";
    }
    const v = value !== undefined && value !== null && value !== "" ? String(value) : d.defecto;
    // `libre`: besides the values, «Other (by hand)…» lets one be typed (`"libre": "numero"`: only numbers greater than 0).
    // In the forms the typed value goes in a box next to it; in the panel (without room for the box), it is asked for with a prompt.
    const free = !!d.libre, ownV = free && v !== undefined && v !== null && v !== "" && !d.valores.some((o) => o.id === v);
    const inPanel = /data-list-field/.test(attributes || "");
    let sel = '<select name="campo-' + esc(k) + '" ' + (attributes || "") + (free ? ' data-free="' + esc(String(d.libre)) + '" data-before="' + esc(v || "") + '"' : "") + ' title="' + name + '" aria-label="' + name + '">' +
      d.valores.map((o) => '<option value="' + esc(o.id) + '"' + (o.id === v ? " selected" : "") + ">" +
        esc(nameIfEmpty && o.id === "" ? (d.texto || k) + "…" : o.texto) + "</option>").join("") +
      (ownV && inPanel ? '<option value="' + esc(v) + '" selected>' + esc(v) + "</option>" : "") +
      (free ? '<option value="__otro__"' + (ownV && !inPanel ? " selected" : "") + ">" + T("app.other_by_hand") + "</option>" : "") + "</select>";
    if (free && !inPanel) {
      sel += '<input class="free-field-num" name="campo-' + esc(k) + '-libre" ' + (d.libre === "numero" ? 'type="number" min="1" step="1"' + (Number(d.max) > 0 ? ' max="' + Number(d.max) + '"' : "") : 'type="text"') +
        ' value="' + esc(ownV ? v : "") + '" aria-label="' + esc(T("app.by_hand", { text: (d.texto || k) })) + '" placeholder="' + T("app.type") + '"' + (ownV ? "" : " hidden") + ">";
    }
    return sel;
  }

  // Value typed by hand in a `libre` field: with "numero", a whole number greater than 0 (otherwise, null).
  function freeValue(d, text) {
    const t = String(text === undefined || text === null ? "" : text).trim();
    if (!t) return null;
    if (d.libre === "numero") { const n = Math.round(Number(t.replace(",", "."))); return n > 0 ? String(Number(d.max) > 0 ? Math.min(n, Number(d.max)) : n) : null; }
    return t;
  }

  // «barra» field in the panel: full and empty boxes, with − and + (see N.bar in js/engine.js).
  function barHtml(list, it, ck, cd) {
    const b = N.bar(App.content, list, it, ck);
    const caption = N.barLabel(App.content, list, it, ck);
    const name = caption || cd.texto || ck;
    const data = ' data-bar="' + esc(list) + '" data-id="' + esc(it.id) + '" data-field="' + esc(ck) + '"';
    // Up to 30 boxes are drawn one by one (stretched to fill the row); with more, a continuous bar that fills up.
    let segs = "", continues = b.max > 30;
    if (continues) segs = '<i class="filled" style="width:' + (Math.round((b.valor / b.max) * 1000) / 10) + '%"></i>';
    else for (let i = 1; i <= b.max; i++) segs += '<i class="' + (i <= b.valor ? "filled" : "") + '"></i>';
    // `color` in the field: that of the full boxes of that bar (e.g. the side against in an opposed clock).
    const color = /^#[0-9a-f]{3,8}$/i.test(String(cd.color || "")) ? ' style="--sec:' + cd.color + '"' : "";
    return '<span class="bar' + (b.valor >= b.max ? " complete" : "") + '"' + color + ' title="' + esc(T("app.of", { name: name, value: b.valor, max: b.max }) + (cd.descripcion ? " — " + cd.descripcion : "")) + '">' +
      (caption ? '<span class="caption">' + esc(caption) + "</span>" : "") +
      '<button type="button"' + data + ' data-delta="-1" aria-label="' + esc(T("app.lower", { name: name })) + '"' + (b.valor <= 0 ? " disabled" : "") + ">−</button>" +
      '<span class="segs' + (continues ? " solid" : "") + '">' + segs + "</span>" +
      '<span class="num">' + b.valor + "/" + b.max + "</span>" +
      '<button type="button"' + data + ' data-delta="1" aria-label="' + esc(T("app.raise", { name: name })) + '"' + (b.valor >= b.max ? " disabled" : "") + ">+</button></span>";
  }

  function readFields(form, list) {
    const fields = {};
    for (const [k, d] of selectableFields(list)) {
      if (d.tipo === "relaciones") {
        // Only what is not the default level is saved: { id → level }.
        const rs = form.querySelectorAll('input[data-rel="' + k + '"]');
        if (!rs.length) continue;
        const rel = {};
        Array.prototype.forEach.call(rs, (r) => { if (r.checked && r.value !== String(d.defecto || "")) rel[r.dataset.id] = r.value; });
        fields[k] = rel;
        continue;
      }
      if (d.tipo === "varios") {
        const cs = form.querySelectorAll('input[name="campo-' + k + '"]');
        if (cs.length) fields[k] = Array.prototype.filter.call(cs, (c) => c.checked).map((c) => c.value);
        continue;
      }
      const c = form.elements["campo-" + k];
      if (c && c.value === "__otro__") {
        // «Other (by hand)…»: the value comes from the box next to it; if it was left empty or is not valid, the field stays without data (the default counts).
        const v = freeValue(d, (form.elements["campo-" + k + "-libre"] || {}).value);
        fields[k] = v === null ? "" : v;
      } else if (c) fields[k] = d.tipo === "barra" ? Math.max(0, Math.round(Number(c.value) || 0)) : c.value;
    }
    return fields;
  }

  N.sheetFields = { selectableFields, simpleFields, relationLevel, levelText, panelRelation, chosenSeveral, effectiveValue,
    withEffectiveFields, visibleField, showAttr, applyShow, whatValuesDo, visibleName, parentField, withDescendants, fieldSelect,
    freeValue, barHtml, readFields };
})(Narrador);
