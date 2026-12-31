// Help of the app: guides, step-by-step tutorials, «what's next» tips and «?» notes.
// All the text comes from the packs (`ayuda` block, see docs/pack-format.md), except the welcome of the empty journal;
// here is only how it is shown.
// The help is a visual layer: if something fails, the game goes on the same (that is why the entry points catch the errors).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const esc = U.escapeHtml;
  const $ = (s, r) => (r || document).querySelector(s);
  const A = (N.help = {});

  const MAX_NOTICES = 3;       // tips on screen at once
  const NOTICE_DURATION = 30000;   // ms a «what's next» tip lasts

  let tut = null;             // current tutorial: { id, t, i }
  let openViewKey = null;    // view opened by the tutorial (so as not to reopen it at each step)
  let highlighted = null;       // highlighted element

  const App = () => N.app;
  const cont = () => App().content.ayuda;

  // What is remembered about the help belongs to this browser (preferences), not to the game.
  function pref() {
    const p = App().prefs;
    if (!U.isObject(p.ayuda)) p.ayuda = {};
    if (!U.isObject(p.ayuda.vistos)) p.ayuda.vistos = {};
    return p.ayuda;
  }
  const save = () => App().savePreferences();

  // ---------- Welcome ----------
  // What is seen while the journal is empty. The questions are rolled on click (see `askExample`, in app.js), so
  // they have to be understood on their own, without the app asking for anything else (a test takes care of it).
  A.welcome = {
    texto: T("ayuda.the_adventure_table_te_ayuda_a"),
    invites: T("ayuda.proba_con_una_de_estas"),
    preguntas: [T("ayuda.que_quiere_la_mensajera"), T("ayuda.como_es_la_cripta"), T("ayuda.hay_alguien_en_la_taberna_probable")],
  };
  // `withQuestions`: false when there is no active pack (there would be nothing to answer them with).
  A.welcomeHtml = function (withQuestions) {
    const b = A.welcome;
    return '<div class="bienvenida"><p>' + esc(b.texto) + "</p>" + (withQuestions ? "<p>" + esc(b.invites) + '</p><div class="bienvenida-preguntas">' +
      b.preguntas.map((t, i) => '<button type="button" data-bienvenida="' + i + '" title="' + T("ayuda.hacer_esta_pregunta_y_tirar") + '">' + esc(t) + "</button>").join("") + "</div>" : "") + "</div>";
  };

  // ---------- Text with minimal formatting ----------
  // Paragraphs separated by an empty line; **bold**, `code` and [[tirar:procedimiento|Text]] (a button that runs it). No HTML from the pack.
  A.format = function (text) {
    const t = String(text === undefined || text === null ? "" : text).trim();
    if (!t) return "";
    return t.split(/\n{2,}/).map((p) => "<p>" + esc(p.trim()).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`(.+?)`/g, "<code>$1</code>").replace(/\[\[tirar:([\w.-]+)\|(.+?)\]\]/g, '<button type="button" data-ayuda-op="tirar" data-ayuda-v="$1" data-ayuda-t="$2">$2</button>').replace(/\n/g, "<br>") + "</p>").join("");
  };

  // ---------- Floating layer (tips and tutorial card) ----------
  // A dialog opened with showModal() makes everything outside it inert: while there is one open, the layer lives inside it.

  function layer() {
    let c = document.getElementById("capa-ayuda");
    if (!c) {
      c = document.createElement("div");
      c.id = "capa-ayuda";
      c.innerHTML = '<div class="ayuda-avisos" aria-live="polite"></div><div class="ayuda-tarjeta" role="dialog" aria-label="' + T("ayuda.tutorial") + '" hidden></div>';
    }
    const dlg = document.getElementById("dialogo");
    const target = dlg && dlg.open ? dlg : document.body;
    if (c.parentNode !== target) target.appendChild(c);
    return c;
  }

  function buttons(list) {
    return list.length ? '<div class="ayuda-botones">' + list.map((b) => '<button type="button" data-ayuda-op="' + b.op + '"' + (b.v !== undefined ? ' data-ayuda-v="' + esc(b.v) + '"' : "") +
      (b.primary ? ' class="primario"' : "") + (b.off ? " disabled" : "") + ">" + esc(b.texto) + "</button>").join("") + "</div>" : "";
  }

  function notice(o) {
    const cont = layer().querySelector(".ayuda-avisos");
    const el = document.createElement("div");
    el.className = "ayuda-aviso" + (o.cls ? " " + o.cls : "");
    if (o.clave) el.dataset.clave = o.clave;
    el.innerHTML = '<button type="button" class="ayuda-x" data-ayuda-op="cerrar-aviso" aria-label="' + T("ayuda.cerrar") + '">×</button>' + (o.titulo ? '<b class="ayuda-titulo">' + esc(o.titulo) + "</b>" : "") +
      '<div class="ayuda-texto">' + o.html + "</div>" + buttons(o.botones || []);
    el.desde = Date.now();
    cont.appendChild(el);
    // On a phone, one at a time: stacked, they cover the result of the roll. The one that just came out (e.g. in the same roll) waits for the next one.
    const max = window.matchMedia("(max-width: 760px)").matches ? 1 : MAX_NOTICES;
    while (cont.children.length > max) {
      const old = cont.firstChild;
      if (max === 1 && old.waitFor && Date.now() - old.desde < 5000) old.waitFor(); else old.remove();
    }
    if (o.lasts) setTimeout(() => { if (el.parentNode) el.remove(); }, o.lasts);
    return el;
  }

  // ---------- «?» notes ----------
  // A «?» button asks for the help of something specific in the content: lista:<id>, mapa:<list>, generador:<list> or valor:<id>.

  A.textOf = function (key) {
    const c = App().content;
    const [type, ...r] = String(key).split(":");
    const id = r.join(":");
    if (type === "lista") { const l = c.estado.listas[id]; return l && l.ayuda ? { titulo: l.texto || id, texto: l.ayuda } : null; }
    if (type === "mapa") { const l = c.estado.listas[id]; const t = l && ((l.mapa && l.mapa.ayuda) || l.ayuda); return t ? { titulo: (l.mapa && l.mapa.texto) || l.texto || id, texto: t } : null; }
    if (type === "mapa-guia") { const l = c.estado.listas[id]; const g = l && l.mapa && l.mapa.guia_rapida; return g && g.texto ? { titulo: g.titulo || g.boton || T("ayuda.como_se_usa"), texto: g.texto } : null; }
    if (type === "generador") { const l = c.estado.listas[id]; const g = l && l.mapa && l.mapa.generador; return g && g.ayuda ? { titulo: T("ayuda.generar_un_mapa"), texto: g.ayuda } : null; }
    if (type === "valor") { const v = c.estado.valores[id]; return v && v.ayuda ? { titulo: v.texto || id, texto: v.ayuda } : null; }
    return null;
  };

  A.button = function (key) {
    return A.textOf(key) ? ' <button type="button" class="ayuda-i" data-ayuda-op="nota" data-ayuda-v="' + esc(key) + '" title="' + T("ayuda.que_es_esto") + '" aria-label="' + T("ayuda.ayuda") + '">?</button>' : "";
  };

  A.note = function (key) {
    const t = A.textOf(key);
    if (!t) return;
    const prior = layer().querySelector('.ayuda-aviso[data-clave="nota:' + key.replace(/"/g, "") + '"]');
    if (prior) { prior.remove(); return; }   // a second click on the «?» closes it
    notice({ cls: "ayuda-nota", titulo: t.titulo, html: A.format(t.texto), clave: "nota:" + key.replace(/"/g, "") });
  };

  // ---------- Tips that wait ----------
  // A tip cannot cover the questions of the welcome (it happens on a phone): if it would cover them, it waits for the first roll.

  let waitTime = [];   // functions that try a tip again; they return true if they showed it

  function questionsCover(el) {
    const dlg = document.getElementById("dialogo");
    if (dlg && dlg.open) return false;   // the tip is inside the window, not over the journal
    const a = el.getBoundingClientRect();
    return Array.from(document.querySelectorAll("[data-bienvenida]")).some((b) => {
      const r = b.getBoundingClientRect();
      return a.left < r.right && r.left < a.right && a.top < r.bottom && r.top < a.bottom;
    });
  }

  // `undo`: what has to be unmarked if it is not seen; `again`: how to try it again.
  function nonBlockingNotice(o, undo, again) {
    const el = notice(o);
    el.waitFor = () => { el.remove(); undo(); waitTime.push(again); };
    if (!questionsCover(el)) return true;
    el.waitFor();
    return false;
  }

  // After a roll: it shows the first one that was waiting (one per roll).
  function showWaiting() {
    const queue = waitTime;
    waitTime = [];
    while (queue.length) if (queue.shift()()) { waitTime = queue.concat(waitTime); return true; }
    return false;
  }

  // ---------- «What's next» tips ----------

  function matches(s, type, d) {
    const w = s.cuando || {};
    if (type === "jugada") return !!((w.procedimiento && w.procedimiento === d.procedimiento) || (w.intencion && w.intencion === N.interpreter.baseId(d.intencion)));
    return w.evento === type;
  }

  function emptyList(id) {
    const p = App().partida;
    return !p.list(id).some((x) => !x.cerrado);
  }

  // The section `id` of the guide of pack `pid` (for a tip's «See the guide» button).
  function guideSection(pid, id) {
    const g = cont().guias[pid];
    return g && (g.secciones || []).find((s) => s && s.id === id);
  }

  // Opens Guides with the pack's guide unfolded and brings that section into view.
  function openSection(pid, id) {
    A.dialog(pid);
    const el = Array.from(document.querySelectorAll(".ayuda-guia .ayuda-seccion")).find((x) => x.dataset.seccion === id && x.closest(".ayuda-guia").dataset.paquete === pid);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    el.classList.add("ayuda-destacada");
  }

  // `type`: "jugada" ({ procedimiento, intencion }) or an event ("inicio", "partida-nueva", "mapa-abierto", "mapa-generado", "ubicacion-cambiada", or one of the pack's own).
  A.event = function (type, d) {
    try {
      const p = pref();
      if (p.avisos === false || tut) return;
      if (type === "jugada" && showWaiting()) return;
      for (const s of cont().sugerencias) {
        if (!matches(s, type, d || {})) continue;
        const key = s.paquete + ":" + (s.id || s.texto);
        if (s.una_vez !== false && p.vistos[key]) continue;
        if (s.lista_vacia && !emptyList(s.lista_vacia)) continue;
        if (layer().querySelector('.ayuda-aviso[data-clave="' + key.replace(/"/g, "") + '"]')) return;
        if (s.una_vez !== false) { p.vistos[key] = true; save(); }
        const bs = [];
        if (s.ejemplo) bs.push({ texto: T("ayuda.probar", { ejemplo: s.ejemplo }), op: "ejemplo", v: s.ejemplo });
        if (s.tutorial && cont().tutoriales[s.tutorial]) bs.push({ texto: T("ayuda.ver_el_tutorial"), op: "tutorial", v: s.tutorial });
        if (s.guia && guideSection(s.paquete, s.guia)) bs.push({ texto: T("ayuda.ver_la_guia"), op: "guia-seccion", v: s.paquete + "|" + s.guia, primary: true });
        bs.push({ texto: T("ayuda.no_mostrar_mas_avisos"), op: "sin-avisos" });
        const game = App().partida;
        return nonBlockingNotice({ cls: "ayuda-sugerencia", titulo: s.titulo || T("ayuda.para_seguir"), html: A.format(s.texto), botones: bs, clave: key, lasts: NOTICE_DURATION },
          () => { if (s.una_vez !== false) { delete p.vistos[key]; save(); } },
          () => App().partida === game && A.event(type, d));   // one per event; if another game was opened, it no longer applies
      }
    } catch (e) { /* the help never breaks the game */ }
  };

  // When the app opens, it offers (only once) the tutorials the pack marks with `ofrecer`.
  A.onStart = function () {
    try {
      A.event("inicio");
      if (!layer().querySelector(".ayuda-aviso")) offerTutorial();
    } catch (e) { /* same */ }
  };

  function offerTutorial() {
    const p = pref();
    if (p.avisos === false) return false;
    const t = Object.values(cont().tutoriales).find((x) => x.ofrecer && !p.vistos["tut:" + x.id] && !p.vistos["ofrecido:" + x.id]);
    if (!t) return false;
    p.vistos["ofrecido:" + t.id] = true;
    save();
    return nonBlockingNotice({ cls: "ayuda-sugerencia", titulo: T("ayuda.tutorial_disponible"), html: A.format("**" + (t.titulo || t.id) + "**" + (t.descripcion ? "\n\n" + t.descripcion : "")),
      botones: [{ texto: T("ayuda.empezar"), op: "tutorial", v: t.id, primary: true }, { texto: T("ayuda.mas_tarde"), op: "cerrar-aviso" }, { texto: T("ayuda.no_mostrar_mas_avisos"), op: "sin-avisos" }], lasts: NOTICE_DURATION },
      () => { delete p.vistos["ofrecido:" + t.id]; save(); }, offerTutorial);
  }

  // ---------- Step-by-step tutorial ----------

  function itemOf(where) {
    if (!where) return null;
    const [type, ...r] = String(where).split(":");
    const v = r.join(":");
    const app = App();
    switch (type) {
      case "entrada": return $("#form-entrada");
      case "atajos": return $("#atajos");
      case "diario": return $("#diario");
      case "panel": return $("#panel");
      case "escena": return $('[data-seccion="contexto"] > summary'); // scenes are now Context notes
      case "seccion": { const s = $('[data-seccion="' + v.replace(/"/g, "") + '"]'); return s && s.querySelector("summary"); }
      case "accion": return $('[data-accion="' + v.replace(/"/g, "") + '"]');
      case "css": try { return $(v); } catch (e) { return null; }
      case "menu": case "atajo": {
        const shortcuts = app.content.interprete.atajos;
        const i = shortcuts.findIndex((a) => (type === "atajo" ? a.texto === v : a.paquete === v));
        if (i < 0) return null;
        const btn = $('#atajos [data-atajo="' + i + '"]');
        const det = btn && btn.closest("details.menu-atajos");
        if (type === "menu") return det ? det.querySelector("summary") : btn;
        if (det && !det.open) det.open = true;
        return btn;
      }
      default: return null;
    }
  }

  function clearHighlight() {
    if (highlighted) highlighted.classList.remove("ayuda-resalte");
    highlighted = null;
  }

  function dialogOpen() { const d = $("#dialogo"); return !!(d && d.open); }

  function openView(what) {
    if (!what) return;
    if (what === "cerrar") { App().openView("cerrar"); openViewKey = null; return; }
    // The map and the plan open next to the journal (not in a window): they also count as open.
    if (what === openViewKey && (dialogOpen() || App().sidePanelOpen())) return;
    openViewKey = what;
    App().openView(what);
  }

  function showStep() {
    if (!tut) return;
    const step = tut.t.pasos[tut.i];
    clearHighlight();
    openView(step.abrir);
    // With the view already open, the element is looked for (a bit later, so that it finishes painting).
    setTimeout(() => {
      if (!tut) return;
      let el = itemOf(step.donde);
      // What is outside is inert while a modal dialog is open: the dialog this step did not ask for is closed.
      if (el && dialogOpen() && !el.closest("#dialogo") && !step.abrir) { App().closeDialog(); openViewKey = null; el = itemOf(step.donde); }
      const c = layer();
      if (el) {
        el.classList.add("ayuda-resalte");
        highlighted = el;
        if (el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
      const n = tut.t.pasos.length, lastOne = tut.i === n - 1;
      const t = c.querySelector(".ayuda-tarjeta");
      t.innerHTML = '<div class="ayuda-progreso">' + T("ayuda.paso_de", { titulo: esc(tut.t.titulo || tut.id), x: (tut.i + 1), n }) + "</div>" +
        (step.titulo ? '<b class="ayuda-titulo">' + esc(step.titulo) + "</b>" : "") + '<div class="ayuda-texto">' + A.format(step.texto) + "</div>" +
        (step.donde && !el ? '<p class="ayuda-nota-chica">' + T("ayuda.no_encuentro_eso_en_pantalla_ahora") + "</p>" : "") +
        buttons([{ texto: T("ayuda.anterior"), op: "tut-ant", off: tut.i === 0 }].concat(step.ejemplo ? [{ texto: T("ayuda.probar", { ejemplo: step.ejemplo }), op: "ejemplo", v: step.ejemplo }] : [],
          [{ texto: lastOne ? T("ayuda.terminar") : T("ayuda.siguiente"), op: "tut-sig", primary: true }, { texto: T("ayuda.salir"), op: "tut-salir" }]));
      t.hidden = false;
      // The card goes on the side opposite to the highlighted element, so as not to cover it.
      let below = true;
      if (el) { const r = el.getBoundingClientRect(); below = r.top + r.height / 2 < window.innerHeight / 2; }
      t.classList.toggle("arriba", !below);
    }, 40);
  }

  A.tutorial = function (id, from) {
    try {
      const t = cont().tutoriales[id];
      if (!t || !Array.isArray(t.pasos) || !t.pasos.length) return;
      if (dialogOpen()) App().closeDialog();
      openViewKey = null;
      layer().querySelector(".ayuda-avisos").innerHTML = "";
      tut = { id, t, i: Math.max(0, Math.min(from || 0, t.pasos.length - 1)) };
      showStep();
    } catch (e) { tut = null; }
  };

  A.leaveTutorial = function (finished) {
    if (tut && finished) { pref().vistos["tut:" + tut.id] = true; save(); }
    tut = null;
    clearHighlight();
    const t = layer().querySelector(".ayuda-tarjeta");
    t.hidden = true;
    t.innerHTML = "";
    if (openViewKey) App().openView("cerrar");
    openViewKey = null;
  };

  function goToStep(delta) {
    if (!tut) return;
    const i = tut.i + delta;
    if (i < 0) return;
    if (i >= tut.t.pasos.length) { A.leaveTutorial(true); return; }
    tut.i = i;
    showStep();
  }

  // ---------- Guides and tutorials (window) ----------

  A.packsWithHelp = function () {
    const c = App().content, ay = c.ayuda;
    return c.paquetes.filter((d) => ay.guias[d.id] || Object.values(ay.tutoriales).some((t) => t.paquete === d.id));
  };

  A.hasHelp = function (pid) {
    const ay = App().content.ayuda;
    return !!(ay.guias[pid] || Object.values(ay.tutoriales).some((t) => t.paquete === pid));
  };

  function guideHtml(d, openOne) {
    const ay = App().content.ayuda, g = ay.guias[d.id] || {};
    const seenSoFar = pref().vistos;
    const name = d.nombre_corto || d.nombre || d.id;
    let h = '<details class="ayuda-guia" data-paquete="' + esc(d.id) + '"' + (openOne ? " open" : "") + "><summary><b>" + esc(g.titulo || name) + "</b>" +
      (g.titulo && g.titulo.toLowerCase().indexOf(name.toLowerCase()) < 0 ? ' <small>' + esc(name) + "</small>" : "") + "</summary>";
    if (g.intro) h += '<div class="ayuda-texto">' + A.format(g.intro) + "</div>";
    for (const s of g.secciones || []) {
      h += "<section class=\"ayuda-seccion\"" + (s.id ? ' data-seccion="' + esc(s.id) + '"' : "") + ">" + (s.titulo ? "<h4>" + esc(s.titulo) + "</h4>" : "") + '<div class="ayuda-texto">' + A.format(s.texto) + "</div>";
      if ((s.ejemplos || []).length) h += '<div class="ayuda-ejemplos"><small>' + T("ayuda.para_escribir_un_clic_lo_pone") + "</small>" + s.ejemplos.map((e) => '<button type="button" class="ayuda-ejemplo" data-ayuda-op="ejemplo" data-ayuda-v="' + esc(e) + '">' + esc(e) + "</button>").join("") + "</div>";
      if (s.tutorial && ay.tutoriales[s.tutorial]) h += '<p><button type="button" data-ayuda-op="tutorial" data-ayuda-v="' + esc(s.tutorial) + '">' + T("ayuda.tutorial_2", { x: esc(ay.tutoriales[s.tutorial].titulo || s.tutorial) }) + "</button></p>";
      h += "</section>";
    }
    const tuts = Object.values(ay.tutoriales).filter((t) => t.paquete === d.id);
    if (tuts.length) {
      h += '<section class="ayuda-seccion"><h4>' + T("ayuda.tutoriales") + '</h4><ul class="ayuda-tuts">' + tuts.map((t) => "<li><div><b>" + esc(t.titulo || t.id) + "</b>" + (seenSoFar["tut:" + t.id] ? ' <span class="insignia">' + T("ayuda.hecho") + "</span>" : "") +
        (t.descripcion ? "<br><small>" + esc(t.descripcion) + "</small>" : "") + '</div><button type="button" class="primario" data-ayuda-op="tutorial" data-ayuda-v="' + esc(t.id) + '">' + (seenSoFar["tut:" + t.id] ? T("ayuda.repetir") : T("ayuda.empezar")) + "</button></li>").join("") + "</ul></section>";
    }
    return h + "</details>";
  }

  A.dialog = function (openPid) {
    const list = A.packsWithHelp();
    let h = "<h2>" + T("ayuda.guias_y_tutoriales") + "</h2>";
    h += '<p class="ayuda-intro">' + T("ayuda.cada_herramienta_paquete_activo_puede") + " " +
      '<button type="button" data-accion="ayuda">' + T("ayuda.atajos_y_convenciones_del_cuadro_de") + "</button></p>";
    if (!list.length) h += '<p class="vacio">' + T("ayuda.los_paquetes_activos_no_traen_guias") + "</p>";
    for (const d of list) h += guideHtml(d, d.id === openPid || (!openPid && list.length === 1));
    h += "<h3>" + T("ayuda.avisos") + '</h3><label class="ayuda-opcion"><input type="checkbox" data-ayuda-op="avisos"' + (pref().avisos === false ? "" : " checked") + "> " + T("ayuda.mostrar_avisos_de_que_probar_ahora") + "</label>" +
      '<p><button type="button" data-ayuda-op="reiniciar" title="' + T("ayuda.los_avisos_salen_una_sola_vez") + '">' + T("ayuda.volver_a_mostrar_los_avisos_y") + "</button></p>";
    App().openDialog(h);
  };

  // ---------- Clicks ----------

  function putInInput(text) {
    if (dialogOpen()) App().closeDialog();
    const e = $("#texto-entrada");
    if (!e) return;
    e.value = text;
    e.focus();
    e.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function onClick(ev) {
    const b = ev.target.closest && ev.target.closest("[data-ayuda-op]");
    if (!b || b.type === "checkbox") return;
    const op = b.dataset.ayudaOp, v = b.dataset.ayudaV;
    try {
      switch (op) {
        case "guia": A.dialog(v); break;
        case "guia-seccion": { const a = b.closest(".ayuda-aviso"); if (a) a.remove(); const i = v.indexOf("|"); openSection(v.slice(0, i), v.slice(i + 1)); break; }
        case "ejemplo": putInInput(v); break;
        case "tutorial": A.tutorial(v); break;
        case "nota": A.note(v); break;
        case "tirar": App().launchProcedure(v, b.dataset.ayudaT); break;
        case "cerrar-aviso": { const a = b.closest(".ayuda-aviso"); if (a) a.remove(); break; }
        case "sin-avisos": { pref().avisos = false; save(); layer().querySelector(".ayuda-avisos").innerHTML = ""; notice({ html: A.format(T("ayuda.listo_no_hay_mas_avisos_los")), lasts: 6000 }); break; }
        case "reiniciar": { pref().vistos = {}; pref().avisos = true; save(); A.dialog(); notice({ html: A.format(T("ayuda.listo_los_avisos_y_la_oferta")), lasts: 7000 }); break; }
        case "tut-ant": goToStep(-1); break;
        case "tut-sig": goToStep(1); break;
        case "tut-salir": A.leaveTutorial(false); break;
        default: break;
      }
    } catch (e) { /* the help never breaks the game */ }
  }

  function onChange(ev) {
    const t = ev.target;
    if (t.dataset && t.dataset.ayudaOp === "avisos") { pref().avisos = !!t.checked; save(); }
  }

  // It is called at the end of the app's event wiring, so that these clicks are processed after the app's.
  A.start = function () {
    document.addEventListener("click", onClick);
    document.addEventListener("change", onChange);
    const dlg = document.getElementById("dialogo");
    if (dlg) {
      // When a dialog opens or closes, the layer moves inside or outside.
      new MutationObserver(() => { layer(); if (!dlg.open && !/^(mapa|mazmorra)/.test(openViewKey || "")) openViewKey = null; }).observe(dlg, { attributes: true, attributeFilter: ["open"] });
    }
    document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && tut && !dialogOpen()) A.leaveTutorial(false); });
    // When the window shrinks or the phone is rotated, a visible tip can end up over the questions of the welcome.
    window.addEventListener("resize", () => { for (const el of document.querySelectorAll(".ayuda-aviso")) if (el.waitFor && questionsCover(el)) el.waitFor(); });
    layer();
  };
})(Narrador);
