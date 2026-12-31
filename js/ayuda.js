// Ayuda del Narrador: guías, tutoriales paso a paso, avisos de «qué sigue» y notas «?».
// Todo el texto sale de los paquetes (bloque `ayuda`, ver docs/formato-paquetes.md), menos la bienvenida del diario vacío;
// acá solo está cómo se muestra.
// La ayuda es una capa visual: si falla algo, el juego sigue igual (por eso los puntos de entrada atrapan los errores).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utiles;
  const esc = U.escaparHtml;
  const $ = (s, r) => (r || document).querySelector(s);
  const A = (N.ayuda = {});

  const MAX_AVISOS = 3;       // avisos a la vez en pantalla
  const DURA_AVISO = 30000;   // ms que dura un aviso de «qué sigue»

  let tut = null;             // tutorial en curso: { id, t, i }
  let vistaAbierta = null;    // vista que abrió el tutorial (para no reabrirla en cada paso)
  let resaltado = null;       // elemento resaltado

  const App = () => N.app;
  const cont = () => App().contenido.ayuda;

  // Lo que se recuerda de la ayuda es de este navegador (preferencias), no de la partida.
  function pref() {
    const p = App().prefs;
    if (!U.esObjeto(p.ayuda)) p.ayuda = {};
    if (!U.esObjeto(p.ayuda.vistos)) p.ayuda.vistos = {};
    return p.ayuda;
  }
  const guardar = () => App().guardarPreferencias();

  // ---------- Bienvenida ----------
  // Lo que se ve mientras el diario está vacío. Las preguntas se tiran al hacer clic (ver `preguntarEjemplo`, en app.js), así que
  // tienen que entenderse solas, sin que la app pida nada más (lo cuida una prueba).
  A.bienvenida = {
    texto: T("ayuda.the_adventure_table_te_ayuda_a"),
    invita: T("ayuda.proba_con_una_de_estas"),
    preguntas: [T("ayuda.que_quiere_la_mensajera"), T("ayuda.como_es_la_cripta"), T("ayuda.hay_alguien_en_la_taberna_probable")],
  };
  // `conPreguntas`: false cuando no hay ningún paquete activo (no habría con qué responderlas).
  A.htmlBienvenida = function (conPreguntas) {
    const b = A.bienvenida;
    return '<div class="bienvenida"><p>' + esc(b.texto) + "</p>" + (conPreguntas ? "<p>" + esc(b.invita) + '</p><div class="bienvenida-preguntas">' +
      b.preguntas.map((t, i) => '<button type="button" data-bienvenida="' + i + '" title="' + T("ayuda.hacer_esta_pregunta_y_tirar") + '">' + esc(t) + "</button>").join("") + "</div>" : "") + "</div>";
  };

  // ---------- Texto con formato mínimo ----------
  // Párrafos separados por una línea en blanco; **negrita**, `código` y [[tirar:procedimiento|Texto]] (un botón que lo corre). Nada de HTML del paquete.
  A.formato = function (texto) {
    const t = String(texto === undefined || texto === null ? "" : texto).trim();
    if (!t) return "";
    return t.split(/\n{2,}/).map((p) => "<p>" + esc(p.trim()).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`(.+?)`/g, "<code>$1</code>").replace(/\[\[tirar:([\w.-]+)\|(.+?)\]\]/g, '<button type="button" data-ayuda-op="tirar" data-ayuda-v="$1" data-ayuda-t="$2">$2</button>').replace(/\n/g, "<br>") + "</p>").join("");
  };

  // ---------- Capa flotante (avisos y tarjeta del tutorial) ----------
  // Un diálogo abierto con showModal() deja inerte todo lo que no está adentro: mientras haya uno abierto, la capa vive dentro de él.

  function capa() {
    let c = document.getElementById("capa-ayuda");
    if (!c) {
      c = document.createElement("div");
      c.id = "capa-ayuda";
      c.innerHTML = '<div class="ayuda-avisos" aria-live="polite"></div><div class="ayuda-tarjeta" role="dialog" aria-label="' + T("ayuda.tutorial") + '" hidden></div>';
    }
    const dlg = document.getElementById("dialogo");
    const destino = dlg && dlg.open ? dlg : document.body;
    if (c.parentNode !== destino) destino.appendChild(c);
    return c;
  }

  function botones(lista) {
    return lista.length ? '<div class="ayuda-botones">' + lista.map((b) => '<button type="button" data-ayuda-op="' + b.op + '"' + (b.v !== undefined ? ' data-ayuda-v="' + esc(b.v) + '"' : "") +
      (b.primario ? ' class="primario"' : "") + (b.apagado ? " disabled" : "") + ">" + esc(b.texto) + "</button>").join("") + "</div>" : "";
  }

  function aviso(o) {
    const cont = capa().querySelector(".ayuda-avisos");
    const el = document.createElement("div");
    el.className = "ayuda-aviso" + (o.clase ? " " + o.clase : "");
    if (o.clave) el.dataset.clave = o.clave;
    el.innerHTML = '<button type="button" class="ayuda-x" data-ayuda-op="cerrar-aviso" aria-label="' + T("ayuda.cerrar") + '">×</button>' + (o.titulo ? '<b class="ayuda-titulo">' + esc(o.titulo) + "</b>" : "") +
      '<div class="ayuda-texto">' + o.html + "</div>" + botones(o.botones || []);
    el.desde = Date.now();
    cont.appendChild(el);
    // En celular, de a uno: apilados tapan el resultado de la tirada. El que recién salió (ej. en la misma tirada) espera a la próxima.
    const max = window.matchMedia("(max-width: 760px)").matches ? 1 : MAX_AVISOS;
    while (cont.children.length > max) {
      const viejo = cont.firstChild;
      if (max === 1 && viejo.esperar && Date.now() - viejo.desde < 5000) viejo.esperar(); else viejo.remove();
    }
    if (o.dura) setTimeout(() => { if (el.parentNode) el.remove(); }, o.dura);
    return el;
  }

  // ---------- Notas «?» ----------
  // Un botón «?» pide la ayuda de algo concreto del contenido: lista:<id>, mapa:<lista>, generador:<lista> o valor:<id>.

  A.textoDe = function (clave) {
    const c = App().contenido;
    const [tipo, ...r] = String(clave).split(":");
    const id = r.join(":");
    if (tipo === "lista") { const l = c.estado.listas[id]; return l && l.ayuda ? { titulo: l.texto || id, texto: l.ayuda } : null; }
    if (tipo === "mapa") { const l = c.estado.listas[id]; const t = l && ((l.mapa && l.mapa.ayuda) || l.ayuda); return t ? { titulo: (l.mapa && l.mapa.texto) || l.texto || id, texto: t } : null; }
    if (tipo === "mapa-guia") { const l = c.estado.listas[id]; const g = l && l.mapa && l.mapa.guia_rapida; return g && g.texto ? { titulo: g.titulo || g.boton || T("ayuda.como_se_usa"), texto: g.texto } : null; }
    if (tipo === "generador") { const l = c.estado.listas[id]; const g = l && l.mapa && l.mapa.generador; return g && g.ayuda ? { titulo: T("ayuda.generar_un_mapa"), texto: g.ayuda } : null; }
    if (tipo === "valor") { const v = c.estado.valores[id]; return v && v.ayuda ? { titulo: v.texto || id, texto: v.ayuda } : null; }
    return null;
  };

  A.boton = function (clave) {
    return A.textoDe(clave) ? ' <button type="button" class="ayuda-i" data-ayuda-op="nota" data-ayuda-v="' + esc(clave) + '" title="' + T("ayuda.que_es_esto") + '" aria-label="' + T("ayuda.ayuda") + '">?</button>' : "";
  };

  A.nota = function (clave) {
    const t = A.textoDe(clave);
    if (!t) return;
    const previo = capa().querySelector('.ayuda-aviso[data-clave="nota:' + clave.replace(/"/g, "") + '"]');
    if (previo) { previo.remove(); return; }   // un segundo clic en el «?» la cierra
    aviso({ clase: "ayuda-nota", titulo: t.titulo, html: A.formato(t.texto), clave: "nota:" + clave.replace(/"/g, "") });
  };

  // ---------- Avisos que esperan ----------
  // Un aviso no puede tapar las preguntas de la bienvenida (pasa en celular): si las taparía, espera a la primera tirada.

  let espera = [];   // funciones que vuelven a intentar un aviso; devuelven true si lo mostraron

  function tapaPreguntas(el) {
    const dlg = document.getElementById("dialogo");
    if (dlg && dlg.open) return false;   // el aviso está adentro de la ventana, no sobre el diario
    const a = el.getBoundingClientRect();
    return Array.from(document.querySelectorAll("[data-bienvenida]")).some((b) => {
      const r = b.getBoundingClientRect();
      return a.left < r.right && r.left < a.right && a.top < r.bottom && r.top < a.bottom;
    });
  }

  // `deshacer`: lo que hay que desmarcar si no se llega a ver; `otraVez`: cómo volver a intentarlo.
  function avisoSinTapar(o, deshacer, otraVez) {
    const el = aviso(o);
    el.esperar = () => { el.remove(); deshacer(); espera.push(otraVez); };
    if (!tapaPreguntas(el)) return true;
    el.esperar();
    return false;
  }

  // Después de una tirada: muestra el primero que estaba esperando (uno por tirada).
  function mostrarEnEspera() {
    const cola = espera;
    espera = [];
    while (cola.length) if (cola.shift()()) { espera = cola.concat(espera); return true; }
    return false;
  }

  // ---------- Avisos de «qué sigue» ----------

  function coincide(s, tipo, d) {
    const w = s.cuando || {};
    if (tipo === "jugada") return !!((w.procedimiento && w.procedimiento === d.procedimiento) || (w.intencion && w.intencion === N.interprete.idBase(d.intencion)));
    return w.evento === tipo;
  }

  function listaVacia(id) {
    const p = App().partida;
    return !p.lista(id).some((x) => !x.cerrado);
  }

  // La sección `id` de la guía del paquete `pid` (para el botón «Ver la guía» de un aviso).
  function seccionGuia(pid, id) {
    const g = cont().guias[pid];
    return g && (g.secciones || []).find((s) => s && s.id === id);
  }

  // Abre Guías con la guía del paquete desplegada y lleva la vista a esa sección.
  function abrirSeccion(pid, id) {
    A.dialogo(pid);
    const el = Array.from(document.querySelectorAll(".ayuda-guia .ayuda-seccion")).find((x) => x.dataset.seccion === id && x.closest(".ayuda-guia").dataset.paquete === pid);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    el.classList.add("ayuda-destacada");
  }

  // `tipo`: "jugada" ({ procedimiento, intencion }) o un evento ("inicio", "partida-nueva", "mapa-abierto", "mapa-generado", "ubicacion-cambiada", o uno propio del paquete).
  A.evento = function (tipo, d) {
    try {
      const p = pref();
      if (p.avisos === false || tut) return;
      if (tipo === "jugada" && mostrarEnEspera()) return;
      for (const s of cont().sugerencias) {
        if (!coincide(s, tipo, d || {})) continue;
        const clave = s.paquete + ":" + (s.id || s.texto);
        if (s.una_vez !== false && p.vistos[clave]) continue;
        if (s.lista_vacia && !listaVacia(s.lista_vacia)) continue;
        if (capa().querySelector('.ayuda-aviso[data-clave="' + clave.replace(/"/g, "") + '"]')) return;
        if (s.una_vez !== false) { p.vistos[clave] = true; guardar(); }
        const bs = [];
        if (s.ejemplo) bs.push({ texto: T("ayuda.probar", { ejemplo: s.ejemplo }), op: "ejemplo", v: s.ejemplo });
        if (s.tutorial && cont().tutoriales[s.tutorial]) bs.push({ texto: T("ayuda.ver_el_tutorial"), op: "tutorial", v: s.tutorial });
        if (s.guia && seccionGuia(s.paquete, s.guia)) bs.push({ texto: T("ayuda.ver_la_guia"), op: "guia-seccion", v: s.paquete + "|" + s.guia, primario: true });
        bs.push({ texto: T("ayuda.no_mostrar_mas_avisos"), op: "sin-avisos" });
        const partida = App().partida;
        return avisoSinTapar({ clase: "ayuda-sugerencia", titulo: s.titulo || T("ayuda.para_seguir"), html: A.formato(s.texto), botones: bs, clave: clave, dura: DURA_AVISO },
          () => { if (s.una_vez !== false) { delete p.vistos[clave]; guardar(); } },
          () => App().partida === partida && A.evento(tipo, d));   // uno por evento; si se pasó a otra partida, ya no va
      }
    } catch (e) { /* la ayuda nunca rompe el juego */ }
  };

  // Al abrir la app, ofrece (una sola vez) los tutoriales que el paquete marca con `ofrecer`.
  A.alIniciar = function () {
    try {
      A.evento("inicio");
      if (!capa().querySelector(".ayuda-aviso")) ofrecerTutorial();
    } catch (e) { /* idem */ }
  };

  function ofrecerTutorial() {
    const p = pref();
    if (p.avisos === false) return false;
    const t = Object.values(cont().tutoriales).find((x) => x.ofrecer && !p.vistos["tut:" + x.id] && !p.vistos["ofrecido:" + x.id]);
    if (!t) return false;
    p.vistos["ofrecido:" + t.id] = true;
    guardar();
    return avisoSinTapar({ clase: "ayuda-sugerencia", titulo: T("ayuda.tutorial_disponible"), html: A.formato("**" + (t.titulo || t.id) + "**" + (t.descripcion ? "\n\n" + t.descripcion : "")),
      botones: [{ texto: T("ayuda.empezar"), op: "tutorial", v: t.id, primario: true }, { texto: T("ayuda.mas_tarde"), op: "cerrar-aviso" }, { texto: T("ayuda.no_mostrar_mas_avisos"), op: "sin-avisos" }], dura: DURA_AVISO },
      () => { delete p.vistos["ofrecido:" + t.id]; guardar(); }, ofrecerTutorial);
  }

  // ---------- Tutorial paso a paso ----------

  function elementoDe(donde) {
    if (!donde) return null;
    const [tipo, ...r] = String(donde).split(":");
    const v = r.join(":");
    const app = App();
    switch (tipo) {
      case "entrada": return $("#form-entrada");
      case "atajos": return $("#atajos");
      case "diario": return $("#diario");
      case "panel": return $("#panel");
      case "escena": return $('[data-seccion="contexto"] > summary'); // las escenas ahora son notas de Contexto
      case "seccion": { const s = $('[data-seccion="' + v.replace(/"/g, "") + '"]'); return s && s.querySelector("summary"); }
      case "accion": return $('[data-accion="' + v.replace(/"/g, "") + '"]');
      case "css": try { return $(v); } catch (e) { return null; }
      case "menu": case "atajo": {
        const atajos = app.contenido.interprete.atajos;
        const i = atajos.findIndex((a) => (tipo === "atajo" ? a.texto === v : a.paquete === v));
        if (i < 0) return null;
        const btn = $('#atajos [data-atajo="' + i + '"]');
        const det = btn && btn.closest("details.menu-atajos");
        if (tipo === "menu") return det ? det.querySelector("summary") : btn;
        if (det && !det.open) det.open = true;
        return btn;
      }
      default: return null;
    }
  }

  function quitarResalte() {
    if (resaltado) resaltado.classList.remove("ayuda-resalte");
    resaltado = null;
  }

  function dialogoAbierto() { const d = $("#dialogo"); return !!(d && d.open); }

  function abrirVista(que) {
    if (!que) return;
    if (que === "cerrar") { App().abrirVista("cerrar"); vistaAbierta = null; return; }
    // El mapa y el plano se abren al lado del registro (no en una ventana): también cuentan como abiertos.
    if (que === vistaAbierta && (dialogoAbierto() || App().lateralAbierto())) return;
    vistaAbierta = que;
    App().abrirVista(que);
  }

  function mostrarPaso() {
    if (!tut) return;
    const paso = tut.t.pasos[tut.i];
    quitarResalte();
    abrirVista(paso.abrir);
    // Con la vista ya abierta, se busca el elemento (un poco después, para que termine de pintarse).
    setTimeout(() => {
      if (!tut) return;
      let el = elementoDe(paso.donde);
      // Lo de afuera está inerte mientras hay un diálogo modal abierto: se cierra el diálogo que no pidió este paso.
      if (el && dialogoAbierto() && !el.closest("#dialogo") && !paso.abrir) { App().cerrarDialogo(); vistaAbierta = null; el = elementoDe(paso.donde); }
      const c = capa();
      if (el) {
        el.classList.add("ayuda-resalte");
        resaltado = el;
        if (el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
      const n = tut.t.pasos.length, ultimo = tut.i === n - 1;
      const t = c.querySelector(".ayuda-tarjeta");
      t.innerHTML = '<div class="ayuda-progreso">' + T("ayuda.paso_de", { titulo: esc(tut.t.titulo || tut.id), x: (tut.i + 1), n }) + "</div>" +
        (paso.titulo ? '<b class="ayuda-titulo">' + esc(paso.titulo) + "</b>" : "") + '<div class="ayuda-texto">' + A.formato(paso.texto) + "</div>" +
        (paso.donde && !el ? '<p class="ayuda-nota-chica">' + T("ayuda.no_encuentro_eso_en_pantalla_ahora") + "</p>" : "") +
        botones([{ texto: T("ayuda.anterior"), op: "tut-ant", apagado: tut.i === 0 }].concat(paso.ejemplo ? [{ texto: T("ayuda.probar", { ejemplo: paso.ejemplo }), op: "ejemplo", v: paso.ejemplo }] : [],
          [{ texto: ultimo ? T("ayuda.terminar") : T("ayuda.siguiente"), op: "tut-sig", primario: true }, { texto: T("ayuda.salir"), op: "tut-salir" }]));
      t.hidden = false;
      // La tarjeta se pone del lado opuesto al elemento resaltado, para no taparlo.
      let abajo = true;
      if (el) { const r = el.getBoundingClientRect(); abajo = r.top + r.height / 2 < window.innerHeight / 2; }
      t.classList.toggle("arriba", !abajo);
    }, 40);
  }

  A.tutorial = function (id, desde) {
    try {
      const t = cont().tutoriales[id];
      if (!t || !Array.isArray(t.pasos) || !t.pasos.length) return;
      if (dialogoAbierto()) App().cerrarDialogo();
      vistaAbierta = null;
      capa().querySelector(".ayuda-avisos").innerHTML = "";
      tut = { id, t, i: Math.max(0, Math.min(desde || 0, t.pasos.length - 1)) };
      mostrarPaso();
    } catch (e) { tut = null; }
  };

  A.salirTutorial = function (terminado) {
    if (tut && terminado) { pref().vistos["tut:" + tut.id] = true; guardar(); }
    tut = null;
    quitarResalte();
    const t = capa().querySelector(".ayuda-tarjeta");
    t.hidden = true;
    t.innerHTML = "";
    if (vistaAbierta) App().abrirVista("cerrar");
    vistaAbierta = null;
  };

  function irAlPaso(delta) {
    if (!tut) return;
    const i = tut.i + delta;
    if (i < 0) return;
    if (i >= tut.t.pasos.length) { A.salirTutorial(true); return; }
    tut.i = i;
    mostrarPaso();
  }

  // ---------- Guías y tutoriales (ventana) ----------

  A.paquetesConAyuda = function () {
    const c = App().contenido, ay = c.ayuda;
    return c.paquetes.filter((d) => ay.guias[d.id] || Object.values(ay.tutoriales).some((t) => t.paquete === d.id));
  };

  A.hayAyuda = function (pid) {
    const ay = App().contenido.ayuda;
    return !!(ay.guias[pid] || Object.values(ay.tutoriales).some((t) => t.paquete === pid));
  };

  function htmlGuia(d, abierta) {
    const ay = App().contenido.ayuda, g = ay.guias[d.id] || {};
    const vistos = pref().vistos;
    const nombre = d.nombre_corto || d.nombre || d.id;
    let h = '<details class="ayuda-guia" data-paquete="' + esc(d.id) + '"' + (abierta ? " open" : "") + "><summary><b>" + esc(g.titulo || nombre) + "</b>" +
      (g.titulo && g.titulo.toLowerCase().indexOf(nombre.toLowerCase()) < 0 ? ' <small>' + esc(nombre) + "</small>" : "") + "</summary>";
    if (g.intro) h += '<div class="ayuda-texto">' + A.formato(g.intro) + "</div>";
    for (const s of g.secciones || []) {
      h += "<section class=\"ayuda-seccion\"" + (s.id ? ' data-seccion="' + esc(s.id) + '"' : "") + ">" + (s.titulo ? "<h4>" + esc(s.titulo) + "</h4>" : "") + '<div class="ayuda-texto">' + A.formato(s.texto) + "</div>";
      if ((s.ejemplos || []).length) h += '<div class="ayuda-ejemplos"><small>' + T("ayuda.para_escribir_un_clic_lo_pone") + "</small>" + s.ejemplos.map((e) => '<button type="button" class="ayuda-ejemplo" data-ayuda-op="ejemplo" data-ayuda-v="' + esc(e) + '">' + esc(e) + "</button>").join("") + "</div>";
      if (s.tutorial && ay.tutoriales[s.tutorial]) h += '<p><button type="button" data-ayuda-op="tutorial" data-ayuda-v="' + esc(s.tutorial) + '">' + T("ayuda.tutorial_2", { x: esc(ay.tutoriales[s.tutorial].titulo || s.tutorial) }) + "</button></p>";
      h += "</section>";
    }
    const tuts = Object.values(ay.tutoriales).filter((t) => t.paquete === d.id);
    if (tuts.length) {
      h += '<section class="ayuda-seccion"><h4>' + T("ayuda.tutoriales") + '</h4><ul class="ayuda-tuts">' + tuts.map((t) => "<li><div><b>" + esc(t.titulo || t.id) + "</b>" + (vistos["tut:" + t.id] ? ' <span class="insignia">' + T("ayuda.hecho") + "</span>" : "") +
        (t.descripcion ? "<br><small>" + esc(t.descripcion) + "</small>" : "") + '</div><button type="button" class="primario" data-ayuda-op="tutorial" data-ayuda-v="' + esc(t.id) + '">' + (vistos["tut:" + t.id] ? T("ayuda.repetir") : T("ayuda.empezar")) + "</button></li>").join("") + "</ul></section>";
    }
    return h + "</details>";
  }

  A.dialogo = function (pidAbierto) {
    const lista = A.paquetesConAyuda();
    let h = "<h2>" + T("ayuda.guias_y_tutoriales") + "</h2>";
    h += '<p class="ayuda-intro">' + T("ayuda.cada_herramienta_paquete_activo_puede") + " " +
      '<button type="button" data-accion="ayuda">' + T("ayuda.atajos_y_convenciones_del_cuadro_de") + "</button></p>";
    if (!lista.length) h += '<p class="vacio">' + T("ayuda.los_paquetes_activos_no_traen_guias") + "</p>";
    for (const d of lista) h += htmlGuia(d, d.id === pidAbierto || (!pidAbierto && lista.length === 1));
    h += "<h3>" + T("ayuda.avisos") + '</h3><label class="ayuda-opcion"><input type="checkbox" data-ayuda-op="avisos"' + (pref().avisos === false ? "" : " checked") + "> " + T("ayuda.mostrar_avisos_de_que_probar_ahora") + "</label>" +
      '<p><button type="button" data-ayuda-op="reiniciar" title="' + T("ayuda.los_avisos_salen_una_sola_vez") + '">' + T("ayuda.volver_a_mostrar_los_avisos_y") + "</button></p>";
    App().abrirDialogo(h);
  };

  // ---------- Clics ----------

  function ponerEnEntrada(texto) {
    if (dialogoAbierto()) App().cerrarDialogo();
    const e = $("#texto-entrada");
    if (!e) return;
    e.value = texto;
    e.focus();
    e.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function alClic(ev) {
    const b = ev.target.closest && ev.target.closest("[data-ayuda-op]");
    if (!b || b.type === "checkbox") return;
    const op = b.dataset.ayudaOp, v = b.dataset.ayudaV;
    try {
      switch (op) {
        case "guia": A.dialogo(v); break;
        case "guia-seccion": { const a = b.closest(".ayuda-aviso"); if (a) a.remove(); const i = v.indexOf("|"); abrirSeccion(v.slice(0, i), v.slice(i + 1)); break; }
        case "ejemplo": ponerEnEntrada(v); break;
        case "tutorial": A.tutorial(v); break;
        case "nota": A.nota(v); break;
        case "tirar": App().lanzarProcedimiento(v, b.dataset.ayudaT); break;
        case "cerrar-aviso": { const a = b.closest(".ayuda-aviso"); if (a) a.remove(); break; }
        case "sin-avisos": { pref().avisos = false; guardar(); capa().querySelector(".ayuda-avisos").innerHTML = ""; aviso({ html: A.formato(T("ayuda.listo_no_hay_mas_avisos_los")), dura: 6000 }); break; }
        case "reiniciar": { pref().vistos = {}; pref().avisos = true; guardar(); A.dialogo(); aviso({ html: A.formato(T("ayuda.listo_los_avisos_y_la_oferta")), dura: 7000 }); break; }
        case "tut-ant": irAlPaso(-1); break;
        case "tut-sig": irAlPaso(1); break;
        case "tut-salir": A.salirTutorial(false); break;
        default: break;
      }
    } catch (e) { /* la ayuda nunca rompe el juego */ }
  }

  function alCambiar(ev) {
    const t = ev.target;
    if (t.dataset && t.dataset.ayudaOp === "avisos") { pref().avisos = !!t.checked; guardar(); }
  }

  // Se llama al final de la conexión de eventos de la app, para que estos clics se procesen después de los de la app.
  A.iniciar = function () {
    document.addEventListener("click", alClic);
    document.addEventListener("change", alCambiar);
    const dlg = document.getElementById("dialogo");
    if (dlg) {
      // Cuando se abre o se cierra un diálogo, la capa se muda adentro o afuera.
      new MutationObserver(() => { capa(); if (!dlg.open && !/^(mapa|mazmorra)/.test(vistaAbierta || "")) vistaAbierta = null; }).observe(dlg, { attributes: true, attributeFilter: ["open"] });
    }
    document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && tut && !dialogoAbierto()) A.salirTutorial(false); });
    // Al achicar la ventana o girar el teléfono, un aviso a la vista puede quedar sobre las preguntas de la bienvenida.
    window.addEventListener("resize", () => { for (const el of document.querySelectorAll(".ayuda-aviso")) if (el.esperar && tapaPreguntas(el)) el.esperar(); });
    capa();
  };
})(Narrador);
