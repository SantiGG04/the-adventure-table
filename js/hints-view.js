// The hints of a roll, on screen and as text to copy. What they say is put together in js/hints.js.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const esc = U.escapeHtml;
  const App = N.app;
  const { noteHtml, points } = N.textView;

  // ---------- Hints to interpret a roll (without AI) ----------
  // An unfoldable below the result: it gathers what is already in the game and points out where to connect it (see js/hints.js).
  // It is built when opened, with what there is at that moment; it stays open or closed in the journal.

  function itemLink(list, id, name) {
    return '<a href="#" class="mention tag" data-see-tag="' + esc(list) + '" data-id="' + esc(id) + '" title="' + T("app.open_the_sheet") + '">' + esc(name) + "</a>";
  }

  function hintsSection(title, body, openOne, className) {
    return '<details class="hints-sec ' + (className || "") + '"' + (openOne ? " open" : "") + "><summary>" + title + "</summary>" + body + "</details>";
  }

  // Builds the hints with the weights the player adjusted (preference of this browser).
  function buildHints(e) {
    return N.hints.build(App.game, App.content, e, App.prefs.pistas);
  }

  function renderHintsBody(d) {
    const L = (arr) => "<ul>" + arr.map((x) => "<li>" + x + "</li>").join("") + "</ul>";
    let h = "";

    // The most relevant, from most to least
    if (d.relevant.length) {
      h += hintsSection(T("app.most_relevant"), '<p class="muted"><small>' + T("app.sorted_by_a_score_who_is_involved") + "</small></p>" +
        '<ol class="hints-relevant">' + d.relevant.map((x) => {
          const name = x.tipo === "nota"
            ? '<button type="button" class="link" data-ctx-open="' + esc(x.id) + '">' + esc(x.nombre) + "</button>"
            : itemLink(x.lista, x.id, x.nombre);
          return "<li>" + name + ' <small class="muted">' + esc(x.textList) + (x.cerrado ? " · " + T("app.crossed_out_3") : "") + '</small> <span class="hints-score" title="' + T("app.relevance_score") + '">' + x.score + "</span>" +
            '<div class="hints-reasons">' + esc(x.reasons.join(" · ")) + "</div>" +
            (x.campos && x.campos.length ? '<div class="hints-fields">' + esc(x.campos.join(" · ")) + "</div>" : "") +
            (x.excerpt ? '<div class="hints-excerpt">' + esc(x.excerpt).replace(/«([^»]*)»/g, "<mark>$1</mark>") + "</div>" : "") + "</li>";
        }).join("") + "</ol>" +
        (d.relevantTotal > d.relevant.length ? '<p class="muted"><small>' + T("app.and_more_with_a_lower_score_they", { x: (d.relevantTotal - d.relevant.length) }) + "</small></p>" : ""), true, "pistas-top");
    }

    // Hooks: the most relevant crossed with the words of the roll (templates of the pack)
    if (d.ganchos.length) {
      h += hintsSection(T("app.hooks", { nHooks: d.ganchos.length }), '<p class="muted"><small>' + T("app.crossings_between_what_is_most") + "</small></p>" +
        L(d.ganchos.map((g) => esc(g.texto).replace(/«[^»]*»|“[^”]*”/g, "<b>$&</b>"))), true, "pistas-ganchos");
    }

    // Guiding questions
    if (d.preguntas.length) h += hintsSection(T("app.questions_to_think_it_over"), L(d.preguntas.map(esc)), true, "hints-questions");

    // Everything else, folded
    let rest = "";
    if (d.involucrados.length) {
      rest += hintsSection(T("app.involved", { nInvolved: d.involucrados.length }), d.involucrados.map((f) => {
        const cs = Object.values(f.campos).map((c) => esc(c.texto) + ": <b>" + esc(c.valor) + "</b>");
        let x = '<div class="hints-sheet"><div>' + itemLink(f.lista, f.id, f.nombre) + ' <small class="muted">' + esc(f.textList) + (f.cerrado ? " · " + T("app.crossed_out_3") : "") + "</small></div>";
        if (cs.length) x += '<div class="hints-fields">' + cs.join(" · ") + "</div>";
        if (f.notas) x += '<div class="hints-text">' + esc(f.notas).replace(/\n/g, "<br>") + "</div>";
        if (f.registro.length) x += '<div class="hints-text"><small class="muted">' + T("app.log") + (f.logTotal > f.registro.length ? " " + T("app.last_of", { nLog: f.registro.length, logTotal: f.logTotal }) : "") + "</small>" + L(f.registro.map(esc)) + "</div>";
        if (f.conexiones.length) {
          x += '<div class="hints-text"><small class="muted">' + T("app.connections") + "</small>" + L(f.conexiones.map((c) =>
            itemLink(c.lista, c.id, c.nombre) + ' <small class="muted">' + esc(c.textList) + (c.cerrado ? " · " + T("app.crossed_out_3") : "") + "</small>" +
            (c.tipo ? " · " + esc(c.tipo) : "") + ' <span class="cn-points" title="' + T("app.intensity_of_5", { strength: c.fuerza }) + '">' + points(c.fuerza) + "</span>" + (c.nota ? " · " + esc(c.nota) : ""))) + "</div>";
        }
        return x + "</div>";
      }).join(""), false);
    } else {
      rest += hintsSection(T("app.involved_2"), '<p class="empty">' + T("app.this_roll_doesnt_name_anyone_from_your") + "</p>", false);
    }
    const nm = d.escena.messages.length;
    let esc2 = nm ? '<ol class="hints-scene">' + d.escena.messages.map((m) => '<li class="m-' + esc(m.tipo) + '">' + (m.tipo === "nota" ? "<small class=\"muted\">" + T("app.note") + "</small> " : "") +
      (m.tipo === "jugada" ? [m.texto && "<b>" + esc(m.texto) + "</b>", esc(m.respuesta || ""), m.significado && '<span class="hints-meaning">' + esc(m.significado) + "</span>"].filter(Boolean).join(" → ") : esc(m.texto)) + "</li>").join("") + "</ol>"
      : '<p class="empty">' + T("app.nothing_has_happened_yet_before_this") + "</p>";
    if (d.escena.named.length) esc2 += '<p><small class="muted">' + T("app.named_in_the_scene") + "</small> " + d.escena.named.map((n) => itemLink(n.lista, n.id, n.nombre) + ' <small class="muted">(' + esc(n.textList) + ")</small>").join(" · ") + "</p>";
    rest += hintsSection(T("app.scene_message_so_far", { x: (d.escena.numero || T("app.no_scene")), nm }), esc2, false);
    if (d.related.length) {
      rest += hintsSection(T("app.related", { nRelatedM: d.related.length }), L(d.related.map((x) => itemLink(x.lista, x.id, x.nombre) + ' <small class="muted">' + esc(x.textList) + " · " + esc(x.reasons.join(", ")) + "</small>")), false);
    }
    const cx = d.contexto;
    if (cx.relatedOnes.length || cx.others.length) {
      let c = cx.relatedOnes.map((n) => '<div class="hints-sheet"><button type="button" class="link" data-ctx-open="' + esc(n.id) + '" title="' + T("app.open_the_whole_note") + '">' + esc(n.titulo) + '</button> <small class="muted">' + esc(n.motivo) + '</small><div class="hints-text">' + noteHtml(n.excerpt || n.texto) + "</div></div>").join("");
      if (cx.others.length) c += '<p><small class="muted">' + T("app.other_notes_title_only") + "</small> " + cx.others.map((n) => '<button type="button" class="link" data-ctx-open="' + esc(n.id) + '">' + esc(n.titulo) + "</button>").join(" · ") + "</p>";
      rest += hintsSection(T("app.context_of_related_notes", { nRelatedF: cx.relatedOnes.length, x: (cx.relatedOnes.length + cx.others.length) }), c, false);
    }
    if (d.otros.length) rest += hintsSection(T("app.other_loose_ends"), d.otros.map((g) => "<p><small class=\"muted\">" + esc(g.textList) + ":</small> " + esc(g.names.join(", ")) + "</p>").join(""), false);
    h += '<details class="hints-sec hints-rest"><summary>' + T("app.everything_else") + "</summary>" + rest + "</details>";

    // Foot: more words (a roll that goes to the journal) and copy
    h += '<div class="hints-foot">';
    for (const i of d.inspiracion) h += '<button type="button" data-hints-more="' + i.atajo + '" data-entry="' + esc(d.entrada) + '" title="' + T("app.roll_more_words") + '" >' + T("app.roll_more", { text: esc(i.texto) }) + "</button>";
    h += '<button type="button" data-hints-copy="' + esc(d.entrada) + '" title="' + T("app.copies_all_of_this_as_plain_text") + '">' + T("app.copy_as_text") + "</button></div>";
    return '<div class="hints-body">' + h + "</div>";
  }

  function hintsText(id) {
    const e = App.game.journalEntry(id);
    return e ? N.hints.toText(buildHints(e)) : "";
  }

  function copyText(text, onFinish) {
    const manual = () => {
      const t = document.createElement("textarea");
      t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { /* no permission */ }
      t.remove();
      onFinish(ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => onFinish(true), manual);
    else manual();
  }

  N.hintsView = { buildHints, renderHintsBody, hintsText, copyText };
})(Narrador);
