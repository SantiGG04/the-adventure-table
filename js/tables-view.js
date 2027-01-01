// The window of tables: looking for one and seeing what it has.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const esc = U.escapeHtml;
  const App = N.app;
  const { optionsHtml } = N.intentTag;
  const { openDialog } = N.sidePanel;

  function renderTable(t) {
    let h = "<h3>" + esc(t.nombre) + " <small>(" + esc(t.id) + " · " + esc(t.dado) + " · " + esc(t.paquete) + ")</small></h3>";
    if (t.nota) h += "<p>" + esc(t.nota) + "</p>";
    const entriesRow = (entries) => entries.map((e) => "<tr><td>" + (e.rango ? (e.rango[0] === e.rango[1] ? e.rango[0] : e.rango[0] + "–" + e.rango[1]) : e.peso !== undefined ? T("app.weight", { weight: esc(e.peso) }) : "") + "</td><td>" + esc(e.texto) + (e.nota ? '<br><small>' + esc(e.nota) + "</small>" : "") + "</td></tr>").join("");
    // Long lists of one number per entry: in columns, as they are usually printed.
    if (t.tipo === "simple" && t.entradas.length > 24 && t.entradas.every((e) => e.rango && e.rango[0] === e.rango[1])) {
      return h + '<ol class="columns">' + t.entradas.map((e) => "<li><b>" + e.rango[0] + ":</b> " + esc(e.texto) + "</li>").join("") + "</ol>";
    }
    if (t.tipo === "simple") return h + '<table class="table"><tbody>' + entriesRow(t.entradas) + "</tbody></table>";
    // «By condition» cells (e.g. the oracle): which numbers of the die give each result (see N.cellRanges).
    const ops = App.engine ? App.engine.options() : {};
    const rangesText = (rs) => rs.map((r) => r[0] === r[1] ? r[0] : r[0] + "–" + r[1]).join(", ");
    const rangesOf = (c) => c && c.modo === "condicion" ? N.cellRanges(t, c.valores, ops) : null;
    // The `detalle` (e.g. «15% yes») only if it comes from the cell: without a roll there is nothing to show.
    const detailOf = (c) => { try { return t.detalle && !/\btirada\b/.test(t.detalle) ? N.expressions.interpolate(t.detalle, Object.assign(Object.create(null), { celda: c.valores })) : ""; } catch (e) { return ""; } };
    if (t.ejes.length === 1 && t.resultados.length) {
      const rows = t.ejes[0].valores.map((v) => ({ v, c: t.cellsN[v.id], rs: rangesOf(t.cellsN[v.id]) }));
      if (rows.every((f) => f.rs)) {
        const cellHtml = (r) => "<td>" + (r.rangos.length ? esc(rangesText(r.rangos)) : '<span class="muted">—</span>') + "</td>";
        const axisHtml = (f) => { const det = detailOf(f.c); return esc(f.v.texto) + (det ? ' <small class="muted">' + esc(det) + "</small>" : ""); };
        // Short results (e.g. «Yes, but») go as columns; if any is a long phrase, the grid is turned around
        // (one result per row) so that it does not end up too wide.
        if (t.resultados.every((r) => String(r.texto || "").length <= 20)) {
          h += '<table class="table crossed ranges"><thead><tr><th>' + esc(t.ejes[0].texto) + " \\ " + esc(t.dado) + "</th>" +
            t.resultados.map((r) => "<th>" + esc(r.texto) + "</th>").join("") + "</tr></thead><tbody>";
          for (const f of rows) h += "<tr><th>" + axisHtml(f) + "</th>" + f.rs.map(cellHtml).join("") + "</tr>";
        } else {
          h += '<table class="table crossed ranges rotated"><thead><tr><th>' + esc(t.dado) + " \\ " + esc(t.ejes[0].texto) + "</th>" +
            rows.map((f) => "<th>" + axisHtml(f) + "</th>").join("") + "</tr></thead><tbody>";
          t.resultados.forEach((r, i) => { h += "<tr><th>" + esc(r.texto) + "</th>" + rows.map((f) => cellHtml(f.rs[i])).join("") + "</tr>"; });
        }
        return h + "</tbody></table>";
      }
    }
    if (t.ejes.length === 2) {
      const [a, b] = t.ejes;
      h += '<table class="table crossed"><thead><tr><th>' + esc(a.texto) + " \\ " + esc(b.texto) + "</th>" + b.valores.map((v) => "<th>" + esc(v.texto) + "</th>").join("") + "</tr></thead><tbody>";
      for (const va of a.valores) {
        h += "<tr><th>" + esc(va.texto) + "</th>";
        for (const vb of b.valores) {
          const c = t.cellsN[va.id + "|" + vb.id];
          // On hover, the ranges of each result (the cell shows the numbers as in the book).
          const rs = rangesOf(c);
          const ttl = rs ? rs.filter((r) => r.rangos.length).map((r) => r.texto + ": " + rangesText(r.rangos)).join(" · ") : "";
          h += "<td" + (ttl ? ' title="' + esc(ttl) + '"' : "") + ">" + (!c ? "?" : c.modo === "condicion" ? c.valores.map(esc).join(" / ") : T("app.entries", { nEntries: c.entradas.length })) + "</td>";
        }
        h += "</tr>";
      }
      h += "</tbody></table>";
      if (t.resultados.length) h += "<p><small>" + T("app.results") + " " + t.resultados.map((r) => esc(r.texto) + (r.si ? " " + T("app.if", { yes: esc(r.si) }) : " " + T("app.else"))).join(" · ") + "</small></p>";
      return h;
    }
    for (const v of t.ejes[0].valores) {
      const c = t.cellsN[v.id];
      h += "<h4>" + esc(t.ejes[0].texto) + ": " + esc(v.texto) + "</h4>";
      h += c && c.modo === "rangos" ? '<table class="table"><tbody>' + entriesRow(c.entradas) + "</tbody></table>" : "<p>" + esc(c ? c.valores.join(" / ") : "?") + "</p>";
    }
    return h;
  }

  function tablesDialog(chosenId) {
    const tables = Object.values(App.content.tablas);
    if (!tables.length) return openDialog("<h2>" + T("app.tables") + '</h2><p class="empty">' + T("app.there_are_no_tables_in_the_active") + "</p>");
    const t = App.content.tablas[chosenId] || tables[0];
    let h = "<h2>" + T("app.tables") + '</h2><p class="search-table"><input type="search" data-search-table placeholder="' + T("app.search_table_by_name_or_topic") + '" aria-label="' + T("app.search_table") + '" autocomplete="off"></p><div class="tables-found" hidden></div>' +
      '<p><select data-see-table>' + optionsHtml(tables.map((x) => ({ id: x.id, texto: x.nombre, grupo: x.grupo, paquete: x.paquete })), t.id) + "</select> ";
    h += (t.tipo === "simple" ? '<button data-roll-table="' + esc(t.id) + '">' + T("app.roll_on_this_table") + "</button>" : "") + "</p>";
    openDialog(h + renderTable(t));
  }

  // Search of the Tables window: the tables whose name, topic (group) or synonyms have a word that starts like that.
  function findTables(q) {
    const words = U.normalizeText(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return Object.values(App.content.tablas).filter((t) => {
      const text = U.normalizeText([t.nombre, t.grupo || "", ...(t.sinonimos || [])].join(" "));
      const ws = text.split(/[^a-z0-9ñ]+/).filter(Boolean);
      return words.every((p) => ws.some((w) => w.startsWith(p)));
    });
  }
  function renderFoundTables(field) {
    const box = field.closest(".dialog, dialog, body").querySelector(".tables-found");
    if (!box) return;
    const l = findTables(field.value);
    box.hidden = !field.value.trim();
    box.innerHTML = !l.length ? '<p class="empty">' + T("app.no_table_matches") + "</p>" :
      "<ul>" + l.slice(0, 30).map((t) => '<li><a href="#" data-open-table="' + esc(t.id) + '">' + esc(t.nombre) + "</a>" + (t.grupo ? ' <small class="muted">' + esc(t.grupo) + "</small>" : "") + "</li>").join("") + "</ul>" +
      (l.length > 30 ? '<p class="muted"><small>' + T("app.and_more_type_something_more_precise", { x: (l.length - 30) }) + "</small></p>" : "");
  }

  N.tablesView = { tablesDialog, renderFoundTables };
})(Narrador);
