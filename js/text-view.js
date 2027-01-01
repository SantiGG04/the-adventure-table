// How texts are shown: mentions and links to sheets, tables and the journal, names of packs, descriptions and notes.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const esc = U.escapeHtml;
  const App = N.app;
  const CX = N.connections;

  // «Tabla: Clima» → «Clima», for the lists where it is already known that they are tables.
  const withoutTable = (t) => { const p = T("app.table_3", { name: "" }); return t.startsWith(p) ? t.slice(p.length) : t; };

  function highlightMentions(text) {
    // The mentions of items that exist in their list are links that open the sheet (same as in the Context notes).
    if (App.content && App.game) return noteHtml(text).replace(/<br>/g, "\n");
    return esc(text).replace(/(^|[^\p{L}\p{N}])([@#!%][\p{L}\p{N}_'-]+)/gu, '$1<span class="mention">$2</span>');
  }

  // A roll line of the journal (requested by the player): the name of the table at the start («Type of event · d12: 9 → …»)
  // is a link that opens that table in the Tables window. The line stores the id of the table (`tabla`); for old rolls,
  // which do not have it, an active table with that name is looked for (the longest one that fits). If the table is gone, plain text.
  function lineTable(l) {
    const tables = App.content.tablas || {};
    const text = String(l.texto || "");
    const goesOn = (n) => text.startsWith(n) && (text.length === n.length || /^ [·(]/.test(text.slice(n.length)));
    let t = l.tabla && tables[l.tabla];
    if (t && !goesOn(t.nombre)) t = null;
    if (!t && !l.tabla && l.tipo === "mecanico") {
      for (const x of Object.values(tables)) if (x.nombre && goesOn(x.nombre) && (!t || x.nombre.length > t.nombre.length)) t = x;
    }
    return t || null;
  }
  const tableLink = (t) => '<button type="button" class="link table-link" data-open-table="' + esc(t.id) + '" title="' + T("app.see_the_table", { name: esc(t.nombre) }) + '">' + esc(t.nombre) + "</button>";
  function lineWithTable(l) {
    const t = lineTable(l), text = String(l.texto || "");
    return t ? tableLink(t) + linkNames(text.slice(t.nombre.length)) : linkNames(text);
  }
  // For the foot of a box in the sheets and in the scene note (requested by the player): the tables that were rolled on
  // in that journal message, as links that open them (the box is for correcting text: there cannot be links inside).
  // "" if the message is not a roll or has no active tables.
  function messageTables(id) {
    const e = id && App.game.datos.diario.find((x) => x.id === id);
    if (!e || e.tipo !== "jugada") return "";
    const seenOnes = new Map();
    for (const l of e.lineas || []) { if (l.tipo !== "mecanico") continue; const t = lineTable(l); if (t && !seenOnes.has(t.id)) seenOnes.set(t.id, t); }
    if (!seenOnes.size) return "";
    return (seenOnes.size === 1 ? "tabla " : "tablas ") + Array.from(seenOnes.values()).map(tableLink).join(", ") + " · ";
  }

  // What the system writes (results of rolls): the names of items that exist in some list (e.g. a thread
  // «AlgúnLugarDesconocido») become links that open their sheet. The name is looked for as is, whole and with the same capitals.
  function linkNames(text) {
    text = String(text || "");
    if (!App.game || !text) return esc(text);
    const found = [];
    for (const k of Object.keys(App.content.estado.listas)) {
      for (const it of App.game.list(k)) {
        const n = String(it.nombre || "");
        if (n.length < 3) continue;
        let from = text.indexOf(n);
        while (from !== -1) {
          const to = from + n.length;
          if (!/[\p{L}\p{N}]/u.test(text.charAt(from - 1) + "") && !/[\p{L}\p{N}]/u.test(text.charAt(to) + "")) found.push({ desde: from, hasta: to, k, id: it.id });
          from = text.indexOf(n, to);
        }
      }
    }
    // The longest first; if two overlap, the longest wins.
    found.sort((a, b) => (b.hasta - b.desde) - (a.hasta - a.desde) || a.desde - b.desde);
    const usedSoFar = [];
    for (const m of found) if (!usedSoFar.some((u) => m.desde < u.hasta && u.desde < m.hasta)) usedSoFar.push(m);
    usedSoFar.sort((a, b) => a.desde - b.desde);
    let h = "", latest = 0;
    for (const m of usedSoFar) {
      h += esc(text.slice(latest, m.desde)) + '<a href="#" class="mention tag" data-see-tag="' + esc(m.k) + '" data-id="' + esc(m.id) + '" title="' + T("app.open_the_sheet") + '">' + esc(text.slice(m.desde, m.hasta)) + "</a>";
      latest = m.hasta;
    }
    return h + esc(text.slice(latest));
  }

  // Link to the part of the journal where something happened. If that entry is gone, it takes you to the scene (or says so).
  function journalLink(journalId, scene, text) {
    if (!journalId && !scene) return "";
    return '<a href="#" class="see-journal" data-go-journal="' + esc(journalId || "") + '" data-scene="' + esc(scene || "") + '" title="' + T("app.go_back_to_that_moment_in_the") + '">' + (text || T("app.see_in_the_journal")) + "</a>";
  }

  function packOf(id) {
    return App.content.paquetes.find((d) => d.id === id) || null;
  }

  // Name for menus and sections: nombre_corto, or the name up to the first parenthesis.
  function shortName(id) {
    const d = packOf(id);
    if (!d) return id;
    return d.nombre_corto || String(d.nombre || d.id).replace(/\s*\(.*$/, "");
  }

  function titleAttribute(text) {
    return text ? ' title="' + esc(plainDesc(text)) + '"' : "";
  }

  // In the descriptions, `[[Name]]` marks the name of another table, button or roll: it is shown in color (descHtml)
  // and, where there is only text (the tooltips on hover), without the marks (plainDesc).
  function plainDesc(text) {
    return String(text || "").replace(/\[\[([^\]]+)\]\]/g, "$1");
  }
  function descHtml(text) {
    return esc(String(text || "")).replace(/\[\[([^\]]+)\]\]/g, '<span class="ref-name">$1</span>');
  }

  function tagsOf(text) {
    return N.interpreter.mentions(String(text || ""), App.content, App.game);
  }

  // The text of a note with the tags highlighted; those that exist in a list can be opened.
  function noteHtml(text) {
    text = String(text || "");
    let h = "", latest = 0;
    for (const m of tagsOf(text)) {
      h += esc(text.slice(latest, m.desde));
      const t = esc(text.slice(m.desde, m.hasta));
      h += m.exists
        ? '<a href="#" class="mention tag" data-see-tag="' + esc(m.lista) + '" data-id="' + esc(m.exists.id) + '" title="' + T("app.open_the_sheet") + '">' + t + "</a>"
        : '<span class="mention not-noted" title="' + T("app.not_written_down_in_its_list_yet") + '">' + t + "</span>";
      latest = m.hasta;
    }
    return (h + esc(text.slice(latest))).replace(/\n/g, "<br>");
  }

  function noteExcerpt(n) {
    const t = App.game.noteText(n).replace(/\s+/g, " ").trim();
    return t.length > 90 ? t.slice(0, 89) + "…" : t;
  }

  function noteName(n) {
    return n.titulo || noteExcerpt(n).slice(0, 40) || T("app.untitled_2");
  }
  function listText(l) { const d = App.content.estado.listas[l]; return (d && d.texto) || l; }
  function points(f) { return "●".repeat(f) + "○".repeat(CX.MAX_STRENGTH - f); }

  N.textView = { withoutTable, highlightMentions, lineWithTable, messageTables, journalLink, packOf, shortName, titleAttribute,
    plainDesc, descHtml, tagsOf, noteHtml, noteExcerpt, noteName, listText, points };
})(Narrador);
