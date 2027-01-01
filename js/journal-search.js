// Searching the journal: the lens next to the title.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const $ = (s, r) => (r || document).querySelector(s);

  // ---------- Searching the journal (the lens next to the title) ----------
  // Like the browser's Ctrl+F, but only in the journal: it paints each match and jumps from one to another (Enter or ↑ goes to the
  // one further up, older; Shift + Enter or ↓, to the one further down). It starts at the newest (the one at the very bottom).
  // Ignoring capitals and accents («valdura» finds «Valdura»), but the ñ counts. It searches what the journal says,
  // not its buttons, menus, suggestions («Mark…?»), text boxes or Hints; it does search the folded rolls (on
  // reaching one, it unfolds). If the journal is drawn again, the search is painted again on its own.
  const SEARCH = { texto: "", marcas: [], actual: -1 };
  const NO_SEARCH = "button:not(.table-link), select, textarea, input, summary, .suggestion, .hints";
  function collapseText(t) {
    let r = "";
    for (const c of String(t)) {
      if (c === "ñ" || c === "Ñ") { r += "ñ"; continue; }
      if (/\s/.test(c)) { r += " ".repeat(c.length); continue; }
      const n = c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
      r += n.length === c.length ? n : c;   // the same number of letters, so that the positions are still valid
    }
    return r;
  }
  function clearSearch() {
    const parents = new Set();
    for (const m of $("#journal").querySelectorAll("mark.find")) { parents.add(m.parentNode); m.replaceWith(document.createTextNode(m.textContent)); }
    for (const p of parents) p.normalize();
    SEARCH.marcas = [];
  }
  // Paints the matches of FIND.text. Returns [[marks of the 1st], [marks of the 2nd], …] (a match can
  // cross from one text to another, e.g. «aldea de #Valdura»: each piece goes in its own mark).
  function renderSearch() {
    clearSearch();
    const q = collapseText(SEARCH.texto.trim()).replace(/ +/g, " ");
    if (q.length < 2) return;
    for (const ent of $("#journal").querySelectorAll(":scope > [data-eid]")) {
      const nodes = [];
      let total = 0, text = "";
      const w = document.createTreeWalker(ent, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest(NO_SEARCH) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
      for (let n = w.nextNode(); n; n = w.nextNode()) { const t = collapseText(n.nodeValue); nodes.push({ n, desde: total, hasta: total + t.length }); text += t; total += t.length; }
      const ranges = [];
      for (let i = text.indexOf(q); i !== -1; i = text.indexOf(q, i + q.length)) ranges.push([i, i + q.length]);
      const ofThis = [];
      // From back to front: when a text is split, what comes before stays in the same node and its positions are still valid.
      for (let r = ranges.length - 1; r >= 0; r--) {
        const [a, b] = ranges[r], pieces = [];
        for (let k = nodes.length - 1; k >= 0; k--) {
          const { n, desde: from, hasta: to } = nodes[k];
          if (to <= a || from >= b) continue;
          const startAt = Math.max(a, from) - from, end = Math.min(b, to) - from;
          const middle = n.splitText(startAt);
          middle.splitText(end - startAt);
          const m = document.createElement("mark");
          m.className = "find";
          middle.replaceWith(m);
          m.appendChild(middle);
          pieces.unshift(m);
        }
        ofThis.unshift(pieces);
      }
      SEARCH.marcas.push(...ofThis);
    }
  }
  function countSearch() {
    const n = SEARCH.marcas.length, q = SEARCH.texto.trim();
    $("#search-journal-count").textContent = !q ? "" : collapseText(q).replace(/ +/g, " ").length < 2 ? T("app.type_2_letters_or_more") : !n ? T("app.not_in_the_journal") : T("app.of_6", { x: SEARCH.actual + 1, n });
    for (const b of document.querySelectorAll("[data-find='ant'], [data-find='sig']")) b.disabled = n < 2;
  }
  // Marks match i as the current one and shows it (unfolding the rolls that have it inside).
  function goToMatch(i, show) {
    for (const m of $("#journal").querySelectorAll("mark.find.current")) m.classList.remove("current");
    const n = SEARCH.marcas.length;
    SEARCH.actual = n ? ((i % n) + n) % n : -1;
    countSearch();
    if (!n) return;
    const pieces = SEARCH.marcas[SEARCH.actual];
    for (const m of pieces) m.classList.add("current");
    if (!show) return;
    for (let d = pieces[0].closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
    pieces[0].scrollIntoView({ block: "center" });
  }
  // After the journal is drawn again: the same search, on the same match, without moving the reading position.
  function refreshSearch() {
    if (!SEARCH.texto.trim()) return;
    renderSearch();
    goToMatch(Math.min(SEARCH.actual, SEARCH.marcas.length - 1), false);
  }
  function searchJournal(text) {
    SEARCH.texto = text;
    renderSearch();
    goToMatch(SEARCH.marcas.length - 1, true);   // the newest
  }
  function openSearch(open) {
    const box = $("#search-journal"), field = $("#search-journal-text");
    box.hidden = !open;
    $("#journal-lens").setAttribute("aria-expanded", String(open));
    if (open) { field.focus(); field.select(); if (field.value.trim()) searchJournal(field.value); return; }
    SEARCH.texto = "";
    SEARCH.actual = -1;
    clearSearch();
  }
  function connectSearch() {
    const field = $("#search-journal-text");
    let waitTime = null;
    $("#journal-lens").addEventListener("click", () => openSearch($("#search-journal").hidden));
    field.addEventListener("input", () => { clearTimeout(waitTime); waitTime = setTimeout(() => { waitTime = null; searchJournal(field.value); }, 200); });
    field.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") { ev.preventDefault(); openSearch(false); $("#journal-lens").focus(); }
      else if (ev.key === "Enter") {
        ev.preventDefault();
        if (waitTime || SEARCH.texto !== field.value) { clearTimeout(waitTime); waitTime = null; searchJournal(field.value); return; }
        goToMatch(SEARCH.actual + (ev.shiftKey ? 1 : -1), true);
      }
    });
    $("#search-journal").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-find]");
      if (!b) return;
      if (b.dataset.find === "cerrar") openSearch(false);
      else goToMatch(SEARCH.actual + (b.dataset.find === "sig" ? 1 : -1), true);
    });
  }

  N.journalSearch = { refreshSearch, connectSearch };
})(Narrador);
